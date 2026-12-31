/**
 * Japanese Learning App - Unified Student Authentication & Session Manager
 * 全ページ共通（総合ポータル, フラッシュカード, JLPT演習, マイページ）で
 * 生徒ID（例: 0001〜0024）およびパスコード、またはハク先生/管理者で
 * シングルサインオン（SSO）ログインを可能にする共通認証エンジン。
 */
(function() {
  // 生徒マスターデータ（js/data.js 未読込時のフォールバック兼用）
  const DEFAULT_STUDENTS = [
    { id: "haku", name: "ハク先生", lang: "ja", passcode: "ppooiillkk" },
    { id: "admin", name: "管理者", lang: "ja", passcode: "ppooiillkk" },
    { id: "0001", name: "Connor", lang: "en", passcode: "1122" },
    { id: "0002", name: "Eason", lang: "zh_HK", passcode: "2233" },
    { id: "0003", name: "두성", lang: "ko", passcode: "3344" },
    { id: "0004", name: "はな", lang: "en", passcode: "4455" },
    { id: "0005", name: "Giselle", lang: "en", passcode: "5566" },
    { id: "0006", name: "れい", lang: "en", passcode: "6677" },
    { id: "0007", name: "ジュンミン", lang: "zh_CN", passcode: "7788" },
    { id: "0008", name: "ヘンリー", lang: "zh_CN", passcode: "8899" },
    { id: "0009", name: "Gabri", lang: "en", passcode: "9900" },
    { id: "0010", name: "Eliie", lang: "zh_TW", passcode: "1133" },
    { id: "0011", name: "Keyvin", lang: "fr", passcode: "2244" },
    { id: "0012", name: "みどり", lang: "zh_TW", passcode: "3355" },
    { id: "0013", name: "なな", lang: "zh_HK", passcode: "4466" },
    { id: "0014", name: "Daniel", lang: "en", passcode: "5577" },
    { id: "0015", name: "Stephen", lang: "en", passcode: "6688" },
    { id: "0016", name: "ジウン", lang: "ko", passcode: "7799" },
    { id: "0017", name: "ハウン", lang: "ko", passcode: "8800" },
    { id: "0018", name: "Justin", lang: "en", passcode: "1155" },
    { id: "0019", name: "ミンギ", lang: "ko", passcode: "2266" },
    { id: "0020", name: "Colin", lang: "zh_HK", passcode: "3377" },
    { id: "0021", name: "ともや", lang: "zh_TW", passcode: "4488" },
    { id: "0022", name: "生徒22", lang: "ja", passcode: "5599" },
    { id: "0023", name: "Arun", lang: "en", passcode: "6600" },
    { id: "0024", name: "生徒24", lang: "en", passcode: "7788" },
    { id: "0025", name: "生徒25", lang: "en", passcode: "8899" },
    { id: "0026", name: "生徒26", lang: "en", passcode: "9900" },
    { id: "0027", name: "生徒27", lang: "en", passcode: "1122" },
    { id: "0028", name: "生徒28", lang: "en", passcode: "2233" },
    { id: "0029", name: "Chia shin", lang: "zh_TW", passcode: "8877" },
    { id: "0030", name: "Kyle", lang: "zh_TW", passcode: "6688" },
    { id: "0035", name: "デイク", lang: "ko", passcode: "4827" },
    { id: "0036", name: "あや", lang: "zh_TW", passcode: "7194" },
    { id: "0037", name: "あきな", lang: "zh_HK", passcode: "5362" },
    { id: "0038", name: "Eva", lang: "zh_TW", passcode: "8419" },
    { id: "0039", name: "けん", lang: "zh_TW", passcode: "2947" },
    { id: "0040", name: "HIRO", lang: "zh_HK", passcode: "6183" },
    { id: "0041", name: "Sandy", lang: "zh_HK", passcode: "9256" },
    { id: "0042", name: "コウ", lang: "zh_TW", passcode: "3714" },
    { id: "0043", name: "りか", lang: "zh_TW", passcode: "6829" },
    { id: "0044", name: "Fenny", lang: "zh_TW", passcode: "5148" },
    { id: "0045", name: "江", lang: "zh_TW", passcode: "2675" },
    { id: "0046", name: "Vincent", lang: "zh_HK", passcode: "7438" },
    { id: "0047", name: "翔", lang: "zh_TW", passcode: "4916" },
    { id: "0048", name: "Poyu", lang: "zh_HK", passcode: "9524" },
    { id: "0049", name: "Ricky", lang: "zh_TW", passcode: "3861" },
    { id: "0050", name: "ウジェ", lang: "ko", passcode: "6279" }
  ];

  // 全画面・user_progress.js・js/app.js で共有する認証失敗クールダウン（裏側の失敗連打によるFirebase一時ロック防止）
  const AUTH_COOLDOWN_STORE = (typeof window !== 'undefined')
    ? (window.__HAKU_AUTH_FAIL_COOLDOWN__ = window.__HAKU_AUTH_FAIL_COOLDOWN__ || {})
    : {};

  function toHalfWidthAscii(str) {
    return String(str || '')
      .replace(/[\u3000\s]+/g, ' ')
      .trim()
      .replace(/[！-～]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0));
  }

  function normalizePasscodeInput(raw) {
    return toHalfWidthAscii(raw).replace(/\s+/g, '');
  }

  function normalizeStudentIdInput(raw) {
    const half = toHalfWidthAscii(raw);
    if (!half) return '';
    // 生徒IDの手入力ミス対策: 「o / O」と数字のみで構成され、数字を1文字以上含む3〜5文字（例: oo3o, o030, O029, 003o）は自動で数字0に補正
    // （Connor / tomoya / Kyle などの名前入力には他の英字が含まれるため誤変換しない）
    const compact = half.replace(/\s+/g, '');
    if (/^[0-9oO]{3,5}$/.test(compact) && /[0-9]/.test(compact)) {
      const digits = compact.replace(/[oO]/g, '0');
      if (digits.length < 4 && digits !== '0') {
        return digits.padStart(4, '0');
      }
      return digits;
    }
    // 1〜3桁の純粋な数字（例: 29, 30）は4桁IDに補完（0だけはそのまま）
    if (/^[0-9]{1,3}$/.test(compact) && parseInt(compact, 10) > 0) {
      return compact.padStart(4, '0');
    }
    return half;
  }

  function getAuthCooldownKey(studentId, passcode) {
    return `${String(studentId || '').toLowerCase()}::${String(passcode || '')}`;
  }

  function isAuthCoolingDown(studentId, passcode) {
    const now = Date.now();
    const sidKey = `${String(studentId || '').toLowerCase()}::*`;
    if (AUTH_COOLDOWN_STORE[sidKey] && AUTH_COOLDOWN_STORE[sidKey] > now) return true;
    const key = getAuthCooldownKey(studentId, passcode);
    return !!(AUTH_COOLDOWN_STORE[key] && AUTH_COOLDOWN_STORE[key] > now);
  }

  function markAuthCooldown(studentId, passcode, ms, lockWholeStudent = false) {
    const until = Date.now() + (ms || 5 * 60 * 1000);
    AUTH_COOLDOWN_STORE[getAuthCooldownKey(studentId, passcode)] = until;
    if (lockWholeStudent) {
      AUTH_COOLDOWN_STORE[`${String(studentId || '').toLowerCase()}::*`] = until;
    }
  }

  function clearAuthCooldown(studentId, passcode) {
    delete AUTH_COOLDOWN_STORE[getAuthCooldownKey(studentId, passcode)];
    delete AUTH_COOLDOWN_STORE[`${String(studentId || '').toLowerCase()}::*`];
  }

  const STORAGE_KEY_STUDENT_ID = 'haku_current_student_id';
  const TRIAL_STUDENT_ID = 'trial';
  const STORAGE_KEY_TRIAL_LANG = 'haku_trial_lang_v1';
  const STORAGE_KEY_TRIAL_PREV_STUDENT = 'haku_trial_prev_student_id';
  const STORAGE_KEY_STUDENTS_LIST = 'haku_students';
  const STORAGE_KEY_DELETED_STUDENTS = 'haku_deleted_students';
  const STORAGE_KEY_TEACHER_SESSION = 'haku_teacher_session';
  const STORAGE_KEY_TEACHER_STUDENT_VIEW = 'haku_teacher_student_view_mode';
  const STORAGE_KEY_TEACHER_PREVIEW_MODE = 'haku_teacher_preview_mode';
  const STORAGE_KEY_AUTH_SYNC_TS = 'haku_auth_sync_ts';
  const STORAGE_KEY_UI_LANG = 'haku_ui_lang';
  const STORAGE_KEY_TEACHER_UI_LANG = 'haku_teacher_ui_lang';
  const STORAGE_KEY_SHARED_REST_TOKENS = 'haku_shared_rest_tokens_v1';
  const STORAGE_KEY_TEACHER_NOTIFICATIONS = 'haku_teacher_notifications_v1';
  const STORAGE_KEY_TEACHER_LOCAL_NOTIF_READ = 'haku_teacher_local_notif_read_v1';
  const STORAGE_KEY_STUDENT_PRESENCE_CACHE = 'haku_student_presence_cache_v1';
  const STORAGE_KEY_PRESENCE_LAST_PING_PREFIX = 'haku_student_presence_ping_v1_';
  const STORAGE_KEY_STUDENT_SUBMISSIONS_CACHE = 'haku_student_submissions_cloud_v1';
  const PRESENCE_ONLINE_TTL_MS = 150 * 1000;
  const PRESENCE_HEARTBEAT_INTERVAL_MS = 60 * 1000;
  const PRESENCE_FETCH_MIN_GAP_MS = 10 * 1000;
  const SUBMISSIONS_FETCH_MIN_GAP_MS = 18 * 1000;

  const REST_TOKEN_CACHE = (typeof window !== 'undefined')
    ? (window.__HAKU_SHARED_REST_TOKENS__ = window.__HAKU_SHARED_REST_TOKENS__ || {})
    : {}; // sid.toLowerCase() -> { token, refreshToken, passcode, expiresAt }
  const REST_TOKEN_INFLIGHT = (typeof window !== 'undefined')
    ? (window.__HAKU_REST_TOKEN_INFLIGHT__ = window.__HAKU_REST_TOKEN_INFLIGHT__ || {})
    : {};
  const TEACHER_PASS_CANDIDATES = ['ppooii0099', 'ppooiillkk'];
  const MAX_AUTO_SKIP_STUDENT_ID = 10;

  function isQuotaOrRateLimitAuthError(errMsg) {
    const m = String(errMsg || '').toUpperCase();
    return m.includes('TOO_MANY_ATTEMPTS_TRY_LATER') || m.includes('QUOTA_EXCEEDED');
  }

  function readSharedRestTokenEntry(cacheKey) {
    const key = String(cacheKey || '').toLowerCase();
    if (!key) return null;
    if (REST_TOKEN_CACHE[key] && REST_TOKEN_CACHE[key].token) return REST_TOKEN_CACHE[key];
    try {
      if (typeof sessionStorage !== 'undefined') {
        const raw = sessionStorage.getItem(STORAGE_KEY_SHARED_REST_TOKENS);
        if (raw) {
          const map = JSON.parse(raw);
          if (map && typeof map === 'object' && map[key] && typeof map[key] === 'object') {
            REST_TOKEN_CACHE[key] = map[key];
            return map[key];
          }
        }
      }
    } catch (e) {}
    return null;
  }

  function writeSharedRestTokenEntry(cacheKey, entry) {
    const key = String(cacheKey || '').toLowerCase();
    if (!key || !entry || !entry.token) return;
    REST_TOKEN_CACHE[key] = entry;
    try {
      if (typeof sessionStorage !== 'undefined') {
        let map = {};
        try {
          const raw = sessionStorage.getItem(STORAGE_KEY_SHARED_REST_TOKENS);
          if (raw) map = JSON.parse(raw) || {};
        } catch (_) { map = {}; }
        if (!map || typeof map !== 'object' || Array.isArray(map)) map = {};
        map[key] = entry;
        sessionStorage.setItem(STORAGE_KEY_SHARED_REST_TOKENS, JSON.stringify(map));
      }
    } catch (e) {}
  }

  function clearSharedRestTokenEntry(cacheKey) {
    const key = String(cacheKey || '').toLowerCase();
    if (!key) return;
    delete REST_TOKEN_CACHE[key];
    try {
      if (typeof sessionStorage !== 'undefined') {
        const raw = sessionStorage.getItem(STORAGE_KEY_SHARED_REST_TOKENS);
        if (raw) {
          const map = JSON.parse(raw) || {};
          if (map && typeof map === 'object' && key in map) {
            delete map[key];
            sessionStorage.setItem(STORAGE_KEY_SHARED_REST_TOKENS, JSON.stringify(map));
          }
        }
      }
    } catch (e) {}
  }

  function clearAllSharedRestTokens() {
    Object.keys(REST_TOKEN_CACHE).forEach(k => delete REST_TOKEN_CACHE[k]);
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(STORAGE_KEY_SHARED_REST_TOKENS);
      }
    } catch (e) {}
  }

  async function refreshIdTokenWithRefreshToken(cacheKey, refreshToken, passcode) {
    if (!refreshToken || typeof authFetch !== 'function') return null;
    try {
      const resp = await authFetch(`https://securetoken.googleapis.com/v1/token?key=${firebaseConfig.apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`
      });
      if (resp && resp.ok) {
        const json = await resp.json();
        const newTok = json && (json.id_token || json.idToken);
        const newRef = (json && (json.refresh_token || json.refreshToken)) || refreshToken;
        if (newTok) {
          writeSharedRestTokenEntry(cacheKey, {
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

  function authFetch(url, opts) {
    if (typeof window !== 'undefined' && typeof window.__HAKU_AUTH_TEST_FETCH__ === 'function') {
      return window.__HAKU_AUTH_TEST_FETCH__(url, opts);
    }
    return fetch(url, opts);
  }

  function isCloudSyncBlocked() {
    if (typeof window !== 'undefined' && typeof window.__HAKU_AUTH_TEST_FETCH__ === 'function') {
      return false;
    }
    if (typeof window !== 'undefined' && window.location && /[?&](__e2e_test|__colin_parity|__audit_sid|__teacher_sync_e2e)=/.test(window.location.search || '')) {
      return true;
    }
    if (typeof window !== 'undefined' && window.__E2E_BLOCK_FIRESTORE__) {
      return true;
    }
    return false;
  }

  function toFsValue(val) {
    if (val === null || val === undefined) return { nullValue: null };
    if (typeof val === 'string') return { stringValue: val };
    if (typeof val === 'boolean') return { booleanValue: val };
    if (typeof val === 'number') {
      return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
    }
    if (Array.isArray(val)) {
      if (val.length === 0) return { arrayValue: {} };
      return { arrayValue: { values: val.map(toFsValue) } };
    }
    if (typeof val === 'object') {
      const fields = {};
      Object.keys(val).forEach(k => {
        if (val[k] !== undefined) fields[k] = toFsValue(val[k]);
      });
      return { mapValue: { fields } };
    }
    return { stringValue: String(val) };
  }

  function fromFsValue(v) {
    if (!v || typeof v !== 'object') return null;
    if ('stringValue' in v) return v.stringValue;
    if ('booleanValue' in v) return Boolean(v.booleanValue);
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('timestampValue' in v) return v.timestampValue;
    if ('nullValue' in v) return null;
    if ('arrayValue' in v) {
      const vals = (v.arrayValue && Array.isArray(v.arrayValue.values)) ? v.arrayValue.values : [];
      return vals.map(fromFsValue);
    }
    if ('mapValue' in v) {
      const f = (v.mapValue && v.mapValue.fields) ? v.mapValue.fields : {};
      const obj = {};
      Object.keys(f).forEach(k => { obj[k] = fromFsValue(f[k]); });
      return obj;
    }
    return null;
  }

  function fromFsDoc(doc) {
    if (!doc || !doc.fields) return null;
    const obj = {};
    Object.keys(doc.fields).forEach(k => { obj[k] = fromFsValue(doc.fields[k]); });
    return obj;
  }

  function getDeletedStudentsMap() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_DELETED_STUDENTS);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveDeletedStudentsMap(map) {
    try {
      localStorage.setItem(STORAGE_KEY_DELETED_STUDENTS, JSON.stringify(map && typeof map === 'object' ? map : {}));
    } catch (e) {}
  }

  function isMasterStudentUnchanged(stu) {
    if (!stu || !stu.id) return false;
    const def = DEFAULT_STUDENTS.find(d => String(d.id).toLowerCase() === String(stu.id).toLowerCase());
    if (!def) return false;
    return String(stu.name || '') === String(def.name || '')
      && String(stu.lang || 'en') === String(def.lang || 'en')
      && normalizePasscodeInput(stu.passcode || '') === normalizePasscodeInput(def.passcode || '')
      && String(stu.profileNote || '').trim() === ''
      && !stu.hidden;
  }

  // Firebase Config (Flashcardと同一)
  const firebaseConfig = {
    apiKey: "AIzaSyBNsrBL1xRErsuOHgvI7xNs15cai-auoSE",
    authDomain: "japanese-learning-e8a53.firebaseapp.com",
    projectId: "japanese-learning-e8a53",
    storageBucket: "japanese-learning-e8a53.firebasestorage.app",
    messagingSenderId: "1052063287116",
    appId: "1:1052063287116:web:7ccf89640419c489a3f1e9"
  };

  class UnifiedAuthManager {
    constructor() {
      this.listeners = [];
      this._authChannel = null;
      this._lastSnapshotKey = '';
      this._rosterSyncInFlight = null;
      this._lastRosterSyncTs = 0;
      this._lastOwnProfileSyncTs = 0;
      this._presenceMap = this._loadPresenceCache();
      this._presenceFetchInFlight = null;
      this._lastPresenceFetchTs = 0;
      this._presenceRunQueryDisabled = false;
      this._presenceHeartbeatTimer = null;
      this._presencePingInFlight = null;
      this._presenceOpSeq = 0;
      this._lastPresenceOfflinePromise = null;
      this._cloudSubmissionsMap = this._loadCloudSubmissionsCache();
      this._submissionsFetchInFlight = null;
      this._lastSubmissionsFetchTs = 0;
      this._lastSubmissionsFullScanTs = 0;
      this._submissionsRunQueryDisabled = false;
      this._localSubmissionOverrideTs = {};
      this.initFirebase();
      this.refreshCurrentStudent();
      this._lastSnapshotKey = this.computeSessionSnapshotKey();

      try {
        if (typeof BroadcastChannel !== 'undefined') {
          this._authChannel = new BroadcastChannel('haku_auth_sync');
          this._authChannel.onmessage = () => {
            this.syncSessionFromStorage();
          };
        }
      } catch (e) {}

      // 他タブ・戻るボタン(bfcache)・タブ切替でのログイン/生徒切替を100%リアルタイム検知
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('storage', (e) => {
          if (!e || !e.key || e.key === STORAGE_KEY_STUDENT_ID || e.key === STORAGE_KEY_TRIAL_LANG || e.key === STORAGE_KEY_STUDENTS_LIST || e.key === STORAGE_KEY_DELETED_STUDENTS || e.key === STORAGE_KEY_TEACHER_SESSION || e.key === STORAGE_KEY_TEACHER_STUDENT_VIEW || e.key === STORAGE_KEY_TEACHER_PREVIEW_MODE || e.key === STORAGE_KEY_AUTH_SYNC_TS || e.key === STORAGE_KEY_UI_LANG || e.key === STORAGE_KEY_TEACHER_UI_LANG) {
            this.syncSessionFromStorage();
            if (e && (e.key === STORAGE_KEY_STUDENTS_LIST || e.key === STORAGE_KEY_DELETED_STUDENTS)) {
              try { window.dispatchEvent(new CustomEvent('haku-roster-synced')); } catch (err) {}
            }
            if (e && (e.key === STORAGE_KEY_UI_LANG || e.key === STORAGE_KEY_TEACHER_UI_LANG)) {
              this.updateAllHeaderUI();
              try { window.dispatchEvent(new CustomEvent('haku-ui-lang-changed', { detail: { lang: this.getUiLang() } })); } catch (err) {}
            }
          }
        });
        window.addEventListener('pageshow', () => {
          this.syncSessionFromStorage();
          if (this.hasTeacherSession()) {
            this.syncTeacherRosterFromCloud().catch(() => {});
            this.fetchStudentsSubmissionsFromCloud().catch(() => {});
            this._ensureGlobalTeacherSubmissionsPolling();
          } else if (this.currentStudent) {
            this.syncOwnProfileFromCloud().catch(() => {});
            this.startStudentPresenceHeartbeat({ immediate: true, minGapMs: 20000 });
          }
        });
        window.addEventListener('focus', () => {
          this.syncSessionFromStorage();
          if (this.hasTeacherSession()) {
            this.syncTeacherRosterFromCloud().catch(() => {});
            this.fetchStudentsSubmissionsFromCloud().catch(() => {});
          } else if (this.currentStudent) {
            this.syncOwnProfileFromCloud().catch(() => {});
            this.startStudentPresenceHeartbeat({ immediate: true, minGapMs: 20000 });
          }
        });
        window.addEventListener('online', () => {
          if (this.hasTeacherSession()) {
            this.syncTeacherRosterFromCloud({ force: true }).catch(() => {});
            this.fetchStudentsSubmissionsFromCloud({ force: true }).catch(() => {});
          } else if (this.currentStudent) {
            this.syncOwnProfileFromCloud({ force: true }).catch(() => {});
            this.startStudentPresenceHeartbeat({ immediate: true, force: true });
          }
        });
        window.addEventListener('storage', (ev) => {
          if (ev && (ev.key === STORAGE_KEY_STUDENT_SUBMISSIONS_CACHE || ev.key === STORAGE_KEY_TEACHER_NOTIFICATIONS || ev.key === STORAGE_KEY_TEACHER_LOCAL_NOTIF_READ)) {
            this._cloudSubmissionsMap = this._loadCloudSubmissionsCache();
            this.updateAllHeaderUI();
          }
        });
        const scheduleBadgeRefresh = () => { setTimeout(() => { try { this.renderGlobalTeacherUnreadBadges(); } catch (e) {} }, 0); };
        window.addEventListener('haku-auth-synced', scheduleBadgeRefresh);
        window.addEventListener('haku-notifications-synced', scheduleBadgeRefresh);
        window.addEventListener('haku-submissions-synced', scheduleBadgeRefresh);
        window.addEventListener('DOMContentLoaded', scheduleBadgeRefresh);
      }
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) {
            this.syncSessionFromStorage();
            if (this.hasTeacherSession()) {
              this.syncTeacherRosterFromCloud().catch(() => {});
              this.fetchStudentsSubmissionsFromCloud().catch(() => {});
              this._ensureGlobalTeacherSubmissionsPolling();
            } else if (this.currentStudent) {
              this.syncOwnProfileFromCloud().catch(() => {});
              this.startStudentPresenceHeartbeat({ immediate: true, minGapMs: 20000 });
            }
          } else {
            this.stopStudentPresenceHeartbeat();
          }
        });
      }
      if (this.hasTeacherSession()) {
        this._ensureGlobalTeacherSubmissionsPolling();
      }

      // DOM構築後に自動UI更新 ＆ クラウド名簿/プロフィール初回同期
      if (typeof document !== 'undefined' && document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.initAutoHeader());
      } else if (typeof setTimeout === 'function') {
        setTimeout(() => this.initAutoHeader(), 50);
      }
      if (typeof setTimeout === 'function') {
        setTimeout(() => {
          if (this.hasTeacherSession()) {
            this.syncTeacherRosterFromCloud().catch(() => {});
          } else if (this.currentStudent) {
            this.syncOwnProfileFromCloud().catch(() => {});
            this.startStudentPresenceHeartbeat({ immediate: true });
          }
        }, 120);
      }
    }

    computeSessionSnapshotKey() {
      let sid = '', ts = '', pv = '', pm = '', tl = '';
      try {
        sid = localStorage.getItem(STORAGE_KEY_STUDENT_ID) || '';
        ts = localStorage.getItem(STORAGE_KEY_TEACHER_SESSION) || '';
        pv = localStorage.getItem(STORAGE_KEY_TEACHER_STUDENT_VIEW) || '';
        pm = localStorage.getItem(STORAGE_KEY_TEACHER_PREVIEW_MODE) || '';
        tl = localStorage.getItem(STORAGE_KEY_TRIAL_LANG) || '';
      } catch (e) {}
      return `${sid}|${ts}|${pv}|${pm}|${tl}`;
    }

    broadcastAuthSync() {
      this._lastSnapshotKey = this.computeSessionSnapshotKey();
      try {
        localStorage.setItem(STORAGE_KEY_AUTH_SYNC_TS, String(Date.now()));
      } catch (e) {}
      try {
        if (this._authChannel) {
          this._authChannel.postMessage({ type: 'auth_changed', key: this._lastSnapshotKey, ts: Date.now() });
        }
      } catch (e) {}
    }

    syncSessionFromStorage() {
      const nextKey = this.computeSessionSnapshotKey();
      if (nextKey === this._lastSnapshotKey) return;
      this._lastSnapshotKey = nextKey;
      this.refreshCurrentStudent();
      if (this.hasTeacherSession() || !this.currentStudent) {
        this.stopStudentPresenceHeartbeat();
      } else {
        this.startStudentPresenceHeartbeat({ immediate: true, minGapMs: 20000 });
      }
      this.notify();
      this.updateAllHeaderUI();
    }

    initFirebase() {
      if (typeof window !== 'undefined' && window.firebase && !this.fbApp) {
        try {
          if (!firebase.apps || !firebase.apps.length) {
            this.fbApp = firebase.initializeApp(firebaseConfig);
          } else {
            this.fbApp = firebase.app();
          }
          this.fbAuth = firebase.auth();
          this.fbDb = firebase.firestore();
          // Firebase Auth側でハク先生(haku@haku.local / admin@haku.local)の認証が生きている場合は
          // Safari ITP等でlocalStorageが消えても先生セッションを自動復元する（E2Eテスト時は干渉しない）
          if (this.fbAuth && typeof this.fbAuth.onAuthStateChanged === 'function' && !this._fbTeacherRestoreBound) {
            this._fbTeacherRestoreBound = true;
            this.fbAuth.onAuthStateChanged((fbUser) => {
              try {
                if (typeof window !== 'undefined' && window.location && /[?&](__e2e_test|__colin_parity|__audit_sid|__teacher_sync_e2e)=/.test(window.location.search || '')) {
                  return;
                }
                const em = (fbUser && fbUser.email) ? String(fbUser.email).toLowerCase() : '';
                if ((em === 'haku@haku.local' || em === 'admin@haku.local') && localStorage.getItem(STORAGE_KEY_TEACHER_SESSION) !== 'true') {
                  localStorage.setItem(STORAGE_KEY_TEACHER_SESSION, 'true');
                  if (!localStorage.getItem(STORAGE_KEY_STUDENT_ID)) {
                    localStorage.setItem(STORAGE_KEY_STUDENT_ID, em === 'admin@haku.local' ? 'admin' : 'haku');
                  }
                  if (!localStorage.getItem(STORAGE_KEY_TEACHER_PREVIEW_MODE)) {
                    localStorage.setItem(STORAGE_KEY_TEACHER_PREVIEW_MODE, 'teacher');
                  }
                  this.refreshCurrentStudent();
                  this.broadcastAuthSync();
                  this.notify();
                  this.updateAllHeaderUI();
                  this.syncTeacherRosterFromCloud({ force: true }).catch(() => {});
                }
              } catch (e) {}
            });
          }
        } catch (err) {
          console.warn('UnifiedAuth: Firebase init note:', err);
        }
      }
    }

    getStudents() {
      let saved = null;
      try {
        saved = localStorage.getItem(STORAGE_KEY_STUDENTS_LIST);
      } catch(e) {}
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length) {
            let migrated = false;
            // 過去のバグで誤生成された「o/O混じり4桁ID（例: oo3o）」がlocalStorageに混入していれば自動除去
            const cleaned = parsed.filter(s => {
              if (!s || !s.id) return false;
              const rawSid = String(s.id).trim();
              if (/^[0-9oO]{3,5}$/.test(rawSid) && /[oO]/.test(rawSid) && /[0-9]/.test(rawSid)) {
                migrated = true;
                return false;
              }
              return true;
            });
            cleaned.forEach(s => {
              if (s && String(s.id) === '0017' && s.name === 'ハンウ') {
                s.name = 'ハウン';
                migrated = true;
              }
            });
            // 新しくマスター名簿(DEFAULT_STUDENTS)に追加された生徒（0029, 0030等）が古いlocalStorageに欠けている場合は非破壊補完（明示削除済みIDは復活させない）
            const deletedMap = getDeletedStudentsMap();
            const existingIds = new Set(cleaned.filter(s => s && s.id).map(s => String(s.id).toLowerCase()));
            DEFAULT_STUDENTS.forEach(def => {
              const lowerId = String(def.id).toLowerCase();
              const isDeleted = lowerId !== 'haku' && lowerId !== 'admin' && !!deletedMap[lowerId];
              if (!existingIds.has(lowerId) && !isDeleted) {
                cleaned.push({ ...def });
                existingIds.add(lowerId);
                migrated = true;
              }
            });
            if (migrated) {
              try { localStorage.setItem(STORAGE_KEY_STUDENTS_LIST, JSON.stringify(cleaned)); } catch (e) {}
            }
            return cleaned;
          }
        } catch(e) {}
      }
      const deletedMap = getDeletedStudentsMap();
      const baseList = (window.INITIAL_STUDENTS && Array.isArray(window.INITIAL_STUDENTS))
        ? window.INITIAL_STUDENTS
        : DEFAULT_STUDENTS;
      return baseList.filter(s => {
        if (!s || !s.id) return false;
        const lowerId = String(s.id).toLowerCase();
        if (lowerId === 'haku' || lowerId === 'admin') return true;
        return !deletedMap[lowerId];
      });
    }

    renameStudent(studentId, newName) {
      const sid = normalizeStudentIdInput(studentId);
      const trimmed = String(newName || '').trim();
      if (!sid || !trimmed) return null;

      const now = Date.now();
      const list = this.getStudents().map(s => ({ ...s }));
      let target = list.find(s => String(s.id).toLowerCase() === sid.toLowerCase());
      if (target) {
        target.name = trimmed;
        target.updatedAt = now;
        target.profileUpdatedAt = now;
      } else {
        const def = DEFAULT_STUDENTS.find(s => String(s.id).toLowerCase() === sid.toLowerCase());
        target = def
          ? { ...def, name: trimmed, updatedAt: now, profileUpdatedAt: now }
          : { id: sid, name: trimmed, lang: 'en', passcode: '', updatedAt: now, profileUpdatedAt: now };
        list.push(target);
      }

      try {
        localStorage.setItem(STORAGE_KEY_STUDENTS_LIST, JSON.stringify(list));
      } catch (e) {}
      if (Array.isArray(window.INITIAL_STUDENTS)) {
        const initTarget = window.INITIAL_STUDENTS.find(s => s && String(s.id).toLowerCase() === sid.toLowerCase());
        if (initTarget) {
          initTarget.name = trimmed;
          initTarget.updatedAt = now;
          initTarget.profileUpdatedAt = now;
        }
      }

      this.refreshCurrentStudent();
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();

      // 本人トークンを使ったREST PATCHで確実にFirestoreへ名前保存（PERMISSION_DENIED防止）
      const targetPass = target.passcode || this.getPasscodeForStudent(sid);
      this.writeStudentProfileToFirestoreRest(sid, {
        name: trimmed,
        profileUpdatedAt: now
      }, null, targetPass).catch(() => {});
      if (this.hasTeacherSession()) {
        this.syncTeacherRosterToCloud().catch(() => {});
      }

      return target;
    }

    getNextStudentId() {
      const list = this.getStudents();
      const deletedIds = Object.keys(getDeletedStudentsMap());
      let maxNum = 30;
      [...DEFAULT_STUDENTS.map(s => s && s.id), ...list.map(s => s && s.id), ...deletedIds].forEach(rawId => {
        if (!rawId) return;
        const n = parseInt(String(rawId), 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      });
      return String(maxNum + 1).padStart(4, '0');
    }

    normalizeStudentId(raw) {
      return normalizeStudentIdInput(raw);
    }

    normalizePasscode(raw) {
      return normalizePasscodeInput(raw);
    }

    // 先生のブラウザAuthセッションを一切切らずに、生徒本人のREST idTokenを取得・キャッシュ
    // ★ sessionStorage共有 + Firebase SDK再利用 + refreshToken更新 + 同時並列in-flight 1本化で signInWithPassword クォータ消費を極小化
    async getStudentRestIdToken(studentId, passcode, options = {}) {
      if (isCloudSyncBlocked()) return null;
      const sid = normalizeStudentIdInput(studentId);
      const pin = normalizePasscodeInput(passcode || this.getPasscodeForStudent(sid));
      if (!sid || !pin || typeof authFetch !== 'function') return null;
      const cacheKey = sid.toLowerCase();
      const cached = readSharedRestTokenEntry(cacheKey);
      if (!options.force && cached && cached.token && (!cached.passcode || cached.passcode === pin) && cached.expiresAt > Date.now() + 60000) {
        return cached.token;
      }
      if (!options.force && REST_TOKEN_INFLIGHT[cacheKey]) {
        return REST_TOKEN_INFLIGHT[cacheKey];
      }
      const runFetch = async () => {
        // 1) Firebase Auth SDK に同一アカウントの有効セッションがあればパスワード検証ゼロで再利用
        try {
          if (!options.force && this.fbAuth && this.fbAuth.currentUser && String(this.fbAuth.currentUser.email || '').toLowerCase() === `${cacheKey}@haku.local`) {
            const sdkTok = await this.fbAuth.currentUser.getIdToken(false);
            if (sdkTok) {
              writeSharedRestTokenEntry(cacheKey, {
                token: sdkTok,
                refreshToken: (this.fbAuth.currentUser.refreshToken || (cached && cached.refreshToken) || ''),
                passcode: pin,
                expiresAt: Date.now() + 45 * 60 * 1000
              });
              return sdkTok;
            }
          }
        } catch (e) {}
        // 2) refreshToken があれば securetoken API でパスワード検証クォータ消費ゼロ更新
        if (cached && cached.refreshToken && (!cached.passcode || cached.passcode === pin)) {
          const refreshed = await refreshIdTokenWithRefreshToken(cacheKey, cached.refreshToken, pin);
          if (refreshed) {
            clearAuthCooldown(sid, pin);
            return refreshed;
          }
        }
        if (!options.force && isAuthCoolingDown(sid, pin)) return null;
        try {
          const resp = await authFetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: `${cacheKey}@haku.local`,
              password: `haku_${pin}_sec`,
              returnSecureToken: true
            })
          });
          if (resp && resp.ok) {
            const json = await resp.json();
            if (json && json.idToken) {
              clearAuthCooldown(sid, pin);
              writeSharedRestTokenEntry(cacheKey, {
                token: json.idToken,
                refreshToken: json.refreshToken || '',
                passcode: pin,
                expiresAt: Date.now() + 45 * 60 * 1000
              });
              return json.idToken;
            }
          } else if (resp) {
            let errMsg = '';
            try {
              const ej = await resp.json();
              errMsg = String((ej && ej.error && ej.error.message) || '');
            } catch (e) {}
            if (isQuotaOrRateLimitAuthError(errMsg)) {
              markAuthCooldown(sid, pin, 15 * 60 * 1000, true);
            } else {
              markAuthCooldown(sid, pin, 5 * 60 * 1000, false);
            }
          }
        } catch (e) {}
        return null;
      };
      const p = runFetch().finally(() => {
        if (REST_TOKEN_INFLIGHT[cacheKey] === p) delete REST_TOKEN_INFLIGHT[cacheKey];
      });
      REST_TOKEN_INFLIGHT[cacheKey] = p;
      return p;
    }

    // 先生ログイン中のみ、haku@haku.local の REST idToken を取得（生徒端末では絶対に実行しない）
    // ★ sessionStorage共有 + Firebase SDK再利用 + refreshToken更新 + 同時並列in-flight 1本化
    async getTeacherRestIdToken(options = {}) {
      if (isCloudSyncBlocked() || !this.hasTeacherSession()) return null;
      const cacheKey = 'haku';
      const cached = readSharedRestTokenEntry(cacheKey);
      if (!options.force && cached && cached.token && cached.expiresAt > Date.now() + 60000) {
        return cached.token;
      }
      if (!options.force && REST_TOKEN_INFLIGHT[cacheKey]) {
        return REST_TOKEN_INFLIGHT[cacheKey];
      }
      const runFetch = async () => {
        try {
          if (!options.force && this.fbAuth && this.fbAuth.currentUser && String(this.fbAuth.currentUser.email || '').toLowerCase() === 'haku@haku.local') {
            const sdkTok = await this.fbAuth.currentUser.getIdToken(false);
            if (sdkTok) {
              writeSharedRestTokenEntry(cacheKey, {
                token: sdkTok,
                refreshToken: (this.fbAuth.currentUser.refreshToken || (cached && cached.refreshToken) || ''),
                passcode: (cached && cached.passcode) || TEACHER_PASS_CANDIDATES[0],
                expiresAt: Date.now() + 45 * 60 * 1000
              });
              return sdkTok;
            }
          }
        } catch (e) {}
        if (cached && cached.refreshToken) {
          const refreshed = await refreshIdTokenWithRefreshToken(cacheKey, cached.refreshToken, cached.passcode || '');
          if (refreshed) {
            clearAuthCooldown('haku', cached.passcode || TEACHER_PASS_CANDIDATES[0]);
            return refreshed;
          }
        }
        const orderedPins = Array.from(new Set([
          ...TEACHER_PASS_CANDIDATES,
          this._lastTeacherPasscode || ''
        ].filter(Boolean)));
        for (const pin of orderedPins) {
          if (!options.force && isAuthCoolingDown('haku', pin)) continue;
          try {
            const resp = await authFetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: 'haku@haku.local',
                password: `haku_${pin}_sec`,
                returnSecureToken: true
              })
            });
            if (resp && resp.ok) {
              const json = await resp.json();
              if (json && json.idToken) {
                clearAuthCooldown('haku', pin);
                writeSharedRestTokenEntry(cacheKey, {
                  token: json.idToken,
                  refreshToken: json.refreshToken || '',
                  passcode: pin,
                  expiresAt: Date.now() + 45 * 60 * 1000
                });
                return json.idToken;
              }
            } else if (resp) {
              let errMsg = '';
              try {
                const ej = await resp.json();
                errMsg = String((ej && ej.error && ej.error.message) || '');
              } catch (e) {}
              if (isQuotaOrRateLimitAuthError(errMsg)) {
                markAuthCooldown('haku', pin, 15 * 60 * 1000, true);
                return null;
              }
            }
          } catch (e) {}
        }
        // Fallback: if Google Owner is signed in via TabitoPlatformV2, Firestore rules allow isOwner() to read students/*
        try {
          const v2 = (typeof window !== 'undefined') ? window.TabitoPlatformV2 : null;
          const getV2Tok = v2 && (typeof v2.getIdToken === 'function'
            ? (f) => v2.getIdToken(f)
            : (v2.authAdapter && typeof v2.authAdapter.getIdToken === 'function' ? (f) => v2.authAdapter.getIdToken(f) : null));
          if (v2 && getV2Tok && typeof v2.isRealGoogleOrEmailUser === 'function' && v2.isRealGoogleOrEmailUser()) {
            const ownerTok = await getV2Tok(false);
            if (ownerTok) return ownerTok;
          }
        } catch (e) {}
        return null;
      };
      const p = runFetch().finally(() => {
        if (REST_TOKEN_INFLIGHT[cacheKey] === p) delete REST_TOKEN_INFLIGHT[cacheKey];
      });
      REST_TOKEN_INFLIGHT[cacheKey] = p;
      return p;
    }

    // 生徒本人（studentId@haku.local）のRESTトークンで Firestore students/{studentId} へプロフィールのみを安全PATCH
    // ・セキュリティルール(request.auth.token.email == studentId + '@haku.local')を100%満たし PERMISSION_DENIED を根治
    // ・updateMask でプロフィール項目のみ更新するため mylist / customCards / completedLessons 等の学習データを一切壊さない
    async writeStudentProfileToFirestoreRest(studentId, profilePatch, explicitIdToken, passcode) {
      if (isCloudSyncBlocked()) {
        return { ok: true, skipped: true };
      }
      const sid = normalizeStudentIdInput(studentId);
      if (!sid || sid === 'haku' || sid === 'admin' || !profilePatch || typeof authFetch !== 'function') {
        return { ok: false, reason: 'INVALID_ARGS' };
      }
      const allowedKeys = ['id', 'name', 'lang', 'profileNote', 'hidden', 'profileUpdatedAt'];
      const fields = {};
      const fieldPaths = [];
      allowedKeys.forEach(k => {
        if (profilePatch[k] !== undefined) {
          fields[k] = toFsValue(profilePatch[k]);
          fieldPaths.push(`updateMask.fieldPaths=${encodeURIComponent(k)}`);
        }
      });
      if (!fieldPaths.length) return { ok: true, empty: true };

      let token = explicitIdToken || await this.getStudentRestIdToken(sid, passcode);
      if (!token && this.hasTeacherSession()) {
        token = await this.getTeacherRestIdToken();
      }
      if (!token) {
        return { ok: false, reason: 'NO_STUDENT_TOKEN' };
      }
      const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(sid)}?${fieldPaths.join('&')}`;
      const doPatch = (tok) => authFetch(baseUrl, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${tok}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ fields })
      });
      try {
        let resp = await doPatch(token);
        if (resp && (resp.status === 401 || resp.status === 403)) {
          clearSharedRestTokenEntry(sid);
          const freshToken = await this.getStudentRestIdToken(sid, passcode, { force: true })
            || (this.hasTeacherSession() ? await this.getTeacherRestIdToken({ force: true }) : null);
          if (freshToken) {
            resp = await doPatch(freshToken);
          }
        }
        if (resp && resp.ok) {
          return { ok: true };
        }
        let errMsg = '';
        try {
          const ej = await resp.json();
          errMsg = String((ej && ej.error && ej.error.message) || '');
        } catch (e) {}
        return { ok: false, reason: errMsg || `HTTP_${resp ? resp.status : 'ERR'}` };
      } catch (err) {
        return { ok: false, reason: (err && err.message) || 'PROFILE_PATCH_ERROR' };
      }
    }

    // 先生のログインセッションを一切切らずに、REST APIで生徒のFirebase Authアカウントを新規作成・確認
    async provisionStudentCloudAuth(studentId, passcode) {
      if (isCloudSyncBlocked()) {
        return { ok: true, skipped: true };
      }
      const sid = normalizeStudentIdInput(studentId);
      const pin = normalizePasscodeInput(passcode);
      if (!sid || !pin || sid === 'haku' || sid === 'admin' || typeof authFetch !== 'function') {
        return { ok: false, reason: 'INVALID_ARGS' };
      }
      const cacheKey = sid.toLowerCase();
      const email = `${cacheKey}@haku.local`;
      const password = `haku_${pin}_sec`;
      clearAuthCooldown(sid, pin);
      try {
        const signUpResp = await authFetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${firebaseConfig.apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, returnSecureToken: true })
        });
        if (signUpResp && signUpResp.ok) {
          let idToken = '';
          try {
            const sj = await signUpResp.json();
            idToken = (sj && sj.idToken) || '';
          } catch (e) {}
          if (idToken) {
            REST_TOKEN_CACHE[cacheKey] = { token: idToken, passcode: pin, expiresAt: Date.now() + 45 * 60 * 1000 };
          }
          return { ok: true, created: true, idToken };
        }
        let errMsg = '';
        try {
          const j = await signUpResp.json();
          errMsg = String((j && j.error && j.error.message) || '');
        } catch (e) {}
        if (errMsg === 'EMAIL_EXISTS') {
          const signInResp = await authFetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, returnSecureToken: true })
          });
          if (signInResp && signInResp.ok) {
            let idToken = '';
            try {
              const ij = await signInResp.json();
              idToken = (ij && ij.idToken) || '';
            } catch (e) {}
            if (idToken) {
              REST_TOKEN_CACHE[cacheKey] = { token: idToken, passcode: pin, expiresAt: Date.now() + 45 * 60 * 1000 };
            }
            return { ok: true, alreadySynced: true, idToken };
          }
          let inErr = '';
          try {
            const j2 = await signInResp.json();
            inErr = String((j2 && j2.error && j2.error.message) || '');
          } catch (e) {}
          if (inErr === 'TOO_MANY_ATTEMPTS_TRY_LATER') {
            markAuthCooldown(sid, pin, 15 * 60 * 1000, true);
            return { ok: false, reason: 'TOO_MANY_ATTEMPTS_TRY_LATER', detail: inErr, email };
          }
          return { ok: false, reason: 'EMAIL_EXISTS_DIFFERENT_PASSWORD', detail: inErr || 'INVALID_LOGIN_CREDENTIALS', email };
        }
        return { ok: false, reason: errMsg || 'SIGNUP_FAILED', detail: errMsg || '', email };
      } catch (err) {
        return { ok: false, reason: 'NETWORK_ERROR', detail: (err && err.message) || 'NETWORK_ERROR', email };
      }
    }

    // Firebase 同期失敗時の分かりやすい日本語エラー・対処法メッセージ生成（新規追加・編集モーダル共通）
    formatCloudSyncError(syncResult, studentId) {
      const res = (syncResult && typeof syncResult === 'object') ? syncResult : { reason: String(syncResult || '') };
      const sid = String(res.assignedId || res.requestedId || studentId || '').trim();
      const reason = String(res.reason || '').trim();
      const detail = String(res.detail || '').trim();
      const email = sid ? `${sid.toLowerCase()}@haku.local` : '';

      if (reason === 'EMAIL_EXISTS_DIFFERENT_PASSWORD') {
        return {
          reason,
          title: `ID ${sid || '指定ID'} は既に Firebase に別パスワードで登録済みです`,
          action: `過去のテスト登録や古いアカウントがクラウドに残っています。別の空きIDで登録し直すか、Firebase Console（Authentication → Users）で ${email || '該当アカウント'} を削除してから再保存してください。`
        };
      }
      if (reason === 'AUTO_SKIP_EXHAUSTED') {
        const skipped = (Array.isArray(res.autoSkippedIds) && res.autoSkippedIds.length) ? res.autoSkippedIds.join('・') : sid;
        return {
          reason,
          title: `空きIDの自動繰り上げ上限に達しました（クラウドで使用済み: ${skipped}）`,
          action: '次の候補IDへ自動更新しました。このままもう一度「登録する」を押して続きの番号を試すか、Firebase Console（Authentication → Users）で不要なテストIDを削除してください。'
        };
      }
      if (reason === 'TOO_MANY_ATTEMPTS_TRY_LATER') {
        return {
          reason,
          title: 'Firebase の連続アクセス制限により一時ロック中です',
          action: '数分〜15分ほど待ってから、もう一度お試しください。'
        };
      }
      if (reason === 'NETWORK_ERROR' || /failed to fetch|networkerror|load failed|timeout|abort/i.test(reason + ' ' + detail)) {
        return {
          reason: 'NETWORK_ERROR',
          title: '通信エラーにより Firebase に接続できませんでした',
          action: 'インターネット接続を確認のうえ、入力内容はそのままで、もう一度ボタンを押して再試行してください。'
        };
      }
      if (res.authOk === true && res.profileOk === false) {
        return {
          reason: reason || 'PROFILE_SYNC_FAILED',
          title: `ID ${sid} のログイン認証は完了しましたが、名前・言語のクラウド保存に失敗しました`,
          action: `生徒の端末に正しい名前・言語を表示するため、このままもう一度ボタンを押して再同期してください（詳細: ${reason || detail || '要再試行'}）。`
        };
      }
      if (res.authOk === true && res.profileOk === true && res.rosterOk === false) {
        return {
          reason: reason || 'ROSTER_SYNC_FAILED',
          title: `ID ${sid} の生徒登録・言語保存は完了しましたが、先生名簿のクラウド同期のみ失敗しました`,
          action: `生徒はログインできますが、別PCやiPadへ名簿を反映するため、このまま再同期ボタンを押すか、ページを再読み込み後に再保存してください（詳細: ${reason || detail || '要確認'}）。`
        };
      }
      return {
        reason: reason || 'CLOUD_SYNC_FAILED',
        title: `Firebase との同期に失敗しました（${reason || '原因不明'}）`,
        action: '入力内容はこのまま残っています。通信状態を確認のうえ、もう一度お試しください。'
      };
    }

    // 先生のログインセッションを一切切らずに、REST APIで生徒のFirebase Authパスワードを旧→新へ自動更新
    async syncStudentCloudPassword(studentId, oldPasscode, newPasscode) {
      if (isCloudSyncBlocked()) {
        return { ok: true, skipped: true };
      }
      const sid = normalizeStudentIdInput(studentId);
      const oldPin = normalizePasscodeInput(oldPasscode);
      const newPin = normalizePasscodeInput(newPasscode);
      if (!sid || !newPin || sid === 'haku' || sid === 'admin' || typeof authFetch !== 'function') {
        return { ok: false, reason: 'INVALID_ARGS' };
      }
      const cacheKey = sid.toLowerCase();
      const email = `${cacheKey}@haku.local`;
      const newPassword = `haku_${newPin}_sec`;
      clearAuthCooldown(sid, oldPin);
      clearAuthCooldown(sid, newPin);
      delete REST_TOKEN_CACHE[cacheKey];

      // 1) 旧パスコードが分かっていて変更された場合は、旧パスコードでトークン取得→accounts:updateでパスワード更新
      if (oldPin && oldPin !== newPin) {
        try {
          const signInOld = await authFetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password: `haku_${oldPin}_sec`, returnSecureToken: true })
          });
          if (signInOld && signInOld.ok) {
            const oldJson = await signInOld.json();
            if (oldJson && oldJson.idToken) {
              const updResp = await authFetch(`https://identitytoolkit.googleapis.com/v1/accounts:update?key=${firebaseConfig.apiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ idToken: oldJson.idToken, password: newPassword, returnSecureToken: true })
              });
              if (updResp && updResp.ok) {
                let freshToken = '';
                try {
                  const uj = await updResp.json();
                  freshToken = (uj && uj.idToken) || '';
                } catch (e) {}
                if (freshToken) {
                  REST_TOKEN_CACHE[cacheKey] = { token: freshToken, passcode: newPin, expiresAt: Date.now() + 45 * 60 * 1000 };
                }
                return { ok: true, updated: true, idToken: freshToken };
              }
            }
          }
        } catch (e) {}
      }

      // 2) 既に新パスコードで通るか確認
      try {
        const signInNew = await authFetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password: newPassword, returnSecureToken: true })
        });
        if (signInNew && signInNew.ok) {
          let idToken = '';
          try {
            const nj = await signInNew.json();
            idToken = (nj && nj.idToken) || '';
          } catch (e) {}
          if (idToken) {
            REST_TOKEN_CACHE[cacheKey] = { token: idToken, passcode: newPin, expiresAt: Date.now() + 45 * 60 * 1000 };
          }
          return { ok: true, alreadySynced: true, idToken };
        }
        let errMsg = '';
        try {
          const ej = await signInNew.json();
          errMsg = String((ej && ej.error && ej.error.message) || '');
        } catch (e) {}
        if (errMsg === 'TOO_MANY_ATTEMPTS_TRY_LATER') {
          markAuthCooldown(sid, newPin, 15 * 60 * 1000, true);
          return { ok: false, reason: 'TOO_MANY_ATTEMPTS_TRY_LATER', email };
        }
      } catch (e) {
        return { ok: false, reason: 'NETWORK_ERROR', detail: (e && e.message) || 'NETWORK_ERROR', email };
      }

      // 3) まだFirebase Authに未作成なら新規作成を試行
      return await this.provisionStudentCloudAuth(sid, newPin);
    }

    // 先生名簿の差分マップ生成（新規追加生徒・編集済みマスター生徒・削除記録のみを軽量保存）
    buildLocalTeacherRosterMap() {
      const map = {};
      const list = this.getStudents();
      const deletedMap = getDeletedStudentsMap();
      list.forEach(s => {
        if (!s || !s.id) return;
        const sid = String(s.id).trim();
        const lower = sid.toLowerCase();
        if (lower === 'haku' || lower === 'admin') return;
        if (!isMasterStudentUnchanged(s) || Number(s.updatedAt || 0) > 0) {
          map[sid] = {
            id: sid,
            name: String(s.name || sid),
            lang: String(s.lang || 'en'),
            passcode: normalizePasscodeInput(s.passcode || ''),
            profileNote: String(s.profileNote || ''),
            ...(s.email ? { email: String(s.email) } : {}),
            ...(s.tabitoUid ? { tabitoUid: String(s.tabitoUid) } : {}),
            ...(s.inviteBillingMode ? { inviteBillingMode: String(s.inviteBillingMode) } : {}),
            ...(s.joinedViaInviteAt ? { joinedViaInviteAt: String(s.joinedViaInviteAt) } : {}),
            hidden: !!s.hidden,
            deleted: false,
            updatedAt: Number(s.updatedAt || s.profileUpdatedAt || 1)
          };
        }
      });
      Object.keys(deletedMap).forEach(rawId => {
        const lower = String(rawId || '').toLowerCase();
        if (!lower || lower === 'haku' || lower === 'admin') return;
        const delTs = Number(deletedMap[rawId] || 1);
        const existingKey = Object.keys(map).find(k => k.toLowerCase() === lower);
        if (!existingKey || delTs >= Number((map[existingKey] && map[existingKey].updatedAt) || 0)) {
          if (existingKey && existingKey !== rawId) delete map[existingKey];
          map[rawId] = {
            id: rawId,
            deleted: true,
            updatedAt: delTs
          };
        }
      });
      return map;
    }

    // 先生名簿のLWW（Last-Write-Wins）非破壊マージ
    mergeTeacherRosterMaps(localMap, cloudMap) {
      const loc = (localMap && typeof localMap === 'object') ? localMap : {};
      const cld = (cloudMap && typeof cloudMap === 'object') ? cloudMap : {};
      const merged = {};
      const keySet = new Set([...Object.keys(loc), ...Object.keys(cld)]);
      keySet.forEach(k => {
        if (!k) return;
        const lower = String(k).toLowerCase();
        if (lower === 'haku' || lower === 'admin') return;
        const a = loc[k];
        const b = cld[k];
        if (a && !b) {
          merged[k] = { ...a };
        } else if (!a && b) {
          merged[k] = { ...b };
        } else if (a && b) {
          const tsA = Number(a.updatedAt || 0);
          const tsB = Number(b.updatedAt || 0);
          if (tsB > tsA) {
            merged[k] = { ...a, ...b, deleted: !!b.deleted, updatedAt: tsB };
          } else if (tsA > tsB) {
            merged[k] = { ...b, ...a, deleted: !!a.deleted, updatedAt: tsA };
          } else {
            // 同タイムスタンプ時は非削除を優先しつつ欠損項目を補完
            const winner = (a.deleted && !b.deleted) ? b : a;
            const loser = (winner === a) ? b : a;
            merged[k] = {
              ...loser,
              ...winner,
              name: winner.name || loser.name || k,
              lang: winner.lang || loser.lang || 'en',
              passcode: winner.passcode || loser.passcode || '',
              profileNote: (winner.profileNote !== undefined && winner.profileNote !== '') ? winner.profileNote : (loser.profileNote || ''),
              deleted: !!winner.deleted,
              updatedAt: Math.max(tsA, tsB)
            };
          }
        }
      });
      return merged;
    }

    // マージ済み先生名簿をローカル(haku_students / haku_deleted_students)へ反映
    applyMergedRosterToLocal(mergedMap) {
      if (!mergedMap || typeof mergedMap !== 'object') return false;
      const beforeStudentsJson = localStorage.getItem(STORAGE_KEY_STUDENTS_LIST) || '';
      const beforeDeletedJson = localStorage.getItem(STORAGE_KEY_DELETED_STUDENTS) || '';

      const currentList = this.getStudents().map(s => ({ ...s }));
      const nextDeleted = { ...getDeletedStudentsMap() };
      const byLower = new Map();
      currentList.forEach(s => {
        if (s && s.id) byLower.set(String(s.id).toLowerCase(), s);
      });

      Object.keys(mergedMap).forEach(sid => {
        const entry = mergedMap[sid];
        if (!entry) return;
        const idStr = String(entry.id || sid).trim();
        const lower = idStr.toLowerCase();
        if (!idStr || lower === 'haku' || lower === 'admin') return;
        const ts = Number(entry.updatedAt || 1);

        if (entry.deleted) {
          const cur = byLower.get(lower);
          const curTs = Number((cur && (cur.updatedAt || cur.profileUpdatedAt)) || 0);
          if (!cur || ts >= curTs) {
            byLower.delete(lower);
            nextDeleted[lower] = Math.max(Number(nextDeleted[lower] || 0), ts);
          }
        } else {
          delete nextDeleted[lower];
          const prev = byLower.get(lower);
          const def = DEFAULT_STUDENTS.find(d => String(d.id).toLowerCase() === lower);
          const mergedStu = {
            ...(def || {}),
            ...(prev || {}),
            id: idStr,
            name: String(entry.name || (prev && prev.name) || (def && def.name) || idStr),
            lang: String(entry.lang || (prev && prev.lang) || (def && def.lang) || 'en'),
            passcode: normalizePasscodeInput(entry.passcode || (prev && prev.passcode) || (def && def.passcode) || ''),
            profileNote: (entry.profileNote !== undefined) ? String(entry.profileNote) : String((prev && prev.profileNote) || ''),
            email: entry.email || (prev && prev.email) || '',
            tabitoUid: entry.tabitoUid || (prev && prev.tabitoUid) || '',
            inviteBillingMode: entry.inviteBillingMode || (prev && prev.inviteBillingMode) || '',
            joinedViaInviteAt: entry.joinedViaInviteAt || (prev && prev.joinedViaInviteAt) || '',
            hidden: typeof entry.hidden === 'boolean' ? entry.hidden : !!(prev && prev.hidden),
            updatedAt: ts,
            profileUpdatedAt: Math.max(Number((prev && prev.profileUpdatedAt) || 0), ts)
          };
          byLower.set(lower, mergedStu);
        }
      });

      const nextList = Array.from(byLower.values());
      const nextStudentsJson = JSON.stringify(nextList);
      const nextDeletedJson = JSON.stringify(nextDeleted);
      const changed = (nextStudentsJson !== beforeStudentsJson) || (nextDeletedJson !== beforeDeletedJson);

      if (changed) {
        try { localStorage.setItem(STORAGE_KEY_STUDENTS_LIST, nextStudentsJson); } catch (e) {}
        saveDeletedStudentsMap(nextDeleted);
        if (Array.isArray(window.INITIAL_STUDENTS)) {
          window.INITIAL_STUDENTS = nextList.map(s => ({ ...s }));
        }
        this.refreshCurrentStudent();
        this.broadcastAuthSync();
        this.notify();
        this.updateAllHeaderUI();
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          try { window.dispatchEvent(new CustomEvent('haku-roster-synced', { detail: { students: nextList } })); } catch (e) {}
        }
      }
      return changed;
    }

    // 先生名簿を Firestore students/haku の teacherRoster フィールドへ pre-merge 非破壊同期（他端末・キャッシュ削除でも消えない）
    async syncTeacherRosterToCloud() {
      if (isCloudSyncBlocked()) {
        return { ok: true, skipped: true };
      }
      if (!this.hasTeacherSession()) {
        return { ok: false, reason: 'NOT_TEACHER' };
      }
      const token = await this.getTeacherRestIdToken();
      if (!token) {
        return { ok: false, reason: 'NO_TEACHER_TOKEN' };
      }
      const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/haku`;
      let cloudRoster = {};
      let preReadOk = false;
      try {
        const getResp = await authFetch(baseUrl, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (getResp && getResp.ok) {
          preReadOk = true;
          const doc = fromFsDoc(await getResp.json());
          if (doc && doc.teacherRoster && typeof doc.teacherRoster === 'object') {
            cloudRoster = doc.teacherRoster;
          }
        } else if (getResp && getResp.status === 404) {
          preReadOk = true;
        }
      } catch (e) {}
      if (!preReadOk) {
        return { ok: false, reason: 'PRE_MERGE_READ_FAILED' };
      }

      const localRoster = this.buildLocalTeacherRosterMap();
      const mergedRoster = this.mergeTeacherRosterMaps(localRoster, cloudRoster);
      this.applyMergedRosterToLocal(mergedRoster);

      try {
        const patchResp = await authFetch(`${baseUrl}?updateMask.fieldPaths=teacherRoster`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            fields: {
              teacherRoster: toFsValue(mergedRoster)
            }
          })
        });
        if (patchResp && patchResp.ok) {
          this._lastRosterSyncTs = Date.now();
          return { ok: true, count: Object.keys(mergedRoster).length };
        }
        let errMsg = '';
        try {
          const ej = await patchResp.json();
          errMsg = String((ej && ej.error && ej.error.message) || '');
        } catch (e) {}
        return { ok: false, reason: errMsg || `HTTP_${patchResp ? patchResp.status : 'ERR'}` };
      } catch (err) {
        return { ok: false, reason: (err && err.message) || 'ROSTER_PATCH_ERROR' };
      }
    }

    // 先生ログイン時・他端末・キャッシュ消去後に Firestore students/haku から teacherRoster を自動復元
    async syncTeacherRosterFromCloud(options = {}) {
      if (isCloudSyncBlocked() || !this.hasTeacherSession()) {
        return { ok: false, skipped: true };
      }
      const now = Date.now();
      if (!options.force && (now - (this._lastRosterSyncTs || 0)) < 15000) {
        return { ok: true, throttled: true };
      }
      if (this._rosterSyncInFlight) return this._rosterSyncInFlight;

      this._rosterSyncInFlight = (async () => {
        try {
          const token = await this.getTeacherRestIdToken();
          if (!token) return { ok: false, reason: 'NO_TEACHER_TOKEN' };
          const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/haku`;
          const getResp = await authFetch(baseUrl, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (!getResp) return { ok: false, reason: 'NETWORK_ERROR' };
          if (getResp.status === 404) {
            this._lastRosterSyncTs = Date.now();
            const localRoster = this.buildLocalTeacherRosterMap();
            if (Object.keys(localRoster).length > 0) {
              await this.syncTeacherRosterToCloud();
            }
            return { ok: true, changed: false };
          }
          if (!getResp.ok) {
            return { ok: false, reason: `HTTP_${getResp.status}` };
          }
          const doc = fromFsDoc(await getResp.json());
          const cloudRoster = (doc && doc.teacherRoster && typeof doc.teacherRoster === 'object') ? doc.teacherRoster : {};
          if (doc && Array.isArray(doc.teacherNotifications)) {
            this.applyTeacherNotificationsFromCloud(doc.teacherNotifications);
          }
          if (doc && doc.teacherPrefs && typeof doc.teacherPrefs === 'object') {
            try {
              const localPrefs = this.buildLocalTeacherPrefsSnapshot();
              const mergedPrefs = this.mergeTeacherPrefs(localPrefs, doc.teacherPrefs);
              this.applyMergedTeacherPrefsToLocal(mergedPrefs);
            } catch (_) {}
          }
          const localRoster = this.buildLocalTeacherRosterMap();
          const mergedRoster = this.mergeTeacherRosterMaps(localRoster, cloudRoster);
          const changed = this.applyMergedRosterToLocal(mergedRoster);
          this._lastRosterSyncTs = Date.now();
          if (typeof this.fetchStudentsSubmissionsFromCloud === 'function') {
            this.fetchStudentsSubmissionsFromCloud().catch(() => {});
          }

          // ローカルにのみ存在する追加・編集があればクラウドへも押し上げる
          const needsPush = Object.keys(mergedRoster).some(k => {
            const c = cloudRoster[k];
            const m = mergedRoster[k];
            return !c || Number(m.updatedAt || 0) > Number(c.updatedAt || 0) || !!m.deleted !== !!c.deleted;
          });
          if (needsPush) {
            await authFetch(`${baseUrl}?updateMask.fieldPaths=teacherRoster`, {
              method: 'PATCH',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                fields: {
                  teacherRoster: toFsValue(mergedRoster)
                }
              })
            }).catch(() => {});
          }
          return { ok: true, changed };
        } catch (err) {
          return { ok: false, reason: (err && err.message) || 'ROSTER_PULL_ERROR' };
        } finally {
          this._rosterSyncInFlight = null;
        }
      })();
      return this._rosterSyncInFlight;
    }

    // 先生向け新着通知（招待リンク参加・データ引き継ぎ完了など）をローカル保存＆取得＆既読化
    applyTeacherNotificationsFromCloud(cloudNotifs) {
      if (!Array.isArray(cloudNotifs)) return false;
      const cleaned = cloudNotifs
        .filter(n => n && typeof n === 'object' && n.id)
        .slice(0, 50);
      const prevJson = localStorage.getItem(STORAGE_KEY_TEACHER_NOTIFICATIONS) || '';
      const nextJson = JSON.stringify(cleaned);
      if (nextJson === prevJson) return false;
      try { localStorage.setItem(STORAGE_KEY_TEACHER_NOTIFICATIONS, nextJson); } catch (e) {}
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try { window.dispatchEvent(new CustomEvent('haku-notifications-synced', { detail: { notifications: cleaned } })); } catch (e) {}
      }
      return true;
    }

    getTeacherNotifications() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_TEACHER_NOTIFICATIONS);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(n => n && typeof n === 'object' && n.id);
      } catch (e) {
        return [];
      }
    }

    getUnreadTeacherNotificationCount() {
      return this.getTeacherNotifications().filter(n => !n.read).length;
    }

    getLocalNotifReadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_TEACHER_LOCAL_NOTIF_READ);
        if (!raw) return { markedAllAt: 0, items: {} };
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return { markedAllAt: 0, items: {} };
        return {
          markedAllAt: Number(parsed.markedAllAt || 0) || 0,
          items: (parsed.items && typeof parsed.items === 'object') ? parsed.items : {}
        };
      } catch (e) {
        return { markedAllAt: 0, items: {} };
      }
    }

    isLocalTeacherNotifUnread(notifId, rawTs = 0) {
      const id = String(notifId || '').trim();
      if (!id) return false;
      const st = this.getLocalNotifReadState();
      const itemReadAt = Number((st.items && st.items[id]) || 0) || 0;
      const readAt = Math.max(Number(st.markedAllAt || 0) || 0, itemReadAt);
      if (readAt <= 0) return true;
      const tsNum = Number(rawTs || 0) || 0;
      return tsNum > 0 && tsNum > readAt;
    }

    markLocalTeacherNotifsRead(itemsOrId = null, opts = {}) {
      const st = this.getLocalNotifReadState();
      const now = Date.now();
      const markAll = !!opts.markAll || itemsOrId === null;
      if (markAll) {
        st.markedAllAt = Math.max(now, Number(st.markedAllAt || 0) || 0);
      }
      const list = Array.isArray(itemsOrId)
        ? itemsOrId
        : (itemsOrId ? [itemsOrId] : []);
      list.forEach((entry) => {
        if (!entry) return;
        const id = typeof entry === 'string' ? entry : String(entry.id || '');
        const rawTs = (typeof entry === 'object' && entry !== null) ? (Number(entry.rawTs || 0) || 0) : 0;
        if (!id) return;
        st.items[id] = Math.max(now, rawTs, Number(st.items[id] || 0) || 0);
      });
      // 上限保護（最新400件の既読IDを保持）
      const keys = Object.keys(st.items);
      if (keys.length > 400) {
        keys.sort((a, b) => (Number(st.items[b] || 0) - Number(st.items[a] || 0)));
        const trimmed = {};
        keys.slice(0, 400).forEach(k => { trimmed[k] = st.items[k]; });
        st.items = trimmed;
      }
      try { localStorage.setItem(STORAGE_KEY_TEACHER_LOCAL_NOTIF_READ, JSON.stringify(st)); } catch (e) {}
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try { window.dispatchEvent(new CustomEvent('haku-notifications-synced', { detail: { localReadState: st } })); } catch (e) {}
      }
      return { ok: true, state: st };
    }

    getTotalUnreadTeacherNotificationCount() {
      let total = this.getUnreadTeacherNotificationCount();
      try {
        const allStudents = (typeof this.getStudents === 'function')
          ? this.getStudents().filter((s) => s && s.id && s.id !== 'haku' && s.id !== 'admin')
          : [];
        allStudents.forEach((stu) => {
          const sid = String(stu.id);
          try {
            const subItems = this.getUnifiedStudentSubmissionItems(sid);
            subItems.forEach((it) => {
              if (!it || !it.notifId) return;
              if (this.isLocalTeacherNotifUnread(it.notifId, it.rawTs || 0)) total += 1;
            });
          } catch (_) {}
          try {
            const metaRaw = localStorage.getItem('haku_mylist_meta_' + sid);
            if (metaRaw) {
              const metaObj = JSON.parse(metaRaw);
              let qaCnt = 0;
              Object.entries(metaObj || {}).forEach(([wid, m]) => {
                if (qaCnt >= 2 || !m || typeof m !== 'object') return;
                if (m.status === 'question' || m.status === 'ask_teacher' || m.askTeacher === true) {
                  qaCnt += 1;
                  const id = `qa_${sid}_${wid}`;
                  const rawTs = Number(m.updatedAt || 0) || 0;
                  if (this.isLocalTeacherNotifUnread(id, rawTs)) total += 1;
                }
              });
            }
          } catch (_) {}
        });
      } catch (_) {}
      return total;
    }

    async markAllTeacherNotificationsRead(localItems = null) {
      this.markLocalTeacherNotifsRead(localItems, { markAll: true });
      return this.markTeacherNotificationsRead(null);
    }

    async markTeacherNotificationsRead(targetNotifId = null) {
      const list = this.getTeacherNotifications();
      let changed = false;
      const next = list.map(n => {
        if (!n.read && (!targetNotifId || String(n.id) === String(targetNotifId))) {
          changed = true;
          return { ...n, read: true };
        }
        return n;
      });
      if (!changed) return { ok: true, changed: false };
      try { localStorage.setItem(STORAGE_KEY_TEACHER_NOTIFICATIONS, JSON.stringify(next)); } catch (e) {}
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try { window.dispatchEvent(new CustomEvent('haku-notifications-synced', { detail: { notifications: next } })); } catch (e) {}
      }
      if (!isCloudSyncBlocked() && this.hasTeacherSession()) {
        try {
          const token = await this.getTeacherRestIdToken();
          if (token) {
            const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/haku`;
            // Pre-merge with latest cloud notifications so newly arrived Worker invite/migration notifications are never overwritten
            let mergedNotifs = next;
            try {
              const getResp = await authFetch(`${baseUrl}?mask.fieldPaths=teacherNotifications`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
              });
              if (getResp && getResp.ok) {
                const doc = fromFsDoc(await getResp.json());
                const cloudList = (doc && Array.isArray(doc.teacherNotifications)) ? doc.teacherNotifications : [];
                const readIdSet = new Set(next.filter(n => n && n.read).map(n => String(n.id)));
                const byId = new Map();
                cloudList.forEach(cn => {
                  if (!cn || !cn.id) return;
                  const cid = String(cn.id);
                  const shouldMarkRead = !targetNotifId || readIdSet.has(cid) || String(targetNotifId) === cid;
                  byId.set(cid, { ...cn, read: Boolean(cn.read || shouldMarkRead) });
                });
                next.forEach(ln => {
                  if (!ln || !ln.id) return;
                  const lid = String(ln.id);
                  if (!byId.has(lid)) byId.set(lid, { ...ln });
                });
                mergedNotifs = Array.from(byId.values())
                  .sort((a, b) => Date.parse(b.createdAtUtc || 0) - Date.parse(a.createdAtUtc || 0))
                  .slice(0, 50);
                try { localStorage.setItem(STORAGE_KEY_TEACHER_NOTIFICATIONS, JSON.stringify(mergedNotifs)); } catch (_) {}
              }
            } catch (_) {}
            await authFetch(`${baseUrl}?updateMask.fieldPaths=teacherNotifications`, {
              method: 'PATCH',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                fields: {
                  teacherNotifications: toFsValue(mergedNotifs)
                }
              })
            }).catch(() => {});
          }
        } catch (e) {}
      }
      return { ok: true, changed: true };
    }

    // 生徒ログイン中、先生による名前・言語の更新をクラウドから生徒端末へ自動反映
    async syncOwnProfileFromCloud(options = {}) {
      if (isCloudSyncBlocked() || this.hasTeacherSession()) return { ok: false, skipped: true };
      const cur = this.currentStudent;
      if (!cur || !cur.id || cur.id === 'haku' || cur.id === 'admin' || cur.id === 'guest' || cur.id === TRIAL_STUDENT_ID) {
        return { ok: false, skipped: true };
      }
      const now = Date.now();
      if (!options.force && (now - (this._lastOwnProfileSyncTs || 0)) < 30000) {
        return { ok: true, throttled: true };
      }
      const sid = String(cur.id);
      const pin = normalizePasscodeInput(cur.passcode || this.getPasscodeForStudent(sid));
      if (!pin) return { ok: false, reason: 'NO_PASSCODE' };
      try {
        const token = await this.getStudentRestIdToken(sid, pin);
        if (!token) return { ok: false, reason: 'NO_TOKEN' };
        const docUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(sid)}`;
        const resp = await authFetch(docUrl, { headers: { 'Authorization': `Bearer ${token}` } });
        this._lastOwnProfileSyncTs = Date.now();
        if (!resp || !resp.ok) return { ok: false, reason: `HTTP_${resp ? resp.status : 'ERR'}` };
        const doc = fromFsDoc(await resp.json());
        if (!doc) return { ok: true, changed: false };

        const fsName = typeof doc.name === 'string' ? doc.name.trim() : '';
        const fsLang = typeof doc.lang === 'string' ? doc.lang.trim() : '';
        const fsProfTs = Number(doc.profileUpdatedAt || 0);
        const localProfTs = Number(cur.profileUpdatedAt || cur.updatedAt || 0);
        const isPlaceholderName = !cur.name || cur.name === `生徒${sid}` || cur.name === `生徒 ${sid}` || cur.name === sid;

        if ((fsName || fsLang) && (fsProfTs > localProfTs || isPlaceholderName)) {
          let changed = false;
          const nextName = fsName || cur.name;
          const nextLang = fsLang || cur.lang || 'en';
          if (nextName !== cur.name || nextLang !== cur.lang || fsProfTs > localProfTs) {
            const list = this.getStudents().map(s => ({ ...s }));
            const idx = list.findIndex(s => s && String(s.id).toLowerCase() === sid.toLowerCase());
            const updatedObj = {
              ...(idx >= 0 ? list[idx] : cur),
              id: sid,
              name: nextName,
              lang: nextLang,
              passcode: pin,
              profileUpdatedAt: Math.max(localProfTs, fsProfTs || Date.now())
            };
            if (idx >= 0) list[idx] = updatedObj;
            else list.push(updatedObj);
            try { localStorage.setItem(STORAGE_KEY_STUDENTS_LIST, JSON.stringify(list)); } catch (e) {}
            this.currentStudent = { ...updatedObj };
            changed = true;
            this.broadcastAuthSync();
            this.notify();
            this.updateAllHeaderUI();
            if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
              try { window.dispatchEvent(new CustomEvent('haku-roster-synced', { detail: { students: list } })); } catch (e) {}
            }
          }
          return { ok: true, changed };
        }
        return { ok: true, changed: false };
      } catch (e) {
        return { ok: false, reason: (e && e.message) || 'PROFILE_PULL_ERROR' };
      }
    }

    _commitStudentLocally(studentObj, skippedIds = []) {
      const stu = { ...studentObj };
      const sidLower = String(stu.id || '').toLowerCase();
      const now = Number(stu.updatedAt || Date.now());
      const list = this.getStudents().map(s => ({ ...s }));
      const deletedMap = getDeletedStudentsMap();
      if (deletedMap[sidLower]) {
        delete deletedMap[sidLower];
      }
      if (Array.isArray(skippedIds) && skippedIds.length) {
        const localIds = new Set(list.filter(s => s && s.id).map(s => String(s.id).toLowerCase()));
        skippedIds.forEach(rawSkip => {
          const skLower = String(rawSkip || '').trim().toLowerCase();
          if (skLower && skLower !== 'haku' && skLower !== 'admin' && skLower !== sidLower && !localIds.has(skLower)) {
            deletedMap[skLower] = now;
          }
        });
      }
      saveDeletedStudentsMap(deletedMap);

      const existingIdx = list.findIndex(s => s && String(s.id).toLowerCase() === sidLower);
      if (existingIdx >= 0) {
        list[existingIdx] = { ...list[existingIdx], ...stu };
      } else {
        list.push(stu);
      }
      try {
        localStorage.setItem(STORAGE_KEY_STUDENTS_LIST, JSON.stringify(list));
      } catch (e) {}
      if (Array.isArray(window.INITIAL_STUDENTS)) {
        const initIdx = window.INITIAL_STUDENTS.findIndex(s => s && String(s.id).toLowerCase() === sidLower);
        if (initIdx >= 0) window.INITIAL_STUDENTS[initIdx] = { ...stu };
        else window.INITIAL_STUDENTS.push({ ...stu });
      }
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try { window.dispatchEvent(new CustomEvent('haku-roster-synced', { detail: { students: list } })); } catch (e) {}
      }
      return stu;
    }

    _recordOccupiedSkippedIds(skippedIds, ts) {
      if (!Array.isArray(skippedIds) || !skippedIds.length) return;
      const now = Number(ts || Date.now());
      const localIds = new Set(this.getStudents().filter(s => s && s.id).map(s => String(s.id).toLowerCase()));
      const deletedMap = getDeletedStudentsMap();
      let changed = false;
      skippedIds.forEach(rawSkip => {
        const skLower = String(rawSkip || '').trim().toLowerCase();
        if (skLower && skLower !== 'haku' && skLower !== 'admin' && !localIds.has(skLower)) {
          if (!deletedMap[skLower]) {
            deletedMap[skLower] = now;
            changed = true;
          }
        }
      });
      if (changed) saveDeletedStudentsMap(deletedMap);
    }

    _pickNextAvailableNumericId(currentId, extraOccupiedSet) {
      const n = parseInt(String(currentId || ''), 10);
      if (isNaN(n)) return '';
      const occupied = new Set();
      this.getStudents().forEach(s => { if (s && s.id) occupied.add(String(s.id).toLowerCase()); });
      DEFAULT_STUDENTS.forEach(s => { if (s && s.id) occupied.add(String(s.id).toLowerCase()); });
      Object.keys(getDeletedStudentsMap()).forEach(k => { if (k) occupied.add(String(k).toLowerCase()); });
      if (extraOccupiedSet) {
        extraOccupiedSet.forEach(k => { if (k) occupied.add(String(k).toLowerCase()); });
      }
      let nextNum = n + 1;
      for (let guard = 0; guard < 500; guard++) {
        const cand = String(nextNum).padStart(4, '0');
        if (!occupied.has(cand.toLowerCase())) return cand;
        nextNum++;
      }
      return String(nextNum).padStart(4, '0');
    }

    addStudent(payload) {
      const data = payload || {};
      const name = String(data.name || '').trim();
      if (!name) return null;
      const now = Date.now();
      const requestedId = normalizeStudentIdInput(data.id || this.getNextStudentId());
      const lang = String(data.lang || 'en').trim() || 'en';
      const passcode = normalizePasscodeInput(data.passcode || String(Math.floor(1000 + Math.random() * 9000)));
      const profileNote = String(data.profileNote || '').trim();
      const deferLocalUntilAuth = !!data.deferLocalUntilAuth;
      const allowAutoSkip = (typeof data.autoSkipOccupiedId === 'boolean') ? data.autoSkipOccupiedId : deferLocalUntilAuth;
      const maxAutoSkip = Number.isInteger(data.maxAutoSkipAttempts) && data.maxAutoSkipAttempts >= 0
        ? data.maxAutoSkipAttempts
        : MAX_AUTO_SKIP_STUDENT_ID;

      const newStu = {
        id: requestedId,
        name: name,
        lang: lang,
        passcode: passcode,
        profileNote: profileNote,
        hidden: false,
        updatedAt: now,
        profileUpdatedAt: now
      };

      if (!deferLocalUntilAuth) {
        this._commitStudentLocally(newStu);
      }

      // ① 生徒のFirebase Auth作成（自動採番ID衝突時は壊れたまま登録せず自動で次の空きIDへ繰り上げ）
      // ② 確定IDをローカル登録＆生徒本人RESTトークンでFirestoreへ名前・言語を確実保存
      // ③ 先生名簿(teacherRoster)をクラウドへ自動同期
      newStu._cloudSyncPromise = (async () => {
        try {
          let candidateId = requestedId;
          const autoSkippedIds = [];
          const triedSet = new Set();
          const isNumericCandidate = /^\d{1,6}$/.test(requestedId);
          const alreadyExistsLocally = this.getStudents().some(s => s && String(s.id).toLowerCase() === requestedId.toLowerCase());
          const canAutoSkip = allowAutoSkip && isNumericCandidate && !alreadyExistsLocally;

          let prov = null;
          const maxTries = canAutoSkip ? (maxAutoSkip + 1) : 1;
          for (let attempt = 0; attempt < maxTries; attempt++) {
            triedSet.add(candidateId.toLowerCase());
            prov = await this.provisionStudentCloudAuth(candidateId, passcode);
            if (prov && prov.ok) break;
            if (canAutoSkip && prov && prov.reason === 'EMAIL_EXISTS_DIFFERENT_PASSWORD') {
              autoSkippedIds.push(candidateId);
              if (attempt < maxTries - 1) {
                const nextCand = this._pickNextAvailableNumericId(candidateId, triedSet);
                if (!nextCand) break;
                candidateId = nextCand;
                continue;
              }
              // 上限回数すべてクラウド側で既存使用済み
              this._recordOccupiedSkippedIds(autoSkippedIds, now);
              const nextSuggestedId = this._pickNextAvailableNumericId(candidateId, triedSet) || this.getNextStudentId();
              const errRes = {
                ok: false,
                authOk: false,
                profileOk: false,
                rosterOk: false,
                student: null,
                requestedId: requestedId,
                assignedId: '',
                nextSuggestedId: nextSuggestedId,
                autoSkippedIds: autoSkippedIds,
                reason: 'AUTO_SKIP_EXHAUSTED',
                detail: (prov && prov.detail) || 'EMAIL_EXISTS_DIFFERENT_PASSWORD'
              };
              errRes.errorInfo = this.formatCloudSyncError(errRes, candidateId);
              return errRes;
            }
            break;
          }

          if (!prov || prov.ok === false) {
            if (autoSkippedIds.length) {
              this._recordOccupiedSkippedIds(autoSkippedIds, now);
            }
            if (!deferLocalUntilAuth && this.hasTeacherSession()) {
              this.syncTeacherRosterToCloud().catch(() => {});
            }
            const errReason = (prov && prov.reason) || 'AUTH_PROVISION_FAILED';
            const errDetail = (prov && prov.detail) || '';
            const nextSuggestedId = autoSkippedIds.length
              ? (this._pickNextAvailableNumericId(candidateId, triedSet) || this.getNextStudentId())
              : candidateId;
            const errRes = {
              ok: false,
              authOk: false,
              profileOk: false,
              rosterOk: false,
              student: deferLocalUntilAuth ? null : newStu,
              requestedId: requestedId,
              assignedId: '',
              nextSuggestedId: nextSuggestedId,
              autoSkippedIds: autoSkippedIds,
              reason: errReason,
              detail: errDetail
            };
            errRes.errorInfo = this.formatCloudSyncError(errRes, candidateId);
            return errRes;
          }

          const assignedId = candidateId;
          newStu.id = assignedId;
          const finalStu = deferLocalUntilAuth
            ? this._commitStudentLocally({
                id: assignedId,
                name: name,
                lang: lang,
                passcode: passcode,
                profileNote: profileNote,
                hidden: false,
                updatedAt: now,
                profileUpdatedAt: now
              }, autoSkippedIds)
            : newStu;

          const profRes = await this.writeStudentProfileToFirestoreRest(assignedId, {
            id: assignedId,
            name: name,
            lang: lang,
            profileNote: profileNote,
            hidden: false,
            profileUpdatedAt: now
          }, prov.idToken, passcode);
          let rosterRes = { ok: true, skipped: true };
          if (this.hasTeacherSession()) {
            rosterRes = await this.syncTeacherRosterToCloud();
          }
          const profileOk = !!(profRes && profRes.ok);
          const rosterOk = !!(rosterRes && rosterRes.ok);
          const allOk = !!(prov.ok && profileOk && rosterOk);
          const failReason = !profileOk
            ? ((profRes && profRes.reason) || 'PROFILE_SYNC_FAILED')
            : (!rosterOk ? ((rosterRes && rosterRes.reason) || 'ROSTER_SYNC_FAILED') : '');
          const out = {
            ok: allOk,
            authOk: !!prov.ok,
            profileOk: profileOk,
            rosterOk: rosterOk,
            student: finalStu,
            requestedId: requestedId,
            assignedId: assignedId,
            autoSkippedIds: autoSkippedIds,
            reason: failReason,
            detail: !profileOk ? ((profRes && profRes.reason) || '') : (!rosterOk ? ((rosterRes && rosterRes.reason) || '') : '')
          };
          if (!allOk) {
            out.errorInfo = this.formatCloudSyncError(out, assignedId);
          }
          return out;
        } catch (err) {
          const errRes = {
            ok: false,
            authOk: false,
            profileOk: false,
            rosterOk: false,
            student: deferLocalUntilAuth ? null : newStu,
            requestedId: requestedId,
            assignedId: '',
            autoSkippedIds: [],
            reason: 'NETWORK_ERROR',
            detail: (err && err.message) || 'PROVISION_ERROR'
          };
          errRes.errorInfo = this.formatCloudSyncError(errRes, requestedId);
          return errRes;
        }
      })();
      return newStu;
    }

    updateStudentProfile(studentId, patch) {
      const sid = normalizeStudentIdInput(studentId);
      if (!sid || sid === 'haku' || sid === 'admin') return null;
      const p = patch || {};
      const now = Date.now();
      const list = this.getStudents().map(s => ({ ...s }));
      let target = list.find(s => String(s.id).toLowerCase() === sid.toLowerCase());
      if (!target) {
        const def = DEFAULT_STUDENTS.find(s => String(s.id).toLowerCase() === sid.toLowerCase());
        target = def ? { ...def } : { id: sid, name: sid, lang: 'en', passcode: '' };
        list.push(target);
      }
      const oldPasscode = normalizePasscodeInput(target.passcode || '');
      if (typeof p.name === 'string' && p.name.trim()) target.name = p.name.trim();
      if (typeof p.lang === 'string' && p.lang.trim()) target.lang = p.lang.trim();
      if (typeof p.passcode === 'string' && normalizePasscodeInput(p.passcode)) {
        target.passcode = normalizePasscodeInput(p.passcode);
      }
      if (typeof p.profileNote === 'string') target.profileNote = p.profileNote;
      if (typeof p.hidden === 'boolean') target.hidden = p.hidden;
      target.updatedAt = now;
      target.profileUpdatedAt = now;

      try {
        localStorage.setItem(STORAGE_KEY_STUDENTS_LIST, JSON.stringify(list));
      } catch (e) {}
      if (Array.isArray(window.INITIAL_STUDENTS)) {
        const initTarget = window.INITIAL_STUDENTS.find(s => s && String(s.id).toLowerCase() === sid.toLowerCase());
        if (initTarget) Object.assign(initTarget, target);
      }

      // ① パスコード変更時はFirebase Auth更新（未変更時も生徒トークン取得・未作成なら作成）
      // ② 生徒本人のRESTトークンでFirestore students/{sid} へ名前・言語・メモ・非表示を確実保存
      // ③ 先生名簿をクラウドへ自動同期
      target._cloudSyncPromise = (async () => {
        try {
          let authRes = { ok: true, idToken: '' };
          if (target.passcode && target.passcode !== oldPasscode) {
            if (typeof window !== 'undefined' && window.UserProgress && typeof window.UserProgress.clearRestTokenForStudent === 'function') {
              window.UserProgress.clearRestTokenForStudent(sid);
            }
            authRes = await this.syncStudentCloudPassword(sid, oldPasscode, target.passcode);
          } else if (target.passcode) {
            authRes = await this.provisionStudentCloudAuth(sid, target.passcode);
          }
          if (!authRes || authRes.ok === false) {
            if (this.hasTeacherSession()) {
              this.syncTeacherRosterToCloud().catch(() => {});
            }
            const errRes = {
              ok: false,
              authOk: false,
              profileOk: false,
              rosterOk: false,
              assignedId: sid,
              reason: (authRes && authRes.reason) || 'PASSWORD_SYNC_FAILED',
              detail: (authRes && authRes.detail) || ''
            };
            errRes.errorInfo = this.formatCloudSyncError(errRes, sid);
            return errRes;
          }
          const profRes = await this.writeStudentProfileToFirestoreRest(sid, {
            id: sid,
            name: target.name,
            lang: target.lang,
            profileNote: target.profileNote || '',
            hidden: !!target.hidden,
            profileUpdatedAt: now
          }, authRes.idToken, target.passcode);
          let rosterRes = { ok: true, skipped: true };
          if (this.hasTeacherSession()) {
            rosterRes = await this.syncTeacherRosterToCloud();
          }
          const profileOk = !!(profRes && profRes.ok);
          const rosterOk = !!(rosterRes && rosterRes.ok);
          const allOk = !!(authRes.ok && profileOk && rosterOk);
          const failReason = !profileOk
            ? ((profRes && profRes.reason) || 'PROFILE_SYNC_FAILED')
            : (!rosterOk ? ((rosterRes && rosterRes.reason) || 'ROSTER_SYNC_FAILED') : '');
          const out = {
            ok: allOk,
            authOk: !!authRes.ok,
            profileOk: profileOk,
            rosterOk: rosterOk,
            assignedId: sid,
            reason: failReason,
            detail: !profileOk ? ((profRes && profRes.reason) || '') : (!rosterOk ? ((rosterRes && rosterRes.reason) || '') : '')
          };
          if (!allOk) {
            out.errorInfo = this.formatCloudSyncError(out, sid);
          }
          return out;
        } catch (err) {
          const errRes = {
            ok: false,
            authOk: false,
            profileOk: false,
            rosterOk: false,
            assignedId: sid,
            reason: 'NETWORK_ERROR',
            detail: (err && err.message) || 'PROFILE_UPDATE_ERROR'
          };
          errRes.errorInfo = this.formatCloudSyncError(errRes, sid);
          return errRes;
        }
      })();

      this.refreshCurrentStudent();
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try { window.dispatchEvent(new CustomEvent('haku-roster-synced', { detail: { students: list } })); } catch (e) {}
      }
      return target;
    }

    deleteStudent(studentId) {
      const sid = String(studentId || '').trim();
      if (!sid || sid === 'haku' || sid === 'admin') return false;
      const now = Date.now();
      const lower = sid.toLowerCase();
      const list = this.getStudents().filter(s => s && String(s.id).toLowerCase() !== lower);
      try {
        localStorage.setItem(STORAGE_KEY_STUDENTS_LIST, JSON.stringify(list));
      } catch (e) {}
      const deletedMap = getDeletedStudentsMap();
      deletedMap[lower] = now;
      saveDeletedStudentsMap(deletedMap);
      delete REST_TOKEN_CACHE[lower];

      if (Array.isArray(window.INITIAL_STUDENTS)) {
        window.INITIAL_STUDENTS = window.INITIAL_STUDENTS.filter(s => s && String(s.id).toLowerCase() !== lower);
      }
      if (this.currentStudent && String(this.currentStudent.id).toLowerCase() === lower) {
        try { localStorage.setItem(STORAGE_KEY_STUDENT_ID, 'haku'); } catch (e) {}
      }
      this.refreshCurrentStudent();
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try { window.dispatchEvent(new CustomEvent('haku-roster-synced', { detail: { students: list } })); } catch (e) {}
      }
      if (this.hasTeacherSession()) {
        this.syncTeacherRosterToCloud().catch(() => {});
      }
      return true;
    }

    getPasscodeForStudent(studentId) {
      if (!studentId || studentId === 'guest' || studentId === TRIAL_STUDENT_ID) return '';
      const lower = String(studentId).toLowerCase();
      const fromList = this.getStudents().find(s => s && String(s.id).toLowerCase() === lower);
      if (fromList && fromList.passcode) return fromList.passcode;
      const fromDefault = DEFAULT_STUDENTS.find(s => String(s.id).toLowerCase() === lower);
      return fromDefault ? fromDefault.passcode : '';
    }

    getTrialLang() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_TRIAL_LANG);
        if (saved && typeof saved === 'string' && saved.trim()) return saved.trim();
      } catch (e) {}
      return 'en';
    }

    setTrialLang(lang, opts = {}) {
      const next = String(lang || '').trim() || 'en';
      try { localStorage.setItem(STORAGE_KEY_TRIAL_LANG, next); } catch (e) {}
      if (this.currentStudent && this.currentStudent.id === TRIAL_STUDENT_ID) {
        this.currentStudent = { ...this.currentStudent, lang: next };
      }
      if (!opts || !opts.silent) {
        this.broadcastAuthSync();
        this.notify();
        this.updateAllHeaderUI();
      }
      return next;
    }

    isTrialMode() {
      return !!(this.hasTeacherSession() && this.currentStudent && this.currentStudent.id === TRIAL_STUDENT_ID);
    }

    enterTrialMode() {
      if (!this.hasTeacherSession()) return null;
      const cur = this.currentStudent;
      if (cur && cur.id && cur.id !== 'haku' && cur.id !== 'admin' && cur.id !== 'guest' && cur.id !== TRIAL_STUDENT_ID) {
        try { localStorage.setItem(STORAGE_KEY_TRIAL_PREV_STUDENT, String(cur.id)); } catch (e) {}
      }
      return this.switchTeacherTargetStudent(TRIAL_STUDENT_ID);
    }

    toggleTrialMode() {
      if (!this.hasTeacherSession()) return null;
      if (this.isTrialMode()) {
        let prevId = '';
        try { prevId = localStorage.getItem(STORAGE_KEY_TRIAL_PREV_STUDENT) || ''; } catch (e) {}
        const roster = this.getStudents().filter(s => s && s.id && s.id !== 'haku' && s.id !== 'admin' && s.id !== TRIAL_STUDENT_ID);
        const foundPrev = prevId ? roster.find(s => String(s.id) === String(prevId)) : null;
        const fallback = foundPrev || roster.find(s => !s.hidden) || roster[0];
        return this.switchTeacherTargetStudent(fallback ? fallback.id : 'haku');
      }
      return this.enterTrialMode();
    }

    resetTrialModeData() {
      const trialKeys = [
        'haku_mylist_trial',
        'haku_mylist_folders_trial',
        'haku_mylist_card_map_trial',
        'haku_mylist_meta_trial',
        'haku_mylist_word_names_trial',
        'haku_known_trial',
        'haku_custom_cards_trial',
        'haku_removed_ids_trial',
        'haku_deck_progress_map_trial',
        'haku_last_opened_material_trial',
        'jlpt_progress_trial',
        'haku_lesson_reviews_trial',
        'haku_student_diaries_trial',
        'haku_student_homework_trial',
        'haku_textbook_favs_trial',
        'haku_pending_lesson_sync_trial'
      ];
      try {
        for (const k of trialKeys) {
          try { localStorage.removeItem(k); } catch (e) {}
          if (typeof window !== 'undefined' && window.TabitoStorage && typeof window.TabitoStorage.removeItem === 'function') {
            try { window.TabitoStorage.removeItem(k).catch(() => {}); } catch (e) {}
          }
        }
        // 念のため末尾が _trial の補助キーもすべてクリア
        const extraKeys = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.endsWith('_trial')) extraKeys.push(k);
        }
        extraKeys.forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
      } catch (e) {}
      try {
        if (typeof window !== 'undefined' && window.UserProgress && typeof window.UserProgress.init === 'function') {
          window.UserProgress.init();
          if (typeof window.UserProgress.notify === 'function') window.UserProgress.notify();
        }
      } catch (e) {}
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try { window.dispatchEvent(new CustomEvent('haku-trial-reset')); } catch (e) {}
      }
      return true;
    }

    refreshCurrentStudent() {
      let studentId = localStorage.getItem(STORAGE_KEY_STUDENT_ID);
      if (studentId === 'haku' || studentId === 'admin') {
        try { localStorage.setItem(STORAGE_KEY_TEACHER_SESSION, 'true'); } catch (e) {}
      }
      // 体験モード（先生ログイン中のみ有効・既存生徒データへ一切書き込みゼロ）
      if (studentId === TRIAL_STUDENT_ID) {
        if (localStorage.getItem(STORAGE_KEY_TEACHER_SESSION) === 'true') {
          this.currentStudent = {
            id: TRIAL_STUDENT_ID,
            name: '体験',
            lang: this.getTrialLang(),
            passcode: '',
            isTrial: true
          };
          this.cloudAuthPromise = Promise.resolve(false);
          return this.currentStudent;
        }
        studentId = null;
        try { localStorage.removeItem(STORAGE_KEY_STUDENT_ID); } catch (e) {}
      }
      // 先生セッションが有効なのに studentId が空なら 'haku' を補完（意図しないログアウト防止）
      if ((!studentId || studentId === 'guest') && localStorage.getItem(STORAGE_KEY_TEACHER_SESSION) === 'true') {
        studentId = 'haku';
        try { localStorage.setItem(STORAGE_KEY_STUDENT_ID, 'haku'); } catch (e) {}
      }
      if (!studentId || studentId === 'guest') {
        this.currentStudent = null;
        this.cloudAuthPromise = Promise.resolve(false);
        return null;
      }

      // 過去バグで「oo3o」等のオー混じりIDに誤ログインしたままの端末を、正規の数字ゼロID（例: 0030）へ自動救済移行
      if (/^[0-9oO]{3,5}$/.test(studentId) && /[oO]/.test(studentId) && /[0-9]/.test(studentId)) {
        const fixedId = normalizeStudentIdInput(studentId);
        if (fixedId && fixedId !== studentId) {
          const matchedMaster = DEFAULT_STUDENTS.find(s => String(s.id).toLowerCase() === fixedId.toLowerCase());
          if (matchedMaster) {
            studentId = matchedMaster.id;
            try { localStorage.setItem(STORAGE_KEY_STUDENT_ID, studentId); } catch (e) {}
          }
        }
      }

      const list = this.getStudents();
      const found = list.find(s => s.id.toLowerCase() === studentId.toLowerCase());
      const fallbackDefault = DEFAULT_STUDENTS.find(s => s.id.toLowerCase() === studentId.toLowerCase());
      if (found) {
        this.currentStudent = {
          ...found,
          lang: found.lang || (fallbackDefault && fallbackDefault.lang) || 'en',
          passcode: found.passcode || (fallbackDefault && fallbackDefault.passcode) || ''
        };
      } else if (fallbackDefault) {
        this.currentStudent = { ...fallbackDefault };
      } else {
        // IDはあるがリストにない場合のフォールバック
        this.currentStudent = { id: studentId, name: `生徒 ${studentId}`, lang: 'en', passcode: '' };
      }

      // ページ遷移・リロード時もFirestore権限エラー(403)が起きないよう自動でCloud Authセッションを確立
      if (this.currentStudent && this.currentStudent.id && this.currentStudent.passcode) {
        const expectedEmail = `${this.currentStudent.id}@haku.local`.toLowerCase();
        const currentEmail = (this.fbAuth && this.fbAuth.currentUser && this.fbAuth.currentUser.email) ? this.fbAuth.currentUser.email.toLowerCase() : '';
        if (currentEmail !== expectedEmail) {
          this.cloudAuthPromise = this.ensureCloudAuth(this.currentStudent.id, this.currentStudent.passcode).catch(() => false);
        } else {
          this.cloudAuthPromise = Promise.resolve(true);
        }
      }
      return this.currentStudent;
    }

    getCurrentStudent() {
      return this.currentStudent;
    }

    // 以前の auth.js の getCurrentUser() との互換性
    getCurrentUser() {
      if (!this.currentStudent) return null;
      return {
        id: this.currentStudent.id,
        name: this.currentStudent.name,
        email: `${this.currentStudent.id}@haku.local`,
        lang: this.currentStudent.lang || 'en',
        isTeacher: this.isTeacher(),
        hasTeacherSession: this.hasTeacherSession(),
        isStudentPreviewMode: this.isStudentPreviewMode()
      };
    }

    isLoggedIn() {
      return !!(this.currentStudent || this.hasTeacherSession());
    }

    // 先生として認証済みか（生徒データを開いていても・生徒目線プレビュー中でも常に true を維持！）
    hasTeacherSession() {
      try {
        if (localStorage.getItem(STORAGE_KEY_TEACHER_SESSION) === 'true') return true;
      } catch (e) {}
      return !!(this.currentStudent && (this.currentStudent.id === 'haku' || this.currentStudent.id === 'admin'));
    }

    // 先生が「👁️ 生徒目線で見る」をONにしているか
    isStudentPreviewMode() {
      if (!this.hasTeacherSession()) return false;
      try {
        return localStorage.getItem(STORAGE_KEY_TEACHER_STUDENT_VIEW) === 'true';
      } catch (e) {
        return false;
      }
    }

    // 先生専用UIを表示すべきか（先生ログイン中 かつ 生徒目線プレビューOFF かつ プレビューモードが先生画面のとき true）
    isTeacher() {
      if (!this.hasTeacherSession()) return false;
      if (this.isStudentPreviewMode()) return false;
      try {
        const savedMode = localStorage.getItem(STORAGE_KEY_TEACHER_PREVIEW_MODE);
        if (savedMode && savedMode !== 'teacher') return false;
      } catch (e) {}
      return true;
    }

    // 先生ログインを維持したまま、全画面の授業対象生徒を1クリックで切り替える（パスコード再入力ゼロ！）
    switchTeacherTargetStudent(targetStudentId) {
      if (!this.hasTeacherSession()) return null;
      const nextId = (targetStudentId && targetStudentId !== 'guest') ? String(targetStudentId).trim() : 'haku';
      if (nextId !== TRIAL_STUDENT_ID && nextId !== 'haku' && nextId !== 'admin') {
        try { localStorage.setItem(STORAGE_KEY_TRIAL_PREV_STUDENT, nextId); } catch (e) {}
      }
      localStorage.setItem(STORAGE_KEY_TEACHER_SESSION, 'true');
      localStorage.setItem(STORAGE_KEY_STUDENT_ID, nextId);
      this.refreshCurrentStudent();
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();
      if (typeof showToast === 'function' && this.currentStudent) {
        const msg = (nextId === TRIAL_STUDENT_ID)
          ? '体験モードに切り替えました（既存生徒のデータ・続き位置には影響しません）'
          : (nextId === 'haku' || nextId === 'admin')
            ? 'ハク先生（生徒未選択）表示に切り替えました'
            : `全画面の授業対象を「${this.currentStudent.name} さん (${nextId})」に切り替えました`;
        showToast(msg);
      }
      return this.currentStudent;
    }

    // 先生専用の4画面プレビューモード取得（先生セッション保持中のみ有効。一般・生徒は常に 'general'）
    getTeacherPreviewMode() {
      if (!this.hasTeacherSession()) return 'general';
      try {
        const saved = localStorage.getItem(STORAGE_KEY_TEACHER_PREVIEW_MODE);
        if (saved === 'teacher' || saved === 'general' || saved === 'student_after' || saved === 'student_before') {
          return saved;
        }
      } catch (e) {}
      return this.isStudentPreviewMode() ? 'general' : 'teacher';
    }

    // 先生専用の4画面プレビュー切替（teacher / student_after / student_before / general）
    setTeacherPreviewMode(mode) {
      if (!this.hasTeacherSession()) return 'general';
      const valid = ['teacher', 'general', 'student_after', 'student_before'];
      const nextMode = valid.includes(mode) ? mode : 'teacher';
      const isNonTeacherView = nextMode !== 'teacher';
      try {
        localStorage.setItem(STORAGE_KEY_TEACHER_PREVIEW_MODE, nextMode);
        localStorage.setItem(STORAGE_KEY_TEACHER_STUDENT_VIEW, isNonTeacherView ? 'true' : 'false');
      } catch (e) {}
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();
      if (typeof showToast === 'function') {
        const labels = {
          teacher: '先生画面に切り替えました',
          student_after: '生徒画面（ログイン後・編集中）に切り替えました',
          student_before: 'ログイン前画面（編集中）に切り替えました',
          general: '通常画面（生徒に表示中）に切り替えました'
        };
        showToast(labels[nextMode] || '表示モードを切り替えました');
      }
      return nextMode;
    }

    // 先生をログアウトさせずに生徒目線プレビューと先生画面を1クリック切替
    toggleStudentViewPreview(forceValue) {
      if (!this.hasTeacherSession()) return false;
      const nextVal = (typeof forceValue === 'boolean') ? forceValue : !this.isStudentPreviewMode();
      localStorage.setItem(STORAGE_KEY_TEACHER_STUDENT_VIEW, nextVal ? 'true' : 'false');
      localStorage.setItem(STORAGE_KEY_TEACHER_PREVIEW_MODE, nextVal ? 'general' : 'teacher');
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();
      if (typeof showToast === 'function') {
        showToast(nextVal
          ? '通常画面（生徒に表示中）に切り替えました'
          : '先生画面に戻りました');
      }
      return nextVal;
    }

    isStudentAfterDraftPreview() {
      return this.hasTeacherSession() && this.getTeacherPreviewMode() === 'student_after';
    }

    isLessonHubVisibleForCurrentUser() {
      if (this.isTeacher() || this.isStudentAfterDraftPreview()) return true;
      if (this.currentStudent && this.currentStudent.id && this.currentStudent.id !== 'guest') {
        return localStorage.getItem('haku_lesson_hub_hidden_v2_' + this.currentStudent.id) !== 'true';
      }
      return false;
    }

    // 全画面共通UI言語（生徒・未ログイン・生徒プレビューはデフォルト 'en'、先生画面はデフォルト 'ja'）
    getUiLang() {
      try {
        if (this.isTeacher()) {
          return localStorage.getItem(STORAGE_KEY_TEACHER_UI_LANG) === 'en' ? 'en' : 'ja';
        }
        return localStorage.getItem(STORAGE_KEY_UI_LANG) === 'ja' ? 'ja' : 'en';
      } catch (e) {
        return this.isTeacher() ? 'ja' : 'en';
      }
    }

    isEnglishUi() {
      return this.getUiLang() === 'en';
    }

    setUiLang(lang) {
      const next = (lang === 'ja') ? 'ja' : 'en';
      try {
        if (this.isTeacher()) {
          localStorage.setItem(STORAGE_KEY_TEACHER_UI_LANG, next);
        } else {
          localStorage.setItem(STORAGE_KEY_UI_LANG, next);
          const raw = localStorage.getItem('haku_student_settings_prefs');
          const prefs = raw ? JSON.parse(raw) : {};
          prefs.uiLang = next;
          localStorage.setItem('haku_student_settings_prefs', JSON.stringify(prefs));
        }
      } catch (e) {}
      this.updateAllHeaderUI();
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try {
          window.dispatchEvent(new CustomEvent('haku-ui-lang-changed', { detail: { lang: next } }));
        } catch (e) {}
      }
      return next;
    }

    onAuthStateChanged(callback) {
      if (typeof callback === 'function') {
        this.listeners.push(callback);
        callback(this.getCurrentUser());
      }
    }

    notify() {
      if (!this.hasTeacherSession() && this.currentStudent && this.currentStudent.id && this.currentStudent.id !== 'haku' && this.currentStudent.id !== 'admin' && this.currentStudent.id !== 'guest') {
        if (!this._presenceHeartbeatTimer && (typeof document === 'undefined' || !document.hidden)) {
          this.startStudentPresenceHeartbeat({ immediate: true });
        }
      } else {
        this.stopStudentPresenceHeartbeat();
      }
      const u = this.getCurrentUser();
      this.listeners.forEach(cb => {
        try { cb(u); } catch(e) { console.error(e); }
      });
    }

    // ログイン画面専用：REST APIで既存アカウントへのサインインのみ検証（未登録IDや打ち間違いで絶対に新規アカウントを自動作成しない！）
    // Firebase SDK未読込ページ（辞書・JLPT等）でも正規生徒のログインを可能にし、成功時はFirestoreから正しい名前・言語を自動取得
    async verifyCloudLoginRest(studentId, passcode) {
      if (isCloudSyncBlocked()) {
        return { ok: false, reason: 'E2E_BLOCKED' };
      }
      const sid = String(studentId || '').trim().toLowerCase();
      const pin = normalizePasscodeInput(passcode);
      if (!sid || !pin || typeof authFetch !== 'function') return { ok: false, reason: 'INVALID_ARGS' };
      const email = `${sid}@haku.local`;
      const password = `haku_${pin}_sec`;
      try {
        const resp = await authFetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, returnSecureToken: true })
        });
        if (resp && resp.ok) {
          const data = await resp.json();
          clearAuthCooldown(sid, pin);
          if (data && data.idToken) {
            REST_TOKEN_CACHE[sid] = { token: data.idToken, passcode: pin, expiresAt: Date.now() + 45 * 60 * 1000 };
          }
          let profile = null;
          if (data && data.idToken) {
            try {
              const docUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(sid)}`;
              const docResp = await authFetch(docUrl, { headers: { 'Authorization': `Bearer ${data.idToken}` } });
              if (docResp && docResp.ok) {
                const doc = fromFsDoc(await docResp.json());
                if (doc && (doc.name || doc.lang || doc.profileNote || doc.profileUpdatedAt)) {
                  profile = {
                    name: typeof doc.name === 'string' ? doc.name : '',
                    lang: typeof doc.lang === 'string' ? doc.lang : '',
                    profileNote: typeof doc.profileNote === 'string' ? doc.profileNote : '',
                    profileUpdatedAt: Number(doc.profileUpdatedAt || 0)
                  };
                }
              }
            } catch (e) {}
          }
          return { ok: true, idToken: data && data.idToken, profile };
        }
        let errMsg = '';
        try {
          const ej = await resp.json();
          errMsg = String((ej && ej.error && ej.error.message) || '');
        } catch (e) {}
        if (errMsg === 'TOO_MANY_ATTEMPTS_TRY_LATER') {
          markAuthCooldown(sid, pin, 15 * 60 * 1000, true);
        }
        return { ok: false, reason: errMsg || 'INVALID_LOGIN_CREDENTIALS' };
      } catch (err) {
        return { ok: false, reason: (err && err.message) || 'NETWORK_ERROR' };
      }
    }

    async ensureCloudAuth(studentId, passcode, options = {}) {
      if (typeof window !== 'undefined' && window.location && /[?&](__e2e_test|__colin_parity|__audit_sid|__teacher_sync_e2e)=/.test(window.location.search || '')) {
        return false;
      }
      if (typeof window !== 'undefined' && window.__E2E_BLOCK_FIRESTORE__) {
        return false;
      }
      const sid = String(studentId || '').trim();
      const pin = normalizePasscodeInput(passcode);
      if (!sid || !pin) return false;
      this.initFirebase();
      if (!this.fbAuth) return false;

      const lowerSid = sid.toLowerCase();
      const curEmail = (this.fbAuth.currentUser && this.fbAuth.currentUser.email)
        ? String(this.fbAuth.currentUser.email).toLowerCase()
        : '';

      // ★ 先生ログイン中は Firebase Auth SDK も haku@haku.local のまま維持（生徒アカウントへの切替＆パスワード検証クォータ消費を完全ゼロ化！）
      if (this.hasTeacherSession() && lowerSid !== 'haku' && lowerSid !== 'admin' && !options.forceStudentSelf) {
        if (curEmail === 'haku@haku.local' || curEmail === 'admin@haku.local') {
          return true;
        }
        return this.ensureCloudAuth('haku', TEACHER_PASS_CANDIDATES[0], { allowCreate: false });
      }

      const email = `${lowerSid}@haku.local`;
      if (curEmail === email && !options.force) {
        return true;
      }

      // 先生ログイン時は本番パスワード(ppooii0099)を最優先で試行して無駄な認証失敗ゼロ
      const candidatePins = (lowerSid === 'haku' || lowerSid === 'admin')
        ? Array.from(new Set([...TEACHER_PASS_CANDIDATES, pin].filter(Boolean)))
        : [pin];

      // 未登録IDによる勝手なアカウント作成（例: oo3o の誤入力で架空アカウント生成）を永久禁止：
      // allowCreate は明示指定 または マスター/ローカル登録済み正規生徒の正当なパスコード一致時のみ許可
      const isKnownRegistered = (() => {
        if (lowerSid === 'haku' || lowerSid === 'admin') return (pin === 'ppooiillkk' || pin === 'ppooii0099');
        const def = DEFAULT_STUDENTS.find(s => String(s.id).toLowerCase() === lowerSid);
        if (def && def.passcode === pin) return true;
        const loc = this.getStudents().find(s => s && String(s.id).toLowerCase() === lowerSid);
        if (loc && loc.passcode === pin) return true;
        return false;
      })();
      const allowCreate = (typeof options.allowCreate === 'boolean') ? options.allowCreate : (isKnownRegistered && lowerSid !== 'haku' && lowerSid !== 'admin');

      for (const tryPin of candidatePins) {
        if (!options.force && isAuthCoolingDown(sid, tryPin)) continue;
        const pass = `haku_${tryPin}_sec`;
        try {
          await this.fbAuth.signInWithEmailAndPassword(email, pass);
          clearAuthCooldown(sid, tryPin);
          try {
            const u = this.fbAuth.currentUser;
            if (u && typeof u.getIdToken === 'function') {
              const tok = await u.getIdToken(false);
              if (tok) {
                writeSharedRestTokenEntry(lowerSid, {
                  token: tok,
                  refreshToken: u.refreshToken || '',
                  passcode: tryPin,
                  expiresAt: Date.now() + 45 * 60 * 1000
                });
              }
            }
          } catch (_) {}
          return true;
        } catch (err) {
          const code = (err && err.code) || '';
          const msg = String((err && err.message) || '');
          if (code === 'auth/too-many-requests' || isQuotaOrRateLimitAuthError(msg)) {
            markAuthCooldown(sid, tryPin, 15 * 60 * 1000, true);
            return false;
          }
          if (allowCreate && (code === 'auth/user-not-found' || code === 'auth/invalid-credential')) {
            try {
              await this.fbAuth.createUserWithEmailAndPassword(email, pass);
              clearAuthCooldown(sid, tryPin);
              return true;
            } catch (createErr) {
              const cCode = (createErr && createErr.code) || '';
              if (cCode === 'auth/too-many-requests' || isQuotaOrRateLimitAuthError(createErr && createErr.message)) {
                markAuthCooldown(sid, tryPin, 15 * 60 * 1000, true);
              } else {
                markAuthCooldown(sid, tryPin, 5 * 60 * 1000, false);
              }
              console.warn('Cloud create error:', createErr);
              return false;
            }
          }
          markAuthCooldown(sid, tryPin, 5 * 60 * 1000, false);
        }
      }
      return false;
    }

    async login(studentIdOrName, passcode) {
      const rawId = toHalfWidthAscii(studentIdOrName || '');
      const inputId = normalizeStudentIdInput(rawId);
      const inputPass = normalizePasscodeInput(passcode || '');

      const isEn = this.isEnglishUi();
      if (!inputPass) throw new Error(isEn ? 'Please enter your password.' : 'パスワードを入力してください。');

      // 先生・管理者チェック (ppooiillkk または ppooii0099 — ID未入力や teacher / 0000 でも先生認証を許可)
      const lowerId = inputId.toLowerCase();
      const rawLowerId = rawId.toLowerCase();
      const isTeacherAttempt = (!inputId || lowerId === 'haku' || rawId === 'ハク' || rawId === 'ハク先生' || rawId === '先生' || lowerId === 'teacher' || lowerId === 'admin' || rawId === '管理者' || inputId === '0000' || rawLowerId === '0000');
      if (isTeacherAttempt && (inputPass === 'ppooiillkk' || inputPass === 'ppooii0099')) {
        const teacher = { id: 'haku', name: 'ハク先生', lang: 'ja', passcode: inputPass };
        this._lastTeacherPasscode = inputPass;
        localStorage.setItem(STORAGE_KEY_TEACHER_SESSION, 'true');
        localStorage.setItem(STORAGE_KEY_TEACHER_STUDENT_VIEW, 'false');
        localStorage.setItem(STORAGE_KEY_TEACHER_PREVIEW_MODE, 'teacher');
        localStorage.setItem(STORAGE_KEY_STUDENT_ID, teacher.id);
        this.currentStudent = teacher;
        this.ensureCloudAuth('haku', inputPass, { force: true }).catch(() => {});
        this.broadcastAuthSync();
        this.notify();
        this.updateAllHeaderUI();
        this.syncTeacherRosterFromCloud({ force: true }).catch(() => {});
        return teacher;
      }

      if (!inputId) throw new Error(isEn ? 'Please enter your ID.' : 'IDを入力してください。');

      // 通常生徒チェック（数字0とアルファベットo/O・全角数字の自動補正済み inputId および rawId の両方で照合）
      const list = this.getStudents();
      const idVariants = Array.from(new Set([inputId.toLowerCase(), rawLowerId].filter(Boolean)));
      const matchesStudentEntry = (s) => {
        if (!s || !s.id) return false;
        const sidL = String(s.id).toLowerCase();
        const nameL = String(s.name || '').toLowerCase();
        return idVariants.includes(sidL) || idVariants.includes(nameL);
      };

      let matched = list.find(s => matchesStudentEntry(s) && normalizePasscodeInput(s.passcode) === inputPass)
                 || DEFAULT_STUDENTS.find(s => matchesStudentEntry(s) && normalizePasscodeInput(s.passcode) === inputPass);

      // ローカル名簿に一致しない場合、REST API で「既存クラウドアカウントへのサインインのみ」検証（絶対に新規アカウント自動作成しない）
      let cloudErrReason = '';
      if (!matched) {
        const candidate = list.find(matchesStudentEntry) || DEFAULT_STUDENTS.find(matchesStudentEntry);
        const tryId = candidate ? candidate.id : inputId;
        const cloudRes = await this.verifyCloudLoginRest(tryId, inputPass);
        if (cloudRes && cloudRes.ok) {
          if (candidate) {
            candidate.passcode = inputPass;
            if (cloudRes.profile && cloudRes.profile.name) candidate.name = cloudRes.profile.name;
            if (cloudRes.profile && cloudRes.profile.lang) candidate.lang = cloudRes.profile.lang;
            if (cloudRes.profile && cloudRes.profile.profileNote) candidate.profileNote = cloudRes.profile.profileNote;
            if (cloudRes.profile && cloudRes.profile.profileUpdatedAt) candidate.profileUpdatedAt = cloudRes.profile.profileUpdatedAt;
            matched = candidate;
          } else {
            matched = {
              id: tryId,
              name: (cloudRes.profile && cloudRes.profile.name) || `生徒${tryId}`,
              lang: (cloudRes.profile && cloudRes.profile.lang) || 'en',
              passcode: inputPass,
              profileNote: (cloudRes.profile && cloudRes.profile.profileNote) || '',
              profileUpdatedAt: (cloudRes.profile && cloudRes.profile.profileUpdatedAt) || 0
            };
          }
          // 別端末の生徒ローカル名簿にも正しい名前・言語を保存しておく
          try {
            const nextList = this.getStudents().map(s => ({ ...s }));
            const idx = nextList.findIndex(s => s && String(s.id).toLowerCase() === String(matched.id).toLowerCase());
            if (idx >= 0) nextList[idx] = { ...nextList[idx], ...matched };
            else nextList.push({ ...matched });
            localStorage.setItem(STORAGE_KEY_STUDENTS_LIST, JSON.stringify(nextList));
          } catch (e) {}
        } else {
          cloudErrReason = (cloudRes && cloudRes.reason) || '';
        }
      }

      if (!matched) {
        if (cloudErrReason === 'TOO_MANY_ATTEMPTS_TRY_LATER') {
          throw new Error(isEn
            ? 'Too many login attempts. Please wait a few minutes or contact your teacher.'
            : 'ログイン試行回数が上限に達したため一時ロック中です。しばらく待つか先生にご連絡ください。');
        }
        throw new Error(isEn ? 'Invalid ID or password.' : 'IDまたはパスワードが正しくありません。');
      }

      // ★重要：もし既にこの端末で先生がログイン済みなら、生徒IDでログインしても先生の権限(haku_teacher_session)は維持してログアウトさせない！
      localStorage.setItem(STORAGE_KEY_STUDENT_ID, matched.id);
      this.currentStudent = matched;
      this.ensureCloudAuth(matched.id, matched.passcode).catch(() => {});
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();
      if (!this.hasTeacherSession()) {
        this.syncOwnProfileFromCloud({ force: true }).catch(() => {});
        this.startStudentPresenceHeartbeat({ immediate: true, force: true });
      }
      return matched;
    }

    // =========================================================================
    // 生徒リアルタイム「オンライン中」プレゼンス（軽量ハートビート ＆ 先生側一括取得）
    // ・生徒ログイン中のみ 60秒間隔で students/{sid} に presenceOnline / presenceLastSeenAt を軽量PATCH
    // ・先生の操作・プレビュー時は絶対に送信しない（hasTeacherSession() 厳格ガード）
    // ・ログアウト時は即座に presenceOnline: false / presenceLastSeenAt: 0 を送信
    // ・先生側は students コレクションを runQuery（フォールバック付き）で 1リクエスト一括取得
    // =========================================================================
    _loadPresenceCache() {
      try {
        if (typeof sessionStorage === 'undefined') return {};
        const raw = sessionStorage.getItem(STORAGE_KEY_STUDENT_PRESENCE_CACHE);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
      } catch (e) {
        return {};
      }
    }

    _savePresenceCache(map) {
      try {
        if (typeof sessionStorage === 'undefined') return;
        sessionStorage.setItem(STORAGE_KEY_STUDENT_PRESENCE_CACHE, JSON.stringify(map && typeof map === 'object' ? map : {}));
      } catch (e) {}
    }

    getStudentPresenceMap() {
      return { ...(this._presenceMap || {}) };
    }

    isStudentOnline(studentId, nowMs) {
      const sid = normalizeStudentIdInput(studentId);
      if (!sid || sid === 'haku' || sid === 'admin' || sid === 'guest' || sid === TRIAL_STUDENT_ID) return false;
      const map = this._presenceMap || {};
      const entry = map[sid] || map[sid.toLowerCase()];
      if (!entry || entry.online === false) return false;
      const lastSeen = Number(entry.lastSeenAt || 0);
      if (!Number.isFinite(lastSeen) || lastSeen <= 0) return false;
      const now = typeof nowMs === 'number' ? nowMs : Date.now();
      const age = now - lastSeen;
      return age <= PRESENCE_ONLINE_TTL_MS && age >= -5 * 60 * 1000;
    }

    getOnlineStudentIds(nowMs) {
      const map = this._presenceMap || {};
      const now = typeof nowMs === 'number' ? nowMs : Date.now();
      return Object.keys(map).filter(sid => this.isStudentOnline(sid, now));
    }

    stopStudentPresenceHeartbeat() {
      if (this._presenceHeartbeatTimer) {
        clearInterval(this._presenceHeartbeatTimer);
        this._presenceHeartbeatTimer = null;
      }
    }

    startStudentPresenceHeartbeat(options = {}) {
      if (this.hasTeacherSession()) {
        this.stopStudentPresenceHeartbeat();
        return;
      }
      const cur = this.currentStudent;
      if (!cur || !cur.id || cur.id === 'haku' || cur.id === 'admin' || cur.id === 'guest' || cur.id === TRIAL_STUDENT_ID) {
        this.stopStudentPresenceHeartbeat();
        return;
      }
      if (typeof document !== 'undefined' && document.hidden && !options.force) {
        this.stopStudentPresenceHeartbeat();
        return;
      }
      if (!this._presenceHeartbeatTimer && typeof setInterval === 'function') {
        this._presenceHeartbeatTimer = setInterval(() => {
          if (this.hasTeacherSession() || !this.currentStudent) {
            this.stopStudentPresenceHeartbeat();
            return;
          }
          if (typeof document !== 'undefined' && document.hidden) return;
          this.sendStudentPresenceHeartbeat({ online: true }).catch(() => {});
        }, PRESENCE_HEARTBEAT_INTERVAL_MS);
      }
      if (options.immediate) {
        this.sendStudentPresenceHeartbeat({
          online: true,
          force: !!options.force,
          minGapMs: options.minGapMs
        }).catch(() => {});
      }
    }

    async sendStudentPresenceHeartbeat(options = {}) {
      const online = options.online !== false;
      if (isCloudSyncBlocked()) {
        return { ok: true, skipped: true };
      }
      if (online && this.hasTeacherSession()) {
        return { ok: false, skipped: 'TEACHER_SESSION' };
      }
      const cur = this.currentStudent;
      const sid = normalizeStudentIdInput(options.studentId || (cur && cur.id) || '');
      if (!sid || sid === 'haku' || sid === 'admin' || sid === 'guest' || sid === TRIAL_STUDENT_ID || typeof authFetch !== 'function') {
        return { ok: false, skipped: 'NOT_STUDENT' };
      }
      const pin = normalizePasscodeInput(options.passcode || (cur && cur.passcode) || this.getPasscodeForStudent(sid));
      const pingKey = STORAGE_KEY_PRESENCE_LAST_PING_PREFIX + sid.toLowerCase();
      if (online && !options.force) {
        try {
          const prevPing = Number(localStorage.getItem(pingKey) || 0);
          const minGap = Number(options.minGapMs || 45000);
          if (prevPing > 0 && (Date.now() - prevPing) < minGap) {
            return { ok: true, throttled: true, sid };
          }
        } catch (e) {}
      }
      if (online && this._presencePingInFlight) {
        return this._presencePingInFlight;
      }
      const mySeq = ++this._presenceOpSeq;
      const runPing = (async () => {
        try {
          let token = options.explicitToken || (pin ? await this.getStudentRestIdToken(sid, pin) : null);
          if (!token) {
            return { ok: false, reason: 'NO_STUDENT_TOKEN' };
          }
          if (online && (mySeq !== this._presenceOpSeq || this.hasTeacherSession() || !this.currentStudent || normalizeStudentIdInput(this.currentStudent.id) !== sid)) {
            return { ok: true, superseded: true, sid };
          }
          const nowMs = Math.floor(Date.now());
          const lastSeenAt = online ? nowMs : 0;
          const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/${encodeURIComponent(sid)}?updateMask.fieldPaths=presenceOnline&updateMask.fieldPaths=presenceLastSeenAt`;
          const doPatch = (tok) => authFetch(url, {
            method: 'PATCH',
            keepalive: !!options.keepalive,
            headers: {
              'Authorization': `Bearer ${tok}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              fields: {
                presenceOnline: toFsValue(online),
                presenceLastSeenAt: toFsValue(lastSeenAt)
              }
            })
          });
          let resp = await doPatch(token);
          if (online && resp && (resp.status === 401 || resp.status === 403) && pin) {
            clearSharedRestTokenEntry(sid);
            const fresh = await this.getStudentRestIdToken(sid, pin, { force: true });
            if (fresh && mySeq === this._presenceOpSeq && !this.hasTeacherSession()) {
              resp = await doPatch(fresh);
            }
          }
          if (resp && resp.ok) {
            try {
              if (online && mySeq === this._presenceOpSeq) localStorage.setItem(pingKey, String(nowMs));
              else if (!online) localStorage.removeItem(pingKey);
            } catch (e) {}
            return { ok: true, online, sid, lastSeenAt };
          }
          return { ok: false, reason: `HTTP_${resp ? resp.status : 'ERR'}` };
        } catch (err) {
          return { ok: false, reason: (err && err.message) || 'PRESENCE_PATCH_ERROR' };
        } finally {
          if (online && this._presencePingInFlight === runPing) {
            this._presencePingInFlight = null;
          }
        }
      })();
      if (online) {
        this._presencePingInFlight = runPing;
      } else {
        this._lastPresenceOfflinePromise = runPing;
      }
      return runPing;
    }

    async fetchStudentsPresenceFromCloud(options = {}) {
      if (isCloudSyncBlocked() || !this.hasTeacherSession()) {
        return { ok: false, skipped: true };
      }
      const now = Date.now();
      if (!options.force && (now - (this._lastPresenceFetchTs || 0)) < PRESENCE_FETCH_MIN_GAP_MS) {
        return { ok: true, throttled: true, map: this.getStudentPresenceMap(), onlineIds: this.getOnlineStudentIds() };
      }
      if (this._presenceFetchInFlight) return this._presenceFetchInFlight;

      this._presenceFetchInFlight = (async () => {
        try {
          let token = await this.getTeacherRestIdToken();
          if (!token) return { ok: false, reason: 'NO_TEACHER_TOKEN' };

          const cutoffMs = Math.floor(Date.now() - PRESENCE_ONLINE_TTL_MS - 30000);
          let nextMap = null;

          // ① 軽量 runQuery（オンライン中の生徒のみ取得＝0人なら転送量ほぼ0・読み取り最小）
          if (!this._presenceRunQueryDisabled) {
            const queryUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents:runQuery`;
            const queryPayload = JSON.stringify({
              structuredQuery: {
                from: [{ collectionId: 'students' }],
                select: {
                  fields: [{ fieldPath: 'presenceLastSeenAt' }]
                },
                where: {
                  fieldFilter: {
                    field: { fieldPath: 'presenceLastSeenAt' },
                    op: 'GREATER_THAN_OR_EQUAL',
                    value: { integerValue: String(cutoffMs) }
                  }
                }
              }
            });
            const doQuery = (tok) => authFetch(queryUrl, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${tok}`,
                'Content-Type': 'application/json'
              },
              body: queryPayload
            });
            try {
              let qResp = await doQuery(token);
              if (qResp && (qResp.status === 401 || qResp.status === 403)) {
                clearSharedRestTokenEntry('haku');
                const freshTok = await this.getTeacherRestIdToken({ force: true });
                if (freshTok) {
                  token = freshTok;
                  qResp = await doQuery(token);
                }
              }
              if (qResp && qResp.ok) {
                const rows = await qResp.json();
                if (Array.isArray(rows)) {
                  const parsed = {};
                  rows.forEach(item => {
                    const doc = item && item.document;
                    if (!doc || !doc.name) return;
                    const rawSid = String(doc.name).split('/').pop() || '';
                    const sid = normalizeStudentIdInput(rawSid);
                    if (!sid || sid === 'haku' || sid === 'admin' || sid === 'guest') return;
                    const fields = fromFsDoc(doc) || {};
                    const lastSeenAt = Number(fields.presenceLastSeenAt || 0);
                    const isOnline = fields.presenceOnline !== false && lastSeenAt > 0;
                    if (isOnline) {
                      parsed[sid] = { online: true, lastSeenAt };
                    }
                  });
                  nextMap = parsed;
                }
              } else if (qResp && qResp.status === 400) {
                this._presenceRunQueryDisabled = true;
              }
            } catch (e) {}
          }

          // ② フォールバック：documents.list（mask.fieldPaths で 2フィールドのみ超軽量取得・インデックス不要）
          if (nextMap === null) {
            const parsed = {};
            let pageToken = '';
            let listOk = false;
            for (let page = 0; page < 5; page++) {
              const listUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students?mask.fieldPaths=presenceOnline&mask.fieldPaths=presenceLastSeenAt&pageSize=100${pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''}`;
              const doList = (tok) => authFetch(listUrl, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${tok}` }
              });
              let lResp = await doList(token);
              if (lResp && (lResp.status === 401 || lResp.status === 403)) {
                clearSharedRestTokenEntry('haku');
                const freshTok = await this.getTeacherRestIdToken({ force: true });
                if (freshTok) {
                  token = freshTok;
                  lResp = await doList(token);
                }
              }
              if (!lResp || !lResp.ok) break;
              listOk = true;
              const json = await lResp.json();
              const docs = Array.isArray(json && json.documents) ? json.documents : [];
              docs.forEach(doc => {
                if (!doc || !doc.name) return;
                const rawSid = String(doc.name).split('/').pop() || '';
                const sid = normalizeStudentIdInput(rawSid);
                if (!sid || sid === 'haku' || sid === 'admin' || sid === 'guest') return;
                const fields = fromFsDoc(doc) || {};
                const lastSeenAt = Number(fields.presenceLastSeenAt || 0);
                if (fields.presenceOnline !== false && lastSeenAt >= cutoffMs) {
                  parsed[sid] = { online: true, lastSeenAt };
                }
              });
              pageToken = (json && json.nextPageToken) ? String(json.nextPageToken) : '';
              if (!pageToken) break;
            }
            if (listOk) nextMap = parsed;
          }

          if (nextMap === null) {
            return { ok: false, reason: 'PRESENCE_FETCH_FAILED' };
          }

          this._presenceMap = nextMap;
          this._savePresenceCache(nextMap);
          this._lastPresenceFetchTs = Date.now();
          const onlineIds = this.getOnlineStudentIds();
          if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            try {
              window.dispatchEvent(new CustomEvent('haku-presence-updated', {
                detail: { map: this.getStudentPresenceMap(), onlineIds }
              }));
            } catch (e) {}
          }
          return { ok: true, map: this.getStudentPresenceMap(), onlineIds };
        } catch (err) {
          return { ok: false, reason: (err && err.message) || 'PRESENCE_FETCH_ERROR' };
        } finally {
          this._presenceFetchInFlight = null;
        }
      })();
      return this._presenceFetchInFlight;
    }

    // =========================================================================
    // 宿題・日記のクラウド提出リアルタイム検知（FIX-265）
    // ・生徒が宿題完了/日記提出すると students/{sid}.hwSubmissionMeta へ軽量メタが自動保存
    // ・先生画面は runQuery（totalUnseen > 0 のみ＝未提出時は0件読取）＋ listDocuments フォールバックで自動取得
    // ・生徒を開く前から「宿題提出 ○件」バッジ・新着バナー・先生マイページ通知へ即座に反映（重複ゼロ）
    // =========================================================================
    _loadCloudSubmissionsCache() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_STUDENT_SUBMISSIONS_CACHE);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
        const out = {};
        Object.keys(parsed).forEach((k) => {
          const sid = normalizeStudentIdInput(k);
          const norm = this._normalizeCloudSubMeta(parsed[k]);
          if (sid && norm && norm.totalUnseen > 0) out[sid] = norm;
        });
        return out;
      } catch (e) {
        return {};
      }
    }

    _saveCloudSubmissionsCache(map) {
      try {
        localStorage.setItem(STORAGE_KEY_STUDENT_SUBMISSIONS_CACHE, JSON.stringify(map || {}));
      } catch (e) {}
    }

    _normalizeCloudSubMeta(raw) {
      if (!raw || typeof raw !== 'object') return null;
      const itemsRaw = Array.isArray(raw.items) ? raw.items : [];
      const items = itemsRaw
        .filter((it) => it && typeof it === 'object' && (it.id || it.title))
        .slice(0, 6)
        .map((it) => ({
          id: String(it.id || ''),
          kind: it.kind === 'diary' ? 'diary' : 'hw',
          mode: String(it.mode || ''),
          title: String(it.title || (it.kind === 'diary' ? '日記の提出' : '宿題')).slice(0, 60),
          score: String(it.score || '').slice(0, 30),
          ts: Number(it.ts || 0) || (Date.parse(String(it.tsIso || '')) || 0),
          tsIso: String(it.tsIso || '')
        }));
      const unseenHwCount = Math.max(0, Number(raw.unseenHwCount || 0) || 0);
      const unreviewedDiaryCount = Math.max(0, Number(raw.unreviewedDiaryCount || 0) || 0);
      const totalUnseen = Math.max(
        Number(raw.totalUnseen || 0) || 0,
        unseenHwCount + unreviewedDiaryCount,
        items.length
      );
      if (totalUnseen <= 0) return null;
      return {
        totalUnseen,
        unseenHwCount,
        unreviewedDiaryCount,
        latestAt: Number(raw.latestAt || 0) || (items[0] ? items[0].ts : 0),
        latestAtIso: String(raw.latestAtIso || (items[0] ? items[0].tsIso : '') || ''),
        latestKind: String(raw.latestKind || (items[0] ? items[0].kind : '') || ''),
        latestTitle: String(raw.latestTitle || (items[0] ? items[0].title : '') || ''),
        latestId: String(raw.latestId || (items[0] ? items[0].id : '') || ''),
        items
      };
    }

    getCloudSubmissionsMap() {
      try {
        const cached = this._loadCloudSubmissionsCache();
        if (cached && Object.keys(cached).length > 0 && (!this._cloudSubmissionsMap || Object.keys(this._cloudSubmissionsMap).length === 0)) {
          this._cloudSubmissionsMap = cached;
        }
      } catch (e) {}
      return { ...(this._cloudSubmissionsMap || {}) };
    }

    getCloudStudentSubmissionMeta(studentId) {
      const sid = normalizeStudentIdInput(studentId);
      if (!sid || sid === 'haku' || sid === 'admin' || sid === 'guest' || sid === TRIAL_STUDENT_ID) return null;
      const map = this.getCloudSubmissionsMap();
      return map[sid] || null;
    }

    syncLocalSubmissionMetaForStudent(studentId, opts = {}) {
      const sid = normalizeStudentIdInput(studentId);
      if (!sid || sid === 'haku' || sid === 'admin' || sid === 'guest' || sid === TRIAL_STUDENT_ID) return null;
      let hwList = [];
      let diaries = [];
      try { hwList = JSON.parse(localStorage.getItem('haku_student_homework_' + sid) || '[]') || []; } catch (e) {}
      try { diaries = JSON.parse(localStorage.getItem('haku_student_diaries_' + sid) || '[]') || []; } catch (e) {}
      const items = [];
      let unseenHwCount = 0;
      let unreviewedDiaryCount = 0;
      (Array.isArray(hwList) ? hwList : []).forEach((h) => {
        if (!h || !h.completed || h.teacherChecked) return;
        unseenHwCount += 1;
        const tsIso = String(h.completedAt || h.updatedAt || h.date || '');
        items.push({
          id: String(h.id || h.date || ''),
          kind: 'hw',
          mode: '',
          title: String(h.title || '宿題').slice(0, 60),
          score: String(h.score || '').slice(0, 30),
          ts: Date.parse(tsIso) || 0,
          tsIso
        });
      });
      (Array.isArray(diaries) ? diaries : []).forEach((d) => {
        if (!d || d.status === 'reviewed' || d.status === 'corrected') return;
        if (!(d.studentText || d.photoDataUrl || d.photoMediaKey)) return;
        unreviewedDiaryCount += 1;
        const tsIso = String(d.submittedAt || d.updatedAt || d.createdAt || d.date || '');
        const isPhoto = d.mode === 'photo' || !!(d.photoDataUrl || d.photoMediaKey);
        items.push({
          id: String(d.id || d.date || ''),
          kind: 'diary',
          mode: isPhoto ? 'photo' : 'text',
          title: String(d.studentText || (isPhoto ? '写真付き日記' : '日記')).trim().slice(0, 40),
          score: '',
          ts: Date.parse(tsIso) || 0,
          tsIso
        });
      });
      items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
      const totalUnseen = unseenHwCount + unreviewedDiaryCount;
      const nextMap = { ...(this._cloudSubmissionsMap || {}) };
      if (totalUnseen > 0) {
        const latest = items[0] || null;
        nextMap[sid] = {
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
      } else {
        delete nextMap[sid];
      }
      this._cloudSubmissionsMap = nextMap;
      if (!this._localSubmissionOverrideTs) this._localSubmissionOverrideTs = {};
      this._localSubmissionOverrideTs[sid] = Date.now();
      this._saveCloudSubmissionsCache(nextMap);
      if (!opts || !opts.silent) {
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          try {
            window.dispatchEvent(new CustomEvent('haku-submissions-synced', { detail: { studentId: sid, map: nextMap } }));
            window.dispatchEvent(new CustomEvent('haku-notifications-synced', { detail: { source: 'submissions', studentId: sid } }));
          } catch (e) {}
        }
      }
      return nextMap[sid] || null;
    }

    getUnifiedStudentSubmissionItems(studentId) {
      const sid = normalizeStudentIdInput(studentId);
      if (!sid || sid === 'haku' || sid === 'admin' || sid === 'guest' || sid === TRIAL_STUDENT_ID) return [];
      const items = [];
      const localHwById = {};
      const localDyById = {};
      const seenNotifIds = new Set();

      let rawHw = null;
      let rawDy = null;
      try { rawHw = localStorage.getItem('haku_student_homework_' + sid); } catch (e) {}
      try { rawDy = localStorage.getItem('haku_student_diaries_' + sid); } catch (e) {}

      let hwList = [];
      let diaries = [];
      try { if (rawHw) hwList = JSON.parse(rawHw) || []; } catch (e) {}
      try { if (rawDy) diaries = JSON.parse(rawDy) || []; } catch (e) {}

      if (Array.isArray(hwList)) {
        hwList.forEach((h) => {
          if (!h) return;
          const hid = String(h.id || h.date || '');
          if (hid) localHwById[hid] = h;
          if (h.completed && !h.teacherChecked) {
            const nid = `hw_${sid}_${hid}`;
            seenNotifIds.add(nid);
            const tsIso = String(h.completedAt || h.updatedAt || h.date || '');
            items.push({
              id: hid,
              notifId: nid,
              studentId: sid,
              kind: 'hw',
              source: 'local',
              title: String(h.title || '宿題'),
              score: String(h.score || ''),
              tsIso,
              rawTs: Date.parse(tsIso) || 0
            });
          }
        });
      }

      if (Array.isArray(diaries)) {
        diaries.forEach((d) => {
          if (!d) return;
          const did = String(d.id || d.date || '');
          if (did) localDyById[did] = d;
          if (d.status !== 'corrected' && d.status !== 'reviewed' && (d.studentText || d.photoDataUrl || d.photoMediaKey)) {
            const nid = `dy_${sid}_${did}`;
            seenNotifIds.add(nid);
            const tsIso = String(d.submittedAt || d.updatedAt || d.createdAt || d.date || '');
            const isPhoto = d.mode === 'photo' || !!(d.photoDataUrl || d.photoMediaKey);
            items.push({
              id: did,
              notifId: nid,
              studentId: sid,
              kind: 'diary',
              mode: isPhoto ? 'photo' : 'text',
              source: 'local',
              title: String(d.studentText || (isPhoto ? '写真付き日記' : '日記')).trim().slice(0, 40),
              score: '',
              tsIso,
              rawTs: Date.parse(tsIso) || 0
            });
          }
        });
      }

      // まだこのブラウザで開いていない生徒・または前回確認後にスマホから新しく提出された分をクラウドメタから補完（重複・既確認は厳格除外）
      const cloudMeta = this.getCloudStudentSubmissionMeta(sid);
      if (cloudMeta && cloudMeta.totalUnseen > 0) {
        if (Array.isArray(cloudMeta.items) && cloudMeta.items.length > 0) {
          cloudMeta.items.forEach((ci) => {
            if (!ci) return;
            const cid = String(ci.id || '');
            const isDiary = ci.kind === 'diary';
            const nid = isDiary ? `dy_${sid}_${cid}` : `hw_${sid}_${cid}`;
            if (seenNotifIds.has(nid)) return;
            if (!isDiary && cid && localHwById[cid] && localHwById[cid].teacherChecked) return;
            if (isDiary && cid && localDyById[cid] && (localDyById[cid].status === 'reviewed' || localDyById[cid].status === 'corrected')) return;
            seenNotifIds.add(nid);
            const tsIso = String(ci.tsIso || (ci.ts ? new Date(ci.ts).toISOString() : ''));
            items.push({
              id: cid,
              notifId: nid,
              studentId: sid,
              kind: isDiary ? 'diary' : 'hw',
              mode: String(ci.mode || ''),
              source: 'cloud_meta',
              title: String(ci.title || (isDiary ? '日記の提出' : '宿題')),
              score: String(ci.score || ''),
              tsIso,
              rawTs: Number(ci.ts || 0) || (Date.parse(tsIso) || 0)
            });
          });
        } else if (rawHw === null && rawDy === null) {
          const isDiary = cloudMeta.latestKind === 'diary' || (cloudMeta.unreviewedDiaryCount > 0 && cloudMeta.unseenHwCount === 0);
          const cid = String(cloudMeta.latestId || cloudMeta.latestAt || 'latest');
          const nid = isDiary ? `dy_${sid}_${cid}` : `hw_${sid}_${cid}`;
          if (!seenNotifIds.has(nid)) {
            seenNotifIds.add(nid);
            const tsIso = String(cloudMeta.latestAtIso || (cloudMeta.latestAt ? new Date(cloudMeta.latestAt).toISOString() : ''));
            items.push({
              id: cid,
              notifId: nid,
              studentId: sid,
              kind: isDiary ? 'diary' : 'hw',
              mode: '',
              source: 'cloud_meta',
              title: String(cloudMeta.latestTitle || (isDiary ? '日記の提出' : '宿題提出')),
              score: '',
              tsIso,
              rawTs: Number(cloudMeta.latestAt || 0) || (Date.parse(tsIso) || 0)
            });
          }
        }
      }

      items.sort((a, b) => (b.rawTs || 0) - (a.rawTs || 0));
      return items;
    }

    getUnreadSubmissionNotifications() {
      const students = this.getStudents().filter((s) => s && s.id && s.id !== 'haku' && s.id !== 'admin');
      const out = [];
      students.forEach((stu) => {
        const sid = String(stu.id);
        const sName = String(stu.name || sid);
        const items = this.getUnifiedStudentSubmissionItems(sid);
        items.forEach((it) => {
          if (!it || !it.notifId) return;
          if (!this.isLocalTeacherNotifUnread(it.notifId, it.rawTs || 0)) return;
          out.push({
            ...it,
            studentId: sid,
            studentName: sName
          });
        });
      });
      out.sort((a, b) => (b.rawTs || 0) - (a.rawTs || 0));
      return out;
    }

    _buildSubMetaFromRawArrays(hwList, diaries) {
      const items = [];
      let unseenHwCount = 0;
      let unreviewedDiaryCount = 0;
      (Array.isArray(hwList) ? hwList : []).forEach((h) => {
        if (!h || !h.completed || h.teacherChecked) return;
        unseenHwCount += 1;
        const tsIso = String(h.completedAt || h.updatedAt || h.date || '');
        items.push({
          id: String(h.id || h.date || ''),
          kind: 'hw',
          mode: '',
          title: String(h.title || '宿題').slice(0, 60),
          score: String(h.score || '').slice(0, 30),
          ts: Date.parse(tsIso) || 0,
          tsIso
        });
      });
      (Array.isArray(diaries) ? diaries : []).forEach((d) => {
        if (!d || d.status === 'reviewed' || d.status === 'corrected') return;
        if (!(d.studentText || d.photoDataUrl || d.photoMediaKey)) return;
        unreviewedDiaryCount += 1;
        const tsIso = String(d.submittedAt || d.updatedAt || d.createdAt || d.date || '');
        const isPhoto = d.mode === 'photo' || !!(d.photoDataUrl || d.photoMediaKey);
        items.push({
          id: String(d.id || d.date || ''),
          kind: 'diary',
          mode: isPhoto ? 'photo' : 'text',
          title: String(d.studentText || (isPhoto ? '写真付き日記' : '日記')).trim().slice(0, 40),
          score: '',
          ts: Date.parse(tsIso) || 0,
          tsIso
        });
      });
      items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
      const totalUnseen = unseenHwCount + unreviewedDiaryCount;
      if (totalUnseen <= 0) return null;
      const latest = items[0] || null;
      return {
        totalUnseen,
        unseenHwCount,
        unreviewedDiaryCount,
        latestAt: latest ? (latest.ts || Date.now()) : 0,
        latestAtIso: latest ? (latest.tsIso || '') : '',
        latestKind: latest ? latest.kind : '',
        latestTitle: latest ? latest.title : '',
        latestId: latest ? latest.id : '',
        items: items.slice(0, 6),
        fromLegacyRaw: true
      };
    }

    _extractSubmissionMetaFromDocFields(fields) {
      if (!fields || typeof fields !== 'object') return null;
      const hasInlineHw = Array.isArray(fields.lessonHomework) && fields.lessonHomework.length > 0;
      const hasInlineDy = Array.isArray(fields.lessonDiaries) && fields.lessonDiaries.length > 0;
      const rawMeta = (hasInlineHw || hasInlineDy)
        ? this._buildSubMetaFromRawArrays(fields.lessonHomework, fields.lessonDiaries)
        : null;
      const savedMeta = this._normalizeCloudSubMeta(fields.hwSubmissionMeta);

      // インライン配列が存在する場合は最新実態（既確認・キャッシュ版旧ブラウザ提出含む）を優先しつつ、チャンク退避分があれば合体
      if (hasInlineHw || hasInlineDy) {
        if (!rawMeta && !savedMeta) return null;
        if (rawMeta && !savedMeta) return rawMeta;
        if (!rawMeta && savedMeta) {
          // インライン配列側で全件確認済みになっている場合は古いsavedMetaを復活させない
          const checkedHwIds = new Set((Array.isArray(fields.lessonHomework) ? fields.lessonHomework : []).filter(h => h && h.teacherChecked).map(h => String(h.id || h.date || '')));
          const reviewedDyIds = new Set((Array.isArray(fields.lessonDiaries) ? fields.lessonDiaries : []).filter(d => d && (d.status === 'reviewed' || d.status === 'corrected')).map(d => String(d.id || d.date || '')));
          const filtered = (savedMeta.items || []).filter(it => {
            if (!it) return false;
            return it.kind === 'diary' ? !reviewedDyIds.has(String(it.id || '')) : !checkedHwIds.has(String(it.id || ''));
          });
          if (filtered.length === 0) return null;
          return this._normalizeCloudSubMeta({ ...savedMeta, items: filtered, totalUnseen: filtered.length });
        }
        // 両方ある場合はID重複なしで合体
        const seen = new Set();
        const mergedItems = [];
        const pushIt = (it) => {
          if (!it) return;
          const k = `${it.kind}:${it.id || it.title}`;
          if (seen.has(k)) return;
          seen.add(k);
          mergedItems.push(it);
        };
        (rawMeta.items || []).forEach(pushIt);
        (savedMeta.items || []).forEach(pushIt);
        mergedItems.sort((a, b) => (b.ts || 0) - (a.ts || 0));
        let hwCnt = 0;
        let dyCnt = 0;
        mergedItems.forEach((it) => { if (it.kind === 'diary') dyCnt++; else hwCnt++; });
        const latest = mergedItems[0] || null;
        return {
          totalUnseen: Math.max(rawMeta.totalUnseen, hwCnt + dyCnt),
          unseenHwCount: Math.max(rawMeta.unseenHwCount, hwCnt),
          unreviewedDiaryCount: Math.max(rawMeta.unreviewedDiaryCount, dyCnt),
          latestAt: latest ? (latest.ts || Date.now()) : 0,
          latestAtIso: latest ? (latest.tsIso || '') : '',
          latestKind: latest ? latest.kind : '',
          latestTitle: latest ? latest.title : '',
          latestId: latest ? latest.id : '',
          items: mergedItems.slice(0, 6)
        };
      }
      return savedMeta;
    }

    async fetchStudentsSubmissionsFromCloud(options = {}) {
      if (isCloudSyncBlocked() || !this.hasTeacherSession()) {
        return { ok: false, skipped: true };
      }
      const now = Date.now();
      if (!options.force && (now - (this._lastSubmissionsFetchTs || 0)) < SUBMISSIONS_FETCH_MIN_GAP_MS) {
        return { ok: true, throttled: true, map: this.getCloudSubmissionsMap() };
      }
      if (this._submissionsFetchInFlight) return this._submissionsFetchInFlight;

      this._submissionsFetchInFlight = (async () => {
        try {
          let token = await this.getTeacherRestIdToken();
          if (!token) return { ok: false, reason: 'NO_TEACHER_TOKEN' };

          let queryMap = null;
          let listMap = null;

          // ① 軽量 runQuery（hwSubmissionMeta.totalUnseen > 0 の生徒だけ取得＝未提出時は0件読取）
          // ※ Firestore REST APIでは親マップフィールド(hwSubmissionMeta)のselect射影が400エラーになるためselectは指定しない(FIX-266)
          if (!this._submissionsRunQueryDisabled) {
            const queryUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents:runQuery`;
            const queryPayload = JSON.stringify({
              structuredQuery: {
                from: [{ collectionId: 'students' }],
                where: {
                  fieldFilter: {
                    field: { fieldPath: 'hwSubmissionMeta.totalUnseen' },
                    op: 'GREATER_THAN',
                    value: { integerValue: '0' }
                  }
                }
              }
            });
            const doQuery = (tok) => authFetch(queryUrl, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${tok}`,
                'Content-Type': 'application/json'
              },
              body: queryPayload
            });
            try {
              let qResp = await doQuery(token);
              if (qResp && (qResp.status === 401 || qResp.status === 403)) {
                clearSharedRestTokenEntry('haku');
                const freshTok = await this.getTeacherRestIdToken({ force: true });
                if (freshTok) {
                  token = freshTok;
                  qResp = await doQuery(token);
                }
              }
              if (qResp && qResp.ok) {
                const rows = await qResp.json();
                if (Array.isArray(rows)) {
                  const parsed = {};
                  rows.forEach((item) => {
                    const doc = item && item.document;
                    if (!doc || !doc.name) return;
                    const rawSid = String(doc.name).split('/').pop() || '';
                    const sid = normalizeStudentIdInput(rawSid);
                    if (!sid || sid === 'haku' || sid === 'admin' || sid === 'guest') return;
                    const fields = fromFsDoc(doc) || {};
                    const norm = this._extractSubmissionMetaFromDocFields(fields);
                    if (norm && norm.totalUnseen > 0) {
                      parsed[sid] = norm;
                    }
                  });
                  queryMap = parsed;
                }
              } else if (qResp && qResp.status === 400) {
                this._submissionsRunQueryDisabled = true;
              }
            } catch (e) {}
          }

          // ② 初回・強制・15分間隔、またはrunQuery失敗時のみ：documents.list（旧キャッシュ版テキスト提出フォールバック）
          //    ※通常ポーリング(30秒)は軽量runQuery(hwSubmissionMetaのみ)で完結させ、毎2分のBase64写真フルスキャン課金・帯域浪費を防止
          const FULL_SCAN_GAP_MS = 15 * 60 * 1000;
          const needFullScan = (queryMap === null) || !!options.forceFullScan || ((Date.now() - (this._lastSubmissionsFullScanTs || 0)) >= FULL_SCAN_GAP_MS);
          if (needFullScan) {
            const parsed = {};
            let pageToken = '';
            let listOk = false;
            let sawAnyDoc = false;
            for (let page = 0; page < 5; page++) {
              const listUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students?mask.fieldPaths=hwSubmissionMeta&mask.fieldPaths=lessonHomework&mask.fieldPaths=lessonDiaries&pageSize=100${pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''}`;
              const doList = (tok) => authFetch(listUrl, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${tok}` }
              });
              let lResp = await doList(token);
              if (lResp && (lResp.status === 401 || lResp.status === 403)) {
                clearSharedRestTokenEntry('haku');
                const freshTok = await this.getTeacherRestIdToken({ force: true });
                if (freshTok) {
                  token = freshTok;
                  lResp = await doList(token);
                }
              }
              if (!lResp || !lResp.ok) break;
              const json = await lResp.json();
              if (json && Array.isArray(json.documents)) {
                listOk = true;
                sawAnyDoc = true;
                json.documents.forEach((doc) => {
                  if (!doc || !doc.name) return;
                  const rawSid = String(doc.name).split('/').pop() || '';
                  const sid = normalizeStudentIdInput(rawSid);
                  if (!sid || sid === 'haku' || sid === 'admin' || sid === 'guest') return;
                  const fields = fromFsDoc(doc) || {};
                  const norm = this._extractSubmissionMetaFromDocFields(fields);
                  if (norm && norm.totalUnseen > 0) {
                    parsed[sid] = norm;
                  }
                });
              } else if (queryMap === null && json && typeof json === 'object') {
                listOk = true;
              }
              pageToken = (json && json.nextPageToken) ? String(json.nextPageToken) : '';
              if (!pageToken) break;
            }
            if (listOk) {
              listMap = parsed;
              if (sawAnyDoc) this._lastSubmissionsFullScanTs = Date.now();
            }
          }

          let nextMap = null;
          if (listMap !== null && queryMap !== null) {
            nextMap = { ...listMap, ...queryMap };
          } else if (listMap !== null) {
            nextMap = listMap;
          } else if (queryMap !== null) {
            // 30秒ごとのrunQueryのみ実行時：直近2分以内にフルスキャンで見つかった旧形式(hwSubmissionMeta未付与)提出は消さない
            nextMap = { ...queryMap };
            const prev = this._cloudSubmissionsMap || {};
            if ((Date.now() - (this._lastSubmissionsFullScanTs || 0)) < FULL_SCAN_GAP_MS) {
              Object.keys(prev).forEach((sid) => {
                if (!nextMap[sid] && prev[sid] && prev[sid].fromLegacyRaw) {
                  nextMap[sid] = prev[sid];
                }
              });
            }
          }

          if (nextMap === null) {
            return { ok: false, reason: 'SUBMISSIONS_FETCH_FAILED' };
          }

          // 直近15秒以内にこのブラウザで先生が確認/添削した生徒は古いポーリング結果で上書きしない
          const curNow = Date.now();
          const prevMap = this._cloudSubmissionsMap || {};
          const ovMap = this._localSubmissionOverrideTs || {};
          Object.keys(ovMap).forEach((sid) => {
            if ((curNow - Number(ovMap[sid] || 0)) < 15000) {
              if (prevMap[sid]) nextMap[sid] = prevMap[sid];
              else delete nextMap[sid];
            }
          });

          const prevJson = JSON.stringify(prevMap);
          const nextJson = JSON.stringify(nextMap);
          this._cloudSubmissionsMap = nextMap;
          this._saveCloudSubmissionsCache(nextMap);
          this._lastSubmissionsFetchTs = Date.now();

          if (prevJson !== nextJson || options.force) {
            this.updateAllHeaderUI();
            if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
              try {
                window.dispatchEvent(new CustomEvent('haku-submissions-synced', { detail: { map: this.getCloudSubmissionsMap() } }));
                window.dispatchEvent(new CustomEvent('haku-notifications-synced', { detail: { source: 'cloud_submissions' } }));
              } catch (e) {}
            }
          }
          return { ok: true, map: this.getCloudSubmissionsMap(), changed: prevJson !== nextJson };
        } catch (err) {
          return { ok: false, reason: (err && err.message) || 'SUBMISSIONS_FETCH_ERROR' };
        } finally {
          this._submissionsFetchInFlight = null;
        }
      })();
      return this._submissionsFetchInFlight;
    }

    logout() {
      const wasTeacher = this.hasTeacherSession();
      const prevStu = (!wasTeacher && this.currentStudent && this.currentStudent.id && this.currentStudent.id !== 'haku' && this.currentStudent.id !== 'admin' && this.currentStudent.id !== 'guest')
        ? { id: String(this.currentStudent.id), passcode: this.currentStudent.passcode || this.getPasscodeForStudent(this.currentStudent.id) }
        : null;
      const prevCachedTokEntry = prevStu ? readSharedRestTokenEntry(prevStu.id) : null;
      const prevTok = (prevCachedTokEntry && prevCachedTokEntry.token) ? prevCachedTokEntry.token : '';
      this.stopStudentPresenceHeartbeat();
      if (prevStu) {
        this.sendStudentPresenceHeartbeat({
          online: false,
          force: true,
          studentId: prevStu.id,
          passcode: prevStu.passcode,
          explicitToken: prevTok,
          keepalive: true
        }).catch(() => {});
      }
      localStorage.removeItem(STORAGE_KEY_STUDENT_ID);
      localStorage.removeItem(STORAGE_KEY_TEACHER_SESSION);
      localStorage.removeItem(STORAGE_KEY_TEACHER_STUDENT_VIEW);
      localStorage.removeItem(STORAGE_KEY_TEACHER_PREVIEW_MODE);
      clearAllSharedRestTokens();
      this.currentStudent = null;
      if (this.fbAuth && this.fbAuth.currentUser) {
        this.fbAuth.signOut().catch(() => {});
      }
      // Also sign out isolated TabitoPlatformV2 Google/Email session so shared devices never auto-relogin the previous student
      if (typeof window !== 'undefined' && window.TabitoPlatformV2 && typeof window.TabitoPlatformV2.signOut === 'function') {
        try { window.TabitoPlatformV2.signOut().catch(() => {}); } catch (e) {}
      }
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();
    }

    // ==========================================
    // 🎨 共通ログインモーダル ＆ ヘッダーバッジUI
    // ==========================================
    openLoginModal(defaultId = '') {
      let modal = document.getElementById('unified-auth-modal');
      if (!modal) {
        modal = this.createLoginModalElement();
        document.body.appendChild(modal);
      }
      this.refreshLoginModalLang();
      const isEn = this.isEnglishUi();
      const idInput = document.getElementById('uauth-id-input');
      const passInput = document.getElementById('uauth-pass-input');
      const errBox = document.getElementById('uauth-err-box');
      const curBar = document.getElementById('uauth-current-bar');
      const curLabel = document.getElementById('uauth-current-label');
      if (errBox) errBox.style.display = 'none';
      if (curBar && curLabel) {
        if (this.currentStudent) {
          curBar.style.display = 'flex';
          curLabel.textContent = isEn
            ? `Logged in as: ${this.currentStudent.name} (${this.currentStudent.id})`
            : `現在ログイン中: ${this.currentStudent.name} (${this.currentStudent.id})`;
        } else {
          curBar.style.display = 'none';
        }
      }
      if (idInput) {
        idInput.value = defaultId || (this.currentStudent ? this.currentStudent.id : '');
        setTimeout(() => (idInput.value ? passInput.focus() : idInput.focus()), 80);
      }
      if (passInput) passInput.value = '';
      this.refreshTabitoV2ModalSection();
      modal.style.display = 'flex';
    }

    isLegacyGithubPagesHost(hostnameOverride) {
      try {
        const host = String(
          hostnameOverride != null
            ? hostnameOverride
            : ((typeof window !== 'undefined' && window.__TEST_HOSTNAME__) || (typeof window !== 'undefined' && window.location && window.location.hostname) || '')
        ).toLowerCase();
        return /\.github\.io$/i.test(host);
      } catch (_) {
        return false;
      }
    }

    refreshTabitoV2ModalSection() {
      const box = document.getElementById('uauth-tabito-v2-section');
      if (!box) return;
      // During closed beta on tabitojapanese.com, keep legacy *.github.io strictly classic ID / Password only
      // (prevents Firebase auth/unauthorized-domain errors and avoids premature migration prompts for existing students).
      if (this.isLegacyGithubPagesHost()) {
        box.style.display = 'none';
        box.innerHTML = '';
        return;
      }
      const v2 = (typeof window !== 'undefined') ? window.TabitoPlatformV2 : null;
      if (!v2 || typeof v2.openAuthModal !== 'function') {
        box.style.display = 'none';
        return;
      }
      const isEn = this.isEnglishUi();
      const realUser = (typeof v2.getRealSignedInUser === 'function') ? v2.getRealSignedInUser() : null;
      box.style.display = 'block';
      if (realUser) {
        box.innerHTML = `
          <div style="background:#F6F8FC; border:1px solid #D9DFEA; border-radius:8px; padding:10px 12px; display:flex; flex-direction:column; gap:8px;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
              <div style="font-size:0.76rem; font-weight:700; color:#065F46; word-break:break-all;">
                ${isEn ? 'Google / Tabito Account: ' : 'Google / Tabito 連携済み: '}${String(realUser.email || realUser.displayName || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')}
              </div>
              <button type="button" id="uauth-tabito-v2-signout-btn" onclick="window.TabitoPlatformV2.signOut().then(() => window.AppAuth.refreshTabitoV2ModalSection()).catch(() => {});" style="background:#FFFFFF; border:1px solid #D9DFEA; color:#475467; font-size:0.72rem; font-weight:700; padding:3px 8px; border-radius:6px; cursor:pointer;">
                ${isEn ? 'Switch / Sign out' : 'Google切替'}
              </button>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" id="uauth-tabito-v2-migrate-btn" onclick="window.AppAuth.closeLoginModal(); window.TabitoPlatformV2.openAuthModal({ mode: 'legacy_claim', lang: 'en' });" style="flex:1; min-width:120px; background:#FFFFFF; border:1px solid #D9DFEA; color:#283655; font-size:0.76rem; font-weight:700; padding:7px 10px; border-radius:8px; cursor:pointer;">
                ${isEn ? 'Migrate Student ID' : '生徒IDを引き継ぐ'}
              </button>
              <button type="button" id="uauth-tabito-v2-delete-btn" onclick="window.AppAuth.closeLoginModal(); window.TabitoPlatformV2.openAccountDeleteModal({ lang: window.AppAuth.isEnglishUi() ? 'en' : 'ja' });" style="background:#FFFFFF; border:1px solid #FECACA; color:#9E2A2B; font-size:0.76rem; font-weight:700; padding:7px 10px; border-radius:8px; cursor:pointer;">
                ${isEn ? 'Delete Account' : 'アカウント削除'}
              </button>
            </div>
          </div>
        `;
      } else {
        box.innerHTML = `
          <button type="button" id="uauth-tabito-v2-btn" onclick="window.AppAuth.closeLoginModal(); window.TabitoPlatformV2.openAuthModal({ mode: 'login', lang: window.AppAuth.isEnglishUi() ? 'en' : 'ja' });" style="width:100%; background:#FFFFFF; border:1px solid #D9DFEA; color:#283655; font-size:0.82rem; font-weight:700; padding:9px 12px; border-radius:8px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:8px; box-sizing:border-box;">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.28 14.3A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.58.38-2.3V6.6H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.4l4-3.1z"/><path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.6l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"/></svg>
            <span>${isEn ? 'Continue with Google / Migrate ID' : 'Googleでログイン・既存ID引き継ぎ'}</span>
          </button>
        `;
      }
    }

    refreshLoginModalLang() {
      const isEn = this.isEnglishUi();
      const titleEl = document.getElementById('uauth-modal-title');
      const closeBtn = document.getElementById('uauth-close-btn');
      const logoutBtn = document.getElementById('uauth-logout-btn');
      const idLbl = document.getElementById('uauth-id-label');
      const idInput = document.getElementById('uauth-id-input');
      const passLbl = document.getElementById('uauth-pass-label');
      const passInput = document.getElementById('uauth-pass-input');
      const passToggle = document.getElementById('uauth-pass-toggle');
      const submitBtn = document.getElementById('uauth-submit-btn');
      if (titleEl) titleEl.textContent = isEn ? 'Log in' : 'ログイン';
      if (closeBtn) closeBtn.setAttribute('aria-label', isEn ? 'Close' : '閉じる');
      if (logoutBtn) logoutBtn.textContent = isEn ? 'Log out' : 'ログアウト';
      if (idLbl) idLbl.textContent = 'ID';
      if (idInput) idInput.placeholder = isEn ? 'Enter your ID' : 'IDを入力';
      if (passLbl) passLbl.textContent = isEn ? 'Password' : 'パスワード';
      if (passInput) passInput.placeholder = isEn ? 'Enter your password' : 'パスワードを入力';
      if (passToggle) passToggle.setAttribute('aria-label', isEn ? 'Show/hide password' : 'パスワードを表示切替');
      if (submitBtn && !submitBtn.disabled) submitBtn.textContent = isEn ? 'Log in' : 'ログイン';
    }

    closeLoginModal() {
      const modal = document.getElementById('unified-auth-modal');
      if (modal) modal.style.display = 'none';
    }

    createLoginModalElement() {
      const wrap = document.createElement('div');
      wrap.id = 'unified-auth-modal';
      wrap.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(30,31,38,0.52); backdrop-filter:blur(4px); z-index:999999; display:none; align-items:center; justify-content:center; padding:16px; font-family:"Inter", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif; box-sizing:border-box; -webkit-font-smoothing:antialiased;';
      wrap.onclick = (e) => { if (e.target === wrap) this.closeLoginModal(); };

      wrap.innerHTML = `
        <div style="background:#FFFFFF; border:1px solid #D9DFEA; border-radius:12px; max-width:380px; width:100%; padding:28px 26px 26px; box-shadow:0 18px 40px rgba(30,31,38,0.22); position:relative; box-sizing:border-box;">
          <button type="button" id="uauth-close-btn" aria-label="閉じる" onclick="window.AppAuth.closeLoginModal()" style="position:absolute; top:14px; right:14px; background:transparent; border:none; width:32px; height:32px; border-radius:50%; color:#71717A; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:background-color 0.15s, color 0.15s;" onmouseover="this.style.background='#F5F7FA';this.style.color='#1E1F26'" onmouseout="this.style.background='transparent';this.style.color='#71717A'">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>

          <div style="margin-bottom:22px;">
            <div style="width:32px; height:3px; background:#283655; margin-bottom:12px;"></div>
            <h3 id="uauth-modal-title" style="margin:0; font-size:1.18rem; font-weight:700; color:#1E1F26; letter-spacing:-0.01em;">ログイン</h3>
          </div>

          <div id="uauth-current-bar" style="display:none; align-items:center; justify-content:space-between; gap:8px; background:#F5F7FA; border:1px solid #D9DFEA; border-radius:8px; padding:8px 12px; margin-bottom:14px; font-size:0.8rem;">
            <span id="uauth-current-label" style="font-weight:600; color:#1E1F26;"></span>
            <button type="button" id="uauth-logout-btn" onclick="window.AppAuth.logout(); window.AppAuth.closeLoginModal();" style="background:#FFFFFF; border:1px solid #D9DFEA; color:#B91C1C; font-weight:700; font-size:0.75rem; padding:4px 10px; border-radius:6px; cursor:pointer;">ログアウト</button>
          </div>

          <div id="uauth-err-box" style="display:none; background:#FEF2F2; border:1px solid #FCA5A5; color:#B91C1C; border-radius:8px; padding:10px 12px; font-size:0.82rem; font-weight:600; margin-bottom:14px; line-height:1.45;"></div>

          <form id="uauth-form" onsubmit="event.preventDefault(); window.AppAuth.handleFormSubmit();" style="display:flex; flex-direction:column; gap:14px;">
            <div>
              <label id="uauth-id-label" for="uauth-id-input" style="display:block; font-size:0.78rem; font-weight:600; color:#3F3F46; margin-bottom:6px;">ID</label>
              <input type="text" id="uauth-id-input" placeholder="IDを入力" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" style="width:100%; padding:10px 12px; border:1.5px solid #D9DFEA; border-radius:8px; font-size:0.9rem; font-weight:500; font-variant-numeric:slashed-zero tabular-nums; color:#1E1F26; background:#FFFFFF; box-sizing:border-box; outline:none; transition:border-color 0.15s, box-shadow 0.15s;" onfocus="this.style.borderColor='#283655';this.style.boxShadow='0 0 0 3px rgba(40,54,85,0.12)'" onblur="this.style.borderColor='#D9DFEA';this.style.boxShadow='none'">
            </div>

            <div>
              <label id="uauth-pass-label" for="uauth-pass-input" style="display:block; font-size:0.78rem; font-weight:600; color:#3F3F46; margin-bottom:6px;">パスワード</label>
              <div style="position:relative;">
                <input type="password" id="uauth-pass-input" placeholder="パスワードを入力" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" style="width:100%; padding:10px 40px 10px 12px; border:1.5px solid #D9DFEA; border-radius:8px; font-size:0.9rem; font-weight:500; font-variant-numeric:slashed-zero tabular-nums; color:#1E1F26; background:#FFFFFF; box-sizing:border-box; outline:none; transition:border-color 0.15s, box-shadow 0.15s;" onfocus="this.style.borderColor='#283655';this.style.boxShadow='0 0 0 3px rgba(40,54,85,0.12)'" onblur="this.style.borderColor='#D9DFEA';this.style.boxShadow='none'">
                <button type="button" id="uauth-pass-toggle" aria-label="パスワードを表示切替" onclick="window.AppAuth.togglePassVisibility()" style="position:absolute; right:8px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:#71717A; padding:4px; display:inline-flex; align-items:center; justify-content:center;" onmouseover="this.style.color='#283655'" onmouseout="this.style.color='#71717A'">
                  <svg id="uauth-pass-eye" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>
                </button>
              </div>
            </div>

            <button type="submit" id="uauth-submit-btn" style="margin-top:6px; background:#283655; color:#FFFFFF; border:none; padding:11px 16px; border-radius:8px; font-size:0.9rem; font-weight:700; cursor:pointer; transition:background-color 0.15s;" onmouseover="if(!this.disabled)this.style.background='#1E1F26'" onmouseout="if(!this.disabled)this.style.background='#283655'">
              ログイン
            </button>
          </form>

          <div id="uauth-tabito-v2-section" style="display:none; margin-top:14px; padding-top:14px; border-top:1px solid #E4E7EC;"></div>
        </div>
      `;
      return wrap;
    }

    togglePassVisibility() {
      const p = document.getElementById('uauth-pass-input');
      const eye = document.getElementById('uauth-pass-eye');
      if (!p) return;
      const show = (p.type === 'password');
      p.type = show ? 'text' : 'password';
      if (eye) {
        eye.innerHTML = show
          ? '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>'
          : '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
      }
    }

    async handleFormSubmit() {
      const id = document.getElementById('uauth-id-input')?.value || '';
      const pass = document.getElementById('uauth-pass-input')?.value || '';
      const errBox = document.getElementById('uauth-err-box');
      const submitBtn = document.getElementById('uauth-submit-btn');
      const isEnBefore = this.isEnglishUi();

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = isEnBefore ? 'Logging in...' : 'ログイン中...';
      }
      if (errBox) errBox.style.display = 'none';

      try {
        const student = await this.login(id, pass);
        this.closeLoginModal();
        const isEnAfter = this.isEnglishUi();
        const msg = isEnAfter ? `Logged in as ${student.name}` : `ログインしました: ${student.name} さん`;
        if (typeof showToast === 'function') {
          showToast(msg);
        } else {
          alert(msg);
        }
        // ログイン成功時にページ固有の更新関数があれば呼ぶ
        if (window.UserProgress && typeof window.UserProgress.syncFromCloud === 'function') {
          window.UserProgress.syncFromCloud();
        }
        if (typeof renderSavedVocab === 'function') renderSavedVocab();
        if (typeof renderSavedQuizQuestions === 'function') renderSavedQuizQuestions();
        if (typeof updateProfileUI === 'function') updateProfileUI();
        if (typeof renderMyListModal === 'function') renderMyListModal();
        if (typeof renderUnifiedMylistModal === 'function') renderUnifiedMylistModal();
      } catch (err) {
        if (errBox) {
          errBox.textContent = err.message || (isEnBefore ? 'Login failed.' : 'ログインに失敗しました。');
          errBox.style.display = 'block';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = this.isEnglishUi() ? 'Log in' : 'ログイン';
        }
      }
    }

    // ユーザープロファイル確認・ログアウトモーダル表示
    openUserMenu() {
      this.openLoginModal();
    }

    promptLogout() {
      const isEn = this.isEnglishUi();
      const q = isEn ? 'Are you sure you want to log out?' : '完全にログアウトしますか？（先生のログイン維持も解除されます）';
      if (confirm(q)) {
        this.logout();
        const done = this.isEnglishUi() ? 'Logged out' : 'ログアウトしました';
        if (typeof showToast === 'function') showToast(done);
        else alert(done);
      }
    }

    // 生徒ごとの宿題・日記の提出状況サマリー（未確認提出がある場合は緑マーク表示用）
    getStudentSubmissionSummary(studentId) {
      const empty = {
        studentId: String(studentId || ''),
        unseenHomework: 0,
        completedHomework: 0,
        pendingHomework: 0,
        totalHomework: 0,
        unreviewedDiaries: 0,
        totalDiaries: 0,
        reviewNotesCount: 0,
        hasGreenSubmission: false,
        greenCount: 0,
        latestSubmittedAt: ''
      };
      if (!studentId || studentId === 'haku' || studentId === 'admin' || studentId === TRIAL_STUDENT_ID) return empty;
      try {
        const sid = String(studentId);
        let hwList = [];
        let diaries = [];
        let reviews = [];
        try {
          const rawHw = localStorage.getItem('haku_student_homework_' + sid);
          if (rawHw) hwList = JSON.parse(rawHw) || [];
        } catch (e) {}
        try {
          const rawDy = localStorage.getItem('haku_student_diaries_' + sid);
          if (rawDy) diaries = JSON.parse(rawDy) || [];
        } catch (e) {}
        try {
          const rawRv = localStorage.getItem('haku_lesson_reviews_' + sid);
          if (rawRv) reviews = JSON.parse(rawRv) || [];
        } catch (e) {}

        let unseenHomework = 0;
        let completedHomework = 0;
        let pendingHomework = 0;
        let latestAt = '';

        if (Array.isArray(hwList)) {
          hwList.forEach(hw => {
            if (!hw) return;
            if (hw.completed) {
              completedHomework++;
              if (!hw.teacherChecked) {
                unseenHomework++;
                const ts = String(hw.completedAt || hw.date || '');
                if (ts && ts > latestAt) latestAt = ts;
              }
            } else {
              pendingHomework++;
            }
          });
        }

        let unreviewedDiaries = 0;
        if (Array.isArray(diaries)) {
          diaries.forEach(d => {
            if (!d) return;
            if (d.status !== 'reviewed') {
              unreviewedDiaries++;
              const ts = String(d.submittedAt || d.date || '');
              if (ts && ts > latestAt) latestAt = ts;
            }
          });
        }

        const unifiedItems = this.getUnifiedStudentSubmissionItems(sid);
        let unifiedHw = 0;
        let unifiedDy = 0;
        unifiedItems.forEach((it) => {
          if (!it) return;
          if (it.kind === 'diary') unifiedDy += 1;
          else unifiedHw += 1;
          if (it.tsIso && it.tsIso > latestAt) latestAt = it.tsIso;
        });

        const finalUnseenHw = Math.max(unseenHomework, unifiedHw);
        const finalUnreviewedDy = Math.max(unreviewedDiaries, unifiedDy);
        const cloudMeta = this.getCloudStudentSubmissionMeta(sid);
        const greenCount = (unifiedItems.length > 0)
          ? (finalUnseenHw + finalUnreviewedDy)
          : (cloudMeta && !Array.isArray(hwList) && !Array.isArray(diaries) ? cloudMeta.totalUnseen : (finalUnseenHw + finalUnreviewedDy));
        return {
          studentId: sid,
          unseenHomework: finalUnseenHw,
          completedHomework: Math.max(completedHomework, finalUnseenHw),
          pendingHomework,
          totalHomework: Math.max(Array.isArray(hwList) ? hwList.length : 0, finalUnseenHw),
          unreviewedDiaries: finalUnreviewedDy,
          totalDiaries: Math.max(Array.isArray(diaries) ? diaries.length : 0, finalUnreviewedDy),
          reviewNotesCount: Array.isArray(reviews) ? reviews.length : 0,
          hasGreenSubmission: greenCount > 0,
          greenCount,
          latestSubmittedAt: latestAt
        };
      } catch (e) {
        return empty;
      }
    }

    // 全登録生徒の未確認提出（宿題・日記）集計
    getAllSubmissionsSummary() {
      const students = this.getStudents().filter(st => st && st.id !== 'haku' && st.id !== 'admin');
      const byStudent = {};
      const studentsWithGreen = [];
      let totalGreenCount = 0;
      let totalUnseenHomework = 0;
      let totalUnreviewedDiaries = 0;

      students.forEach(st => {
        const s = this.getStudentSubmissionSummary(st.id);
        byStudent[st.id] = s;
        if (s.hasGreenSubmission) {
          studentsWithGreen.push({ student: st, summary: s });
          totalGreenCount += s.greenCount;
          totalUnseenHomework += s.unseenHomework;
          totalUnreviewedDiaries += s.unreviewedDiaries;
        }
      });

      return {
        totalGreenCount,
        totalUnseenHomework,
        totalUnreviewedDiaries,
        studentsWithGreen,
        byStudent
      };
    }

    // 先生が提出済み宿題を確認済にする（緑マークを完了状態へ更新）
    markStudentHomeworkChecked(studentId, hwId) {
      if (!studentId) return false;
      try {
        const key = 'haku_student_homework_' + String(studentId);
        const list = JSON.parse(localStorage.getItem(key) || '[]');
        if (!Array.isArray(list)) return false;
        let changed = false;
        list.forEach(hw => {
          if (!hw) return;
          if (!hwId || hw.id === hwId) {
            if (hw.completed && !hw.teacherChecked) {
              hw.teacherChecked = true;
              hw.teacherCheckedAt = new Date().toISOString();
              changed = true;
            }
          }
        });
        if (changed) {
          localStorage.setItem(key, JSON.stringify(list));
          this.syncLocalSubmissionMetaForStudent(String(studentId));
          if (typeof window !== 'undefined' && window.UserProgress && typeof window.UserProgress.syncLessonHubForStudent === 'function') {
            window.UserProgress.syncLessonHubForStudent(String(studentId));
          }
          this.broadcastAuthSync();
          this.updateAllHeaderUI();
        }
        return changed;
      } catch (e) {
        return false;
      }
    }

    // テキスト連動「今回の宿題」出題・提出・返信・取得API（生徒別完全分離＋Firestore自動同期＋先生🟢通知連動）
    getCurrentHomeworkForStudent(studentId) {
      const sid = String(studentId || (this.currentStudent && this.currentStudent.id) || '');
      const empty = { studentId: sid, currentPending: null, pendingList: [], completedList: [], allList: [] };
      if (!sid || sid === 'haku' || sid === 'admin') return empty;
      try {
        const list = JSON.parse(localStorage.getItem('haku_student_homework_' + sid) || '[]');
        if (!Array.isArray(list)) return empty;
        const pendingList = list.filter(h => h && !h.completed);
        const completedList = list.filter(h => h && h.completed);
        pendingList.sort((a, b) => {
          if (!!b.isCurrentHomework !== !!a.isCurrentHomework) return b.isCurrentHomework ? 1 : -1;
          return String(b.assignedAt || b.updatedAt || b.date || '').localeCompare(String(a.assignedAt || a.updatedAt || a.date || ''));
        });
        completedList.sort((a, b) => String(b.completedAt || b.updatedAt || b.date || '').localeCompare(String(a.completedAt || a.updatedAt || a.date || '')));
        return {
          studentId: sid,
          currentPending: pendingList[0] || null,
          pendingList,
          completedList,
          allList: list
        };
      } catch (e) {
        return empty;
      }
    }

    assignTextbookHomework(studentId, hwInfo) {
      const sid = String(studentId || (this.currentStudent && this.currentStudent.id) || '');
      if (!sid || sid === 'haku' || sid === 'admin' || !hwInfo || !hwInfo.id) return null;
      const key = 'haku_student_homework_' + sid;
      let list = [];
      try { list = JSON.parse(localStorage.getItem(key) || '[]') || []; } catch (e) { list = []; }
      const nowIso = new Date().toISOString();
      const todayStr = nowIso.slice(0, 10);
      list.forEach(item => { if (item) item.isCurrentHomework = false; });
      const idx = list.findIndex(item => item && item.id === hwInfo.id);
      const baseObj = {
        id: String(hwInfo.id),
        type: 'textbook_homework',
        lessonId: String(hwInfo.lessonId || ''),
        lessonUrl: String(hwInfo.lessonUrl || ''),
        title: String(hwInfo.title || 'テキスト宿題'),
        prompt: String(hwInfo.prompt || ''),
        date: todayStr,
        assignedAt: nowIso,
        updatedAt: nowIso,
        isCurrentHomework: true,
        completed: false,
        completedAt: null,
        teacherChecked: false,
        teacherCheckedAt: null,
        studentAnswer: '',
        photoDataUrl: '',
        teacherComment: ''
      };
      if (idx >= 0) {
        list[idx] = {
          ...list[idx],
          ...baseObj,
          studentAnswer: list[idx].studentAnswer || '',
          photoDataUrl: list[idx].photoDataUrl || '',
          teacherComment: list[idx].teacherComment || ''
        };
      } else {
        list.unshift(baseObj);
      }
      try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) {}
      if (typeof window !== 'undefined' && window.UserProgress && typeof window.UserProgress.syncLessonHubForStudent === 'function') {
        window.UserProgress.syncLessonHubForStudent(sid);
      }
      this.broadcastAuthSync();
      this.updateAllHeaderUI();
      return idx >= 0 ? list[idx] : list[0];
    }

    submitTextbookHomework(studentId, hwInfo) {
      const sid = String(studentId || (this.currentStudent && this.currentStudent.id) || '');
      if (!sid || sid === 'haku' || sid === 'admin' || !hwInfo || !hwInfo.id) return null;
      const key = 'haku_student_homework_' + sid;
      let list = [];
      try { list = JSON.parse(localStorage.getItem(key) || '[]') || []; } catch (e) { list = []; }
      const nowIso = new Date().toISOString();
      const todayStr = nowIso.slice(0, 10);
      const idx = list.findIndex(item => item && item.id === hwInfo.id);
      const prev = idx >= 0 ? list[idx] : {};
      const nextObj = {
        ...prev,
        id: String(hwInfo.id),
        type: 'textbook_homework',
        lessonId: String(hwInfo.lessonId || prev.lessonId || ''),
        lessonUrl: String(hwInfo.lessonUrl || prev.lessonUrl || ''),
        title: String(hwInfo.title || prev.title || 'テキスト宿題'),
        prompt: String(hwInfo.prompt || prev.prompt || ''),
        date: prev.date || todayStr,
        updatedAt: nowIso,
        isCurrentHomework: false,
        completed: true,
        completedAt: nowIso,
        teacherChecked: false,
        teacherCheckedAt: null,
        studentAnswer: String(hwInfo.studentAnswer || ''),
        photoDataUrl: String(hwInfo.photoDataUrl !== undefined ? hwInfo.photoDataUrl : (prev.photoDataUrl || '')),
        quizScore: (hwInfo.quizScore !== undefined) ? hwInfo.quizScore : (prev.quizScore !== undefined ? prev.quizScore : null),
        quizTotal: (hwInfo.quizTotal !== undefined) ? hwInfo.quizTotal : (prev.quizTotal !== undefined ? prev.quizTotal : 0),
        quizAnswers: (hwInfo.quizAnswers !== undefined) ? hwInfo.quizAnswers : (prev.quizAnswers || null),
        quizWrongSummary: Array.isArray(hwInfo.quizWrongSummary) ? hwInfo.quizWrongSummary : (Array.isArray(prev.quizWrongSummary) ? prev.quizWrongSummary : []),
        readAloudDone: (hwInfo.readAloudDone !== undefined) ? !!hwInfo.readAloudDone : !!prev.readAloudDone,
        score: (hwInfo.score !== undefined) ? String(hwInfo.score) : (prev.score || '')
      };
      if (idx >= 0) list[idx] = nextObj;
      else list.unshift(nextObj);
      try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) {}
      this.syncLocalSubmissionMetaForStudent(sid);
      if (typeof window !== 'undefined' && window.UserProgress && typeof window.UserProgress.syncLessonHubForStudent === 'function') {
        window.UserProgress.syncLessonHubForStudent(sid);
      }
      this.broadcastAuthSync();
      this.updateAllHeaderUI();
      return nextObj;
    }

    replyTextbookHomework(studentId, hwId, teacherComment) {
      const sid = String(studentId || (this.currentStudent && this.currentStudent.id) || '');
      if (!sid || !hwId) return false;
      const key = 'haku_student_homework_' + sid;
      let list = [];
      try { list = JSON.parse(localStorage.getItem(key) || '[]') || []; } catch (e) { list = []; }
      const idx = list.findIndex(item => item && item.id === hwId);
      if (idx < 0) return false;
      const nowIso = new Date().toISOString();
      list[idx] = {
        ...list[idx],
        teacherComment: String(teacherComment || ''),
        teacherChecked: true,
        teacherCheckedAt: nowIso,
        updatedAt: nowIso
      };
      try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) {}
      this.syncLocalSubmissionMetaForStudent(sid);
      if (typeof window !== 'undefined' && window.UserProgress && typeof window.UserProgress.syncLessonHubForStudent === 'function') {
        window.UserProgress.syncLessonHubForStudent(sid);
      }
      this.broadcastAuthSync();
      this.updateAllHeaderUI();
      return true;
    }

    // 先生用の生徒別進捗＆次回授業メモの取得・保存
    getTeacherStudentNotes() {
      try {
        const parsed = JSON.parse(localStorage.getItem('haku_teacher_student_notes') || '{}');
        return (parsed && typeof parsed === 'object') ? parsed : {};
      } catch (e) {
        return {};
      }
    }

    getTeacherStudentNote(studentId) {
      const all = this.getTeacherStudentNotes();
      return all[String(studentId || '')] || { stage: '', memo: '', updatedAt: '' };
    }

    saveTeacherStudentNote(studentId, patch) {
      if (!studentId) return null;
      try {
        const all = this.getTeacherStudentNotes();
        const prev = all[String(studentId)] || { stage: '', memo: '', updatedAt: '' };
        const next = {
          stage: (patch && typeof patch.stage === 'string') ? patch.stage : prev.stage,
          memo: (patch && typeof patch.memo === 'string') ? patch.memo : prev.memo,
          updatedAt: new Date().toISOString()
        };
        all[String(studentId)] = next;
        localStorage.setItem('haku_teacher_student_notes', JSON.stringify(all));
        this.broadcastAuthSync();
        this.scheduleTeacherPrefsCloudSync();
        return next;
      } catch (e) {
        return null;
      }
    }

    // ---- B-5: 先生メモ・今日の授業予定・ショートカット・発行履歴のクラウド自動同期 (students/haku.teacherPrefs FIX-274) ----
    buildLocalTeacherPrefsSnapshot() {
      const readJson = (k, fallback) => {
        try {
          const raw = localStorage.getItem(k);
          return raw ? JSON.parse(raw) : fallback;
        } catch (_) { return fallback; }
      };
      const studentNotes = readJson('haku_teacher_student_notes', {});
      const todayLessons = readJson('haku_teacher_today_lessons_v1', []);
      const shortcuts = readJson('haku_teacher_mypage_shortcuts_v1', []);
      const issuedInvites = readJson('haku_teacher_issued_invites_v1', []);
      const personalNotes = localStorage.getItem('haku_teacher_mypage_notes_v1') || '';
      const updatedAt = Number(localStorage.getItem('haku_teacher_prefs_updated_at') || 0);
      return {
        studentNotes: (studentNotes && typeof studentNotes === 'object' && !Array.isArray(studentNotes)) ? studentNotes : {},
        todayLessons: Array.isArray(todayLessons) ? todayLessons.slice(0, 30) : [],
        shortcuts: Array.isArray(shortcuts) ? shortcuts.slice(0, 20) : [],
        issuedInvites: Array.isArray(issuedInvites) ? issuedInvites.slice(0, 40) : [],
        personalNotes: String(personalNotes || '').slice(0, 8000),
        updatedAt
      };
    }

    mergeTeacherPrefs(localP, cloudP) {
      const lp = (localP && typeof localP === 'object') ? localP : {};
      const cp = (cloudP && typeof cloudP === 'object') ? cloudP : {};
      const lTs = Number(lp.updatedAt || 0);
      const cTs = Number(cp.updatedAt || 0);

      // 1. Per-student notes: keep newer updatedAt per studentId
      const mergedNotes = {};
      const lNotes = (lp.studentNotes && typeof lp.studentNotes === 'object') ? lp.studentNotes : {};
      const cNotes = (cp.studentNotes && typeof cp.studentNotes === 'object') ? cp.studentNotes : {};
      const allSids = new Set([...Object.keys(cNotes), ...Object.keys(lNotes)]);
      allSids.forEach((sid) => {
        const ln = lNotes[sid];
        const cn = cNotes[sid];
        if (ln && !cn) mergedNotes[sid] = ln;
        else if (cn && !ln) mergedNotes[sid] = cn;
        else if (ln && cn) {
          const lt = Date.parse(ln.updatedAt || '') || 0;
          const ct = Date.parse(cn.updatedAt || '') || 0;
          mergedNotes[sid] = lt >= ct ? ln : cn;
        }
      });

      // 2. Shortcuts, todayLessons, issuedInvites, personalNotes:
      //    When one side has a newer explicit edit timestamp, honor it (so intentional deletions sync);
      //    when both sides are uninitialized (lTs === 0 && cTs === 0), union-merge safely to prevent first-sync data loss.
      const preferLocal = (lTs > cTs) || (lTs === cTs && lTs > 0);
      const mergeLessonsUnion = (la, ca, maxLen) => {
        const byKey = new Map();
        [...la, ...ca].forEach((it) => {
          if (!it || typeof it !== 'object') return;
          const k = String(it.id || `${it.date || ''}_${it.time || ''}_${it.student || ''}`);
          if (!byKey.has(k)) byKey.set(k, it);
        });
        return Array.from(byKey.values()).slice(0, maxLen);
      };
      const pickLessons = (lArr, cArr, maxLen) => {
        const la = Array.isArray(lArr) ? lArr : [];
        const ca = Array.isArray(cArr) ? cArr : [];
        if (lTs === 0 && cTs === 0) return mergeLessonsUnion(la, ca, maxLen);
        if (lTs === 0 && cTs > 0) return ca.length ? ca.slice(0, maxLen) : la.slice(0, maxLen);
        if (cTs === 0 && lTs > 0) return la.length ? la.slice(0, maxLen) : ca.slice(0, maxLen);
        return (preferLocal ? la : ca).slice(0, maxLen);
      };
      const pickShortcuts = (lArr, cArr, maxLen) => {
        const la = Array.isArray(lArr) ? lArr : [];
        const ca = Array.isArray(cArr) ? cArr : [];
        if (lTs === 0 && cTs === 0) return Array.from(new Set([...la, ...ca])).slice(0, maxLen);
        if (lTs === 0 && cTs > 0) return ca.slice(0, maxLen);
        if (cTs === 0 && lTs > 0) return la.slice(0, maxLen);
        return (preferLocal ? la : ca).slice(0, maxLen);
      };
      const mergedInvites = (() => {
        const byKey = new Map();
        const addAll = (arr) => (Array.isArray(arr) ? arr : []).forEach((it) => {
          if (!it || typeof it !== 'object') return;
          const k = String(it.code || it.token || it.url || it.id || JSON.stringify(it));
          if (!byKey.has(k)) byKey.set(k, it);
        });
        if (preferLocal) { addAll(lp.issuedInvites); addAll(cp.issuedInvites); }
        else { addAll(cp.issuedInvites); addAll(lp.issuedInvites); }
        return Array.from(byKey.values()).slice(0, 40);
      })();

      return {
        studentNotes: mergedNotes,
        todayLessons: pickLessons(lp.todayLessons, cp.todayLessons, 30),
        shortcuts: pickShortcuts(lp.shortcuts, cp.shortcuts, 20),
        issuedInvites: mergedInvites,
        personalNotes: (lTs === 0 && cTs > 0) ? String(cp.personalNotes || '') : (preferLocal ? String(lp.personalNotes || '') : String(cp.personalNotes || lp.personalNotes || '')),
        updatedAt: Math.max(lTs, cTs)
      };
    }

    applyMergedTeacherPrefsToLocal(merged) {
      if (!merged || typeof merged !== 'object') return false;
      try {
        localStorage.setItem('haku_teacher_student_notes', JSON.stringify(merged.studentNotes || {}));
        localStorage.setItem('haku_teacher_today_lessons_v1', JSON.stringify(Array.isArray(merged.todayLessons) ? merged.todayLessons : []));
        localStorage.setItem('haku_teacher_mypage_shortcuts_v1', JSON.stringify(Array.isArray(merged.shortcuts) ? merged.shortcuts : []));
        localStorage.setItem('haku_teacher_issued_invites_v1', JSON.stringify(Array.isArray(merged.issuedInvites) ? merged.issuedInvites : []));
        if (typeof merged.personalNotes === 'string' && merged.personalNotes) {
          localStorage.setItem('haku_teacher_mypage_notes_v1', merged.personalNotes);
        }
        if (merged.updatedAt) {
          localStorage.setItem('haku_teacher_prefs_updated_at', String(merged.updatedAt));
        }
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          try { window.dispatchEvent(new CustomEvent('haku-teacher-prefs-synced', { detail: merged })); } catch (_) {}
        }
        return true;
      } catch (_) {
        return false;
      }
    }

    scheduleTeacherPrefsCloudSync() {
      try { localStorage.setItem('haku_teacher_prefs_updated_at', String(Date.now())); } catch (_) {}
      if (isCloudSyncBlocked() || !this.hasTeacherSession()) return;
      if (this._teacherPrefsSyncTimer) clearTimeout(this._teacherPrefsSyncTimer);
      this._teacherPrefsSyncTimer = setTimeout(() => {
        this._teacherPrefsSyncTimer = null;
        this.syncTeacherPrefsToCloud().catch(() => {});
      }, 900);
    }

    async syncTeacherPrefsToCloud() {
      if (isCloudSyncBlocked() || !this.hasTeacherSession()) {
        return { ok: true, skipped: true };
      }
      const token = await this.getTeacherRestIdToken();
      if (!token) return { ok: false, reason: 'NO_TEACHER_TOKEN' };
      const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/students/haku`;
      let cloudPrefs = {};
      let preReadOk = false;
      try {
        const getResp = await authFetch(baseUrl, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (getResp && getResp.ok) {
          preReadOk = true;
          const doc = fromFsDoc(await getResp.json());
          if (doc && doc.teacherPrefs && typeof doc.teacherPrefs === 'object') {
            cloudPrefs = doc.teacherPrefs;
          }
        } else if (getResp && getResp.status === 404) {
          preReadOk = true;
        }
      } catch (_) {}
      if (!preReadOk) return { ok: false, reason: 'PRE_MERGE_READ_FAILED' };

      const localPrefs = this.buildLocalTeacherPrefsSnapshot();
      const merged = this.mergeTeacherPrefs(localPrefs, cloudPrefs);
      merged.updatedAt = Math.max(Number(merged.updatedAt || 0), Date.now());
      this.applyMergedTeacherPrefsToLocal(merged);

      try {
        const patchResp = await authFetch(`${baseUrl}?updateMask.fieldPaths=teacherPrefs`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            fields: {
              teacherPrefs: toFsValue(merged)
            }
          })
        });
        return (patchResp && patchResp.ok) ? { ok: true } : { ok: false, reason: `HTTP_${patchResp ? patchResp.status : 'ERR'}` };
      } catch (err) {
        return { ok: false, reason: (err && err.message) || 'PREFS_PATCH_ERROR' };
      }
    }

    _ensureGlobalTeacherSubmissionsPolling() {
      if (typeof window === 'undefined' || typeof setInterval !== 'function') return;
      if (isCloudSyncBlocked() || !this.hasTeacherSession()) {
        if (this._globalTeacherSubPollTimer) {
          clearInterval(this._globalTeacherSubPollTimer);
          this._globalTeacherSubPollTimer = null;
        }
        return;
      }
      if (!this._globalTeacherSubPollTimer) {
        this._globalTeacherSubPollTimer = setInterval(() => {
          if (typeof document !== 'undefined' && document.hidden) return;
          if (!this.hasTeacherSession() || isCloudSyncBlocked()) {
            clearInterval(this._globalTeacherSubPollTimer);
            this._globalTeacherSubPollTimer = null;
            return;
          }
          this.fetchStudentsSubmissionsFromCloud().catch(() => {});
        }, 30000);
      }
    }

    // 全ページ共通の先生専用未読通知ピル（textbooks / dictionary / flashcards / JLPT各ページの右上アバター・先生ボタン上へ自動付与・生徒画面は非表示）
    renderGlobalTeacherUnreadBadges() {
      if (typeof document === 'undefined') return;
      const isTeacher = this.isTeacher();
      const uCnt = isTeacher ? this.getTotalUnreadTeacherNotificationCount() : 0;
      const targets = [
        document.getElementById('tb-header-avatar'),
        document.getElementById('dict-header-avatar'),
        (document.getElementById('viewFlashcards') ? document.getElementById('userBtn') : null),
        document.getElementById('auth-user-avatar')
      ].filter(Boolean);

      targets.forEach((el) => {
        let dot = el.querySelector('.haku-global-unread-dot');
        if (!isTeacher || uCnt <= 0) {
          if (dot && dot.parentNode) dot.parentNode.removeChild(dot);
          return;
        }
        if (getComputedStyle(el).position === 'static') {
          el.style.position = 'relative';
        }
        el.style.overflow = 'visible';
        if (!dot) {
          dot = document.createElement('span');
          dot.className = 'haku-global-unread-dot';
          dot.setAttribute('aria-hidden', 'true');
          dot.style.cssText = 'position:absolute;top:-5px;right:-6px;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:#FDF0BC;color:#7A5600;border:1px solid #E2C96E;font-size:10px;font-weight:800;line-height:1;display:inline-flex;align-items:center;justify-content:center;pointer-events:none;box-sizing:border-box;z-index:20;box-shadow:0 1px 2px rgba(0,0,0,0.12);';
          el.appendChild(dot);
        }
        dot.textContent = uCnt > 99 ? '99+' : String(uCnt);
        dot.setAttribute('data-unread-count', String(uCnt));
      });
    }

    // 全画面上部の常設先生バーはUI簡素化のため廃止（FIX-050: 新UIでは先生のホーム画面に生徒切替を統合し、テキスト・フラッシュカード・設定へ自動反映する）
    renderGlobalTeacherBar() {
      if (typeof document === 'undefined') return;
      const bar = document.getElementById('global-teacher-session-bar');
      if (bar && bar.parentNode) {
        bar.parentNode.removeChild(bar);
      }
      return;
    }

    // ヘッダーUIを全画面で自動検出＆更新
    updateAllHeaderUI() {
      const s = this.currentStudent;
      const isTeacher = this.isTeacher();
      const hasTeacher = this.hasTeacherSession();
      const isTrial = this.isTrialMode();
      const isTargetStudent = !!(s && s.id !== 'haku' && s.id !== 'admin' && s.id !== TRIAL_STUDENT_ID);

      this.renderGlobalTeacherBar();

      // 1. フラッシュカード用バッジ (headerStudentBadge) ＆ 先生ダッシュボード管理ボタン (userBtn)
      const fcBadge = document.getElementById('headerStudentBadge');
      if (fcBadge) {
        if (isTrial) {
          fcBadge.textContent = '体験';
          fcBadge.style.background = '#EFF7F3';
          fcBadge.style.borderColor = '#A8CBB9';
          fcBadge.style.color = '#205442';
        } else {
          fcBadge.style.background = '';
          fcBadge.style.borderColor = '';
          fcBadge.style.color = '';
          if (s) {
            if (isTeacher) {
              fcBadge.textContent = isTargetStudent ? `${s.name}` : 'ハク先生';
            } else {
              fcBadge.textContent = `Student: ${s.name}`;
            }
          } else {
            fcBadge.textContent = 'Student: Guest';
          }
        }
      }
      const fcTeacherBtn = document.getElementById('userBtn');
      if (fcTeacherBtn && document.getElementById('viewFlashcards')) {
        if (isTeacher) {
          fcTeacherBtn.classList.remove('hidden');
          fcTeacherBtn.classList.add('flex');
        } else {
          fcTeacherBtn.classList.add('hidden');
          fcTeacherBtn.classList.remove('flex');
        }
      }

      // 2. 総合ポータル用マイページボタン (header-user-name, top-user-chip)
      const isEnUi = this.isEnglishUi();
      const portalUserName = document.getElementById('header-user-name');
      if (portalUserName) {
        if (isTrial) {
          portalUserName.textContent = '体験';
        } else if (s) {
          portalUserName.textContent = isTeacher
            ? (isTargetStudent ? `${s.name}` : 'ハク先生')
            : `${s.name}`;
        } else {
          portalUserName.textContent = isEnUi ? 'My Page' : 'マイページ';
        }
      }

      // 3. JLPT練習ページ用バッジ (auth-nav-logged-in / auth-nav-logged-out / auth-user-name)
      const jlptLoggedIn = document.getElementById('auth-nav-logged-in');
      const jlptLoggedOut = document.getElementById('auth-nav-logged-out');
      const jlptUserName = document.getElementById('auth-user-name');
      const jlptAvatar = document.getElementById('auth-user-avatar');

      if (jlptLoggedIn && jlptLoggedOut) {
        if (s) {
          jlptLoggedIn.style.display = 'flex';
          jlptLoggedOut.style.display = 'none';
          if (jlptUserName) jlptUserName.textContent = isTrial ? '体験' : (isTeacher ? (isTargetStudent ? `${s.name} さん` : 'ハク先生') : (isEnUi ? s.name : `${s.name} さん`));
          if (jlptAvatar) jlptAvatar.textContent = isTrial ? '体' : (isTeacher ? '先' : (s.name || (isEnUi ? 'U' : 'ユ')).charAt(0).toUpperCase());
        } else {
          jlptLoggedIn.style.display = 'none';
          jlptLoggedOut.style.display = 'flex';
        }
      }
      this.renderGlobalTeacherUnreadBadges();

      // 4. 動的マウントバッジ (.unified-student-badge)
      const escBadge = (str) => String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      document.querySelectorAll('.unified-student-badge').forEach(el => {
        if (isTrial) {
          el.innerHTML = `<span style="font-weight:700; color:#205442;">体験</span>`;
          el.title = '体験モード中（既存生徒のデータには影響しません）';
          el.onclick = () => this.openUserMenu();
        } else if (s) {
          const badgeTitle = isTeacher
            ? (isTargetStudent ? `ハク先生 ➔ ${s.name}` : 'ハク先生')
            : s.name;
          el.innerHTML = `
            <span style="font-weight:700;">${escBadge(badgeTitle)}</span>
            <span style="font-size:10px; background:rgba(0,0,0,0.08); padding:2px 6px; border-radius:6px; margin-left:2px;">ID: ${escBadge(s.id)}</span>
          `;
          el.title = isEnUi ? 'Account settings & Log out' : 'クリックしてアカウント確認・ログアウト';
          el.onclick = () => this.openUserMenu();
        } else {
          el.innerHTML = `
            <span style="font-weight:700;">${isEnUi ? 'Log in' : 'ログイン'}</span>
          `;
          el.title = isEnUi ? 'Log in with Student ID & Password' : '生徒ID・パスコードでログイン';
          el.onclick = () => this.openLoginModal();
        }
      });

      // 5. 授業復習・宿題・先生用板書ボタンの表示制御（生徒・未ログイン・生徒目線プレビュー中は非表示、先生モード中のみ表示）
      const showHub = this.isLessonHubVisibleForCurrentUser();
      document.querySelectorAll('.teacher-only-lesson-hub').forEach(el => {
        const strictTeacher = el.classList.contains('teacher-strict-only');
        const visible = strictTeacher ? isTeacher : showHub;
        el.style.display = visible ? (el.dataset.teacherDisplay || '') : 'none';
      });
      if (window.LessonHub && typeof window.LessonHub.onAuthChanged === 'function') {
        try { window.LessonHub.onAuthChanged(); } catch (e) {}
      }
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try { window.dispatchEvent(new CustomEvent('haku-auth-synced')); } catch (e) {}
      }
    }

    initAutoHeader() {
      this.updateAllHeaderUI();

      // 各ページの既存ログインボタンにイベントを上書き/接続
      const oldLoginBtns = document.querySelectorAll('[onclick="openAuthModal()"], [onclick="openAuthModal(\'login\')"]');
      oldLoginBtns.forEach(btn => {
        btn.setAttribute('onclick', 'window.AppAuth.openLoginModal()');
      });
    }
  }

  // グローバル公開 (後方互換性のため AppAuth と StudentAuth の両方で提供)
  const authInstance = new UnifiedAuthManager();
  window.StudentAuth = authInstance;
  window.AppAuth = authInstance;
})();
