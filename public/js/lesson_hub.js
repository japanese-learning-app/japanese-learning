/**
 * Japanese Learning App — Lesson Review, Pen-Tablet Whiteboard, Homework & Hybrid Mylist Hub
 * 生徒マイページ（4カテゴリ：進捗・マイリスト・授業の復習[タブ切替式]・宿題[問題＆写真/文字日記]）
 * ＆ 先生スタジオ（ペンタブ筆圧対応黒板・TSV一括復習作成・生徒別自動マイリストON/OFF・赤ペン日記添削）
 */
(function () {
  'use strict';

  const STORAGE_REVIEWS_PREFIX = 'haku_lesson_reviews_';
  const STORAGE_HOMEWORK_PREFIX = 'haku_student_homework_';
  const STORAGE_DIARIES_PREFIX = 'haku_student_diaries_';
  const STORAGE_AUTO_MYLIST_PREFIX = 'haku_auto_class_mylist_';
  const CLASS_FOLDER_ID = 'folder_class_words';
  const CLASS_FOLDER_NAME = '授業で習った言葉';

  // ---- Sample Whiteboard Demo Slide (SVG Data URL) ----
  function createDemoBoardDataUrl(slideNum) {
    if (slideNum === 1) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
        <rect width="960" height="540" fill="#FFFDF9"/>
        <g stroke="#E2E8F0" stroke-width="1">
          <line x1="0" y1="90" x2="960" y2="90"/><line x1="0" y1="165" x2="960" y2="165"/>
          <line x1="0" y1="240" x2="960" y2="240"/><line x1="0" y1="315" x2="960" y2="315"/>
          <line x1="0" y1="390" x2="960" y2="390"/><line x1="0" y1="465" x2="960" y2="465"/>
        </g>
        <text x="45" y="62" font-family="sans-serif" font-size="26" font-weight="bold" fill="#1E5989">📌 11/29 板書サンプル①：「一緒に住む」3つの使い分け</text>
        <rect x="42" y="108" width="275" height="190" rx="16" fill="#EFF6FF" stroke="#3B82F6" stroke-width="2.5"/>
        <text x="58" y="148" font-family="sans-serif" font-size="23" font-weight="bold" fill="#1D4ED8">① 同居（どうきょ）</text>
        <text x="58" y="192" font-family="sans-serif" font-size="17" fill="#334155">・家族 / 親 / 友達と住む</text>
        <text x="58" y="228" font-family="sans-serif" font-size="16" fill="#64748B">例：両親と同居している</text>

        <rect x="342" y="108" width="275" height="190" rx="16" fill="#FDF2F8" stroke="#EC4899" stroke-width="2.5"/>
        <text x="358" y="148" font-family="sans-serif" font-size="23" font-weight="bold" fill="#BE185D">② 同棲（どうせい）</text>
        <text x="358" y="192" font-family="sans-serif" font-size="17" fill="#334155">・恋人（未婚カップル）専用</text>
        <text x="358" y="228" font-family="sans-serif" font-size="16" fill="#64748B">例：彼氏と2年同棲している</text>

        <rect x="642" y="108" width="275" height="190" rx="16" fill="#FFFBEB" stroke="#F59E0B" stroke-width="2.5"/>
        <text x="658" y="148" font-family="sans-serif" font-size="22" font-weight="bold" fill="#B45309">③ 居候（いそうろう）</text>
        <text x="658" y="192" font-family="sans-serif" font-size="17" fill="#334155">・家賃を払わず人の家に住む</text>
        <text x="658" y="228" font-family="sans-serif" font-size="16" fill="#64748B">例：友達の家に居候する</text>

        <rect x="42" y="332" width="875" height="155" rx="16" fill="#FEF2F2" stroke="#EF4444" stroke-width="2" stroke-dasharray="8 5"/>
        <text x="68" y="378" font-family="sans-serif" font-size="23" font-weight="bold" fill="#DC2626">❌ 私は看護師の仕事があります。（＝今日やる作業がある？）</text>
        <text x="68" y="428" font-family="sans-serif" font-size="25" font-weight="bold" fill="#059669">⭕ 私は看護師をしています。 ／ 看護師として働いています。</text>
        <text x="68" y="466" font-family="sans-serif" font-size="18" fill="#475569">💡 職業（身分）を伝えるときは「〜をしています」を使うと100%自然！</text>
      </svg>`;
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    const svg2 = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
      <rect width="960" height="540" fill="#FFFDF9"/>
      <text x="45" y="65" font-family="sans-serif" font-size="26" font-weight="bold" fill="#1E5989">📌 11/29 板書サンプル②：「それから」vs「だから・そこで」</text>
      <text x="50" y="145" font-family="sans-serif" font-size="21" fill="#334155">・それから ＝ 順番（①をした。それから②をした ＝ And then）</text>
      <text x="50" y="205" font-family="sans-serif" font-size="20" font-weight="bold" fill="#059669">・だから / そこで ＝ 理由・対策（時間がない。だから制限した ＝ So / Therefore）</text>
      <rect x="55" y="255" width="850" height="190" rx="14" fill="#F0FDF4" stroke="#10B981" stroke-width="2"/>
      <text x="76" y="310" font-family="sans-serif" font-size="21" fill="#0F172A">⭕ 休憩時間はぜんぜん足りません。</text>
      <text x="76" y="358" font-family="sans-serif" font-size="21" font-weight="bold" fill="#047857">　 【だから／そこで】、デジタルデトックスをすることにしました！</text>
      <text x="80" y="410" font-family="sans-serif" font-size="18" fill="#64748B">✨ 明日ペンタブが届いたら「先生スタジオ」の黒板で自由に手書き追加できます！</text>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg2);
  }

  function getDefaultSampleReviews() {
    return [
      {
        id: 'rev_sample_20261129',
        date: '2026-11-29',
        title: '日常・住まいの表現 ＆ 職業・接続詞の自然な言い方',
        teacherComment: '「一緒に住む」のニュアンスの違いがとてもよく整理できました！日記も「です・ます」を揃えるとぐっと自然な大人の日本語になりますよ。',
        tags: ['髪がボサボサ', '割り勘', '同居・同棲・居候', '看護師をしています'],
        vocab: [
          {
            word: '髪がボサボサ',
            reading: 'かみがぼさぼさ',
            native: '頭髮亂糟糟 / 雀巢噉',
            en: 'messy hair, unkempt hair',
            exampleJa: '<ruby>朝<rt>あさ</rt></ruby><ruby>起<rt>お</rt></ruby>きたばかりなので、<ruby>髪<rt>かみ</rt></ruby>がボサボサです。',
            exampleTrans: '啱啱起身，所以個頭亂糟糟噉。(I just woke up, so my hair is messy.)',
            nuance: '擬態語「ボサボサ」は、髪の毛が整っておらず乱れたり広がったりしている様子を表します。寝起きや強風のあとによく使います。'
          },
          {
            word: '割り勘',
            reading: 'わりかん',
            native: 'AA制 / 平分帳單',
            en: 'splitting the bill, going Dutch',
            exampleJa: '<ruby>今日<rt>きょう</rt></ruby>の<ruby>飲み会<rt>のみかい</rt></ruby>は<ruby>割り勘<rt>わりかん</rt></ruby>にしよう。',
            exampleTrans: '今日飲嘢我哋AA制啦。(Let\'s split the bill for today\'s gathering.)',
            nuance: '【関連表現】おごる（ごちそうする ＝ to treat someone）⇔ 割り勘にする（全員で均等に払う）。'
          },
          {
            word: '同居',
            reading: 'どうきょ',
            native: '同住（多指家人・親屬）',
            en: 'living together, cohabitation (family/roommates)',
            exampleJa: '<ruby>結婚<rt>けっこん</rt></ruby>してから、<ruby>夫<rt>おっと</rt></ruby>の<ruby>両親<rt>りょうしん</rt></ruby>と<ruby>同居<rt>どうきょ</rt></ruby>しています。',
            exampleTrans: '結婚之後，同老公嘅父母一齊住。(After getting married, I live together with my husband\'s parents.)',
            nuance: '【🆚使い分け】「同居」＝家族・親・友人などと同じ家に住むこと。「同棲」＝未婚の恋人同士が一緒に住むこと。「居候」＝家賃を入れずに他人の家に置いてもらうこと。'
          },
          {
            word: '同棲',
            reading: 'どうせい',
            native: '同居（專指情侶一齊住）',
            en: 'cohabitation (unmarried romantic couple)',
            exampleJa: '<ruby>結婚<rt>けっこん</rt></ruby>する<ruby>前<rt>まえ</rt></ruby>に、<ruby>一年間<rt>いちねんかん</rt></ruby><ruby>同棲<rt>どうせい</rt></ruby>していました。',
            exampleTrans: '結婚之前，我哋同居咗一年。(We lived together for a year before getting married.)',
            nuance: '恋人・カップル専用の言葉です。友達や親と住むときに「同棲」と言うと恋愛関係に聞こえるので注意！'
          },
          {
            word: '居候',
            reading: 'いそうろう',
            native: '寄居者 / 黐住人哋住（唔交租）',
            en: 'freeloader, non-paying houseguest',
            exampleJa: '<ruby>仕事<rt>しごと</rt></ruby>が<ruby>見<rt>み</rt></ruby>つかるまで、<ruby>兄<rt>あに</rt></ruby>の<ruby>家<rt>いえ</rt></ruby>に<ruby>居候<rt>いそうろう</rt></ruby>しています。',
            exampleTrans: '搵到工之前，暫時黐住阿哥屋企住。(Until I find a job, I\'m staying at my older brother\'s place rent-free.)',
            nuance: 'お金（家賃）を払わずに友達や親戚の家に住まわせてもらうニュアンスです。'
          },
          {
            word: '待受',
            reading: 'まちうけ',
            native: '手機待機 / 鎖屏畫面',
            en: 'lock screen, phone wallpaper',
            exampleJa: 'スマホの<ruby>待受<rt>まちうけ</rt></ruby>を<ruby>愛犬<rt>あいけん</rt></ruby>の<ruby>写真<rt>しゃしん</rt></ruby>に<ruby>変<rt>か</rt></ruby>えました。',
            exampleTrans: '將手機鎖屏畫面換咗做愛犬嘅相。(I changed my phone\'s lock screen to a photo of my dog.)',
            nuance: '【🆚使い分け】「壁紙（かべがみ）」は部屋の壁にもPC・スマホ背景にも使いますが、「待受（待受画面）」はスマホのロック画面・ホーム画面専用です。'
          }
        ],
        grammar: [
          {
            wrong: '私は看護師の仕事があります。シフト制で働きます。',
            correct: '私は看護師をしています。（／看護師として働いています。）シフト制で働いています。',
            whyJa: '「〜の仕事があります」と言うと、「今日やらなければいけない作業（タスク）が残っている」という意味に聞こえてしまいます。自分の職業・身分を伝えるときは「［職業］をしています」または「［職業］として働いています」、普段の勤務スタイルも状態を表す「〜ています（働いています）」を使うのが自然です。',
            whySub: 'Saying "〜の仕事があります" sounds like "I have a nursing task to do right now." To state your occupation, use "看護師をしています" or "看護師として働いています", and use "働いています" for ongoing habitual work.'
          },
          {
            wrong: 'いつの間にか、時間が過ぎていた。休憩時間は全然足りません。それから、デジタルデトックスをするつもりです。',
            correct: 'いつの間にか、時間が過ぎていました。休憩時間は全然足りません。だから（／そこで）、デジタルデトックスをすることにしました。',
            whyJa: 'ポイントは2つです！①日記全体を「です・ます調」で書いているときは、途中の「過ぎていた（普通形）」も「過ぎていました」に揃えると文章がとても綺麗になります。②「それから」は時間の順番（Aをした。その次にBをした）を表す言葉なので、理由・結果をつなぐときは「だから」や「そこで（対策として〜した）」を使います。',
            whySub: '1) Keep polite form (です/ます) consistent throughout the diary ("過ぎていました"). 2) "それから" means "and then (sequence)", not "therefore/so (reason)". Use "だから" or "そこで" to introduce a decision based on a problem!'
          }
        ],
        boards: [
          createDemoBoardDataUrl(1),
          createDemoBoardDataUrl(2)
        ],
        isSample: true
      }
    ];
  }

  function getDefaultSampleHomework() {
    return [
      {
        id: 'hw_sample_quiz_1129',
        date: '2026-11-29',
        title: '🎯 11/29 授業の3分復習ミニクイズ（単語＆なぜダメ文法）',
        type: 'mini_quiz',
        completed: false,
        score: null,
        completedAt: null,
        questions: [
          {
            q: '「結婚していない恋人（カップル）が一緒に住むこと」を日本語で何と言いますか？',
            choices: ['同居（どうきょ）', '同棲（どうせい）', '居候（いそうろう）', '割り勘（わりかん）'],
            answer: 1,
            explain: '未婚の恋人同士が一緒に住むことは「同棲（どうせい）」と言います（家族や友達なら「同居」）。'
          },
          {
            q: '自己紹介で自分の職業（看護師）を自然に伝えるとき、どれが一番正しいですか？',
            choices: ['私は看護師の仕事があります。', '私は看護師をしています。', '私は看護師の用事があります。', '私は看護師になりますでした。'],
            answer: 1,
            explain: '職業を言うときは「〜をしています」または「〜として働いています」を使います。'
          },
          {
            q: '「休憩時間が足りません。（　　）、スマホの使用時間を制限することにしました。」（　）に入る自然な言葉は？',
            choices: ['それから', 'だから（／そこで）', 'ところで', 'または'],
            answer: 1,
            explain: '理由から対策・結果につなぐときは「だから」や「そこで」を使います（「それから」は順番を表します）。'
          },
          {
            q: '「みんなで食事代を均等に分けて払うこと」を何と言いますか？',
            choices: ['居候', '待受', '割り勘', '習い事'],
            answer: 2,
            explain: '食事代を均等に分けることは「割り勘（わりかん）」と言います。'
          }
        ]
      },
      {
        id: 'hw_sample_diary_prompt',
        date: '2026-11-29',
        title: '📖 今週の日記宿題：「最近楽しみにしていること」または自由テーマ',
        type: 'diary_task',
        completed: false,
        score: null,
        completedAt: null,
        note: '手書きノートの写真📷でも、タイピング⌨️でもどちらでも提出OKです！「です・ます」を揃えて3〜5文書いてみましょう。'
      }
    ];
  }

  function getDefaultSampleDiaries() {
    return [
      {
        id: 'diary_sample_1',
        date: '2026-11-28',
        mode: 'text',
        studentText: '今日は車の筆記試験が終わりました。試験に合格しました！でも実技試験の勉強はまだ始めていません。少し緊張しています。',
        photoDataUrl: '',
        status: 'reviewed',
        teacherCorrectedText: '今日は車の筆記試験が終わって、無事合格しました！実技試験の勉強はまだ始めていないので、少し緊張しています。',
        teacherComment: '筆記試験合格おめでとうございます！「終わりました。合格しました！」を「終わって、合格しました」とつなぐとさらに自然な大人の日本語になりますよ',
        teacherAnnotatedDataUrl: '',
        stamp: 'たいへんよくできました'
      }
    ];
  }

  // ---- Current Student, Visibility Guard & Role Helpers ----
  const STORAGE_HUB_VISIBLE_PREFIX = 'haku_lesson_hub_visible_';
  const STORAGE_HUB_HIDDEN_V2_PREFIX = 'haku_lesson_hub_hidden_v2_';
  const STORAGE_DELETED_REVIEWS_PREFIX = 'haku_deleted_lesson_reviews_';
  let previewRoleOverride = null; // null | 'teacher' | 'student'
  let teacherSelectedStudentId = null;
  const cloudPulledStudents = new Set();

  function isE2ETestMode() {
    if (typeof window === 'undefined' || !window.location) return false;
    const h = String(window.location.hostname || '').toLowerCase();
    const isLocalHost = (h === '127.0.0.1' || h === 'localhost' || window.location.protocol === 'file:');
    return isLocalHost && String(window.location.search || '').indexOf('__e2e_test=1') >= 0;
  }

  function isCloudMockAllowed() {
    return !isE2ETestMode() || !!(typeof window !== 'undefined' && window.__HAKU_ALLOW_MOCK_CLOUD_PUSH__);
  }

  function getActiveUser() {
    if (window.AppAuth && typeof window.AppAuth.getCurrentUser === 'function') {
      return window.AppAuth.getCurrentUser();
    }
    return null;
  }

  function isRealTeacher() {
    return !!(window.AppAuth && typeof window.AppAuth.isTeacher === 'function' && window.AppAuth.isTeacher());
  }

  function isStudentAfterDraftPreview() {
    return !!(window.AppAuth && typeof window.AppAuth.isStudentAfterDraftPreview === 'function' && window.AppAuth.isStudentAfterDraftPreview());
  }

  function isSampleEntryId(id) {
    return id === 'rev_sample_20261129' || id === 'hw_sample_quiz_1129' || id === 'hw_sample_diary_prompt' || id === 'diary_sample_1';
  }

  function isStudentHubVisible(studentId) {
    if (!studentId || studentId === 'guest') return false;
    return localStorage.getItem(STORAGE_HUB_HIDDEN_V2_PREFIX + studentId) !== 'true';
  }

  function setStudentHubVisible(studentId, visible) {
    if (!studentId || studentId === 'guest') return;
    localStorage.setItem(STORAGE_HUB_HIDDEN_V2_PREFIX + studentId, visible ? 'false' : 'true');
    localStorage.setItem(STORAGE_HUB_VISIBLE_PREFIX + studentId, visible ? 'true' : 'false');
    pushLessonHubCloud(studentId);
  }

  function isLessonHubAllowedForCurrentViewer() {
    if (isRealTeacher() || isStudentAfterDraftPreview() || isE2ETestMode()) return true;
    const u = getActiveUser();
    if (u && u.id && u.id !== 'haku' && u.id !== 'admin' && u.id !== 'guest') {
      return isStudentHubVisible(u.id);
    }
    return false;
  }

  function isTeacherModeActive() {
    if (!isRealTeacher() && !isE2ETestMode()) return false;
    if (previewRoleOverride === 'teacher') return true;
    if (previewRoleOverride === 'student') return false;
    return false;
  }

  const TEST_DEMO_STUDENT_ID = '0022';

  function safeHubGet(key) {
    try {
      if (window.UserProgress && typeof window.UserProgress.safeLocalGet === 'function') {
        return window.UserProgress.safeLocalGet(key);
      }
      const v = localStorage.getItem(key);
      if (v !== null) return v;
      if (window.TabitoStorage && typeof window.TabitoStorage.getItemSync === 'function') {
        return window.TabitoStorage.getItemSync(key);
      }
    } catch (e) {}
    return null;
  }

  function safeHubSet(key, value, studentId) {
    const str = (typeof value === 'string') ? value : JSON.stringify(value);
    if (window.UserProgress && typeof window.UserProgress.safeLocalSet === 'function') {
      return window.UserProgress.safeLocalSet(key, str, studentId);
    }
    try {
      if (window.TabitoStorage && typeof window.TabitoStorage.setItem === 'function') {
        window.TabitoStorage.setItem(key, str, { mirrorLocalStorage: false, activeStudentId: studentId }).catch(() => {});
      }
      localStorage.setItem(key, str);
      return { ok: true, mirroredToLocalStorage: true };
    } catch (err) {
      if (window.TabitoStorage && typeof window.TabitoStorage.evictRedundantLocalStorage === 'function') {
        window.TabitoStorage.evictRedundantLocalStorage(studentId);
      }
      try {
        localStorage.setItem(key, str);
        return { ok: true, mirroredToLocalStorage: true };
      } catch (err2) {
        try { localStorage.removeItem(key); } catch (_) {}
        return { ok: true, mirroredToLocalStorage: false, storedInIdb: true };
      }
    }
  }

  // ---- Tabito v2 Private R2 Media Helpers (Checklist #2, #4, #6, #9) ----
  const R2_TRANSPARENT_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

  function isPrivateR2Key(val) {
    return typeof val === 'string' && val.startsWith('private/users/');
  }

  function sanitizeSafeMediaUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^data:image\/(?:webp|png|jpeg|jpg|gif);base64,/i.test(s)) return s;
    if (/^https?:\/\//i.test(s)) return s;
    if (/^(?:\.?\.?\/)?[A-Za-z0-9_.\-\/]+(?:\?[A-Za-z0-9_=&%.\-]+)?$/.test(s)) return s;
    return '';
  }

  function buildMediaImgAttrs(src) {
    if (isPrivateR2Key(src)) {
      return `src="${R2_TRANSPARENT_PIXEL}" data-r2-media-key="${escapeHtml(src)}" style="opacity:0.45;transition:opacity 0.18s ease;"`;
    }
    const safe = sanitizeSafeMediaUrl(src);
    return `src="${escapeHtml(safe || R2_TRANSPARENT_PIXEL)}"`;
  }

  function buildMediaHrefAttrs(src) {
    if (isPrivateR2Key(src)) {
      return `href="#" data-r2-media-key="${escapeHtml(src)}"`;
    }
    const safe = sanitizeSafeMediaUrl(src);
    return `href="${escapeHtml(safe || '#')}"`;
  }

  function hydrateRenderedPrivateMedia(containerEl) {
    if (!containerEl || !window.TabitoPlatformV2 || typeof window.TabitoPlatformV2.hydratePrivateMediaElements !== 'function') {
      return Promise.resolve(0);
    }
    if (!containerEl.querySelector('[data-r2-media-key]')) return Promise.resolve(0);
    return window.TabitoPlatformV2.hydratePrivateMediaElements(containerEl).catch(() => 0);
  }

  function getLocalIsoDate(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function resolveR2TargetUidForStudent(studentId) {
    try {
      const v2 = window.TabitoPlatformV2;
      const realUser = (v2 && typeof v2.getRealSignedInUser === 'function') ? v2.getRealSignedInUser() : null;
      if (!realUser || !realUser.uid) return '';
      // 生徒本人がGoogle/Emailログインしている場合のみ自分自身のUIDへ保存可能
      if (!isRealTeacher()) return String(realUser.uid);
      // 先生ログイン中は、対象生徒レコードに明示的な tabitoUid（または互換 firebaseUid）が紐付いている場合のみその生徒のUIDへ保存
      // （未紐付けの従来4桁ID生徒に対して先生自身のUID配下へ誤保存し、将来生徒から読めなくなる事故を防止）
      if (studentId && window.AppAuth && typeof window.AppAuth.getStudents === 'function') {
        const st = window.AppAuth.getStudents().find(s => s && String(s.id) === String(studentId));
        const linkedUid = st && (st.tabitoUid || st.firebaseUid);
        if (linkedUid && String(linkedUid).trim()) {
          return String(linkedUid).trim();
        }
      }
    } catch (e) {}
    return '';
  }

  async function upgradeMediaSrcToPrivateR2(src, opts) {
    if (!src || isPrivateR2Key(src)) return { ok: true, value: src, upgraded: false };
    if (!window.TabitoPlatformV2 || typeof window.TabitoPlatformV2.uploadDataUrlOrBlobToPrivateR2 !== 'function') {
      return { ok: false, value: src, upgraded: false };
    }
    const o = (opts && typeof opts === 'object') ? { ...opts } : {};
    if (o.studentId && !o.targetUid && !window.__TABITO_FORCE_R2_MEDIA__) {
      const resolvedUid = resolveR2TargetUidForStudent(o.studentId);
      if (!resolvedUid) {
        return { ok: false, skippedUnlinkedLegacy: true, value: src, upgraded: false };
      }
      o.targetUid = resolvedUid;
    }
    const res = await window.TabitoPlatformV2.uploadDataUrlOrBlobToPrivateR2(src, o);
    if (res && res.ok && res.key) {
      return { ok: true, value: res.key, signedUrl: res.signedUrl || '', upgraded: true };
    }
    return { ok: false, value: src, upgraded: false };
  }

  function cleanupDeletedPrivateMediaKeys(keys) {
    const r2Keys = (Array.isArray(keys) ? keys : []).filter(isPrivateR2Key);
    if (!r2Keys.length) return Promise.resolve({ ok: true, deleted: [] });
    if (!window.TabitoPlatformV2 || typeof window.TabitoPlatformV2.deletePrivateMedia !== 'function') {
      return Promise.resolve({ ok: false, deleted: [] });
    }
    return window.TabitoPlatformV2.deletePrivateMedia(r2Keys).catch(() => ({ ok: false, deleted: [] }));
  }

  function purgeAccidentalSampleFromRealStudents() {
    // Ensure all real students (except E2E demo account 0022) never keep sample demo entries in localStorage
    const idSet = new Set(['0001', '0002', '0003', '0004', '0005', '0006', '0007', '0008', '0009', '0010', '0011', '0012', '0013', '0014', '0015', '0016', '0017', '0018', '0019', '0020', '0021', '0023', '0024', '0025', '0026', '0027', '0028', '0029', '0030', '0031', '0032', '0033', '0034']);
    try {
      getAllSelectableStudents().forEach(s => {
        if (s && s.id && s.id !== TEST_DEMO_STUDENT_ID) idSet.add(String(s.id));
      });
    } catch (e) {}
    const realIds = Array.from(idSet);
    for (const sid of realIds) {
      try {
        const revRaw = safeHubGet(STORAGE_REVIEWS_PREFIX + sid);
        if (revRaw && revRaw.indexOf('rev_sample_20261129') >= 0) {
          const filtered = JSON.parse(revRaw).filter(r => r && r.id !== 'rev_sample_20261129' && !r.isSample);
          safeHubSet(STORAGE_REVIEWS_PREFIX + sid, JSON.stringify(filtered), sid);
        }
        const hwRaw = safeHubGet(STORAGE_HOMEWORK_PREFIX + sid);
        if (hwRaw && (hwRaw.indexOf('hw_sample_quiz_1129') >= 0 || hwRaw.indexOf('hw_sample_diary_prompt') >= 0)) {
          const filteredHw = JSON.parse(hwRaw).filter(h => h && h.id !== 'hw_sample_quiz_1129' && h.id !== 'hw_sample_diary_prompt');
          safeHubSet(STORAGE_HOMEWORK_PREFIX + sid, JSON.stringify(filteredHw), sid);
        }
        const dyRaw = safeHubGet(STORAGE_DIARIES_PREFIX + sid);
        if (dyRaw && dyRaw.indexOf('diary_sample_1') >= 0) {
          const filteredDy = JSON.parse(dyRaw).filter(d => d && d.id !== 'diary_sample_1');
          safeHubSet(STORAGE_DIARIES_PREFIX + sid, JSON.stringify(filteredDy), sid);
        }
      } catch (e) {}
    }
  }

  function getAllSelectableStudents() {
    if (window.AppAuth && typeof window.AppAuth.getStudents === 'function') {
      return window.AppAuth.getStudents().filter(s => s.id !== 'haku' && s.id !== 'admin');
    }
    return [{ id: TEST_DEMO_STUDENT_ID, name: '生徒22', lang: 'ja' }];
  }

  function getStudentProfile(studentId) {
    const found = getAllSelectableStudents().find(s => s.id === studentId);
    if (found) return found;
    return { id: studentId || TEST_DEMO_STUDENT_ID, name: `生徒 ${studentId || ''}`.trim(), lang: 'en' };
  }

  function getLangLabel(langCode) {
    const map = {
      en: '英語訳 (English)',
      ko: '韓国語訳 (한국어)',
      zh_TW: '台湾華語訳 (繁體中文)',
      zh_CN: '中国語訳 (简体中文)',
      zh_HK: '広東語訳 (香港粵語)',
      fr: 'フランス語訳 (Français)',
      ja: '意味・補足'
    };
    return map[langCode] || '母国語訳';
  }

  function getShortLangName(langCode) {
    const map = {
      en: '英語',
      zh_HK: '広東語',
      zh_TW: '台湾華語',
      ko: '韓国語',
      zh_CN: '中国語（簡体）',
      fr: 'フランス語',
      ja: '日本語'
    };
    return map[langCode] || '英語';
  }

  let _isSwitchingHubStudent = false;

  function getTargetStudentId() {
    const u = getActiveUser();
    // Privacy guard (FIX-254): Non-teacher users are strictly locked to their own student ID
    if (!isRealTeacher() && !isE2ETestMode()) {
      if (u && u.id && u.id !== 'haku' && u.id !== 'admin' && u.id !== 'guest') {
        return u.id;
      }
      return '';
    }
    // Teacher (or E2E) may target the selected student
    if (u && u.id && u.id !== 'haku' && u.id !== 'admin') {
      if (!teacherSelectedStudentId || teacherSelectedStudentId === u.id) {
        return u.id;
      }
    }
    if (teacherSelectedStudentId) {
      return teacherSelectedStudentId;
    }
    return TEST_DEMO_STUDENT_ID; // 0022 (先生のテスト用アカウント)
  }

  function extractReviewSortTimestamp(rev) {
    if (!rev || typeof rev !== 'object') return 0;
    const upd = Number(rev.updatedAt || rev.createdAt || 0);
    if (Number.isFinite(upd) && upd > 0) return upd;
    const m = String(rev.id || '').match(/(\d{10,13})/);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n)) return n;
    }
    return 0;
  }

  function sortReviewsLatestFirst(list) {
    const arr = Array.isArray(list) ? list.filter(Boolean).slice() : [];
    const isoRe = /^\d{4}-\d{2}-\d{2}$/;
    arr.sort((a, b) => {
      const da = String((a && a.date) || '').trim();
      const db = String((b && b.date) || '').trim();
      const aIso = isoRe.test(da);
      const bIso = isoRe.test(db);
      if (aIso && bIso && da !== db) return db.localeCompare(da);
      if (aIso !== bIso) return aIso ? -1 : 1;
      const ta = extractReviewSortTimestamp(a);
      const tb = extractReviewSortTimestamp(b);
      if (ta !== tb) return tb - ta;
      return db.localeCompare(da);
    });
    return arr;
  }

  // ---- Storage Read/Write (Strictly Isolated per studentId!) + Firestore Sync ----
  // Google Docs 移行済み復習ノート（生徒別遅延ロード・Firestore 1MB 非肥大・編集/削除オーバーライド完全対応）
  const MIGRATED_REVIEWS_MANIFEST = {
    '0010': '20261231',
    '0016': '20261231',
    '0023': '20261231',
    '0031': '20261231',
    '0034': '20261231',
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
  const migratedReviewsCache = {};
  const migratedReviewsPromiseMap = {};

  function hasMigratedReviewsForStudent(studentId) {
    const sid = String(studentId || '').trim();
    return !!(sid && Object.prototype.hasOwnProperty.call(MIGRATED_REVIEWS_MANIFEST, sid));
  }

  function ensureMigratedReviewsLoaded(studentId, opts) {
    const sid = String(studentId || '').trim();
    if (window.UserProgress && typeof window.UserProgress.ensureMigratedCardsLoaded === 'function') {
      window.UserProgress.ensureMigratedCardsLoaded(sid, opts);
    }
    if (!hasMigratedReviewsForStudent(sid)) return Promise.resolve([]);
    if (Array.isArray(migratedReviewsCache[sid])) {
      return Promise.resolve(migratedReviewsCache[sid]);
    }
    if (migratedReviewsPromiseMap[sid]) {
      return migratedReviewsPromiseMap[sid];
    }
    if (typeof fetch !== 'function') return Promise.resolve([]);
    const ver = MIGRATED_REVIEWS_MANIFEST[sid];
    const url = `database/migrated_reviews/${encodeURIComponent(sid)}.json?v=${encodeURIComponent(ver)}`;
    migratedReviewsPromiseMap[sid] = fetch(url, { cache: 'default' })
      .then(resp => (resp && resp.ok) ? resp.json() : [])
      .then(arr => {
        const list = Array.isArray(arr)
          ? arr.filter(r => r && r.id && !r.isLegacyArchive).map(r => ({ ...r, _isStaticMigrated: true, migratedFromGoogleDocs: true }))
          : [];
        migratedReviewsCache[sid] = list;
        if (!(opts && opts.silent) && list.length > 0 && typeof window !== 'undefined') {
          if (sid === getTargetStudentId()) {
            calendarInitializedForStudent = null;
            calendarInitializedHasReviews = false;
            renderAllHubViews();
          }
          try {
            window.dispatchEvent(new CustomEvent('haku-lesson-hub-synced', { detail: { studentId: sid, source: 'migrated_reviews' } }));
          } catch (e) {}
        }
        return list;
      })
      .catch(() => {
        delete migratedReviewsPromiseMap[sid];
        return [];
      });
    return migratedReviewsPromiseMap[sid];
  }

  function getDeletedReviewIdSet(studentId) {
    try {
      const arr = JSON.parse(localStorage.getItem(STORAGE_DELETED_REVIEWS_PREFIX + studentId) || '[]');
      return new Set(Array.isArray(arr) ? arr.filter(Boolean).map(String) : []);
    } catch (e) {
      return new Set();
    }
  }

  function getStoredReviewsOnly(studentId, allowDraftSample = true) {
    const raw = safeHubGet(STORAGE_REVIEWS_PREFIX + studentId);
    const delSet = getDeletedReviewIdSet(studentId);
    let stored = [];
    let hasRaw = false;
    if (raw !== null) {
      hasRaw = true;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          stored = parsed.filter(r => r && !r.isLegacyArchive && !delSet.has(String(r.id || '')));
        }
      } catch (e) {}
    }
    const staticMig = Array.isArray(migratedReviewsCache[String(studentId || '')])
      ? migratedReviewsCache[String(studentId || '')]
      : [];
    if (staticMig.length > 0) {
      const dynamicIds = new Set(stored.map(r => String((r && r.id) || '')));
      const merged = stored.slice();
      staticMig.forEach(r => {
        const rid = String((r && r.id) || '');
        if (!rid || delSet.has(rid) || dynamicIds.has(rid)) return;
        merged.push({ ...r, _isStaticMigrated: true });
      });
      if (merged.length > 0) return sortReviewsLatestFirst(merged);
    }
    if (stored.length > 0) return sortReviewsLatestFirst(stored);
    // In production and teacher student_after preview, always show real data only (FIX-266).
    // Demo sample is strictly limited to automated E2E test harness on TEST_DEMO_STUDENT_ID (0022).
    if (studentId === TEST_DEMO_STUDENT_ID && isE2ETestMode() && !hasRaw && localStorage.getItem('haku_dismiss_sample_0022') !== 'true') {
      return sortReviewsLatestFirst(getDefaultSampleReviews());
    }
    return [];
  }

  function getReviews(studentId) {
    return sortReviewsLatestFirst(getStoredReviewsOnly(studentId, true));
  }

  function saveReviews(studentId, list) {
    const delSet = getDeletedReviewIdSet(studentId);
    let cleanList = (Array.isArray(list) ? list : []).filter(r => r && !r.isLegacyArchive && !r._isStaticMigrated && !delSet.has(String(r.id || '')));
    if (studentId !== TEST_DEMO_STUDENT_ID) {
      cleanList = cleanList.filter(r => !r.isSample && !isSampleEntryId(r.id));
    }
    cleanList = sortReviewsLatestFirst(cleanList);
    safeHubSet(STORAGE_REVIEWS_PREFIX + studentId, JSON.stringify(cleanList), studentId);
    return pushLessonHubCloud(studentId);
  }

  function getHomeworkList(studentId, allowDraftSample = true) {
    const raw = safeHubGet(STORAGE_HOMEWORK_PREFIX + studentId);
    let stored = [];
    let hasRaw = false;
    if (raw !== null) {
      hasRaw = true;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) stored = parsed;
      } catch (e) {}
    }
    if (stored.length > 0) return sortReviewsLatestFirst(stored);
    if (studentId === TEST_DEMO_STUDENT_ID && isE2ETestMode() && !hasRaw && localStorage.getItem('haku_dismiss_sample_0022') !== 'true') {
      return sortReviewsLatestFirst(getDefaultSampleHomework());
    }
    return [];
  }

  function saveHomeworkList(studentId, list) {
    let cleanList = Array.isArray(list) ? list : [];
    if (studentId !== TEST_DEMO_STUDENT_ID) {
      cleanList = cleanList.filter(h => h && !isSampleEntryId(h.id));
    }
    cleanList = sortReviewsLatestFirst(cleanList);
    safeHubSet(STORAGE_HOMEWORK_PREFIX + studentId, JSON.stringify(cleanList), studentId);
    if (window.AppAuth && typeof window.AppAuth.syncLocalSubmissionMetaForStudent === 'function') {
      window.AppAuth.syncLocalSubmissionMetaForStudent(studentId);
    }
    pushLessonHubCloud(studentId);
  }

  function getDiaries(studentId, allowDraftSample = true) {
    const raw = safeHubGet(STORAGE_DIARIES_PREFIX + studentId);
    let stored = [];
    let hasRaw = false;
    if (raw !== null) {
      hasRaw = true;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) stored = parsed;
      } catch (e) {}
    }
    if (stored.length > 0) return sortReviewsLatestFirst(stored);
    if (studentId === TEST_DEMO_STUDENT_ID && isE2ETestMode() && !hasRaw && localStorage.getItem('haku_dismiss_sample_0022') !== 'true') {
      return sortReviewsLatestFirst(getDefaultSampleDiaries());
    }
    return [];
  }

  function saveDiaries(studentId, list) {
    let cleanList = Array.isArray(list) ? list : [];
    if (studentId !== TEST_DEMO_STUDENT_ID) {
      cleanList = cleanList.filter(d => d && !isSampleEntryId(d.id));
    }
    cleanList = sortReviewsLatestFirst(cleanList);
    safeHubSet(STORAGE_DIARIES_PREFIX + studentId, JSON.stringify(cleanList), studentId);
    if (window.AppAuth && typeof window.AppAuth.syncLocalSubmissionMetaForStudent === 'function') {
      window.AppAuth.syncLocalSubmissionMetaForStudent(studentId);
    }
    pushLessonHubCloud(studentId);
  }

  function isAutoAddClassMylistEnabled(studentId) {
    return localStorage.getItem(STORAGE_AUTO_MYLIST_PREFIX + studentId) !== 'false';
  }

  function setAutoAddClassMylistEnabled(studentId, enabled) {
    localStorage.setItem(STORAGE_AUTO_MYLIST_PREFIX + studentId, enabled ? 'true' : 'false');
    pushLessonHubCloud(studentId);
  }

  function pushLessonHubCloud(studentId) {
    try {
      if (!studentId || !isCloudMockAllowed()) return Promise.resolve({ ok: true, skippedSandbox: true });
      if (window.UserProgress && typeof window.UserProgress.syncLessonHubForStudent === 'function') {
        return Promise.resolve(window.UserProgress.syncLessonHubForStudent(studentId)).then(res => {
          if (res && typeof res === 'object') return res;
          return { ok: !!res };
        }).catch(err => ({ ok: false, reason: 'network_error', message: String((err && err.message) || err) }));
      }
      if (!window.firebase || !firebase.apps || !firebase.apps.length) return Promise.resolve({ ok: false, reason: 'no_firebase' });
      const db = firebase.firestore();
      const hwArrNow = getHomeworkList(studentId, false);
      const dyArrNow = getDiaries(studentId, false);
      const sdkSubMeta = (window.AppAuth && typeof window.AppAuth._buildSubMetaFromRawArrays === 'function')
        ? (window.AppAuth._buildSubMetaFromRawArrays(hwArrNow, dyArrNow) || { totalUnseen: 0, unseenHwCount: 0, unreviewedDiaryCount: 0, latestAt: 0, latestAtIso: '', latestKind: '', latestTitle: '', latestId: '', items: [] })
        : null;
      const sdkPayload = {
        lessonReviews: getStoredReviewsOnly(studentId, false).filter(r => !r._isStaticMigrated),
        lessonHomework: hwArrNow,
        lessonDiaries: dyArrNow,
        deletedReviewIds: Array.from(getDeletedReviewIdSet(studentId)),
        autoClassMylist: isAutoAddClassMylistEnabled(studentId),
        lessonHubVisibleToStudent: isStudentHubVisible(studentId),
        lessonHubHiddenV2: !isStudentHubVisible(studentId),
        lessonHubUpdatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      if (sdkSubMeta) {
        delete sdkSubMeta.fromLegacyRaw;
        sdkPayload.hwSubmissionMeta = sdkSubMeta;
      }
      return db.collection('students').doc(studentId).set(sdkPayload, { merge: true }).then(() => ({ ok: true })).catch(err => ({ ok: false, reason: 'sdk_error', message: String((err && err.message) || err) }));
    } catch (e) {
      return Promise.resolve({ ok: false, reason: 'exception', message: String((e && e.message) || e) });
    }
  }

  function pullLessonHubCloud(studentId, opts) {
    try {
      if (!studentId || !isCloudMockAllowed()) return Promise.resolve(false);
      if (window.UserProgress && typeof window.UserProgress.pullLessonHubForStudent === 'function') {
        return window.UserProgress.pullLessonHubForStudent(studentId, opts).then(changed => {
          if (changed) renderAllHubViews();
          return !!changed;
        }).catch(() => false);
      }
      if (cloudPulledStudents.has(studentId) && !(opts && opts.force)) return Promise.resolve(false);
      if (!window.firebase || !firebase.apps || !firebase.apps.length) return Promise.resolve(false);
      cloudPulledStudents.add(studentId);
      const db = firebase.firestore();
      return db.collection('students').doc(studentId).get().then(doc => {
        if (!doc || !doc.exists) return false;
        const data = doc.data() || {};
        let changed = false;
        if (Array.isArray(data.lessonReviews) && safeHubGet(STORAGE_REVIEWS_PREFIX + studentId) === null) {
          safeHubSet(STORAGE_REVIEWS_PREFIX + studentId, JSON.stringify(data.lessonReviews), studentId);
          changed = true;
        }
        if (Array.isArray(data.lessonHomework) && safeHubGet(STORAGE_HOMEWORK_PREFIX + studentId) === null) {
          safeHubSet(STORAGE_HOMEWORK_PREFIX + studentId, JSON.stringify(data.lessonHomework), studentId);
          changed = true;
        }
        if (Array.isArray(data.lessonDiaries) && safeHubGet(STORAGE_DIARIES_PREFIX + studentId) === null) {
          safeHubSet(STORAGE_DIARIES_PREFIX + studentId, JSON.stringify(data.lessonDiaries), studentId);
          changed = true;
        }
        if (typeof data.lessonHubHiddenV2 === 'boolean') {
          localStorage.setItem(STORAGE_HUB_HIDDEN_V2_PREFIX + studentId, data.lessonHubHiddenV2 ? 'true' : 'false');
          changed = true;
        }
        if (changed) renderAllHubViews();
        return changed;
      }).catch(() => false);
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  // ---- Hybrid Flashcard Mylist ("授業で習った言葉") Sync + Strict Deduplication ----
  function normalizeJpWord(w) {
    return String(w || '')
      .replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/[（\(].*?[）\)]/g, '')
      .replace(/\s+/g, '')
      .trim();
  }

  function isWordInStudentMylist(studentId, rawWord) {
    const norm = normalizeJpWord(rawWord);
    if (!norm) return false;

    try {
      if (window.UserProgress && typeof window.UserProgress.getCurrentStudentId === 'function' && typeof window.UserProgress.getUnifiedMylist === 'function') {
        if (String(window.UserProgress.getCurrentStudentId()) === String(studentId)) {
          const unified = window.UserProgress.getUnifiedMylist();
          if (Array.isArray(unified) && unified.some(v => v && normalizeJpWord(v.word) === norm)) {
            return true;
          }
        }
      }
    } catch (e) {}

    try {
      const prog = JSON.parse(localStorage.getItem(`jlpt_progress_${studentId}`) || '{}');
      if (Array.isArray(prog.savedVocab) && prog.savedVocab.some(v => v && normalizeJpWord(v.word) === norm)) {
        return true;
      }
    } catch (e) {}

    try {
      const remSet = new Set(JSON.parse(localStorage.getItem(`haku_removed_ids_${studentId}`) || '[]'));
      const fcIds = new Set(JSON.parse(localStorage.getItem(`haku_mylist_${studentId}`) || '[]'));
      if (fcIds.size > 0) {
        const customCards = JSON.parse(localStorage.getItem(`haku_custom_cards_${studentId}`) || '[]');
        const allCustom = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]');
        const pool = [...customCards, ...allCustom, ...(window.CLASS_VOCAB_DATA || []), ...(window.INITIAL_VOCAB_DATA || [])];
        for (const c of pool) {
          if (c && fcIds.has(c.id) && !remSet.has(c.id) && normalizeJpWord(c.word) === norm) {
            return true;
          }
        }
      }
      // Check lazy-loaded per-student migrated flashcards (database/migrated_cards/<sid>.json)
      const migCache = window.__HAKU_MIGRATED_CARDS_CACHE__;
      const migCards = (migCache && Array.isArray(migCache[studentId])) ? migCache[studentId] : [];
      for (const c of migCards) {
        if (c && c.id && !remSet.has(c.id) && !remSet.has(norm) && normalizeJpWord(c.word) === norm) {
          return true;
        }
      }
      // Also check student's owned CLASS_VOCAB_DATA baseline if not removed
      const arunSet = (studentId === '0023' && Array.isArray(window.CLASS_ARUN_IDS)) ? new Set(window.CLASS_ARUN_IDS) : null;
      const s28Set = (studentId === '0028' && Array.isArray(window.CLASS_0028_IDS)) ? new Set(window.CLASS_0028_IDS) : null;
      if (Array.isArray(window.CLASS_VOCAB_DATA)) {
        for (const c of window.CLASS_VOCAB_DATA) {
          if (!c || !c.id || remSet.has(c.id) || remSet.has(norm)) continue;
          const belongs = (c.studentId === studentId) ||
                          (Array.isArray(c.studentIds) && c.studentIds.includes(studentId)) ||
                          (arunSet && arunSet.has(c.id)) ||
                          (s28Set && s28Set.has(c.id));
          if (belongs && normalizeJpWord(c.word) === norm) {
            return true;
          }
        }
      }
    } catch (e) {}

    return false;
  }

  function getLocalYmd(rawDate) {
    if (rawDate) {
      if (typeof rawDate === 'string') {
        const t = rawDate.trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
        const d = new Date(t);
        if (!isNaN(d.getTime()) && d.getFullYear() >= 2015 && d.getFullYear() <= 2100) {
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }
      } else if (rawDate instanceof Date && !isNaN(rawDate.getTime())) {
        return `${rawDate.getFullYear()}-${String(rawDate.getMonth() + 1).padStart(2, '0')}-${String(rawDate.getDate()).padStart(2, '0')}`;
      } else if (typeof rawDate === 'number' && Number.isFinite(rawDate)) {
        const d = new Date(rawDate);
        if (!isNaN(d.getTime()) && d.getFullYear() >= 2015 && d.getFullYear() <= 2100) {
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }
      }
    }
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  let _batchDeferCardCloudSync = false;

  function addWordToStudentClassMylist(studentId, vocabEntry, explicitDate) {
    const cleanWord = normalizeJpWord(vocabEntry.word);
    if (!cleanWord) return { added: false, reason: 'empty' };
    const skipCloudSync = _batchDeferCardCloudSync;

    const alreadyIn = isWordInStudentMylist(studentId, cleanWord);
    const resolvedDateKey = getLocalYmd(explicitDate || vocabEntry.savedDate || vocabEntry.date || vocabEntry.addedAt);
    const explicitTrim = (typeof explicitDate === 'string') ? explicitDate.trim() : '';
    const resolvedAddedAtIso = /^\d{4}-\d{2}-\d{2}$/.test(explicitTrim)
      ? `${explicitTrim}T12:00:00`
      : (vocabEntry.addedAt || new Date().toISOString());
    const resolvedCreatedTs = (existingDateTs => Number.isFinite(existingDateTs) && existingDateTs > 0 ? existingDateTs : Date.now())(
      new Date(resolvedAddedAtIso).getTime()
    );

    // 1. Ensure custom card exists (reuse ID if word already exists -> zero duplicates!)
    let allCustom = [];
    try { allCustom = JSON.parse(safeHubGet('haku_all_custom_cards') || '[]'); } catch (e) {}
    if (!Array.isArray(allCustom)) allCustom = [];

    let studentCustom = [];
    try { studentCustom = JSON.parse(safeHubGet(`haku_custom_cards_${studentId}`) || '[]'); } catch (e) {}
    if (!Array.isArray(studentCustom)) studentCustom = [];

    const existing = studentCustom.find(c => c && normalizeJpWord(c.word) === cleanWord) ||
                     allCustom.find(c => c && c.studentId === studentId && normalizeJpWord(c.word) === cleanWord);

    // Check if the student already owns an official CLASS_VOCAB_DATA card for the same word to avoid duplicate cards
    let existingClassCard = null;
    if (!existing && Array.isArray(window.CLASS_VOCAB_DATA)) {
      let currentFcSet = new Set();
      try { currentFcSet = new Set(JSON.parse(localStorage.getItem(`haku_mylist_${studentId}`) || '[]')); } catch (e) {}
      const arunSet = (studentId === '0023' && Array.isArray(window.CLASS_ARUN_IDS)) ? new Set(window.CLASS_ARUN_IDS) : null;
      const s28Set = (studentId === '0028' && Array.isArray(window.CLASS_0028_IDS)) ? new Set(window.CLASS_0028_IDS) : null;
      existingClassCard = window.CLASS_VOCAB_DATA.find(c => {
        if (!c || !c.id || normalizeJpWord(c.word) !== cleanWord) return false;
        return currentFcSet.has(c.id) || c.studentId === studentId ||
               (Array.isArray(c.studentIds) && c.studentIds.includes(studentId)) ||
               (arunSet && arunSet.has(c.id)) || (s28Set && s28Set.has(c.id));
      }) || null;
    }

    const cardId = (existing && existing.id)
      ? existing.id
      : ((existingClassCard && existingClassCard.id)
          ? existingClassCard.id
          : `card_${Date.now()}_${Math.random().toString(36).slice(2, 7)}__${cleanWord}`);

    const ex0 = (Array.isArray(vocabEntry.examples) && vocabEntry.examples[0]) ? vocabEntry.examples[0] : null;
    const resolvedExJa = vocabEntry.exampleJa || (ex0 && ex0.jp) || '';
    const resolvedExTrans = vocabEntry.exampleTrans || (ex0 && (ex0.native || ex0.en)) || '';
    const resolvedExEn = (ex0 && ex0.en) || resolvedExTrans;
    const resolvedNuance = vocabEntry.nuance || [vocabEntry.noteJa || '', vocabEntry.noteNative || ''].filter(Boolean).join('\n') || CLASS_FOLDER_NAME;

    const meaningDisplay = vocabEntry.native
      ? (vocabEntry.en && vocabEntry.native !== vocabEntry.en ? `${vocabEntry.native} (${vocabEntry.en})` : vocabEntry.native)
      : (vocabEntry.en || cleanWord);

    if (!existingClassCard) {
      const cardObj = {
        id: cardId,
        word: cleanWord,
        reading: vocabEntry.reading || cleanWord,
        category: CLASS_FOLDER_NAME,
        studentId: studentId,
        isCustom: true,
        meaning: {
          ja: meaningDisplay,
          en: vocabEntry.en || meaningDisplay,
          zh_TW: vocabEntry.native || vocabEntry.en || meaningDisplay,
          zh_CN: vocabEntry.native || vocabEntry.en || meaningDisplay,
          zh_HK: vocabEntry.native || vocabEntry.en || meaningDisplay,
          ko: vocabEntry.native || vocabEntry.en || meaningDisplay,
          fr: vocabEntry.native || vocabEntry.en || meaningDisplay
        },
        example: {
          ja: resolvedExJa,
          en: resolvedExEn,
          zh_TW: resolvedExTrans,
          zh_CN: resolvedExTrans,
          zh_HK: resolvedExTrans,
          ko: resolvedExTrans,
          fr: resolvedExTrans
        },
        related: resolvedNuance,
        createdAt: existing && existing.createdAt ? existing.createdAt : resolvedCreatedTs
      };

      const sIdx = studentCustom.findIndex(c => c && (c.id === cardId || normalizeJpWord(c.word) === cleanWord));
      if (sIdx >= 0) studentCustom[sIdx] = cardObj;
      else studentCustom.unshift(cardObj);
      safeHubSet(`haku_custom_cards_${studentId}`, JSON.stringify(studentCustom), studentId);

      const aIdx = allCustom.findIndex(c => c && c.id === cardId);
      if (aIdx >= 0) allCustom[aIdx] = cardObj;
      else allCustom.unshift(cardObj);
      safeHubSet('haku_all_custom_cards', JSON.stringify(allCustom), studentId);

      try {
        const archive = JSON.parse(safeHubGet('haku_permanent_custom_archive') || '[]');
        const arIdx = archive.findIndex(c => c && c.id === cardId);
        if (arIdx >= 0) archive[arIdx] = cardObj;
        else archive.push(cardObj);
        safeHubSet('haku_permanent_custom_archive', JSON.stringify(archive), studentId);
      } catch (e) {}
    }

    // 2. Ensure "授業で習った言葉" folder exists & assign cardId to it
    let folders = [];
    try { folders = JSON.parse(localStorage.getItem(`haku_mylist_folders_${studentId}`) || '[]'); } catch (e) {}
    if (!Array.isArray(folders)) folders = [];
    if (!folders.find(f => f && (f.id === CLASS_FOLDER_ID || f.name === CLASS_FOLDER_NAME))) {
      folders.unshift({ id: CLASS_FOLDER_ID, name: CLASS_FOLDER_NAME });
      localStorage.setItem(`haku_mylist_folders_${studentId}`, JSON.stringify(folders));
    }

    let fcIds = [];
    try { fcIds = JSON.parse(localStorage.getItem(`haku_mylist_${studentId}`) || '[]'); } catch (e) {}
    const fcSet = new Set(Array.isArray(fcIds) ? fcIds : []);
    fcSet.add(cardId);
    localStorage.setItem(`haku_mylist_${studentId}`, JSON.stringify(Array.from(fcSet)));

    let folderMap = {};
    try { folderMap = JSON.parse(localStorage.getItem(`haku_mylist_card_map_${studentId}`) || '{}'); } catch (e) {}
    folderMap[cardId] = CLASS_FOLDER_ID;
    localStorage.setItem(`haku_mylist_card_map_${studentId}`, JSON.stringify(folderMap));

    // Also unmark from removed list if student previously removed and re-added
    try {
      const remKey = `haku_removed_ids_${studentId}`;
      const remSet = new Set(JSON.parse(localStorage.getItem(remKey) || '[]'));
      if (remSet.delete(cardId) || remSet.delete(cleanWord)) {
        localStorage.setItem(remKey, JSON.stringify(Array.from(remSet)));
      }
    } catch (e) {}

    // 2b. Record savedDate & addedAt in haku_mylist_meta_{studentId} so Calendar shows exact lesson/save date across PC & mobile
    try {
      const metaKey = `haku_mylist_meta_${studentId}`;
      const metaMap = JSON.parse(localStorage.getItem(metaKey) || '{}') || {};
      const curMeta = (metaMap[cleanWord] && typeof metaMap[cleanWord] === 'object') ? metaMap[cleanWord] : {};
      metaMap[cleanWord] = {
        ...curMeta,
        folderId: curMeta.folderId || CLASS_FOLDER_ID,
        addedAt: curMeta.addedAt || resolvedAddedAtIso,
        savedDate: curMeta.savedDate || resolvedDateKey,
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem(metaKey, JSON.stringify(metaMap));
    } catch (e) {}

    // 3. Sync unified portal savedVocab (deduplicating by normalized word!)
    try {
      const progKey = `jlpt_progress_${studentId}`;
      const prog = JSON.parse(safeHubGet(progKey) || '{}');
      if (!Array.isArray(prog.savedVocab)) prog.savedVocab = [];
      const prevSv = prog.savedVocab.find(v => v && normalizeJpWord(v.word) === cleanWord);
      prog.savedVocab = prog.savedVocab.filter(v => v && normalizeJpWord(v.word) !== cleanWord);
      prog.savedVocab.unshift({
        id: cardId,
        word: cleanWord,
        reading: vocabEntry.reading || '',
        meaning: meaningDisplay,
        level: CLASS_FOLDER_NAME,
        exampleJa: resolvedExJa,
        exampleNative: resolvedExTrans,
        source: 'flashcard',
        isFlashcard: true,
        addedAt: (prevSv && prevSv.addedAt) || resolvedAddedAtIso,
        savedDate: (prevSv && prevSv.savedDate) || resolvedDateKey
      });
      safeHubSet(progKey, JSON.stringify(prog), studentId);
      if (window.UserProgress && typeof window.UserProgress.init === 'function') {
        window.UserProgress.init();
        if (!skipCloudSync && typeof window.UserProgress.syncToCloud === 'function') {
          if (typeof window.UserProgress.queueForceDeltaCardIds === 'function') {
            window.UserProgress.queueForceDeltaCardIds(studentId, [cardId]);
          }
          window.UserProgress.syncToCloud(studentId);
        }
        if (!skipCloudSync && typeof window.UserProgress.broadcastMylistChange === 'function') {
          window.UserProgress.broadcastMylistChange(studentId, false);
        }
      }
    } catch (e) {}

    return { added: !alreadyIn, updated: alreadyIn, cardId: cardId };
  }

  // ---- Audio Helper (Uses Official R2 Neural2 Engine first + clean text stripping!) ----
  function speakHubJapanese(text) {
    const clean = String(text || '')
      .replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/[（\(]\s*[／\/][^）\)]*[）\)]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return;
    if (typeof window.playGoogleTTS === 'function') {
      window.playGoogleTTS(clean);
      return;
    }
    if (typeof window.playMypageAudio === 'function') {
      window.playMypageAudio(clean);
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Only allow safe <ruby>, <rt>, <rp>, <br> tags in example sentences — escape all other HTML/scripts/broken '<'
  function sanitizeRubyHtml(rawHtml) {
    const src = String(rawHtml || '');
    if (!src) return '';
    const tokens = [];
    const safeTagRe = /<\/?(?:ruby|rt|rp)\s*>|<br\s*\/?>/gi;
    const marked = src.replace(safeTagRe, (m) => {
      const idx = tokens.length;
      const norm = m.toLowerCase().replace(/\s+/g, '');
      tokens.push(norm === '<br/>' ? '<br>' : norm);
      return `\u0000RUBYTOK_${idx}\u0000`;
    });
    let escaped = escapeHtml(marked);
    tokens.forEach((tok, idx) => {
      escaped = escaped.replace(`\u0000RUBYTOK_${idx}\u0000`, tok);
    });
    return escaped;
  }

  // ---- Client-side Image Compression (Handwritten Diary Photo -> ~100KB WebP!) ----
  function compressImageFileToWebP(file, maxWidth = 1280, quality = 0.80) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
      reader.onload = (ev) => {
        const img = new Image();
        img.onerror = () => reject(new Error('画像の展開に失敗しました'));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          let out = canvas.toDataURL('image/webp', quality);
          if (!out.startsWith('data:image/webp')) {
            out = canvas.toDataURL('image/jpeg', quality);
          }
          resolve({
            dataUrl: out,
            approxKB: Math.round((out.length * 3) / 4 / 1024)
          });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // =========================================================================
  // 🎨 PEN-TABLET WHITEBOARD ENGINE (PointerEvents + Pressure + Multi-Page)
  //    + XPPen / 板タブ最適化: 手ブレ補正(Quadratic Bezier)・ペン先ホバーガイド・
  //      サイドボタン右クリック誤爆防止・手/MacBookトラックパッド割り込みガード
  // =========================================================================
  class PenTabletWhiteboard {
    constructor(canvasId, options) {
      const opt = (options && typeof options === 'object') ? options : {};
      this.canvasId = canvasId;
      this.directTextId = opt.directTextId || '';
      this.stageId = opt.stageId || '';
      this.layeredMode = !!this.directTextId;
      this.pages = [null]; // DataURLs per page (transparent strokes in layeredMode)
      this.pageTexts = [{ text: '', color: '#1E1F26' }];
      this.pageBoxes = [[]];
      this.selectedBoxId = null;
      this.pageHasStroke = [false];
      this.pageBgImages = [null];
      this.currentPageIdx = 0;
      this.undoStack = [];
      this.redoStack = [];
      this.tool = 'pen'; // 'pen' | 'highlighter' | 'eraser' | 'text' | 'tbox'
      this.color = '#1E1F26';
      this.penColor = '#1E1F26';
      this.hlColor = '#FDE047';
      this.baseSize = 3.2;
      this.usePressure = true;
      this.smoothing = localStorage.getItem('haku_wb_smoothing') !== 'false'; // default ON
      this.palmGuard = localStorage.getItem('haku_wb_palm_guard') !== 'false'; // default ON
      this.firmContact = localStorage.getItem('haku_wb_firm_contact') !== 'false'; // default ON (空中・かすり微弱筆圧カット)
      this.pencilMode = localStorage.getItem('haku_wb_pencil_mode') !== 'false'; // default ON (鉛筆A: 2B紙目グレイン質感)
      this.minStartPressure = 0.025;
      this.minReleasePressure = 0.008;
      this.bgStyle = 'lined'; // 'plain' | 'lined' | 'grid' | 'kanji'
      this.linePitch = 40;
      this.isDrawing = false;
      this.pendingPenContact = false;
      this.activePointerId = null;
      this.tempEraser = false;
      this.lastPt = null;
      this.smoothPt = null;
      this.lastMidPt = null;
      this.hlPts = [];
      this.strokeBaseCvs = null;
      this.lastPenActiveAt = 0;
      this.hoverRing = null;
      this.overlayImage = null; // For diary photo red-pen annotation
    }

    ensureHoverRing() {
      if (!this.canvas || !this.canvas.parentElement) return;
      const parent = this.canvas.parentElement;
      if (getComputedStyle(parent).position === 'static') {
        parent.style.position = 'relative';
      }
      let ring = parent.querySelector('.wb-pen-hover-ring');
      if (!ring) {
        ring = document.createElement('div');
        ring.className = 'wb-pen-hover-ring';
        ring.style.cssText = 'position:absolute; pointer-events:none; display:none; border-radius:50%; transform:translate(-50%,-50%); z-index:25; box-sizing:border-box; transition:width 0.06s, height 0.06s;';
        const dot = document.createElement('div');
        dot.style.cssText = 'position:absolute; left:50%; top:50%; width:3px; height:3px; border-radius:50%; transform:translate(-50%,-50%); background:currentColor;';
        ring.appendChild(dot);
        parent.appendChild(ring);
      }
      this.hoverRing = ring;
    }

    updateHoverRing(e) {
      if (!this.hoverRing || !this.canvas) return;
      const parentRect = this.canvas.parentElement.getBoundingClientRect();
      const canvasRect = this.canvas.getBoundingClientRect();
      if (e.clientX < canvasRect.left || e.clientX > canvasRect.right || e.clientY < canvasRect.top || e.clientY > canvasRect.bottom) {
        this.hoverRing.style.display = 'none';
        return;
      }
      const scaleCss = (canvasRect.width || 1) / (this.canvas.width || 1);
      const effectiveTool = this.tempEraser ? 'eraser' : this.tool;
      let pxSize = this.baseSize * scaleCss;
      if (effectiveTool === 'eraser') pxSize = this.baseSize * 6.5 * scaleCss;
      else if (effectiveTool === 'highlighter') pxSize = this.baseSize * 5.2 * scaleCss;
      const ringSize = Math.max(12, Math.round(pxSize + 4));
      const strokeColor = effectiveTool === 'eraser' ? '#64748B' : (effectiveTool === 'highlighter' ? '#CA8A04' : this.color);

      this.hoverRing.style.display = 'block';
      this.hoverRing.style.left = `${e.clientX - parentRect.left}px`;
      this.hoverRing.style.top = `${e.clientY - parentRect.top}px`;
      this.hoverRing.style.width = `${ringSize}px`;
      this.hoverRing.style.height = `${ringSize}px`;
      this.hoverRing.style.color = strokeColor;
      this.hoverRing.style.border = effectiveTool === 'eraser' ? '2px dashed #475569' : `2px solid ${strokeColor}`;
      this.hoverRing.style.background = effectiveTool === 'eraser' ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.18)';
    }

    shouldIgnorePointer(e) {
      if (e.pointerType === 'pen') {
        this.lastPenActiveAt = Date.now();
        return false;
      }
      if (!this.palmGuard) return false;
      // タッチ（指・手のひら）による誤反応をブロック
      if (e.pointerType === 'touch') return true;
      // ペンタブ(pen)使用中〜直後0.7秒間は、手首がMacBookのトラックパッドに触れて出るmouse割り込みをブロック（切替やマウスモードを邪魔しない短時間）
      if (e.pointerType === 'mouse' && (Date.now() - this.lastPenActiveAt < 700)) {
        return true;
      }
      return false;
    }

    attach() {
      this.canvas = document.getElementById(this.canvasId);
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      this.canvas.style.touchAction = 'none';
      // ペンのサイドボタン(右クリック)誤押しでブラウザメニューが出るのを完全防止
      this.canvas.oncontextmenu = (ev) => { ev.preventDefault(); return false; };
      if (this.layeredMode) {
        this.attachDirectTextEditor();
      }
      this.ensureHoverRing();
      this.drawBackgroundAndRestore();

      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / (rect.width || 1);
        const scaleY = this.canvas.height / (rect.height || 1);
        let pressure = (e.pointerType === 'pen' && e.pressure > 0) ? e.pressure : 0.55;
        if (!this.usePressure) pressure = 0.55;
        return {
          x: (e.clientX - rect.left) * scaleX,
          y: (e.clientY - rect.top) * scaleY,
          pressure: pressure,
          pointerType: e.pointerType
        };
      };

      const isLowHoverPen = (ev) => {
        if (!this.firmContact || ev.pointerType !== 'pen') return false;
        const p = typeof ev.pressure === 'number' ? ev.pressure : 0;
        // pressure===0 や固定0.5の環境（マウスモード等）は絶対にブロックしない！極微弱な空中かすり(0 < p < 0.025)のみ待機
        return (p > 0 && p !== 0.5 && p < this.minStartPressure);
      };

      const beginStrokeAt = (ev) => {
        this.pendingPenContact = false;
        this.pushUndoSnapshot();
        this.isDrawing = true;
        const pt = getPos(ev);
        this.lastPt = pt;
        this.smoothPt = { ...pt };
        this.lastMidPt = { ...pt };
        const effTool = this.tempEraser ? 'eraser' : this.tool;
        if (effTool === 'highlighter') {
          if (!this.strokeBaseCvs) this.strokeBaseCvs = document.createElement('canvas');
          this.strokeBaseCvs.width = this.canvas.width;
          this.strokeBaseCvs.height = this.canvas.height;
          const bctx = this.strokeBaseCvs.getContext('2d');
          bctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
          bctx.drawImage(this.canvas, 0, 0);
          this.hlPts = [pt];
          this.renderHighlighterPath();
        } else {
          this.drawDot(pt);
        }
        this.updatePointerStatus(pt, true);
      };

      this.canvas.onpointerdown = (e) => {
        if (this.tool === 'text' || this.tool === 'tbox') return;
        if (this.shouldIgnorePointer(e)) return;
        // ペン先(button===0)とペン消しゴム(button===5)のみ描画許可。サイドボタン右クリック(button===2)やホイール誤押しは無視
        if (e.button !== undefined && e.button !== 0 && e.button !== 5) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
        this.activePointerId = e.pointerId;
        this.tempEraser = (e.button === 5 || (e.buttons & 32) === 32);
        this.updateHoverRing(e);
        if (isLowHoverPen(e)) {
          // まだペン先が浮いている・かすっている極微弱反応の間だけ待機し、筆圧上昇または3px移動で即描画開始
          this.pendingPenContact = true;
          this.pendingStartPt = getPos(e);
          this.isDrawing = false;
          this.updatePointerStatus({ pointerType: 'pen', pressure: e.pressure || 0 }, false);
          return;
        }
        beginStrokeAt(e);
      };

      this.canvas.onpointermove = (e) => {
        if (e.pointerType === 'pen') this.lastPenActiveAt = Date.now();
        if (!this.shouldIgnorePointer(e)) {
          this.updateHoverRing(e);
          if (!this.isDrawing && e.pointerType === 'pen') {
            this.updatePointerStatus({ pointerType: 'pen', pressure: e.pressure || 0 }, false);
          }
        }
        if (this.pendingPenContact && (this.activePointerId === null || e.pointerId === this.activePointerId)) {
          if (this.shouldIgnorePointer(e)) return;
          if (typeof e.buttons === 'number' && (e.buttons & 1) === 0 && (e.buttons & 32) === 0) {
            finishStroke(e);
            return;
          }
          e.preventDefault();
          const _preCe = (typeof e.getCoalescedEvents === 'function') ? e.getCoalescedEvents() : null;
          const preEvents = (_preCe && _preCe.length) ? _preCe : [e];
          for (const pev of preEvents) {
            const curPt = getPos(pev);
            const moved = this.pendingStartPt ? Math.hypot(curPt.x - this.pendingStartPt.x, curPt.y - this.pendingStartPt.y) : 0;
            if (!isLowHoverPen(pev) || ((pev.buttons & 1) && moved >= 3)) {
              beginStrokeAt(pev);
              break;
            }
          }
          if (!this.isDrawing) return;
        }
        if (!this.isDrawing) return;
        if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
        if (this.shouldIgnorePointer(e)) return;
        // ペン先・消しゴムが離れた瞬間(buttons===0)はpointerup取りこぼし時でも即終了（空中直線ワープ完全防止！）
        if (typeof e.buttons === 'number' && (e.buttons & 1) === 0 && (e.buttons & 32) === 0) {
          finishStroke(e);
          return;
        }
        if (this.firmContact && e.pointerType === 'pen' && typeof e.pressure === 'number' && e.pressure > 0 && e.pressure !== 0.5 && e.pressure < this.minReleasePressure) {
          finishStroke(e);
          return;
        }
        e.preventDefault();
        const _ce = (typeof e.getCoalescedEvents === 'function') ? e.getCoalescedEvents() : null;
        const events = (_ce && _ce.length) ? _ce : [e];
        for (const ev of events) {
          if (typeof ev.buttons === 'number' && (ev.buttons & 1) === 0 && (ev.buttons & 32) === 0) {
            finishStroke(ev);
            return;
          }
          const raw = getPos(ev);
          const dx = raw.x - this.smoothPt.x;
          const dy = raw.y - this.smoothPt.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 0.35) continue;
          // 1イベントで120px以上ワープした場合はペン離脱・再着地とみなし直線接続を遮断
          if (distSq > 14400) {
            finishStroke(ev);
            return;
          }

          const effTool = this.tempEraser ? 'eraser' : this.tool;
          if (effTool === 'highlighter') {
            const nextSmooth = {
              x: this.smoothPt.x + dx * 0.56,
              y: this.smoothPt.y + dy * 0.56,
              pressure: raw.pressure
            };
            if (e.shiftKey && this.hlPts.length > 0) {
              this.hlPts = [this.hlPts[0], raw];
            } else {
              this.hlPts.push(nextSmooth);
            }
            this.renderHighlighterPath();
            this.smoothPt = nextSmooth;
            this.lastPt = raw;
          } else if (this.smoothing) {
            const alpha = 0.56;
            const nextSmooth = {
              x: this.smoothPt.x + dx * alpha,
              y: this.smoothPt.y + dy * alpha,
              pressure: this.smoothPt.pressure * 0.35 + raw.pressure * 0.65,
              pointerType: raw.pointerType
            };
            const mid = {
              x: (this.smoothPt.x + nextSmooth.x) * 0.5,
              y: (this.smoothPt.y + nextSmooth.y) * 0.5,
              pressure: (this.smoothPt.pressure + nextSmooth.pressure) * 0.5
            };
            this.drawCurveSegment(this.lastMidPt, this.smoothPt, mid);
            this.lastMidPt = mid;
            this.smoothPt = nextSmooth;
            this.lastPt = raw;
          } else {
            this.drawSegment(this.lastPt, raw);
            this.lastPt = raw;
            this.smoothPt = raw;
            this.lastMidPt = raw;
          }
        }
      };

      const finishStroke = (e) => {
        if (e && this.activePointerId !== null && e.pointerId !== undefined && e.pointerId !== this.activePointerId) return;
        this.pendingPenContact = false;
        if (!this.isDrawing) {
          this.activePointerId = null;
          this.tempEraser = false;
          return;
        }
        const wasHighlighter = (this.tempEraser ? 'eraser' : this.tool) === 'highlighter';
        if (!wasHighlighter && this.smoothing && this.lastMidPt && this.smoothPt) {
          const tailDx = this.smoothPt.x - this.lastMidPt.x;
          const tailDy = this.smoothPt.y - this.lastMidPt.y;
          if ((tailDx * tailDx + tailDy * tailDy) > 0.25) {
            this.drawSegment(this.lastMidPt, this.smoothPt);
          }
        }
        this.isDrawing = false;
        this.activePointerId = null;
        this.tempEraser = false;
        this.lastPt = null;
        this.smoothPt = null;
        this.lastMidPt = null;
        this.hlPts = [];
        this.pageHasStroke[this.currentPageIdx] = true;
        this.saveCurrentPageSnapshot();
      };

      this.canvas.onpointerup = finishStroke;
      this.canvas.onpointercancel = finishStroke;
      this.canvas.onlostpointercapture = finishStroke;
      if (!this._boundWinFinish) {
        this._boundWinFinish = true;
        window.addEventListener('pointerup', finishStroke);
        window.addEventListener('blur', () => finishStroke());
      }
      this.canvas.onpointerleave = (e) => {
        if (this.hoverRing) this.hoverRing.style.display = 'none';
      };
    }

    updatePointerStatus(pt, isDown) {
      const badge = document.getElementById('wb-input-status');
      if (!badge) return;
      if (pt.pointerType === 'pen') {
        badge.textContent = isDown
          ? `🖊️ ペンタブ描画中（筆圧 ${(pt.pressure * 100).toFixed(0)}% · 手/トラックパッド誤反応ブロック中）`
          : '🖊️ ペンタブ位置ガイド検知中（そのままペン先を板につけると書けます）';
      } else if (pt.pointerType === 'touch') {
        badge.textContent = '👆 タッチ入力中';
      } else {
        badge.textContent = '🖱️ マウス/汎用入力中（筆圧を使うにはXPPenドライバをONにしてください）';
      }
    }

    applyStrokeStyle(pressure) {
      const ctx = this.ctx;
      const effectiveTool = this.tempEraser ? 'eraser' : this.tool;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (effectiveTool === 'eraser') {
        if (this.layeredMode) {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.strokeStyle = 'rgba(0,0,0,1)';
          ctx.fillStyle = 'rgba(0,0,0,1)';
        } else {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = '#FFFDF9';
          ctx.fillStyle = '#FFFDF9';
        }
        ctx.lineWidth = this.baseSize * 6.5;
      } else if (effectiveTool === 'highlighter') {
        ctx.globalCompositeOperation = 'multiply';
        ctx.strokeStyle = this.color === '#E11D48' ? 'rgba(244, 114, 182, 0.28)' : 'rgba(250, 204, 21, 0.35)';
        ctx.fillStyle = ctx.strokeStyle;
        ctx.lineWidth = this.baseSize * 5.2;
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = this.color;
        ctx.fillStyle = this.color;
        const factor = this.usePressure ? (0.45 + pressure * 1.25) : 1.0;
        ctx.lineWidth = Math.max(1.2, this.baseSize * factor);
      }
    }

    renderHighlighterPath() {
      if (!this.canvas || !this.strokeBaseCvs || !this.hlPts.length) return;
      const ctx = this.ctx;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.drawImage(this.strokeBaseCvs, 0, 0);
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.38;
      const markerCol = this.color || '#FACC15';
      ctx.strokeStyle = markerCol;
      ctx.fillStyle = markerCol;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const mw = Math.max(12, this.baseSize * 5.6);
      ctx.lineWidth = mw;
      ctx.beginPath();
      if (this.hlPts.length === 1) {
        ctx.arc(this.hlPts[0].x, this.hlPts[0].y, mw / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.moveTo(this.hlPts[0].x, this.hlPts[0].y);
        for (let i = 1; i < this.hlPts.length - 1; i++) {
          const mx = (this.hlPts[i].x + this.hlPts[i + 1].x) * 0.5;
          const my = (this.hlPts[i].y + this.hlPts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(this.hlPts[i].x, this.hlPts[i].y, mx, my);
        }
        ctx.lineTo(this.hlPts[this.hlPts.length - 1].x, this.hlPts[this.hlPts.length - 1].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawPencilStroke(p1, p2, pressure) {
      const ctx = this.ctx;
      const hex = (this.color || '#2B343B').replace('#', '');
      const r = parseInt(hex.slice(0, 2), 16) || 43;
      const g = parseInt(hex.slice(2, 4), 16) || 52;
      const b = parseInt(hex.slice(4, 6), 16) || 59;
      const pVal = (typeof pressure === 'number' && pressure > 0) ? pressure : 0.5;
      const sz = Math.max(1.4, (this.baseSize || 3.2) * (0.65 + pVal * 0.75));
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const steps = Math.max(1, Math.ceil(dist * 1.35));
      const rad = Math.max(1.2, sz * 0.62);
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = `rgba(${r},${g},${b},0.46)`;
      ctx.lineWidth = Math.max(1.1, sz * 0.52);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = p1.x + (p2.x - p1.x) * t;
        const cy = p1.y + (p2.y - p1.y) * t;
        for (let k = 0; k < 7; k++) {
          const px = cx + (Math.random() - 0.5) * 2 * rad;
          const py = cy + (Math.random() - 0.5) * 2 * rad;
          const tooth = (Math.sin(px * 1.9) * Math.cos(py * 1.9) + 1) * 0.5;
          if (tooth < 0.22) continue;
          ctx.fillStyle = `rgba(${r},${g},${b},${(0.22 * (0.45 + 0.55 * tooth)).toFixed(3)})`;
          ctx.fillRect(px, py, 1.15, 1.15);
        }
      }
      ctx.restore();
    }

    drawDot(pt) {
      if (this.tool === 'pen' && this.pencilMode && !this.tempEraser) {
        this.drawPencilStroke(pt, { x: pt.x + 0.5, y: pt.y + 0.5 }, pt.pressure);
        return;
      }
      this.applyStrokeStyle(pt.pressure);
      this.ctx.beginPath();
      this.ctx.arc(pt.x, pt.y, this.ctx.lineWidth / 2, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.globalCompositeOperation = 'source-over';
    }

    drawCurveSegment(pStart, pCtrl, pEnd) {
      if (!pStart || !pCtrl || !pEnd) return;
      if (this.tool === 'pen' && this.pencilMode && !this.tempEraser) {
        const pMid = (pStart.pressure + pEnd.pressure) * 0.5;
        const q1 = {
          x: 0.25 * pStart.x + 0.5 * pCtrl.x + 0.25 * pEnd.x,
          y: 0.25 * pStart.y + 0.5 * pCtrl.y + 0.25 * pEnd.y
        };
        this.drawPencilStroke(pStart, q1, pMid);
        this.drawPencilStroke(q1, pEnd, pMid);
        return;
      }
      this.applyStrokeStyle((pStart.pressure + pEnd.pressure) * 0.5);
      this.ctx.beginPath();
      this.ctx.moveTo(pStart.x, pStart.y);
      this.ctx.quadraticCurveTo(pCtrl.x, pCtrl.y, pEnd.x, pEnd.y);
      this.ctx.stroke();
      this.ctx.globalCompositeOperation = 'source-over';
    }

    drawSegment(p1, p2) {
      if (!p1 || !p2) return;
      if (this.tool === 'pen' && this.pencilMode && !this.tempEraser) {
        this.drawPencilStroke(p1, p2, (p1.pressure + p2.pressure) / 2);
        return;
      }
      this.applyStrokeStyle((p1.pressure + p2.pressure) / 2);
      this.ctx.beginPath();
      this.ctx.moveTo(p1.x, p1.y);
      this.ctx.lineTo(p2.x, p2.y);
      this.ctx.stroke();
      this.ctx.globalCompositeOperation = 'source-over';
    }

    attachDirectTextEditor() {
      const ed = this.directTextId ? document.getElementById(this.directTextId) : null;
      const stage = this.stageId ? document.getElementById(this.stageId) : null;
      if (stage) stage.dataset.bg = this.bgStyle || 'lined';
      if (!ed) return;
      const curPg = this.pageTexts[this.currentPageIdx] || { text: '', color: this.penColor || '#1E1F26' };
      ed.innerText = curPg.text || '';
      ed.style.color = curPg.color || this.penColor || '#1E1F26';
      ed.oninput = () => {
        this.pageTexts[this.currentPageIdx] = {
          text: String(ed.innerText || '').replace(/\r\n/g, '\n'),
          color: this.penColor || '#1E1F26'
        };
      };
      // 横罫ノートで空いている下の行をクリックした時、その罫線まで自動で改行を補って直接カーソルを置く
      ed.onmousedown = (ev) => {
        if (this.tool !== 'text' || this.bgStyle !== 'lined') return;
        const rect = ed.getBoundingClientRect();
        const clickY = (ev.clientY - rect.top) + ed.scrollTop;
        const targetRow = Math.max(0, Math.floor((clickY - 4) / this.linePitch));
        const raw = String(ed.innerText || '').replace(/\r\n/g, '\n').replace(/\n$/, '');
        const lines = raw.length ? raw.split('\n') : [''];
        if (targetRow >= lines.length && targetRow <= 24) {
          ev.preventDefault();
          const pad = '\n'.repeat(targetRow - lines.length + (raw.length ? 1 : 0));
          ed.innerText = (raw.length ? raw : '') + pad;
          this.pageTexts[this.currentPageIdx] = { text: ed.innerText, color: this.penColor || '#1E1F26' };
          ed.focus();
          try {
            const range = document.createRange();
            range.selectNodeContents(ed);
            range.collapse(false);
            const sel = window.getSelection();
            if (sel) { sel.removeAllRanges(); sel.addRange(range); }
          } catch (_) {}
        }
      };
      this.attachTextBoxesLayer();
      this.syncLayeredMode();
    }

    getCurrentPageBoxes() {
      while (this.pageBoxes.length <= this.currentPageIdx) this.pageBoxes.push([]);
      return this.pageBoxes[this.currentPageIdx];
    }

    attachTextBoxesLayer() {
      const stage = this.stageId ? document.getElementById(this.stageId) : null;
      if (!stage) return;
      if (!stage._lhTboxBound) {
        stage._lhTboxBound = true;
        stage.addEventListener('mousedown', (ev) => {
          if (ev.target && ev.target.closest && ev.target.closest('.lh-v2-tbox')) return;
          if (this.tool === 'tbox') {
            const rect = stage.getBoundingClientRect();
            const x = Math.max(12, Math.min(Math.max(40, rect.width - 150), Math.round(ev.clientX - rect.left - 10)));
            const y = Math.max(14, Math.min(Math.max(40, rect.height - 46), Math.round(ev.clientY - rect.top - 14)));
            const boxes = this.getCurrentPageBoxes();
            const nb = { id: 'tb_' + Date.now() + '_' + Math.floor(Math.random() * 1000), x, y, color: this.penColor || '#1E1F26', text: '' };
            boxes.push(nb);
            this.selectedBoxId = nb.id;
            this.renderTextBoxesDom();
            const body = stage.querySelector(`.lh-v2-tbox[data-box-id="${nb.id}"] .lh-v2-tbox-body`);
            if (body) setTimeout(() => body.focus(), 10);
          } else if (this.selectedBoxId) {
            this.selectedBoxId = null;
            this.renderTextBoxesDom();
          }
        });
      }
      this.renderTextBoxesDom();
    }

    renderTextBoxesDom() {
      const stage = this.stageId ? document.getElementById(this.stageId) : null;
      if (!stage) return;
      stage.querySelectorAll('.lh-v2-tbox').forEach(el => el.remove());
      const boxes = this.getCurrentPageBoxes();
      const interactive = this.tool === 'tbox';
      boxes.forEach((b) => {
        const el = document.createElement('div');
        el.className = `lh-v2-tbox ${interactive ? 'is-interactive' : 'is-passive'} ${interactive && this.selectedBoxId === b.id ? 'selected' : ''}`;
        el.style.left = b.x + 'px';
        el.style.top = b.y + 'px';
        el.style.color = b.color || '#1E1F26';
        el.dataset.boxId = b.id;

        el.onpointerdown = (ev) => {
          if (this.tool !== 'tbox') return;
          if (ev.target.classList.contains('lh-v2-tbox-close') || ev.target.classList.contains('lh-v2-tbox-body')) return;
          ev.stopPropagation();
          this.selectedBoxId = b.id;
          stage.querySelectorAll('.lh-v2-tbox').forEach(x => x.classList.toggle('selected', x.dataset.boxId === b.id));
          const startX = ev.clientX, startY = ev.clientY;
          const origX = b.x, origY = b.y;
          const onMove = (me) => {
            b.x = Math.max(8, Math.min(Math.max(40, stage.clientWidth - 120), Math.round(origX + (me.clientX - startX))));
            b.y = Math.max(10, Math.min(Math.max(40, stage.clientHeight - 40), Math.round(origY + (me.clientY - startY))));
            el.style.left = b.x + 'px';
            el.style.top = b.y + 'px';
          };
          const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
        };

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'lh-v2-tbox-close';
        closeBtn.textContent = '✕';
        closeBtn.title = '削除';
        closeBtn.setAttribute('aria-label', 'テキスト枠を削除');
        closeBtn.onclick = (ev) => {
          ev.stopPropagation();
          const curArr = this.getCurrentPageBoxes();
          const rmIdx = curArr.findIndex(x => x.id === b.id);
          if (rmIdx >= 0) curArr.splice(rmIdx, 1);
          if (this.selectedBoxId === b.id) this.selectedBoxId = null;
          this.renderTextBoxesDom();
        };

        const body = document.createElement('div');
        body.className = 'lh-v2-tbox-body';
        body.contentEditable = interactive ? 'true' : 'false';
        body.spellcheck = false;
        body.innerText = b.text || '';
        body.onfocus = () => {
          this.selectedBoxId = b.id;
          stage.querySelectorAll('.lh-v2-tbox').forEach(x => x.classList.toggle('selected', x.dataset.boxId === b.id));
        };
        body.oninput = () => {
          b.text = String(body.innerText || '').replace(/\r\n/g, '\n');
        };
        body.onmousedown = (ev) => { if (this.tool === 'tbox') ev.stopPropagation(); };

        el.appendChild(closeBtn);
        el.appendChild(body);
        stage.appendChild(el);
      });
    }

    syncLayeredMode() {
      if (!this.layeredMode) return;
      const ed = this.directTextId ? document.getElementById(this.directTextId) : null;
      const stage = this.stageId ? document.getElementById(this.stageId) : null;
      const isText = this.tool === 'text';
      const isTbox = this.tool === 'tbox';
      if (stage) {
        stage.dataset.bg = this.bgStyle || 'lined';
        stage.classList.toggle('is-tbox-mode', isTbox);
      }
      if (ed) {
        ed.classList.toggle('is-text-mode', isText);
        ed.classList.toggle('is-pen-mode', !isText);
        ed.style.color = this.penColor || '#1E1F26';
      }
      if (this.canvas) {
        this.canvas.classList.toggle('is-text-mode', isText || isTbox);
        this.canvas.classList.toggle('is-pen-mode', !isText && !isTbox);
      }
      if (!isTbox) this.selectedBoxId = null;
      this.renderTextBoxesDom();
      if ((isText || isTbox) && this.hoverRing) this.hoverRing.style.display = 'none';
    }

    syncTextSnapshotFromDom() {
      if (!this.layeredMode || !this.directTextId) return;
      const ed = document.getElementById(this.directTextId);
      if (!ed) return;
      this.pageTexts[this.currentPageIdx] = {
        text: String(ed.innerText || '').replace(/\r\n/g, '\n'),
        color: this.penColor || '#1E1F26'
      };
    }

    drawPaperBackgroundToCtx(ctx, w, h, bgStyle, scaleRatio) {
      const s = scaleRatio || 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      if (bgStyle === 'lined') {
        ctx.strokeStyle = '#E6E9EE';
        ctx.lineWidth = Math.max(1, 1 * s);
        const pitch = this.linePitch * s;
        for (let y = pitch; y < h; y += pitch) {
          ctx.beginPath();
          ctx.moveTo(0, Math.round(y) - 0.5);
          ctx.lineTo(w, Math.round(y) - 0.5);
          ctx.stroke();
        }
      } else if (bgStyle === 'grid') {
        ctx.strokeStyle = '#E6E9EE';
        ctx.lineWidth = Math.max(1, 1 * s);
        const step = 28 * s;
        for (let x = step; x < w; x += step) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = step; y < h; y += step) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
      } else if (bgStyle === 'kanji') {
        const cell = 80 * s;
        ctx.strokeStyle = '#D5DBE3';
        ctx.lineWidth = Math.max(1, 1.4 * s);
        for (let x = 0; x < w; x += cell) {
          for (let y = 0; y < h; y += cell) {
            ctx.strokeRect(x, y, cell, cell);
            ctx.save();
            ctx.setLineDash([4 * s, 4 * s]);
            ctx.strokeStyle = '#E6E9EE';
            ctx.lineWidth = Math.max(1, 1 * s);
            ctx.beginPath();
            ctx.moveTo(x + cell / 2, y); ctx.lineTo(x + cell / 2, y + cell);
            ctx.moveTo(x, y + cell / 2); ctx.lineTo(x + cell, y + cell / 2);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    }

    drawDirectTextToCtx(ctx, w, h, textObj, scaleRatio) {
      const raw = textObj && typeof textObj.text === 'string' ? textObj.text.replace(/\r\n/g, '\n') : '';
      if (!raw.trim()) return;
      const s = scaleRatio || 1;
      const padX = 24 * s;
      const pitch = this.linePitch * s;
      const fontSize = 20 * s;
      const maxWidth = Math.max(100, w - padX * 2);
      ctx.save();
      ctx.font = `400 ${fontSize}px "Klee One", "Klee", "UD Digi Kyokasho N-R", "YuKyokasho", serif`;
      ctx.fillStyle = (textObj && textObj.color) || '#1E1F26';
      ctx.textBaseline = 'alphabetic';
      const paragraphs = raw.split('\n');
      let row = 0;
      for (let p = 0; p < paragraphs.length; p++) {
        const line = paragraphs[p];
        if (!line) {
          row++;
          continue;
        }
        let cur = '';
        for (let ci = 0; ci < line.length; ci++) {
          const ch = line[ci];
          if (cur && ctx.measureText(cur + ch).width > maxWidth) {
            const baselineY = (row + 1) * pitch - (8 * s);
            if (baselineY < h + pitch) ctx.fillText(cur, padX, baselineY);
            row++;
            cur = ch;
          } else {
            cur += ch;
          }
        }
        if (cur) {
          const baselineY = (row + 1) * pitch - (8 * s);
          if (baselineY < h + pitch) ctx.fillText(cur, padX, baselineY);
          row++;
        }
      }
      ctx.restore();
    }

    drawTextBoxesToCtx(ctx, w, h, boxes, scaleRatio) {
      if (!Array.isArray(boxes) || !boxes.length) return;
      const s = scaleRatio || 1;
      const fontSize = 19 * s;
      const lineH = 27.5 * s;
      const padX = 10 * s;
      const padY = 5 * s;
      const maxBoxW = 340 * s;
      ctx.save();
      ctx.font = `400 ${fontSize}px "Klee One", "Klee", "UD Digi Kyokasho N-R", "YuKyokasho", serif`;
      ctx.textBaseline = 'top';
      boxes.forEach((b) => {
        const raw = b && typeof b.text === 'string' ? b.text.replace(/\r\n/g, '\n') : '';
        if (!raw.trim()) return;
        const bx = (Number(b.x) || 0) * s + padX;
        let by = (Number(b.y) || 0) * s + padY;
        ctx.fillStyle = (b && b.color) || '#1E1F26';
        const availW = Math.max(80 * s, Math.min(maxBoxW, w - bx - 12 * s));
        const paras = raw.split('\n');
        for (let p = 0; p < paras.length; p++) {
          const ln = paras[p];
          if (!ln) { by += lineH; continue; }
          let cur = '';
          for (let ci = 0; ci < ln.length; ci++) {
            const ch = ln[ci];
            if (cur && ctx.measureText(cur + ch).width > availW) {
              if (by < h) ctx.fillText(cur, bx, by);
              by += lineH;
              cur = ch;
            } else {
              cur += ch;
            }
          }
          if (cur) {
            if (by < h) ctx.fillText(cur, bx, by);
            by += lineH;
          }
        }
      });
      ctx.restore();
    }

    drawBackgroundTemplate() {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      if (this.layeredMode) {
        ctx.clearRect(0, 0, w, h);
        const stage = this.stageId ? document.getElementById(this.stageId) : null;
        if (stage) {
          stage.dataset.bg = this.bgStyle || 'lined';
          const bgImg = this.pageBgImages[this.currentPageIdx];
          if (bgImg) {
            stage.style.backgroundImage = `url(${bgImg})`;
            stage.style.backgroundSize = 'contain';
            stage.style.backgroundRepeat = 'no-repeat';
            stage.style.backgroundPosition = 'center';
          } else {
            stage.style.backgroundImage = '';
            stage.style.backgroundSize = '';
            stage.style.backgroundRepeat = '';
            stage.style.backgroundPosition = '';
          }
        }
        return;
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(0, 0, w, h);

      if (this.bgStyle === 'lined') {
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        for (let y = 64; y < h; y += 56) {
          ctx.beginPath();
          ctx.moveTo(28, y);
          ctx.lineTo(w - 28, y);
          ctx.stroke();
        }
      } else if (this.bgStyle === 'grid') {
        ctx.strokeStyle = '#E8EEF5';
        ctx.lineWidth = 1;
        for (let x = 40; x < w; x += 40) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 40; y < h; y += 40) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
      } else if (this.bgStyle === 'kanji') {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        const boxSize = 180;
        const startX = 60;
        const startY = 85;
        for (let i = 0; i < 4; i++) {
          const bx = startX + i * (boxSize + 32);
          ctx.strokeRect(bx, startY, boxSize, boxSize);
          ctx.save();
          ctx.setLineDash([6, 6]);
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(bx + boxSize / 2, startY); ctx.lineTo(bx + boxSize / 2, startY + boxSize);
          ctx.moveTo(bx, startY + boxSize / 2); ctx.lineTo(bx + boxSize, startY + boxSize / 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    drawBackgroundAndRestore() {
      if (!this.canvas) return;
      this.drawBackgroundTemplate();
      if (this.layeredMode) {
        const ed = this.directTextId ? document.getElementById(this.directTextId) : null;
        const curPg = this.pageTexts[this.currentPageIdx] || { text: '', color: this.penColor || '#1E1F26' };
        if (ed) {
          ed.innerText = curPg.text || '';
          ed.style.color = curPg.color || this.penColor || '#1E1F26';
        }
      }
      const saved = this.pages[this.currentPageIdx];
      if (saved) {
        const img = new Image();
        img.onload = () => {
          this.ctx.drawImage(img, 0, 0, this.canvas.width, this.canvas.height);
        };
        img.src = saved;
      }
      if (this.layeredMode) this.syncLayeredMode();
    }

    pushUndoSnapshot() {
      if (!this.canvas) return;
      if (this.undoStack.length >= 20) this.undoStack.shift();
      this.undoStack.push(this.layeredMode ? this.canvas.toDataURL('image/png') : this.canvas.toDataURL('image/webp', 0.85));
      this.redoStack = [];
    }

    saveCurrentPageSnapshot() {
      if (this.layeredMode) this.syncTextSnapshotFromDom();
      if (!this.canvas) return;
      if (this.layeredMode) {
        this.pages[this.currentPageIdx] = this.pageHasStroke[this.currentPageIdx] ? this.canvas.toDataURL('image/png') : null;
        return;
      }
      let url = this.canvas.toDataURL('image/webp', 0.82);
      if (!url.startsWith('data:image/webp')) {
        url = this.canvas.toDataURL('image/png');
      }
      this.pages[this.currentPageIdx] = url;
    }

    undo() {
      if (!this.undoStack.length || !this.canvas) return;
      this.redoStack.push(this.layeredMode ? this.canvas.toDataURL('image/png') : this.canvas.toDataURL('image/webp', 0.85));
      const prev = this.undoStack.pop();
      const img = new Image();
      img.onload = () => {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.drawImage(img, 0, 0, this.canvas.width, this.canvas.height);
        this.saveCurrentPageSnapshot();
      };
      img.src = prev;
    }

    redo() {
      if (!this.redoStack.length || !this.canvas) return;
      this.undoStack.push(this.layeredMode ? this.canvas.toDataURL('image/png') : this.canvas.toDataURL('image/webp', 0.85));
      const next = this.redoStack.pop();
      const img = new Image();
      img.onload = () => {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.drawImage(img, 0, 0, this.canvas.width, this.canvas.height);
        this.saveCurrentPageSnapshot();
      };
      img.src = next;
    }

    clearCurrentPage() {
      if (!this.canvas) return;
      this.pushUndoSnapshot();
      this.pages[this.currentPageIdx] = null;
      this.pageHasStroke[this.currentPageIdx] = false;
      this.pageBgImages[this.currentPageIdx] = null;
      this.pageTexts[this.currentPageIdx] = { text: '', color: this.penColor || '#1E1F26' };
      this.pageBoxes[this.currentPageIdx] = [];
      this.selectedBoxId = null;
      if (this.layeredMode && this.directTextId) {
        const ed = document.getElementById(this.directTextId);
        if (ed) ed.innerText = '';
      }
      this.drawBackgroundTemplate();
      if (this.layeredMode) this.renderTextBoxesDom();
      this.saveCurrentPageSnapshot();
    }

    stampText(text) {
      if (!text || !this.canvas) return;
      if (this.layeredMode && this.directTextId) {
        const ed = document.getElementById(this.directTextId);
        if (ed) {
          const cur = String(ed.innerText || '').trim();
          ed.innerText = cur ? `${cur}\n${text}` : text;
          this.syncTextSnapshotFromDom();
          return;
        }
      }
      this.pushUndoSnapshot();
      this.ctx.save();
      this.ctx.font = '400 26px "Klee One", "Klee", "UD Digi Kyokasho N-R", "YuKyokasho", serif';
      this.ctx.fillStyle = this.color;
      const y = 70 + ((this.undoStack.length % 6) * 62);
      this.ctx.fillText(text, 48, y);
      this.ctx.restore();
      this.saveCurrentPageSnapshot();
    }

    loadImageDataUrl(dataUrl) {
      if (!dataUrl || !this.canvas) return;
      if (this.layeredMode) {
        this.pageBgImages[this.currentPageIdx] = dataUrl;
        this.drawBackgroundTemplate();
        return;
      }
      this.pushUndoSnapshot();
      const img = new Image();
      if (/^https?:/i.test(String(dataUrl))) img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        const ratio = Math.min(this.canvas.width / img.width, this.canvas.height / img.height);
        const nw = img.width * ratio;
        const nh = img.height * ratio;
        const nx = (this.canvas.width - nw) / 2;
        const ny = (this.canvas.height - nh) / 2;
        this.ctx.drawImage(img, nx, ny, nw, nh);
        this.saveCurrentPageSnapshot();
      };
      img.src = dataUrl;
    }

    resetAllPagesForStudentSwitch() {
      this.pages = [null];
      this.pageTexts = [{ text: '', color: this.penColor || '#1E1F26' }];
      this.pageBoxes = [[]];
      this.pageHasStroke = [false];
      this.pageBgImages = [null];
      this.currentPageIdx = 0;
      this.selectedBoxId = null;
      this.undoStack = [];
      this.redoStack = [];
      if (this.layeredMode && this.directTextId) {
        const ed = document.getElementById(this.directTextId);
        if (ed) ed.innerText = '';
      }
      if (this.canvas && this.ctx) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.drawBackgroundTemplate();
        if (this.layeredMode) this.renderTextBoxesDom();
      }
    }

    addPage() {
      this.saveCurrentPageSnapshot();
      this.pages.push(null);
      this.pageTexts.push({ text: '', color: this.penColor || '#1E1F26' });
      this.pageBoxes.push([]);
      this.selectedBoxId = null;
      this.pageHasStroke.push(false);
      this.pageBgImages.push(null);
      this.currentPageIdx = this.pages.length - 1;
      this.undoStack = [];
      this.redoStack = [];
      this.drawBackgroundAndRestore();
    }

    switchPage(idx) {
      if (idx < 0 || idx >= this.pages.length) return;
      this.saveCurrentPageSnapshot();
      this.currentPageIdx = idx;
      this.selectedBoxId = null;
      this.undoStack = [];
      this.redoStack = [];
      this.drawBackgroundAndRestore();
    }

    hasPageContent(idx) {
      if (!this.layeredMode) return !!this.pages[idx];
      const txt = (this.pageTexts[idx] && this.pageTexts[idx].text || '').trim();
      const boxes = Array.isArray(this.pageBoxes[idx]) ? this.pageBoxes[idx] : [];
      const hasBoxTxt = boxes.some(b => b && String(b.text || '').trim().length > 0);
      return !!(this.pageHasStroke[idx] || txt.length > 0 || hasBoxTxt || this.pageBgImages[idx]);
    }

    async renderCompositePageDataUrl(idx) {
      if (!this.layeredMode) return this.pages[idx] || null;
      if (!this.hasPageContent(idx)) return null;
      const w = (this.canvas && this.canvas.width) ? this.canvas.width : 960;
      const h = (this.canvas && this.canvas.height) ? this.canvas.height : 500;
      const rectW = (this.canvas && this.canvas.getBoundingClientRect().width) || w;
      const scaleRatio = w / Math.max(320, rectW);
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      const loadImg = (src) => new Promise((resolve) => {
        if (!src) { resolve(null); return; }
        const im = new Image();
        // Required so cross-origin signed R2 diary photos do not taint the offscreen canvas on toDataURL()
        if (/^https?:/i.test(String(src))) im.crossOrigin = 'anonymous';
        im.onload = () => resolve(im);
        im.onerror = () => resolve(null);
        im.src = src;
      });
      const bgImgUrl = this.pageBgImages[idx];
      if (bgImgUrl) {
        octx.fillStyle = '#FFFFFF';
        octx.fillRect(0, 0, w, h);
        const bgIm = await loadImg(bgImgUrl);
        if (bgIm) {
          const ratio = Math.min(w / bgIm.width, h / bgIm.height);
          const nw = bgIm.width * ratio;
          const nh = bgIm.height * ratio;
          octx.drawImage(bgIm, (w - nw) / 2, (h - nh) / 2, nw, nh);
        }
      } else {
        this.drawPaperBackgroundToCtx(octx, w, h, this.bgStyle || 'lined', scaleRatio);
      }
      this.drawDirectTextToCtx(octx, w, h, this.pageTexts[idx], scaleRatio);
      this.drawTextBoxesToCtx(octx, w, h, this.pageBoxes[idx], scaleRatio);
      if (idx === this.currentPageIdx && this.canvas && this.pageHasStroke[idx]) {
        octx.drawImage(this.canvas, 0, 0, w, h);
      } else if (this.pages[idx]) {
        const stIm = await loadImg(this.pages[idx]);
        if (stIm) octx.drawImage(stIm, 0, 0, w, h);
      }
      let out = off.toDataURL('image/webp', 0.82);
      if (!out.startsWith('data:image/webp')) out = off.toDataURL('image/png');
      if (out.length > 350000) {
        const lighter = off.toDataURL('image/webp', 0.65);
        if (lighter.startsWith('data:image/webp')) out = lighter;
      }
      return out;
    }

    async exportAllNonEmptyPagesAsync() {
      this.saveCurrentPageSnapshot();
      if (!this.layeredMode) return this.pages.filter(Boolean);
      const out = [];
      for (let i = 0; i < this.pages.length; i++) {
        if (!this.hasPageContent(i)) continue;
        const url = await this.renderCompositePageDataUrl(i);
        if (url) out.push(url);
      }
      return out;
    }

    exportCurrentCompositeSync() {
      this.saveCurrentPageSnapshot();
      if (!this.layeredMode) return this.pages[this.currentPageIdx] || null;
      if (!this.hasPageContent(this.currentPageIdx)) return null;
      const w = (this.canvas && this.canvas.width) ? this.canvas.width : 960;
      const h = (this.canvas && this.canvas.height) ? this.canvas.height : 500;
      const rectW = (this.canvas && this.canvas.getBoundingClientRect().width) || w;
      const scaleRatio = w / Math.max(320, rectW);
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      this.drawPaperBackgroundToCtx(octx, w, h, this.bgStyle || 'lined', scaleRatio);
      this.drawDirectTextToCtx(octx, w, h, this.pageTexts[this.currentPageIdx], scaleRatio);
      this.drawTextBoxesToCtx(octx, w, h, this.pageBoxes[this.currentPageIdx], scaleRatio);
      if (this.canvas && this.pageHasStroke[this.currentPageIdx]) {
        octx.drawImage(this.canvas, 0, 0, w, h);
      }
      let out = off.toDataURL('image/webp', 0.82);
      if (!out.startsWith('data:image/webp')) out = off.toDataURL('image/png');
      return out;
    }

    exportAllNonEmptyPages() {
      this.saveCurrentPageSnapshot();
      if (!this.layeredMode) return this.pages.filter(Boolean);
      const cur = this.exportCurrentCompositeSync();
      return cur ? [cur] : [];
    }
  }

  window.PenTabletWhiteboard = PenTabletWhiteboard;
  const mainWhiteboard = new PenTabletWhiteboard('teacher-wb-canvas', {
    directTextId: 'teacher-wb-text-editor',
    stageId: 'teacher-wb-stage'
  });
  let studioReviewDrawerOpen = false;
  let wbSettingsPopoverOpen = false;
  let activeAnnotatingDiaryId = null;

  const STUDIO_TEXTBOOK_OPTIONS = [
    { label: '📖 横にテキストを表示しない（黒板のみ広く使う）', url: '' },
    { label: 'Pre-Stage: ひらがな・カタカナ・発音ルール', url: '00_Pre-Stage/PreStage_BasicRules.html' },
    { label: 'Stage 1 - Lesson 1: わたしは〜です（自己紹介）', url: '01_Stage1/Stage1-Lesson1.html' },
    { label: 'Stage 1 - Lesson 2: これ・それ・あれ', url: '01_Stage1/Stage1-Lesson2.html' },
    { label: 'Stage 1 - Lesson 3: ここ・そこ・あそこ', url: '01_Stage1/Stage1-Lesson3.html' },
    { label: 'Stage 1 - Lesson 4: 時間・曜日・動詞ます', url: '01_Stage1/Stage1-Lesson4.html' },
    { label: 'Stage 2 - Lesson 1〜4（買い物・日常行動）', url: '02_Stage2/Stage2-Lesson1.html' },
    { label: 'Stage 2 - Lesson 2', url: '02_Stage2/Stage2-Lesson2.html' },
    { label: 'Stage 2 - Lesson 3', url: '02_Stage2/Stage2-Lesson3.html' },
    { label: 'Stage 2 - Lesson 4', url: '02_Stage2/Stage2-Lesson4.html' },
    { label: 'Stage 3 - Lesson 1（移動・スケジュール）', url: '03_Stage3/Stage3-Lesson1.html' },
    { label: 'Stage 3 - Lesson 2', url: '03_Stage3/Stage3-Lesson2.html' },
    { label: 'Stage 3 - Lesson 3', url: '03_Stage3/Stage3-Lesson3.html' },
    { label: 'Stage 3 - Lesson 4', url: '03_Stage3/Stage3-Lesson4.html' },
    { label: 'Stage 3 - Lesson 5', url: '03_Stage3/Stage3-Lesson5.html' },
    { label: 'Stage 4 - Lesson 1（授受・形容詞）', url: '04_Stage4/Stage4-Lesson1.html' },
    { label: 'Stage 4 - Lesson 2', url: '04_Stage4/Stage4-Lesson2.html' },
    { label: 'Stage 4 - Lesson 3', url: '04_Stage4/Stage4-Lesson3.html' },
    { label: 'Stage 4 - Lesson 4', url: '04_Stage4/Stage4-Lesson4.html' },
    { label: 'Stage 4 - Lesson 5', url: '04_Stage4/Stage4-Lesson5.html' },
    { label: 'Stage 5 - Lesson 1（好き・欲しい・あります/います）', url: '05_Stage5/Stage5-Lesson1.html' },
    { label: 'Stage 5 - Lesson 2', url: '05_Stage5/Stage5-Lesson2.html' },
    { label: 'Stage 5 - Lesson 3', url: '05_Stage5/Stage5-Lesson3.html' },
    { label: 'Stage 6 - Lesson 1（数量詞・て形基礎）', url: '06_Stage6/Stage6-Lesson1.html' },
    { label: 'Stage 6 - Lesson 2', url: '06_Stage6/Stage6-Lesson2.html' },
    { label: 'Stage 6 - Lesson 3', url: '06_Stage6/Stage6-Lesson3.html' },
    { label: 'Stage 6 - Lesson 4', url: '06_Stage6/Stage6-Lesson4.html' },
    { label: 'Stage 7 - Lesson 1（て形応用・ない形）', url: '07_Stage7/Stage7-Lesson1.html' },
    { label: 'Stage 7 - Lesson 2', url: '07_Stage7/Stage7-Lesson2.html' },
    { label: 'Stage 7 - Lesson 3', url: '07_Stage7/Stage7-Lesson3.html' },
    { label: 'Stage 7 - Lesson 4', url: '07_Stage7/Stage7-Lesson4.html' },
    { label: 'Stage 7 - Lesson 5', url: '07_Stage7/Stage7-Lesson5.html' },
    { label: 'Stage 8 - Lesson 1（辞書形・た形・普通形）', url: '08_Stage8/Stage8-Lesson1.html' },
    { label: 'Stage 8 - Lesson 2', url: '08_Stage8/Stage8-Lesson2.html' },
    { label: 'Stage 8 - Lesson 3', url: '08_Stage8/Stage8-Lesson3.html' },
    { label: 'Stage 8 - Lesson 4', url: '08_Stage8/Stage8-Lesson4.html' },
    { label: 'Stage 8 - Lesson 5', url: '08_Stage8/Stage8-Lesson5.html' },
    { label: 'Stage 9 - Lesson 1（引用・連体修飾・条件）', url: '09_Stage9/Stage9-Lesson1.html' },
    { label: 'Stage 9 - Lesson 2', url: '09_Stage9/Stage9-Lesson2.html' },
    { label: 'Stage 9 - Lesson 3', url: '09_Stage9/Stage9-Lesson3.html' },
    { label: 'Stage 10 - Lesson 1（可能・受身・使役・敬語）', url: '10_Stage10/Stage10-Lesson1.html' },
    { label: 'Stage 10 - Lesson 2', url: '10_Stage10/Stage10-Lesson2.html' },
    { label: 'Stage 10 - Lesson 3', url: '10_Stage10/Stage10-Lesson3.html' },
    { label: 'Stage 10 - Lesson 4', url: '10_Stage10/Stage10-Lesson4.html' },
    { label: 'Stage 11 - Lesson 1〜4（目的・授受・複合動詞）', url: '11_Stage11/Stage11-Lesson1.html' },
    { label: 'Stage 11 - Lesson 2', url: '11_Stage11/Stage11-Lesson2.html' },
    { label: 'Stage 11 - Lesson 3', url: '11_Stage11/Stage11-Lesson3.html' },
    { label: 'Stage 11 - Lesson 4', url: '11_Stage11/Stage11-Lesson4.html' },
    { label: 'Stage 12 - Lesson 1（標識と手順・命令/禁止）', url: '12_Stage12/Stage12-Lesson1.html' },
    { label: 'Stage 12 - Lesson 2（〜ところだ・〜たばかり）', url: '12_Stage12/Stage12-Lesson2.html' },
    { label: 'Stage 12 - Lesson 3（〜はずだ・〜のに）', url: '12_Stage12/Stage12-Lesson3.html' },
    { label: 'Stage 12 - Lesson 4（伝聞〜そうだ・ようだ）', url: '12_Stage12/Stage12-Lesson4.html' },
    { label: 'Stage 13 - Lesson 1（受身形① 直接受身）', url: '13_Stage13/Stage13-Lesson1.html' },
    { label: 'Stage 13 - Lesson 2（受身形② 迷惑の受身）', url: '13_Stage13/Stage13-Lesson2.html' },
    { label: 'Stage 13 - Lesson 3（使役形 〜させる）', url: '13_Stage13/Stage13-Lesson3.html' },
    { label: 'Stage 13 - Lesson 4（使役受身・〜させていただけませんか）', url: '13_Stage13/Stage13-Lesson4.html' },
    { label: 'Stage 14 - Lesson 1（敬語全体地図・授受の敬語）', url: '14_Stage14/Stage14-Lesson1.html' },
    { label: 'Stage 14 - Lesson 2（尊敬語）', url: '14_Stage14/Stage14-Lesson2.html' },
    { label: 'Stage 14 - Lesson 3（謙譲語・丁重語）', url: '14_Stage14/Stage14-Lesson3.html' },
    { label: 'Stage 14 - Lesson 4（ビジネス敬語ロールプレイ）', url: '14_Stage14/Stage14-Lesson4.html' },
    { label: 'Stage 14 - Lesson 5（N4総復習① 暮らし・仕事）', url: '14_Stage14/Stage14-Lesson5.html' },
    { label: 'Stage 14 - Lesson 6（N4総復習② 動詞・形容詞）', url: '14_Stage14/Stage14-Lesson6.html' },
    { label: 'Stage 14 - Lesson 7（N4完全卒業テスト）', url: '14_Stage14/Stage14-Lesson7.html' },
    { label: 'JLPT N5 文法マスターテキスト', url: 'jlpt_n5_grammar_textbook.html' },
    { label: 'JLPT N4 文法マスターテキスト', url: 'jlpt_n4_grammar_textbook.html' },
    { label: 'JLPT N3 文法マスターテキスト', url: 'jlpt_n3_grammar_textbook.html' },
    { label: 'JLPT N2 文法マスターテキスト', url: 'jlpt_n2_grammar_textbook.html' },
    { label: 'JLPT N1 文法マスターテキスト', url: 'jlpt_n1_grammar_textbook.html' },
    { label: 'ビジネス敬語道場テキスト', url: 'business_keigo.html' }
  ];

  // =========================================================================
  // 📱 UI STATE & RENDERERS FOR STUDENT VIEW & TEACHER STUDIO
  // =========================================================================
  let selectedReviewId = null;
  let activeReviewSubTab = 'all'; // 'all' | 'vocab' | 'corr'
  let activeBoardSlideIdx = 0;
  let expandedVocabIdxSet = new Set([0]);
  let reviewSearchQuery = '';
  let sidebarViewMode = 'calendar'; // 'calendar' (default) | 'list'
  let calendarYear = new Date().getFullYear();
  let calendarMonth = new Date().getMonth() + 1; // 1..12
  let calendarSelectedDate = ''; // 'YYYY-MM-DD'
  let calendarInitializedForStudent = null;
  let calendarInitializedHasReviews = false;
  let studioTextbookUrl = '';
  let activeHomeworkSubTab = 'tasks'; // 'tasks' | 'diary'
  try {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('hwtab') === 'diary') {
      activeHomeworkSubTab = 'diary';
    }
  } catch (e) {}
  let activeDiaryInputMode = 'photo'; // 'photo' | 'text'
  let stagedStudentDiaryPhoto = null;
  let activeQuizState = {}; // hwId -> { answers: {}, submitted: false }
  let hwSidebarViewMode = 'calendar'; // 'calendar' | 'list'
  let hwCalYear = new Date().getFullYear();
  let hwCalMonth = new Date().getMonth() + 1;
  let hwSelectedDate = '';
  let hwSearchQuery = '';
  let hwTaskFilter = 'all'; // 'all' | 'pending' | 'completed'
  let hwCompletedCollapsed = false;
  let hwDoneExpandedIds = new Set();
  let hwDiaryFilter = 'all'; // 'all' | 'pending'
  let teacherDiarySubmitOpen = false;
  let inlineDiaryEditState = {}; // diaryId -> { correctedText, comment, stamp }
  let wbDiaryReturnDraft = { diaryId: '', comment: '', stamp: '先生の赤ペン添削済' };
  let hwCalendarInitializedKey = null;
  let expandedQuizIds = new Set();
  let wbSidebarViewMode = 'calendar'; // 'calendar' | 'list'
  let wbCalYear = new Date().getFullYear();
  let wbCalMonth = new Date().getMonth() + 1;
  let wbSelectedDate = '';
  let wbSlideIdx = 0;
  let wbSearchQuery = '';
  let wbCalendarInitializedForStudent = null;
  let wbCalendarInitializedHasBoards = false;
  let lightboxMediaRegistry = [];
  let reviewShowFurigana = true;
  let reviewNoteLang = 'both'; // 'both' | 'native' | 'ja'
  let quickMenuState = { open: false, kind: '', targetId: '', confirmDelete: false };
  let editModalState = {
    open: false,
    kind: '',
    targetId: '',
    tab: 'basic',
    confirmDelete: false,
    draft: null,
    jsonError: ''
  };

  function stripLeadingDecorEmoji(str) {
    return String(str || '').replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F]+\s*/u, '').trim();
  }

  function isAutoPlaceholderTitle(rawTitle) {
    const t = stripLeadingDecorEmoji(String(rawTitle || '')).trim();
    if (!t) return true;
    return /^(?:\d{4}-\d{2}-\d{2}\s*)?(?:授業の板書|テキスト授業の板書|のレッスン復習|板書ノート)$/.test(t);
  }

  function normalizeDisplayTitle(rawTitle) {
    const cleaned = stripLeadingDecorEmoji(String(rawTitle || '')).trim();
    if (!cleaned || isAutoPlaceholderTitle(cleaned)) return '';
    return cleaned;
  }

  function hasReviewNoteContent(r) {
    if (!r || typeof r !== 'object' || r.isLegacyArchive) return false;
    if (r.isSample) return true;
    if (r.entryKind === 'board') return false;
    const hasVocab = Array.isArray(r.vocab) && r.vocab.length > 0;
    const hasGrammar = Array.isArray(r.grammar) && r.grammar.length > 0;
    const hasComment = String(r.teacherComment || '').trim().length > 0;
    if (hasVocab || hasGrammar || hasComment) return true;
    const hasBoards = Array.isArray(r.boards) && r.boards.length > 0;
    if (hasBoards) return false;
    return !!(r.entryKind === 'review' || normalizeDisplayTitle(r.title));
  }

  function isBoardOnlyEntry(r) {
    if (!r || typeof r !== 'object') return false;
    return Array.isArray(r.boards) && r.boards.length > 0 && !hasReviewNoteContent(r);
  }

  function resetInlineEditUiState() {
    quickMenuState = { open: false, kind: '', targetId: '', confirmDelete: false };
    editModalState = {
      open: false,
      kind: '',
      targetId: '',
      tab: 'basic',
      confirmDelete: false,
      draft: null,
      jsonError: ''
    };
    inlineDiaryEditState = {};
    hwDiaryFilter = 'all';
    teacherDiarySubmitOpen = false;
    activeAnnotatingDiaryId = null;
    wbDiaryReturnDraft = { diaryId: '', comment: '', stamp: '先生の赤ペン添削済' };
    const root = document.getElementById('lh-edit-modal-root');
    if (root) root.innerHTML = '';
  }

  function buildSingleChunkRedPenDiffHtml(beforeStr, afterStr) {
    const rawBefore = String(beforeStr || '');
    const rawAfter = String(afterStr || '');
    if (!rawBefore) return escapeHtml(rawAfter);
    if (!rawAfter) return escapeHtml(rawBefore);
    if (rawBefore === rawAfter) return escapeHtml(rawAfter);
    const a = Array.from(rawBefore);
    const b = Array.from(rawAfter);
    const m = a.length;
    const n = b.length;
    if (m * n > 60000) {
      // Fallback: prefix/suffix trim + sentence/window diff so long text still highlights edits
      let p = 0;
      const minLen = Math.min(m, n);
      while (p < minLen && a[p] === b[p]) p++;
      let s = 0;
      while (s < (minLen - p) && a[m - 1 - s] === b[n - 1 - s]) s++;
      const preHtml = escapeHtml(a.slice(0, p).join(''));
      const sufHtml = s > 0 ? escapeHtml(a.slice(m - s).join('')) : '';
      const midA = a.slice(p, m - s);
      const midB = b.slice(p, n - s);
      if (midA.length * midB.length <= 60000) {
        return preHtml + buildSingleChunkRedPenDiffHtml(midA.join(''), midB.join('')) + sufHtml;
      }
      const delH = midA.length ? `<span class="lhr-diff-del">${escapeHtml(midA.join(''))}</span>` : '';
      const addH = midB.length ? `<span class="lhr-diff-add">${escapeHtml(midB.join(''))}</span>` : '';
      return preHtml + delH + addH + sufHtml;
    }
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = (a[i] === b[j]) ? (dp[i + 1][j + 1] + 1) : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    let out = '';
    let delBuf = '';
    let addBuf = '';
    const flush = () => {
      if (delBuf) {
        out += `<span class="lhr-diff-del">${escapeHtml(delBuf)}</span>`;
        delBuf = '';
      }
      if (addBuf) {
        out += `<span class="lhr-diff-add">${escapeHtml(addBuf)}</span>`;
        addBuf = '';
      }
    };
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        flush();
        out += escapeHtml(a[i]);
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        delBuf += a[i++];
      } else {
        addBuf += b[j++];
      }
    }
    while (i < m) delBuf += a[i++];
    while (j < n) addBuf += b[j++];
    flush();
    return out;
  }

  function buildDiaryRedPenDiffHtml(beforeStr, afterStr) {
    const rawBefore = String(beforeStr || '');
    const rawAfter = String(afterStr || '');
    if (!rawBefore) return escapeHtml(rawAfter);
    if (!rawAfter) return escapeHtml(rawBefore);
    if (rawBefore === rawAfter) return escapeHtml(rawAfter);
    const aLen = Array.from(rawBefore).length;
    const bLen = Array.from(rawAfter).length;
    if (aLen * bLen <= 60000) {
      return buildSingleChunkRedPenDiffHtml(rawBefore, rawAfter);
    }
    // Chunk long diaries by paragraphs/lines first, then by Japanese sentence punctuation (FIX-272)
    const splitChunks = (txt) => {
      const lines = txt.split(/(\r?\n)/);
      if (lines.length > 1) return lines;
      return txt.split(/(?<=[。！？!?])/).filter(Boolean);
    };
    const bChunks = splitChunks(rawBefore);
    const aChunks = splitChunks(rawAfter);
    if (bChunks.length === 1 && aChunks.length === 1) {
      return buildSingleChunkRedPenDiffHtml(rawBefore, rawAfter);
    }
    const maxLen = Math.max(bChunks.length, aChunks.length);
    let html = '';
    for (let k = 0; k < maxLen; k++) {
      const bc = bChunks[k] || '';
      const ac = aChunks[k] || '';
      if (bc === ac) html += escapeHtml(ac);
      else html += buildSingleChunkRedPenDiffHtml(bc, ac);
    }
    return html;
  }

  function registerLightboxMedia(src, title, downloadName) {
    const idx = lightboxMediaRegistry.length;
    lightboxMediaRegistry.push({ src: String(src || ''), title: String(title || ''), downloadName: String(downloadName || 'image.webp') });
    return idx;
  }

  function isReviewUiEn() {
    try {
      if (window.AppAuth && typeof window.AppAuth.getUiLang === 'function') {
        return window.AppAuth.getUiLang() === 'en';
      }
      return localStorage.getItem('haku_ui_lang') === 'en';
    } catch (e) {
      return false;
    }
  }

  const LH_LINE_ICONS = {
    calendar: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    list: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
    search: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    volume: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    layers: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    arrowRight: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    chevLeft: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    chevRight: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    book: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    edit: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    arrowDown: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>',
    trash: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>',
    starOutline: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    starFilled: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    camera: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    type: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
    expand: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
    download: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    chevDown: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    clipboard: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>',
    clipboardSm: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>',
    board: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    boardSm: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    editDoc: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    close: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    closeSm: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    plus: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    sliders: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
    code: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>'
  };

  function ensureReviewV2Styles() {
    if (document.getElementById('lh-review-v2-styles')) return;
    const st = document.createElement('style');
    st.id = 'lh-review-v2-styles';
    st.textContent = `
      /* Lesson Review v4 (FIX-207: 1-Row Clear Sky Hero #EBF5FF + White Card CTA + V1 Ultra-Sheer Sky #FAFCFF VOCAB w/ Vertical Divider + Soft Sakura ② PHRASE + Unified No-Today Calendar) */
      .lhr-hide-furi ruby rt { display: none !important; }
      .lhr-title-hero {
        background: #EBF5FF; border: 1px solid #BFDCFA; color: #1F3B5C;
        padding: 12px 16px; margin-bottom: 12px;
        display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
      }
      .lhr-hero-left {
        display: flex; align-items: center; gap: 12px; flex-wrap: wrap; min-width: 0; flex: 1;
      }
      .lhr-date-badge {
        display: inline-flex; align-items: center; background: #FFFFFF; border: 1px solid #B6D7F8; color: #1E5A99; border-radius: 2px;
        font-size: 12px; font-weight: 800; padding: 3px 9px; font-variant-numeric: tabular-nums; flex-shrink: 0;
      }
      .lhr-hero-title {
        font-size: 15px; font-weight: 800; color: #223A61; margin: 0;
        line-height: 1.35; letter-spacing: -0.01em;
      }
      /* Teacher-only inline pen icon, Quick Menu popover & Zero-Red 2-Column Edit Modal (FIX-256) */
      .lhr-pen-wrap {
        position: relative; display: inline-flex; align-items: center; flex-shrink: 0;
      }
      .lhr-pen-btn {
        display: inline-flex; align-items: center; justify-content: center;
        width: 28px; height: 28px; border-radius: 2px; border: 1px solid transparent;
        background: transparent; color: #4A6D92; cursor: pointer; flex-shrink: 0;
        transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
        padding: 0;
      }
      .lhr-pen-btn:hover, .lhr-pen-btn.is-open {
        background: #FFFFFF; border-color: #9CC5F0; color: #1E5A99;
        box-shadow: 0 1px 2px rgba(30, 90, 153, 0.08);
      }
      .lhr-pen-btn:focus-visible { outline: 2px solid #1E5A99; outline-offset: 1px; }
      .lhr-qm-popover {
        position: absolute; top: calc(100% + 8px); left: 0;
        width: 304px; max-width: calc(100vw - 32px);
        background: #FFFFFF; border: 1px solid #D8E0EA; border-radius: 3px;
        box-shadow: 0 10px 28px rgba(15, 23, 42, 0.10), 0 2px 6px rgba(15, 23, 42, 0.04);
        z-index: 6000; text-align: left; color: #1E293B;
      }
      .lhr-qm-top { padding: 12px 12px 11px; }
      .lhr-qm-label { font-size: 12px; font-weight: 700; color: #475569; margin-bottom: 7px; }
      .lhr-qm-row { display: flex; gap: 6px; align-items: center; }
      .lhr-qm-input-wrap { position: relative; flex: 1; min-width: 0; display: flex; align-items: center; }
      .lhr-qm-input {
        width: 100%; height: 34px; background: #F8FAFC; border: 1px solid #D5DEE8; border-radius: 2px;
        padding: 0 26px 0 10px; font-size: 13px; color: #1E293B; font-family: inherit; outline: none;
        box-sizing: border-box;
      }
      .lhr-qm-input::placeholder { color: #94A3B8; }
      .lhr-qm-input:focus { background: #FFFFFF; border-color: #2F4066; box-shadow: 0 0 0 2px rgba(47, 64, 102, 0.10); }
      .lhr-qm-clear-x {
        position: absolute; right: 5px; width: 20px; height: 20px; border: none; background: transparent;
        color: #94A3B8; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; border-radius: 2px; padding: 0;
      }
      .lhr-qm-clear-x:hover { color: #334155; background: #E2E8F0; }
      .lhr-qm-save-btn {
        height: 34px; padding: 0 13px; background: #2F4066; color: #FFFFFF; border: 1px solid #2F4066;
        border-radius: 2px; font-size: 12.5px; font-weight: 700; cursor: pointer; white-space: nowrap; flex-shrink: 0; font-family: inherit;
      }
      .lhr-qm-save-btn:hover { background: #22304F; }
      .lhr-qm-divider { height: 1px; background: #EEF2F6; }
      .lhr-qm-actions { padding: 5px; }
      .lhr-qm-item {
        width: 100%; height: 38px; padding: 0 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px;
        background: transparent; border: none; border-radius: 2px; color: #1E293B; font-size: 13px; font-weight: 600;
        cursor: pointer; white-space: nowrap; font-family: inherit; text-align: left;
      }
      .lhr-qm-item:hover { background: #F4F7FB; }
      .lhr-qm-item.is-muted { color: #64748B; }
      .lhr-qm-item.is-muted:hover { background: #F1F5F9; color: #1E293B; }
      .lhr-qm-confirm {
        margin: 5px 3px 3px; padding: 11px 12px; background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 2px;
      }
      .lhr-ed-overlay {
        position: fixed; inset: 0; background: rgba(15, 23, 42, 0.34); backdrop-filter: blur(2px);
        z-index: 100090; display: flex; align-items: center; justify-content: center; padding: 16px;
        box-sizing: border-box;
      }
      .lhr-ed-shell {
        width: 100%; max-width: 720px; height: 540px; max-height: 88vh;
        background: #FFFFFF; color: #1E293B; border: 1px solid #D5DEE8; border-radius: 3px;
        box-shadow: 0 22px 54px rgba(15, 23, 42, 0.18); display: flex; flex-direction: column;
        overflow: hidden; position: relative; box-sizing: border-box;
      }
      .lhr-ed-head {
        padding: 13px 18px; border-bottom: 1px solid #E5EAF2; display: flex; align-items: center;
        justify-content: space-between; flex-shrink: 0; background: #FFFFFF;
      }
      .lhr-ed-body { display: flex; flex: 1; min-height: 0; }
      .lhr-ed-nav {
        width: 176px; flex-shrink: 0; background: #F8FAFC; border-right: 1px solid #E5EAF2;
        padding: 12px 10px; display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box;
      }
      .lhr-ed-nav-list { display: flex; flex-direction: column; gap: 3px; }
      .lhr-ed-nav-btn {
        width: 100%; padding: 8px 11px; border: none; background: transparent; border-radius: 2px;
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        font-size: 12.5px; font-weight: 600; color: #475569; cursor: pointer; text-align: left; font-family: inherit;
      }
      .lhr-ed-nav-btn:hover { background: #EEF2F7; color: #1E293B; }
      .lhr-ed-nav-btn.active {
        background: #FFFFFF; color: #2F4066; font-weight: 700;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); outline: 1px solid #DCE4EE;
      }
      .lhr-ed-main {
        flex: 1; min-width: 0; padding: 20px 22px; overflow-y: auto; box-sizing: border-box;
      }
      .lhr-ed-foot {
        padding: 12px 18px; border-top: 1px solid #E5EAF2; background: #FFFFFF; flex-shrink: 0;
        display: flex; align-items: center; justify-content: flex-end; gap: 8px;
      }
      .lhr-ed-input, .lhr-ed-textarea {
        width: 100%; background: #FFFFFF; border: 1px solid #D5DEE8; border-radius: 2px;
        padding: 8px 11px; font-size: 13px; color: #1E293B; font-family: inherit; outline: none; box-sizing: border-box;
      }
      .lhr-ed-input::placeholder, .lhr-ed-textarea::placeholder { color: #94A3B8; }
      .lhr-ed-input:focus, .lhr-ed-textarea:focus {
        border-color: #2F4066; box-shadow: 0 0 0 2px rgba(47, 64, 102, 0.09);
      }
      .lhr-ed-btn-primary {
        background: #2F4066; color: #FFFFFF; border: 1px solid #2F4066; border-radius: 2px;
        padding: 7px 16px; font-size: 12.5px; font-weight: 700; cursor: pointer;
        display: inline-flex; align-items: center; gap: 6px; font-family: inherit;
      }
      .lhr-ed-btn-primary:hover { background: #22304F; }
      .lhr-ed-btn-ghost {
        background: #FFFFFF; color: #475569; border: 1px solid #D5DEE8; border-radius: 2px;
        padding: 7px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer;
        display: inline-flex; align-items: center; gap: 6px; font-family: inherit;
      }
      .lhr-ed-btn-ghost:hover { background: #F8FAFC; border-color: #94A3B8; color: #1E293B; }
      .lhr-ed-btn-del-quiet {
        background: transparent; color: #64748B; border: 1px solid transparent; border-radius: 2px;
        padding: 7px 10px; font-size: 12.5px; font-weight: 600; cursor: pointer;
        display: inline-flex; align-items: center; gap: 7px; font-family: inherit; width: 100%; justify-content: flex-start;
      }
      .lhr-ed-btn-del-quiet:hover { background: #EEF2F7; color: #1E293B; }
      .lhr-ed-btn-del-confirm {
        background: #334155; color: #FFFFFF; border: 1px solid #334155; border-radius: 2px;
        padding: 7px 14px; font-size: 12.5px; font-weight: 700; cursor: pointer; font-family: inherit;
      }
      .lhr-ed-btn-del-confirm:hover { background: #1E293B; }
      .lhr-ed-confirm-backdrop {
        position: absolute; inset: 0; background: rgba(15, 23, 42, 0.28); backdrop-filter: blur(1px);
        display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 20;
      }
      .lhr-ed-confirm-box {
        width: 100%; max-width: 370px; background: #FFFFFF; border: 1px solid #CBD5E1;
        border-radius: 3px; padding: 20px; box-shadow: 0 16px 38px rgba(15, 23, 42, 0.18);
      }
      .lhr-hero-cta {
        background: #FFFFFF; color: #1E5A99; border: 1px solid #B6D7F8; border-radius: 2px;
        padding: 7px 14px; font-size: 12.5px; font-weight: 700; text-decoration: none;
        display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; flex-shrink: 0;
        transition: all 0.14s ease;
      }
      .lhr-hero-cta:hover { background: #F5FAFF; border-color: #1E5A99; }
      .lhr-comment-yellow {
        background: #FFFDF7; border: 1px solid #E8DEC0; color: #5C4618;
        border-radius: 0; padding: 11px 16px; margin-bottom: 14px; font-size: 13px; line-height: 1.68;
      }
      .lhr-comment-badge {
        display: inline-block; background: #FFFFFF; border: 1px solid #E8DEC0; color: #6D5116;
        font-size: 12px; font-weight: 800; padding: 1px 9px; border-radius: 2px; margin-right: 8px;
      }
      .lhr-nav-bar {
        display: flex; align-items: center; justify-content: space-between; gap: 12px;
        flex-wrap: wrap; border-bottom: 1px solid #DDE2EB; margin-bottom: 18px;
      }
      .lhr-u-tabs {
        display: flex; align-items: center; gap: 20px; overflow-x: auto; overflow-y: hidden; -webkit-overflow-scrolling: touch; scrollbar-width: none;
      }
      .lhr-u-tabs::-webkit-scrollbar { display: none; }
      .lhr-u-tab {
        background: transparent; border: none; border-bottom: 2px solid transparent;
        padding: 10px 2px; margin-bottom: -1px; font-size: 13px; font-weight: 600;
        color: #667085; cursor: pointer; white-space: nowrap; font-family: inherit;
        transition: color 0.14s ease, border-color 0.14s ease;
      }
      .lhr-u-tab:hover { color: #181D27; }
      .lhr-u-tab.active { color: #181D27; font-weight: 700; border-bottom-color: #1E5A99; }
      .lhr-u-tab.is-corr.active { border-bottom-color: #CC7D93; }
      .lhr-u-tab:focus:not(:focus-visible), .lhr-audio-btn:focus:not(:focus-visible), .lhr-lang-btn:focus:not(:focus-visible), .lhr-flat-switch:focus:not(:focus-visible) {
        outline: none; box-shadow: none;
      }
      .lhr-opt-group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-bottom: 8px; }
      .lhr-furi-pill {
        display: inline-flex; align-items: center; gap: 7px; padding: 4px 9px; border-radius: 2px;
        background: #FFFFFF; border: 1px solid #DDE2EB; font-size: 12px; font-weight: 700; color: #344054;
        cursor: pointer; user-select: none;
      }
      .lhr-flat-switch {
        position: relative; display: inline-flex; align-items: center; width: 34px; height: 20px;
        border-radius: 9999px; border: none; cursor: pointer; padding: 0; flex-shrink: 0;
        transition: background-color 0.18s ease;
      }
      .lhr-flat-switch.is-on { background: #283655; }
      .lhr-flat-switch.is-off { background: #CBD5E1; }
      .lhr-flat-switch-thumb {
        position: absolute; top: 2px; left: 0; width: 16px; height: 16px; border-radius: 9999px;
        background: #FFFFFF; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.22);
        transition: transform 0.18s cubic-bezier(0.4, 0, 0.2, 1);
      }
      .lhr-flat-switch.is-on .lhr-flat-switch-thumb { transform: translateX(16px); }
      .lhr-flat-switch.is-off .lhr-flat-switch-thumb { transform: translateX(2px); }
      .lhr-lang-seg {
        display: inline-flex; background: #F4F6F9; border: 1px solid #DDE2EB; border-radius: 2px; padding: 2px; gap: 2px;
      }
      .lhr-lang-btn {
        border: none; background: transparent; color: #667085; font-size: 12px; font-weight: 600;
        padding: 4px 9px; border-radius: 2px; cursor: pointer; font-family: inherit;
      }
      .lhr-lang-btn.active { background: #FFFFFF; color: #181D27; font-weight: 700; box-shadow: 0 1px 2px rgba(15,23,42,0.08); }
      .lhr-sec-head {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        flex-wrap: wrap; margin-bottom: 9px;
      }
      .lhr-sec-head-left { display: flex; align-items: center; gap: 8px; }
      .lhr-sec-head-actions { display: inline-flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .lhr-pill-vocab {
        background: #EEF5FF; color: #26548A; border: 1px solid #C5DAF5; font-size: 11.5px; font-weight: 800;
        padding: 1px 8px; border-radius: 2px; letter-spacing: 0.03em;
      }
      .lhr-pill-phrase {
        background: #FBEBF0; color: #A34E67; border: 1px solid #EBC2CE; font-size: 11.5px; font-weight: 800;
        padding: 1px 8px; border-radius: 2px; letter-spacing: 0.03em;
      }
      .lhr-sec-h3 { font-size: 14.5px; font-weight: 800; color: #283655; margin: 0; }
      .lhr-sec-h3.is-phrase { color: #283655; }
      .lhr-sec-link {
        background: none; border: none; color: #26548A; font-size: 12px; font-weight: 700;
        cursor: pointer; display: inline-flex; align-items: center; gap: 4px; font-family: inherit; padding: 0;
      }
      .lhr-sec-link:hover { text-decoration: underline; }
      .lhr-sec-link.is-pink { color: #A34E67; }
      .lhr-vocab-box { border: 1px solid #CEDEF2; border-radius: 0; overflow: hidden; background: #FAFCFF; }
      .lhr-v1-row {
        display: grid; grid-template-columns: 205px minmax(0, 1fr) 82px; align-items: stretch;
        border-bottom: 1px solid #E7EFF9; background: #FAFCFF; transition: background-color 0.14s ease;
      }
      .lhr-v1-row:hover { background: #F4F9FF; }
      .lhr-v1-row:last-child { border-bottom: none; }
      .lhr-v1-cell-word {
        padding: 13px 16px; border-right: 1px solid #E8F0FA;
        display: flex; flex-direction: column; justify-content: center; min-width: 0;
      }
      .lhr-v1-cell-mean {
        padding: 13px 16px; display: flex; flex-direction: column; justify-content: center; min-width: 0;
      }
      .lhr-v1-cell-audio {
        padding: 10px 14px 10px 4px; display: flex; align-items: center; justify-content: flex-end; gap: 6px;
      }
      .lhr-save-btn {
        background: #FFFFFF; border: 1px solid #C5DAF5; color: #26548A; width: 28px; height: 28px;
        border-radius: 2px; display: inline-flex; align-items: center; justify-content: center;
        cursor: pointer; flex-shrink: 0; transition: all 0.14s ease; padding: 0;
      }
      .lhr-save-btn:hover { background: #FFFDF5; border-color: #EAD896; color: #C9A43B; }
      .lhr-save-btn.is-saved { background: #FFFDF4; border-color: #EFE0A6; color: #E8C55A; }
      .lhr-save-btn.is-saved:hover { background: #FEF9E6; border-color: #E5CE7A; color: #DFB740; }
      .lhr-save-pill {
        background: #FFFFFF; border: 1px solid #C5DAF5; color: #26548A; height: 28px;
        padding: 0 10px; border-radius: 2px; display: inline-flex; align-items: center; gap: 5px;
        font-size: 11.5px; font-weight: 700; cursor: pointer; flex-shrink: 0; white-space: nowrap;
        font-family: inherit; transition: all 0.14s ease;
      }
      .lhr-save-pill:hover { background: #FFFDF5; border-color: #EAD896; color: #8A7132; }
      .lhr-save-pill.is-saved { background: #FFFDF3; border-color: #EFE0A6; color: #8A7132; }
      .lhr-save-pill.is-saved svg { color: #E8C55A; }
      .lhr-save-pill.is-saved:hover { background: #FEF9E6; border-color: #E5CE7A; }
      .lhr-word-jump-btn {
        background: none; border: none; padding: 0; text-align: left;
        font-size: 16px; font-weight: 800; color: #223A61; line-height: 1.28;
        text-decoration: none; cursor: pointer; font-family: inherit;
      }
      .lhr-word-jump-btn:hover { color: #1E5A99; }
      .lhr-v1-read { font-size: 12px; font-weight: 600; color: #677E9E; margin-top: 2px; }
      .lhr-v1-native { font-size: 14px; font-weight: 700; color: #181D27; line-height: 1.35; overflow-wrap: anywhere; }
      .lhr-v1-en { font-size: 12px; font-weight: 500; color: #667085; margin-top: 2px; overflow-wrap: anywhere; }
      .lhr-audio-btn {
        background: #FFFFFF; border: 1px solid #C5DAF5; color: #26548A; width: 28px; height: 28px;
        border-radius: 2px; display: inline-flex; align-items: center; justify-content: center;
        cursor: pointer; flex-shrink: 0; transition: all 0.14s ease;
      }
      .lhr-audio-btn:hover { background: #EEF5FF; border-color: #26548A; color: #1E5A99; }
      .lhr-audio-btn.is-pink { border-color: #EBC5D0; color: #A34E67; }
      .lhr-audio-btn.is-pink:hover { background: #FBEBF0; border-color: #A34E67; }
      .lhr-corr-box { border: 1px solid #F1CFD8; border-radius: 0; overflow: hidden; background: #FFFCFD; }
      .lhr-corr-row {
        padding: 13px 16px; border-bottom: 1px solid #F7E2E8;
        display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
      }
      .lhr-corr-row:last-child { border-bottom: none; }
      .lhr-pair-stack { display: flex; flex-direction: column; gap: 7px; min-width: 0; flex: 1; }
      .lhr-pair-line { display: flex; align-items: baseline; gap: 9px; flex-wrap: wrap; }
      .lhr-badge-before {
        display: inline-flex; align-items: center; justify-content: center; min-width: 62px;
        padding: 2px 9px; border-radius: 2px; font-size: 12px; font-weight: 800; flex-shrink: 0;
        background: #F1F5F9; border: 1px solid #CBD5E1; color: #475569; line-height: 1.35;
      }
      .lhr-badge-after {
        display: inline-flex; align-items: center; justify-content: center; min-width: 62px;
        padding: 2px 9px; border-radius: 2px; font-size: 12px; font-weight: 800; flex-shrink: 0;
        background: #FBEBF0; border: 1px solid #E7B8C6; color: #A34E67; line-height: 1.35;
      }
      .lhr-before-text { font-size: 13.5px; font-weight: 500; color: #64748B; line-height: 1.55; text-decoration: none; }
      .lhr-after-text { font-size: 15px; font-weight: 800; color: #181D27; line-height: 1.55; }
      .lhr-detail-stack { display: flex; flex-direction: column; gap: 14px; margin-bottom: 24px; }
      .lhr-word-card {
        background: #FFFFFF; border: 1px solid #CEDEF2; border-radius: 0; overflow: hidden; box-shadow: none;
      }
      .lhr-word-card-head {
        background: #F2F8FF; border-bottom: 1px solid #DCE9F9; padding: 12px 16px;
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
      }
      .lhr-word-num {
        background: #FFFFFF; border: 1px solid #C5DAF5; color: #26548A; font-size: 12px; font-weight: 800;
        padding: 1px 7px; border-radius: 2px; font-variant-numeric: tabular-nums;
      }
      .lhr-word-card-body { padding: 14px 16px; display: flex; flex-direction: column; gap: 11px; font-size: 13px; }
      .lhr-ex-item { background: #F8F9FB; border: 1px solid #E5EBF3; border-radius: 0; padding: 11px 13px; }
      .lhr-note-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
      .lhr-note-ja { background: #FFFFFF; border: 1px solid #DDE2EB; border-radius: 0; padding: 10px 12px; line-height: 1.65; }
      .lhr-note-sub { background: #FAFBFD; border: 1px solid #DDE2EB; border-radius: 0; padding: 10px 12px; line-height: 1.65; }
      .lhr-cmp-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 8px; }
      .lhr-cmp-card { background: #FFFFFF; border: 1px solid #DDE2EB; border-radius: 0; padding: 8px 10px; font-size: 12px; }
      .lhr-corr-detail-card {
        background: #FFFCFD; border: 1px solid #F1CFD8; border-radius: 0; padding: 15px 18px; box-shadow: none;
      }
      .lhr-corr-why-grid {
        margin-top: 11px; padding-top: 10px; border-top: 1px dashed #F1CFD8;
        display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; font-size: 13px; line-height: 1.65;
      }
      /* Unified No-Today Calendar inside Lesson Review Sidebar (synced with FIX-195/197/198) */
      .lhr-uni-cal {
        background: #FFFFFF; border: 1px solid #DDE2EB; border-radius: 2px;
        padding: 11px; margin-bottom: 10px; display: flex; flex-direction: column; gap: 7px;
      }
      .lhr-uni-cal-head { display: flex; align-items: center; justify-content: space-between; gap: 4px; }
      .lhr-uni-cal-month { display: flex; align-items: center; gap: 5px; color: #1E4976; font-size: 12.5px; font-weight: 800; }
      .lhr-uni-cal-nav {
        width: 24px; height: 24px; border: none; background: transparent; color: #64748B;
        border-radius: 4px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0;
      }
      .lhr-uni-cal-nav:hover { background: #F1F5F9; color: #0F172A; }
      .lhr-uni-cal-dow { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px; text-align: center; }
      .lhr-uni-cal-dow span { font-size: 11.5px; font-weight: 700; color: #94A3B8; line-height: 1.3; }
      .lhr-uni-cal-dow span.sun { color: #C06C84; }
      .lhr-uni-cal-dow span.sat { color: #5B82A6; }
      .lhr-uni-cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }
      .lhr-uni-cal-empty { height: 27px; }
      .lhr-uni-cal .lhr-uni-cal-cell {
        min-height: 27px; height: 27px; width: 100%; border-radius: 5px; border: none !important;
        display: flex; align-items: center; justify-content: center; flex-direction: row;
        font-size: 12px; font-variant-numeric: tabular-nums; cursor: pointer; padding: 0;
        transition: background 0.12s, color 0.12s, box-shadow 0.12s;
      }
      .lhr-uni-cal .lhr-uni-cal-cell.unsaved { background: transparent; color: #94A3B8; font-weight: 500; box-shadow: none; }
      .lhr-uni-cal .lhr-uni-cal-cell.unsaved:hover { background: #F1F5F9; color: #475569; }
      .lhr-uni-cal .lhr-uni-cal-cell.saved {
        background: #EDF7F9; color: #0F6B7D; font-weight: 700;
        box-shadow: inset 0 0 0 1.25px #8ECDD9;
      }
      .lhr-uni-cal .lhr-uni-cal-cell.saved:hover { background: #DDF1F5; box-shadow: inset 0 0 0 1.25px #6DBFCC; }
      .lhr-uni-cal .lhr-uni-cal-cell.selected {
        background: #3B6E9C !important; color: #FFFFFF !important; font-weight: 800;
        border: none !important;
        box-shadow: 0 0 0 2px #BFD3E8 !important;
      }
      .lhr-uni-cal-foot {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        padding-top: 7px; border-top: 1px solid #F1F5F9; font-size: 11.5px; flex-wrap: wrap;
      }
      .lhr-uni-cal-legend { display: inline-flex; align-items: center; gap: 5px; color: #64748B; font-weight: 600; }
      .lhr-uni-cal-swatch {
        width: 10px; height: 10px; border-radius: 2px;
        background: #EDF7F9; border: 1.25px solid #8ECDD9; display: inline-block; flex-shrink: 0;
      }
      .lhr-uni-cal-badge {
        background: #EDF7F9; color: #0F6B7D; border: 1px solid #BCE2EA;
        font-size: 11.5px; font-weight: 700; padding: 1px 7px; border-radius: 4px;
        white-space: nowrap; font-variant-numeric: tabular-nums;
      }
      .lhr-title-hero, .lhr-comment-yellow, .lhr-word-card, .lhr-corr-detail-card, .lhr-vocab-box, .lhr-corr-box,
      .lhr-hw-hero, .lhr-hw-card, .lhr-diary-box, .lhr-diary-entry, .lhr-empty-clean, .lhr-wb-stage {
        max-width: 100%; box-sizing: border-box;
      }
      /* Homework & Whiteboard Unified Plan A Styles (FIX-216: Yellow Hero Only on Homework; Blue Calendar/Cards/Empty Unified) */
      .lhr-hw-hero {
        background: #FEF9E7; border: 1px solid #EAD69A; color: #5C4618;
        padding: 11px 16px; margin-bottom: 12px;
        display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
      }
      .lhr-hw-hero-badge {
        display: inline-flex; align-items: center; background: #FFFFFF; border: 1px solid #E5CB80; color: #7A5610; border-radius: 2px;
        font-size: 12px; font-weight: 800; padding: 3px 9px; font-variant-numeric: tabular-nums; flex-shrink: 0;
      }
      .lhr-hw-hero-title {
        font-size: 17px; font-weight: 800; color: #5C4618; margin: 0; line-height: 1.35; letter-spacing: -0.01em;
      }
      .lhr-hw-hero-cta {
        background: #FFFFFF; color: #7A5610; border: 1px solid #E5CB80; border-radius: 2px;
        padding: 6px 13px; font-size: 12px; font-weight: 700; text-decoration: none;
        display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; flex-shrink: 0; cursor: pointer; font-family: inherit;
        transition: all 0.14s ease;
      }
      .lhr-hw-hero-cta:hover { background: #FFFDF5; border-color: #C7A348; }
      .lhr-hw-card {
        background: #FFFFFF; border: 1px solid #CEDEF2; border-radius: 0; overflow: hidden;
      }
      .lhr-hw-card.is-done {
        background: #FAFDFB; border-color: #CBE5DA;
      }
      .lhr-hw-hero-progress {
        font-size: 12px; font-weight: 700; color: #8A7132; opacity: 0.88; font-variant-numeric: tabular-nums;
      }
      .lhr-hw-tab-pill {
        display: inline-flex; align-items: center; justify-content: center;
        border-radius: 999px; font-size: 11px; font-weight: 800; padding: 0 7px; line-height: 1.55;
        font-variant-numeric: tabular-nums; border: 1px solid transparent;
      }
      .lhr-hw-tab-pill.is-todo { background: #FEF3C7; color: #8C6A1B; border-color: #EFE0A6; }
      .lhr-hw-tab-pill.is-done { background: #EDF8F3; color: #1F6E52; border-color: #BDE3D3; }
      .lhr-hw-tab-pill.is-pink { background: #FCF6F8; color: #946174; border-color: #E9D6DD; }
      .lhr-hw-tab-pill.is-neutral { background: #F1F5F9; color: #475467; border-color: #DDE2EB; }
      .lhr-hw-sec-label {
        font-size: 11.5px; font-weight: 800; letter-spacing: 0.06em; color: #24527A; text-transform: uppercase;
      }
      .lhr-hw-card-body {
        padding: 13px 15px;
      }
      .lhr-hw-card-top {
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px;
      }
      .lhr-hw-card-top-left {
        display: flex; align-items: center; gap: 7px; flex-wrap: wrap; min-width: 0;
      }
      .lhr-hw-tag-tb {
        background: #EFF6FB; color: #1F3B5C; border: 1px solid #C7DCEB;
        font-size: 11px; font-weight: 800; padding: 1px 7px; border-radius: 0; white-space: nowrap;
      }
      .lhr-hw-tag-qz {
        background: #FFFDF3; color: #8A7132; border: 1px solid #EFE0A6;
        font-size: 11px; font-weight: 800; padding: 1px 7px; border-radius: 0; white-space: nowrap;
      }
      .lhr-hw-tag-dy {
        background: #FCF6F8; color: #946174; border: 1px solid #E9D6DD;
        font-size: 11px; font-weight: 800; padding: 1px 7px; border-radius: 0; white-space: nowrap;
      }
      .lhr-hw-stage-lbl {
        font-size: 11.5px; font-weight: 700; color: #475467;
      }
      .lhr-hw-card-row {
        padding: 14px 16px; display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px;
      }
      .lhr-hw-meta-row {
        display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin-bottom: 6px;
      }
      .lhr-hw-card-title {
        font-size: 14.5px; font-weight: 800; color: #182430; margin: 0 0 4px; line-height: 1.4;
      }
      .lhr-hw-card-desc {
        font-size: 12.5px; color: #475467; margin: 0; line-height: 1.55;
      }
      .lhr-hw-card-foot {
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
        padding-top: 9px; margin-top: 11px; border-top: 1px solid #EBF2FA;
      }
      .lhr-hw-actions {
        display: flex; align-items: center; gap: 7px; flex-wrap: wrap; flex-shrink: 0;
      }
      /* Color ② Airy Ice Blue buttons (no heavy navy) */
      .lhr-btn-outline.lhr-hw-ice-primary,
      .lhr-hw-ice-primary {
        background: #EAF3FA; color: #1E5280; border: 1px solid #B6D5EE; border-radius: 2px;
        padding: 5px 12px; font-size: 12px; font-weight: 700; text-decoration: none;
        display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; cursor: pointer; font-family: inherit;
        transition: all 0.14s ease;
      }
      .lhr-btn-outline.lhr-hw-ice-primary:hover,
      .lhr-hw-ice-primary:hover {
        background: #DCEBF7; border-color: #8CBEE6; color: #163E64;
      }
      .lhr-hw-ice-sec {
        background: #FFFFFF; color: #475467; border: 1px solid #D5E1EE; border-radius: 2px;
        padding: 5px 11px; font-size: 12px; font-weight: 700; text-decoration: none;
        display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; cursor: pointer; font-family: inherit;
        transition: all 0.14s ease;
      }
      .lhr-hw-ice-sec:hover {
        background: #F7FAFE; border-color: #B6D5EE; color: #1E5280;
      }
      .lhr-hw-del-icon {
        background: none; border: none; color: #98A2B3; padding: 4px; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center; border-radius: 2px;
        transition: color 0.12s ease, background-color 0.12s ease;
      }
      .lhr-hw-del-icon:hover { color: #B42318; background: #FEF2F2; }
      /* Completed History Slim List */
      .lhr-hw-done-head {
        width: 100%; background: #F8FAFC; border: 1px solid #DDE2EB; padding: 8px 12px;
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        cursor: pointer; font-family: inherit; color: #344054; transition: background-color 0.12s ease;
      }
      .lhr-hw-done-head:hover { background: #F2F6FA; }
      .lhr-hw-done-head-lbl {
        display: inline-flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 800;
        letter-spacing: 0.04em; color: #1F6E52;
      }
      .lhr-hw-done-list {
        border: 1px solid #DDE2EB; border-top: none; background: #FFFFFF;
      }
      .lhr-hw-card.is-done.lhr-hw-done-row {
        background: #FFFFFF; border: none; border-bottom: 1px solid #EEF2F7; border-radius: 0;
      }
      .lhr-hw-card.is-done.lhr-hw-done-row:last-child { border-bottom: none; }
      .lhr-hw-done-row-main {
        padding: 10px 13px; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      }
      .lhr-hw-done-row-left {
        display: flex; align-items: center; gap: 9px; min-width: 0; flex: 1 1 220px; cursor: pointer;
      }
      .lhr-hw-done-check {
        width: 20px; height: 20px; border-radius: 2px; border: 1px solid #86CFAF;
        background: #EDF8F3; color: #1F6E52; display: inline-flex; align-items: center; justify-content: center;
        flex-shrink: 0; cursor: pointer; padding: 0; transition: background-color 0.12s ease;
      }
      .lhr-hw-done-check:hover { background: #DDF2E9; }
      .lhr-hw-done-stage {
        font-size: 11px; font-weight: 800; color: #4A5D70; background: #F1F5F9; padding: 1px 6px; white-space: nowrap;
      }
      .lhr-hw-done-title {
        font-size: 13px; font-weight: 700; color: #344054; line-height: 1.4; word-break: break-word;
      }
      .lhr-hw-done-row-right {
        display: flex; align-items: center; gap: 7px; flex-shrink: 0; flex-wrap: wrap;
      }
      .lhr-btn-outline.lhr-hw-done-open {
        padding: 3px 9px; font-size: 11.5px;
      }
      .lhr-hw-done-detail {
        margin: 0 13px 10px 42px; padding: 7px 10px; background: #F8FAFC;
        border-left: 2px solid #CBD5E1; font-size: 12px; color: #475467; line-height: 1.55;
      }
      .lhr-status-mint {
        background: #EDF8F3; color: #1F6E52; border: 1px solid #BDE3D3;
        font-size: 11px; font-weight: 800; padding: 1px 8px; border-radius: 2px;
      }
      .lhr-status-amber {
        background: #FFFDF7; color: #6D5116; border: 1px solid #E8DEC0;
        font-size: 11px; font-weight: 800; padding: 1px 8px; border-radius: 2px;
      }
      .lhr-hw-date-mono {
        font-size: 11.5px; color: #667085; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums;
      }
      .lhr-btn-primary {
        background: #1F3B5C; color: #FFFFFF; border: 1px solid #1F3B5C; border-radius: 2px;
        padding: 6px 13px; font-size: 12px; font-weight: 700; text-decoration: none;
        display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; cursor: pointer; font-family: inherit;
        transition: background-color 0.14s ease;
      }
      .lhr-btn-primary:hover { background: #162C46; }
      .lhr-btn-outline {
        background: #FFFFFF; color: #1E5A99; border: 1px solid #B6D7F8; border-radius: 2px;
        padding: 6px 12px; font-size: 12px; font-weight: 700; text-decoration: none;
        display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; cursor: pointer; font-family: inherit;
        transition: all 0.14s ease;
      }
      .lhr-btn-outline:hover { background: #F5FAFF; border-color: #1E5A99; }
      .lhr-btn-ghost {
        background: #FFFFFF; color: #475467; border: 1px solid #DDE2EB; border-radius: 2px;
        padding: 6px 11px; font-size: 12px; font-weight: 700; text-decoration: none;
        display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; cursor: pointer; font-family: inherit;
        transition: all 0.14s ease;
      }
      .lhr-btn-ghost:hover { background: #F8FAFC; color: #181D27; }
      .lhr-btn-ghost:disabled { opacity: 0.45; cursor: default; }
      .lhr-quiz-panel {
        padding: 14px 16px; border-top: 1px solid #E5EDF7; background: #FAFCFF;
        display: flex; flex-direction: column; gap: 14px;
      }
      .lhr-quiz-q-list {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 7px;
      }
      .lhr-quiz-opt {
        width: 100%; text-align: left; background: #FFFFFF; border: 1px solid #D5DFEC; border-radius: 2px;
        padding: 9px 12px; font-size: 13px; font-weight: 600; color: #1F2D3D; cursor: pointer;
        display: flex; align-items: center; gap: 8px; font-family: inherit; transition: all 0.12s ease;
      }
      .lhr-quiz-opt:hover { background: #F5FAFF; border-color: #8BBCEB; }
      .lhr-quiz-opt.selected { background: #EBF5FF; border-color: #1E5A99; color: #1F3B5C; }
      .lhr-quiz-opt.correct { background: #EDF8F3; border-color: #2A7D5F; color: #165942; }
      .lhr-quiz-opt.wrong { background: #FEF2F2; border-color: #DC2626; color: #991B1B; }
      .lhr-diary-box {
        background: #FFFFFF; border: 1px solid #CEDEF2; border-radius: 0; overflow: hidden;
      }
      .lhr-diary-box-head {
        background: #FAFCFF; border-bottom: 1px solid #E5EDF7; padding: 10px 16px;
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
      }
      .lhr-diary-box-body {
        padding: 14px 16px; display: flex; flex-direction: column; gap: 10px;
      }
      .lhr-photo-drop {
        border: 1.5px dashed #B6D7F8; background: #FAFCFF; padding: 16px; text-align: center;
        display: flex; flex-direction: column; align-items: center; gap: 6px;
      }
      .lhr-photo-drop-icon {
        width: 34px; height: 34px; border-radius: 999px; background: #EBF5FF; color: #1E5A99;
        display: flex; align-items: center; justify-content: center;
      }
      .lhr-diary-textarea {
        width: 100%; border: 1px solid #D0D7E2; border-radius: 2px; padding: 9px 12px;
        font-size: 13.5px; line-height: 1.72; color: #181D27; font-family: inherit;
        resize: vertical; background: #FFFFFF; box-sizing: border-box;
      }
      .lhr-diary-textarea:focus {
        outline: none; border-color: #1E5A99; box-shadow: 0 0 0 2px rgba(30, 90, 153, 0.12);
      }
      .lhr-diary-textarea.is-pink:focus {
        border-color: #CC7D93; box-shadow: 0 0 0 2px rgba(204, 125, 147, 0.16);
      }
      .lhr-diary-textarea.is-comment {
        background: #FFFDF7; border-color: #E8DEC0;
      }
      .lhr-diary-textarea.is-comment:focus {
        border-color: #C7A348; box-shadow: 0 0 0 2px rgba(199, 163, 72, 0.16);
      }
      .lhr-diary-collapsed-bar {
        border: 1px solid #DDE2EB; background: #FAFCFF; padding: 10px 14px;
        display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      }
      .lhr-diary-entry {
        background: #FFFFFF; border: 1px solid #DDE2EB; border-radius: 0; overflow: hidden;
      }
      .lhr-diary-entry.is-typed {
        border-color: #F1CFD8; background: #FFFCFD;
      }
      .lhr-diary-entry.is-editing {
        border: 2px solid #1F3B5C; background: #FFFFFF;
      }
      .lhr-diary-entry-head {
        padding: 10px 16px; border-bottom: 1px solid #EEF2F7; background: #FAFCFF;
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
      }
      .lhr-diary-entry.is-typed .lhr-diary-entry-head {
        background: #FFFCFD; border-bottom-color: #F7E2E8;
      }
      .lhr-diary-entry.is-editing .lhr-diary-entry-head {
        background: #F2F8FF; border-bottom-color: #CEDEF2;
      }
      .lhr-diary-entry-body {
        padding: 14px 16px; display: flex; flex-direction: column; gap: 12px;
      }
      .lhr-diary-edit-grid {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: stretch;
      }
      .lhr-diary-pane {
        border: 1px solid #CEDEF2; background: #FAFCFF; display: flex; flex-direction: column; min-width: 0;
      }
      .lhr-diary-pane.is-after {
        border-color: #F1CFD8; background: #FFFCFD;
      }
      .lhr-diary-pane-head {
        padding: 8px 12px; border-bottom: 1px solid #E5EDF7; background: #F2F8FF;
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      }
      .lhr-diary-pane.is-after .lhr-diary-pane-head {
        border-bottom-color: #F7E2E8; background: #FDF4F7;
      }
      .lhr-diary-pane-body {
        padding: 10px 12px; flex: 1; display: flex; flex-direction: column; gap: 8px; min-width: 0;
      }
      .lhr-diary-pre {
        white-space: pre-wrap; overflow-wrap: anywhere; word-break: break-word;
        font-size: 14px; line-height: 1.78; color: #181D27;
      }
      .lhr-diary-diff-box {
        border: 1px solid #F1CFD8; background: #FFFFFF; padding: 11px 13px;
        display: flex; flex-direction: column; gap: 6px; min-width: 0;
      }
      .lhr-diary-diff-text {
        white-space: pre-wrap; overflow-wrap: anywhere; word-break: break-word;
        font-size: 14px; line-height: 1.85; color: #181D27;
      }
      .lhr-diff-del {
        background-color: #FEE2E2;
        background-image: linear-gradient(transparent calc(50% - 0.75px), rgba(185, 28, 28, 0.72) calc(50% - 0.75px), rgba(185, 28, 28, 0.72) calc(50% + 0.75px), transparent calc(50% + 0.75px));
        color: #B91C1C;
        padding: 0 3px; border-radius: 2px;
      }
      .lhr-diff-add {
        background: #FBEBF0; color: #A34E67; font-weight: 800;
        padding: 0 3px; border-bottom: 2px solid #CC7D93; border-radius: 2px;
      }
      .lhr-diary-compare-details {
        border: 1px solid #E5EDF7; background: #FAFCFF;
      }
      .lhr-diary-compare-details summary {
        padding: 8px 12px; font-size: 12px; font-weight: 700; color: #475467; cursor: pointer;
        user-select: none; list-style: none; display: flex; align-items: center; gap: 6px;
      }
      .lhr-diary-compare-details summary::-webkit-details-marker { display: none; }
      .lhr-diary-compare-details summary::before {
        content: '▸'; font-size: 11px; color: #64748B; transition: transform 0.14s ease;
      }
      .lhr-diary-compare-details[open] summary::before { transform: rotate(90deg); }
      .lhr-diary-compare-grid {
        padding: 4px 12px 12px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px;
      }
      .lhr-diary-chip {
        background: #FFFFFF; border: 1px solid #DDE2EB; color: #344054;
        font-size: 11.5px; font-weight: 600; padding: 3px 8px; border-radius: 2px;
        cursor: pointer; font-family: inherit; transition: all 0.12s ease;
      }
      .lhr-diary-chip:hover { background: #F2F8FF; border-color: #B6D7F8; color: #1E5A99; }
      .lhr-diary-stamp {
        background: #FFFFFF; border: 1px solid #DDE2EB; color: #475467;
        font-size: 11.5px; font-weight: 700; padding: 4px 9px; border-radius: 2px;
        cursor: pointer; font-family: inherit; transition: all 0.12s ease;
      }
      .lhr-diary-stamp:hover { background: #FFFDF7; border-color: #E5CB80; color: #6D5116; }
      .lhr-diary-stamp.active { background: #FEF9E7; border-color: #D4B254; color: #6D5116; }
      .lhr-btn-pink {
        background: #A34E67; color: #FFFFFF; border: 1px solid #A34E67; border-radius: 2px;
        padding: 6px 13px; font-size: 12px; font-weight: 700; text-decoration: none;
        display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; cursor: pointer;
        font-family: inherit; transition: background-color 0.14s ease;
      }
      .lhr-btn-pink:hover { background: #8B3F56; }
      .lhr-comment-body {
        white-space: pre-wrap; overflow-wrap: anywhere; word-break: break-word; margin-top: 4px;
      }
      .lh-wb-redpen-return-box {
        border-top: 1px solid #E5EAF2; background: #FAFCFF; padding: 13px 16px;
        display: flex; flex-direction: column; gap: 10px;
      }
      .lhr-date-pending-pill {
        background: #FFFDF7; border: 1px solid #E8DEC0; color: #8A5A10;
        font-size: 11px; font-weight: 800; padding: 0 5px; border-radius: 2px; line-height: 1.5;
      }
      .lhr-date-done-pill {
        color: #1F6E52; font-size: 11px; font-weight: 700;
      }
      .lhr-photo-pair {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px;
      }
      .lhr-photo-frame {
        border: 1px solid #DDE2EB; background: #FFFDF9; overflow: hidden; cursor: zoom-in;
      }
      .lhr-photo-frame.is-redpen { border: 1.5px solid #E7B8C6; }
      .lhr-photo-frame img { width: 100%; height: auto; display: block; }
      .lhr-empty-clean {
        border: 1px solid #DDE2EB; background: #FFFFFF; padding: 36px 24px; text-align: center;
        display: flex; flex-direction: column; align-items: center; gap: 8px;
      }
      .lhr-empty-icon {
        width: 40px; height: 40px; border-radius: 4px; background: #F2F8FF; border: 1px solid #CEDEF2;
        color: #26548A; display: flex; align-items: center; justify-content: center; margin-bottom: 2px;
      }
      .lhr-empty-title {
        font-size: 15px; font-weight: 800; color: #1F3B5C;
      }
      .lhr-empty-desc {
        font-size: 12.5px; color: #667085; max-width: 390px; line-height: 1.65;
      }
      .lhr-wb-stage {
        border: 1px solid #CEDEF2; background: #FFFDF9; overflow: hidden;
      }
      .lhr-wb-stage-canvas {
        cursor: zoom-in; background: #FFFDF9; display: flex; align-items: center; justify-content: center;
      }
      .lhr-wb-stage-canvas img { width: 100%; height: auto; display: block; max-height: 540px; object-fit: contain; }
      .lhr-wb-stage-bar {
        padding: 9px 14px; background: #FAFCFF; border-top: 1px solid #E5EDF7;
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
      }
      .lhr-wb-thumbs {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(145px, 1fr)); gap: 10px;
      }
      .lhr-wb-thumb {
        border: 1.5px solid #DDE2EB; background: #FFFDF9; border-radius: 2px; overflow: hidden;
        cursor: pointer; padding: 0; text-align: left; font-family: inherit; transition: border-color 0.12s ease;
      }
      .lhr-wb-thumb.active { border-color: #1E5A99; box-shadow: 0 0 0 2px #CFE4FA; }
      .lhr-wb-thumb img { width: 100%; height: 84px; object-fit: contain; background: #FFFDF9; display: block; }
      .lhr-wb-thumb-cap {
        padding: 5px 8px; border-top: 1px solid #EEF2F7; background: #FFFFFF;
        font-size: 11px; font-weight: 700; color: #344054; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .lhr-lightbox-backdrop {
        position: fixed; inset: 0; z-index: 100080; background: rgba(15, 23, 42, 0.78);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .lhr-lightbox-box {
        background: #FFFFFF; max-width: 980px; width: 100%; border-radius: 4px; overflow: hidden;
        border: 1px solid #CBD5E1; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
      }
      .lhr-lightbox-head {
        padding: 10px 14px; background: #F8FAFC; border-bottom: 1px solid #DDE2EB;
        display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      }
      .lhr-lightbox-body {
        padding: 12px; background: #FFFDF9; max-height: 80vh; overflow: auto;
        display: flex; justify-content: center; align-items: center;
      }
      .lhr-lightbox-body img { max-width: 100%; height: auto; display: block; }
      @media (max-width: 640px) {
        .lhr-title-hero, .lhr-hw-hero { padding: 11px 13px; gap: 9px; }
        .lhr-hero-left { gap: 8px; }
        .lhr-hero-title { font-size: 14.5px; }
        .lhr-hw-hero-title { font-size: 1rem; }
        .lhr-qm-popover { left: -44px; width: min(296px, calc(100vw - 28px)); }
        .lhr-ed-overlay { padding: 8px; }
        .lhr-ed-shell { height: 90vh; max-height: 90vh; }
        .lhr-ed-body { flex-direction: column; }
        .lhr-ed-nav {
          width: 100%; border-right: none; border-bottom: 1px solid #E5EAF2;
          padding: 8px 10px; flex-direction: row; align-items: center; gap: 6px; overflow-x: auto;
        }
        .lhr-ed-nav-list { flex-direction: row; gap: 4px; flex: 1; }
        .lhr-ed-nav-btn { width: auto; white-space: nowrap; padding: 6px 9px; }
        .lhr-ed-nav-del-wrap { border-top: none !important; padding-top: 0 !important; flex-shrink: 0; }
        .lhr-ed-btn-del-quiet { width: auto; white-space: nowrap; padding: 6px 8px; }
        .lhr-ed-main { padding: 14px; }
        .lhr-comment-yellow { padding: 10px 13px; }
        .lhr-word-card-head { padding: 10px 13px; }
        .lhr-word-card-body { padding: 12px 13px; }
        .lhr-corr-detail-card { padding: 13px 14px; }
        .lhr-hw-card-row { padding: 12px 13px; }
        .lhr-diary-box-head, .lhr-diary-box-body, .lhr-diary-entry-head, .lhr-diary-entry-body { padding-left: 13px; padding-right: 13px; }
        .lhr-v1-row { grid-template-columns: minmax(0, 1fr) 74px; }
        .lhr-v1-cell-word { border-right: none; padding: 11px 14px 4px; grid-column: 1; }
        .lhr-v1-cell-mean { padding: 0 14px 11px; grid-column: 1; }
        .lhr-v1-cell-audio { grid-column: 2; grid-row: 1 / span 2; padding: 10px 10px 10px 0; gap: 5px; }
        .lhr-note-grid, .lhr-cmp-grid, .lhr-corr-why-grid, .lhr-quiz-q-list, .lhr-photo-pair,
        .lhr-diary-edit-grid, .lhr-diary-compare-grid { grid-template-columns: minmax(0, 1fr); }
        .lhr-opt-group { width: 100%; justify-content: flex-end; }
        .lhr-wb-thumbs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 780px) {
        .lhr-diary-edit-grid, .lhr-diary-compare-grid { grid-template-columns: minmax(0, 1fr); }
      }
      /* ===== 板書スタジオ Plan A × Color 2（チャコール無印 #2B303A・四角 0px・横罫直接入力 Klee One 400）(FIX-251) ===== */
      .lh-studio-v2 {
        background: #FFFFFF;
        border: 1px solid #DCE0E6;
        border-radius: 0px;
        margin-bottom: 18px;
        position: relative;
      }
      .lh-studio-v2-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        padding: 7px 12px;
        background: #FFFFFF;
        border-bottom: 1px solid #DCE0E6;
      }
      .lh-studio-v2-group {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-wrap: wrap;
      }
      .lh-v2-tbtn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        height: 30px;
        min-width: 30px;
        padding: 0 8px;
        border: 1px solid transparent;
        border-radius: 0px;
        background: transparent;
        color: #4A5568;
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.12s ease, color 0.12s ease, border-color 0.12s ease;
      }
      .lh-v2-tbtn:hover { background: #F1F3F6; color: #1E1F26; }
      .lh-v2-tbtn.active { background: #2B303A; color: #FFFFFF; border-color: #2B303A; }
      .lh-v2-tbtn.subtle-active { background: #F1F3F6; color: #2B303A; border-color: #CFD5DF; }
      .lh-v2-tbtn.is-bordered { border-color: #DCE0E6; }
      .lh-v2-ink-btn {
        width: 24px;
        height: 24px;
        border-radius: 999px;
        border: 2px solid transparent;
        background: transparent;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;
        transition: 0.12s ease;
      }
      .lh-v2-ink-btn:hover { background: #F1F3F6; }
      .lh-v2-ink-btn.active { border-color: #2B303A; background: #FFFFFF; }
      .lh-v2-ink-dot { width: 13px; height: 13px; border-radius: 999px; display: block; }
      .lh-v2-hl-swatch { width: 14px; height: 10px; border-radius: 1px; background: #FDE047; border: 1px solid #EAB308; display: block; }
      .lh-v2-sep { width: 1px; height: 18px; background: #DCE0E6; margin: 0 4px; flex-shrink: 0; }
      .lh-v2-page-btn {
        height: 26px;
        min-width: 26px;
        padding: 0 7px;
        border: 1px solid #DCE0E6;
        border-radius: 0px;
        background: #FFFFFF;
        color: #667085;
        font-family: inherit;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .lh-v2-page-btn:hover { border-color: #2B303A; color: #1E1F26; }
      .lh-v2-page-btn.active { background: #FFFFFF; border: 1.5px solid #2B303A; color: #2B303A; font-weight: 800; }
      .lh-v2-page-btn.is-add { border-style: dashed; border-color: #B8C0CC; color: #2B303A; }
      .lh-v2-save-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 30px;
        padding: 0 14px;
        border: 1px solid #2B303A;
        border-radius: 0px;
        background: #2B303A;
        color: #FFFFFF;
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.14s ease;
      }
      .lh-v2-save-btn:hover { background: #1A1E24; border-color: #1A1E24; }
      .lh-v2-save-btn.is-saved { background: #0F766E; border-color: #0F766E; }
      .lh-v2-save-btn:disabled { opacity: 0.6; cursor: wait; }
      .lh-v2-settings-pop {
        position: absolute;
        top: 46px;
        right: 12px;
        width: 280px;
        max-width: calc(100% - 24px);
        background: #FFFFFF;
        border: 1px solid #CFD5DF;
        border-radius: 0px;
        box-shadow: 0 12px 28px rgba(30, 31, 38, 0.12);
        z-index: 65;
        padding: 12px 13px;
        display: none;
        font-size: 12px;
        color: #1E1F26;
      }
      .lh-v2-settings-pop.open { display: block; }
      .lh-v2-seg-grid { display: grid; gap: 4px; }
      .lh-v2-seg-btn {
        height: 28px;
        border: 1px solid #DCE0E6;
        border-radius: 0px;
        background: #FFFFFF;
        color: #4A5568;
        font-family: inherit;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .lh-v2-seg-btn.active { background: #2B303A; border-color: #2B303A; color: #FFFFFF; }
      .lh-v2-pop-check {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 3px 0;
        font-size: 12px;
        color: #334155;
        cursor: pointer;
      }
      .lh-v2-pop-check input { accent-color: #2B303A; }
      .lh-v2-stage {
        position: relative;
        width: 100%;
        height: 440px;
        background-color: #FFFFFF;
        overflow: hidden;
      }
      .lh-v2-stage[data-bg="lined"] {
        background-image: linear-gradient(to bottom, transparent 39px, #E6E9EE 40px);
        background-size: 100% 40px;
      }
      .lh-v2-stage[data-bg="plain"] { background-image: none; }
      .lh-v2-stage[data-bg="grid"] {
        background-image: linear-gradient(to right, #E6E9EE 1px, transparent 1px), linear-gradient(to bottom, #E6E9EE 1px, transparent 1px);
        background-size: 28px 28px;
      }
      .lh-v2-stage[data-bg="kanji"] {
        background-image:
          linear-gradient(to right, #D5DBE3 1.5px, transparent 1.5px),
          linear-gradient(to bottom, #D5DBE3 1.5px, transparent 1.5px),
          linear-gradient(to right, transparent 49.5%, #ECEFF4 49.5%, #ECEFF4 50.5%, transparent 50.5%),
          linear-gradient(to bottom, transparent 49.5%, #ECEFF4 49.5%, #ECEFF4 50.5%, transparent 50.5%);
        background-size: 80px 80px;
      }
      .lh-v2-direct-text {
        position: absolute;
        inset: 0;
        z-index: 10;
        padding: 4px 24px 16px;
        margin: 0;
        border: none;
        outline: none;
        background: transparent;
        font-family: 'Klee One', 'Klee', 'UD Digi Kyokasho N-R', 'YuKyokasho', 'YuKyokasho Yoko', serif;
        font-size: 20px;
        font-weight: 400;
        line-height: 40px;
        letter-spacing: 0.03em;
        color: #1E1F26;
        white-space: pre-wrap;
        word-break: break-word;
        overflow-y: auto;
        caret-color: #2B303A;
      }
      .lh-v2-direct-text.is-pen-mode { pointer-events: none; user-select: none; }
      .lh-v2-direct-text.is-text-mode { pointer-events: auto; cursor: text; user-select: text; }
      .lh-v2-stage.is-tbox-mode { cursor: text; }
      .lh-v2-tbox {
        position: absolute;
        z-index: 30;
        min-width: 110px;
        max-width: 360px;
        background: transparent;
        border: 1px dashed transparent;
        border-radius: 0px;
        padding: 5px 10px;
        font-family: 'Klee One', 'Klee', 'UD Digi Kyokasho N-R', 'YuKyokasho', 'YuKyokasho Yoko', serif;
        font-size: 19px;
        font-weight: 400;
        line-height: 1.45;
        transition: border-color 0.12s ease, background-color 0.12s ease;
      }
      .lh-v2-tbox.is-passive { pointer-events: none; user-select: none; }
      .lh-v2-tbox.is-interactive { pointer-events: auto; cursor: move; }
      .lh-v2-tbox.is-interactive:hover { border: 1px dashed #B8C0CC; }
      .lh-v2-tbox.is-interactive.selected { border: 1px solid #2B303A; background: rgba(255, 255, 255, 0.90); }
      .lh-v2-tbox-body { outline: none; white-space: pre-wrap; word-break: break-word; min-height: 26px; cursor: text; }
      .lh-v2-tbox-close {
        position: absolute;
        top: -10px;
        right: -10px;
        width: 20px;
        height: 20px;
        border-radius: 0px;
        border: 1px solid #2B303A;
        background: #FFFFFF;
        color: #2B303A;
        font-family: -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 11px;
        font-weight: 700;
        line-height: 1;
        display: none;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;
      }
      .lh-v2-tbox-close:hover { background: #2B303A; color: #FFFFFF; }
      .lh-v2-tbox.is-interactive.selected .lh-v2-tbox-close { display: flex; }
      .lh-v2-stage canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        z-index: 20;
        display: block;
        touch-action: none;
      }
      .lh-v2-stage canvas.is-text-mode { pointer-events: none; }
      .lh-v2-stage canvas.is-pen-mode { pointer-events: auto; cursor: crosshair; }
      .lh-v2-split { display: grid; grid-template-columns: 1fr; }
      .lh-v2-split.with-textbook { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
      .lh-v2-tb-pane {
        border-right: 1px solid #DCE0E6;
        display: flex;
        flex-direction: column;
        height: 440px;
        background: #F6F7F9;
      }
      .lh-v2-tb-pane iframe { flex: 1; width: 100%; border: none; background: #FFFFFF; }
      .lh-v2-foot {
        padding: 7px 12px;
        background: #FAFBFB;
        border-top: 1px solid #DCE0E6;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        font-size: 11.5px;
        color: #667085;
      }
      .lh-v2-review-toggle-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 9px 14px;
        border-top: 1px solid #DCE0E6;
        background: #FFFFFF;
      }
      .lh-v2-review-drawer {
        padding: 14px;
        border-top: 1px solid #DCE0E6;
        background: #FAFBFB;
      }
      @media (max-width: 780px) {
        .lh-v2-split.with-textbook { grid-template-columns: 1fr; }
        .lh-v2-tb-pane { border-right: none; border-bottom: 1px solid #DCE0E6; height: 300px; }
        .lh-v2-stage { height: 360px; }
      }
    `;
    document.head.appendChild(st);
  }

  function stripJsonTrailingCommasSafely(jsonText) {
    // Strip trailing commas before } or ] ONLY outside quoted strings
    const s = String(jsonText || '');
    let out = '';
    let inStr = false;
    let esc = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (inStr) {
        out += ch;
        if (esc) { esc = false; }
        else if (ch === '\\') { esc = true; }
        else if (ch === '"') { inStr = false; }
        continue;
      }
      if (ch === '"') {
        inStr = true;
        out += ch;
        continue;
      }
      if (ch === ',') {
        let j = i + 1;
        while (j < s.length && /\s/.test(s[j])) j++;
        if (j < s.length && (s[j] === '}' || s[j] === ']')) {
          continue;
        }
      }
      out += ch;
    }
    return out;
  }

  function convertParenRubySafely(text) {
    const s = String(text || '');
    if (!s || !/[（(]/.test(s)) return s;
    // Handle Kanji+okurigana+Kanji(reading) like 飲み会（のみかい） AND Kanji+々 like 時々（ときどき） without grabbing unrelated particles like 日本の本（ほん）
    return s.replace(/([\u4e00-\u9faf\u3400-\u4dbf\u3005]+(?:[\u3040-\u309f]{1,2}[\u4e00-\u9faf\u3400-\u4dbf\u3005]+)?)[（\(]([\u3040-\u309f\u30a0-\u30ffー]+)[）\)]/g, (full, base, rd) => {
      const hiraRd = rd.replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
      const midMatch = base.match(/^([\u4e00-\u9faf\u3400-\u4dbf\u3005]+)([\u3040-\u309f]{1,2})([\u4e00-\u9faf\u3400-\u4dbf\u3005]+)$/);
      if (midMatch) {
        const [, leftK, midHira, rightK] = midMatch;
        const pos = hiraRd.indexOf(midHira);
        // Only treat leftK+midHira+rightK as one ruby target if midHira occurs inside reading with room on both sides
        if (pos > 0 && pos + midHira.length < hiraRd.length) {
          return `<ruby>${base}<rt>${rd}</rt></ruby>`;
        }
        return `${leftK}${midHira}<ruby>${rightK}<rt>${rd}</rt></ruby>`;
      }
      return `<ruby>${base}<rt>${rd}</rt></ruby>`;
    });
  }

  function parseTeacherPayload(rawText) {
    let txt = String(rawText || '').replace(/^\uFEFF/, '').trim();
    if (!txt) return { title: '', teacherComment: '', vocab: [], grammar: [], parseError: '' };

    // Strip markdown code fences (if multiple blocks exist, prefer the JSON block containing vocab/grammar/corrections)
    const allFences = Array.from(txt.matchAll(/```(?:json|JSON|tsv|TSV)?\s*\n([\s\S]*?)```/g));
    const hadJsonFence = /```(?:json|JSON)\b/.test(txt);
    if (allFences.length > 0) {
      const bestFence = allFences.find(m => /"(?:vocab|corrections|grammar)"\s*:/.test(m[1] || '')) || allFences[0];
      if (bestFence && bestFence[1]) txt = bestFence[1].trim();
    }

    const looksLikeJson = hadJsonFence
      || txt.startsWith('{')
      || txt.startsWith('[')
      || /["“](?:vocab|corrections|grammar|title|teacherComment|examples|noteJa)["”]\s*:/.test(txt);

    if (looksLikeJson) {
      const tryParseJson = (s) => {
        try { return JSON.parse(s); } catch (e) { return null; }
      };
      // Extract outermost JSON object/array even if AI greeting text surrounds it
      let candidate = txt;
      const firstObj = txt.indexOf('{');
      const lastObj = txt.lastIndexOf('}');
      const firstArr = txt.indexOf('[');
      const lastArr = txt.lastIndexOf(']');
      if (firstObj >= 0 && lastObj > firstObj && (firstArr < 0 || firstObj < firstArr)) {
        candidate = txt.slice(firstObj, lastObj + 1);
      } else if (firstArr >= 0 && lastArr > firstArr) {
        candidate = txt.slice(firstArr, lastArr + 1);
      }

      let parsed = tryParseJson(candidate);
      if (!parsed) {
        // Safe trailing-comma repair (never modifies inside strings)
        const noTrailing = stripJsonTrailingCommasSafely(candidate);
        parsed = tryParseJson(noTrailing);
        if (!parsed && /[“”]/.test(noTrailing)) {
          // Repair smart curly quotes copied from Notes/Docs
          const repairedQuotes = stripJsonTrailingCommasSafely(noTrailing.replace(/[“”]/g, '"'));
          parsed = tryParseJson(repairedQuotes);
        }
      }

      if (!parsed || typeof parsed !== 'object') {
        return {
          title: '',
          teacherComment: '',
          vocab: [],
          grammar: [],
          parseError: 'JSONの形式にエラーがあります（{ } の閉じ忘れ・カンマ・余分な文字がないか確認してください）'
        };
      }

      const obj = Array.isArray(parsed) ? { vocab: parsed } : parsed;
      if (obj && (Array.isArray(obj.vocab) || Array.isArray(obj.corrections) || Array.isArray(obj.grammar))) {
        const vocab = (obj.vocab || []).map(v => {
          if (!v || typeof v !== 'object') return null;
          const rawExArr = Array.isArray(v.examples)
            ? v.examples
            : (v.exampleJa ? [{ jp: v.exampleJa, native: v.exampleTrans || '', en: '' }] : []);
          const exArr = rawExArr.map(ex => {
            if (!ex || typeof ex !== 'object') return null;
            const jpStr = String(ex.jp || ex.ja || '').trim();
            if (!jpStr) return null;
            return {
              jp: jpStr,
              native: String(ex.native || ex.trans || '').trim(),
              en: String(ex.en || '').trim()
            };
          }).filter(Boolean);
          const firstEx = exArr[0] || {};
          const exTrans = firstEx.native
            ? (firstEx.en && firstEx.en !== firstEx.native ? `${firstEx.native} (${firstEx.en})` : firstEx.native)
            : (firstEx.en || v.exampleTrans || '');
          return {
            word: String(v.word || '').trim(),
            reading: String(v.reading || v.word || '').trim(),
            native: String(v.native || v.meaning || '').trim(),
            en: String(v.en || '').trim(),
            exampleJa: firstEx.jp || v.exampleJa || '',
            exampleTrans: exTrans,
            examples: exArr,
            noteJa: String(v.noteJa || v.nuance || '').trim(),
            noteNative: String(v.noteNative || '').trim(),
            watchoutJa: String(v.watchoutJa || '').trim(),
            watchoutNative: String(v.watchoutNative || '').trim(),
            nuance: String(v.noteJa || v.nuance || '').trim(),
            compare: Array.isArray(v.compare) ? v.compare : [],
            related: Array.isArray(v.related) ? v.related : []
          };
        }).filter(v => v && v.word);
        const rawCorr = Array.isArray(obj.corrections) ? obj.corrections : (Array.isArray(obj.grammar) ? obj.grammar : []);
        const grammar = rawCorr.map(g => {
          if (!g || typeof g !== 'object') return null;
          return {
            wrong: String(g.wrong || g.before || '').trim(),
            correct: String(g.correct || g.after || '').trim(),
            whyJa: String(g.whyJa || '').trim(),
            whySub: String(g.whyNative || g.whySub || '').trim()
          };
        }).filter(g => g && (g.wrong || g.correct));
        return {
          title: String(obj.title || '').trim(),
          teacherComment: String(obj.teacherComment || '').trim(),
          vocab,
          grammar,
          parseError: ''
        };
      }
      return {
        title: '',
        teacherComment: '',
        vocab: [],
        grammar: [],
        parseError: 'JSON内に vocab または corrections 配列が見つかりません'
      };
    }
    return {
      title: '',
      teacherComment: '',
      vocab: parseTeacherVocabInput(txt),
      grammar: [],
      parseError: ''
    };
  }

  function serializeReviewToEditableJson(rev) {
    if (!rev || typeof rev !== 'object') return '';
    const vocab = (Array.isArray(rev.vocab) ? rev.vocab : []).map(v => {
      if (!v || typeof v !== 'object') return null;
      const out = {
        word: v.word || '',
        reading: v.reading || '',
        native: v.native || '',
        en: v.en || ''
      };
      if (Array.isArray(v.examples) && v.examples.length) {
        out.examples = v.examples;
      } else if (v.exampleJa) {
        out.examples = [{ jp: v.exampleJa, native: v.exampleTrans || '', en: '' }];
      }
      if (v.noteJa || v.nuance) out.noteJa = v.noteJa || v.nuance;
      if (v.noteNative) out.noteNative = v.noteNative;
      if (v.watchoutJa) out.watchoutJa = v.watchoutJa;
      if (v.watchoutNative) out.watchoutNative = v.watchoutNative;
      if (Array.isArray(v.compare) && v.compare.length) out.compare = v.compare;
      if (Array.isArray(v.related) && v.related.length) out.related = v.related;
      return out;
    }).filter(Boolean);
    const corrections = (Array.isArray(rev.grammar) ? rev.grammar : []).map(g => {
      if (!g || typeof g !== 'object') return null;
      return {
        wrong: g.wrong || '',
        correct: g.correct || '',
        whyJa: g.whyJa || '',
        whyNative: g.whySub || g.whyNative || ''
      };
    }).filter(Boolean);
    return JSON.stringify({
      title: rev.title || '',
      teacherComment: rev.teacherComment || '',
      vocab,
      corrections
    }, null, 2);
  }

  function showHubToast(msg, variant, durationMs) {
    const otherHsc = document.getElementById('haku-save-card-toast');
    if (otherHsc) { otherHsc.classList.remove('is-show'); otherHsc.style.display = 'none'; }
    const otherTm = document.getElementById('tm-live-toast');
    if (otherTm) { otherTm.classList.remove('is-visible'); otherTm.style.opacity = '0'; }
    let el = document.getElementById('hub-toast-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'hub-toast-banner';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.style.cssText = 'position:fixed; top:40%; left:50%; transform:translate(-50%, -50%); z-index:2147483000; background:#EFF7F3; color:#23493C; border:1.5px solid #9FC4B5; padding:11px 18px; border-radius:999px; font-size:0.84rem; font-weight:800; line-height:1.45; box-shadow:0 10px 26px rgba(38,77,63,0.16); transition:opacity 0.22s ease; pointer-events:none; opacity:0; max-width:min(560px, calc(100vw - 24px)); width:max-content; box-sizing:border-box; text-align:center; display:inline-flex; align-items:center; justify-content:center; gap:8px; word-break:break-word;';
      document.body.appendChild(el);
    }
    const text = String(msg || '');
    let v = variant;
    if (v !== 'success' && v !== 'error' && v !== 'info') {
      if (/[⚠️❌]|失敗|エラー|入力してください|選択してください/.test(text)) v = 'error';
      else v = 'success';
    }
    if (v === 'error') {
      el.style.background = '#FDF3F6';
      el.style.color = '#6F2F42';
      el.style.borderColor = '#E0B2BF';
      el.style.boxShadow = '0 10px 26px rgba(111,47,66,0.14)';
    } else {
      el.style.background = '#EFF7F3';
      el.style.color = '#23493C';
      el.style.borderColor = '#9FC4B5';
      el.style.boxShadow = '0 10px 26px rgba(38,77,63,0.16)';
    }
    const cleanText = text.replace(/^\s*(?:⚠️|❌|✅|👩‍🏫|🎓|👤|✨|📤|☁️)\s*/u, '');
    const icoBg = (v === 'error') ? '#B86B80' : '#568875';
    const icoSvg = (v === 'error')
      ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="7" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
      : '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
    el.setAttribute('data-variant', v);
    el.innerHTML = `<span style="width:20px;height:20px;border-radius:999px;background:${icoBg};color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;" aria-hidden="true">${icoSvg}</span><span>${escapeHtml(cleanText)}</span>`;
    el.style.opacity = '1';
    clearTimeout(el._timer);
    const ms = Number(durationMs) > 0 ? Number(durationMs) : (v === 'error' ? 5000 : 3400);
    el._timer = setTimeout(() => { el.style.opacity = '0'; }, ms);
  }

  // ---- Parse TSV / Pipe Lines into Lesson Vocab Array ----
  function parseTeacherVocabInput(rawText) {
    const lines = String(rawText || '').replace(/^\uFEFF/, '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const results = [];
    const splitNativeAndEn = (mCol) => {
      const s = String(mCol || '').trim();
      const pm = s.match(/^(.*?)[（\(]([a-zA-Z0-9\s,.'\/;:!?-]+)[）\)]$/);
      if (pm && /[^\x00-\x7F]/.test(pm[1])) {
        return { native: pm[1].trim(), en: pm[2].trim() };
      }
      return { native: s, en: s };
    };
    const isPureKanaReading = (s) => /^[\u3040-\u309F\u30A0-\u30FFー・\s〜~]+$/.test(String(s || '').trim());

    for (const line of lines) {
      // Skip markdown divider rows like | --- | --- |
      if (/^\|?\s*[-:]+\s*(?:\|\s*[-:]+\s*)+\|?$/.test(line)) continue;
      let cols;
      if (line.includes('\t')) {
        cols = line.split('\t').map(s => s.trim());
      } else if (line.includes('|')) {
        // Preserve empty inner pipe cells (only strip outer leading/trailing pipe)
        const stripped = line.replace(/^\|/, '').replace(/\|$/, '');
        cols = stripped.split('|').map(s => s.trim());
      } else {
        cols = [line];
      }
      if (!cols[0]) continue;
      // Safe header row skip: exact header tokens only (NEVER drops real words like 単語帳 or WordPress!)
      if (/^(?:単語|語彙|表現|日本語|見出し語|word|term|vocabulary|japanese|#|no\.?)$/i.test(cols[0])) continue;

      // Support "髪がボサボサ（かみがぼさぼさ）" in col 0 OR separate reading column
      let word = cols[0];
      let reading = '';
      const m = word.match(/^(.*?)[（\(]([\u3040-\u309F\u30A0-\u30FF・ー\s]+)[）\)]$/);
      if (m) {
        word = m[1].trim();
        reading = m[2].trim();
      }

      let native = '';
      let en = '';
      let exampleJa = '';
      let exampleTrans = '';
      let nuance = '';

      if (cols.length >= 5) {
        // Antigravity 5-col TSV: [0]日本語(読み) [1]母国語(英語) [2]日本語例文 [3]例文訳 [4]関連語・使い分け
        const splitM = splitNativeAndEn(cols[1]);
        native = splitM.native;
        en = splitM.en;
        exampleJa = convertParenRubySafely(cols[2] || '');
        exampleTrans = cols[3] || '';
        nuance = cols.slice(4).filter(Boolean).join(' ');
      } else if (cols.length === 4) {
        if (!reading && isPureKanaReading(cols[1])) {
          // 4-col table: [0]単語 [1]読み [2]母国語訳 [3]英語訳
          reading = cols[1];
          native = cols[2] || '';
          en = cols[3] || '';
        } else {
          // 4-col TSV without nuance: [0]単語(読み) [1]訳語 [2]日本語例文 [3]例文訳
          const splitM = splitNativeAndEn(cols[1]);
          native = splitM.native;
          en = splitM.en;
          exampleJa = convertParenRubySafely(cols[2] || '');
          exampleTrans = cols[3] || '';
        }
      } else if (cols.length === 3) {
        if (!reading && isPureKanaReading(cols[1])) {
          // 3-col Taiwan table: [0]単語 [1]読み [2]訳語
          reading = cols[1];
          const splitM = splitNativeAndEn(cols[2]);
          native = splitM.native;
          en = (splitM.en !== splitM.native) ? splitM.en : '';
        } else {
          // 3-col: [0]単語(読み) [1]母国語訳 [2]英語訳
          native = cols[1] || '';
          en = cols[2] || '';
        }
      } else {
        const splitM = splitNativeAndEn(cols[1] || '');
        native = splitM.native;
        en = splitM.en;
      }

      results.push({
        word: word,
        reading: reading || word,
        native: native,
        en: en,
        exampleJa: exampleJa,
        exampleTrans: exampleTrans,
        nuance: nuance
      });
    }
    return results;
  }

  function buildStudentContextBarHtml(studentId) {
    // 案A(FIX-212): 先生用の生徒情報・公開状態・生徒切替は mypage.html の上部統合カードへ一本化（重複3段バー＆絵文字水色バー廃止）
    return '';
  }

  function ensureCalendarInitialized(studentId, allReviews) {
    const dated = (allReviews || []).find(r => /^\d{4}-\d{2}-\d{2}$/.test(String(r.date || '')));
    const hasDated = !!dated;
    if (calendarInitializedForStudent === studentId && (calendarInitializedHasReviews || !hasDated)) return;
    calendarInitializedForStudent = studentId;
    calendarInitializedHasReviews = hasDated;
    if (dated) {
      const parts = dated.date.split('-').map(Number);
      calendarYear = parts[0];
      calendarMonth = parts[1];
      calendarSelectedDate = dated.date;
    } else {
      const now = new Date();
      calendarYear = now.getFullYear();
      calendarMonth = now.getMonth() + 1;
      calendarSelectedDate = '';
    }
  }

  function buildSidebarCalendarHtml(allReviews, currentRev) {
    const en = isReviewUiEn();
    const byDate = {};
    (allReviews || []).forEach(r => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(r.date || ''))) {
        if (!byDate[r.date]) byDate[r.date] = [];
        byDate[r.date].push(r);
      }
    });

    const activeDate = (currentRev && /^\d{4}-\d{2}-\d{2}$/.test(String(currentRev.date || '')))
      ? currentRev.date
      : calendarSelectedDate;

    const firstDay = new Date(calendarYear, calendarMonth - 1, 1).getDay();
    const daysInMonth = new Date(calendarYear, calendarMonth, 0).getDate();
    const pad2 = n => String(n).padStart(2, '0');

    let monthLessonCount = 0;
    let cellsHtml = '';
    for (let i = 0; i < firstDay; i++) {
      cellsHtml += `<div class="lhr-uni-cal-empty"></div>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${calendarYear}-${pad2(calendarMonth)}-${pad2(d)}`;
      const matches = byDate[iso] || [];
      const hasLesson = matches.length > 0;
      if (hasLesson) monthLessonCount += matches.length;
      const isSelected = iso === activeDate && hasLesson;
      const titleTip = hasLesson ? (matches.map(m => normalizeDisplayTitle(m.title)).filter(Boolean).join(' / ') || iso) : (en ? `${iso} (No lesson)` : `${iso}（授業記録なし）`);
      const cls = isSelected ? 'selected' : (hasLesson ? 'saved' : 'unsaved');
      const legacyCls = hasLesson ? 'lh-cal-cell has-lesson' : 'lh-cal-cell';
      cellsHtml += `
        <button type="button"
          class="${legacyCls} lhr-uni-cal-cell ${cls}"
          onclick="window.LessonHub.selectCalendarDate('${iso}')"
          title="${escapeHtml(titleTip)}">${d}</button>
      `;
    }

    const monthEn = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][calendarMonth - 1] || '';
    const monthTitle = en ? `${monthEn} ${calendarYear}` : `${calendarYear}年 ${calendarMonth}月`;
    const dow = en ? ['S','M','T','W','T','F','S'] : ['日','月','火','水','木','金','土'];

    return `
      <div class="lhr-uni-cal" id="lh-review-calendar">
        <div class="lhr-uni-cal-head">
          <button type="button" class="lhr-uni-cal-nav" onclick="window.LessonHub.shiftCalendarMonth(-1)" title="${en ? 'Previous month' : '前の月'}">${LH_LINE_ICONS.chevLeft}</button>
          <span class="lhr-uni-cal-month">${LH_LINE_ICONS.calendar}<span>${monthTitle}</span></span>
          <button type="button" class="lhr-uni-cal-nav" onclick="window.LessonHub.shiftCalendarMonth(1)" title="${en ? 'Next month' : '次の月'}">${LH_LINE_ICONS.chevRight}</button>
        </div>
        <div class="lhr-uni-cal-dow">
          ${dow.map((lbl, idx) => `<span class="${idx === 0 ? 'sun' : (idx === 6 ? 'sat' : '')}">${lbl}</span>`).join('')}
        </div>
        <div class="lhr-uni-cal-grid">
          ${cellsHtml}
        </div>
        <div class="lhr-uni-cal-foot">
          <span class="lhr-uni-cal-legend"><span class="lhr-uni-cal-swatch"></span><span>${en ? 'Lesson day' : '授業あり'}</span></span>
          <div style="display:flex; align-items:center; gap:6px;">
            ${calendarSelectedDate ? `<button type="button" onclick="window.LessonHub.clearCalendarDateFilter()" style="background:none; border:none; color:#283655; font-weight:700; font-size:11.5px; cursor:pointer; text-decoration:underline; padding:0;">${en ? 'Show all' : '全日程'}</button>` : ''}
            <span class="lhr-uni-cal-badge">${en ? `${monthLessonCount} ${monthLessonCount === 1 ? 'lesson' : 'lessons'}` : `${monthLessonCount}回`}</span>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // ✏️ TEACHER INLINE PEN QUICK MENU & ZERO-RED 2-COLUMN EDIT MODAL (FIX-256)
  // =========================================================================
  function buildQuickMenuHtml(kind, targetId, currentTitle) {
    if (!isRealTeacher()) return '';
    const isOpen = quickMenuState.open && quickMenuState.kind === kind && String(quickMenuState.targetId) === String(targetId);
    const safeId = escapeHtml(String(targetId));
    const safeTitle = escapeHtml(String(currentTitle || ''));
    const delLabel = kind === 'board' ? 'この板書を削除' : 'このノートを削除';

    let popoverHtml = '';
    if (isOpen) {
      popoverHtml = `
        <div class="lhr-qm-popover" id="lhr-qm-popover" onclick="event.stopPropagation()">
          <div class="lhr-qm-top">
            <div class="lhr-qm-label">タイトル</div>
            <div class="lhr-qm-row">
              <div class="lhr-qm-input-wrap">
                <input id="lhr-qm-title-input" type="text" class="lhr-qm-input" value="${safeTitle}" placeholder="タイトルなし" oninput="const b=document.getElementById('lhr-qm-clear-btn');if(b)b.style.display=this.value?'inline-flex':'none';" onkeydown="if(event.key==='Enter'){event.preventDefault();window.LessonHub.saveQuickTitle();} if(event.key==='Escape'){window.LessonHub.closeQuickMenu();}" />
                <button type="button" id="lhr-qm-clear-btn" class="lhr-qm-clear-x" style="display:${currentTitle ? 'inline-flex' : 'none'};" onclick="window.LessonHub.clearQuickTitleInput()" title="クリア" aria-label="クリア">${LH_LINE_ICONS.closeSm}</button>
              </div>
              <button type="button" class="lhr-qm-save-btn" onclick="window.LessonHub.saveQuickTitle()">保存</button>
            </div>
          </div>
          <div class="lhr-qm-divider"></div>
          <div class="lhr-qm-actions">
            <button type="button" class="lhr-qm-item" id="lhr-qm-open-detail-btn" onclick="window.LessonHub.openInlineEditModal('${kind}', '${safeId}', event)">
              <span style="display:inline-flex;align-items:center;gap:8px;">
                <span style="color:#475569;display:inline-flex;">${LH_LINE_ICONS.editDoc}</span>
                <span>内容を詳しく編集</span>
              </span>
              <span style="color:#94A3B8;display:inline-flex;">${LH_LINE_ICONS.chevRight}</span>
            </button>
            ${!quickMenuState.confirmDelete ? `
              <button type="button" class="lhr-qm-item is-muted" id="lhr-qm-delete-btn" onclick="window.LessonHub.requestQuickMenuDelete(event)">
                <span style="display:inline-flex;align-items:center;gap:8px;">
                  <span style="display:inline-flex;">${LH_LINE_ICONS.trash}</span>
                  <span>${delLabel}</span>
                </span>
              </button>
            ` : `
              <div class="lhr-qm-confirm" id="lhr-qm-delete-confirm">
                <div style="font-size:12.5px;font-weight:700;color:#1E293B;margin-bottom:3px;">本当に削除していいですか？</div>
                <div style="font-size:12px;color:#64748B;margin-bottom:10px;">生徒の画面からも消えて元に戻せません。</div>
                <div style="display:flex;justify-content:flex-end;gap:6px;">
                  <button type="button" class="lhr-ed-btn-ghost" style="padding:5px 10px;font-size:12px;" onclick="window.LessonHub.cancelQuickMenuDelete(event)">キャンセル</button>
                  <button type="button" class="lhr-ed-btn-del-confirm" id="lhr-qm-delete-yes-btn" style="padding:5px 11px;font-size:12px;" onclick="window.LessonHub.confirmQuickMenuDelete(event)">はい、削除する</button>
                </div>
              </div>
            `}
          </div>
        </div>
      `;
    }

    return `
      <div class="lhr-pen-wrap" onclick="event.stopPropagation()">
        <button type="button" class="lhr-pen-btn ${isOpen ? 'is-open' : ''}" data-pen-kind="${kind}" data-pen-target="${safeId}" onclick="window.LessonHub.toggleQuickMenu('${kind}', '${safeId}', event)" title="編集・削除" aria-label="編集・削除">${LH_LINE_ICONS.edit}</button>
        ${popoverHtml}
      </div>
    `;
  }

  function syncEditModalBasicInputs() {
    if (!editModalState.open || !editModalState.draft) return;
    const tEl = document.getElementById('lhr-ed-title');
    const dEl = document.getElementById('lhr-ed-date');
    const cEl = document.getElementById('lhr-ed-comment');
    const jEl = document.getElementById('lhr-ed-json');
    if (tEl) editModalState.draft.title = tEl.value;
    if (dEl) editModalState.draft.date = dEl.value;
    if (cEl) editModalState.draft.teacherComment = cEl.value;
    if (jEl) {
      editModalState.draft.jsonText = jEl.value;
    }
  }

  function ensureEditModalRoot() {
    let root = document.getElementById('lh-edit-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'lh-edit-modal-root';
      document.body.appendChild(root);
    }
    return root;
  }

  function renderEditModalOverlay() {
    const root = ensureEditModalRoot();
    if (!editModalState.open || !editModalState.draft || !isRealTeacher()) {
      root.innerHTML = '';
      return;
    }
    ensureReviewV2Styles();
    const isBoard = editModalState.kind === 'board';
    const d = editModalState.draft;
    const navItems = isBoard
      ? [
          { k: 'basic', icon: LH_LINE_ICONS.sliders, label: '基本情報', count: '' },
          { k: 'boards', icon: LH_LINE_ICONS.boardSm, label: '板書', count: d.boards.length }
        ]
      : [
          { k: 'basic', icon: LH_LINE_ICONS.sliders, label: '基本情報', count: '' },
          { k: 'content', icon: LH_LINE_ICONS.book, label: '単語・言い換え', count: d.vocab.length + d.grammar.length },
          { k: 'json', icon: LH_LINE_ICONS.code, label: 'AIデータ', count: '' }
        ];

    let rightBody = '';
    if (editModalState.tab === 'basic') {
      rightBody = `
        <div style="display:flex;flex-direction:column;gap:20px;max-width:460px;">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
              <label for="lhr-ed-title" style="font-size:12.5px;font-weight:700;color:#1E293B;">タイトル</label>
              ${d.title ? `<button type="button" onclick="window.LessonHub.clearEditModalTitle()" style="background:none;border:none;color:#64748B;font-size:12px;font-weight:600;cursor:pointer;padding:0;">クリア</button>` : ''}
            </div>
            <input id="lhr-ed-title" type="text" class="lhr-ed-input" value="${escapeHtml(d.title)}" placeholder="タイトルなし" oninput="window.LessonHub.updateEditModalField('title', this.value)" />
          </div>

          <div style="max-width:190px;">
            <label for="lhr-ed-date" style="display:block;font-size:12.5px;font-weight:700;color:#1E293B;margin-bottom:6px;">${isBoard ? '日付' : '授業日'}</label>
            <input id="lhr-ed-date" type="date" class="lhr-ed-input" value="${escapeHtml(d.date)}" oninput="window.LessonHub.updateEditModalField('date', this.value)" />
          </div>

          ${!isBoard ? `
            <div>
              <label for="lhr-ed-comment" style="display:block;font-size:12.5px;font-weight:700;color:#1E293B;margin-bottom:6px;">先生からのひとこと</label>
              <textarea id="lhr-ed-comment" rows="3" class="lhr-ed-textarea" placeholder="任意" oninput="window.LessonHub.updateEditModalField('teacherComment', this.value)">${escapeHtml(d.teacherComment)}</textarea>
            </div>
          ` : ''}
        </div>
      `;
    } else if (editModalState.tab === 'content' && !isBoard) {
      rightBody = `
        <div style="display:flex;flex-direction:column;gap:18px;">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
              <span style="font-size:12.5px;font-weight:700;color:#1E293B;">単語（${d.vocab.length}語）</span>
              <button type="button" class="lhr-ed-btn-ghost" style="padding:4px 10px;font-size:12px;" onclick="window.LessonHub.addEditModalVocab()">${LH_LINE_ICONS.plus}<span>追加</span></button>
            </div>
            ${d.vocab.length ? `
              <div style="border:1px solid #E2E8F0;border-radius:2px;overflow:hidden;">
                ${d.vocab.map((v, i) => `
                  <div style="padding:10px 12px;background:${i % 2 === 0 ? '#FFFFFF' : '#FAFBFD'};border-bottom:${i < d.vocab.length - 1 ? '1px solid #E8EEF5' : 'none'};display:flex;flex-direction:column;gap:7px;">
                    <div style="display:grid;grid-template-columns:1fr 1fr 28px;gap:8px;align-items:center;">
                      <input type="text" class="lhr-ed-input" style="padding:6px 9px;font-weight:700;" value="${escapeHtml(v.word || '')}" placeholder="単語" oninput="window.LessonHub.updateEditModalVocab(${i}, 'word', this.value)" />
                      <input type="text" class="lhr-ed-input" style="padding:6px 9px;" value="${escapeHtml(v.reading || '')}" placeholder="読み（ひらがな）" oninput="window.LessonHub.updateEditModalVocab(${i}, 'reading', this.value)" />
                      <button type="button" onclick="window.LessonHub.removeEditModalVocab(${i})" title="削除" style="width:28px;height:28px;border:none;background:transparent;color:#94A3B8;border-radius:2px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;" onmouseover="this.style.background='#F1F5F9';this.style.color='#334155'" onmouseout="this.style.background='transparent';this.style.color='#94A3B8'">${LH_LINE_ICONS.trash}</button>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                      <input type="text" class="lhr-ed-input" style="padding:6px 9px;background:#F8FAFC;" value="${escapeHtml(v.native || '')}" placeholder="母語訳" oninput="window.LessonHub.updateEditModalVocab(${i}, 'native', this.value)" />
                      <input type="text" class="lhr-ed-input" style="padding:6px 9px;background:#F8FAFC;" value="${escapeHtml(v.en || '')}" placeholder="英語訳（任意）" oninput="window.LessonHub.updateEditModalVocab(${i}, 'en', this.value)" />
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : `
              <div style="border:1px dashed #CBD5E1;border-radius:2px;padding:18px;text-align:center;font-size:12.5px;color:#64748B;">単語はありません</div>
            `}
          </div>

          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
              <span style="font-size:12.5px;font-weight:700;color:#1E293B;">自然な言い換え（${d.grammar.length}件）</span>
              <button type="button" class="lhr-ed-btn-ghost" style="padding:4px 10px;font-size:12px;" onclick="window.LessonHub.addEditModalGrammar()">${LH_LINE_ICONS.plus}<span>追加</span></button>
            </div>
            ${d.grammar.length ? `
              <div style="border:1px solid #E2E8F0;border-radius:2px;overflow:hidden;">
                ${d.grammar.map((g, i) => `
                  <div style="padding:10px 12px;background:#FFFFFF;border-bottom:${i < d.grammar.length - 1 ? '1px solid #E8EEF5' : 'none'};display:flex;flex-direction:column;gap:6px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span style="font-size:12px;font-weight:700;color:#64748B;width:44px;flex-shrink:0;">Before</span>
                      <input type="text" class="lhr-ed-input" style="padding:6px 9px;" value="${escapeHtml(g.wrong || '')}" placeholder="元の表現" oninput="window.LessonHub.updateEditModalGrammar(${i}, 'wrong', this.value)" />
                      <button type="button" onclick="window.LessonHub.removeEditModalGrammar(${i})" title="削除" style="width:28px;height:28px;border:none;background:transparent;color:#94A3B8;border-radius:2px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;" onmouseover="this.style.background='#F1F5F9';this.style.color='#334155'" onmouseout="this.style.background='transparent';this.style.color='#94A3B8'">${LH_LINE_ICONS.trash}</button>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span style="font-size:12px;font-weight:700;color:#2F4066;width:44px;flex-shrink:0;">After</span>
                      <input type="text" class="lhr-ed-input" style="padding:6px 9px;background:#F8FAFC;font-weight:700;" value="${escapeHtml(g.correct || '')}" placeholder="自然な表現" oninput="window.LessonHub.updateEditModalGrammar(${i}, 'correct', this.value)" />
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : `
              <div style="border:1px dashed #CBD5E1;border-radius:2px;padding:14px;text-align:center;font-size:12.5px;color:#64748B;">自然な言い換えはありません</div>
            `}
          </div>
        </div>
      `;
    } else if (editModalState.tab === 'boards' && isBoard) {
      rightBody = d.boards.length ? `
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;">
          ${d.boards.map((img, i) => `
            <div style="border:1px solid #DCE4EE;border-radius:2px;background:#FFFFFF;overflow:hidden;">
              <div style="height:96px;background:#F8FAFC;border-bottom:1px solid #E8EEF5;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:4px;">
                <img ${buildMediaImgAttrs(img)} alt="板書 #${i + 1}" style="max-width:100%;max-height:100%;object-fit:contain;display:block;" />
              </div>
              <div style="padding:6px 9px;display:flex;align-items:center;justify-content:space-between;">
                <span style="font-size:12px;font-weight:600;color:#64748B;">#${i + 1}</span>
                <button type="button" data-remove-board-idx="${i}" onclick="window.LessonHub.removeEditModalBoard(${i})" style="background:transparent;border:none;color:#64748B;font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:4px;padding:2px 5px;border-radius:2px;font-family:inherit;" onmouseover="this.style.background='#F1F5F9';this.style.color='#1E293B'" onmouseout="this.style.background='transparent';this.style.color='#64748B'">
                  ${LH_LINE_ICONS.trash}<span>外す</span>
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `<div style="border:1px dashed #CBD5E1;border-radius:2px;padding:28px;text-align:center;font-size:12.5px;color:#64748B;">保存するとこの日の板書はすべて削除されます</div>`;
    } else if (editModalState.tab === 'json' && !isBoard) {
      rightBody = `
        <div style="display:flex;flex-direction:column;gap:8px;height:100%;">
          <div style="font-size:12px;color:#64748B;">AIで作ったJSONを貼り付けて上書きできます。</div>
          ${editModalState.jsonError ? `<div style="padding:8px 10px;background:#F8FAFC;border:1px solid #334155;color:#1E293B;font-size:12px;font-weight:700;border-radius:2px;">${escapeHtml(editModalState.jsonError)}</div>` : ''}
          <textarea id="lhr-ed-json" rows="12" class="lhr-ed-textarea" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.55;background:#F8FAFC;flex:1;" oninput="window.LessonHub.updateEditModalJson(this.value)">${escapeHtml(d.jsonText || '')}</textarea>
        </div>
      `;
    }

    const delConfirmMsg = isBoard
      ? `この日の板書（${escapeHtml(d.date)}${d.title ? `・${escapeHtml(d.title)}` : ''}）を削除します。<br/>生徒の画面からも消えて元に戻せません。`
      : `この復習ノート（${escapeHtml(d.date)}${d.title ? `・${escapeHtml(d.title)}` : ''}）を削除します。<br/>生徒の画面からも消えて元に戻せません。`;

    const confirmDialogHtml = editModalState.confirmDelete ? `
      <div class="lhr-ed-confirm-backdrop" id="lhr-ed-delete-confirm" onclick="window.LessonHub.cancelEditModalDelete()">
        <div class="lhr-ed-confirm-box" onclick="event.stopPropagation()">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
            <div style="width:34px;height:34px;border-radius:2px;background:#F1F5F9;border:1px solid #DCE4EE;color:#334155;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
              ${LH_LINE_ICONS.trash}
            </div>
            <div style="font-size:14.5px;font-weight:800;color:#1E293B;">本当に削除していいですか？</div>
          </div>
          <p style="font-size:12.5px;color:#64748B;margin:0 0 18px 0;line-height:1.6;">${delConfirmMsg}</p>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="lhr-ed-btn-ghost" onclick="window.LessonHub.cancelEditModalDelete()">キャンセル</button>
            <button type="button" class="lhr-ed-btn-del-confirm" id="lhr-ed-delete-yes-btn" onclick="window.LessonHub.confirmEditModalDelete()">はい、削除する</button>
          </div>
        </div>
      </div>
    ` : '';

    root.innerHTML = `
      <div class="lhr-ed-overlay" id="lhr-ed-overlay" onclick="window.LessonHub.closeInlineEditModal()">
        <div class="lhr-ed-shell" onclick="event.stopPropagation()">
          <div class="lhr-ed-head">
            <div style="display:flex;align-items:center;gap:9px;">
              <span style="font-size:14.5px;font-weight:800;color:#1E293B;">${isBoard ? '板書を編集' : '復習ノートを編集'}</span>
              <span style="font-size:12px;font-weight:700;color:#64748B;background:#F1F5F9;padding:1px 8px;border-radius:2px;font-variant-numeric:tabular-nums;">${escapeHtml(d.date)}</span>
            </div>
            <button type="button" onclick="window.LessonHub.closeInlineEditModal()" aria-label="閉じる" style="width:28px;height:28px;border:none;background:transparent;color:#64748B;border-radius:2px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;" onmouseover="this.style.background='#F1F5F9'" onmouseout="this.style.background='transparent'">${LH_LINE_ICONS.close}</button>
          </div>

          <div class="lhr-ed-body">
            <div class="lhr-ed-nav">
              <div class="lhr-ed-nav-list">
                ${navItems.map(it => `
                  <button type="button" class="lhr-ed-nav-btn ${editModalState.tab === it.k ? 'active' : ''}" data-ed-tab="${it.k}" onclick="window.LessonHub.switchEditModalTab('${it.k}')">
                    <span style="display:inline-flex;align-items:center;gap:8px;">
                      <span style="display:inline-flex;opacity:0.85;">${it.icon}</span>
                      <span>${it.label}</span>
                    </span>
                    ${it.count !== '' ? `<span style="font-size:12px;color:#64748B;font-variant-numeric:tabular-nums;">${it.count}</span>` : ''}
                  </button>
                `).join('')}
              </div>
              <div class="lhr-ed-nav-del-wrap" style="border-top:1px solid #E2E8F0;padding-top:10px;">
                <button type="button" class="lhr-ed-btn-del-quiet" id="lhr-ed-delete-btn" onclick="window.LessonHub.requestEditModalDelete()">
                  ${LH_LINE_ICONS.trash}<span>${isBoard ? '板書を削除' : 'ノートを削除'}</span>
                </button>
              </div>
            </div>

            <div class="lhr-ed-main">
              ${rightBody}
            </div>
          </div>

          <div class="lhr-ed-foot">
            <button type="button" class="lhr-ed-btn-ghost" onclick="window.LessonHub.closeInlineEditModal()">キャンセル</button>
            <button type="button" class="lhr-ed-btn-primary" id="lhr-ed-save-btn" onclick="window.LessonHub.saveInlineEditModal()">${LH_LINE_ICONS.check}<span>保存する</span></button>
          </div>

          ${confirmDialogHtml}
        </div>
      </div>
    `;
    hydrateRenderedPrivateMedia(root);
  }

  // =========================================================================
  // 📒 RENDER TAB 3: 授業の復習 (Plan C Underline Tabs + Unified No-Today Calendar)
  // =========================================================================
  function renderLessonReviewSection() {
    const container = document.getElementById('sec-review');
    if (!container) return;
    ensureReviewV2Styles();

    const en = isReviewUiEn();
    const studentId = getTargetStudentId();
    ensureMigratedReviewsLoaded(studentId);
    pullLessonHubCloud(studentId);
    const profile = getStudentProfile(studentId);
    // Review tab strictly shows review notes ONLY (Whiteboard-only records are completely separated into Whiteboard tab)
    const allReviews = getReviews(studentId).filter(hasReviewNoteContent);
    ensureCalendarInitialized(studentId, allReviews);

    const q = reviewSearchQuery.trim().toLowerCase();

    let filteredReviews = q
      ? allReviews.filter(r => {
          const hay = [
            r.date, normalizeDisplayTitle(r.title), r.teacherComment || '', ...(r.tags || []),
            ...(r.vocab || []).map(v => `${v.word} ${v.reading} ${v.native} ${v.en} ${v.nuance || ''} ${v.noteJa || ''} ${v.noteNative || ''}`),
            ...(r.grammar || []).map(g => `${g.wrong} ${g.correct} ${g.whyJa} ${g.whySub || ''}`)
          ].join(' ').toLowerCase();
          return hay.includes(q);
        })
      : allReviews;

    if (sidebarViewMode === 'calendar' && calendarSelectedDate && !q) {
      const exactMatches = filteredReviews.filter(r => r.date === calendarSelectedDate);
      if (exactMatches.length > 0) {
        filteredReviews = exactMatches;
      }
    }

    if (selectedReviewId === '__none__') {
      // Preserve explicit empty-date selection so teacher can reach "Create note for this date" CTA (FIX-272)
    } else if (!selectedReviewId || !filteredReviews.find(r => r.id === selectedReviewId)) {
      selectedReviewId = filteredReviews[0] ? filteredReviews[0].id : null;
    }
    const currentRev = (selectedReviewId === '__none__') ? null : (filteredReviews.find(r => r.id === selectedReviewId) || null);
    const isReviewSectionVisible = container && container.style.display !== 'none';
    if (isReviewSectionVisible && currentRev && currentRev.id && studentId) {
      try {
        if ((currentRev.isSample || isSampleEntryId(currentRev.id)) && studentId !== TEST_DEMO_STUDENT_ID) {
          const previewSeen = new Set(JSON.parse(sessionStorage.getItem('haku_draft_preview_seen_reviews') || '[]'));
          if (!previewSeen.has(currentRev.id)) {
            previewSeen.add(currentRev.id);
            sessionStorage.setItem('haku_draft_preview_seen_reviews', JSON.stringify(Array.from(previewSeen)));
          }
        } else {
          const seenKey = 'haku_seen_reviews_' + studentId;
          const seenArr = JSON.parse(localStorage.getItem(seenKey) || '[]');
          const seenSet = new Set(Array.isArray(seenArr) ? seenArr : []);
          if (!seenSet.has(currentRev.id)) {
            seenSet.add(currentRev.id);
            localStorage.setItem(seenKey, JSON.stringify(Array.from(seenSet)));
          }
        }
      } catch (e) {}
    }
    const nativeHeader = getLangLabel(profile.lang);

    const dateIndexHtml = filteredReviews.length > 0
      ? filteredReviews.map(r => {
          const isAct = r.id === selectedReviewId;
          const vCnt = Array.isArray(r.vocab) ? r.vocab.length : 0;
          const rDispTitle = normalizeDisplayTitle(r.title);
          return `
            <button type="button" onclick="window.LessonHub.selectReview('${r.id}')" class="lh-date-card ${isAct ? 'active' : ''}">
              <div class="lh-date-top">
                <span class="lh-date-pill">${escapeHtml(r.date)}</span>
                ${vCnt > 0 ? `<span class="lh-date-counts">${en ? `${vCnt}w` : `${vCnt}語`}</span>` : ''}
              </div>
              ${rDispTitle ? `<div class="lh-date-title">${escapeHtml(rDispTitle)}</div>` : ''}
            </button>
          `;
        }).join('')
      : `<div style="padding:16px 10px; text-align:center; font-size:0.8rem; color:#667085;">${en ? `No review notes for ${escapeHtml(profile.name)} yet.` : `${escapeHtml(profile.name)}さんの復習ノートはまだありません`}</div>`;

    let mainRightHtml = '';
    if (!currentRev) {
      const isEmptyCalendarPick = (selectedReviewId === '__none__' && !!calendarSelectedDate);
      mainRightHtml = `
        <div class="lh-empty-box">
          <div style="font-size:1.02rem; font-weight:800; color:#283655; margin-bottom:6px;">${isEmptyCalendarPick
            ? (en ? `No review note for ${escapeHtml(calendarSelectedDate)}` : `${escapeHtml(calendarSelectedDate)} の復習ノートはまだありません`)
            : (en ? `No lesson review notes for ${escapeHtml(profile.name)} yet` : `${escapeHtml(profile.name)} さん専用の授業復習ノートはまだありません`)}</div>
          <div style="font-size:0.85rem; color:#667085;">${isEmptyCalendarPick
            ? (en ? 'Pick another highlighted date on the calendar, or return to all notes.' : 'カレンダーの別の日付を選ぶか、この日の新しい復習ノートを作成できます。')
            : (en ? `Notes saved by your teacher for ${escapeHtml(profile.name)} after class will appear here.` : `他の生徒の単語やサンプルが混ざることはありません。先生画面から ${escapeHtml(profile.name)} さんを選んで保存すると、このページだけに表示されます。`)}</div>
          <div style="margin-top:14px; display:flex; align-items:center; justify-content:center; gap:8px; flex-wrap:wrap;">
            ${(isRealTeacher() && calendarSelectedDate) ? `
              <button type="button" class="lh-primary-btn" onclick="window.LessonHub.startNewNoteForDate('${escapeHtml(calendarSelectedDate)}')">
                ＋ ${escapeHtml(calendarSelectedDate)} の復習ノートを作成する
              </button>
            ` : ''}
            ${isEmptyCalendarPick ? `
              <button type="button" class="lhr-btn-outline" onclick="window.LessonHub.clearCalendarDateFilter()">
                ${en ? 'Show all notes' : '全日程に戻る'}
              </button>
            ` : ''}
          </div>
        </div>`;
    } else {
      const vList = currentRev.vocab || [];
      const gList = currentRev.grammar || [];

      // Normalize active sub-tab against available review sections (Overview removed; default Show all -> Vocab Details -> Rephrasing)
      let subTab = activeReviewSubTab || 'all';
      if (subTab === 'overview' || subTab === 'board' || !['all', 'vocab', 'corr'].includes(subTab)) subTab = 'all';
      if (subTab === 'vocab' && vList.length === 0) subTab = 'all';
      if (subTab === 'corr' && gList.length === 0) subTab = 'all';
      activeReviewSubTab = subTab;

      const showVocabTable = (subTab === 'all') && vList.length > 0;
      const showVocab = (subTab === 'vocab' || subTab === 'all') && vList.length > 0;
      const showCorr = (subTab === 'corr' || subTab === 'all') && gList.length > 0;
      const teacherCommentTrimmed = String(currentRev.teacherComment || '').trim();
      const currentRevDisplayTitle = normalizeDisplayTitle(currentRev.title);
      const canTeacherEditRev = isRealTeacher() && !currentRev.isLegacyArchive && !currentRev.isSample;

      const savedFlags = vList.map(v => isWordInStudentMylist(studentId, v.word));
      const unsavedCount = savedFlags.filter(f => !f).length;
      const saveAllBtnHtml = vList.length ? `
        <button type="button" class="lhr-save-pill lhr-save-all-btn ${unsavedCount === 0 ? 'is-saved' : ''}" onclick="window.LessonHub.addAllCurrentVocabToMylist()" title="${unsavedCount === 0 ? (en ? 'All words are in My List' : 'すべてマイリストに保存済み') : (en ? 'Save all words to My List' : 'この授業の単語をすべてマイリストに保存')}">
          ${unsavedCount === 0 ? LH_LINE_ICONS.starFilled : LH_LINE_ICONS.starOutline}
          <span>${unsavedCount === 0 ? (en ? 'All saved' : 'すべて保存済') : (en ? `Save all (${unsavedCount})` : `すべて保存 (${unsavedCount})`)}</span>
        </button>
      ` : '';

      const vocabRowsHtml = vList.map((v, idx) => {
        const speakTarget = (v.reading || v.word || '').replace(/'/g, "\\'");
        const showEn = v.en && v.en !== v.native;
        const isSaved = !!savedFlags[idx];
        return `
          <div class="lhr-v1-row">
            <div class="lhr-v1-cell-word">
              <button type="button" class="lhr-word-jump-btn" onclick="window.LessonHub.jumpToReviewWord(${idx})">${escapeHtml(v.word)}</button>
              ${v.reading ? `<div class="lhr-v1-read">${escapeHtml(v.reading)}</div>` : ''}
            </div>
            <div class="lhr-v1-cell-mean">
              <div class="lhr-v1-native">${escapeHtml(v.native || v.en || '')}</div>
              ${showEn ? `<div class="lhr-v1-en">${escapeHtml(v.en)}</div>` : ''}
            </div>
            <div class="lhr-v1-cell-audio">
              <button type="button" class="lhr-save-btn ${isSaved ? 'is-saved' : ''}" onclick="window.LessonHub.addSingleVocabToMylist(${idx})" title="${isSaved ? (en ? 'Saved in My List' : 'マイリスト保存済み') : (en ? 'Save to My List' : 'マイリストに保存')}" aria-label="${isSaved ? (en ? 'Saved in My List' : 'マイリスト保存済み') : (en ? 'Save to My List' : 'マイリストに保存')}">${isSaved ? LH_LINE_ICONS.starFilled : LH_LINE_ICONS.starOutline}</button>
              <button type="button" class="lhr-audio-btn" onclick="window.LessonHub.speak('${speakTarget}')" title="${en ? 'Listen' : '発音を聞く'}">${LH_LINE_ICONS.volume}</button>
            </div>
          </div>
        `;
      }).join('');

      const corrSummaryRowsHtml = gList.map(g => {
        const speakOk = String(g.correct || '').replace(/（.*?）/g, '').replace(/'/g, "\\'");
        return `
          <div class="lhr-corr-row">
            <div class="lhr-pair-stack">
              ${g.wrong ? `
                <div class="lhr-pair-line">
                  <span class="lhr-badge-before">Before</span>
                  <span class="lhr-before-text">${escapeHtml(g.wrong)}</span>
                </div>
              ` : ''}
              <div class="lhr-pair-line">
                <span class="lhr-badge-after">After</span>
                <span class="lhr-after-text">${escapeHtml(g.correct)}</span>
              </div>
            </div>
            <button type="button" class="lhr-audio-btn is-pink" onclick="window.LessonHub.speak('${speakOk}')" title="${en ? 'Play audio' : 'お手本音声'}">${LH_LINE_ICONS.volume}</button>
          </div>
        `;
      }).join('');

      const vocabDetailCardsHtml = vList.map((v, idx) => {
        const speakTarget = (v.reading || v.word || '').replace(/'/g, "\\'");
        const isSaved = !!savedFlags[idx];
        const exList = (Array.isArray(v.examples) && v.examples.length)
          ? v.examples
          : (v.exampleJa ? [{ jp: v.exampleJa, native: v.exampleTrans || '', en: '' }] : []);
        const noteJa = v.noteJa || v.nuance || '';
        const noteSub = v.noteNative || '';
        const watchoutJa = v.watchoutJa || '';
        const watchoutSub = v.watchoutNative || '';
        const cmpList = Array.isArray(v.compare) ? v.compare : [];
        const relList = Array.isArray(v.related) ? v.related : [];
        const numBadge = String(idx + 1).padStart(2, '0');
        return `
          <article id="lh-word-detail-${idx}" class="lhr-word-card">
            <div class="lhr-word-card-head">
              <div style="display:flex; align-items:center; gap:9px; flex-wrap:wrap;">
                <span class="lhr-word-num">${numBadge}</span>
                <span style="font-size:18px; font-weight:800; color:#1E2C4A;">${escapeHtml(v.word)}</span>
                <span style="font-size:13px; font-weight:700; color:#3E5D8B;">${escapeHtml(v.reading || '')}</span>
                <button type="button" class="lhr-audio-btn" onclick="window.LessonHub.speak('${speakTarget}')" title="${en ? 'Listen' : '発音を聞く'}">${LH_LINE_ICONS.volume}</button>
                <button type="button" class="lhr-save-btn ${isSaved ? 'is-saved' : ''}" onclick="window.LessonHub.addSingleVocabToMylist(${idx})" title="${isSaved ? (en ? 'Saved in My List' : 'マイリスト保存済み') : (en ? 'Save to My List' : 'マイリストに保存')}" aria-label="${isSaved ? (en ? 'Saved in My List' : 'マイリスト保存済み') : (en ? 'Save to My List' : 'マイリストに保存')}">${isSaved ? LH_LINE_ICONS.starFilled : LH_LINE_ICONS.starOutline}</button>
              </div>
              <div style="font-size:13.5px; font-weight:800; color:#181D27;">
                ${escapeHtml(v.native || '')}${v.en && v.en !== v.native ? ` <span style="color:#667085; font-weight:500; font-size:12px;">(${escapeHtml(v.en)})</span>` : ''}
              </div>
            </div>
            <div class="lhr-word-card-body">
              ${(watchoutJa || watchoutSub) ? `
                <div style="background:#FFFDF7; border:1px solid #E8DEC0; padding:9px 13px; font-size:12.5px; line-height:1.6;">
                  <span style="font-weight:700; color:#6D5116;">${en ? 'Watch out:' : '間違えやすいポイント：'}</span>
                  ${(reviewNoteLang !== 'native' && watchoutJa) ? `<div style="color:#475467; margin-top:2px;">${escapeHtml(watchoutJa)}</div>` : ''}
                  ${(reviewNoteLang !== 'ja' && watchoutSub) ? `<div style="color:#181D27; font-weight:500; margin-top:2px;">${escapeHtml(watchoutSub)}</div>` : ''}
                </div>
              ` : ''}
              ${exList.length ? `
                <div style="display:flex; flex-direction:column; gap:8px;">
                  ${exList.map(ex => {
                    const speakEx = String(ex.jp || '').replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '').replace(/<[^>]+>/g, '').replace(/'/g, "\\'");
                    return `
                      <div class="lhr-ex-item">
                        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px;">
                          <div style="font-size:15px; font-weight:600; color:#181D27; line-height:1.85;">${sanitizeRubyHtml(ex.jp || '')}</div>
                          ${speakEx ? `<button type="button" class="lhr-audio-btn" onclick="window.LessonHub.speak('${speakEx}')" title="${en ? 'Play sentence' : '例文を読み上げ'}">${LH_LINE_ICONS.volume}</button>` : ''}
                        </div>
                        ${ex.native ? `<div style="font-size:12.5px; color:#1E2C4A; font-weight:600; margin-top:4px;">${escapeHtml(ex.native)}</div>` : ''}
                        ${ex.en ? `<div style="font-size:12px; color:#667085; margin-top:2px;">${escapeHtml(ex.en)}</div>` : ''}
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : ''}

              ${(noteJa || noteSub) ? `
                <div class="lhr-note-grid">
                  ${(reviewNoteLang !== 'native' && noteJa) ? `
                    <div class="lhr-note-ja">
                      <div style="font-size:12px; font-weight:700; color:#5C697F; margin-bottom:4px;">${en ? 'Explanation (JA)' : '日本語での解説'}</div>
                      <div style="color:#344054;">${escapeHtml(noteJa)}</div>
                    </div>
                  ` : ''}
                  ${(reviewNoteLang !== 'ja' && noteSub) ? `
                    <div class="lhr-note-sub">
                      <div style="font-size:12px; font-weight:700; color:#1E2C4A; margin-bottom:4px;">${escapeHtml(nativeHeader)}</div>
                      <div style="color:#181D27;">${escapeHtml(noteSub)}</div>
                    </div>
                  ` : ''}
                </div>
              ` : ''}

              ${cmpList.length ? `
                <div>
                  <div style="font-size:12px; font-weight:700; color:#5C697F; margin-bottom:6px;">${en ? 'Similar words' : '似ている言葉との違い'}</div>
                  <div class="lhr-cmp-grid">
                    ${cmpList.map(c => `
                      <div class="lhr-cmp-card">
                        <div style="font-weight:700; color:#1E2C4A;">${escapeHtml(c.term || '')}</div>
                        ${reviewNoteLang !== 'native' && c.descJa ? `<div style="color:#667085; margin-top:3px;">${escapeHtml(c.descJa)}</div>` : ''}
                        ${reviewNoteLang !== 'ja' && c.descNative ? `<div style="color:#181D27; margin-top:2px;">${escapeHtml(c.descNative)}</div>` : ''}
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              ${relList.length ? `
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:12px;">
                  <span style="font-weight:700; color:#667085;">${en ? 'Related:' : '関連語：'}</span>
                  ${relList.map(r => `<span style="background:#EEF5FF; border:1px solid #C5DAF5; border-radius:2px; padding:1px 8px; color:#26548A; font-weight:600;">${escapeHtml(r)}</span>`).join('')}
                </div>
              ` : ''}
            </div>
          </article>
        `;
      }).join('');

      const corrDetailCardsHtml = gList.map(g => {
        const speakOk = String(g.correct || '').replace(/（.*?）/g, '').replace(/'/g, "\\'");
        return `
          <div class="lhr-corr-detail-card">
            <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:12px;">
              <div class="lhr-pair-stack">
                ${g.wrong ? `
                  <div class="lhr-pair-line">
                    <span class="lhr-badge-before">Before</span>
                    <span class="lhr-before-text">${escapeHtml(g.wrong)}</span>
                  </div>
                ` : ''}
                <div class="lhr-pair-line">
                  <span class="lhr-badge-after">After</span>
                  <span class="lhr-after-text">${escapeHtml(g.correct)}</span>
                </div>
              </div>
              <button type="button" class="lhr-audio-btn is-pink" onclick="window.LessonHub.speak('${speakOk}')" title="${en ? 'Play audio' : 'お手本音声'}">${LH_LINE_ICONS.volume}</button>
            </div>
            ${(g.whyJa || g.whySub) ? `
              <div class="lhr-corr-why-grid">
                ${reviewNoteLang !== 'native' && g.whyJa ? `<div style="color:#475467;">${escapeHtml(g.whyJa)}</div>` : ''}
                ${reviewNoteLang !== 'ja' && g.whySub ? `<div style="color:#181D27; font-weight:500;">${escapeHtml(g.whySub)}</div>` : ''}
              </div>
            ` : ''}
          </div>
        `;
      }).join('');

      mainRightHtml = `
        <div class="${reviewShowFurigana ? '' : 'lhr-hide-furi'}">
          ${(currentRev.isSample && isRealTeacher()) ? `
            <div style="display:flex; justify-content:flex-end; margin-bottom:8px;">
              <button type="button" onclick="window.LessonHub.dismissSampleData()" style="background:#F8FAFC; border:1px solid #CBD5E1; color:#475569; padding:5px 11px; border-radius:2px; font-size:12px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px;">${LH_LINE_ICONS.trash}<span>見本サンプルを消す</span></button>
            </div>
          ` : ''}

          <!-- タイトル枠（1行クリアスカイ #EBF5FF・白日付バッジ横並び・タイトル未入力時は空欄・先生のみペンマーク直横） -->
          <div class="lhr-title-hero">
            <div class="lhr-hero-left">
              <span class="lhr-date-badge">${escapeHtml(currentRev.date)}</span>
              ${currentRevDisplayTitle ? `<h3 class="lhr-hero-title">${escapeHtml(currentRevDisplayTitle)}</h3>` : ''}
              ${currentRev.isSample ? `<span style="background:#FFFDF7; border:1px solid #E8DEC0; color:#6D5116; padding:1px 8px; border-radius:2px; font-size:11.5px; font-weight:700;">${en ? 'Sample' : '見本サンプル'}</span>` : ''}
              ${canTeacherEditRev ? buildQuickMenuHtml('review', currentRev.id, currentRevDisplayTitle) : ''}
            </div>
            ${vList.length ? (() => {
              const _ctaQs = new URLSearchParams();
              _ctaQs.set('source', 'lesson_review');
              if (currentRev.date && /^\d{4}-\d{2}-\d{2}$/.test(String(currentRev.date).trim())) {
                _ctaQs.set('lesson_date', String(currentRev.date).trim());
              }
              if (currentRev.id && !currentRev.isLegacyArchive) {
                _ctaQs.set('review_id', String(currentRev.id));
              }
              const _ctaHref = 'index.html?' + _ctaQs.toString();
              return `
              <a href="${escapeHtml(_ctaHref)}" class="lhr-hero-cta">
                ${LH_LINE_ICONS.layers}<span>${en ? 'Review cards' : 'カードで復習'}</span>${LH_LINE_ICONS.arrowRight}
              </a>`;
            })() : ''}
          </div>

          <!-- 先生からのひとこと（入力がある時のみ独立クリーム黄ボックスを表示・空なら完全非表示） -->
          ${teacherCommentTrimmed ? `
            <div class="lhr-comment-yellow">
              <span class="lhr-comment-badge">${en ? "Teacher's note" : '先生からのひとこと'}</span>
              <span>${escapeHtml(teacherCommentTrimmed)}</span>
            </div>
          ` : ''}

          <!-- アンダーライン切替タブ（Overview廃止：Show all → Vocab Details → Rephrasing）＋ ふりがな＆日＋母語/母語/日本語コントロール -->
          <div class="lhr-nav-bar">
            <div class="lhr-u-tabs" role="tablist">
              <button type="button" class="lhr-u-tab ${subTab === 'all' ? 'active' : ''}" onclick="window.LessonHub.switchReviewSubTab('all')">${en ? 'Show all' : 'すべて表示'}</button>
              ${vList.length ? `<button type="button" class="lhr-u-tab ${subTab === 'vocab' ? 'active' : ''}" onclick="window.LessonHub.switchReviewSubTab('vocab')">${en ? `Vocab Details (${vList.length})` : `単語の解説 (${vList.length})`}</button>` : ''}
              ${gList.length ? `<button type="button" class="lhr-u-tab is-corr ${subTab === 'corr' ? 'active' : ''}" onclick="window.LessonHub.switchReviewSubTab('corr')">${en ? `Rephrasing (${gList.length})` : `自然な言い換え (${gList.length})`}</button>` : ''}
            </div>
            <div class="lhr-opt-group">
              <div class="lhr-furi-pill" onclick="window.LessonHub.toggleReviewFurigana(${!reviewShowFurigana})">
                <span>${en ? 'Furigana' : 'ふりがな'}</span>
                <button type="button" class="lhr-flat-switch ${reviewShowFurigana ? 'is-on' : 'is-off'}" aria-pressed="${reviewShowFurigana ? 'true' : 'false'}" aria-label="Furigana">
                  <span class="lhr-flat-switch-thumb"></span>
                </button>
              </div>
              <div class="lhr-lang-seg">
                <button type="button" class="lhr-lang-btn ${reviewNoteLang === 'both' ? 'active' : ''}" onclick="window.LessonHub.setReviewNoteLang('both')">${en ? 'JA + Native' : '日＋母語'}</button>
                <button type="button" class="lhr-lang-btn ${reviewNoteLang === 'native' ? 'active' : ''}" onclick="window.LessonHub.setReviewNoteLang('native')">${en ? 'Native' : '母語'}</button>
                <button type="button" class="lhr-lang-btn ${reviewNoteLang === 'ja' ? 'active' : ''}" onclick="window.LessonHub.setReviewNoteLang('ja')">${en ? 'Japanese' : '日本語'}</button>
              </div>
            </div>
          </div>

          <!-- ① 今日の単語一覧表（Show all 先頭：タップで下の詳細へジャンプ） -->
          ${showVocabTable ? `
            <div style="display:flex; flex-direction:column; gap:24px; margin-bottom:26px;">
              <section>
                <div class="lhr-sec-head">
                  <div class="lhr-sec-head-left">
                    <span class="lhr-pill-vocab">VOCAB</span>
                    <h3 class="lhr-sec-h3">${en ? `Today's Vocabulary (${vList.length})` : `今日の単語・表現（${vList.length}語）`}</h3>
                  </div>
                  <div class="lhr-sec-head-actions">
                    ${saveAllBtnHtml}
                  </div>
                </div>
                <div class="lhr-vocab-box">
                  ${vocabRowsHtml}
                </div>
              </section>
            </div>
          ` : ''}

          <!-- ② 単語の詳しい解説・例文 -->
          ${showVocab ? `
            <div id="lh-section-vocab-detail" class="lhr-detail-stack">
              <div class="lhr-sec-head">
                <div class="lhr-sec-head-left">
                  <span class="lhr-pill-vocab">VOCAB</span>
                  <h3 class="lhr-sec-h3">${en ? 'Vocabulary Details & Examples' : '単語の詳しい解説・例文'}</h3>
                </div>
                <div class="lhr-sec-head-actions">
                  ${saveAllBtnHtml}
                </div>
              </div>
              ${vocabDetailCardsHtml}
            </div>
          ` : ''}

          <!-- ③ 自然な言い換え・添削の詳しい解説 -->
          ${showCorr ? `
            <div id="lh-section-corr-detail" class="lhr-detail-stack">
              ${subTab === 'all' ? `
                <div class="lhr-sec-head">
                  <div class="lhr-sec-head-left">
                    <span class="lhr-pill-phrase">PHRASE</span>
                    <h3 class="lhr-sec-h3 is-phrase">${en ? 'Rephrasing Explanations' : '自然な言い換え・添削の詳しい解説'}</h3>
                  </div>
                </div>
              ` : ''}
              ${corrDetailCardsHtml}
            </div>
          ` : ''}
        </div>
      `;
    }

    container.innerHTML = `
      ${buildStudentContextBarHtml(studentId)}
      <div class="lh-review-layout">
        <!-- Left: Unified No-Today Calendar + Lesson List -->
        <aside class="lh-date-sidebar">
          <div class="lh-sidebar-mode-switch" role="tablist" aria-label="表示切替">
            <button type="button" id="lh-btn-mode-calendar" class="lh-sidebar-mode-btn ${sidebarViewMode === 'calendar' ? 'active' : ''}" onclick="window.LessonHub.setSidebarViewMode('calendar')" style="display:inline-flex;align-items:center;justify-content:center;gap:5px;">
              ${LH_LINE_ICONS.calendar}<span>${en ? 'Calendar' : 'カレンダー'}</span>
            </button>
            <button type="button" id="lh-btn-mode-list" class="lh-sidebar-mode-btn ${sidebarViewMode === 'list' ? 'active' : ''}" onclick="window.LessonHub.setSidebarViewMode('list')" style="display:inline-flex;align-items:center;justify-content:center;gap:5px;">
              ${LH_LINE_ICONS.list}<span>${en ? 'List' : 'リスト一覧'}</span>
            </button>
          </div>
          <div class="lh-search-box">
            <input type="text" id="lh-review-search-input" value="${escapeHtml(reviewSearchQuery)}" placeholder="${en ? 'Search words, dates, notes...' : '習った単語・日付・表現で検索...'}" oninput="window.LessonHub.searchReviews(this.value)" />
          </div>
          ${sidebarViewMode === 'calendar' ? buildSidebarCalendarHtml(allReviews, currentRev) : ''}
          <div class="lh-date-list">
            ${dateIndexHtml}
          </div>
        </aside>

        <!-- Right: Plan C Focused Lesson Review Workspace -->
        <section class="lh-review-main">
          ${mainRightHtml}
        </section>
      </div>
    `;
    hydrateRenderedPrivateMedia(container);
  }

  // =========================================================================
  // 📝 RENDER TAB 4: 宿題 (Plan A Unified: Yellow Hero Only + Blue Left Calendar + Slim Cards)
  // =========================================================================
  function buildGenericBlueCalendarHtml(opts) {
    const { en, calId, year, month, shiftFn, selectDateFn, clearDateFn, markedByDate, selectedDate, legendLabel, countBadge } = opts;
    const firstDay = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const pad2 = n => String(n).padStart(2, '0');
    let cellsHtml = '';
    for (let i = 0; i < firstDay; i++) {
      cellsHtml += `<div class="lhr-uni-cal-empty"></div>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${pad2(month)}-${pad2(d)}`;
      const matches = markedByDate[iso] || [];
      const hasItem = matches.length > 0;
      const isSelected = iso === selectedDate && hasItem;
      const titleTip = hasItem
        ? matches.map(m => stripLeadingDecorEmoji(m.title || m.label || '')).filter(Boolean).join(' / ') || iso
        : (en ? `${iso} (None)` : `${iso}（記録なし）`);
      const cls = isSelected ? 'selected' : (hasItem ? 'saved' : 'unsaved');
      cellsHtml += `
        <button type="button"
          class="lh-cal-cell ${hasItem ? 'has-lesson' : ''} lhr-uni-cal-cell ${cls}"
          onclick="window.LessonHub.${selectDateFn}('${iso}')"
          title="${escapeHtml(titleTip)}">${d}</button>
      `;
    }
    const monthEn = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][month - 1] || '';
    const monthTitle = en ? `${monthEn} ${year}` : `${year}年 ${month}月`;
    const dow = en ? ['S','M','T','W','T','F','S'] : ['日','月','火','水','木','金','土'];

    return `
      <div class="lhr-uni-cal" id="${escapeHtml(calId)}">
        <div class="lhr-uni-cal-head">
          <button type="button" class="lhr-uni-cal-nav" onclick="window.LessonHub.${shiftFn}(-1)" title="${en ? 'Previous month' : '前の月'}">${LH_LINE_ICONS.chevLeft}</button>
          <span class="lhr-uni-cal-month">${LH_LINE_ICONS.calendar}<span>${monthTitle}</span></span>
          <button type="button" class="lhr-uni-cal-nav" onclick="window.LessonHub.${shiftFn}(1)" title="${en ? 'Next month' : '次の月'}">${LH_LINE_ICONS.chevRight}</button>
        </div>
        <div class="lhr-uni-cal-dow">
          ${dow.map((lbl, idx) => `<span class="${idx === 0 ? 'sun' : (idx === 6 ? 'sat' : '')}">${lbl}</span>`).join('')}
        </div>
        <div class="lhr-uni-cal-grid">
          ${cellsHtml}
        </div>
        <div class="lhr-uni-cal-foot">
          <span class="lhr-uni-cal-legend"><span class="lhr-uni-cal-swatch"></span><span>${escapeHtml(legendLabel)}</span></span>
          <div style="display:flex; align-items:center; gap:6px;">
            ${selectedDate && clearDateFn ? `<button type="button" onclick="window.LessonHub.${clearDateFn}()" style="background:none; border:none; color:#283655; font-weight:700; font-size:11.5px; cursor:pointer; text-decoration:underline; padding:0;">${en ? 'Show all' : '全日程'}</button>` : ''}
            <span class="lhr-uni-cal-badge">${escapeHtml(countBadge)}</span>
          </div>
        </div>
      </div>
    `;
  }

  function ensureHomeworkCalendarInitialized(studentId, subTab, items) {
    const isoRe = /^\d{4}-\d{2}-\d{2}$/;
    const dated = (items || []).find(it => it && isoRe.test(String(it.date || '').trim()));
    const key = `${studentId}:${subTab}:${dated ? '1' : '0'}`;
    if (hwCalendarInitializedKey === key) return;
    hwCalendarInitializedKey = key;
    if (dated) {
      const parts = String(dated.date).trim().split('-').map(Number);
      hwCalYear = parts[0];
      hwCalMonth = parts[1];
    } else {
      const now = new Date();
      hwCalYear = now.getFullYear();
      hwCalMonth = now.getMonth() + 1;
    }
    hwSelectedDate = '';
  }

  function renderHomeworkSection() {
    const container = document.getElementById('sec-homework');
    if (!container) return;
    ensureReviewV2Styles();

    const en = isReviewUiEn();
    const studentId = getTargetStudentId();
    const profile = getStudentProfile(studentId);
    const hwList = getHomeworkList(studentId);
    const diaries = getDiaries(studentId);
    const pendingCount = hwList.filter(h => h && !h.completed).length;
    const pendingDiaryCount = diaries.filter(d => d && d.status !== 'reviewed').length;
    const isTeacher = isRealTeacher() || isTeacherModeActive();
    const isTasks = activeHomeworkSubTab !== 'diary';
    activeHomeworkSubTab = isTasks ? 'tasks' : 'diary';

    const badgeEl = document.getElementById('tab-homework-badge');
    // For students, submitted diaries awaiting teacher review are NOT incomplete homework tasks (FIX-272)
    const totalPendingBadge = isTeacher ? (pendingCount + pendingDiaryCount) : pendingCount;
    if (badgeEl) {
      badgeEl.textContent = totalPendingBadge;
      badgeEl.style.display = (totalPendingBadge > 0 && isLessonHubAllowedForCurrentViewer()) ? 'inline-flex' : 'none';
    }

    const activeSourceItems = isTasks ? hwList : diaries;
    ensureHomeworkCalendarInitialized(studentId, activeHomeworkSubTab, activeSourceItems);

    const isoRe = /^\d{4}-\d{2}-\d{2}$/;
    const byDate = {};
    let monthCount = 0;
    activeSourceItems.forEach(it => {
      const d = String((it && it.date) || '').trim();
      if (isoRe.test(d)) {
        if (!byDate[d]) byDate[d] = [];
        byDate[d].push(it);
        const parts = d.split('-').map(Number);
        if (parts[0] === hwCalYear && parts[1] === hwCalMonth) monthCount++;
      }
    });

    const q = hwSearchQuery.trim().toLowerCase();
    const filterBySearchAndDate = (arr, isDiaryList) => {
      let out = arr.slice();
      if (q) {
        out = out.filter(it => {
          const hay = isDiaryList
            ? [it.date, it.studentText, it.teacherCorrectedText, it.teacherComment, it.stamp].join(' ').toLowerCase()
            : [it.date, it.title, it.prompt, it.note, it.lessonId].join(' ').toLowerCase();
          return hay.includes(q);
        });
      }
      if (hwSelectedDate && !q) {
        out = out.filter(it => String((it && it.date) || '').trim() === hwSelectedDate);
      }
      return out;
    };

    const dateKeysSorted = Object.keys(byDate).sort((a, b) => b.localeCompare(a));
    const sidebarDateListHtml = dateKeysSorted.length > 0
      ? dateKeysSorted.map(d => {
          const itemsForDay = byDate[d] || [];
          const isAct = d === hwSelectedDate;
          const first = itemsForDay[0] || {};
          const rawTitle = isTasks
            ? stripLeadingDecorEmoji(first.title || (en ? 'Homework' : '宿題'))
            : (first.studentText
                ? String(first.studentText).slice(0, 24)
                : (first.mode === 'photo' ? (en ? 'Handwritten Notebook' : '手書きノート提出') : (en ? 'Diary Submission' : '日記の提出')));
          const cntLabel = isTasks
            ? (en ? `${itemsForDay.length} ${itemsForDay.length === 1 ? 'item' : 'items'}` : `${itemsForDay.length}件`)
            : (en ? `${itemsForDay.length}` : `${itemsForDay.length}件`);
          const dayHasPendingDiary = !isTasks && itemsForDay.some(x => x && x.status !== 'reviewed');
          const rightBadgeHtml = isTasks
            ? `<span class="lh-date-counts">${escapeHtml(cntLabel)}</span>`
            : (dayHasPendingDiary
                ? `<span class="lhr-date-pending-pill">${en ? 'Pending' : '未添削'}</span>`
                : `<span class="lhr-date-done-pill">${en ? 'Done' : '済'}</span>`);
          return `
            <button type="button" onclick="window.LessonHub.selectHwCalendarDate('${escapeHtml(d)}')" class="lh-date-card ${isAct ? 'active' : ''}">
              <div class="lh-date-top">
                <span class="lh-date-pill">${escapeHtml(d)}</span>
                ${rightBadgeHtml}
              </div>
              <div class="lh-date-title">${escapeHtml(rawTitle)}</div>
            </button>
          `;
        }).join('')
      : `<div style="padding:16px 10px; text-align:center; font-size:0.8rem; color:#667085;">${isTasks
          ? (en ? `No homework for ${escapeHtml(profile.name)} yet.` : `${escapeHtml(profile.name)}さんの宿題はまだありません`)
          : (en ? `No diaries for ${escapeHtml(profile.name)} yet.` : `${escapeHtml(profile.name)}さんの日記はまだありません`)}</div>`;

    const hwCalendarHtml = buildGenericBlueCalendarHtml({
      en,
      calId: 'lh-hw-calendar',
      year: hwCalYear,
      month: hwCalMonth,
      shiftFn: 'shiftHwCalendarMonth',
      selectDateFn: 'selectHwCalendarDate',
      clearDateFn: 'clearHwCalendarDate',
      markedByDate: byDate,
      selectedDate: hwSelectedDate,
      legendLabel: isTasks ? (en ? 'Homework day' : '宿題あり') : (en ? 'Diary day' : '日記あり'),
      countBadge: en ? `${monthCount} ${monthCount === 1 ? 'item' : 'items'}` : `${monthCount}件`
    });

    const completedCount = hwList.filter(h => h && h.completed).length;

    const splitHomeworkStageTitle = (rawTitle) => {
      const t = String(rawTitle || '').trim();
      const m = t.match(/^(Pre-Stage|Stage\s*\d+)\s*(?:[-–—·]\s*|\s+)(Lesson\s*\d+)\s*(?:宿題\s*[:：]|[:：—–-])\s*(.+)$/i);
      if (m) {
        return { stageMeta: `${m[1].replace(/\s+/g, ' ')} · ${m[2].replace(/\s+/g, ' ')}`, title: m[3].trim() };
      }
      return { stageMeta: '', title: t };
    };

    const renderQuizPanelHtml = (hw) => {
      const st = activeQuizState[hw.id] || { answers: {}, submitted: !!hw.completed };
      return `
        <div class="lhr-quiz-panel">
          ${hw.questions.map((qItem, qIdx) => {
            const chosen = st.answers[qIdx];
            return `
              <div style="display:flex; flex-direction:column; gap:8px;">
                <div style="display:flex; align-items:baseline; gap:8px;">
                  <span class="lhr-word-num">Q${qIdx + 1}</span>
                  <span style="font-size:13.5px; font-weight:700; color:#181D27;">${escapeHtml(qItem.q)}</span>
                </div>
                <div class="lhr-quiz-q-list">
                  ${(qItem.choices || []).map((ch, cIdx) => {
                    let cls = 'lhr-quiz-opt';
                    if (chosen === cIdx) cls += ' selected';
                    if (st.submitted) {
                      if (cIdx === qItem.answer) cls += ' correct';
                      else if (chosen === cIdx && chosen !== qItem.answer) cls += ' wrong';
                    }
                    const letter = ['A','B','C','D'][cIdx] || String(cIdx + 1);
                    return `<button type="button" class="${cls}" onclick="window.LessonHub.selectQuizChoice('${escapeHtml(hw.id)}', ${qIdx}, ${cIdx})"><span style="font-size:11px; font-weight:800; color:#64748B; font-family:monospace;">${letter}</span><span>${escapeHtml(ch)}</span></button>`;
                  }).join('')}
                </div>
                ${st.submitted && qItem.explain ? `<div style="background:#FFFDF7; border:1px solid #E8DEC0; color:#5C4618; padding:8px 12px; font-size:12.5px;"><strong>${en ? 'Note:' : '解説：'}</strong> ${escapeHtml(qItem.explain)}</div>` : ''}
              </div>
            `;
          }).join('')}
          <div style="display:flex; justify-content:flex-end; gap:8px; padding-top:8px; border-top:1px solid #E5EDF7;">
            ${st.submitted ? `<button type="button" class="lhr-btn-ghost" onclick="window.LessonHub.resetMiniQuiz('${escapeHtml(hw.id)}')">${en ? 'Try again' : 'もう一度解く'}</button>` : ''}
            <button type="button" class="lhr-btn-primary" onclick="window.LessonHub.submitMiniQuiz('${escapeHtml(hw.id)}')">
              ${LH_LINE_ICONS.check}<span>${st.submitted ? (en ? 'Re-check answers' : '再採点する') : (en ? 'Check & Complete' : '答え合わせして完了にする')}</span>
            </button>
          </div>
        </div>
      `;
    };

    const renderTodoCardHtml = (hw) => {
      const cleanTitle = stripLeadingDecorEmoji(hw.title || (en ? 'Homework' : '宿題'));
      const parsed = splitHomeworkStageTitle(cleanTitle);
      const isQuiz = hw.type === 'mini_quiz' && Array.isArray(hw.questions) && hw.questions.length > 0;
      const isTextbook = hw.type === 'textbook_homework' || !!hw.lessonUrl;
      const tagCls = isQuiz ? 'lhr-hw-tag-qz' : (isTextbook ? 'lhr-hw-tag-tb' : 'lhr-hw-tag-dy');
      const pillLabel = isQuiz ? 'QUIZ' : (isTextbook ? 'TEXTBOOK' : 'DIARY');
      const descText = hw.prompt || hw.note || (isQuiz
        ? (en ? 'Review key expressions from your lesson with a quick multiple-choice quiz.' : '授業で習った表現を4択クイズで確認できます。')
        : (isTextbook
            ? (en ? 'Opens the STEP 6 Homework section of this textbook lesson.' : 'クリックすると、このテキストの STEP 6（Homework）へ直接ジャンプします。')
            : ''));
      const isOpen = isQuiz && expandedQuizIds.has(String(hw.id));
      const rawUrl = String(hw.lessonUrl || '').trim();
      const safeHref = rawUrl && !/^\s*javascript:/i.test(rawUrl) ? rawUrl : 'textbooks.html';

      let actionsHtml = '';
      if (isQuiz) {
        actionsHtml = `
          <button type="button" class="lhr-btn-outline lhr-hw-ice-primary" onclick="window.LessonHub.toggleQuizExpand('${escapeHtml(hw.id)}')">
            ${LH_LINE_ICONS.clipboardSm}<span>${isOpen ? (en ? 'Close quiz' : 'クイズを閉じる') : (en ? 'Start Quiz' : 'クイズを始める')}</span>
            ${isOpen ? LH_LINE_ICONS.chevDown : LH_LINE_ICONS.arrowRight}
          </button>`;
      } else if (isTextbook) {
        actionsHtml = `
          <a href="${escapeHtml(safeHref)}" class="lhr-btn-outline lhr-hw-ice-primary">${LH_LINE_ICONS.book}<span>${en ? 'Open Homework' : 'テキストの宿題へ'}</span>${LH_LINE_ICONS.arrowRight}</a>
          <button type="button" class="lhr-hw-ice-sec" onclick="window.LessonHub.toggleHomeworkCompleted('${escapeHtml(hw.id)}')">
            ${LH_LINE_ICONS.check}<span>${en ? 'Mark done' : '完了にする'}</span>
          </button>`;
      } else {
        actionsHtml = `
          <button type="button" class="lhr-btn-outline lhr-hw-ice-primary" onclick="window.LessonHub.switchHomeworkSubTab('diary')">
            ${LH_LINE_ICONS.edit}<span>${en ? 'Write Diary' : '日記を書く'}</span>${LH_LINE_ICONS.arrowRight}
          </button>
          <button type="button" class="lhr-hw-ice-sec" onclick="window.LessonHub.toggleHomeworkCompleted('${escapeHtml(hw.id)}')">
            ${LH_LINE_ICONS.check}<span>${en ? 'Mark done' : '完了にする'}</span>
          </button>`;
      }

      return `
        <div class="lhr-hw-card lhr-hw-todo-card" data-hw-id="${escapeHtml(hw.id)}">
          <div class="lhr-hw-card-body">
            <div class="lhr-hw-card-top">
              <div class="lhr-hw-card-top-left">
                <span class="${tagCls}">${pillLabel}</span>
                ${parsed.stageMeta ? `<span class="lhr-hw-stage-lbl">${escapeHtml(parsed.stageMeta)}</span>` : ''}
              </div>
              ${hw.date ? `<span class="lhr-hw-date-mono">${escapeHtml(hw.date)}</span>` : ''}
            </div>
            <h4 class="lhr-hw-card-title">${escapeHtml(parsed.title)}</h4>
            ${descText ? `<p class="lhr-hw-card-desc">${escapeHtml(descText)}</p>` : ''}
            <div class="lhr-hw-card-foot">
              <div class="lhr-hw-actions">${actionsHtml}</div>
              ${isTeacher ? `<button type="button" class="lhr-hw-del-icon" title="${en ? 'Delete homework' : '宿題を削除'}" onclick="window.LessonHub.deleteHomeworkItem('${escapeHtml(hw.id)}')">${LH_LINE_ICONS.trash}</button>` : ''}
            </div>
          </div>
          ${isOpen ? renderQuizPanelHtml(hw) : ''}
        </div>
      `;
    };

    const renderDoneSlimRowHtml = (hw) => {
      const cleanTitle = stripLeadingDecorEmoji(hw.title || (en ? 'Homework' : '宿題'));
      const parsed = splitHomeworkStageTitle(cleanTitle);
      const isQuiz = hw.type === 'mini_quiz' && Array.isArray(hw.questions) && hw.questions.length > 0;
      const isTextbook = hw.type === 'textbook_homework' || !!hw.lessonUrl;
      const descText = hw.prompt || hw.note || '';
      const isQuizOpen = isQuiz && expandedQuizIds.has(String(hw.id));
      const isDetailOpen = !isQuiz && hwDoneExpandedIds.has(String(hw.id)) && !!descText;
      const rawUrl = String(hw.lessonUrl || '').trim();
      const safeHref = rawUrl && !/^\s*javascript:/i.test(rawUrl) ? rawUrl : 'textbooks.html';
      const stageChip = parsed.stageMeta || (isQuiz ? 'QUIZ' : (isTextbook ? 'TEXTBOOK' : 'DIARY'));

      return `
        <div class="lhr-hw-card is-done lhr-hw-done-row" data-hw-id="${escapeHtml(hw.id)}">
          <div class="lhr-hw-done-row-main">
            <div class="lhr-hw-done-row-left" onclick="${isQuiz ? `window.LessonHub.toggleQuizExpand('${escapeHtml(hw.id)}')` : `window.LessonHub.toggleHwDoneRowExpand('${escapeHtml(hw.id)}')`}">
              <button type="button" class="lhr-hw-done-check" title="${en ? 'Mark as to do' : '未完了に戻す'}" onclick="event.stopPropagation(); window.LessonHub.toggleHomeworkCompleted('${escapeHtml(hw.id)}')">${LH_LINE_ICONS.check}</button>
              <span class="lhr-hw-done-stage">${escapeHtml(stageChip)}</span>
              ${isQuiz && hw.score ? `<span class="lhr-status-mint">${escapeHtml(hw.score)}</span>` : ''}
              <span class="lhr-hw-done-title">${escapeHtml(parsed.title)}</span>
            </div>
            <div class="lhr-hw-done-row-right">
              ${hw.date ? `<span class="lhr-hw-date-mono">${escapeHtml(hw.date)}</span>` : ''}
              ${isQuiz
                ? `<button type="button" class="lhr-btn-outline lhr-hw-done-open" onclick="window.LessonHub.toggleQuizExpand('${escapeHtml(hw.id)}')"><span>${isQuizOpen ? (en ? 'Close' : '閉じる') : (en ? 'Review' : '確認')}</span>${isQuizOpen ? LH_LINE_ICONS.chevDown : LH_LINE_ICONS.arrowRight}</button>`
                : (isTextbook
                    ? `<a href="${escapeHtml(safeHref)}" class="lhr-btn-outline lhr-hw-done-open"><span>${en ? 'Open' : '開く'}</span>${LH_LINE_ICONS.arrowRight}</a>`
                    : `<button type="button" class="lhr-btn-outline lhr-hw-done-open" onclick="window.LessonHub.switchHomeworkSubTab('diary')"><span>${en ? 'Diary' : '日記'}</span>${LH_LINE_ICONS.arrowRight}</button>`)}
              ${isTeacher ? `<button type="button" class="lhr-hw-del-icon" title="${en ? 'Delete homework' : '宿題を削除'}" onclick="window.LessonHub.deleteHomeworkItem('${escapeHtml(hw.id)}')">${LH_LINE_ICONS.trash}</button>` : ''}
            </div>
          </div>
          ${isDetailOpen ? `<div class="lhr-hw-done-detail">${escapeHtml(descText)}</div>` : ''}
          ${isQuizOpen ? renderQuizPanelHtml(hw) : ''}
        </div>
      `;
    };

    let bodyHtml = '';
    if (isTasks) {
      let visibleTasks = filterBySearchAndDate(hwList, false);
      if (hwTaskFilter === 'pending') {
        visibleTasks = visibleTasks.filter(h => h && !h.completed);
      } else if (hwTaskFilter === 'completed') {
        visibleTasks = visibleTasks.filter(h => h && !!h.completed);
      }

      if (hwList.length === 0) {
        bodyHtml = `
          <div class="lhr-empty-clean" id="lh-hw-empty-box">
            <div class="lhr-empty-icon">${LH_LINE_ICONS.clipboard}</div>
            <div class="lhr-empty-title">${en ? 'No homework assigned yet' : '現在、出ている宿題はありません'}</div>
            <div class="lhr-empty-desc">${en
              ? `Textbook tasks, review quizzes, and diary prompts for ${escapeHtml(profile.name)} will appear here.`
              : `テキスト宿題・復習クイズ・日記のお題を割り当てると、ここに表示されます。`}</div>
            <div style="margin-top:6px; display:flex; gap:8px; flex-wrap:wrap; justify-content:center;">
              ${isTeacher
                ? `<a href="textbooks.html" class="lhr-btn-outline">${LH_LINE_ICONS.book}<span>${en ? 'Assign from Textbooks' : 'テキストから宿題を出す'}</span></a>`
                : `<button type="button" class="lhr-btn-outline" onclick="window.LessonHub.switchHomeworkSubTab('diary')">${LH_LINE_ICONS.edit}<span>${en ? 'Write a Diary' : '日記を書いて提出する'}</span></button>`}
            </div>
          </div>`;
      } else if (visibleTasks.length === 0) {
        bodyHtml = `
          <div class="lhr-empty-clean">
            <div class="lhr-empty-icon">${LH_LINE_ICONS.check}</div>
            <div class="lhr-empty-title">${hwTaskFilter === 'pending'
              ? (en ? 'All homework tasks are completed' : '未完了の宿題はありません')
              : (hwTaskFilter === 'completed'
                  ? (en ? 'No completed homework yet' : '完了済みの宿題はまだありません')
                  : (en ? 'No homework matching this filter' : '該当する宿題はありません'))}</div>
            <div style="margin-top:6px; display:flex; gap:8px; flex-wrap:wrap; justify-content:center;">
              ${hwSelectedDate ? `<button type="button" class="lhr-btn-outline" onclick="window.LessonHub.clearHwCalendarDate()">${en ? 'Show all dates' : '全日程を表示'}</button>` : ''}
              ${hwTaskFilter !== 'all' ? `<button type="button" class="lhr-btn-outline" onclick="window.LessonHub.setHwTaskFilter('all')">${en ? 'Show all tasks' : 'すべて表示'}</button>` : ''}
            </div>
          </div>`;
      } else {
        const todoVisible = visibleTasks.filter(h => h && !h.completed);
        const doneVisible = visibleTasks.filter(h => h && !!h.completed);
        const sections = [];

        if (todoVisible.length > 0) {
          sections.push(`
            <div class="lhr-hw-todo-section" style="display:flex; flex-direction:column; gap:10px;">
              <div class="lhr-hw-sec-label">${en ? `TO DO (${todoVisible.length})` : `今やる宿題（${todoVisible.length}件）`}</div>
              ${todoVisible.map(renderTodoCardHtml).join('')}
            </div>
          `);
        }

        if (doneVisible.length > 0) {
          sections.push(`
            <div class="lhr-hw-done-section">
              <button type="button" id="lhr-hw-done-toggle" class="lhr-hw-done-head" onclick="window.LessonHub.toggleHwCompletedSection()">
                <span class="lhr-hw-done-head-lbl">${LH_LINE_ICONS.check}<span>${en ? `COMPLETED HISTORY (${doneVisible.length})` : `完了済みの宿題（${doneVisible.length}件）`}</span></span>
                <span style="font-size:11.5px; color:#667085; display:inline-flex; align-items:center; gap:3px;">
                  <span>${hwCompletedCollapsed ? (en ? 'Show' : '開く') : (en ? 'Collapse' : '折りたたむ')}</span>
                  ${hwCompletedCollapsed ? LH_LINE_ICONS.chevRight : LH_LINE_ICONS.chevDown}
                </span>
              </button>
              ${!hwCompletedCollapsed ? `<div class="lhr-hw-done-list">${doneVisible.map(renderDoneSlimRowHtml).join('')}</div>` : ''}
            </div>
          `);
        }

        bodyHtml = `<div style="display:flex; flex-direction:column; gap:16px;">${sections.join('')}</div>`;
      }
    } else {
      let visibleDiaries = filterBySearchAndDate(diaries, true);
      if (hwDiaryFilter === 'pending') {
        visibleDiaries = visibleDiaries.filter(d => d && d.status !== 'reviewed');
      }
      const isPhotoMode = activeDiaryInputMode === 'photo';
      const diarySubmitHtml = (isTeacher && !teacherDiarySubmitOpen)
        ? `
          <div class="lhr-diary-collapsed-bar" id="lhr-teacher-diary-submit-bar">
            <span style="font-size:12px; font-weight:700; color:#475467;">${en ? 'Submission form is collapsed so you can focus on reviewing diaries below.' : '先生画面のため提出フォームは折りたたんでいます（すぐ下の添削に集中できます）'}</span>
            <button type="button" class="lhr-btn-ghost" onclick="window.LessonHub.toggleTeacherDiarySubmit(true)">+ ${en ? 'Submit on behalf of student' : '新しい日記を代理提出する'}</button>
          </div>
        `
        : `
          <div class="lhr-diary-box">
            <div class="lhr-diary-box-head">
              <div style="display:flex; align-items:center; gap:8px;">
                <span class="lhr-pill-phrase">WRITING</span>
                <span style="font-size:13.5px; font-weight:800; color:#283655;">${en ? 'Submit New Diary / Essay' : '新しい日記・作文を提出'}</span>
              </div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <div class="lhr-lang-seg">
                  <button type="button" class="lhr-lang-btn ${isPhotoMode ? 'active' : ''}" onclick="window.LessonHub.setDiaryMode('photo')" style="display:inline-flex; align-items:center; gap:5px;">${LH_LINE_ICONS.camera}<span>${en ? 'Photo' : '手書き写真'}</span></button>
                  <button type="button" class="lhr-lang-btn ${!isPhotoMode ? 'active' : ''}" onclick="window.LessonHub.setDiaryMode('text')" style="display:inline-flex; align-items:center; gap:5px;">${LH_LINE_ICONS.type}<span>${en ? 'Typing' : 'タイピング'}</span></button>
                </div>
                ${isTeacher ? `<button type="button" class="lhr-btn-ghost" onclick="window.LessonHub.toggleTeacherDiarySubmit(false)">${en ? 'Hide' : '閉じる'}</button>` : ''}
              </div>
            </div>
            <div class="lhr-diary-box-body">
              ${isPhotoMode ? `
                <div class="lhr-photo-drop">
                  <div class="lhr-photo-drop-icon">${LH_LINE_ICONS.camera}</div>
                  <div style="font-size:13px; font-weight:700; color:#1F3B5C;">${en ? 'Choose a photo of your handwritten notebook' : '手書きノートの写真を選択してください'}</div>
                  <div style="font-size:11.5px; color:#667085;">${en ? 'Automatically compressed (~0.1MB) for fast upload.' : '自動で約0.1MBへ軽量化されて安全に送信されます。'}</div>
                  <input type="file" id="diary-photo-input" accept="image/*" onchange="window.LessonHub.handleDiaryPhotoSelect(this)" style="margin-top:4px; max-width:100%; font-size:12px;" />
                  <div id="diary-photo-preview-area" style="width:100%;">
                    ${stagedStudentDiaryPhoto ? `
                      <div style="margin-top:8px; display:flex; flex-direction:column; align-items:center; gap:6px;">
                        <span class="lhr-status-mint">${en ? `Compressed (~${stagedStudentDiaryPhoto.approxKB} KB)` : `自動軽量化完了（約 ${stagedStudentDiaryPhoto.approxKB} KB）`}</span>
                        <img src="${stagedStudentDiaryPhoto.dataUrl}" alt="${en ? 'Notebook preview' : '手書き日記プレビュー'}" style="max-height:220px; border:1px solid #CEDEF2; display:block;" />
                      </div>
                    ` : ''}
                  </div>
                </div>
                <textarea id="diary-text-optional" class="lhr-diary-textarea" rows="2" placeholder="${en ? '(Optional) Add a note or question for your teacher...' : '（任意）先生へのひとことメモや質問があれば入力...'}"></textarea>
              ` : `
                <textarea id="diary-text-main" class="lhr-diary-textarea" rows="4" placeholder="${en ? 'Write your Japanese diary or sentences here...' : '日本語で日記や作文を入力してください（例：今日は仕事の後、友達とカフェに行きました...）'}"></textarea>
              `}
              <div style="display:flex; justify-content:flex-end;">
                <button type="button" class="lhr-btn-primary" onclick="window.LessonHub.submitStudentDiary()">${LH_LINE_ICONS.edit}<span>${en ? 'Submit to Teacher' : '先生に提出する'}</span></button>
              </div>
            </div>
          </div>
        `;

      const diaryHistoryHtml = visibleDiaries.length === 0
        ? `
          <div class="lhr-empty-clean">
            <div class="lhr-empty-icon">${LH_LINE_ICONS.edit}</div>
            <div class="lhr-empty-title">${hwDiaryFilter === 'pending'
              ? (en ? 'No unreviewed diaries left' : '未添削の日記はありません')
              : (en ? 'No submitted diaries yet' : '提出された日記はまだありません')}</div>
            <div class="lhr-empty-desc">${hwDiaryFilter === 'pending'
              ? (en ? 'All submitted diaries have been reviewed.' : '提出された日記はすべて添削済みです。')
              : (en
                  ? 'Submit a photo of your notebook or typed Japanese above to receive teacher corrections here.'
                  : '上のフォームから手書き写真またはタイピングで提出すると、先生の赤ペン添削と一緒にここにたまります。')}</div>
            ${(hwDiaryFilter === 'pending' || hwSelectedDate) ? `
              <div style="margin-top:6px; display:flex; gap:8px; flex-wrap:wrap; justify-content:center;">
                ${hwSelectedDate ? `<button type="button" class="lhr-btn-outline" onclick="window.LessonHub.clearHwCalendarDate()">${en ? 'Show all dates' : '全日程を表示'}</button>` : ''}
                ${hwDiaryFilter === 'pending' ? `<button type="button" class="lhr-btn-outline" onclick="window.LessonHub.setHwDiaryFilter('all')">${en ? 'Show all diaries' : 'すべての日記を表示'}</button>` : ''}
              </div>
            ` : ''}
          </div>`
        : `
          <div style="display:flex; flex-direction:column; gap:12px;">
            ${visibleDiaries.map(d => {
              const did = String(d.id || '');
              const didEsc = escapeHtml(did);
              const isPhoto = !!d.photoDataUrl;
              const isReviewed = d.status === 'reviewed';
              const statusTxt = isReviewed
                ? (stripLeadingDecorEmoji(d.stamp) || (en ? 'Reviewed by Teacher' : '先生の赤ペン添削済'))
                : (en ? 'Awaiting review' : '先生の確認待ち');
              const origLbIdx = isPhoto ? registerLightboxMedia(d.photoDataUrl, `${d.date || ''} · ${en ? 'Submitted Notebook' : '提出したノート'}`, `diary_${String(d.date || '').replace(/[^0-9-]/g, '')}_orig.webp`) : -1;
              const annLbIdx = d.teacherAnnotatedDataUrl ? registerLightboxMedia(d.teacherAnnotatedDataUrl, `${d.date || ''} · ${en ? 'Teacher Red-Pen Correction' : '先生の赤ペン添削'}`, `diary_${String(d.date || '').replace(/[^0-9-]/g, '')}_redpen.webp`) : -1;
              const editDraft = (isTeacher && inlineDiaryEditState[did]) ? inlineDiaryEditState[did] : null;

              if (editDraft) {
                const stampChoices = isPhoto
                  ? ['先生の赤ペン添削済', 'たいへんよくできました', '丁寧な手書きです']
                  : ['たいへんよくできました', 'とても自然な日本語です', '赤ペン添削済'];
                const activeStamp = editDraft.stamp || stampChoices[0];
                const commentChips = isPhoto
                  ? [
                      { label: '+ 字がきれい', text: '字がとてもきれいで読みやすいです！' },
                      { label: '+ 赤ペン確認', text: '赤ペンを入れた箇所だけもう一度確認してみてくださいね。' },
                      { label: '+ 助詞', text: '助詞の使い方だけ確認してみてくださいね。' }
                    ]
                  : [
                      { label: '+ よく書けています', text: 'とてもよく書けています！' },
                      { label: '+ 助詞', text: '助詞の使い方だけ確認してみてくださいね。' },
                      { label: '+ ので/から', text: '「〜から」より「〜ので」を使うとさらに自然です。' }
                    ];
                const charCount = Array.from(String(d.studentText || '')).length;
                const diffLiveHtml = buildDiaryRedPenDiffHtml(d.studentText || '', editDraft.correctedText || '');

                return `
                  <article class="lhr-diary-entry is-editing" data-diary-id="${didEsc}" data-diary-editing="1">
                    <div class="lhr-diary-entry-head">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <span class="lhr-date-badge">${escapeHtml(d.date || '')}</span>
                        <span style="font-size:12.5px; font-weight:800; color:#1F3B5C;">${isPhoto ? '手書きノート添削中' : 'タイピング添削中'}</span>
                      </div>
                      <span class="lhr-status-amber">編集中</span>
                    </div>
                    <div class="lhr-diary-entry-body">
                      ${isPhoto ? `
                        <div class="lhr-diary-edit-grid">
                          <div class="lhr-diary-pane">
                            <div class="lhr-diary-pane-head">
                              <span style="font-size:12px; font-weight:800; color:#1F3B5C;">提出ノート写真${d.teacherAnnotatedDataUrl ? '（赤ペン済）' : ''}</span>
                              <button type="button" class="lhr-btn-outline" style="padding:3px 9px; font-size:11.5px;" onclick="window.LessonHub.openDiaryInWhiteboard('${didEsc}')">${LH_LINE_ICONS.edit}<span>${d.teacherAnnotatedDataUrl ? '黒板で赤ペンを修正' : '黒板で赤ペンを描く →'}</span></button>
                            </div>
                            <div class="lhr-diary-pane-body">
                              <div class="lhr-photo-pair">
                                <div class="lhr-photo-frame" onclick="window.LessonHub.openMediaLightbox(${origLbIdx})">
                                  <img ${buildMediaImgAttrs(d.photoDataUrl)} alt="${en ? 'Submitted notebook' : '提出ノート'}" />
                                </div>
                                ${d.teacherAnnotatedDataUrl ? `
                                  <div class="lhr-photo-frame is-redpen" onclick="window.LessonHub.openMediaLightbox(${annLbIdx})">
                                    <img ${buildMediaImgAttrs(d.teacherAnnotatedDataUrl)} alt="${en ? 'Teacher red-pen correction' : '先生の赤ペン添削'}" />
                                  </div>
                                ` : ''}
                              </div>
                              ${d.studentText ? `<div style="font-size:12px; color:#475467; background:#FFFFFF; border:1px solid #DDE2EB; padding:7px 10px; white-space:pre-wrap; overflow-wrap:anywhere;"><strong>生徒メモ：</strong>${escapeHtml(d.studentText)}</div>` : ''}
                            </div>
                          </div>

                          <div class="lhr-diary-pane is-after">
                            <div class="lhr-diary-pane-head">
                              <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                                <span class="lhr-badge-after">After</span>
                                <span style="font-size:12px; font-weight:800; color:#A34E67;">（任意）お手本テキスト（音声対応・改行OK）</span>
                              </div>
                            </div>
                            <div class="lhr-diary-pane-body">
                              <textarea id="lhr-diary-corr-${didEsc}" class="lhr-diary-textarea is-pink lhr-diary-inline-field" rows="6" placeholder="自然な日本語をテキストで入力すると、生徒画面で音声再生もできるようになります（空欄のまま返却もOK）" oninput="window.LessonHub.updateInlineDiaryField('${didEsc}', 'correctedText', this.value)" onkeydown="window.LessonHub.handleInlineDiaryKeydown('${didEsc}', event)">${escapeHtml(editDraft.correctedText || '')}</textarea>
                            </div>
                          </div>
                        </div>
                      ` : `
                        <div class="lhr-diary-edit-grid">
                          <div class="lhr-diary-pane">
                            <div class="lhr-diary-pane-head">
                              <div style="display:flex; align-items:center; gap:7px;">
                                <span class="lhr-badge-before">Before</span>
                                <span style="font-size:12px; font-weight:800; color:#1F3B5C;">生徒の原文（読み取り専用）</span>
                              </div>
                              <span style="font-size:11.5px; color:#667085;">${charCount}文字</span>
                            </div>
                            <div class="lhr-diary-pane-body">
                              <div class="lhr-diary-pre" style="color:#344054;">${escapeHtml(d.studentText || '')}</div>
                            </div>
                          </div>

                          <div class="lhr-diary-pane is-after">
                            <div class="lhr-diary-pane-head">
                              <div style="display:flex; align-items:center; gap:7px;">
                                <span class="lhr-badge-after">After</span>
                                <span style="font-size:12px; font-weight:800; color:#A34E67;">自然な日本語（複数行・改行OK）</span>
                              </div>
                              <button type="button" onclick="window.LessonHub.copyStudentTextToCorrection('${didEsc}')" style="background:none; border:none; color:#A34E67; font-size:11.5px; font-weight:700; text-decoration:underline; cursor:pointer; padding:0; font-family:inherit;">原文をコピー</button>
                            </div>
                            <div class="lhr-diary-pane-body">
                              <textarea id="lhr-diary-corr-${didEsc}" class="lhr-diary-textarea is-pink lhr-diary-inline-field" rows="6" placeholder="自然な日本語に添削して入力（Enterで改行できます）" oninput="window.LessonHub.updateInlineDiaryField('${didEsc}', 'correctedText', this.value)" onkeydown="window.LessonHub.handleInlineDiaryKeydown('${didEsc}', event)">${escapeHtml(editDraft.correctedText || '')}</textarea>
                            </div>
                          </div>
                        </div>

                        <div class="lhr-diary-diff-box">
                          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                            <span style="font-size:12px; font-weight:800; color:#A34E67;">自動赤ペン差分プレビュー（生徒画面での見え方）</span>
                            <span style="font-size:11.5px; color:#667085;">右の枠を編集するとリアルタイムで反映されます</span>
                          </div>
                          <div id="lhr-diary-diff-live-${didEsc}" class="lhr-diary-diff-text">${diffLiveHtml}</div>
                        </div>
                      `}

                      <div style="display:flex; flex-direction:column; gap:7px;">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                          <label for="lhr-diary-comm-${didEsc}" style="font-size:12px; font-weight:800; color:#5C4618;">先生からの文法解説・コメント（改行OK）</label>
                          <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                            ${commentChips.map(ch => `<button type="button" class="lhr-diary-chip" onclick="window.LessonHub.appendInlineDiaryChip('${didEsc}', '${escapeHtml(ch.text)}')">${escapeHtml(ch.label)}</button>`).join('')}
                          </div>
                        </div>
                        <textarea id="lhr-diary-comm-${didEsc}" class="lhr-diary-textarea is-comment lhr-diary-inline-field" rows="3" placeholder="生徒へのメッセージや文法のコツを入力（Enterで改行できます）" oninput="window.LessonHub.updateInlineDiaryField('${didEsc}', 'comment', this.value)" onkeydown="window.LessonHub.handleInlineDiaryKeydown('${didEsc}', event)">${escapeHtml(editDraft.comment || '')}</textarea>
                      </div>

                      <div style="padding-top:10px; border-top:1px solid #EEF2F7; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                        <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                          <span style="font-size:11.5px; font-weight:700; color:#667085; margin-right:2px;">スタンプ：</span>
                          ${stampChoices.map(st => `<button type="button" class="lhr-diary-stamp ${activeStamp === st ? 'active' : ''}" onclick="window.LessonHub.pickInlineDiaryStamp('${didEsc}', '${escapeHtml(st)}')">${escapeHtml(st)}</button>`).join('')}
                        </div>
                        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                          <button type="button" class="lhr-btn-ghost" onclick="window.LessonHub.cancelInlineDiaryEditor('${didEsc}')">キャンセル</button>
                          <button type="button" class="lhr-btn-primary" onclick="window.LessonHub.saveInlineDiaryReply('${didEsc}')">${LH_LINE_ICONS.check}<span>添削を保存して返却</span></button>
                        </div>
                      </div>
                    </div>
                  </article>
                `;
              }

              const showTypedDiff = !isPhoto && !!d.teacherCorrectedText;
              const typedDiffHtml = showTypedDiff ? buildDiaryRedPenDiffHtml(d.studentText || '', d.teacherCorrectedText || '') : '';

              return `
                <article class="lhr-diary-entry ${showTypedDiff ? 'is-typed' : ''}" data-diary-id="${didEsc}">
                  <div class="lhr-diary-entry-head">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                      <span class="lhr-date-badge">${escapeHtml(d.date || '')}</span>
                      <span style="font-size:12.5px; font-weight:700; color:#344054;">${d.mode === 'photo' ? (en ? 'Handwritten Notebook' : '手書きノート提出') : (en ? 'Typed Diary' : 'タイピング提出')}</span>
                    </div>
                    <span class="${isReviewed ? 'lhr-status-mint' : 'lhr-status-amber'}">${escapeHtml(statusTxt)}</span>
                  </div>
                  <div class="lhr-diary-entry-body">
                    ${isPhoto ? `
                      <div class="lhr-photo-pair">
                        <div>
                          <div style="font-size:11.5px; font-weight:700; color:#667085; margin-bottom:5px;">${en ? 'Submitted Photo' : '提出したノート'}</div>
                          <div class="lhr-photo-frame" onclick="window.LessonHub.openMediaLightbox(${origLbIdx})">
                            <img ${buildMediaImgAttrs(d.photoDataUrl)} alt="${en ? 'Submitted notebook' : '提出ノート'}" />
                          </div>
                        </div>
                        ${d.teacherAnnotatedDataUrl ? `
                          <div>
                            <div style="font-size:11.5px; font-weight:800; color:#A34E67; margin-bottom:5px; display:flex; align-items:center; justify-content:space-between;">
                              <span>${en ? "Teacher's Red-Pen Correction" : '先生の赤ペン添削'}</span>
                              <button type="button" onclick="window.LessonHub.openMediaLightbox(${annLbIdx})" style="background:none; border:none; color:#1E5A99; font-size:11.5px; font-weight:700; cursor:pointer; padding:0;">${en ? 'Zoom' : '拡大'}</button>
                            </div>
                            <div class="lhr-photo-frame is-redpen" onclick="window.LessonHub.openMediaLightbox(${annLbIdx})">
                              <img ${buildMediaImgAttrs(d.teacherAnnotatedDataUrl)} alt="${en ? 'Teacher red-pen correction' : '先生の赤ペン添削'}" />
                            </div>
                          </div>
                        ` : ''}
                      </div>
                    ` : ''}

                    ${showTypedDiff ? `
                      <div style="display:flex; flex-direction:column; gap:9px;">
                        <div class="lhr-diary-diff-box">
                          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                            <span style="font-size:12px; font-weight:800; color:#A34E67;">${en ? "Teacher's Red-Pen Correction (Changes Highlighted)" : '赤ペン添削（変更箇所ハイライト）'}</span>
                            <button type="button" class="lhr-audio-btn is-pink" onclick="window.LessonHub.speakDiaryCorrection('${didEsc}')" title="${en ? 'Play audio' : 'お手本音声'}">${LH_LINE_ICONS.volume}</button>
                          </div>
                          <div class="lhr-diary-diff-text">${typedDiffHtml}</div>
                        </div>
                        <details class="lhr-diary-compare-details">
                          <summary>${en ? 'Compare Before / After side by side' : 'Before / After を並べて見る'}</summary>
                          <div class="lhr-diary-compare-grid">
                            <div style="min-width:0;">
                              <div style="margin-bottom:5px;"><span class="lhr-badge-before">Before</span></div>
                              <div class="lhr-diary-pre" style="color:#64748B;">${escapeHtml(d.studentText || '')}</div>
                            </div>
                            <div style="min-width:0;">
                              <div style="margin-bottom:5px;"><span class="lhr-badge-after">After</span></div>
                              <div class="lhr-diary-pre" style="font-weight:700; color:#181D27;">${escapeHtml(d.teacherCorrectedText || '')}</div>
                            </div>
                          </div>
                        </details>
                      </div>
                    ` : `
                      ${(d.studentText || d.teacherCorrectedText) ? `
                        <div style="display:flex; flex-direction:column; gap:9px;">
                          ${d.studentText ? `
                            <div style="display:flex; flex-direction:column; gap:4px;">
                              <div><span class="lhr-badge-before">${isPhoto ? (en ? 'Note' : '生徒メモ') : (en ? 'Student' : '生徒の文')}</span></div>
                              <div class="lhr-diary-pre">${escapeHtml(d.studentText)}</div>
                            </div>
                          ` : ''}
                          ${d.teacherCorrectedText ? `
                            <div style="display:flex; flex-direction:column; gap:5px; padding-top:${d.studentText ? '6px' : '0'}; border-top:${d.studentText ? '1px solid #F3E6EC' : 'none'};">
                              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                                <span class="lhr-badge-after">${isPhoto ? (en ? 'Model text' : 'お手本テキスト') : 'After'}</span>
                                <button type="button" class="lhr-audio-btn is-pink" onclick="window.LessonHub.speakDiaryCorrection('${didEsc}')" title="${en ? 'Play audio' : 'お手本音声'}">${LH_LINE_ICONS.volume}</button>
                              </div>
                              <div class="lhr-diary-pre" style="font-weight:700;">${escapeHtml(d.teacherCorrectedText)}</div>
                            </div>
                          ` : ''}
                        </div>
                      ` : ''}
                    `}

                    ${d.teacherComment ? `
                      <div class="lhr-comment-yellow" style="margin-bottom:0;">
                        <div><span class="lhr-comment-badge">${en ? "Teacher's note" : '先生からのコメント'}</span></div>
                        <div class="lhr-comment-body">${escapeHtml(d.teacherComment)}</div>
                      </div>
                    ` : ''}

                    ${isTeacher ? `
                      <div style="padding-top:9px; border-top:1px solid #EEF2F7; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                        <button type="button" class="lhr-btn-ghost" style="color:#B42318; font-size:12px;" onclick="window.LessonHub.deleteDiaryEntry('${didEsc}')">${LH_LINE_ICONS.trash}<span>${en ? 'Delete' : '削除'}</span></button>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                          ${d.photoDataUrl ? `<button type="button" class="lhr-btn-outline" onclick="window.LessonHub.openDiaryInWhiteboard('${didEsc}')">${LH_LINE_ICONS.edit}<span>${en ? 'Annotate on Whiteboard' : '黒板で赤ペン添削'}</span></button>` : ''}
                          <button type="button" class="${isReviewed ? 'lhr-btn-ghost' : 'lhr-btn-primary'}" onclick="window.LessonHub.openInlineDiaryEditor('${didEsc}')">${isReviewed ? (en ? 'Edit Correction' : '添削・コメントを編集') : (en ? 'Correct & Reply' : '添削・コメントを入力')}</button>
                        </div>
                      </div>
                    ` : (!isReviewed ? `
                      <div style="padding-top:8px; border-top:1px solid #EEF2F7; display:flex; justify-content:flex-end;">
                        <button type="button" class="lhr-btn-ghost" style="color:#B42318; font-size:12px;" onclick="window.LessonHub.deleteDiaryEntry('${didEsc}')">${LH_LINE_ICONS.trash}<span>${en ? 'Withdraw / Delete' : '取り消して削除'}</span></button>
                      </div>
                    ` : '')}
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        `;

      bodyHtml = `
        <div style="display:flex; flex-direction:column; gap:14px;">
          ${diarySubmitHtml}
          <div class="lhr-sec-head" style="margin-bottom:0;">
            <div class="lhr-sec-head-left">
              <span class="lhr-pill-phrase">HISTORY</span>
              <h3 class="lhr-sec-h3">${en ? `Submitted Diaries & Corrections (${visibleDiaries.length})` : `提出した日記・添削履歴（${visibleDiaries.length}件）`}</h3>
            </div>
          </div>
          ${diaryHistoryHtml}
        </div>
      `;
    }

    const heroBadgeText = hwSelectedDate
      ? hwSelectedDate
      : (isTasks
          ? (pendingCount > 0 ? (en ? `${pendingCount} Pending` : `未完了 ${pendingCount}件`) : (en ? 'All Done' : 'すべて完了'))
          : (pendingDiaryCount > 0 ? (en ? `${pendingDiaryCount} Unreviewed` : `未添削 ${pendingDiaryCount}件`) : (en ? 'All Reviewed' : 'すべて添削済')));

    container.innerHTML = `
      ${buildStudentContextBarHtml(studentId)}
      <div class="lh-review-layout">
        <!-- Left: Unified Blue Calendar + Date Index (Same as Review & Whiteboard) -->
        <aside class="lh-date-sidebar">
          <div class="lh-sidebar-mode-switch" role="tablist" aria-label="${en ? 'View mode' : '表示切替'}">
            <button type="button" class="lh-sidebar-mode-btn ${hwSidebarViewMode === 'calendar' ? 'active' : ''}" onclick="window.LessonHub.setHwSidebarViewMode('calendar')" style="display:inline-flex;align-items:center;justify-content:center;gap:5px;">
              ${LH_LINE_ICONS.calendar}<span>${en ? 'Calendar' : 'カレンダー'}</span>
            </button>
            <button type="button" class="lh-sidebar-mode-btn ${hwSidebarViewMode === 'list' ? 'active' : ''}" onclick="window.LessonHub.setHwSidebarViewMode('list')" style="display:inline-flex;align-items:center;justify-content:center;gap:5px;">
              ${LH_LINE_ICONS.list}<span>${en ? 'List' : 'リスト一覧'}</span>
            </button>
          </div>
          <div class="lh-search-box">
            <input type="text" id="lh-hw-search-input" value="${escapeHtml(hwSearchQuery)}" placeholder="${en ? 'Search homework, dates...' : '宿題・日記・日付で検索...'}" oninput="window.LessonHub.searchHomework(this.value)" />
          </div>
          ${hwSidebarViewMode === 'calendar' ? hwCalendarHtml : ''}
          <div class="lh-date-list">
            ${sidebarDateListHtml}
          </div>
        </aside>

        <!-- Right: Yellow 1-Row Hero + 2 Underline Sub-tabs (No "Show all") + Blue Cards -->
        <section class="lh-review-main">
          <div class="lhr-hw-hero">
            <div class="lhr-hero-left">
              <span class="lhr-hw-hero-badge">${escapeHtml(heroBadgeText)}</span>
              <h3 class="lhr-hw-hero-title">${en ? 'Homework & Diary' : '宿題・日記の提出'}</h3>
              ${isTasks && hwList.length > 0 ? `<span class="lhr-hw-hero-progress">${completedCount}/${hwList.length} ${en ? 'completed' : '完了'}</span>` : ''}
            </div>
            ${isTeacher ? `<a href="textbooks.html" class="lhr-hw-hero-cta">${LH_LINE_ICONS.book}<span>${en ? 'Assign from Textbooks' : 'テキストから宿題を出す'}</span></a>` : ''}
          </div>

          <div class="lhr-nav-bar">
            <div class="lhr-u-tabs" role="tablist">
              <button type="button" class="lhr-u-tab ${isTasks ? 'active' : ''}" style="display:inline-flex;align-items:center;gap:6px;" onclick="window.LessonHub.switchHomeworkSubTab('tasks')">
                <span>${en ? 'Assigned & Quiz' : '出ている宿題・クイズ'}</span>
                ${pendingCount > 0
                  ? `<span class="lhr-hw-tab-pill is-todo">${pendingCount}</span>`
                  : (hwList.length > 0 ? `<span class="lhr-hw-tab-pill is-done">${en ? 'Done' : '済'}</span>` : '')}
              </button>
              <button type="button" class="lhr-u-tab is-corr ${!isTasks ? 'active' : ''}" style="display:inline-flex;align-items:center;gap:6px;" onclick="window.LessonHub.switchHomeworkSubTab('diary')">
                <span>${en ? 'Diary & Corrections' : '日記・赤ペン添削'}</span>
                ${pendingDiaryCount > 0
                  ? `<span class="lhr-hw-tab-pill is-pink">${pendingDiaryCount}</span>`
                  : (diaries.length > 0 ? `<span class="lhr-hw-tab-pill is-neutral">${diaries.length}</span>` : '')}
              </button>
            </div>
            ${isTasks ? `
              <div class="lhr-opt-group">
                <div class="lhr-lang-seg">
                  <button type="button" class="lhr-lang-btn ${hwTaskFilter === 'all' ? 'active' : ''}" onclick="window.LessonHub.setHwTaskFilter('all')">${en ? `All (${hwList.length})` : `すべて (${hwList.length})`}</button>
                  <button type="button" class="lhr-lang-btn ${hwTaskFilter === 'pending' ? 'active' : ''}" onclick="window.LessonHub.setHwTaskFilter('pending')">${en ? `To do (${pendingCount})` : `未完了 (${pendingCount})`}</button>
                  <button type="button" class="lhr-lang-btn ${hwTaskFilter === 'completed' ? 'active' : ''}" onclick="window.LessonHub.setHwTaskFilter('completed')">${en ? `Completed (${completedCount})` : `完了 (${completedCount})`}</button>
                </div>
              </div>
            ` : `
              <div class="lhr-opt-group">
                <div class="lhr-lang-seg">
                  <button type="button" class="lhr-lang-btn ${hwDiaryFilter === 'all' ? 'active' : ''}" onclick="window.LessonHub.setHwDiaryFilter('all')">${en ? `All (${diaries.length})` : `すべて (${diaries.length})`}</button>
                  <button type="button" class="lhr-lang-btn ${hwDiaryFilter === 'pending' ? 'active' : ''}" onclick="window.LessonHub.setHwDiaryFilter('pending')">${en ? `Unreviewed (${pendingDiaryCount})` : `未添削のみ (${pendingDiaryCount})`}</button>
                </div>
              </div>
            `}
          </div>

          ${bodyHtml}
        </section>
      </div>
    `;
    hydrateRenderedPrivateMedia(container);
  }

  // =========================================================================
  // 🖼️ RENDER TAB 5: 板書 (Plan A Unified: Blue Left Calendar + Large Slide Viewer + Lightbox)
  // =========================================================================
  function collectStudentBoardDays(studentId) {
    const reviews = getStoredReviewsOnly(studentId, true);
    const daysMap = new Map();
    reviews.forEach(r => {
      const boards = Array.isArray(r && r.boards) ? r.boards.filter(Boolean) : [];
      if (!boards.length) return;
      const dateStr = String((r && r.date) || '').trim() || 'undated';
      const rawTitle = (r && typeof r.boardTitle === 'string') ? r.boardTitle : (r && r.title);
      const titleStr = normalizeDisplayTitle(rawTitle);
      if (!daysMap.has(dateStr)) {
        daysMap.set(dateStr, { date: dateStr, title: titleStr, slides: [], sourceIds: [] });
      }
      const entry = daysMap.get(dateStr);
      if (!entry.title && titleStr) entry.title = titleStr;
      if (r && r.id && !entry.sourceIds.includes(r.id)) entry.sourceIds.push(r.id);
      boards.forEach((img, bIdx) => {
        entry.slides.push({ img, date: dateStr, title: entry.title, idx: entry.slides.length + 1, sourceId: r.id, sourceBoardIdx: bIdx });
      });
    });
    return Array.from(daysMap.values()).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }

  function ensureWbCalendarInitialized(studentId, boardDays) {
    const isoRe = /^\d{4}-\d{2}-\d{2}$/;
    const dated = (boardDays || []).find(d => d && isoRe.test(String(d.date || '')));
    const hasDated = !!dated;
    if (wbCalendarInitializedForStudent === studentId && (wbCalendarInitializedHasBoards || !hasDated)) return;
    wbCalendarInitializedForStudent = studentId;
    wbCalendarInitializedHasBoards = hasDated;
    if (dated) {
      const parts = dated.date.split('-').map(Number);
      wbCalYear = parts[0];
      wbCalMonth = parts[1];
      wbSelectedDate = dated.date;
      wbSlideIdx = 0;
    } else {
      const now = new Date();
      wbCalYear = now.getFullYear();
      wbCalMonth = now.getMonth() + 1;
      wbSelectedDate = '';
      wbSlideIdx = 0;
    }
  }

  function renderBoardAlbumSection() {
    const container = document.getElementById('sec-board');
    if (!container) return;
    ensureReviewV2Styles();

    const en = isReviewUiEn();
    const studentId = getTargetStudentId();
    const profile = getStudentProfile(studentId);
    const isTeacher = isRealTeacher() || isTeacherModeActive();
    const allBoardDays = collectStudentBoardDays(studentId);
    ensureWbCalendarInitialized(studentId, allBoardDays);

    const isoRe = /^\d{4}-\d{2}-\d{2}$/;
    const byDate = {};
    let monthSlideCount = 0;
    allBoardDays.forEach(day => {
      if (isoRe.test(day.date)) {
        byDate[day.date] = [day];
        const parts = day.date.split('-').map(Number);
        if (parts[0] === wbCalYear && parts[1] === wbCalMonth) monthSlideCount += day.slides.length;
      }
    });

    const q = wbSearchQuery.trim().toLowerCase();
    const filteredDays = q
      ? allBoardDays.filter(d => `${d.date} ${d.title}`.toLowerCase().includes(q))
      : allBoardDays;

    if (!wbSelectedDate || !filteredDays.find(d => d.date === wbSelectedDate)) {
      wbSelectedDate = filteredDays[0] ? filteredDays[0].date : '';
      wbSlideIdx = 0;
    }
    const currentDay = filteredDays.find(d => d.date === wbSelectedDate) || null;

    const wbCalendarHtml = buildGenericBlueCalendarHtml({
      en,
      calId: 'lh-wb-calendar',
      year: wbCalYear,
      month: wbCalMonth,
      shiftFn: 'shiftWbCalendarMonth',
      selectDateFn: 'selectWbCalendarDate',
      clearDateFn: '',
      markedByDate: byDate,
      selectedDate: wbSelectedDate,
      legendLabel: en ? 'Saved board' : '板書あり',
      countBadge: en ? `${monthSlideCount} ${monthSlideCount === 1 ? 'board' : 'boards'}` : `${monthSlideCount}枚`
    });

    const wbListHtml = filteredDays.length > 0
      ? filteredDays.map(day => {
          const isAct = day.date === wbSelectedDate;
          return `
            <button type="button" onclick="window.LessonHub.selectWbCalendarDate('${escapeHtml(day.date)}')" class="lh-date-card ${isAct ? 'active' : ''}">
              <div class="lh-date-top">
                <span class="lh-date-pill">${escapeHtml(day.date)}</span>
                <span class="lh-date-counts">${en ? `${day.slides.length}p` : `${day.slides.length}枚`}</span>
              </div>
              ${day.title ? `<div class="lh-date-title">${escapeHtml(day.title)}</div>` : ''}
            </button>
          `;
        }).join('')
      : `<div style="padding:16px 10px; text-align:center; font-size:0.8rem; color:#667085;">${en ? `No whiteboards for ${escapeHtml(profile.name)} yet.` : `${escapeHtml(profile.name)}さんの板書はまだありません`}</div>`;

    let mainHtml = '';
    if (!currentDay || !currentDay.slides.length) {
      mainHtml = `
        <div class="lhr-empty-clean" id="lh-wb-empty-box">
          <div class="lhr-empty-icon">${LH_LINE_ICONS.board}</div>
          <div class="lhr-empty-title">${en ? 'No saved whiteboards yet' : '保存された板書はまだありません'}</div>
          <div class="lhr-empty-desc">${en
            ? 'Whiteboard slides saved during lessons will be organized here by date.'
            : '授業中にホワイトボードで書いたメモや図解が、ここに日付順でたまります。'}</div>
          ${isTeacher ? `
            <div style="margin-top:6px;">
              <button type="button" class="lhr-btn-outline" onclick="window.LessonHub.openTeacherWhiteboardStudio()">${LH_LINE_ICONS.edit}<span>${en ? 'Open Whiteboard Studio' : '板書スタジオを開く'}</span></button>
            </div>
          ` : ''}
        </div>`;
    } else {
      if (wbSlideIdx >= currentDay.slides.length) wbSlideIdx = 0;
      const curSlide = currentDay.slides[wbSlideIdx];
      const dlName = `board_${String(curSlide.date).replace(/[^0-9-]/g, '')}_${curSlide.idx}.webp`;
      const lbCaption = currentDay.title
        ? `${curSlide.date} · ${currentDay.title} (${curSlide.idx}/${currentDay.slides.length})`
        : `${curSlide.date} (${curSlide.idx}/${currentDay.slides.length})`;
      const lbIdx = registerLightboxMedia(curSlide.img, lbCaption, dlName);

      mainHtml = `
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div class="lhr-title-hero" style="margin-bottom:0;">
            <div class="lhr-hero-left">
              <span class="lhr-date-badge">${escapeHtml(currentDay.date)}</span>
              ${currentDay.title ? `<h3 class="lhr-hero-title">${escapeHtml(currentDay.title)}</h3>` : ''}
              ${isRealTeacher() ? buildQuickMenuHtml('board', currentDay.date, currentDay.title) : ''}
            </div>
            <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
              <button type="button" class="lhr-btn-outline" onclick="window.LessonHub.openMediaLightbox(${lbIdx})">${LH_LINE_ICONS.expand}<span>${en ? 'Zoom' : '拡大'}</span></button>
              <a ${buildMediaHrefAttrs(curSlide.img)} download="${escapeHtml(dlName)}" class="lhr-btn-outline">${LH_LINE_ICONS.download}<span>${en ? 'Save image' : '保存'}</span></a>
            </div>
          </div>

          <div class="lhr-wb-stage">
            <div class="lhr-wb-stage-canvas" onclick="window.LessonHub.openMediaLightbox(${lbIdx})">
              <img ${buildMediaImgAttrs(curSlide.img)} alt="${escapeHtml(currentDay.title || currentDay.date)} ${curSlide.idx}" />
            </div>
            <div class="lhr-wb-stage-bar">
              <div style="font-size:12.5px; font-weight:700; color:#283655;">
                ${en ? `Slide ${wbSlideIdx + 1} / ${currentDay.slides.length}` : `板書 ${wbSlideIdx + 1} / ${currentDay.slides.length}`}
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <button type="button" class="lhr-btn-ghost" onclick="window.LessonHub.stepWbSlide(-1)" ${wbSlideIdx === 0 ? 'disabled' : ''}>${LH_LINE_ICONS.chevLeft}<span>${en ? 'Prev' : '前へ'}</span></button>
                <button type="button" class="lhr-btn-ghost" onclick="window.LessonHub.stepWbSlide(1)" ${wbSlideIdx >= currentDay.slides.length - 1 ? 'disabled' : ''}><span>${en ? 'Next' : '次へ'}</span>${LH_LINE_ICONS.chevRight}</button>
              </div>
            </div>
          </div>

          ${currentDay.slides.length > 1 ? `
            <div class="lhr-wb-thumbs">
              ${currentDay.slides.map((sl, i) => `
                <button type="button" class="lhr-wb-thumb ${i === wbSlideIdx ? 'active' : ''}" onclick="window.LessonHub.selectWbSlide(${i})">
                  <img ${buildMediaImgAttrs(sl.img)} alt="${en ? `Slide ${i + 1}` : `板書 ${i + 1}`}" />
                  <div class="lhr-wb-thumb-cap">${en ? `Slide #${i + 1}` : `板書 #${i + 1}`}</div>
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="lh-review-layout">
        <aside class="lh-date-sidebar">
          <div class="lh-sidebar-mode-switch" role="tablist" aria-label="${en ? 'View mode' : '表示切替'}">
            <button type="button" class="lh-sidebar-mode-btn ${wbSidebarViewMode === 'calendar' ? 'active' : ''}" onclick="window.LessonHub.setWbSidebarViewMode('calendar')" style="display:inline-flex;align-items:center;justify-content:center;gap:5px;">
              ${LH_LINE_ICONS.calendar}<span>${en ? 'Calendar' : 'カレンダー'}</span>
            </button>
            <button type="button" class="lh-sidebar-mode-btn ${wbSidebarViewMode === 'list' ? 'active' : ''}" onclick="window.LessonHub.setWbSidebarViewMode('list')" style="display:inline-flex;align-items:center;justify-content:center;gap:5px;">
              ${LH_LINE_ICONS.list}<span>${en ? 'List' : 'リスト一覧'}</span>
            </button>
          </div>
          <div class="lh-search-box">
            <input type="text" id="lh-wb-search-input" value="${escapeHtml(wbSearchQuery)}" placeholder="${en ? 'Search whiteboards, dates...' : '板書・日付・タイトルで検索...'}" oninput="window.LessonHub.searchWhiteboards(this.value)" />
          </div>
          ${wbSidebarViewMode === 'calendar' ? wbCalendarHtml : ''}
          <div class="lh-date-list">
            ${wbListHtml}
          </div>
        </aside>

        <section class="lh-review-main">
          ${mainHtml}
        </section>
      </div>
    `;
    hydrateRenderedPrivateMedia(container);
  }

  // =========================================================================
  // 👩‍🏫 TEACHER WHITEBOARD STUDIO (Plan A × Color 2 チャコール無印・四角0px・横罫直接入力 Klee One 400)
  // =========================================================================
  function renderTeacherStudioPanel() {
    const wrap = document.getElementById('teacher-studio-panel');
    if (!wrap) return;

    if (!isTeacherModeActive()) {
      wrap.style.display = 'none';
      if (!activeAnnotatingDiaryId) {
        const rp = document.getElementById('lh-wb-redpen-return-panel');
        if (rp) rp.remove();
      }
      return;
    }
    ensureReviewV2Styles();
    wrap.style.display = 'block';

    const curStId = getTargetStudentId();
    const curProfile = getStudentProfile(curStId);
    if (!teacherSelectedStudentId) teacherSelectedStudentId = curStId;
    const autoOn = isAutoAddClassMylistEnabled(curStId);
    const stuVisible = isStudentHubVisible(curStId);
    const todayIso = getLocalIsoDate();

    const WB_ICO = {
      pen: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
      eraser: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/></svg>',
      text: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
      tbox: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" stroke-dasharray="3 2"/><path d="M8 8h8"/><path d="M12 8v8"/></svg>',
      undo: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>',
      redo: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/></svg>',
      gear: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
      save: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>'
    };

    const isPen = mainWhiteboard.tool === 'pen';
    const isHl = mainWhiteboard.tool === 'highlighter';
    const isText = mainWhiteboard.tool === 'text';
    const isTbox = mainWhiteboard.tool === 'tbox';
    const isEraser = mainWhiteboard.tool === 'eraser';
    const penCol = mainWhiteboard.penColor || '#1E1F26';
    const modeTxt = isText ? '直接入力' : (isTbox ? 'テキスト枠（クリックで配置）' : (isEraser ? '消しゴム' : (isHl ? '蛍光マーカー' : '手書きペン')));

    const inkBtns = [
      { c: '#1E1F26', id: 'wb-tool-pen-black', title: '黒' },
      { c: '#D64F72', id: 'wb-tool-pen-red', title: '赤' },
      { c: '#2E6F9E', id: 'wb-tool-pen-blue', title: '青' }
    ].map(it => {
      const act = (isPen || isText || isTbox) && penCol.toLowerCase() === it.c.toLowerCase();
      return `<button type="button" id="${it.id}" class="lh-v2-ink-btn ${act ? 'active' : ''}" onclick="window.LessonHub.pickWbColor('${it.c}')" title="${it.title}" aria-label="${it.title}"><span class="lh-v2-ink-dot" style="background:${it.c};"></span></button>`;
    }).join('');

    const paperBtns = [
      ['lined', '横罫'],
      ['plain', '白紙'],
      ['grid', '方眼'],
      ['kanji', '漢字']
    ].map(([k, lbl]) => `<button type="button" class="lh-v2-seg-btn ${mainWhiteboard.bgStyle === k ? 'active' : ''}" data-bg-k="${k}" onclick="window.LessonHub.setWbBg('${k}')">${lbl}</button>`).join('');

    const widthBtns = [
      [2.0, '細'],
      [3.2, '標準'],
      [5.2, '太']
    ].map(([w, lbl]) => `<button type="button" class="lh-v2-seg-btn ${Math.abs((mainWhiteboard.baseSize || 3.2) - w) < 0.5 ? 'active' : ''}" data-sz-k="${w}" onclick="window.LessonHub.setWbSize(${w})">${lbl}</button>`).join('');

    wrap.innerHTML = `
      <div class="lh-studio-v2" id="lh-wb-fullscreen-target">
        <!-- Plan A × Color 2（チャコール無印）スリム1段ツールバー -->
        <div class="lh-studio-v2-bar">
          <div class="lh-studio-v2-group">
            <button type="button" id="wb-tool-pen-mode" class="lh-v2-tbtn lh-wb-tool ${isPen ? 'active' : ''}" onclick="window.LessonHub.setWbTool('pen', '${penCol}', this)" title="手書きペン" aria-label="手書きペン">${WB_ICO.pen}</button>
            ${inkBtns}
            <span class="lh-v2-sep"></span>
            <button type="button" id="wb-tool-hl" class="lh-v2-tbtn lh-wb-tool ${isHl ? 'subtle-active' : ''}" onclick="window.LessonHub.setWbTool('highlighter', '#FDE047', this)" title="蛍光マーカー" aria-label="蛍光マーカー"><span class="lh-v2-hl-swatch"></span></button>
            <button type="button" id="wb-tool-text" class="lh-v2-tbtn lh-wb-tool ${isText ? 'active' : ''}" onclick="window.LessonHub.setWbTool('text', '${penCol}', this)" title="横罫にそのまま直接入力">${WB_ICO.text}<span>入力</span></button>
            <button type="button" id="wb-tool-tbox" class="lh-v2-tbtn lh-wb-tool ${isTbox ? 'active' : ''}" onclick="window.LessonHub.setWbTool('tbox', '${penCol}', this)" title="好きな位置にテキスト枠を配置">${WB_ICO.tbox}<span>枠</span></button>
            <button type="button" id="wb-tool-eraser" class="lh-v2-tbtn lh-wb-tool ${isEraser ? 'active' : ''}" onclick="window.LessonHub.setWbTool('eraser', '#FFFFFF', this)" title="消しゴム" aria-label="消しゴム">${WB_ICO.eraser}</button>
            <span class="lh-v2-sep"></span>
            <button type="button" class="lh-v2-tbtn" onclick="window.LessonHub.undoWb()" title="戻る" aria-label="戻る">${WB_ICO.undo}</button>
            <button type="button" class="lh-v2-tbtn" onclick="window.LessonHub.redoWb()" title="進む" aria-label="進む">${WB_ICO.redo}</button>
          </div>
          <div class="lh-studio-v2-group">
            <div id="wb-page-pills" style="display:flex; align-items:center; gap:4px; margin-right:4px;"></div>
            <button type="button" id="wb-settings-btn" class="lh-v2-tbtn is-bordered" onclick="window.LessonHub.toggleWbSettingsPopover()" title="用紙・太さ・ペンタブ設定" aria-label="設定">${WB_ICO.gear}</button>
            <button type="button" id="lh-wb-save-btn" class="lh-v2-save-btn" onclick="window.LessonHub.saveWhiteboardOnly()">${WB_ICO.save}<span>保存</span></button>
          </div>
        </div>

        <!-- ⚙ 設定ポップオーバー（普段隠しておく詳細項目を集約） -->
        <div id="lh-wb-settings-pop" class="lh-v2-settings-pop ${wbSettingsPopoverOpen ? 'open' : ''}">
          <div style="display:flex; align-items:center; justify-content:space-between; padding-bottom:8px; margin-bottom:10px; border-bottom:1px solid #ECEFF4;">
            <span style="font-weight:800; color:#2B303A;">板書・ペン設定</span>
            <button type="button" onclick="window.LessonHub.toggleWbSettingsPopover(false)" style="border:none; background:transparent; color:#667085; cursor:pointer; font-size:13px; padding:0 4px;">✕</button>
          </div>
          <div style="margin-bottom:10px;">
            <div style="font-size:11px; font-weight:700; color:#667085; margin-bottom:5px;">用紙スタイル</div>
            <div class="lh-v2-seg-grid" style="grid-template-columns:repeat(4,1fr);">${paperBtns}</div>
          </div>
          <div style="margin-bottom:10px;">
            <div style="font-size:11px; font-weight:700; color:#667085; margin-bottom:5px;">ペンの太さ</div>
            <div class="lh-v2-seg-grid" style="grid-template-columns:repeat(3,1fr);">${widthBtns}</div>
          </div>
          <div style="margin-bottom:10px; padding-top:8px; border-top:1px solid #ECEFF4;">
            <div style="font-size:11px; font-weight:700; color:#667085; margin-bottom:5px;">テキストを横に開く</div>
            <select id="ts-textbook-select" onchange="window.LessonHub.setStudioTextbook(this.value)" style="width:100%; height:30px; padding:0 8px; border:1px solid #DCE0E6; border-radius:0px; background:#FFFFFF; font-size:11.5px; font-weight:600; color:#1E1F26;">
              ${STUDIO_TEXTBOOK_OPTIONS.map(opt => `<option value="${escapeHtml(opt.url)}" ${opt.url === studioTextbookUrl ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`).join('')}
            </select>
          </div>
          <div style="padding-top:8px; border-top:1px solid #ECEFF4; margin-bottom:10px;">
            <div style="font-size:11px; font-weight:700; color:#667085; margin-bottom:4px;">ペンタブ補正（標準ON）</div>
            <label class="lh-v2-pop-check"><span>しっかり接地（ズレ防止）</span><input type="checkbox" id="wb-opt-firmcontact" ${mainWhiteboard.firmContact ? 'checked' : ''} onchange="window.LessonHub.toggleWbFirmContact(this.checked)" /></label>
            <label class="lh-v2-pop-check"><span>美文字・手ブレ補正</span><input type="checkbox" id="wb-opt-smoothing" ${mainWhiteboard.smoothing ? 'checked' : ''} onchange="window.LessonHub.toggleWbSmoothing(this.checked)" /></label>
            <label class="lh-v2-pop-check"><span>手のひら誤反応防止</span><input type="checkbox" id="wb-opt-palmguard" ${mainWhiteboard.palmGuard ? 'checked' : ''} onchange="window.LessonHub.toggleWbPalmGuard(this.checked)" /></label>
            <label class="lh-v2-pop-check"><span>2B 鉛筆タッチ</span><input type="checkbox" id="wb-opt-pencil" ${mainWhiteboard.pencilMode ? 'checked' : ''} onchange="window.LessonHub.toggleWbPencilMode(this.checked)" /></label>
          </div>
          <div style="padding-top:8px; border-top:1px solid #ECEFF4; margin-bottom:10px;">
            <div style="font-size:11px; font-weight:700; color:#667085; margin-bottom:4px;">生徒設定（${escapeHtml(curProfile.name)}さん）</div>
            <label class="lh-v2-pop-check"><span>生徒本人に授業ページを公開</span><input type="checkbox" ${stuVisible ? 'checked' : ''} onchange="window.LessonHub.toggleStudentHubVisibility(this.checked)" /></label>
            <label class="lh-v2-pop-check"><span>授業単語をマイリストへ自動追加</span><input type="checkbox" ${autoOn ? 'checked' : ''} onchange="window.LessonHub.toggleStudentAutoMylist(this.checked)" /></label>
          </div>
          <div style="padding-top:8px; border-top:1px solid #ECEFF4; display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <button type="button" onclick="window.LessonHub.clearWb(); window.LessonHub.toggleWbSettingsPopover(false);" style="border:none; background:transparent; color:#B83B5E; font-size:11.5px; font-weight:700; cursor:pointer; padding:0;">このページを全消去</button>
            <div style="display:flex; align-items:center; gap:10px;">
              <button type="button" onclick="window.LessonHub.toggleWbFullscreen(); window.LessonHub.toggleWbSettingsPopover(false);" style="border:none; background:transparent; color:#2B303A; font-size:11.5px; font-weight:700; cursor:pointer; padding:0;">全画面</button>
              <button type="button" onclick="window.LessonHub.toggleWbSettingsPopover(false); window.LessonHub.openPenTabletFaqModal();" style="border:none; background:transparent; color:#2B303A; font-size:11.5px; font-weight:700; cursor:pointer; padding:0;">ペンタブFAQ</button>
            </div>
          </div>
        </div>

        <!-- ノート本体（横罫直接入力 Klee One 400 × 手書き透過キャンバス） -->
        <div class="lh-v2-split ${studioTextbookUrl ? 'with-textbook' : ''}">
          ${studioTextbookUrl ? `
            <div class="lh-v2-tb-pane">
              <div style="background:#2B303A; color:#FFFFFF; padding:6px 12px; font-size:11.5px; font-weight:700; display:flex; justify-content:space-between; align-items:center;">
                <span>授業テキスト</span>
                <div style="display:flex; align-items:center; gap:10px;">
                  <a href="${escapeHtml(studioTextbookUrl)}" target="_blank" rel="noopener noreferrer" style="color:#E2E8F0; text-decoration:underline;">別タブ</a>
                  <button type="button" onclick="window.LessonHub.setStudioTextbook('')" style="border:none; background:transparent; color:#FFFFFF; font-size:11.5px; font-weight:700; cursor:pointer;">閉じる ✕</button>
                </div>
              </div>
              <iframe src="${escapeHtml(studioTextbookUrl)}" title="授業テキスト"></iframe>
            </div>
          ` : ''}
          <div id="teacher-wb-stage" class="lh-v2-stage ${isTbox ? 'is-tbox-mode' : ''}" data-bg="${escapeHtml(mainWhiteboard.bgStyle || 'lined')}">
            <div id="teacher-wb-text-editor" class="lh-v2-direct-text ${isText ? 'is-text-mode' : 'is-pen-mode'}" contenteditable="true" spellcheck="false"></div>
            <canvas id="teacher-wb-canvas" class="${(isText || isTbox) ? 'is-text-mode' : 'is-pen-mode'}" width="960" height="440"></canvas>
          </div>
        </div>

        <!-- 極細ボトムバー -->
        <div class="lh-v2-foot">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <span>モード：<strong id="wb-mode-label" style="color:#2B303A;">${modeTxt}</strong></span>
            <span id="wb-input-status" style="display:none;"></span>
            ${activeAnnotatingDiaryId ? `<span style="background:#FBEBF0; color:#A34E67; border:1px solid #EBC2CE; font-size:11px; font-weight:800; padding:1px 7px; border-radius:2px;">赤ペン添削モード</span>` : ''}
          </div>
          <div style="display:flex; align-items:center; gap:10px;">
            <span id="lh-wb-save-status" style="font-weight:700; color:#0F766E;"></span>
            <span>保存先：<strong style="color:#2B303A;">${escapeHtml(curProfile.name)} (${escapeHtml(curStId)})</strong></span>
          </div>
        </div>

        ${activeAnnotatingDiaryId ? (() => {
          const wbStamps = ['先生の赤ペン添削済', 'たいへんよくできました', '丁寧な手書きです'];
          const wbStampAct = wbDiaryReturnDraft.stamp || wbStamps[0];
          return `
            <div id="lh-wb-redpen-return-panel" class="lh-wb-redpen-return-box">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <span class="lhr-pill-phrase">RED-PEN RETURN</span>
                  <label for="wb-diary-return-comment" style="font-size:12.5px; font-weight:800; color:#1F3B5C;">生徒へのコメント・解説（複数行・改行OK）</label>
                </div>
                <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                  <button type="button" class="lhr-diary-chip" onclick="window.LessonHub.appendWbDiaryReturnChip('字がとてもきれいで読みやすいです！')">+ 字がきれい</button>
                  <button type="button" class="lhr-diary-chip" onclick="window.LessonHub.appendWbDiaryReturnChip('赤ペンを入れた箇所だけ確認してみてくださいね。')">+ 赤ペン確認</button>
                </div>
              </div>
              <textarea id="wb-diary-return-comment" class="lhr-diary-textarea is-comment" rows="3" placeholder="例：手書きで丁寧に書けていますね！赤ペン部分だけ確認してみてください。" oninput="window.LessonHub.updateWbDiaryReturnComment(this.value)">${escapeHtml(wbDiaryReturnDraft.comment || '')}</textarea>
              <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                  <span style="font-size:11.5px; font-weight:700; color:#667085;">スタンプ：</span>
                  ${wbStamps.map(st => `<button type="button" class="lhr-diary-stamp ${wbStampAct === st ? 'active' : ''}" onclick="window.LessonHub.pickWbDiaryReturnStamp('${escapeHtml(st)}')">${escapeHtml(st)}</button>`).join('')}
                </div>
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <button type="button" class="lhr-btn-ghost" onclick="window.LessonHub.cancelDiaryWhiteboardAnnotation()">キャンセル</button>
                  <button type="button" class="lhr-btn-pink" onclick="window.LessonHub.saveAnnotatedDiaryFromWb()">${LH_LINE_ICONS.check}<span>赤ペン画像＋コメントを日記へ返却</span></button>
                </div>
              </div>
            </div>
          `;
        })() : ''}

        <!-- 復習メモ（単語・文法）折りたたみバー（普段は閉じてスッキリ） -->
        <div class="lh-v2-review-toggle-bar">
          <button type="button" id="lh-toggle-review-drawer-btn" onclick="window.LessonHub.toggleStudioReviewDrawer()" style="border:none; background:transparent; color:#2B303A; font-family:inherit; font-size:12px; font-weight:700; cursor:pointer; padding:0;">
            ${studioReviewDrawerOpen ? '− 復習メモ（単語・文法）を閉じる' : '+ 復習メモ（単語・文法）も一緒に書く'}
          </button>
          <span style="font-size:11px; color:#8E99AD;">板書だけなら上の「保存」ボタンで即保存できます</span>
        </div>

        <div id="lh-studio-review-drawer" class="lh-v2-review-drawer" style="display:${studioReviewDrawerOpen ? 'block' : 'none'};">
          <div class="lh-creator-grid" style="margin-top:0;">
            <div class="lh-creator-card" style="border-radius:0px; border-color:#DCE0E6;">
              <h4 style="font-size:0.9rem; font-weight:800; color:#2B303A; margin-bottom:8px;">単語・表現（TSV または JSON貼り付け）</h4>
              <div style="display:flex; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
                <input type="date" id="ts-lesson-date" value="${todayIso}" class="lh-input" style="max-width:165px; border-radius:0px;" />
                <input type="text" id="ts-lesson-title" placeholder="見出し（例：買い物表現・受身形の復習）" class="lh-input" style="flex:1; min-width:200px; border-radius:0px;" />
              </div>
              <textarea id="ts-vocab-tsv" class="lh-textarea" rows="4" style="border-radius:0px;" placeholder="復習ノートJSONまたは5列TSVをそのまま貼り付け"></textarea>
            </div>
            <div class="lh-creator-card" style="border-radius:0px; border-color:#DCE0E6;">
              <h4 style="font-size:0.9rem; font-weight:800; color:#2B303A; margin-bottom:8px;">文法・表現の言い換えメモ</h4>
              <input type="text" id="ts-gram-wrong" placeholder="生徒が言った惜しい文（例：私は看護師の仕事があります）" class="lh-input" style="width:100%; margin-bottom:6px; border-radius:0px;" />
              <input type="text" id="ts-gram-correct" placeholder="自然で正しい日本語（例：私は看護師をしています）" class="lh-input" style="width:100%; margin-bottom:6px; border-radius:0px;" />
              <textarea id="ts-gram-why" class="lh-textarea" rows="2" style="border-radius:0px;" placeholder="解説（日本語・母国語）"></textarea>
            </div>
          </div>
          <div style="margin-top:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <label style="font-size:12px; font-weight:700; color:#334155; display:flex; align-items:center; gap:6px;">
              <input type="checkbox" id="ts-include-wb" checked style="accent-color:#2B303A;" />
              <span>上の板書も一緒に添付して保存する</span>
            </label>
            <button type="button" class="lh-v2-save-btn" style="height:34px; padding:0 18px;" onclick="window.LessonHub.publishLessonReview()">
              ${escapeHtml(curProfile.name)}さんの復習ノート＋板書を保存
            </button>
          </div>
        </div>
      </div>
    `;

    mainWhiteboard.attach();
    renderWbPagePills();
  }

  function renderWbPagePills() {
    const box = document.getElementById('wb-page-pills');
    if (!box) return;
    box.innerHTML = mainWhiteboard.pages.map((_, i) => `
      <button type="button" class="lh-v2-page-btn ${i === mainWhiteboard.currentPageIdx ? 'active' : ''}" onclick="window.LessonHub.switchWbPage(${i})" title="ページ ${i + 1}">
        ${i + 1}
      </button>
    `).join('') + `<button type="button" class="lh-v2-page-btn is-add" onclick="window.LessonHub.addWbPage()" title="ページを追加" aria-label="ページを追加">+</button>`;
  }

  function syncHubVisibilityAndTabs() {
    const allowed = isLessonHubAllowedForCurrentViewer();
    const teacherCanToggle = isRealTeacher() || isE2ETestMode();

    const btnTabReview = document.getElementById('tab-btn-review');
    const btnTabHw = document.getElementById('tab-btn-homework');
    const btnTabBoard = document.getElementById('tab-btn-board');
    const btnPreview = document.getElementById('btn-toggle-teacher-preview');
    const titleEl = document.getElementById('mypage-header-title');
    const subEl = document.getElementById('mypage-header-sub');
    const isLessonMode = document.body && document.body.classList.contains('mp-mode-lesson');

    if (btnTabReview) btnTabReview.style.display = (allowed && isLessonMode) ? 'flex' : 'none';
    if (btnTabHw) btnTabHw.style.display = (allowed && isLessonMode) ? 'flex' : 'none';
    if (btnTabBoard) btnTabBoard.style.display = (allowed && isLessonMode) ? 'flex' : 'none';
    if (btnPreview) btnPreview.style.display = teacherCanToggle ? 'inline-flex' : 'none';

    if (titleEl && subEl) {
      if (isRealTeacher()) {
        titleEl.textContent = '生徒詳細';
        subEl.textContent = '';
      } else {
        titleEl.textContent = isLessonMode ? '授業' : 'マイページ';
        subEl.textContent = '';
      }
    }

    if (!allowed) {
      if (typeof window.applyMypageMode === 'function' && document.body && document.body.classList.contains('mp-mode-lesson')) {
        window.applyMypageMode('self');
      }
      const secRev = document.getElementById('sec-review');
      const secHw = document.getElementById('sec-homework');
      const secBd = document.getElementById('sec-board');
      if ((secRev && secRev.style.display !== 'none') || (secHw && secHw.style.display !== 'none') || (secBd && secBd.style.display !== 'none')) {
        if (typeof window.switchMypageTab === 'function') {
          window.switchMypageTab('vocab');
        }
      }
    }
  }

  function refreshModeToggleBanner() {
    const btn = document.getElementById('btn-toggle-teacher-preview');
    if (!btn) return;
    const active = isTeacherModeActive();
    btn.classList.toggle('is-studio-open', active);
    btn.innerHTML = active
      ? '<span>閲覧画面に戻る</span>'
      : `${LH_LINE_ICONS.edit}<span>板書を作成</span>`;
    btn.style.background = '';
    btn.style.color = '';
    btn.style.borderColor = '';
  }

  function renderAllHubViews() {
    lightboxMediaRegistry = [];
    syncHubVisibilityAndTabs();
    refreshModeToggleBanner();
    renderTeacherStudioPanel();
    renderLessonReviewSection();
    renderHomeworkSection();
    renderBoardAlbumSection();
    if (typeof window.renderLessonTopNotices === 'function') window.renderLessonTopNotices();
    if (typeof window.updateProfileUI === 'function') {
      window.updateProfileUI();
    }
  }

  // =========================================================================
  // 🌐 PUBLIC API ON window.LessonHub
  // =========================================================================
  window.LessonHub = {
    init() {
      purgeAccidentalSampleFromRealStudents();
      const u = getActiveUser();
      if (u && u.id && u.id !== 'haku' && u.id !== 'admin') {
        teacherSelectedStudentId = u.id;
        ensureMigratedReviewsLoaded(u.id);
      }
      renderAllHubViews();
      if (!window.__hakuLessonHubSyncListenerBound) {
        window.__hakuLessonHubSyncListenerBound = true;
        window.addEventListener('haku-lesson-hub-synced', (ev) => {
          const evSid = ev && ev.detail && ev.detail.studentId;
          if (!evSid || evSid === getTargetStudentId()) {
            const qmInp = document.getElementById('lhr-qm-title-input');
            if (quickMenuState.open && qmInp && document.activeElement === qmInp) return;
            const actEl = document.activeElement;
            if (actEl && (actEl.classList && actEl.classList.contains('lhr-diary-inline-field') || actEl.id === 'wb-diary-return-comment')) return;
            if (Object.keys(inlineDiaryEditState).length > 0 || activeAnnotatingDiaryId) return;
            renderAllHubViews();
          }
        });
        window.addEventListener('haku-migrated-cards-loaded', (ev) => {
          const evSid = ev && ev.detail && ev.detail.studentId;
          if (!evSid || evSid === getTargetStudentId()) {
            renderLessonReviewSection();
          }
        });
        window.addEventListener('haku-ui-lang-changed', () => {
          renderAllHubViews();
        });
        document.addEventListener('click', () => {
          if (quickMenuState.open) {
            quickMenuState = { open: false, kind: '', targetId: '', confirmDelete: false };
            renderLessonReviewSection();
            renderBoardAlbumSection();
          }
        });
        window.addEventListener('online', () => {
          const sid = getTargetStudentId();
          if (sid && localStorage.getItem(`haku_lesson_hub_pending_${sid}`) === '1') {
            pushLessonHubCloud(sid);
          }
        });
      }
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      const modeParam = params.get('mode');
      const isLessonUrl = (modeParam === 'lesson' || tabParam === 'review' || tabParam === 'homework' || tabParam === 'board');
      if (params.get('studio') === '1' && (isRealTeacher() || isE2ETestMode())) {
        previewRoleOverride = 'teacher';
        renderAllHubViews();
      }
      if (isLessonHubAllowedForCurrentViewer()) {
        if (u && u.id && u.id !== 'haku' && u.id !== 'admin' && u.id !== 'guest') {
          pullLessonHubCloud(u.id, { force: true });
        }
        if (tabParam && typeof window.switchMypageTab === 'function') {
          window.switchMypageTab(tabParam);
        } else if (isLessonUrl) {
          if (typeof window.switchMypageTab === 'function') {
            window.switchMypageTab('review');
          }
        } else if (isE2ETestMode() && modeParam !== 'self') {
          if (typeof window.switchMypageTab === 'function') {
            window.switchMypageTab('review');
          }
        } else if (typeof window.switchMypageTab === 'function') {
          window.switchMypageTab('vocab');
        }
      } else if (typeof window.switchMypageTab === 'function') {
        if (typeof window.applyMypageMode === 'function') window.applyMypageMode('self');
        const safeSelfTab = (tabParam === 'smart' || tabParam === 'progress' || tabParam === 'vocab') ? tabParam : 'vocab';
        window.switchMypageTab(safeSelfTab);
      }
    },

    onAuthChanged() {
      if (_isSwitchingHubStudent) return;
      const u = getActiveUser();
      if (!isRealTeacher() && !isE2ETestMode()) {
        previewRoleOverride = null;
      }
      if (u && u.id && u.id !== 'haku' && u.id !== 'admin') {
        teacherSelectedStudentId = u.id;
        ensureMigratedReviewsLoaded(u.id);
      }
      selectedReviewId = null;
      calendarInitializedForStudent = null;
      calendarInitializedHasReviews = false;
      hwSelectedDate = '';
      hwCalendarInitializedKey = null;
      expandedQuizIds = new Set();
      hwDoneExpandedIds = new Set();
      hwCompletedCollapsed = false;
      wbSelectedDate = '';
      wbSlideIdx = 0;
      wbCalendarInitializedForStudent = null;
      wbCalendarInitializedHasBoards = false;
      activeAnnotatingDiaryId = null;
      wbDiaryReturnDraft = { diaryId: '', comment: '', stamp: '先生の赤ペン添削済' };
      if (mainWhiteboard && typeof mainWhiteboard.resetAllPagesForStudentSwitch === 'function') {
        mainWhiteboard.resetAllPagesForStudentSwitch();
      }
      resetInlineEditUiState();
      renderAllHubViews();
    },

    toggleTeacherPreview() {
      if (!isRealTeacher() && !isE2ETestMode()) return;
      previewRoleOverride = isTeacherModeActive() ? 'student' : 'teacher';
      renderAllHubViews();
      if (isTeacherModeActive()) {
        showHubToast('👩‍🏫 先生スタジオ（ペンタブ黒板・復習ノート作成）を開きました！');
      } else {
        showHubToast('🎓 生徒目線のマイページプレビューに切り替えました');
      }
    },

    changeTeacherTargetStudent(stId) {
      // Privacy guard (FIX-254): Students can never switch target student even programmatically
      if (!isRealTeacher() && !isE2ETestMode()) return;
      teacherSelectedStudentId = stId;
      ensureMigratedReviewsLoaded(stId);
      selectedReviewId = null;
      calendarInitializedForStudent = null;
      calendarInitializedHasReviews = false;
      calendarSelectedDate = '';
      hwSelectedDate = '';
      hwCalendarInitializedKey = null;
      expandedQuizIds = new Set();
      hwDoneExpandedIds = new Set();
      hwCompletedCollapsed = false;
      wbSelectedDate = '';
      wbSlideIdx = 0;
      wbCalendarInitializedForStudent = null;
      wbCalendarInitializedHasBoards = false;
      activeAnnotatingDiaryId = null;
      wbDiaryReturnDraft = { diaryId: '', comment: '', stamp: '先生の赤ペン添削済' };
      if (mainWhiteboard && typeof mainWhiteboard.resetAllPagesForStudentSwitch === 'function') {
        mainWhiteboard.resetAllPagesForStudentSwitch();
      }
      resetInlineEditUiState();
      if (window.AppAuth && typeof window.AppAuth.hasTeacherSession === 'function' && window.AppAuth.hasTeacherSession()) {
        _isSwitchingHubStudent = true;
        try {
          window.AppAuth.switchTeacherTargetStudent(stId);
        } finally {
          _isSwitchingHubStudent = false;
        }
      }
      renderAllHubViews();
      const p = getStudentProfile(stId);
      showHubToast(`👤 表示対象を ${p.name} さん (${p.id}) に切り替えました`);
    },

    toggleStudentHubVisibility(checked) {
      const stId = getTargetStudentId();
      const p = getStudentProfile(stId);
      setStudentHubVisible(stId, checked);
      renderAllHubViews();
    },

    getTeacherHeaderMeta() {
      const stId = getTargetStudentId();
      const profile = getStudentProfile(stId);
      const students = getAllSelectableStudents().map(s => ({
        id: s.id,
        name: s.name,
        lang: s.lang || 'en',
        langName: getShortLangName(s.lang || 'en')
      }));
      return {
        studentId: profile.id,
        name: profile.name,
        lang: profile.lang || 'en',
        langName: getShortLangName(profile.lang || 'en'),
        isPublished: isStudentHubVisible(profile.id),
        students
      };
    },

    toggleCurrentStudentVisibility() {
      const stId = getTargetStudentId();
      this.toggleStudentHubVisibility(!isStudentHubVisible(stId));
    },

    toggleStudentAutoMylist(checked) {
      const stId = getTargetStudentId();
      setAutoAddClassMylistEnabled(stId, checked);
      renderLessonReviewSection();
    },

    setSidebarViewMode(mode) {
      sidebarViewMode = (mode === 'calendar') ? 'calendar' : 'list';
      if (sidebarViewMode === 'list') {
        calendarSelectedDate = '';
      }
      renderLessonReviewSection();
    },

    shiftCalendarMonth(delta) {
      let m = calendarMonth + delta;
      let y = calendarYear;
      if (m < 1) { m = 12; y--; }
      if (m > 12) { m = 1; y++; }
      calendarYear = y;
      calendarMonth = m;
      renderLessonReviewSection();
    },

    jumpCalendarToday() {
      const now = new Date();
      calendarYear = now.getFullYear();
      calendarMonth = now.getMonth() + 1;
      calendarSelectedDate = '';
      renderLessonReviewSection();
    },

    selectCalendarDate(isoDate) {
      calendarSelectedDate = isoDate;
      const stId = getTargetStudentId();
      const all = getReviews(stId);
      const match = all.find(r => r.date === isoDate);
      if (match) {
        selectedReviewId = match.id;
        activeBoardSlideIdx = 0;
        expandedVocabIdxSet = new Set([0]);
      } else {
        selectedReviewId = '__none__';
      }
      renderLessonReviewSection();
    },

    clearCalendarDateFilter() {
      calendarSelectedDate = '';
      selectedReviewId = null;
      renderLessonReviewSection();
    },

    startNewNoteForDate(isoDate) {
      previewRoleOverride = 'teacher';
      renderAllHubViews();
      const dateInput = document.getElementById('ts-lesson-date');
      if (dateInput && isoDate) dateInput.value = isoDate;
      document.getElementById('teacher-studio-panel')?.scrollIntoView({ behavior: 'smooth' });
    },

    dismissSampleData() {
      localStorage.setItem('haku_dismiss_sample_0022', 'true');
      selectedReviewId = null;
      renderAllHubViews();
    },

    setStudioTextbook(url) {
      mainWhiteboard.saveCurrentPageSnapshot();
      studioTextbookUrl = url || '';
      renderTeacherStudioPanel();
    },

    saveBoardPagesFromTextbookViewer(opts) {
      const canSelectAnyStudent = isRealTeacher() || isE2ETestMode();
      let stId = canSelectAnyStudent
        ? ((opts && opts.studentId) ? opts.studentId : getTargetStudentId())
        : getTargetStudentId();
      if (!stId || stId === 'guest' || stId === 'haku' || stId === 'admin') {
        return { ok: false, msg: 'ログインが必要です' };
      }
      const dateVal = (opts && opts.date) ? opts.date : getLocalIsoDate();
      const titleVal = (opts && typeof opts.title === 'string') ? normalizeDisplayTitle(opts.title) : '';
      const pages = (opts && Array.isArray(opts.pages)) ? opts.pages.filter(Boolean) : [];
      if (pages.length === 0) {
        return { ok: false, msg: '板書ページが空です' };
      }
      const stored = getStoredReviewsOnly(stId, false);
      // Strictly separate Whiteboard from Review Notes: only merge into an existing board-only entry on the same day
      const sameDayIdx = stored.findIndex(r => r && r.date === dateVal && !r.isSample && isBoardOnlyEntry(r));
      let existingSameDay = null;
      if (sameDayIdx >= 0) {
        existingSameDay = {
          ...stored[sameDayIdx],
          entryKind: 'board',
          boards: [...(stored[sameDayIdx].boards || []), ...pages],
          updatedAt: Date.now()
        };
        delete existingSameDay._isStaticMigrated;
        if (opts && opts.lessonTag && !(existingSameDay.tags || []).includes(opts.lessonTag)) {
          existingSameDay.tags = [...(existingSameDay.tags || []), opts.lessonTag];
        }
        stored[sameDayIdx] = existingSameDay;
      } else {
        stored.unshift({
          id: 'rev_wb_' + Date.now(),
          date: dateVal,
          title: titleVal,
          entryKind: 'board',
          updatedAt: Date.now(),
          tags: opts && opts.lessonTag ? [opts.lessonTag, '板書ノート'] : ['板書ノート'],
          vocab: [],
          grammar: [],
          boards: pages
        });
      }
      const cloudPromise = saveReviews(stId, stored);
      const targetRevRef = existingSameDay || stored[0];
      if (targetRevRef && Array.isArray(targetRevRef.boards) && window.TabitoPlatformV2 && (window.TabitoPlatformV2.isRealGoogleOrEmailUser() || window.__TABITO_FORCE_R2_MEDIA__)) {
        Promise.all(targetRevRef.boards.map((b) => upgradeMediaSrcToPrivateR2(b, { studentId: stId, category: 'boards', lessonDate: dateVal })))
          .then((results) => {
            if (results.some((r) => r && r.upgraded)) {
              const latest = getStoredReviewsOnly(stId, false);
              const hit = latest.find((r) => r && r.id === targetRevRef.id);
              if (hit) {
                hit.boards = results.map((r) => r.value);
                hit.updatedAt = Date.now();
                saveReviews(stId, latest);
              }
            }
          }).catch(() => {});
      }
      const p = getStudentProfile(stId);
      return { ok: true, studentName: p.name, count: pages.length, date: dateVal, cloudPromise };
    },

    selectReview(revId) {
      selectedReviewId = revId;
      activeBoardSlideIdx = 0;
      expandedVocabIdxSet = new Set([0]);
      const targetRev = (getReviews(getTargetStudentId()) || []).find(r => r && r.id === revId);
      if (targetRev && /^\d{4}-\d{2}-\d{2}$/.test(String(targetRev.date || ''))) {
        const parts = targetRev.date.split('-').map(Number);
        calendarYear = parts[0];
        calendarMonth = parts[1];
        calendarSelectedDate = targetRev.date;
      } else {
        calendarSelectedDate = '';
      }
      renderLessonReviewSection();
    },

    switchReviewSubTab(subTab) {
      if (subTab === 'grammar') activeReviewSubTab = 'corr';
      else if (subTab === 'overview' || subTab === 'board') activeReviewSubTab = 'all';
      else activeReviewSubTab = subTab;
      renderLessonReviewSection();
    },

    searchReviews(q) {
      const active = document.activeElement;
      const selPos = active && typeof active.selectionStart === 'number' ? active.selectionStart : null;
      reviewSearchQuery = q;
      renderLessonReviewSection();
      const inp = document.getElementById('lh-review-search-input');
      if (inp) {
        inp.focus();
        if (selPos !== null) { try { inp.setSelectionRange(selPos, selPos); } catch (e) {} }
      }
    },

    jumpToReviewWord(idx) {
      if (activeReviewSubTab !== 'all') {
        activeReviewSubTab = 'vocab';
      }
      renderLessonReviewSection();
      setTimeout(() => {
        const el = document.getElementById('lh-word-detail-' + idx);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 30);
    },

    toggleVocabDetail(idx) {
      if (expandedVocabIdxSet.has(idx)) expandedVocabIdxSet.delete(idx);
      else expandedVocabIdxSet.add(idx);
      renderLessonReviewSection();
    },

    prevBoardSlide() {
      if (activeBoardSlideIdx > 0) {
        activeBoardSlideIdx--;
        renderLessonReviewSection();
      }
    },

    nextBoardSlide(total) {
      if (activeBoardSlideIdx < total - 1) {
        activeBoardSlideIdx++;
        renderLessonReviewSection();
      }
    },

    speak(text) {
      speakHubJapanese(text);
    },

    addSingleVocabToMylist(idx) {
      const stId = getTargetStudentId();
      const revs = getReviews(stId);
      const rev = revs.find(r => r.id === selectedReviewId);
      if (!rev || !rev.vocab || !rev.vocab[idx]) return;
      const res = addWordToStudentClassMylist(stId, rev.vocab[idx], rev.date);
      renderLessonReviewSection();
      if (typeof window.updateProfileUI === 'function') window.updateProfileUI();
    },

    addAllCurrentVocabToMylist() {
      const stId = getTargetStudentId();
      const revs = getReviews(stId);
      const rev = revs.find(r => r.id === selectedReviewId);
      if (!rev || !Array.isArray(rev.vocab)) return;
      let addedCount = 0;
      const addedCardIds = [];
      _batchDeferCardCloudSync = true;
      try {
        rev.vocab.forEach(v => {
          const res = addWordToStudentClassMylist(stId, v, rev.date);
          if (res && res.cardId) addedCardIds.push(res.cardId);
          if (res.added) addedCount++;
        });
      } finally {
        _batchDeferCardCloudSync = false;
      }
      if (window.UserProgress) {
        if (typeof window.UserProgress.init === 'function') window.UserProgress.init();
        if (typeof window.UserProgress.syncToCloud === 'function') {
          window.UserProgress.syncToCloud(stId, { forceDeltaCardIds: addedCardIds });
        }
        if (typeof window.UserProgress.broadcastMylistChange === 'function') {
          try { window.UserProgress.broadcastMylistChange(stId, false); } catch (e) {}
        }
      }
      renderLessonReviewSection();
      if (typeof window.updateProfileUI === 'function') window.updateProfileUI();
    },

    // ---- Whiteboard Controls (Plan A × Color 2) ----
    syncWbToolbarUi() {
      const tool = mainWhiteboard.tool;
      const penCol = (mainWhiteboard.penColor || '#1E1F26').toLowerCase();
      const setCls = (id, cls, on) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle(cls, !!on);
      };
      setCls('wb-tool-pen-mode', 'active', tool === 'pen');
      setCls('wb-tool-hl', 'subtle-active', tool === 'highlighter');
      setCls('wb-tool-text', 'active', tool === 'text');
      setCls('wb-tool-tbox', 'active', tool === 'tbox');
      setCls('wb-tool-eraser', 'active', tool === 'eraser');
      setCls('wb-tool-pen-black', 'active', (tool === 'pen' || tool === 'text' || tool === 'tbox') && penCol === '#1e1f26');
      setCls('wb-tool-pen-red', 'active', (tool === 'pen' || tool === 'text' || tool === 'tbox') && (penCol === '#d64f72' || penCol === '#e11d48'));
      setCls('wb-tool-pen-blue', 'active', (tool === 'pen' || tool === 'text' || tool === 'tbox') && penCol === '#2e6f9e');
      const lbl = document.getElementById('wb-mode-label');
      if (lbl) {
        lbl.textContent = tool === 'text'
          ? '直接入力'
          : (tool === 'tbox' ? 'テキスト枠（クリックで配置）' : (tool === 'eraser' ? '消しゴム' : (tool === 'highlighter' ? '蛍光マーカー' : '手書きペン')));
      }
      mainWhiteboard.syncLayeredMode();
    },

    setWbTool(tool, color, btnEl) {
      mainWhiteboard.tool = tool;
      if (tool === 'pen' && color) {
        mainWhiteboard.penColor = color;
        mainWhiteboard.color = color;
      } else if (tool === 'highlighter') {
        mainWhiteboard.hlColor = color || '#FDE047';
        mainWhiteboard.color = mainWhiteboard.hlColor;
      } else if (tool === 'text' || tool === 'tbox') {
        if (color) mainWhiteboard.penColor = color;
        mainWhiteboard.color = mainWhiteboard.penColor || '#1E1F26';
      } else if (color) {
        mainWhiteboard.color = color;
      }
      this.syncWbToolbarUi();
      if (tool === 'text') {
        setTimeout(() => {
          const ed = document.getElementById('teacher-wb-text-editor');
          if (ed) ed.focus();
        }, 15);
      }
    },

    pickWbColor(color) {
      if (!color) return;
      mainWhiteboard.penColor = color;
      if (mainWhiteboard.tool === 'text') {
        mainWhiteboard.color = color;
        const ed = document.getElementById('teacher-wb-text-editor');
        if (ed) {
          ed.style.color = color;
          mainWhiteboard.syncTextSnapshotFromDom();
          ed.focus();
        }
      } else if (mainWhiteboard.tool === 'tbox') {
        mainWhiteboard.color = color;
        if (mainWhiteboard.selectedBoxId) {
          const hit = mainWhiteboard.getCurrentPageBoxes().find(b => b && b.id === mainWhiteboard.selectedBoxId);
          if (hit) {
            hit.color = color;
            mainWhiteboard.renderTextBoxesDom();
          }
        }
      } else {
        mainWhiteboard.tool = 'pen';
        mainWhiteboard.color = color;
      }
      this.syncWbToolbarUi();
    },

    toggleWbSettingsPopover(force) {
      wbSettingsPopoverOpen = (typeof force === 'boolean') ? force : !wbSettingsPopoverOpen;
      const pop = document.getElementById('lh-wb-settings-pop');
      if (pop) pop.classList.toggle('open', wbSettingsPopoverOpen);
    },

    toggleStudioReviewDrawer(force) {
      studioReviewDrawerOpen = (typeof force === 'boolean') ? force : !studioReviewDrawerOpen;
      const box = document.getElementById('lh-studio-review-drawer');
      const btn = document.getElementById('lh-toggle-review-drawer-btn');
      if (box) box.style.display = studioReviewDrawerOpen ? 'block' : 'none';
      if (btn) btn.textContent = studioReviewDrawerOpen ? '− 復習メモ（単語・文法）を閉じる' : '+ 復習メモ（単語・文法）も一緒に書く';
    },

    setWbSize(val) {
      mainWhiteboard.baseSize = parseFloat(val) || 3.2;
      document.querySelectorAll('#lh-wb-settings-pop [data-sz-k]').forEach(b => {
        b.classList.toggle('active', Math.abs(Number(b.dataset.szK) - mainWhiteboard.baseSize) < 0.5);
      });
    },

    setWbBg(style) {
      mainWhiteboard.saveCurrentPageSnapshot();
      mainWhiteboard.bgStyle = style;
      mainWhiteboard.drawBackgroundAndRestore();
      document.querySelectorAll('#lh-wb-settings-pop [data-bg-k]').forEach(b => {
        b.classList.toggle('active', b.dataset.bgK === style);
      });
    },

    async saveWhiteboardOnly() {
      const btn = document.getElementById('lh-wb-save-btn');
      const statusEl = document.getElementById('lh-wb-save-status');
      const stId = getTargetStudentId();
      const profile = getStudentProfile(stId);
      const pages = await mainWhiteboard.exportAllNonEmptyPagesAsync();
      if (!pages || pages.length === 0) {
        if (statusEl) {
          statusEl.style.color = '#B83B5E';
          statusEl.textContent = '書くか入力してから保存してください';
        }
        return { ok: false, reason: 'empty' };
      }
      const origHtml = btn ? btn.innerHTML : '';
      if (btn) {
        btn.disabled = true;
        btn.textContent = '保存中...';
      }
      const dateVal = getLocalIsoDate();
      const res = this.saveBoardPagesFromTextbookViewer({
        studentId: stId,
        date: dateVal,
        title: '',
        pages
      });
      let cloudRes = { ok: true };
      try {
        if (res && res.cloudPromise) cloudRes = await res.cloudPromise;
      } catch (e) {
        cloudRes = { ok: false, reason: 'network_error' };
      }
      wbCalendarInitializedForStudent = null;
      wbCalendarInitializedHasBoards = false;
      wbSelectedDate = dateVal;
      wbSlideIdx = 0;
      renderBoardAlbumSection();
      renderLessonReviewSection();
      if (btn) {
        btn.disabled = false;
        if (cloudRes && cloudRes.ok) {
          btn.classList.add('is-saved');
          btn.textContent = '✓ 保存済';
        } else {
          btn.innerHTML = origHtml;
        }
        setTimeout(() => {
          const b2 = document.getElementById('lh-wb-save-btn');
          if (b2) {
            b2.classList.remove('is-saved');
            b2.innerHTML = origHtml;
          }
        }, 2200);
      }
      if (statusEl) {
        if (cloudRes && cloudRes.ok) {
          statusEl.style.color = '#0F766E';
          statusEl.textContent = `✓ ${profile.name} さんへ保存しました（${pages.length}枚・クラウド同期済）`;
        } else {
          statusEl.style.color = '#B83B5E';
          statusEl.textContent = `端末に保存しましたがクラウド同期に失敗しました（${(cloudRes && cloudRes.reason) || 'error'}）`;
        }
      }
      return { ok: true, count: pages.length, cloud: cloudRes };
    },

    toggleWbSmoothing(checked) {
      mainWhiteboard.smoothing = !!checked;
      localStorage.setItem('haku_wb_smoothing', checked ? 'true' : 'false');
    },

    toggleWbPalmGuard(checked) {
      mainWhiteboard.palmGuard = !!checked;
      localStorage.setItem('haku_wb_palm_guard', checked ? 'true' : 'false');
    },

    toggleWbFirmContact(checked) {
      mainWhiteboard.firmContact = !!checked;
      localStorage.setItem('haku_wb_firm_contact', checked ? 'true' : 'false');
    },

    toggleWbPencilMode(checked) {
      mainWhiteboard.pencilMode = !!checked;
      localStorage.setItem('haku_wb_pencil_mode', checked ? 'true' : 'false');
    },

    openPenTabletFaqModal() {
      let modal = document.getElementById('lh-pentablet-faq-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'lh-pentablet-faq-modal';
        modal.style.cssText = 'position:fixed; inset:0; z-index:100050; background:rgba(15,23,42,0.62); display:flex; align-items:center; justify-content:center; padding:16px;';
        modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
        modal.innerHTML = `
          <div style="background:#FFFFFF; max-width:740px; width:100%; max-height:88vh; overflow-y:auto; border-radius:16px; box-shadow:0 20px 50px rgba(15,23,42,0.35); border:1px solid #CBD5E1; color:#1E293B;">
            <div style="background:linear-gradient(135deg,#143D5E,#0284C7); color:#FFFFFF; padding:14px 20px; display:flex; align-items:center; justify-content:space-between; position:sticky; top:0; z-index:2;">
              <div style="font-size:1.02rem; font-weight:800;">🖊️ 講師用ガイド：ペンタブ初期設定 ＆ よくあるトラブル解決FAQ</div>
              <button type="button" onclick="document.getElementById('lh-pentablet-faq-modal').style.display='none'" style="background:rgba(255,255,255,0.2); border:none; color:#FFF; border-radius:999px; padding:4px 12px; font-weight:800; cursor:pointer;">閉じる ✕</button>
            </div>
            <div style="padding:18px 20px; display:flex; flex-direction:column; gap:14px; font-size:0.88rem; line-height:1.65;">
              <div style="background:#FFF1F2; border:2px solid #FDA4AF; border-radius:12px; padding:12px 14px;">
                <div style="font-weight:800; color:#BE123C; margin-bottom:4px;">★一番重要！Q0. ペンタブの左上から書こうとすると、「板書の枠内」ではなく「サイト全体の左上」へ勝手に飛んでしまいます！</div>
                <div><strong>原因：</strong>初期設定では「黒い板全体 ＝ パソコン画面の端から端まで全部」になっているためです。以下の<strong>どちらかの設定（30秒）</strong>で一瞬でストレスゼロになります！<br>
                <strong>🌟 解決法A（板の左上 ＝ 板書枠の左上にピタッと固定する）：</strong><br>
                ① <code>XPPen</code> アプリを開く ➔ 左メニュー<strong>「エリアの設定」</strong>をクリック。<br>
                ② 上段「画面エリア」の中の<strong>「画面エリアの設定」</strong>ボタンを押す。<br>
                ③ アプリの白い板書枠の<strong>「左上の角」をマウスで1回クリック ➔ 「右下の角」を1回クリック</strong>！これで黒い板全体が板書枠専用になり、サイトの端へ絶対に飛ばなくなります（他の場所を押す時はトラックパッドが使えます）。<br>
                <strong>🌟 解決法B（空中でペンを動かしてもワープしなくする『マウスモード』）：</strong><br>
                ・<code>XPPen</code> アプリの左メニュー<strong>「ペンの設定」➔「マウスモード」にチェック</strong>を入れます。マウスと同じ動きになるため、ペンを空中で持ち直してもカーソルがサイトの左上へ絶対に飛ばなくなり、テキストへの赤ペン・蛍光マーカーと横並び板書の両方が一番ラクに使えます！</div>
              </div>
              <div style="background:#F0F9FF; border:1px solid #BAE6FD; border-radius:12px; padding:12px 14px;">
                <div style="font-weight:800; color:#0369A1; margin-bottom:4px;">Q1. ペン先を板につけても書けず、「横のサイドボタンを押している間だけ」書けます</div>
                <div><strong>原因：</strong>専用ドライバが入っていないか、Macのセキュリティ許可がオフになっています。<br>
                <strong>解決法：</strong>①メーカー公式サイトからドライバ（XPPenなら <code>PenTablet</code>）をインストール ➔ ②Macの <code>システム設定 ＞ プライバシーとセキュリティ</code> の<strong>「アクセシビリティ」と「入力監視」</strong>で <code>XPPen（PenTablet）</code> をONにして、Macを1回再起動してください。</div>
              </div>
              <div style="background:#FEFCE8; border:1px solid #FEF08A; border-radius:12px; padding:12px 14px;">
                <div style="font-weight:800; color:#854D0E; margin-bottom:4px;">Q2. ペン先が板に触れていない（近づけただけ）で反応して、描き始めがズレます</div>
                <div><strong>① 浮いたまま勝手に線が出てしまう場合：</strong><br>
                ・黒板上の <strong>「🎯 しっかり接地」</strong> をONにしてください（微弱なかすり反応をカットします）。<br>
                ・XPPenアプリ（<code>PenTablet</code>）の「ペン」設定で、<strong>筆圧感度を1〜2メモリ『硬め（Hard）』</strong>に寄せます。<br>
                ・新品時はペン先（芯）が奥に引っかかっていることがあるため、<strong>一度ペン芯を真っ直ぐ抜いて差し直す</strong>とピタッと直ります。<br>
                <strong>② 線は出ないが、近づけた瞬間にカーソル（丸印）が飛んで書き始めがズレる場合（板タブの基本仕様）：</strong><br>
                ・板タブは「板の上約1cmに入ると画面上の位置を合わせる（ホバー）」仕組みです。上から勢いよくペンを振り下ろすと着地直前にカーソルが飛びます。<br>
                ・<strong>コツ（2ステップ書き法）：</strong>まず<strong>板の上5ミリで一瞬ペンを止めて、画面上の色付き丸印を書きたい位置に合わせる ➔ そこから真下にコンとペンを下ろして書く</strong>と1ミリもズレません！またXPPenアプリの「作業エリア」で<strong>『縦横比を保持（比率）』</strong>をONにしてください。</div>
              </div>
              <div style="background:#ECFDF5; border:1px solid #A7F3D0; border-radius:12px; padding:12px 14px;">
                <div style="font-weight:800; color:#065F46; margin-bottom:4px;">Q3. 手のひらや手首に反応して変な線が入る・カーソルが飛びます</div>
                <div>・黒板上の <strong>「✋ 手・誤反応防止」</strong>（標準ON）により、指タッチやペン使用中のMacBookトラックパッド割り込みは自動ブロックされます。<br>
                ・板タブはノートPCのトラックパッドの上に重ねず横に置いてください。またXPPenアプリで<strong>ペンの横ボタン2つを「無効（なし）」</strong>にすると握り指の誤反応がゼロになります（液タブの場合はタッチOFF＋付属の黒い2本指グローブ着用）。</div>
              </div>
              <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:12px; padding:12px 14px;">
                <div style="font-weight:800; color:#334155; margin-bottom:4px;">Q4. 板がツルツル滑って字が震える・綺麗な字を書く裏ワザは？</div>
                <div>・黒板上の <strong>「✨ 美文字手ブレ補正」</strong>（標準ON）が自動で線を滑らかに整えます。<br>
                ・<strong>プロ講師の裏ワザ：</strong>板タブの描く面に<strong>普通のコピー用紙を1枚置いて端をマスキングテープで留める</strong>と、紙の上からでも磁気は100%反応し、ツルツル滑らず紙と全く同じ摩擦で劇的に綺麗な字が書けます！</div>
              </div>
            </div>
          </div>
        `;
        document.body.appendChild(modal);
      } else {
        modal.style.display = 'flex';
      }
    },

    promptStampText() {
      const t = prompt('黒板に貼り付ける日本語テキスト・例文を入力してください：');
      if (t) mainWhiteboard.stampText(t);
    },

    undoWb() { mainWhiteboard.undo(); },
    redoWb() { mainWhiteboard.redo(); },
    clearWb() { mainWhiteboard.clearCurrentPage(); },

    addWbPage() {
      mainWhiteboard.addPage();
      renderWbPagePills();
    },

    switchWbPage(idx) {
      mainWhiteboard.switchPage(idx);
      renderWbPagePills();
    },

    toggleWbFullscreen() {
      const box = document.getElementById('lh-wb-fullscreen-target');
      if (!box) return;
      if (!document.fullscreenElement) {
        if (box.requestFullscreen) box.requestFullscreen().catch(() => {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    },

    async publishLessonReview() {
      const stId = getTargetStudentId();
      const dateVal = (document.getElementById('ts-lesson-date')?.value || getLocalIsoDate()).trim();
      const titleVal = (document.getElementById('ts-lesson-title')?.value || '').trim();
      const tsvVal = document.getElementById('ts-vocab-tsv')?.value || '';
      const gWrong = (document.getElementById('ts-gram-wrong')?.value || '').trim();
      const gCorrect = (document.getElementById('ts-gram-correct')?.value || '').trim();
      const gWhy = (document.getElementById('ts-gram-why')?.value || '').trim();
      const includeWb = !!document.getElementById('ts-include-wb')?.checked;

      // Support both JSON and 5-col/3-col TSV seamlessly via parseTeacherPayload (FIX-272)
      const parsedPayload = parseTeacherPayload(tsvVal);
      if (parsedPayload && parsedPayload.parseError) {
        showHubToast('⚠️ ' + parsedPayload.parseError, 'error');
        return;
      }
      const parsedVocab = (parsedPayload && Array.isArray(parsedPayload.vocab)) ? parsedPayload.vocab : [];
      const grammarList = (parsedPayload && Array.isArray(parsedPayload.grammar)) ? parsedPayload.grammar.slice() : [];
      if (gWrong && gCorrect) {
        grammarList.push({ wrong: gWrong, correct: gCorrect, whyJa: gWhy || '自然な表現への言い換えポイントです。', whySub: '' });
      }
      const boards = includeWb ? (await mainWhiteboard.exportAllNonEmptyPagesAsync()) : [];

      if (parsedVocab.length === 0 && grammarList.length === 0 && boards.length === 0) {
        showHubToast('⚠️ 単語・文法解説・板書のいずれか1つ以上を入力してください');
        return;
      }

      const autoTitle = titleVal || normalizeDisplayTitle(parsedPayload && parsedPayload.title) || (parsedVocab.slice(0, 3).map(v => v.word).join('・') || `${dateVal} のレッスン復習`);
      const newRev = {
        id: 'rev_' + Date.now(),
        date: dateVal,
        title: autoTitle,
        entryKind: (parsedVocab.length > 0 || grammarList.length > 0 || (parsedPayload && parsedPayload.teacherComment)) ? 'review' : 'board',
        teacherComment: (parsedPayload && parsedPayload.teacherComment) ? String(parsedPayload.teacherComment).trim() : '',
        tags: parsedVocab.slice(0, 4).map(v => v.word),
        vocab: parsedVocab,
        grammar: grammarList,
        boards: boards
      };

      const revs = getReviews(stId);
      revs.unshift(newRev);
      saveReviews(stId, revs);

      // Google/メール認証＋UID紐づけ済みの場合はスタジオ板書も非公開R2へ自動退避してFirestore肥大を防止（FIX-254）
      if (Array.isArray(newRev.boards) && newRev.boards.length > 0 && window.TabitoPlatformV2 && (window.TabitoPlatformV2.isRealGoogleOrEmailUser() || window.__TABITO_FORCE_R2_MEDIA__)) {
        const revIdForR2 = newRev.id;
        Promise.all(newRev.boards.map((b) => upgradeMediaSrcToPrivateR2(b, { studentId: stId, category: 'boards', lessonDate: dateVal })))
          .then((results) => {
            if (results.some((r) => r && r.upgraded)) {
              const latest = getStoredReviewsOnly(stId, false);
              const hit = latest.find((r) => r && r.id === revIdForR2);
              if (hit) {
                hit.boards = results.map((r) => r.value);
                hit.updatedAt = Date.now();
                saveReviews(stId, latest);
              }
            }
          }).catch(() => {});
      }

      // Hybrid Auto-Add check with batched cloud sync (FIX-272: avoids N parallel Firestore PATCHes)
      let autoAddedMsg = '';
      if (isAutoAddClassMylistEnabled(stId) && parsedVocab.length > 0) {
        let count = 0;
        const addedCardIds = [];
        _batchDeferCardCloudSync = true;
        try {
          parsedVocab.forEach(v => {
            const r = addWordToStudentClassMylist(stId, v, dateVal);
            if (r && r.cardId) addedCardIds.push(r.cardId);
            if (r && r.added) count++;
          });
        } finally {
          _batchDeferCardCloudSync = false;
        }
        if (window.UserProgress && typeof window.UserProgress.syncToCloud === 'function') {
          window.UserProgress.syncToCloud(stId, { forceDeltaCardIds: addedCardIds });
        }
        if (window.UserProgress && typeof window.UserProgress.broadcastMylistChange === 'function') {
          try { window.UserProgress.broadcastMylistChange(stId, false); } catch (e) {}
        }
        autoAddedMsg = `（自動追加ONのため ${count} 語を『授業で習った言葉』へ自動登録しました！）`;
      }

      // Auto-generate a quick homework quiz if vocab >= 2 (randomized answer position! FIX-272)
      if (parsedVocab.length >= 2) {
        const hwList = getHomeworkList(stId);
        const allPoolWords = parsedVocab.map(x => x.word).filter(Boolean);
        const fallbackDistractors = ['割り勘', '習い事', '待受', '同居', '予定', '相談'];
        const quizQuestions = parsedVocab.slice(0, 4).map((v, idx) => {
          const others = allPoolWords.filter(w => w !== v.word);
          const distractors = [];
          others.forEach(w => { if (!distractors.includes(w) && distractors.length < 3) distractors.push(w); });
          for (const fb of fallbackDistractors) {
            if (distractors.length >= 3) break;
            if (fb !== v.word && !distractors.includes(fb)) distractors.push(fb);
          }
          const choices = [v.word, ...distractors.slice(0, 3)];
          // Fisher-Yates shuffle so answer index is randomized across A/B/C/D (never hardcoded to 0)
          for (let ci = choices.length - 1; ci > 0; ci--) {
            const rj = Math.floor(Math.random() * (ci + 1));
            const tmp = choices[ci];
            choices[ci] = choices[rj];
            choices[rj] = tmp;
          }
          const answerIdx = choices.indexOf(v.word);
          return {
            q: `次の意味を表す日本語はどれですか？「${v.native || v.en}」`,
            choices: choices,
            answer: answerIdx >= 0 ? answerIdx : 0,
            explain: `正解は「${v.word}（${v.reading}）」です。`
          };
        });
        hwList.unshift({
          id: 'hw_quiz_' + Date.now(),
          date: dateVal,
          title: `🎯 ${dateVal} 授業の復習ミニクイズ（${quizQuestions.length}問）`,
          type: 'mini_quiz',
          completed: false,
          score: null,
          questions: quizQuestions
        });
        saveHomeworkList(stId, hwList);
      }

      // 自己進化型辞書：登録した単語・似た言葉・関連語・例文中の未登録語を自動チェック＆辞書へ追加
      if (parsedVocab.length > 0 && window.SmartDictionary && typeof window.SmartDictionary.harvestLessonVocabulary === 'function') {
        window.SmartDictionary.harvestLessonVocabulary(parsedVocab, {
          source: 'lesson_review',
          onDone: (r) => {
            // 辞書自動追加時のトーストは非表示（FIX-247）
          }
        });
      }

      selectedReviewId = newRev.id;
      calendarInitializedForStudent = null;
      calendarInitializedHasReviews = false;
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(dateVal || ''))) {
        const dp = dateVal.split('-').map(Number);
        calendarYear = dp[0];
        calendarMonth = dp[1];
        calendarSelectedDate = dateVal;
        calendarInitializedForStudent = stId;
        calendarInitializedHasReviews = true;
      }
      activeReviewSubTab = (parsedVocab.length > 0 && grammarList.length > 0) ? 'all' : (parsedVocab.length > 0 ? 'vocab' : (grammarList.length > 0 ? 'corr' : 'all'));
      renderAllHubViews();
      if (typeof window.switchMypageTab === 'function') {
        window.switchMypageTab('review');
      }
      showHubToast(`✨ ${dateVal} の授業復習ノートを公開しました！${autoAddedMsg}`);
    },

    // ---- Homework, Diary & Whiteboard Album Handlers ----
    switchHomeworkSubTab(sub) {
      activeHomeworkSubTab = (sub === 'diary') ? 'diary' : 'tasks';
      hwSelectedDate = '';
      hwCalendarInitializedKey = null;
      renderHomeworkSection();
    },

    setHwSidebarViewMode(mode) {
      hwSidebarViewMode = (mode === 'list') ? 'list' : 'calendar';
      renderHomeworkSection();
    },

    shiftHwCalendarMonth(delta) {
      let y = hwCalYear;
      let m = hwCalMonth + delta;
      if (m < 1) { m = 12; y--; }
      if (m > 12) { m = 1; y++; }
      hwCalYear = y;
      hwCalMonth = m;
      renderHomeworkSection();
    },

    selectHwCalendarDate(isoDate) {
      hwSelectedDate = (hwSelectedDate === isoDate) ? '' : String(isoDate || '');
      if (hwSelectedDate && /^\d{4}-\d{2}-\d{2}$/.test(hwSelectedDate)) {
        const parts = hwSelectedDate.split('-').map(Number);
        hwCalYear = parts[0];
        hwCalMonth = parts[1];
      }
      renderHomeworkSection();
    },

    clearHwCalendarDate() {
      hwSelectedDate = '';
      renderHomeworkSection();
    },

    searchHomework(q) {
      const active = document.activeElement;
      const selPos = active && typeof active.selectionStart === 'number' ? active.selectionStart : null;
      hwSearchQuery = String(q || '');
      renderHomeworkSection();
      const inp = document.getElementById('lh-hw-search-input');
      if (inp) {
        inp.focus();
        if (selPos !== null) { try { inp.setSelectionRange(selPos, selPos); } catch (e) {} }
      }
    },

    setHwTaskFilter(mode) {
      hwTaskFilter = (mode === 'pending' || mode === 'completed') ? mode : 'all';
      renderHomeworkSection();
    },

    toggleHwCompletedSection() {
      hwCompletedCollapsed = !hwCompletedCollapsed;
      renderHomeworkSection();
    },

    toggleHwDoneRowExpand(hwId) {
      const id = String(hwId || '');
      if (!id) return;
      if (hwDoneExpandedIds.has(id)) hwDoneExpandedIds.delete(id);
      else hwDoneExpandedIds.add(id);
      renderHomeworkSection();
    },

    setHwDiaryFilter(mode) {
      hwDiaryFilter = (mode === 'pending') ? 'pending' : 'all';
      renderHomeworkSection();
    },

    toggleTeacherDiarySubmit(open) {
      teacherDiarySubmitOpen = (typeof open === 'boolean') ? open : !teacherDiarySubmitOpen;
      renderHomeworkSection();
    },

    speakDiaryCorrection(diaryId) {
      const stId = getTargetStudentId();
      const diaries = getDiaries(stId);
      const d = diaries.find(x => x && String(x.id) === String(diaryId));
      if (!d || !d.teacherCorrectedText) return;
      speakHubJapanese(String(d.teacherCorrectedText).replace(/\r?\n+/g, ' '));
    },

    toggleQuizExpand(hwId) {
      const id = String(hwId || '');
      if (!id) return;
      if (expandedQuizIds.has(id)) expandedQuizIds.delete(id);
      else expandedQuizIds.add(id);
      renderHomeworkSection();
    },

    resetMiniQuiz(hwId) {
      const id = String(hwId || '');
      if (!id) return;
      activeQuizState[id] = { answers: {}, submitted: false };
      expandedQuizIds.add(id);
      renderHomeworkSection();
    },

    toggleHomeworkCompleted(hwId) {
      const stId = getTargetStudentId();
      const hwList = getHomeworkList(stId);
      const hw = hwList.find(h => h && String(h.id) === String(hwId));
      if (!hw) return;
      hw.completed = !hw.completed;
      hw.completedAt = hw.completed ? new Date().toISOString() : null;
      if (isSampleEntryId(hw.id) && stId !== TEST_DEMO_STUDENT_ID) {
        renderAllHubViews();
        return;
      }
      saveHomeworkList(stId, hwList);
      renderAllHubViews();
      const en = isReviewUiEn();
      showHubToast(hw.completed
        ? (en ? 'Marked homework as completed.' : '宿題を完了にしました')
        : (en ? 'Marked homework as to do.' : '宿題を未完了に戻しました'));
    },

    setWbSidebarViewMode(mode) {
      wbSidebarViewMode = (mode === 'list') ? 'list' : 'calendar';
      renderBoardAlbumSection();
    },

    shiftWbCalendarMonth(delta) {
      let y = wbCalYear;
      let m = wbCalMonth + delta;
      if (m < 1) { m = 12; y--; }
      if (m > 12) { m = 1; y++; }
      wbCalYear = y;
      wbCalMonth = m;
      renderBoardAlbumSection();
    },

    selectWbCalendarDate(isoDate) {
      wbSelectedDate = String(isoDate || '');
      wbSlideIdx = 0;
      if (/^\d{4}-\d{2}-\d{2}$/.test(wbSelectedDate)) {
        const parts = wbSelectedDate.split('-').map(Number);
        wbCalYear = parts[0];
        wbCalMonth = parts[1];
      }
      renderBoardAlbumSection();
    },

    searchWhiteboards(q) {
      const active = document.activeElement;
      const selPos = active && typeof active.selectionStart === 'number' ? active.selectionStart : null;
      wbSearchQuery = String(q || '');
      renderBoardAlbumSection();
      const inp = document.getElementById('lh-wb-search-input');
      if (inp) {
        inp.focus();
        if (selPos !== null) { try { inp.setSelectionRange(selPos, selPos); } catch (e) {} }
      }
    },

    selectWbSlide(idx) {
      wbSlideIdx = Math.max(0, Number(idx) || 0);
      renderBoardAlbumSection();
    },

    stepWbSlide(delta) {
      wbSlideIdx = Math.max(0, wbSlideIdx + (Number(delta) || 0));
      renderBoardAlbumSection();
    },

    openTeacherWhiteboardStudio() {
      if (!isRealTeacher() && !isE2ETestMode()) return;
      previewRoleOverride = 'teacher';
      renderAllHubViews();
      document.getElementById('teacher-studio-panel')?.scrollIntoView({ behavior: 'smooth' });
    },

    openMediaLightbox(mediaIdx) {
      const item = lightboxMediaRegistry[Number(mediaIdx)];
      if (!item || !item.src) return;
      ensureReviewV2Styles();
      let modal = document.getElementById('lh-media-lightbox');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'lh-media-lightbox';
        modal.className = 'lhr-lightbox-backdrop';
        modal.onclick = (e) => { if (e.target === modal) window.LessonHub.closeMediaLightbox(); };
        document.body.appendChild(modal);
        window.addEventListener('keydown', (ev) => {
          if (ev.key === 'Escape') window.LessonHub.closeMediaLightbox();
        });
      }
      const en = isReviewUiEn();
      modal.innerHTML = `
        <div class="lhr-lightbox-box">
          <div class="lhr-lightbox-head">
            <div style="font-size:13px; font-weight:800; color:#1F3B5C;">${escapeHtml(item.title)}</div>
            <div style="display:flex; align-items:center; gap:7px;">
              <a ${buildMediaHrefAttrs(item.src)} download="${escapeHtml(item.downloadName)}" class="lhr-btn-outline">${LH_LINE_ICONS.download}<span>${en ? 'Save image' : '保存'}</span></a>
              <button type="button" class="lhr-btn-ghost" onclick="window.LessonHub.closeMediaLightbox()">${en ? 'Close' : '閉じる'}</button>
            </div>
          </div>
          <div class="lhr-lightbox-body">
            <img ${buildMediaImgAttrs(item.src)} alt="${escapeHtml(item.title)}" />
          </div>
        </div>
      `;
      modal.style.display = 'flex';
      hydrateRenderedPrivateMedia(modal);
    },

    closeMediaLightbox() {
      const modal = document.getElementById('lh-media-lightbox');
      if (modal) modal.style.display = 'none';
    },

    renderBoardAlbumSection() {
      renderBoardAlbumSection();
    },

    selectQuizChoice(hwId, qIdx, cIdx) {
      if (!activeQuizState[hwId]) activeQuizState[hwId] = { answers: {}, submitted: false };
      activeQuizState[hwId].answers[qIdx] = cIdx;
      expandedQuizIds.add(String(hwId));
      renderHomeworkSection();
    },

    submitMiniQuiz(hwId) {
      const stId = getTargetStudentId();
      const hwList = getHomeworkList(stId);
      const hw = hwList.find(h => h.id === hwId);
      if (!hw || !hw.questions) return;

      if (!activeQuizState[hwId]) activeQuizState[hwId] = { answers: {}, submitted: false };
      activeQuizState[hwId].submitted = true;
      expandedQuizIds.add(String(hwId));

      let correct = 0;
      hw.questions.forEach((q, idx) => {
        if (activeQuizState[hwId].answers[idx] === q.answer) correct++;
      });
      hw.completed = true;
      hw.score = `${correct} / ${hw.questions.length} 問正解`;
      hw.completedAt = new Date().toISOString();
      if (isSampleEntryId(hw.id) && stId !== TEST_DEMO_STUDENT_ID) {
        renderAllHubViews();
        showHubToast(`サンプル採点結果：${hw.score}（プレビュー表示のため生徒データには保存されません）`);
        return;
      }
      saveHomeworkList(stId, hwList);

      renderAllHubViews();
      const en = isReviewUiEn();
      showHubToast(en ? `Quiz completed! Score: ${correct}/${hw.questions.length}` : `宿題クリア！スコア：${hw.score}（先生画面にも完了通知されました）`);
    },

    setDiaryMode(mode) {
      activeDiaryInputMode = mode;
      renderHomeworkSection();
    },

    async handleDiaryPhotoSelect(inputEl) {
      const file = inputEl && inputEl.files && inputEl.files[0];
      if (!file) return;
      try {
        stagedStudentDiaryPhoto = await compressImageFileToWebP(file, 1280, 0.80);
        renderHomeworkSection();
      } catch (err) {
        showHubToast('⚠️ 写真の読み込みに失敗しました');
      }
    },

    submitStudentDiary() {
      const stId = getTargetStudentId();
      const nowIso = new Date().toISOString();
      const dateStr = getLocalIsoDate();
      let entry = null;

      if (activeDiaryInputMode === 'photo') {
        if (!stagedStudentDiaryPhoto) {
          showHubToast('⚠️ 手書きノートの写真ファイルを選択してください');
          return;
        }
        const memo = (document.getElementById('diary-text-optional')?.value || '').trim();
        entry = {
          id: 'diary_' + Date.now(),
          date: dateStr,
          submittedAt: nowIso,
          createdAt: nowIso,
          updatedAt: nowIso,
          mode: 'photo',
          studentText: memo,
          photoDataUrl: stagedStudentDiaryPhoto.dataUrl,
          status: 'pending',
          teacherCorrectedText: '',
          teacherComment: '',
          teacherAnnotatedDataUrl: '',
          stamp: ''
        };
        stagedStudentDiaryPhoto = null;
      } else {
        const txt = (document.getElementById('diary-text-main')?.value || '').trim();
        if (!txt) {
          showHubToast('⚠️ 日記の本文を入力してください');
          return;
        }
        entry = {
          id: 'diary_' + Date.now(),
          date: dateStr,
          submittedAt: nowIso,
          createdAt: nowIso,
          updatedAt: nowIso,
          mode: 'text',
          studentText: txt,
          photoDataUrl: '',
          status: 'pending',
          teacherCorrectedText: '',
          teacherComment: '',
          teacherAnnotatedDataUrl: '',
          stamp: ''
        };
      }

      const diaries = getDiaries(stId);
      if (isStudentAfterDraftPreview() && stId !== TEST_DEMO_STUDENT_ID && diaries.some(d => d && isSampleEntryId(d.id))) {
        return;
      }
      diaries.unshift(entry);
      saveDiaries(stId, diaries);

      // Tabito v2 Google/Email認証時は手書き写真を非公開R2へ自動退避してFirestore肥大を防止（studentId明示で先生代理提出時の誤UID保存防止）
      if (entry.photoDataUrl && window.TabitoPlatformV2 && (window.TabitoPlatformV2.isRealGoogleOrEmailUser() || window.__TABITO_FORCE_R2_MEDIA__)) {
        const entryId = entry.id;
        upgradeMediaSrcToPrivateR2(entry.photoDataUrl, { studentId: stId, category: 'diaries', lessonDate: dateStr })
          .then((up) => {
            if (up && up.upgraded && up.value) {
              const latest = getDiaries(stId, false);
              const hit = latest.find((x) => x && x.id === entryId);
              if (hit) {
                hit.photoDataUrl = up.value;
                saveDiaries(stId, latest);
                renderHomeworkSection();
              }
            }
          }).catch(() => {});
      }

      // Mark diary homework prompt done if present
      const hwList = getHomeworkList(stId);
      hwList.forEach(h => { if (h.type === 'diary_task') h.completed = true; });
      saveHomeworkList(stId, hwList);

      renderAllHubViews();
      showHubToast('📤 先生に日記を提出しました！');
    },

    openDiaryInWhiteboard(diaryId) {
      if (!isRealTeacher() && !isTeacherModeActive()) return;
      const stId = getTargetStudentId();
      const diaries = getDiaries(stId);
      const d = diaries.find(x => x && String(x.id) === String(diaryId));
      if (!d || !d.photoDataUrl) return;
      const existingInline = inlineDiaryEditState[String(d.id)];
      activeAnnotatingDiaryId = d.id;
      wbDiaryReturnDraft = {
        diaryId: String(d.id),
        comment: (existingInline && typeof existingInline.comment === 'string')
          ? existingInline.comment
          : String(d.teacherComment || ''),
        stamp: (existingInline && existingInline.stamp)
          ? existingInline.stamp
          : (d.stamp || '先生の赤ペン添削済')
      };
      previewRoleOverride = 'teacher';
      renderAllHubViews();
      if (mainWhiteboard && typeof mainWhiteboard.resetAllPagesForStudentSwitch === 'function') {
        mainWhiteboard.resetAllPagesForStudentSwitch();
      }
      mainWhiteboard.tool = 'pen';
      mainWhiteboard.color = '#D64F72';
      mainWhiteboard.penColor = '#D64F72';
      if (typeof this.syncWbToolbarUi === 'function') this.syncWbToolbarUi();
      if (isPrivateR2Key(d.photoDataUrl) && window.TabitoPlatformV2 && typeof window.TabitoPlatformV2.resolveSignedMediaUrls === 'function') {
        window.TabitoPlatformV2.resolveSignedMediaUrls([d.photoDataUrl]).then((map) => {
          const signed = map && map[d.photoDataUrl];
          if (signed) mainWhiteboard.loadImageDataUrl(signed);
        }).catch(() => {});
      } else {
        mainWhiteboard.loadImageDataUrl(d.photoDataUrl);
      }
      document.getElementById('teacher-studio-panel')?.scrollIntoView({ behavior: 'smooth' });
    },

    updateWbDiaryReturnComment(val) {
      const str = String(val || '');
      wbDiaryReturnDraft.comment = str;
      const ta = document.getElementById('wb-diary-return-comment');
      if (ta && ta.value !== str) ta.value = str;
    },

    appendWbDiaryReturnChip(text) {
      const add = String(text || '').trim();
      if (!add) return;
      const cur = String(wbDiaryReturnDraft.comment || '');
      const next = cur ? (cur.replace(/\s+$/, '') + '\n' + add) : add;
      wbDiaryReturnDraft.comment = next;
      const ta = document.getElementById('wb-diary-return-comment');
      if (ta) {
        ta.value = next;
        ta.focus();
      }
    },

    pickWbDiaryReturnStamp(stamp) {
      wbDiaryReturnDraft.stamp = String(stamp || '先生の赤ペン添削済');
      const panel = document.getElementById('lh-wb-redpen-return-panel');
      if (panel) {
        panel.querySelectorAll('.lhr-diary-stamp').forEach(btn => {
          btn.classList.toggle('active', btn.textContent.trim() === wbDiaryReturnDraft.stamp);
        });
      }
    },

    cancelDiaryWhiteboardAnnotation() {
      activeAnnotatingDiaryId = null;
      wbDiaryReturnDraft = { diaryId: '', comment: '', stamp: '先生の赤ペン添削済' };
      previewRoleOverride = null;
      if (mainWhiteboard && typeof mainWhiteboard.resetAllPagesForStudentSwitch === 'function') {
        mainWhiteboard.resetAllPagesForStudentSwitch();
      }
      renderAllHubViews();
    },

    async saveAnnotatedDiaryFromWb() {
      if (!activeAnnotatingDiaryId) return;
      if (!isRealTeacher() && !isTeacherModeActive()) return;
      const stId = getTargetStudentId();
      const diaries = getDiaries(stId);
      const d = diaries.find(x => x && String(x.id) === String(activeAnnotatingDiaryId));
      if (!d) return;
      mainWhiteboard.saveCurrentPageSnapshot();
      const rawRedpen = mainWhiteboard.layeredMode
        ? (await mainWhiteboard.renderCompositePageDataUrl(mainWhiteboard.currentPageIdx))
        : mainWhiteboard.pages[mainWhiteboard.currentPageIdx];
      const taEl = document.getElementById('wb-diary-return-comment');
      const comment = taEl ? String(taEl.value || '').trim() : String(wbDiaryReturnDraft.comment || '').trim();
      const stamp = String(wbDiaryReturnDraft.stamp || d.stamp || '先生の赤ペン添削済').trim() || '先生の赤ペン添削済';
      const nowIso = new Date().toISOString();
      d.teacherAnnotatedDataUrl = rawRedpen;
      d.teacherComment = comment;
      d.status = 'reviewed';
      d.stamp = stamp;
      d.reviewedAt = nowIso;
      d.updatedAt = nowIso;
      const savedDiaryId = d.id;
      const savedDate = d.date || getLocalIsoDate();
      delete inlineDiaryEditState[String(savedDiaryId)];
      activeAnnotatingDiaryId = null;
      wbDiaryReturnDraft = { diaryId: '', comment: '', stamp: '先生の赤ペン添削済' };
      previewRoleOverride = null;
      if (mainWhiteboard && typeof mainWhiteboard.resetAllPagesForStudentSwitch === 'function') {
        mainWhiteboard.resetAllPagesForStudentSwitch();
      }
      saveDiaries(stId, diaries);
      if (rawRedpen && window.TabitoPlatformV2 && (window.TabitoPlatformV2.isRealGoogleOrEmailUser() || window.__TABITO_FORCE_R2_MEDIA__)) {
        upgradeMediaSrcToPrivateR2(rawRedpen, { studentId: stId, category: 'corrections', lessonDate: savedDate })
          .then((up) => {
            if (up && up.upgraded && up.value) {
              const latest = getDiaries(stId, false);
              const hit = latest.find((x) => x && x.id === savedDiaryId);
              if (hit) {
                hit.teacherAnnotatedDataUrl = up.value;
                saveDiaries(stId, latest);
                renderHomeworkSection();
              }
            }
          }).catch(() => {});
      }
      renderAllHubViews();
      showHubToast('赤ペン添削画像とコメントを生徒の日記帳へ返却しました');
    },

    deleteHomeworkItem(hwId, skipConfirm) {
      if (!isRealTeacher() && !isTeacherModeActive()) return { ok: false };
      const stId = getTargetStudentId();
      const hwList = getHomeworkList(stId);
      const target = hwList.find(h => h && String(h.id) === String(hwId));
      if (!target) return { ok: false };
      if (!skipConfirm && typeof window.confirm === 'function') {
        const label = stripLeadingDecorEmoji(target.title || 'この宿題');
        if (!window.confirm(`宿題「${label}」を削除しますか？`)) return { ok: false };
      }
      const nextList = hwList.filter(h => !(h && String(h.id) === String(hwId)));
      saveHomeworkList(stId, nextList);
      renderAllHubViews();
      showHubToast('宿題を削除しました');
      return { ok: true };
    },

    deleteDiaryEntry(diaryId, skipConfirm) {
      const stId = getTargetStudentId();
      const diaries = getDiaries(stId);
      const target = diaries.find(d => d && String(d.id) === String(diaryId));
      if (!target) return { ok: false };
      const isTeacher = isRealTeacher() || isTeacherModeActive();
      if (!isTeacher && target.status === 'reviewed') {
        showHubToast('⚠️ 添削済みの日記は削除できません', 'error');
        return { ok: false };
      }
      if (!skipConfirm && typeof window.confirm === 'function') {
        if (!window.confirm('この日記を削除しますか？')) return { ok: false };
      }
      delete inlineDiaryEditState[String(diaryId)];
      const nextDiaries = diaries.filter(d => !(d && String(d.id) === String(diaryId)));
      saveDiaries(stId, nextDiaries);
      renderAllHubViews();
      showHubToast('日記を削除しました');
      return { ok: true };
    },

    openInlineDiaryEditor(diaryId) {
      if (!isRealTeacher() && !isTeacherModeActive()) return;
      const sid = getTargetStudentId();
      const diaries = getDiaries(sid);
      const d = diaries.find(x => x && String(x.id) === String(diaryId));
      if (!d) return;
      const did = String(d.id);
      const isPhoto = !!d.photoDataUrl;
      inlineDiaryEditState[did] = {
        correctedText: d.teacherCorrectedText
          ? String(d.teacherCorrectedText)
          : (isPhoto ? '' : String(d.studentText || '')),
        comment: String(d.teacherComment || ''),
        stamp: d.stamp
          ? stripLeadingDecorEmoji(d.stamp)
          : (isPhoto ? '先生の赤ペン添削済' : 'たいへんよくできました')
      };
      renderHomeworkSection();
      setTimeout(() => {
        const focusEl = document.getElementById(isPhoto ? ('lhr-diary-comm-' + did) : ('lhr-diary-corr-' + did));
        if (focusEl) focusEl.focus();
      }, 25);
    },

    cancelInlineDiaryEditor(diaryId) {
      const did = String(diaryId || '');
      if (!did) return;
      delete inlineDiaryEditState[did];
      renderHomeworkSection();
    },

    updateInlineDiaryField(diaryId, field, value) {
      const did = String(diaryId || '');
      if (!inlineDiaryEditState[did]) return;
      const str = String(value || '');
      inlineDiaryEditState[did][field] = str;
      const domId = field === 'correctedText' ? ('lhr-diary-corr-' + did) : (field === 'comment' ? ('lhr-diary-comm-' + did) : '');
      const domEl = domId ? document.getElementById(domId) : null;
      if (domEl && domEl.value !== str) domEl.value = str;
      if (field === 'correctedText') {
        const diffEl = document.getElementById('lhr-diary-diff-live-' + did);
        if (diffEl) {
          const stId = getTargetStudentId();
          const d = getDiaries(stId).find(x => x && String(x.id) === did);
          if (d) {
            diffEl.innerHTML = buildDiaryRedPenDiffHtml(d.studentText || '', inlineDiaryEditState[did].correctedText || '');
          }
        }
      }
    },

    copyStudentTextToCorrection(diaryId) {
      const did = String(diaryId || '');
      if (!inlineDiaryEditState[did]) return;
      const stId = getTargetStudentId();
      const d = getDiaries(stId).find(x => x && String(x.id) === did);
      if (!d) return;
      const orig = String(d.studentText || '');
      inlineDiaryEditState[did].correctedText = orig;
      const ta = document.getElementById('lhr-diary-corr-' + did);
      if (ta) {
        ta.value = orig;
        ta.focus();
      }
      const diffEl = document.getElementById('lhr-diary-diff-live-' + did);
      if (diffEl) {
        diffEl.innerHTML = buildDiaryRedPenDiffHtml(orig, orig);
      }
    },

    appendInlineDiaryChip(diaryId, text) {
      const did = String(diaryId || '');
      if (!inlineDiaryEditState[did]) return;
      const add = String(text || '').trim();
      if (!add) return;
      const cur = String(inlineDiaryEditState[did].comment || '');
      const next = cur ? (cur.replace(/\s+$/, '') + '\n' + add) : add;
      inlineDiaryEditState[did].comment = next;
      const ta = document.getElementById('lhr-diary-comm-' + did);
      if (ta) {
        ta.value = next;
        ta.focus();
      }
    },

    pickInlineDiaryStamp(diaryId, stamp) {
      const did = String(diaryId || '');
      if (!inlineDiaryEditState[did]) return;
      inlineDiaryEditState[did].stamp = String(stamp || '');
      const card = document.querySelector(`.lhr-diary-entry[data-diary-id="${did.replace(/"/g, '\\"')}"]`);
      if (card) {
        card.querySelectorAll('.lhr-diary-stamp').forEach(btn => {
          btn.classList.toggle('active', btn.textContent.trim() === inlineDiaryEditState[did].stamp);
        });
      }
    },

    handleInlineDiaryKeydown(diaryId, ev) {
      if (ev && (ev.metaKey || ev.ctrlKey) && ev.key === 'Enter') {
        ev.preventDefault();
        this.saveInlineDiaryReply(diaryId);
      }
    },

    saveInlineDiaryReply(diaryId) {
      if (!isRealTeacher() && !isTeacherModeActive()) return;
      const did = String(diaryId || '');
      const draft = inlineDiaryEditState[did];
      if (!draft) return;
      const stId = getTargetStudentId();
      const diaries = getDiaries(stId);
      const d = diaries.find(x => x && String(x.id) === did);
      if (!d) return;
      const corrEl = document.getElementById('lhr-diary-corr-' + did);
      const commEl = document.getElementById('lhr-diary-comm-' + did);
      const correctedText = corrEl ? String(corrEl.value || '').trim() : String(draft.correctedText || '').trim();
      const comment = commEl ? String(commEl.value || '').trim() : String(draft.comment || '').trim();
      const isPhoto = !!d.photoDataUrl;
      const stamp = String(draft.stamp || '').trim() || (isPhoto ? '先生の赤ペン添削済' : 'たいへんよくできました');
      const nowIso = new Date().toISOString();
      d.teacherCorrectedText = correctedText;
      d.teacherComment = comment;
      d.status = 'reviewed';
      d.stamp = stamp;
      d.reviewedAt = nowIso;
      d.updatedAt = nowIso;
      delete inlineDiaryEditState[did];
      saveDiaries(stId, diaries);
      renderAllHubViews();
      showHubToast('添削とコメントを生徒の日記帳へ返却しました');
    },

    quickReplyDiary(diaryId) {
      this.openInlineDiaryEditor(diaryId);
    },

    // ---- v2 Unified Review Controls & Teacher Panel Bridge ----
    toggleReviewFurigana(show) {
      reviewShowFurigana = !!show;
      renderLessonReviewSection();
    },

    setReviewNoteLang(mode) {
      reviewNoteLang = (mode === 'native' || mode === 'ja') ? mode : 'both';
      renderLessonReviewSection();
    },

    jumpToReviewSection(elemId) {
      const el = document.getElementById(elemId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },

    parseTeacherPayload(rawText) {
      return parseTeacherPayload(rawText);
    },

    publishReviewFromTeacherPanel(studentId, opts) {
      const sid = String(studentId || '').trim();
      if (!sid || sid === 'guest') return { ok: false, reason: 'invalid_student' };
      const o = opts || {};
      const parsed = parseTeacherPayload(o.rawData || '');
      if (parsed.parseError) {
        return { ok: false, parseError: parsed.parseError };
      }
      const dateVal = String(o.date || getLocalYmd(new Date())).trim();
      const titleVal = normalizeDisplayTitle(o.title || parsed.title || '');
      const teacherComment = String(o.teacherComment || parsed.teacherComment || '').trim();
      if (!parsed.vocab.length && !parsed.grammar.length && !teacherComment) {
        return { ok: false, reason: 'empty_payload' };
      }
      const nowTs = Date.now();
      const storedOnly = getStoredReviewsOnly(sid, false);
      let updatedExisting = false;
      let targetRevId = 'rev_' + nowTs;
      let nextRevs = storedOnly.slice();
      const replaceId = String(o.replaceReviewId || '').trim();
      if (replaceId) {
        const idx = nextRevs.findIndex(r => r && r.id === replaceId);
        if (idx >= 0) {
          const prev = nextRevs[idx];
          targetRevId = prev.id;
          const updatedItem = {
            ...prev,
            date: dateVal,
            title: titleVal,
            entryKind: 'review',
            teacherComment: teacherComment,
            tags: parsed.vocab.slice(0, 4).map(v => v.word),
            vocab: parsed.vocab,
            grammar: parsed.grammar,
            boards: Array.isArray(prev.boards) ? prev.boards : [],
            updatedAt: nowTs
          };
          delete updatedItem._isStaticMigrated;
          nextRevs[idx] = updatedItem;
          updatedExisting = true;
        }
      }
      if (!updatedExisting) {
        nextRevs.unshift({
          id: targetRevId,
          date: dateVal,
          title: titleVal,
          entryKind: 'review',
          teacherComment: teacherComment,
          tags: parsed.vocab.slice(0, 4).map(v => v.word),
          vocab: parsed.vocab,
          grammar: parsed.grammar,
          boards: [],
          updatedAt: nowTs
        });
      }
      const reviewCloudPromise = saveReviews(sid, nextRevs);

      let addedCount = 0;
      const addedCardIds = [];
      let cardsCloudPromise = Promise.resolve(true);
      if (o.autoSaveCards !== false && parsed.vocab.length > 0) {
        _batchDeferCardCloudSync = true;
        try {
          parsed.vocab.forEach(v => {
            const r = addWordToStudentClassMylist(sid, v, dateVal);
            if (r && r.cardId) addedCardIds.push(r.cardId);
            addedCount++;
          });
        } finally {
          _batchDeferCardCloudSync = false;
        }
        if (window.UserProgress && typeof window.UserProgress.syncToCloud === 'function') {
          cardsCloudPromise = Promise.resolve(window.UserProgress.syncToCloud(sid, { forceDeltaCardIds: addedCardIds })).then(r => r === true).catch(() => false);
        }
        if (window.UserProgress && typeof window.UserProgress.broadcastMylistChange === 'function') {
          try { window.UserProgress.broadcastMylistChange(sid, false); } catch (e) {}
        }
      }
      if (parsed.vocab.length > 0 && window.SmartDictionary && typeof window.SmartDictionary.harvestLessonVocabulary === 'function') {
        window.SmartDictionary.harvestLessonVocabulary(parsed.vocab, { source: 'teacher_panel_review' });
      }
      const cloudPromise = Promise.all([reviewCloudPromise, cardsCloudPromise]).then(([revRes, cardOk]) => {
        const revOk = !!(revRes && revRes.ok !== false);
        return {
          ok: revOk && (cardOk !== false),
          reviewOk: revOk,
          cardsOk: cardOk !== false,
          reason: !revOk ? ((revRes && revRes.reason) || 'sync_failed') : (cardOk === false ? 'cards_sync_failed' : '')
        };
      });
      return {
        ok: true,
        id: targetRevId,
        vocabCount: addedCount,
        addedWords: parsed.vocab.map(v => v && v.word).filter(Boolean),
        grammarCount: parsed.grammar.length,
        updatedExisting,
        cloudPromise
      };
    },

    getStoredReviewsForStudent(studentId) {
      const sid = String(studentId || getTargetStudentId() || '').trim();
      if (!sid) return [];
      ensureMigratedReviewsLoaded(sid);
      return getStoredReviewsOnly(sid, false).filter(hasReviewNoteContent);
    },

    // ---- Teacher Inline Pen Quick Menu & 2-Column Edit Modal API (FIX-256) ----
    toggleQuickMenu(kind, targetId, ev) {
      if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
      if (!isRealTeacher()) return;
      const same = quickMenuState.open && quickMenuState.kind === kind && String(quickMenuState.targetId) === String(targetId);
      quickMenuState = same
        ? { open: false, kind: '', targetId: '', confirmDelete: false }
        : { open: true, kind, targetId: String(targetId), confirmDelete: false };
      if (kind === 'board') renderBoardAlbumSection();
      else renderLessonReviewSection();
      if (quickMenuState.open) {
        setTimeout(() => {
          const inp = document.getElementById('lhr-qm-title-input');
          if (inp) inp.focus();
        }, 20);
      }
    },

    closeQuickMenu() {
      if (!quickMenuState.open) return;
      const prevKind = quickMenuState.kind;
      quickMenuState = { open: false, kind: '', targetId: '', confirmDelete: false };
      if (prevKind === 'board') renderBoardAlbumSection();
      else renderLessonReviewSection();
    },

    clearQuickTitleInput() {
      const inp = document.getElementById('lhr-qm-title-input');
      if (inp) {
        inp.value = '';
        inp.focus();
      }
      const btn = document.getElementById('lhr-qm-clear-btn');
      if (btn) btn.style.display = 'none';
    },

    saveQuickTitle() {
      if (!isRealTeacher() || !quickMenuState.open) return;
      const inp = document.getElementById('lhr-qm-title-input');
      const nextTitle = normalizeDisplayTitle(inp ? inp.value : '');
      const sid = getTargetStudentId();
      const { kind, targetId } = quickMenuState;
      const allExisting = getStoredReviewsOnly(sid, false);
      const nowTs = Date.now();
      let changed = false;

      if (kind === 'review') {
        const idx = allExisting.findIndex(r => r && String(r.id) === String(targetId));
        if (idx >= 0) {
          const updated = {
            ...allExisting[idx],
            title: nextTitle,
            entryKind: 'review',
            updatedAt: nowTs
          };
          delete updated._isStaticMigrated;
          allExisting[idx] = updated;
          changed = true;
        }
      } else if (kind === 'board') {
        allExisting.forEach((r, idx) => {
          if (!r || String(r.date || '').trim() !== String(targetId)) return;
          if (!Array.isArray(r.boards) || r.boards.length === 0) return;
          const updated = { ...r, updatedAt: nowTs };
          delete updated._isStaticMigrated;
          if (isBoardOnlyEntry(r)) {
            updated.title = nextTitle;
            updated.boardTitle = nextTitle;
            updated.entryKind = 'board';
          } else {
            // Hybrid legacy entry: store independent boardTitle without altering Review title
            updated.boardTitle = nextTitle;
          }
          allExisting[idx] = updated;
          changed = true;
        });
      }

      quickMenuState = { open: false, kind: '', targetId: '', confirmDelete: false };
      if (changed) {
        const cloudPromise = saveReviews(sid, allExisting);
        cloudPromise.then(cr => {
          if (!(cr && cr.ok)) {
            showHubToast('⚠️ クラウド同期に失敗しました（後ほど再試行されます）', 'error');
          }
        });
        renderAllHubViews();
        showHubToast(nextTitle ? `タイトルを「${nextTitle}」に保存しました` : 'タイトルを空欄にしました');
      } else {
        renderAllHubViews();
      }
    },

    requestQuickMenuDelete(ev) {
      if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
      if (!isRealTeacher() || !quickMenuState.open) return;
      quickMenuState.confirmDelete = true;
      if (quickMenuState.kind === 'board') renderBoardAlbumSection();
      else renderLessonReviewSection();
    },

    cancelQuickMenuDelete(ev) {
      if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
      if (!quickMenuState.open) return;
      quickMenuState.confirmDelete = false;
      if (quickMenuState.kind === 'board') renderBoardAlbumSection();
      else renderLessonReviewSection();
    },

    confirmQuickMenuDelete(ev) {
      if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
      if (!isRealTeacher() || !quickMenuState.open) return;
      const { kind, targetId } = quickMenuState;
      quickMenuState = { open: false, kind: '', targetId: '', confirmDelete: false };
      const res = kind === 'board'
        ? window.LessonHub.deleteBoardDay(targetId)
        : window.LessonHub.deleteReview(targetId);
      if (res && res.ok) {
        showHubToast(kind === 'board' ? '板書を削除しました' : '復習ノートを削除しました');
        res.cloudPromise.then(cr => {
          if (!(cr && cr.ok)) {
            showHubToast('⚠️ クラウド削除同期に失敗しました（後ほど再試行されます）', 'error');
          }
        });
      }
    },

    openInlineEditModal(kind, targetId, ev) {
      if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
      if (!isRealTeacher()) return;
      const sid = getTargetStudentId();
      quickMenuState = { open: false, kind: '', targetId: '', confirmDelete: false };

      if (kind === 'review') {
        const rev = getStoredReviewsOnly(sid, false).find(r => r && String(r.id) === String(targetId));
        if (!rev) return;
        const cleanTitle = normalizeDisplayTitle(rev.title);
        const draftObj = {
          id: rev.id,
          date: String(rev.date || getLocalIsoDate()).trim(),
          title: cleanTitle,
          teacherComment: String(rev.teacherComment || '').trim(),
          vocab: (Array.isArray(rev.vocab) ? rev.vocab : []).map(v => ({ ...v })),
          grammar: (Array.isArray(rev.grammar) ? rev.grammar : []).map(g => ({ ...g })),
          boards: [],
          jsonText: serializeReviewToEditableJson({ ...rev, title: cleanTitle }),
          jsonDirty: false
        };
        editModalState = {
          open: true,
          kind: 'review',
          targetId: String(rev.id),
          tab: 'basic',
          confirmDelete: false,
          draft: draftObj,
          jsonError: ''
        };
        renderLessonReviewSection();
        renderEditModalOverlay();
      } else if (kind === 'board') {
        const days = collectStudentBoardDays(sid);
        const day = days.find(d => d && String(d.date) === String(targetId));
        if (!day) return;
        editModalState = {
          open: true,
          kind: 'board',
          targetId: String(day.date),
          tab: 'basic',
          confirmDelete: false,
          draft: {
            date: String(day.date || getLocalIsoDate()).trim(),
            title: normalizeDisplayTitle(day.title),
            teacherComment: '',
            vocab: [],
            grammar: [],
            boards: day.slides.map(sl => sl.img),
            originalBoards: day.slides.map(sl => sl.img),
            jsonText: '',
            jsonDirty: false
          },
          jsonError: ''
        };
        renderBoardAlbumSection();
        renderEditModalOverlay();
      }
    },

    closeInlineEditModal() {
      editModalState = { open: false, kind: '', targetId: '', tab: 'basic', confirmDelete: false, draft: null, jsonError: '' };
      renderEditModalOverlay();
    },

    switchEditModalTab(tab) {
      if (!editModalState.open || !editModalState.draft) return;
      syncEditModalBasicInputs();
      if (tab === 'json' && editModalState.kind === 'review' && !editModalState.draft.jsonDirty) {
        editModalState.draft.jsonText = serializeReviewToEditableJson({
          title: editModalState.draft.title,
          teacherComment: editModalState.draft.teacherComment,
          vocab: editModalState.draft.vocab,
          grammar: editModalState.draft.grammar
        });
      }
      editModalState.tab = tab;
      editModalState.jsonError = '';
      renderEditModalOverlay();
    },

    clearEditModalTitle() {
      if (!editModalState.open || !editModalState.draft) return;
      editModalState.draft.title = '';
      const inp = document.getElementById('lhr-ed-title');
      if (inp) {
        inp.value = '';
        inp.focus();
      }
    },

    updateEditModalField(key, val) {
      if (!editModalState.open || !editModalState.draft) return;
      const str = String(val || '');
      editModalState.draft[key] = str;
      const domId = key === 'title' ? 'lhr-ed-title' : (key === 'date' ? 'lhr-ed-date' : (key === 'teacherComment' ? 'lhr-ed-comment' : ''));
      const domEl = domId ? document.getElementById(domId) : null;
      if (domEl && domEl.value !== str) domEl.value = str;
    },

    updateEditModalVocab(idx, key, val) {
      if (!editModalState.open || !editModalState.draft || !editModalState.draft.vocab[idx]) return;
      editModalState.draft.vocab[idx][key] = String(val || '');
      editModalState.draft.jsonDirty = false;
    },

    addEditModalVocab() {
      if (!editModalState.open || !editModalState.draft) return;
      syncEditModalBasicInputs();
      editModalState.draft.vocab.push({ word: '', reading: '', native: '', en: '', examples: [], noteJa: '', noteNative: '', compare: [], related: [] });
      editModalState.draft.jsonDirty = false;
      renderEditModalOverlay();
    },

    removeEditModalVocab(idx) {
      if (!editModalState.open || !editModalState.draft) return;
      syncEditModalBasicInputs();
      editModalState.draft.vocab.splice(idx, 1);
      editModalState.draft.jsonDirty = false;
      renderEditModalOverlay();
    },

    updateEditModalGrammar(idx, key, val) {
      if (!editModalState.open || !editModalState.draft || !editModalState.draft.grammar[idx]) return;
      editModalState.draft.grammar[idx][key] = String(val || '');
      editModalState.draft.jsonDirty = false;
    },

    addEditModalGrammar() {
      if (!editModalState.open || !editModalState.draft) return;
      syncEditModalBasicInputs();
      editModalState.draft.grammar.push({ wrong: '', correct: '', whyJa: '', whySub: '' });
      editModalState.draft.jsonDirty = false;
      renderEditModalOverlay();
    },

    removeEditModalGrammar(idx) {
      if (!editModalState.open || !editModalState.draft) return;
      syncEditModalBasicInputs();
      editModalState.draft.grammar.splice(idx, 1);
      editModalState.draft.jsonDirty = false;
      renderEditModalOverlay();
    },

    removeEditModalBoard(idx) {
      if (!editModalState.open || !editModalState.draft) return;
      syncEditModalBasicInputs();
      editModalState.draft.boards.splice(idx, 1);
      renderEditModalOverlay();
    },

    updateEditModalJson(val) {
      if (!editModalState.open || !editModalState.draft) return;
      editModalState.draft.jsonText = String(val || '');
      editModalState.draft.jsonDirty = true;
      editModalState.jsonError = '';
    },

    requestEditModalDelete() {
      if (!isRealTeacher() || !editModalState.open) return;
      syncEditModalBasicInputs();
      editModalState.confirmDelete = true;
      renderEditModalOverlay();
    },

    cancelEditModalDelete() {
      if (!editModalState.open) return;
      editModalState.confirmDelete = false;
      renderEditModalOverlay();
    },

    confirmEditModalDelete() {
      if (!isRealTeacher() || !editModalState.open) return;
      const { kind, targetId } = editModalState;
      editModalState = { open: false, kind: '', targetId: '', tab: 'basic', confirmDelete: false, draft: null, jsonError: '' };
      renderEditModalOverlay();
      const res = kind === 'board'
        ? window.LessonHub.deleteBoardDay(targetId)
        : window.LessonHub.deleteReview(targetId);
      if (res && res.ok) {
        showHubToast(kind === 'board' ? '板書を削除しました' : '復習ノートを削除しました');
        res.cloudPromise.then(cr => {
          if (!(cr && cr.ok)) {
            showHubToast('⚠️ クラウド削除同期に失敗しました（後ほど再試行されます）', 'error');
          }
        });
      }
    },

    saveInlineEditModal() {
      if (!isRealTeacher() || !editModalState.open || !editModalState.draft) return;
      syncEditModalBasicInputs();
      const sid = getTargetStudentId();
      const d = editModalState.draft;
      const nowTs = Date.now();

      if (editModalState.kind === 'review') {
        let nextVocab = (d.vocab || []).map(v => ({
          ...v,
          word: String(v.word || '').trim(),
          reading: String(v.reading || v.word || '').trim(),
          native: String(v.native || '').trim(),
          en: String(v.en || '').trim()
        })).filter(v => v.word);
        let nextGrammar = (d.grammar || []).map(g => ({
          ...g,
          wrong: String(g.wrong || '').trim(),
          correct: String(g.correct || '').trim()
        })).filter(g => g.wrong || g.correct);
        let nextTitle = normalizeDisplayTitle(d.title);
        let nextComment = String(d.teacherComment || '').trim();
        const nextDate = String(d.date || getLocalIsoDate()).trim();

        if (d.jsonDirty && String(d.jsonText || '').trim()) {
          const parsed = parseTeacherPayload(d.jsonText);
          if (parsed && parsed.parseError) {
            editModalState.tab = 'json';
            editModalState.jsonError = parsed.parseError;
            renderEditModalOverlay();
            return;
          }
          nextVocab = parsed.vocab || [];
          nextGrammar = parsed.grammar || [];
          // Preserve Basic tab title/comment when pasted JSON omits them or leaves them empty (FIX-272)
          const parsedCleanTitle = normalizeDisplayTitle(parsed.title);
          if (parsedCleanTitle) nextTitle = parsedCleanTitle;
          const parsedCleanComment = String(parsed.teacherComment || '').trim();
          if (parsedCleanComment) nextComment = parsedCleanComment;
        }

        const allExisting = getStoredReviewsOnly(sid, false);
        const idx = allExisting.findIndex(r => r && String(r.id) === String(editModalState.targetId));
        if (idx >= 0) {
          const prev = allExisting[idx];
          const updated = {
            ...prev,
            date: nextDate,
            title: nextTitle,
            entryKind: 'review',
            teacherComment: nextComment,
            tags: nextVocab.slice(0, 4).map(v => v.word),
            vocab: nextVocab,
            grammar: nextGrammar,
            boards: Array.isArray(prev.boards) ? prev.boards : [],
            updatedAt: nowTs
          };
          delete updated._isStaticMigrated;
          allExisting[idx] = updated;
          const cloudPromise = saveReviews(sid, allExisting);
          // Sync added/edited vocab into student's Class My List & Flashcards (FIX-272)
          if (nextVocab.length > 0 && isAutoAddClassMylistEnabled(sid)) {
            const addedCardIds = [];
            _batchDeferCardCloudSync = true;
            try {
              nextVocab.forEach(v => {
                const resC = addWordToStudentClassMylist(sid, v, nextDate);
                if (resC && resC.cardId) addedCardIds.push(resC.cardId);
              });
            } finally {
              _batchDeferCardCloudSync = false;
            }
            if (window.UserProgress && typeof window.UserProgress.syncToCloud === 'function') {
              window.UserProgress.syncToCloud(sid, { forceDeltaCardIds: addedCardIds });
            }
            if (window.UserProgress && typeof window.UserProgress.broadcastMylistChange === 'function') {
              try { window.UserProgress.broadcastMylistChange(sid, false); } catch (e) {}
            }
          }
          if (nextVocab.length > 0 && window.SmartDictionary && typeof window.SmartDictionary.harvestLessonVocabulary === 'function') {
            window.SmartDictionary.harvestLessonVocabulary(nextVocab, { source: 'teacher_inline_edit' });
          }
          cloudPromise.then(cr => {
            if (!(cr && cr.ok)) {
              showHubToast('⚠️ クラウド同期に失敗しました（後ほど再試行されます）', 'error');
            }
          });
        }
        selectedReviewId = String(editModalState.targetId);
        calendarSelectedDate = nextDate;
        editModalState = { open: false, kind: '', targetId: '', tab: 'basic', confirmDelete: false, draft: null, jsonError: '' };
        renderEditModalOverlay();
        renderAllHubViews();
        showHubToast('復習ノートを保存しました');
      } else if (editModalState.kind === 'board') {
        const origDate = String(editModalState.targetId);
        const nextDate = String(d.date || origDate || getLocalIsoDate()).trim();
        const nextTitle = normalizeDisplayTitle(d.title);
        const keptBoards = Array.isArray(d.boards) ? d.boards.filter(Boolean) : [];
        const keptSet = new Set(keptBoards);
        const removedR2Keys = (Array.isArray(d.originalBoards) ? d.originalBoards : [])
          .filter(img => !keptSet.has(img) && isPrivateR2Key(img));

        if (keptBoards.length === 0) {
          editModalState = { open: false, kind: '', targetId: '', tab: 'basic', confirmDelete: false, draft: null, jsonError: '' };
          renderEditModalOverlay();
          const res = window.LessonHub.deleteBoardDay(origDate);
          if (res && res.ok) showHubToast('板書を削除しました');
          return;
        }

        const allExisting = getStoredReviewsOnly(sid, false);
        const delSet = getDeletedReviewIdSet(sid);
        const nextList = [];
        let placedBoardEntry = false;

        allExisting.forEach(r => {
          if (!r) return;
          const matchesDay = String(r.date || '').trim() === origDate && Array.isArray(r.boards) && r.boards.length > 0;
          if (!matchesDay) {
            nextList.push(r);
            return;
          }
          if (isBoardOnlyEntry(r)) {
            if (!placedBoardEntry) {
              const updated = {
                ...r,
                date: nextDate,
                title: nextTitle,
                boardTitle: nextTitle,
                entryKind: 'board',
                boards: keptBoards,
                updatedAt: nowTs
              };
              delete updated._isStaticMigrated;
              nextList.push(updated);
              placedBoardEntry = true;
            } else {
              delSet.add(String(r.id));
            }
          } else {
            // Hybrid legacy record: preserve Review note untouched, move edited boards to clean board-only entry
            const keptRev = { ...r, boards: [], updatedAt: nowTs };
            delete keptRev.boardTitle;
            delete keptRev._isStaticMigrated;
            nextList.push(keptRev);
          }
        });

        if (!placedBoardEntry) {
          nextList.unshift({
            id: 'rev_wb_' + nowTs,
            date: nextDate,
            title: nextTitle,
            boardTitle: nextTitle,
            entryKind: 'board',
            tags: ['板書ノート'],
            vocab: [],
            grammar: [],
            boards: keptBoards,
            updatedAt: nowTs
          });
        }

        try {
          localStorage.setItem(STORAGE_DELETED_REVIEWS_PREFIX + sid, JSON.stringify(Array.from(delSet)));
        } catch (e) {}
        const cloudPromise = saveReviews(sid, nextList);
        if (removedR2Keys.length > 0) cleanupDeletedPrivateMediaKeys(removedR2Keys);
        cloudPromise.then(cr => {
          if (!(cr && cr.ok)) {
            showHubToast('⚠️ クラウド同期に失敗しました（後ほど再試行されます）', 'error');
          }
        });
        wbSelectedDate = nextDate;
        wbSlideIdx = 0;
        editModalState = { open: false, kind: '', targetId: '', tab: 'basic', confirmDelete: false, draft: null, jsonError: '' };
        renderEditModalOverlay();
        renderAllHubViews();
        showHubToast('板書を保存しました');
      }
    },

    deleteBoardDay(boardDate, optStudentId) {
      const sid = String(optStudentId || getTargetStudentId() || '').trim();
      const targetDate = String(boardDate || '').trim();
      if (!sid || !targetDate) return { ok: false, cloudPromise: Promise.resolve({ ok: false }) };
      const allExisting = getStoredReviewsOnly(sid, false);
      const delSet = getDeletedReviewIdSet(sid);
      const r2KeysToDelete = [];
      const remaining = [];
      let changed = false;

      allExisting.forEach(r => {
        if (!r) return;
        const hasBoardsOnDay = String(r.date || '').trim() === targetDate && Array.isArray(r.boards) && r.boards.length > 0;
        if (!hasBoardsOnDay) {
          remaining.push(r);
          return;
        }
        changed = true;
        r.boards.forEach(img => { if (isPrivateR2Key(img)) r2KeysToDelete.push(img); });
        if (isBoardOnlyEntry(r)) {
          if (r.id) delSet.add(String(r.id));
        } else {
          // Legacy hybrid record: keep the Review Note completely intact, only clear boards!
          const keptRev = { ...r, boards: [], updatedAt: Date.now() };
          delete keptRev.boardTitle;
          delete keptRev._isStaticMigrated;
          remaining.push(keptRev);
        }
      });

      if (!changed) return { ok: false, cloudPromise: Promise.resolve({ ok: false }) };
      try {
        localStorage.setItem(STORAGE_DELETED_REVIEWS_PREFIX + sid, JSON.stringify(Array.from(delSet)));
      } catch (e) {}
      const cloudPromise = saveReviews(sid, remaining);
      if (r2KeysToDelete.length > 0) cleanupDeletedPrivateMediaKeys(r2KeysToDelete);
      if (wbSelectedDate === targetDate) {
        wbSelectedDate = '';
        wbSlideIdx = 0;
      }
      renderAllHubViews();
      return { ok: true, cloudPromise, deletedR2Keys: r2KeysToDelete };
    },

    ensureMigratedReviewsLoaded(studentId, opts) {
      return ensureMigratedReviewsLoaded(studentId, opts);
    },

    hasMigratedReviewsForStudent(studentId) {
      return hasMigratedReviewsForStudent(studentId);
    },

    exportReviewAsJson(studentId, revId) {
      const sid = String(studentId || getTargetStudentId() || '').trim();
      const rid = String(revId || '').trim();
      if (!sid || !rid) return '';
      const rev = getStoredReviewsOnly(sid, false).find(r => r && String(r.id) === rid);
      return rev ? serializeReviewToEditableJson(rev) : '';
    },

    openEditReviewInPortal(revId) {
      if (!isRealTeacher()) return;
      const sid = getTargetStudentId();
      const qs = new URLSearchParams();
      qs.set('tab', 'teacher_students');
      if (sid) qs.set('edit_student', sid);
      if (revId) qs.set('edit_review', String(revId));
      window.location.href = 'app.html?' + qs.toString();
    },

    deleteReview(revId, optStudentId) {
      const sid = String(optStudentId || getTargetStudentId() || '').trim();
      const rid = String(revId || '').trim();
      if (!sid || !rid) return { ok: false, cloudPromise: Promise.resolve({ ok: false }) };
      const allExisting = getStoredReviewsOnly(sid, false);
      const targetRev = allExisting.find(r => r && String(r.id) === rid);
      const targetBoards = (targetRev && Array.isArray(targetRev.boards)) ? targetRev.boards.filter(Boolean) : [];
      const preserveLegacyBoards = !!(targetRev && hasReviewNoteContent(targetRev) && targetBoards.length > 0);
      const r2KeysToDelete = preserveLegacyBoards ? [] : targetBoards.filter(isPrivateR2Key);
      const delSet = getDeletedReviewIdSet(sid);
      delSet.add(rid);
      try {
        localStorage.setItem(STORAGE_DELETED_REVIEWS_PREFIX + sid, JSON.stringify(Array.from(delSet)));
      } catch (e) {}
      const remaining = allExisting.filter(r => r && String(r.id) !== rid);
      if (preserveLegacyBoards) {
        const preservedBoardTitle = normalizeDisplayTitle(typeof targetRev.boardTitle === 'string' ? targetRev.boardTitle : '');
        remaining.unshift({
          id: 'rev_wb_' + Date.now(),
          date: targetRev.date || getLocalIsoDate(),
          title: preservedBoardTitle,
          boardTitle: preservedBoardTitle,
          entryKind: 'board',
          tags: ['板書ノート'],
          vocab: [],
          grammar: [],
          boards: targetBoards,
          updatedAt: Date.now()
        });
      }
      const cloudPromise = saveReviews(sid, remaining);
      if (r2KeysToDelete.length > 0) {
        cleanupDeletedPrivateMediaKeys(r2KeysToDelete);
      }
      if (selectedReviewId === rid) selectedReviewId = null;
      renderAllHubViews();
      return { ok: true, cloudPromise, deletedR2Keys: r2KeysToDelete };
    },

    upgradeMediaToPrivateR2(src, opts) {
      return upgradeMediaSrcToPrivateR2(src, opts);
    },

    hydratePrivateMedia(el) {
      return hydrateRenderedPrivateMedia(el || document);
    },

    promptDeleteReview(revId) {
      if (!isRealTeacher()) return;
      if (!confirm('この授業復習ノートを削除しますか？（生徒の画面からも消えます）')) return;
      const res = window.LessonHub.deleteReview(revId);
      if (res && res.ok) {
        res.cloudPromise.then(cr => {
          if (!(cr && cr.ok)) {
            showHubToast('⚠️ クラウド削除同期に失敗しました（後ほど再試行されます）', 'error');
          }
        });
      }
    },

    retryCloudSync(studentId) {
      const sid = String(studentId || getTargetStudentId() || '').trim();
      if (!sid) return Promise.resolve({ ok: false });
      let localDeltaIds = [];
      try {
        const localCc = JSON.parse(localStorage.getItem(`haku_custom_cards_${sid}`) || '[]');
        if (Array.isArray(localCc)) {
          localDeltaIds = localCc
            .filter(c => c && c.id && (!c.studentId || String(c.studentId) === sid))
            .map(c => String(c.id));
        }
      } catch (e) {}
      return Promise.all([
        pushLessonHubCloud(sid),
        (window.UserProgress && typeof window.UserProgress.syncToCloud === 'function')
          ? Promise.resolve(window.UserProgress.syncToCloud(sid, { forceDeltaCardIds: localDeltaIds })).then(r => r === true).catch(() => false)
          : Promise.resolve(true)
      ]).then(([revRes, cardOk]) => {
        const cardsErrorJa = (!cardOk && window.UserProgress && typeof window.UserProgress.getLastCloudSyncErrorJa === 'function')
          ? window.UserProgress.getLastCloudSyncErrorJa(sid)
          : '';
        return {
          ok: !!(revRes && revRes.ok !== false) && cardOk === true,
          reviewOk: !!(revRes && revRes.ok !== false),
          cardsOk: cardOk === true,
          reason: (revRes && revRes.reason) || (!cardOk ? 'cards_sync_failed' : ''),
          cardsErrorJa
        };
      });
    },

    addWordsToStudentFromPanel(studentId, rawOrList, explicitDate) {
      const sid = String(studentId || '').trim();
      if (!sid || sid === 'guest') return { ok: false, count: 0 };
      const rawDate = (explicitDate && typeof explicitDate === 'object')
        ? String(explicitDate.date || '').trim()
        : String(explicitDate || '').trim();
      const dateVal = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : '';
      let list = [];
      if (Array.isArray(rawOrList)) {
        list = rawOrList;
      } else {
        const parsed = parseTeacherPayload(rawOrList);
        if (parsed.parseError) {
          return { ok: false, count: 0, parseError: parsed.parseError };
        }
        list = parsed.vocab || [];
      }
      let count = 0;
      const addedWords = [];
      const addedCardIds = [];
      _batchDeferCardCloudSync = true;
      try {
        list.forEach(v => {
          if (v && v.word) {
            const cleanW = normalizeJpWord(v.word);
            const r = addWordToStudentClassMylist(sid, v, dateVal || undefined);
            if (r && r.cardId) addedCardIds.push(r.cardId);
            count++;
            if (cleanW && !addedWords.includes(cleanW)) addedWords.push(cleanW);
          }
        });
      } finally {
        _batchDeferCardCloudSync = false;
      }
      let cloudPromise = Promise.resolve(true);
      if (count > 0 && window.UserProgress) {
        if (typeof window.UserProgress.syncToCloud === 'function') {
          cloudPromise = Promise.resolve(window.UserProgress.syncToCloud(sid, { forceDeltaCardIds: addedCardIds })).then(r => r === true).catch(() => false);
        }
        if (typeof window.UserProgress.broadcastMylistChange === 'function') {
          try { window.UserProgress.broadcastMylistChange(sid, false); } catch (e) {}
        }
      }
      if (list.length > 0 && window.SmartDictionary && typeof window.SmartDictionary.harvestLessonVocabulary === 'function') {
        window.SmartDictionary.harvestLessonVocabulary(list, { source: 'teacher_panel_words' });
      }
      return { ok: true, count: count, addedWords, addedCardIds, lessonDate: dateVal || getLocalYmd(new Date()), cloudPromise };
    },

    getEffectiveLessonSummary(optStudentId) {
      const sid = optStudentId || getTargetStudentId();
      ensureMigratedReviewsLoaded(sid);
      const allRecords = getStoredReviewsOnly(sid, true);
      const reviews = allRecords.filter(hasReviewNoteContent);
      const hwList = getHomeworkList(sid, true);
      const pendingHw = hwList.filter(h => h && !h.completed);
      let seenSet = new Set();
      try {
        const arr = JSON.parse(localStorage.getItem('haku_seen_reviews_' + sid) || '[]');
        if (Array.isArray(arr)) arr.forEach(x => seenSet.add(x));
      } catch (e) {}
      try {
        const pArr = JSON.parse(sessionStorage.getItem('haku_draft_preview_seen_reviews') || '[]');
        if (Array.isArray(pArr)) pArr.forEach(x => seenSet.add(x));
      } catch (e) {}
      const unreadReviews = reviews.filter(r => r && r.id && !r.migratedFromGoogleDocs && !seenSet.has(r.id));
      const boards = [];
      allRecords.forEach(r => {
        const bTitle = normalizeDisplayTitle((r && typeof r.boardTitle === 'string') ? r.boardTitle : (r && r.title));
        (Array.isArray(r && r.boards) ? r.boards : []).forEach((img, idx) => {
          boards.push({ date: r.date || '', title: bTitle, img, idx: idx + 1 });
        });
      });
      const isSamplePreview = false;
      return { sid, reviews, hwList, pendingHw, unreadReviews, boards, isSamplePreview };
    },

    onLessonTabActivated(tabKey) {
      if (tabKey === 'review') {
        renderLessonReviewSection();
        if (typeof window.renderLessonTopNotices === 'function') window.renderLessonTopNotices();
      } else if (tabKey === 'homework') {
        renderHomeworkSection();
        if (typeof window.renderLessonTopNotices === 'function') window.renderLessonTopNotices();
      } else if (tabKey === 'board') {
        renderBoardAlbumSection();
        if (typeof window.renderLessonTopNotices === 'function') window.renderLessonTopNotices();
      }
    }
  };

  function autoInitLessonHub() {
    if (window.__hakuLessonHubAutoInitDone) return;
    window.__hakuLessonHubAutoInitDone = true;
    window.LessonHub.init();
  }
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', autoInitLessonHub);
  } else {
    autoInitLessonHub();
  }
})();
