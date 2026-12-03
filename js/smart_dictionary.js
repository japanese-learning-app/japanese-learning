/**
 * Smart Self-Evolving Dictionary Engine (window.SmartDictionary)
 * -----------------------------------------------------------------
 * 1. 全ページ共通の高速・高精度日本語辞書検索（87,000+語内蔵辞書 + JLPT文法 + 授業語彙 + スラング）
 * 2. 活用形復元（deinflect）＋ <ruby>選択時の送り仮名欠け補完（例: 「面持」→「面持ち」）
 * 3. 未知語を生徒が調べた際に、無料公開辞書API（Jotoba / Wiktionary）から即時取得し、
 *    このアプリの内蔵辞書（window.DICT_DATA / localStorage / Firestoreクラウド）へ自動追加する自己進化エンジン
 * 4. 過去に「意味・解説が見つかりませんでした。」や読み欠けで保存されたマイリスト項目の自動修復
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'haku_auto_dict_entries_v1';
  const MAX_AUTO_ENTRIES = 2000;
  const FIREBASE_PROJECT_ID = 'japanese-learning-e8a53';

  const POS_MAP_JOTOBA = {
    Noun: 'n',
    Verb: 'v',
    Adjective: 'adj',
    Adverb: 'adv',
    Expression: 'exp',
    Conjunction: 'conj',
    Interjection: 'int',
    Pronoun: 'p'
  };

  let _indexedBaseLen = -1;
  let _byWord = new Map();
  let _byReading = new Map();
  let _inFlightFetch = new Map(); // word -> Promise
  let _cloudLoadedForStudent = null;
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

  function isSafeJapaneseTerm(term) {
    if (!term || typeof term !== 'string') return false;
    const t = term.trim();
    if (t.length < 1 || t.length > 20) return false;
    // Must contain at least one Japanese character (kanji/hiragana/katakana)
    if (!/[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9fff々]/.test(t)) return false;
    // Exclude URLs, emails, phone numbers, long digits, newlines
    if (/https?:\/\/|@|\d{4,}|[\r\n]/.test(t)) return false;
    return true;
  }

  function isBrokenMeaning(meaning, word) {
    const m = String(meaning || '').trim();
    const w = cleanQuery(word || '');
    if (!m) return true;
    if (m === w) return true;
    if (m.indexOf('意味・解説が見つかりませんでした') >= 0) return true;
    if (m === '（意味なし）' || m === '語彙メモ' || m === '会話特訓から保存' || m === 'Saved Word' || m === '—') return true;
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

  // ---- LocalStorage persistence for auto-added words ----
  function loadAutoAddedEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(e => e && e.w && Array.isArray(e.m) && e.m.length > 0) : [];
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

    // Index auto-added entries first so they are always available even before dictionary_data.js loads
    const stored = loadAutoAddedEntries();
    const baseSet = new Set();
    for (let i = 0; i < arr.length; i++) {
      const d = arr[i];
      if (!d || !d.w) continue;
      baseSet.add(d.w);
    }
    if (stored.length > 0 && Array.isArray(window.DICT_DATA)) {
      let addedAny = false;
      for (let i = stored.length - 1; i >= 0; i--) {
        const s = stored[i];
        if (s && s.w && !baseSet.has(s.w)) {
          window.DICT_DATA.unshift(s);
          baseSet.add(s.w);
          addedAny = true;
        }
      }
      if (addedAny) {
        // arr reference is same window.DICT_DATA
      }
    }

    const finalArr = Array.isArray(window.DICT_DATA) ? window.DICT_DATA : stored;
    for (let i = 0; i < finalArr.length; i++) {
      const d = finalArr[i];
      if (!d || !d.w) continue;
      if (!_byWord.has(d.w)) {
        _byWord.set(d.w, d);
      }
      if (d.r) {
        let rList = _byReading.get(d.r);
        if (!rList) {
          rList = [];
          _byReading.set(d.r, rList);
        }
        rList.push(d);
      }
    }

    // Also include MODERN_SLANG_DATA if loaded
    if (Array.isArray(window.MODERN_SLANG_DATA)) {
      for (let i = 0; i < window.MODERN_SLANG_DATA.length; i++) {
        const s = window.MODERN_SLANG_DATA[i];
        if (!s || !s.w) continue;
        if (!_byWord.has(s.w)) _byWord.set(s.w, s);
      }
    }

    _indexedBaseLen = Array.isArray(window.DICT_DATA) ? window.DICT_DATA.length : 0;
  }

  // ---- Deinflection & Candidate Generation ----
  function generateCandidates(word) {
    const out = [];
    const push = (w) => {
      if (w && !out.includes(w)) out.push(w);
    };
    push(word);

    // 1. Common verb / adjective / polite / particle endings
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
        // For masu-stem i-row -> u-row conversion (例: 食べます -> 食べる, 飲みます -> 飲む, 書きます -> 書く)
        if (sfx === 'ます' || sfx === 'ました' || sfx === 'ません' || sfx === 'ませんでした' || sfx === 'たい') {
          push(stem + 'る');
          const lastCh = stem.slice(-1);
          const iToU = { い: 'う', き: 'く', ぎ: 'ぐ', し: 'す', ち: 'つ', に: 'ぬ', び: 'ぶ', み: 'む', り: 'る' };
          if (iToU[lastCh]) {
            push(stem.slice(0, -1) + iToU[lastCh]);
          }
          if (stem.endsWith('し') && stem.length >= 2) {
            push(stem.slice(0, -1));
            push(stem.slice(0, -1) + 'する');
          }
        }
        if (sfx === 'ない' || sfx === 'なかった') {
          push(stem + 'る');
          const lastCh = stem.slice(-1);
          const aToU = { わ: 'う', か: 'く', が: 'ぐ', さ: 'す', た: 'つ', な: 'ぬ', ば: 'ぶ', ま: 'む', ら: 'る' };
          if (aToU[lastCh]) {
            push(stem.slice(0, -1) + aToU[lastCh]);
          }
        }
        for (let r = 0; r < repls.length; r++) {
          push(stem + repls[r]);
        }
        if (stem.length >= 2) push(stem);
      }
    }

    // 2. Trailing particles / adjective/noun suffixes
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

    // 3. Leading honorific お / ご
    if ((word.startsWith('お') || word.startsWith('ご')) && word.length >= 3) {
      push(word.slice(1));
    }

    // 4. Katakana <-> Hiragana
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
      w: w,
      r: r === w ? '' : r,
      m: m,
      zh: zh,
      fr: fr,
      p: obj.p || '',
      l: obj.l || obj.levelCode || obj.level || '',
      autoAdded: !!obj.autoAdded,
      _source: sourceLabel || 'dict'
    };
  }

  function lookupInAuxDbs(candidates, hintReading) {
    // 1. JLPT_VOCAB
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
    // 2. JLPT_ALL_GRAMMAR_DICT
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
    // 3. CLASS_VOCAB_DATA / INITIAL_VOCAB_DATA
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

  // ---- Main Local Lookup (Synchronous, O(1)) ----
  function lookupLocal(rawQuery, hintReading) {
    ensureIndex();
    const q = cleanQuery(rawQuery);
    if (!q) return null;

    const candidates = generateCandidates(q);

    // 1. Exact headword match in DICT_DATA (respecting hintReading if reading matches multiple)
    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      const hit = _byWord.get(cand);
      if (hit && Array.isArray(hit.m) && hit.m.length > 0) {
        return hit;
      }
    }

    // 2. Exact reading match in DICT_DATA
    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      const rList = _byReading.get(cand);
      if (rList && rList.length > 0) {
        if (hintReading) {
          const exactR = rList.find(d => d.r === hintReading);
          if (exactR) return exactR;
        }
        return rList[0];
      }
    }

    // 3. Auxiliary in-app DBs (JLPT vocab, JLPT grammar, curriculum cards)
    const auxHit = lookupInAuxDbs(candidates, hintReading);
    if (auxHit) return auxHit;

    // 4. <ruby> Okurigana-clipped kanji stem completion (e.g. 「面持」 -> 「面持ち」, 「気持」 -> 「気持ち」, 「手続」 -> 「手続き」)
    if (q.length >= 2 && /^[\u4e00-\u9fff々]+$/.test(q)) {
      const commonOkuri = ['ち', 'き', 'み', 'り', 'い', 'う', 'く', 'す', 'つ', 'ぬ', 'ぶ', 'む', 'る', 'え', 'し', 'じ', 'せ', 'て', 'ね', 'べ', 'め', 'れ', 'か', 'さ', 'た', 'な', 'ば', 'ま', 'ら'];
      for (let i = 0; i < commonOkuri.length; i++) {
        const hit = _byWord.get(q + commonOkuri[i]);
        if (hit && Array.isArray(hit.m) && hit.m.length > 0) {
          return hit;
        }
      }
      // Broader prefix check for 2+ kanji compounds (length <= q.length + 2)
      const arr = Array.isArray(window.DICT_DATA) ? window.DICT_DATA : [];
      for (let i = 0; i < arr.length; i++) {
        const d = arr[i];
        if (d && d.w && d.w.length <= q.length + 2 && d.w.startsWith(q) && Array.isArray(d.m) && d.m.length > 0) {
          if (/^[\u3040-\u309f]+$/.test(d.w.slice(q.length))) {
            return d;
          }
        }
      }
    }

    return null;
  }

  // ---- Related matches for modal display ----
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

  // ---- Online Dictionary Auto-Fetch (Self-Evolving Engine) ----
  async function fetchFromJotoba(word) {
    try {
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
      const data = await resp.json();
      const words = Array.isArray(data && data.words) ? data.words : [];
      if (words.length === 0) return null;

      // Prefer exact kanji or kana match
      const candidates = generateCandidates(word);
      let picked = words.find(
        w => w.reading && (candidates.includes(w.reading.kanji) || candidates.includes(w.reading.kana))
      );
      if (!picked) {
        // Accept first match only if it's very close (shares kanji or starts with query)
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
      let posCode = '';
      (picked.senses || []).forEach(s => {
        if (!posCode && Array.isArray(s.pos) && s.pos.length > 0) {
          const p0 = s.pos[0];
          const pk = typeof p0 === 'string' ? p0 : Object.keys(p0 || {})[0];
          if (pk && POS_MAP_JOTOBA[pk]) posCode = POS_MAP_JOTOBA[pk];
        }
        (s.glosses || []).forEach(g => {
          const gt = String(g || '').trim();
          if (gt && glosses.length < 5 && !glosses.includes(gt)) {
            glosses.push(gt);
          }
        });
      });
      if (glosses.length === 0) return null;

      let lvl = '';
      if (picked.jlpt && /^N[1-5]$/i.test(String(picked.jlpt))) {
        lvl = String(picked.jlpt).toUpperCase();
      } else if (typeof picked.jlpt === 'number' && picked.jlpt >= 1 && picked.jlpt <= 5) {
        lvl = 'N' + picked.jlpt;
      }

      return {
        w: headword,
        r: reading === headword ? '' : reading,
        m: glosses,
        zh: [],
        fr: [],
        p: posCode,
        l: lvl,
        autoAdded: true,
        addedSource: 'jotoba',
        addedAt: new Date().toISOString()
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
          if (txt && defs.length < 4 && !defs.includes(txt)) {
            defs.push(txt);
          }
        });
      });
      if (defs.length === 0) return null;
      return {
        w: word,
        r: '',
        m: defs,
        zh: [],
        fr: [],
        p: '',
        l: '',
        autoAdded: true,
        addedSource: 'wiktionary_en',
        addedAt: new Date().toISOString()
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
        w: word,
        r: '',
        m: lines.slice(0, 2),
        zh: [],
        fr: [],
        p: '',
        l: '',
        autoAdded: true,
        addedSource: 'wiktionary_ja',
        addedAt: new Date().toISOString()
      };
    } catch (e) {
      return null;
    }
  }

  // ---- Firestore Cloud Sync (Student doc + Shared Dictionary try) ----
  function toFsVal(val) {
    if (val === null || val === undefined) return { nullValue: null };
    if (typeof val === 'string') return { stringValue: val };
    if (typeof val === 'boolean') return { booleanValue: val };
    if (typeof val === 'number') return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
    if (Array.isArray(val)) return val.length === 0 ? { arrayValue: {} } : { arrayValue: { values: val.map(toFsVal) } };
    if (typeof val === 'object') {
      const fields = {};
      Object.keys(val).forEach(k => {
        if (val[k] !== undefined) fields[k] = toFsVal(val[k]);
      });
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
    if ('arrayValue' in v) {
      return Array.isArray(v.arrayValue && v.arrayValue.values) ? v.arrayValue.values.map(fromFsVal) : [];
    }
    if ('mapValue' in v) {
      const f = (v.mapValue && v.mapValue.fields) || {};
      const o = {};
      Object.keys(f).forEach(k => { o[k] = fromFsVal(f[k]); });
      return o;
    }
    return null;
  }

  async function syncAutoDictToCloud(newEntry) {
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

      // 1. Always merge into the student's own Firestore document (guaranteed permitted by rules)
      const studentUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/students/${encodeURIComponent(sid)}`;
      let mergedList = loadAutoAddedEntries();
      try {
        const getResp = await fetch(studentUrl, { headers: { Authorization: `Bearer ${token}` } });
        if (getResp.ok) {
          const doc = await getResp.json();
          const existingCloud = doc && doc.fields && doc.fields.autoDictEntries ? fromFsVal(doc.fields.autoDictEntries) : [];
          if (Array.isArray(existingCloud)) {
            const byW = new Map();
            existingCloud.forEach(e => { if (e && e.w) byW.set(e.w, e); });
            mergedList.forEach(e => { if (e && e.w) byW.set(e.w, e); });
            byW.set(compactEntry.w, compactEntry);
            mergedList = Array.from(byW.values()).slice(0, 500);
          }
        }
      } catch (e) {}

      await fetch(`${studentUrl}?updateMask.fieldPaths=autoDictEntries`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fields: {
            autoDictEntries: toFsVal(mergedList.map(e => ({
              w: e.w,
              r: e.r || '',
              m: Array.isArray(e.m) ? e.m.slice(0, 4) : [],
              zh: Array.isArray(e.zh) ? e.zh.slice(0, 2) : [],
              fr: Array.isArray(e.fr) ? e.fr.slice(0, 2) : [],
              p: e.p || '',
              l: e.l || '',
              addedSource: e.addedSource || 'auto',
              addedAt: e.addedAt || '',
              addedBy: e.addedBy || sid
            })))
          }
        })
      });

      // 2. Also attempt shared community dictionary doc (if Firestore rules allow it, all students get it live!)
      try {
        const sharedDocId = 'w_' + encodeURIComponent(compactEntry.w).replace(/%/g, '_').slice(0, 120);
        const sharedUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/shared_dictionary/${sharedDocId}`;
        await fetch(sharedUrl, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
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
              addedBy: toFsVal(sid)
            }
          })
        });
      } catch (e) {
        // Silently ignore if shared_dictionary collection rules aren't open yet
      }

      return true;
    } catch (e) {
      return false;
    }
  }

  async function pullAutoDictFromCloud() {
    if (isE2ESandbox()) return 0;
    if (!window.UserProgress || typeof window.UserProgress.getCurrentStudentId !== 'function') return 0;
    const sid = window.UserProgress.getCurrentStudentId();
    if (!sid || sid === 'guest' || _cloudLoadedForStudent === sid) return 0;
    if (typeof window.UserProgress.getRestIdToken !== 'function') return 0;
    _cloudLoadedForStudent = sid;

    let pulled = [];
    try {
      const token = await window.UserProgress.getRestIdToken(sid);
      if (!token) return 0;

      // 1. Pull student's own autoDictEntries
      const studentUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/students/${encodeURIComponent(sid)}`;
      const resp = await fetch(studentUrl, { headers: { Authorization: `Bearer ${token}` } });
      if (resp.ok) {
        const doc = await resp.json();
        const arr = doc && doc.fields && doc.fields.autoDictEntries ? fromFsVal(doc.fields.autoDictEntries) : [];
        if (Array.isArray(arr)) pulled = pulled.concat(arr);
      }

      // 2. Also try pulling shared_dictionary collection (if rules allow)
      try {
        const sharedUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/shared_dictionary?pageSize=200`;
        const sResp = await fetch(sharedUrl, { headers: { Authorization: `Bearer ${token}` } });
        if (sResp.ok) {
          const sJson = await sResp.json();
          const docs = Array.isArray(sJson && sJson.documents) ? sJson.documents : [];
          docs.forEach(d => {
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
            if (entry.w && Array.isArray(entry.m) && entry.m.length > 0) {
              pulled.push(entry);
            }
          });
        }
      } catch (e) {}

      if (pulled.length > 0) {
        const current = loadAutoAddedEntries();
        const byW = new Map();
        current.forEach(e => { if (e && e.w) byW.set(e.w, e); });
        let addedCount = 0;
        pulled.forEach(e => {
          if (e && e.w && Array.isArray(e.m) && e.m.length > 0) {
            e.autoAdded = true;
            if (!byW.has(e.w)) addedCount++;
            byW.set(e.w, e);
            injectEntryIntoMemory(e);
          }
        });
        if (addedCount > 0) {
          saveAutoAddedEntries(Array.from(byW.values()));
        }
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

    // 1. Inject into in-memory window.DICT_DATA + Maps
    injectEntryIntoMemory(clean);

    // 2. Save to localStorage (persists across all pages & reloads)
    const list = loadAutoAddedEntries().filter(e => e.w !== clean.w);
    list.unshift(clean);
    saveAutoAddedEntries(list);

    // 3. Async cloud backup & cross-device sync
    if (!opts || opts.syncCloud !== false) {
      syncAutoDictToCloud(clean);
    }
    return clean;
  }

  // ---- Main Async Lookup: Local -> Online Auto-Fetch -> Permanent Auto-Add ----
  async function lookupOrFetchAndAdd(rawQuery, hintReading) {
    const q = cleanQuery(rawQuery);
    if (!q) return { entry: null, autoAdded: false };

    // Step 1: Instant local lookup (87,000+ built-in + auto-added words)
    const localHit = lookupLocal(q, hintReading);
    if (localHit) {
      return { entry: localHit, autoAdded: false, source: localHit.autoAdded ? 'auto_cache' : 'builtin' };
    }

    // Step 2: Safety filter & sandbox guard before external API lookup
    if (!isSafeJapaneseTerm(q) || isE2ESandbox() || typeof fetch !== 'function') {
      return { entry: null, autoAdded: false };
    }

    // Deduplicate concurrent requests for the same word
    if (_inFlightFetch.has(q)) {
      return _inFlightFetch.get(q);
    }

    const p = (async () => {
      try {
        // Try Jotoba (JMdict 210k+ words, CORS-enabled), then en.wiktionary, then ja.wiktionary
        let fetched = await fetchFromJotoba(q);
        if (!fetched) fetched = await fetchFromEnWiktionary(q);
        if (!fetched) fetched = await fetchFromJaWiktionary(q);

        if (fetched && Array.isArray(fetched.m) && fetched.m.length > 0) {
          if (!fetched.r && hintReading) fetched.r = cleanQuery(hintReading);
          const saved = addEntry(fetched);
          // If the user searched a conjugated/variant form different from canonical headword, also register an alias if safe
          if (saved && saved.w !== q && q.length >= 2 && isSafeJapaneseTerm(q) && !_byWord.has(q)) {
            const alias = Object.assign({}, saved, { w: q });
            injectEntryIntoMemory(alias);
          }
          return { entry: saved || fetched, autoAdded: true, source: fetched.addedSource || 'online' };
        }
        return { entry: null, autoAdded: false };
      } finally {
        _inFlightFetch.delete(q);
      }
    })();

    _inFlightFetch.set(q, p);
    return p;
  }

  // ---- Repair a Mylist Item whose reading/meaning was missing or broken ----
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
    if (needsReading && hit.r) {
      repaired.reading = hit.r;
    } else if (repaired.reading === w && !hasKanji(w)) {
      repaired.reading = w;
    }
    if (needsMeaning && Array.isArray(hit.m) && hit.m.length > 0) {
      const studentLang =
        (window.AppAuth && window.AppAuth.getCurrentStudent && window.AppAuth.getCurrentStudent()?.lang) || 'en';
      const enStr = hit.m.slice(0, 3).join(', ');
      if ((studentLang === 'zh_TW' || studentLang === 'zh_CN' || studentLang === 'zh_HK') && Array.isArray(hit.zh) && hit.zh.length > 0) {
        repaired.meaning = `${hit.zh.slice(0, 2).join(' / ')} (${enStr})`;
      } else if (studentLang === 'fr' && Array.isArray(hit.fr) && hit.fr.length > 0) {
        repaired.meaning = `${hit.fr.slice(0, 2).join(' / ')} (${enStr})`;
      } else {
        repaired.meaning = enStr;
      }
    }
    if (hit.l && (!repaired.level || repaired.level === 'フラッシュカード' || repaired.level === '辞書検索' || repaired.level === 'マイリスト')) {
      repaired.level = hit.l;
    }
    repaired._repairedFromDict = true;
    return repaired;
  }

  function formatEntryMeaningForStudent(entry) {
    if (!entry) return '';
    const studentLang =
      (window.AppAuth && window.AppAuth.getCurrentStudent && window.AppAuth.getCurrentStudent()?.lang) || 'en';
    const enStr = Array.isArray(entry.m) ? entry.m.slice(0, 4).join(', ') : String(entry.m || '');
    if ((studentLang === 'zh_TW' || studentLang === 'zh_CN' || studentLang === 'zh_HK') && Array.isArray(entry.zh) && entry.zh.length > 0) {
      return `${entry.zh.slice(0, 2).join(' / ')}${enStr ? ` (${enStr})` : ''}`;
    }
    if (studentLang === 'fr' && Array.isArray(entry.fr) && entry.fr.length > 0) {
      return `${entry.fr.slice(0, 2).join(' / ')}${enStr ? ` (${enStr})` : ''}`;
    }
    return enStr;
  }

  // ---- Auto-init on DOM ready & storage/auth updates ----
  function initAutoDict() {
    injectStoredEntriesIntoDictData();
    setTimeout(pullAutoDictFromCloud, 800);
    if (window.AppAuth && typeof window.AppAuth.onAuthStateChanged === 'function') {
      window.AppAuth.onAuthStateChanged(function () {
        _cloudLoadedForStudent = null;
        setTimeout(pullAutoDictFromCloud, 400);
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', function (e) {
        if (e && e.key === STORAGE_KEY) {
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

  // Expose public API
  window.SmartDictionary = {
    version: '1.0.0',
    cleanQuery: cleanQuery,
    isSafeJapaneseTerm: isSafeJapaneseTerm,
    isBrokenMeaning: isBrokenMeaning,
    isBrokenReading: isBrokenReading,
    generateCandidates: generateCandidates,
    ensureIndex: ensureIndex,
    lookupLocal: lookupLocal,
    findRelatedLocal: findRelatedLocal,
    lookupOrFetchAndAdd: lookupOrFetchAndAdd,
    addEntry: addEntry,
    getAutoAddedEntries: loadAutoAddedEntries,
    removeAutoAddedEntry: function (word) {
      const w = cleanQuery(word);
      const next = loadAutoAddedEntries().filter(e => e.w !== w);
      saveAutoAddedEntries(next);
      return next.length;
    },
    repairMylistItem: repairMylistItem,
    formatEntryMeaningForStudent: formatEntryMeaningForStudent,
    pullAutoDictFromCloud: pullAutoDictFromCloud,
    getTotalCount: function () {
      ensureIndex();
      return _byWord.size;
    }
  };
})();
