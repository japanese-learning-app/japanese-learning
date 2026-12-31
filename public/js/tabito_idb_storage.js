/**
 * Tabito Japanese — High-Capacity IndexedDB Storage & Offline Sync Queue (js/tabito_idb_storage.js)
 *
 * Solves 10,000+ scale browser storage bottlenecks (Checklist #13 & #18):
 *  - Breaks the 5MB localStorage ceiling (especially iPhone Safari QuotaExceededError)
 *    by persisting heavy datasets (custom cards, reviews, diaries, homework, dictionary cache)
 *    into IndexedDB (multi-GB capacity) with an instant synchronous in-memory mirror.
 *  - Automatically trims redundant multi-copy localStorage keys (haku_permanent_custom_archive /
 *    haku_all_custom_cards / stale other-student caches) whenever localStorage nears 5MB.
 *  - Provides an IndexedDB-backed offline retry queue (offline_sync_queue) so saves made in
 *    subways / poor reception automatically flush to cloud when connectivity returns.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'tabito_japanese_storage_v1';
  const DB_VERSION = 1;
  const STORE_KV = 'kv_store';
  const STORE_QUEUE = 'offline_sync_queue';
  const SOFT_LS_QUOTA_BYTES = 3800000; // Trim redundant caches above ~3.8MB before Safari hits 5MB

  const REDUNDANT_TRIM_PRIORITY = [
    'haku_permanent_custom_archive',
    'haku_all_custom_cards',
    'haku_vocab_data',
    'haku_auto_dict_entries_v1',
    'haku_auto_added_dict_v1'
  ];

  function estimateUtf16Bytes(str) {
    return typeof str === 'string' ? str.length * 2 : 0;
  }

  class TabitoIDBStorage {
    constructor() {
      this._db = null;
      this._dbPromise = null;
      this._memCache = new Map(); // key -> string value (for zero-latency sync reads)
      this._ready = false;
      this._flushHandler = null;
      this._onlineBound = false;
    }

    isIndexedDBAvailable() {
      try {
        return typeof indexedDB !== 'undefined' && indexedDB !== null;
      } catch (e) {
        return false;
      }
    }

    openDb() {
      if (!this.isIndexedDBAvailable()) return Promise.resolve(null);
      if (this._db) return Promise.resolve(this._db);
      if (this._dbPromise) return this._dbPromise;

      this._dbPromise = new Promise((resolve) => {
        let settled = false;
        const done = (val) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (!val) this._dbPromise = null;
          resolve(val);
        };
        const timer = setTimeout(() => done(null), 8000);
        try {
          const req = indexedDB.open(DB_NAME, DB_VERSION);
          req.onupgradeneeded = (ev) => {
            const db = ev.target.result;
            if (!db.objectStoreNames.contains(STORE_KV)) {
              db.createObjectStore(STORE_KV, { keyPath: 'key' });
            }
            if (!db.objectStoreNames.contains(STORE_QUEUE)) {
              db.createObjectStore(STORE_QUEUE, { keyPath: 'id' });
            }
          };
          req.onsuccess = (ev) => {
            this._db = ev.target.result;
            done(this._db);
          };
          req.onerror = () => done(null);
          req.onblocked = () => done(null);
        } catch (e) {
          done(null);
        }
      });
      return this._dbPromise;
    }

    async init() {
      if (this._ready) return { ok: true, count: this._memCache.size };
      const db = await this.openDb();
      if (!db) {
        this._ready = true;
        return { ok: false, count: 0 };
      }
      await new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_KV, 'readonly');
          const store = tx.objectStore(STORE_KV);
          const req = store.getAll();
          req.onsuccess = () => {
            const rows = Array.isArray(req.result) ? req.result : [];
            rows.forEach((row) => {
              if (row && typeof row.key === 'string' && typeof row.value === 'string') {
                this._memCache.set(row.key, row.value);
              }
            });
            resolve();
          };
          req.onerror = () => resolve();
        } catch (e) {
          resolve();
        }
      });
      this._ready = true;
      this._bindOnlineFlush();
      return { ok: true, count: this._memCache.size };
    }

    _bindOnlineFlush() {
      if (this._onlineBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
      this._onlineBound = true;
      window.addEventListener('online', () => {
        if (typeof this._flushHandler === 'function') {
          this.flushOfflineQueue(this._flushHandler).catch(() => {});
        }
      });
    }

    registerOnlineFlushHandler(fn) {
      if (typeof fn === 'function') {
        this._flushHandler = fn;
        this._bindOnlineFlush();
        if (this._ready && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
          this.flushOfflineQueue(this._flushHandler).catch(() => {});
        }
      }
    }

    // Measure current browser localStorage footprint (UTF-16 bytes)
    measureLocalStorageUsage() {
      let totalBytes = 0;
      const byKey = [];
      try {
        if (typeof localStorage !== 'undefined') {
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            const v = localStorage.getItem(k) || '';
            const bytes = estimateUtf16Bytes(k) + estimateUtf16Bytes(v);
            totalBytes += bytes;
            byKey.push({ key: k, bytes });
          }
        }
      } catch (e) {}
      byKey.sort((a, b) => b.bytes - a.bytes);
      return {
        totalBytes,
        totalKB: Math.round(totalBytes / 1024),
        percentOf5MB: Math.min(100, Math.round((totalBytes / (5 * 1024 * 1024)) * 100)),
        topKeys: byKey.slice(0, 10)
      };
    }

    // Free space in localStorage safely without losing data (copies already persisted in IndexedDB / cloud)
    evictRedundantLocalStorage(activeStudentId) {
      let freedBytes = 0;
      const removedKeys = [];
      if (typeof localStorage === 'undefined') return { freedBytes, removedKeys };

      // 1) Evict known redundant multi-copy keys first ONLY after IndexedDB write succeeds (or key is strictly disposable cache)
      for (const k of REDUNDANT_TRIM_PRIORITY) {
        try {
          const val = localStorage.getItem(k);
          if (val !== null) {
            this._memCache.set(k, val);
            const isDisposable = (k === 'haku_vocab_data');
            if (isDisposable) {
              freedBytes += estimateUtf16Bytes(k) + estimateUtf16Bytes(val);
              localStorage.removeItem(k);
              removedKeys.push(k);
            } else {
              freedBytes += estimateUtf16Bytes(k) + estimateUtf16Bytes(val);
              removedKeys.push(k);
              this._idbPut(k, val).then((ok) => {
                if (ok) {
                  try { localStorage.removeItem(k); } catch (_) {}
                }
              }).catch(() => {});
            }
          }
        } catch (e) {}
      }

      // 2) Evict non-active students' heavy caches on teacher's browser ONLY after IndexedDB persistence confirms
      const activeSid = String(activeStudentId || '');
      const heavyPrefixes = ['haku_custom_cards_', 'haku_lesson_reviews_', 'haku_student_diaries_', 'haku_student_homework_'];
      try {
        const allKeys = [];
        for (let i = 0; i < localStorage.length; i++) allKeys.push(localStorage.key(i));
        for (const k of allKeys) {
          if (!k) continue;
          const isHeavy = heavyPrefixes.some((p) => k.startsWith(p));
          if (!isHeavy) continue;
          if (activeSid && k.endsWith(`_${activeSid}`)) continue;
          const val = localStorage.getItem(k);
          if (val !== null) {
            this._memCache.set(k, val);
            freedBytes += estimateUtf16Bytes(k) + estimateUtf16Bytes(val);
            removedKeys.push(k);
            this._idbPut(k, val).then((ok) => {
              if (ok) {
                try { localStorage.removeItem(k); } catch (_) {}
              }
            }).catch(() => {});
          }
        }
      } catch (e) {}

      return { freedBytes, removedKeys };
    }

    async _idbPut(key, value) {
      const db = await this.openDb();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_KV, 'readwrite');
          tx.objectStore(STORE_KV).put({ key: String(key), value: String(value), updatedAtUtc: new Date().toISOString() });
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) {
          resolve(false);
        }
      });
    }

    async _idbDelete(key) {
      const db = await this.openDb();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_KV, 'readwrite');
          tx.objectStore(STORE_KV).delete(String(key));
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) {
          resolve(false);
        }
      });
    }

    // Synchronous read: checks memory/IDB mirror first, then localStorage fallback
    getItemSync(key) {
      const k = String(key);
      if (this._memCache.has(k)) return this._memCache.get(k);
      try {
        if (typeof localStorage !== 'undefined') {
          const v = localStorage.getItem(k);
          if (v !== null) {
            this._memCache.set(k, v);
            return v;
          }
        }
      } catch (e) {}
      return null;
    }

    // Async read directly from IndexedDB (guaranteed fresh across tabs)
    async getItem(key) {
      const k = String(key);
      const db = await this.openDb();
      if (db) {
        const val = await new Promise((resolve) => {
          try {
            const tx = db.transaction(STORE_KV, 'readonly');
            const req = tx.objectStore(STORE_KV).get(k);
            req.onsuccess = () => resolve(req.result ? req.result.value : null);
            req.onerror = () => resolve(null);
          } catch (e) {
            resolve(null);
          }
        });
        if (val !== null) {
          this._memCache.set(k, val);
          return val;
        }
      }
      return this.getItemSync(k);
    }

    // Quota-safe write: ALWAYS persists to IndexedDB (unlimited) + safely mirrors to localStorage without crashing
    async setItem(key, value, opts) {
      const k = String(key);
      const str = typeof value === 'string' ? value : JSON.stringify(value);
      const o = opts && typeof opts === 'object' ? opts : {};
      this._memCache.set(k, str);

      const idbOk = await this._idbPut(k, str);
      let lsMirrored = false;

      if (o.mirrorLocalStorage !== false && typeof localStorage !== 'undefined') {
        try {
          const usage = this.measureLocalStorageUsage();
          if (usage.totalBytes + estimateUtf16Bytes(str) > SOFT_LS_QUOTA_BYTES) {
            this.evictRedundantLocalStorage(o.activeStudentId);
          }
          localStorage.setItem(k, str);
          lsMirrored = true;
        } catch (err) {
          // QuotaExceededError -> evict redundant caches and retry once; even if still too big for 5MB LS, IDB already succeeded!
          this.evictRedundantLocalStorage(o.activeStudentId);
          try {
            localStorage.setItem(k, str);
            lsMirrored = true;
          } catch (e2) {
            lsMirrored = false;
          }
        }
      }
      return { ok: idbOk || lsMirrored, storedInIdb: idbOk, mirroredToLocalStorage: lsMirrored };
    }

    async removeItem(key) {
      const k = String(key);
      this._memCache.delete(k);
      await this._idbDelete(k);
      try { if (typeof localStorage !== 'undefined') localStorage.removeItem(k); } catch (e) {}
      return true;
    }

    // ------------------------------------------------------------------------
    // #18 Offline Retry Queue (IndexedDB primary + localStorage fallback)
    // ------------------------------------------------------------------------
    _readFallbackQueue() {
      try {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('tabito_offline_queue_v1') : null;
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) {
        return [];
      }
    }

    _writeFallbackQueue(arr) {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('tabito_offline_queue_v1', JSON.stringify(arr.slice(0, 100)));
          return true;
        }
      } catch (e) {}
      return false;
    }

    async enqueueOfflineJob(job) {
      const db = await this.openDb();
      const record = {
        id: String((job && job.id) || `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
        type: String((job && job.type) || 'sync'),
        studentId: String((job && job.studentId) || ''),
        payload: job && job.payload !== undefined ? job.payload : {},
        createdAtUtc: new Date().toISOString(),
        retries: 0
      };
      if (!db) {
        const list = this._readFallbackQueue().filter((x) => x && x.id !== record.id);
        list.push(record);
        return { ok: this._writeFallbackQueue(list), record };
      }
      const saved = await new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_QUEUE, 'readwrite');
          tx.objectStore(STORE_QUEUE).put(record);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) {
          resolve(false);
        }
      });
      return { ok: saved, record };
    }

    async listOfflineJobs() {
      const db = await this.openDb();
      if (!db) return this._readFallbackQueue();
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_QUEUE, 'readonly');
          const req = tx.objectStore(STORE_QUEUE).getAll();
          req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
          req.onerror = () => resolve(this._readFallbackQueue());
        } catch (e) {
          resolve(this._readFallbackQueue());
        }
      });
    }

    async removeOfflineJob(id) {
      const db = await this.openDb();
      const sid = String(id);
      if (!db) {
        return this._writeFallbackQueue(this._readFallbackQueue().filter((x) => x && x.id !== sid));
      }
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_QUEUE, 'readwrite');
          tx.objectStore(STORE_QUEUE).delete(sid);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) {
          resolve(false);
        }
      });
    }

    async flushOfflineQueue(processorFn) {
      const fn = typeof processorFn === 'function' ? processorFn : this._flushHandler;
      if (typeof fn !== 'function') return { processed: 0, remaining: (await this.listOfflineJobs()).length };
      const jobs = await this.listOfflineJobs();
      let processed = 0;
      for (const job of jobs) {
        try {
          const ok = await fn(job);
          if (ok !== false) {
            await this.removeOfflineJob(job.id);
            processed += 1;
          }
        } catch (e) {}
      }
      const remaining = (await this.listOfflineJobs()).length;
      return { processed, remaining };
    }
  }

  const instance = new TabitoIDBStorage();
  instance.TabitoIDBStorage = TabitoIDBStorage;
  global.TabitoStorage = instance;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = instance;
  }
})(typeof window !== 'undefined' ? window : globalThis);
