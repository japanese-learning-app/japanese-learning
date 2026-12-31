/**
 * Automated verification suite for Tabito Cloudflare Workers API (workers/tabito-api/src/index.js)
 * Dual-compatible ES Module: runs in Real Google Chrome (E2E) AND Node.js / Deno without external deps.
 * Verifies all 10,000+ scale & multi-teacher guarantees (Checklist #1-#7).
 */
import {
  createWorkerHandler,
  isWebpMagicBytes,
  isValidPrivateMediaKey,
  evaluateProEntitlements,
  applyTeacherSeatMutation,
  cleanJapaneseForTtsServer,
  computeR2TtsHashServer
} from '../workers/tabito-api/src/index.js';

function eq(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error(`${msg || 'assertEqual failed'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function deepEq(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) {
    throw new Error(`${msg || 'assertDeepEqual failed'}: expected ${b}, got ${a}`);
  }
}

function ok(cond, msg) {
  if (!cond) throw new Error(msg || 'assertOk failed');
}

function makeValidWebp(sizeBytes = 64) {
  const buf = new Uint8Array(Math.max(16, sizeBytes));
  buf[0] = 0x52; buf[1] = 0x49; buf[2] = 0x46; buf[3] = 0x46; // RIFF
  buf[8] = 0x57; buf[9] = 0x45; buf[10] = 0x42; buf[11] = 0x50; // WEBP
  return buf;
}

function bytesToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function createMockEnvAndDeps() {
  const r2Store = new Map();
  const publicAudioStore = new Map();
  const fsStore = new Map();
  const deletedAuthUids = [];
  let nowMs = Date.parse('2026-12-28T03:00:00.000Z');
  let firestoreListCalls = 0;
  let jotobaFetchCalls = 0;
  let googleTtsFetchCalls = 0;

  const makeMockR2 = (store) => ({
    async put(key, value, meta) {
      store.set(key, {
        body: new Uint8Array(value),
        async text() { return new TextDecoder().decode(this.body); },
        httpMetadata: (meta && meta.httpMetadata) || { contentType: 'image/webp' },
        customMetadata: (meta && meta.customMetadata) || {}
      });
    },
    async head(key) {
      const obj = store.get(key);
      return obj ? { key, httpMetadata: obj.httpMetadata, customMetadata: obj.customMetadata } : null;
    },
    async get(key) {
      return store.get(key) || null;
    },
    async delete(key) {
      store.delete(key);
    },
    async list({ prefix = '' } = {}) {
      const objects = [];
      for (const k of store.keys()) {
        if (k.startsWith(prefix)) objects.push({ key: k });
      }
      return { objects, truncated: false };
    }
  });
  const r2 = makeMockR2(r2Store);
  const publicAudioR2 = makeMockR2(publicAudioStore);

  const db = {
    async getDoc(path) {
      const d = fsStore.get(path);
      return d ? JSON.parse(JSON.stringify(d)) : null;
    },
    async setDoc(path, data, mergeFields = null) {
      const prev = fsStore.get(path) || {};
      const next = mergeFields
        ? { ...prev, ...JSON.parse(JSON.stringify(data)) }
        : JSON.parse(JSON.stringify(data));
      next._docId = path.split('/').pop();
      fsStore.set(path, next);
      return JSON.parse(JSON.stringify(next));
    },
    async deleteDoc(path) {
      fsStore.delete(path);
      return true;
    },
    async listDocs(colPath) {
      firestoreListCalls += 1;
      const prefix = colPath.endsWith('/') ? colPath : `${colPath}/`;
      const out = [];
      for (const [k, v] of fsStore.entries()) {
        if (k.startsWith(prefix) && !k.slice(prefix.length).includes('/')) {
          out.push(JSON.parse(JSON.stringify({ ...v, _docId: k.slice(prefix.length) })));
        }
      }
      return out;
    },
    async deleteAuthUser(uid) {
      deletedAuthUids.push(uid);
      return true;
    }
  };

  const tokenUsers = {
    'tok-owner': { uid: 'owner_uid', email: 'owner@tabitojapanese.com', name: 'Owner', role: 'owner' },
    'tok-env-owner': { uid: 'owner_uid', email: 'contact@tabitojapanese.com', name: 'Owner' },
    'tok-teacherA': { uid: 'teacher_a', email: 'ta@example.com', name: 'Teacher A', role: 'teacher' },
    'tok-teacherB': { uid: 'teacher_b', email: 'tb@example.com', name: 'Teacher B', role: 'teacher' },
    'tok-student1': { uid: 'student_1', email: 's1@example.com', name: 'Student One', role: 'student' },
    'tok-student2': { uid: 'student_2', email: 's2@example.com', name: 'Student Two', role: 'student' },
    'tok-colin': { uid: 'google_colin', email: 'colin@gmail.com', name: 'Colin', role: 'student' }
  };

  const env = {
    APP_DOMAIN: 'tabitojapanese.com',
    FIREBASE_PROJECT_ID: 'japanese-learning-e8a53',
    ALLOWED_ORIGINS: 'https://tabitojapanese.com,https://www.tabitojapanese.com',
    ALLOW_PAGES_DEV_ORIGINS: 'true',
    MAX_IMAGE_BYTES: '512000',
    DAILY_UPLOAD_LIMIT_STUDENT: '2',
    DAILY_UPLOAD_LIMIT_TEACHER: '5',
    INVITE_TTL_DAYS: '7',
    SIGNED_URL_TTL_SECONDS: '900',
    MEDIA_SIGNING_SECRET: 'test-super-secret-key-32bytes-hex-0123456789',
    OWNER_TEACHER_UID: 'owner_uid',
    AUDIO_PUBLIC_BASE_URL: 'https://audio.tabitojapanese.com',
    AUDIO_FALLBACK_BASE_URL: 'https://pub-95dd142a51f242c2916c8214162da494.r2.dev',
    TTS_VOICE_NAME: 'ja-JP-Neural2-B',
    TTS_SPEAKING_RATE: '0.95',
    TTS_MAX_TEXT_CHARS: '200',
    TTS_DAILY_GEN_LIMIT_IP: '5',
    TTS_DAILY_GEN_LIMIT_TEACHER: '50',
    TTS_MONTHLY_CHAR_CAP: '800000',
    GOOGLE_TTS_API_KEY: 'test-tts-key-mock',
    PRIVATE_MEDIA: r2,
    PUBLIC_AUDIO: publicAudioR2
  };

  const handler = createWorkerHandler({
    db,
    now: () => nowMs,
    fetch: async (url) => {
      if (String(url).includes('jotoba.de/api/search/words')) {
        jotobaFetchCalls += 1;
        return new Response(JSON.stringify({
          words: [{ reading: { kanji: '推し', kana: 'おし' }, senses: [{ glosses: ['favorite', 'bias'], pos: ['Noun'] }] }]
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (String(url).includes('texttospeech.googleapis.com/v1/text:synthesize')) {
        googleTtsFetchCalls += 1;
        const fakeMp3 = new Uint8Array(64);
        fakeMp3[0] = 0x49; fakeMp3[1] = 0x44; fakeMp3[2] = 0x33; // "ID3"
        return new Response(JSON.stringify({ audioContent: bytesToBase64(fakeMp3) }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      return new Response('{}', { status: 404 });
    },
    verifyFirebaseIdToken: async (tok) => {
      if (!tokenUsers[tok]) throw new Error('bad token');
      return tokenUsers[tok];
    },
    verifyLegacyStudentPasscode: async (sid, pw) => sid === '0020' && pw === 'pass0020'
  });

  return {
    handler, env, r2Store, publicAudioStore, fsStore, deletedAuthUids,
    getCounts: () => ({ firestoreListCalls, jotobaFetchCalls, googleTtsFetchCalls }),
    advanceTimeMs: (delta) => { nowMs += delta; }
  };
}

async function callWorker(handler, env, path, { method = 'GET', token = '', body = null, origin = 'https://tabitojapanese.com', contentType = '', cfIp = '203.0.113.10' } = {}) {
  // Use a Fetch-compatible request wrapper so browsers do not strip the forbidden "Origin" header during in-browser E2E testing.
  const hdrs = new Map();
  if (origin) hdrs.set('origin', origin);
  if (token) hdrs.set('authorization', `Bearer ${token}`);
  if (contentType) hdrs.set('content-type', contentType);
  if (cfIp) hdrs.set('cf-connecting-ip', cfIp);
  const req = {
    url: `https://api.tabitojapanese.com${path}`,
    method,
    headers: {
      get(name) {
        const v = hdrs.get(String(name || '').toLowerCase());
        return v === undefined ? null : v;
      }
    },
    async arrayBuffer() {
      if (body == null) return new ArrayBuffer(0);
      if (body instanceof Uint8Array) return body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength);
      if (body instanceof ArrayBuffer) return body;
      return new TextEncoder().encode(String(body)).buffer;
    },
    async json() {
      if (typeof body === 'string') return JSON.parse(body);
      if (body instanceof Uint8Array) return JSON.parse(new TextDecoder().decode(body));
      return body;
    }
  };
  return handler.fetch(req, env, {});
}

export async function runTabitoV2WorkerTests() {
  // 0. Pure unit checks
  eq(isWebpMagicBytes(makeValidWebp(32)), true, 'valid webp');
  eq(isWebpMagicBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0])), false, 'reject png');
  eq(isValidPrivateMediaKey('private/users/student_1/boards/2026-12-28_abc123.webp'), true, 'valid key');
  eq(isValidPrivateMediaKey('private/users/student_1/../other/a.webp'), false, 'reject path traversal');
  eq(isValidPrivateMediaKey('public/users/student_1/boards/a.webp'), false, 'reject public prefix');

  const entBase = { selfPaid: { active: true }, teacherSeat: { active: true, grantedByTeacherId: 'teacher_a' } };
  const entAfterRevoke = applyTeacherSeatMutation(entBase, { action: 'revoke', teacherId: 'teacher_a', nowIso: '2026-12-28T03:00:00Z' });
  eq(entAfterRevoke.teacherSeat.active, false, 'teacherSeat revoked');
  eq(entAfterRevoke.selfPaid.active, true, 'selfPaid preserved');
  deepEq(evaluateProEntitlements(entAfterRevoke).activeReasons, ['selfPaid'], 'pro stays active via selfPaid');

  const { handler, env, r2Store, publicAudioStore, fsStore, deletedAuthUids, getCounts, advanceTimeMs } = createMockEnvAndDeps();

  // Seed teacher A (seatLimit = 1), unrelated teacher B, students, shared_dictionary, and legacy 0020 (with FIX-222 mylist_chunks!)
  fsStore.set('users/teacher_a', { uid: 'teacher_a', role: 'teacher', displayName: 'Teacher A', teacherBilling: { seatLimit: 1 } });
  fsStore.set('users/teacher_b', { uid: 'teacher_b', role: 'teacher', displayName: 'Teacher B', teacherBilling: { seatLimit: 5 } });
  fsStore.set('users/student_1', { uid: 'student_1', role: 'student', teacherIds: [], entitlements: { selfPaid: { active: true } } });
  fsStore.set('users/student_2', { uid: 'student_2', role: 'student', teacherIds: [], entitlements: {} });
  fsStore.set('shared_dictionary/w_oshi', { w: '推し', r: 'おし', m: ['favorite', 'bias'], addedSource: 'teacher' });
  fsStore.set('shared_dictionary_blocklist/w_bad', { w: '禁止語テスト' });

  const sampleWebpB64 = bytesToBase64(makeValidWebp(40));
  fsStore.set('students/0020', {
    name: 'Colin',
    lang: 'en',
    mylist: ['w1', 'w2'],
    customCards: [{ id: 'c1', word: '推し' }],
    completedLessons: ['S1-1'],
    lessonReviews: [{ id: 'rev1', date: '2026-12-20', title: 'Test Lesson', boards: [`data:image/webp;base64,${sampleWebpB64}`] }],
    lessonDiaries: [{ id: 'd1', date: '2026-12-21', text: '日記テスト', photoDataUrl: `data:image/webp;base64,${sampleWebpB64}` }],
    lessonHomework: [{ id: 'hw1', date: '2026-12-21', title: 'Stage 6-1' }]
  });
  // FIX-222 split legacy chunks under students/0020/mylist_chunks/*
  fsStore.set('students/0020/mylist_chunks/cc_0', { customCards: [{ id: 'c2', word: '共働き' }, { id: 'c3', word: '割り勘' }] });
  fsStore.set('students/0020/mylist_chunks/cc_1', { customCards: [{ id: 'c4', word: '推し活' }] });

  // 1. Health & CORS checks
  const hOk = await callWorker(handler, env, '/api/health', { origin: 'https://tabitojapanese.com' });
  eq(hOk.status, 200, 'health 200');
  eq(hOk.headers.get('Access-Control-Allow-Origin'), 'https://tabitojapanese.com', 'cors allow domain');
  eq(hOk.headers.get('Referrer-Policy'), 'no-referrer', 'no-referrer header');
  const hEvil = await callWorker(handler, env, '/api/health', { origin: 'https://evil-scraper.example' });
  eq(hEvil.headers.get('Access-Control-Allow-Origin'), null, 'cors reject evil');

  // 2. Unauthenticated blocked
  const u401 = await callWorker(handler, env, '/api/usage/today');
  eq(u401.status, 401, 'unauth 401');

  // 3. One-time invite link (teacher_seat) + redeem + replay block + seat quota block (#1, #7)
  const invRes = await callWorker(handler, env, '/api/invites/create', {
    method: 'POST', token: 'tok-teacherA', contentType: 'application/json',
    body: JSON.stringify({ billingMode: 'teacher_seat', studentLabel: 'Student One', studentLang: 'zh_TW' })
  });
  eq(invRes.status, 201, 'invite create 201');
  const invJson = await invRes.json();
  ok(invJson.inviteUrl.startsWith('https://tabitojapanese.com/join?invite='), 'invite url format');

  const redRes = await callWorker(handler, env, '/api/invites/redeem', {
    method: 'POST', token: 'tok-student1', contentType: 'application/json',
    body: JSON.stringify({ token: invJson.token })
  });
  eq(redRes.status, 200, 'invite redeem 200');
  const redJson = await redRes.json();
  deepEq(redJson.teacherIds, ['teacher_a'], 'teacher linked');
  eq(redJson.entitlements.teacherSeat.active, true, 'teacher seat granted');
  eq(redJson.entitlements.selfPaid.active, true, 'selfPaid untouched on redeem');

  // Replay blocked (409)
  const replayRes = await callWorker(handler, env, '/api/invites/redeem', {
    method: 'POST', token: 'tok-student2', contentType: 'application/json',
    body: JSON.stringify({ token: invJson.token })
  });
  eq(replayRes.status, 409, 'invite replay blocked');

  // Seat quota (1/1 used) blocks 2nd teacher_seat (402), allows student_self (201)
  const overQuota = await callWorker(handler, env, '/api/invites/create', {
    method: 'POST', token: 'tok-teacherA', contentType: 'application/json',
    body: JSON.stringify({ billingMode: 'teacher_seat' })
  });
  eq(overQuota.status, 402, 'seat quota enforced');

  const selfPaidInv = await callWorker(handler, env, '/api/invites/create', {
    method: 'POST', token: 'tok-teacherA', contentType: 'application/json',
    body: JSON.stringify({ billingMode: 'student_self' })
  });
  eq(selfPaidInv.status, 201, 'student_self invite free for teacher');

  // Revoke teacher seat leaves student's selfPaid intact (#1)
  const revRes = await callWorker(handler, env, '/api/teacher/seat', {
    method: 'POST', token: 'tok-teacherA', contentType: 'application/json',
    body: JSON.stringify({ studentUid: 'student_1', action: 'revoke' })
  });
  eq(revRes.status, 200, 'seat revoke 200');
  const revJson = await revRes.json();
  eq(revJson.entitlements.teacherSeat.active, false, 'teacherSeat false');
  eq(revJson.entitlements.selfPaid.active, true, 'selfPaid still true');
  eq(revJson.proStatus.isPro, true, 'still Pro');

  // 4. Non-WebP & >500KB blocked (#4)
  const badMime = await callWorker(handler, env, '/api/media/upload?category=diaries&lessonDate=2026-12-28', {
    method: 'POST', token: 'tok-student1', body: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  });
  eq(badMime.status, 415, 'non-webp rejected 415');

  const tooBig = await callWorker(handler, env, '/api/media/upload?category=diaries&lessonDate=2026-12-28', {
    method: 'POST', token: 'tok-student1', body: makeValidWebp(520000)
  });
  eq(tooBig.status, 413, 'over-500KB rejected 413');

  // 5. Valid upload + signed GET + tampered block + daily limit 429 (#2, #4)
  const up1 = await callWorker(handler, env, '/api/media/upload?category=diaries&lessonDate=2026-12-28', {
    method: 'POST', token: 'tok-student1', body: makeValidWebp(120)
  });
  eq(up1.status, 201, 'upload 1 ok');
  const up1Json = await up1.json();
  ok(up1Json.key.startsWith('private/users/student_1/diaries/2026-12-28_'), 'private uid key prefix');
  eq(up1Json.dailyUploadsUsed, 1, 'usage counter 1');

  const signedUrlObj = new URL(up1Json.signedUrl);
  const signedPath = signedUrlObj.pathname + signedUrlObj.search;
  const imgOk = await callWorker(handler, env, signedPath);
  eq(imgOk.status, 200, 'signed GET 200');

  const tampered = await callWorker(handler, env, signedPath + 'tamper');
  eq(tampered.status, 403, 'tampered sig 403');

  const up2 = await callWorker(handler, env, '/api/media/upload?category=diaries&lessonDate=2026-12-28', {
    method: 'POST', token: 'tok-student1', body: makeValidWebp(120)
  });
  eq(up2.status, 201, 'upload 2 ok');
  const up3 = await callWorker(handler, env, '/api/media/upload?category=diaries&lessonDate=2026-12-28', {
    method: 'POST', token: 'tok-student1', body: makeValidWebp(120)
  });
  eq(up3.status, 429, 'daily limit 429');

  // 6. Multi-teacher strict isolation: Teacher B blocked (403); Teacher A allowed (#7, #6)
  const tbUpload = await callWorker(handler, env, '/api/media/upload?targetUid=student_1&category=boards&lessonDate=2026-12-28', {
    method: 'POST', token: 'tok-teacherB', body: makeValidWebp(100)
  });
  eq(tbUpload.status, 403, 'unrelated teacher upload 403');

  const tbSign = await callWorker(handler, env, '/api/media/sign', {
    method: 'POST', token: 'tok-teacherB', contentType: 'application/json',
    body: JSON.stringify({ keys: [up1Json.key] })
  });
  eq(tbSign.status, 200, 'sign returns empty for unauthorized');
  deepEq((await tbSign.json()).urls, {}, 'no signed urls for unrelated teacher');

  const tbDel = await callWorker(handler, env, '/api/media/delete', {
    method: 'DELETE', token: 'tok-teacherB', contentType: 'application/json',
    body: JSON.stringify({ keys: [up1Json.key] })
  });
  eq(tbDel.status, 403, 'unrelated teacher delete 403');
  eq(r2Store.has(up1Json.key), true, 'r2 object intact');

  const taUpload = await callWorker(handler, env, '/api/media/upload?targetUid=student_1&category=boards&lessonDate=2026-12-28', {
    method: 'POST', token: 'tok-teacherA', body: makeValidWebp(100)
  });
  eq(taUpload.status, 201, 'assigned teacher upload 201');
  const taBoardKey = (await taUpload.json()).key;

  const taDel = await callWorker(handler, env, '/api/media/delete', {
    method: 'DELETE', token: 'tok-teacherA', contentType: 'application/json',
    body: JSON.stringify({ keys: [taBoardKey] })
  });
  eq(taDel.status, 200, 'assigned teacher delete 200');
  eq(r2Store.has(taBoardKey), false, 'r2 object deleted on cleanup');

  // 7. Legacy student 1-tap migration + base64 -> R2 auto conversion + replay block
  const badMig = await callWorker(handler, env, '/api/migration/claim-legacy-student', {
    method: 'POST', token: 'tok-colin', contentType: 'application/json',
    body: JSON.stringify({ legacyStudentId: '0020', passcode: 'wrong' })
  });
  eq(badMig.status, 401, 'wrong legacy passcode 401');

  const okMig = await callWorker(handler, env, '/api/migration/claim-legacy-student', {
    method: 'POST', token: 'tok-colin', contentType: 'application/json',
    body: JSON.stringify({ legacyStudentId: '0020', passcode: 'pass0020', timezone: 'America/Los_Angeles' })
  });
  eq(okMig.status, 200, 'legacy migration 200');
  const migJson = await okMig.json();
  eq(migJson.migratedCounts.reviews, 1, 'migrated 1 review');
  eq(migJson.migratedCounts.diaries, 1, 'migrated 1 diary');
  eq(migJson.migratedCounts.homework, 1, 'migrated 1 homework');
  eq(migJson.migratedCounts.mediaMovedToR2, 2, 'moved 2 base64 images to private R2');
  eq(migJson.migratedCounts.customCards, 4, 'merged root + FIX-222 mylist_chunks (1+2+1=4 cards)');
  eq(migJson.migratedCounts.mylistChunks, 1, 'stored cleanly in chunk_000');
  const migChunk0 = fsStore.get('users/google_colin/mylist_chunks/chunk_000');
  eq(migChunk0.customCards.length, 4, 'all 4 customCards intact after chunk merge');
  const migRev = fsStore.get('users/google_colin/reviews/rev1');
  ok(migRev.boards[0].startsWith('private/users/google_colin/boards/'), 'board converted to R2 key');
  deepEq(migRev.unitIds, [], 'unitIds initialized');
  eq(migRev.teacherId, 'owner_uid', 'teacherId assigned');
  const legacyAfterMig = fsStore.get('students/0020');
  eq(legacyAfterMig && legacyAfterMig.tabitoUid, 'google_colin', 'tabitoUid linked back to students/{legacyId}');

  // S-rank security checks: block haku/admin legacy takeover & block SVG XSS migration
  const hakuTakeover = await callWorker(handler, env, '/api/migration/claim-legacy-student', {
    method: 'POST', token: 'tok-student2', contentType: 'application/json',
    body: JSON.stringify({ legacyStudentId: 'haku', passcode: 'ppooii0099' })
  });
  eq(hakuTakeover.status, 403, 'teacher legacyId haku takeover blocked 403');

  const svgBytes = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  const svgB64 = bytesToBase64(svgBytes);
  fsStore.set('students/0022', {
    name: 'Test22',
    lang: 'en',
    lessonReviews: [{ id: 'rev_svg', date: '2026-12-31', boards: [`data:image/svg+xml;base64,${svgB64}`] }]
  });
  const svgMig = await callWorker(handler, env, '/api/migration/claim-legacy-student', {
    method: 'POST', token: 'tok-student2', contentType: 'application/json',
    body: JSON.stringify({ legacyStudentId: '0022', passcode: '5599' })
  });
  eq(svgMig.status, 200, 'svg test migration 200');
  eq((await svgMig.json()).migratedCounts.mediaMovedToR2, 0, 'svg data url NOT uploaded to R2');

  const imgCsp = await callWorker(handler, env, signedPath);
  eq(imgCsp.status, 200, 'signed GET 200 with CSP');
  eq(imgCsp.headers.get('Content-Security-Policy'), "default-src 'none'; sandbox", 'media response enforces sandbox CSP');

  const dupMig = await callWorker(handler, env, '/api/migration/claim-legacy-student', {
    method: 'POST', token: 'tok-student2', contentType: 'application/json',
    body: JSON.stringify({ legacyStudentId: '0020', passcode: 'pass0020' })
  });
  eq(dupMig.status, 409, 'duplicate legacy claim 409');

  // 8. Signed URL expiration check
  advanceTimeMs(1000 * 1000);
  const expiredImg = await callWorker(handler, env, signedPath);
  eq(expiredImg.status, 403, 'expired sig 403');

  // 9. 1-button complete account deletion (App Store / GDPR #2)
  const delBad = await callWorker(handler, env, '/api/account/delete', {
    method: 'POST', token: 'tok-colin', contentType: 'application/json',
    body: JSON.stringify({ confirm: 'WRONG' })
  });
  eq(delBad.status, 400, 'delete requires confirmation');

  const delOk = await callWorker(handler, env, '/api/account/delete', {
    method: 'POST', token: 'tok-colin', contentType: 'application/json',
    body: JSON.stringify({ confirm: 'DELETE_MY_ACCOUNT' })
  });
  eq(delOk.status, 200, 'account delete 200');
  const delJson = await delOk.json();
  eq(delJson.deleted.r2Objects, 2, 'deleted 2 R2 objects');
  ok(delJson.deleted.firestoreDocs >= 5, 'deleted all firestore subcollection docs');
  eq(delJson.deleted.seatsReleased, 1, 'released teacher seat');
  eq(fsStore.has('users/google_colin'), false, 'root user deleted');
  eq(fsStore.has('users/google_colin/reviews/rev1'), false, 'subcollection review deleted');
  eq(fsStore.has('teachers/owner_uid/seats/google_colin'), false, 'seat doc deleted');
  ok(deletedAuthUids.includes('google_colin'), 'auth user deleted');

  // 10. Shared Dictionary R2 Static Cache (0 Firestore reads after warm-up) + Publish + Teacher Block (#14)
  const sd1 = await callWorker(handler, env, '/api/dict/shared');
  eq(sd1.status, 200, 'shared dict cold build 200');
  const sd1Json = await sd1.json();
  eq(sd1Json.entries.length, 1, 'cold build pulled 1 shared entry');
  eq(sd1Json.blocklist[0], '禁止語テスト', 'cold build pulled blocklist');
  const listBeforeHit = getCounts().firestoreListCalls;

  const sd2 = await callWorker(handler, env, '/api/dict/shared');
  eq(sd2.status, 200, 'shared dict R2 hit 200');
  eq(getCounts().firestoreListCalls, listBeforeHit, '0 Firestore reads on R2 hit');

  const pubOk = await callWorker(handler, env, '/api/dict/publish', {
    method: 'POST', token: 'tok-student1', contentType: 'application/json',
    body: JSON.stringify({ entry: { w: 'タイパ', r: 'たいぱ', m: ['time performance'] } })
  });
  eq(pubOk.status, 200, 'publish to R2 cache ok');
  eq((await pubOk.json()).totalEntries, 2, 'shared dict grew to 2');

  const stuBlk = await callWorker(handler, env, '/api/dict/block', {
    method: 'POST', token: 'tok-student1', contentType: 'application/json',
    body: JSON.stringify({ word: 'タイパ' })
  });
  eq(stuBlk.status, 403, 'student cannot block shared dict words');

  const tchBlk = await callWorker(handler, env, '/api/dict/block', {
    method: 'POST', token: 'tok-teacherA', contentType: 'application/json',
    body: JSON.stringify({ word: 'タイパ' })
  });
  eq(tchBlk.status, 200, 'teacher blocked word');
  eq((await tchBlk.json()).totalEntries, 1, 'blocked word removed from R2 cache');

  const pubBlocked = await callWorker(handler, env, '/api/dict/publish', {
    method: 'POST', token: 'tok-student1', contentType: 'application/json',
    body: JSON.stringify({ entry: { w: 'タイパ', r: 'たいぱ', m: ['time performance'] } })
  });
  eq(pubBlocked.status, 403, 're-publishing blocked word rejected');

  const pubNg = await callWorker(handler, env, '/api/dict/publish', {
    method: 'POST', token: 'tok-student1', contentType: 'application/json',
    body: JSON.stringify({ entry: { w: 'せっくす', r: 'せっくす', m: ['explicit'] } })
  });
  eq(pubNg.status, 403, 'server-side safety filter rejects offensive dict publish 403');

  const lkJunk = await callWorker(handler, env, '/api/dict/lookup?q=random_english_spam');
  eq(lkJunk.status, 400, 'non-Japanese junk query rejected 400 before R2/Jotoba');

  // 11. Jotoba Workers R2 Permanent Cache Relay (1 upstream call for 10,000 students!) (#14)
  const lk1 = await callWorker(handler, env, '/api/dict/lookup?q=' + encodeURIComponent('推し'));
  eq(lk1.status, 200, 'lookup MISS 200');
  eq(lk1.headers.get('X-Tabito-Dict-Cache'), 'MISS', 'first lookup MISS');
  eq(getCounts().jotobaFetchCalls, 1, '1 upstream Jotoba call');

  const lk2 = await callWorker(handler, env, '/api/dict/lookup?q=' + encodeURIComponent('推し'));
  eq(lk2.status, 200, 'lookup HIT 200');
  eq(lk2.headers.get('X-Tabito-Dict-Cache'), 'HIT', 'second lookup R2 HIT');
  eq(getCounts().jotobaFetchCalls, 1, 'still only 1 upstream Jotoba call');

  // 12. OWNER_TEACHER_UID auto-bootstrap (fresh Google sign-in with no role claim & no Firestore users/{uid} doc yet!)
  fsStore.delete('users/owner_uid');
  const ownerInv = await callWorker(handler, env, '/api/invites/create', {
    method: 'POST', token: 'tok-env-owner', contentType: 'application/json',
    body: JSON.stringify({ billingMode: 'teacher_seat', studentLabel: 'Beta Student', studentLang: 'en' })
  });
  eq(ownerInv.status, 201, 'env OWNER_TEACHER_UID auto-bootstraps to owner & creates invite 201');
  const ownerDocAfter = fsStore.get('users/owner_uid');
  eq(ownerDocAfter && ownerDocAfter.role, 'owner', 'owner doc persisted to Firestore with role=owner');

  // 13. Official Google Cloud Neural2 Auto-Cache (/api/tts & /api/tts/file/:hash.mp3) + Wallet Safety Stoppers (FIX-273)
  const healthResp = await callWorker(handler, env, '/api/health');
  eq(healthResp.status, 200, 'health 200');
  const healthJson = await healthResp.json();
  eq(healthJson.ttsAutoReady, true, 'health reports ttsAutoReady=true');
  eq(healthJson.audioBaseUrl, 'https://audio.tabitojapanese.com', 'health reports custom audio domain');

  // Foreign / missing origin rejected before any R2 or Google TTS call
  const ttsEvilOrigin = await callWorker(handler, env, '/api/tts', {
    method: 'POST', origin: 'https://evil.example.com', contentType: 'application/json',
    body: JSON.stringify({ text: 'こんにちは' })
  });
  eq(ttsEvilOrigin.status, 403, 'foreign origin rejected 403');
  const ttsNoOrigin = await callWorker(handler, env, '/api/tts', {
    method: 'POST', origin: '', contentType: 'application/json',
    body: JSON.stringify({ text: 'こんにちは' })
  });
  eq(ttsNoOrigin.status, 403, 'missing origin rejected 403');

  // Non-Japanese / overlength / blocked word rejected 400
  const ttsSpam = await callWorker(handler, env, '/api/tts', {
    method: 'POST', contentType: 'application/json',
    body: JSON.stringify({ text: 'Hello world spam' })
  });
  eq(ttsSpam.status, 400, 'non-Japanese rejected 400');
  const ttsTooLong = await callWorker(handler, env, '/api/tts', {
    method: 'POST', contentType: 'application/json',
    body: JSON.stringify({ text: 'あ'.repeat(210) })
  });
  eq(ttsTooLong.status, 400, 'over 200 chars rejected 400');
  eq(getCounts().googleTtsFetchCalls, 0, '0 Google TTS calls after rejected requests');

  // 1st play (MISS): synthesizes once via Official Neural2 & permanently caches MP3 in PUBLIC_AUDIO R2
  const sampleSentence = '今日は<ruby>新<rt>あたら</rt></ruby>しい復習ノートです。';
  const expectedClean = cleanJapaneseForTtsServer(sampleSentence);
  eq(expectedClean, '今日は新しい復習ノートです。', 'server ruby strip clean matches');
  const expectedHash = computeR2TtsHashServer(expectedClean);
  ok(/^[0-9a-f]{16}_[0-9a-f]+$/.test(expectedHash), 'valid FNV-1a hash format');

  const tts1 = await callWorker(handler, env, '/api/tts', {
    method: 'POST', contentType: 'application/json',
    body: JSON.stringify({ text: sampleSentence })
  });
  eq(tts1.status, 200, 'first tts synthesis 200');
  eq(tts1.headers.get('X-Tabito-TTS-Cache'), 'MISS', 'first synthesis MISS');
  const tts1Json = await tts1.json();
  eq(tts1Json.ok, true, 'tts1 ok');
  eq(tts1Json.cached, false, 'tts1 cached=false');
  eq(tts1Json.hash, expectedHash, 'tts1 hash exact match');
  eq(tts1Json.audioUrl, `https://audio.tabitojapanese.com/tts/${expectedHash}.mp3`, 'tts1 custom domain audioUrl');
  eq(tts1Json.fallbackUrl, `https://pub-95dd142a51f242c2916c8214162da494.r2.dev/tts/${expectedHash}.mp3`, 'tts1 fallbackUrl');
  eq(getCounts().googleTtsFetchCalls, 1, '1 Google Cloud Neural2 call');
  ok(publicAudioStore.has(`tts/${expectedHash}.mp3`), 'MP3 saved in PUBLIC_AUDIO R2 bucket');

  // 2nd play (HIT): returns instantly from R2 with 0 Google TTS API calls ($0 forever!)
  const tts2 = await callWorker(handler, env, '/api/tts', {
    method: 'POST', contentType: 'application/json',
    body: JSON.stringify({ text: '今日は新しい復習ノートです。' })
  });
  eq(tts2.status, 200, 'second tts HIT 200');
  eq(tts2.headers.get('X-Tabito-TTS-Cache'), 'HIT', 'second play HIT');
  const tts2Json = await tts2.json();
  eq(tts2Json.cached, true, 'tts2 cached=true');
  eq(getCounts().googleTtsFetchCalls, 1, 'still only 1 Google Cloud TTS call on 2nd play');

  // Read-only /api/tts/file/:hash.mp3 fallback endpoint
  const mp3FileResp = await callWorker(handler, env, `/api/tts/file/${expectedHash}.mp3`);
  eq(mp3FileResp.status, 200, 'tts proxy file 200');
  eq(mp3FileResp.headers.get('Content-Type'), 'audio/mpeg', 'audio/mpeg content type');
  ok((mp3FileResp.headers.get('Cache-Control') || '').includes('immutable'), 'immutable cache control');
  const badMp3File = await callWorker(handler, env, '/api/tts/file/..%2Fsecret.mp3');
  eq(badMp3File.status, 400, 'path traversal blocked 400');

  // Daily per-IP cap stopper (TTS_DAILY_GEN_LIMIT_IP=5 in test env; 1 already used -> 4 more succeed, 6th returns 429)
  for (let i = 2; i <= 5; i++) {
    const r = await callWorker(handler, env, '/api/tts', {
      method: 'POST', contentType: 'application/json',
      body: JSON.stringify({ text: `テスト文その${i}です。` })
    });
    eq(r.status, 200, `daily quota slot ${i} succeeds`);
  }
  const ttsDailyCap = await callWorker(handler, env, '/api/tts', {
    method: 'POST', contentType: 'application/json',
    body: JSON.stringify({ text: '上限超過の新しい文です。' })
  });
  eq(ttsDailyCap.status, 429, 'per-IP daily cap returns 429');
  eq((await ttsDailyCap.json()).error, 'tts_daily_limit_reached', 'daily cap error code');
  eq(getCounts().googleTtsFetchCalls, 5, '0 Google calls after daily cap');

  // Already-cached sentence STILL returns 200 HIT even after daily cap reached!
  const ttsCachedAfterCap = await callWorker(handler, env, '/api/tts', {
    method: 'POST', contentType: 'application/json',
    body: JSON.stringify({ text: '今日は新しい復習ノートです。' })
  });
  eq(ttsCachedAfterCap.status, 200, 'cached sentence still 200 HIT after daily cap');

  // Global monthly hard character cap stopper (800,000 char cap -> guaranteed $0 bill)
  const capEnv = { ...env, TTS_MONTHLY_CHAR_CAP: '10000' };
  await env.PRIVATE_MEDIA.put('_system/tts_quota/month_2026-12.json', new TextEncoder().encode(JSON.stringify({ month: '2026-12', chars: 9998, count: 400 })));
  const ttsMonthlyCap = await callWorker(handler, capEnv, '/api/tts', {
    method: 'POST', cfIp: '198.51.100.77', contentType: 'application/json',
    body: JSON.stringify({ text: '月間上限テストの文です。' })
  });
  eq(ttsMonthlyCap.status, 429, 'monthly char cap returns 429');
  eq((await ttsMonthlyCap.json()).error, 'tts_monthly_cap_reached', 'monthly cap error code');
  eq(getCounts().googleTtsFetchCalls, 5, '0 Google calls after monthly hard cap');

  return { ok: true, scenariosPassed: 13, totalScenariosPassed: 16, ownerAutoBootstrapPassed: true, ttsAutoCachePassed: true };
}

if (typeof process !== 'undefined' && process.versions && process.versions.node) {
  runTabitoV2WorkerTests()
    .then((r) => console.log('ALL_TABITO_V2_WORKER_TESTS_PASSED', r))
    .catch((err) => { console.error('WORKER_TEST_FAILED:', err); process.exit(1); });
}
