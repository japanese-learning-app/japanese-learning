#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scripts/publish_tts_to_r2.py

Official Google Cloud Text-to-Speech (Neural2) -> Cloudflare R2 Publisher.
- Reads API key from git-ignored secrets/tts_api_key.txt
- Uploads generated MP3s directly to Cloudflare R2 (tts/<hash>.mp3) via scripts/r2_client.py
- Maintains persistent manifest in database/r2_tts_manifest.js (+ public/ mirror) so NEVER re-generates or re-bills existing audio ($0 re-runs)
- Enforces hard safety quota cap (default 800,000 chars/run, well below 1,000,000 monthly free tier)

Usage:
  # Synthesize & upload specific text(s):
  python3 scripts/publish_tts_to_r2.py --text "こんにちは。お元気ですか。"

  # Scan & publish core flashcard words + examples (dry-run to check char count first):
  python3 scripts/publish_tts_to_r2.py --scan-flashcards --dry-run
  python3 scripts/publish_tts_to_r2.py --scan-flashcards --limit-chars 400000

  # Scan & publish any JSON/JS/HTML file's Japanese items:
  python3 scripts/publish_tts_to_r2.py --from-json path/to/items.json
"""

import os
import re
import sys
import json
import time
import base64
import shutil
import argparse
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
sys.path.insert(0, SCRIPT_DIR)

from r2_client import R2Client, load_r2_config

TTS_KEY_PATH = os.path.join(REPO_ROOT, "secrets", "tts_api_key.txt")
MANIFEST_JSON_PATH = os.path.join(REPO_ROOT, "database", "r2_tts_manifest.json")
MANIFEST_JS_PATH = os.path.join(REPO_ROOT, "database", "r2_tts_manifest.js")
PUBLIC_MANIFEST_JS_PATH = os.path.join(REPO_ROOT, "public", "database", "r2_tts_manifest.js")

DEFAULT_VOICE = "ja-JP-Neural2-B"
DEFAULT_SPEAKING_RATE = 0.95
HARD_SAFETY_CHAR_CAP = 800000  # Monthly free tier is 1,000,000 chars
R2_CUSTOM_PUBLIC_URL = "https://audio.tabitojapanese.com"
R2_FALLBACK_PUBLIC_URL = "https://pub-95dd142a51f242c2916c8214162da494.r2.dev"


def clean_japanese_for_tts(text: str) -> str:
    """Exact mirror of JS cleanJapaneseForTTS across google_tts_engine.js & app.js."""
    if not text:
        return ""
    s = str(text).strip()
    s = re.sub(r"^[（\(\[【](.*?)[）\)\]】]$", r"\1", s).strip()
    s = re.sub(r"<rt[^>]*>[\s\S]*?</rt>", "", s, flags=re.IGNORECASE)
    s = re.sub(r"<rp[^>]*>[\s\S]*?</rp>", "", s, flags=re.IGNORECASE)
    s = re.sub(r"<br\s*/?>", "。", s, flags=re.IGNORECASE)
    s = re.sub(r"<[^>]+>", "", s)
    s = re.sub(r"（\s*）|\(　*\)|（　*）", "、", s)
    s = re.sub(r"[💬🎯💡⚠️❌⭕✅🔊⭐📥🌐📄📽️]", "", s)
    s = re.sub(r"^[ABａｂＡＢ][:：]\s*", "", s)
    s = re.sub(r"[。、!?！？]\s*[ABａｂＡＢ][:：]\s*", "。", s)
    stripped = re.sub(r"[（\(][\u3040-\u309F\u30A0-\u30FF・ー\s、。]+[）\)]", "", s)
    if stripped.strip():
        s = stripped
    else:
        s = re.sub(r"[（\(\)）]", "", s)
    s = re.sub(
        r"([。！？])\s*([a-zA-Z\u00C0-\u024F\uAC00-\uD7A3][\s\S]*)$",
        lambda m: m.group(0) if re.search(r"[\u3040-\u30FF]", m.group(2)) else m.group(1),
        s,
    )
    s = re.sub(
        r"([。！？])\s*([\u4e00-\u9fff]{3,}[\s\S]*)$",
        lambda m: m.group(0) if re.search(r"[\u3040-\u30FF]", m.group(2)) else m.group(1),
        s,
    )
    s = re.sub(r"[。]+", "。", s)
    return re.sub(r"\s+", " ", s).strip()


def compute_r2_tts_hash(clean_text: str) -> str:
    """
    Exact bit-for-bit match with JS computeR2TtsHash(str):
    64-bit FNV-1a over normalized UTF-8 bytes + hex byte length.
    """
    norm = re.sub(r"[「」『』\"'（）\(\)【】［］\[\]\s]+", "", str(clean_text or "")).strip()
    if not norm:
        return ""
    b = norm.encode("utf-8")
    h = 0xCBF29CE484222325
    for byte in b:
        h ^= byte
        h = (h * 0x100000001B3) & 0xFFFFFFFFFFFFFFFF
    return f"{h:016x}_{len(b):x}"


def load_tts_api_key() -> str:
    if not os.path.exists(TTS_KEY_PATH):
        raise FileNotFoundError(f"Missing Google Cloud TTS API key at {TTS_KEY_PATH}")
    with open(TTS_KEY_PATH, "r", encoding="utf-8") as f:
        key = f.read().strip()
    if not key:
        raise ValueError("secrets/tts_api_key.txt is empty")
    return key


def synthesize_neural2_mp3(clean_text: str, api_key: str, voice_name: str = DEFAULT_VOICE, rate: float = DEFAULT_SPEAKING_RATE) -> bytes:
    url = f"https://texttospeech.googleapis.com/v1/text:synthesize?key={api_key}"
    payload = {
        "input": {"text": clean_text},
        "voice": {"languageCode": "ja-JP", "name": voice_name},
        "audioConfig": {"audioEncoding": "MP3", "speakingRate": rate},
    }
    data_bytes = json.dumps(payload).encode("utf-8")
    for attempt in range(6):
        try:
            req = urllib.request.Request(
                url,
                data=data_bytes,
                headers={"Content-Type": "application/json"},
            )
            with urllib.request.urlopen(req, timeout=25) as resp:
                res = json.loads(resp.read().decode("utf-8"))
                return base64.b64decode(res["audioContent"])
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < 5:
                time.sleep(4.0 * (attempt + 1))
                continue
            raise


def load_manifest() -> dict:
    if os.path.exists(MANIFEST_JSON_PATH):
        with open(MANIFEST_JSON_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"public_url": load_r2_config()["public_url"], "hashes": []}


def save_manifest(public_url: str, hash_set: set):
    sorted_hashes = sorted(hash_set)
    primary_url = R2_CUSTOM_PUBLIC_URL.rstrip("/")
    fallback_url = (public_url or R2_FALLBACK_PUBLIC_URL).rstrip("/")
    if fallback_url == primary_url:
        fallback_url = R2_FALLBACK_PUBLIC_URL.rstrip("/")
    data = {
        "public_url": primary_url,
        "fallback_public_url": fallback_url,
        "updated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "count": len(sorted_hashes),
        "hashes": sorted_hashes,
    }
    os.makedirs(os.path.dirname(MANIFEST_JSON_PATH), exist_ok=True)
    with open(MANIFEST_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    js_content = (
        "// Auto-generated by scripts/publish_tts_to_r2.py — DO NOT EDIT MANUALLY\n"
        f"window.R2_AUDIO_BASE_URL = {json.dumps(primary_url)};\n"
        f"window.R2_AUDIO_FALLBACK_BASE_URL = {json.dumps(fallback_url)};\n"
        f"window.R2_TTS_HASH_LIST = {json.dumps(sorted_hashes, separators=(',', ':'))};\n"
        "window.R2_TTS_SET = new Set(window.R2_TTS_HASH_LIST);\n"
    )
    with open(MANIFEST_JS_PATH, "w", encoding="utf-8") as f:
        f.write(js_content)
    if os.path.exists(os.path.dirname(PUBLIC_MANIFEST_JS_PATH)):
        shutil.copy2(MANIFEST_JS_PATH, PUBLIC_MANIFEST_JS_PATH)


def collect_flashcard_texts() -> list:
    texts = []
    jsc_bin = "/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc"
    if os.path.exists(jsc_bin):
        import subprocess
        js_code = """
        var window = {};
        load('database/class_vocab_data.js');
        load('database/modern_slang_data.js');
        load('js/data.js');
        var out = [];
        function addCard(it) {
          if (!it) return;
          var r = String(it.reading || '').trim().replace(/^[（\\(\\[【](.*?)[）\\)\\]】]$/, '$1');
          r = r.split(/[/／・]/)[0].trim();
          var w = r || String(it.word || '').trim();
          if (w) out.push(w);
          var ex = it.example;
          if (ex && typeof ex === 'object' && ex.ja) out.push(String(ex.ja));
          else if (typeof ex === 'string' && ex) out.push(ex);
        }
        (window.CLASS_VOCAB_DATA || []).forEach(addCard);
        (window.INITIAL_VOCAB_DATA || []).forEach(addCard);
        (window.MODERN_SLANG_DATA || []).forEach(addCard);
        if (typeof INITIAL_VOCAB !== 'undefined' && Array.isArray(INITIAL_VOCAB)) INITIAL_VOCAB.forEach(addCard);
        (window.INITIAL_VOCAB || []).forEach(addCard);
        print(JSON.stringify(out));
        """
        res = subprocess.run([jsc_bin, "-e", js_code], cwd=REPO_ROOT, capture_output=True, text=True)
        if res.returncode == 0 and res.stdout.strip():
            return json.loads(res.stdout.strip())
    return texts


def collect_migrated_example_texts() -> list:
    """Collect example sentences from per-student migrated_cards/*.json & migrated_reviews/*.json."""
    import glob as _glob
    texts = []
    for fp in sorted(_glob.glob(os.path.join(REPO_ROOT, "database", "migrated_cards", "*.json"))):
        try:
            with open(fp, "r", encoding="utf-8") as f:
                data = json.load(f)
            cards = data if isinstance(data, list) else data.get("cards", [])
            for c in cards:
                if not isinstance(c, dict):
                    continue
                ex = c.get("example")
                if isinstance(ex, dict) and ex.get("ja"):
                    texts.append(str(ex["ja"]))
                elif isinstance(ex, str) and ex:
                    texts.append(ex)
        except Exception:
            pass
    for fp in sorted(_glob.glob(os.path.join(REPO_ROOT, "database", "migrated_reviews", "*.json"))):
        try:
            with open(fp, "r", encoding="utf-8") as f:
                data = json.load(f)
            revs = data if isinstance(data, list) else data.get("reviews", [])
            for r in revs:
                if not isinstance(r, dict):
                    continue
                for v in r.get("vocab", []) or []:
                    if not isinstance(v, dict):
                        continue
                    for ex in v.get("examples", []) or []:
                        if isinstance(ex, dict) and ex.get("jp"):
                            texts.append(str(ex["jp"]))
                    if v.get("exampleJa"):
                        texts.append(str(v["exampleJa"]))
        except Exception:
            pass
    return texts


def publish_texts(raw_texts: list, dry_run: bool = False, limit_chars: int = HARD_SAFETY_CHAR_CAP, workers: int = 6):
    r2 = R2Client()
    manifest = load_manifest()
    known_hashes = set(manifest.get("hashes", []))

    todo = {}
    for rt in raw_texts:
        clean = clean_japanese_for_tts(rt)
        if not clean or len(clean) > 500:
            continue
        h = compute_r2_tts_hash(clean)
        if h not in known_hashes and h not in todo:
            todo[h] = clean

    total_new_chars = sum(len(v) for v in todo.values())
    print(f"Already in R2 manifest: {len(known_hashes):,} items")
    print(f"New unique texts found: {len(todo):,} items ({total_new_chars:,} chars)")

    if dry_run or not todo:
        if not known_hashes and not os.path.exists(MANIFEST_JS_PATH):
            save_manifest(r2.public_url, known_hashes)
        return

    api_key = load_tts_api_key()
    selected = []
    acc_chars = 0
    cap = min(limit_chars, HARD_SAFETY_CHAR_CAP)
    for h, clean in todo.items():
        if acc_chars + len(clean) > cap:
            print(f"[QUOTA GUARD] Stopping batch at {acc_chars:,} chars (limit={cap:,})")
            break
        selected.append((h, clean))
        acc_chars += len(clean)

    print(f"Synthesizing & uploading {len(selected):,} items ({acc_chars:,} chars) via Neural2 -> R2...")
    t0 = time.time()
    done = 0
    errors = []

    def process_item(pair):
        h, clean = pair
        obj_key = f"tts/{h}.mp3"
        mp3_bytes = synthesize_neural2_mp3(clean, api_key)
        r2.put_bytes(obj_key, mp3_bytes, content_type="audio/mpeg")
        return h

    with ThreadPoolExecutor(max_workers=workers) as ex:
        futs = [ex.submit(process_item, p) for p in selected]
        for fut in as_completed(futs):
            try:
                h = fut.result()
                known_hashes.add(h)
                done += 1
                if done % 100 == 0 or done == len(selected):
                    save_manifest(r2.public_url, known_hashes)
                    print(f"  Published {done:,}/{len(selected):,} ({time.time()-t0:.1f}s)")
            except Exception as e:
                errors.append(str(e))

    save_manifest(r2.public_url, known_hashes)
    if errors:
        print(f"[WARN] {len(errors)} errors occurred (first: {errors[0]})", file=sys.stderr)
    print(f"Done! Total items in R2 TTS manifest: {len(known_hashes):,}")


def main():
    parser = argparse.ArgumentParser(description="Publish Official Google Cloud TTS (Neural2) MP3s to Cloudflare R2")
    parser.add_argument("--text", action="append", help="Japanese text to synthesize and upload to R2")
    parser.add_argument("--scan-flashcards", action="store_true", help="Scan flashcards (class_vocab_data.js & js/data.js)")
    parser.add_argument("--scan-migrated-examples", action="store_true", help="Scan migrated_cards & migrated_reviews example sentences")
    parser.add_argument("--from-json", help="Path to a JSON array of Japanese strings to publish")
    parser.add_argument("--dry-run", action="store_true", help="Count new items/characters without calling TTS API")
    parser.add_argument("--limit-chars", type=int, default=HARD_SAFETY_CHAR_CAP, help="Max characters to synthesize in this run")
    parser.add_argument("--init-manifest", action="store_true", help="Initialize database/r2_tts_manifest.js")
    args = parser.parse_args()

    if args.init_manifest:
        r2 = R2Client()
        m = load_manifest()
        save_manifest(r2.public_url, set(m.get("hashes", [])))
        print("Initialized database/r2_tts_manifest.js")
        return

    texts = []
    if args.text:
        texts.extend(args.text)
    if args.scan_flashcards:
        texts.extend(collect_flashcard_texts())
    if args.scan_migrated_examples:
        texts.extend(collect_migrated_example_texts())
    if args.from_json:
        with open(args.from_json, "r", encoding="utf-8") as f:
            arr = json.load(f)
            if isinstance(arr, list):
                texts.extend(str(x) for x in arr)

    publish_texts(texts, dry_run=args.dry_run, limit_chars=args.limit_chars)


if __name__ == "__main__":
    main()
