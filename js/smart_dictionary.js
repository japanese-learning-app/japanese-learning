/**
 * Smart Self-Evolving Multilingual Dictionary Engine v2.0 (window.SmartDictionary)
 * -------------------------------------------------------------------------------
 * 1. 3層ハイブリッド検索:
 *    - Layer 1: 常駐コア辞書 (window.DICT_DATA ~90,000+語) + JLPT文法 + 授業語彙 + スラング + 自動追加語
 *    - Layer 2: JMdict全219,330語・約35万表記の64分割軽量シャード (database/dict_shards/core_00..63.json)
 *    - Layer 3: それでも未収録の新語・流行語をオンライン辞書から即時取得し、5重厳格フィルター通過語を
 *               アプリ内蔵辞書（メモリ・localStorage・Firestore生徒＆全生徒共有コレクション）へ自動追加
 * 2. 生徒の選択言語別パック方式 (11言語: en, zh_CN, zh_TW, zh_HK, ko, fr, es, de, id, vi, th):
 *    - 生徒の母国語1ファイル (database/dict_langs/{lang}.json) のみオンデマンド読込・キャッシュ
 *    - JMdict概念ハブ統合により、同一単語の漢字表記とひらがな表記の訳ズレ 0件
 * 3. 全ページ共通「🌐 翻訳する」ヘルパー (方法A: 生徒の母国語自動セット Google翻訳)
 * 4. 5重厳格差別語・不適切語・個人情報ブロックフィルター (公開タイミングA対応)
 * 5. 公式出典＆CCライセンス表記ビルダー (JMdict / KANJIDIC2 / KanjiVG / Wiktionary / KRDICT / OpenCC)
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'haku_auto_dict_entries_v1';
  const BLOCKLIST_KEY = 'haku_dict_blocklist_v1';
  const LANG_PREF_KEY = 'haku_dict_display_lang';
  const MAX_AUTO_ENTRIES = 2000;
  const FIREBASE_PROJECT_ID = 'japanese-learning-e8a53';
  const SHARD_COUNT = 64;

  const SUPPORTED_LANGS = {
    en:    { label: 'English',         short: 'EN',   gtrans: 'en',    pack: null },
    zh_TW: { label: '繁體中文 (台灣)',  short: '台灣',  gtrans: 'zh-TW', pack: 'zh_TW' },
    zh_CN: { label: '简体中文',         short: '简体',  gtrans: 'zh-CN', pack: 'zh_CN' },
    zh_HK: { label: '廣東話 (香港)',    short: '香港',  gtrans: 'zh-TW', pack: 'zh_HK' },
    ko:    { label: '한국어',           short: '한국어', gtrans: 'ko',    pack: 'ko' },
    fr:    { label: 'Français',        short: 'FR',   gtrans: 'fr',    pack: 'fr' },
    es:    { label: 'Español',         short: 'ES',   gtrans: 'es',    pack: 'es' },
    de:    { label: 'Deutsch',         short: 'DE',   gtrans: 'de',    pack: 'de' },
    id:    { label: 'Bahasa Indonesia',short: 'ID',   gtrans: 'id',    pack: 'id' },
    vi:    { label: 'Tiếng Việt',      short: 'VI',   gtrans: 'vi',    pack: 'vi' },
    th:    { label: 'ภาษาไทย',         short: 'TH',   gtrans: 'th',    pack: 'th' }
  };

  const POS_MAP_JOTOBA = {
    Noun: 'n', Verb: 'v', Adjective: 'adj', Adverb: 'adv',
    Expression: 'exp', Conjunction: 'conj', Interjection: 'int', Pronoun: 'p'
  };

  // --- 5重厳格フィルター用ルール（差別語・卑語・罵倒・暴力・薬物・性的・センシティブ・個人情報） ---
  const BLOCKED_JMDICT_TAGS = /\b(vulg|vulgar|derog|derogatory|sens|sensitive|rude|x-rated|obsc|offensive|slur|profan)\b/i;
  const BLOCKED_EN_DEF_RE = /\b(ethnic slur|racial slur|homophobic slur|derogatory|pejorative|vulgar|profanity|obscene|pornograph\w*|expletive|swear word|hate speech|nigger|faggot|retard|cunt|fuck\w*|whore|slut|bitch|nazi|antisemit\w*)\b/i;
  const BLOCKED_JA_TERM_RE = /(死ね|殺す|ころす|キチガイ|きちがい|気違い|ガイジ|がいじ|池沼|ちしょう|チョン|シナ人|支那|土人|穢多|非人|部落民|めくら|つんぼ|おし|びっこ|かたわ|ちんこ|まんこ|おまんこ|ちんぽ|セックス|せっくす|レイプ|れいぷ|強姦|覚せい剤|覚醒剤|大麻|コカイン|ヘロイン|自殺しろ|くたばれ|クソ野郎|糞野郎|バカ野郎|馬鹿野郎|アホ|ボケナス|売春|援交)/i;
  const PERSONAL_INFO_RE = /(https?:\/\/|www\.|@|＠|\d{4,}|[\r\n]|〒|\d{2,3}-\d{3,4}|様$|さん$|くん$|ちゃん$|先生$|様へ|都道府県|市区町村|[0-9０-９]{2,}丁目)/;

  let _indexedBaseLen = -1;
  let _byWord = new Map();
  let _byReading = new Map();
  let _shardCache = new Map();       // shardIdx -> Promise or Object
  let _langPackCache = new Map();    // langKey -> Object (word -> translated string)
  let _langPackLoading = new Map();  // langKey -> Promise
  let _inFlightFetch = new Map();    // word -> Promise
  let _cloudLoadedForStudent = null;
  let _sharedLoaded = false;
  let _syncChannel = null;

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      _syncChannel = new BroadcastChannel('haku_smart_dict_sync');
      _syncChannel.onmessage = function (ev) {
        if (ev && ev.data && ev.data.type === 'auto_dict_updated') {
          injectStoredEntriesIntoDictData();
        }
      };
    }
  } catch (e) {}

  function isE2ESandbox() {
    return (
      typeof window !== 'undefined' &&
      window.location &&
      /[?&](__e2e_test|__colin_parity|__audit_sid|__teacher_sync_e2e)=/.test(window.location.search || '')
    );
  }

  // Resolve base relative path (handles root pages vs subfolder lesson pages like 01_Stage1/)
  function getBasePrefix() {
    try {
      const scripts = document.querySelectorAll('script[src*="smart_dictionary.js"]');
      for (let i = 0; i < scripts.length; i++) {
        const src = scripts[i].getAttribute('src') || '';
        const idx = src.indexOf('js/smart_dictionary.js');
        if (idx >= 0) return src.slice(0, idx);
      }
    } catch (e) {}
    return '';
  }

  // FNV-1a 32-bit hash matching Python fnv1a_shard() 100%
  function fnv1aShard(word) {
    let h = 0x811c9dc5;
    for (let i = 0; i < word.length; i++) {
      h ^= word.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h % SHARD_COUNT;
  }

  function stripHtmlAndRuby(raw) {
    return String(raw || '')
      .replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '')
      .replace(/<rp[^>]*>[\s\S]*?<\/rp>/gi, '')
      .replace(/<[^>]+>/g, '')
      .trim();
  }

  function cleanQuery(raw) {
    return stripHtmlAndRuby(raw)
      .replace(/^[〜~・\s「」『』【】()（）\[\]'"、。！？!?]+/, '')
      .replace(/[〜~・\s「」『』【】()（）\[\]'"、。！？!?]+$/, '')
      .replace(/（[^）]*）|\([^)]*\)/g, '')
      .trim();
  }

  function katakanaToHiragana(str) {
    return String(str || '').replace(/[\u30a1-\u30f6]/g, function (m) {
      return String.fromCharCode(m.charCodeAt(0) - 0x60);
    });
  }

  function hasKanji(str) {
    return /[\u4e00-\u9fff々]/.test(String(str || ''));
  }

  function normalizeLangCode(raw) {
    if (!raw) return 'en';
    const s = String(raw).trim().replace('-', '_');
    if (SUPPORTED_LANGS[s]) return s;
    const low = s.toLowerCase();
    if (low === 'zhtw' || low === 'zh_tw' || low === 'tw') return 'zh_TW';
    if (low === 'zhcn' || low === 'zh_cn' || low === 'cn' || low === 'zh') return 'zh_CN';
    if (low === 'zhhk' || low === 'zh_hk' || low === 'cant' || low === 'yue' || low === 'hk') return 'zh_HK';
    if (low.startsWith('ko')) return 'ko';
    if (low.startsWith('fr')) return 'fr';
    if (low.startsWith('es')) return 'es';
    if (low.startsWith('de')) return 'de';
    if (low.startsWith('id') || low.startsWith('in')) return 'id';
    if (low.startsWith('vi')) return 'vi';
    if (low.startsWith('th')) return 'th';
    return 'en';
  }

  function getActiveStudentLang() {
    try {
      const pref = localStorage.getItem(LANG_PREF_KEY);
      if (pref && SUPPORTED_LANGS[pref]) return pref;
    } catch (e) {}
    try {
      if (window.AppAuth && typeof window.AppAuth.getCurrentStudent === 'function') {
        const st = window.AppAuth.getCurrentStudent();
        if (st && st.lang) return normalizeLangCode(st.lang);
      }
    } catch (e) {}
    return 'en';
  }

  function setPreferredLang(langCode) {
    const norm = normalizeLangCode(langCode);
    try { localStorage.setItem(LANG_PREF_KEY, norm); } catch (e) {}
    loadLanguagePack(norm);
    return norm;
  }

  // ---- Blocklist (Permanent Teacher Block — Gate 5) ----
  function getBlocklist() {
    try {
      const arr = JSON.parse(localStorage.getItem(BLOCKLIST_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function addToBlocklist(word) {
    const w = cleanQuery(word);
    if (!w) return;
    const set = new Set(getBlocklist());
    set.add(w);
    try { localStorage.setItem(BLOCKLIST_KEY, JSON.stringify(Array.from(set))); } catch (e) {}
  }

  function isBlocklisted(word) {
    const w = cleanQuery(word);
    if (!w) return false;
    return getBlocklist().includes(w);
  }

  // ---- 5-Gate Strict Safety Filter (Gate 1 - 5) ----
  function isSafeJapaneseTerm(term) {
    if (!term || typeof term !== 'string') return false;
    const t = term.trim();
    // Gate 1: Length 1..15 (for shared auto-add 2..15), Japanese chars only (no spaces/HTML/URLs/emails/phones/emojis/personal info)
    if (t.length < 1 || t.length > 15) return false;
    if (/[<>"'`]/.test(t)) return false;
    if (!/[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9fff々]/.test(t)) return false;
    if (/[\s\u3000]/.test(t)) return false;
    if (PERSONAL_INFO_RE.test(t)) return false;
    // Reject emoji / pictographs
    if (/[\uD800-\uDBFF][\uDC00-\uDFFF]/.test(t)) return false;
    // Gate 4 (term side): Blocked Japanese slurs / offensive / illegal / sensitive words (both raw and hiragana-normalized)
    const tHira = katakanaToHiragana(t);
    if (BLOCKED_JA_TERM_RE.test(t) || BLOCKED_JA_TERM_RE.test(tHira)) return false;
    // Gate 5: Teacher blocklist
    if (isBlocklisted(t)) return false;
    return true;
  }

  function checkSafetyForSharedDict(word, fetchedObj, rawMiscTags) {
    const w = cleanQuery(word);
    // Gate 1: Strict Japanese input (min 2 chars for shared community dict, max 15 chars, no PII)
    if (!w || w.length < 2 || w.length > 15 || !isSafeJapaneseTerm(w)) {
      return { ok: false, reason: 'gate1_input_filter' };
    }
    if (!fetchedObj || typeof fetchedObj !== 'object') {
      return { ok: false, reason: 'gate2_official_dict_required' };
    }
    // Evaluate Gate 5 (teacher blocklist), Gate 3 (JMdict tags), and Gate 4 (NG term/definition) BEFORE Gate 2
    // so non-Jotoba sources (Wiktionary / teacher harvest) can NEVER bypass offensive-content & blocklist gates!
    if (isBlocklisted(w) || isBlocklisted(fetchedObj.w || '')) {
      return { ok: false, reason: 'gate5_teacher_blocklist' };
    }
    const tagsStr = Array.isArray(rawMiscTags) ? rawMiscTags.join(' ') : String(rawMiscTags || '');
    if (tagsStr && BLOCKED_JMDICT_TAGS.test(tagsStr)) {
      return { ok: false, reason: 'gate3_jmdict_sensitive_tag' };
    }
    const mStr = Array.isArray(fetchedObj.m) ? fetchedObj.m.join(' ') : String(fetchedObj.m || '');
    const fw = String(fetchedObj.w || '');
    if (BLOCKED_JA_TERM_RE.test(fw) || BLOCKED_JA_TERM_RE.test(katakanaToHiragana(fw)) || BLOCKED_EN_DEF_RE.test(mStr)) {
      return { ok: false, reason: 'gate4_ng_word_or_def' };
    }
    // Gate 2: Must be verified in official dictionary (Jotoba/JMdict) for automatic shared community publish
    if (fetchedObj.addedSource !== 'jotoba') {
      return { ok: false, reason: 'gate2_official_dict_required' };
    }
    return { ok: true, reason: 'passed_all_5_gates' };
  }

  function isBrokenMeaning(meaning, word) {
    const m = String(meaning || '').trim();
    const w = cleanQuery(word || '');
    if (!m) return true;
    if (m === w) return true;
    if (m.indexOf('意味・解説が見つかりませんでした') >= 0) return true;
    if (m === '（意味なし）' || m === '語彙メモ' || m === '会話特訓から保存' || m === 'ビジネス敬語から保存' || m === 'Saved Word' || m === '—') return true;
    if (/^テキストから保存/.test(m)) return true;
    return false;
  }

  function isBrokenReading(reading, word) {
    const r = String(reading || '').trim();
    const w = cleanQuery(word || '');
    if (!w) return false;
    if (!r) return hasKanji(w);
    if (r === w && hasKanji(w)) return true;
    return false;
  }

  // ---- On-demand Per-Student Language Pack Loader (11 languages) ----
  async function loadLanguagePack(langCode) {
    const norm = normalizeLangCode(langCode || getActiveStudentLang());
    const meta = SUPPORTED_LANGS[norm];
    if (!meta || !meta.pack) return null; // 'en' is built into core & shards
    if (_langPackCache.has(norm)) return _langPackCache.get(norm);
    if (_langPackLoading.has(norm)) return _langPackLoading.get(norm);
    if (typeof fetch !== 'function') return null;

    const url = `${getBasePrefix()}database/dict_langs/${meta.pack}.json`;
    const p = fetch(url)
      .then(r => (r.ok ? r.json() : null))
      .then(obj => {
        if (obj && typeof obj === 'object') {
          _langPackCache.set(norm, obj);
          return obj;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => { _langPackLoading.delete(norm); });

    _langPackLoading.set(norm, p);
    return p;
  }

  function getTranslationSync(word, entry, langOverride) {
    const lang = normalizeLangCode(langOverride || getActiveStudentLang());
    const w = cleanQuery(word || (entry && entry.w) || '');
    if (lang === 'en') {
      return entry && Array.isArray(entry.m) ? entry.m.slice(0, 4).join(', ') : '';
    }
    const pack = _langPackCache.get(lang);
    if (pack) {
      if (w && pack[w]) return pack[w];
      if (entry && entry.w && pack[entry.w]) return pack[entry.w];
      if (entry && entry.r && pack[entry.r]) return pack[entry.r];
    }
    // Fallback to inline zh/fr already embedded in core DICT_DATA
    if (entry) {
      if ((lang === 'zh_CN' || lang === 'zh_TW' || lang === 'zh_HK') && Array.isArray(entry.zh) && entry.zh.length > 0) {
        return entry.zh.slice(0, 3).join(' / ');
      }
      if (lang === 'fr' && Array.isArray(entry.fr) && entry.fr.length > 0) {
        return entry.fr.slice(0, 3).join(' / ');
      }
    }
    return '';
  }

  async function getTranslationAsync(word, entry, langOverride) {
    const lang = normalizeLangCode(langOverride || getActiveStudentLang());
    if (lang !== 'en' && !_langPackCache.has(lang)) {
      await loadLanguagePack(lang);
    }
    return getTranslationSync(word, entry, lang);
  }

  // ---- Layer 2: 64-Shard JMdict Full Lookup (219,330 entries, ~350k forms) ----
  async function loadCoreShard(shardIdx) {
    if (_shardCache.has(shardIdx)) {
      const v = _shardCache.get(shardIdx);
      return v instanceof Promise ? await v : v;
    }
    if (typeof fetch !== 'function') return null;
    const pad = String(shardIdx).padStart(2, '0');
    const url = `${getBasePrefix()}database/dict_shards/core_${pad}.json`;
    const p = fetch(url)
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data && typeof data === 'object') {
          _shardCache.set(shardIdx, data);
          return data;
        }
        _shardCache.delete(shardIdx);
        return null;
      })
      .catch(() => {
        _shardCache.delete(shardIdx);
        return null;
      });
    _shardCache.set(shardIdx, p);
    return p;
  }

  async function lookupInShardsAsync(rawQuery) {
    const q = cleanQuery(rawQuery);
    if (!q) return null;
    const candidates = generateCandidates(q);
    // Also add 1-char okurigana completions for 2+ char kanji stems
    if (q.length >= 2 && /^[\u4e00-\u9fff々]+$/.test(q)) {
      ['ち', 'き', 'み', 'り', 'い', 'う', 'く', 'す', 'つ', 'ぬ', 'ぶ', 'む', 'る'].forEach(ok => {
        if (!candidates.includes(q + ok)) candidates.push(q + ok);
      });
    }
    // Fetch only needed shards (deduped, max 4 shards)
    const shardIds = [];
    for (let i = 0; i < candidates.length && shardIds.length < 4; i++) {
      const sid = fnv1aShard(candidates[i]);
      if (!shardIds.includes(sid)) shardIds.push(sid);
    }
    await Promise.all(shardIds.map(loadCoreShard));

    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      const sh = _shardCache.get(fnv1aShard(cand));
      if (sh && !(sh instanceof Promise) && sh[cand]) {
        const rec = sh[cand]; // [reading, [en...], pos?, level?]
        const entry = {
          w: cand,
          r: rec[0] || '',
          m: Array.isArray(rec[1]) ? rec[1] : [],
          zh: [],
          fr: [],
          p: rec[2] || '',
          l: rec[3] || '',
          fromShard: true
        };
        if (entry.m.length > 0) {
          // Attach student's active language translation if pack loaded
          const activeLang = getActiveStudentLang();
          if (activeLang !== 'en') {
            const tr = await getTranslationAsync(cand, entry, activeLang);
            if (tr) {
              if (activeLang.startsWith('zh')) entry.zh = [tr];
              else if (activeLang === 'fr') entry.fr = [tr];
              entry._nativeTrans = tr;
              entry._nativeLang = activeLang;
            }
          }
          // Cache into memory index for instant subsequent lookup
          injectEntryIntoMemory(entry);
          return entry;
        }
      }
    }
    return null;
  }

  // ---- LocalStorage persistence for auto-added words ----
  function loadAutoAddedEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const bl = new Set(getBlocklist());
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter(e => e && e.w && !bl.has(e.w) && Array.isArray(e.m) && e.m.length > 0)
        : [];
    } catch (e) {
      return [];
    }
  }

  function saveAutoAddedEntries(list) {
    try {
      const trimmed = (Array.isArray(list) ? list : []).slice(0, MAX_AUTO_ENTRIES);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      if (_syncChannel) {
        _syncChannel.postMessage({ type: 'auto_dict_updated', ts: Date.now() });
      }
    } catch (e) {}
  }

  function injectEntryIntoMemory(entry) {
    if (!entry || !entry.w) return;
    if (!Array.isArray(window.DICT_DATA)) {
      window.DICT_DATA = [];
    }
    const existing = _byWord.get(entry.w);
    if (!existing) {
      window.DICT_DATA.unshift(entry);
      _byWord.set(entry.w, entry);
      if (entry.r) {
        const list = _byReading.get(entry.r) || [];
        list.unshift(entry);
        _byReading.set(entry.r, list);
      }
      _indexedBaseLen = window.DICT_DATA.length;
    } else if ((!existing.m || existing.m.length === 0) && entry.m && entry.m.length > 0) {
      existing.m = entry.m;
      if (!existing.r && entry.r) existing.r = entry.r;
    }
  }

  function injectStoredEntriesIntoDictData() {
    // 辞書未検索のページでは9万語インデックスを初回起動時に回さず遅延構築する（メインスレッド停止防止 FIX-176）
    if (_byWord.size === 0) {
      _indexedBaseLen = -1;
      return;
    }
    ensureIndex();
    const stored = loadAutoAddedEntries();
    for (let i = stored.length - 1; i >= 0; i--) {
      injectEntryIntoMemory(stored[i]);
    }
  }

  function ensureIndex() {
    const arr = Array.isArray(window.DICT_DATA) ? window.DICT_DATA : [];
    if (_indexedBaseLen === arr.length && _byWord.size > 0) return;

    _byWord = new Map();
    _byReading = new Map();

    const stored = loadAutoAddedEntries();
    const baseSet = new Set();
    for (let i = 0; i < arr.length; i++) {
      const d = arr[i];
      if (!d || !d.w) continue;
      baseSet.add(d.w);
    }
    if (stored.length > 0 && Array.isArray(window.DICT_DATA)) {
      for (let i = stored.length - 1; i >= 0; i--) {
        const s = stored[i];
        if (s && s.w && !baseSet.has(s.w)) {
          window.DICT_DATA.unshift(s);
          baseSet.add(s.w);
        }
      }
    }

    const finalArr = Array.isArray(window.DICT_DATA) ? window.DICT_DATA : stored;
    for (let i = 0; i < finalArr.length; i++) {
      const d = finalArr[i];
      if (!d || !d.w) continue;
      if (!_byWord.has(d.w)) _byWord.set(d.w, d);
      if (d.r) {
        let rList = _byReading.get(d.r);
        if (!rList) {
          rList = [];
          _byReading.set(d.r, rList);
        }
        rList.push(d);
      }
    }

    if (Array.isArray(window.MODERN_SLANG_DATA)) {
      for (let i = window.MODERN_SLANG_DATA.length - 1; i >= 0; i--) {
        const s = window.MODERN_SLANG_DATA[i];
        if (!s || !s.w) continue;
        if (Array.isArray(window.DICT_DATA) && !baseSet.has(s.w)) {
          window.DICT_DATA.unshift(s);
          baseSet.add(s.w);
        }
        if (!_byWord.has(s.w)) _byWord.set(s.w, s);
      }
    }

    _indexedBaseLen = Array.isArray(window.DICT_DATA) ? window.DICT_DATA.length : 0;
  }

  // Re-merge auto-added entries & MODERN_SLANG_DATA when async database/dictionary_data.js finishes loading
  try {
    if (typeof document !== 'undefined') {
      const bindDictScriptLoad = () => {
        const scripts = document.querySelectorAll('script[src*="dictionary_data.js"]');
        scripts.forEach((sc) => {
          if (sc.__smartDictLoadBound) return;
          sc.__smartDictLoadBound = true;
          sc.addEventListener('load', () => {
            _indexedBaseLen = -1;
            ensureIndex();
          });
        });
      };
      bindDictScriptLoad();
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindDictScriptLoad, { once: true });
      }
    }
  } catch (e) {}

  // ---- Deinflection & Candidate Generation ----
  function generateCandidates(word) {
    const out = [];
    const push = (w) => { if (w && !out.includes(w)) out.push(w); };
    push(word);

    const verbReplacements = [
      ['ませんでした', ['る', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む']],
      ['ました', ['る', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む']],
      ['ません', ['る', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む']],
      ['ています', ['る', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む']],
      ['ている', ['る', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む']],
      ['ていた', ['る', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む']],
      ['でいます', ['ぐ', 'ぬ', 'ぶ', 'む']],
      ['でいる', ['ぐ', 'ぬ', 'ぶ', 'む']],
      ['なかった', ['る', 'い', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む']],
      ['くなかった', ['い']],
      ['くない', ['い']],
      ['かった', ['い']],
      ['くて', ['い']],
      ['ます', ['る', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む']],
      ['った', ['う', 'つ', 'る', 'く']],
      ['って', ['う', 'つ', 'る', 'く']],
      ['いた', ['く', 'す']],
      ['いて', ['く', 'す']],
      ['いだ', ['ぐ']],
      ['いで', ['ぐ']],
      ['んだ', ['ぬ', 'ぶ', 'む']],
      ['んで', ['ぬ', 'ぶ', 'む']],
      ['した', ['す', 'する']],
      ['して', ['す', 'する']],
      ['しない', ['する']],
      ['される', ['する']],
      ['された', ['する']],
      ['させる', ['する']],
      ['できる', ['する']],
      ['ない', ['る', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む']],
      ['たい', ['る', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む']],
      ['た', ['る']],
      ['て', ['る']],
      ['れば', ['る', 'う', 'く', 'ぐ', 'す', 'つ', 'ぬ', 'ぶ', 'む']],
      ['られる', ['る']],
      ['られた', ['る']]
    ];

    for (let i = 0; i < verbReplacements.length; i++) {
      const [sfx, repls] = verbReplacements[i];
      if (word.endsWith(sfx) && word.length > sfx.length) {
        const stem = word.slice(0, -sfx.length);
        if (sfx === 'ます' || sfx === 'ました' || sfx === 'ません' || sfx === 'ませんでした' || sfx === 'たい') {
          push(stem + 'る');
          const lastCh = stem.slice(-1);
          const iToU = { い: 'う', き: 'く', ぎ: 'ぐ', し: 'す', ち: 'つ', に: 'ぬ', び: 'ぶ', み: 'む', り: 'る' };
          if (iToU[lastCh]) push(stem.slice(0, -1) + iToU[lastCh]);
          if (stem.endsWith('し') && stem.length >= 2) {
            push(stem.slice(0, -1));
            push(stem.slice(0, -1) + 'する');
          }
        }
        if (sfx === 'ない' || sfx === 'なかった') {
          push(stem + 'る');
          const lastCh = stem.slice(-1);
          const aToU = { わ: 'う', か: 'く', が: 'ぐ', さ: 'す', た: 'つ', な: 'ぬ', ば: 'ぶ', ま: 'む', ら: 'る' };
          if (aToU[lastCh]) push(stem.slice(0, -1) + aToU[lastCh]);
        }
        for (let r = 0; r < repls.length; r++) push(stem + repls[r]);
        if (stem.length >= 2) push(stem);
      }
    }

    const stripSuffixes = [
      '的に', '的な', '的', 'とか', 'など', 'から', 'まで', 'より', 'だけ', 'ほど', 'くらい', 'ぐらい',
      'する', 'した', 'して', 'され', 'な', 'だ', 'に', 'を', 'の', 'が', 'は', 'で', 'と', 'へ', 'も', 'さ', 'く'
    ];
    for (let i = 0; i < stripSuffixes.length; i++) {
      const sfx = stripSuffixes[i];
      if (word.endsWith(sfx) && word.length > sfx.length) {
        const stem = word.slice(0, -sfx.length);
        if (stem.length >= 1) push(stem);
      }
    }

    if ((word.startsWith('お') || word.startsWith('ご')) && word.length >= 3) {
      push(word.slice(1));
    }

    const hira = katakanaToHiragana(word);
    if (hira !== word) push(hira);
    return out;
  }

  function normalizeAuxMatch(obj, sourceLabel) {
    if (!obj) return null;
    const w = cleanQuery(obj.w || obj.word || obj.term || '');
    if (!w) return null;
    const r = cleanQuery(obj.r || obj.reading || '');
    let m = [];
    if (Array.isArray(obj.m)) m = obj.m;
    else if (Array.isArray(obj.meanings)) m = obj.meanings;
    else if (obj.meaning && typeof obj.meaning === 'object') {
      if (obj.meaning.en) m.push(obj.meaning.en);
      if (obj.meaning.ja && obj.meaning.ja !== w && m.length === 0) m.push(obj.meaning.ja);
    } else if (typeof obj.meaning === 'string' && obj.meaning.trim()) {
      m = [obj.meaning.trim()];
    }
    m = m.filter(x => x && !isBrokenMeaning(x, w));
    if (m.length === 0) return null;

    let zh = Array.isArray(obj.zh) ? obj.zh : [];
    if (zh.length === 0 && obj.meaning && typeof obj.meaning === 'object') {
      if (obj.meaning.zh_TW) zh = [obj.meaning.zh_TW];
      else if (obj.meaning.zh_CN) zh = [obj.meaning.zh_CN];
    }
    if (zh.length === 0 && obj.meaning_zh_TW) zh = [obj.meaning_zh_TW];

    let fr = Array.isArray(obj.fr) ? obj.fr : [];
    if (fr.length === 0 && obj.meaning && typeof obj.meaning === 'object' && obj.meaning.fr) {
      fr = [obj.meaning.fr];
    }

    return {
      w: w, r: r === w ? '' : r, m: m, zh: zh, fr: fr,
      p: obj.p || '', l: obj.l || obj.levelCode || obj.level || '',
      autoAdded: !!obj.autoAdded, _source: sourceLabel || 'dict'
    };
  }

  function lookupInAuxDbs(candidates, hintReading) {
    if (window.JLPT_VOCAB && typeof window.JLPT_VOCAB === 'object') {
      const levels = ['N5', 'N4', 'N3', 'N2', 'N1'];
      for (let c = 0; c < candidates.length; c++) {
        const cand = candidates[c];
        let best = null;
        for (let li = 0; li < levels.length; li++) {
          const lv = levels[li];
          const list = window.JLPT_VOCAB[lv];
          if (!Array.isArray(list)) continue;
          for (let i = 0; i < list.length; i++) {
            const it = list[i];
            if (it && (it.word === cand || it.reading === cand)) {
              const norm = normalizeAuxMatch(Object.assign({}, it, { l: lv }), 'jlpt');
              if (!norm) continue;
              if (hintReading && norm.r === hintReading) return norm;
              if (!best) best = norm;
            }
          }
        }
        if (best) return best;
      }
    }
    if (Array.isArray(window.JLPT_ALL_GRAMMAR_DICT)) {
      for (let c = 0; c < candidates.length; c++) {
        const cand = candidates[c];
        const g = window.JLPT_ALL_GRAMMAR_DICT.find(
          it => it && (cleanQuery(it.term) === cand || it.reading === cand)
        );
        if (g) {
          const norm = normalizeAuxMatch(g, 'grammar');
          if (norm) return norm;
        }
      }
    }
    const pools = [window.CLASS_VOCAB_DATA, window.INITIAL_VOCAB_DATA];
    for (let pi = 0; pi < pools.length; pi++) {
      const pool = pools[pi];
      if (!Array.isArray(pool)) continue;
      for (let c = 0; c < candidates.length; c++) {
        const cand = candidates[c];
        const hit = pool.find(it => it && cleanQuery(it.word) === cand);
        if (hit) {
          const norm = normalizeAuxMatch(hit, 'curriculum');
          if (norm) return norm;
        }
      }
    }
    return null;
  }

  // ---- Layer 1: Main Local Lookup (Synchronous, O(1)) ----
  function lookupLocal(rawQuery, hintReading) {
    ensureIndex();
    const q = cleanQuery(rawQuery);
    if (!q) return null;

    const candidates = generateCandidates(q);

    for (let i = 0; i < candidates.length; i++) {
      const hit = _byWord.get(candidates[i]);
      if (hit && Array.isArray(hit.m) && hit.m.length > 0) return hit;
    }

    for (let i = 0; i < candidates.length; i++) {
      const rList = _byReading.get(candidates[i]);
      if (rList && rList.length > 0) {
        if (hintReading) {
          const exactR = rList.find(d => d.r === hintReading);
          if (exactR) return exactR;
        }
        return rList[0];
      }
    }

    const auxHit = lookupInAuxDbs(candidates, hintReading);
    if (auxHit) return auxHit;

    if (q.length >= 2 && /^[\u4e00-\u9fff々]+$/.test(q)) {
      const commonOkuri = ['ち', 'き', 'み', 'り', 'い', 'う', 'く', 'す', 'つ', 'ぬ', 'ぶ', 'む', 'る', 'え', 'し', 'じ', 'せ', 'て', 'ね', 'べ', 'め', 'れ', 'か', 'さ', 'た', 'な', 'ば', 'ま', 'ら'];
      for (let i = 0; i < commonOkuri.length; i++) {
        const hit = _byWord.get(q + commonOkuri[i]);
        if (hit && Array.isArray(hit.m) && hit.m.length > 0) return hit;
      }
      const arr = Array.isArray(window.DICT_DATA) ? window.DICT_DATA : [];
      for (let i = 0; i < arr.length; i++) {
        const d = arr[i];
        if (d && d.w && d.w.length <= q.length + 2 && d.w.startsWith(q) && Array.isArray(d.m) && d.m.length > 0) {
          if (/^[\u3040-\u309f]+$/.test(d.w.slice(q.length))) return d;
        }
      }
    }
    return null;
  }

  function findRelatedLocal(rawQuery, limit) {
    ensureIndex();
    const q = cleanQuery(rawQuery);
    if (!q || q.length < 2) return [];
    const maxN = limit || 5;
    const out = [];
    const seen = new Set([q]);
    const arr = Array.isArray(window.DICT_DATA) ? window.DICT_DATA : [];
    for (let i = 0; i < arr.length && out.length < maxN; i++) {
      const d = arr[i];
      if (!d || !d.w || seen.has(d.w)) continue;
      if (d.w.includes(q) && Array.isArray(d.m) && d.m.length > 0) {
        seen.add(d.w);
        out.push(d);
      }
    }
    return out;
  }

  // ---- Layer 3: Online Dictionary Auto-Fetch (Workers R2 Cache Relay -> Jotoba fallback) with 5-Gate Safety ----
  const TABITO_API_BASE = (typeof window !== 'undefined' && window.TABITO_API_BASE_URL)
    ? String(window.TABITO_API_BASE_URL).replace(/\/+$/, '')
    : 'https://api.tabitojapanese.com';
  const SHARED_DICT_TTL_KEY = 'haku_shared_dict_r2_ts_v1';
  const SHARED_DICT_TTL_MS = 6 * 60 * 60 * 1000; // 6-hour client TTL cache

  async function fetchFromJotoba(word) {
    try {
      let data = null;
      // 1) Prefer Cloudflare Workers R2 permanent cache relay (0 Jotoba 429 rate-limit risk at 10k scale)
      if (!isE2ESandbox()) {
        try {
          const c1 = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const t1 = c1 ? setTimeout(() => c1.abort(), 5500) : null;
          const r1 = await fetch(`${TABITO_API_BASE}/api/dict/lookup?q=${encodeURIComponent(word)}`, {
            method: 'GET',
            signal: c1 ? c1.signal : undefined
          });
          if (t1) clearTimeout(t1);
          if (r1 && r1.ok) {
            const j1 = await r1.json();
            if (j1 && j1.ok && Array.isArray(j1.words)) data = j1;
          }
        } catch (e) {}
      }

      // 2) Fallback to direct Jotoba API only if Workers relay is unavailable
      if (!data) {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), 7000) : null;
        const resp = await fetch('https://jotoba.de/api/search/words', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: word, language: 'English', no_english: false }),
          signal: controller ? controller.signal : undefined
        });
        if (timer) clearTimeout(timer);
        if (!resp.ok) return null;
        data = await resp.json();
      }
      const words = Array.isArray(data && data.words) ? data.words : [];
      if (words.length === 0) return null;

      const candidates = generateCandidates(word);
      let picked = words.find(
        w => w.reading && (candidates.includes(w.reading.kanji) || candidates.includes(w.reading.kana))
      );
      if (!picked) {
        const first = words[0];
        const fk = (first.reading && (first.reading.kanji || first.reading.kana)) || '';
        if (fk && (fk === word || fk.startsWith(word) || word.startsWith(fk))) {
          picked = first;
        }
      }
      if (!picked || !picked.reading) return null;

      const headword = picked.reading.kanji || picked.reading.kana || word;
      const reading = picked.reading.kana || '';
      const glosses = [];
      const miscTags = [];
      let posCode = '';
      (picked.senses || []).forEach(s => {
        if (Array.isArray(s.misc)) {
          s.misc.forEach(t => miscTags.push(typeof t === 'string' ? t : JSON.stringify(t)));
        }
        if (s.information) miscTags.push(String(s.information));
        if (!posCode && Array.isArray(s.pos) && s.pos.length > 0) {
          const p0 = s.pos[0];
          const pk = typeof p0 === 'string' ? p0 : Object.keys(p0 || {})[0];
          if (pk && POS_MAP_JOTOBA[pk]) posCode = POS_MAP_JOTOBA[pk];
        }
        (s.glosses || []).forEach(g => {
          const gt = String(g || '').trim();
          if (gt && glosses.length < 5 && !glosses.includes(gt)) glosses.push(gt);
        });
      });
      if (glosses.length === 0) return null;

      let lvl = '';
      if (picked.jlpt && /^N[1-5]$/i.test(String(picked.jlpt))) lvl = String(picked.jlpt).toUpperCase();
      else if (typeof picked.jlpt === 'number' && picked.jlpt >= 1 && picked.jlpt <= 5) lvl = 'N' + picked.jlpt;

      return {
        entry: {
          w: headword,
          r: reading === headword ? '' : reading,
          m: glosses,
          zh: [], fr: [], p: posCode, l: lvl,
          autoAdded: true,
          addedSource: 'jotoba',
          addedAt: new Date().toISOString()
        },
        miscTags: miscTags
      };
    } catch (e) {
      return null;
    }
  }

  async function fetchFromEnWiktionary(word) {
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 6000) : null;
      const resp = await fetch(
        'https://en.wiktionary.org/api/rest_v1/page/definition/' + encodeURIComponent(word),
        { signal: controller ? controller.signal : undefined }
      );
      if (timer) clearTimeout(timer);
      if (!resp.ok) return null;
      const data = await resp.json();
      const ja = data && data.ja;
      if (!Array.isArray(ja) || ja.length === 0) return null;
      const defs = [];
      ja.forEach(sec => {
        (sec.definitions || []).forEach(d => {
          const txt = stripHtmlAndRuby(d.definition || '').replace(/\s+/g, ' ').trim();
          if (txt && defs.length < 4 && !defs.includes(txt)) defs.push(txt);
        });
      });
      if (defs.length === 0) return null;
      return {
        entry: {
          w: word, r: '', m: defs, zh: [], fr: [], p: '', l: '',
          autoAdded: true, addedSource: 'wiktionary_en', addedAt: new Date().toISOString()
        },
        miscTags: []
      };
    } catch (e) {
      return null;
    }
  }

  async function fetchFromJaWiktionary(word) {
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 6000) : null;
      const url =
        'https://ja.wiktionary.org/w/api.php?action=query&titles=' +
        encodeURIComponent(word) +
        '&prop=extracts&explaintext=1&exchars=320&format=json&origin=*';
      const resp = await fetch(url, { signal: controller ? controller.signal : undefined });
      if (timer) clearTimeout(timer);
      if (!resp.ok) return null;
      const data = await resp.json();
      const pages = (data && data.query && data.query.pages) || {};
      const page = Object.values(pages)[0];
      if (!page || page.missing !== undefined || !page.extract) return null;
      const lines = String(page.extract)
        .split('\n')
        .map(l => l.trim())
        .filter(l => l && !l.startsWith('==') && l.length >= 4 && l.length <= 140);
      if (lines.length === 0) return null;
      return {
        entry: {
          w: word, r: '', m: lines.slice(0, 2), zh: [], fr: [], p: '', l: '',
          autoAdded: true, addedSource: 'wiktionary_ja', addedAt: new Date().toISOString()
        },
        miscTags: []
      };
    } catch (e) {
      return null;
    }
  }

  // ---- Firestore Cloud Sync (Student doc + Shared Dictionary Timing A + Blocklist) ----
  function toFsVal(val) {
    if (val === null || val === undefined) return { nullValue: null };
    if (typeof val === 'string') return { stringValue: val };
    if (typeof val === 'boolean') return { booleanValue: val };
    if (typeof val === 'number') return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
    if (Array.isArray(val)) return val.length === 0 ? { arrayValue: {} } : { arrayValue: { values: val.map(toFsVal) } };
    if (typeof val === 'object') {
      const fields = {};
      Object.keys(val).forEach(k => { if (val[k] !== undefined) fields[k] = toFsVal(val[k]); });
      return { mapValue: { fields } };
    }
    return { stringValue: String(val) };
  }

  function fromFsVal(v) {
    if (!v || typeof v !== 'object') return null;
    if ('stringValue' in v) return v.stringValue;
    if ('booleanValue' in v) return Boolean(v.booleanValue);
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('arrayValue' in v) return Array.isArray(v.arrayValue && v.arrayValue.values) ? v.arrayValue.values.map(fromFsVal) : [];
    if ('mapValue' in v) {
      const f = (v.mapValue && v.mapValue.fields) || {};
      const o = {};
      Object.keys(f).forEach(k => { o[k] = fromFsVal(f[k]); });
      return o;
    }
    return null;
  }

  function sharedDocIdFor(word) {
    return 'w_' + encodeURIComponent(word).replace(/%/g, '_').slice(0, 120);
  }

  async function syncAutoDictToCloud(newEntry, allowSharedPublish) {
    if (isE2ESandbox()) return false;
    if (!window.UserProgress || typeof window.UserProgress.getCurrentStudentId !== 'function') return false;
    const sid = window.UserProgress.getCurrentStudentId();
    if (!sid || sid === 'guest') return false;
    if (typeof window.UserProgress.getRestIdToken !== 'function') return false;

    try {
      const token = await window.UserProgress.getRestIdToken(sid);
      if (!token) return false;

      const compactEntry = {
        w: newEntry.w,
        r: newEntry.r || '',
        m: Array.isArray(newEntry.m) ? newEntry.m.slice(0, 4) : [],
        zh: Array.isArray(newEntry.zh) ? newEntry.zh.slice(0, 2) : [],
        fr: Array.isArray(newEntry.fr) ? newEntry.fr.slice(0, 2) : [],
        p: newEntry.p || '',
        l: newEntry.l || '',
        addedSource: newEntry.addedSource || 'auto',
        addedAt: newEntry.addedAt || new Date().toISOString(),
        addedBy: sid
      };

      // 1. Always merge into the student's own Firestore doc
      const studentUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/students/${encodeURIComponent(sid)}`;
      let mergedList = loadAutoAddedEntries();
      try {
        const getResp = await fetch(studentUrl, { headers: { Authorization: `Bearer ${token}` } });
        if (getResp.ok) {
          const doc = await getResp.json();
          const existingCloud = doc && doc.fields && doc.fields.autoDictEntries ? fromFsVal(doc.fields.autoDictEntries) : [];
          if (Array.isArray(existingCloud)) {
            const byW = new Map();
            existingCloud.forEach(e => { if (e && e.w && !isBlocklisted(e.w)) byW.set(e.w, e); });
            mergedList.forEach(e => { if (e && e.w && !isBlocklisted(e.w)) byW.set(e.w, e); });
            byW.set(compactEntry.w, compactEntry);
            mergedList = Array.from(byW.values()).slice(0, 500);
          }
        }
      } catch (e) {}

      await fetch(`${studentUrl}?updateMask.fieldPaths=autoDictEntries`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            autoDictEntries: toFsVal(mergedList.map(e => ({
              w: e.w, r: e.r || '', m: Array.isArray(e.m) ? e.m.slice(0, 4) : [],
              zh: Array.isArray(e.zh) ? e.zh.slice(0, 2) : [], fr: Array.isArray(e.fr) ? e.fr.slice(0, 2) : [],
              p: e.p || '', l: e.l || '', addedSource: e.addedSource || 'auto',
              addedAt: e.addedAt || '', addedBy: e.addedBy || sid
            })))
          }
        })
      });

      // 2. Timing A: Publish to shared_dictionary (Firestore + Workers R2 static cache) ONLY if passed all 5 strict safety gates
      if (allowSharedPublish) {
        try {
          const sharedUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/shared_dictionary/${sharedDocIdFor(compactEntry.w)}`;
          await fetch(sharedUrl, {
            method: 'PATCH',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fields: {
                w: toFsVal(compactEntry.w),
                r: toFsVal(compactEntry.r),
                m: toFsVal(compactEntry.m),
                zh: toFsVal(compactEntry.zh),
                fr: toFsVal(compactEntry.fr),
                p: toFsVal(compactEntry.p),
                l: toFsVal(compactEntry.l),
                addedSource: toFsVal(compactEntry.addedSource),
                addedAt: toFsVal(compactEntry.addedAt),
                addedBy: toFsVal(sid),
                safetyVerified: toFsVal(true)
              }
            })
          });
        } catch (e) {}
        try {
          await fetch(`${TABITO_API_BASE}/api/dict/publish`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ entry: compactEntry })
          });
        } catch (e) {}
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  async function deleteFromSharedCloudAndBlock(word) {
    const w = cleanQuery(word);
    if (!w) return false;
    addToBlocklist(w);
    const next = loadAutoAddedEntries().filter(e => e.w !== w);
    saveAutoAddedEntries(next);

    if (isE2ESandbox()) return true;
    try {
      const sid = (window.UserProgress && window.UserProgress.getCurrentStudentId) ? window.UserProgress.getCurrentStudentId() : 'haku';
      const token = (window.UserProgress && window.UserProgress.getRestIdToken) ? await window.UserProgress.getRestIdToken(sid) : null;
      if (!token) return true;
      const sharedUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/shared_dictionary/${sharedDocIdFor(w)}`;
      await fetch(sharedUrl, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      const blUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/shared_dictionary_blocklist/${sharedDocIdFor(w)}`;
      await fetch(blUrl, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { w: toFsVal(w), blockedAt: toFsVal(new Date().toISOString()) } })
      });
      try {
        // Workers /api/dict/block requires Google/Email Owner/Teacher token (TabitoPlatformV2), not V1 @haku.local token
        let workerToken = token;
        try {
          const v2 = (typeof window !== 'undefined') ? window.TabitoPlatformV2 : null;
          if (v2 && typeof v2.isRealGoogleOrEmailUser === 'function' && v2.isRealGoogleOrEmailUser()) {
            const getV2Tok = typeof v2.getIdToken === 'function'
              ? (f) => v2.getIdToken(f)
              : (v2.authAdapter && typeof v2.authAdapter.getIdToken === 'function' ? (f) => v2.authAdapter.getIdToken(f) : null);
            if (getV2Tok) {
              const v2Tok = await getV2Tok(true);
              if (v2Tok) workerToken = v2Tok;
            }
          }
        } catch (_) {}
        await fetch(`${TABITO_API_BASE}/api/dict/block`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${workerToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ word: w })
        });
      } catch (e) {}
    } catch (e) {}
    return true;
  }

  async function pullAutoDictFromCloud() {
    if (isE2ESandbox()) return 0;
    if (!window.UserProgress || typeof window.UserProgress.getCurrentStudentId !== 'function') return 0;
    const sid = window.UserProgress.getCurrentStudentId();
    if (!sid || sid === 'guest' || _cloudLoadedForStudent === sid) return 0;
    if (typeof window.UserProgress.getRestIdToken !== 'function') return 0;
    _cloudLoadedForStudent = sid;

    let pulled = [];
    let loadedSharedFromR2 = false;
    try {
      // 0. 10,000+ scale optimization: pull shared_dictionary + blocklist from 1 static R2 JSON via Workers
      //    (0 Firestore reads, $0 egress, 6-hour client TTL cache!)
      if (!_sharedLoaded) {
        _sharedLoaded = true;
        let withinTtl = false;
        try {
          const lastTs = Number(localStorage.getItem(SHARED_DICT_TTL_KEY) || '0');
          if (lastTs > 0 && (Date.now() - lastTs) < SHARED_DICT_TTL_MS && loadAutoAddedEntries().length > 0) {
            withinTtl = true;
            loadedSharedFromR2 = true;
          }
        } catch (e) {}

        if (!withinTtl) {
          try {
            const cR2 = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const tR2 = cR2 ? setTimeout(() => cR2.abort(), 5000) : null;
            const r2Resp = await fetch(`${TABITO_API_BASE}/api/dict/shared`, {
              method: 'GET',
              signal: cR2 ? cR2.signal : undefined
            });
            if (tR2) clearTimeout(tR2);
            if (r2Resp && r2Resp.ok) {
              const r2Json = await r2Resp.json();
              if (r2Json && r2Json.ok) {
                loadedSharedFromR2 = true;
                (Array.isArray(r2Json.blocklist) ? r2Json.blocklist : []).forEach(bw => {
                  if (bw) addToBlocklist(bw);
                });
                (Array.isArray(r2Json.entries) ? r2Json.entries : []).forEach(entry => {
                  if (entry && entry.w && !isBlocklisted(entry.w) && !BLOCKED_JA_TERM_RE.test(entry.w) && Array.isArray(entry.m) && entry.m.length > 0 && !BLOCKED_EN_DEF_RE.test(entry.m.join(' '))) {
                    entry.autoAdded = true;
                    pulled.push(entry);
                  }
                });
                try { localStorage.setItem(SHARED_DICT_TTL_KEY, String(Date.now())); } catch (e) {}
              }
            }
          } catch (e) {}
        }
      }

      const token = await window.UserProgress.getRestIdToken(sid);
      if (!token && pulled.length === 0) return 0;

      // 1. Pull student's own autoDictEntries (1 lightweight doc read only when signed in)
      if (token) {
        try {
          const studentUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/students/${encodeURIComponent(sid)}`;
          const resp = await fetch(studentUrl, { headers: { Authorization: `Bearer ${token}` } });
          if (resp.ok) {
            const doc = await resp.json();
            const arr = doc && doc.fields && doc.fields.autoDictEntries ? fromFsVal(doc.fields.autoDictEntries) : [];
            if (Array.isArray(arr)) pulled = pulled.concat(arr);
          }
        } catch (e) {}
      }

      // 2. Fallback to Firestore shared_dictionary ONLY if R2 static JSON was unreachable
      if (!loadedSharedFromR2 && token) {
        try {
          const blUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/shared_dictionary_blocklist?pageSize=200`;
          const blResp = await fetch(blUrl, { headers: { Authorization: `Bearer ${token}` } });
          if (blResp.ok) {
            const blJson = await blResp.json();
            (blJson.documents || []).forEach(d => {
              const bw = d && d.fields && fromFsVal(d.fields.w);
              if (bw) addToBlocklist(bw);
            });
          }
        } catch (e) {}
        try {
          const sharedUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/shared_dictionary?pageSize=300`;
          const sResp = await fetch(sharedUrl, { headers: { Authorization: `Bearer ${token}` } });
          if (sResp.ok) {
            const sJson = await sResp.json();
            (sJson.documents || []).forEach(d => {
              if (!d || !d.fields) return;
              const entry = {
                w: fromFsVal(d.fields.w),
                r: fromFsVal(d.fields.r) || '',
                m: fromFsVal(d.fields.m) || [],
                zh: fromFsVal(d.fields.zh) || [],
                fr: fromFsVal(d.fields.fr) || [],
                p: fromFsVal(d.fields.p) || '',
                l: fromFsVal(d.fields.l) || '',
                autoAdded: true,
                addedSource: fromFsVal(d.fields.addedSource) || 'shared',
                addedAt: fromFsVal(d.fields.addedAt) || '',
                addedBy: fromFsVal(d.fields.addedBy) || ''
              };
              if (entry.w && !isBlocklisted(entry.w) && !BLOCKED_JA_TERM_RE.test(entry.w) && Array.isArray(entry.m) && entry.m.length > 0 && !BLOCKED_EN_DEF_RE.test(entry.m.join(' '))) {
                pulled.push(entry);
              }
            });
          }
        } catch (e) {}
      }

      if (pulled.length > 0) {
        const current = loadAutoAddedEntries();
        const byW = new Map();
        current.forEach(e => { if (e && e.w && !isBlocklisted(e.w)) byW.set(e.w, e); });
        let addedCount = 0;
        pulled.forEach(e => {
          if (e && e.w && !isBlocklisted(e.w) && Array.isArray(e.m) && e.m.length > 0) {
            e.autoAdded = true;
            if (!byW.has(e.w)) addedCount++;
            byW.set(e.w, e);
            injectEntryIntoMemory(e);
          }
        });
        if (addedCount > 0) saveAutoAddedEntries(Array.from(byW.values()));
        return addedCount;
      }
    } catch (e) {}
    return 0;
  }

  // ---- Add a newly discovered word permanently into the app dictionary ----
  function addEntry(entry, opts) {
    if (!entry || !entry.w || !Array.isArray(entry.m) || entry.m.length === 0) return null;
    const clean = {
      w: cleanQuery(entry.w),
      r: cleanQuery(entry.r || ''),
      m: entry.m.map(x => String(x || '').trim()).filter(Boolean).slice(0, 5),
      zh: Array.isArray(entry.zh) ? entry.zh.filter(Boolean).slice(0, 3) : [],
      fr: Array.isArray(entry.fr) ? entry.fr.filter(Boolean).slice(0, 3) : [],
      p: entry.p || '',
      l: entry.l || '',
      autoAdded: true,
      addedSource: entry.addedSource || 'auto',
      addedAt: entry.addedAt || new Date().toISOString(),
      addedBy: (window.UserProgress && window.UserProgress.getCurrentStudentId)
        ? window.UserProgress.getCurrentStudentId()
        : 'guest'
    };
    if (!clean.w || clean.m.length === 0) return null;
    if (clean.r === clean.w) clean.r = '';

    injectEntryIntoMemory(clean);
    const list = loadAutoAddedEntries().filter(e => e.w !== clean.w);
    list.unshift(clean);
    saveAutoAddedEntries(list);

    if (!opts || opts.syncCloud !== false) {
      const allowShared = !!(opts && opts.allowSharedPublish) || clean.addedSource === 'teacher';
      syncAutoDictToCloud(clean, allowShared);
    }
    return clean;
  }

  // ---- Main 3-Layer Async Lookup: Core -> 64 Shards (219k JMdict) -> Online Self-Evolve ----
  async function lookupOrFetchAndAdd(rawQuery, hintReading) {
    const q = cleanQuery(rawQuery);
    if (!q) return { entry: null, autoAdded: false };

    // Layer 1: Instant local core lookup (~90k+ words + auto-added)
    const localHit = lookupLocal(q, hintReading);
    if (localHit) {
      const activeLang = getActiveStudentLang();
      if (activeLang !== 'en') {
        const tr = await getTranslationAsync(localHit.w, localHit, activeLang);
        if (tr) { localHit._nativeTrans = tr; localHit._nativeLang = activeLang; }
      }
      return { entry: localHit, autoAdded: false, source: localHit.autoAdded ? 'auto_cache' : 'builtin' };
    }

    // Layer 2: Full JMdict 219,330-entry 64-shard lookup (0.05s from app's own files!)
    const shardHit = await lookupInShardsAsync(q);
    if (shardHit) {
      return { entry: shardHit, autoAdded: false, source: 'jmdict_shard' };
    }

    // Layer 3: Self-evolving online lookup (only for words not even in 219k JMdict)
    if (!isSafeJapaneseTerm(q) || isE2ESandbox() || typeof fetch !== 'function') {
      return { entry: null, autoAdded: false };
    }
    if (_inFlightFetch.has(q)) return _inFlightFetch.get(q);

    const p = (async () => {
      try {
        let fetchedWrap = await fetchFromJotoba(q);
        if (!fetchedWrap) fetchedWrap = await fetchFromEnWiktionary(q);
        if (!fetchedWrap) fetchedWrap = await fetchFromJaWiktionary(q);

        if (fetchedWrap && fetchedWrap.entry && Array.isArray(fetchedWrap.entry.m) && fetchedWrap.entry.m.length > 0) {
          const fetched = fetchedWrap.entry;
          if (!fetched.r && hintReading) fetched.r = cleanQuery(hintReading);

          // Run 5-Gate Strict Safety Filter before adding to shared dictionary!
          const gate = checkSafetyForSharedDict(q, fetched, fetchedWrap.miscTags);
          if (!gate.ok && (gate.reason === 'gate3_jmdict_sensitive_tag' || gate.reason === 'gate4_ng_word_or_def' || gate.reason === 'gate5_teacher_blocklist')) {
            // Do NOT auto-add offensive/slur/sensitive words to app dictionary at all
            return { entry: null, autoAdded: false, blockedReason: gate.reason };
          }
          const saved = addEntry(fetched, { allowSharedPublish: gate.ok });
          if (saved && saved.w !== q && q.length >= 2 && isSafeJapaneseTerm(q) && !_byWord.has(q)) {
            injectEntryIntoMemory(Object.assign({}, saved, { w: q }));
          }
          return {
            entry: saved || fetched,
            autoAdded: true,
            sharedPublished: gate.ok,
            source: fetched.addedSource || 'online'
          };
        }
        return { entry: null, autoAdded: false };
      } finally {
        _inFlightFetch.delete(q);
      }
    })();

    _inFlightFetch.set(q, p);
    return p;
  }

  // ---- Method A: Open Google Translate with Student's Native Language Pre-Selected ----
  function getGoogleTranslateUrl(text, targetLangOverride) {
    const clean = stripHtmlAndRuby(text || '');
    const lang = normalizeLangCode(targetLangOverride || getActiveStudentLang());
    const tl = (SUPPORTED_LANGS[lang] && SUPPORTED_LANGS[lang].gtrans) || 'en';
    return `https://translate.google.com/?sl=ja&tl=${encodeURIComponent(tl)}&text=${encodeURIComponent(clean)}&op=translate`;
  }

  function openGoogleTranslate(text, targetLangOverride) {
    const clean = stripHtmlAndRuby(text || '');
    if (!clean) return;
    const url = getGoogleTranslateUrl(clean, targetLangOverride);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  // ---- Repair Mylist Item whose reading/meaning was missing or broken ----
  function repairMylistItem(item) {
    if (!item || !item.word) return item;
    const w = cleanQuery(item.word);
    if (!w) return item;
    const needsMeaning = isBrokenMeaning(item.meaning, w);
    const needsReading = isBrokenReading(item.reading, w);
    if (!needsMeaning && !needsReading) return item;

    const hit = lookupLocal(w, !needsReading ? item.reading : '');
    if (!hit) return item;

    const repaired = Object.assign({}, item);
    if (needsReading && hit.r) repaired.reading = hit.r;
    else if (repaired.reading === w && !hasKanji(w)) repaired.reading = w;

    if (needsMeaning && Array.isArray(hit.m) && hit.m.length > 0) {
      repaired.meaning = formatEntryMeaningForStudent(hit);
    }
    if (hit.l && (!repaired.level || repaired.level === 'フラッシュカード' || repaired.level === '辞書検索' || repaired.level === 'マイリスト')) {
      repaired.level = hit.l;
    }
    repaired._repairedFromDict = true;
    return repaired;
  }

  function formatEntryMeaningForStudent(entry, langOverride) {
    if (!entry) return '';
    const lang = normalizeLangCode(langOverride || getActiveStudentLang());
    const enStr = Array.isArray(entry.m) ? entry.m.slice(0, 4).join(', ') : String(entry.m || '');
    if (lang === 'en') return enStr;
    const nativeStr = entry._nativeTrans && entry._nativeLang === lang
      ? entry._nativeTrans
      : getTranslationSync(entry.w, entry, lang);
    if (nativeStr && enStr && nativeStr !== enStr) {
      return `${nativeStr} (${enStr})`;
    }
    return nativeStr || enStr;
  }

  // ---- Official Attribution & CC License Credits Block ----
  function getCreditsBannerHtml() {
    return `
      <div class="smart-dict-credits" style="margin-top:24px; padding:14px 18px; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:12px; font-size:0.74rem; color:#475569; line-height:1.65;">
        <div style="font-weight:800; color:#1E293B; margin-bottom:4px;">📜 辞書・漢字データ出典 ＆ ライセンス表記 (Data Attribution &amp; Licenses)</div>
        <div>
          • <strong>JMdict / KANJIDIC2</strong>: Property of the <a href="https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project" target="_blank" rel="noopener noreferrer" style="color:#0284C7;text-decoration:underline;">Electronic Dictionary Research and Development Group (EDRDG)</a> &amp; Jim Breen, used under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" style="color:#0284C7;text-decoration:underline;">CC BY-SA 4.0</a>.<br>
          • <strong>KanjiVG</strong> (漢字筆順SVG): Copyright © Ulrich Apel, used under <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer" style="color:#0284C7;text-decoration:underline;">CC BY-SA 3.0</a> (<a href="https://kanjivg.tagaini.net/" target="_blank" rel="noopener noreferrer" style="color:#0284C7;text-decoration:underline;">kanjivg.tagaini.net</a>).<br>
          • <strong>Wiktionary</strong> (via <a href="https://kaikki.org/" target="_blank" rel="noopener noreferrer" style="color:#0284C7;text-decoration:underline;">Kaikki.org</a>): Multilingual translations used under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" style="color:#0284C7;text-decoration:underline;">CC BY-SA 4.0</a>.<br>
          • <strong>KRDICT (한국어기초사전)</strong>: National Institute of Korean Language (국립국어원), lexical translations (no examples) used under <a href="https://creativecommons.org/licenses/by-sa/2.0/kr/" target="_blank" rel="noopener noreferrer" style="color:#0284C7;text-decoration:underline;">CC BY-SA 2.0 KR</a>.<br>
          • <strong>OpenCC</strong> (台灣標準繁體／香港繁體変換): Used under <a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noopener noreferrer" style="color:#0284C7;text-decoration:underline;">Apache License 2.0</a>.
        </div>
      </div>
    `;
  }

  // ---- Self-Evolving Dictionary Harvest (Review Notes & Flashcards: main words, similar words, related words, example words) ----
  function extractHarvestCandidates(vocabList) {
    const items = Array.isArray(vocabList) ? vocabList : [];
    const seen = new Map();
    const pushCand = (rawWord, rawReading, rawMeanings, isDirect) => {
      const w = cleanQuery(rawWord);
      if (!w || w.length < 2 || w.length > 16) return;
      if (!isSafeJapaneseTerm(w) || isBlocklisted(w)) return;
      const r = cleanQuery(rawReading || '');
      const meanings = Array.isArray(rawMeanings)
        ? rawMeanings.map(s => String(s || '').trim()).filter(Boolean)
        : (rawMeanings ? [String(rawMeanings).trim()].filter(Boolean) : []);
      const prev = seen.get(w);
      if (!prev) {
        seen.set(w, { word: w, reading: r, meanings, isDirect: !!isDirect });
      } else {
        if (!prev.reading && r) prev.reading = r;
        if (isDirect) prev.isDirect = true;
        if (meanings.length && !prev.meanings.length) prev.meanings = meanings;
      }
    };

    const parseTermWithReading = (text) => {
      const s = String(text || '').trim();
      if (!s) return;
      // e.g. "ふるさと納税（ふるさとのうぜい：自治体に寄付...）" or "課税（かぜい）"
      const m = s.match(/^([^\s（\(：:・／\/]+)[\s]*[（\(]([\u3040-\u309F\u30A0-\u30FFー・\s]+)(?:[：:].*)?[）\)]/);
      if (m) {
        pushCand(m[1], m[2], null, false);
        return;
      }
      // Split "専業主婦・専業主夫" or "A / B"
      s.split(/[・／\/、,]/).forEach(part => {
        const cleanPart = part.replace(/[（\(][^）\)]*[）\)]/g, '').trim();
        if (cleanPart && /[\u4E00-\u9FAF\u3400-\u4DBF\u30A0-\u30FF]/.test(cleanPart)) {
          pushCand(cleanPart, '', null, false);
        }
      });
    };

    const extractFromExampleHtml = (htmlStr) => {
      const s = String(htmlStr || '');
      if (!s) return;
      // 1) Explicit <ruby>ベース<rt>よみ</rt></ruby> pairs (2+ chars)
      const rubyRe = /<ruby>([\u4E00-\u9FAF\u3400-\u4DBF\u3040-\u309F\u30A0-\u30FFー]+)<rt>([\u3040-\u309F\u30A0-\u30FFー]+)<\/rt><\/ruby>/g;
      let rm;
      while ((rm = rubyRe.exec(s)) !== null) {
        if (rm[1] && rm[1].length >= 2) {
          pushCand(rm[1], rm[2], null, false);
        }
      }
      // 2) Contiguous kanji compounds (2-6 chars) after stripping <rt>
      const plain = stripHtmlAndRuby(s);
      const kanjiRe = /[\u4E00-\u9FAF\u3400-\u4DBF]{2,6}/g;
      let km;
      while ((km = kanjiRe.exec(plain)) !== null) {
        pushCand(km[0], '', null, false);
      }
    };

    items.forEach(v => {
      if (!v || typeof v !== 'object') return;
      const w = v.word || v.w || '';
      const r = v.reading || v.r || '';
      const enVal = (typeof v.en === 'string' && v.en)
        ? v.en
        : (v.meaning && typeof v.meaning === 'object' ? (v.meaning.en || '') : (typeof v.meaning === 'string' ? v.meaning : ''));
      const nativeVal = v.native || (v.meaning && typeof v.meaning === 'object' ? (v.meaning.zh_HK || v.meaning.zh_TW || v.meaning.ko || v.meaning.zh_CN || v.meaning.fr || '') : '');
      const directMeanings = [];
      if (enVal && !/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(enVal)) {
        enVal.split(/[,;\/]/).map(x => x.trim()).filter(Boolean).slice(0, 4).forEach(x => directMeanings.push(x));
      } else if (nativeVal) {
        directMeanings.push(nativeVal);
      }
      if (w) pushCand(w, r, directMeanings, true);

      // Similar words (compare[])
      if (Array.isArray(v.compare)) {
        v.compare.forEach(c => { if (c && c.term) parseTermWithReading(c.term); });
      }
      // Related words (array or TSV col 5 string)
      if (Array.isArray(v.related)) {
        v.related.forEach(rel => parseTermWithReading(rel));
      } else if (typeof v.related === 'string' && v.related.trim()) {
        const relStr = v.related;
        const pairRe = /([\u4E00-\u9FAF\u3400-\u4DBF\u3040-\u309F\u30A0-\u30FFー]{2,12})[（\(]([\u3040-\u309F\u30A0-\u30FFー]{2,20})(?:[：:].*?)?[）\)]/g;
        let pm;
        while ((pm = pairRe.exec(relStr)) !== null) {
          pushCand(pm[1], pm[2], null, false);
        }
        const vsRe = /([\u4E00-\u9FAF\u3400-\u4DBF\u30A0-\u30FF]{2,10})\s+vs\s+([\u4E00-\u9FAF\u3400-\u4DBF\u30A0-\u30FF]{2,10})/gi;
        let vm;
        while ((vm = vsRe.exec(relStr)) !== null) {
          pushCand(vm[1], '', null, false);
          pushCand(vm[2], '', null, false);
        }
      }
      // Example sentences (array or single string or card.example.ja)
      if (Array.isArray(v.examples)) {
        v.examples.forEach(ex => { if (ex && ex.jp) extractFromExampleHtml(ex.jp); });
      }
      if (v.exampleJa) extractFromExampleHtml(v.exampleJa);
      if (v.example && typeof v.example === 'object' && v.example.ja) extractFromExampleHtml(v.example.ja);
    });

    return Array.from(seen.values());
  }

  async function harvestLessonVocabulary(vocabList, opts) {
    const o = opts || {};
    const candidates = extractHarvestCandidates(vocabList);
    const result = { checked: candidates.length, alreadyKnown: 0, addedCount: 0, addedWords: [] };
    if (!candidates.length) {
      if (typeof o.onDone === 'function') o.onDone(result);
      return result;
    }

    ensureIndex();
    const maxOnline = Number(o.maxOnlineLookups || 25);
    let onlineCount = 0;

    for (const cand of candidates) {
      try {
        // Layer 1: Local core + already auto-added
        if (lookupLocal(cand.word, cand.reading)) {
          result.alreadyKnown++;
          continue;
        }
        // Layer 2: 219k JMdict 64-shard check (skip network in E2E sandbox)
        if (!isE2ESandbox()) {
          const shardHit = await lookupInShardsAsync(cand.word);
          if (shardHit) {
            result.alreadyKnown++;
            continue;
          }
        }
        // Not in dictionary yet!
        if (cand.isDirect && cand.meanings && cand.meanings.length > 0) {
          const draft = {
            w: cand.word,
            r: cand.reading || cand.word,
            m: cand.meanings,
            l: '授業',
            autoAdded: true,
            addedSource: 'teacher'
          };
          const gate = checkSafetyForSharedDict(cand.word, draft, []);
          if (gate.ok || (gate.reason !== 'gate3_jmdict_sensitive_tag' && gate.reason !== 'gate4_ng_word_or_def' && gate.reason !== 'gate5_teacher_blocklist')) {
            const saved = addEntry(draft, { allowSharedPublish: true, syncCloud: !isE2ESandbox() });
            if (saved) {
              result.addedCount++;
              result.addedWords.push(cand.word);
            }
          }
          continue;
        }
        // Related / similar / example words -> fetch online via 3-layer self-evolving lookup (5-gate safety filtered)
        if (!isE2ESandbox() && onlineCount < maxOnline) {
          onlineCount++;
          const res = await lookupOrFetchAndAdd(cand.word, cand.reading);
          if (res && res.autoAdded && res.entry) {
            result.addedCount++;
            result.addedWords.push(cand.word);
          } else if (res && res.entry) {
            result.alreadyKnown++;
          }
        }
      } catch (_) {}
    }

    if (typeof o.onDone === 'function') {
      try { o.onDone(result); } catch (_) {}
    }
    return result;
  }

  // ---- Auto-init ----
  function isDedicatedDictionaryPage() {
    try {
      return !!(typeof window !== 'undefined' && window.location && /\/dictionary\.html$/i.test(window.location.pathname || ''));
    } catch (e) { return false; }
  }

  // 初期表示を一切ブロックせず、表示完了後のアイドル時間に生徒が選んだ1言語の辞書パックだけを裏で先読み・キャッシュ準備 (FIX-177)
  let _idleLangPreloadTimer = null;
  function scheduleStudentLangPackIdlePreload(langCode) {
    if (isE2ESandbox()) return;
    const norm = normalizeLangCode(langCode || getActiveStudentLang());
    const meta = SUPPORTED_LANGS[norm];
    if (!meta || !meta.pack) return;
    if (_langPackCache.has(norm) || _langPackLoading.has(norm)) return;
    try {
      if (navigator && navigator.connection && navigator.connection.saveData) return;
    } catch (e) {}
    if (_idleLangPreloadTimer) clearTimeout(_idleLangPreloadTimer);
    const run = () => {
      if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(() => { loadLanguagePack(norm); }, { timeout: 4000 });
      } else {
        loadLanguagePack(norm);
      }
    };
    _idleLangPreloadTimer = setTimeout(run, 1800);
  }

  function initAutoDict() {
    injectStoredEntriesIntoDictData();
    const activeLang = getActiveStudentLang();
    if (activeLang !== 'en' && !isE2ESandbox()) {
      if (isDedicatedDictionaryPage()) {
        setTimeout(() => loadLanguagePack(activeLang), 250);
      } else {
        scheduleStudentLangPackIdlePreload(activeLang);
      }
    }
    setTimeout(pullAutoDictFromCloud, 800);
    if (window.AppAuth && typeof window.AppAuth.onAuthStateChanged === 'function') {
      window.AppAuth.onAuthStateChanged(function () {
        _cloudLoadedForStudent = null;
        const nextLang = getActiveStudentLang();
        if (nextLang !== 'en' && !isE2ESandbox()) {
          if (isDedicatedDictionaryPage()) loadLanguagePack(nextLang);
          else scheduleStudentLangPackIdlePreload(nextLang);
        }
        setTimeout(pullAutoDictFromCloud, 400);
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', function (e) {
        if (e && (e.key === STORAGE_KEY || e.key === BLOCKLIST_KEY)) {
          injectStoredEntriesIntoDictData();
        }
      });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initAutoDict);
    } else {
      initAutoDict();
    }
  }

  function getLoadedLangPack(langCode) {
    const norm = normalizeLangCode(langCode || getActiveStudentLang());
    return _langPackCache.get(norm) || null;
  }

  function detectDisplayLangForQuery(rawQ, langFilter, opts) {
    const studentLang = normalizeLangCode((opts && opts.studentLang) || getActiveStudentLang());
    const lf = String(langFilter || 'all').toLowerCase();
    if (lf === 'en') return 'en';
    if (lf === 'fr') return 'fr';
    if (lf === 'zh') {
      return (studentLang === 'zh_TW' || studentLang === 'zh_CN' || studentLang === 'zh_HK') ? studentLang : 'zh_TW';
    }
    const q = String(rawQ || '').trim();
    if (!q) return studentLang;
    // Script-based automatic detection
    if (/[\uAC00-\uD7AF\u3130-\u318F]/.test(q)) return 'ko';
    if (/[\u0E00-\u0E7F]/.test(q)) return 'th';
    if (/[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i.test(q) && /[ăđơưảãạằắẳẵặầấẩẫậẻẽẹềếểễệỉĩịỏõọồốổỗộờớởỡợủũụừứửữựỳỷỹỵ]/i.test(q)) return 'vi';
    if (/[àâçéèêëîïôùûüÿœæ]/i.test(q)) return 'fr';
    if (/[ñ¿¡]/i.test(q)) return 'es';
    if (/[äöüß]/i.test(q)) return 'de';
    // Hiragana / Katakana -> Japanese query -> show student's setting language
    if (/[\u3040-\u309f\u30a0-\u30ff]/.test(q)) return studentLang;
    // Pure CJK kanji: if caller noted it matched Chinese only (not Japanese headword), show zh; otherwise studentLang
    if (/[\u4e00-\u9fff々]/.test(q)) {
      if (opts && opts.matchedZhOnly) {
        return (studentLang === 'zh_TW' || studentLang === 'zh_CN' || studentLang === 'zh_HK') ? studentLang : 'zh_TW';
      }
      return studentLang;
    }
    // Latin script query (could be Romaji, English, French, Spanish, German, Indonesian, Vietnamese)
    if (/[a-zA-Z]/.test(q)) {
      if (opts && opts.matchedJaRomaji) return studentLang;
      if (opts && opts.matchedStudentPack) return studentLang;
      if (opts && opts.matchedFrOnly) return 'fr';
      if (opts && opts.matchedEn) return 'en';
      return (studentLang === 'fr' || studentLang === 'es' || studentLang === 'de' || studentLang === 'id' || studentLang === 'vi') ? studentLang : 'en';
    }
    return studentLang;
  }

  function getSingleLangMeanings(entry, displayLang) {
    const lang = normalizeLangCode(displayLang || getActiveStudentLang());
    const enList = (entry && Array.isArray(entry.m)) ? entry.m.filter(Boolean) : [];
    if (lang === 'en') {
      return { meanings: enList, lang: 'en', isFallbackEn: false };
    }
    const tr = getTranslationSync(entry && entry.w, entry, lang);
    if (tr && tr.trim()) {
      const parts = tr
        .split(/\s*(?:\/|／|;|；)\s*/)
        .map(s => s.trim())
        .filter(Boolean);
      const unique = [];
      for (let i = 0; i < parts.length; i++) {
        if (unique.indexOf(parts[i]) < 0) unique.push(parts[i]);
      }
      if (unique.length > 0) {
        return { meanings: unique, lang: lang, isFallbackEn: false };
      }
    }
    return { meanings: enList, lang: 'en', isFallbackEn: true };
  }

  function injectUnifiedSelectionToolbarStyle() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('haku-sel-toolbar-unified-style')) return;
    const style = document.createElement('style');
    style.id = 'haku-sel-toolbar-unified-style';
    style.textContent = [
      '.haku-sel-toolbar {',
      '  position: fixed;',
      '  z-index: 100002;',
      '  align-items: center;',
      '  gap: 2px;',
      '  padding: 4px 8px;',
      '  background: rgba(255, 255, 255, 0.98) !important;',
      '  color: #283655 !important;',
      '  border: 1px solid #DCE3EE !important;',
      '  border-radius: 999px !important;',
      '  box-shadow: 0 6px 18px rgba(40, 54, 85, 0.11) !important;',
      '  backdrop-filter: blur(8px);',
      '  -webkit-backdrop-filter: blur(8px);',
      '  white-space: nowrap;',
      '  max-width: calc(100vw - 16px);',
      '  box-sizing: border-box;',
      '  pointer-events: auto;',
      '}',
      '.haku-sel-toolbar::before {',
      '  content: "";',
      '  position: absolute;',
      '  bottom: -6px;',
      '  left: 50%;',
      '  transform: translateX(-50%);',
      '  width: 0; height: 0;',
      '  border-left: 6px solid transparent;',
      '  border-right: 6px solid transparent;',
      '  border-top: 6px solid #DCE3EE;',
      '  pointer-events: none;',
      '}',
      '.haku-sel-toolbar::after {',
      '  content: "";',
      '  position: absolute;',
      '  bottom: -5px;',
      '  left: 50%;',
      '  transform: translateX(-50%);',
      '  width: 0; height: 0;',
      '  border-left: 5px solid transparent;',
      '  border-right: 5px solid transparent;',
      '  border-top: 5px solid #FFFFFF;',
      '  pointer-events: none;',
      '}',
      '.haku-sel-toolbar .haku-sel-preview { display: none !important; }',
      '.haku-sel-toolbar .haku-sel-sep { display: inline-block; width: 1px; height: 15px; background: #E5EAF2; margin: 0 1px; flex-shrink: 0; }',
      '.haku-sel-toolbar .haku-sel-btn {',
      '  display: inline-flex; align-items: center; gap: 5px;',
      '  padding: 5.5px 10px; border-radius: 999px !important;',
      '  border: 1px solid transparent !important; background: transparent;',
      '  font-family: inherit; font-size: 12px; font-weight: 700; line-height: 1.15;',
      '  white-space: nowrap; cursor: pointer; box-shadow: none !important;',
      '  transition: background-color 0.14s ease, color 0.14s ease, transform 0.1s ease;',
      '}',
      '.haku-sel-toolbar .haku-sel-btn:active { transform: scale(0.97); }',
      '.haku-sel-toolbar .haku-sel-btn svg { flex-shrink: 0; }',
      '.haku-sel-toolbar .haku-sel-btn.is-dict { color: #283655 !important; }',
      '.haku-sel-toolbar .haku-sel-btn.is-dict:hover { background: #EEF2F8 !important; }',
      '.haku-sel-toolbar .haku-sel-btn.is-trans { color: #158094 !important; }',
      '.haku-sel-toolbar .haku-sel-btn.is-trans:hover { background: #E9F6F8 !important; }',
      '.haku-sel-toolbar .haku-sel-btn.is-save { color: #AE4D63 !important; }',
      '.haku-sel-toolbar .haku-sel-btn.is-save:hover { background: #FBF0F3 !important; }',
      '.haku-sel-toolbar .haku-sel-btn.is-save.is-saved { background: #FBF0F3 !important; color: #9E3D53 !important; }',
      '.haku-sel-toolbar .haku-lbl-full { display: inline; }',
      '.haku-sel-toolbar .haku-lbl-short { display: none; }',
      '@media (max-width: 640px) {',
      '  .haku-sel-toolbar { padding: 4px 6px; gap: 1px; }',
      '  .haku-sel-toolbar .haku-lbl-full { display: none !important; }',
      '  .haku-sel-toolbar .haku-lbl-short { display: inline !important; }',
      '  .haku-sel-toolbar .haku-sel-btn { padding: 5px 8px; gap: 4px; font-size: 12px; }',
      '}',
      '@media print { .haku-sel-toolbar { display: none !important; } }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function positionSelectionToolbar(toolbarEl, rect) {
    if (!toolbarEl || !rect) return;
    const vw = window.innerWidth || document.documentElement.clientWidth || 1024;
    const tbW = toolbarEl.offsetWidth || (vw <= 640 ? 196 : 330);
    const tbH = toolbarEl.offsetHeight || 38;
    const top = Math.max(8, rect.top - tbH - 10);
    const left = Math.max(8, Math.min(vw - tbW - 8, rect.left + (rect.width / 2) - (tbW / 2)));
    toolbarEl.style.top = Math.round(top) + 'px';
    toolbarEl.style.left = Math.round(left) + 'px';
  }

  if (typeof document !== 'undefined') {
    if (document.head) injectUnifiedSelectionToolbarStyle();
    else document.addEventListener('DOMContentLoaded', injectUnifiedSelectionToolbarStyle);
  }

  window.SmartDictionary = {
    version: '2.0.0',
    injectUnifiedSelectionToolbarStyle: injectUnifiedSelectionToolbarStyle,
    positionSelectionToolbar: positionSelectionToolbar,
    SUPPORTED_LANGS: SUPPORTED_LANGS,
    SHARD_COUNT: SHARD_COUNT,
    fnv1aShard: fnv1aShard,
    cleanQuery: cleanQuery,
    normalizeLangCode: normalizeLangCode,
    getActiveStudentLang: getActiveStudentLang,
    setPreferredLang: setPreferredLang,
    setDisplayLang: setPreferredLang,
    loadLanguagePack: loadLanguagePack,
    getLoadedLangPack: getLoadedLangPack,
    detectDisplayLangForQuery: detectDisplayLangForQuery,
    getSingleLangMeanings: getSingleLangMeanings,
    getTranslationSync: getTranslationSync,
    getLangMeaningSync: function (word, langOverride) {
      return getTranslationSync(word, null, langOverride);
    },
    getTranslationAsync: getTranslationAsync,
    isSafeJapaneseTerm: isSafeJapaneseTerm,
    checkSafetyForSharedDict: checkSafetyForSharedDict,
    isBlocklisted: isBlocklisted,
    getBlocklist: getBlocklist,
    isBrokenMeaning: isBrokenMeaning,
    isBrokenReading: isBrokenReading,
    generateCandidates: generateCandidates,
    ensureIndex: ensureIndex,
    lookupLocal: lookupLocal,
    lookupInShardsAsync: lookupInShardsAsync,
    findRelatedLocal: findRelatedLocal,
    lookupOrFetchAndAdd: lookupOrFetchAndAdd,
    extractHarvestCandidates: extractHarvestCandidates,
    harvestLessonVocabulary: harvestLessonVocabulary,
    addEntry: addEntry,
    getAutoAddedEntries: loadAutoAddedEntries,
    removeAutoAddedEntry: function (word) {
      const w = cleanQuery(word);
      const next = loadAutoAddedEntries().filter(e => e.w !== w);
      saveAutoAddedEntries(next);
      return next.length;
    },
    deleteFromSharedCloudAndBlock: deleteFromSharedCloudAndBlock,
    openGoogleTranslate: openGoogleTranslate,
    getGoogleTranslateUrl: getGoogleTranslateUrl,
    repairMylistItem: repairMylistItem,
    formatEntryMeaningForStudent: formatEntryMeaningForStudent,
    getCreditsBannerHtml: getCreditsBannerHtml,
    pullAutoDictFromCloud: pullAutoDictFromCloud,
    getTotalCount: function () {
      ensureIndex();
      return _byWord.size;
    }
  };
})();
