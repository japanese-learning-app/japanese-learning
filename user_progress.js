/**
 * User Progress & Unified Mylist Manager
 * 総合ポータル(app.html)、マイページ(mypage.html)、フラッシュカード(index.html)、
 * 全ステージテキスト(Stage1〜12 / lessons/)、JLPT演習の全マイリストを
 * 100%同一ロジック・重複ゼロで一元管理＆リアルタイム双方向クラウド同期する共通エンジン。
 */
(function() {
  const firebaseConfig = {
    apiKey: "AIzaSyBNsrBL1xRErsuOHgvI7xNs15cai-auoSE",
    authDomain: "japanese-learning-e8a53.firebaseapp.com",
    projectId: "japanese-learning-e8a53",
    storageBucket: "japanese-learning-e8a53.firebasestorage.app",
    messagingSenderId: "1052063287116",
    appId: "1:1052063287116:web:7ccf89640419c489a3f1e9"
  };

  const CLASS_FOLDER_ID = 'folder_class_words';
  const CLASS_FOLDER_NAME = '授業で習った言葉';

  function isLocalOnlyStudentId(sid) {
    return !sid || sid === 'guest' || sid === 'trial';
  }

  // js/app.js と100%同一の生徒別初期授業単語レンジ
  const STUDENT_DOC_RANGES = {
    '0012': [1, 289],      // みどりさん
    '0011': [290, 498],    // Keyvinさん
    '0013': [499, 538],    // ななさん
    '0014': [539, 639],    // Danielさん
    '0015': [640, 873],    // Stephenさん
    '0016': [874, 1144],   // ジウンさん
    '0017': [1145, 1213],  // ハウンさん
    '0018': [1214, 1232],  // Justinさん
    '0019': [1233, 1314],  // ミンギさん
    '0020': [1315, 1397],  // Colinさん (83語)
    '0021': [1398, 1598],  // ともやさん
    '0022': [1599, 1602]   // 生徒22
  };

  // ★ 生徒別データ完全分離ガード: js/app.js と100%同一基準で他生徒専用IDの混入を永久ブロック
  function isForeignExclusiveCardIdForStudent(studentId, cardId) {
    if (!studentId || studentId === 'guest' || studentId === 'haku' || studentId === 'admin') return false;
    if (!cardId || typeof cardId !== 'string') return false;
    if (cardId.startsWith('card_midori_') || cardId === 'card_1791393927923_pd4xbi') {
      return studentId !== '0012';
    }
    if (cardId.startsWith('class_word_nana_')) {
      if (studentId === '0013') return false;
      if (studentId === '0023' && Array.isArray(window.CLASS_ARUN_IDS) && window.CLASS_ARUN_IDS.includes(cardId)) return false;
      return true;
    }
    if (cardId.startsWith('class_word_0027_')) return studentId !== '0027';
    if (cardId.startsWith('class_word_0028_')) return studentId !== '0028';
    if (cardId.startsWith('card_0023_')) return studentId !== '0023';
    if (cardId.startsWith('card_0034_')) return studentId !== '0034';
    const migCardMatch = /^card_mig_([^_]+)_/.exec(cardId);
    if (migCardMatch) return migCardMatch[1] !== studentId;
    if (/^class_word_\d{4}$/.test(cardId)) {
      const num = parseInt(cardId.slice('class_word_'.length), 10);
      if (studentId === '0023' && Array.isArray(window.CLASS_ARUN_IDS) && window.CLASS_ARUN_IDS.includes(cardId)) {
        return false;
      }
      for (const [ownerId, range] of Object.entries(STUDENT_DOC_RANGES)) {
        if (num >= range[0] && num <= range[1]) {
          return ownerId !== studentId;
        }
      }
    }
    return false;
  }

  const MASTER_PASSCODES = {
    'haku': 'ppooiillkk',
    'admin': 'ppooiillkk',
    '0001': '1122', '0002': '2233', '0003': '3344', '0004': '4455',
    '0005': '5566', '0006': '6677', '0007': '7788', '0008': '8899',
    '0009': '9900', '0010': '1133', '0011': '2244', '0012': '3355',
    '0013': '4466', '0014': '5577', '0015': '6688', '0016': '7799',
    '0017': '8800', '0018': '1155', '0019': '2266', '0020': '3377',
    '0021': '4488', '0022': '5599', '0023': '6600', '0024': '7788',
    '0025': '8899', '0026': '9900', '0027': '1122', '0028': '2233',
    '0029': '8877', '0030': '6688',
    '0035': '4827', '0036': '7194', '0037': '5362', '0038': '8419',
    '0039': '2947', '0040': '6183', '0041': '9256', '0042': '3714',
    '0043': '6829', '0044': '5148', '0045': '2675', '0046': '7438',
    '0047': '4916', '0048': '9524', '0049': '3861', '0050': '6279'
  };

  // Google Docs 移行済み個別フラッシュカード（本人ログイン時のみ遅延ロード・class_vocab_data.js非肥大・Firestore 1MB非圧迫）
  const MIGRATED_CARDS_MANIFEST = {
    '0010': '20261231',
    '0016': '20261231',
    '0031': '20261231',
    '0035': '20261231',
    '0036': '20261231',
    '0037': '20261231',
    '0038': '20261231',
    '0039': '20261231',
    '0040': '20261231',
    '0041': '20261231',
    '0042': '20261231',
    '0043': '20261231',
    '0044': '20261231',
    '0045': '20261231',
    '0046': '20261231',
    '0047': '20261231',
    '0048': '20261231',
    '0049': '20261231',
    '0050': '20261231'
  };
  const MIGRATED_CARDS_CACHE = (typeof window !== 'undefined')
    ? (window.__HAKU_MIGRATED_CARDS_CACHE__ = window.__HAKU_MIGRATED_CARDS_CACHE__ || {})
    : {};
  const MIGRATED_CARDS_PROMISES = (typeof window !== 'undefined')
    ? (window.__HAKU_MIGRATED_CARDS_PROMISES__ = window.__HAKU_MIGRATED_CARDS_PROMISES__ || {})
    : {};

  function getSharedAuthCooldownStore() {
    if (typeof window === 'undefined') return {};
    window.__HAKU_AUTH_FAIL_COOLDOWN__ = window.__HAKU_AUTH_FAIL_COOLDOWN__ || {};
    return window.__HAKU_AUTH_FAIL_COOLDOWN__;
  }

  function isStudentAuthCoolingDown(studentId, passcode) {
    const store = getSharedAuthCooldownStore();
    const now = Date.now();
    const sid = String(studentId || '').toLowerCase();
    if (store[`${sid}::*`] && store[`${sid}::*`] > now) return true;
    if (passcode && store[`${sid}::${passcode}`] && store[`${sid}::${passcode}`] > now) return true;
    return false;
  }

  function markStudentAuthCooldown(studentId, passcode, ms, lockWholeStudent = false) {
    const store = getSharedAuthCooldownStore();
    const until = Date.now() + (ms || 5 * 60 * 1000);
    const sid = String(studentId || '').toLowerCase();
    if (passcode) store[`${sid}::${passcode}`] = until;
    if (lockWholeStudent) store[`${sid}::*`] = until;
  }

  let fbApp = null;
  let fbDb = null;
  let fbAuth = null;
  let isFirebaseReady = false;
  const SHARED_REST_TOKENS_KEY = 'haku_shared_rest_tokens_v1';
  const restTokenCache = (typeof window !== 'undefined')
    ? (window.__HAKU_SHARED_REST_TOKENS__ = window.__HAKU_SHARED_REST_TOKENS__ || {})
    : {}; // sid.toLowerCase() -> { token, refreshToken, passcode, expiresAt }
  const restTokenInflight = (typeof window !== 'undefined')
    ? (window.__HAKU_REST_TOKEN_INFLIGHT__ = window.__HAKU_REST_TOKEN_INFLIGHT__ || {})
    : {};
  let lastAuthQuotaError = false;

  // =========================================================================
  // 💾 5MB localStorage 上限突破（IndexedDB自動退避 ＋ 重複キャッシュ自動整理）
  //    iPhone Safari / 700語以上の生徒 / 先生の多数生徒切替で QuotaExceededError を永久防止
  // =========================================================================
  const __HAKU_HEAVY_MEM__ = (typeof window !== 'undefined')
    ? (window.__HAKU_HEAVY_MEM__ = window.__HAKU_HEAVY_MEM__ || new Map())
    : new Map();
  const REDUNDANT_LS_EVICT_KEYS = [
    'haku_permanent_custom_archive',
    'haku_all_custom_cards',
    'haku_vocab_data',
    'haku_auto_dict_entries_v1',
    'haku_auto_added_dict_v1'
  ];
  const HEAVY_IDB_PREFIXES = [
    'haku_custom_cards_',
    'haku_lesson_reviews_',
    'haku_student_diaries_',
    'haku_student_homework_',
    'jlpt_progress_',
    'haku_mylist_meta_'
  ];

  function isHeavyStorageKey(key) {
    const k = String(key || '');
    if (REDUNDANT_LS_EVICT_KEYS.includes(k)) return true;
    return HEAVY_IDB_PREFIXES.some(p => k.startsWith(p));
  }

  function evictRedundantLocalStorageFallback(activeSid) {
    if (typeof window !== 'undefined' && window.TabitoStorage && typeof window.TabitoStorage.evictRedundantLocalStorage === 'function') {
      return window.TabitoStorage.evictRedundantLocalStorage(activeSid);
    }
    let freedBytes = 0;
    const removedKeys = [];
    if (typeof localStorage === 'undefined') return { freedBytes, removedKeys };
    for (const rk of REDUNDANT_LS_EVICT_KEYS) {
      try {
        const v = localStorage.getItem(rk);
        if (v !== null) {
          __HAKU_HEAVY_MEM__.set(rk, v);
          freedBytes += (rk.length + v.length) * 2;
          localStorage.removeItem(rk);
          removedKeys.push(rk);
        }
      } catch (_) {}
    }
    const sid = String(activeSid || '');
    try {
      const allKeys = [];
      for (let i = 0; i < localStorage.length; i++) allKeys.push(localStorage.key(i));
      for (const k of allKeys) {
        if (!k) continue;
        if (!['haku_custom_cards_', 'haku_lesson_reviews_', 'haku_student_diaries_', 'haku_student_homework_'].some(p => k.startsWith(p))) continue;
        if (sid && k.endsWith(`_${sid}`)) continue;
        const v = localStorage.getItem(k);
        if (v !== null) {
          __HAKU_HEAVY_MEM__.set(k, v);
          freedBytes += (k.length + v.length) * 2;
          localStorage.removeItem(k);
          removedKeys.push(k);
        }
      }
    } catch (_) {}
    return { freedBytes, removedKeys };
  }

  function safeLocalGet(key) {
    const k = String(key || '');
    if (!k) return null;
    try {
      if (typeof localStorage !== 'undefined') {
        const v = localStorage.getItem(k);
        if (v !== null) return v;
      }
    } catch (_) {}
    if (__HAKU_HEAVY_MEM__.has(k)) return __HAKU_HEAVY_MEM__.get(k);
    try {
      if (typeof window !== 'undefined' && window.TabitoStorage && typeof window.TabitoStorage.getItemSync === 'function') {
        const v = window.TabitoStorage.getItemSync(k);
        if (v !== null) return v;
      }
    } catch (_) {}
    return null;
  }

  function safeLocalSet(key, value, activeSid) {
    const k = String(key || '');
    if (!k) return { ok: false, mirroredToLocalStorage: false, storedInIdb: false };
    const str = (typeof value === 'string') ? value : JSON.stringify(value);
    const heavy = isHeavyStorageKey(k) || str.length > 50000;
    if (heavy) {
      __HAKU_HEAVY_MEM__.set(k, str);
      try {
        if (typeof window !== 'undefined' && window.TabitoStorage && typeof window.TabitoStorage.setItem === 'function') {
          window.TabitoStorage.setItem(k, str, { mirrorLocalStorage: false, activeStudentId: activeSid }).catch(() => {});
        }
      } catch (_) {}
    }

    let mirrored = false;
    if (typeof localStorage !== 'undefined') {
      try {
        if (str.length > 50000 && typeof window !== 'undefined' && window.TabitoStorage && typeof window.TabitoStorage.measureLocalStorageUsage === 'function') {
          const usage = window.TabitoStorage.measureLocalStorageUsage();
          if (usage.totalBytes + (str.length * 2) > 3800000) {
            evictRedundantLocalStorageFallback(activeSid);
          }
        }
        localStorage.setItem(k, str);
        mirrored = true;
      } catch (err) {
        // QuotaExceededError 等: 重複キャッシュをIndexedDBへ安全退避してから1回だけ再試行
        __HAKU_HEAVY_MEM__.set(k, str);
        try {
          if (typeof window !== 'undefined' && window.TabitoStorage && typeof window.TabitoStorage.setItem === 'function') {
            window.TabitoStorage.setItem(k, str, { mirrorLocalStorage: false, activeStudentId: activeSid }).catch(() => {});
          }
        } catch (_) {}
        evictRedundantLocalStorageFallback(activeSid);
        try {
          localStorage.setItem(k, str);
          mirrored = true;
        } catch (err2) {
          // 5MB超でもクラッシュさせず、古いLS残骸を消してIndexedDB＋メモリ正本に完全退避
          try { localStorage.removeItem(k); } catch (_) {}
          mirrored = false;
        }
      }
    }
    return { ok: mirrored || heavy || __HAKU_HEAVY_MEM__.has(k), mirroredToLocalStorage: mirrored, storedInIdb: heavy || !mirrored };
  }

  function isQuotaOrRateLimitMsg(errMsg) {
    const m = String(errMsg || '').toUpperCase();
    return m.includes('TOO_MANY_ATTEMPTS_TRY_LATER') || m.includes('QUOTA_EXCEEDED');
  }

  function isTeacherSessionActiveNow() {
    try {
      if (window.AppAuth && typeof window.AppAuth.hasTeacherSession === 'function') {
        return !!window.AppAuth.hasTeacherSession();
      }
      if (typeof localStorage !== 'undefined' && localStorage.getItem('haku_teacher_session') === 'true') {
        return true;
      }
    } catch (e) {}
    return false;
  }

  function readSharedTokenEntry(cacheKey) {
    const key = String(cacheKey || '').toLowerCase();
    if (!key) return null;
    if (restTokenCache[key] && restTokenCache[key].token) return restTokenCache[key];
    try {
      if (typeof sessionStorage !== 'undefined') {
        const raw = sessionStorage.getItem(SHARED_REST_TOKENS_KEY);
        if (raw) {
          const map = JSON.parse(raw);
          if (map && typeof map === 'object' && map[key] && typeof map[key] === 'object') {
            restTokenCache[key] = map[key];
            return map[key];
          }
        }
      }
    } catch (e) {}
    return null;
  }

  function writeSharedTokenEntry(cacheKey, entry) {
    const key = String(cacheKey || '').toLowerCase();
    if (!key || !entry || !entry.token) return;
    restTokenCache[key] = entry;
    try {
      if (typeof sessionStorage !== 'undefined') {
        let map = {};
        try {
          const raw = sessionStorage.getItem(SHARED_REST_TOKENS_KEY);
          if (raw) map = JSON.parse(raw) || {};
        } catch (_) { map = {}; }
        if (!map || typeof map !== 'object' || Array.isArray(map)) map = {};
        map[key] = entry;
        sessionStorage.setItem(SHARED_REST_TOKENS_KEY, JSON.stringify(map));
      }
    } catch (e) {}
  }

  function clearSharedTokenEntry(cacheKey) {
    const key = String(cacheKey || '').toLowerCase();
    if (!key) return;
    delete restTokenCache[key];
    delete restTokenCache[cacheKey];
    try {
      if (typeof sessionStorage !== 'undefined') {
        const raw = sessionStorage.getItem(SHARED_REST_TOKENS_KEY);
        if (raw) {
          const map = JSON.parse(raw) || {};
          if (map && typeof map === 'object' && key in map) {
            delete map[key];
            sessionStorage.setItem(SHARED_REST_TOKENS_KEY, JSON.stringify(map));
          }
        }
      }
    } catch (e) {}
  }

  async function refreshSharedTokenViaSecureToken(cacheKey, refreshToken, passcode) {
    if (!refreshToken || typeof fetch !== 'function') return null;
    try {
      const resp = await fetch(`https://securetoken.googleapis.com/v1/token?key=${firebaseConfig.apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`
      });
      if (resp && resp.ok) {
        const json = await resp.json();
        const newTok = json && (json.id_token || json.idToken);
        const newRef = (json && (json.refresh_token || json.refreshToken)) || refreshToken;
        if (newTok) {
          writeSharedTokenEntry(cacheKey, {
            token: newTok,
            refreshToken: newRef,
            passcode: passcode || '',
            expiresAt: Date.now() + 45 * 60 * 1000
          });
          return newTok;
        }
      }
    } catch (e) {}
    return null;
  }

  function initFirebase() {
    if (typeof window !== 'undefined' && window.firebase && !fbApp) {
      try {
        if (!firebase.apps || !firebase.apps.length) {
          fbApp = firebase.initializeApp(firebaseConfig);
        } else {
          fbApp = firebase.app();
        }
        fbDb = firebase.firestore();
        if (typeof firebase.auth === 'function') {
          fbAuth = firebase.auth();
        }
        isFirebaseReady = true;
      } catch (e) {
        console.warn('UserProgress: Firebase init notice:', e);
      }
    }
  }

  function stripHtmlAndRuby(raw) {
    return String(raw || '')
      .replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '')
      .replace(/<rp[^>]*>[\s\S]*?<\/rp>/gi, '')
      .replace(/<[^>]+>/g, '')
      .trim();
  }

  function normalizeWordKey(raw) {
    return stripHtmlAndRuby(raw).trim();
  }

  function isStubCard(c) {
    if (!c) return true;
    const w = (c.word || c.w || '').trim();
    if (!w) return true;
    if (w === c.id && w.startsWith('card_')) return true;
    const m = c.meaning || {};
    if (typeof m === 'object' && !Array.isArray(m)) {
      if ((m.en === '—' || !m.en) && (!m.ja || m.ja === c.id) && !c.reading) return true;
      if (m.ja && m.ja === c.id && !c.reading) return true;
    }
    return false;
  }

  function isE2ESandbox() {
    return typeof window !== 'undefined' && window.location && /[?&](__e2e_test|__colin_parity|__audit_sid|__teacher_sync_e2e)=/.test(window.location.search || '');
  }

  // レッスン完了状態の1レッスン単位LWW(Last-Write-Wins)非破壊マージ
  // ・完了ON/OFF両方をタイムスタンプ付きで同期（解除が復活しない・別端末の完了を消さない）
  // ・completedLessonsMetaが無い旧クラウド/ローカルデータ(completedLessons配列のみ)もts=1として100%保護
  function normalizeCompletedLessonsMeta(arr, meta) {
    const out = {};
    if (meta && typeof meta === 'object' && !Array.isArray(meta)) {
      Object.keys(meta).forEach(lid => {
        if (!lid || typeof lid !== 'string') return;
        const entry = meta[lid];
        if (entry && typeof entry === 'object') {
          const ts = Number(entry.updatedAt || 0);
          out[lid] = { done: !!entry.done, updatedAt: Number.isFinite(ts) && ts > 0 ? ts : 1 };
        } else if (typeof entry === 'boolean') {
          out[lid] = { done: entry, updatedAt: 1 };
        }
      });
    }
    if (Array.isArray(arr)) {
      arr.forEach(lid => {
        if (typeof lid === 'string' && lid && !out[lid]) {
          out[lid] = { done: true, updatedAt: 1 };
        }
      });
    }
    return out;
  }

  function mergeCompletedLessonsState(localArr, localMeta, cloudArr, cloudMeta) {
    const loc = normalizeCompletedLessonsMeta(localArr, localMeta);
    const cld = normalizeCompletedLessonsMeta(cloudArr, cloudMeta);
    const mergedMeta = {};
    const allIds = new Set([...Object.keys(loc), ...Object.keys(cld)]);
    allIds.forEach(lid => {
      const a = loc[lid];
      const b = cld[lid];
      if (a && !b) {
        mergedMeta[lid] = { done: !!a.done, updatedAt: Number(a.updatedAt) || 1 };
      } else if (!a && b) {
        mergedMeta[lid] = { done: !!b.done, updatedAt: Number(b.updatedAt) || 1 };
      } else if (a && b) {
        const tsA = Number(a.updatedAt) || 1;
        const tsB = Number(b.updatedAt) || 1;
        if (tsB > tsA) {
          mergedMeta[lid] = { done: !!b.done, updatedAt: tsB };
        } else if (tsA > tsB) {
          mergedMeta[lid] = { done: !!a.done, updatedAt: tsA };
        } else {
          mergedMeta[lid] = { done: !!(a.done || b.done), updatedAt: tsA };
        }
      }
    });
    const orderedIds = [];
    const seen = new Set();
    const pushIfDone = (lid) => {
      if (lid && !seen.has(lid) && mergedMeta[lid] && mergedMeta[lid].done) {
        seen.add(lid);
        orderedIds.push(lid);
      }
    };
    if (Array.isArray(localArr)) localArr.forEach(pushIfDone);
    if (Array.isArray(cloudArr)) cloudArr.forEach(pushIfDone);
    Object.keys(mergedMeta).forEach(pushIfDone);
    return {
      completedLessons: orderedIds,
      completedLessonsMeta: mergedMeta
    };
  }

  function completedLessonsStateSignature(arr, meta) {
    const norm = normalizeCompletedLessonsMeta(arr, meta);
    const keys = Object.keys(norm).sort();
    return keys.map(k => `${k}:${norm[k].done ? 1 : 0}:${norm[k].updatedAt}`).join('|');
  }

  function isCorruptedCard(c) {
    if (!c) return false;
    const w = (c.word || c.w || '').trim();
    const r = (c.reading || c.r || '').trim();
    const id = c.id || '';
    if (/^フラッシュカードインポート用|^インポート用[:：]?$|^単語一覧[:：]?$/.test(w)) return true;
    if (Array.isArray(window.CLASS_ELIIE_IDS) && window.CLASS_ELIIE_IDS.includes(id)) return false;
    const exJa = (c.example && c.example.ja) ? c.example.ja : '';
    if (w.includes('面模仔') || r.includes('bīn') || exJa.includes('bīn-bôo-á') || exJa.includes('伊的面模仔')) return true;
    if (exJa.includes('他長著端正清秀的五官') || exJa.includes('かれはたんせいなかおかたち')) return true;
    if (/[āēīōūáéíóúàèìòùâêîôûǎěǐǒǔ]/.test(w) || /[āēīōūáéíóúàèìòùâêîôûǎěǐǒǔ]/.test(r)) return true;
    if (/[\uAC00-\uD7AF]/.test(w) || /[\uAC00-\uD7AF]/.test(r)) return true;
    if (c.meaning && typeof c.meaning === 'object' && typeof c.meaning.ja === 'string' && /[\uAC00-\uD7AF]/.test(c.meaning.ja)) {
      c.meaning.ja = w || c.meaning.en || '';
    }
    return false;
  }

  function resolveKnownWordName(cardId, wordNamesMap) {
    if (!cardId || typeof cardId !== 'string') return null;
    if (wordNamesMap && wordNamesMap[cardId] && wordNamesMap[cardId].w) {
      const wn = wordNamesMap[cardId];
      if (!/[\uAC00-\uD7AF]/.test(wn.w) && !/^フラッシュカードインポート用|^インポート用[:：]?$/.test(wn.w)) {
        return { w: wn.w.trim(), r: (wn.r || '').trim() };
      }
    }
    const dblIdx = cardId.indexOf('__');
    if (dblIdx >= 0) {
      const suffix = cardId.slice(dblIdx + 2).trim();
      if (suffix && /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(suffix) && !/[\uAC00-\uD7AF]/.test(suffix)) {
        return { w: suffix, r: '' };
      }
    }
    if (cardId.startsWith('jlpt_saved_')) {
      try {
        const dec = decodeURIComponent(cardId.slice('jlpt_saved_'.length)).trim();
        if (dec) return { w: dec, r: '' };
      } catch (e) {}
    }
    if (cardId.startsWith('dict_')) {
      const parts = cardId.split('_');
      if (parts.length >= 3) {
        const w = parts.slice(1, parts.length - 1).join('_').trim();
        if (w) return { w, r: '' };
      }
    }
    return null;
  }

  function dedupeCustomCardsArray(cards) {
    if (!Array.isArray(cards)) return [];
    const seenIds = new Set();
    const seenWords = new Set();
    const out = [];
    for (const c of cards) {
      if (!c || !c.id || isStubCard(c) || isCorruptedCard(c)) continue;
      const w = normalizeWordKey(c.word || c.w);
      if (!w) continue;
      if (seenIds.has(c.id)) continue;
      seenIds.add(c.id);
      if (seenWords.has(w)) continue;
      seenWords.add(w);
      out.push(c);
    }
    return out;
  }

  // Firestore REST API value converters (iframe・テキスト単体タブなど Firebase SDK 未読込環境でも100%クラウド同期可能)
  function toFirestoreValue(val) {
    if (val === null || val === undefined) return { nullValue: null };
    if (typeof val === 'string') return { stringValue: val };
    if (typeof val === 'boolean') return { booleanValue: val };
    if (typeof val === 'number') {
      return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
    }
    if (Array.isArray(val)) {
      if (val.length === 0) return { arrayValue: {} };
      return { arrayValue: { values: val.map(toFirestoreValue) } };
    }
    if (typeof val === 'object') {
      const fields = {};
      Object.keys(val).forEach(k => {
        if (val[k] !== undefined) fields[k] = toFirestoreValue(val[k]);
      });
      return { mapValue: { fields } };
    }
    return { stringValue: String(val) };
  }

  function fromFirestoreValue(v) {
    if (!v || typeof v !== 'object') return null;
    if ('stringValue' in v) return v.stringValue;
    if ('booleanValue' in v) return Boolean(v.booleanValue);
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('timestampValue' in v) return v.timestampValue;
    if ('nullValue' in v) return null;
    if ('arrayValue' in v) {
      const vals = (v.arrayValue && Array.isArray(v.arrayValue.values)) ? v.arrayValue.values : [];
      return vals.map(fromFirestoreValue);
    }
    if ('mapValue' in v) {
      const f = (v.mapValue && v.mapValue.fields) ? v.mapValue.fields : {};
      const obj = {};
      Object.keys(f).forEach(k => { obj[k] = fromFirestoreValue(f[k]); });
      return obj;
    }
    return null;
  }

  function fromFirestoreDoc(doc) {
    if (!doc || !doc.fields) return null;
    const obj = {};
    Object.keys(doc.fields).forEach(k => { obj[k] = fromFirestoreValue(doc.fields[k]); });
    return obj;
  }

  // =========================================================================
  // 🛡️ Firestore 1MB上限永久回避エンジン（非破壊コンパクト化 ＋ サブコレクション自動チャンク分割）
  //    ・既存データの表示内容（単語・読み・母語訳・英語訳・例文・解説）を1文字も失わず約1/2〜1/3へ軽量化
  //    ・650KB安全ラインを超えた場合は students/{sid}/mylist_chunks/cc_0, cc_1... へ先に原子保存してからメイン更新
  //    ・全画面(index/app/mypage/JLPT)の読込・リアルタイム同期でチャンクを自動合体
  // =========================================================================
  const CLOUD_DOC_SAFE_BYTES = 650000;
  const CLOUD_CHUNK_TARGET_BYTES = 240000;
  const CLOUD_HEAD_CARDS_BYTES = 120000;
  const CLOUD_MYLIST_CHUNKS_COLLECTION = 'mylist_chunks';

  // 🛡️ LessonHub（復習ノート・板書・日記・宿題）Firestore 1MB上限永久回避エンジン（FIX-254）
  //    ・既存 students/{sid}.lessonReviews/lessonDiaries/lessonHomework は100%後方互換マージ（既存板書ロストゼロ）
  //    ・LessonHub単独260KB超 または 既存ドキュメント合算650KB超（または400サイズ超過返却時）は
  //      students/{sid}/lesson_hub_chunks/{bd_i, rv_i, dy_i, hw_i} へ先に原子保存してからメイン更新
  //    ・同日に板書WebPが10〜50枚溜まっても巨大 data:image/* を bd_0, bd_1... へ自動分離し全ドキュメントを220KB前後で維持
  const CLOUD_LESSON_HUB_CHUNKS_COLLECTION = 'lesson_hub_chunks';
  const CLOUD_LH_INLINE_SAFE_BYTES = 260000;
  const CLOUD_LH_CHUNK_TARGET_BYTES = 220000;
  const CLOUD_LH_BOARD_REF_PREFIX = '__lh_board_ref__:';
  const CLOUD_LH_EXTERNALIZE_MEDIA_MIN_BYTES = 16000;

  function hasLessonHubChunks(doc) {
    if (!doc || typeof doc !== 'object') return false;
    return Number(doc.lessonReviewsChunkCount || 0) > 0
      || Number(doc.lessonDiariesChunkCount || 0) > 0
      || Number(doc.lessonHomeworkChunkCount || 0) > 0
      || Number(doc.lessonHubBoardChunkCount || 0) > 0;
  }

  function splitItemsIntoByteChunks(items, chunkLimitBytes) {
    const list = Array.isArray(items) ? items : [];
    if (list.length === 0) return [];
    const cLim = (typeof chunkLimitBytes === 'number' && chunkLimitBytes > 20000) ? chunkLimitBytes : CLOUD_LH_CHUNK_TARGET_BYTES;
    const chunks = [];
    let cur = [];
    let curBytes = 0;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      const b = estimateFirestoreBytes(it) + 24;
      if (cur.length > 0 && curBytes + b > cLim) {
        chunks.push(cur);
        cur = [];
        curBytes = 0;
      }
      cur.push(it);
      curBytes += b;
    }
    if (cur.length > 0) chunks.push(cur);
    return chunks;
  }

  function buildHwSubmissionMeta(homework, diaries) {
    const items = [];
    let unseenHwCount = 0;
    let unreviewedDiaryCount = 0;
    (Array.isArray(homework) ? homework : []).forEach((h) => {
      if (!h || !h.completed || h.teacherChecked) return;
      unseenHwCount += 1;
      const tsStr = String(h.completedAt || h.updatedAt || h.date || '');
      const ts = Date.parse(tsStr) || 0;
      items.push({
        id: String(h.id || h.date || ''),
        kind: 'hw',
        title: String(h.title || '宿題').slice(0, 60),
        score: String(h.score || '').slice(0, 30),
        ts,
        tsIso: tsStr
      });
    });
    (Array.isArray(diaries) ? diaries : []).forEach((d) => {
      if (!d || d.status === 'reviewed' || d.status === 'corrected') return;
      if (!(d.studentText || d.photoDataUrl || d.photoMediaKey)) return;
      unreviewedDiaryCount += 1;
      const tsStr = String(d.submittedAt || d.updatedAt || d.createdAt || d.date || '');
      const ts = Date.parse(tsStr) || 0;
      const isPhoto = d.mode === 'photo' || !!(d.photoDataUrl || d.photoMediaKey);
      const snip = String(d.studentText || (isPhoto ? '写真付き日記' : '日記')).trim().slice(0, 40);
      items.push({
        id: String(d.id || d.date || ''),
        kind: 'diary',
        mode: isPhoto ? 'photo' : 'text',
        title: snip,
        ts,
        tsIso: tsStr
      });
    });
    items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const latest = items[0] || null;
    const totalUnseen = unseenHwCount + unreviewedDiaryCount;
    return {
      totalUnseen,
      unseenHwCount,
      unreviewedDiaryCount,
      latestAt: latest ? (latest.ts || Date.now()) : 0,
      latestAtIso: latest ? (latest.tsIso || '') : '',
      latestKind: latest ? latest.kind : '',
      latestTitle: latest ? latest.title : '',
      latestId: latest ? latest.id : '',
      items: items.slice(0, 6)
    };
  }

  function buildLessonHubCloudPlan(opts) {
    const o = (opts && typeof opts === 'object') ? opts : {};
    const reviews = Array.isArray(o.reviews) ? o.reviews : [];
    const diaries = Array.isArray(o.diaries) ? o.diaries : [];
    const homework = Array.isArray(o.homework) ? o.homework : [];
    const deletedReviewIds = Array.isArray(o.deletedReviewIds) ? o.deletedReviewIds : [];
    const isHiddenV2 = !!o.isHiddenV2;
    const autoClassMylist = !!o.autoClassMylist;
    const existingOtherBytes = Math.max(0, Number(o.existingOtherBytes || 0));
    const forceAllToChunks = !!o.forceAllToChunks;
    const hwSubmissionMeta = buildHwSubmissionMeta(homework, diaries);

    const inlinePayload = {
      lessonHomework: homework,
      lessonDiaries: diaries,
      lessonReviews: reviews,
      lessonReviewsChunkCount: 0,
      lessonDiariesChunkCount: 0,
      lessonHomeworkChunkCount: 0,
      lessonHubBoardChunkCount: 0,
      deletedReviewIds: deletedReviewIds,
      lessonHubVisibleToStudent: !isHiddenV2,
      lessonHubHiddenV2: isHiddenV2,
      autoClassMylist: autoClassMylist,
      hwSubmissionMeta: hwSubmissionMeta
    };
    const lhBytes = estimateFirestoreBytes(inlinePayload);
    const totalEst = existingOtherBytes + lhBytes;
    const hasItems = (reviews.length > 0 || diaries.length > 0 || homework.length > 0);
    const needChunking = hasItems && (
      forceAllToChunks ||
      lhBytes > CLOUD_LH_INLINE_SAFE_BYTES ||
      totalEst > CLOUD_DOC_SAFE_BYTES
    );

    if (!needChunking) {
      return {
        chunked: false,
        mainPayload: inlinePayload,
        boardChunks: [],
        reviewChunks: [],
        diaryChunks: [],
        homeworkChunks: [],
        estBytes: totalEst,
        lhBytes
      };
    }

    // 巨大インライン画像 (data:image/* >= 16KB) を bd_0, bd_1... へ外部化（R2キー private/users/... は約80Bのまま保持）
    const boardChunks = [];
    let curBoardEntries = {};
    let curBoardBytes = 0;
    let mediaSeq = 0;

    const externalizeMedia = (val) => {
      if (typeof val !== 'string' || !val.startsWith('data:image/')) return val;
      const b = utf8ByteLength(val) + 32;
      if (b < CLOUD_LH_EXTERNALIZE_MEDIA_MIN_BYTES) return val;
      const refKey = `m_${mediaSeq++}`;
      if (Object.keys(curBoardEntries).length > 0 && curBoardBytes + b > CLOUD_LH_CHUNK_TARGET_BYTES) {
        boardChunks.push(curBoardEntries);
        curBoardEntries = {};
        curBoardBytes = 0;
      }
      curBoardEntries[refKey] = val;
      curBoardBytes += b;
      return `${CLOUD_LH_BOARD_REF_PREFIX}${refKey}`;
    };

    const clonedReviews = reviews.map(r => {
      if (!r || typeof r !== 'object') return r;
      const copy = { ...r };
      if (Array.isArray(r.boards)) {
        copy.boards = r.boards.map(externalizeMedia);
      }
      return copy;
    });

    const clonedDiaries = diaries.map(d => {
      if (!d || typeof d !== 'object') return d;
      const copy = { ...d };
      if (copy.photoDataUrl) copy.photoDataUrl = externalizeMedia(copy.photoDataUrl);
      if (copy.correctedPhotoDataUrl) copy.correctedPhotoDataUrl = externalizeMedia(copy.correctedPhotoDataUrl);
      if (copy.teacherAnnotatedDataUrl) copy.teacherAnnotatedDataUrl = externalizeMedia(copy.teacherAnnotatedDataUrl);
      return copy;
    });

    if (Object.keys(curBoardEntries).length > 0) {
      boardChunks.push(curBoardEntries);
    }

    const reviewChunks = splitItemsIntoByteChunks(clonedReviews, CLOUD_LH_CHUNK_TARGET_BYTES);
    const diaryChunks = splitItemsIntoByteChunks(clonedDiaries, CLOUD_LH_CHUNK_TARGET_BYTES);
    const homeworkChunks = splitItemsIntoByteChunks(homework, CLOUD_LH_CHUNK_TARGET_BYTES);

    const chunkedMainPayload = {
      lessonHomework: [],
      lessonDiaries: [],
      lessonReviews: [],
      lessonReviewsChunkCount: reviewChunks.length,
      lessonDiariesChunkCount: diaryChunks.length,
      lessonHomeworkChunkCount: homeworkChunks.length,
      lessonHubBoardChunkCount: boardChunks.length,
      lessonHubChunkVer: Date.now(),
      deletedReviewIds: deletedReviewIds,
      lessonHubVisibleToStudent: !isHiddenV2,
      lessonHubHiddenV2: isHiddenV2,
      autoClassMylist: autoClassMylist,
      hwSubmissionMeta: hwSubmissionMeta
    };
    const chunkedEst = existingOtherBytes + estimateFirestoreBytes(chunkedMainPayload);
    return {
      chunked: true,
      mainPayload: chunkedMainPayload,
      boardChunks,
      reviewChunks,
      diaryChunks,
      homeworkChunks,
      estBytes: chunkedEst,
      lhBytes
    };
  }

  function resolveLessonHubMediaRefsInList(list, boardRefMap, kind) {
    let missing = false;
    const resolveVal = (v) => {
      if (typeof v !== 'string' || !v.startsWith(CLOUD_LH_BOARD_REF_PREFIX)) return v;
      const k = v.slice(CLOUD_LH_BOARD_REF_PREFIX.length);
      if (boardRefMap && Object.prototype.hasOwnProperty.call(boardRefMap, k)) {
        return boardRefMap[k];
      }
      missing = true;
      return v;
    };
    const out = (Array.isArray(list) ? list : []).map(item => {
      if (!item || typeof item !== 'object') return item;
      if (kind === 'reviews') {
        if (!Array.isArray(item.boards)) return item;
        return { ...item, boards: item.boards.map(resolveVal) };
      }
      if (kind === 'diaries') {
        const copy = { ...item };
        if (copy.photoDataUrl) copy.photoDataUrl = resolveVal(copy.photoDataUrl);
        if (copy.correctedPhotoDataUrl) copy.correctedPhotoDataUrl = resolveVal(copy.correctedPhotoDataUrl);
        if (copy.teacherAnnotatedDataUrl) copy.teacherAnnotatedDataUrl = resolveVal(copy.teacherAnnotatedDataUrl);
        return copy;
      }
      return item;
    });
    return { items: out, missing };
  }

  function utf8ByteLength(str) {
    const s = String(str || '');
    if (typeof TextEncoder !== 'undefined') {
      try { return new TextEncoder().encode(s).length; } catch (e) {}
    }
    return unescape(encodeURIComponent(s)).length;
  }

  function estimateFirestoreBytes(val) {
    if (val === null || val === undefined || typeof val === 'boolean') return 1;
    if (typeof val === 'number') return 8;
    if (typeof val === 'string') return utf8ByteLength(val) + 1;
    if (Array.isArray(val)) {
      let sum = 0;
      for (let i = 0; i < val.length; i++) sum += estimateFirestoreBytes(val[i]);
      return sum;
    }
    if (typeof val === 'object') {
      let sum = 0;
      const keys = Object.keys(val);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (val[k] === undefined) continue;
        sum += utf8ByteLength(k) + 1 + estimateFirestoreBytes(val[k]);
      }
      return sum;
    }
    return 8;
  }

  function getStudentLangForCompaction(studentId) {
    try {
      if (window.AppAuth && typeof window.AppAuth.getStudents === 'function') {
        const st = window.AppAuth.getStudents().find(s => s && String(s.id) === String(studentId));
        if (st && st.lang) return String(st.lang);
      }
      if (window.AppAuth && typeof window.AppAuth.getCurrentStudent === 'function') {
        const cur = window.AppAuth.getCurrentStudent();
        if (cur && String(cur.id) === String(studentId) && cur.lang) return String(cur.lang);
      }
    } catch (e) {}
    return 'en';
  }

  function compactCustomCardForCloud(card, studentLang) {
    if (!card || typeof card !== 'object') return card;
    const lang = studentLang || 'en';
    const out = { ...card };

    if (out.meaning && typeof out.meaning === 'object' && !Array.isArray(out.meaning)) {
      const m = out.meaning;
      const en = (typeof m.en === 'string') ? m.en : '';
      const nat = (lang && typeof m[lang] === 'string') ? m[lang] : '';
      const ja = (typeof m.ja === 'string') ? m.ja : '';
      const nm = {};
      if (en) nm.en = en;
      if (lang && lang !== 'en' && nat && nat !== en) {
        nm[lang] = nat;
      } else if (lang && lang !== 'en' && nat && !en) {
        nm[lang] = nat;
      }
      if (ja && ja !== en && ja !== nat) {
        nm.ja = ja;
      }
      Object.keys(m).forEach(k => {
        if (k === 'en' || k === 'ja' || k === lang) return;
        const v = m[k];
        if (!v || typeof v !== 'string') return;
        if (v !== en && v !== nat) nm[k] = v;
      });
      if (Object.keys(nm).length === 0) {
        if (en) nm.en = en;
        else if (nat) nm[lang] = nat;
        else if (ja) nm.ja = ja;
      }
      out.meaning = nm;
    }

    if (out.example && typeof out.example === 'object' && !Array.isArray(out.example)) {
      const ex = out.example;
      const ja = (typeof ex.ja === 'string') ? ex.ja : '';
      const en = (typeof ex.en === 'string') ? ex.en : '';
      const nat = (lang && typeof ex[lang] === 'string') ? ex[lang] : '';
      const ne = {};
      if (ja) ne.ja = ja;
      if (en) ne.en = en;
      if (lang && lang !== 'en' && lang !== 'ja' && nat && nat !== en && nat !== ja) {
        ne[lang] = nat;
      } else if (lang && lang !== 'en' && lang !== 'ja' && nat && !en && nat !== ja) {
        ne[lang] = nat;
      }
      Object.keys(ex).forEach(k => {
        if (k === 'ja' || k === 'en' || k === lang) return;
        const v = ex[k];
        if (!v || typeof v !== 'string') return;
        if (v !== en && v !== nat && v !== ja) ne[k] = v;
      });
      out.example = ne;
    }

    return out;
  }

  function compactSavedVocabForCloud(savedVocabArr, customCardsArr) {
    if (!Array.isArray(savedVocabArr) || savedVocabArr.length === 0) return [];
    const ccIds = new Set();
    const ccWords = new Set();
    (Array.isArray(customCardsArr) ? customCardsArr : []).forEach(c => {
      if (!c || typeof c !== 'object') return;
      if (c.id) ccIds.add(String(c.id));
      const wk = normalizeWordKey(c.word || c.w);
      if (wk) ccWords.add(wk);
    });

    return savedVocabArr.map(sv => {
      if (!sv || typeof sv !== 'object') return sv;
      const sid = sv.id ? String(sv.id) : '';
      const wk = normalizeWordKey(sv.word);
      const hasFullInCustom = (sid && ccIds.has(sid)) || (wk && ccWords.has(wk));
      if (!hasFullInCustom) {
        return sv;
      }
      // customCards に完全な定義(meaning/example/related)があるため、savedVocab 側の巨大重複フィールドを省き軽量参照を保持
      const compact = {};
      if (sv.id) compact.id = sv.id;
      if (sv.cardId && sv.cardId !== sv.id) compact.cardId = sv.cardId;
      if (sv.word) compact.word = sv.word;
      if (sv.reading) compact.reading = sv.reading;
      if (sv.meaning) {
        const mStr = String(sv.meaning);
        compact.meaning = mStr.length > 140 ? mStr.slice(0, 140) : mStr;
      }
      if (sv.level) compact.level = sv.level;
      if (sv.source) compact.source = sv.source;
      if (sv.isFlashcard) compact.isFlashcard = true;
      if (sv.addedAt) compact.addedAt = sv.addedAt;
      if (sv.savedDate) compact.savedDate = sv.savedDate;
      if (sv.savedAt && !sv.addedAt) compact.savedAt = sv.savedAt;
      return compact;
    });
  }

  function splitCustomCardsIntoChunks(cards, headLimitBytes, chunkLimitBytes) {
    const list = Array.isArray(cards) ? cards : [];
    const hLim = (typeof headLimitBytes === 'number' && headLimitBytes >= 0) ? headLimitBytes : CLOUD_HEAD_CARDS_BYTES;
    const cLim = (typeof chunkLimitBytes === 'number' && chunkLimitBytes > 20000) ? chunkLimitBytes : CLOUD_CHUNK_TARGET_BYTES;
    const headCards = [];
    let headBytes = 0;
    let idx = 0;
    while (idx < list.length && hLim > 0) {
      const card = list[idx];
      const b = estimateFirestoreBytes(card) + 16;
      if (headBytes + b > hLim) break;
      headCards.push(card);
      headBytes += b;
      idx++;
    }
    const chunks = [];
    let curChunk = [];
    let curBytes = 0;
    for (; idx < list.length; idx++) {
      const card = list[idx];
      const b = estimateFirestoreBytes(card) + 16;
      if (curChunk.length > 0 && curBytes + b > cLim) {
        chunks.push(curChunk);
        curChunk = [];
        curBytes = 0;
      }
      curChunk.push(card);
      curBytes += b;
    }
    if (curChunk.length > 0) chunks.push(curChunk);
    return { headCards, chunks };
  }

  function isFirestoreSizeError(status, rawText) {
    const txt = String(rawText || '').toLowerCase();
    return status === 400 && (
      txt.includes('maximum size') ||
      txt.includes('1048576') ||
      txt.includes('too large') ||
      txt.includes('exceeds') ||
      txt.includes('invalid_argument')
    );
  }

  const CLOUD_REST_TIMEOUT_MS = 15000;
  const CLOUD_SDK_TIMEOUT_MS = 12000;
  const AUTO_HEAL_COOLDOWN_MS = 60000;

  function getEffectiveRestTimeoutMs() {
    if (typeof window !== 'undefined' && Number(window.__HAKU_REST_TIMEOUT_MS__) > 0) {
      return Number(window.__HAKU_REST_TIMEOUT_MS__);
    }
    return CLOUD_REST_TIMEOUT_MS;
  }

  function getEffectiveSdkTimeoutMs() {
    if (typeof window !== 'undefined' && Number(window.__HAKU_SDK_TIMEOUT_MS__) > 0) {
      return Number(window.__HAKU_SDK_TIMEOUT_MS__);
    }
    return CLOUD_SDK_TIMEOUT_MS;
  }

  function fetchWithTimeout(url, opts, timeoutMs) {
    const ms = (typeof timeoutMs === 'number' && timeoutMs > 0) ? timeoutMs : getEffectiveRestTimeoutMs();
    const nextOpts = { ...(opts || {}) };
    if (nextOpts.signal || typeof AbortController === 'undefined') {
      return fetch(url, nextOpts);
    }
    const ctrl = new AbortController();
    nextOpts.signal = ctrl.signal;
    const timer = setTimeout(() => {
      try { ctrl.abort(); } catch (e) {}
    }, ms);
    return fetch(url, nextOpts).finally(() => clearTimeout(timer));
  }

  function withTimeoutPromise(promise, timeoutMs, label) {
    const ms = (typeof timeoutMs === 'number' && timeoutMs > 0) ? timeoutMs : getEffectiveSdkTimeoutMs();
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        const err = new Error(label || 'cloud_sync_timeout');
        err.code = 'timeout';
        reject(err);
      }, ms);
      Promise.resolve(promise).then(
        (v) => { if (!settled) { settled = true; clearTimeout(timer); resolve(v); } },
        (e) => { if (!settled) { settled = true; clearTimeout(timer); reject(e); } }
      );
    });
  }

  function formatCloudSyncErrorJa(err) {
    if (!err) return '通信エラーのためクラウドへ保存できませんでした。通信環境をご確認の上「再同期」を押してください。';
    const reason = String(err.reason || '').toLowerCase();
    const status = Number(err.status || 0);
    const msg = String(err.message || '');
    if (reason === 'size_limit' || isFirestoreSizeError(status, msg)) {
      return 'クラウド容量上限（1MB）を超過しました。自動分割保存の再試行が必要です。「再同期」を押してください。';
    }
    if (reason === 'timeout') {
      return 'クラウドサーバーからの応答がタイムアウトしました（15秒）。通信環境をご確認の上「再同期」を押してください。';
    }
    if (reason === 'chunk_read_failed') {
      return '既存クラウド分割データの読み込みに失敗したため、安全のため上書きを中止しました。通信確認後に「再同期」を押してください。';
    }
    if (reason === 'chunk_write_failed') {
      return `分割クラウド保存中にエラーが発生しました（HTTP ${status || '通信失敗'}）。通信環境をご確認の上「再同期」を押してください。`;
    }
    if (reason === 'permission_denied' || status === 403) {
      return 'クラウドのアクセス権限エラー（403）により保存できませんでした。ページを再読み込みして再度ログインしてください。';
    }
    if (reason === 'quota_exceeded') {
      return 'Firebaseのログイン確認回数上限（QUOTA_EXCEEDED）に一時的に達しました。先生アカウントでログインした状態で再読み込み・再同期するか、しばらく待ってから再度お試しください。';
    }
    if (reason === 'no_auth_token' || status === 401) {
      return '生徒のクラウド認証トークンを取得できませんでした（パスコード不一致、または一時的な回数制限の可能性があります）。';
    }
    if (reason === 'network_error') {
      return 'ネットワーク通信エラーのためクラウドに届きませんでした。通信環境をご確認の上「再同期」を押してください。';
    }
    if (status >= 400) {
      return `クラウド保存でサーバーエラー（HTTP ${status}）が発生しました。少し待ってから「再同期」を押してください。`;
    }
    return 'クラウド保存に失敗しました。通信環境をご確認の上「再同期」を押してください。';
  }

  class ProgressManager {
    constructor() {
      this.listeners = [];
      this._syncChannel = null;
      this._isHandlingExternal = false;
      this._completedLessonsSyncChains = {};
      this._completedLessonsSyncQueued = {};
      this._syncFromCloudInFlight = {};
      this._syncToCloudInFlight = {};
      this._syncToCloudPending = {};
      this._syncLessonHubInFlight = {};
      this._syncLessonHubPending = {};
      this._autoHealLastAttemptByStudent = {};
      this._lastAutoHealResultByStudent = {};
      this._lastAutoHealPromiseByStudent = {};
      this._queuedForceDeltaIds = {};
      this.lastCloudSyncError = null;
      this._lastCloudSyncErrorByStudent = {};
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          this._syncChannel = new BroadcastChannel('haku_mylist_sync');
          this._syncChannel.onmessage = (ev) => {
            if (ev && ev.data && (ev.data.type === 'mylist_updated' || ev.data.type === 'progress_updated')) {
              this.onExternalStorageUpdate(false);
            }
          };
        }
      } catch (e) {}

      this.init();

      // IndexedDB 永続キャッシュを非同期復元＆オンライン自動リトライキューを接続
      if (typeof window !== 'undefined' && window.TabitoStorage && typeof window.TabitoStorage.init === 'function') {
        const flushOfflineJob = async (job) => {
          if (!job || !job.studentId) return true;
          if (job.type === 'mylist_sync') {
            const ok = await this.syncToCloud(job.studentId, {
              forceDeltaCardIds: (job.payload && Array.isArray(job.payload.forceDeltaCardIds)) ? job.payload.forceDeltaCardIds : []
            });
            return ok === true;
          }
          if (job.type === 'lesson_hub_sync') {
            const r = await this.syncLessonHubForStudent(job.studentId);
            return !!(r && r.ok);
          }
          return true;
        };
        if (typeof window.TabitoStorage.registerOnlineFlushHandler === 'function') {
          window.TabitoStorage.registerOnlineFlushHandler(flushOfflineJob);
        }
        window.TabitoStorage.init().then((res) => {
          if (res && res.count > 0) {
            this.init();
            this.notify();
          }
          // Flush any pending offline queue on startup if browser is already online
          if ((typeof navigator === 'undefined' || navigator.onLine !== false) && typeof window.TabitoStorage.flushOfflineQueue === 'function') {
            window.TabitoStorage.flushOfflineQueue(flushOfflineJob).catch(() => {});
          }
        }).catch(() => {});
      }

      initFirebase();
      this.syncFromCloud();
      this.setupRealtimeListener();

      // ログイン状態変更の監視
      if (window.AppAuth) {
        window.AppAuth.onAuthStateChanged(() => {
          this.init();
          this.syncFromCloud();
          this.setupRealtimeListener();
          this.notify();
        });
      }

      window.addEventListener('storage', (e) => {
        if (!e || !e.key) return;
        if (
          e.key.startsWith('haku_mylist_') ||
          e.key.startsWith('haku_custom_cards_') ||
          e.key.startsWith('haku_removed_ids_') ||
          e.key === 'haku_all_custom_cards' ||
          e.key.startsWith('jlpt_progress_') ||
          e.key === 'haku_current_student_id'
        ) {
          this.onExternalStorageUpdate(false);
        }
      });

      // 端末間リアルタイム同期: 別タブ・別端末で保存された後、この画面に戻ってきた瞬間に最新データを自動PULL
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) {
            this.init();
            this.notify();
            this.syncFromCloud();
          }
        });
      }
      if (typeof window !== 'undefined') {
        window.addEventListener('focus', () => {
          this.init();
          this.notify();
          this.syncFromCloud();
        });
        window.addEventListener('online', () => {
          const sid = this.getCurrentStudentId();
          if (!isLocalOnlyStudentId(sid) && this.hasPendingLessonSync(sid)) {
            this.syncCompletedLessonsToCloud(sid);
          }
          if (window.TabitoStorage && typeof window.TabitoStorage.flushOfflineQueue === 'function') {
            window.TabitoStorage.flushOfflineQueue().catch(() => {});
          }
          this.syncFromCloud();
        });
      }
    }

    safeLocalGet(key) {
      return safeLocalGet(key);
    }

    safeLocalSet(key, value, activeSid) {
      return safeLocalSet(key, value, activeSid || this.getCurrentStudentId());
    }

    onExternalStorageUpdate(shouldPushCloud = false) {
      if (this._isHandlingExternal) return;
      this._isHandlingExternal = true;
      try {
        this.init();
        this.notify();
        if (shouldPushCloud) {
          this.syncToCloud();
        }
      } finally {
        this._isHandlingExternal = false;
      }
    }

    broadcastMylistChange(studentId, shouldNotifyParentCloud = false) {
      try {
        if (this._syncChannel) {
          this._syncChannel.postMessage({ type: 'mylist_updated', studentId: studentId, ts: Date.now() });
        }
      } catch (e) {}

      // テキスト閲覧用 iframe 内から保存された場合、親ウィンドウ(app.html等)のカウント表示とクラウド同期を即座に発火
      try {
        if (typeof window !== 'undefined' && window.parent && window.parent !== window && window.parent.UserProgress) {
          window.parent.UserProgress.onExternalStorageUpdate(shouldNotifyParentCloud);
        }
      } catch (e) {}
    }

    getCurrentStudentId() {
      if (window.AppAuth && typeof window.AppAuth.getCurrentStudent === 'function') {
        const s = window.AppAuth.getCurrentStudent();
        if (s && s.id) return s.id;
      }
      return localStorage.getItem('haku_current_student_id') || 'guest';
    }

    getStudentPasscode(studentId) {
      if (isLocalOnlyStudentId(studentId)) return '';
      if (window.AppAuth && typeof window.AppAuth.getPasscodeForStudent === 'function') {
        const p = window.AppAuth.getPasscodeForStudent(studentId);
        if (p) return p;
      }
      if (window.AppAuth && typeof window.AppAuth.getCurrentStudent === 'function') {
        const s = window.AppAuth.getCurrentStudent();
        if (s && s.id === studentId && s.passcode) return s.passcode;
      }
      return MASTER_PASSCODES[studentId] || '';
    }

    async ensureAuthenticatedForStudent(studentId) {
      if (isLocalOnlyStudentId(studentId)) return false;
      initFirebase();
      const curEmail = (fbAuth && fbAuth.currentUser && fbAuth.currentUser.email) ? fbAuth.currentUser.email.toLowerCase() : '';
      if (isTeacherSessionActiveNow() && (curEmail === 'haku@haku.local' || curEmail === 'admin@haku.local')) {
        return true;
      }
      const passcode = this.getStudentPasscode(studentId);
      if (!passcode) return false;

      if (window.AppAuth && typeof window.AppAuth.ensureCloudAuth === 'function' && fbAuth) {
        const expectedEmail = `${studentId}@haku.local`.toLowerCase();
        if (curEmail === expectedEmail) return true;
        try {
          return await window.AppAuth.ensureCloudAuth(studentId, passcode);
        } catch (e) {
          return false;
        }
      }
      return false;
    }

    clearRestTokenForStudent(studentId) {
      const sid = String(studentId || '').trim();
      if (!sid) return;
      clearSharedTokenEntry(sid);
      try {
        const store = getSharedAuthCooldownStore();
        const lower = sid.toLowerCase();
        Object.keys(store).forEach(k => {
          if (k === `${lower}::*` || k.startsWith(`${lower}::`)) {
            delete store[k];
          }
        });
      } catch (e) {}
    }

    async refreshRestTokenAfterHttpError(studentId, httpStatus) {
      const isTeacher = isTeacherSessionActiveNow();
      if (isTeacher && studentId !== 'haku' && studentId !== 'admin') {
        clearSharedTokenEntry('haku');
        if (httpStatus === 401) {
          const freshTeacher = await this.getTeacherRestIdToken({ force: true });
          if (freshTeacher) return freshTeacher;
        }
        // 403 または先生トークン再取得不可時は、生徒本人トークンへ安全フォールバック
        clearSharedTokenEntry(studentId);
        return this.getRestIdToken(studentId, { forceStudentSelf: true, force: true });
      }
      clearSharedTokenEntry(studentId);
      return this.getRestIdToken(studentId, { force: true });
    }

    async getTeacherRestIdToken(options) {
      const opts = (options && typeof options === 'object') ? options : {};
      if (!isTeacherSessionActiveNow()) return null;
      // 1) AppAuth 側の共有実装があればそれを優先（同一キャッシュ＆in-flight 共有）
      if (window.AppAuth && typeof window.AppAuth.getTeacherRestIdToken === 'function' && !opts.skipAppAuth) {
        try {
          const t = await window.AppAuth.getTeacherRestIdToken({ force: !!opts.force });
          if (t) return t;
        } catch (e) {}
      }
      const cacheKey = 'haku';
      const cached = readSharedTokenEntry(cacheKey);
      if (!opts.force && cached && cached.token && cached.expiresAt > Date.now() + 60000) {
        return cached.token;
      }
      if (!opts.force && restTokenInflight[cacheKey]) {
        return restTokenInflight[cacheKey];
      }
      const runFetch = async () => {
        initFirebase();
        try {
          if (!opts.force && fbAuth && fbAuth.currentUser && String(fbAuth.currentUser.email || '').toLowerCase() === 'haku@haku.local') {
            const sdkTok = await fbAuth.currentUser.getIdToken(false);
            if (sdkTok) {
              writeSharedTokenEntry(cacheKey, {
                token: sdkTok,
                refreshToken: fbAuth.currentUser.refreshToken || (cached && cached.refreshToken) || '',
                passcode: (cached && cached.passcode) || 'ppooii0099',
                expiresAt: Date.now() + 45 * 60 * 1000
              });
              return sdkTok;
            }
          }
        } catch (e) {}
        if (cached && cached.refreshToken) {
          const refreshed = await refreshSharedTokenViaSecureToken(cacheKey, cached.refreshToken, cached.passcode || '');
          if (refreshed) return refreshed;
        }
        if (typeof fetch !== 'function') return null;
        const authUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`;
        for (const p of ['ppooii0099', 'ppooiillkk']) {
          if (!opts.force && isStudentAuthCoolingDown('haku', p)) continue;
          try {
            const resp = await fetch(authUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: 'haku@haku.local',
                password: `haku_${p}_sec`,
                returnSecureToken: true
              })
            });
            if (resp && resp.ok) {
              const json = await resp.json();
              if (json && json.idToken) {
                writeSharedTokenEntry(cacheKey, {
                  token: json.idToken,
                  refreshToken: json.refreshToken || '',
                  passcode: p,
                  expiresAt: Date.now() + 45 * 60 * 1000
                });
                return json.idToken;
              }
            } else if (resp) {
              let errMsg = '';
              try {
                const ej = await resp.json();
                errMsg = String((ej && ej.error && ej.error.message) || '');
              } catch (_) {}
              if (isQuotaOrRateLimitMsg(errMsg)) {
                lastAuthQuotaError = true;
                markStudentAuthCooldown('haku', p, 15 * 60 * 1000, true);
                return null;
              }
            }
          } catch (e) {}
        }
        return null;
      };
      const p = runFetch().finally(() => {
        if (restTokenInflight[cacheKey] === p) delete restTokenInflight[cacheKey];
      });
      restTokenInflight[cacheKey] = p;
      return p;
    }

    async getRestIdToken(studentId) {
      if (isLocalOnlyStudentId(studentId)) return null;
      const opts = (arguments.length > 1 && arguments[1] && typeof arguments[1] === 'object') ? arguments[1] : {};
      lastAuthQuotaError = false;

      // ★ 先生ログイン中は haku@haku.local のトークン1本を最優先使用（生徒アカウントのパスワード検証クォータ消費ゼロ！）
      if (!opts.forceStudentSelf && studentId !== 'haku' && studentId !== 'admin' && isTeacherSessionActiveNow()) {
        const teacherTok = await this.getTeacherRestIdToken({ force: !!opts.force });
        if (teacherTok) return teacherTok;
      }

      const cacheKey = String(studentId).toLowerCase();
      const cached = readSharedTokenEntry(cacheKey);
      if (!opts.force && cached && cached.token && cached.expiresAt > Date.now() + 60000) {
        return cached.token;
      }
      if (!opts.force && restTokenInflight[cacheKey]) {
        return restTokenInflight[cacheKey];
      }

      const runFetch = async () => {
        // 1) Firebase Auth SDK に同一アカウントの有効セッションがあればパスワード検証ゼロで再利用
        initFirebase();
        try {
          if (!opts.force && fbAuth && fbAuth.currentUser && String(fbAuth.currentUser.email || '').toLowerCase() === `${cacheKey}@haku.local`) {
            const sdkTok = await fbAuth.currentUser.getIdToken(false);
            if (sdkTok) {
              writeSharedTokenEntry(cacheKey, {
                token: sdkTok,
                refreshToken: fbAuth.currentUser.refreshToken || (cached && cached.refreshToken) || '',
                passcode: (cached && cached.passcode) || '',
                expiresAt: Date.now() + 45 * 60 * 1000
              });
              return sdkTok;
            }
          }
        } catch (e) {}

        // 2) refreshToken があれば securetoken API でパスワード検証クォータ消費ゼロ更新
        if (cached && cached.refreshToken) {
          const refreshed = await refreshSharedTokenViaSecureToken(cacheKey, cached.refreshToken, cached.passcode || '');
          if (refreshed) return refreshed;
        }

        const passcode = this.getStudentPasscode(studentId);
        if (!passcode || typeof fetch !== 'function') return null;

        const candidatePasses = [];
        if (studentId === 'haku' || studentId === 'admin') {
          ['ppooii0099', 'ppooiillkk', passcode].forEach(p => { if (p && !candidatePasses.includes(p)) candidatePasses.push(p); });
        } else {
          candidatePasses.push(passcode);
          if (MASTER_PASSCODES[studentId] && !candidatePasses.includes(MASTER_PASSCODES[studentId])) {
            candidatePasses.push(MASTER_PASSCODES[studentId]);
          }
        }

        const authUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`;
        const signUpUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${firebaseConfig.apiKey}`;
        for (const p of candidatePasses) {
          if (!opts.force && isStudentAuthCoolingDown(studentId, p)) continue;
          try {
            const resp = await fetch(authUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: `${cacheKey}@haku.local`,
                password: `haku_${p}_sec`,
                returnSecureToken: true
              })
            });
            if (resp.ok) {
              const json = await resp.json();
              if (json && json.idToken) {
                writeSharedTokenEntry(cacheKey, {
                  token: json.idToken,
                  refreshToken: json.refreshToken || '',
                  passcode: p,
                  expiresAt: Date.now() + 45 * 60 * 1000
                });
                return json.idToken;
              }
            } else {
              let errMsg = '';
              try {
                const errJson = await resp.json();
                errMsg = String((errJson && errJson.error && errJson.error.message) || '');
              } catch (_) {}
              if (isQuotaOrRateLimitMsg(errMsg)) {
                lastAuthQuotaError = true;
                markStudentAuthCooldown(studentId, p, 15 * 60 * 1000, true);
                return null;
              }
              if (errMsg === 'EMAIL_NOT_FOUND' || (errMsg === 'INVALID_LOGIN_CREDENTIALS' && !!MASTER_PASSCODES[studentId])) {
                try {
                  const upResp = await fetch(signUpUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      email: `${cacheKey}@haku.local`,
                      password: `haku_${p}_sec`,
                      returnSecureToken: true
                    })
                  });
                  if (upResp.ok) {
                    const upJson = await upResp.json();
                    if (upJson && upJson.idToken) {
                      writeSharedTokenEntry(cacheKey, {
                        token: upJson.idToken,
                        refreshToken: upJson.refreshToken || '',
                        passcode: p,
                        expiresAt: Date.now() + 45 * 60 * 1000
                      });
                      return upJson.idToken;
                    }
                  } else {
                    markStudentAuthCooldown(studentId, p, 5 * 60 * 1000, false);
                  }
                } catch (_) {
                  markStudentAuthCooldown(studentId, p, 5 * 60 * 1000, false);
                }
              } else {
                markStudentAuthCooldown(studentId, p, 5 * 60 * 1000, false);
              }
            }
          } catch (e) {}
        }
        return null;
      };

      const p = runFetch().finally(() => {
        if (restTokenInflight[cacheKey] === p) delete restTokenInflight[cacheKey];
      });
      restTokenInflight[cacheKey] = p;
      return p;
    }

    // js/app.js の loadMylistForCurrentStudent() と100%同じ生徒別初期授業単語保証ロジック
    ensureStudentBaselineMylist(studentId) {
      if (isLocalOnlyStudentId(studentId)) return;
      const fcKey = `haku_mylist_${studentId}`;
      const mapKey = `haku_mylist_card_map_${studentId}`;
      const foldersKey = `haku_mylist_folders_${studentId}`;

      let fcList = [];
      try { fcList = JSON.parse(localStorage.getItem(fcKey) || '[]'); } catch (e) { fcList = []; }
      if (!Array.isArray(fcList)) fcList = [];
      const fcSet = new Set(fcList.filter(x => typeof x === 'string' && x && !isForeignExclusiveCardIdForStudent(studentId, x)));

      let folderMap = {};
      try { folderMap = JSON.parse(localStorage.getItem(mapKey) || '{}'); } catch (e) { folderMap = {}; }
      if (!folderMap || typeof folderMap !== 'object' || Array.isArray(folderMap)) folderMap = {};

      let needsSave = fcSet.size !== fcList.filter(x => typeof x === 'string' && x).length;
      Object.keys(folderMap).forEach(k => {
        if (isForeignExclusiveCardIdForStudent(studentId, k)) {
          delete folderMap[k];
          needsSave = true;
        }
      });
      const addBaselineId = (cId) => {
        if (!cId || typeof cId !== 'string') return;
        if (!fcSet.has(cId)) {
          fcSet.add(cId);
          needsSave = true;
        }
        if (!folderMap[cId]) {
          folderMap[cId] = CLASS_FOLDER_ID;
          needsSave = true;
        }
      };

      // 1. 生徒別連番レンジ (0011〜0022: Colin 0020 の 1315〜1397 等)
      const range = STUDENT_DOC_RANGES[studentId];
      if (range) {
        const [startNum, endNum] = range;
        for (let num = startNum; num <= endNum; num++) {
          addBaselineId(`class_word_${String(num).padStart(4, '0')}`);
        }
      }

      // 2. 生徒別キュレーションIDリスト
      if (studentId === '0012') {
        addBaselineId('card_1791393927923_pd4xbi');
        (window.CLASS_MIDORI_EXTRA_IDS || []).forEach(addBaselineId);
      } else if (studentId === '0013') {
        (window.CLASS_NANA_IDS || []).forEach(addBaselineId);
      } else if (studentId === '0014') {
        (window.CLASS_DANIEL_EXTRA_IDS || []).forEach(addBaselineId);
      } else if (studentId === '0023') {
        (window.CLASS_ARUN_IDS || []).forEach(addBaselineId);
        (window.CLASS_ARUN_EXTRA_IDS || []).forEach(addBaselineId);
      } else if (studentId === '0034') {
        (window.CLASS_SINLIN_IDS || []).forEach(addBaselineId);
      } else if (studentId === '0010') {
        (window.CLASS_ELIIE_IDS || []).forEach(addBaselineId);
      } else if (studentId === '0027') {
        const ids0027 = window.CLASS_0027_IDS || (window.CLASS_VOCAB_DATA || []).filter(c => c && c.studentId === '0027').map(c => c.id);
        Array.from(fcSet).forEach(cId => {
          if (cId.startsWith('card_') && !cId.startsWith('class_word_0027_')) {
            fcSet.delete(cId);
            delete folderMap[cId];
            needsSave = true;
          }
        });
        ids0027.forEach(addBaselineId);
      } else if (studentId === '0028') {
        const ids0028 = window.CLASS_0028_IDS || (window.CLASS_VOCAB_DATA || []).filter(c => c && c.studentId === '0028').map(c => c.id);
        Array.from(fcSet).forEach(cId => {
          if (cId.startsWith('card_') && !cId.startsWith('class_word_0028_')) {
            fcSet.delete(cId);
            delete folderMap[cId];
            needsSave = true;
          }
        });
        ids0028.forEach(addBaselineId);
      }

      // 3. CLASS_VOCAB_DATA 内の studentId タグ自動検出 (autoDiscoveredAny と完全同一)
      (window.CLASS_VOCAB_DATA || []).forEach(c => {
        if (c && c.id && (c.studentId === studentId || (Array.isArray(c.studentIds) && c.studentIds.includes(studentId)))) {
          addBaselineId(c.id);
        }
      });

      if (needsSave) {
        try {
          let folders = [];
          try { folders = JSON.parse(localStorage.getItem(foldersKey) || '[]'); } catch (e) { folders = []; }
          if (!Array.isArray(folders)) folders = [];
          if (!folders.find(f => f && (f.id === CLASS_FOLDER_ID || f.name === CLASS_FOLDER_NAME))) {
            folders.unshift({ id: CLASS_FOLDER_ID, name: CLASS_FOLDER_NAME });
            localStorage.setItem(foldersKey, JSON.stringify(folders));
          }
          localStorage.setItem(fcKey, JSON.stringify(Array.from(fcSet)));
          localStorage.setItem(mapKey, JSON.stringify(folderMap));
        } catch (e) {}
      }
    }

    getStorageKey() {
      const studentId = this.getCurrentStudentId();
      return `jlpt_progress_${studentId}`;
    }

    init() {
      const studentId = this.getCurrentStudentId();
      this.ensureStudentBaselineMylist(studentId);
      this.ensureMigratedCardsLoaded(studentId);

      const key = this.getStorageKey();
      const raw = safeLocalGet(key);
      if (raw) {
        try {
          this.data = JSON.parse(raw);
        } catch (e) {
          this.data = this.getDefaultData();
        }
      } else {
        this.data = this.getDefaultData();
      }
      if (!this.data || typeof this.data !== 'object') {
        this.data = this.getDefaultData();
      }
      if (!Array.isArray(this.data.savedVocab)) this.data.savedVocab = [];
      if (!Array.isArray(this.data.completedLessons)) this.data.completedLessons = [];
      this.data.completedLessonsMeta = normalizeCompletedLessonsMeta(this.data.completedLessons, this.data.completedLessonsMeta);
      this.data.completedLessons = Object.keys(this.data.completedLessonsMeta).filter(k => this.data.completedLessonsMeta[k].done);
      if (this.data.allUnlocked === undefined) this.data.allUnlocked = true;
      this.notify();
    }

    getDefaultData() {
      return {
        completedLessons: [],
        completedLessonsMeta: {},
        unlockedStages: [1, 2, 3],
        allUnlocked: true,
        savedVocab: [],
        points: 0
      };
    }

    hasPendingLessonSync(studentId) {
      const sid = String(studentId || this.getCurrentStudentId() || '');
      if (isLocalOnlyStudentId(sid)) return false;
      try { return localStorage.getItem(`haku_pending_lesson_sync_${sid}`) === '1'; } catch (e) { return false; }
    }

    setPendingLessonSync(studentId, pending) {
      const sid = String(studentId || '');
      if (isLocalOnlyStudentId(sid)) return;
      try {
        if (pending) localStorage.setItem(`haku_pending_lesson_sync_${sid}`, '1');
        else localStorage.removeItem(`haku_pending_lesson_sync_${sid}`);
      } catch (e) {}
    }

    save() {
      const key = this.getStorageKey();
      safeLocalSet(key, JSON.stringify(this.data), this.getCurrentStudentId());
      this.notify();
      this.syncToCloud();
    }

    // クラウドから取得したスナップショットデータを対象 studentId 専用のローカルストレージへ安全マージ
    // ★ 厳格生徒分離: 通信中に別生徒へ切り替わっていても、this.data や他生徒の jlpt_progress_* には絶対に混入させない！
    // ★ localResetRev 対応: サーバー側クリーンアップ発行時は古いローカルキャッシュをクラウド正本で丸ごと置換する
    isForeignExclusiveCardId(studentId, cardId) {
      return isForeignExclusiveCardIdForStudent(studentId, cardId);
    }

    applyCloudStudentData(studentId, cloudData) {
      if (isLocalOnlyStudentId(studentId) || !cloudData) return false;
      const isActiveStudent = (studentId === this.getCurrentStudentId());
      const targetProgKey = `jlpt_progress_${studentId}`;
      let targetProg = null;
      if (isActiveStudent && this.data && typeof this.data === 'object') {
        targetProg = this.data;
      } else {
        try { targetProg = JSON.parse(localStorage.getItem(targetProgKey) || 'null'); } catch (e) { targetProg = null; }
        if (!targetProg || typeof targetProg !== 'object') targetProg = this.getDefaultData();
      }
      if (!Array.isArray(targetProg.savedVocab)) targetProg.savedVocab = [];
      if (!Array.isArray(targetProg.completedLessons)) targetProg.completedLessons = [];
      if (!targetProg.completedLessonsMeta || typeof targetProg.completedLessonsMeta !== 'object' || Array.isArray(targetProg.completedLessonsMeta)) {
        targetProg.completedLessonsMeta = normalizeCompletedLessonsMeta(targetProg.completedLessons, null);
      }

      const revKey = `haku_synced_rev_${studentId}`;
      const cloudRev = Number(cloudData.localResetRev || 0);
      const localRev = Number(localStorage.getItem(revKey) || 0);
      if (cloudRev > 0 && localRev < cloudRev && !cloudData._customCardsIncomplete) {
        const cleanRemoved = Array.isArray(cloudData.removedIds) ? cloudData.removedIds.filter(Boolean) : [];
        const remSet = new Set(cleanRemoved);
        const cleanMylist = Array.from(new Set(
          (Array.isArray(cloudData.mylist) ? cloudData.mylist : [])
            .filter(id => typeof id === 'string' && id && !remSet.has(id) && !isForeignExclusiveCardIdForStudent(studentId, id))
        ));
        const cleanMylistSet = new Set(cleanMylist);
        const cleanCc = dedupeCustomCardsArray(Array.isArray(cloudData.customCards) ? cloudData.customCards : [])
          .filter(c => !remSet.has(c.id) && !remSet.has(normalizeWordKey(c.word)) && !isForeignExclusiveCardIdForStudent(studentId, c.id));
        const rawMap = (cloudData.cardFolderMap && typeof cloudData.cardFolderMap === 'object' && !Array.isArray(cloudData.cardFolderMap))
          ? cloudData.cardFolderMap : {};
        const cleanMap = {};
        Object.keys(rawMap).forEach(k => {
          if (cleanMylistSet.has(k) && !isForeignExclusiveCardIdForStudent(studentId, k)) cleanMap[k] = rawMap[k];
        });
        const cleanFolders = Array.isArray(cloudData.folders) && cloudData.folders.length > 0
          ? cloudData.folders
          : (Array.isArray(cloudData.mylistFolders) && cloudData.mylistFolders.length > 0 ? cloudData.mylistFolders : []);

        safeLocalSet(`haku_removed_ids_${studentId}`, JSON.stringify(cleanRemoved), studentId);
        safeLocalSet(`haku_mylist_${studentId}`, JSON.stringify(cleanMylist), studentId);
        safeLocalSet(`haku_custom_cards_${studentId}`, JSON.stringify(cleanCc), studentId);
        safeLocalSet(`haku_mylist_card_map_${studentId}`, JSON.stringify(cleanMap), studentId);
        if (cleanFolders.length > 0) {
          safeLocalSet(`haku_mylist_folders_${studentId}`, JSON.stringify(cleanFolders), studentId);
        }
        if (cloudData.mylistMeta && typeof cloudData.mylistMeta === 'object' && !Array.isArray(cloudData.mylistMeta)) {
          try {
            const localMeta = JSON.parse(safeLocalGet(`haku_mylist_meta_${studentId}`) || '{}') || {};
            const mergedMeta = { ...(localMeta || {}) };
            Object.keys(cloudData.mylistMeta).forEach(k => {
              const cm = cloudData.mylistMeta[k];
              if (!cm || typeof cm !== 'object') return;
              const lm = mergedMeta[k];
              mergedMeta[k] = {
                ...(lm || {}),
                ...cm,
                ...(lm && lm.addedAt && !cm.addedAt ? { addedAt: lm.addedAt } : {}),
                ...(lm && lm.savedDate && !cm.savedDate ? { savedDate: lm.savedDate } : {})
              };
            });
            safeLocalSet(`haku_mylist_meta_${studentId}`, JSON.stringify(mergedMeta), studentId);
          } catch (e) {}
        }
        try {
          const allCc = JSON.parse(safeLocalGet('haku_all_custom_cards') || '[]');
          const byId = new Map();
          (Array.isArray(allCc) ? allCc : []).forEach(c => {
            if (c && c.id && !isStubCard(c) && !isCorruptedCard(c)) byId.set(c.id, c);
          });
          cleanCc.forEach(c => {
            if (c && c.id && !isStubCard(c) && !isCorruptedCard(c)) {
              const prev = byId.get(c.id);
              byId.set(c.id, prev ? { ...prev, ...c } : c);
            }
          });
          safeLocalSet('haku_all_custom_cards', JSON.stringify(Array.from(byId.values())), studentId);
        } catch (e) {}
        if (cloudData.wordNames && typeof cloudData.wordNames === 'object') {
          try {
            const wnLocal = JSON.parse(localStorage.getItem('haku_word_names') || '{}');
            localStorage.setItem('haku_word_names', JSON.stringify({ ...(wnLocal || {}), ...cloudData.wordNames }));
          } catch (e) {}
        }
        targetProg.savedVocab = (Array.isArray(cloudData.savedVocab) ? cloudData.savedVocab : [])
          .filter(v => v && v.word && !remSet.has(normalizeWordKey(v.word)) && (!v.id || (!remSet.has(v.id) && !isForeignExclusiveCardIdForStudent(studentId, v.id))));
        if (Array.isArray(cloudData.completedLessons) || (cloudData.completedLessonsMeta && typeof cloudData.completedLessonsMeta === 'object')) {
          const mergedCl = mergeCompletedLessonsState(
            targetProg.completedLessons,
            targetProg.completedLessonsMeta,
            cloudData.completedLessons,
            cloudData.completedLessonsMeta
          );
          targetProg.completedLessons = mergedCl.completedLessons;
          targetProg.completedLessonsMeta = mergedCl.completedLessonsMeta;
        }
        this.applyLessonHubCloudFields(studentId, cloudData);
        this.ensureStudentBaselineMylist(studentId);
        safeLocalSet(targetProgKey, JSON.stringify(targetProg), studentId);
        safeLocalSet(revKey, String(cloudRev), studentId);
        if (isActiveStudent) {
          this.data = targetProg;
          this.notify();
        }
        this.broadcastMylistChange(studentId, false);
        return true;
      }

      let modified = false;

      // 0. removedIds の同期
      const remKey = `haku_removed_ids_${studentId}`;
      let localRemoved = [];
      try { localRemoved = JSON.parse(localStorage.getItem(remKey) || '[]'); } catch (e) { localRemoved = []; }
      const removedSet = new Set([
        ...(Array.isArray(localRemoved) ? localRemoved : []),
        ...(Array.isArray(cloudData.removedIds) ? cloudData.removedIds : [])
      ]);
      if (removedSet.size !== (Array.isArray(localRemoved) ? localRemoved.length : 0)) {
        localStorage.setItem(remKey, JSON.stringify(Array.from(removedSet)));
        modified = true;
      }

      // 1. customCards の同期（重複ID・重複単語・他生徒専用IDを完全排除）
      if (Array.isArray(cloudData.customCards)) {
        const ccKey = `haku_custom_cards_${studentId}`;
        let localCc = [];
        try { localCc = JSON.parse(safeLocalGet(ccKey) || '[]'); } catch (e) { localCc = []; }
        const beforeCount = Array.isArray(localCc) ? localCc.length : 0;
        const beforeIdsSig = (Array.isArray(localCc) ? localCc.map(c => c && c.id).join('|') : '');

        const combinedCc = dedupeCustomCardsArray([
          ...(Array.isArray(localCc) ? localCc : []),
          ...cloudData.customCards
        ]).filter(c => !removedSet.has(c.id) && !removedSet.has(normalizeWordKey(c.word)) && !isForeignExclusiveCardIdForStudent(studentId, c.id));

        const afterIdsSig = combinedCc.map(c => c.id).join('|');
        if (combinedCc.length !== beforeCount || afterIdsSig !== beforeIdsSig) {
          safeLocalSet(ccKey, JSON.stringify(combinedCc), studentId);
          modified = true;
        }

        // haku_all_custom_cards にも反映（index.html 側で即解決できるよう同期）
        try {
          const allCc = JSON.parse(safeLocalGet('haku_all_custom_cards') || '[]');
          const mergedAll = dedupeCustomCardsArray([...(Array.isArray(allCc) ? allCc : []), ...combinedCc]);
          safeLocalSet('haku_all_custom_cards', JSON.stringify(mergedAll), studentId);
        } catch (e) {}
      }

      // 2. フラッシュカードの mylist（ID配列）の同期
      if (Array.isArray(cloudData.mylist)) {
        const fcKey = `haku_mylist_${studentId}`;
        let localFcMylist = [];
        try { localFcMylist = JSON.parse(localStorage.getItem(fcKey) || '[]'); } catch (e) { localFcMylist = []; }
        const beforeSet = new Set((Array.isArray(localFcMylist) ? localFcMylist : []).filter(id => id && !removedSet.has(id) && !isForeignExclusiveCardIdForStudent(studentId, id)));
        const beforeSize = beforeSet.size;

        cloudData.mylist.forEach(id => {
          if (id && typeof id === 'string' && !removedSet.has(id) && !isForeignExclusiveCardIdForStudent(studentId, id)) {
            beforeSet.add(id);
          }
        });

        const mergedArr = Array.from(beforeSet);
        if (mergedArr.length !== (Array.isArray(localFcMylist) ? localFcMylist.length : 0) || mergedArr.length !== beforeSize) {
          localStorage.setItem(fcKey, JSON.stringify(mergedArr));
          modified = true;
        }
      }

      // 3. フォルダマップの同期
      if (cloudData.cardFolderMap && typeof cloudData.cardFolderMap === 'object') {
        const mapKey = `haku_mylist_card_map_${studentId}`;
        let localMap = {};
        try { localMap = JSON.parse(localStorage.getItem(mapKey) || '{}'); } catch (e) { localMap = {}; }
        const nextMap = { ...cloudData.cardFolderMap, ...(localMap || {}) };
        Object.keys(nextMap).forEach(k => {
          if (isForeignExclusiveCardIdForStudent(studentId, k)) delete nextMap[k];
        });
        if (Object.keys(nextMap).length !== Object.keys(localMap || {}).length) {
          localStorage.setItem(mapKey, JSON.stringify(nextMap));
          modified = true;
        }
      }

      // 3a. フォルダ一覧 ＆ マイリスト詳細メタ（ステータス・先生に聞く・質問メモ・不正解）の同期
      if (Array.isArray(cloudData.mylistFolders) && cloudData.mylistFolders.length > 0) {
        try {
          const foldersKey = `haku_mylist_folders_${studentId}`;
          let localFolders = JSON.parse(localStorage.getItem(foldersKey) || '[]');
          if (!Array.isArray(localFolders)) localFolders = [];
          const seen = new Set(localFolders.map(f => f && f.id).filter(Boolean));
          let fChanged = false;
          cloudData.mylistFolders.forEach(cf => {
            if (cf && cf.id && cf.name && !seen.has(cf.id)) {
              localFolders.push({ id: cf.id, name: cf.name });
              seen.add(cf.id);
              fChanged = true;
            }
          });
          if (fChanged) {
            localStorage.setItem(foldersKey, JSON.stringify(localFolders));
            modified = true;
          }
        } catch (e) {}
      }

      if (cloudData.mylistMeta && typeof cloudData.mylistMeta === 'object') {
        try {
          const metaKey = `haku_mylist_meta_${studentId}`;
          let localMeta = JSON.parse(localStorage.getItem(metaKey) || '{}');
          if (!localMeta || typeof localMeta !== 'object' || Array.isArray(localMeta)) localMeta = {};
          let metaChanged = false;
          Object.keys(cloudData.mylistMeta).forEach(k => {
            const cm = cloudData.mylistMeta[k];
            const lm = localMeta[k];
            if (!cm || typeof cm !== 'object') return;
            if (!lm || (cm.updatedAt && (!lm.updatedAt || cm.updatedAt > lm.updatedAt))) {
              localMeta[k] = {
                ...(lm || {}),
                ...cm,
                ...(lm && lm.addedAt && !cm.addedAt ? { addedAt: lm.addedAt } : {}),
                ...(lm && lm.savedDate && !cm.savedDate ? { savedDate: lm.savedDate } : {})
              };
              metaChanged = true;
            }
          });
          if (metaChanged) {
            localStorage.setItem(metaKey, JSON.stringify(localMeta));
            modified = true;
          }
        } catch (e) {}
      }

      // 3b. wordNames レジストリの同期（IDのみ残ったカードも確実に単語名から復元）
      if (cloudData.wordNames && typeof cloudData.wordNames === 'object') {
        try {
          const wnLocal = JSON.parse(localStorage.getItem('haku_word_names') || '{}');
          const nextWn = { ...(wnLocal || {}), ...cloudData.wordNames };
          if (Object.keys(nextWn).length !== Object.keys(wnLocal || {}).length) {
            localStorage.setItem('haku_word_names', JSON.stringify(nextWn));
            modified = true;
          }
        } catch (e) {}
      }

      // 4. savedVocab の同期（必ず対象 studentId の targetProg に対して行う！）
      if (Array.isArray(cloudData.savedVocab)) {
        const existingSaved = (targetProg.savedVocab || []).filter(
          v => v && v.word && !removedSet.has(normalizeWordKey(v.word)) && (!v.id || (!removedSet.has(v.id) && !isForeignExclusiveCardIdForStudent(studentId, v.id)))
        );
        const localMap = new Map(existingSaved.map(v => [normalizeWordKey(v.word), v]));
        let svChanged = existingSaved.length !== (targetProg.savedVocab || []).length;

        cloudData.savedVocab.forEach(v => {
          if (!v || !v.word) return;
          const wKey = normalizeWordKey(v.word);
          if (!wKey || removedSet.has(wKey) || (v.id && (removedSet.has(v.id) || isForeignExclusiveCardIdForStudent(studentId, v.id)))) return;
          if (!localMap.has(wKey)) {
            localMap.set(wKey, v);
            svChanged = true;
          }
        });
        if (svChanged) {
          targetProg.savedVocab = Array.from(localMap.values());
          modified = true;
        }
      }

      // 5. completedLessons / completedLessonsMeta の1レッスン単位LWW非破壊同期（完了ON/OFF両対応）
      if (Array.isArray(cloudData.completedLessons) || (cloudData.completedLessonsMeta && typeof cloudData.completedLessonsMeta === 'object')) {
        const beforeSig = completedLessonsStateSignature(targetProg.completedLessons, targetProg.completedLessonsMeta);
        const mergedCl = mergeCompletedLessonsState(
          targetProg.completedLessons,
          targetProg.completedLessonsMeta,
          cloudData.completedLessons,
          cloudData.completedLessonsMeta
        );
        const afterSig = completedLessonsStateSignature(mergedCl.completedLessons, mergedCl.completedLessonsMeta);
        if (afterSig !== beforeSig || JSON.stringify(mergedCl.completedLessons) !== JSON.stringify(targetProg.completedLessons || [])) {
          targetProg.completedLessons = mergedCl.completedLessons;
          targetProg.completedLessonsMeta = mergedCl.completedLessonsMeta;
          modified = true;
        }
      }

      // 6. 生徒別の宿題・日記・授業復習ノートの非破壊マージ同期（他生徒混入ゼロ・完了/添削ステータス優先保持）
      if (this.applyLessonHubCloudFields(studentId, cloudData)) {
        modified = true;
      }

      this.ensureStudentBaselineMylist(studentId);

      if (modified) {
        localStorage.setItem(targetProgKey, JSON.stringify(targetProg));
        if (studentId === this.getCurrentStudentId()) {
          this.data = targetProg;
          this.notify();
        }
      }
      return modified;
    }

    // ローカルにクラウド未反映のユーザー／先生追加単語が残っているか安全に検知する（削除済み・他生徒ID・初期ベースラインIDは除外）
    captureLocalMylistSnapshotForAutoHeal(studentId) {
      const sid = String(studentId || '').trim();
      if (isLocalOnlyStudentId(sid)) return null;
      let mylist = [];
      let customCards = [];
      let removedIds = [];
      let savedVocab = [];
      const localRev = Number(localStorage.getItem(`haku_synced_rev_${sid}`) || 0);
      try { mylist = JSON.parse(localStorage.getItem(`haku_mylist_${sid}`) || '[]'); } catch (e) { mylist = []; }
      try { customCards = JSON.parse(safeLocalGet(`haku_custom_cards_${sid}`) || '[]'); } catch (e) { customCards = []; }
      try { removedIds = JSON.parse(localStorage.getItem(`haku_removed_ids_${sid}`) || '[]'); } catch (e) { removedIds = []; }
      try {
        const prog = JSON.parse(safeLocalGet(`jlpt_progress_${sid}`) || 'null');
        if (prog && Array.isArray(prog.savedVocab)) savedVocab = prog.savedVocab;
      } catch (e) { savedVocab = []; }
      return {
        localRev,
        mylist: Array.isArray(mylist) ? mylist : [],
        customCards: Array.isArray(customCards) ? customCards : [],
        removedIds: Array.isArray(removedIds) ? removedIds : [],
        savedVocab: Array.isArray(savedVocab) ? savedVocab : []
      };
    }

    detectUnsyncedLocalMylistDelta(studentId, cloudData, localSnap) {
      const sid = String(studentId || '').trim();
      if (isLocalOnlyStudentId(sid) || !cloudData || typeof cloudData !== 'object' || !localSnap) return [];
      if (cloudData._customCardsIncomplete) return [];
      // サーバー側 localResetRev によるクリーンアップが走った場合は絶対に逆流させない
      const cloudRev = Number(cloudData.localResetRev || 0);
      if (cloudRev > 0 && Number(localSnap.localRev || 0) < cloudRev) return [];
      // 部分モック／未初期化ドキュメントでは誤発火させない
      const hasCloudMylist = Array.isArray(cloudData.mylist);
      const hasCloudCards = Array.isArray(cloudData.customCards);
      if (!hasCloudMylist && !hasCloudCards) return [];

      const removedSet = new Set([
        ...(Array.isArray(localSnap.removedIds) ? localSnap.removedIds : []),
        ...(Array.isArray(cloudData.removedIds) ? cloudData.removedIds : [])
      ]);
      const cloudMylistSet = new Set(hasCloudMylist ? cloudData.mylist : []);
      const cloudCardIdSet = new Set();
      const cloudCardWordSet = new Set();
      (hasCloudCards ? cloudData.customCards : []).forEach(c => {
        if (!c || typeof c !== 'object') return;
        if (c.id) cloudCardIdSet.add(c.id);
        const wk = normalizeWordKey(c.word);
        if (wk) cloudCardWordSet.add(wk);
      });

      const isStaticBaselineId = (id) => {
        if (!id || typeof id !== 'string') return true;
        if (id.startsWith('class_word_')) return true;
        if (sid === '0012' && id === 'card_1791393927923_pd4xbi') return true;
        return false;
      };

      const missingIds = new Set();
      (localSnap.customCards || []).forEach(c => {
        if (!c || !c.id || isStubCard(c) || isCorruptedCard(c)) return;
        if (isForeignExclusiveCardIdForStudent(sid, c.id)) return;
        const wk = normalizeWordKey(c.word);
        if (removedSet.has(c.id) || (wk && removedSet.has(wk))) return;
        if (!cloudCardIdSet.has(c.id) && (!wk || !cloudCardWordSet.has(wk))) {
          missingIds.add(c.id);
        }
      });

      if (hasCloudMylist) {
        (localSnap.mylist || []).forEach(id => {
          if (typeof id !== 'string' || !id) return;
          if (isStaticBaselineId(id)) return;
          if (removedSet.has(id) || isForeignExclusiveCardIdForStudent(sid, id)) return;
          if (!cloudMylistSet.has(id)) {
            missingIds.add(id);
          }
        });
      }

      return Array.from(missingIds);
    }

    maybeAutoHealUnsyncedLocal(studentId, cloudData, localSnap) {
      const sid = String(studentId || '').trim();
      if (isLocalOnlyStudentId(sid)) return null;
      if (isE2ESandbox() && !(typeof window !== 'undefined' && window.__HAKU_ALLOW_MOCK_CLOUD_PUSH__)) return null;
      const missingIds = this.detectUnsyncedLocalMylistDelta(sid, cloudData, localSnap);
      if (!missingIds.length) return null;
      const now = Date.now();
      const lastTry = Number(this._autoHealLastAttemptByStudent[sid] || 0);
      if (now - lastTry < AUTO_HEAL_COOLDOWN_MS) return null;
      this._autoHealLastAttemptByStudent[sid] = now;
      const healPromise = Promise.resolve(
        this.syncToCloud(sid, { forceDeltaCardIds: missingIds, isAutoHeal: true })
      ).then((ok) => {
        this._lastAutoHealResultByStudent[sid] = {
          ts: Date.now(),
          count: missingIds.length,
          ids: missingIds.slice(0, 30),
          ok: ok === true
        };
        return ok === true;
      }).catch(() => {
        this._lastAutoHealResultByStudent[sid] = {
          ts: Date.now(),
          count: missingIds.length,
          ids: missingIds.slice(0, 30),
          ok: false
        };
        return false;
      });
      this._lastAutoHealPromiseByStudent[sid] = healPromise;
      return healPromise;
    }

    // ==========================================
    // 🌐 Firebase Cloud Firestore 双方向同期 (REST最優先でAuth切替衝突ゼロ ＋ タイムアウト保護 ＋ SDK フォールバック完備)
    // ==========================================
    async syncFromCloud() {
      if (isE2ESandbox() && !(typeof window !== 'undefined' && window.__HAKU_ALLOW_MOCK_CLOUD_PULL__)) return;
      const studentId = this.getCurrentStudentId();
      if (isLocalOnlyStudentId(studentId)) return;
      if (this._syncFromCloudInFlight[studentId]) return this._syncFromCloudInFlight[studentId];

      const runPull = async () => {
        const localSnapBeforePull = this.captureLocalMylistSnapshotForAutoHeal(studentId);
        // 1) 最優先: 生徒別独立トークンの REST 直接取得（先生の連続生徒切替でも PERMISSION_DENIED ゼロ＆15秒タイムアウト保護！）
        try {
          let token = await this.getRestIdToken(studentId);
          if (token) {
            const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(studentId)}`;
            let resp = await fetchWithTimeout(url, { headers: { 'Authorization': `Bearer ${token}` } });
            if (resp.status === 401 || resp.status === 403) {
              token = await this.refreshRestTokenAfterHttpError(studentId, resp.status);
              if (token) {
                resp = await fetchWithTimeout(url, { headers: { 'Authorization': `Bearer ${token}` } });
              }
            }
            if (resp.status === 404) {
              if (this.hasPendingLessonSync(studentId)) {
                this.syncCompletedLessonsToCloud(studentId);
              }
              return;
            }
            if (resp.ok) {
              const doc = await resp.json();
              const cloudData = fromFirestoreDoc(doc);
              if (cloudData) {
                const restAuthFetch = (u, o) => fetchWithTimeout(u, { ...(o || {}), headers: { ...((o && o.headers) || {}), 'Authorization': `Bearer ${token}` } });
                const hydrated = await this.hydrateCloudDocChunksViaRest(studentId, cloudData, restAuthFetch);
                const lhHydrated = await this.hydrateLessonHubChunksViaRest(studentId, hydrated.data || cloudData, restAuthFetch);
                const resolvedCloud = Object.assign({}, lhHydrated.data || hydrated.data || cloudData);
                if (!hydrated.ok) resolvedCloud._customCardsIncomplete = true;
                if (!lhHydrated.ok) resolvedCloud._lessonHubIncomplete = true;
                this.applyCloudStudentData(studentId, resolvedCloud);
                if (hydrated.ok) {
                  this.maybeAutoHealUnsyncedLocal(studentId, resolvedCloud, localSnapBeforePull);
                }
              }
              if (this.hasPendingLessonSync(studentId)) {
                this.syncCompletedLessonsToCloud(studentId);
              }
              return;
            }
          }
        } catch (e) {
          console.warn('Cloud sync pull REST notice, trying SDK fallback:', e);
        }

        // 2) フォールバック: Firebase JS SDK（REST認証が失敗/ロックでクールダウン中の場合は重複失敗を避けて即終了＋タイムアウト保護）
        const curPass = this.getStudentPasscode(studentId);
        if (isStudentAuthCoolingDown(studentId, curPass)) return;
        initFirebase();
        if (isFirebaseReady && fbDb) {
          try {
            const okAuth = await withTimeoutPromise(this.ensureAuthenticatedForStudent(studentId), getEffectiveSdkTimeoutMs(), 'sdk_pull_auth_timeout');
            if (!okAuth) return;
            const docRef = fbDb.collection('students').doc(studentId);
            const snap = await withTimeoutPromise(docRef.get(), getEffectiveSdkTimeoutMs(), 'sdk_pull_get_timeout');
            if (snap.exists) {
              const rawSdk = snap.data() || {};
              const hydrated = await withTimeoutPromise(this.hydrateCloudDocChunksViaSdk(docRef, rawSdk), getEffectiveSdkTimeoutMs(), 'sdk_pull_chunks_timeout');
              const lhHydrated = await withTimeoutPromise(this.hydrateLessonHubChunksViaSdk(docRef, hydrated.data || rawSdk), getEffectiveSdkTimeoutMs(), 'sdk_pull_lh_chunks_timeout');
              const resolvedCloud = Object.assign({}, lhHydrated.data || hydrated.data || rawSdk);
              if (!hydrated.ok) resolvedCloud._customCardsIncomplete = true;
              if (!lhHydrated.ok) resolvedCloud._lessonHubIncomplete = true;
              this.applyCloudStudentData(studentId, resolvedCloud);
              this.maybeAutoHealUnsyncedLocal(studentId, resolvedCloud, localSnapBeforePull);
            }
            if (this.hasPendingLessonSync(studentId)) {
              this.syncCompletedLessonsToCloud(studentId);
            }
          } catch (err) {
            console.warn('Cloud sync pull SDK notice:', err.message);
          }
        }
      };

      const p = runPull().finally(() => {
        if (this._syncFromCloudInFlight[studentId] === p) {
          delete this._syncFromCloudInFlight[studentId];
        }
      });
      this._syncFromCloudInFlight[studentId] = p;
      return p;
    }

    // ==========================================
    // ✅ レッスン完了(Done)専用の高速・確実・軽量 REST最優先クラウド同期
    //    ・生徒別独立トークンで先生の連続切替でも PERMISSION_DENIED ゼロ
    //    ・同一生徒の連続クリックを直列キュー化してレース消失ゼロ
    //    ・keepalive:true で押した直後に別画面へ移動・タブ閉じしても完了
    //    ・送信前クラウドマージ(LWW)で相手端末の同時Doneを絶対に消さない
    //    ・一時オフライン/失敗時はpendingフラグで復帰・再オープン時に自動再送
    // ==========================================
    syncCompletedLessonsToCloud(explicitStudentId) {
      if (isE2ESandbox() && !(typeof window !== 'undefined' && window.__HAKU_ALLOW_MOCK_CLOUD_PUSH__)) {
        return Promise.resolve(false);
      }
      const studentId = String(explicitStudentId || this.getCurrentStudentId() || '');
      if (isLocalOnlyStudentId(studentId)) return Promise.resolve(false);

      this.setPendingLessonSync(studentId, true);

      if (this._completedLessonsSyncQueued[studentId]) {
        return this._completedLessonsSyncChains[studentId] || Promise.resolve(false);
      }
      this._completedLessonsSyncQueued[studentId] = true;

      const prevChain = this._completedLessonsSyncChains[studentId] || Promise.resolve();
      const nextChain = prevChain.catch(() => {}).then(async () => {
        this._completedLessonsSyncQueued[studentId] = false;
        return this._executeCompletedLessonsCloudPush(studentId);
      });
      this._completedLessonsSyncChains[studentId] = nextChain;
      return nextChain;
    }

    async _executeCompletedLessonsCloudPush(studentId) {
      const targetProgKey = `jlpt_progress_${studentId}`;
      const readLocalProg = () => {
        let p = null;
        try { p = JSON.parse(localStorage.getItem(targetProgKey) || 'null'); } catch (e) { p = null; }
        if (!p || typeof p !== 'object') p = this.getDefaultData();
        if (!Array.isArray(p.completedLessons)) p.completedLessons = [];
        p.completedLessonsMeta = normalizeCompletedLessonsMeta(p.completedLessons, p.completedLessonsMeta);
        p.completedLessons = Object.keys(p.completedLessonsMeta).filter(k => p.completedLessonsMeta[k].done);
        return p;
      };

      const writeMergedLocal = (mergedCl) => {
        const latestLocal = readLocalProg();
        // 通信中にさらにローカルで押された最新クリックも絶対に落とさないよう再マージ
        const finalMerged = mergeCompletedLessonsState(
          latestLocal.completedLessons,
          latestLocal.completedLessonsMeta,
          mergedCl.completedLessons,
          mergedCl.completedLessonsMeta
        );
        latestLocal.completedLessons = finalMerged.completedLessons;
        latestLocal.completedLessonsMeta = finalMerged.completedLessonsMeta;
        try { localStorage.setItem(targetProgKey, JSON.stringify(latestLocal)); } catch (e) {}
        if (studentId === this.getCurrentStudentId()) {
          if (!this.data || typeof this.data !== 'object') this.data = this.getDefaultData();
          this.data.completedLessons = finalMerged.completedLessons;
          this.data.completedLessonsMeta = finalMerged.completedLessonsMeta;
          this.notify();
        }
        return finalMerged;
      };

      const localProg = readLocalProg();
      let mergedCl = {
        completedLessons: localProg.completedLessons,
        completedLessonsMeta: localProg.completedLessonsMeta
      };

      // 1) 最優先: Firestore REST API (生徒別独立トークン + keepalive)
      try {
        let token = await this.getRestIdToken(studentId);
        if (token) {
          const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(studentId)}`;
          const fetchWithTokenRefresh = async (url, opts) => {
            let res = await fetchWithTimeout(url, {
              ...opts,
              headers: { ...(opts.headers || {}), 'Authorization': `Bearer ${token}` }
            });
            if (res.status === 401 || res.status === 403) {
              token = await this.refreshRestTokenAfterHttpError(studentId, res.status);
              if (!token) return res;
              res = await fetchWithTimeout(url, {
                ...opts,
                headers: { ...(opts.headers || {}), 'Authorization': `Bearer ${token}` }
              });
            }
            return res;
          };

          // 送信前クラウドマージ（相手側端末で同時刻に押された別レッスンのDoneを保護）
          try {
            const getResp = await fetchWithTokenRefresh(baseUrl, { method: 'GET' });
            if (getResp.ok) {
              const existingDoc = fromFirestoreDoc(await getResp.json());
              if (existingDoc && (Array.isArray(existingDoc.completedLessons) || (existingDoc.completedLessonsMeta && typeof existingDoc.completedLessonsMeta === 'object'))) {
                const preSig = completedLessonsStateSignature(mergedCl.completedLessons, mergedCl.completedLessonsMeta);
                mergedCl = writeMergedLocal(mergeCompletedLessonsState(
                  mergedCl.completedLessons,
                  mergedCl.completedLessonsMeta,
                  existingDoc.completedLessons,
                  existingDoc.completedLessonsMeta
                ));
                if (completedLessonsStateSignature(mergedCl.completedLessons, mergedCl.completedLessonsMeta) !== preSig) {
                  this.broadcastProgressChange(studentId);
                }
              }
            }
          } catch (_) {}

          // 直前の通信中クリックがあればそれも取り込む
          const beforePatchLocal = readLocalProg();
          mergedCl = mergeCompletedLessonsState(
            beforePatchLocal.completedLessons,
            beforePatchLocal.completedLessonsMeta,
            mergedCl.completedLessons,
            mergedCl.completedLessonsMeta
          );

          const bodyStr = JSON.stringify({
            fields: {
              completedLessons: toFirestoreValue(mergedCl.completedLessons),
              completedLessonsMeta: toFirestoreValue(mergedCl.completedLessonsMeta)
            }
          });
          const mask = 'updateMask.fieldPaths=completedLessons&updateMask.fieldPaths=completedLessonsMeta';
          const useKeepalive = utf8ByteLength(bodyStr) < 58000;
          const patchOpts = {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: bodyStr
          };
          if (useKeepalive) {
            patchOpts.keepalive = true;
          }
          let patchResp;
          try {
            patchResp = await fetchWithTokenRefresh(`${baseUrl}?${mask}`, patchOpts);
          } catch (patchErr) {
            const isAbort = Boolean(patchErr && (patchErr.name === 'AbortError' || patchErr.code === 'timeout' || String(patchErr.message || '').toLowerCase().includes('abort')));
            if (useKeepalive && !isAbort) {
              patchResp = await fetchWithTokenRefresh(`${baseUrl}?${mask}`, {
                ...patchOpts,
                keepalive: false
              });
            } else {
              throw patchErr;
            }
          }
          if (patchResp && patchResp.ok) {
            // 送信中に新規クリックが無ければpending解除
            const afterLocal = readLocalProg();
            if (completedLessonsStateSignature(afterLocal.completedLessons, afterLocal.completedLessonsMeta) === completedLessonsStateSignature(mergedCl.completedLessons, mergedCl.completedLessonsMeta)) {
              this.setPendingLessonSync(studentId, false);
            } else {
              this.syncCompletedLessonsToCloud(studentId);
            }
            return true;
          }
        }
      } catch (e) {
        console.warn('Completed lessons REST sync notice, trying SDK fallback:', e);
      }

      // 2) フォールバック: Firebase JS SDK
      initFirebase();
      if (isFirebaseReady && fbDb && studentId === this.getCurrentStudentId()) {
        try {
          await this.ensureAuthenticatedForStudent(studentId);
          const docRef = fbDb.collection('students').doc(studentId);
          try {
            const snap = await docRef.get();
            if (snap.exists) {
              const cd = snap.data() || {};
              if (Array.isArray(cd.completedLessons) || (cd.completedLessonsMeta && typeof cd.completedLessonsMeta === 'object')) {
                mergedCl = writeMergedLocal(mergeCompletedLessonsState(
                  mergedCl.completedLessons,
                  mergedCl.completedLessonsMeta,
                  cd.completedLessons,
                  cd.completedLessonsMeta
                ));
              }
            }
          } catch (_) {}
          await docRef.set({
            completedLessons: mergedCl.completedLessons,
            completedLessonsMeta: mergedCl.completedLessonsMeta,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
          const afterLocal = readLocalProg();
          if (completedLessonsStateSignature(afterLocal.completedLessons, afterLocal.completedLessonsMeta) === completedLessonsStateSignature(mergedCl.completedLessons, mergedCl.completedLessonsMeta)) {
            this.setPendingLessonSync(studentId, false);
          } else {
            this.syncCompletedLessonsToCloud(studentId);
          }
          return true;
        } catch (err) {
          console.warn('Completed lessons SDK sync notice:', err.message);
        }
      }

      return false;
    }

    broadcastProgressChange(studentId) {
      try {
        if (this._syncChannel) {
          this._syncChannel.postMessage({ type: 'progress_updated', studentId: studentId, ts: Date.now() });
        }
      } catch (e) {}
      try {
        if (typeof window !== 'undefined' && window.parent && window.parent !== window && window.parent.UserProgress) {
          window.parent.UserProgress.onExternalStorageUpdate(false);
        }
      } catch (e) {}
    }

    async setupRealtimeListener() {
      if (isE2ESandbox()) return;
      initFirebase();
      if (!isFirebaseReady || !fbDb) return;
      const studentId = this.getCurrentStudentId();
      if (isLocalOnlyStudentId(studentId)) {
        if (this.unsubscribeRealtime) {
          this.unsubscribeRealtime();
          this.unsubscribeRealtime = null;
        }
        return;
      }

      if (this.currentSubscribedStudentId === studentId && this.unsubscribeRealtime) {
        return;
      }

      if (this.unsubscribeRealtime) {
        this.unsubscribeRealtime();
        this.unsubscribeRealtime = null;
      }

      try {
        await this.ensureAuthenticatedForStudent(studentId);
        // ★ 認証待ちの間に別生徒へ切り替わっていたら古い生徒のリスナーを張らない
        if (this.getCurrentStudentId() !== studentId) return;
        const docRef = fbDb.collection('students').doc(studentId);
        this.currentSubscribedStudentId = studentId;
        this._lastSnapshotNonPresenceSig = null;
        this.unsubscribeRealtime = docRef.onSnapshot((snap) => {
          if (!snap || !snap.exists) return;
          if (this.currentSubscribedStudentId !== studentId) return;
          const snapData = snap.data() || {};
          // Prevent presence-only 60s heartbeat updates from re-fetching all mylist_chunks & lesson_hub_chunks (Read Amplification Fix)
          const nonPresenceObj = {};
          Object.keys(snapData).sort().forEach((k) => {
            if (k === 'presenceOnline' || k === 'presenceLastSeenAt' || k === 'presenceUpdatedAt') return;
            nonPresenceObj[k] = snapData[k];
          });
          let nonPresenceSig = '';
          try { nonPresenceSig = JSON.stringify(nonPresenceObj); } catch (_) { nonPresenceSig = String(Date.now()); }
          if (this._lastSnapshotNonPresenceSig !== null && this._lastSnapshotNonPresenceSig === nonPresenceSig) {
            return;
          }
          this._lastSnapshotNonPresenceSig = nonPresenceSig;
          if (Number(snapData.customCardsChunkCount || 0) > 0 || hasLessonHubChunks(snapData)) {
            this.hydrateCloudDocChunksViaSdk(docRef, snapData)
              .then((hydrated) => this.hydrateLessonHubChunksViaSdk(docRef, hydrated.data || snapData).then((lhHydrated) => ({ hydrated, lhHydrated })))
              .then(({ hydrated, lhHydrated }) => {
                if (this.currentSubscribedStudentId !== studentId) return;
                const resolved = Object.assign({}, (lhHydrated && lhHydrated.data) || (hydrated && hydrated.data) || snapData);
                if (hydrated && !hydrated.ok) resolved._customCardsIncomplete = true;
                if (lhHydrated && !lhHydrated.ok) resolved._lessonHubIncomplete = true;
                this.applyCloudStudentData(studentId, resolved);
              }).catch(() => {
                if (this.currentSubscribedStudentId !== studentId) return;
                const partial = Object.assign({}, snapData, { _customCardsIncomplete: true, _lessonHubIncomplete: true });
                this.applyCloudStudentData(studentId, partial);
              });
          } else {
            this.applyCloudStudentData(studentId, snapData);
          }
        }, (err) => {
          console.warn('Realtime listener notice:', err.message);
        });
      } catch (err) {
        console.warn('setupRealtimeListener note:', err);
      }
    }

    queueForceDeltaCardIds(studentId, ids) {
      const sid = String(studentId || '').trim();
      if (!sid || !Array.isArray(ids) || !ids.length) return;
      if (!this._queuedForceDeltaIds[sid]) this._queuedForceDeltaIds[sid] = [];
      const set = new Set(this._queuedForceDeltaIds[sid]);
      ids.forEach(id => { if (id && typeof id === 'string') set.add(id); });
      this._queuedForceDeltaIds[sid] = Array.from(set);
    }

    consumeForceDeltaCardIds(studentId, explicitIds) {
      const sid = String(studentId || '').trim();
      const set = new Set();
      if (Array.isArray(explicitIds)) {
        explicitIds.forEach(id => { if (id && typeof id === 'string') set.add(id); });
      }
      if (sid && Array.isArray(this._queuedForceDeltaIds[sid])) {
        this._queuedForceDeltaIds[sid].forEach(id => { if (id && typeof id === 'string') set.add(id); });
        delete this._queuedForceDeltaIds[sid];
      }
      return Array.from(set);
    }

    recordCloudSyncError(studentId, errObj) {
      const rec = {
        studentId: String(studentId || ''),
        reason: (errObj && errObj.reason) || 'unknown',
        status: Number((errObj && errObj.status) || 0),
        message: String((errObj && errObj.message) || ''),
        bytes: Number((errObj && errObj.bytes) || 0),
        ts: Date.now()
      };
      this.lastCloudSyncError = rec;
      if (rec.studentId) this._lastCloudSyncErrorByStudent[rec.studentId] = rec;
      return rec;
    }

    clearCloudSyncError(studentId) {
      const sid = String(studentId || '');
      if (sid && this._lastCloudSyncErrorByStudent[sid]) {
        delete this._lastCloudSyncErrorByStudent[sid];
      }
      if (this.lastCloudSyncError && (!sid || this.lastCloudSyncError.studentId === sid)) {
        this.lastCloudSyncError = null;
      }
    }

    getLastCloudSyncError(studentId) {
      const sid = String(studentId || '');
      if (sid && this._lastCloudSyncErrorByStudent[sid]) return this._lastCloudSyncErrorByStudent[sid];
      return this.lastCloudSyncError || null;
    }

    formatCloudSyncErrorJa(err) {
      return formatCloudSyncErrorJa(err);
    }

    getLastCloudSyncErrorJa(studentId) {
      return formatCloudSyncErrorJa(this.getLastCloudSyncError(studentId));
    }

    estimateFirestoreBytes(val) {
      return estimateFirestoreBytes(val);
    }

    compactCustomCardForCloud(card, lang) {
      return compactCustomCardForCloud(card, lang);
    }

    compactSavedVocabForCloud(savedVocabArr, customCardsArr) {
      return compactSavedVocabForCloud(savedVocabArr, customCardsArr);
    }

    splitCustomCardsIntoChunks(cards, headLimitBytes, chunkLimitBytes) {
      return splitCustomCardsIntoChunks(cards, headLimitBytes, chunkLimitBytes);
    }

    hasLessonHubChunks(doc) {
      return hasLessonHubChunks(doc);
    }

    buildLessonHubCloudPlan(opts) {
      return buildLessonHubCloudPlan(opts);
    }

    async hydrateCloudDocChunksViaRest(studentId, cloudData, fetchRestFn) {
      if (!cloudData || typeof cloudData !== 'object') return { ok: true, data: cloudData };
      const chunkCount = Number(cloudData.customCardsChunkCount || 0);
      if (!(chunkCount > 0)) return { ok: true, data: cloudData };
      const baseChunksUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(studentId)}/${CLOUD_MYLIST_CHUNKS_COLLECTION}`;
      const chunkCardsByIdx = new Array(chunkCount);
      let failed = false;
      let lastStatus = 0;
      await Promise.all(Array.from({ length: chunkCount }, (_, i) => (async () => {
        try {
          const r = await fetchRestFn(`${baseChunksUrl}/cc_${i}`, { method: 'GET' });
          if (r && r.status === 404) {
            chunkCardsByIdx[i] = [];
            return;
          }
          if (!r || !r.ok) {
            failed = true;
            lastStatus = r ? r.status : 0;
            chunkCardsByIdx[i] = [];
            return;
          }
          const cdoc = fromFirestoreDoc(await r.json());
          chunkCardsByIdx[i] = (cdoc && Array.isArray(cdoc.cards)) ? cdoc.cards : [];
        } catch (e) {
          failed = true;
          chunkCardsByIdx[i] = [];
        }
      })()));
      const merged = [
        ...(Array.isArray(cloudData.customCards) ? cloudData.customCards : [])
      ];
      for (let i = 0; i < chunkCount; i++) {
        if (Array.isArray(chunkCardsByIdx[i]) && chunkCardsByIdx[i].length > 0) {
          merged.push(...chunkCardsByIdx[i]);
        }
      }
      const nextDoc = {
        ...cloudData,
        customCards: dedupeCustomCardsArray(merged)
      };
      if (failed) nextDoc._customCardsIncomplete = true;
      return { ok: !failed, status: lastStatus, data: nextDoc };
    }

    async hydrateCloudDocChunksViaSdk(docRef, cloudData) {
      if (!cloudData || typeof cloudData !== 'object') return { ok: true, data: cloudData };
      const chunkCount = Number(cloudData.customCardsChunkCount || 0);
      if (!(chunkCount > 0) || !docRef || typeof docRef.collection !== 'function') {
        return { ok: true, data: cloudData };
      }
      const chunkCardsByIdx = new Array(chunkCount);
      let failed = false;
      await Promise.all(Array.from({ length: chunkCount }, (_, i) => (async () => {
        try {
          const snap = await docRef.collection(CLOUD_MYLIST_CHUNKS_COLLECTION).doc(`cc_${i}`).get();
          if (snap && snap.exists) {
            const d = snap.data() || {};
            chunkCardsByIdx[i] = Array.isArray(d.cards) ? d.cards : [];
          } else {
            chunkCardsByIdx[i] = [];
          }
        } catch (e) {
          failed = true;
          chunkCardsByIdx[i] = [];
        }
      })()));
      const merged = [
        ...(Array.isArray(cloudData.customCards) ? cloudData.customCards : [])
      ];
      for (let i = 0; i < chunkCount; i++) {
        if (Array.isArray(chunkCardsByIdx[i]) && chunkCardsByIdx[i].length > 0) {
          merged.push(...chunkCardsByIdx[i]);
        }
      }
      const nextDoc = {
        ...cloudData,
        customCards: dedupeCustomCardsArray(merged)
      };
      if (failed) nextDoc._customCardsIncomplete = true;
      return { ok: !failed, data: nextDoc };
    }

    async writeCustomCardChunksViaRest(studentId, chunks, oldChunkCount, fetchRestFn) {
      const baseChunksUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(studentId)}/${CLOUD_MYLIST_CHUNKS_COLLECTION}`;
      const nowMs = Date.now();
      for (let i = 0; i < chunks.length; i++) {
        const chunkPayload = {
          chunkIndex: i,
          cards: chunks[i],
          updatedAtMs: nowMs
        };
        const fields = {};
        Object.keys(chunkPayload).forEach(k => { fields[k] = toFirestoreValue(chunkPayload[k]); });
        const mask = Object.keys(chunkPayload).map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
        const res = await fetchRestFn(`${baseChunksUrl}/cc_${i}?${mask}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields })
        });
        if (!res || !res.ok) {
          let errTxt = '';
          try { errTxt = res ? await res.text() : ''; } catch (e) {}
          return { ok: false, reason: 'chunk_write_failed', status: res ? res.status : 0, message: errTxt };
        }
      }
      // 不要になった末尾チャンクは軽量に空クリア（失敗してもメインの customCardsChunkCount により無視されるため安全）
      const oldN = Number(oldChunkCount || 0);
      for (let i = chunks.length; i < oldN; i++) {
        try {
          const clearFields = {
            chunkIndex: toFirestoreValue(i),
            cards: toFirestoreValue([]),
            updatedAtMs: toFirestoreValue(nowMs)
          };
          await fetchRestFn(`${baseChunksUrl}/cc_${i}?updateMask.fieldPaths=chunkIndex&updateMask.fieldPaths=cards&updateMask.fieldPaths=updatedAtMs`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fields: clearFields })
          });
        } catch (e) {}
      }
      return { ok: true, count: chunks.length };
    }

    async writeCustomCardChunksViaSdk(docRef, chunks, oldChunkCount) {
      const nowMs = Date.now();
      const col = docRef.collection(CLOUD_MYLIST_CHUNKS_COLLECTION);
      for (let i = 0; i < chunks.length; i++) {
        await col.doc(`cc_${i}`).set({
          chunkIndex: i,
          cards: chunks[i],
          updatedAtMs: nowMs
        }, { merge: true });
      }
      const oldN = Number(oldChunkCount || 0);
      for (let i = chunks.length; i < oldN; i++) {
        try {
          await col.doc(`cc_${i}`).set({ chunkIndex: i, cards: [], updatedAtMs: nowMs }, { merge: true });
        } catch (e) {}
      }
      return { ok: true, count: chunks.length };
    }

    async syncToCloud(explicitStudentId) {
      if (isE2ESandbox() && !(typeof window !== 'undefined' && window.__HAKU_ALLOW_MOCK_CLOUD_PUSH__)) return true;
      const syncOpts = (arguments.length > 1 && arguments[1] && typeof arguments[1] === 'object') ? arguments[1] : {};
      const activeId = this.getCurrentStudentId();
      const studentId = explicitStudentId || activeId;
      if (isLocalOnlyStudentId(studentId)) return false;

      // 同一生徒への並列書き込みを直列化・合流（連続クリックや自動復旧との競合による遅延・上書きを完全防止）
      if (this._syncToCloudInFlight[studentId]) {
        if (Array.isArray(syncOpts.forceDeltaCardIds) && syncOpts.forceDeltaCardIds.length > 0) {
          this.queueForceDeltaCardIds(studentId, syncOpts.forceDeltaCardIds);
        }
        if (this._syncToCloudPending[studentId]) {
          return this._syncToCloudPending[studentId];
        }
        const pendingRun = this._syncToCloudInFlight[studentId]
          .catch(() => false)
          .then(() => {
            delete this._syncToCloudPending[studentId];
            return this._executeSyncToCloudNow(studentId, syncOpts);
          });
        this._syncToCloudPending[studentId] = pendingRun;
        return pendingRun;
      }

      const runPromise = this._executeSyncToCloudNow(studentId, syncOpts).finally(() => {
        if (this._syncToCloudInFlight[studentId] === runPromise) {
          delete this._syncToCloudInFlight[studentId];
        }
      });
      this._syncToCloudInFlight[studentId] = runPromise;
      return runPromise;
    }

    async _executeSyncToCloudNow(studentId, syncOpts) {
      const activeId = this.getCurrentStudentId();
      const forceDeltaList = this.consumeForceDeltaCardIds(studentId, syncOpts && syncOpts.forceDeltaCardIds);
      const forceDeltaSet = new Set(forceDeltaList.filter(id => id && !isForeignExclusiveCardIdForStudent(studentId, id)));

      this.ensureStudentBaselineMylist(studentId);

      let removedIds = [];
      try { removedIds = JSON.parse(localStorage.getItem(`haku_removed_ids_${studentId}`) || '[]'); } catch (e) { removedIds = []; }
      const removedSet = new Set(Array.isArray(removedIds) ? removedIds : []);

      let fcMylist = [];
      try { fcMylist = JSON.parse(localStorage.getItem(`haku_mylist_${studentId}`) || '[]'); } catch (e) { fcMylist = []; }
      fcMylist = Array.from(new Set((Array.isArray(fcMylist) ? fcMylist : []).filter(id => id && !removedSet.has(id) && !isForeignExclusiveCardIdForStudent(studentId, id))));

      let customCards = [];
      try { customCards = JSON.parse(safeLocalGet(`haku_custom_cards_${studentId}`) || '[]'); } catch (e) { customCards = []; }
      customCards = dedupeCustomCardsArray(customCards).filter(c => !removedSet.has(c.id) && !removedSet.has(normalizeWordKey(c.word)) && !isForeignExclusiveCardIdForStudent(studentId, c.id));

      let folderMap = {};
      try { folderMap = JSON.parse(localStorage.getItem(`haku_mylist_card_map_${studentId}`) || '{}'); } catch (e) { folderMap = {}; }
      Object.keys(folderMap || {}).forEach(k => {
        if (isForeignExclusiveCardIdForStudent(studentId, k)) delete folderMap[k];
      });

      let mylistFolders = [];
      try { mylistFolders = JSON.parse(localStorage.getItem(`haku_mylist_folders_${studentId}`) || '[]'); } catch (e) { mylistFolders = []; }
      if (!Array.isArray(mylistFolders)) mylistFolders = [];

      let mylistMeta = {};
      try { mylistMeta = JSON.parse(localStorage.getItem(`haku_mylist_meta_${studentId}`) || '{}'); } catch (e) { mylistMeta = {}; }
      if (!mylistMeta || typeof mylistMeta !== 'object' || Array.isArray(mylistMeta)) mylistMeta = {};

      const mergeMylistMetaDeep = (cloudObj, localObj) => {
        const out = {};
        const cMap = (cloudObj && typeof cloudObj === 'object' && !Array.isArray(cloudObj)) ? cloudObj : {};
        const lMap = (localObj && typeof localObj === 'object' && !Array.isArray(localObj)) ? localObj : {};
        new Set([...Object.keys(cMap), ...Object.keys(lMap)]).forEach(k => {
          const cm = (cMap[k] && typeof cMap[k] === 'object') ? cMap[k] : null;
          const lm = (lMap[k] && typeof lMap[k] === 'object') ? lMap[k] : null;
          if (!cm && lm) { out[k] = { ...lm }; return; }
          if (cm && !lm) { out[k] = { ...cm }; return; }
          if (!cm && !lm) return;
          const cmNewer = Boolean(cm.updatedAt && (!lm.updatedAt || cm.updatedAt > lm.updatedAt));
          const base = cmNewer ? { ...lm, ...cm } : { ...cm, ...lm };
          if (!base.addedAt) base.addedAt = lm.addedAt || cm.addedAt || '';
          if (!base.savedDate) base.savedDate = lm.savedDate || cm.savedDate || '';
          out[k] = base;
        });
        return out;
      };

      let targetProg = this.data;
      if (studentId !== activeId) {
        try {
          targetProg = JSON.parse(safeLocalGet(`jlpt_progress_${studentId}`) || '{}') || {};
        } catch (e) { targetProg = {}; }
      }
      let cleanSavedVocab = (targetProg.savedVocab || []).filter(
        v => v && v.word && !removedSet.has(normalizeWordKey(v.word)) && (!v.id || (!removedSet.has(v.id) && !isForeignExclusiveCardIdForStudent(studentId, v.id)))
      );
      let mergedCompleted = mergeCompletedLessonsState(
        Array.isArray(targetProg.completedLessons) ? targetProg.completedLessons : [],
        targetProg.completedLessonsMeta,
        null,
        null
      );
      let targetCompletedLessons = mergedCompleted.completedLessons;
      let targetCompletedLessonsMeta = mergedCompleted.completedLessonsMeta;

      // localResetRev 適用時に今回新規追加した forceDeltaIds だけは確実に保持・マージするための事前退避スナップショット
      const deltaCustomCards = forceDeltaSet.size > 0
        ? customCards.filter(c => c && c.id && forceDeltaSet.has(c.id))
        : [];
      const deltaWordKeys = new Set(deltaCustomCards.map(c => normalizeWordKey(c.word)).filter(Boolean));
      const deltaSavedVocab = forceDeltaSet.size > 0
        ? cleanSavedVocab.filter(v => v && ((v.id && forceDeltaSet.has(v.id)) || deltaWordKeys.has(normalizeWordKey(v.word))))
        : [];
      const deltaFolderMap = {};
      const deltaMylistMeta = {};
      if (forceDeltaSet.size > 0) {
        forceDeltaSet.forEach(id => {
          if (folderMap && folderMap[id]) deltaFolderMap[id] = folderMap[id];
        });
        deltaWordKeys.forEach(wk => {
          if (mylistMeta && mylistMeta[wk]) deltaMylistMeta[wk] = mylistMeta[wk];
        });
      }

      const persistMergedCompletedLocally = (nextMerged) => {
        targetCompletedLessons = nextMerged.completedLessons;
        targetCompletedLessonsMeta = nextMerged.completedLessonsMeta;
        try {
          const pKey = `jlpt_progress_${studentId}`;
          let latestP = null;
          try { latestP = JSON.parse(localStorage.getItem(pKey) || 'null'); } catch (_) {}
          if (!latestP || typeof latestP !== 'object') latestP = this.getDefaultData();
          latestP.completedLessons = targetCompletedLessons;
          latestP.completedLessonsMeta = targetCompletedLessonsMeta;
          localStorage.setItem(pKey, JSON.stringify(latestP));
          if (studentId === this.getCurrentStudentId() && this.data) {
            this.data.completedLessons = targetCompletedLessons;
            this.data.completedLessonsMeta = targetCompletedLessonsMeta;
          }
        } catch (_) {}
      };

      const mergeSavedVocabLists = (localList, cloudList, remSetRef) => {
        const out = [];
        const seenW = new Set();
        [...(Array.isArray(localList) ? localList : []), ...(Array.isArray(cloudList) ? cloudList : [])].forEach(v => {
          if (!v || !v.word) return;
          const wk = normalizeWordKey(v.word);
          if (!wk || seenW.has(wk)) return;
          if (remSetRef.has(wk) || (v.id && (remSetRef.has(v.id) || isForeignExclusiveCardIdForStudent(studentId, v.id)))) return;
          seenW.add(wk);
          out.push(v);
        });
        return out;
      };

      // クラウド既存ドキュメントとの安全な事前マージ共通処理（localResetRev 時の新規追加保護 ＋ チャンク合体後マージ）
      const mergeWithExistingCloudDoc = (existingDoc) => {
        if (!existingDoc || typeof existingDoc !== 'object') return { abortReturn: null, oldChunkCount: 0, existingOtherBytes: 0 };
        const oldChunkCount = Number(existingDoc.customCardsChunkCount || 0);
        const managedKeys = new Set([
          'savedVocab', 'mylist', 'customCards', 'customCardsChunkCount', 'customCardsChunkVer',
          'cardFolderMap', 'mylistFolders', 'mylistMeta', 'removedIds', 'completedLessons', 'completedLessonsMeta', 'updatedAt'
        ]);
        let existingOtherBytes = 128;
        Object.keys(existingDoc).forEach(k => {
          if (!managedKeys.has(k) && k !== '_customCardsIncomplete' && k !== '_lessonHubIncomplete') {
            existingOtherBytes += utf8ByteLength(k) + 1 + estimateFirestoreBytes(existingDoc[k]);
          }
        });

        const cloudRev = Number(existingDoc.localResetRev || 0);
        const localRev = Number(localStorage.getItem(`haku_synced_rev_${studentId}`) || 0);
        if (cloudRev > 0 && localRev < cloudRev) {
          this.applyCloudStudentData(studentId, existingDoc);
          if (forceDeltaSet.size === 0) {
            return { abortReturn: true, oldChunkCount, existingOtherBytes };
          }
          // ★ 新規追加(forceDeltaSet)あり: 浄化済みクラウド正本をベースに今回追加分だけを安全マージして保存続行（古い混入ゴミの逆流ゼロ＆新単語ロストゼロ！）
          const cloudRemArr = Array.isArray(existingDoc.removedIds) ? existingDoc.removedIds.filter(Boolean) : [];
          const nextRemSet = new Set(cloudRemArr);
          forceDeltaSet.forEach(id => nextRemSet.delete(id));
          deltaWordKeys.forEach(wk => nextRemSet.delete(wk));
          removedSet.clear();
          nextRemSet.forEach(id => removedSet.add(id));

          const baseMylist = new Set(
            (Array.isArray(existingDoc.mylist) ? existingDoc.mylist : [])
              .filter(id => id && !removedSet.has(id) && !isForeignExclusiveCardIdForStudent(studentId, id))
          );
          forceDeltaSet.forEach(id => baseMylist.add(id));
          fcMylist = Array.from(baseMylist);

          const baseCards = Array.isArray(existingDoc.customCards) ? existingDoc.customCards : [];
          customCards = dedupeCustomCardsArray([...deltaCustomCards, ...baseCards])
            .filter(c => !removedSet.has(c.id) && !removedSet.has(normalizeWordKey(c.word)) && !isForeignExclusiveCardIdForStudent(studentId, c.id));

          const baseFolderMap = (existingDoc.cardFolderMap && typeof existingDoc.cardFolderMap === 'object') ? { ...existingDoc.cardFolderMap } : {};
          Object.assign(baseFolderMap, deltaFolderMap);
          Object.keys(baseFolderMap).forEach(k => { if (isForeignExclusiveCardIdForStudent(studentId, k)) delete baseFolderMap[k]; });
          folderMap = baseFolderMap;

          mylistFolders = Array.isArray(existingDoc.mylistFolders) && existingDoc.mylistFolders.length > 0
            ? existingDoc.mylistFolders.slice()
            : (Array.isArray(existingDoc.folders) && existingDoc.folders.length > 0 ? existingDoc.folders.slice() : mylistFolders);
          if (!mylistFolders.find(f => f && f.id === CLASS_FOLDER_ID)) {
            mylistFolders.unshift({ id: CLASS_FOLDER_ID, name: CLASS_FOLDER_NAME });
          }

          mylistMeta = mergeMylistMetaDeep(existingDoc.mylistMeta, deltaMylistMeta);
          cleanSavedVocab = mergeSavedVocabLists(deltaSavedVocab, existingDoc.savedVocab, removedSet);

          try {
            safeLocalSet(`haku_removed_ids_${studentId}`, JSON.stringify(Array.from(removedSet)), studentId);
            safeLocalSet(`haku_mylist_${studentId}`, JSON.stringify(fcMylist), studentId);
            safeLocalSet(`haku_custom_cards_${studentId}`, JSON.stringify(customCards), studentId);
            safeLocalSet(`haku_mylist_card_map_${studentId}`, JSON.stringify(folderMap), studentId);
            safeLocalSet(`haku_mylist_folders_${studentId}`, JSON.stringify(mylistFolders), studentId);
            safeLocalSet(`haku_mylist_meta_${studentId}`, JSON.stringify(mylistMeta), studentId);
            const pKey = `jlpt_progress_${studentId}`;
            const curP = JSON.parse(safeLocalGet(pKey) || '{}') || {};
            curP.savedVocab = cleanSavedVocab;
            safeLocalSet(pKey, JSON.stringify(curP), studentId);
            if (studentId === this.getCurrentStudentId() && this.data) {
              this.data.savedVocab = cleanSavedVocab;
            }
          } catch (e) {}
          return { abortReturn: null, oldChunkCount, existingOtherBytes };
        }

        if (Array.isArray(existingDoc.mylist)) {
          const mSet = new Set(fcMylist);
          existingDoc.mylist.forEach(id => { if (id && !removedSet.has(id) && !isForeignExclusiveCardIdForStudent(studentId, id)) mSet.add(id); });
          fcMylist = Array.from(mSet);
          try { safeLocalSet(`haku_mylist_${studentId}`, JSON.stringify(fcMylist), studentId); } catch (e) {}
        }
        if (Array.isArray(existingDoc.customCards)) {
          customCards = dedupeCustomCardsArray([...customCards, ...existingDoc.customCards])
            .filter(c => !removedSet.has(c.id) && !removedSet.has(normalizeWordKey(c.word)) && !isForeignExclusiveCardIdForStudent(studentId, c.id));
          try { safeLocalSet(`haku_custom_cards_${studentId}`, JSON.stringify(customCards), studentId); } catch (e) {}
        }
        if (Array.isArray(existingDoc.savedVocab)) {
          cleanSavedVocab = mergeSavedVocabLists(cleanSavedVocab, existingDoc.savedVocab, removedSet);
        }
        if (existingDoc.cardFolderMap && typeof existingDoc.cardFolderMap === 'object') {
          folderMap = { ...existingDoc.cardFolderMap, ...folderMap };
          Object.keys(folderMap).forEach(k => { if (isForeignExclusiveCardIdForStudent(studentId, k)) delete folderMap[k]; });
          try { localStorage.setItem(`haku_mylist_card_map_${studentId}`, JSON.stringify(folderMap)); } catch (e) {}
        }
        if (existingDoc.mylistMeta && typeof existingDoc.mylistMeta === 'object') {
          mylistMeta = mergeMylistMetaDeep(existingDoc.mylistMeta, mylistMeta);
          try { localStorage.setItem(`haku_mylist_meta_${studentId}`, JSON.stringify(mylistMeta)); } catch (e) {}
        }
        if (Array.isArray(existingDoc.completedLessons) || (existingDoc.completedLessonsMeta && typeof existingDoc.completedLessonsMeta === 'object')) {
          persistMergedCompletedLocally(mergeCompletedLessonsState(
            targetCompletedLessons,
            targetCompletedLessonsMeta,
            existingDoc.completedLessons,
            existingDoc.completedLessonsMeta
          ));
        }
        return { abortReturn: null, oldChunkCount, existingOtherBytes };
      };

      const buildCompactedPayloadPlan = (existingOtherBytes, forceAllToChunks) => {
        const studentLang = getStudentLangForCompaction(studentId);
        const compactedCards = customCards.map(c => compactCustomCardForCloud(c, studentLang));
        const compactedSaved = compactSavedVocabForCloud(cleanSavedVocab, compactedCards);
        const basePayload = {
          savedVocab: compactedSaved,
          mylist: fcMylist,
          customCards: compactedCards,
          customCardsChunkCount: 0,
          cardFolderMap: folderMap,
          mylistFolders: mylistFolders,
          mylistMeta: mylistMeta,
          removedIds: Array.from(removedSet),
          completedLessons: targetCompletedLessons,
          completedLessonsMeta: targetCompletedLessonsMeta
        };
        const fullEstBytes = existingOtherBytes + estimateFirestoreBytes(basePayload);
        const needChunking = !!forceAllToChunks || (fullEstBytes > CLOUD_DOC_SAFE_BYTES && compactedCards.length > 0);
        if (!needChunking) {
          return { mainPayload: basePayload, chunks: [], estBytes: fullEstBytes, chunked: false };
        }
        const headBudget = forceAllToChunks ? 0 : Math.max(0, Math.min(CLOUD_HEAD_CARDS_BYTES, CLOUD_DOC_SAFE_BYTES - (fullEstBytes - estimateFirestoreBytes(compactedCards)) - 80000));
        const { headCards, chunks } = splitCustomCardsIntoChunks(compactedCards, headBudget, CLOUD_CHUNK_TARGET_BYTES);
        const chunkedPayload = {
          ...basePayload,
          customCards: headCards,
          customCardsChunkCount: chunks.length,
          customCardsChunkVer: Date.now()
        };
        const chunkedEstBytes = existingOtherBytes + estimateFirestoreBytes(chunkedPayload);
        return { mainPayload: chunkedPayload, chunks, estBytes: chunkedEstBytes, chunked: chunks.length > 0 };
      };

      // ★ 高速 REST API 最優先経路（全生徒・全画面で1〜2秒保存！Firebase JS SDK WebChannel での600KB超渋滞・2分半フリーズを完全根治）
      let shouldTrySdkFallback = false;
      try {
        let token = await this.getRestIdToken(studentId);
        if (!token) {
          this.recordCloudSyncError(studentId, { reason: lastAuthQuotaError ? 'quota_exceeded' : 'no_auth_token', status: lastAuthQuotaError ? 429 : 401 });
          return false;
        }
        const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(studentId)}`;
        const fetchRest = async (url, opts) => {
          let res = await fetchWithTimeout(url, {
            ...(opts || {}),
            headers: { ...((opts && opts.headers) || {}), 'Authorization': `Bearer ${token}` }
          });
          if (res.status === 401 || res.status === 403) {
            token = await this.refreshRestTokenAfterHttpError(studentId, res.status);
            if (!token) return res;
            res = await fetchWithTimeout(url, {
              ...(opts || {}),
              headers: { ...((opts && opts.headers) || {}), 'Authorization': `Bearer ${token}` }
            });
          }
          return res;
        };

        let oldChunkCount = 0;
        let existingOtherBytes = 128;
        try {
          const getResp = await fetchRest(baseUrl, { method: 'GET' });
          if (getResp.ok) {
            const rawDoc = fromFirestoreDoc(await getResp.json());
            if (rawDoc) {
              const hyd = await this.hydrateCloudDocChunksViaRest(studentId, rawDoc, fetchRest);
              if (!hyd.ok) {
                this.recordCloudSyncError(studentId, { reason: 'chunk_read_failed', status: hyd.status || 0 });
                return false;
              }
              const mr = mergeWithExistingCloudDoc(hyd.data);
              oldChunkCount = mr.oldChunkCount;
              existingOtherBytes = mr.existingOtherBytes;
              if (mr.abortReturn !== null) {
                this.clearCloudSyncError(studentId);
                return mr.abortReturn;
              }
            }
          }
        } catch (e) {}

        const commitRestPlan = async (forceAllToChunks) => {
          const plan = buildCompactedPayloadPlan(existingOtherBytes, forceAllToChunks);
          if (plan.chunks.length > 0) {
            const chRes = await this.writeCustomCardChunksViaRest(studentId, plan.chunks, oldChunkCount, fetchRest);
            if (!chRes.ok) {
              this.recordCloudSyncError(studentId, chRes);
              return { ok: false, reason: chRes.reason || 'chunk_write_failed', status: chRes.status || 0, text: chRes.message || '' };
            }
          } else if (oldChunkCount > 0) {
            await this.writeCustomCardChunksViaRest(studentId, [], oldChunkCount, fetchRest);
          }

          const fields = {};
          Object.keys(plan.mainPayload).forEach(k => { fields[k] = toFirestoreValue(plan.mainPayload[k]); });
          const mask = Object.keys(plan.mainPayload).map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
          const bodyStr = JSON.stringify({ fields });
          const useKeepalive = utf8ByteLength(bodyStr) < 58000;
          let patchResp;
          try {
            patchResp = await fetchRest(`${baseUrl}?${mask}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              keepalive: useKeepalive,
              body: bodyStr
            });
          } catch (patchErr) {
            const isAbort = Boolean(patchErr && (patchErr.name === 'AbortError' || patchErr.code === 'timeout' || String(patchErr.message || '').toLowerCase().includes('abort')));
            if (useKeepalive && !isAbort) {
              // Chrome's 64KB aggregate keepalive quota can reject rapid consecutive PATCHes with TypeError: Failed to fetch; retry immediately without keepalive.
              patchResp = await fetchRest(`${baseUrl}?${mask}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                keepalive: false,
                body: bodyStr
              });
            } else {
              throw patchErr;
            }
          }
          if (patchResp && patchResp.ok) {
            try { await patchResp.text(); } catch (e) {}
            return { ok: true, status: patchResp.status, bytes: plan.estBytes };
          }
          let errTxt = '';
          try { errTxt = patchResp ? await patchResp.text() : ''; } catch (e) {}
          return { ok: false, status: patchResp ? patchResp.status : 0, text: errTxt, bytes: plan.estBytes, chunked: plan.chunked };
        };

        let commitRes = await commitRestPlan(false);
        if (!commitRes.ok && isFirestoreSizeError(commitRes.status, commitRes.text) && !commitRes.chunked && customCards.length > 0) {
          // 1MB超過をFirestoreが返した場合、自動で全customCardsをチャンクへ退避してリトライ！
          commitRes = await commitRestPlan(true);
        }

        if (commitRes.ok) {
          this.clearCloudSyncError(studentId);
          return true;
        }

        const reason = commitRes.reason || (isFirestoreSizeError(commitRes.status, commitRes.text)
          ? 'size_limit'
          : (commitRes.status === 403 ? 'permission_denied' : (commitRes.status === 401 ? 'no_auth_token' : 'http_error')));
        this.recordCloudSyncError(studentId, {
          reason,
          status: commitRes.status || 0,
          message: String(commitRes.text || '').slice(0, 300),
          bytes: commitRes.bytes || 0
        });
        console.warn(`Cloud sync push REST failed for ${studentId}: status=${commitRes.status}, reason=${reason}`, String(commitRes.text || '').slice(0, 200));
        // 5xx一時障害のみSDKフォールバックを許可（400容量/401/403/チャンク失敗は即返却）
        if (commitRes.status >= 500 && commitRes.status < 600) {
          shouldTrySdkFallback = true;
        }
      } catch (err) {
        const isAbort = Boolean(err && (err.name === 'AbortError' || err.code === 'timeout' || String(err.message || '').toLowerCase().includes('abort')));
        this.recordCloudSyncError(studentId, {
          reason: isAbort ? 'timeout' : 'network_error',
          message: String((err && err.message) || err || '')
        });
        shouldTrySdkFallback = !isAbort;
        console.warn('Cloud sync push REST notice:', err);
      }

      // 2) タイムアウト保護付き Firebase JS SDK フォールバック（REST一時障害かつ本人アクティブ時のみ・最大12秒で打ち切りフリーズ永久防止）
      if (shouldTrySdkFallback && studentId === activeId && !(typeof window !== 'undefined' && window.__HAKU_ALLOW_MOCK_CLOUD_PUSH__)) {
        initFirebase();
        if (isFirebaseReady && fbDb) {
          try {
            const okAuth = await withTimeoutPromise(this.ensureAuthenticatedForStudent(studentId), getEffectiveSdkTimeoutMs(), 'sdk_auth_timeout');
            if (okAuth) {
              const docRef = fbDb.collection('students').doc(studentId);
              let oldChunkCount = 0;
              let existingOtherBytes = 128;

              try {
                const snap = await withTimeoutPromise(docRef.get(), getEffectiveSdkTimeoutMs(), 'sdk_get_timeout');
                if (snap.exists) {
                  const rawCd = snap.data() || {};
                  const hyd = await withTimeoutPromise(this.hydrateCloudDocChunksViaSdk(docRef, rawCd), getEffectiveSdkTimeoutMs(), 'sdk_chunk_read_timeout');
                  if (!hyd.ok) {
                    this.recordCloudSyncError(studentId, { reason: 'chunk_read_failed', message: 'SDK chunk read failed' });
                    return false;
                  }
                  const mr = mergeWithExistingCloudDoc(hyd.data);
                  oldChunkCount = mr.oldChunkCount;
                  existingOtherBytes = mr.existingOtherBytes;
                  if (mr.abortReturn !== null) {
                    this.clearCloudSyncError(studentId);
                    return mr.abortReturn;
                  }
                }
              } catch (e) {}

              const commitSdkPlan = async (forceAllToChunks) => {
                const plan = buildCompactedPayloadPlan(existingOtherBytes, forceAllToChunks);
                if (plan.chunks.length > 0) {
                  await withTimeoutPromise(this.writeCustomCardChunksViaSdk(docRef, plan.chunks, oldChunkCount), getEffectiveSdkTimeoutMs(), 'sdk_chunk_write_timeout');
                } else if (oldChunkCount > 0) {
                  await withTimeoutPromise(this.writeCustomCardChunksViaSdk(docRef, [], oldChunkCount), getEffectiveSdkTimeoutMs(), 'sdk_chunk_clear_timeout');
                }
                await withTimeoutPromise(docRef.set({
                  ...plan.mainPayload,
                  updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                }, { merge: true }), getEffectiveSdkTimeoutMs(), 'sdk_set_timeout');
                return true;
              };

              try {
                await commitSdkPlan(false);
              } catch (sdkWriteErr) {
                const msg = String((sdkWriteErr && sdkWriteErr.message) || sdkWriteErr || '');
                if (isFirestoreSizeError(400, msg) || msg.toLowerCase().includes('maximum size') || msg.toLowerCase().includes('exceeds')) {
                  await commitSdkPlan(true);
                } else {
                  throw sdkWriteErr;
                }
              }
              this.clearCloudSyncError(studentId);
              return true;
            }
          } catch (err) {
            console.warn('Cloud sync push SDK fallback notice:', err && err.message ? err.message : err);
          }
        }
      }

      // 通信失敗・タイムアウト時はオフライン自動再送キューへ登録
      const lastErr = this.getLastCloudSyncError(studentId);
      const errReason = lastErr ? String(lastErr.reason || '') : '';
      if ((errReason === 'network_error' || errReason === 'timeout' || errReason === 'http_error') &&
          typeof window !== 'undefined' && window.TabitoStorage && typeof window.TabitoStorage.enqueueOfflineJob === 'function') {
        window.TabitoStorage.enqueueOfflineJob({
          id: `mylist_sync_${studentId}`,
          type: 'mylist_sync',
          studentId,
          payload: { forceDeltaCardIds: Array.from(forceDeltaSet) }
        }).catch(() => {});
      }
      return false;
    }

    // 生徒別の宿題配列をID単位で非破壊マージ（生徒の完了状態・先生の確認済状態を両方保持、実在生徒への見本混入も除外）
    mergeStudentHomeworkArrays(studentId, localArr, cloudArr) {
      const isDemo = (String(studentId) === '0022');
      const filterValid = (arr) => (Array.isArray(arr) ? arr : []).filter(h => {
        if (!h || !h.id) return false;
        if (!isDemo && (h.id === 'hw_sample_quiz_1129' || h.id === 'hw_sample_diary_prompt')) return false;
        return true;
      });
      const loc = filterValid(localArr);
      const cld = filterValid(cloudArr);
      const map = new Map();
      const order = [];
      const upsert = (item, fromCloud) => {
        const prev = map.get(item.id);
        if (!prev) {
          map.set(item.id, { ...item });
          order.push(item.id);
        } else {
          const prevTs = String(prev.updatedAt || prev.completedAt || prev.assignedAt || prev.date || '');
          const itemTs = String(item.updatedAt || item.completedAt || item.assignedAt || item.date || '');
          const newer = (itemTs > prevTs) ? item : prev;
          const older = (itemTs > prevTs) ? prev : item;
          const isTextbookHw = (newer.type === 'textbook_homework' || older.type === 'textbook_homework');
          const completed = isTextbookHw ? !!newer.completed : !!(prev.completed || item.completed);
          const teacherChecked = isTextbookHw ? !!newer.teacherChecked : !!(prev.teacherChecked || item.teacherChecked);
          map.set(item.id, {
            ...older,
            ...newer,
            completed,
            score: (prev.score !== null && prev.score !== undefined) ? prev.score : item.score,
            completedAt: newer.completedAt || older.completedAt || null,
            teacherChecked,
            teacherCheckedAt: newer.teacherCheckedAt || older.teacherCheckedAt || null
          });
        }
      };
      loc.forEach(h => upsert(h, false));
      cld.forEach(h => upsert(h, true));
      return order.map(id => map.get(id));
    }

    mergeStudentDiaryArrays(studentId, localArr, cloudArr) {
      const isDemo = (String(studentId) === '0022');
      const filterValid = (arr) => (Array.isArray(arr) ? arr : []).filter(d => {
        if (!d || !d.id) return false;
        if (!isDemo && d.id === 'diary_sample_1') return false;
        return true;
      });
      const loc = filterValid(localArr);
      const cld = filterValid(cloudArr);
      const map = new Map();
      const order = [];
      const upsert = (item) => {
        const prev = map.get(item.id);
        if (!prev) {
          map.set(item.id, { ...item });
          order.push(item.id);
        } else {
          const reviewed = (prev.status === 'reviewed' || item.status === 'reviewed');
          const revSrc = prev.status === 'reviewed' ? prev : item;
          map.set(item.id, {
            ...prev,
            ...item,
            status: reviewed ? 'reviewed' : (prev.status || item.status || 'pending'),
            teacherCorrectedText: revSrc.teacherCorrectedText || prev.teacherCorrectedText || item.teacherCorrectedText || '',
            teacherComment: revSrc.teacherComment || prev.teacherComment || item.teacherComment || '',
            teacherAnnotatedDataUrl: revSrc.teacherAnnotatedDataUrl || prev.teacherAnnotatedDataUrl || item.teacherAnnotatedDataUrl || '',
            stamp: revSrc.stamp || prev.stamp || item.stamp || ''
          });
        }
      };
      loc.forEach(upsert);
      cld.forEach(upsert);
      return order.map(id => map.get(id));
    }

    mergeStudentReviewArrays(studentId, localArr, cloudArr, deletedIds) {
      const isDemo = (String(studentId) === '0022');
      const delSet = new Set(Array.isArray(deletedIds) ? deletedIds.filter(Boolean).map(String) : []);
      const filterValid = (arr) => (Array.isArray(arr) ? arr : []).filter(r => {
        if (!r || !r.id || r.isLegacyArchive) return false;
        if (delSet.has(String(r.id))) return false;
        if (!isDemo && (r.id === 'rev_sample_20261129' || r.isSample)) return false;
        return true;
      });
      const loc = filterValid(localArr);
      const cld = filterValid(cloudArr);
      const map = new Map();
      const order = [];
      const upsert = (item) => {
        const prev = map.get(item.id);
        if (!prev) {
          map.set(item.id, { ...item });
          order.push(item.id);
        } else {
          const prevTs = Number(prev.updatedAt || 0);
          const itemTs = Number(item.updatedAt || 0);
          if (itemTs > prevTs) {
            map.set(item.id, { ...prev, ...item });
          } else if (prevTs > itemTs) {
            map.set(item.id, { ...item, ...prev });
          } else {
            const boards = (item.boards || []).length >= (prev.boards || []).length ? (item.boards || []) : (prev.boards || []);
            const vocab = (item.vocab || []).length >= (prev.vocab || []).length ? (item.vocab || []) : (prev.vocab || []);
            const grammar = (item.grammar || []).length >= (prev.grammar || []).length ? (item.grammar || []) : (prev.grammar || []);
            map.set(item.id, { ...prev, ...item, boards, vocab, grammar });
          }
        }
      };
      loc.forEach(upsert);
      cld.forEach(upsert);
      const isoRe = /^\d{4}-\d{2}-\d{2}$/;
      const revTs = (r) => {
        const u = Number((r && (r.updatedAt || r.createdAt)) || 0);
        if (Number.isFinite(u) && u > 0) return u;
        const m = String((r && r.id) || '').match(/(\d{10,13})/);
        return m ? Number(m[1]) || 0 : 0;
      };
      return order.map(id => map.get(id)).sort((a, b) => {
        const da = String((a && a.date) || '').trim();
        const db = String((b && b.date) || '').trim();
        const aIso = isoRe.test(da);
        const bIso = isoRe.test(db);
        if (aIso && bIso && da !== db) return db.localeCompare(da);
        if (aIso !== bIso) return aIso ? -1 : 1;
        const ta = revTs(a);
        const tb = revTs(b);
        if (ta !== tb) return tb - ta;
        return db.localeCompare(da);
      });
    }

    applyLessonHubCloudFields(studentId, cloudData) {
      if (isLocalOnlyStudentId(studentId) || studentId === 'haku' || studentId === 'admin' || !cloudData) return false;
      const sid = String(studentId);
      let hubChanged = false;

      if (Array.isArray(cloudData.lessonHomework)) {
        const hwKey = `haku_student_homework_${sid}`;
        let localHw = [];
        try { localHw = JSON.parse(safeLocalGet(hwKey) || '[]'); } catch (e) { localHw = []; }
        const mergedHw = this.mergeStudentHomeworkArrays(sid, localHw, cloudData.lessonHomework);
        const nextJson = JSON.stringify(mergedHw);
        if (nextJson !== safeLocalGet(hwKey)) {
          safeLocalSet(hwKey, nextJson, sid);
          hubChanged = true;
        }
      }

      if (Array.isArray(cloudData.lessonDiaries)) {
        const dyKey = `haku_student_diaries_${sid}`;
        let localDy = [];
        try { localDy = JSON.parse(safeLocalGet(dyKey) || '[]'); } catch (e) { localDy = []; }
        const mergedDy = this.mergeStudentDiaryArrays(sid, localDy, cloudData.lessonDiaries);
        const nextJson = JSON.stringify(mergedDy);
        if (nextJson !== safeLocalGet(dyKey)) {
          safeLocalSet(dyKey, nextJson, sid);
          hubChanged = true;
        }
      }

      // 削除済み復習ノートID（墓石）を先に和集合マージしてゾンビ復活を完全防止
      const delKey = `haku_deleted_lesson_reviews_${sid}`;
      let localDel = [];
      try { localDel = JSON.parse(safeLocalGet(delKey) || '[]'); } catch (e) { localDel = []; }
      const mergedDelSet = new Set([
        ...(Array.isArray(localDel) ? localDel : []),
        ...(Array.isArray(cloudData.deletedReviewIds) ? cloudData.deletedReviewIds : [])
      ].filter(Boolean).map(String));
      const mergedDel = Array.from(mergedDelSet);
      if (mergedDel.length > 0 || Array.isArray(cloudData.deletedReviewIds)) {
        const delJson = JSON.stringify(mergedDel);
        if (delJson !== safeLocalGet(delKey)) {
          safeLocalSet(delKey, delJson, sid);
          hubChanged = true;
        }
      }

      if (Array.isArray(cloudData.lessonReviews)) {
        const rvKey = `haku_lesson_reviews_${sid}`;
        let localRv = [];
        try { localRv = JSON.parse(safeLocalGet(rvKey) || '[]'); } catch (e) { localRv = []; }
        const mergedRv = this.mergeStudentReviewArrays(sid, localRv, cloudData.lessonReviews, mergedDel);
        const nextJson = JSON.stringify(mergedRv);
        if (nextJson !== safeLocalGet(rvKey)) {
          safeLocalSet(rvKey, nextJson, sid);
          hubChanged = true;
        }
      }

      if (typeof cloudData.lessonHubHiddenV2 === 'boolean') {
        const hidKey = `haku_lesson_hub_hidden_v2_${sid}`;
        const valStr = cloudData.lessonHubHiddenV2 ? 'true' : 'false';
        if (localStorage.getItem(hidKey) !== valStr) {
          localStorage.setItem(hidKey, valStr);
          hubChanged = true;
        }
      }

      if (typeof cloudData.autoClassMylist === 'boolean') {
        const autoKey = `haku_auto_class_mylist_${sid}`;
        const autoStr = cloudData.autoClassMylist ? 'true' : 'false';
        if (localStorage.getItem(autoKey) !== autoStr) {
          localStorage.setItem(autoKey, autoStr);
          hubChanged = true;
        }
      }

      if (hubChanged && typeof window !== 'undefined') {
        if (window.AppAuth && typeof window.AppAuth.syncLocalSubmissionMetaForStudent === 'function') {
          window.AppAuth.syncLocalSubmissionMetaForStudent(sid, { silent: true });
        }
        if (window.AppAuth && typeof window.AppAuth.updateAllHeaderUI === 'function') {
          window.AppAuth.updateAllHeaderUI();
        }
        try {
          window.dispatchEvent(new CustomEvent('haku-lesson-hub-synced', { detail: { studentId: sid } }));
        } catch (e) {}
      }
      return hubChanged;
    }

    async hydrateLessonHubChunksViaRest(studentId, cloudData, fetchRestFn) {
      if (!cloudData || typeof cloudData !== 'object' || !hasLessonHubChunks(cloudData)) {
        return { ok: true, data: cloudData };
      }
      const rvCount = Math.max(0, Number(cloudData.lessonReviewsChunkCount || 0));
      const dyCount = Math.max(0, Number(cloudData.lessonDiariesChunkCount || 0));
      const hwCount = Math.max(0, Number(cloudData.lessonHomeworkChunkCount || 0));
      const bdCount = Math.max(0, Number(cloudData.lessonHubBoardChunkCount || 0));
      const baseChunksUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(studentId)}/${CLOUD_LESSON_HUB_CHUNKS_COLLECTION}`;

      const rvByIdx = new Array(rvCount);
      const dyByIdx = new Array(dyCount);
      const hwByIdx = new Array(hwCount);
      const bdByIdx = new Array(bdCount);
      let failed = false;
      let lastStatus = 0;

      const fetchOne = async (docId, onDoc) => {
        try {
          const r = await fetchRestFn(`${baseChunksUrl}/${docId}`, { method: 'GET' });
          if (r && r.status === 404) { onDoc(null); return; }
          if (!r || !r.ok) {
            failed = true;
            lastStatus = r ? r.status : 0;
            onDoc(null);
            return;
          }
          onDoc(fromFirestoreDoc(await r.json()));
        } catch (e) {
          failed = true;
          onDoc(null);
        }
      };

      const tasks = [];
      for (let i = 0; i < bdCount; i++) {
        tasks.push(fetchOne(`bd_${i}`, (d) => { bdByIdx[i] = (d && d.entries && typeof d.entries === 'object') ? d.entries : {}; }));
      }
      for (let i = 0; i < rvCount; i++) {
        tasks.push(fetchOne(`rv_${i}`, (d) => { rvByIdx[i] = (d && Array.isArray(d.items)) ? d.items : []; }));
      }
      for (let i = 0; i < dyCount; i++) {
        tasks.push(fetchOne(`dy_${i}`, (d) => { dyByIdx[i] = (d && Array.isArray(d.items)) ? d.items : []; }));
      }
      for (let i = 0; i < hwCount; i++) {
        tasks.push(fetchOne(`hw_${i}`, (d) => { hwByIdx[i] = (d && Array.isArray(d.items)) ? d.items : []; }));
      }
      await Promise.all(tasks);

      const boardRefMap = {};
      for (let i = 0; i < bdCount; i++) {
        if (bdByIdx[i] && typeof bdByIdx[i] === 'object') {
          Object.assign(boardRefMap, bdByIdx[i]);
        }
      }

      const rawRv = [...(Array.isArray(cloudData.lessonReviews) ? cloudData.lessonReviews : [])];
      for (let i = 0; i < rvCount; i++) {
        if (Array.isArray(rvByIdx[i]) && rvByIdx[i].length > 0) rawRv.push(...rvByIdx[i]);
      }
      const rawDy = [...(Array.isArray(cloudData.lessonDiaries) ? cloudData.lessonDiaries : [])];
      for (let i = 0; i < dyCount; i++) {
        if (Array.isArray(dyByIdx[i]) && dyByIdx[i].length > 0) rawDy.push(...dyByIdx[i]);
      }
      const rawHw = [...(Array.isArray(cloudData.lessonHomework) ? cloudData.lessonHomework : [])];
      for (let i = 0; i < hwCount; i++) {
        if (Array.isArray(hwByIdx[i]) && hwByIdx[i].length > 0) rawHw.push(...hwByIdx[i]);
      }

      const resRv = resolveLessonHubMediaRefsInList(rawRv, boardRefMap, 'reviews');
      const resDy = resolveLessonHubMediaRefsInList(rawDy, boardRefMap, 'diaries');
      if (resRv.missing || resDy.missing) failed = true;

      const delIds = Array.isArray(cloudData.deletedReviewIds) ? cloudData.deletedReviewIds : [];
      const nextDoc = {
        ...cloudData,
        lessonReviews: this.mergeStudentReviewArrays(studentId, [], resRv.items, delIds),
        lessonDiaries: this.mergeStudentDiaryArrays(studentId, [], resDy.items),
        lessonHomework: this.mergeStudentHomeworkArrays(studentId, [], rawHw)
      };
      if (failed) nextDoc._lessonHubIncomplete = true;
      return { ok: !failed, status: lastStatus, data: nextDoc };
    }

    async hydrateLessonHubChunksViaSdk(docRef, cloudData) {
      if (!cloudData || typeof cloudData !== 'object' || !hasLessonHubChunks(cloudData) || !docRef || typeof docRef.collection !== 'function') {
        return { ok: true, data: cloudData };
      }
      const studentId = String(docRef.id || this.getCurrentStudentId() || '');
      const rvCount = Math.max(0, Number(cloudData.lessonReviewsChunkCount || 0));
      const dyCount = Math.max(0, Number(cloudData.lessonDiariesChunkCount || 0));
      const hwCount = Math.max(0, Number(cloudData.lessonHomeworkChunkCount || 0));
      const bdCount = Math.max(0, Number(cloudData.lessonHubBoardChunkCount || 0));
      const col = docRef.collection(CLOUD_LESSON_HUB_CHUNKS_COLLECTION);

      const rvByIdx = new Array(rvCount);
      const dyByIdx = new Array(dyCount);
      const hwByIdx = new Array(hwCount);
      const bdByIdx = new Array(bdCount);
      let failed = false;

      const fetchOne = async (docId, onDoc) => {
        try {
          const snap = await col.doc(docId).get();
          onDoc(snap && snap.exists ? (snap.data() || {}) : null);
        } catch (e) {
          failed = true;
          onDoc(null);
        }
      };

      const tasks = [];
      for (let i = 0; i < bdCount; i++) {
        tasks.push(fetchOne(`bd_${i}`, (d) => { bdByIdx[i] = (d && d.entries && typeof d.entries === 'object') ? d.entries : {}; }));
      }
      for (let i = 0; i < rvCount; i++) {
        tasks.push(fetchOne(`rv_${i}`, (d) => { rvByIdx[i] = (d && Array.isArray(d.items)) ? d.items : []; }));
      }
      for (let i = 0; i < dyCount; i++) {
        tasks.push(fetchOne(`dy_${i}`, (d) => { dyByIdx[i] = (d && Array.isArray(d.items)) ? d.items : []; }));
      }
      for (let i = 0; i < hwCount; i++) {
        tasks.push(fetchOne(`hw_${i}`, (d) => { hwByIdx[i] = (d && Array.isArray(d.items)) ? d.items : []; }));
      }
      await Promise.all(tasks);

      const boardRefMap = {};
      for (let i = 0; i < bdCount; i++) {
        if (bdByIdx[i] && typeof bdByIdx[i] === 'object') {
          Object.assign(boardRefMap, bdByIdx[i]);
        }
      }

      const rawRv = [...(Array.isArray(cloudData.lessonReviews) ? cloudData.lessonReviews : [])];
      for (let i = 0; i < rvCount; i++) {
        if (Array.isArray(rvByIdx[i]) && rvByIdx[i].length > 0) rawRv.push(...rvByIdx[i]);
      }
      const rawDy = [...(Array.isArray(cloudData.lessonDiaries) ? cloudData.lessonDiaries : [])];
      for (let i = 0; i < dyCount; i++) {
        if (Array.isArray(dyByIdx[i]) && dyByIdx[i].length > 0) rawDy.push(...dyByIdx[i]);
      }
      const rawHw = [...(Array.isArray(cloudData.lessonHomework) ? cloudData.lessonHomework : [])];
      for (let i = 0; i < hwCount; i++) {
        if (Array.isArray(hwByIdx[i]) && hwByIdx[i].length > 0) rawHw.push(...hwByIdx[i]);
      }

      const resRv = resolveLessonHubMediaRefsInList(rawRv, boardRefMap, 'reviews');
      const resDy = resolveLessonHubMediaRefsInList(rawDy, boardRefMap, 'diaries');
      if (resRv.missing || resDy.missing) failed = true;

      const delIds = Array.isArray(cloudData.deletedReviewIds) ? cloudData.deletedReviewIds : [];
      const nextDoc = {
        ...cloudData,
        lessonReviews: this.mergeStudentReviewArrays(studentId, [], resRv.items, delIds),
        lessonDiaries: this.mergeStudentDiaryArrays(studentId, [], resDy.items),
        lessonHomework: this.mergeStudentHomeworkArrays(studentId, [], rawHw)
      };
      if (failed) nextDoc._lessonHubIncomplete = true;
      return { ok: !failed, data: nextDoc };
    }

    async writeLessonHubChunksViaRest(studentId, plan, fetchRestFn) {
      const baseChunksUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(studentId)}/${CLOUD_LESSON_HUB_CHUNKS_COLLECTION}`;
      const nowMs = Date.now();
      const writeDoc = async (docId, payloadObj) => {
        const fields = {};
        Object.keys(payloadObj).forEach(k => { fields[k] = toFirestoreValue(payloadObj[k]); });
        const mask = Object.keys(payloadObj).map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
        const res = await fetchRestFn(`${baseChunksUrl}/${docId}?${mask}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields })
        });
        if (!res || !res.ok) {
          let errTxt = '';
          try { errTxt = res ? await res.text() : ''; } catch (e) {}
          return { ok: false, reason: 'chunk_write_failed', docId, status: res ? res.status : 0, message: errTxt };
        }
        return { ok: true };
      };

      for (let i = 0; i < (plan.boardChunks || []).length; i++) {
        const r = await writeDoc(`bd_${i}`, { kind: 'boards', chunkIndex: i, entries: plan.boardChunks[i], updatedAtMs: nowMs });
        if (!r.ok) return r;
      }
      for (let i = 0; i < (plan.reviewChunks || []).length; i++) {
        const r = await writeDoc(`rv_${i}`, { kind: 'reviews', chunkIndex: i, items: plan.reviewChunks[i], updatedAtMs: nowMs });
        if (!r.ok) return r;
      }
      for (let i = 0; i < (plan.diaryChunks || []).length; i++) {
        const r = await writeDoc(`dy_${i}`, { kind: 'diaries', chunkIndex: i, items: plan.diaryChunks[i], updatedAtMs: nowMs });
        if (!r.ok) return r;
      }
      for (let i = 0; i < (plan.homeworkChunks || []).length; i++) {
        const r = await writeDoc(`hw_${i}`, { kind: 'homework', chunkIndex: i, items: plan.homeworkChunks[i], updatedAtMs: nowMs });
        if (!r.ok) return r;
      }
      return { ok: true };
    }

    async clearTrailingLessonHubChunksViaRest(studentId, newCounts, oldCounts, fetchRestFn) {
      const baseChunksUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(studentId)}/${CLOUD_LESSON_HUB_CHUNKS_COLLECTION}`;
      const nowMs = Date.now();
      const specs = [
        { prefix: 'bd', kind: 'boards', field: 'entries', empty: {}, from: Number((newCounts && newCounts.bd) || 0), to: Number((oldCounts && oldCounts.bd) || 0) },
        { prefix: 'rv', kind: 'reviews', field: 'items', empty: [], from: Number((newCounts && newCounts.rv) || 0), to: Number((oldCounts && oldCounts.rv) || 0) },
        { prefix: 'dy', kind: 'diaries', field: 'items', empty: [], from: Number((newCounts && newCounts.dy) || 0), to: Number((oldCounts && oldCounts.dy) || 0) },
        { prefix: 'hw', kind: 'homework', field: 'items', empty: [], from: Number((newCounts && newCounts.hw) || 0), to: Number((oldCounts && oldCounts.hw) || 0) }
      ];
      for (const sp of specs) {
        for (let i = sp.from; i < sp.to; i++) {
          try {
            const payload = { kind: sp.kind, chunkIndex: i, [sp.field]: sp.empty, updatedAtMs: nowMs };
            const fields = {};
            Object.keys(payload).forEach(k => { fields[k] = toFirestoreValue(payload[k]); });
            const mask = Object.keys(payload).map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
            await fetchRestFn(`${baseChunksUrl}/${sp.prefix}_${i}?${mask}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ fields })
            });
          } catch (e) {}
        }
      }
    }

    async pullLessonHubForStudent(targetStudentId, opts) {
      if (isE2ESandbox() && !(typeof window !== 'undefined' && window.__HAKU_ALLOW_MOCK_CLOUD_PUSH__)) return false;
      const sid = String(targetStudentId || this.getCurrentStudentId() || '');
      if (isLocalOnlyStudentId(sid) || sid === 'haku' || sid === 'admin') return false;
      this._lastLessonHubPullAt = this._lastLessonHubPullAt || {};
      const force = !!(opts && opts.force);
      const now = Date.now();
      if (!force && this._lastLessonHubPullAt[sid] && (now - this._lastLessonHubPullAt[sid] < 2500)) {
        return false;
      }
      this._lastLessonHubPullAt[sid] = now;
      try {
        let token = await this.getRestIdToken(sid);
        if (!token) return false;
        const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(sid)}`;
        const fetchRest = async (u, o) => {
          let res = await fetchWithTimeout(u, {
            ...(o || {}),
            headers: { ...((o && o.headers) || {}), 'Authorization': `Bearer ${token}` }
          });
          if (res.status === 401 || res.status === 403) {
            token = await this.refreshRestTokenAfterHttpError(sid, res.status);
            if (!token) return res;
            res = await fetchWithTimeout(u, {
              ...(o || {}),
              headers: { ...((o && o.headers) || {}), 'Authorization': `Bearer ${token}` }
            });
          }
          return res;
        };
        const resp = await fetchRest(url, { method: 'GET' });
        if (resp.status === 404) {
          if (localStorage.getItem(`haku_lesson_hub_pending_${sid}`) === '1') {
            this.syncLessonHubForStudent(sid).catch(() => {});
          }
          return false;
        }
        if (!resp.ok) return false;
        const rawDoc = fromFirestoreDoc(await resp.json());
        if (!rawDoc) return false;
        const hyd = await this.hydrateLessonHubChunksViaRest(sid, rawDoc, fetchRest);
        const cloudData = hyd.data || rawDoc;
        const changed = this.applyLessonHubCloudFields(sid, cloudData);
        if (hyd.ok && localStorage.getItem(`haku_lesson_hub_pending_${sid}`) === '1') {
          this.syncLessonHubForStudent(sid).catch(() => {});
        }
        return changed;
      } catch (e) {
        return false;
      }
    }

    async syncLessonHubForStudent(targetStudentId) {
      if (isE2ESandbox() && !(typeof window !== 'undefined' && window.__HAKU_ALLOW_MOCK_CLOUD_PUSH__)) {
        return { ok: true, skippedSandbox: true };
      }
      const sid = String(targetStudentId || this.getCurrentStudentId() || '');
      if (isLocalOnlyStudentId(sid) || sid === 'haku' || sid === 'admin') {
        return { ok: false, reason: 'invalid_student' };
      }
      this._syncLessonHubInFlight = this._syncLessonHubInFlight || {};
      this._syncLessonHubPending = this._syncLessonHubPending || {};
      if (this._syncLessonHubInFlight[sid]) {
        if (this._syncLessonHubPending[sid]) {
          return this._syncLessonHubPending[sid];
        }
        const pendingRun = this._syncLessonHubInFlight[sid]
          .catch(() => ({ ok: false }))
          .then(() => {
            delete this._syncLessonHubPending[sid];
            return this._executeSyncLessonHubForStudentNow(sid);
          });
        this._syncLessonHubPending[sid] = pendingRun;
        return pendingRun;
      }
      const runPromise = this._executeSyncLessonHubForStudentNow(sid).finally(() => {
        if (this._syncLessonHubInFlight[sid] === runPromise) {
          delete this._syncLessonHubInFlight[sid];
        }
      });
      this._syncLessonHubInFlight[sid] = runPromise;
      return runPromise;
    }

    async _executeSyncLessonHubForStudentNow(sid) {
      const pendingKey = `haku_lesson_hub_pending_${sid}`;
      try { localStorage.setItem(pendingKey, '1'); } catch (e) {}
      try {
        let token = await this.getRestIdToken(sid);
        if (!token) return { ok: false, reason: 'no_auth_token' };
        const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(sid)}`;
        const fetchRest = async (url, opts) => {
          let res = await fetchWithTimeout(url, {
            ...(opts || {}),
            headers: { ...((opts && opts.headers) || {}), 'Authorization': `Bearer ${token}` }
          });
          if (res.status === 401 || res.status === 403) {
            token = await this.refreshRestTokenAfterHttpError(sid, res.status);
            if (!token) return res;
            res = await fetchWithTimeout(url, {
              ...(opts || {}),
              headers: { ...((opts && opts.headers) || {}), 'Authorization': `Bearer ${token}` }
            });
          }
          return res;
        };

        let localHw = [];
        let localDy = [];
        let localRv = [];
        let localDel = [];
        try { localHw = JSON.parse(safeLocalGet(`haku_student_homework_${sid}`) || '[]'); } catch (e) {}
        try { localDy = JSON.parse(safeLocalGet(`haku_student_diaries_${sid}`) || '[]'); } catch (e) {}
        try { localRv = JSON.parse(safeLocalGet(`haku_lesson_reviews_${sid}`) || '[]'); } catch (e) {}
        try { localDel = JSON.parse(safeLocalGet(`haku_deleted_lesson_reviews_${sid}`) || '[]'); } catch (e) {}

        let oldCounts = { rv: 0, dy: 0, hw: 0, bd: 0 };
        let existingOtherBytes = 128;
        const lhManagedKeys = new Set([
          'lessonHomework', 'lessonDiaries', 'lessonReviews', 'deletedReviewIds',
          'lessonReviewsChunkCount', 'lessonDiariesChunkCount', 'lessonHomeworkChunkCount',
          'lessonHubBoardChunkCount', 'lessonHubChunkVer',
          'lessonHubVisibleToStudent', 'lessonHubHiddenV2', 'autoClassMylist',
          'hwSubmissionMeta',
          '_customCardsIncomplete', '_lessonHubIncomplete'
        ]);

        // クラウド上の既存データ（旧配列＋チャンク両方）を非破壊合体してから送信（既存板書・他端末更新のロストゼロ！）
        try {
          const getResp = await fetchRest(baseUrl, { method: 'GET' });
          if (getResp.ok) {
            const rawDoc = fromFirestoreDoc(await getResp.json());
            if (rawDoc) {
              oldCounts = {
                rv: Math.max(0, Number(rawDoc.lessonReviewsChunkCount || 0)),
                dy: Math.max(0, Number(rawDoc.lessonDiariesChunkCount || 0)),
                hw: Math.max(0, Number(rawDoc.lessonHomeworkChunkCount || 0)),
                bd: Math.max(0, Number(rawDoc.lessonHubBoardChunkCount || 0))
              };
              Object.keys(rawDoc).forEach(k => {
                if (!lhManagedKeys.has(k)) {
                  existingOtherBytes += utf8ByteLength(k) + 1 + estimateFirestoreBytes(rawDoc[k]);
                }
              });
              const hyd = await this.hydrateLessonHubChunksViaRest(sid, rawDoc, fetchRest);
              if (!hyd.ok) {
                return { ok: false, reason: 'chunk_read_failed', status: hyd.status || 0 };
              }
              const cd = hyd.data || rawDoc;
              const delSet = new Set([
                ...(Array.isArray(localDel) ? localDel : []),
                ...(Array.isArray(cd.deletedReviewIds) ? cd.deletedReviewIds : [])
              ].filter(Boolean).map(String));
              localDel = Array.from(delSet);
              localHw = this.mergeStudentHomeworkArrays(sid, localHw, cd.lessonHomework);
              localDy = this.mergeStudentDiaryArrays(sid, localDy, cd.lessonDiaries);
              localRv = this.mergeStudentReviewArrays(sid, localRv, cd.lessonReviews, localDel);
              safeLocalSet(`haku_student_homework_${sid}`, JSON.stringify(localHw), sid);
              safeLocalSet(`haku_student_diaries_${sid}`, JSON.stringify(localDy), sid);
              safeLocalSet(`haku_lesson_reviews_${sid}`, JSON.stringify(localRv), sid);
              safeLocalSet(`haku_deleted_lesson_reviews_${sid}`, JSON.stringify(localDel), sid);
            }
          }
        } catch (e) {}

        const isHiddenV2 = localStorage.getItem(`haku_lesson_hub_hidden_v2_${sid}`) === 'true';
        const autoClassMylist = localStorage.getItem(`haku_auto_class_mylist_${sid}`) === 'true';

        const commitPlan = async (forceAllToChunks) => {
          const plan = buildLessonHubCloudPlan({
            reviews: localRv,
            diaries: localDy,
            homework: localHw,
            deletedReviewIds: localDel,
            isHiddenV2,
            autoClassMylist,
            existingOtherBytes,
            forceAllToChunks
          });

          // 1) チャンクが必要な場合は必ず全サブコレクションチャンクを先に原子保存（1つでも失敗したらメイン無傷で中止）
          if (plan.chunked) {
            const chRes = await this.writeLessonHubChunksViaRest(sid, plan, fetchRest);
            if (!chRes.ok) {
              return { ok: false, reason: chRes.reason || 'chunk_write_failed', status: chRes.status || 0, text: chRes.message || '', chunked: true };
            }
          }

          // 2) メインドキュメントを更新
          const fields = {};
          Object.keys(plan.mainPayload).forEach(k => { fields[k] = toFirestoreValue(plan.mainPayload[k]); });
          const bodyStr = JSON.stringify({ fields });
          const approxBytes = utf8ByteLength(bodyStr);
          if (!plan.chunked && approxBytes > 900000 && (localRv.length > 0 || localDy.length > 0 || localHw.length > 0)) {
            return { ok: false, status: 400, text: 'exceeds maximum size', bytes: approxBytes, chunked: false };
          }
          const mask = Object.keys(plan.mainPayload).map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
          const useKeepalive = approxBytes < 58000;
          let patchResp;
          try {
            patchResp = await fetchRest(`${baseUrl}?${mask}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              keepalive: useKeepalive,
              body: bodyStr
            });
          } catch (patchErr) {
            const isAbort = Boolean(patchErr && (patchErr.name === 'AbortError' || patchErr.code === 'timeout' || String(patchErr.message || '').toLowerCase().includes('abort')));
            if (useKeepalive && !isAbort) {
              patchResp = await fetchRest(`${baseUrl}?${mask}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                keepalive: false,
                body: bodyStr
              });
            } else {
              throw patchErr;
            }
          }
          if (patchResp && patchResp.ok) {
            try { await patchResp.text(); } catch (e) {}
            const newCounts = {
              rv: plan.reviewChunks.length,
              dy: plan.diaryChunks.length,
              hw: plan.homeworkChunks.length,
              bd: plan.boardChunks.length
            };
            // 3) メイン更新成功後にのみ、不要になった旧末尾チャンクを軽量クリア
            await this.clearTrailingLessonHubChunksViaRest(sid, newCounts, oldCounts, fetchRest);
            return { ok: true, bytes: approxBytes, chunked: plan.chunked, chunkCounts: newCounts };
          }
          let errTxt = '';
          try { errTxt = patchResp ? await patchResp.text() : ''; } catch (e) {}
          return { ok: false, status: patchResp ? patchResp.status : 0, text: errTxt, bytes: approxBytes, chunked: plan.chunked };
        };

        let commitRes = await commitPlan(false);
        if (!commitRes.ok && isFirestoreSizeError(commitRes.status, commitRes.text) && !commitRes.chunked && (localRv.length > 0 || localDy.length > 0 || localHw.length > 0)) {
          // 1MB超過が返ったら自動で全LessonHubをサブコレクションチャンクへ退避してリトライ！
          commitRes = await commitPlan(true);
        }

        if (commitRes.ok) {
          try { localStorage.removeItem(pendingKey); } catch (e) {}
          return { ok: true, bytes: commitRes.bytes, chunked: commitRes.chunked, chunkCounts: commitRes.chunkCounts };
        }
        return {
          ok: false,
          reason: commitRes.reason || (isFirestoreSizeError(commitRes.status, commitRes.text) ? 'size_limit' : 'http_error'),
          status: commitRes.status || 0,
          bytes: commitRes.bytes || 0
        };
      } catch (e) {
        if (typeof window !== 'undefined' && window.TabitoStorage && typeof window.TabitoStorage.enqueueOfflineJob === 'function') {
          window.TabitoStorage.enqueueOfflineJob({
            id: `lesson_hub_sync_${sid}`,
            type: 'lesson_hub_sync',
            studentId: sid,
            payload: {}
          }).catch(() => {});
        }
        return { ok: false, reason: 'network_error', message: String((e && e.message) || e) };
      }
    }

    onProgressChanged(cb) {
      if (typeof cb === 'function') {
        this.listeners.push(cb);
        cb(this.data);
      }
    }

    notify() {
      this.listeners.forEach(cb => {
        try { cb(this.data); } catch (e) { console.error(e); }
      });
    }

    // 全語彙データベースから検索用マップを構築（CLASS_VOCAB_DATA / INITIAL_VOCAB_DATA / JLPT_VOCAB / DICT_DATA 等を完全網羅）
    // ★ 静的マスターDB(15,000語+)を1回だけインデックス化してキャッシュ＋生JSON文字列キャッシュで 10〜50倍高速化
    hasMigratedCardsForStudent(studentId) {
      const sid = String(studentId || '').trim();
      return !!(sid && Object.prototype.hasOwnProperty.call(MIGRATED_CARDS_MANIFEST, sid));
    }

    getMigratedCardsForStudent(studentId) {
      const sid = String(studentId || '').trim();
      if (!sid || !Array.isArray(MIGRATED_CARDS_CACHE[sid])) return [];
      return MIGRATED_CARDS_CACHE[sid];
    }

    ensureMigratedCardsLoaded(studentId, opts) {
      const sid = String(studentId || '').trim();
      if (!this.hasMigratedCardsForStudent(sid)) return Promise.resolve([]);
      if (Array.isArray(MIGRATED_CARDS_CACHE[sid])) {
        return Promise.resolve(MIGRATED_CARDS_CACHE[sid]);
      }
      if (MIGRATED_CARDS_PROMISES[sid]) {
        return MIGRATED_CARDS_PROMISES[sid];
      }
      if (typeof fetch !== 'function') return Promise.resolve([]);
      const ver = MIGRATED_CARDS_MANIFEST[sid];
      const url = `database/migrated_cards/${encodeURIComponent(sid)}.json?v=${encodeURIComponent(ver)}`;
      MIGRATED_CARDS_PROMISES[sid] = fetch(url, { cache: 'default' })
        .then(resp => (resp && resp.ok) ? resp.json() : [])
        .then(arr => {
          const list = Array.isArray(arr)
            ? arr.filter(c => c && c.id && c.word && !isForeignExclusiveCardIdForStudent(sid, c.id))
                .map(c => ({ ...c, studentId: sid, _isStaticMigratedCard: true }))
            : [];
          MIGRATED_CARDS_CACHE[sid] = list;
          if (!(opts && opts.silent) && list.length > 0 && typeof window !== 'undefined') {
            if (String(this.getCurrentStudentId()) === sid) {
              this.notify();
            }
            try {
              window.dispatchEvent(new CustomEvent('haku-migrated-cards-loaded', { detail: { studentId: sid, count: list.length } }));
            } catch (e) {}
          }
          return list;
        })
        .catch(() => {
          delete MIGRATED_CARDS_PROMISES[sid];
          return [];
        });
      return MIGRATED_CARDS_PROMISES[sid];
    }

    buildMasterVocabMaps(studentId) {
      const parseCachedJsonArray = (storageKey) => {
        let raw = null;
        try { raw = safeLocalGet(storageKey); } catch (e) {}
        if (!raw) return [];
        this._parsedJsonCache = this._parsedJsonCache || {};
        const hit = this._parsedJsonCache[storageKey];
        if (hit && hit.raw === raw) return hit.arr;
        let arr = [];
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) arr = parsed;
        } catch (e) {}
        this._parsedJsonCache[storageKey] = { raw, arr };
        return arr;
      };

      const customCards = parseCachedJsonArray(`haku_custom_cards_${studentId}`);
      const allCustomCards = parseCachedJsonArray('haku_all_custom_cards');
      const archivedCustom = parseCachedJsonArray('haku_permanent_custom_archive');
      const storedVocabData = parseCachedJsonArray('haku_vocab_data');

      const classArr = Array.isArray(window.CLASS_VOCAB_DATA) ? window.CLASS_VOCAB_DATA : null;
      const initArr = Array.isArray(window.INITIAL_VOCAB_DATA) ? window.INITIAL_VOCAB_DATA : (Array.isArray(window.INITIAL_VOCAB) ? window.INITIAL_VOCAB : null);
      const slangArr = Array.isArray(window.MODERN_SLANG_DATA) ? window.MODERN_SLANG_DATA : null;
      const dictArr = Array.isArray(window.DICT_DATA) ? window.DICT_DATA : null;
      let jlptLenSig = '0';
      if (window.JLPT_VOCAB && typeof window.JLPT_VOCAB === 'object' && !Array.isArray(window.JLPT_VOCAB)) {
        jlptLenSig = ['N5', 'N4', 'N3', 'N2', 'N1'].map(lv => (Array.isArray(window.JLPT_VOCAB[lv]) ? window.JLPT_VOCAB[lv].length : 0)).join(',');
      } else if (Array.isArray(window.JLPT_VOCAB_ALL)) {
        jlptLenSig = 'A:' + window.JLPT_VOCAB_ALL.length;
      }
      const staticSig = [
        classArr ? classArr.length : 0,
        initArr ? initArr.length : 0,
        jlptLenSig,
        slangArr ? slangArr.length : 0,
        dictArr ? dictArr.length : 0
      ].join('|');

      const registerInto = (byId, byWord, arr) => {
        if (!Array.isArray(arr)) return;
        for (let i = 0; i < arr.length; i++) {
          const card = arr[i];
          if (!card) continue;
          if (card.id && !byId.has(card.id)) byId.set(card.id, card);
          const w = normalizeWordKey(card.word || card.w);
          if (w && !byWord.has(w)) byWord.set(w, card);
        }
      };

      if (!this._staticVocabPoolCache || this._staticVocabPoolCache.sig !== staticSig) {
        const classById = new Map();
        const classByWord = new Map();
        registerInto(classById, classByWord, classArr);

        const baseById = new Map();
        const baseByWord = new Map();
        registerInto(baseById, baseByWord, initArr);
        if (window.JLPT_VOCAB && typeof window.JLPT_VOCAB === 'object' && !Array.isArray(window.JLPT_VOCAB)) {
          ['N5', 'N4', 'N3', 'N2', 'N1'].forEach(lv => registerInto(baseById, baseByWord, window.JLPT_VOCAB[lv]));
        } else if (Array.isArray(window.JLPT_VOCAB_ALL)) {
          registerInto(baseById, baseByWord, window.JLPT_VOCAB_ALL);
        }
        registerInto(baseById, baseByWord, slangArr);
        registerInto(baseById, baseByWord, dictArr);

        this._staticVocabPoolCache = { sig: staticSig, classById, classByWord, baseById, baseByWord };
      }

      const stCache = this._staticVocabPoolCache;
      const dynById = new Map();
      const dynByWord = new Map();
      registerInto(dynById, dynByWord, this.getMigratedCardsForStudent(studentId));
      registerInto(dynById, dynByWord, customCards);
      registerInto(dynById, dynByWord, allCustomCards);
      registerInto(dynById, dynByWord, archivedCustom);

      const extraById = storedVocabData.length > 0 ? new Map() : null;
      const extraByWord = storedVocabData.length > 0 ? new Map() : null;
      if (extraById) registerInto(extraById, extraByWord, storedVocabData);

      // 優先度順 (js/app.js:getCardById() と100%同一): 授業単語DB(CLASS_VOCAB_DATA) -> 生徒/全体カスタム -> 基本単語DB/JLPT/スラング/辞書 -> storedVocabData
      const makeLayeredMap = (m1, m2, m3, m4) => ({
        get(k) {
          return m1.get(k) || m2.get(k) || m3.get(k) || (m4 ? m4.get(k) : undefined);
        },
        has(k) {
          return m1.has(k) || m2.has(k) || m3.has(k) || (m4 ? m4.has(k) : false);
        }
      });

      return {
        poolById: makeLayeredMap(stCache.classById, dynById, stCache.baseById, extraById),
        poolByWord: makeLayeredMap(stCache.classByWord, dynByWord, stCache.baseByWord, extraByWord)
      };
    }

    formatCardMeaning(found, studentLang) {
      if (!found) return '';
      if (found.meaning) {
        if (typeof found.meaning === 'object' && !Array.isArray(found.meaning)) {
          const nat = found.meaning[studentLang];
          const en = found.meaning.en;
          if (studentLang && studentLang !== 'en' && nat && en && nat !== en && !nat.includes(en)) {
            return `${nat} (${en})`;
          }
          return nat || en || found.meaning.zh_TW || found.meaning.ja || '';
        }
        return String(found.meaning);
      }
      if (Array.isArray(found.meanings)) return found.meanings.join(', ');
      if (Array.isArray(found.m)) return found.m.join(', ');
      return '';
    }

    formatCardExamples(found, studentLang) {
      let exJa = '';
      let exNat = '';
      if (!found) return { exJa, exNat };
      if (found.example) {
        if (typeof found.example === 'object') {
          exJa = found.example.ja || '';
          exNat = found.example[studentLang] || found.example.native || found.example.en || found.example.zh_TW || '';
          if (exNat === exJa) {
            exNat = found.example.en && found.example.en !== exJa ? found.example.en : '';
          }
        } else {
          exJa = String(found.example);
        }
      } else if (Array.isArray(found.examples) && found.examples.length > 0) {
        const first = found.examples[0];
        exJa = first.ja || '';
        exNat = first[studentLang] || first.en || '';
      }
      return { exJa, exNat };
    }

    // ==========================================
    // 📅 保存日のローカル日付 (YYYY-MM-DD) 抽出ヘルパー
    // ==========================================
    toLocalDateKey(rawVal) {
      if (!rawVal) return '';
      if (typeof rawVal === 'string') {
        const trimmed = rawVal.trim();
        if (!trimmed) return '';
        if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
        const d = new Date(trimmed);
        if (!isNaN(d.getTime())) {
          const y = d.getFullYear();
          if (y >= 2015 && y <= 2100) {
            return `${y}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          }
        }
        return '';
      }
      if (typeof rawVal === 'number' && Number.isFinite(rawVal) && rawVal >= 1420070400000 && rawVal <= 4102444800000) {
        const d = new Date(rawVal);
        const y = d.getFullYear();
        if (y >= 2015 && y <= 2100) {
          return `${y}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }
      }
      if (rawVal instanceof Date && !isNaN(rawVal.getTime())) {
        const y = rawVal.getFullYear();
        if (y >= 2015 && y <= 2100) {
          return `${y}-${String(rawVal.getMonth() + 1).padStart(2, '0')}-${String(rawVal.getDate()).padStart(2, '0')}`;
        }
      }
      return '';
    }

    extractDateKeyFromId(idStr) {
      if (!idStr || typeof idStr !== 'string') return '';
      const m = idStr.match(/(?:saved_|card_|custom_|dict_|_|^)(\d{13})(?:_|$)/) || idStr.match(/(\d{13})/);
      if (!m) return '';
      const ts = Number(m[1]);
      if (ts >= 1500000000000 && ts <= 3000000000000) {
        return this.toLocalDateKey(ts);
      }
      return '';
    }

    // ==========================================
    // 🌟 全マイリスト統合取得 (js/app.js の getMylistCards() と100%同一件数・同一単語集合を保証)
    // ==========================================
    getUnifiedMylist() {
      const studentId = this.getCurrentStudentId();
      this.ensureStudentBaselineMylist(studentId);
      this.ensureMigratedCardsLoaded(studentId);

      const studentLang = (window.AppAuth && window.AppAuth.getCurrentStudent && window.AppAuth.getCurrentStudent()?.lang) || 'en';
      let removedArr = [];
      try { removedArr = JSON.parse(localStorage.getItem(`haku_removed_ids_${studentId}`) || '[]'); } catch (e) {}
      const removedSet = new Set(Array.isArray(removedArr) ? removedArr : []);

      const { poolById, poolByWord } = this.buildMasterVocabMaps(studentId);

      // savedVocab 側のインデックスも用意
      const savedById = new Map();
      const savedByWord = new Map();
      (this.data.savedVocab || []).forEach(sv => {
        if (!sv || !sv.word) return;
        const w = normalizeWordKey(sv.word);
        if (!w || removedSet.has(w) || (sv.id && removedSet.has(sv.id))) return;
        if (sv.id) savedById.set(sv.id, sv);
        if (!savedByWord.has(w)) savedByWord.set(w, sv);
      });

      const unifiedMap = new Map(); // normalizedWord -> unified item
      const fcKey = `haku_mylist_${studentId}`;
      let fcIds = [];
      try { fcIds = JSON.parse(localStorage.getItem(fcKey) || '[]'); } catch (e) { fcIds = []; }
      if (!Array.isArray(fcIds)) fcIds = [];

      let wordNamesMap = {};
      try { wordNamesMap = JSON.parse(localStorage.getItem('haku_word_names') || '{}') || {}; } catch (e) { wordNamesMap = {}; }

      // 1. フラッシュカードの mylist (haku_mylist_{studentId}) を js/app.js:getMylistCards() と同じ順序・条件で解決
      fcIds.forEach(id => {
        if (!id || removedSet.has(id) || isForeignExclusiveCardIdForStudent(studentId, id)) return;
        let found = poolById.get(id) || poolByWord.get(normalizeWordKey(id));
        let fallbackName = null;
        if (!found) {
          fallbackName = resolveKnownWordName(id, wordNamesMap);
          if (fallbackName && fallbackName.w) {
            found = poolByWord.get(normalizeWordKey(fallbackName.w));
          }
        }
        if (found) {
          if (isStubCard(found) || isCorruptedCard(found)) return;
          const word = (found.word || found.w || (fallbackName && fallbackName.w) || '').trim();
          const wKey = normalizeWordKey(word);
          if (!wKey || removedSet.has(wKey) || unifiedMap.has(wKey)) return;

          const reading = found.reading || found.r || (fallbackName && fallbackName.r) || '';
          const meaning = this.formatCardMeaning(found, studentLang);
          const { exJa, exNat } = this.formatCardExamples(found, studentLang);
          const svMatch = savedByWord.get(wKey);

          unifiedMap.set(wKey, {
            id: found.id || id,
            cardId: found.id || id,
            word: word,
            reading: reading || (svMatch && svMatch.reading) || '',
            meaning: meaning || (svMatch && svMatch.meaning) || '',
            level: found.level || found.category || (svMatch && svMatch.level) || 'フラッシュカード',
            exampleJa: exJa || (svMatch && svMatch.exampleJa) || '',
            exampleNative: exNat || (svMatch && svMatch.exampleNative) || '',
            source: (svMatch && svMatch.source && svMatch.source !== 'flashcard') ? svMatch.source : 'flashcard',
            isFlashcard: true,
            addedAt: found.createdAt || (svMatch && svMatch.addedAt) || ''
          });
        } else if (savedById.has(id)) {
          const sv = savedById.get(id);
          const word = (sv.word || '').trim();
          const wKey = normalizeWordKey(word);
          if (!wKey || removedSet.has(wKey) || unifiedMap.has(wKey)) return;
          unifiedMap.set(wKey, {
            id: sv.id || id,
            cardId: sv.id || id,
            word: word,
            reading: sv.reading || '',
            meaning: sv.meaning || '',
            level: sv.level || '表現',
            exampleJa: sv.exampleJa || '',
            exampleNative: sv.exampleNative || '',
            source: sv.source || 'flashcard',
            isFlashcard: true,
            addedAt: sv.addedAt || sv.savedAt || ''
          });
        } else if (fallbackName && fallbackName.w) {
          const word = fallbackName.w;
          const wKey = normalizeWordKey(word);
          if (!wKey || removedSet.has(wKey) || unifiedMap.has(wKey)) return;
          unifiedMap.set(wKey, {
            id: id,
            cardId: id,
            word: word,
            reading: fallbackName.r || word,
            meaning: word,
            level: CLASS_FOLDER_NAME,
            exampleJa: '',
            exampleNative: '',
            source: 'flashcard',
            isFlashcard: true,
            addedAt: ''
          });
        }
      });

      // 2. ポータル・テキスト・JLPTから保存された savedVocab で、まだ unifiedMap に無い単語を統合＆フラッシュカード側にも自動補完
      let fcIdsAdded = false;
      const fcSet = new Set(fcIds);
      let ccModified = false;
      let customCards = [];
      try { customCards = JSON.parse(safeLocalGet(`haku_custom_cards_${studentId}`) || '[]'); } catch (e) {}
      if (!Array.isArray(customCards)) customCards = [];

      (this.data.savedVocab || []).forEach(item => {
        if (!item || !item.word) return;
        const word = String(item.word).trim();
        const wKey = normalizeWordKey(word);
        if (!wKey || removedSet.has(wKey) || (item.id && (removedSet.has(item.id) || isForeignExclusiveCardIdForStudent(studentId, item.id)))) return;

        if (!unifiedMap.has(wKey)) {
          const rawPoolCard = poolByWord.get(wKey);
          const existingPoolCard = (rawPoolCard && !isForeignExclusiveCardIdForStudent(studentId, rawPoolCard.id)) ? rawPoolCard : null;
          const fallbackItemId = (item.cardId && !isForeignExclusiveCardIdForStudent(studentId, item.cardId))
            ? item.cardId
            : ((item.id && !isForeignExclusiveCardIdForStudent(studentId, item.id)) ? item.id : null);
          const resolvedId = (existingPoolCard && existingPoolCard.id) || fallbackItemId || `saved_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
          const reading = item.reading || (existingPoolCard && (existingPoolCard.reading || existingPoolCard.r)) || '';
          const meaning = item.meaning || this.formatCardMeaning(existingPoolCard, studentLang) || '';
          const exFromPool = this.formatCardExamples(existingPoolCard, studentLang);

          unifiedMap.set(wKey, {
            id: resolvedId,
            cardId: resolvedId,
            word: word,
            reading: reading,
            meaning: meaning,
            level: item.level || '表現',
            exampleJa: item.exampleJa || exFromPool.exJa || '',
            exampleNative: item.exampleNative || exFromPool.exNat || '',
            source: item.source || (item.level && String(item.level).startsWith('N') ? 'jlpt' : 'portal'),
            isFlashcard: true,
            addedAt: item.addedAt || item.savedAt || ''
          });

          // haku_mylist_{studentId} にも自動補完し、index.html を開いた時も100%同じ件数になるよう保証
          if (!fcSet.has(resolvedId)) {
            fcSet.add(resolvedId);
            fcIdsAdded = true;
          }
          if (!existingPoolCard && !customCards.find(c => c && (c.id === resolvedId || normalizeWordKey(c.word) === wKey))) {
            customCards.unshift({
              id: resolvedId,
              word: word,
              reading: reading || word,
              category: item.level || CLASS_FOLDER_NAME,
              studentId: studentId,
              isCustom: true,
              meaning: { ja: meaning || word, en: meaning || word, zh_TW: meaning || word, zh_CN: meaning || word, ko: meaning || word, zh_HK: meaning || word, fr: meaning || word },
              example: { ja: item.exampleJa || '', en: item.exampleNative || '' },
              createdAt: item.addedAt || new Date().toISOString()
            });
            ccModified = true;
          }
        }
      });

      if (fcIdsAdded) {
        try { safeLocalSet(fcKey, JSON.stringify(Array.from(fcSet)), studentId); } catch (e) {}
      }
      if (ccModified) {
        try { safeLocalSet(`haku_custom_cards_${studentId}`, JSON.stringify(dedupeCustomCardsArray(customCards)), studentId); } catch (e) {}
      }

      // 2b. 生徒別遅延ロード移行カード (database/migrated_cards/<sid>.json) をメモリ上のみで統合
      // ★ localStorage(haku_mylist_/haku_custom_cards_)やFirestoreへは一切書き出さず 1MB パンク回避と完全両立
      const migCards = this.getMigratedCardsForStudent(studentId);
      if (migCards.length > 0) {
        migCards.forEach(c => {
          if (!c || !c.id || !c.word) return;
          if (removedSet.has(c.id) || isForeignExclusiveCardIdForStudent(studentId, c.id)) return;
          const word = String(c.word).trim();
          const wKey = normalizeWordKey(word);
          if (!wKey || removedSet.has(wKey) || unifiedMap.has(wKey)) return;
          const reading = c.reading || '';
          const meaning = this.formatCardMeaning(c, studentLang);
          const { exJa, exNat } = this.formatCardExamples(c, studentLang);
          const svMatch = savedByWord.get(wKey);
          unifiedMap.set(wKey, {
            id: c.id,
            cardId: c.id,
            word: word,
            reading: reading || (svMatch && svMatch.reading) || '',
            meaning: meaning || (svMatch && svMatch.meaning) || '',
            level: c.category || CLASS_FOLDER_NAME,
            exampleJa: exJa || (svMatch && svMatch.exampleJa) || '',
            exampleNative: exNat || (svMatch && svMatch.exampleNative) || '',
            source: 'flashcard',
            isFlashcard: true,
            isStaticMigratedCard: true,
            addedAt: c.savedDate ? `${c.savedDate}T12:00:00` : (c.createdAt || ''),
            savedDate: c.savedDate || ''
          });
        });
      }

      const finalList = Array.from(unifiedMap.values());
      // 3. 過去に「意味・解説が見つかりませんでした。」や読み欠け(例: 吐息 (吐息) 吐息)で保存された項目を内蔵辞書・自動追加辞書から自動修復
      if (typeof window !== 'undefined' && window.SmartDictionary && typeof window.SmartDictionary.repairMylistItem === 'function') {
        for (let i = 0; i < finalList.length; i++) {
          finalList[i] = window.SmartDictionary.repairMylistItem(finalList[i]);
        }
      }

      // 4. ステータス（あとで復習 / 覚えた）・先生に聞く・質問メモ・不正解・フォルダ・細分類を付与
      let folderMap = {};
      try { folderMap = JSON.parse(localStorage.getItem(`haku_mylist_card_map_${studentId}`) || '{}') || {}; } catch (e) {}
      const folders = this.getMylistFolders(studentId);
      const folderNameById = new Map(folders.map(f => [f.id, f.name]));
      const metaMap = this.getMylistMetaMap(studentId);

      for (let i = 0; i < finalList.length; i++) {
        const it = finalList[i];
        const wKey = normalizeWordKey(it.word);
        const meta = metaMap[wKey] || metaMap[it.id] || {};
        const rawFolderId = folderMap[it.id] || folderMap[it.cardId] || meta.folderId || CLASS_FOLDER_ID;
        const isSystemKnownFolder = rawFolderId === 'folder_learned';
        const isSystemReviewFolder = rawFolderId === 'folder_review';
        const resolvedFolderId = (isSystemKnownFolder || isSystemReviewFolder)
          ? (meta.folderId && meta.folderId !== 'folder_learned' && meta.folderId !== 'folder_review' ? meta.folderId : CLASS_FOLDER_ID)
          : (folderNameById.has(rawFolderId) ? rawFolderId : CLASS_FOLDER_ID);
        const resolvedFolderName = folderNameById.get(resolvedFolderId) || CLASS_FOLDER_NAME;

        const status = (meta.status === 'known' || meta.status === 'review')
          ? meta.status
          : (isSystemKnownFolder ? 'known' : 'review');

        const lvlStr = String(it.level || '');
        const srcStr = String(it.source || '');
        const lvlMatch = lvlStr.match(/N[1-5]/i);
        const jlptLevel = lvlMatch ? lvlMatch[0].toUpperCase() : '';
        const isWriting = srcStr === 'writing' || meta.subType === 'writing' || /漢字|書き取り|ライティング|かな/.test(lvlStr);
        const isJlpt = !isWriting && (srcStr === 'jlpt' || Boolean(jlptLevel) || /JLPT/i.test(lvlStr));
        const isKeigo = !isWriting && !isJlpt && (meta.subType === 'keigo' || srcStr === 'keigo' || /敬語|ビジネス/.test(lvlStr));
        const isConv = !isWriting && !isJlpt && (isKeigo || srcStr === 'portal' || srcStr === 'phrase' || srcStr === 'textbook' || srcStr === 'conversation' || meta.subType === 'phrase');
        const category = isWriting ? 'writing' : (isJlpt ? 'jlpt' : (isConv ? 'conversation' : 'flashcard'));

        let jlptSub = meta.subType || '';
        if (isJlpt && !['vocab', 'grammar', 'test', 'reading_listening'].includes(jlptSub)) {
          if (/文法/.test(lvlStr)) jlptSub = 'grammar';
          else if (/模試|テスト|問題|クイズ|quiz|mock/i.test(lvlStr) || meta.isWrong) jlptSub = 'test';
          else if (/読解|聴解|リスニング|reading|listening/i.test(lvlStr)) jlptSub = 'reading_listening';
          else jlptSub = 'vocab';
        }

        let subTag = 'フラッシュカード';
        if (category === 'writing') {
          subTag = jlptLevel ? `漢字・書き取り · ${jlptLevel}` : '漢字・書き取り';
        } else if (category === 'jlpt') {
          const subNames = { vocab: '語彙', grammar: '文法', test: '模試・問題', reading_listening: '読解・聴解' };
          subTag = `JLPT ${jlptLevel ? jlptLevel + ' · ' : ''}${subNames[jlptSub] || '語彙'}`;
        } else if (category === 'conversation') {
          subTag = isKeigo ? 'ビジネス敬語' : '会話・テキスト';
        }

        it.folderId = resolvedFolderId;
        it.folderName = resolvedFolderName;
        it.status = status;
        it.askTeacher = Boolean(meta.askTeacher);
        it.askMemo = meta.askMemo || '';
        it.isWrong = Boolean(meta.isWrong);
        it.wrongAnswer = meta.wrongAnswer || '';
        it.correctAnswer = meta.correctAnswer || '';
        it.category = category;
        it.jlptLevel = jlptLevel;
        it.jlptSub = jlptSub;
        it.subTag = subTag;
        const resolvedAddedAt = meta.addedAt || it.addedAt || '';
        it.addedAt = resolvedAddedAt;
        it.savedDate = this.toLocalDateKey(meta.savedDate || resolvedAddedAt)
          || this.extractDateKeyFromId(it.id)
          || this.extractDateKeyFromId(it.cardId)
          || '';
      }
      return finalList;
    }

    // ==========================================
    // 📁 マイリスト詳細メタ（ステータス・先生に聞く・質問メモ・不正解）・フォルダ管理
    // ==========================================
    getMylistMetaMap(explicitStudentId) {
      const studentId = explicitStudentId || this.getCurrentStudentId();
      try {
        const raw = JSON.parse(localStorage.getItem(`haku_mylist_meta_${studentId}`) || '{}');
        return (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
      } catch (e) {
        return {};
      }
    }

    saveMylistMetaMap(metaMap, explicitStudentId) {
      const studentId = explicitStudentId || this.getCurrentStudentId();
      try {
        localStorage.setItem(`haku_mylist_meta_${studentId}`, JSON.stringify(metaMap || {}));
      } catch (e) {}
    }

    getMylistFolders(explicitStudentId) {
      const studentId = explicitStudentId || this.getCurrentStudentId();
      const foldersKey = `haku_mylist_folders_${studentId}`;
      let folders = [];
      try {
        const parsed = JSON.parse(localStorage.getItem(foldersKey) || '[]');
        if (Array.isArray(parsed)) folders = parsed;
      } catch (e) {}
      // システム用のステータス擬似フォルダ（覚えた！ / もう一度！）はステータス側で管理するためカスタムフォルダ一覧から分離
      const clean = [];
      const seen = new Set();
      folders.forEach(f => {
        if (!f || !f.id || !f.name) return;
        if (f.id === 'folder_learned' || f.id === 'folder_review') return;
        if (seen.has(f.id)) return;
        seen.add(f.id);
        clean.push({ id: f.id, name: String(f.name) });
      });
      if (!seen.has(CLASS_FOLDER_ID)) {
        clean.unshift({ id: CLASS_FOLDER_ID, name: CLASS_FOLDER_NAME });
      }
      return clean;
    }

    createMylistFolder(folderName, explicitStudentId) {
      const name = String(folderName || '').trim();
      if (!name) return null;
      const studentId = explicitStudentId || this.getCurrentStudentId();
      const foldersKey = `haku_mylist_folders_${studentId}`;
      let folders = [];
      try {
        const parsed = JSON.parse(localStorage.getItem(foldersKey) || '[]');
        if (Array.isArray(parsed)) folders = parsed;
      } catch (e) {}
      const existing = folders.find(f => f && f.name === name);
      if (existing) return existing;
      if (!folders.find(f => f && f.id === CLASS_FOLDER_ID)) {
        folders.unshift({ id: CLASS_FOLDER_ID, name: CLASS_FOLDER_NAME });
      }
      const created = { id: `folder_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, name };
      folders.push(created);
      try { localStorage.setItem(foldersKey, JSON.stringify(folders)); } catch (e) {}
      this.broadcastMylistChange(studentId, true);
      return created;
    }

    updateMylistItemMeta(wordOrId, patch, explicitStudentId) {
      const studentId = explicitStudentId || this.getCurrentStudentId();
      const rawKey = normalizeWordKey(wordOrId);
      if (!rawKey && !wordOrId) return false;
      const metaMap = this.getMylistMetaMap(studentId);
      const list = this.getUnifiedMylist();
      const matched = list.find(it =>
        normalizeWordKey(it.word) === rawKey ||
        it.id === wordOrId ||
        it.cardId === wordOrId
      );
      const metaKey = matched ? normalizeWordKey(matched.word) : rawKey;
      const cur = metaMap[metaKey] || {};
      const next = { ...cur, updatedAt: new Date().toISOString() };

      if (patch && typeof patch === 'object') {
        if (patch.status === 'review' || patch.status === 'known') next.status = patch.status;
        if (typeof patch.askTeacher === 'boolean') next.askTeacher = patch.askTeacher;
        if (typeof patch.askMemo === 'string') next.askMemo = patch.askMemo.trim();
        if (typeof patch.isWrong === 'boolean') next.isWrong = patch.isWrong;
        if (typeof patch.wrongAnswer === 'string') next.wrongAnswer = patch.wrongAnswer;
        if (typeof patch.correctAnswer === 'string') next.correctAnswer = patch.correctAnswer;
        if (typeof patch.subType === 'string' && patch.subType) next.subType = patch.subType;
        if (patch.addedAt && (!cur.addedAt || patch.forceDate)) {
          next.addedAt = patch.addedAt;
          const dk = this.toLocalDateKey(patch.addedAt);
          if (dk) next.savedDate = dk;
        }
        if (patch.savedDate && (!cur.savedDate || patch.forceDate)) {
          const dk = this.toLocalDateKey(patch.savedDate);
          if (dk) next.savedDate = dk;
        }
        if (typeof patch.folderId === 'string' && patch.folderId) {
          next.folderId = patch.folderId;
          try {
            const mapKey = `haku_mylist_card_map_${studentId}`;
            const fMap = JSON.parse(localStorage.getItem(mapKey) || '{}') || {};
            const targetId = (matched && (matched.id || matched.cardId)) || wordOrId;
            if (targetId) {
              fMap[targetId] = patch.folderId;
              localStorage.setItem(mapKey, JSON.stringify(fMap));
            }
          } catch (e) {}
        }
      }

      metaMap[metaKey] = next;
      this.saveMylistMetaMap(metaMap, studentId);
      this.broadcastMylistChange(studentId, true);
      return true;
    }

    openSaveCard(vocabItem, options) {
      if (typeof window !== 'undefined' && window.MylistSaveUI && typeof window.MylistSaveUI.open === 'function') {
        return window.MylistSaveUI.open(vocabItem, options);
      }
      if (vocabItem) this.addSavedVocab(vocabItem);
      return false;
    }

    // テキスト内選択保存（例: Stage1-Lesson1 の「デザイナー」選択保存）時にページ内単語プールやDBから読み・意味・例文を自動補完
    enrichVocabFromPageOrPool(studentId, vocabItem) {
      const rawWord = vocabItem.word || vocabItem.text || vocabItem.w || '';
      const wKey = normalizeWordKey(rawWord);
      if (!wKey) return vocabItem;

      const enriched = { ...vocabItem, word: wKey };
      const rawMeaningStr = String(enriched.meaning || '').trim();
      const isGenericMeaning = !rawMeaningStr
        || rawMeaningStr === wKey
        || rawMeaningStr.includes('意味・解説が見つかりませんでした')
        || /^テキストから保存|^語彙メモ$|^会話特訓から保存$|^ビジネス敬語から保存$|^Saved Word$/.test(rawMeaningStr);
      const isGenericReading = !enriched.reading || (enriched.reading === wKey && /[\u4e00-\u9fff々]/.test(wKey));

      // 1. 現在開いているテキストDOM内の .word-pool-card から検索
      if (typeof document !== 'undefined' && (isGenericReading || isGenericMeaning || !enriched.exampleJa)) {
        try {
          const cards = document.querySelectorAll('.word-pool-card');
          for (let i = 0; i < cards.length; i++) {
            const el = cards[i];
            const dw = normalizeWordKey(el.dataset.word || '');
            if (dw && dw === wKey) {
              if (isGenericReading && el.dataset.reading) enriched.reading = el.dataset.reading;
              if (isGenericMeaning) {
                const enMean = el.dataset.meaning || (el.querySelector('.pool-word-trans')?.textContent || '').trim();
                const natEl = el.querySelector('.i18n-native');
                const studentLang = (window.AppAuth && window.AppAuth.getCurrentStudent && window.AppAuth.getCurrentStudent()?.lang) || 'en';
                const langAttrMap = { ko: 'ko', zh_CN: 'zhcn', zh_TW: 'zhtw', zh_HK: 'cant', fr: 'fr' };
                const natMean = (natEl && langAttrMap[studentLang] && natEl.dataset[langAttrMap[studentLang]]) ? natEl.dataset[langAttrMap[studentLang]] : '';
                enriched.meaning = (natMean && enMean && natMean !== enMean) ? `${natMean} (${enMean})` : (natMean || enMean || enriched.meaning);
              }
              if (!enriched.exampleJa && el.dataset.example) enriched.exampleJa = el.dataset.example;
              break;
            }
          }
        } catch (e) {}
      }

      // 2. マスター語彙プールから補完
      if (isGenericReading || isGenericMeaning || !enriched.exampleJa) {
        const { poolByWord } = this.buildMasterVocabMaps(studentId);
        const found = poolByWord.get(wKey);
        if (found) {
          const studentLang = (window.AppAuth && window.AppAuth.getCurrentStudent && window.AppAuth.getCurrentStudent()?.lang) || 'en';
          if (isGenericReading && (found.reading || found.r)) enriched.reading = found.reading || found.r;
          if (isGenericMeaning) {
            const m = this.formatCardMeaning(found, studentLang);
            if (m && m !== wKey && !m.includes('意味・解説が見つかりませんでした')) enriched.meaning = m;
          }
          if (!enriched.exampleJa) {
            const ex = this.formatCardExamples(found, studentLang);
            if (ex.exJa) enriched.exampleJa = ex.exJa;
            if (!enriched.exampleNative && ex.exNat) enriched.exampleNative = ex.exNat;
          }
          if (!enriched.id && found.id) enriched.id = found.id;
        }
      }

      // 3. SmartDictionary（87,000+語内蔵辞書＋活用形復元＋送り仮名補完＋自動追加辞書）から補完
      if (typeof window !== 'undefined' && window.SmartDictionary && typeof window.SmartDictionary.lookupLocal === 'function') {
        const stillNeedsMeaning = window.SmartDictionary.isBrokenMeaning(enriched.meaning, wKey);
        const stillNeedsReading = window.SmartDictionary.isBrokenReading(enriched.reading, wKey);
        if (stillNeedsMeaning || stillNeedsReading) {
          const hit = window.SmartDictionary.lookupLocal(wKey, !stillNeedsReading ? enriched.reading : '');
          if (hit) {
            if (stillNeedsReading && hit.r) enriched.reading = hit.r;
            if (stillNeedsMeaning) {
              const fm = window.SmartDictionary.formatEntryMeaningForStudent(hit);
              if (fm) enriched.meaning = fm;
            }
            if ((!enriched.level || enriched.level === '重要語' || enriched.level === 'マイリスト') && hit.l) {
              enriched.level = hit.l;
            }
          }
        }
      }

      return enriched;
    }

    // ==========================================
    // 💾 マイリストの保存・追加・削除（重複ゼロ＆全画面即時連動）
    // ==========================================
    isVocabSaved(word) {
      const wKey = normalizeWordKey(word);
      if (!wKey) return false;
      const list = this.getUnifiedMylist();
      return list.some(item => normalizeWordKey(item.word) === wKey);
    }

    toggleSaveVocab(vocabItem, opts) {
      const wordKey = normalizeWordKey(vocabItem.word || vocabItem.text || vocabItem.w || '');
      if (!wordKey) return false;

      const isSaved = this.isVocabSaved(wordKey);
      if (isSaved) {
        this.removeSavedVocab(wordKey);
        return false;
      } else {
        this.addSavedVocab(vocabItem, opts);
        return true;
      }
    }

    notifyMylistSavedToast(wordKey) {
      // 単語追加・保存時のフローティングトーストは非表示（FIX-247）
      return;
    }

    addSavedVocab(vocabItem, opts) {
      const studentId = this.getCurrentStudentId();
      const enriched = this.enrichVocabFromPageOrPool(studentId, vocabItem || {});
      const wordKey = normalizeWordKey(enriched.word || enriched.text || enriched.w || '');
      if (!wordKey) return false;

      // 削除済みリストから解除
      try {
        const remKey = `haku_removed_ids_${studentId}`;
        const remSet = new Set(JSON.parse(localStorage.getItem(remKey) || '[]'));
        let remChanged = false;
        if (remSet.delete(wordKey)) remChanged = true;
        if (enriched.id && remSet.delete(enriched.id)) remChanged = true;
        if (remChanged) localStorage.setItem(remKey, JSON.stringify(Array.from(remSet)));
      } catch (e) {}

      let meaningStr = enriched.meaning || '';
      if (!meaningStr && Array.isArray(enriched.meanings)) {
        meaningStr = enriched.meanings.join(', ');
      } else if (!meaningStr && Array.isArray(enriched.m)) {
        meaningStr = enriched.m.join(', ');
      }
      if (!meaningStr) meaningStr = wordKey;

      // 既存IDがあれば再利用して重複カードの増殖を完全防止
      const { poolByWord } = this.buildMasterVocabMaps(studentId);
      const existingPoolCard = poolByWord.get(wordKey);
      const resolvedId = (existingPoolCard && existingPoolCard.id)
        || enriched.id
        || `saved_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

      const resolvedAddedAtIso = (enriched.addedAt && this.toLocalDateKey(enriched.addedAt))
        ? String(enriched.addedAt)
        : new Date().toISOString();
      const resolvedSavedDateKey = this.toLocalDateKey(enriched.savedDate || resolvedAddedAtIso);

      const newItem = {
        id: resolvedId,
        cardId: resolvedId,
        word: wordKey,
        reading: enriched.reading || enriched.kana || enriched.r || wordKey,
        meaning: meaningStr,
        level: enriched.level || 'マイリスト',
        exampleJa: enriched.exampleJa || (enriched.example && enriched.example.ja) || '',
        exampleNative: enriched.exampleNative || (enriched.example && (enriched.example.native || enriched.example.en)) || '',
        source: enriched.source || 'portal',
        addedAt: resolvedAddedAtIso,
        savedDate: resolvedSavedDateKey
      };

      // 1. フラッシュカードのマイリスト & カスタムカードへ先行登録（notify時点で getUnifiedMylist() が最新を返すよう保証）
      try {
        const fcKey = `haku_mylist_${studentId}`;
        const fcIds = new Set(JSON.parse(localStorage.getItem(fcKey) || '[]'));
        fcIds.add(newItem.id);
        localStorage.setItem(fcKey, JSON.stringify(Array.from(fcIds)));

        const mapKey = `haku_mylist_card_map_${studentId}`;
        const folderMap = JSON.parse(localStorage.getItem(mapKey) || '{}');
        if (enriched.folderId) {
          folderMap[newItem.id] = enriched.folderId;
          localStorage.setItem(mapKey, JSON.stringify(folderMap));
        } else if (!folderMap[newItem.id]) {
          folderMap[newItem.id] = CLASS_FOLDER_ID;
          localStorage.setItem(mapKey, JSON.stringify(folderMap));
        }

        // 保存日(addedAt/savedDate)およびステータス・質問・不正解などの詳細メタを常時記録＆クラウド同期対象へ保存
        const metaMap = this.getMylistMetaMap(studentId);
        const curMeta = metaMap[wordKey] || {};
        metaMap[wordKey] = {
          ...curMeta,
          addedAt: curMeta.addedAt || newItem.addedAt,
          savedDate: curMeta.savedDate || newItem.savedDate,
          ...(enriched.status === 'review' || enriched.status === 'known' ? { status: enriched.status } : {}),
          ...(typeof enriched.askTeacher === 'boolean' ? { askTeacher: enriched.askTeacher } : {}),
          ...(typeof enriched.askMemo === 'string' ? { askMemo: enriched.askMemo.trim() } : {}),
          ...(typeof enriched.isWrong === 'boolean' ? { isWrong: enriched.isWrong } : {}),
          ...(typeof enriched.wrongAnswer === 'string' ? { wrongAnswer: enriched.wrongAnswer } : {}),
          ...(typeof enriched.correctAnswer === 'string' ? { correctAnswer: enriched.correctAnswer } : {}),
          ...(enriched.subType ? { subType: enriched.subType } : {}),
          ...(enriched.folderId ? { folderId: enriched.folderId } : {}),
          updatedAt: new Date().toISOString()
        };
        this.saveMylistMetaMap(metaMap, studentId);

        const isSeedOrClassWord = Boolean(
          newItem.id.startsWith('class_word_') ||
          /^card_\d{4}$/.test(newItem.id)
        );
        if (!isSeedOrClassWord) {
          const cardObj = {
            id: newItem.id,
            word: wordKey,
            reading: newItem.reading || wordKey,
            category: newItem.source === 'textbook' ? CLASS_FOLDER_NAME : (newItem.level || CLASS_FOLDER_NAME),
            studentId: studentId,
            isCustom: true,
            meaning: {
              ja: meaningStr,
              en: meaningStr,
              zh_TW: meaningStr,
              zh_CN: meaningStr,
              ko: meaningStr,
              zh_HK: meaningStr,
              fr: meaningStr
            },
            example: {
              ja: newItem.exampleJa || '',
              en: newItem.exampleNative || '',
              zh_TW: newItem.exampleNative || '',
              zh_CN: newItem.exampleNative || '',
              ko: newItem.exampleNative || '',
              zh_HK: newItem.exampleNative || '',
              fr: newItem.exampleNative || ''
            },
            related: newItem.source === 'textbook' ? `${newItem.level}（テキスト保存）` : CLASS_FOLDER_NAME,
            createdAt: newItem.addedAt
          };

          const ccKey = `haku_custom_cards_${studentId}`;
          const customCards = JSON.parse(safeLocalGet(ccKey) || '[]');
          const existingIdx = (Array.isArray(customCards) ? customCards : []).findIndex(
            c => c && (c.id === newItem.id || normalizeWordKey(c.word) === wordKey)
          );
          if (existingIdx >= 0) customCards[existingIdx] = cardObj;
          else customCards.unshift(cardObj);
          safeLocalSet(ccKey, JSON.stringify(dedupeCustomCardsArray(customCards)), studentId);

          const allCc = JSON.parse(safeLocalGet('haku_all_custom_cards') || '[]');
          const allIdx = (Array.isArray(allCc) ? allCc : []).findIndex(
            c => c && (c.id === newItem.id || normalizeWordKey(c.word) === wordKey)
          );
          if (allIdx >= 0) allCc[allIdx] = cardObj;
          else allCc.unshift(cardObj);
          safeLocalSet('haku_all_custom_cards', JSON.stringify(dedupeCustomCardsArray(allCc)), studentId);
        }
      } catch (err) {
        console.warn('Sync to flashcard storage warning:', err);
      }

      // 2. ポータルの savedVocab に追加し保存＆クラウド同期＆全画面通知
      this.data.savedVocab = (this.data.savedVocab || []).filter(v => v && normalizeWordKey(v.word) !== wordKey);
      this.data.savedVocab.unshift(newItem);
      this.save();
      this.broadcastMylistChange(studentId, true);
      const isSilent = !!(opts && opts.silent) || !!(vocabItem && vocabItem._silent) || !!this._suppressSaveToast;
      if (!isSilent) {
        this.notifyMylistSavedToast(wordKey);
      }
      return true;
    }

    removeSavedVocab(wordKey) {
      const cleanWord = normalizeWordKey(wordKey);
      if (!cleanWord) return;
      const studentId = this.getCurrentStudentId();

      // 該当するカードIDも特定して removedIds に記録（クラウドから復活するのを防止）
      const matchingIds = new Set();
      (this.data.savedVocab || []).forEach(v => {
        if (v && normalizeWordKey(v.word) === cleanWord && v.id) matchingIds.add(v.id);
      });
      const { poolById, poolByWord } = this.buildMasterVocabMaps(studentId);
      const foundByWord = poolByWord.get(cleanWord);
      if (foundByWord && foundByWord.id) matchingIds.add(foundByWord.id);

      try {
        const fcKey = `haku_mylist_${studentId}`;
        const fcIds = JSON.parse(localStorage.getItem(fcKey) || '[]');
        (Array.isArray(fcIds) ? fcIds : []).forEach(id => {
          const c = poolById.get(id);
          if (c && normalizeWordKey(c.word || c.w) === cleanWord) matchingIds.add(id);
        });
      } catch (e) {}

      // 1. removedIds に記録
      try {
        const remKey = `haku_removed_ids_${studentId}`;
        const remSet = new Set(JSON.parse(localStorage.getItem(remKey) || '[]'));
        remSet.add(cleanWord);
        matchingIds.forEach(id => {
          if (!id.startsWith('class_word_')) remSet.add(id);
        });
        localStorage.setItem(remKey, JSON.stringify(Array.from(remSet)));
      } catch (e) {}

      // 2. フラッシュカードのマイリスト・カスタムカードからも削除
      try {
        const ccKey = `haku_custom_cards_${studentId}`;
        const customCards = JSON.parse(safeLocalGet(ccKey) || '[]');
        if (Array.isArray(customCards)) {
          const nextCc = customCards.filter(c => c && normalizeWordKey(c.word) !== cleanWord && !matchingIds.has(c.id));
          safeLocalSet(ccKey, JSON.stringify(nextCc), studentId);
        }

        const fcKey = `haku_mylist_${studentId}`;
        const fcIds = new Set(JSON.parse(localStorage.getItem(fcKey) || '[]'));
        matchingIds.forEach(id => {
          if (!id.startsWith('class_word_')) fcIds.delete(id);
        });
        fcIds.delete(cleanWord);
        fcIds.delete(`vocab_${cleanWord}`);
        localStorage.setItem(fcKey, JSON.stringify(Array.from(fcIds)));
      } catch (err) {
        console.warn('Remove from flashcard storage notice:', err);
      }

      // 3. savedVocab から削除し保存＆クラウド同期＆全画面通知
      this.data.savedVocab = (this.data.savedVocab || []).filter(v => v && normalizeWordKey(v.word) !== cleanWord);
      this.save();
      this.broadcastMylistChange(studentId, true);
    }

    clearSavedVocab() {
      this.data.savedVocab = [];
      this.save();
    }

    // --- Saved Vocabulary List for Backward Compatibility ---
    getSavedVocabList() {
      return this.getUnifiedMylist();
    }

    // --- Lessons Completion (生徒別完全分離・ON/OFFタイムスタンプ同期・高速REST最優先クラウド保存) ---
    isLessonCompleted(lessonId, explicitStudentId) {
      if (!lessonId) return false;
      const lid = String(lessonId);
      const activeId = this.getCurrentStudentId();
      const targetId = explicitStudentId ? String(explicitStudentId) : activeId;
      let targetProg = this.data;
      if (targetId !== activeId) {
        try { targetProg = JSON.parse(localStorage.getItem(`jlpt_progress_${targetId}`) || 'null'); } catch (e) { targetProg = null; }
      }
      if (!targetProg || typeof targetProg !== 'object') return false;
      if (targetProg.completedLessonsMeta && targetProg.completedLessonsMeta[lid]) {
        return !!targetProg.completedLessonsMeta[lid].done;
      }
      return Array.isArray(targetProg.completedLessons) && targetProg.completedLessons.includes(lid);
    }

    getCompletedLessonsMap(explicitStudentId) {
      const activeId = this.getCurrentStudentId();
      const targetId = explicitStudentId ? String(explicitStudentId) : activeId;
      let targetProg = this.data;
      if (targetId !== activeId) {
        try { targetProg = JSON.parse(localStorage.getItem(`jlpt_progress_${targetId}`) || 'null'); } catch (e) { targetProg = null; }
      }
      const map = {};
      if (!targetProg || typeof targetProg !== 'object') return map;
      const meta = normalizeCompletedLessonsMeta(targetProg.completedLessons, targetProg.completedLessonsMeta);
      Object.keys(meta).forEach(lid => {
        if (meta[lid] && meta[lid].done) map[lid] = true;
      });
      return map;
    }

    setLessonCompleted(lessonId, done, explicitStudentId) {
      if (!lessonId) return false;
      const lid = String(lessonId);
      const nextDone = !!done;
      const activeId = this.getCurrentStudentId();
      const targetId = explicitStudentId ? String(explicitStudentId) : activeId;
      const key = `jlpt_progress_${targetId}`;
      let targetProg = null;
      if (targetId === activeId && this.data && typeof this.data === 'object') {
        targetProg = this.data;
      } else {
        try { targetProg = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { targetProg = null; }
        if (!targetProg || typeof targetProg !== 'object') targetProg = this.getDefaultData();
      }
      const meta = normalizeCompletedLessonsMeta(targetProg.completedLessons, targetProg.completedLessonsMeta);
      const prevTs = Number((meta[lid] && meta[lid].updatedAt) || 0);
      const nextTs = Math.max(Date.now(), prevTs + 1);
      meta[lid] = { done: nextDone, updatedAt: nextTs };

      const prevOrder = Array.isArray(targetProg.completedLessons) ? targetProg.completedLessons : [];
      const nextList = [];
      const seen = new Set();
      prevOrder.forEach(id => {
        if (id && !seen.has(id) && meta[id] && meta[id].done) {
          seen.add(id);
          nextList.push(id);
        }
      });
      if (nextDone && !seen.has(lid)) {
        seen.add(lid);
        nextList.push(lid);
      }
      Object.keys(meta).forEach(id => {
        if (id && !seen.has(id) && meta[id] && meta[id].done) {
          seen.add(id);
          nextList.push(id);
        }
      });

      targetProg.completedLessons = nextList;
      targetProg.completedLessonsMeta = meta;
      try { localStorage.setItem(key, JSON.stringify(targetProg)); } catch (e) {}
      if (targetId === activeId) {
        this.data = targetProg;
        this.notify();
      }
      this.broadcastProgressChange(targetId);
      this.syncCompletedLessonsToCloud(targetId);
      return nextDone;
    }

    toggleLessonCompleted(lessonId, explicitStudentId) {
      if (!lessonId) return false;
      const nextDone = !this.isLessonCompleted(lessonId, explicitStudentId);
      return this.setLessonCompleted(lessonId, nextDone, explicitStudentId);
    }

    getCompletedLessonsCount() {
      return (this.data.completedLessons || []).length;
    }

    // --- Stages Unlocking ---
    isStageUnlocked(stageNum) {
      if (this.data.allUnlocked) return true;
      return (this.data.unlockedStages || [1]).includes(Number(stageNum));
    }

    toggleStageUnlocked(stageNum) {
      const num = Number(stageNum);
      const list = this.data.unlockedStages || [1];
      const idx = list.indexOf(num);
      if (idx >= 0) {
        if (list.length > 1) list.splice(idx, 1);
      } else {
        list.push(num);
      }
      this.data.unlockedStages = list;
      this.save();
      return this.isStageUnlocked(stageNum);
    }

    setAllUnlocked(bool) {
      this.data.allUnlocked = !!bool;
      this.save();
    }

    isAllUnlocked() {
      return !!this.data.allUnlocked;
    }

    // --- Points ---
    getPoints() {
      return this.data.points || 0;
    }

    addPoints(pt) {
      this.data.points = (this.data.points || 0) + Number(pt);
      this.save();
    }
  }

  window.UserProgress = new ProgressManager();

  // =========================================================================
  // 🔖 全画面共通：ネイビー帯・コンパクト保存カード（絵文字なし・線アイコン・3色連動）
  //    振り分け順：「あとで復習」（黄）→「覚えた」（水色）→「先生に聞く」（G2黄緑）
  //    ※「先生に聞く」選択時のみ質問メモ欄が自動展開
  // =========================================================================
  (function initMylistSaveUI() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;

    function escHtml(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function lineIco(name, size) {
      const sz = size || 14;
      const a = `width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"`;
      const p = {
        rotate: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
        check: '<polyline points="20 6 9 17 4 12"/>',
        help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
        folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
        plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
        x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'
      };
      return `<svg ${a}>${p[name] || ''}</svg>`;
    }

    function ensureStyles() {
      if (document.getElementById('haku-save-card-styles')) return;
      const st = document.createElement('style');
      st.id = 'haku-save-card-styles';
      st.textContent = `
        #haku-save-card-overlay {
          position: fixed; inset: 0; z-index: 99990;
          background: rgba(15, 23, 42, 0.42);
          display: none; align-items: center; justify-content: center;
          padding: 16px; box-sizing: border-box;
          font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif;
        }
        #haku-save-card-overlay.open { display: flex; }
        .hsc-box {
          width: 100%; max-width: 430px; background: #FFFFFF;
          border: 1px solid #E2E8F0; border-radius: 18px;
          overflow: hidden; box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25);
          animation: hscFadeIn 0.16s ease-out;
        }
        @keyframes hscFadeIn { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }
        .hsc-header {
          background: #1E4976; color: #FFFFFF; padding: 16px 20px;
          display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
        }
        .hsc-sub { font-size: 12px; font-weight: 600; color: rgba(255,255,255,0.78); }
        .hsc-word { font-size: 18px; font-weight: 800; margin-top: 2px; line-height: 1.3; word-break: break-word; }
        .hsc-mean { font-size: 12px; color: rgba(255,255,255,0.85); margin-top: 3px; line-height: 1.4; }
        .hsc-close {
          background: transparent; border: none; color: rgba(255,255,255,0.8);
          padding: 4px; border-radius: 8px; cursor: pointer; display: inline-flex;
        }
        .hsc-close:hover { color: #FFFFFF; background: rgba(255,255,255,0.12); }
        .hsc-body { padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 15px; }
        .hsc-lbl { font-size: 12px; font-weight: 700; color: #64748B; margin-bottom: 6px; display: flex; align-items: center; gap: 5px; }
        .hsc-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
        .hsc-st-btn {
          display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px;
          padding: 10px 6px; border-radius: 12px; font-size: 12px; font-weight: 700;
          cursor: pointer; transition: all 0.14s ease;
          background: #FFFFFF; border: 1.25px solid #E2E8F0; color: #64748B;
        }
        .hsc-st-btn:hover { background: #F8FAFC; }
        .hsc-st-btn.active-review { background: #FFFDF2; border-color: #E7DDA8; color: #7C6A2A; }
        .hsc-st-btn.active-known  { background: #EDF7F9; border-color: #8ECDD9; color: #0F6B7D; }
        .hsc-st-btn.active-ask    { background: #F2FAF2; border-color: #B9DFBD; color: #3A7342; }
        .hsc-memo-wrap { display: none; animation: hscFadeIn 0.15s ease-out; }
        .hsc-memo-wrap.show { display: block; }
        .hsc-input {
          width: 100%; box-sizing: border-box; padding: 9px 12px; border-radius: 12px;
          border: 1.25px solid #E2E8F0; background: #F8FAFC; color: #0F172A;
          font-size: 12.5px; outline: none; transition: border-color 0.14s;
        }
        .hsc-input:focus { border-color: #1E4976; background: #FFFFFF; }
        .hsc-folder-row { display: flex; align-items: center; gap: 8px; }
        .hsc-select-wrap {
          flex: 1; display: flex; align-items: center; gap: 8px;
          padding: 8px 12px; border-radius: 12px; background: #F8FAFC;
          border: 1.25px solid #E2E8F0; color: #64748B;
        }
        .hsc-select {
          flex: 1; background: transparent; border: none; outline: none;
          font-size: 12.5px; font-weight: 700; color: #0F172A; cursor: pointer;
        }
        .hsc-plus-btn {
          width: 38px; height: 38px; border-radius: 12px; background: #FFFFFF;
          border: 1.25px solid #E2E8F0; color: #475569; cursor: pointer;
          display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .hsc-plus-btn:hover { background: #F8FAFC; border-color: #1E4976; color: #1E4976; }
        .hsc-new-folder-row { display: none; gap: 6px; margin-top: 8px; }
        .hsc-new-folder-row.show { display: flex; }
        .hsc-footer {
          display: flex; justify-content: flex-end; gap: 8px;
          padding-top: 12px; border-top: 1px solid #F1F5F9;
        }
        .hsc-btn-cancel {
          padding: 9px 14px; border-radius: 12px; border: none; background: transparent;
          color: #64748B; font-size: 12.5px; font-weight: 700; cursor: pointer;
        }
        .hsc-btn-cancel:hover { background: #F8FAFC; color: #0F172A; }
        .hsc-btn-save {
          padding: 9px 20px; border-radius: 12px; border: none; background: #1E4976;
          color: #FFFFFF; font-size: 12.5px; font-weight: 700; cursor: pointer;
        }
        .hsc-btn-save:hover { background: #163A5F; }
        .hsc-saved-badge {
          display: none; align-items: center; gap: 4px;
          margin-top: 6px; padding: 2px 8px; border-radius: 999px;
          background: rgba(16, 185, 129, 0.22); border: 1px solid rgba(110, 231, 183, 0.55);
          color: #D1FAE5; font-size: 11px; font-weight: 800; width: fit-content;
        }
        .hsc-saved-badge.is-show { display: inline-flex; }
        #haku-save-card-toast {
          position: fixed; top: 40%; left: 50%; transform: translate(-50%, calc(-50% - 8px));
          z-index: 2147483000;
          background: #EFF7F3; color: #23493C; border: 1.5px solid #9FC4B5;
          padding: 11px 18px; border-radius: 999px;
          font-size: 13px; font-weight: 800; line-height: 1.45;
          box-shadow: 0 10px 26px rgba(38, 77, 63, 0.16);
          display: none; align-items: center; gap: 8px;
          max-width: min(560px, calc(100vw - 24px)); width: max-content;
          box-sizing: border-box; text-align: center; pointer-events: none;
          opacity: 0; transition: opacity 0.2s ease, transform 0.2s ease;
          font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif;
        }
        #haku-save-card-toast.is-show {
          display: inline-flex; opacity: 1; transform: translate(-50%, -50%);
        }
        #haku-save-card-toast.is-info {
          background: #EFF7F3; color: #23493C; border-color: #9FC4B5;
          box-shadow: 0 10px 26px rgba(38, 77, 63, 0.16);
        }
        #haku-save-card-toast.is-error {
          background: #FDF3F6; color: #6F2F42; border-color: #E0B2BF;
          box-shadow: 0 10px 26px rgba(111, 47, 66, 0.14);
        }
        .hsc-toast-ico {
          flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
          width: 20px; height: 20px; border-radius: 999px;
          background: #568875; color: #FFFFFF;
        }
        #haku-save-card-toast.is-info .hsc-toast-ico {
          background: #568875; color: #FFFFFF;
        }
        #haku-save-card-toast.is-error .hsc-toast-ico {
          background: #B86B80; color: #FFFFFF;
        }
        .hsc-toast-text { word-break: break-word; }
      `;
      document.head.appendChild(st);
    }

    let currentItem = null;
    let currentOpts = null;
    let selectedMode = 'review'; // 'review' | 'known' | 'ask'

    function inferToastVariant(msg, explicitVariant) {
      if (explicitVariant === 'success' || explicitVariant === 'info' || explicitVariant === 'error') {
        return explicitVariant;
      }
      const s = String(msg || '');
      if (/[⚠️❌]|エラー|失敗|見つかりません|確認してください|入力してください|書いてから/.test(s)) return 'error';
      return 'success';
    }

    function showSaveToast(msg, variant, durationMs) {
      if (typeof document === 'undefined' || !document.body) return;
      ensureStyles();
      const otherTm = document.getElementById('tm-live-toast');
      if (otherTm) { otherTm.classList.remove('is-visible'); otherTm.style.opacity = '0'; }
      const otherHub = document.getElementById('hub-toast-banner');
      if (otherHub) { otherHub.style.opacity = '0'; }
      const v = inferToastVariant(msg, variant);
      let t = document.getElementById('haku-save-card-toast');
      if (!t) {
        t = document.createElement('div');
        t.id = 'haku-save-card-toast';
        t.setAttribute('role', 'status');
        t.setAttribute('aria-live', 'polite');
        document.body.appendChild(t);
      }
      const cleanText = String(msg || '').replace(/^\s*(?:⚠️|❌|✅|💾|📤|✨|🎓|👤|☁️|🔓|🔒)\s*/u, '');
      const icoSvg = v === 'error'
        ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="7" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
        : '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
      t.classList.remove('is-success', 'is-info', 'is-error', 'is-show');
      t.classList.add(`is-${v}`);
      t.setAttribute('data-variant', v);
      t.innerHTML = `<span class="hsc-toast-ico" aria-hidden="true">${icoSvg}</span><span class="hsc-toast-text">${escHtml(cleanText)}</span>`;
      t.style.display = 'inline-flex';
      // 強制リフローなしで即座に表示クラス付与（テスト・実機とも確実に即時可視化）
      t.classList.add('is-show');
      clearTimeout(window._hscToastTimer);
      const ms = Number(durationMs) > 0 ? Number(durationMs) : (v === 'error' ? 5000 : 3400);
      window._hscToastTimer = setTimeout(() => {
        t.classList.remove('is-show');
        t.style.display = 'none';
      }, ms);
    }

    function ensureOverlay() {
      ensureStyles();
      let ov = document.getElementById('haku-save-card-overlay');
      if (ov) return ov;
      ov = document.createElement('div');
      ov.id = 'haku-save-card-overlay';
      ov.innerHTML = `
        <div class="hsc-box" role="dialog" aria-modal="true" aria-label="マイリストに保存">
          <div class="hsc-header">
            <div style="min-width:0;">
              <div class="hsc-sub" id="hsc-subtitle">マイリストに保存</div>
              <div class="hsc-word" id="hsc-word"></div>
              <div class="hsc-mean" id="hsc-meaning"></div>
              <div class="hsc-saved-badge" id="hsc-saved-badge">✓ マイリストに保存済み</div>
            </div>
            <button type="button" class="hsc-close" id="hsc-close-btn" aria-label="閉じる">${lineIco('x', 16)}</button>
          </div>
          <div class="hsc-body">
            <div>
              <div class="hsc-lbl">振り分け</div>
              <div class="hsc-grid">
                <button type="button" class="hsc-st-btn" id="hsc-btn-review" data-mode="review">${lineIco('rotate', 15)}<span>あとで復習</span></button>
                <button type="button" class="hsc-st-btn" id="hsc-btn-known" data-mode="known">${lineIco('check', 15)}<span>覚えた</span></button>
                <button type="button" class="hsc-st-btn" id="hsc-btn-ask" data-mode="ask">${lineIco('help', 15)}<span>先生に聞く</span></button>
              </div>
            </div>
            <div class="hsc-memo-wrap" id="hsc-memo-wrap">
              <div class="hsc-lbl">${lineIco('help', 13)}<span>先生への質問メモ（任意）</span></div>
              <input type="text" class="hsc-input" id="hsc-memo-input" placeholder="例：似た表現との違いや自然な使い方を聞きたい" />
            </div>
            <div>
              <div class="hsc-lbl">保存先フォルダ</div>
              <div class="hsc-folder-row">
                <div class="hsc-select-wrap">
                  ${lineIco('folder', 14)}
                  <select class="hsc-select" id="hsc-folder-select"></select>
                </div>
                <button type="button" class="hsc-plus-btn" id="hsc-new-folder-toggle" title="新しいフォルダを作成">${lineIco('plus', 15)}</button>
              </div>
              <div class="hsc-new-folder-row" id="hsc-new-folder-row">
                <input type="text" class="hsc-input" id="hsc-new-folder-input" placeholder="新しいフォルダ名を入力..." />
                <button type="button" class="hsc-btn-save" id="hsc-new-folder-create" style="padding:8px 12px; white-space:nowrap;">作成</button>
              </div>
            </div>
            <div class="hsc-footer">
              <button type="button" class="hsc-btn-cancel" id="hsc-cancel-btn">閉じる</button>
              <button type="button" class="hsc-btn-save" id="hsc-submit-btn">保存する</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(ov);

      ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
      ov.querySelector('#hsc-close-btn').addEventListener('click', close);
      ov.querySelector('#hsc-cancel-btn').addEventListener('click', close);
      ['review', 'known', 'ask'].forEach(m => {
        ov.querySelector(`#hsc-btn-${m}`).addEventListener('click', () => setMode(m));
      });
      ov.querySelector('#hsc-new-folder-toggle').addEventListener('click', () => {
        const row = ov.querySelector('#hsc-new-folder-row');
        row.classList.toggle('show');
        if (row.classList.contains('show')) ov.querySelector('#hsc-new-folder-input').focus();
      });
      ov.querySelector('#hsc-new-folder-create').addEventListener('click', () => {
        const inp = ov.querySelector('#hsc-new-folder-input');
        const created = window.UserProgress.createMylistFolder(inp.value);
        if (created) {
          inp.value = '';
          ov.querySelector('#hsc-new-folder-row').classList.remove('show');
          populateFolders(created.id);
        }
      });
      ov.querySelector('#hsc-submit-btn').addEventListener('click', commit);
      return ov;
    }

    function setMode(mode) {
      selectedMode = mode;
      const ov = document.getElementById('haku-save-card-overlay');
      if (!ov) return;
      ['review', 'known', 'ask'].forEach(m => {
        const btn = ov.querySelector(`#hsc-btn-${m}`);
        btn.classList.remove('active-review', 'active-known', 'active-ask');
        if (m === mode) btn.classList.add(`active-${m}`);
      });
      const memoWrap = ov.querySelector('#hsc-memo-wrap');
      memoWrap.classList.toggle('show', mode === 'ask');
      if (mode === 'ask') {
        setTimeout(() => {
          const mi = ov.querySelector('#hsc-memo-input');
          if (mi) mi.focus();
        }, 40);
      }
    }

    function populateFolders(selectedId) {
      const sel = document.getElementById('hsc-folder-select');
      if (!sel || !window.UserProgress) return;
      const folders = window.UserProgress.getMylistFolders();
      sel.innerHTML = folders.map(f =>
        `<option value="${escHtml(f.id)}" ${f.id === selectedId ? 'selected' : ''}>${escHtml(f.name)}</option>`
      ).join('');
    }

    function close() {
      const ov = document.getElementById('haku-save-card-overlay');
      if (ov) ov.classList.remove('open');
    }

    function commit() {
      if (!currentItem || !window.UserProgress) return;
      const sel = document.getElementById('hsc-folder-select');
      const memoEl = document.getElementById('hsc-memo-input');
      const folderId = sel ? sel.value : CLASS_FOLDER_ID;
      const memoText = memoEl ? memoEl.value.trim() : '';

      const payload = {
        ...currentItem,
        folderId,
        status: selectedMode === 'known' ? 'known' : 'review',
        askTeacher: selectedMode === 'ask',
        askMemo: selectedMode === 'ask' ? memoText : (currentItem.askMemo || '')
      };
      window.UserProgress.addSavedVocab(payload, { silent: true });
      window.UserProgress.updateMylistItemMeta(payload.word || payload.id, {
        status: payload.status,
        askTeacher: payload.askTeacher,
        askMemo: payload.askMemo,
        folderId: folderId,
        ...(typeof payload.isWrong === 'boolean' ? { isWrong: payload.isWrong } : {}),
        ...(payload.subType ? { subType: payload.subType } : {})
      });
      close();
      if (currentOpts && typeof currentOpts.onSaved === 'function') {
        try { currentOpts.onSaved(payload); } catch (e) {}
      }
    }

    function open(vocabItem, opts) {
      if (!vocabItem || !window.UserProgress) return false;
      const ov = ensureOverlay();
      const studentId = window.UserProgress.getCurrentStudentId();
      currentItem = window.UserProgress.enrichVocabFromPageOrPool(studentId, vocabItem);
      currentOpts = opts || {};

      const existing = window.UserProgress.getUnifiedMylist().find(
        it => normalizeWordKey(it.word) === normalizeWordKey(currentItem.word)
      );

      const subText = (currentOpts.subtitle)
        || (currentItem.level ? `${currentItem.level} を保存` : 'マイリストに保存');
      ov.querySelector('#hsc-subtitle').textContent = subText;
      ov.querySelector('#hsc-word').textContent = currentItem.word || '';
      ov.querySelector('#hsc-meaning').textContent = currentItem.meaning || '';
      const savedBadge = ov.querySelector('#hsc-saved-badge');
      if (savedBadge) savedBadge.classList.toggle('is-show', !!existing);
      ov.querySelector('#hsc-new-folder-row').classList.remove('show');

      const initialFolder = (currentItem.folderId) || (existing && existing.folderId) || CLASS_FOLDER_ID;
      populateFolders(initialFolder);

      const initialMemo = (typeof currentItem.askMemo === 'string' && currentItem.askMemo)
        ? currentItem.askMemo
        : ((existing && existing.askMemo) || '');
      ov.querySelector('#hsc-memo-input').value = initialMemo;

      const initialMode = currentItem.askTeacher || (existing && existing.askTeacher)
        ? 'ask'
        : ((currentItem.status === 'known' || (existing && existing.status === 'known')) ? 'known' : 'review');
      setMode(initialMode);

      ov.classList.add('open');
      return true;
    }

    window.MylistSaveUI = { open, close, showToast: showSaveToast };
    if (window.UserProgress) {
      window.UserProgress.showSaveToast = showSaveToast;
    }
    if (typeof window.showToast !== 'function') {
      window.showToast = function(msg, durationMs) {
        showSaveToast(msg, null, durationMs);
      };
    }
  })();
})();
