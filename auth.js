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
    { id: "0028", name: "生徒28", lang: "en", passcode: "2233" }
  ];

  const STORAGE_KEY_STUDENT_ID = 'haku_current_student_id';
  const STORAGE_KEY_STUDENTS_LIST = 'haku_students';
  const STORAGE_KEY_TEACHER_SESSION = 'haku_teacher_session';
  const STORAGE_KEY_TEACHER_STUDENT_VIEW = 'haku_teacher_student_view_mode';
  const STORAGE_KEY_TEACHER_PREVIEW_MODE = 'haku_teacher_preview_mode';
  const STORAGE_KEY_AUTH_SYNC_TS = 'haku_auth_sync_ts';
  const STORAGE_KEY_UI_LANG = 'haku_ui_lang';
  const STORAGE_KEY_TEACHER_UI_LANG = 'haku_teacher_ui_lang';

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
          if (!e || !e.key || e.key === STORAGE_KEY_STUDENT_ID || e.key === STORAGE_KEY_STUDENTS_LIST || e.key === STORAGE_KEY_TEACHER_SESSION || e.key === STORAGE_KEY_TEACHER_STUDENT_VIEW || e.key === STORAGE_KEY_TEACHER_PREVIEW_MODE || e.key === STORAGE_KEY_AUTH_SYNC_TS || e.key === STORAGE_KEY_UI_LANG || e.key === STORAGE_KEY_TEACHER_UI_LANG) {
            this.syncSessionFromStorage();
            if (e && (e.key === STORAGE_KEY_UI_LANG || e.key === STORAGE_KEY_TEACHER_UI_LANG)) {
              this.updateAllHeaderUI();
              try { window.dispatchEvent(new CustomEvent('haku-ui-lang-changed', { detail: { lang: this.getUiLang() } })); } catch (err) {}
            }
          }
        });
        window.addEventListener('pageshow', () => this.syncSessionFromStorage());
        window.addEventListener('focus', () => this.syncSessionFromStorage());
      }
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) this.syncSessionFromStorage();
        });
      }

      // DOM構築後に自動UI更新
      if (typeof document !== 'undefined' && document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.initAutoHeader());
      } else if (typeof setTimeout === 'function') {
        setTimeout(() => this.initAutoHeader(), 50);
      }
    }

    computeSessionSnapshotKey() {
      let sid = '', ts = '', pv = '', pm = '';
      try {
        sid = localStorage.getItem(STORAGE_KEY_STUDENT_ID) || '';
        ts = localStorage.getItem(STORAGE_KEY_TEACHER_SESSION) || '';
        pv = localStorage.getItem(STORAGE_KEY_TEACHER_STUDENT_VIEW) || '';
        pm = localStorage.getItem(STORAGE_KEY_TEACHER_PREVIEW_MODE) || '';
      } catch (e) {}
      return `${sid}|${ts}|${pv}|${pm}`;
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
            parsed.forEach(s => {
              if (s && String(s.id) === '0017' && s.name === 'ハンウ') {
                s.name = 'ハウン';
                migrated = true;
              }
            });
            if (migrated) {
              try { localStorage.setItem(STORAGE_KEY_STUDENTS_LIST, JSON.stringify(parsed)); } catch (e) {}
            }
            return parsed;
          }
        } catch(e) {}
      }
      if (window.INITIAL_STUDENTS && Array.isArray(window.INITIAL_STUDENTS)) {
        return window.INITIAL_STUDENTS;
      }
      return DEFAULT_STUDENTS;
    }

    renameStudent(studentId, newName) {
      const sid = String(studentId || '').trim();
      const trimmed = String(newName || '').trim();
      if (!sid || !trimmed) return null;

      const list = this.getStudents().map(s => ({ ...s }));
      let target = list.find(s => String(s.id).toLowerCase() === sid.toLowerCase());
      if (target) {
        target.name = trimmed;
      } else {
        const def = DEFAULT_STUDENTS.find(s => String(s.id).toLowerCase() === sid.toLowerCase());
        target = def ? { ...def, name: trimmed } : { id: sid, name: trimmed, lang: 'en', passcode: '' };
        list.push(target);
      }

      try {
        localStorage.setItem(STORAGE_KEY_STUDENTS_LIST, JSON.stringify(list));
      } catch (e) {}
      if (Array.isArray(window.INITIAL_STUDENTS)) {
        const initTarget = window.INITIAL_STUDENTS.find(s => s && String(s.id).toLowerCase() === sid.toLowerCase());
        if (initTarget) initTarget.name = trimmed;
      }

      this.refreshCurrentStudent();
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();

      // 本番Firebase接続時のみクラウド側nameも非破壊マージ同期
      try {
        if (this.fbDb && !(typeof window !== 'undefined' && window.__E2E_BLOCK_FIRESTORE__)) {
          this.fbDb.collection('students').doc(sid).set({ name: trimmed }, { merge: true }).catch(() => {});
        }
      } catch (e) {}

      return target;
    }

    getNextStudentId() {
      const list = this.getStudents();
      let maxNum = 28;
      list.forEach(s => {
        if (!s || !s.id) return;
        const n = parseInt(String(s.id), 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      });
      return String(maxNum + 1).padStart(4, '0');
    }

    addStudent(payload) {
      const data = payload || {};
      const name = String(data.name || '').trim();
      if (!name) return null;
      const list = this.getStudents().map(s => ({ ...s }));
      const newId = String(data.id || this.getNextStudentId()).trim();
      const lang = String(data.lang || 'en').trim() || 'en';
      const passcode = String(data.passcode || String(Math.floor(1000 + Math.random() * 9000))).trim();
      const profileNote = String(data.profileNote || '').trim();
      const newStu = {
        id: newId,
        name: name,
        lang: lang,
        passcode: passcode,
        profileNote: profileNote,
        hidden: false
      };
      list.push(newStu);
      try {
        localStorage.setItem(STORAGE_KEY_STUDENTS_LIST, JSON.stringify(list));
      } catch (e) {}
      if (Array.isArray(window.INITIAL_STUDENTS)) {
        window.INITIAL_STUDENTS.push({ ...newStu });
      }
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();
      try {
        if (this.fbDb && !(typeof window !== 'undefined' && window.__E2E_BLOCK_FIRESTORE__)) {
          this.fbDb.collection('students').doc(newId).set({
            id: newId,
            name: name,
            lang: lang,
            profileNote: profileNote,
            hidden: false
          }, { merge: true }).catch(() => {});
        }
      } catch (e) {}
      return newStu;
    }

    updateStudentProfile(studentId, patch) {
      const sid = String(studentId || '').trim();
      if (!sid || sid === 'haku' || sid === 'admin') return null;
      const p = patch || {};
      const list = this.getStudents().map(s => ({ ...s }));
      let target = list.find(s => String(s.id).toLowerCase() === sid.toLowerCase());
      if (!target) {
        const def = DEFAULT_STUDENTS.find(s => String(s.id).toLowerCase() === sid.toLowerCase());
        target = def ? { ...def } : { id: sid, name: sid, lang: 'en', passcode: '' };
        list.push(target);
      }
      if (typeof p.name === 'string' && p.name.trim()) target.name = p.name.trim();
      if (typeof p.lang === 'string' && p.lang.trim()) target.lang = p.lang.trim();
      if (typeof p.passcode === 'string' && p.passcode.trim()) target.passcode = p.passcode.trim();
      if (typeof p.profileNote === 'string') target.profileNote = p.profileNote;
      if (typeof p.hidden === 'boolean') target.hidden = p.hidden;

      try {
        localStorage.setItem(STORAGE_KEY_STUDENTS_LIST, JSON.stringify(list));
      } catch (e) {}
      if (Array.isArray(window.INITIAL_STUDENTS)) {
        const initTarget = window.INITIAL_STUDENTS.find(s => s && String(s.id).toLowerCase() === sid.toLowerCase());
        if (initTarget) Object.assign(initTarget, target);
      }

      this.refreshCurrentStudent();
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();

      try {
        if (this.fbDb && !(typeof window !== 'undefined' && window.__E2E_BLOCK_FIRESTORE__)) {
          this.fbDb.collection('students').doc(sid).set({
            name: target.name,
            lang: target.lang,
            profileNote: target.profileNote || '',
            hidden: !!target.hidden
          }, { merge: true }).catch(() => {});
        }
      } catch (e) {}
      return target;
    }

    deleteStudent(studentId) {
      const sid = String(studentId || '').trim();
      if (!sid || sid === 'haku' || sid === 'admin') return false;
      const list = this.getStudents().filter(s => s && String(s.id).toLowerCase() !== sid.toLowerCase());
      try {
        localStorage.setItem(STORAGE_KEY_STUDENTS_LIST, JSON.stringify(list));
      } catch (e) {}
      if (Array.isArray(window.INITIAL_STUDENTS)) {
        window.INITIAL_STUDENTS = window.INITIAL_STUDENTS.filter(s => s && String(s.id).toLowerCase() !== sid.toLowerCase());
      }
      if (this.currentStudent && String(this.currentStudent.id).toLowerCase() === sid.toLowerCase()) {
        try { localStorage.setItem(STORAGE_KEY_STUDENT_ID, 'haku'); } catch (e) {}
      }
      this.refreshCurrentStudent();
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();
      return true;
    }

    getPasscodeForStudent(studentId) {
      if (!studentId || studentId === 'guest') return '';
      const lower = String(studentId).toLowerCase();
      const fromList = this.getStudents().find(s => s && String(s.id).toLowerCase() === lower);
      if (fromList && fromList.passcode) return fromList.passcode;
      const fromDefault = DEFAULT_STUDENTS.find(s => String(s.id).toLowerCase() === lower);
      return fromDefault ? fromDefault.passcode : '';
    }

    refreshCurrentStudent() {
      let studentId = localStorage.getItem(STORAGE_KEY_STUDENT_ID);
      if (studentId === 'haku' || studentId === 'admin') {
        try { localStorage.setItem(STORAGE_KEY_TEACHER_SESSION, 'true'); } catch (e) {}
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
      localStorage.setItem(STORAGE_KEY_TEACHER_SESSION, 'true');
      localStorage.setItem(STORAGE_KEY_STUDENT_ID, nextId);
      this.refreshCurrentStudent();
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();
      if (typeof showToast === 'function' && this.currentStudent) {
        const msg = (nextId === 'haku' || nextId === 'admin')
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
          student_after: '生徒画面（ログイン後・編集中）プレビューに切り替えました',
          student_before: 'ログイン前画面（編集中）プレビューに切り替えました',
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
      if (this.currentStudent && this.currentStudent.id) {
        return localStorage.getItem('haku_lesson_hub_visible_' + this.currentStudent.id) === 'true';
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
      const u = this.getCurrentUser();
      this.listeners.forEach(cb => {
        try { cb(u); } catch(e) { console.error(e); }
      });
    }

    async ensureCloudAuth(studentId, passcode) {
      if (typeof window !== 'undefined' && window.location && /[?&](__e2e_test|__colin_parity|__audit_sid|__teacher_sync_e2e)=/.test(window.location.search || '')) {
        return false;
      }
      this.initFirebase();
      if (!this.fbAuth) return false;
      const email = `${studentId}@haku.local`;
      const pass = `haku_${passcode}_sec`;
      try {
        await this.fbAuth.signInWithEmailAndPassword(email, pass);
        return true;
      } catch (err) {
        if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
          try {
            await this.fbAuth.createUserWithEmailAndPassword(email, pass);
            return true;
          } catch(createErr) {
            console.warn('Cloud create error:', createErr);
          }
        }
        return false;
      }
    }

    async login(studentIdOrName, passcode) {
      const inputId = (studentIdOrName || '').trim();
      const inputPass = (passcode || '').trim();

      const isEn = this.isEnglishUi();
      if (!inputPass) throw new Error(isEn ? 'Please enter your password.' : 'パスワードを入力してください。');

      // 先生・管理者チェック (ppooiillkk または ppooii0099 — ID未入力や teacher / 0000 でも先生認証を許可)
      const lowerId = inputId.toLowerCase();
      const isTeacherAttempt = (!inputId || lowerId === 'haku' || inputId === 'ハク' || inputId === 'ハク先生' || inputId === '先生' || lowerId === 'teacher' || lowerId === 'admin' || inputId === '管理者' || inputId === '0000');
      if (isTeacherAttempt && (inputPass === 'ppooiillkk' || inputPass === 'ppooii0099')) {
        const teacher = { id: 'haku', name: 'ハク先生', lang: 'ja', passcode: inputPass };
        localStorage.setItem(STORAGE_KEY_TEACHER_SESSION, 'true');
        localStorage.setItem(STORAGE_KEY_TEACHER_STUDENT_VIEW, 'false');
        localStorage.setItem(STORAGE_KEY_TEACHER_PREVIEW_MODE, 'teacher');
        localStorage.setItem(STORAGE_KEY_STUDENT_ID, teacher.id);
        this.currentStudent = teacher;
        this.ensureCloudAuth('haku', inputPass).catch(() => {});
        this.broadcastAuthSync();
        this.notify();
        this.updateAllHeaderUI();
        return teacher;
      }

      if (!inputId) throw new Error(isEn ? 'Please enter your ID.' : 'IDを入力してください。');

      // 通常生徒チェック
      const list = this.getStudents();
      let matched = list.find(s => 
        (s.id.toLowerCase() === inputId.toLowerCase() || s.name.toLowerCase() === inputId.toLowerCase()) &&
        s.passcode === inputPass
      ) || DEFAULT_STUDENTS.find(s =>
        (s.id.toLowerCase() === inputId.toLowerCase() || s.name.toLowerCase() === inputId.toLowerCase()) &&
        s.passcode === inputPass
      );

      // パスコードが直接一致しない場合、Cloud Authを試行
      if (!matched) {
        const candidate = list.find(s => s.id.toLowerCase() === inputId.toLowerCase() || s.name.toLowerCase() === inputId.toLowerCase()) ||
                          DEFAULT_STUDENTS.find(s => s.id.toLowerCase() === inputId.toLowerCase() || s.name.toLowerCase() === inputId.toLowerCase());
        const tryId = candidate ? candidate.id : inputId;
        const cloudOk = await this.ensureCloudAuth(tryId, inputPass);
        if (cloudOk) {
          if (candidate) {
            candidate.passcode = inputPass;
            matched = candidate;
          } else {
            matched = { id: tryId, name: `生徒${tryId}`, lang: 'en', passcode: inputPass };
          }
        }
      }

      if (!matched) {
        throw new Error(isEn ? 'Invalid ID or password.' : 'IDまたはパスワードが正しくありません。');
      }

      // ★重要：もし既にこの端末で先生がログイン済みなら、生徒IDでログインしても先生の権限(haku_teacher_session)は維持してログアウトさせない！
      localStorage.setItem(STORAGE_KEY_STUDENT_ID, matched.id);
      this.currentStudent = matched;
      this.ensureCloudAuth(matched.id, matched.passcode).catch(() => {});
      this.broadcastAuthSync();
      this.notify();
      this.updateAllHeaderUI();
      return matched;
    }

    logout() {
      localStorage.removeItem(STORAGE_KEY_STUDENT_ID);
      localStorage.removeItem(STORAGE_KEY_TEACHER_SESSION);
      localStorage.removeItem(STORAGE_KEY_TEACHER_STUDENT_VIEW);
      localStorage.removeItem(STORAGE_KEY_TEACHER_PREVIEW_MODE);
      this.currentStudent = null;
      if (this.fbAuth && this.fbAuth.currentUser) {
        this.fbAuth.signOut().catch(() => {});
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
      modal.style.display = 'flex';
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
              <input type="text" id="uauth-id-input" placeholder="IDを入力" autocomplete="username" style="width:100%; padding:10px 12px; border:1.5px solid #D9DFEA; border-radius:8px; font-size:0.9rem; font-weight:500; color:#1E1F26; background:#FFFFFF; box-sizing:border-box; outline:none; transition:border-color 0.15s, box-shadow 0.15s;" onfocus="this.style.borderColor='#283655';this.style.boxShadow='0 0 0 3px rgba(40,54,85,0.12)'" onblur="this.style.borderColor='#D9DFEA';this.style.boxShadow='none'">
            </div>

            <div>
              <label id="uauth-pass-label" for="uauth-pass-input" style="display:block; font-size:0.78rem; font-weight:600; color:#3F3F46; margin-bottom:6px;">パスワード</label>
              <div style="position:relative;">
                <input type="password" id="uauth-pass-input" placeholder="パスワードを入力" autocomplete="current-password" style="width:100%; padding:10px 40px 10px 12px; border:1.5px solid #D9DFEA; border-radius:8px; font-size:0.9rem; font-weight:500; color:#1E1F26; background:#FFFFFF; box-sizing:border-box; outline:none; transition:border-color 0.15s, box-shadow 0.15s;" onfocus="this.style.borderColor='#283655';this.style.boxShadow='0 0 0 3px rgba(40,54,85,0.12)'" onblur="this.style.borderColor='#D9DFEA';this.style.boxShadow='none'">
                <button type="button" id="uauth-pass-toggle" aria-label="パスワードを表示切替" onclick="window.AppAuth.togglePassVisibility()" style="position:absolute; right:8px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:#71717A; padding:4px; display:inline-flex; align-items:center; justify-content:center;" onmouseover="this.style.color='#283655'" onmouseout="this.style.color='#71717A'">
                  <svg id="uauth-pass-eye" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>
                </button>
              </div>
            </div>

            <button type="submit" id="uauth-submit-btn" style="margin-top:6px; background:#283655; color:#FFFFFF; border:none; padding:11px 16px; border-radius:8px; font-size:0.9rem; font-weight:700; cursor:pointer; transition:background-color 0.15s;" onmouseover="if(!this.disabled)this.style.background='#1E1F26'" onmouseout="if(!this.disabled)this.style.background='#283655'">
              ログイン
            </button>
          </form>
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
      if (!studentId || studentId === 'haku' || studentId === 'admin') return empty;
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

        const greenCount = unseenHomework + unreviewedDiaries;
        return {
          studentId: sid,
          unseenHomework,
          completedHomework,
          pendingHomework,
          totalHomework: Array.isArray(hwList) ? hwList.length : 0,
          unreviewedDiaries,
          totalDiaries: Array.isArray(diaries) ? diaries.length : 0,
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
        return next;
      } catch (e) {
        return null;
      }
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
      const isTargetStudent = !!(s && s.id !== 'haku' && s.id !== 'admin');

      this.renderGlobalTeacherBar();

      // 1. フラッシュカード用バッジ (headerStudentBadge) ＆ 先生ダッシュボード管理ボタン (userBtn)
      const fcBadge = document.getElementById('headerStudentBadge');
      if (fcBadge) {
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
        if (s) {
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
          if (jlptUserName) jlptUserName.textContent = isTeacher ? (isTargetStudent ? `${s.name} さん` : 'ハク先生') : (isEnUi ? s.name : `${s.name} さん`);
          if (jlptAvatar) jlptAvatar.textContent = isTeacher ? '先' : (s.name || (isEnUi ? 'U' : 'ユ')).charAt(0).toUpperCase();
        } else {
          jlptLoggedIn.style.display = 'none';
          jlptLoggedOut.style.display = 'flex';
        }
      }

      // 4. 動的マウントバッジ (.unified-student-badge)
      document.querySelectorAll('.unified-student-badge').forEach(el => {
        if (s) {
          const badgeTitle = isTeacher
            ? (isTargetStudent ? `ハク先生 ➔ ${s.name}` : 'ハク先生')
            : s.name;
          el.innerHTML = `
            <span style="font-weight:700;">${badgeTitle}</span>
            <span style="font-size:10px; background:rgba(0,0,0,0.08); padding:2px 6px; border-radius:6px; margin-left:2px;">ID: ${s.id}</span>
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
