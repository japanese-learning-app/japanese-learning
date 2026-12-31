/**
 * Official Cloudflare R2 (Google Cloud Neural2 MP3) + Workers Auto-Cache TTS Engine (FIX-273)
 * Priority order:
 *  1. Official pre-generated / cached Google Cloud Neural2 MP3 directly from Cloudflare R2
 *     (Primary custom domain: https://audio.tabitojapanese.com -> Zero-downtime fallback: https://pub-95dd142a51f242c2916c8214162da494.r2.dev)
 *  2. Cloudflare Workers (/api/tts): 1-time Official Neural2 synthesis + permanent R2 auto-save
 *     (2nd play hits R2 directly with 0 Workers calls & $0 Google Cloud billing forever!)
 *  3. Online Google TTS chunked playback (only when offline / Workers unreachable / quota cap reached)
 *  4. Safe Web Speech API fallback (excluding macOS novelty voices) when offline
 */
(function(global) {
  'use strict';

  const R2_CUSTOM_BASE_URL = 'https://audio.tabitojapanese.com';
  const R2_FALLBACK_BASE_URL = 'https://pub-95dd142a51f242c2916c8214162da494.r2.dev';
  const DEFAULT_WORKERS_TTS_ENDPOINT = 'https://api.tabitojapanese.com/api/tts';
  const DYNAMIC_HASH_STORAGE_KEY = 'haku_r2_dynamic_tts_hashes_v1';
  const MAX_DYNAMIC_HASHES = 2000;
  const SILENT_WAV_DATA_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

  let customDomainDownUntil = 0;
  const dynamicHashList = [];
  const dynamicHashSet = new Set();
  const inFlightWorkersRequests = new Map();
  let playbackSessionSeq = 0;

  // Load previously auto-generated R2 hashes from localStorage so 2nd play never calls Workers again
  (function loadDynamicHashes() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(DYNAMIC_HASH_STORAGE_KEY);
      if (!raw) return;
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (let i = 0; i < arr.length; i++) {
          const h = String(arr[i] || '').trim();
          if (h && !dynamicHashSet.has(h)) {
            dynamicHashSet.add(h);
            dynamicHashList.push(h);
          }
        }
      }
    } catch (_) {}
  })();

  function rememberGeneratedHash(hash) {
    const h = String(hash || '').trim();
    if (!h) return;
    try {
      if (global.R2_TTS_SET && typeof global.R2_TTS_SET.add === 'function') {
        global.R2_TTS_SET.add(h);
      }
    } catch (_) {}
    if (!dynamicHashSet.has(h)) {
      dynamicHashSet.add(h);
      dynamicHashList.push(h);
      while (dynamicHashList.length > MAX_DYNAMIC_HASHES) {
        const evicted = dynamicHashList.shift();
        dynamicHashSet.delete(evicted);
      }
      try {
        if (global.localStorage) {
          global.localStorage.setItem(DYNAMIC_HASH_STORAGE_KEY, JSON.stringify(dynamicHashList));
        }
      } catch (_) {}
    }
  }

  // Auto-load R2 TTS manifest on pages that don't explicitly include <script src="database/r2_tts_manifest.js">
  (function ensureR2ManifestLoaded() {
    if (global.R2_TTS_SET || typeof document === 'undefined' || !document.head) return;
    try {
      let prefix = '';
      const scripts = document.getElementsByTagName('script');
      for (let i = 0; i < scripts.length; i++) {
        const src = scripts[i].getAttribute('src') || '';
        const idx = src.indexOf('js/google_tts_engine.js');
        if (idx !== -1) {
          prefix = src.slice(0, idx);
          break;
        }
      }
      const s = document.createElement('script');
      const vMatch = (() => {
        for (let i = 0; i < scripts.length; i++) {
          const m = (scripts[i].getAttribute('src') || '').match(/[?&]v=([0-9_]+)/);
          if (m) return m[1];
        }
        return '20261231';
      })();
      s.src = prefix + 'database/r2_tts_manifest.js?v=' + vMatch;
      s.async = true;
      document.head.appendChild(s);
    } catch (e) {}
  })();

  function computeR2TtsHash(str) {
    try {
      const norm = String(str || '').replace(/[「」『』"'（）\(\)【】［］\[\]\s]+/g, '').trim();
      if (!norm) return '';
      const bytes = new TextEncoder().encode(norm);
      let h = 0xcbf29ce484222325n;
      const prime = 0x100000001b3n;
      const mask = 0xffffffffffffffffn;
      for (let i = 0; i < bytes.length; i++) {
        h ^= BigInt(bytes[i]);
        h = (h * prime) & mask;
      }
      return h.toString(16).padStart(16, '0') + '_' + bytes.length.toString(16);
    } catch (e) {
      return '';
    }
  }

  function isKnownR2Hash(h) {
    if (!h) return false;
    if (dynamicHashSet.has(h)) return true;
    return !!(global.R2_TTS_SET && global.R2_TTS_SET.has(h));
  }

  function getPrimaryR2Base() {
    const configured = String(global.R2_AUDIO_BASE_URL || R2_CUSTOM_BASE_URL).replace(/\/+$/, '');
    if (configured === R2_CUSTOM_BASE_URL && Date.now() < customDomainDownUntil) {
      return String(global.R2_AUDIO_FALLBACK_BASE_URL || R2_FALLBACK_BASE_URL).replace(/\/+$/, '');
    }
    return configured;
  }

  function getR2AudioUrlsForHash(h) {
    if (!h) return [];
    const primary = String(global.R2_AUDIO_BASE_URL || R2_CUSTOM_BASE_URL).replace(/\/+$/, '');
    const fallback = String(global.R2_AUDIO_FALLBACK_BASE_URL || R2_FALLBACK_BASE_URL).replace(/\/+$/, '');
    const urls = [];
    if (Date.now() >= customDomainDownUntil) {
      urls.push(`${primary}/tts/${h}.mp3`);
      if (fallback && fallback !== primary) urls.push(`${fallback}/tts/${h}.mp3`);
    } else {
      if (fallback) urls.push(`${fallback}/tts/${h}.mp3`);
      if (primary && primary !== fallback) urls.push(`${primary}/tts/${h}.mp3`);
    }
    return urls;
  }

  function getR2AudioUrls(text) {
    const h = computeR2TtsHash(text);
    if (!h || !isKnownR2Hash(h)) return [];
    return getR2AudioUrlsForHash(h);
  }

  function getR2OfficialTtsUrl(text) {
    const h = computeR2TtsHash(text);
    if (h && isKnownR2Hash(h)) {
      const base = getPrimaryR2Base();
      return `${base}/tts/${h}.mp3`;
    }
    return null;
  }

  function markCustomDomainFailed() {
    customDomainDownUntil = Date.now() + 60000;
  }

  function resetCustomDomainState() {
    customDomainDownUntil = 0;
  }

  function getWorkersTtsEndpoint() {
    if (typeof global.__TABITO_TTS_API_URL__ === 'string' && global.__TABITO_TTS_API_URL__.trim()) {
      return global.__TABITO_TTS_API_URL__.trim();
    }
    return DEFAULT_WORKERS_TTS_ENDPOINT;
  }

  function canCallWorkersTts() {
    try {
      if (typeof global.__TABITO_TTS_API_URL__ === 'string' && global.__TABITO_TTS_API_URL__.trim()) {
        return true;
      }
      if (global.location && global.location.hostname) {
        const host = String(global.location.hostname).toLowerCase();
        if (host === 'tabitojapanese.com' || host === 'www.tabitojapanese.com' || host.endsWith('.pages.dev')) {
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  async function requestWorkersOfficialTts(cleanText) {
    const text = String(cleanText || '').trim();
    if (!text || text.length > 200 || !canCallWorkersTts() || typeof global.fetch !== 'function') {
      return null;
    }
    const h = computeR2TtsHash(text);
    if (h && isKnownR2Hash(h)) {
      const urls = getR2AudioUrlsForHash(h);
      return { ok: true, hash: h, cached: true, urls, audioUrl: urls[0], fallbackUrl: urls[1] || urls[0], proxyUrl: '' };
    }
    if (inFlightWorkersRequests.has(text)) {
      return inFlightWorkersRequests.get(text);
    }

    const reqPromise = (async () => {
      const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, 8000) : null;
      try {
        const headers = { 'Content-Type': 'application/json' };
        try {
          if (global.TabitoPlatformV2 && global.TabitoPlatformV2.authAdapter && typeof global.TabitoPlatformV2.authAdapter.getIdToken === 'function') {
            const tok = await global.TabitoPlatformV2.authAdapter.getIdToken(false).catch(() => null);
            if (tok) headers['Authorization'] = `Bearer ${tok}`;
          }
        } catch (_) {}

        const resp = await global.fetch(getWorkersTtsEndpoint(), {
          method: 'POST',
          mode: 'cors',
          headers,
          body: JSON.stringify({ text }),
          ...(ctrl ? { signal: ctrl.signal } : {})
        });
        if (!resp || !resp.ok) return null;
        const data = await resp.json().catch(() => null);
        if (!data || !data.ok || !data.audioUrl) return null;
        if (data.hash) rememberGeneratedHash(data.hash);

        const urls = [];
        const pushU = (u) => { if (u && typeof u === 'string' && !urls.includes(u)) urls.push(u); };
        if (Date.now() < customDomainDownUntil && data.fallbackUrl) {
          pushU(data.fallbackUrl);
          pushU(data.audioUrl);
        } else {
          pushU(data.audioUrl);
          pushU(data.fallbackUrl);
        }
        pushU(data.proxyUrl);
        return {
          ok: true,
          hash: data.hash || h,
          cached: !!data.cached,
          audioUrl: data.audioUrl,
          fallbackUrl: data.fallbackUrl || '',
          proxyUrl: data.proxyUrl || '',
          urls
        };
      } catch (_) {
        return null;
      } finally {
        if (timer) clearTimeout(timer);
        inFlightWorkersRequests.delete(text);
      }
    })();

    inFlightWorkersRequests.set(text, reqPromise);
    return reqPromise;
  }

  let globalAudioInstance = null;
  let audioQueue = [];
  let isPlayingQueue = false;

  function stopAllSpeech() {
    playbackSessionSeq++;
    audioQueue = [];
    isPlayingQueue = false;
    if (globalAudioInstance) {
      try {
        globalAudioInstance.onended = null;
        globalAudioInstance.onerror = null;
        globalAudioInstance.onplaying = null;
        globalAudioInstance.oncanplay = null;
        globalAudioInstance.pause();
        globalAudioInstance.currentTime = 0;
      } catch (e) {}
      globalAudioInstance = null;
    }
    if ('speechSynthesis' in global) {
      try {
        global.speechSynthesis.cancel();
        if (global.speechSynthesis.paused) {
          global.speechSynthesis.resume();
        }
      } catch (e) {}
    }
  }

  function cleanJapaneseForTTS(text) {
    if (!text) return '';
    let s = String(text).trim();
    // 括弧で全体が囲まれている場合は展開
    s = s.replace(/^[（\(\[【](.*?)[）\)\]】]$/, '$1').trim();
    // <rt>タグ（ふりがな）と<rp>タグを除去
    s = s.replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '');
    s = s.replace(/<rp[^>]*>[\s\S]*?<\/rp>/gi, '');
    // <br>を句点に置換
    s = s.replace(/<br\s*\/?>/gi, '。');
    // その他のHTMLタグを除去
    s = s.replace(/<[^>]+>/g, '');
    // 記号や空欄の調整
    s = s.replace(/（\s*）|\(　*\)|（　*）/g, '、');
    s = s.replace(/[💬🎯💡⚠️❌⭕✅🔊⭐📥🌐📄📽️]/g, '');
    // 発話ラベル除去
    s = s.replace(/^[ABａｂＡＢ][:：]\s*/g, '');
    s = s.replace(/[。、!?！？]\s*[ABａｂＡＢ][:：]\s*/g, '。');
    // 括弧内のひらがな読み注釈を除去（全体がひらがなのみの場合は残す）
    const stripped = s.replace(/[（\(][\u3040-\u309F\u30A0-\u30FF・ー\s、。]+[）\)]/g, '');
    if (stripped.trim().length > 0) {
      s = stripped;
    } else {
      s = s.replace(/[（\(\)）]/g, '');
    }
    // 外国語訳の除去（後ろにひらがな・カタカナが含まれていない場合のみ除去し、日本語の2文目を絶対に切らない）
    s = s.replace(/([。！？])\s*([a-zA-Z\u00C0-\u024F\uAC00-\uD7A3][\s\S]*)$/, (m, punc, rest) => /[\u3040-\u30FF]/.test(rest) ? m : punc);
    s = s.replace(/([。！？])\s*([\u4e00-\u9fff]{3,}[\s\S]*)$/, (m, punc, rest) => /[\u3040-\u30FF]/.test(rest) ? m : punc);
    s = s.replace(/[。]+/g, '。');
    return s.replace(/\s+/g, ' ').trim();
  }

  function playCandidateUrls(urls, sessionId, sharedAudioEl, onDone, onAllFailed) {
    const queue = (urls || []).filter(Boolean).slice();
    function tryNext() {
      if (sessionId !== playbackSessionSeq) return;
      if (queue.length === 0) {
        onAllFailed();
        return;
      }
      const nextUrl = queue.shift();
      const audio = sharedAudioEl || new Audio();
      globalAudioInstance = audio;

      let settled = false;
      let loadTimer = null;
      const clearTimer = () => {
        if (loadTimer) { clearTimeout(loadTimer); loadTimer = null; }
      };
      const failThis = () => {
        if (settled || sessionId !== playbackSessionSeq) return;
        settled = true;
        clearTimer();
        if (nextUrl.indexOf(R2_CUSTOM_BASE_URL) === 0) {
          markCustomDomainFailed();
        }
        try { audio.pause(); } catch (_) {}
        tryNext();
      };

      loadTimer = setTimeout(failThis, 4500);
      audio.onplaying = clearTimer;
      audio.oncanplay = clearTimer;
      audio.onended = () => {
        if (settled || sessionId !== playbackSessionSeq) return;
        settled = true;
        clearTimer();
        onDone();
      };
      audio.onerror = failThis;

      try {
        audio.src = nextUrl;
        const p = audio.play();
        if (p !== undefined) {
          p.catch(failThis);
        }
      } catch (_) {
        failThis();
      }
    }
    tryNext();
  }

  function playGoogleTTS(textOrTarget, onEnd = null) {
    stopAllSpeech();
    const mySession = playbackSessionSeq;

    let rawText = '';
    if (textOrTarget && typeof textOrTarget === 'object' && textOrTarget.nodeType === 1) {
      rawText = textOrTarget.innerHTML || textOrTarget.textContent || '';
    } else if (textOrTarget && typeof textOrTarget === 'object') {
      let r = (textOrTarget.reading || '').trim().replace(/^[（\(\[【](.*?)[）\)\]】]$/, '$1');
      r = r.split(/[/／・]/)[0].trim();
      rawText = r || textOrTarget.word || '';
    } else {
      rawText = String(textOrTarget || '');
    }

    const clean = cleanJapaneseForTTS(rawText);
    if (!clean) {
      if (onEnd) onEnd();
      return;
    }

    // 1. 全文が公式Cloud TTS (R2事前生成または自動保存済み) に存在する場合はチャンク分割なしでシームレス即再生
    const directR2Urls = getR2AudioUrls(clean);
    let chunks = [];
    if (directR2Urls.length > 0) {
      chunks = [clean];
    } else {
      // 170文字以下のチャンクに分割
      const parts = clean.split(/(?<=[。！？\n])/);
      let buf = '';
      for (const p of parts) {
        const s = p.trim();
        if (!s) continue;
        if ((buf + ' ' + s).length <= 170) {
          buf = buf ? (buf + ' ' + s) : s;
        } else {
          if (buf) chunks.push(buf);
          if (s.length <= 170) {
            buf = s;
          } else {
            for (let i = 0; i < s.length; i += 160) {
              chunks.push(s.slice(i, i + 160));
            }
            buf = '';
          }
        }
      }
      if (buf) chunks.push(buf);
      if (chunks.length === 0) chunks.push(clean.slice(0, 170));
    }

    // iOS Safari async gesture unlock: unlock reusable Audio synchronously before any async Workers fetch
    let unlockedAudio = null;
    if (directR2Urls.length === 0 && canCallWorkersTts()) {
      try {
        unlockedAudio = new Audio(SILENT_WAV_DATA_URI);
        const up = unlockedAudio.play();
        if (up && typeof up.catch === 'function') up.catch(() => {});
      } catch (_) {
        unlockedAudio = null;
      }
    }

    audioQueue = chunks;
    isPlayingQueue = true;

    function fallbackRemaining(chunk) {
      if (mySession !== playbackSessionSeq) return;
      const remaining = chunk + (audioQueue.length ? ' ' + audioQueue.join(' ') : '');
      audioQueue = [];
      isPlayingQueue = false;
      fallbackSpeech(remaining, onEnd);
    }

    function playNext() {
      if (mySession !== playbackSessionSeq) return;
      if (!isPlayingQueue || audioQueue.length === 0) {
        isPlayingQueue = false;
        globalAudioInstance = null;
        if (onEnd) onEnd();
        return;
      }

      const chunk = audioQueue.shift();
      const knownR2Urls = getR2AudioUrls(chunk);
      const translateFallbackUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ja&client=tw-ob&q=${encodeURIComponent(chunk)}`;

      if (knownR2Urls.length > 0) {
        playCandidateUrls(
          [...knownR2Urls, translateFallbackUrl],
          mySession,
          unlockedAudio,
          playNext,
          () => fallbackRemaining(chunk)
        );
        return;
      }

      if (canCallWorkersTts()) {
        requestWorkersOfficialTts(chunk).then((res) => {
          if (mySession !== playbackSessionSeq) return;
          const urls = (res && Array.isArray(res.urls) && res.urls.length > 0)
            ? [...res.urls, translateFallbackUrl]
            : [translateFallbackUrl];
          playCandidateUrls(
            urls,
            mySession,
            unlockedAudio,
            playNext,
            () => fallbackRemaining(chunk)
          );
        }).catch(() => {
          if (mySession !== playbackSessionSeq) return;
          playCandidateUrls(
            [translateFallbackUrl],
            mySession,
            unlockedAudio,
            playNext,
            () => fallbackRemaining(chunk)
          );
        });
        return;
      }

      playCandidateUrls(
        [translateFallbackUrl],
        mySession,
        unlockedAudio,
        playNext,
        () => fallbackRemaining(chunk)
      );
    }

    playNext();
  }

  function fallbackSpeech(text, onEnd = null) {
    if (!('speechSynthesis' in global)) {
      if (onEnd) onEnd();
      return;
    }
    try {
      global.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP';
      u.rate = 0.92;
      const voices = global.speechSynthesis.getVoices();
      const badVoiceRe = /Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Kathy|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox/i;
      const jpVoice = voices.find(v => /^ja/i.test(v.lang) && /Google/i.test(v.name) && !badVoiceRe.test(v.name)) ||
                      voices.find(v => /^ja/i.test(v.lang) && /Kyoko|O-Ren|Otoya|Siri|Nanami|Keita|Haruka|Ayumi|Ichiro|Sayaka|Hattori/i.test(v.name)) ||
                      voices.find(v => /^ja/i.test(v.lang) && !badVoiceRe.test(v.name));
      if (jpVoice) u.voice = jpVoice;
      u.onend = () => { if (onEnd) onEnd(); };
      u.onerror = () => { if (onEnd) onEnd(); };
      if (global.speechSynthesis.paused) {
        global.speechSynthesis.resume();
      }
      global.speechSynthesis.speak(u);
    } catch (e) {
      if (onEnd) onEnd();
    }
  }

  global.playGoogleTTS = playGoogleTTS;
  global.__tabitoEnginePlayGoogleTTS = playGoogleTTS;
  global.stopGoogleTTS = stopAllSpeech;
  global.cleanJapaneseForTTS = cleanJapaneseForTTS;
  global.computeR2TtsHash = computeR2TtsHash;
  global.getR2OfficialTtsUrl = getR2OfficialTtsUrl;
  global.TabitoAutoTts = {
    AUDIO_CUSTOM_BASE_URL: R2_CUSTOM_BASE_URL,
    AUDIO_FALLBACK_BASE_URL: R2_FALLBACK_BASE_URL,
    computeR2TtsHash: computeR2TtsHash,
    cleanJapaneseForTTS: cleanJapaneseForTTS,
    isKnownR2Hash: isKnownR2Hash,
    rememberGeneratedHash: rememberGeneratedHash,
    getR2AudioUrls: getR2AudioUrls,
    getR2AudioUrlsForHash: getR2AudioUrlsForHash,
    markCustomDomainFailed: markCustomDomainFailed,
    resetCustomDomainState: resetCustomDomainState,
    canCallWorkersTts: canCallWorkersTts,
    requestWorkersOfficialTts: requestWorkersOfficialTts
  };
})(window);
