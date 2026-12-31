#!/usr/bin/env python3
import os
import re
import glob
import hashlib
from datetime import datetime

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def file_numeric_hash(rel_path):
    """Compute a deterministic 10-digit numeric SHA-256 hash for a repo-relative file.
    Using pure digits keeps 100% compatibility with existing ?v=[0-9_]+ regexes while
    preserving browser cache for unchanged multi-MB JS databases across UI commits (FIX-176).
    """
    abs_path = os.path.join(REPO_ROOT, rel_path.lstrip('/'))
    if not os.path.isfile(abs_path):
        return None
    h = hashlib.sha256()
    with open(abs_path, 'rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return str(int(h.hexdigest()[:10], 16) % (10 ** 10)).zfill(10)


def compute_vocab_data_hash():
    """Compute a deterministic 10-digit hash across actual flashcard/student vocab data files
    so CURRENT_DATA_VERSION only bumps when vocabulary or language packs actually change (FIX-176).
    """
    targets = [
        'js/data.js',
        'database/class_vocab_data.js',
    ]
    targets.extend(sorted(
        os.path.relpath(p, REPO_ROOT)
        for p in glob.glob(os.path.join(REPO_ROOT, 'database/fc_langs/*.json'))
    ))
    targets.extend(sorted(
        os.path.relpath(p, REPO_ROOT)
        for p in glob.glob(os.path.join(REPO_ROOT, 'database/jlpt_langs/*/*.json'))
    ))
    h = hashlib.sha256()
    found_any = False
    for rel in targets:
        abs_p = os.path.join(REPO_ROOT, rel)
        if not os.path.isfile(abs_p):
            continue
        found_any = True
        h.update(rel.encode('utf-8'))
        h.update(b'\0')
        with open(abs_p, 'rb') as f:
            for chunk in iter(lambda: f.read(1024 * 1024), b''):
                h.update(chunk)
    if not found_any:
        return datetime.now().strftime('%Y%m%d_%H%M')
    return str(int(h.hexdigest()[:10], 16) % (10 ** 10)).zfill(10)


def update_cache_busting():
    fallback_ts = datetime.now().strftime('%Y%m%d_%H%M')

    # 1. Update js/app.js & public/js/app.js CURRENT_DATA_VERSION FIRST based on vocab data content hash
    #    so Step 2 computes the final stable SHA-256 of js/app.js in a single pass (100% idempotent).
    data_hash = compute_vocab_data_hash()
    version_str = f"v67_permanent_future_word_protection_v71_romaji_loop_{data_hash}"
    app_files = [
        'js/app.js',
        'public/js/app.js'
    ]
    for af in app_files:
        abs_af = os.path.join(REPO_ROOT, af)
        if not os.path.isfile(abs_af):
            continue
        try:
            with open(abs_af, 'r', encoding='utf-8') as f:
                content = f.read()

            new_content = re.sub(
                r"const CURRENT_DATA_VERSION = ['\"][^'\"]+['\"];",
                f"const CURRENT_DATA_VERSION = '{version_str}';",
                content
            )

            if new_content != content:
                with open(abs_af, 'w', encoding='utf-8') as f:
                    f.write(new_content)
                print(f"  ✓ Updated CURRENT_DATA_VERSION in {af} to {version_str}")
        except Exception as e:
            print(f"  ⚠ Failed to update {af}: {e}")

    hash_cache = {}

    def get_hash_for_src(src_path):
        clean = src_path.strip()
        if clean.startswith(('http://', 'https://', '//')):
            return None
        if clean not in hash_cache:
            # Resolve relative to repo root (strip leading public/ if present)
            norm = clean[7:] if clean.startswith('public/') else clean
            hash_cache[clean] = file_numeric_hash(norm) or fallback_ts
        return hash_cache[clean]

    # 2. Update index.html, app.html, mypage.html, textbooks.html, prelogin_draft.html, dictionary.html,
    #    JLPT N1-N5 30 pages & public mirrors with per-file content hashes so all 35 pages share the exact
    #    same 12MB dictionary_data.js & repaired DB caches (FIX-176 / FIX-177 / FIX-190).
    jlpt_pages = []
    for _lv in ('n1', 'n2', 'n3', 'n4', 'n5'):
        for _kind in ('vocab_cards', 'vocab_quiz', 'grammar_textbook', 'grammar_quiz', 'reading', 'listening', 'mock'):
            jlpt_pages.append(f'jlpt_{_lv}_{_kind}.html')
            jlpt_pages.append(f'public/jlpt_{_lv}_{_kind}.html')

    html_files = [
        'index.html',
        'public/index.html',
        'app.html',
        'public/app.html',
        'mypage.html',
        'public/mypage.html',
        'textbooks.html',
        'public/textbooks.html',
        'prelogin_draft.html',
        'public/prelogin_draft.html',
        'dictionary.html',
        'public/dictionary.html',
        'business_keigo.html',
        'public/business_keigo.html',
        'jlpt_practice.html',
        'public/jlpt_practice.html',
        'jlpt_vocab.html',
        'public/jlpt_vocab.html',
        'teacher_dashboard.html',
        'public/teacher_dashboard.html'
    ] + jlpt_pages + [os.path.relpath(p, REPO_ROOT) for p in glob.glob(os.path.join(REPO_ROOT, '*日本語学習*.html'))]

    src_re = re.compile(r'((?:src|href)=["\'])([^"\']+?\.js)\?v=[0-9_]+(["\'])')
    # Also ensure bare references (without ?v=) to shared auth/progress/dictionary/DBs get content-hashed
    bare_sync_re = re.compile(
        r'((?:src|href)=["\'])((?:auth|user_progress|js/smart_dictionary|js/tabito_platform_v2|js/tabito_idb_storage|js/google_tts_engine|js/student_ui_i18n|database/[A-Za-z0-9_]+)\.js)(["\'])'
    )

    for hf in html_files:
        abs_hf = os.path.join(REPO_ROOT, hf)
        if not os.path.isfile(abs_hf):
            continue
        try:
            with open(abs_hf, 'r', encoding='utf-8') as f:
                content = f.read()

            def _replace(m):
                prefix, js_path, suffix = m.group(1), m.group(2), m.group(3)
                ver = get_hash_for_src(js_path)
                if not ver:
                    return m.group(0)
                return f'{prefix}{js_path}?v={ver}{suffix}'

            new_content = src_re.sub(_replace, content)
            new_content = bare_sync_re.sub(_replace, new_content)

            if new_content != content:
                with open(abs_hf, 'w', encoding='utf-8') as f:
                    f.write(new_content)
                print(f"  ✓ Updated content-hash cache busting in {hf}")
        except Exception as e:
            print(f"  ⚠ Failed to update {hf}: {e}")


if __name__ == '__main__':
    update_cache_busting()
