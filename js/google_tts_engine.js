/**
 * Official Cloudflare R2 (Google Cloud Neural2 MP3) + Google TTS Standard Engine
 * Priority order:
 *  1. Official pre-generated Google Cloud TTS (ja-JP-Neural2) MP3 hosted on Cloudflare R2 (0ms API wait, $0 egress)
 *  2. Online Google TTS chunked playback (for newly typed/dynamic text not yet published to R2)
 *  3. Safe Web Speech API fallback (excluding macOS novelty voices) when offline
 */
(function(global) {
  'use strict';

  const R2_DEFAULT_BASE_URL = 'https://pub-95dd142a51f242c2916c8214162da494.r2.dev';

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

  function getR2OfficialTtsUrl(text) {
    if (!global.R2_TTS_SET || !global.R2_TTS_SET.size) return null;
    const h = computeR2TtsHash(text);
    if (h && global.R2_TTS_SET.has(h)) {
      const base = String(global.R2_AUDIO_BASE_URL || R2_DEFAULT_BASE_URL).replace(/\/+$/, '');
      return `${base}/tts/${h}.mp3`;
    }
    return null;
  }

  let globalAudioInstance = null;
  let audioQueue = [];
  let isPlayingQueue = false;

  function stopAllSpeech() {
    audioQueue = [];
    isPlayingQueue = false;
    if (globalAudioInstance) {
      try {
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

  function playGoogleTTS(textOrTarget, onEnd = null) {
    stopAllSpeech();

    let rawText = '';
    if (textOrTarget && typeof textOrTarget === 'object') {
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

    // 1. 全文が公式Cloud TTS (R2) に存在する場合はチャンク分割なしでシームレス即再生
    const directR2Url = getR2OfficialTtsUrl(clean);
    let chunks = [];
    if (directR2Url) {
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

    audioQueue = chunks;
    isPlayingQueue = true;

    function playNext() {
      if (!isPlayingQueue || audioQueue.length === 0) {
        isPlayingQueue = false;
        globalAudioInstance = null;
        if (onEnd) onEnd();
        return;
      }

      const chunk = audioQueue.shift();
      const r2ChunkUrl = getR2OfficialTtsUrl(chunk);
      const url = r2ChunkUrl || `https://translate.google.com/translate_tts?ie=UTF-8&tl=ja&client=tw-ob&q=${encodeURIComponent(chunk)}`;
      const audio = new Audio(url);
      globalAudioInstance = audio;

      let didFallback = false;
      const triggerFallback = (reason, err) => {
        if (didFallback) return;
        didFallback = true;
        console.warn(reason, err);
        const remaining = chunk + (audioQueue.length ? ' ' + audioQueue.join(' ') : '');
        audioQueue = [];
        isPlayingQueue = false;
        fallbackSpeech(remaining, onEnd);
      };

      audio.onended = () => {
        playNext();
      };
      audio.onerror = (err) => {
        triggerFallback('TTS audio playback failed, falling back to Web Speech API:', err);
      };

      const p = audio.play();
      if (p !== undefined) {
        p.catch(err => {
          triggerFallback('TTS audio play catch, falling back:', err);
        });
      }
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
      const jaVoice = voices.find(v => (v.lang === 'ja-JP' || v.lang === 'ja_JP') && v.name.includes('Google') && !badVoiceRe.test(v.name)) ||
                      voices.find(v => (v.lang === 'ja-JP' || v.lang === 'ja_JP') && /Kyoko|O-Ren|Otoya|Siri|Nanami|Keita|Haruka|Ayumi|Ichiro|Sayaka|Hattori/i.test(v.name)) ||
                      voices.find(v => (v.lang === 'ja-JP' || v.lang === 'ja_JP') && !badVoiceRe.test(v.name));
      if (jaVoice) u.voice = jaVoice;
      u.onend = () => { if (onEnd) onEnd(); };
      u.onerror = () => { if (onEnd) onEnd(); };
      global.speechSynthesis.speak(u);
    } catch (e) {
      if (onEnd) onEnd();
    }
  }

  // 連続再生（単語を発音後、例文を続けて再生）
  function playGoogleTTSSequence(firstTarget, secondTarget) {
    if (!firstTarget && !secondTarget) return;
    if (!secondTarget) {
      playGoogleTTS(firstTarget);
      return;
    }
    if (!firstTarget) {
      playGoogleTTS(secondTarget);
      return;
    }

    playGoogleTTS(firstTarget, () => {
      setTimeout(() => {
        playGoogleTTS(secondTarget);
      }, 380);
    });
  }

  // Export to global scope
  global.R2_DEFAULT_BASE_URL = R2_DEFAULT_BASE_URL;
  global.computeR2TtsHash = computeR2TtsHash;
  global.getR2OfficialTtsUrl = getR2OfficialTtsUrl;
  global.playGoogleTTS = playGoogleTTS;
  global.playGoogleTTSSequence = playGoogleTTSSequence;
  global.speakJapanese = playGoogleTTS;
  global.speakJapaneseSequence = playGoogleTTSSequence;
  global.speakJapaneseText = playGoogleTTS;
  global.speakText = playGoogleTTS;
  global.stopJapaneseSpeech = stopAllSpeech;
  global.stopGoogleTTS = stopAllSpeech;
  global.cleanJapaneseForTTS = cleanJapaneseForTTS;

})(typeof window !== 'undefined' ? window : this);
