/**
 * Tabito Japanese — Production Cloudflare Workers API & Private R2 Auth Gateway
 * Domain: tabitojapanese.com (API: api.tabitojapanese.com)
 *
 * Implements 10,000+ user & multi-teacher foundation (Checklist #1-#7):
 *  #1 Reason-separated entitlements (selfPaid / teacherSeat / promo) + Teacher-paid vs Student-self billing
 *  #2 All user data & private R2 media under users/{uid}/... + 1-button complete account deletion
 *  #3 UTC timestamps (createdAtUtc) + local lessonDate + user timezone
 *  #4 Server-side daily usage counters (usage/{uid}/{YYYY-MM-DD}) + WebP magic-byte & 500KB limit
 *  #5 unitIds / tags / teacherId fields built into all lesson records from day one
 *  #6 Immediate private R2 file cleanup on media/record deletion
 *  #7 Multi-teacher tenant isolation (teacherIds[]) + one-time expiring invite links + legacy student 1-tap migration
 *
 * Zero external runtime dependencies — pure Web Crypto + Cloudflare Workers ES Modules.
 */

const FIREBASE_JWK_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const FIRESTORE_SCOPE = 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit';

const ALLOWED_MEDIA_CATEGORIES = new Set(['boards', 'diaries', 'corrections', 'migrated']);
const SAFE_MEDIA_RESPONSE_MIMES = new Set(['image/webp', 'image/png', 'image/jpeg', 'image/gif']);
const BLOCKED_LEGACY_IDS = new Set(['haku', 'admin', 'teacher', 'owner', 'system', 'guest']);
const SAFE_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_UID_RE = /^[A-Za-z0-9_-]{3,128}$/;
const SAFE_LEGACY_ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
const HAS_JAPANESE_CHAR_RE = /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9fff々]/;
const UNSAFE_HTML_CHARS_RE = /[<>"'`\r\n]/;
const SERVER_BLOCKED_JA_RE = /(死ね|殺す|ころす|キチガイ|きちがい|気違い|ガイジ|がいじ|池沼|ちしょう|チョン|シナ人|支那|土人|穢多|非人|部落民|めくら|つんぼ|びっこ|かたわ|ちんこ|まんこ|おまんこ|ちんぽ|セックス|せっくす|レイプ|れいぷ|強姦|覚せい剤|覚醒剤|大麻|コカイン|ヘロイン|自殺しろ|くたばれ|クソ野郎|糞野郎|バカ野郎|馬鹿野郎|売春|援交)/i;
const SERVER_BLOCKED_EN_RE = /\b(ethnic slur|racial slur|homophobic slur|derogatory|pejorative|vulgar|profanity|obscene|pornograph\w*|expletive|swear word|hate speech|nigger|faggot|retard|cunt|fuck\w*|whore|slut|bitch|nazi|antisemit\w*)\b/i;

// Built-in legacy student slots (0001..0030, strictly student slots only — never teacher accounts).
// Used ONLY as fallback when students/haku.teacherRoster does not override or delete the slot
// and legacy Firebase Auth signInWithPassword is not yet provisioned for that student.
export const BUILTIN_LEGACY_STUDENTS = Object.freeze({
  '0001': { id: '0001', name: 'Connor', lang: 'en', passcode: '1122' },
  '0002': { id: '0002', name: 'Eason', lang: 'zh_HK', passcode: '2233' },
  '0003': { id: '0003', name: '두성', lang: 'ko', passcode: '3344' },
  '0004': { id: '0004', name: 'はな', lang: 'en', passcode: '4455' },
  '0005': { id: '0005', name: 'Giselle', lang: 'en', passcode: '5566' },
  '0006': { id: '0006', name: 'れい', lang: 'en', passcode: '6677' },
  '0007': { id: '0007', name: 'ジュンミン', lang: 'zh_CN', passcode: '7788' },
  '0008': { id: '0008', name: 'ヘンリー', lang: 'zh_CN', passcode: '8899' },
  '0009': { id: '0009', name: 'Gabri', lang: 'en', passcode: '9900' },
  '0010': { id: '0010', name: 'Eliie', lang: 'zh_TW', passcode: '1133' },
  '0011': { id: '0011', name: 'Keyvin', lang: 'fr', passcode: '2244' },
  '0012': { id: '0012', name: 'みどり', lang: 'zh_TW', passcode: '3355' },
  '0013': { id: '0013', name: 'なな', lang: 'zh_HK', passcode: '4466' },
  '0014': { id: '0014', name: 'Daniel', lang: 'en', passcode: '5577' },
  '0015': { id: '0015', name: 'Stephen', lang: 'en', passcode: '6688' },
  '0016': { id: '0016', name: 'ジウン', lang: 'ko', passcode: '7799' },
  '0017': { id: '0017', name: 'ハウン', lang: 'ko', passcode: '8800' },
  '0018': { id: '0018', name: 'Justin', lang: 'en', passcode: '1155' },
  '0019': { id: '0019', name: 'ミンギ', lang: 'ko', passcode: '2266' },
  '0020': { id: '0020', name: 'Colin', lang: 'zh_HK', passcode: '3377' },
  '0021': { id: '0021', name: 'ともや', lang: 'zh_TW', passcode: '4488' },
  '0022': { id: '0022', name: '生徒22', lang: 'ja', passcode: '5599' },
  '0023': { id: '0023', name: 'Arun', lang: 'en', passcode: '6600' },
  '0024': { id: '0024', name: '生徒24', lang: 'en', passcode: '7788' },
  '0025': { id: '0025', name: '生徒25', lang: 'en', passcode: '8899' },
  '0026': { id: '0026', name: '生徒26', lang: 'en', passcode: '9900' },
  '0027': { id: '0027', name: '生徒27', lang: 'en', passcode: '1122' },
  '0028': { id: '0028', name: '生徒28', lang: 'en', passcode: '2233' },
  '0029': { id: '0029', name: 'Chia shin', lang: 'zh_TW', passcode: '8877' },
  '0030': { id: '0030', name: 'Kyle', lang: 'zh_TW', passcode: '6688' },
  '0035': { id: '0035', name: 'デイク', lang: 'ko', passcode: '4827' },
  '0036': { id: '0036', name: 'あや', lang: 'zh_TW', passcode: '7194' },
  '0037': { id: '0037', name: 'あきな', lang: 'zh_HK', passcode: '5362' },
  '0038': { id: '0038', name: 'Eva', lang: 'zh_TW', passcode: '8419' },
  '0039': { id: '0039', name: 'けん', lang: 'zh_TW', passcode: '2947' },
  '0040': { id: '0040', name: 'HIRO', lang: 'zh_HK', passcode: '6183' },
  '0041': { id: '0041', name: 'Sandy', lang: 'zh_HK', passcode: '9256' },
  '0042': { id: '0042', name: 'コウ', lang: 'zh_TW', passcode: '3714' },
  '0043': { id: '0043', name: 'りか', lang: 'zh_TW', passcode: '6829' },
  '0044': { id: '0044', name: 'Fenny', lang: 'zh_TW', passcode: '5148' },
  '0045': { id: '0045', name: '江', lang: 'zh_TW', passcode: '2675' },
  '0046': { id: '0046', name: 'Vincent', lang: 'zh_HK', passcode: '7438' },
  '0047': { id: '0047', name: '翔', lang: 'zh_TW', passcode: '4916' },
  '0048': { id: '0048', name: 'Poyu', lang: 'zh_HK', passcode: '9524' },
  '0049': { id: '0049', name: 'Ricky', lang: 'zh_TW', passcode: '3861' },
  '0050': { id: '0050', name: 'ウジェ', lang: 'ko', passcode: '6279' }
});

let cachedJwks = { keys: null, expiresAt: 0 };
let cachedSaToken = { token: null, expiresAt: 0 };

// ============================================================================
// Pure helpers (exported for automated unit & regression testing)
// ============================================================================

export function isWebpMagicBytes(bytes) {
  if (!bytes || bytes.length < 12) return false;
  // "RIFF" (0..3) and "WEBP" (8..11)
  return (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  );
}

export function detectSafeRasterImageMime(bytes) {
  if (!bytes || bytes.length < 12) return null;
  if (isWebpMagicBytes(bytes)) return 'image/webp';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) return 'image/png';
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  return null;
}

function kataToHiraServer(str) {
  return String(str || '').replace(/[\u30a1-\u30f6]/g, (m) => String.fromCharCode(m.charCodeAt(0) - 0x60));
}

export function cleanJapaneseForTtsServer(text) {
  if (!text) return '';
  let s = String(text).trim();
  s = s.replace(/^[（\(\[【](.*?)[）\)\]】]$/, '$1').trim();
  s = s.replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '');
  s = s.replace(/<rp[^>]*>[\s\S]*?<\/rp>/gi, '');
  s = s.replace(/<br\s*\/?>/gi, '。');
  s = s.replace(/<[^>]+>/g, '');
  s = s.replace(/（\s*）|\(　*\)|（　*）/g, '、');
  s = s.replace(/[💬🎯💡⚠️❌⭕✅🔊⭐📥🌐📄📽️]/g, '');
  s = s.replace(/^[ABａｂＡＢ][:：]\s*/g, '');
  s = s.replace(/[。、!?！？]\s*[ABａｂＡＢ][:：]\s*/g, '。');
  const stripped = s.replace(/[（\(][\u3040-\u309F\u30A0-\u30FF・ー\s、。]+[）\)]/g, '');
  if (stripped.trim().length > 0) {
    s = stripped;
  } else {
    s = s.replace(/[（\(\)）]/g, '');
  }
  s = s.replace(/([。！？])\s*([a-zA-Z\u00C0-\u024F\uAC00-\uD7A3][\s\S]*)$/, (m, punc, rest) => /[\u3040-\u30FF]/.test(rest) ? m : punc);
  s = s.replace(/([。！？])\s*([\u4e00-\u9fff]{3,}[\s\S]*)$/, (m, punc, rest) => /[\u3040-\u30FF]/.test(rest) ? m : punc);
  s = s.replace(/[。]+/g, '。');
  return s.replace(/\s+/g, ' ').trim();
}

export function computeR2TtsHashServer(cleanText) {
  try {
    const norm = String(cleanText || '').replace(/[「」『』"'（）\(\)【】［］\[\]\s]+/g, '').trim();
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
  } catch (_) {
    return '';
  }
}

export function isAllowedTtsOrigin(request, env) {
  const origin = request.headers.get('Origin') || '';
  if (!origin) return false;
  const allowedList = String((env && env.ALLOWED_ORIGINS) || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (allowedList.includes(origin)) return true;
  const allowPages = String((env && env.ALLOW_PAGES_DEV_ORIGINS) || 'false') === 'true';
  if (allowPages && /^https:\/\/[a-z0-9-]+\.pages\.dev$/i.test(origin)) return true;
  return false;
}

const SAFE_TTS_FILE_RE = /^[0-9a-f]{16}_[0-9a-f]{1,4}\.mp3$/;

function decodeBase64Raw(b64) {
  const bin = atob(String(b64 || ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function hashClientIpShort(ip) {
  const bytes = new TextEncoder().encode(`tabito_tts_ip:${String(ip || 'unknown')}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function isServerSafeDictEntry(entry) {
  if (!entry || typeof entry.w !== 'string') return { ok: false, reason: 'invalid_word' };
  const w = entry.w.trim();
  if (!w || w.length > 32 || !HAS_JAPANESE_CHAR_RE.test(w) || UNSAFE_HTML_CHARS_RE.test(w)) {
    return { ok: false, reason: 'invalid_word_chars' };
  }
  const wNorm = kataToHiraServer(w);
  if (SERVER_BLOCKED_JA_RE.test(w) || SERVER_BLOCKED_JA_RE.test(wNorm)) {
    return { ok: false, reason: 'blocked_term' };
  }
  if (!Array.isArray(entry.m) || entry.m.length === 0) {
    return { ok: false, reason: 'missing_meanings' };
  }
  const mJoined = entry.m.map((x) => String(x || '').trim()).filter(Boolean).join(' ');
  if (!mJoined || UNSAFE_HTML_CHARS_RE.test(mJoined)) {
    return { ok: false, reason: 'invalid_meaning_chars' };
  }
  if (SERVER_BLOCKED_EN_RE.test(mJoined) || SERVER_BLOCKED_JA_RE.test(mJoined)) {
    return { ok: false, reason: 'blocked_definition' };
  }
  return { ok: true };
}

export function isValidPrivateMediaKey(key) {
  if (typeof key !== 'string' || !key.startsWith('private/users/')) return false;
  if (key.includes('..') || key.includes('//') || key.includes('\\')) return false;
  const parts = key.split('/');
  // private / users / {uid} / {category} / {filename}.webp
  if (parts.length !== 5) return false;
  const [, usersLiteral, uid, category, filename] = parts;
  if (usersLiteral !== 'users') return false;
  if (!SAFE_UID_RE.test(uid)) return false;
  if (!ALLOWED_MEDIA_CATEGORIES.has(category)) return false;
  if (!/^[A-Za-z0-9._-]{3,120}\.webp$/.test(filename)) return false;
  return true;
}

export function extractOwnerUidFromMediaKey(key) {
  if (!isValidPrivateMediaKey(key)) return null;
  return key.split('/')[2];
}

export function canAccessTargetUser({ actorUid, actorRole, targetUid, targetUserDoc }) {
  if (!actorUid || !targetUid) return false;
  if (actorUid === targetUid) return true;
  if (actorRole === 'owner') return true;
  if (actorRole === 'teacher') {
    const tids = Array.isArray(targetUserDoc && targetUserDoc.teacherIds)
      ? targetUserDoc.teacherIds
      : [];
    return tids.includes(actorUid);
  }
  return false;
}

export function evaluateProEntitlements(entitlements, nowMs = Date.now()) {
  const ent = entitlements && typeof entitlements === 'object' ? entitlements : {};
  const isActiveBox = (box) => {
    if (!box || box.active !== true) return false;
    if (!box.expiresAtUtc) return true;
    const expMs = Date.parse(box.expiresAtUtc);
    return Number.isFinite(expMs) && expMs > nowMs;
  };
  const reasons = [];
  if (isActiveBox(ent.selfPaid)) reasons.push('selfPaid');
  if (isActiveBox(ent.teacherSeat)) reasons.push('teacherSeat');
  if (isActiveBox(ent.promo)) reasons.push('promo');
  return { isPro: reasons.length > 0, activeReasons: reasons };
}

export function applyTeacherSeatMutation(existingEntitlements, { action, teacherId, nowIso }) {
  // Never touches selfPaid or promo boxes!
  const base = existingEntitlements && typeof existingEntitlements === 'object'
    ? JSON.parse(JSON.stringify(existingEntitlements))
    : {};
  if (action === 'grant') {
    base.teacherSeat = {
      active: true,
      grantedByTeacherId: teacherId,
      updatedAtUtc: nowIso
    };
  } else if (action === 'revoke') {
    if (!base.teacherSeat || base.teacherSeat.grantedByTeacherId === teacherId || !teacherId) {
      base.teacherSeat = {
        active: false,
        grantedByTeacherId: null,
        revokedByTeacherId: teacherId || null,
        updatedAtUtc: nowIso
      };
    }
  }
  return base;
}

export function buildCorsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowedList = String((env && env.ALLOWED_ORIGINS) || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const allowPages = String((env && env.ALLOW_PAGES_DEV_ORIGINS) || 'false') === 'true';

  let allowOrigin = '';
  if (origin && allowedList.includes(origin)) {
    allowOrigin = origin;
  } else if (allowPages && /^https:\/\/[a-z0-9-]+\.pages\.dev$/i.test(origin)) {
    allowOrigin = origin;
  }

  const headers = {
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  };
  if (allowOrigin) {
    headers['Access-Control-Allow-Origin'] = allowOrigin;
  }
  return headers;
}

function jsonResponse(data, status = 200, corsHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders
    }
  });
}

function base64UrlDecodeToBytes(b64url) {
  const pad = '='.repeat((4 - (b64url.length % 4)) % 4);
  const b64 = (b64url + pad).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToBase64Url(bytes) {
  let bin = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function bytesToHex(bytes) {
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function getTodayUtcDate(nowMs = Date.now()) {
  return new Date(nowMs).toISOString().slice(0, 10);
}

function randomTokenHex(byteLen = 24) {
  const buf = new Uint8Array(byteLen);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

// ============================================================================
// HMAC-SHA256 short-lived media URL signing (for safe <img> rendering)
// ============================================================================

export async function signMediaAccess({ key, actorUid, expSec, secret }) {
  if (!secret || typeof secret !== 'string' || secret.trim().length < 16) {
    throw new Error('MEDIA_SIGNING_SECRET is not configured');
  }
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const payload = `${key}|${actorUid}|${expSec}`;
  const sigBuf = await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(payload));
  return bytesToBase64Url(new Uint8Array(sigBuf));
}

export async function verifyMediaSignature({ key, actorUid, expSec, sig, secret, nowSec = Math.floor(Date.now() / 1000) }) {
  if (!key || !actorUid || !sig || !secret) return false;
  const exp = Number(expSec);
  if (!Number.isFinite(exp) || exp < nowSec) return false;
  const expected = await signMediaAccess({ key, actorUid, expSec: exp, secret });
  return constantTimeEqual(expected, String(sig));
}

// ============================================================================
// Firebase Auth ID Token Verification (RS256 via official Google JWKS)
// ============================================================================

async function fetchFirebaseJwks(fetcher = fetch, forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedJwks.keys && cachedJwks.expiresAt > now) {
    return cachedJwks.keys;
  }
  const resp = await fetcher(FIREBASE_JWK_URL);
  if (!resp.ok) throw new Error(`JWKS fetch failed: ${resp.status}`);
  const data = await resp.json();
  const cc = resp.headers.get('Cache-Control') || '';
  const m = cc.match(/max-age=(\d+)/i);
  const ttlMs = m ? Math.min(Number(m[1]) * 1000, 6 * 3600 * 1000) : 3600 * 1000;
  cachedJwks = { keys: data.keys || [], expiresAt: now + ttlMs };
  return cachedJwks.keys;
}

export async function verifyFirebaseIdToken(idToken, projectId, fetcher = fetch) {
  if (!idToken || typeof idToken !== 'string') throw new Error('Missing ID token');
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('Malformed JWT');

  const header = JSON.parse(new TextDecoder().decode(base64UrlDecodeToBytes(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(base64UrlDecodeToBytes(parts[1])));
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Invalid JWT header');

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) throw new Error('Invalid JWT aud');
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) throw new Error('Invalid JWT iss');
  if (!payload.sub || typeof payload.sub !== 'string') throw new Error('Missing JWT sub');
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) throw new Error('Expired JWT');
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) throw new Error('Future JWT iat');

  let jwks = await fetchFirebaseJwks(fetcher, false);
  let jwk = jwks.find((k) => k.kid === header.kid);
  if (!jwk) {
    // Handle Google signing key rotation cleanly without waiting up to 6h for cache expiry
    jwks = await fetchFirebaseJwks(fetcher, true);
    jwk = jwks.find((k) => k.kid === header.kid);
  }
  if (!jwk) throw new Error('Signing key not found');

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const sigBytes = base64UrlDecodeToBytes(parts[2]);
  const dataBytes = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, sigBytes, dataBytes);
  if (!valid) throw new Error('Invalid JWT signature');

  return {
    uid: payload.sub,
    email: payload.email || '',
    emailVerified: !!payload.email_verified,
    name: payload.name || '',
    role: payload.role || 'student',
    claims: payload
  };
}

// ============================================================================
// Google Service Account OAuth2 Token & Firestore REST Client
// ============================================================================

function pemToPkcs8Bytes(pem) {
  const clean = String(pem || '')
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function getServiceAccountAccessToken(env, fetcher = fetch) {
  const now = Date.now();
  if (cachedSaToken.token && cachedSaToken.expiresAt > now + 60000) {
    return cachedSaToken.token;
  }
  const email = env.FIREBASE_CLIENT_EMAIL;
  const privateKeyPem = env.FIREBASE_PRIVATE_KEY;
  if (!email || !privateKeyPem) {
    throw new Error('Server missing FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY');
  }
  const nowSec = Math.floor(now / 1000);
  const headerB64 = bytesToBase64Url(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claimB64 = bytesToBase64Url(new TextEncoder().encode(JSON.stringify({
    iss: email,
    scope: FIRESTORE_SCOPE,
    aud: GOOGLE_TOKEN_URL,
    iat: nowSec,
    exp: nowSec + 3600
  })));
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToPkcs8Bytes(privateKeyPem),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(`${headerB64}.${claimB64}`)
  );
  const assertion = `${headerB64}.${claimB64}.${bytesToBase64Url(new Uint8Array(sig))}`;
  const resp = await fetcher(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${encodeURIComponent(assertion)}`
  });
  if (!resp.ok) {
    throw new Error(`Service account token error: ${resp.status}`);
  }
  const json = await resp.json();
  cachedSaToken = {
    token: json.access_token,
    expiresAt: now + (Number(json.expires_in || 3600) * 1000)
  };
  return cachedSaToken.token;
}

export function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return { integerValue: '0' };
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) return { arrayValue: { values: val.map((v) => toFirestoreValue(v)) } };
  if (typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

export function fromFirestoreValue(fv) {
  if (!fv || typeof fv !== 'object') return null;
  if ('nullValue' in fv) return null;
  if ('booleanValue' in fv) return !!fv.booleanValue;
  if ('integerValue' in fv) return Number(fv.integerValue);
  if ('doubleValue' in fv) return Number(fv.doubleValue);
  if ('stringValue' in fv) return fv.stringValue;
  if ('timestampValue' in fv) return fv.timestampValue;
  if ('arrayValue' in fv) return (fv.arrayValue.values || []).map((v) => fromFirestoreValue(v));
  if ('mapValue' in fv) {
    const out = {};
    for (const [k, v] of Object.entries(fv.mapValue.fields || {})) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return null;
}

export function fromFirestoreDoc(doc) {
  if (!doc || !doc.fields) return null;
  const out = {};
  for (const [k, v] of Object.entries(doc.fields)) {
    out[k] = fromFirestoreValue(v);
  }
  if (doc.name) {
    out._docId = doc.name.split('/').pop();
  }
  return out;
}

function createDefaultFirestoreAdmin(env, fetcher = fetch) {
  const projectId = env.FIREBASE_PROJECT_ID;
  const root = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;

  const req = async (method, path, body = null, query = '') => {
    const token = await getServiceAccountAccessToken(env, fetcher);
    const url = `${root}/${path}${query ? `?${query}` : ''}`;
    const opts = {
      method,
      headers: {
        'Authorization': `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    };
    return fetcher(url, opts);
  };

  return {
    async getDoc(docPath) {
      const resp = await req('GET', docPath);
      if (resp.status === 404) return null;
      if (!resp.ok) throw new Error(`Firestore GET ${docPath} failed: ${resp.status}`);
      return fromFirestoreDoc(await resp.json());
    },
    async setDoc(docPath, data, mergeFields = null) {
      const fields = {};
      for (const [k, v] of Object.entries(data)) {
        if (v !== undefined) fields[k] = toFirestoreValue(v);
      }
      const query = Array.isArray(mergeFields) && mergeFields.length > 0
        ? mergeFields.map((f) => `updateMask.fieldPaths=${encodeURIComponent(f)}`).join('&')
        : '';
      const resp = await req('PATCH', docPath, { fields }, query);
      if (!resp.ok) throw new Error(`Firestore SET ${docPath} failed: ${resp.status}`);
      return fromFirestoreDoc(await resp.json());
    },
    async deleteDoc(docPath) {
      const resp = await req('DELETE', docPath);
      if (resp.status === 404) return true;
      if (!resp.ok) throw new Error(`Firestore DELETE ${docPath} failed: ${resp.status}`);
      return true;
    },
    async listDocs(collectionPath, pageSize = 200) {
      const docs = [];
      let pageToken = '';
      do {
        const q = `pageSize=${pageSize}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
        const resp = await req('GET', collectionPath, null, q);
        if (resp.status === 404) break;
        if (!resp.ok) throw new Error(`Firestore LIST ${collectionPath} failed: ${resp.status}`);
        const json = await resp.json();
        for (const d of json.documents || []) {
          docs.push(fromFirestoreDoc(d));
        }
        pageToken = json.nextPageToken || '';
      } while (pageToken);
      return docs;
    },
    async deleteAuthUser(uid) {
      const token = await getServiceAccountAccessToken(env, fetcher);
      const url = `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/accounts:delete`;
      const resp = await fetcher(url, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ localId: uid })
      });
      return resp.ok;
    }
  };
}

function normalizeHalfWidthStr(str) {
  return String(str || '')
    .replace(/[０-９Ａ-Ｚａ-ｚ]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xFEE0))
    .trim();
}

function generateFourDigitPin() {
  const bytes = new Uint8Array(2);
  crypto.getRandomValues(bytes);
  const val = ((bytes[0] << 8) | bytes[1]) % 9000;
  return String(1000 + val);
}

export async function verifyLegacyStudentPasscode(env, legacyStudentId, passcode, fetcher = fetch) {
  const apiKey = env.FIREBASE_WEB_API_KEY;
  if (!apiKey) throw new Error('Server missing FIREBASE_WEB_API_KEY');
  const normSid = normalizeHalfWidthStr(legacyStudentId).toLowerCase();
  const rawPin = normalizeHalfWidthStr(passcode);
  if (!normSid || !rawPin) return false;
  const email = `${normSid}@haku.local`;
  const candidates = (rawPin.startsWith('haku_') && rawPin.endsWith('_sec'))
    ? [rawPin]
    : [`haku_${rawPin}_sec`, rawPin];
  for (const pw of candidates) {
    const resp = await fetcher(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pw, returnSecureToken: false })
      }
    );
    if (resp.ok) return true;
  }
  return false;
}

function decodeBase64DataUrl(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return null;
  const idx = dataUrl.indexOf(';base64,');
  if (idx < 0) return null;
  const mime = dataUrl.slice(5, idx).toLowerCase();
  const b64 = dataUrl.slice(idx + 8);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { mime, bytes };
}

// ============================================================================
// Main Router Factory (supports dependency injection for automated tests)
// ============================================================================

export function createWorkerHandler(deps = {}) {
  return {
    async fetch(request, env, ctx) {
      const cors = buildCorsHeaders(request, env);
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: cors });
      }

      const url = new URL(request.url);
      const path = url.pathname;
      const fetcher = deps.fetch || fetch;
      const nowMs = deps.now ? deps.now() : Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const todayUtc = getTodayUtcDate(nowMs);
      const db = deps.db || createDefaultFirestoreAdmin(env, fetcher);
      const verifyToken = deps.verifyFirebaseIdToken || ((tok) => verifyFirebaseIdToken(tok, env.FIREBASE_PROJECT_ID, fetcher));
      const verifyLegacy = deps.verifyLegacyStudentPasscode || ((sid, pw) => verifyLegacyStudentPasscode(env, sid, pw, fetcher));
      const r2 = env.PRIVATE_MEDIA;

      // Health check (public, no sensitive data)
      if (path === '/api/health' && request.method === 'GET') {
        return jsonResponse({
          ok: true,
          service: 'tabito-api',
          domain: env.APP_DOMAIN || 'tabitojapanese.com',
          audioBaseUrl: String(env.AUDIO_PUBLIC_BASE_URL || 'https://audio.tabitojapanese.com').replace(/\/+$/, ''),
          ttsBucketBound: Boolean(env.PUBLIC_AUDIO),
          ttsApiKeySet: Boolean(env.GOOGLE_TTS_API_KEY),
          ttsAutoReady: Boolean(env.PUBLIC_AUDIO && env.GOOGLE_TTS_API_KEY),
          utc: nowIso
        }, 200, cors);
      }

      // ------------------------------------------------------------------
      // Public Official Neural2 TTS Auto-Cache Endpoints (FIX-273)
      // 1) GET /api/tts/file/:hash.mp3  — Read-only R2 MP3 fallback from own domain
      // 2) POST /api/tts                — R2 cache hit ($0) OR 1-time Google Cloud Neural2 -> R2 save
      // ------------------------------------------------------------------
      if (path.startsWith('/api/tts/file/') && request.method === 'GET') {
        const filename = path.slice('/api/tts/file/'.length);
        if (!SAFE_TTS_FILE_RE.test(filename)) {
          return jsonResponse({ ok: false, error: 'invalid_tts_filename' }, 400, cors);
        }
        const pubAudio = env.PUBLIC_AUDIO;
        if (!pubAudio) {
          return jsonResponse({ ok: false, error: 'public_audio_r2_not_bound' }, 503, cors);
        }
        const obj = await pubAudio.get(`tts/${filename}`);
        if (!obj) {
          return jsonResponse({ ok: false, error: 'tts_not_found' }, 404, cors);
        }
        return new Response(obj.body, {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Cache-Control': 'public, max-age=31536000, immutable',
            'X-Content-Type-Options': 'nosniff',
            'Access-Control-Allow-Origin': '*'
          }
        });
      }

      if (path === '/api/tts' && request.method === 'POST') {
        try {
          if (!isAllowedTtsOrigin(request, env)) {
            return jsonResponse({ ok: false, error: 'origin_not_allowed' }, 403, cors);
          }
          const body = await request.json().catch(() => null);
          const rawText = String((body && body.text) || '').trim();
          const clean = cleanJapaneseForTtsServer(rawText);
          const maxChars = Math.max(20, Math.min(400, Number(env.TTS_MAX_TEXT_CHARS || 200)));
          if (
            !clean ||
            clean.length > maxChars ||
            !HAS_JAPANESE_CHAR_RE.test(clean) ||
            UNSAFE_HTML_CHARS_RE.test(clean) ||
            SERVER_BLOCKED_JA_RE.test(clean) ||
            SERVER_BLOCKED_JA_RE.test(kataToHiraServer(clean))
          ) {
            return jsonResponse({ ok: false, error: 'invalid_tts_text', maxChars }, 400, cors);
          }

          const hash = computeR2TtsHashServer(clean);
          if (!hash) {
            return jsonResponse({ ok: false, error: 'invalid_tts_hash' }, 400, cors);
          }
          const pubAudio = env.PUBLIC_AUDIO;
          if (!pubAudio) {
            return jsonResponse({ ok: false, error: 'public_audio_r2_not_bound' }, 503, cors);
          }

          const r2Key = `tts/${hash}.mp3`;
          const audioBase = String(env.AUDIO_PUBLIC_BASE_URL || 'https://audio.tabitojapanese.com').replace(/\/+$/, '');
          const fallbackBase = String(env.AUDIO_FALLBACK_BASE_URL || 'https://pub-95dd142a51f242c2916c8214162da494.r2.dev').replace(/\/+$/, '');
          const audioUrl = `${audioBase}/tts/${hash}.mp3`;
          const fallbackUrl = `${fallbackBase}/tts/${hash}.mp3`;
          const proxyUrl = `${url.origin}/api/tts/file/${hash}.mp3`;

          // 1. R2 Cache Hit Check — 0 Google TTS API calls ($0), 0 quota consumed!
          const existing = typeof pubAudio.head === 'function'
            ? await pubAudio.head(r2Key)
            : await pubAudio.get(r2Key);
          if (existing) {
            return jsonResponse({
              ok: true,
              hash,
              cached: true,
              audioUrl,
              fallbackUrl,
              proxyUrl
            }, 200, {
              ...cors,
              'X-Tabito-TTS-Cache': 'HIT',
              'Cache-Control': 'public, max-age=86400'
            });
          }

          // 2. Cache Miss — Verify API key & enforce wallet safety caps before calling Google Cloud Neural2
          const ttsApiKey = String(env.GOOGLE_TTS_API_KEY || '').trim();
          if (!ttsApiKey) {
            return jsonResponse({ ok: false, error: 'tts_api_key_not_configured' }, 503, cors);
          }

          // Optional authenticated teacher/owner upgrade for higher daily quota
          let isElevatedActor = false;
          let actorBucketKey = '';
          const authHeader = request.headers.get('Authorization') || '';
          if (authHeader.startsWith('Bearer ')) {
            try {
              const tok = authHeader.slice(7).trim();
              if (tok) {
                const actor = await verifyToken(tok);
                if (actor && actor.uid) {
                  actorBucketKey = `u_${actor.uid.slice(0, 32)}`;
                  if (actor.uid === env.OWNER_TEACHER_UID || actor.role === 'owner' || actor.role === 'teacher') {
                    isElevatedActor = true;
                  } else {
                    const aDoc = await db.getDoc(`users/${actor.uid}`).catch(() => null);
                    if (aDoc && (aDoc.role === 'owner' || aDoc.role === 'teacher')) isElevatedActor = true;
                  }
                }
              }
            } catch (_) {}
          }
          if (!actorBucketKey) {
            const clientIp = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown';
            actorBucketKey = `ip_${await hashClientIpShort(clientIp)}`;
          }

          const quotaR2 = env.PRIVATE_MEDIA || pubAudio;
          const monthKey = todayUtc.slice(0, 7);
          const monthQuotaKey = `_system/tts_quota/month_${monthKey}.json`;
          const dayQuotaKey = `_system/tts_quota/day_${todayUtc}_${actorBucketKey}.json`;
          const monthlyCharCap = Math.max(10000, Number(env.TTS_MONTHLY_CHAR_CAP || 800000));
          const dailyLimit = isElevatedActor
            ? Math.max(10, Number(env.TTS_DAILY_GEN_LIMIT_TEACHER || 500))
            : Math.max(5, Number(env.TTS_DAILY_GEN_LIMIT_IP || 120));

          const readQuotaJson = async (k) => {
            try {
              const obj = await quotaR2.get(k);
              if (!obj) return null;
              const txt = obj.text ? await obj.text() : new TextDecoder().decode(obj.body);
              return JSON.parse(txt);
            } catch (_) {
              return null;
            }
          };

          const [monthData, dayData] = await Promise.all([
            readQuotaJson(monthQuotaKey),
            readQuotaJson(dayQuotaKey)
          ]);
          const curMonthChars = Number((monthData && monthData.chars) || 0);
          const curMonthCount = Number((monthData && monthData.count) || 0);
          const curDayCount = Number((dayData && dayData.count) || 0);

          if (curMonthChars + clean.length > monthlyCharCap) {
            return jsonResponse({
              ok: false,
              error: 'tts_monthly_cap_reached',
              charsUsed: curMonthChars,
              monthlyCharCap
            }, 429, cors);
          }
          if (curDayCount >= dailyLimit) {
            return jsonResponse({
              ok: false,
              error: 'tts_daily_limit_reached',
              count: curDayCount,
              dailyLimit
            }, 429, cors);
          }

          // 3. Call Official Google Cloud Text-to-Speech (ja-JP-Neural2-B)
          const voiceName = String(env.TTS_VOICE_NAME || 'ja-JP-Neural2-B');
          const speakingRate = Number(env.TTS_SPEAKING_RATE || 0.95);
          const ttsResp = await fetcher(
            `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(ttsApiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                input: { text: clean },
                voice: { languageCode: 'ja-JP', name: voiceName },
                audioConfig: { audioEncoding: 'MP3', speakingRate }
              })
            }
          );
          if (!ttsResp.ok) {
            return jsonResponse({ ok: false, error: 'tts_upstream_error', status: ttsResp.status }, 502, cors);
          }
          const ttsJson = await ttsResp.json();
          const b64Audio = ttsJson && ttsJson.audioContent;
          if (!b64Audio || typeof b64Audio !== 'string') {
            return jsonResponse({ ok: false, error: 'tts_empty_audio' }, 502, cors);
          }
          const mp3Bytes = decodeBase64Raw(b64Audio);
          if (mp3Bytes.length < 16) {
            return jsonResponse({ ok: false, error: 'tts_invalid_audio' }, 502, cors);
          }

          // 4. Permanently save MP3 into public R2 bucket (japanse-audio) -> future plays $0 forever!
          await pubAudio.put(r2Key, mp3Bytes, {
            httpMetadata: {
              contentType: 'audio/mpeg',
              cacheControl: 'public, max-age=31536000, immutable'
            },
            customMetadata: {
              source: 'worker-neural2',
              createdAtUtc: nowIso,
              charLen: String(clean.length)
            }
          });

          // 5. Persist quota counters (best-effort; never breaks playback response)
          await Promise.all([
            quotaR2.put(
              monthQuotaKey,
              new TextEncoder().encode(JSON.stringify({
                month: monthKey,
                chars: curMonthChars + clean.length,
                count: curMonthCount + 1,
                updatedAtUtc: nowIso
              })),
              { httpMetadata: { contentType: 'application/json; charset=utf-8' } }
            ).catch(() => {}),
            quotaR2.put(
              dayQuotaKey,
              new TextEncoder().encode(JSON.stringify({
                date: todayUtc,
                count: curDayCount + 1,
                chars: Number((dayData && dayData.chars) || 0) + clean.length,
                updatedAtUtc: nowIso
              })),
              { httpMetadata: { contentType: 'application/json; charset=utf-8' } }
            ).catch(() => {})
          ]);

          return jsonResponse({
            ok: true,
            hash,
            cached: false,
            audioUrl,
            fallbackUrl,
            proxyUrl,
            charsUsed: clean.length,
            monthlyCharsTotal: curMonthChars + clean.length
          }, 200, {
            ...cors,
            'X-Tabito-TTS-Cache': 'MISS',
            'Cache-Control': 'no-store'
          });
        } catch (err) {
          return jsonResponse({ ok: false, error: 'tts_failed', message: String(err.message || err) }, 500, cors);
        }
      }

      // ------------------------------------------------------------------
      // Public Cache Endpoint A: GET /api/dict/shared
      // Serves shared_dictionary + blocklist from 1 static R2 JSON ($0 egress, 0 Firestore reads at 10k scale!)
      // ------------------------------------------------------------------
      if (path === '/api/dict/shared' && request.method === 'GET') {
        try {
          const SHARED_R2_KEY = 'public_cache/shared_dictionary.json';
          let payload = null;
          if (r2) {
            const cachedObj = await r2.get(SHARED_R2_KEY);
            if (cachedObj) {
              const rawText = cachedObj.text ? await cachedObj.text() : new TextDecoder().decode(cachedObj.body);
              payload = JSON.parse(rawText);
            }
          }
          if (!payload) {
            // Cold-start build once from Firestore, then cache permanently in R2
            let entries = [];
            let blocklist = [];
            try {
              const blDocs = await db.listDocs('shared_dictionary_blocklist', 200);
              blocklist = blDocs.map((d) => d && d.w).filter(Boolean);
              const blSet = new Set(blocklist);
              const sdDocs = await db.listDocs('shared_dictionary', 300);
              entries = sdDocs
                .filter((d) => d && d.w && !blSet.has(d.w) && Array.isArray(d.m) && d.m.length > 0)
                .map((d) => ({
                  w: d.w,
                  r: d.r || '',
                  m: d.m.slice(0, 5),
                  zh: Array.isArray(d.zh) ? d.zh.slice(0, 3) : [],
                  fr: Array.isArray(d.fr) ? d.fr.slice(0, 3) : [],
                  p: d.p || '',
                  l: d.l || '',
                  autoAdded: true,
                  addedSource: d.addedSource || 'shared',
                  addedAt: d.addedAt || ''
                }));
            } catch (e) {
              entries = [];
              blocklist = [];
            }
            payload = { ok: true, versionUtc: nowIso, entries, blocklist };
            if (r2) {
              await r2.put(SHARED_R2_KEY, new TextEncoder().encode(JSON.stringify(payload)), {
                httpMetadata: { contentType: 'application/json; charset=utf-8' }
              });
            }
          }
          return new Response(JSON.stringify(payload), {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
              ...cors
            }
          });
        } catch (err) {
          return jsonResponse({ ok: false, error: 'shared_dict_failed', message: String(err.message || err) }, 500, cors);
        }
      }

      // ------------------------------------------------------------------
      // Public Cache Endpoint B: GET /api/dict/lookup?q=...
      // Proxies Jotoba external dictionary through R2 permanent cache (prevents 429 rate-limit blocks at 10k scale!)
      // ------------------------------------------------------------------
      if (path === '/api/dict/lookup' && request.method === 'GET') {
        try {
          const q = String(url.searchParams.get('q') || '').trim();
          if (!q || q.length > 24 || !HAS_JAPANESE_CHAR_RE.test(q) || UNSAFE_HTML_CHARS_RE.test(q) || /[\s\u3000]/.test(q)) {
            return jsonResponse({ ok: false, error: 'invalid_query' }, 400, cors);
          }
          const qNorm = kataToHiraServer(q);
          if (SERVER_BLOCKED_JA_RE.test(q) || SERVER_BLOCKED_JA_RE.test(qNorm)) {
            return jsonResponse({ ok: false, error: 'blocked_query' }, 403, cors);
          }
          const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(q));
          const qHash = bytesToHex(hashBuf).slice(0, 32);
          const cacheKey = `public_cache/jotoba_cache/${qHash}.json`;

          if (r2) {
            const hit = await r2.get(cacheKey);
            if (hit) {
              const rawText = hit.text ? await hit.text() : new TextDecoder().decode(hit.body);
              return new Response(rawText, {
                status: 200,
                headers: {
                  'Content-Type': 'application/json; charset=utf-8',
                  'Cache-Control': 'public, max-age=86400',
                  'X-Tabito-Dict-Cache': 'HIT',
                  ...cors
                }
              });
            }
          }

          const upResp = await fetcher('https://jotoba.de/api/search/words', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: q, language: 'English', no_english: false })
          });
          if (!upResp.ok) {
            return jsonResponse({ ok: false, error: 'upstream_dict_error', status: upResp.status }, 502, cors);
          }
          const upJson = await upResp.json();
          const wordsList = Array.isArray(upJson && upJson.words) ? upJson.words.slice(0, 12) : [];
          const outPayload = JSON.stringify({ ok: true, query: q, cachedAtUtc: nowIso, words: wordsList });
          // Only cache real upstream hits to prevent junk-query R2 write flooding
          if (r2 && wordsList.length > 0) {
            await r2.put(cacheKey, new TextEncoder().encode(outPayload), {
              httpMetadata: { contentType: 'application/json; charset=utf-8' }
            });
          }
          return new Response(outPayload, {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': wordsList.length > 0 ? 'public, max-age=86400' : 'public, max-age=300',
              'X-Tabito-Dict-Cache': 'MISS',
              ...cors
            }
          });
        } catch (err) {
          return jsonResponse({ ok: false, error: 'dict_lookup_failed', message: String(err.message || err) }, 502, cors);
        }
      }

      // Signed private media GET (allows <img> tags with HMAC-signed short-lived URL OR Bearer token)
      if (path === '/api/media/file' && request.method === 'GET') {
        try {
          const key = url.searchParams.get('key') || '';
          if (!isValidPrivateMediaKey(key)) {
            return jsonResponse({ ok: false, error: 'invalid_media_key' }, 400, cors);
          }
          const targetUid = extractOwnerUidFromMediaKey(key);
          const sig = url.searchParams.get('sig');
          const exp = url.searchParams.get('exp');
          const actorParam = url.searchParams.get('actor');

          let authorized = false;
          if (sig && exp && actorParam) {
            authorized = await verifyMediaSignature({
              key,
              actorUid: actorParam,
              expSec: Number(exp),
              sig,
              secret: env.MEDIA_SIGNING_SECRET,
              nowSec: Math.floor(nowMs / 1000)
            });
          } else {
            const authHeader = request.headers.get('Authorization') || '';
            const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
            if (token) {
              const actor = await verifyToken(token);
              const actorDoc = await db.getDoc(`users/${actor.uid}`);
              const actorRole = (actorDoc && actorDoc.role) || actor.role || 'student';
              const targetDoc = actor.uid === targetUid ? actorDoc : await db.getDoc(`users/${targetUid}`);
              authorized = canAccessTargetUser({ actorUid: actor.uid, actorRole, targetUid, targetUserDoc: targetDoc });
            }
          }

          if (!authorized) {
            return jsonResponse({ ok: false, error: 'forbidden' }, 403, cors);
          }
          if (!r2) {
            return jsonResponse({ ok: false, error: 'r2_not_configured' }, 503, cors);
          }
          const obj = await r2.get(key);
          if (!obj) {
            return jsonResponse({ ok: false, error: 'not_found' }, 404, cors);
          }
          const storedMime = String((obj.httpMetadata && obj.httpMetadata.contentType) || 'image/webp').toLowerCase().split(';')[0].trim();
          const safeContentType = SAFE_MEDIA_RESPONSE_MIMES.has(storedMime) ? storedMime : 'application/octet-stream';
          return new Response(obj.body, {
            status: 200,
            headers: {
              'Content-Type': safeContentType,
              'Content-Security-Policy': "default-src 'none'; sandbox",
              'Content-Disposition': 'inline',
              'Cache-Control': 'private, max-age=300',
              ...cors
            }
          });
        } catch (err) {
          return jsonResponse({ ok: false, error: 'media_read_failed', message: String(err.message || err) }, 401, cors);
        }
      }

      // All remaining endpoints require a valid Firebase Auth Bearer ID token
      const authHeader = request.headers.get('Authorization') || '';
      const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (!bearerToken) {
        return jsonResponse({ ok: false, error: 'unauthorized' }, 401, cors);
      }

      let actor;
      try {
        actor = await verifyToken(bearerToken);
      } catch (err) {
        return jsonResponse({ ok: false, error: 'invalid_token', message: String(err.message || err) }, 401, cors);
      }

      const ownerUid = String(env.OWNER_TEACHER_UID || '').trim();
      const isEnvOwner = Boolean(ownerUid && ownerUid !== 'owner_pending' && actor.uid === ownerUid);
      let actorDoc = (await db.getDoc(`users/${actor.uid}`)) || {};
      if (isEnvOwner && actorDoc.role !== 'owner') {
        const ownerPatch = {
          uid: actor.uid,
          email: actor.email || actorDoc.email || '',
          displayName: actor.name || actorDoc.displayName || 'Owner Teacher',
          role: 'owner',
          teacherBilling: (actorDoc.teacherBilling && typeof actorDoc.teacherBilling === 'object')
            ? actorDoc.teacherBilling
            : { billingMode: 'owner', seatLimit: 999 },
          updatedAtUtc: nowIso
        };
        try {
          await db.setDoc(`users/${actor.uid}`, ownerPatch, Object.keys(ownerPatch));
        } catch (_) {}
        actorDoc = Object.assign({}, actorDoc, ownerPatch);
      }
      const actorRole = isEnvOwner ? 'owner' : (actorDoc.role || actor.role || 'student');

      // ------------------------------------------------------------------
      // 1. POST /api/media/upload — Private R2 WebP upload with auth + 500KB + daily counter
      // ------------------------------------------------------------------
      if (path === '/api/media/upload' && request.method === 'POST') {
        try {
          if (!r2) return jsonResponse({ ok: false, error: 'r2_not_configured' }, 503, cors);

          const targetUid = url.searchParams.get('targetUid') || actor.uid;
          const category = url.searchParams.get('category') || 'boards';
          const lessonDate = url.searchParams.get('lessonDate') || todayUtc;

          if (!SAFE_UID_RE.test(targetUid)) return jsonResponse({ ok: false, error: 'invalid_target_uid' }, 400, cors);
          if (!ALLOWED_MEDIA_CATEGORIES.has(category)) return jsonResponse({ ok: false, error: 'invalid_category' }, 400, cors);
          if (!SAFE_DATE_RE.test(lessonDate)) return jsonResponse({ ok: false, error: 'invalid_lesson_date' }, 400, cors);

          const targetDoc = targetUid === actor.uid ? actorDoc : await db.getDoc(`users/${targetUid}`);
          if (!canAccessTargetUser({ actorUid: actor.uid, actorRole, targetUid, targetUserDoc: targetDoc })) {
            return jsonResponse({ ok: false, error: 'forbidden_target_user' }, 403, cors);
          }

          const maxBytes = Number(env.MAX_IMAGE_BYTES || 512000);
          const buf = new Uint8Array(await request.arrayBuffer());
          if (buf.byteLength === 0) {
            return jsonResponse({ ok: false, error: 'empty_payload' }, 400, cors);
          }
          if (buf.byteLength > maxBytes) {
            return jsonResponse({ ok: false, error: 'file_too_large', maxBytes, bytes: buf.byteLength }, 413, cors);
          }
          if (!isWebpMagicBytes(buf)) {
            return jsonResponse({ ok: false, error: 'webp_only' }, 415, cors);
          }

          // Server-side daily upload counter (#4)
          const usagePath = `users/${actor.uid}/usage/${todayUtc}`;
          const usageDoc = (await db.getDoc(usagePath)) || { date: todayUtc, uploads: 0, aiCalls: 0 };
          const dailyLimit = (actorRole === 'owner' || actorRole === 'teacher')
            ? Number(env.DAILY_UPLOAD_LIMIT_TEACHER || 300)
            : Number(env.DAILY_UPLOAD_LIMIT_STUDENT || 30);
          const currentUploads = Number(usageDoc.uploads || 0);
          if (currentUploads >= dailyLimit) {
            return jsonResponse({ ok: false, error: 'daily_upload_limit_exceeded', limit: dailyLimit }, 429, cors);
          }

          const fileId = randomTokenHex(10);
          const key = `private/users/${targetUid}/${category}/${lessonDate}_${fileId}.webp`;
          await r2.put(key, buf, {
            httpMetadata: { contentType: 'image/webp' },
            customMetadata: {
              ownerUid: targetUid,
              uploadedBy: actor.uid,
              category,
              lessonDate,
              createdAtUtc: nowIso
            }
          });

          await db.setDoc(usagePath, {
            date: todayUtc,
            uploads: currentUploads + 1,
            aiCalls: Number(usageDoc.aiCalls || 0),
            updatedAtUtc: nowIso
          }, ['date', 'uploads', 'aiCalls', 'updatedAtUtc']);

          const ttl = Number(env.SIGNED_URL_TTL_SECONDS || 900);
          const expSec = Math.floor(nowMs / 1000) + ttl;
          const sig = await signMediaAccess({
            key,
            actorUid: actor.uid,
            expSec,
            secret: env.MEDIA_SIGNING_SECRET
          });
          const signedUrl = `${url.origin}/api/media/file?key=${encodeURIComponent(key)}&actor=${encodeURIComponent(actor.uid)}&exp=${expSec}&sig=${encodeURIComponent(sig)}`;

          return jsonResponse({
            ok: true,
            key,
            signedUrl,
            bytes: buf.byteLength,
            lessonDate,
            createdAtUtc: nowIso,
            dailyUploadsUsed: currentUploads + 1,
            dailyUploadsLimit: dailyLimit
          }, 201, cors);
        } catch (err) {
          return jsonResponse({ ok: false, error: 'upload_failed', message: String(err.message || err) }, 500, cors);
        }
      }

      // ------------------------------------------------------------------
      // 2. POST /api/media/sign — Batch short-lived signed URLs for authorized viewer
      // ------------------------------------------------------------------
      if (path === '/api/media/sign' && request.method === 'POST') {
        try {
          const body = await request.json();
          const keys = Array.isArray(body && body.keys) ? body.keys.slice(0, 30) : [];
          const ttl = Number(env.SIGNED_URL_TTL_SECONDS || 900);
          const expSec = Math.floor(nowMs / 1000) + ttl;
          const signed = {};
          const targetCache = new Map();

          for (const key of keys) {
            if (!isValidPrivateMediaKey(key)) continue;
            const targetUid = extractOwnerUidFromMediaKey(key);
            if (!targetCache.has(targetUid)) {
              targetCache.set(targetUid, targetUid === actor.uid ? actorDoc : await db.getDoc(`users/${targetUid}`));
            }
            const allowed = canAccessTargetUser({
              actorUid: actor.uid,
              actorRole,
              targetUid,
              targetUserDoc: targetCache.get(targetUid)
            });
            if (!allowed) continue;
            const sig = await signMediaAccess({
              key,
              actorUid: actor.uid,
              expSec,
              secret: env.MEDIA_SIGNING_SECRET
            });
            signed[key] = `${url.origin}/api/media/file?key=${encodeURIComponent(key)}&actor=${encodeURIComponent(actor.uid)}&exp=${expSec}&sig=${encodeURIComponent(sig)}`;
          }

          return jsonResponse({ ok: true, expSec, urls: signed }, 200, cors);
        } catch (err) {
          return jsonResponse({ ok: false, error: 'sign_failed', message: String(err.message || err) }, 400, cors);
        }
      }

      // ------------------------------------------------------------------
      // 3. DELETE /api/media/delete — Immediate R2 file cleanup (#6)
      // ------------------------------------------------------------------
      if (path === '/api/media/delete' && (request.method === 'DELETE' || request.method === 'POST')) {
        try {
          if (!r2) return jsonResponse({ ok: false, error: 'r2_not_configured' }, 503, cors);
          const body = await request.json();
          const keys = Array.isArray(body && body.keys)
            ? body.keys.slice(0, 50)
            : (body && body.key ? [body.key] : []);
          const deleted = [];
          const denied = [];

          for (const key of keys) {
            if (!isValidPrivateMediaKey(key)) {
              denied.push(key);
              continue;
            }
            const targetUid = extractOwnerUidFromMediaKey(key);
            const targetDoc = targetUid === actor.uid ? actorDoc : await db.getDoc(`users/${targetUid}`);
            if (!canAccessTargetUser({ actorUid: actor.uid, actorRole, targetUid, targetUserDoc: targetDoc })) {
              denied.push(key);
              continue;
            }
            await r2.delete(key);
            deleted.push(key);
          }

          if (deleted.length === 0 && denied.length > 0) {
            return jsonResponse({ ok: false, error: 'forbidden', denied }, 403, cors);
          }
          return jsonResponse({ ok: true, deleted, denied }, 200, cors);
        } catch (err) {
          return jsonResponse({ ok: false, error: 'delete_failed', message: String(err.message || err) }, 400, cors);
        }
      }

      // ------------------------------------------------------------------
      // 4. POST /api/invites/create — Teacher one-time invite link (teacher_seat vs student_self) (#1, #7)
      // ------------------------------------------------------------------
      if (path === '/api/invites/create' && request.method === 'POST') {
        try {
          if (actorRole !== 'owner' && actorRole !== 'teacher') {
            return jsonResponse({ ok: false, error: 'teacher_role_required' }, 403, cors);
          }
          const body = await request.json();
          const billingMode = body && body.billingMode === 'teacher_seat' ? 'teacher_seat' : 'student_self';
          const studentLabel = String((body && body.studentLabel) || '').trim().slice(0, 60);
          const studentLang = String((body && body.studentLang) || 'en').trim().slice(0, 16);

          if (billingMode === 'teacher_seat') {
            const seatLimit = actorRole === 'owner'
              ? Number((actorDoc.teacherBilling && actorDoc.teacherBilling.seatLimit) || 999)
              : Number((actorDoc.teacherBilling && actorDoc.teacherBilling.seatLimit) || 0);
            const activeSeats = await db.listDocs(`teachers/${actor.uid}/seats`);
            const usedSeats = activeSeats.filter((s) => s && s.active === true).length;
            if (usedSeats >= seatLimit) {
              return jsonResponse({
                ok: false,
                error: 'teacher_seat_limit_reached',
                usedSeats,
                seatLimit
              }, 402, cors);
            }
          }

          const token = randomTokenHex(16);
          const ttlDays = Number(env.INVITE_TTL_DAYS || 7);
          const expiresAtUtc = new Date(nowMs + ttlDays * 86400 * 1000).toISOString();
          await db.setDoc(`invites/${token}`, {
            token,
            teacherId: actor.uid,
            teacherName: actorDoc.displayName || actor.name || 'Teacher',
            billingMode,
            studentLabel,
            studentLang,
            used: false,
            usedByUid: null,
            createdAtUtc: nowIso,
            expiresAtUtc
          });

          const appDomain = env.APP_DOMAIN || 'tabitojapanese.com';
          return jsonResponse({
            ok: true,
            token,
            billingMode,
            expiresAtUtc,
            inviteUrl: `https://${appDomain}/join?invite=${token}`
          }, 201, cors);
        } catch (err) {
          return jsonResponse({ ok: false, error: 'invite_create_failed', message: String(err.message || err) }, 500, cors);
        }
      }

      // ------------------------------------------------------------------
      // 5. POST /api/invites/redeem — Student redeems one-time invite link (#1, #7)
      // ------------------------------------------------------------------
      if (path === '/api/invites/redeem' && request.method === 'POST') {
        try {
          const body = await request.json();
          const token = String((body && body.token) || '').trim();
          if (!/^[a-f0-9]{16,64}$/i.test(token)) {
            return jsonResponse({ ok: false, error: 'invalid_invite_token' }, 400, cors);
          }
          const invite = await db.getDoc(`invites/${token}`);
          if (!invite) return jsonResponse({ ok: false, error: 'invite_not_found' }, 404, cors);
          if (invite.used === true) {
            // Idempotent re-entry for the SAME student who already redeemed this link
            if (invite.usedByUid && invite.usedByUid === actor.uid) {
              const linkedSid = actorDoc.legacyStudentId ? String(actorDoc.legacyStudentId) : null;
              let existingPin = null;
              if (linkedSid) {
                try {
                  const hDocSelf = await db.getDoc('students/haku');
                  const eSelf = hDocSelf && hDocSelf.teacherRoster && (hDocSelf.teacherRoster[linkedSid] || hDocSelf.teacherRoster[linkedSid.toLowerCase()]);
                  if (eSelf && eSelf.passcode) existingPin = String(eSelf.passcode);
                } catch (_) {}
              }
              return jsonResponse({
                ok: true,
                alreadyJoined: true,
                teacherId: invite.teacherId,
                billingMode: invite.billingMode,
                teacherIds: Array.isArray(actorDoc.teacherIds) ? actorDoc.teacherIds : [invite.teacherId],
                entitlements: actorDoc.entitlements || {},
                proStatus: evaluateProEntitlements(actorDoc.entitlements, nowMs),
                ...(linkedSid ? { assignedStudentId: linkedSid } : {}),
                ...(existingPin ? { assignedPasscode: existingPin } : {}),
                studentName: actorDoc.displayName || invite.studentLabel || actor.name || 'Student',
                studentLang: actorDoc.lang || invite.studentLang || 'en'
              }, 200, cors);
            }
            return jsonResponse({ ok: false, error: 'invite_already_used' }, 409, cors);
          }
          if (invite.expiresAtUtc && Date.parse(invite.expiresAtUtc) <= nowMs) {
            return jsonResponse({ ok: false, error: 'invite_expired' }, 410, cors);
          }

          const teacherId = invite.teacherId;
          const prevTeacherIds = Array.isArray(actorDoc.teacherIds) ? actorDoc.teacherIds : [];
          const nextTeacherIds = Array.from(new Set([...prevTeacherIds, teacherId]));

          let nextEntitlements = actorDoc.entitlements && typeof actorDoc.entitlements === 'object'
            ? actorDoc.entitlements
            : {};
          if (invite.billingMode === 'teacher_seat') {
            const teacherDoc = (await db.getDoc(`users/${teacherId}`)) || {};
            const isTeacherEnvOwner = Boolean(env.OWNER_TEACHER_UID && teacherId === String(env.OWNER_TEACHER_UID).trim());
            const seatLimit = (isTeacherEnvOwner || teacherDoc.role === 'owner')
              ? Number((teacherDoc.teacherBilling && teacherDoc.teacherBilling.seatLimit) || 999)
              : Number((teacherDoc.teacherBilling && teacherDoc.teacherBilling.seatLimit) || 0);
            const activeSeats = await db.listDocs(`teachers/${teacherId}/seats`);
            const alreadySeated = activeSeats.some((s) => s && s.active === true && (s.studentUid === actor.uid || s._docId === actor.uid));
            const usedSeats = activeSeats.filter((s) => s && s.active === true).length;
            if (!alreadySeated && usedSeats >= seatLimit) {
              return jsonResponse({
                ok: false,
                error: 'teacher_seat_limit_reached',
                usedSeats,
                seatLimit
              }, 402, cors);
            }
            nextEntitlements = applyTeacherSeatMutation(nextEntitlements, {
              action: 'grant',
              teacherId,
              nowIso
            });
            await db.setDoc(`teachers/${teacherId}/seats/${actor.uid}`, {
              studentUid: actor.uid,
              studentName: actorDoc.displayName || invite.studentLabel || actor.name || '',
              active: true,
              grantedAtUtc: nowIso
            });
          }

          const resolvedDisplayName = String(
            invite.studentLabel || actorDoc.displayName || actor.name || (actor.email ? actor.email.split('@')[0] : '') || 'Student'
          ).trim().slice(0, 40);
          const resolvedLang = String(invite.studentLang || actorDoc.lang || 'en').trim().slice(0, 16);

          // Auto-assign 4-digit roster slot & push unread notification for Owner Teacher (students/haku)
          // and write scalable per-teacher notification doc under teachers/{teacherId}/notifications/*
          let assignedStudentId = actorDoc.legacyStudentId || null;
          let assignedPasscode = null;
          const notifId = `notif_${nowMs}_${randomTokenHex(3)}`;
          const ownerUid = String(env.OWNER_TEACHER_UID || '').trim();
          const isOwnerInvite = !!(ownerUid && teacherId === ownerUid);

          if (isOwnerInvite) {
            const hakuDoc = (await db.getDoc('students/haku')) || {};
            const rosterMap = (hakuDoc.teacherRoster && typeof hakuDoc.teacherRoster === 'object')
              ? { ...hakuDoc.teacherRoster }
              : {};

            // Idempotent lookup: reuse existing slot if this Google UID already has one
            if (!assignedStudentId || !SAFE_LEGACY_ID_RE.test(String(assignedStudentId))) {
              for (const [k, entry] of Object.entries(rosterMap)) {
                if (entry && !entry.deleted && entry.tabitoUid === actor.uid) {
                  assignedStudentId = String(entry.id || k);
                  assignedPasscode = entry.passcode || null;
                  break;
                }
              }
            } else if (rosterMap[assignedStudentId] && rosterMap[assignedStudentId].passcode) {
              assignedPasscode = rosterMap[assignedStudentId].passcode;
            }

            // Compute next free 4-digit slot above defaults (0001..0050) and existing teacherRoster entries
            if (!assignedStudentId) {
              let maxSlot = 50;
              for (const k of Object.keys(rosterMap)) {
                if (/^\d{4}$/.test(k)) {
                  const n = parseInt(k, 10);
                  if (n > maxSlot && n < 9000) maxSlot = n;
                }
              }
              assignedStudentId = String(maxSlot + 1).padStart(4, '0');
            }
            if (!assignedPasscode) {
              assignedPasscode = generateFourDigitPin();
            }

            const prevRosterEntry = rosterMap[assignedStudentId] || {};
            rosterMap[assignedStudentId] = {
              ...prevRosterEntry,
              id: assignedStudentId,
              name: resolvedDisplayName,
              lang: resolvedLang,
              passcode: assignedPasscode,
              profileNote: prevRosterEntry.profileNote || `招待リンクから参加 (${actor.email || actor.uid})`,
              email: actor.email || actorDoc.email || '',
              tabitoUid: actor.uid,
              inviteBillingMode: invite.billingMode,
              joinedViaInviteAt: prevRosterEntry.joinedViaInviteAt || nowIso,
              hidden: false,
              deleted: false,
              updatedAt: nowMs
            };

            const prevNotifs = Array.isArray(hakuDoc.teacherNotifications) ? hakuDoc.teacherNotifications : [];
            const newNotif = {
              id: notifId,
              type: 'invite_joined',
              studentId: assignedStudentId,
              studentName: resolvedDisplayName,
              studentEmail: actor.email || actorDoc.email || '',
              studentLang: resolvedLang,
              billingMode: invite.billingMode,
              createdAtUtc: nowIso,
              read: false
            };
            const nextNotifications = [newNotif, ...prevNotifs.filter((n) => n && n.id !== notifId)].slice(0, 50);

            await db.setDoc('students/haku', {
              teacherRoster: rosterMap,
              teacherNotifications: nextNotifications
            }, ['teacherRoster', 'teacherNotifications']);

            const existingStuDoc = (await db.getDoc(`students/${assignedStudentId}`)) || {};
            await db.setDoc(`students/${assignedStudentId}`, {
              name: existingStuDoc.name || resolvedDisplayName,
              lang: existingStuDoc.lang || resolvedLang,
              tabitoUid: actor.uid,
              lessonHubVisibleToStudent: true,
              autoClassMylist: true,
              profileUpdatedAt: nowMs
            }, ['name', 'lang', 'tabitoUid', 'lessonHubVisibleToStudent', 'autoClassMylist', 'profileUpdatedAt']);
          }

          await db.setDoc(`teachers/${teacherId}/notifications/${notifId}`, {
            id: notifId,
            type: 'invite_joined',
            studentUid: actor.uid,
            studentId: assignedStudentId || '',
            studentName: resolvedDisplayName,
            studentEmail: actor.email || actorDoc.email || '',
            studentLang: resolvedLang,
            billingMode: invite.billingMode,
            createdAtUtc: nowIso,
            read: false
          });

          const nextUser = {
            uid: actor.uid,
            email: actor.email || actorDoc.email || '',
            displayName: resolvedDisplayName,
            role: actorRole === 'owner' || actorRole === 'teacher' ? actorRole : 'student',
            lang: resolvedLang,
            timezone: actorDoc.timezone || 'UTC',
            ...(assignedStudentId ? { legacyStudentId: assignedStudentId } : {}),
            teacherIds: nextTeacherIds,
            entitlements: nextEntitlements,
            lessonHubVisibleToStudent: true,
            createdAtUtc: actorDoc.createdAtUtc || nowIso,
            updatedAtUtc: nowIso
          };
          await db.setDoc(`users/${actor.uid}`, nextUser, Object.keys(nextUser));

          // Mark invite used AFTER roster & user profile writes succeed so transient errors never burn a link
          await db.setDoc(`invites/${token}`, {
            used: true,
            usedByUid: actor.uid,
            usedAtUtc: nowIso
          }, ['used', 'usedByUid', 'usedAtUtc']);

          return jsonResponse({
            ok: true,
            teacherId,
            billingMode: invite.billingMode,
            teacherIds: nextTeacherIds,
            entitlements: nextEntitlements,
            proStatus: evaluateProEntitlements(nextEntitlements, nowMs),
            ...(assignedStudentId ? { assignedStudentId } : {}),
            ...(assignedPasscode ? { assignedPasscode } : {}),
            studentName: resolvedDisplayName,
            studentLang: resolvedLang
          }, 200, cors);
        } catch (err) {
          return jsonResponse({ ok: false, error: 'invite_redeem_failed', message: String(err.message || err) }, 500, cors);
        }
      }

      // ------------------------------------------------------------------
      // 6. POST /api/teacher/seat — Grant or revoke teacher-paid VIP seat without touching selfPaid (#1)
      // ------------------------------------------------------------------
      if (path === '/api/teacher/seat' && request.method === 'POST') {
        try {
          if (actorRole !== 'owner' && actorRole !== 'teacher') {
            return jsonResponse({ ok: false, error: 'teacher_role_required' }, 403, cors);
          }
          const body = await request.json();
          const studentUid = String((body && body.studentUid) || '').trim();
          const action = body && body.action === 'revoke' ? 'revoke' : 'grant';
          if (!SAFE_UID_RE.test(studentUid)) {
            return jsonResponse({ ok: false, error: 'invalid_student_uid' }, 400, cors);
          }
          const studentDoc = await db.getDoc(`users/${studentUid}`);
          if (!studentDoc) return jsonResponse({ ok: false, error: 'student_not_found' }, 404, cors);
          if (!canAccessTargetUser({ actorUid: actor.uid, actorRole, targetUid: studentUid, targetUserDoc: studentDoc })) {
            return jsonResponse({ ok: false, error: 'forbidden_not_your_student' }, 403, cors);
          }

          if (action === 'grant') {
            const seatLimit = actorRole === 'owner'
              ? Number((actorDoc.teacherBilling && actorDoc.teacherBilling.seatLimit) || 999)
              : Number((actorDoc.teacherBilling && actorDoc.teacherBilling.seatLimit) || 0);
            const activeSeats = await db.listDocs(`teachers/${actor.uid}/seats`);
            const usedOther = activeSeats.filter((s) => s && s.active === true && s.studentUid !== studentUid).length;
            if (usedOther >= seatLimit) {
              return jsonResponse({ ok: false, error: 'teacher_seat_limit_reached', usedSeats: usedOther, seatLimit }, 402, cors);
            }
            await db.setDoc(`teachers/${actor.uid}/seats/${studentUid}`, {
              studentUid,
              studentName: studentDoc.displayName || '',
              active: true,
              grantedAtUtc: nowIso
            });
          } else {
            await db.setDoc(`teachers/${actor.uid}/seats/${studentUid}`, {
              studentUid,
              active: false,
              revokedAtUtc: nowIso
            }, ['studentUid', 'active', 'revokedAtUtc']);
          }

          const nextEntitlements = applyTeacherSeatMutation(studentDoc.entitlements, {
            action,
            teacherId: actor.uid,
            nowIso
          });
          await db.setDoc(`users/${studentUid}`, {
            entitlements: nextEntitlements,
            updatedAtUtc: nowIso
          }, ['entitlements', 'updatedAtUtc']);

          return jsonResponse({
            ok: true,
            studentUid,
            action,
            entitlements: nextEntitlements,
            proStatus: evaluateProEntitlements(nextEntitlements, nowMs)
          }, 200, cors);
        } catch (err) {
          return jsonResponse({ ok: false, error: 'seat_update_failed', message: String(err.message || err) }, 500, cors);
        }
      }

      // ------------------------------------------------------------------
      // 7. POST /api/migration/claim-legacy-student — 1-tap migration from old ID/passcode -> users/{uid} subcollections
      // ------------------------------------------------------------------
      if (path === '/api/migration/claim-legacy-student' && request.method === 'POST') {
        try {
          const body = await request.json();
          let legacyId = normalizeHalfWidthStr((body && body.legacyStudentId) || '').replace(/\s+/g, '');
          if (/^[0-9]{1,3}$/.test(legacyId) && parseInt(legacyId, 10) > 0) {
            legacyId = legacyId.padStart(4, '0');
          }
          const passcode = normalizeHalfWidthStr((body && body.passcode) || '').replace(/\s+/g, '');
          const timezone = String((body && body.timezone) || actorDoc.timezone || 'UTC').slice(0, 64);

          if (!SAFE_LEGACY_ID_RE.test(legacyId) || !passcode) {
            return jsonResponse({ ok: false, error: 'invalid_credentials_input' }, 400, cors);
          }
          if (BLOCKED_LEGACY_IDS.has(legacyId.toLowerCase())) {
            return jsonResponse({ ok: false, error: 'forbidden_legacy_id' }, 403, cors);
          }

          const existingClaim = await db.getDoc(`legacy_claims/${legacyId}`);
          if (existingClaim && existingClaim.claimedByUid && existingClaim.claimedByUid !== actor.uid) {
            return jsonResponse({ ok: false, error: 'legacy_id_already_claimed' }, 409, cors);
          }

          let verified = await verifyLegacy(legacyId, passcode);
          let rosterMatchEntry = null;
          let hakuDocForMig = null;
          if (!verified) {
            try {
              hakuDocForMig = (await db.getDoc('students/haku')) || null;
              const roster = (hakuDocForMig && hakuDocForMig.teacherRoster && typeof hakuDocForMig.teacherRoster === 'object')
                ? hakuDocForMig.teacherRoster
                : {};
              const entry = roster[legacyId] || roster[legacyId.toLowerCase()] || null;
              if (entry && entry.deleted) {
                verified = false;
              } else if (entry && entry.passcode) {
                const rosterPin = normalizeHalfWidthStr(entry.passcode).replace(/\s+/g, '');
                if (rosterPin && (passcode === rosterPin || passcode === `haku_${rosterPin}_sec`)) {
                  verified = true;
                  rosterMatchEntry = entry;
                }
              } else {
                // Fallback for unchanged built-in students (0001..0030, including demo legacyId === '0022')
                // whose teacherRoster diff does not override passcode and Firebase Auth may not be provisioned yet
                const builtinEntry = BUILTIN_LEGACY_STUDENTS[legacyId] || (legacyId === '0022' ? BUILTIN_LEGACY_STUDENTS['0022'] : null);
                if (builtinEntry && builtinEntry.passcode) {
                  const defaultPin = normalizeHalfWidthStr(builtinEntry.passcode).replace(/\s+/g, '');
                  if (defaultPin && (passcode === defaultPin || passcode === `haku_${defaultPin}_sec`)) {
                    verified = true;
                    rosterMatchEntry = entry ? { ...builtinEntry, ...entry } : builtinEntry;
                  }
                }
              }
            } catch (_) {}
          }
          if (!verified) {
            return jsonResponse({ ok: false, error: 'invalid_legacy_passcode' }, 401, cors);
          }

          const legacyDoc = (await db.getDoc(`students/${legacyId}`)) || {};
          if (legacyDoc.tabitoUid && String(legacyDoc.tabitoUid) !== actor.uid) {
            return jsonResponse({ ok: false, error: 'legacy_id_already_claimed' }, 409, cors);
          }
          const ownerTeacherUid = String(env.OWNER_TEACHER_UID || '').trim();
          if (!ownerTeacherUid || ownerTeacherUid === 'owner_pending') {
            return jsonResponse({ ok: false, error: 'owner_teacher_not_configured' }, 503, cors);
          }
          const migratedCounts = { reviews: 0, diaries: 0, homework: 0, mediaMovedToR2: 0 };
          const maxMigImageBytes = Math.max(Number(env.MAX_IMAGE_BYTES || 512000), 512000);

          const maybeMoveDataUrlToR2 = async (val, category, lessonDate) => {
            if (typeof val !== 'string' || !val.startsWith('data:image/') || !r2) return val;
            const decoded = decodeBase64DataUrl(val);
            if (!decoded || decoded.bytes.byteLength === 0) return '';
            if (decoded.bytes.byteLength > maxMigImageBytes) return '';
            // Strict magic-byte raster check: permanently blocks data:image/svg+xml Stored XSS on api.tabitojapanese.com
            const safeMime = detectSafeRasterImageMime(decoded.bytes);
            if (!safeMime) return '';
            const safeDate = SAFE_DATE_RE.test(lessonDate) ? lessonDate : todayUtc;
            const key = `private/users/${actor.uid}/${category}/${safeDate}_${randomTokenHex(8)}.webp`;
            await r2.put(key, decoded.bytes, {
              httpMetadata: { contentType: safeMime },
              customMetadata: { ownerUid: actor.uid, migratedFrom: legacyId, createdAtUtc: nowIso }
            });
            migratedCounts.mediaMovedToR2 += 1;
            return key;
          };

          // Hydrate FIX-254 legacy students/{legacyId}/lesson_hub_chunks/* subcollection alongside root arrays
          const LH_BOARD_REF_PREFIX = '__lh_board_ref__:';
          const legacyBoardRefMap = {};
          let chunkedReviews = [];
          let chunkedDiaries = [];
          let chunkedHomework = [];
          try {
            const lhChunks = await db.listDocs(`students/${legacyId}/lesson_hub_chunks`, 300);
            lhChunks
              .sort((a, b) => String((a && a._docId) || '').localeCompare(String((b && b._docId) || '')))
              .forEach((ch) => {
                if (!ch || typeof ch !== 'object') return;
                const docId = String(ch._docId || '');
                const kind = String(ch.kind || '');
                if ((kind === 'boards' || docId.startsWith('bd_')) && ch.entries && typeof ch.entries === 'object') {
                  Object.assign(legacyBoardRefMap, ch.entries);
                } else if ((kind === 'reviews' || docId.startsWith('rv_')) && Array.isArray(ch.items)) {
                  chunkedReviews = chunkedReviews.concat(ch.items);
                } else if ((kind === 'diaries' || docId.startsWith('dy_')) && Array.isArray(ch.items)) {
                  chunkedDiaries = chunkedDiaries.concat(ch.items);
                } else if ((kind === 'homework' || docId.startsWith('hw_')) && Array.isArray(ch.items)) {
                  chunkedHomework = chunkedHomework.concat(ch.items);
                }
              });
          } catch (e) {}

          const resolveLegacyMediaRef = (val) => {
            if (typeof val !== 'string' || !val.startsWith(LH_BOARD_REF_PREFIX)) return val;
            const k = val.slice(LH_BOARD_REF_PREFIX.length);
            return Object.prototype.hasOwnProperty.call(legacyBoardRefMap, k) ? legacyBoardRefMap[k] : '';
          };

          const deletedReviewSet = new Set(
            (Array.isArray(legacyDoc.deletedReviewIds) ? legacyDoc.deletedReviewIds : []).filter(Boolean).map(String)
          );

          // Migrate lessonReviews[] (+ lesson_hub_chunks rv_* / bd_*) -> users/{uid}/reviews/{id} (1 doc per lesson!)
          const reviewsById = new Map();
          [...(Array.isArray(legacyDoc.lessonReviews) ? legacyDoc.lessonReviews : []), ...chunkedReviews].forEach((r, idx) => {
            if (!r || typeof r !== 'object' || r.isLegacyArchive) return;
            const rid = String(r.id || `rev_${idx}`).trim();
            if (!rid || deletedReviewSet.has(rid)) return;
            const prev = reviewsById.get(rid);
            if (!prev || Number(r.updatedAt || 0) >= Number(prev.updatedAt || 0)) {
              reviewsById.set(rid, r);
            }
          });
          const reviews = Array.from(reviewsById.values());
          for (let i = 0; i < reviews.length; i++) {
            const r = reviews[i];
            if (!r || typeof r !== 'object') continue;
            const rid = String(r.id || `rev_${i}_${randomTokenHex(4)}`).replace(/[^A-Za-z0-9_-]/g, '_');
            const lessonDate = SAFE_DATE_RE.test(String(r.date || '')) ? String(r.date) : todayUtc;
            const boards = Array.isArray(r.boards) ? r.boards : [];
            const nextBoards = [];
            for (const b of boards) {
              const resolvedB = resolveLegacyMediaRef(b);
              if (!resolvedB) continue;
              nextBoards.push(await maybeMoveDataUrlToR2(resolvedB, 'boards', lessonDate));
            }
            await db.setDoc(`users/${actor.uid}/reviews/${rid}`, {
              ...r,
              id: rid,
              lessonDate,
              boards: nextBoards,
              teacherId: r.teacherId || ownerTeacherUid,
              unitIds: Array.isArray(r.unitIds) ? r.unitIds : [],
              tags: Array.isArray(r.tags) ? r.tags : [],
              createdAtUtc: r.createdAtUtc || r.updatedAt || nowIso,
              updatedAtUtc: nowIso
            });
            migratedCounts.reviews += 1;
          }

          // Migrate lessonDiaries[] (+ lesson_hub_chunks dy_* / bd_*) -> users/{uid}/diaries/{id}
          const diariesById = new Map();
          [...(Array.isArray(legacyDoc.lessonDiaries) ? legacyDoc.lessonDiaries : []), ...chunkedDiaries].forEach((d, idx) => {
            if (!d || typeof d !== 'object') return;
            const did = String(d.id || `diary_${idx}`).trim();
            if (!did) return;
            const prev = diariesById.get(did);
            if (!prev || d.status === 'reviewed' || Number(d.updatedAt || 0) >= Number(prev.updatedAt || 0)) {
              diariesById.set(did, d);
            }
          });
          const diaries = Array.from(diariesById.values());
          for (let i = 0; i < diaries.length; i++) {
            const d = diaries[i];
            if (!d || typeof d !== 'object') continue;
            const did = String(d.id || `diary_${i}_${randomTokenHex(4)}`).replace(/[^A-Za-z0-9_-]/g, '_');
            const lessonDate = SAFE_DATE_RE.test(String(d.date || '')) ? String(d.date) : todayUtc;
            const rawPhoto = resolveLegacyMediaRef(d.photoDataUrl || '');
            const rawCorrected = resolveLegacyMediaRef(d.correctedPhotoDataUrl || d.teacherAnnotatedDataUrl || '');
            const photoKey = rawPhoto ? await maybeMoveDataUrlToR2(rawPhoto, 'diaries', lessonDate) : '';
            const correctedKey = rawCorrected ? await maybeMoveDataUrlToR2(rawCorrected, 'corrections', lessonDate) : '';
            await db.setDoc(`users/${actor.uid}/diaries/${did}`, {
              ...d,
              id: did,
              lessonDate,
              photoDataUrl: '',
              correctedPhotoDataUrl: '',
              teacherAnnotatedDataUrl: '',
              photoMediaKey: photoKey || d.photoMediaKey || '',
              correctedMediaKey: correctedKey || d.correctedMediaKey || '',
              teacherId: d.teacherId || ownerTeacherUid,
              unitIds: Array.isArray(d.unitIds) ? d.unitIds : [],
              tags: Array.isArray(d.tags) ? d.tags : [],
              createdAtUtc: d.createdAtUtc || d.updatedAt || nowIso,
              updatedAtUtc: nowIso
            });
            migratedCounts.diaries += 1;
          }

          // Migrate lessonHomework[] (+ lesson_hub_chunks hw_*) -> users/{uid}/homework/{id}
          const hwById = new Map();
          [...(Array.isArray(legacyDoc.lessonHomework) ? legacyDoc.lessonHomework : []), ...chunkedHomework].forEach((h, idx) => {
            if (!h || typeof h !== 'object') return;
            const hid = String(h.id || `hw_${idx}`).trim();
            if (!hid) return;
            const prev = hwById.get(hid);
            if (!prev || h.completed || Number(h.updatedAt || 0) >= Number(prev.updatedAt || 0)) {
              hwById.set(hid, h);
            }
          });
          const hwList = Array.from(hwById.values());
          for (let i = 0; i < hwList.length; i++) {
            const h = hwList[i];
            if (!h || typeof h !== 'object') continue;
            const hid = String(h.id || `hw_${i}_${randomTokenHex(4)}`).replace(/[^A-Za-z0-9_-]/g, '_');
            const lessonDate = SAFE_DATE_RE.test(String(h.date || '')) ? String(h.date) : todayUtc;
            await db.setDoc(`users/${actor.uid}/homework/${hid}`, {
              ...h,
              id: hid,
              lessonDate,
              teacherId: h.teacherId || ownerTeacherUid,
              unitIds: Array.isArray(h.unitIds) ? h.unitIds : [],
              tags: Array.isArray(h.tags) ? h.tags : [],
              createdAtUtc: h.createdAtUtc || h.assignedAt || nowIso,
              updatedAtUtc: nowIso
            });
            migratedCounts.homework += 1;
          }

          // Migrate My List & custom cards (including FIX-222 legacy mylist_chunks/* subcollection: supports BOTH `cards` and `customCards`!)
          const mylistIds = Array.isArray(legacyDoc.mylist) ? legacyDoc.mylist : [];
          const rootCustomCards = Array.isArray(legacyDoc.customCards) ? legacyDoc.customCards : [];
          const savedVocab = Array.isArray(legacyDoc.savedVocab) ? legacyDoc.savedVocab : [];

          let chunkCards = [];
          try {
            const legacyChunks = await db.listDocs(`students/${legacyId}/mylist_chunks`, 100);
            legacyChunks
              .sort((a, b) => String((a && a._docId) || '').localeCompare(String((b && b._docId) || '')))
              .forEach((ch) => {
                const listInChunk = Array.isArray(ch && ch.cards)
                  ? ch.cards
                  : (Array.isArray(ch && ch.customCards) ? ch.customCards : []);
                if (listInChunk.length > 0) {
                  chunkCards = chunkCards.concat(listInChunk);
                }
              });
          } catch (e) {}

          const mergedCustomById = new Map();
          [...rootCustomCards, ...chunkCards].forEach((c) => {
            if (!c || typeof c !== 'object') return;
            const cid = String(c.id || c.word || '');
            if (cid) mergedCustomById.set(cid, c);
          });
          const allCustomCards = Array.from(mergedCustomById.values());
          const CHUNK_CARD_SIZE = 250;
          const totalCardChunks = Math.max(1, Math.ceil(allCustomCards.length / CHUNK_CARD_SIZE));
          for (let ci = 0; ci < totalCardChunks; ci++) {
            const slice = allCustomCards.slice(ci * CHUNK_CARD_SIZE, (ci + 1) * CHUNK_CARD_SIZE);
            const chunkId = `chunk_${String(ci).padStart(3, '0')}`;
            await db.setDoc(`users/${actor.uid}/mylist_chunks/${chunkId}`, {
              chunkIndex: ci,
              mylist: ci === 0 ? mylistIds : [],
              customCards: slice,
              savedVocab: ci === 0 ? savedVocab : [],
              cardFolderMap: ci === 0 ? (legacyDoc.cardFolderMap || {}) : {},
              mylistMeta: ci === 0 ? (legacyDoc.mylistMeta || {}) : {},
              removedIds: ci === 0 && Array.isArray(legacyDoc.removedIds) ? legacyDoc.removedIds : [],
              updatedAtUtc: nowIso
            });
          }
          migratedCounts.customCards = allCustomCards.length;
          migratedCounts.mylistChunks = totalCardChunks;

          const prevTeacherIds = Array.isArray(actorDoc.teacherIds) ? actorDoc.teacherIds : [];
          const nextTeacherIds = Array.from(new Set([...prevTeacherIds, ownerTeacherUid]));
          const nextEntitlements = applyTeacherSeatMutation(actorDoc.entitlements, {
            action: 'grant',
            teacherId: ownerTeacherUid,
            nowIso
          });

          const userProfile = {
            uid: actor.uid,
            email: actor.email || actorDoc.email || '',
            displayName: legacyDoc.name || (rosterMatchEntry && rosterMatchEntry.name) || actorDoc.displayName || actor.name || `Student ${legacyId}`,
            role: actorRole === 'owner' || actorRole === 'teacher' ? actorRole : 'student',
            lang: legacyDoc.lang || (rosterMatchEntry && rosterMatchEntry.lang) || actorDoc.lang || 'en',
            timezone,
            legacyStudentId: legacyId,
            teacherIds: nextTeacherIds,
            entitlements: nextEntitlements,
            completedLessons: Array.isArray(legacyDoc.completedLessons) ? legacyDoc.completedLessons : [],
            completedLessonsMeta: legacyDoc.completedLessonsMeta || {},
            mylistFolders: Array.isArray(legacyDoc.mylistFolders) ? legacyDoc.mylistFolders : (Array.isArray(legacyDoc.folders) ? legacyDoc.folders : []),
            wordNames: legacyDoc.wordNames || {},
            lessonHubVisibleToStudent: true,
            autoClassMylist: !!legacyDoc.autoClassMylist,
            createdAtUtc: actorDoc.createdAtUtc || nowIso,
            updatedAtUtc: nowIso
          };
          await db.setDoc(`users/${actor.uid}`, userProfile, Object.keys(userProfile));

          await db.setDoc(`legacy_claims/${legacyId}`, {
            legacyStudentId: legacyId,
            claimedByUid: actor.uid,
            claimedAtUtc: nowIso
          });

          await db.setDoc(`teachers/${ownerTeacherUid}/seats/${actor.uid}`, {
            studentUid: actor.uid,
            legacyStudentId: legacyId,
            studentName: userProfile.displayName,
            active: true,
            grantedAtUtc: nowIso
          });

          // Link tabitoUid back onto students/{legacyId} and teacherRoster so teacher R2 whiteboard uploads resolve this student's UID
          try {
            await db.setDoc(`students/${legacyId}`, { tabitoUid: actor.uid }, ['tabitoUid']);
          } catch (_) {}

          // Record migration notification & tabitoUid linkage for owner teacher if students/haku exists
          try {
            const hDoc = hakuDocForMig || (await db.getDoc('students/haku'));
            if (hDoc) {
              const prevNotifs = Array.isArray(hDoc.teacherNotifications) ? hDoc.teacherNotifications : [];
              const migNotif = {
                id: `notif_${nowMs}_${randomTokenHex(3)}`,
                type: 'legacy_migrated',
                studentId: legacyId,
                studentName: userProfile.displayName,
                studentEmail: userProfile.email,
                studentLang: userProfile.lang,
                createdAtUtc: nowIso,
                read: false
              };
              const nextRoster = (hDoc.teacherRoster && typeof hDoc.teacherRoster === 'object') ? { ...hDoc.teacherRoster } : {};
              const prevEntry = nextRoster[legacyId] || (BUILTIN_LEGACY_STUDENTS[legacyId] ? { ...BUILTIN_LEGACY_STUDENTS[legacyId] } : { id: legacyId });
              nextRoster[legacyId] = {
                ...prevEntry,
                id: legacyId,
                name: prevEntry.name || userProfile.displayName,
                lang: prevEntry.lang || userProfile.lang,
                email: userProfile.email || prevEntry.email || '',
                tabitoUid: actor.uid,
                deleted: false,
                updatedAt: nowMs
              };
              await db.setDoc('students/haku', {
                teacherRoster: nextRoster,
                teacherNotifications: [migNotif, ...prevNotifs].slice(0, 50)
              }, ['teacherRoster', 'teacherNotifications']);
            }
          } catch (_) {}

          return jsonResponse({
            ok: true,
            uid: actor.uid,
            legacyStudentId: legacyId,
            studentName: userProfile.displayName,
            studentLang: userProfile.lang,
            migratedCounts,
            teacherIds: nextTeacherIds,
            entitlements: nextEntitlements,
            proStatus: evaluateProEntitlements(nextEntitlements, nowMs)
          }, 200, cors);
        } catch (err) {
          return jsonResponse({ ok: false, error: 'migration_failed', message: String(err.message || err) }, 500, cors);
        }
      }

      // ------------------------------------------------------------------
      // 8. POST /api/account/delete — 1-button complete account & media deletion (App Store / GDPR #2)
      // ------------------------------------------------------------------
      if (path === '/api/account/delete' && (request.method === 'POST' || request.method === 'DELETE')) {
        try {
          const body = await request.json();
          if (!body || body.confirm !== 'DELETE_MY_ACCOUNT') {
            return jsonResponse({ ok: false, error: 'confirmation_required' }, 400, cors);
          }

          const deletedSummary = { r2Objects: 0, firestoreDocs: 0, seatsReleased: 0 };

          // 1) Delete all private R2 media under private/users/{uid}/
          if (r2 && typeof r2.list === 'function') {
            let cursor;
            do {
              const listed = await r2.list({ prefix: `private/users/${actor.uid}/`, cursor });
              for (const obj of listed.objects || []) {
                await r2.delete(obj.key);
                deletedSummary.r2Objects += 1;
              }
              cursor = listed.truncated ? listed.cursor : undefined;
            } while (cursor);
          }

          // 2) Delete all user subcollections in Firestore
          const subcollections = ['reviews', 'diaries', 'homework', 'mylist_chunks', 'usage'];
          for (const sub of subcollections) {
            const docs = await db.listDocs(`users/${actor.uid}/${sub}`);
            for (const d of docs) {
              if (d && d._docId) {
                await db.deleteDoc(`users/${actor.uid}/${sub}/${d._docId}`);
                deletedSummary.firestoreDocs += 1;
              }
            }
          }

          // 3) Release any assigned teacher seat so teacher's quota returns
          const teacherIds = Array.isArray(actorDoc.teacherIds) ? actorDoc.teacherIds : [];
          for (const tid of teacherIds) {
            await db.deleteDoc(`teachers/${tid}/seats/${actor.uid}`);
            deletedSummary.seatsReleased += 1;
          }

          // 4) Delete root user document & Firebase Auth account
          await db.deleteDoc(`users/${actor.uid}`);
          deletedSummary.firestoreDocs += 1;
          if (typeof db.deleteAuthUser === 'function') {
            await db.deleteAuthUser(actor.uid);
          }

          return jsonResponse({ ok: true, deleted: deletedSummary }, 200, cors);
        } catch (err) {
          return jsonResponse({ ok: false, error: 'account_delete_failed', message: String(err.message || err) }, 500, cors);
        }
      }

      // ------------------------------------------------------------------
      // 9. GET /api/me & GET /api/usage/today — Current profile + today's server-enforced usage counters (#4)
      // ------------------------------------------------------------------
      if (path === '/api/me' && request.method === 'GET') {
        let assignedPasscode = null;
        let studentName = actorDoc.displayName || actor.name || '';
        let studentLang = actorDoc.lang || 'en';
        const linkedSid = actorDoc.legacyStudentId ? String(actorDoc.legacyStudentId) : null;
        if (linkedSid && actorRole === 'student') {
          try {
            const hDoc = await db.getDoc('students/haku');
            const entry = hDoc && hDoc.teacherRoster && (hDoc.teacherRoster[linkedSid] || hDoc.teacherRoster[linkedSid.toLowerCase()]);
            if (entry && !entry.deleted) {
              if (entry.passcode) assignedPasscode = String(entry.passcode);
              if (entry.name) studentName = String(entry.name);
              if (entry.lang) studentLang = String(entry.lang);
            }
            if (!assignedPasscode && !(entry && entry.deleted) && BUILTIN_LEGACY_STUDENTS[linkedSid]) {
              const b = BUILTIN_LEGACY_STUDENTS[linkedSid];
              assignedPasscode = String(b.passcode);
              if (!actorDoc.displayName && b.name) studentName = String(b.name);
              if (!actorDoc.lang && b.lang) studentLang = String(b.lang);
            }
          } catch (_) {}
        }
        return jsonResponse({
          ok: true,
          uid: actor.uid,
          email: actor.email || actorDoc.email || '',
          role: actorRole,
          displayName: studentName,
          lang: studentLang,
          legacyStudentId: linkedSid,
          ...(assignedPasscode ? { assignedPasscode } : {}),
          teacherIds: Array.isArray(actorDoc.teacherIds) ? actorDoc.teacherIds : [],
          proStatus: evaluateProEntitlements(actorDoc.entitlements, nowMs)
        }, 200, cors);
      }

      if (path === '/api/usage/today' && request.method === 'GET') {
        const usageDoc = (await db.getDoc(`users/${actor.uid}/usage/${todayUtc}`)) || { date: todayUtc, uploads: 0, aiCalls: 0 };
        const dailyLimit = (actorRole === 'owner' || actorRole === 'teacher')
          ? Number(env.DAILY_UPLOAD_LIMIT_TEACHER || 300)
          : Number(env.DAILY_UPLOAD_LIMIT_STUDENT || 30);
        return jsonResponse({
          ok: true,
          date: todayUtc,
          uploads: Number(usageDoc.uploads || 0),
          uploadLimit: dailyLimit,
          aiCalls: Number(usageDoc.aiCalls || 0),
          proStatus: evaluateProEntitlements(actorDoc.entitlements, nowMs)
        }, 200, cors);
      }

      // ------------------------------------------------------------------
      // 10. POST /api/dict/publish & /api/dict/block — Keep R2 static shared_dictionary.json in sync
      // ------------------------------------------------------------------
      if (path === '/api/dict/publish' && request.method === 'POST') {
        try {
          const body = await request.json();
          const entry = body && body.entry;
          if (!entry || typeof entry.w !== 'string' || !entry.w.trim() || !Array.isArray(entry.m) || entry.m.length === 0) {
            return jsonResponse({ ok: false, error: 'invalid_dict_entry' }, 400, cors);
          }
          const safetyCheck = isServerSafeDictEntry(entry);
          if (!safetyCheck.ok) {
            return jsonResponse({ ok: false, error: 'dict_entry_rejected', reason: safetyCheck.reason }, 403, cors);
          }
          const clean = {
            w: entry.w.trim().slice(0, 32),
            r: String(entry.r || '').trim().slice(0, 48),
            m: entry.m.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 5),
            zh: Array.isArray(entry.zh) ? entry.zh.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 3) : [],
            fr: Array.isArray(entry.fr) ? entry.fr.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 3) : [],
            p: String(entry.p || '').trim().slice(0, 24),
            l: String(entry.l || '').trim().slice(0, 8),
            autoAdded: true,
            addedSource: String(entry.addedSource || 'shared').slice(0, 24),
            addedAt: nowIso
          };
          const SHARED_R2_KEY = 'public_cache/shared_dictionary.json';
          let payload = { ok: true, versionUtc: nowIso, entries: [], blocklist: [] };
          if (r2) {
            const cur = await r2.get(SHARED_R2_KEY);
            if (cur) {
              const rawText = cur.text ? await cur.text() : new TextDecoder().decode(cur.body);
              payload = JSON.parse(rawText);
            }
          }
          const blSet = new Set(Array.isArray(payload.blocklist) ? payload.blocklist : []);
          if (blSet.has(clean.w)) {
            return jsonResponse({ ok: false, error: 'word_blocklisted' }, 403, cors);
          }
          const nextEntries = [clean, ...(Array.isArray(payload.entries) ? payload.entries.filter((e) => e && e.w !== clean.w) : [])].slice(0, 2000);
          const nextPayload = { ok: true, versionUtc: nowIso, entries: nextEntries, blocklist: Array.from(blSet) };
          if (r2) {
            await r2.put(SHARED_R2_KEY, new TextEncoder().encode(JSON.stringify(nextPayload)), {
              httpMetadata: { contentType: 'application/json; charset=utf-8' }
            });
          }
          return jsonResponse({ ok: true, totalEntries: nextEntries.length, versionUtc: nowIso }, 200, cors);
        } catch (err) {
          return jsonResponse({ ok: false, error: 'dict_publish_failed', message: String(err.message || err) }, 500, cors);
        }
      }

      if (path === '/api/dict/block' && request.method === 'POST') {
        try {
          if (actorRole !== 'owner' && actorRole !== 'teacher') {
            return jsonResponse({ ok: false, error: 'teacher_role_required' }, 403, cors);
          }
          const body = await request.json();
          const w = String((body && body.word) || '').trim();
          if (!w) return jsonResponse({ ok: false, error: 'invalid_word' }, 400, cors);
          const SHARED_R2_KEY = 'public_cache/shared_dictionary.json';
          let payload = { ok: true, versionUtc: nowIso, entries: [], blocklist: [] };
          if (r2) {
            const cur = await r2.get(SHARED_R2_KEY);
            if (cur) {
              const rawText = cur.text ? await cur.text() : new TextDecoder().decode(cur.body);
              payload = JSON.parse(rawText);
            }
          }
          const blSet = new Set(Array.isArray(payload.blocklist) ? payload.blocklist : []);
          blSet.add(w);
          const nextEntries = (Array.isArray(payload.entries) ? payload.entries : []).filter((e) => e && e.w !== w);
          const nextPayload = { ok: true, versionUtc: nowIso, entries: nextEntries, blocklist: Array.from(blSet) };
          if (r2) {
            await r2.put(SHARED_R2_KEY, new TextEncoder().encode(JSON.stringify(nextPayload)), {
              httpMetadata: { contentType: 'application/json; charset=utf-8' }
            });
          }
          return jsonResponse({ ok: true, blocked: w, totalEntries: nextEntries.length }, 200, cors);
        } catch (err) {
          return jsonResponse({ ok: false, error: 'dict_block_failed', message: String(err.message || err) }, 500, cors);
        }
      }

      return jsonResponse({ ok: false, error: 'not_found' }, 404, cors);
    }
  };
}

export default createWorkerHandler();
