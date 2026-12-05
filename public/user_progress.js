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

  // js/app.js と100%同一の生徒別初期授業単語レンジ
  const STUDENT_DOC_RANGES = {
    '0012': [1, 289],      // みどりさん
    '0011': [290, 498],    // Keyvinさん
    '0013': [499, 538],    // ななさん
    '0014': [539, 639],    // Danielさん
    '0015': [640, 873],    // Stephenさん
    '0016': [874, 1144],   // ジウンさん
    '0017': [1145, 1213],  // ハンウさん
    '0018': [1214, 1232],  // Justinさん
    '0019': [1233, 1314],  // ミンギさん
    '0020': [1315, 1397],  // Colinさん (83語)
    '0021': [1398, 1598],  // ともやさん
    '0022': [1599, 1602]   // 生徒22
  };

  const MASTER_PASSCODES = {
    'haku': 'ppooiillkk',
    'admin': 'ppooiillkk',
    '0001': '1122', '0002': '2233', '0003': '3344', '0004': '4455',
    '0005': '5566', '0006': '6677', '0007': '7788', '0008': '8899',
    '0009': '9900', '0010': '1133', '0011': '2244', '0012': '3355',
    '0013': '4466', '0014': '5577', '0015': '6688', '0016': '7799',
    '0017': '8800', '0018': '1155', '0019': '2266', '0020': '3377',
    '0021': '4488', '0022': '5599', '0023': '6600', '0024': '7788',
    '0025': '8899', '0026': '9900', '0027': '1122', '0028': '2233'
  };

  let fbApp = null;
  let fbDb = null;
  let fbAuth = null;
  let isFirebaseReady = false;
  let restTokenCache = {}; // studentId -> { token, expiresAt }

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

  class ProgressManager {
    constructor() {
      this.listeners = [];
      this._syncChannel = null;
      this._isHandlingExternal = false;
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          this._syncChannel = new BroadcastChannel('haku_mylist_sync');
          this._syncChannel.onmessage = (ev) => {
            if (ev && ev.data && ev.data.type === 'mylist_updated') {
              this.onExternalStorageUpdate(false);
            }
          };
        }
      } catch (e) {}

      this.init();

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
      }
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
      if (!studentId || studentId === 'guest') return '';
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
      if (!studentId || studentId === 'guest') return false;
      initFirebase();
      const passcode = this.getStudentPasscode(studentId);
      if (!passcode) return false;

      if (window.AppAuth && typeof window.AppAuth.ensureCloudAuth === 'function' && fbAuth) {
        const expectedEmail = `${studentId}@haku.local`.toLowerCase();
        const curEmail = (fbAuth.currentUser && fbAuth.currentUser.email) ? fbAuth.currentUser.email.toLowerCase() : '';
        if (curEmail === expectedEmail) return true;
        try {
          return await window.AppAuth.ensureCloudAuth(studentId, passcode);
        } catch (e) {
          return false;
        }
      }
      return false;
    }

    async getRestIdToken(studentId) {
      if (!studentId || studentId === 'guest') return null;
      const cached = restTokenCache[studentId];
      if (cached && cached.token && cached.expiresAt > Date.now()) {
        return cached.token;
      }
      const passcode = this.getStudentPasscode(studentId);
      if (!passcode || typeof fetch !== 'function') return null;

      const candidatePasses = [passcode];
      if (MASTER_PASSCODES[studentId] && !candidatePasses.includes(MASTER_PASSCODES[studentId])) {
        candidatePasses.push(MASTER_PASSCODES[studentId]);
      }
      if (studentId === 'haku' || studentId === 'admin') {
        ['ppooiillkk', 'ppooii0099'].forEach(p => { if (!candidatePasses.includes(p)) candidatePasses.push(p); });
      }

      const authUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`;
      for (const p of candidatePasses) {
        try {
          const resp = await fetch(authUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: `${studentId}@haku.local`,
              password: `haku_${p}_sec`,
              returnSecureToken: true
            })
          });
          if (resp.ok) {
            const json = await resp.json();
            if (json && json.idToken) {
              restTokenCache[studentId] = {
                token: json.idToken,
                expiresAt: Date.now() + 45 * 60 * 1000
              };
              return json.idToken;
            }
          }
        } catch (e) {}
      }
      return null;
    }

    // js/app.js の loadMylistForCurrentStudent() と100%同じ生徒別初期授業単語保証ロジック
    ensureStudentBaselineMylist(studentId) {
      if (!studentId || studentId === 'guest') return;
      const fcKey = `haku_mylist_${studentId}`;
      const mapKey = `haku_mylist_card_map_${studentId}`;
      const foldersKey = `haku_mylist_folders_${studentId}`;

      let fcList = [];
      try { fcList = JSON.parse(localStorage.getItem(fcKey) || '[]'); } catch (e) { fcList = []; }
      if (!Array.isArray(fcList)) fcList = [];
      const fcSet = new Set(fcList.filter(x => typeof x === 'string' && x));

      let folderMap = {};
      try { folderMap = JSON.parse(localStorage.getItem(mapKey) || '{}'); } catch (e) { folderMap = {}; }
      if (!folderMap || typeof folderMap !== 'object' || Array.isArray(folderMap)) folderMap = {};

      let needsSave = false;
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

      const key = this.getStorageKey();
      const raw = localStorage.getItem(key);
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
      if (this.data.allUnlocked === undefined) this.data.allUnlocked = true;
      this.notify();
    }

    getDefaultData() {
      return {
        completedLessons: [],
        unlockedStages: [1, 2, 3],
        allUnlocked: true,
        savedVocab: [],
        points: 0
      };
    }

    save() {
      const key = this.getStorageKey();
      localStorage.setItem(key, JSON.stringify(this.data));
      this.notify();
      this.syncToCloud();
    }

    // クラウドから取得したスナップショットデータをローカルストレージへ安全マージ（非破壊＆削除済みID尊重）
    applyCloudStudentData(studentId, cloudData) {
      if (!studentId || studentId === 'guest' || !cloudData) return false;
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

      // 1. customCards の同期（重複ID・重複単語を完全排除）
      if (Array.isArray(cloudData.customCards)) {
        const ccKey = `haku_custom_cards_${studentId}`;
        let localCc = [];
        try { localCc = JSON.parse(localStorage.getItem(ccKey) || '[]'); } catch (e) { localCc = []; }
        const beforeCount = Array.isArray(localCc) ? localCc.length : 0;
        const beforeIdsSig = (Array.isArray(localCc) ? localCc.map(c => c && c.id).join('|') : '');

        const combinedCc = dedupeCustomCardsArray([
          ...(Array.isArray(localCc) ? localCc : []),
          ...cloudData.customCards
        ]).filter(c => !removedSet.has(c.id) && !removedSet.has(normalizeWordKey(c.word)));

        const afterIdsSig = combinedCc.map(c => c.id).join('|');
        if (combinedCc.length !== beforeCount || afterIdsSig !== beforeIdsSig) {
          localStorage.setItem(ccKey, JSON.stringify(combinedCc));
          modified = true;
        }

        // haku_all_custom_cards にも反映（index.html 側で即解決できるよう同期）
        try {
          const allCc = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]');
          const mergedAll = dedupeCustomCardsArray([...(Array.isArray(allCc) ? allCc : []), ...combinedCc]);
          localStorage.setItem('haku_all_custom_cards', JSON.stringify(mergedAll));
        } catch (e) {}
      }

      // 2. フラッシュカードの mylist（ID配列）の同期
      if (Array.isArray(cloudData.mylist)) {
        const fcKey = `haku_mylist_${studentId}`;
        let localFcMylist = [];
        try { localFcMylist = JSON.parse(localStorage.getItem(fcKey) || '[]'); } catch (e) { localFcMylist = []; }
        const beforeSet = new Set((Array.isArray(localFcMylist) ? localFcMylist : []).filter(id => id && !removedSet.has(id)));
        const beforeSize = beforeSet.size;

        cloudData.mylist.forEach(id => {
          if (id && typeof id === 'string' && !removedSet.has(id)) {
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
        if (Object.keys(nextMap).length !== Object.keys(localMap || {}).length) {
          localStorage.setItem(mapKey, JSON.stringify(nextMap));
          modified = true;
        }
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

      // 4. savedVocab の同期
      if (Array.isArray(cloudData.savedVocab)) {
        const existingSaved = (this.data.savedVocab || []).filter(
          v => v && v.word && !removedSet.has(normalizeWordKey(v.word)) && !removedSet.has(v.id)
        );
        const localMap = new Map(existingSaved.map(v => [normalizeWordKey(v.word), v]));
        let svChanged = existingSaved.length !== (this.data.savedVocab || []).length;

        cloudData.savedVocab.forEach(v => {
          if (!v || !v.word) return;
          const wKey = normalizeWordKey(v.word);
          if (!wKey || removedSet.has(wKey) || (v.id && removedSet.has(v.id))) return;
          if (!localMap.has(wKey)) {
            localMap.set(wKey, v);
            svChanged = true;
          }
        });
        if (svChanged) {
          this.data.savedVocab = Array.from(localMap.values());
          modified = true;
        }
      }

      // 5. completedLessons の同期
      if (Array.isArray(cloudData.completedLessons) && cloudData.completedLessons.length > 0) {
        const curSet = new Set(this.data.completedLessons || []);
        let clChanged = false;
        cloudData.completedLessons.forEach(l => {
          if (l && !curSet.has(l)) {
            curSet.add(l);
            clChanged = true;
          }
        });
        if (clChanged) {
          this.data.completedLessons = Array.from(curSet);
          modified = true;
        }
      }

      // 6. 生徒別の宿題・日記・授業復習ノートの非破壊マージ同期（他生徒混入ゼロ・完了/添削ステータス優先保持）
      if (this.applyLessonHubCloudFields(studentId, cloudData)) {
        modified = true;
      }

      this.ensureStudentBaselineMylist(studentId);

      if (modified) {
        const key = this.getStorageKey();
        localStorage.setItem(key, JSON.stringify(this.data));
        this.notify();
      }
      return modified;
    }

    // ==========================================
    // 🌐 Firebase Cloud Firestore 双方向同期 (SDK + REST フォールバック完備)
    // ==========================================
    async syncFromCloud() {
      if (isE2ESandbox()) return;
      const studentId = this.getCurrentStudentId();
      if (!studentId || studentId === 'guest') return;

      initFirebase();
      if (isFirebaseReady && fbDb) {
        try {
          await this.ensureAuthenticatedForStudent(studentId);
          const docRef = fbDb.collection('students').doc(studentId);
          const snap = await docRef.get();
          if (snap.exists) {
            this.applyCloudStudentData(studentId, snap.data());
          }
          return;
        } catch (err) {
          console.warn('Cloud sync pull SDK notice, trying REST fallback:', err.message);
        }
      }

      // REST API フォールバック（Firebase SDK 未読込ページや権限切替時でも確実にPULL）
      try {
        const token = await this.getRestIdToken(studentId);
        if (!token) return;
        const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(studentId)}`;
        const resp = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
        if (resp.ok) {
          const doc = await resp.json();
          const cloudData = fromFirestoreDoc(doc);
          if (cloudData) {
            this.applyCloudStudentData(studentId, cloudData);
          }
        }
      } catch (e) {
        console.warn('Cloud sync pull REST notice:', e);
      }
    }

    async setupRealtimeListener() {
      if (isE2ESandbox()) return;
      initFirebase();
      if (!isFirebaseReady || !fbDb) return;
      const studentId = this.getCurrentStudentId();
      if (!studentId || studentId === 'guest') {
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
        const docRef = fbDb.collection('students').doc(studentId);
        this.currentSubscribedStudentId = studentId;
        this.unsubscribeRealtime = docRef.onSnapshot((snap) => {
          if (!snap || !snap.exists) return;
          this.applyCloudStudentData(studentId, snap.data());
        }, (err) => {
          console.warn('Realtime listener notice:', err.message);
        });
      } catch (err) {
        console.warn('setupRealtimeListener note:', err);
      }
    }

    async syncToCloud(explicitStudentId) {
      if (isE2ESandbox()) return;
      const activeId = this.getCurrentStudentId();
      const studentId = explicitStudentId || activeId;
      if (!studentId || studentId === 'guest') return;

      this.ensureStudentBaselineMylist(studentId);

      let removedIds = [];
      try { removedIds = JSON.parse(localStorage.getItem(`haku_removed_ids_${studentId}`) || '[]'); } catch (e) { removedIds = []; }
      const removedSet = new Set(Array.isArray(removedIds) ? removedIds : []);

      let fcMylist = [];
      try { fcMylist = JSON.parse(localStorage.getItem(`haku_mylist_${studentId}`) || '[]'); } catch (e) { fcMylist = []; }
      fcMylist = Array.from(new Set((Array.isArray(fcMylist) ? fcMylist : []).filter(id => id && !removedSet.has(id))));

      let customCards = [];
      try { customCards = JSON.parse(localStorage.getItem(`haku_custom_cards_${studentId}`) || '[]'); } catch (e) { customCards = []; }
      customCards = dedupeCustomCardsArray(customCards).filter(c => !removedSet.has(c.id) && !removedSet.has(normalizeWordKey(c.word)));

      let folderMap = {};
      try { folderMap = JSON.parse(localStorage.getItem(`haku_mylist_card_map_${studentId}`) || '{}'); } catch (e) { folderMap = {}; }

      let targetProg = this.data;
      if (studentId !== activeId) {
        try {
          targetProg = JSON.parse(localStorage.getItem(`jlpt_progress_${studentId}`) || '{}') || {};
        } catch (e) { targetProg = {}; }
      }
      const cleanSavedVocab = (targetProg.savedVocab || []).filter(
        v => v && v.word && !removedSet.has(normalizeWordKey(v.word)) && !removedSet.has(v.id)
      );

      // 先生が別生徒向けに代理保存した場合は現在の先生Authセッションを壊さないようREST経路を優先使用
      initFirebase();
      if (isFirebaseReady && fbDb && studentId === activeId) {
        try {
          await this.ensureAuthenticatedForStudent(studentId);
          const docRef = fbDb.collection('students').doc(studentId);

          // 既存クラウドの mylist・customCards を消さないよう非破壊マージしてから保存
          try {
            const snap = await docRef.get();
            if (snap.exists) {
              const cd = snap.data() || {};
              if (Array.isArray(cd.mylist)) {
                const mSet = new Set(fcMylist);
                cd.mylist.forEach(id => { if (id && !removedSet.has(id)) mSet.add(id); });
                fcMylist = Array.from(mSet);
                localStorage.setItem(`haku_mylist_${studentId}`, JSON.stringify(fcMylist));
              }
              if (Array.isArray(cd.customCards)) {
                customCards = dedupeCustomCardsArray([...customCards, ...cd.customCards])
                  .filter(c => !removedSet.has(c.id) && !removedSet.has(normalizeWordKey(c.word)));
                localStorage.setItem(`haku_custom_cards_${studentId}`, JSON.stringify(customCards));
              }
              if (cd.cardFolderMap && typeof cd.cardFolderMap === 'object') {
                folderMap = { ...cd.cardFolderMap, ...folderMap };
                localStorage.setItem(`haku_mylist_card_map_${studentId}`, JSON.stringify(folderMap));
              }
            }
          } catch (e) {}

          await docRef.set({
            savedVocab: cleanSavedVocab,
            mylist: fcMylist,
            customCards: customCards,
            cardFolderMap: folderMap,
            removedIds: Array.from(removedSet),
            completedLessons: this.data.completedLessons || [],
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
          return;
        } catch (err) {
          console.warn('Cloud sync push SDK notice, trying REST fallback:', err.message);
        }
      }

      // REST API フォールバック（テキスト単体ページ等 Firebase SDK が無い場合も確実にクラウドへ保存）
      try {
        const token = await this.getRestIdToken(studentId);
        if (!token) return;
        const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(studentId)}`;

        try {
          const getResp = await fetch(baseUrl, { headers: { 'Authorization': `Bearer ${token}` } });
          if (getResp.ok) {
            const existingDoc = fromFirestoreDoc(await getResp.json());
            if (existingDoc) {
              if (Array.isArray(existingDoc.mylist)) {
                const mSet = new Set(fcMylist);
                existingDoc.mylist.forEach(id => { if (id && !removedSet.has(id)) mSet.add(id); });
                fcMylist = Array.from(mSet);
                localStorage.setItem(`haku_mylist_${studentId}`, JSON.stringify(fcMylist));
              }
              if (Array.isArray(existingDoc.customCards)) {
                customCards = dedupeCustomCardsArray([...customCards, ...existingDoc.customCards])
                  .filter(c => !removedSet.has(c.id) && !removedSet.has(normalizeWordKey(c.word)));
                localStorage.setItem(`haku_custom_cards_${studentId}`, JSON.stringify(customCards));
              }
              if (existingDoc.cardFolderMap && typeof existingDoc.cardFolderMap === 'object') {
                folderMap = { ...existingDoc.cardFolderMap, ...folderMap };
                localStorage.setItem(`haku_mylist_card_map_${studentId}`, JSON.stringify(folderMap));
              }
            }
          }
        } catch (e) {}

        const payloadData = {
          savedVocab: cleanSavedVocab,
          mylist: fcMylist,
          customCards: customCards,
          cardFolderMap: folderMap,
          removedIds: Array.from(removedSet),
          completedLessons: this.data.completedLessons || []
        };
        const fields = {};
        Object.keys(payloadData).forEach(k => { fields[k] = toFirestoreValue(payloadData[k]); });
        const mask = Object.keys(payloadData).map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
        await fetch(`${baseUrl}?${mask}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ fields })
        });
      } catch (err) {
        console.warn('Cloud sync push REST notice:', err);
      }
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

    mergeStudentReviewArrays(studentId, localArr, cloudArr) {
      const isDemo = (String(studentId) === '0022');
      const filterValid = (arr) => (Array.isArray(arr) ? arr : []).filter(r => {
        if (!r || !r.id || r.isLegacyArchive) return false;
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
          const boards = (item.boards || []).length >= (prev.boards || []).length ? (item.boards || []) : (prev.boards || []);
          const vocab = (item.vocab || []).length >= (prev.vocab || []).length ? (item.vocab || []) : (prev.vocab || []);
          const grammar = (item.grammar || []).length >= (prev.grammar || []).length ? (item.grammar || []) : (prev.grammar || []);
          map.set(item.id, { ...prev, ...item, boards, vocab, grammar });
        }
      };
      loc.forEach(upsert);
      cld.forEach(upsert);
      return order.map(id => map.get(id));
    }

    applyLessonHubCloudFields(studentId, cloudData) {
      if (!studentId || studentId === 'guest' || studentId === 'haku' || studentId === 'admin' || !cloudData) return false;
      const sid = String(studentId);
      let hubChanged = false;

      if (Array.isArray(cloudData.lessonHomework)) {
        const hwKey = `haku_student_homework_${sid}`;
        let localHw = [];
        try { localHw = JSON.parse(localStorage.getItem(hwKey) || '[]'); } catch (e) { localHw = []; }
        const mergedHw = this.mergeStudentHomeworkArrays(sid, localHw, cloudData.lessonHomework);
        const nextJson = JSON.stringify(mergedHw);
        if (nextJson !== localStorage.getItem(hwKey)) {
          localStorage.setItem(hwKey, nextJson);
          hubChanged = true;
        }
      }

      if (Array.isArray(cloudData.lessonDiaries)) {
        const dyKey = `haku_student_diaries_${sid}`;
        let localDy = [];
        try { localDy = JSON.parse(localStorage.getItem(dyKey) || '[]'); } catch (e) { localDy = []; }
        const mergedDy = this.mergeStudentDiaryArrays(sid, localDy, cloudData.lessonDiaries);
        const nextJson = JSON.stringify(mergedDy);
        if (nextJson !== localStorage.getItem(dyKey)) {
          localStorage.setItem(dyKey, nextJson);
          hubChanged = true;
        }
      }

      if (Array.isArray(cloudData.lessonReviews)) {
        const rvKey = `haku_lesson_reviews_${sid}`;
        let localRv = [];
        try { localRv = JSON.parse(localStorage.getItem(rvKey) || '[]'); } catch (e) { localRv = []; }
        const mergedRv = this.mergeStudentReviewArrays(sid, localRv, cloudData.lessonReviews);
        const nextJson = JSON.stringify(mergedRv);
        if (nextJson !== localStorage.getItem(rvKey)) {
          localStorage.setItem(rvKey, nextJson);
          hubChanged = true;
        }
      }

      if (typeof cloudData.lessonHubVisibleToStudent === 'boolean') {
        const visKey = `haku_lesson_hub_visible_${sid}`;
        const valStr = cloudData.lessonHubVisibleToStudent ? 'true' : 'false';
        if (localStorage.getItem(visKey) !== valStr) {
          localStorage.setItem(visKey, valStr);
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

      if (hubChanged && typeof window !== 'undefined' && window.AppAuth && typeof window.AppAuth.updateAllHeaderUI === 'function') {
        window.AppAuth.updateAllHeaderUI();
      }
      return hubChanged;
    }

    async pullLessonHubForStudent(targetStudentId) {
      if (isE2ESandbox()) return false;
      const sid = String(targetStudentId || this.getCurrentStudentId() || '');
      if (!sid || sid === 'guest' || sid === 'haku' || sid === 'admin') return false;
      try {
        const token = await this.getRestIdToken(sid);
        if (!token) return false;
        const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(sid)}`;
        const resp = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
        if (!resp.ok) return false;
        const cloudData = fromFirestoreDoc(await resp.json());
        if (!cloudData) return false;
        return this.applyLessonHubCloudFields(sid, cloudData);
      } catch (e) {
        return false;
      }
    }

    async syncLessonHubForStudent(targetStudentId) {
      if (isE2ESandbox()) return false;
      const sid = String(targetStudentId || this.getCurrentStudentId() || '');
      if (!sid || sid === 'guest' || sid === 'haku' || sid === 'admin') return false;
      try {
        const token = await this.getRestIdToken(sid);
        if (!token) return false;
        const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(sid)}`;

        let localHw = [];
        let localDy = [];
        let localRv = [];
        try { localHw = JSON.parse(localStorage.getItem(`haku_student_homework_${sid}`) || '[]'); } catch (e) {}
        try { localDy = JSON.parse(localStorage.getItem(`haku_student_diaries_${sid}`) || '[]'); } catch (e) {}
        try { localRv = JSON.parse(localStorage.getItem(`haku_lesson_reviews_${sid}`) || '[]'); } catch (e) {}

        // クラウド上の相手側更新（生徒の完了・先生の添削）を消さないよう送信前に事前マージ
        try {
          const getResp = await fetch(baseUrl, { headers: { 'Authorization': `Bearer ${token}` } });
          if (getResp.ok) {
            const cd = fromFirestoreDoc(await getResp.json());
            if (cd) {
              localHw = this.mergeStudentHomeworkArrays(sid, localHw, cd.lessonHomework);
              localDy = this.mergeStudentDiaryArrays(sid, localDy, cd.lessonDiaries);
              localRv = this.mergeStudentReviewArrays(sid, localRv, cd.lessonReviews);
              localStorage.setItem(`haku_student_homework_${sid}`, JSON.stringify(localHw));
              localStorage.setItem(`haku_student_diaries_${sid}`, JSON.stringify(localDy));
              localStorage.setItem(`haku_lesson_reviews_${sid}`, JSON.stringify(localRv));
            }
          }
        } catch (e) {}

        const payloadData = {
          lessonHomework: localHw,
          lessonDiaries: localDy,
          lessonReviews: localRv,
          lessonHubVisibleToStudent: localStorage.getItem(`haku_lesson_hub_visible_${sid}`) === 'true',
          autoClassMylist: localStorage.getItem(`haku_auto_class_mylist_${sid}`) === 'true'
        };
        const fields = {};
        Object.keys(payloadData).forEach(k => { fields[k] = toFirestoreValue(payloadData[k]); });
        const mask = Object.keys(payloadData).map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
        const patchResp = await fetch(`${baseUrl}?${mask}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ fields })
        });
        return patchResp.ok;
      } catch (e) {
        return false;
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
    buildMasterVocabMaps(studentId) {
      let customCards = [];
      let allCustomCards = [];
      let archivedCustom = [];
      let storedVocabData = [];
      try { customCards = JSON.parse(localStorage.getItem(`haku_custom_cards_${studentId}`) || '[]'); } catch (e) {}
      try { allCustomCards = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]'); } catch (e) {}
      try { archivedCustom = JSON.parse(localStorage.getItem('haku_permanent_custom_archive') || '[]'); } catch (e) {}
      try { storedVocabData = JSON.parse(localStorage.getItem('haku_vocab_data') || '[]'); } catch (e) {}

      let jlptFlat = [];
      if (window.JLPT_VOCAB && typeof window.JLPT_VOCAB === 'object' && !Array.isArray(window.JLPT_VOCAB)) {
        ['N5', 'N4', 'N3', 'N2', 'N1'].forEach(lv => {
          if (Array.isArray(window.JLPT_VOCAB[lv])) {
            jlptFlat = jlptFlat.concat(window.JLPT_VOCAB[lv]);
          }
        });
      } else if (Array.isArray(window.JLPT_VOCAB_ALL)) {
        jlptFlat = window.JLPT_VOCAB_ALL;
      }

      const poolById = new Map();
      const poolByWord = new Map();

      const registerPoolItems = (arr) => {
        if (!Array.isArray(arr)) return;
        for (let i = 0; i < arr.length; i++) {
          const card = arr[i];
          if (!card) continue;
          if (card.id && !poolById.has(card.id)) {
            poolById.set(card.id, card);
          }
          const w = normalizeWordKey(card.word || card.w);
          if (w && !poolByWord.has(w)) {
            poolByWord.set(w, card);
          }
        }
      };

      // 優先度順 (js/app.js:getCardById() と100%同一): 授業単語DB(CLASS_VOCAB_DATA) -> 生徒専用カスタム -> 全体カスタム -> 基本単語DB -> JLPT語彙 -> スラング -> 辞書
      registerPoolItems(window.CLASS_VOCAB_DATA);
      registerPoolItems(customCards);
      registerPoolItems(allCustomCards);
      registerPoolItems(archivedCustom);
      registerPoolItems(window.INITIAL_VOCAB_DATA || window.INITIAL_VOCAB);
      registerPoolItems(storedVocabData);
      registerPoolItems(jlptFlat);
      registerPoolItems(window.MODERN_SLANG_DATA);
      registerPoolItems(window.DICT_DATA);

      return { poolById, poolByWord };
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
    // 🌟 全マイリスト統合取得 (js/app.js の getMylistCards() と100%同一件数・同一単語集合を保証)
    // ==========================================
    getUnifiedMylist() {
      const studentId = this.getCurrentStudentId();
      this.ensureStudentBaselineMylist(studentId);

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
        if (!id || removedSet.has(id)) return;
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
      try { customCards = JSON.parse(localStorage.getItem(`haku_custom_cards_${studentId}`) || '[]'); } catch (e) {}
      if (!Array.isArray(customCards)) customCards = [];

      (this.data.savedVocab || []).forEach(item => {
        if (!item || !item.word) return;
        const word = String(item.word).trim();
        const wKey = normalizeWordKey(word);
        if (!wKey || removedSet.has(wKey) || (item.id && removedSet.has(item.id))) return;

        if (!unifiedMap.has(wKey)) {
          const existingPoolCard = poolByWord.get(wKey);
          const resolvedId = (existingPoolCard && existingPoolCard.id) || item.cardId || item.id || `saved_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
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
        try { localStorage.setItem(fcKey, JSON.stringify(Array.from(fcSet))); } catch (e) {}
      }
      if (ccModified) {
        try { localStorage.setItem(`haku_custom_cards_${studentId}`, JSON.stringify(dedupeCustomCardsArray(customCards))); } catch (e) {}
      }

      const finalList = Array.from(unifiedMap.values());
      // 3. 過去に「意味・解説が見つかりませんでした。」や読み欠け(例: 吐息 (吐息) 吐息)で保存された項目を内蔵辞書・自動追加辞書から自動修復
      if (typeof window !== 'undefined' && window.SmartDictionary && typeof window.SmartDictionary.repairMylistItem === 'function') {
        for (let i = 0; i < finalList.length; i++) {
          finalList[i] = window.SmartDictionary.repairMylistItem(finalList[i]);
        }
      }
      return finalList;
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

    toggleSaveVocab(vocabItem) {
      const wordKey = normalizeWordKey(vocabItem.word || vocabItem.text || vocabItem.w || '');
      if (!wordKey) return false;

      const isSaved = this.isVocabSaved(wordKey);
      if (isSaved) {
        this.removeSavedVocab(wordKey);
        return false;
      } else {
        this.addSavedVocab(vocabItem);
        return true;
      }
    }

    addSavedVocab(vocabItem) {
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
        addedAt: new Date().toISOString()
      };

      // 1. フラッシュカードのマイリスト & カスタムカードへ先行登録（notify時点で getUnifiedMylist() が最新を返すよう保証）
      try {
        const fcKey = `haku_mylist_${studentId}`;
        const fcIds = new Set(JSON.parse(localStorage.getItem(fcKey) || '[]'));
        fcIds.add(newItem.id);
        localStorage.setItem(fcKey, JSON.stringify(Array.from(fcIds)));

        const mapKey = `haku_mylist_card_map_${studentId}`;
        const folderMap = JSON.parse(localStorage.getItem(mapKey) || '{}');
        if (!folderMap[newItem.id]) {
          folderMap[newItem.id] = CLASS_FOLDER_ID;
          localStorage.setItem(mapKey, JSON.stringify(folderMap));
        }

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
          const customCards = JSON.parse(localStorage.getItem(ccKey) || '[]');
          const existingIdx = (Array.isArray(customCards) ? customCards : []).findIndex(
            c => c && (c.id === newItem.id || normalizeWordKey(c.word) === wordKey)
          );
          if (existingIdx >= 0) customCards[existingIdx] = cardObj;
          else customCards.unshift(cardObj);
          localStorage.setItem(ccKey, JSON.stringify(dedupeCustomCardsArray(customCards)));

          const allCc = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]');
          const allIdx = (Array.isArray(allCc) ? allCc : []).findIndex(
            c => c && (c.id === newItem.id || normalizeWordKey(c.word) === wordKey)
          );
          if (allIdx >= 0) allCc[allIdx] = cardObj;
          else allCc.unshift(cardObj);
          localStorage.setItem('haku_all_custom_cards', JSON.stringify(dedupeCustomCardsArray(allCc)));
        }
      } catch (err) {
        console.warn('Sync to flashcard storage warning:', err);
      }

      // 2. ポータルの savedVocab に追加し保存＆クラウド同期＆全画面通知
      this.data.savedVocab = (this.data.savedVocab || []).filter(v => v && normalizeWordKey(v.word) !== wordKey);
      this.data.savedVocab.unshift(newItem);
      this.save();
      this.broadcastMylistChange(studentId, true);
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
        const customCards = JSON.parse(localStorage.getItem(ccKey) || '[]');
        if (Array.isArray(customCards)) {
          const nextCc = customCards.filter(c => c && normalizeWordKey(c.word) !== cleanWord && !matchingIds.has(c.id));
          localStorage.setItem(ccKey, JSON.stringify(nextCc));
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

    // --- Lessons Completion ---
    isLessonCompleted(lessonId) {
      return (this.data.completedLessons || []).includes(lessonId);
    }

    toggleLessonCompleted(lessonId) {
      const list = this.data.completedLessons || [];
      const idx = list.indexOf(lessonId);
      if (idx >= 0) {
        list.splice(idx, 1);
      } else {
        list.push(lessonId);
      }
      this.data.completedLessons = list;
      this.save();
      return this.isLessonCompleted(lessonId);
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
})();
