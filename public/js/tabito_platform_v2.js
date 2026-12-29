/**
 * Tabito Japanese — Next-Gen Platform Client v2 (js/tabito_platform_v2.js)
 * Domain: tabitojapanese.com | API: https://api.tabitojapanese.com
 *
 * Completely independent & non-breaking foundation implementing Checklist #1-#7:
 *  #1 Reason-separated entitlements (selfPaid / teacherSeat / promo) + Teacher-paid vs Student-self
 *  #2 All user data & private R2 media under users/{uid}/... + 1-button complete account deletion
 *  #3 UTC timestamps + local lessonDate + IANA timezone handling
 *  #4 WebP compression (<= 500KB) + server-enforced daily usage counters
 *  #5 Built-in unitIds / tags / teacherId on all lesson records
 *  #6 Immediate private R2 media cleanup when deleting lesson records
 *  #7 Pluggable auth adapter (Web Firebase Auth -> future Capacitor native iOS/Android + Apple Sign-In),
 *     multi-teacher one-time invite links, and 1-tap legacy student migration.
 *
 * UI design rules (2026-12-08 locked):
 *  - Indigo Navy (#283655), subtle radius (12px card / 8px inputs & buttons), zero emojis, clean SVG icons.
 */
(function (global) {
  'use strict';

  const DEFAULT_CONFIG = {
    appDomain: 'tabitojapanese.com',
    apiBaseUrl: 'https://api.tabitojapanese.com',
    maxImageBytes: 500000,
    defaultPageLimit: 10,
    enableAppleSignIn: false // Turn true when iOS App Store Developer account is activated in summer
  };

  const SVG_ICONS = {
    close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    google: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.28 14.3A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.58.38-2.3V6.6H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.4l4-3.1z"/><path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.6l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"/></svg>',
    apple: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.37 1.64c0 1.14-.42 2.21-1.15 3.01-.75.83-1.97 1.47-3.18 1.38-.15-1.1.38-2.26 1.12-3.04.78-.82 2.09-1.42 3.21-1.35zm3.74 16.58c-.55 1.24-.81 1.79-1.52 2.89-1 1.54-2.41 3.46-4.15 3.48-1.55.02-1.95-1.01-4.05-1-2.1.01-2.54 1.02-4.1 1-1.74-.02-3.07-1.75-4.07-3.29C-.55 17.07-.82 11.79 1.65 8.13c1.18-1.76 3.04-2.8 4.79-2.8 1.79 0 2.91 1 4.39 1 1.43 0 2.3-1 4.37-1 1.56 0 3.21.85 4.39 2.32-3.86 2.11-3.23 7.62.52 9.57z"/></svg>',
    link: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    copy: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>'
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ==========================================================================
  // #3 Timezone & Local Date Helpers (UTC + Local Date dual storage)
  // ==========================================================================

  function getUserTimezone() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return tz && typeof tz === 'string' ? tz : 'UTC';
    } catch (e) {
      return 'UTC';
    }
  }

  function getLocalDateString(dateInput, timeZone) {
    const d = dateInput ? new Date(dateInput) : new Date();
    const tz = timeZone || getUserTimezone();
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(d);
      const y = (parts.find((p) => p.type === 'year') || {}).value;
      const m = (parts.find((p) => p.type === 'month') || {}).value;
      const day = (parts.find((p) => p.type === 'day') || {}).value;
      if (y && m && day) return `${y}-${m}-${day}`;
    } catch (e) {}
    return d.toISOString().slice(0, 10);
  }

  function buildLessonRecordMeta(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const timezone = o.timezone || getUserTimezone();
    const nowIso = new Date().toISOString();
    const lessonDate = /^\d{4}-\d{2}-\d{2}$/.test(String(o.lessonDate || ''))
      ? String(o.lessonDate)
      : getLocalDateString(nowIso, timezone);
    const unitIds = Array.isArray(o.unitIds)
      ? Array.from(new Set(o.unitIds.map((u) => String(u).trim()).filter(Boolean)))
      : [];
    const tags = Array.isArray(o.tags)
      ? Array.from(new Set(o.tags.map((t) => String(t).trim()).filter(Boolean)))
      : [];
    return {
      createdAtUtc: o.createdAtUtc || nowIso,
      updatedAtUtc: nowIso,
      lessonDate,
      timezone,
      teacherId: String(o.teacherId || ''),
      unitIds,
      tags
    };
  }

  // ==========================================================================
  // #1 Reason-Separated Entitlement Evaluator (selfPaid / teacherSeat / promo)
  // ==========================================================================

  function evaluateEntitlements(userDoc, nowMs) {
    const now = typeof nowMs === 'number' ? nowMs : Date.now();
    const ent = (userDoc && userDoc.entitlements && typeof userDoc.entitlements === 'object')
      ? userDoc.entitlements
      : {};
    const isActive = (box) => {
      if (!box || box.active !== true) return false;
      if (!box.expiresAtUtc) return true;
      const exp = Date.parse(box.expiresAtUtc);
      return Number.isFinite(exp) && exp > now;
    };
    const reasons = [];
    if (isActive(ent.selfPaid)) reasons.push('selfPaid');
    if (isActive(ent.teacherSeat)) reasons.push('teacherSeat');
    if (isActive(ent.promo)) reasons.push('promo');

    const teacherIds = Array.isArray(userDoc && userDoc.teacherIds) ? userDoc.teacherIds : [];
    const role = (userDoc && userDoc.role) || 'student';

    return {
      isPro: reasons.length > 0 || role === 'owner' || role === 'teacher',
      activeReasons: reasons,
      hasTeacherConnection: teacherIds.length > 0,
      hasTeacherSeat: reasons.includes('teacherSeat'),
      hasSelfPaid: reasons.includes('selfPaid'),
      hasPromo: reasons.includes('promo'),
      role
    };
  }

  // ==========================================================================
  // #7 Pluggable Web Auth Adapter (cleanly swappable for Capacitor native later)
  //    Uses dedicated named Firebase App ('tabito_v2_auth') so legacy auth.js
  //    (@haku.local) sessions NEVER overwrite or evict the user's real Google/Email Auth!
  // ==========================================================================

  const V2_FIREBASE_APP_NAME = 'tabito_v2_auth';

  function getIsolatedV2FirebaseApp() {
    if (typeof firebase === 'undefined') return null;
    const apps = Array.isArray(firebase.apps) ? firebase.apps : [];
    const existing = apps.find((a) => a && a.name === V2_FIREBASE_APP_NAME);
    if (existing) return existing;
    const defApp = apps.find((a) => a && a.name === '[DEFAULT]') || apps[0];
    const cfg = (defApp && defApp.options) ? defApp.options : null;
    if (cfg && cfg.apiKey && typeof firebase.initializeApp === 'function') {
      try {
        return firebase.initializeApp(cfg, V2_FIREBASE_APP_NAME);
      } catch (e) {
        const retry = (Array.isArray(firebase.apps) ? firebase.apps : []).find((a) => a && a.name === V2_FIREBASE_APP_NAME);
        if (retry) return retry;
      }
    }
    return defApp || null;
  }

  function isLegacyLocalEmail(email) {
    const e = String(email || '').toLowerCase();
    return e.endsWith('@haku.local') || e.endsWith('@student.haku.local');
  }

  function createWebFirebaseAuthAdapter() {
    const getAuth = () => {
      if (typeof firebase === 'undefined' || typeof firebase.auth !== 'function') {
        throw new Error('Firebase Auth SDK is not loaded on this page.');
      }
      const v2App = getIsolatedV2FirebaseApp();
      return (v2App && typeof v2App.auth === 'function') ? v2App.auth() : firebase.auth();
    };

    const waitForInitialUser = (auth) => {
      if (!auth || auth.currentUser) return Promise.resolve(auth ? auth.currentUser : null);
      if (typeof auth.onAuthStateChanged !== 'function') return Promise.resolve(null);
      return new Promise((resolve) => {
        let settled = false;
        let unsub = null;
        const done = (u) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          try { if (typeof unsub === 'function') unsub(); } catch (_) {}
          resolve(u || null);
        };
        const timer = setTimeout(() => done(auth.currentUser || null), 1500);
        try {
          unsub = auth.onAuthStateChanged((u) => done(u || null));
        } catch (_) {
          done(auth.currentUser || null);
        }
      });
    };

    return {
      name: 'web-firebase-isolated',
      appName: V2_FIREBASE_APP_NAME,
      getAuthInstance: getAuth,
      async signInWithGoogle() {
        const auth = getAuth();
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        try {
          return await auth.signInWithPopup(provider);
        } catch (err) {
          if (err && (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment')) {
            await auth.signInWithRedirect(provider);
            return null;
          }
          throw err;
        }
      },
      async signInWithEmail(email, password) {
        return getAuth().signInWithEmailAndPassword(String(email).trim(), String(password));
      },
      async signUpWithEmail(email, password, displayName) {
        const cred = await getAuth().createUserWithEmailAndPassword(String(email).trim(), String(password));
        if (cred && cred.user && displayName) {
          try { await cred.user.updateProfile({ displayName: String(displayName).trim() }); } catch (e) {}
        }
        return cred;
      },
      async signInWithApple() {
        const auth = getAuth();
        const provider = new firebase.auth.OAuthProvider('apple.com');
        provider.addScope('email');
        provider.addScope('name');
        return auth.signInWithPopup(provider);
      },
      async signOut() {
        return getAuth().signOut();
      },
      async getIdToken(forceRefresh) {
        const auth = getAuth();
        const user = auth.currentUser || (await waitForInitialUser(auth));
        if (!user || isLegacyLocalEmail(user.email)) return null;
        return user.getIdToken(!!forceRefresh);
      },
      getCurrentUser() {
        try {
          const u = getAuth().currentUser || null;
          if (!u || isLegacyLocalEmail(u.email)) return null;
          return u;
        } catch (e) { return null; }
      },
      onAuthStateChanged(cb) {
        try {
          const auth = getAuth();
          if (typeof auth.onAuthStateChanged === 'function') {
            return auth.onAuthStateChanged((u) => cb((u && !isLegacyLocalEmail(u.email)) ? u : null));
          }
        } catch (e) {}
        return () => {};
      }
    };
  }

  // ==========================================================================
  // Main Platform Client Class
  // ==========================================================================

  class TabitoPlatformV2Client {
    constructor(config) {
      this.config = Object.assign({}, DEFAULT_CONFIG, config || {});
      this.authAdapter = createWebFirebaseAuthAdapter();
      this.signedUrlCache = new Map(); // key -> { url, expSec }
      this._styleInjected = false;
    }

    configure(partial) {
      if (partial && typeof partial === 'object') {
        Object.assign(this.config, partial);
      }
      return this.config;
    }

    registerAuthAdapter(adapter) {
      if (adapter && typeof adapter.getIdToken === 'function') {
        this.authAdapter = adapter;
      }
    }

    getDb() {
      if (typeof firebase === 'undefined' || typeof firebase.firestore !== 'function') {
        throw new Error('Firebase Firestore SDK is not loaded on this page.');
      }
      const v2App = getIsolatedV2FirebaseApp();
      return (v2App && typeof v2App.firestore === 'function') ? v2App.firestore() : firebase.firestore();
    }

    // ------------------------------------------------------------------------
    // Authenticated Workers API Fetcher
    // ------------------------------------------------------------------------
    async apiFetch(path, opts) {
      const o = opts && typeof opts === 'object' ? opts : {};
      const token = o.idToken || (await this.authAdapter.getIdToken(!!o.forceRefresh));
      if (!token && !o.allowAnonymous) {
        throw new Error('Not signed in');
      }
      const headers = Object.assign({}, o.headers || {});
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (o.json !== undefined) {
        headers['Content-Type'] = 'application/json';
      }
      const url = `${String(this.config.apiBaseUrl).replace(/\/+$/, '')}${path}`;
      const resp = await fetch(url, {
        method: o.method || (o.json !== undefined ? 'POST' : 'GET'),
        headers,
        body: o.json !== undefined ? JSON.stringify(o.json) : o.body
      });
      const data = await resp.json().catch(() => ({ ok: false, error: 'invalid_json', status: resp.status }));
      if (!resp.ok || data.ok === false) {
        const err = new Error(data.message || data.error || `API error ${resp.status}`);
        err.status = resp.status;
        err.code = data.error || 'api_error';
        err.payload = data;
        throw err;
      }
      return data;
    }

    // ------------------------------------------------------------------------
    // Auth & Onboarding
    // ------------------------------------------------------------------------
    async signInWithGoogle() {
      return this.authAdapter.signInWithGoogle();
    }

    async signInWithEmail(email, password) {
      return this.authAdapter.signInWithEmail(email, password);
    }

    async signUpWithEmail(email, password, displayName) {
      return this.authAdapter.signUpWithEmail(email, password, displayName);
    }

    async signInWithApple() {
      if (!this.config.enableAppleSignIn) {
        throw new Error('Apple Sign-In will be enabled with iOS App Store release.');
      }
      return this.authAdapter.signInWithApple();
    }

    async signOut() {
      this.signedUrlCache.clear();
      return this.authAdapter.signOut();
    }

    extractInviteTokenFromUrl(href) {
      try {
        const u = new URL(href || (typeof window !== 'undefined' ? window.location.href : 'https://tabitojapanese.com'));
        const tok = (u.searchParams.get('invite') || '').trim();
        return /^[a-f0-9]{16,64}$/i.test(tok) ? tok : '';
      } catch (e) {
        return '';
      }
    }

    getRealSignedInUser() {
      const u = this.authAdapter && typeof this.authAdapter.getCurrentUser === 'function'
        ? this.authAdapter.getCurrentUser()
        : null;
      if (!u || !u.uid) return null;
      const email = String(u.email || '').toLowerCase();
      if (email.endsWith('@haku.local') || email.endsWith('@student.haku.local')) return null;
      return {
        uid: String(u.uid),
        email: String(u.email || ''),
        displayName: String(u.displayName || ''),
        providerId: (Array.isArray(u.providerData) && u.providerData[0] && u.providerData[0].providerId) || 'password'
      };
    }

    isRealGoogleOrEmailUser() {
      return !!this.getRealSignedInUser();
    }

    isPrivateMediaKey(val) {
      return typeof val === 'string' && val.startsWith('private/users/');
    }

    async uploadDataUrlOrBlobToPrivateR2(source, opts) {
      const o = opts && typeof opts === 'object' ? opts : {};
      const realUser = this.getRealSignedInUser();
      const forceMock = (typeof window !== 'undefined' && !!window.__TABITO_FORCE_R2_MEDIA__);
      if (!realUser && !forceMock) {
        return { ok: false, skippedLegacy: true, fallbackDataUrl: typeof source === 'string' ? source : '' };
      }
      if (!source) return { ok: false, reason: 'empty_source' };
      try {
        let blob = null;
        if (typeof Blob !== 'undefined' && source instanceof Blob && source.type === 'image/webp' && source.size <= this.config.maxImageBytes) {
          blob = source;
        } else {
          blob = await this.compressToWebpUnder500KB(source, {
            maxWidth: Number(o.maxWidth || 1600),
            maxBytes: Number(o.maxBytes || this.config.maxImageBytes || 500000)
          });
        }
        const uploaded = await this.uploadPrivateMedia({
          targetUid: o.targetUid || (realUser ? realUser.uid : ''),
          category: o.category || 'boards',
          lessonDate: o.lessonDate || getLocalDateString(),
          blob
        });
        return {
          ok: !!(uploaded && uploaded.key),
          key: uploaded.key,
          signedUrl: uploaded.signedUrl || '',
          bytes: uploaded.bytes || (blob ? blob.size : 0)
        };
      } catch (err) {
        return { ok: false, reason: err && err.code ? err.code : 'upload_failed', message: String((err && err.message) || err) };
      }
    }

    async hydratePrivateMediaElements(rootEl) {
      if (typeof document === 'undefined') return 0;
      const scope = rootEl && typeof rootEl.querySelectorAll === 'function' ? rootEl : document;
      const nodes = Array.from(scope.querySelectorAll('[data-r2-media-key]'));
      if (!nodes.length) return 0;
      const keys = Array.from(new Set(nodes.map((el) => el.getAttribute('data-r2-media-key')).filter((k) => this.isPrivateMediaKey(k))));
      if (!keys.length) return 0;
      try {
        const urlMap = await this.resolveSignedMediaUrls(keys);
        let updated = 0;
        nodes.forEach((el) => {
          const k = el.getAttribute('data-r2-media-key');
          const signed = k && urlMap[k];
          if (!signed) return;
          const tag = String(el.tagName || '').toUpperCase();
          if (tag === 'IMG') {
            el.src = signed;
            el.style.opacity = '1';
          } else if (tag === 'A') {
            el.href = signed;
          }
          el.setAttribute('data-r2-hydrated', '1');
          updated++;
        });
        return updated;
      } catch (e) {
        return 0;
      }
    }

    autoHandleUrlEntry() {
      if (typeof window === 'undefined' || typeof document === 'undefined') return false;
      try {
        const u = new URL(window.location.href);
        const inviteToken = this.extractInviteTokenFromUrl(u.href);
        if (inviteToken) {
          this.openAuthModal({ mode: 'login', inviteToken });
          return true;
        }
        if (u.searchParams.get('tabito_auth') === '1') {
          this.openAuthModal({ mode: 'login' });
          return true;
        }
        if (u.searchParams.get('tabito_migrate') === '1') {
          this.openAuthModal({ mode: 'legacy_claim' });
          return true;
        }
      } catch (e) {}
      return false;
    }

    // ------------------------------------------------------------------------
    // #1, #7 Invites, Teacher Seats & 1-Tap Legacy Migration
    // ------------------------------------------------------------------------
    async createStudentInvite({ billingMode = 'student_self', studentLabel = '', studentLang = 'en' } = {}) {
      return this.apiFetch('/api/invites/create', {
        method: 'POST',
        forceRefresh: true,
        json: { billingMode, studentLabel, studentLang }
      });
    }

    async redeemStudentInvite(token) {
      return this.apiFetch('/api/invites/redeem', {
        method: 'POST',
        json: { token: String(token || '').trim() }
      });
    }

    async updateStudentTeacherSeat({ studentUid, action }) {
      return this.apiFetch('/api/teacher/seat', {
        method: 'POST',
        json: { studentUid, action }
      });
    }

    async claimLegacyStudent({ legacyStudentId, passcode, timezone }) {
      return this.apiFetch('/api/migration/claim-legacy-student', {
        method: 'POST',
        json: {
          legacyStudentId: String(legacyStudentId || '').trim(),
          passcode: String(passcode || ''),
          timezone: timezone || getUserTimezone()
        }
      });
    }

    // ------------------------------------------------------------------------
    // #2 1-Button Complete Account & Media Deletion (App Store / GDPR)
    // ------------------------------------------------------------------------
    async deleteMyAccount(confirmationInput) {
      if (String(confirmationInput || '').trim() !== 'DELETE_MY_ACCOUNT') {
        throw new Error('Please type DELETE_MY_ACCOUNT to confirm deletion.');
      }
      const res = await this.apiFetch('/api/account/delete', {
        method: 'POST',
        json: { confirm: 'DELETE_MY_ACCOUNT' }
      });
      this.signedUrlCache.clear();
      try {
        if (typeof localStorage !== 'undefined') {
          Object.keys(localStorage).forEach((k) => {
            if (k.startsWith('tabito_') || k.startsWith('haku_')) {
              localStorage.removeItem(k);
            }
          });
        }
      } catch (e) {}
      return res;
    }

    async getMyProfile() {
      return this.apiFetch('/api/me', { method: 'GET' });
    }

    async activateLinkedStudentLocally({ studentId, passcode, name, lang } = {}) {
      const sid = String(studentId || '').trim();
      if (!sid || sid === 'haku' || sid === 'admin' || typeof window === 'undefined') return false;
      try {
        let list = [];
        try {
          const raw = localStorage.getItem('haku_students');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) list = parsed;
          }
        } catch (_) {}
        const idx = list.findIndex((s) => s && String(s.id).toLowerCase() === sid.toLowerCase());
        const existing = idx >= 0 ? list[idx] : {};
        const merged = {
          ...existing,
          id: sid,
          name: String(name || existing.name || `Student ${sid}`),
          lang: String(lang || existing.lang || 'en'),
          passcode: String(passcode || existing.passcode || ''),
          hidden: false,
          updatedAt: Date.now()
        };
        if (idx >= 0) list[idx] = merged;
        else list.push(merged);
        localStorage.setItem('haku_students', JSON.stringify(list));
        localStorage.setItem('haku_current_student_id', sid);
        localStorage.removeItem('haku_teacher_session');
        localStorage.removeItem('haku_teacher_student_view_mode');
        localStorage.removeItem('haku_teacher_preview_mode');
        if (!localStorage.getItem('haku_ui_lang')) {
          localStorage.setItem('haku_ui_lang', merged.lang === 'ja' ? 'ja' : 'en');
        }
        if (Array.isArray(window.INITIAL_STUDENTS)) {
          const i2 = window.INITIAL_STUDENTS.findIndex((s) => s && String(s.id).toLowerCase() === sid.toLowerCase());
          if (i2 >= 0) window.INITIAL_STUDENTS[i2] = { ...merged };
          else window.INITIAL_STUDENTS.push({ ...merged });
        }
        const auth = window.AppAuth;
        if (auth) {
          if (typeof auth.refreshCurrentStudent === 'function') auth.refreshCurrentStudent();
          if (merged.passcode && typeof auth.ensureCloudAuth === 'function') {
            auth.ensureCloudAuth(sid, merged.passcode, { allowCreate: true, forceStudentSelf: true }).catch(() => {});
          }
          if (typeof auth.broadcastAuthSync === 'function') auth.broadcastAuthSync();
          if (typeof auth.notify === 'function') auth.notify();
          if (typeof auth.updateAllHeaderUI === 'function') auth.updateAllHeaderUI();
        }
        if (window.UserProgress) {
          if (typeof window.UserProgress.init === 'function') window.UserProgress.init();
          if (typeof window.UserProgress.syncFromCloud === 'function') window.UserProgress.syncFromCloud();
        }
        return true;
      } catch (_) {
        return false;
      }
    }

    async getTodayUsage() {
      return this.apiFetch('/api/usage/today', { method: 'GET' });
    }

    // ------------------------------------------------------------------------
    // #4, #6 Private R2 WebP Compression, Upload, Signed URLs & Cleanup
    // ------------------------------------------------------------------------
    async compressToWebpUnder500KB(source, opts) {
      const o = opts && typeof opts === 'object' ? opts : {};
      const maxWidth = Number(o.maxWidth || 1600);
      const maxBytes = Number(o.maxBytes || this.config.maxImageBytes || 500000);

      let canvas;
      if (typeof HTMLCanvasElement !== 'undefined' && source instanceof HTMLCanvasElement) {
        canvas = source;
      } else {
        const img = await new Promise((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Image load failed'));
          if (typeof Blob !== 'undefined' && source instanceof Blob) {
            el.src = URL.createObjectURL(source);
          } else {
            el.src = String(source);
          }
        });
        const scale = img.width > maxWidth ? (maxWidth / img.width) : 1;
        canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        if (typeof Blob !== 'undefined' && source instanceof Blob && img.src.startsWith('blob:')) {
          try { URL.revokeObjectURL(img.src); } catch (e) {}
        }
      }

      const toBlobAt = (q) => new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('WebP encoding failed'));
        }, 'image/webp', q);
      });

      const qualities = [0.84, 0.72, 0.60, 0.48, 0.36];
      let lastBlob = null;
      for (const q of qualities) {
        const blob = await toBlobAt(q);
        lastBlob = blob;
        if (blob.size <= maxBytes) return blob;
      }
      if (lastBlob && lastBlob.size > maxBytes) {
        throw new Error(`Compressed image still exceeds ${maxBytes} bytes (${lastBlob.size} bytes).`);
      }
      return lastBlob;
    }

    async uploadPrivateMedia({ targetUid, category = 'boards', lessonDate, blob }) {
      if (!blob || blob.size === 0) throw new Error('Empty image blob');
      if (blob.size > this.config.maxImageBytes) {
        throw new Error(`Image exceeds ${this.config.maxImageBytes} bytes limit`);
      }
      const safeDate = lessonDate || getLocalDateString();
      const q = new URLSearchParams({
        ...(targetUid ? { targetUid } : {}),
        category,
        lessonDate: safeDate
      });
      const res = await this.apiFetch(`/api/media/upload?${q.toString()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'image/webp' },
        body: blob
      });
      if (res.key && res.signedUrl) {
        this.signedUrlCache.set(res.key, {
          url: res.signedUrl,
          expSec: Math.floor(Date.now() / 1000) + 780
        });
      }
      return res;
    }

    async resolveSignedMediaUrls(keys) {
      const unique = Array.from(new Set((Array.isArray(keys) ? keys : []).filter((k) => typeof k === 'string' && k.startsWith('private/users/'))));
      const nowSec = Math.floor(Date.now() / 1000);
      const result = {};
      const missing = [];

      for (const k of unique) {
        const cached = this.signedUrlCache.get(k);
        if (cached && cached.expSec - nowSec > 120) {
          result[k] = cached.url;
        } else {
          missing.push(k);
        }
      }

      if (missing.length > 0) {
        const reqKey = missing.slice().sort().join('|');
        this._signInflight = this._signInflight || new Map();
        let inflight = this._signInflight.get(reqKey);
        if (!inflight) {
          inflight = this.apiFetch('/api/media/sign', {
            method: 'POST',
            json: { keys: missing }
          }).finally(() => { this._signInflight.delete(reqKey); });
          this._signInflight.set(reqKey, inflight);
        }
        const res = await inflight;
        const expSec = Number(res.expSec || (nowSec + 900));
        Object.entries(res.urls || {}).forEach(([k, u]) => {
          this.signedUrlCache.set(k, { url: u, expSec });
          result[k] = u;
        });
      }
      return result;
    }

    async deletePrivateMedia(keys) {
      const list = (Array.isArray(keys) ? keys : [keys]).filter((k) => typeof k === 'string' && k.startsWith('private/users/'));
      if (list.length === 0) return { ok: true, deleted: [] };
      list.forEach((k) => this.signedUrlCache.delete(k));
      return this.apiFetch('/api/media/delete', {
        method: 'DELETE',
        json: { keys: list }
      });
    }

    // ------------------------------------------------------------------------
    // 10,000+ Scale Firestore Subcollection Client (Latest 10 + Month / Unit Queries)
    // ------------------------------------------------------------------------
    async fetchSubcollectionPage(uid, subcollection, opts) {
      const o = opts && typeof opts === 'object' ? opts : {};
      const limitCount = Math.min(Math.max(Number(o.limit || this.config.defaultPageLimit || 10), 1), 50);
      let ref = this.getDb().collection('users').doc(uid).collection(subcollection);

      if (o.teacherId) {
        ref = ref.where('teacherId', '==', String(o.teacherId));
      }
      if (o.unitId) {
        ref = ref.where('unitIds', 'array-contains', String(o.unitId));
      }
      if (o.month && /^\d{4}-\d{2}$/.test(String(o.month))) {
        ref = ref
          .where('lessonDate', '>=', `${o.month}-01`)
          .where('lessonDate', '<=', `${o.month}-31`);
      }
      ref = ref.orderBy('lessonDate', 'desc').orderBy('createdAtUtc', 'desc').limit(limitCount);
      if (o.startAfterDoc) {
        ref = ref.startAfter(o.startAfterDoc);
      }

      const snap = await ref.get();
      const items = [];
      snap.forEach((doc) => items.push(Object.assign({ id: doc.id }, doc.data())));
      return {
        items,
        lastDoc: snap.docs.length ? snap.docs[snap.docs.length - 1] : null,
        hasMore: snap.docs.length === limitCount
      };
    }

    fetchReviewsPage(uid, opts) { return this.fetchSubcollectionPage(uid, 'reviews', opts); }
    fetchDiariesPage(uid, opts) { return this.fetchSubcollectionPage(uid, 'diaries', opts); }
    fetchHomeworkPage(uid, opts) { return this.fetchSubcollectionPage(uid, 'homework', opts); }

    async saveSubcollectionRecord(uid, subcollection, record) {
      const id = String(record.id || `${subcollection.slice(0, 3)}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
      const meta = buildLessonRecordMeta(record);
      const docData = Object.assign({}, record, meta, { id });
      await this.getDb().collection('users').doc(uid).collection(subcollection).doc(id).set(docData, { merge: true });
      return docData;
    }

    saveReview(uid, review) { return this.saveSubcollectionRecord(uid, 'reviews', review); }
    saveDiary(uid, diary) { return this.saveSubcollectionRecord(uid, 'diaries', diary); }
    saveHomework(uid, hw) { return this.saveSubcollectionRecord(uid, 'homework', hw); }

    // #6 Atomic Firestore record deletion + Private R2 media cleanup
    async deleteRecordWithMedia({ uid, collection, docId, mediaKeys }) {
      const validKeys = (Array.isArray(mediaKeys) ? mediaKeys : []).filter((k) => typeof k === 'string' && k.startsWith('private/users/'));
      if (validKeys.length > 0) {
        await this.deletePrivateMedia(validKeys);
      }
      await this.getDb().collection('users').doc(uid).collection(collection).doc(docId).delete();
      return { ok: true, docId, deletedMediaCount: validKeys.length };
    }

    // ========================================================================
    // Locked Indigo Navy Auth / Invite / Legacy-Claim / Account-Delete UI Modals
    // (Design spec: #283655, 12px card / 8px inputs, zero emojis, thin SVG icons)
    // ========================================================================
    ensureModalStyles() {
      if (this._styleInjected || typeof document === 'undefined') return;
      if (document.getElementById('tabito-v2-modal-styles')) {
        this._styleInjected = true;
        return;
      }
      const style = document.createElement('style');
      style.id = 'tabito-v2-modal-styles';
      style.textContent = `
        .tv2-backdrop {
          position: fixed; inset: 0; z-index: 2147482000;
          background: rgba(30, 31, 38, 0.56);
          display: flex; align-items: center; justify-content: center;
          padding: 16px; box-sizing: border-box;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Hiragino Kaku Gothic ProN', sans-serif;
        }
        .tv2-card {
          width: 100%; max-width: 420px; max-height: 92vh; overflow-y: auto;
          background: #FFFFFF; color: #1E1F26;
          border: 1px solid #D9DFEA; border-top: 3px solid #283655;
          border-radius: 12px; padding: 24px; box-sizing: border-box;
          box-shadow: 0 20px 50px rgba(30, 31, 38, 0.22);
        }
        .tv2-head {
          display: flex; align-items: center; justify-content: space-between;
          gap: 12px; margin-bottom: 18px;
        }
        .tv2-title {
          margin: 0; font-size: 18px; font-weight: 700; color: #1E1F26; letter-spacing: -0.01em;
        }
        .tv2-close {
          width: 34px; height: 34px; border-radius: 8px; border: 1px solid #D9DFEA;
          background: #FFFFFF; color: #475467; cursor: pointer;
          display: inline-flex; align-items: center; justify-content: center;
        }
        .tv2-close:hover { background: #F4F6FA; color: #1E1F26; }
        .tv2-head-actions { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
        .tv2-lang-pill {
          height: 30px; padding: 0 9px; border-radius: 7px; border: 1px solid #D9DFEA;
          background: #F6F8FC; color: #283655; font-size: 11.5px; font-weight: 700;
          cursor: pointer; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;
        }
        .tv2-lang-pill:hover { background: #E9EEF8; border-color: #283655; }
        .tv2-btn {
          width: 100%; min-height: 44px; padding: 10px 14px; border-radius: 8px;
          font-size: 14px; font-weight: 600; cursor: pointer;
          display: inline-flex; align-items: center; justify-content: center; gap: 10px;
          box-sizing: border-box; transition: background 0.15s ease, border-color 0.15s ease;
        }
        .tv2-btn-primary { background: #283655; color: #FFFFFF; border: 1px solid #283655; }
        .tv2-btn-primary:hover { background: #1E1F26; border-color: #1E1F26; }
        .tv2-btn-oauth { background: #FFFFFF; color: #1E1F26; border: 1px solid #D9DFEA; }
        .tv2-btn-oauth:hover { background: #F6F8FC; border-color: #283655; }
        .tv2-btn-danger { background: #9E2A2B; color: #FFFFFF; border: 1px solid #9E2A2B; }
        .tv2-btn-danger:hover { background: #7D1F20; }
        .tv2-stack { display: flex; flex-direction: column; gap: 10px; }
        .tv2-divider {
          display: flex; align-items: center; gap: 10px; margin: 16px 0;
          color: #667085; font-size: 12px;
        }
        .tv2-divider::before, .tv2-divider::after {
          content: ''; flex: 1; height: 1px; background: #E4E7EC;
        }
        .tv2-field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 12px; }
        .tv2-label { font-size: 13px; font-weight: 600; color: #344054; }
        .tv2-input, .tv2-select {
          width: 100%; min-height: 42px; padding: 9px 12px;
          border: 1px solid #D9DFEA; border-radius: 8px;
          font-size: 14px; color: #1E1F26; background: #FFFFFF; box-sizing: border-box;
        }
        .tv2-input:focus, .tv2-select:focus {
          outline: none; border-color: #283655; box-shadow: 0 0 0 3px rgba(40, 54, 85, 0.12);
        }
        .tv2-radio-grid { display: grid; grid-template-columns: 1fr; gap: 8px; margin-bottom: 14px; }
        .tv2-radio-card {
          display: flex; align-items: flex-start; gap: 10px; padding: 12px;
          border: 1px solid #D9DFEA; border-radius: 8px; cursor: pointer; background: #FFFFFF;
        }
        .tv2-radio-card input { margin-top: 3px; accent-color: #283655; }
        .tv2-radio-title { font-size: 13px; font-weight: 700; color: #1E1F26; }
        .tv2-radio-sub { font-size: 12px; color: #475467; margin-top: 2px; line-height: 1.4; }
        .tv2-link-btn {
          background: none; border: none; padding: 6px 0; color: #283655;
          font-size: 13px; font-weight: 600; cursor: pointer; text-decoration: underline;
        }
        .tv2-foot { margin-top: 14px; text-align: center; }
        .tv2-status {
          margin-top: 12px; padding: 10px 12px; border-radius: 8px;
          font-size: 13px; line-height: 1.45; display: none; word-break: break-word;
        }
        .tv2-status.is-error { display: block; background: #FEF2F2; color: #991B1B; border: 1px solid #FECACA; }
        .tv2-status.is-ok { display: block; background: #ECFDF5; color: #065F46; border: 1px solid #A7F3D0; }
        .tv2-copy-box {
          display: flex; gap: 8px; margin-top: 10px; align-items: center;
        }
        .tv2-copy-box input { flex: 1; min-width: 0; font-size: 12px; }
        .tv2-copy-box button { width: auto; min-width: 82px; flex-shrink: 0; }
      `;
      document.head.appendChild(style);
      this._styleInjected = true;
    }

    closeActiveModal() {
      if (typeof document === 'undefined') return;
      const existing = document.getElementById('tabito-v2-modal-backdrop');
      if (existing) existing.remove();
    }

    openAuthModal(opts) {
      if (typeof document === 'undefined') return null;
      this.ensureModalStyles();
      this.closeActiveModal();

      const o = opts && typeof opts === 'object' ? opts : {};
      let mode = o.mode || 'login'; // 'login' | 'signup' | 'legacy_claim'
      const inviteToken = o.inviteToken || this.extractInviteTokenFromUrl();
      // Default to English for student-facing migration & invite screens unless caller explicitly requests 'ja'
      let langJa = (o.lang === 'ja') ? true : (o.lang === 'en' ? false : !(mode === 'legacy_claim' || !!inviteToken));

      const backdrop = document.createElement('div');
      backdrop.id = 'tabito-v2-modal-backdrop';
      backdrop.className = 'tv2-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');

      const formatAuthErr = (err) => {
        const code = String((err && err.code) || (err && err.message) || '');
        if (code === 'invalid_legacy_passcode') {
          return langJa ? '生徒IDまたは4桁パスコードが一致しません。入力内容をご確認ください。' : 'Student ID or 4-digit passcode did not match. Please double-check and try again.';
        }
        if (code === 'legacy_id_already_claimed') {
          return langJa ? 'この生徒IDはすでに別のGoogleアカウントへ引き継ぎ済みです。' : 'This Student ID has already been linked to another Google account.';
        }
        if (code === 'invite_already_used') {
          return langJa ? 'この招待リンクはすでに使用済みです（1人1回限り）。先生に新しいリンクを依頼してください。' : 'This one-time invite link has already been used. Please ask your teacher for a new link.';
        }
        if (code === 'invite_expired') {
          return langJa ? 'この招待リンクの有効期限（7日間）が切れています。先生に新しいリンクを依頼してください。' : 'This invite link has expired (7-day limit). Please ask your teacher for a new link.';
        }
        if (code === 'Not signed in') {
          return langJa ? '先に Step 1 の「Googleでログイン」を完了してください。' : 'Please complete Step 1 (Sign in with Google) first.';
        }
        return (err && err.message) || String(err);
      };

      const render = () => {
        const isLegacy = mode === 'legacy_claim';
        const isSignup = mode === 'signup';
        const realUser = this.getRealSignedInUser();
        const heading = isLegacy
          ? (langJa ? '既存生徒データの引き継ぎ' : 'Migrate Existing Student ID')
          : (inviteToken
            ? (langJa ? '先生からの招待を受け入れる' : 'Join Your Teacher')
            : (isSignup ? (langJa ? '新規登録' : 'Create Account') : (langJa ? 'ログイン' : 'Log In')));

        backdrop.innerHTML = `
          <div class="tv2-card" id="tabito-v2-auth-card">
            <div class="tv2-head">
              <h2 class="tv2-title">${escapeHtml(heading)}</h2>
              <div class="tv2-head-actions">
                <button type="button" class="tv2-lang-pill" id="tv2-lang-toggle" title="Switch language">${langJa ? 'EN' : '日本語'}</button>
                <button type="button" class="tv2-close" id="tv2-close-btn" aria-label="Close">${SVG_ICONS.close}</button>
              </div>
            </div>
            ${!isLegacy ? `
              ${inviteToken ? `
                <div style="background:#F6F8FC;border:1px solid #D9DFEA;border-radius:8px;padding:10px 12px;margin-bottom:14px;font-size:12.5px;color:#344054;line-height:1.5;">
                  ${langJa ? 'Googleまたはメールアドレスでログインすると、自動で先生のクラスと連携され、そのまま学習を始められます。' : 'Sign in with Google or email to join your teacher\'s class and start studying right away — no Student ID required.'}
                </div>
              ` : ''}
              <div class="tv2-stack">
                <button type="button" class="tv2-btn tv2-btn-oauth" id="tv2-google-btn">
                  ${SVG_ICONS.google}
                  <span>${langJa ? 'Googleで続ける' : 'Continue with Google'}</span>
                </button>
                ${this.config.enableAppleSignIn ? `
                  <button type="button" class="tv2-btn tv2-btn-oauth" id="tv2-apple-btn">
                    ${SVG_ICONS.apple}
                    <span>${langJa ? 'Appleで続ける' : 'Continue with Apple'}</span>
                  </button>
                ` : ''}
              </div>
              <div class="tv2-divider">${langJa ? 'またはメールアドレス' : 'or email'}</div>
              <form id="tv2-email-form">
                ${isSignup ? `
                  <div class="tv2-field">
                    <label class="tv2-label" for="tv2-name">${langJa ? 'ニックネーム' : 'Nickname'}</label>
                    <input class="tv2-input" id="tv2-name" type="text" autocomplete="nickname" required />
                  </div>
                ` : ''}
                <div class="tv2-field">
                  <label class="tv2-label" for="tv2-email">${langJa ? 'メールアドレス' : 'Email'}</label>
                  <input class="tv2-input" id="tv2-email" type="email" autocomplete="email" required />
                </div>
                <div class="tv2-field">
                  <label class="tv2-label" for="tv2-password">${langJa ? 'パスワード' : 'Password'}</label>
                  <input class="tv2-input" id="tv2-password" type="password" autocomplete="${isSignup ? 'new-password' : 'current-password'}" minlength="6" required />
                </div>
                <button type="submit" class="tv2-btn tv2-btn-primary" id="tv2-submit-btn">
                  ${isSignup ? (langJa ? '登録する' : 'Sign Up') : (langJa ? 'ログイン' : 'Log In')}
                </button>
              </form>
              <div class="tv2-foot">
                <button type="button" class="tv2-link-btn" id="tv2-toggle-mode">
                  ${isSignup ? (langJa ? 'すでにアカウントをお持ちの方はこちら' : 'Already have an account? Log in') : (langJa ? '新しくアカウントを作成する' : 'Create a new account')}
                </button>
                <div style="margin-top:6px;">
                  <button type="button" class="tv2-link-btn" id="tv2-to-legacy" style="color:#475467;font-weight:500;">
                    ${langJa ? '発行された生徒IDで引き継ぐ（移行用）' : 'Migrate with legacy Student ID'}
                  </button>
                </div>
              </div>
            ` : `
              <div style="background:#F6F8FC;border:1px solid #D9DFEA;border-radius:8px;padding:12px;margin-bottom:14px;">
                <div style="font-size:12px;font-weight:700;color:#283655;margin-bottom:6px;">${langJa ? 'Step 1：新しいログイン用 Google アカウント' : 'Step 1: Sign in with Google'}</div>
                ${realUser ? `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                    <span id="tv2-legacy-google-ok" style="font-size:12.5px;font-weight:700;color:#065F46;word-break:break-all;">${escapeHtml(realUser.email || realUser.displayName || 'Connected')}</span>
                    <button type="button" id="tv2-legacy-switch-google" style="background:#FFFFFF;border:1px solid #D9DFEA;color:#475467;font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:6px;cursor:pointer;">${langJa ? '切替' : 'Switch'}</button>
                  </div>
                ` : `
                  <button type="button" class="tv2-btn tv2-btn-oauth" id="tv2-legacy-google-btn">
                    ${SVG_ICONS.google}
                    <span>${langJa ? 'まず Google でログインする' : 'Sign in with Google first'}</span>
                  </button>
                `}
              </div>
              <form id="tv2-legacy-form" style="${realUser ? '' : 'opacity:0.55;'}">
                <div style="font-size:12px;font-weight:700;color:#283655;margin-bottom:8px;">${langJa ? 'Step 2：今までの生徒ID・パスコードを入力（初回のみ）' : 'Step 2: Enter your current Student ID & Passcode (once)'}</div>
                <div class="tv2-field">
                  <label class="tv2-label" for="tv2-legacy-id">${langJa ? '生徒ID（例: 0020）' : 'Student ID (e.g. 0020)'}</label>
                  <input class="tv2-input" id="tv2-legacy-id" type="text" placeholder="0020" ${realUser ? '' : 'disabled'} required />
                </div>
                <div class="tv2-field">
                  <label class="tv2-label" for="tv2-legacy-pass">${langJa ? 'これまでのパスコード（4桁）' : '4-Digit Passcode'}</label>
                  <input class="tv2-input" id="tv2-legacy-pass" type="password" placeholder="••••" ${realUser ? '' : 'disabled'} required />
                </div>
                <button type="submit" class="tv2-btn tv2-btn-primary" id="tv2-legacy-submit" ${realUser ? '' : 'disabled'}>
                  ${langJa ? 'Googleアカウントへ全データを引き継ぐ' : 'Transfer All Data to My Account'}
                </button>
              </form>
              <div class="tv2-foot">
                <button type="button" class="tv2-link-btn" id="tv2-back-login">
                  ${langJa ? '通常ログインへ戻る' : 'Back to Login'}
                </button>
              </div>
            `}
            <div class="tv2-status" id="tv2-auth-status" role="status"></div>
          </div>
        `;

        const setStatus = (msg, isOk) => {
          const el = backdrop.querySelector('#tv2-auth-status');
          if (!el) return;
          el.textContent = msg;
          el.className = `tv2-status ${isOk ? 'is-ok' : 'is-error'}`;
        };

        const stripUrlAuthParams = () => {
          try {
            if (typeof window !== 'undefined' && window.history && typeof window.history.replaceState === 'function') {
              const u = new URL(window.location.href);
              u.searchParams.delete('invite');
              u.searchParams.delete('tabito_auth');
              u.searchParams.delete('tabito_migrate');
              window.history.replaceState({}, '', u.pathname + (u.search || '') + (u.hash || ''));
            }
          } catch (_) {}
        };

        const handlePostSignInActivation = async (redeemRes) => {
          if (redeemRes && redeemRes.assignedStudentId) {
            await this.activateLinkedStudentLocally({
              studentId: redeemRes.assignedStudentId,
              passcode: redeemRes.assignedPasscode,
              name: redeemRes.studentName,
              lang: redeemRes.studentLang
            });
            return;
          }
          // Returning student (already migrated or invited): restore linked student session automatically
          try {
            const me = await this.getMyProfile();
            if (me && me.ok && me.role === 'student' && me.legacyStudentId) {
              await this.activateLinkedStudentLocally({
                studentId: me.legacyStudentId,
                passcode: me.assignedPasscode,
                name: me.displayName,
                lang: me.lang
              });
            }
          } catch (_) {}
        };

        backdrop.querySelector('#tv2-close-btn').onclick = () => this.closeActiveModal();
        const langToggleBtn = backdrop.querySelector('#tv2-lang-toggle');
        if (langToggleBtn) {
          langToggleBtn.onclick = () => { langJa = !langJa; render(); };
        }

        const gBtn = backdrop.querySelector('#tv2-google-btn');
        if (gBtn) {
          gBtn.onclick = async () => {
            try {
              await this.signInWithGoogle();
              let redeemRes = null;
              if (inviteToken) redeemRes = await this.redeemStudentInvite(inviteToken);
              await handlePostSignInActivation(redeemRes);
              stripUrlAuthParams();
              setStatus(inviteToken
                ? (langJa ? '先生との連携が完了しました！そのまま学習を始められます。' : 'Connected to your teacher! You are all set to start studying.')
                : (langJa ? 'ログインが完了しました。' : 'Signed in successfully.'), true);
              if (typeof o.onSuccess === 'function') o.onSuccess({ method: 'google', inviteToken, redeemRes });
              else setTimeout(() => this.closeActiveModal(), 1200);
            } catch (err) {
              setStatus(formatAuthErr(err), false);
            }
          };
        }

        const legGBtn = backdrop.querySelector('#tv2-legacy-google-btn');
        if (legGBtn) {
          legGBtn.onclick = async () => {
            try {
              await this.signInWithGoogle();
              render();
              setStatus(langJa ? 'Step 1 完了！下の Step 2 に今までの生徒IDと4桁パスコードを入力してください。' : 'Step 1 complete! Now enter your Student ID & 4-digit passcode below.', true);
            } catch (err) {
              setStatus(formatAuthErr(err), false);
            }
          };
        }
        const legSwitchBtn = backdrop.querySelector('#tv2-legacy-switch-google');
        if (legSwitchBtn) {
          legSwitchBtn.onclick = async () => {
            try {
              await this.signInWithGoogle();
              render();
            } catch (err) {
              setStatus(formatAuthErr(err), false);
            }
          };
        }

        const emailForm = backdrop.querySelector('#tv2-email-form');
        if (emailForm) {
          emailForm.onsubmit = async (ev) => {
            ev.preventDefault();
            try {
              const email = backdrop.querySelector('#tv2-email').value;
              const pass = backdrop.querySelector('#tv2-password').value;
              if (isSignup) {
                const name = backdrop.querySelector('#tv2-name').value;
                await this.signUpWithEmail(email, pass, name);
              } else {
                await this.signInWithEmail(email, pass);
              }
              let redeemRes = null;
              if (inviteToken) redeemRes = await this.redeemStudentInvite(inviteToken);
              await handlePostSignInActivation(redeemRes);
              stripUrlAuthParams();
              setStatus(inviteToken
                ? (langJa ? '先生との連携が完了しました！そのまま学習を始められます。' : 'Connected to your teacher! You are all set to start studying.')
                : (langJa ? '認証が完了しました。' : 'Authenticated successfully.'), true);
              if (typeof o.onSuccess === 'function') o.onSuccess({ method: 'email', inviteToken, redeemRes });
              else setTimeout(() => this.closeActiveModal(), 1200);
            } catch (err) {
              setStatus(formatAuthErr(err), false);
            }
          };
        }

        const legacyForm = backdrop.querySelector('#tv2-legacy-form');
        if (legacyForm) {
          legacyForm.onsubmit = async (ev) => {
            ev.preventDefault();
            const submitBtn = backdrop.querySelector('#tv2-legacy-submit');
            if (submitBtn) submitBtn.disabled = true;
            try {
              const sid = backdrop.querySelector('#tv2-legacy-id').value;
              const pass = backdrop.querySelector('#tv2-legacy-pass').value;
              const res = await this.claimLegacyStudent({ legacyStudentId: sid, passcode: pass });
              // Also log the student into the active screen so flashcards & review notes appear immediately!
              try {
                const resolvedSid = (res && res.legacyStudentId) ? res.legacyStudentId : sid;
                let loggedIn = false;
                if (typeof window !== 'undefined' && window.AppAuth && typeof window.AppAuth.login === 'function') {
                  const loginRes = await window.AppAuth.login(resolvedSid, pass);
                  loggedIn = (loginRes !== false);
                }
                if (!loggedIn || (typeof window !== 'undefined' && window.AppAuth && typeof window.AppAuth.getCurrentStudent === 'function' && (!window.AppAuth.getCurrentStudent() || String(window.AppAuth.getCurrentStudent().id) !== String(resolvedSid)))) {
                  await this.activateLinkedStudentLocally({
                    studentId: resolvedSid,
                    passcode: pass,
                    name: res && res.studentName,
                    lang: res && res.studentLang
                  });
                }
                if (typeof window !== 'undefined' && window.UserProgress && typeof window.UserProgress.syncFromCloud === 'function') {
                  window.UserProgress.syncFromCloud();
                }
              } catch (_) {}
              stripUrlAuthParams();
              setStatus(langJa ? '全データの引き継ぎが完了しました！そのまま学習を始められます。' : 'All your study data has been transferred! You can start studying now.', true);
              if (typeof o.onSuccess === 'function') o.onSuccess({ method: 'legacy_claim', result: res });
              else setTimeout(() => this.closeActiveModal(), 1300);
            } catch (err) {
              setStatus(formatAuthErr(err), false);
            } finally {
              if (submitBtn && document.body.contains(submitBtn)) submitBtn.disabled = false;
            }
          };
        }

        const toggleBtn = backdrop.querySelector('#tv2-toggle-mode');
        if (toggleBtn) toggleBtn.onclick = () => { mode = isSignup ? 'login' : 'signup'; render(); };
        const toLegacy = backdrop.querySelector('#tv2-to-legacy');
        if (toLegacy) toLegacy.onclick = () => { mode = 'legacy_claim'; render(); };
        const backLogin = backdrop.querySelector('#tv2-back-login');
        if (backLogin) backLogin.onclick = () => { mode = 'login'; render(); };
      };

      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) this.closeActiveModal();
      });

      render();
      document.body.appendChild(backdrop);
      return backdrop;
    }

    openTeacherInviteModal(opts) {
      if (typeof document === 'undefined') return null;
      this.ensureModalStyles();
      this.closeActiveModal();

      const o = opts && typeof opts === 'object' ? opts : {};
      const langJa = o.lang !== 'en';
      const backdrop = document.createElement('div');
      backdrop.id = 'tabito-v2-modal-backdrop';
      backdrop.className = 'tv2-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');

      backdrop.innerHTML = `
        <div class="tv2-card" id="tabito-v2-invite-card">
          <div class="tv2-head">
            <h2 class="tv2-title">${langJa ? '生徒を招待（1回限りリンク）' : 'Invite Student (One-Time Link)'}</h2>
            <button type="button" class="tv2-close" id="tv2-close-btn" aria-label="Close">${SVG_ICONS.close}</button>
          </div>
          <div id="tv2-inv-account-bar" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:#F6F8FC;border:1px solid #D9DFEA;border-radius:8px;padding:8px 11px;margin-bottom:12px;font-size:12px;"></div>
          <form id="tv2-invite-form">
            <div class="tv2-field">
              <label class="tv2-label" for="tv2-inv-label">${langJa ? '生徒のお名前メモ（任意）' : 'Student Name Note (Optional)'}</label>
              <input class="tv2-input" id="tv2-inv-label" type="text" placeholder="${langJa ? '例: Ken / 台湾' : 'e.g. Ken'}" />
            </div>
            <div class="tv2-field">
              <label class="tv2-label" for="tv2-inv-lang">${langJa ? '生徒の母国語' : 'Student Language'}</label>
              <select class="tv2-select" id="tv2-inv-lang">
                <option value="en">English</option>
                <option value="zh_TW">繁體中文 (台湾)</option>
                <option value="zh_HK">廣東話 (香港)</option>
                <option value="ko">한국어 (韓国)</option>
                <option value="zh_CN">简体中文 (中国)</option>
                <option value="fr">Français</option>
              </select>
            </div>
            <div class="tv2-label" style="margin-bottom:6px;">${langJa ? 'プラン負担方法を選択' : 'Billing Mode'}</div>
            <div class="tv2-radio-grid">
              <label class="tv2-radio-card">
                <input type="radio" name="tv2BillingMode" value="teacher_seat" checked />
                <div>
                  <div class="tv2-radio-title">${langJa ? '先生負担VIP枠を使う（生徒は無料）' : 'Use Teacher Seat (Free for Student)'}</div>
                  <div class="tv2-radio-sub">${langJa ? '先生の席枠から1席を割り当て、全教材・授業タブを解放します。' : 'Assigns 1 seat from your teacher quota.'}</div>
                </div>
              </label>
              <label class="tv2-radio-card">
                <input type="radio" name="tv2BillingMode" value="student_self" />
                <div>
                  <div class="tv2-radio-title">${langJa ? '生徒自身がプラン契約（先生は0円）' : 'Student Self-Paid (Free for Teacher)'}</div>
                  <div class="tv2-radio-sub">${langJa ? '生徒自身のアカウントで契約し、授業タブのみ連携します。' : 'Student manages their own plan; links classroom tab.'}</div>
                </div>
              </label>
            </div>
            <button type="submit" class="tv2-btn tv2-btn-primary" id="tv2-inv-create-btn">
              ${SVG_ICONS.link}
              <span>${langJa ? '1回限り招待リンクを発行（7日間有効）' : 'Generate One-Time Invite Link (7d)'}</span>
            </button>
          </form>
          <div id="tv2-inv-result" style="display:none;">
            <div class="tv2-copy-box">
              <input class="tv2-input" id="tv2-inv-url-out" type="text" readonly />
              <button type="button" class="tv2-btn tv2-btn-oauth" id="tv2-inv-copy-btn">${SVG_ICONS.copy}<span>${langJa ? 'コピー' : 'Copy'}</span></button>
            </div>
          </div>
          <div class="tv2-status" id="tv2-inv-status" role="status"></div>
        </div>
      `;

      const renderAccountBar = () => {
        const bar = backdrop.querySelector('#tv2-inv-account-bar');
        if (!bar) return;
        const u = this.getRealSignedInUser();
        if (u) {
          bar.innerHTML = `
            <span style="min-width:0;color:#065F46;font-weight:700;word-break:break-all;">${langJa ? '先生：' : 'Teacher: '}${escapeHtml(u.email || u.displayName || u.uid)}</span>
            <button type="button" id="tv2-inv-switch-google" style="background:#FFFFFF;border:1px solid #D9DFEA;color:#283655;font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px;cursor:pointer;flex-shrink:0;">${langJa ? '切替' : 'Switch'}</button>
          `;
          const sw = bar.querySelector('#tv2-inv-switch-google');
          if (sw) {
            sw.onclick = async () => {
              const statusEl = backdrop.querySelector('#tv2-inv-status');
              try {
                await this.signInWithGoogle();
                renderAccountBar();
                if (statusEl) { statusEl.className = 'tv2-status'; statusEl.textContent = ''; }
              } catch (err) {
                if (statusEl) { statusEl.textContent = (err && err.message) || String(err); statusEl.className = 'tv2-status is-error'; }
              }
            };
          }
        } else {
          bar.innerHTML = `
            <span style="color:#991B1B;font-weight:700;">${langJa ? 'Google未ログイン' : 'Not signed in'}</span>
            <button type="button" id="tv2-inv-signin-google" style="background:#283655;border:1px solid #283655;color:#FFFFFF;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;cursor:pointer;flex-shrink:0;">${langJa ? 'Googleでログイン' : 'Sign in with Google'}</button>
          `;
          const si = bar.querySelector('#tv2-inv-signin-google');
          if (si) {
            si.onclick = async () => {
              const statusEl = backdrop.querySelector('#tv2-inv-status');
              try {
                await this.signInWithGoogle();
                renderAccountBar();
                if (statusEl) { statusEl.className = 'tv2-status'; statusEl.textContent = ''; }
              } catch (err) {
                if (statusEl) { statusEl.textContent = (err && err.message) || String(err); statusEl.className = 'tv2-status is-error'; }
              }
            };
          }
        }
      };
      renderAccountBar();

      backdrop.querySelector('#tv2-close-btn').onclick = () => this.closeActiveModal();
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) this.closeActiveModal(); });

      backdrop.querySelector('#tv2-invite-form').onsubmit = async (ev) => {
        ev.preventDefault();
        const statusEl = backdrop.querySelector('#tv2-inv-status');
        try {
          const billingMode = (backdrop.querySelector('input[name="tv2BillingMode"]:checked') || {}).value || 'student_self';
          const studentLabel = backdrop.querySelector('#tv2-inv-label').value;
          const studentLang = backdrop.querySelector('#tv2-inv-lang').value;
          const res = await this.createStudentInvite({ billingMode, studentLabel, studentLang });
          try {
            if (typeof localStorage !== 'undefined') {
              const rawH = localStorage.getItem('haku_teacher_issued_invites_v1');
              const prevH = rawH ? JSON.parse(rawH) : [];
              const nextH = [
                {
                  token: res.token || '',
                  label: String(studentLabel || '').trim(),
                  lang: String(studentLang || 'en'),
                  billingMode: String(billingMode || 'student_self'),
                  createdAtUtc: new Date().toISOString(),
                  expiresAtUtc: res.expiresAtUtc || ''
                },
                ...(Array.isArray(prevH) ? prevH : [])
              ].slice(0, 20);
              localStorage.setItem('haku_teacher_issued_invites_v1', JSON.stringify(nextH));
              if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
                window.dispatchEvent(new CustomEvent('haku-invites-updated', { detail: { invites: nextH } }));
              }
            }
          } catch (_) {}
          backdrop.querySelector('#tv2-inv-url-out').value = res.inviteUrl;
          backdrop.querySelector('#tv2-inv-result').style.display = 'block';
          statusEl.textContent = langJa ? '招待リンクを発行しました（1人1回限り・7日間有効）。' : 'One-time invite link generated.';
          statusEl.className = 'tv2-status is-ok';
          if (typeof o.onCreated === 'function') o.onCreated(res);
        } catch (err) {
          const curU = this.getRealSignedInUser();
          const msgRaw = String((err && err.message) || err || '');
          const isCorsOrNet = /failed to fetch|load failed|networkerror/i.test(msgRaw);
          if (isCorsOrNet && typeof window !== 'undefined' && window.location && !/tabitojapanese\.com$/i.test(window.location.hostname || '')) {
            statusEl.textContent = langJa
              ? '招待リンクの発行は本番サイト（https://tabitojapanese.com/app）から実行してください。'
              : 'Please open https://tabitojapanese.com/app to generate invite links.';
          } else if (err && err.code === 'teacher_role_required') {
            const who = curU ? `${curU.email || curU.uid}（UID: ${curU.uid}）` : '不明';
            statusEl.textContent = langJa
              ? `現在のアカウント（${who}）には先生権限がありません。上の「切替」からオーナー先生用アカウント（contact@tabitojapanese.com）へ切り替えてください。`
              : `Account (${who}) does not have teacher permissions. Click Switch above to select your owner teacher account.`;
          } else if (err && err.message === 'Not signed in') {
            statusEl.textContent = langJa
              ? 'Googleアカウントが未ログイン状態です。上の「Googleでログイン」を押してから発行してください。'
              : 'Not signed in. Click "Sign in with Google" above first.';
          } else {
            statusEl.textContent = msgRaw;
          }
          statusEl.className = 'tv2-status is-error';
          renderAccountBar();
        }
      };

      backdrop.querySelector('#tv2-inv-copy-btn').onclick = async () => {
        const val = backdrop.querySelector('#tv2-inv-url-out').value;
        try { await navigator.clipboard.writeText(val); } catch (e) {}
        backdrop.querySelector('#tv2-inv-copy-btn').innerHTML = `${SVG_ICONS.check}<span>${langJa ? '完了' : 'Copied'}</span>`;
      };

      document.body.appendChild(backdrop);
      if (this.authAdapter && typeof this.authAdapter.onAuthStateChanged === 'function') {
        const unsub = this.authAdapter.onAuthStateChanged(() => {
          if (document.body.contains(backdrop)) renderAccountBar();
          else try { unsub(); } catch (_) {}
        });
      }
      return backdrop;
    }

    openAccountDeleteModal(opts) {
      if (typeof document === 'undefined') return null;
      this.ensureModalStyles();
      this.closeActiveModal();

      const o = opts && typeof opts === 'object' ? opts : {};
      const langJa = o.lang !== 'en';
      const backdrop = document.createElement('div');
      backdrop.id = 'tabito-v2-modal-backdrop';
      backdrop.className = 'tv2-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');

      backdrop.innerHTML = `
        <div class="tv2-card" id="tabito-v2-delete-card">
          <div class="tv2-head">
            <h2 class="tv2-title">${langJa ? 'アカウントと全データの完全削除' : 'Delete Account & All Data'}</h2>
            <button type="button" class="tv2-close" id="tv2-close-btn" aria-label="Close">${SVG_ICONS.close}</button>
          </div>
          <p style="font-size:13px;color:#475467;line-height:1.55;margin:0 0 14px;">
            ${langJa
              ? '復習ノート・宿題・日記・マイリスト・非公開R2上の板書/写真画像を含め、すべてのデータが完全に削除され元に戻せません。'
              : 'All lesson reviews, homework, diaries, My List cards, and private R2 images will be permanently erased.'}
          </p>
          <form id="tv2-delete-form">
            <div class="tv2-field">
              <label class="tv2-label" for="tv2-del-confirm">${langJa ? '確認のため DELETE_MY_ACCOUNT と入力' : 'Type DELETE_MY_ACCOUNT to confirm'}</label>
              <input class="tv2-input" id="tv2-del-confirm" type="text" placeholder="DELETE_MY_ACCOUNT" required />
            </div>
            <button type="submit" class="tv2-btn tv2-btn-danger" id="tv2-del-submit">
              ${SVG_ICONS.trash}
              <span>${langJa ? 'アカウントを完全削除する' : 'Permanently Delete Account'}</span>
            </button>
          </form>
          <div class="tv2-status" id="tv2-del-status" role="status"></div>
        </div>
      `;

      backdrop.querySelector('#tv2-close-btn').onclick = () => this.closeActiveModal();
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) this.closeActiveModal(); });

      backdrop.querySelector('#tv2-delete-form').onsubmit = async (ev) => {
        ev.preventDefault();
        const statusEl = backdrop.querySelector('#tv2-del-status');
        try {
          const val = backdrop.querySelector('#tv2-del-confirm').value;
          const res = await this.deleteMyAccount(val);
          statusEl.textContent = langJa ? 'アカウントと全データを削除しました。' : 'Account and all data deleted.';
          statusEl.className = 'tv2-status is-ok';
          if (typeof o.onDeleted === 'function') o.onDeleted(res);
        } catch (err) {
          statusEl.textContent = (err && err.message === 'Not signed in')
            ? (langJa ? '先に Google またはメールアカウントでログインしてください。' : 'Please sign in first.')
            : (err.message || String(err));
          statusEl.className = 'tv2-status is-error';
        }
      };

      document.body.appendChild(backdrop);
      return backdrop;
    }

    openTeacherCloudSetupModal(opts) {
      if (typeof document === 'undefined') return null;
      this.ensureModalStyles();
      this.closeActiveModal();

      const o = opts && typeof opts === 'object' ? opts : {};
      const langJa = o.lang !== 'en';
      const backdrop = document.createElement('div');
      backdrop.id = 'tabito-v2-modal-backdrop';
      backdrop.className = 'tv2-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');

      const render = () => {
        const realUser = this.getRealSignedInUser();
        backdrop.innerHTML = `
          <div class="tv2-card" id="tabito-v2-teacher-setup-card" style="max-width:460px;">
            <div class="tv2-head">
              <h2 class="tv2-title">${langJa ? 'Tabito v2 講師・招待設定' : 'Tabito v2 Teacher & Invite Tools'}</h2>
              <button type="button" class="tv2-close" id="tv2-close-btn" aria-label="Close">${SVG_ICONS.close}</button>
            </div>
            <div style="background:#F6F8FC;border:1px solid #D9DFEA;border-radius:8px;padding:12px 14px;margin-bottom:14px;">
              <div style="font-size:12px;font-weight:700;color:#475467;margin-bottom:6px;">${langJa ? '1. 先生用 Google アカウント接続状態' : '1. Teacher Google Account'}</div>
              ${realUser ? `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                  <div style="font-size:13px;font-weight:700;color:#065F46;word-break:break-all;">${escapeHtml(realUser.email || realUser.displayName || 'Connected')}</div>
                  <div style="display:flex;gap:6px;flex-shrink:0;">
                    <button type="button" id="tv2-switch-google-btn" style="background:#FFFFFF;border:1px solid #D9DFEA;color:#283655;font-size:11.5px;font-weight:700;padding:4px 9px;border-radius:6px;cursor:pointer;">${langJa ? '別のGoogleに切替' : 'Switch'}</button>
                    <button type="button" id="tv2-signout-google-btn" style="background:#FFFFFF;border:1px solid #D9DFEA;color:#475467;font-size:11.5px;font-weight:700;padding:4px 9px;border-radius:6px;cursor:pointer;">${langJa ? 'ログアウト' : 'Sign out'}</button>
                  </div>
                </div>
                <div style="font-size:11.5px;color:#475467;margin-bottom:4px;">${langJa ? '先生 UID（Cloudflare の OWNER_TEACHER_UID に設定する値）' : 'Teacher UID (for OWNER_TEACHER_UID)'}</div>
                <div class="tv2-copy-box" style="margin-top:4px;">
                  <input class="tv2-input" id="tv2-teacher-uid-out" type="text" readonly value="${escapeHtml(realUser.uid)}" />
                  <button type="button" class="tv2-btn tv2-btn-oauth" id="tv2-copy-uid-btn">${SVG_ICONS.copy}<span>${langJa ? 'コピー' : 'Copy'}</span></button>
                </div>
              ` : `
                <div style="font-size:12.5px;color:#475467;line-height:1.5;margin-bottom:10px;">
                  ${langJa ? 'Googleアカウントでログインすると、1回限り招待リンクの発行と非公開R2写真の保存が使えるようになります。' : 'Sign in with Google to issue one-time student invite links and store private R2 photos.'}
                </div>
                <button type="button" class="tv2-btn tv2-btn-oauth" id="tv2-teacher-google-btn">
                  ${SVG_ICONS.google}
                  <span>${langJa ? '先生用 Google でログイン' : 'Sign in with Teacher Google'}</span>
                </button>
              `}
            </div>

            <div class="tv2-stack">
              <button type="button" class="tv2-btn tv2-btn-primary" id="tv2-open-invite-modal-btn">
                ${SVG_ICONS.link}
                <span>${langJa ? '生徒の1回限り招待リンクを発行する' : 'Issue One-Time Student Invite Link'}</span>
              </button>
              <button type="button" class="tv2-btn tv2-btn-oauth" id="tv2-open-legacy-migrate-btn">
                <span>${langJa ? '既存生徒の引き継ぎ画面をプレビュー' : 'Preview Legacy Student Migration'}</span>
              </button>
              ${realUser ? `
                <button type="button" class="tv2-btn tv2-btn-oauth" id="tv2-open-delete-account-btn" style="color:#9E2A2B;border-color:#FECACA;">
                  ${SVG_ICONS.trash}
                  <span>${langJa ? 'アカウント完全削除画面を開く' : 'Open Account Deletion'}</span>
                </button>
              ` : ''}
            </div>
            <div class="tv2-status" id="tv2-teacher-setup-status" role="status"></div>
          </div>
        `;

        const statusEl = backdrop.querySelector('#tv2-teacher-setup-status');
        const setStatus = (msg, ok) => {
          if (!statusEl) return;
          statusEl.textContent = msg;
          statusEl.className = `tv2-status ${ok ? 'is-ok' : 'is-error'}`;
        };

        backdrop.querySelector('#tv2-close-btn').onclick = () => this.closeActiveModal();
        const gBtn = backdrop.querySelector('#tv2-teacher-google-btn');
        if (gBtn) {
          gBtn.onclick = async () => {
            try {
              await this.signInWithGoogle();
              render();
              setStatus(langJa ? '先生用 Google アカウントでログインしました。UID をコピーして Cloudflare に設定できます。' : 'Signed in with Google.', true);
            } catch (err) {
              setStatus(err.message || String(err), false);
            }
          };
        }
        const copyUidBtn = backdrop.querySelector('#tv2-copy-uid-btn');
        if (copyUidBtn) {
          copyUidBtn.onclick = async () => {
            const val = backdrop.querySelector('#tv2-teacher-uid-out')?.value || '';
            try { await navigator.clipboard.writeText(val); } catch (e) {}
            copyUidBtn.innerHTML = `${SVG_ICONS.check}<span>${langJa ? '完了' : 'Copied'}</span>`;
          };
        }
        const switchBtn = backdrop.querySelector('#tv2-switch-google-btn');
        if (switchBtn) {
          switchBtn.onclick = async () => {
            try {
              await this.signInWithGoogle();
              render();
              setStatus(langJa ? 'Google アカウントを切り替えました。' : 'Switched Google account.', true);
            } catch (err) {
              setStatus(err.message || String(err), false);
            }
          };
        }
        const signOutBtn = backdrop.querySelector('#tv2-signout-google-btn');
        if (signOutBtn) {
          signOutBtn.onclick = async () => {
            try {
              await this.signOut();
              render();
              setStatus(langJa ? 'Google アカウントからログアウトしました。別のアカウントでログインできます。' : 'Signed out of Google.', true);
            } catch (err) {
              setStatus(err.message || String(err), false);
            }
          };
        }
        backdrop.querySelector('#tv2-open-invite-modal-btn').onclick = () => this.openTeacherInviteModal({ lang: o.lang });
        backdrop.querySelector('#tv2-open-legacy-migrate-btn').onclick = () => this.openAuthModal({ mode: 'legacy_claim', lang: 'en' });
        const delBtn = backdrop.querySelector('#tv2-open-delete-account-btn');
        if (delBtn) delBtn.onclick = () => this.openAccountDeleteModal({ lang: o.lang });
      };

      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) this.closeActiveModal(); });
      render();
      document.body.appendChild(backdrop);
      if (this.authAdapter && typeof this.authAdapter.onAuthStateChanged === 'function') {
        const unsub = this.authAdapter.onAuthStateChanged(() => {
          if (document.body.contains(backdrop)) render();
          else try { unsub(); } catch (_) {}
        });
      }
      return backdrop;
    }
  }

  const instance = new TabitoPlatformV2Client();
  instance.TabitoPlatformV2Client = TabitoPlatformV2Client;
  instance.evaluateEntitlements = evaluateEntitlements;
  instance.getUserTimezone = getUserTimezone;
  instance.getLocalDateString = getLocalDateString;
  instance.buildLessonRecordMeta = buildLessonRecordMeta;

  if (typeof document !== 'undefined') {
    const _bootV2 = () => { instance.autoHandleUrlEntry(); };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', _bootV2);
    } else {
      setTimeout(_bootV2, 0);
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = instance;
  }
  global.TabitoPlatformV2 = instance;
})(typeof window !== 'undefined' ? window : globalThis);
