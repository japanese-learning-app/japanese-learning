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
        <text x="65" y="150" font-family="sans-serif" font-size="28" font-weight="bold" fill="#1D4ED8">① 同居（どうきょ）</text>
        <text x="65" y="195" font-family="sans-serif" font-size="20" fill="#334155">・家族 / 親 / 友達と住む</text>
        <text x="65" y="232" font-family="sans-serif" font-size="18" fill="#64748B">例：両親と同居している</text>

        <rect x="342" y="108" width="275" height="190" rx="16" fill="#FDF2F8" stroke="#EC4899" stroke-width="2.5"/>
        <text x="365" y="150" font-family="sans-serif" font-size="28" font-weight="bold" fill="#BE185D">② 同棲（どうせい）</text>
        <text x="365" y="195" font-family="sans-serif" font-size="20" fill="#334155">・恋人（未婚カップル）専用！</text>
        <text x="365" y="232" font-family="sans-serif" font-size="18" fill="#64748B">例：彼氏と2年同棲している</text>

        <rect x="642" y="108" width="275" height="190" rx="16" fill="#FFFBEB" stroke="#F59E0B" stroke-width="2.5"/>
        <text x="665" y="150" font-family="sans-serif" font-size="28" font-weight="bold" fill="#B45309">③ 居候（いそうろう）</text>
        <text x="665" y="195" font-family="sans-serif" font-size="20" fill="#334155">・家賃を払わず人の家に住む</text>
        <text x="665" y="232" font-family="sans-serif" font-size="18" fill="#64748B">例：友達の家に居候する</text>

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
      <text x="55" y="145" font-family="sans-serif" font-size="22" fill="#334155">・それから ＝ 順番（①をした。それから②をした ＝ And then）</text>
      <text x="55" y="205" font-family="sans-serif" font-size="24" font-weight="bold" fill="#059669">・だから / そこで ＝ 理由・対策（時間がない。だから制限した ＝ So / Therefore）</text>
      <rect x="55" y="255" width="850" height="190" rx="14" fill="#F0FDF4" stroke="#10B981" stroke-width="2"/>
      <text x="80" y="310" font-family="sans-serif" font-size="22" fill="#0F172A">⭕ 休憩時間はぜんぜん足りません。</text>
      <text x="80" y="358" font-family="sans-serif" font-size="24" font-weight="bold" fill="#047857">　 【だから／そこで】、デジタルデトックスをすることにしました！</text>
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
        teacherComment: '筆記試験合格おめでとうございます🌸！「終わりました。合格しました！」を「終わって、合格しました」とつなぐとさらに自然な大人の日本語になりますよ👏',
        teacherAnnotatedDataUrl: '',
        stamp: '🌸 たいへんよくできました！'
      }
    ];
  }

  // ---- Current Student & Role Helpers ----
  let previewRoleOverride = null; // null | 'teacher' | 'student'
  let teacherSelectedStudentId = null;

  function getActiveUser() {
    if (window.AppAuth && typeof window.AppAuth.getCurrentUser === 'function') {
      return window.AppAuth.getCurrentUser();
    }
    return null;
  }

  function isRealTeacher() {
    return !!(window.AppAuth && typeof window.AppAuth.isTeacher === 'function' && window.AppAuth.isTeacher());
  }

  function isTeacherModeActive() {
    if (previewRoleOverride === 'teacher') return true;
    if (previewRoleOverride === 'student') return false;
    return isRealTeacher();
  }

  function getTargetStudentId() {
    if (isTeacherModeActive() && teacherSelectedStudentId) {
      return teacherSelectedStudentId;
    }
    const u = getActiveUser();
    if (u && u.id && u.id !== 'haku' && u.id !== 'admin') return u.id;
    if (teacherSelectedStudentId) return teacherSelectedStudentId;
    return '0002'; // Eason (Cantonese sample) or default preview student when testing as teacher/guest
  }

  function getAllSelectableStudents() {
    if (window.AppAuth && typeof window.AppAuth.getStudents === 'function') {
      return window.AppAuth.getStudents().filter(s => s.id !== 'haku' && s.id !== 'admin');
    }
    return [{ id: '0002', name: 'Eason', lang: 'zh_HK' }];
  }

  // ---- Storage Read/Write + Optional Firestore Cloud Sync ----
  function getReviews(studentId) {
    const raw = localStorage.getItem(STORAGE_REVIEWS_PREFIX + studentId);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {}
    }
    return getDefaultSampleReviews();
  }

  function saveReviews(studentId, list) {
    localStorage.setItem(STORAGE_REVIEWS_PREFIX + studentId, JSON.stringify(list));
    pushLessonHubCloud(studentId);
  }

  function getHomeworkList(studentId) {
    const raw = localStorage.getItem(STORAGE_HOMEWORK_PREFIX + studentId);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return getDefaultSampleHomework();
  }

  function saveHomeworkList(studentId, list) {
    localStorage.setItem(STORAGE_HOMEWORK_PREFIX + studentId, JSON.stringify(list));
    pushLessonHubCloud(studentId);
  }

  function getDiaries(studentId) {
    const raw = localStorage.getItem(STORAGE_DIARIES_PREFIX + studentId);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return getDefaultSampleDiaries();
  }

  function saveDiaries(studentId, list) {
    localStorage.setItem(STORAGE_DIARIES_PREFIX + studentId, JSON.stringify(list));
    pushLessonHubCloud(studentId);
  }

  function isAutoAddClassMylistEnabled(studentId) {
    return localStorage.getItem(STORAGE_AUTO_MYLIST_PREFIX + studentId) === 'true';
  }

  function setAutoAddClassMylistEnabled(studentId, enabled) {
    localStorage.setItem(STORAGE_AUTO_MYLIST_PREFIX + studentId, enabled ? 'true' : 'false');
    pushLessonHubCloud(studentId);
  }

  function pushLessonHubCloud(studentId) {
    try {
      if (!window.firebase || !firebase.apps || !firebase.apps.length) return;
      const db = firebase.firestore();
      db.collection('students').doc(studentId).set({
        lessonReviews: getReviews(studentId),
        lessonHomework: getHomeworkList(studentId),
        lessonDiaries: getDiaries(studentId),
        autoClassMylist: isAutoAddClassMylistEnabled(studentId),
        lessonHubUpdatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch(() => {});
    } catch (e) {}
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
      const prog = JSON.parse(localStorage.getItem(`jlpt_progress_${studentId}`) || '{}');
      if (Array.isArray(prog.savedVocab) && prog.savedVocab.some(v => v && normalizeJpWord(v.word) === norm)) {
        return true;
      }
    } catch (e) {}

    try {
      const fcIds = new Set(JSON.parse(localStorage.getItem(`haku_mylist_${studentId}`) || '[]'));
      if (fcIds.size > 0) {
        const customCards = JSON.parse(localStorage.getItem(`haku_custom_cards_${studentId}`) || '[]');
        const allCustom = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]');
        const pool = [...customCards, ...allCustom, ...(window.CLASS_VOCAB_DATA || []), ...(window.INITIAL_VOCAB_DATA || [])];
        for (const c of pool) {
          if (c && fcIds.has(c.id) && normalizeJpWord(c.word) === norm) {
            return true;
          }
        }
      }
    } catch (e) {}

    return false;
  }

  function addWordToStudentClassMylist(studentId, vocabEntry) {
    const cleanWord = normalizeJpWord(vocabEntry.word);
    if (!cleanWord) return { added: false, reason: 'empty' };

    const alreadyIn = isWordInStudentMylist(studentId, cleanWord);

    // 1. Ensure custom card exists (reuse ID if word already exists -> zero duplicates!)
    let allCustom = [];
    try { allCustom = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]'); } catch (e) {}
    if (!Array.isArray(allCustom)) allCustom = [];

    let studentCustom = [];
    try { studentCustom = JSON.parse(localStorage.getItem(`haku_custom_cards_${studentId}`) || '[]'); } catch (e) {}
    if (!Array.isArray(studentCustom)) studentCustom = [];

    const existing = studentCustom.find(c => c && normalizeJpWord(c.word) === cleanWord) ||
                     allCustom.find(c => c && normalizeJpWord(c.word) === cleanWord);

    const cardId = (existing && existing.id)
      ? existing.id
      : `card_${Date.now()}_${Math.random().toString(36).slice(2, 7)}__${cleanWord}`;

    const meaningDisplay = vocabEntry.native
      ? (vocabEntry.en && vocabEntry.native !== vocabEntry.en ? `${vocabEntry.native} (${vocabEntry.en})` : vocabEntry.native)
      : (vocabEntry.en || cleanWord);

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
        fr: vocabEntry.en || vocabEntry.native || meaningDisplay
      },
      example: {
        ja: vocabEntry.exampleJa || '',
        en: vocabEntry.exampleTrans || '',
        zh_TW: vocabEntry.exampleTrans || '',
        zh_CN: vocabEntry.exampleTrans || '',
        zh_HK: vocabEntry.exampleTrans || '',
        ko: vocabEntry.exampleTrans || '',
        fr: vocabEntry.exampleTrans || ''
      },
      related: vocabEntry.nuance || CLASS_FOLDER_NAME,
      createdAt: existing && existing.createdAt ? existing.createdAt : Date.now()
    };

    const sIdx = studentCustom.findIndex(c => c && (c.id === cardId || normalizeJpWord(c.word) === cleanWord));
    if (sIdx >= 0) studentCustom[sIdx] = cardObj;
    else studentCustom.unshift(cardObj);
    localStorage.setItem(`haku_custom_cards_${studentId}`, JSON.stringify(studentCustom));

    const aIdx = allCustom.findIndex(c => c && (c.id === cardId || normalizeJpWord(c.word) === cleanWord));
    if (aIdx >= 0) allCustom[aIdx] = cardObj;
    else allCustom.unshift(cardObj);
    localStorage.setItem('haku_all_custom_cards', JSON.stringify(allCustom));

    try {
      const archive = JSON.parse(localStorage.getItem('haku_permanent_custom_archive') || '[]');
      const arIdx = archive.findIndex(c => c && (c.id === cardId || normalizeJpWord(c.word) === cleanWord));
      if (arIdx >= 0) archive[arIdx] = cardObj;
      else archive.push(cardObj);
      localStorage.setItem('haku_permanent_custom_archive', JSON.stringify(archive));
    } catch (e) {}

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

    // 3. Sync unified portal savedVocab (deduplicating by normalized word!)
    try {
      const progKey = `jlpt_progress_${studentId}`;
      const prog = JSON.parse(localStorage.getItem(progKey) || '{}');
      if (!Array.isArray(prog.savedVocab)) prog.savedVocab = [];
      prog.savedVocab = prog.savedVocab.filter(v => v && normalizeJpWord(v.word) !== cleanWord);
      prog.savedVocab.unshift({
        id: cardId,
        word: cleanWord,
        reading: vocabEntry.reading || '',
        meaning: meaningDisplay,
        level: CLASS_FOLDER_NAME,
        exampleJa: vocabEntry.exampleJa || '',
        exampleNative: vocabEntry.exampleTrans || '',
        source: 'flashcard',
        isFlashcard: true,
        addedAt: new Date().toISOString()
      });
      localStorage.setItem(progKey, JSON.stringify(prog));
      if (window.UserProgress && typeof window.UserProgress.init === 'function') {
        window.UserProgress.init();
        if (typeof window.UserProgress.syncToCloud === 'function') {
          window.UserProgress.syncToCloud();
        }
      }
    } catch (e) {}

    return { added: !alreadyIn, updated: alreadyIn, cardId: cardId };
  }

  // ---- Audio Helper (Uses Official R2 Neural2 Engine first!) ----
  function speakHubJapanese(text) {
    if (!text) return;
    if (typeof window.playGoogleTTS === 'function') {
      window.playGoogleTTS(text);
      return;
    }
    if (typeof window.playMypageAudio === 'function') {
      window.playMypageAudio(text);
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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
  // =========================================================================
  class PenTabletWhiteboard {
    constructor(canvasId) {
      this.canvasId = canvasId;
      this.pages = [null]; // DataURLs per page
      this.currentPageIdx = 0;
      this.undoStack = [];
      this.redoStack = [];
      this.tool = 'pen'; // 'pen' | 'highlighter' | 'eraser'
      this.color = '#1E293B';
      this.baseSize = 3.2;
      this.usePressure = true;
      this.bgStyle = 'lined'; // 'plain' | 'lined' | 'grid' | 'kanji'
      this.isDrawing = false;
      this.lastPt = null;
      this.overlayImage = null; // For diary photo red-pen annotation
    }

    attach() {
      this.canvas = document.getElementById(this.canvasId);
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      this.canvas.style.touchAction = 'none';
      this.drawBackgroundAndRestore();

      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        let pressure = (e.pointerType === 'pen' && e.pressure > 0) ? e.pressure : 0.55;
        if (!this.usePressure) pressure = 0.55;
        return {
          x: (e.clientX - rect.left) * scaleX,
          y: (e.clientY - rect.top) * scaleY,
          pressure: pressure,
          pointerType: e.pointerType
        };
      };

      this.canvas.onpointerdown = (e) => {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();
        this.canvas.setPointerCapture(e.pointerId);
        this.pushUndoSnapshot();
        this.isDrawing = true;
        const pt = getPos(e);
        this.lastPt = pt;
        this.drawDot(pt);
        this.updatePointerStatus(pt);
      };

      this.canvas.onpointermove = (e) => {
        if (!this.isDrawing) return;
        e.preventDefault();
        const events = (typeof e.getCoalescedEvents === 'function') ? e.getCoalescedEvents() : [e];
        for (const ev of events) {
          const pt = getPos(ev);
          this.drawSegment(this.lastPt, pt);
          this.lastPt = pt;
        }
      };

      const finishStroke = (e) => {
        if (!this.isDrawing) return;
        this.isDrawing = false;
        this.lastPt = null;
        this.saveCurrentPageSnapshot();
      };

      this.canvas.onpointerup = finishStroke;
      this.canvas.onpointercancel = finishStroke;
    }

    updatePointerStatus(pt) {
      const badge = document.getElementById('wb-input-status');
      if (!badge) return;
      const typeLabel = pt.pointerType === 'pen'
        ? `🖊️ ペンタブ・スタイラス検知（筆圧 ${(pt.pressure * 100).toFixed(0)}%）`
        : (pt.pointerType === 'touch' ? '👆 タッチ入力中' : '🖱️ マウス入力中');
      badge.textContent = typeLabel;
    }

    applyStrokeStyle(pressure) {
      const ctx = this.ctx;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (this.tool === 'eraser') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = '#FFFDF9';
        ctx.fillStyle = '#FFFDF9';
        ctx.lineWidth = this.baseSize * 6.5;
      } else if (this.tool === 'highlighter') {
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

    drawDot(pt) {
      this.applyStrokeStyle(pt.pressure);
      this.ctx.beginPath();
      this.ctx.arc(pt.x, pt.y, this.ctx.lineWidth / 2, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.globalCompositeOperation = 'source-over';
    }

    drawSegment(p1, p2) {
      if (!p1 || !p2) return;
      this.applyStrokeStyle((p1.pressure + p2.pressure) / 2);
      this.ctx.beginPath();
      this.ctx.moveTo(p1.x, p1.y);
      this.ctx.lineTo(p2.x, p2.y);
      this.ctx.stroke();
      this.ctx.globalCompositeOperation = 'source-over';
    }

    drawBackgroundTemplate() {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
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
      const saved = this.pages[this.currentPageIdx];
      if (saved) {
        const img = new Image();
        img.onload = () => {
          this.ctx.drawImage(img, 0, 0, this.canvas.width, this.canvas.height);
        };
        img.src = saved;
      }
    }

    pushUndoSnapshot() {
      if (!this.canvas) return;
      if (this.undoStack.length >= 20) this.undoStack.shift();
      this.undoStack.push(this.canvas.toDataURL('image/webp', 0.85));
      this.redoStack = [];
    }

    saveCurrentPageSnapshot() {
      if (!this.canvas) return;
      let url = this.canvas.toDataURL('image/webp', 0.82);
      if (!url.startsWith('data:image/webp')) {
        url = this.canvas.toDataURL('image/png');
      }
      this.pages[this.currentPageIdx] = url;
    }

    undo() {
      if (!this.undoStack.length || !this.canvas) return;
      this.redoStack.push(this.canvas.toDataURL('image/webp', 0.85));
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
      this.undoStack.push(this.canvas.toDataURL('image/webp', 0.85));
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
      this.drawBackgroundTemplate();
      this.saveCurrentPageSnapshot();
    }

    stampText(text) {
      if (!text || !this.canvas) return;
      this.pushUndoSnapshot();
      this.ctx.save();
      this.ctx.font = 'bold 26px "Noto Sans JP", sans-serif';
      this.ctx.fillStyle = this.color;
      const y = 70 + ((this.undoStack.length % 6) * 62);
      this.ctx.fillText(text, 48, y);
      this.ctx.restore();
      this.saveCurrentPageSnapshot();
    }

    loadImageDataUrl(dataUrl) {
      if (!dataUrl || !this.canvas) return;
      this.pushUndoSnapshot();
      const img = new Image();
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

    addPage() {
      this.saveCurrentPageSnapshot();
      this.pages.push(null);
      this.currentPageIdx = this.pages.length - 1;
      this.undoStack = [];
      this.redoStack = [];
      this.drawBackgroundAndRestore();
    }

    switchPage(idx) {
      if (idx < 0 || idx >= this.pages.length) return;
      this.saveCurrentPageSnapshot();
      this.currentPageIdx = idx;
      this.undoStack = [];
      this.redoStack = [];
      this.drawBackgroundAndRestore();
    }

    exportAllNonEmptyPages() {
      this.saveCurrentPageSnapshot();
      return this.pages.filter(Boolean);
    }
  }

  const mainWhiteboard = new PenTabletWhiteboard('teacher-wb-canvas');
  let activeAnnotatingDiaryId = null;

  // =========================================================================
  // 📱 UI STATE & RENDERERS FOR STUDENT VIEW & TEACHER STUDIO
  // =========================================================================
  let selectedReviewId = null;
  let activeReviewSubTab = 'vocab'; // 'vocab' | 'grammar' | 'board'
  let activeBoardSlideIdx = 0;
  let expandedVocabIdxSet = new Set([0]);
  let reviewSearchQuery = '';
  let activeHomeworkSubTab = 'tasks'; // 'tasks' | 'diary'
  let activeDiaryInputMode = 'photo'; // 'photo' | 'text'
  let stagedStudentDiaryPhoto = null;
  let activeQuizState = {}; // hwId -> { answers: {}, submitted: false }

  function showHubToast(msg) {
    let el = document.getElementById('hub-toast-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'hub-toast-banner';
      el.style.cssText = 'position:fixed; bottom:24px; right:24px; z-index:9999; background:#143D5E; color:#fff; padding:12px 20px; border-radius:12px; font-size:0.88rem; font-weight:700; box-shadow:0 8px 24px rgba(0,0,0,0.22); transition:opacity 0.25s;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(el._timer);
    el._timer = setTimeout(() => { el.style.opacity = '0'; }, 3000);
  }

  // ---- Parse TSV / Pipe Lines into Lesson Vocab Array ----
  function parseTeacherVocabInput(rawText) {
    const lines = String(rawText || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const results = [];
    for (const line of lines) {
      if (/^(単語|Word|#|\|?\s*[-:]+\s*\|)/i.test(line)) continue;
      const cols = line.includes('\t')
        ? line.split('\t').map(s => s.trim())
        : (line.includes('|') ? line.split('|').map(s => s.trim()).filter(Boolean) : [line]);
      if (!cols[0]) continue;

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
        const mCol = cols[1] || '';
        const pm = mCol.match(/^(.*?)[（\(]([a-zA-Z0-9\s,.'\/-]+)[）\)]$/);
        if (pm) {
          native = pm[1].trim();
          en = pm[2].trim();
        } else {
          native = mCol;
          en = mCol;
        }
        exampleJa = (cols[2] || '').replace(/([\u4e00-\u9faf\u3400-\u4dbf]+)[（\(]([\u3040-\u309f]+)[）\)]/g, '<ruby>$1<rt>$2</rt></ruby>');
        exampleTrans = cols[3] || '';
        nuance = cols.slice(4).join(' ');
      } else if (cols.length === 4) {
        // 4-col table: [0]単語 [1]読み [2]母国語訳 [3]英語訳
        if (!reading) reading = cols[1];
        native = cols[2] || '';
        en = cols[3] || '';
      } else {
        native = cols[1] || '';
        en = cols[2] || '';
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

  // =========================================================================
  // 📒 RENDER TAB 3: 授業の復習 (Date Index + Non-Scrolling 3-Tab Switcher)
  // =========================================================================
  function renderLessonReviewSection() {
    const container = document.getElementById('sec-review');
    if (!container) return;

    const studentId = getTargetStudentId();
    const allReviews = getReviews(studentId);
    const q = reviewSearchQuery.trim().toLowerCase();

    const filteredReviews = q
      ? allReviews.filter(r => {
          const hay = [
            r.date, r.title, ...(r.tags || []),
            ...(r.vocab || []).map(v => `${v.word} ${v.reading} ${v.native} ${v.en} ${v.nuance}`),
            ...(r.grammar || []).map(g => `${g.wrong} ${g.correct} ${g.whyJa}`)
          ].join(' ').toLowerCase();
          return hay.includes(q);
        })
      : allReviews;

    if (!selectedReviewId || !filteredReviews.find(r => r.id === selectedReviewId)) {
      selectedReviewId = filteredReviews[0] ? filteredReviews[0].id : null;
    }
    const currentRev = filteredReviews.find(r => r.id === selectedReviewId) || null;
    const autoEnabled = isAutoAddClassMylistEnabled(studentId);

    const dateIndexHtml = filteredReviews.map(r => {
      const isAct = r.id === selectedReviewId;
      const vCount = (r.vocab || []).length;
      const gCount = (r.grammar || []).length;
      const bCount = (r.boards || []).length;
      return `
        <button type="button" onclick="window.LessonHub.selectReview('${r.id}')" class="lh-date-card ${isAct ? 'active' : ''}">
          <div class="lh-date-top">
            <span class="lh-date-pill">📅 ${escapeHtml(r.date)}</span>
            <span class="lh-date-counts">語彙${vCount} · 文法${gCount} · 板書${bCount}</span>
          </div>
          <div class="lh-date-title">${escapeHtml(r.title)}</div>
          ${(r.tags && r.tags.length) ? `<div class="lh-date-tags">${r.tags.slice(0, 4).map(t => `<span>#${escapeHtml(t)}</span>`).join('')}</div>` : ''}
        </button>
      `;
    }).join('');

    let detailBodyHtml = '';
    if (!currentRev) {
      detailBodyHtml = `<div class="lh-empty-box">該当する授業復習ノートがありません。検索ワードを変えるか、先生スタジオから追加してください。</div>`;
    } else if (activeReviewSubTab === 'vocab') {
      const vList = currentRev.vocab || [];
      const unaddedCount = vList.filter(v => !isWordInStudentMylist(studentId, v.word)).length;
      detailBodyHtml = `
        <div class="lh-hybrid-bar">
          <div class="lh-hybrid-info">
            <span class="lh-hybrid-chip ${autoEnabled ? 'on' : ''}">
              ${autoEnabled ? '🔄 自動マイリスト追加: ON（先生が追加すると自動で『授業で習った言葉』に入ります）' : '⭐ 手動セレクトモード（覚えたい単語だけ『授業で習った言葉』に追加できます）'}
            </span>
          </div>
          <button type="button" class="lh-btn-batch-add" onclick="window.LessonHub.addAllCurrentVocabToMylist()" ${unaddedCount === 0 ? 'disabled' : ''}>
            ${unaddedCount === 0 ? '★ 全単語『授業で習った言葉』に追加済' : `📥 未追加の ${unaddedCount} 語をまとめて『授業で習った言葉』へ追加`}
          </button>
        </div>

        <div class="lh-vocab-table-wrap">
          <table class="lh-vocab-table">
            <thead>
              <tr>
                <th>単語・表現（タップで解説開閉）</th>
                <th>読み</th>
                <th>母国語訳</th>
                <th>英語訳 (English)</th>
                <th style="text-align:center;">マイリスト</th>
              </tr>
            </thead>
            <tbody>
              ${vList.map((v, idx) => {
                const inMylist = isWordInStudentMylist(studentId, v.word);
                const isExp = expandedVocabIdxSet.has(idx);
                const speakTarget = (v.reading || v.word || '').replace(/'/g, "\\'");
                const speakEx = String(v.exampleJa || '').replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '').replace(/<[^>]+>/g, '').replace(/'/g, "\\'");
                return `
                  <tr class="lh-vocab-row ${isExp ? 'expanded' : ''}" onclick="window.LessonHub.toggleVocabDetail(${idx})">
                    <td>
                      <div style="display:flex; align-items:center; gap:8px; font-weight:800; color:#143D5E;">
                        <span style="font-size:0.75rem; color:#1486AD;">${isExp ? '▼' : '▶'}</span>
                        <span>${escapeHtml(v.word)}</span>
                        <button type="button" class="lh-audio-mini" onclick="event.stopPropagation(); window.LessonHub.speak('${speakTarget}')" title="発音を聞く">🔊</button>
                      </div>
                    </td>
                    <td style="color:#1486AD; font-weight:600;">${escapeHtml(v.reading || '')}</td>
                    <td>${escapeHtml(v.native || '')}</td>
                    <td style="color:#475569;">${escapeHtml(v.en || '')}</td>
                    <td style="text-align:center;" onclick="event.stopPropagation();">
                      <button type="button" class="lh-star-btn ${inMylist ? 'saved' : ''}" onclick="window.LessonHub.addSingleVocabToMylist(${idx})">
                        ${inMylist ? '★ 追加済' : '☆ 追加'}
                      </button>
                    </td>
                  </tr>
                  ${isExp ? `
                  <tr class="lh-vocab-detail-row">
                    <td colspan="5">
                      <div class="lh-vocab-detail-card">
                        ${v.exampleJa ? `
                          <div class="lh-ex-block">
                            <div style="display:flex; align-items:center; gap:8px; font-weight:700; color:#0F172A;">
                              <span>💬 例文：${v.exampleJa}</span>
                              <button type="button" class="lh-audio-mini" onclick="window.LessonHub.speak('${speakEx}')" title="例文を読み上げ">🔊</button>
                            </div>
                            ${v.exampleTrans ? `<div style="font-size:0.83rem; color:#64748B; margin-top:4px;">${escapeHtml(v.exampleTrans)}</div>` : ''}
                          </div>
                        ` : ''}
                        ${v.nuance ? `
                          <div class="lh-nuance-block">
                            <strong>💡 Notes &amp; 使い分けニュアンス：</strong>
                            <div style="margin-top:3px;">${escapeHtml(v.nuance)}</div>
                          </div>
                        ` : ''}
                      </div>
                    </td>
                  </tr>` : ''}
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (activeReviewSubTab === 'grammar') {
      const gList = currentRev.grammar || [];
      detailBodyHtml = gList.length === 0
        ? `<div class="lh-empty-box">この日の文法・表現クリニック項目はありません。</div>`
        : `<div class="lh-grammar-list">
            ${gList.map(g => {
              const speakOk = String(g.correct || '').replace(/（.*?）/g, '').replace(/'/g, "\\'");
              return `
                <div class="lh-grammar-card">
                  <div class="lh-gram-wrong">
                    <span class="lh-badge-ng">❌ 惜しい文（なぜダメ？）</span>
                    <div class="lh-gram-text">${escapeHtml(g.wrong)}</div>
                  </div>
                  <div class="lh-gram-correct">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                      <span class="lh-badge-ok">⭕ 自然で正しい日本語</span>
                      <button type="button" class="lh-audio-pill" onclick="window.LessonHub.speak('${speakOk}')">🔊 お手本音声</button>
                    </div>
                    <div class="lh-gram-text ok">${escapeHtml(g.correct)}</div>
                  </div>
                  <div class="lh-gram-why">
                    <div style="font-weight:800; color:#1E5989; margin-bottom:4px;">💡 なぜその文法じゃダメなの？ ＆ 正しいルール解説</div>
                    <div style="color:#1E293B; font-size:0.9rem; line-height:1.65;">${escapeHtml(g.whyJa)}</div>
                    ${g.whySub ? `<div style="color:#64748B; font-size:0.82rem; margin-top:6px; border-top:1px dashed #CBD5E1; padding-top:6px;">🌐 ${escapeHtml(g.whySub)}</div>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>`;
    } else if (activeReviewSubTab === 'board') {
      const boards = currentRev.boards || [];
      if (activeBoardSlideIdx >= boards.length) activeBoardSlideIdx = 0;
      detailBodyHtml = boards.length === 0
        ? `<div class="lh-empty-box">この日の板書スライドはありません。</div>`
        : `<div class="lh-board-viewer">
            <div class="lh-board-toolbar">
              <div style="display:flex; align-items:center; gap:8px;">
                <button type="button" class="lh-slide-btn" onclick="window.LessonHub.prevBoardSlide()" ${activeBoardSlideIdx === 0 ? 'disabled' : ''}>◀ 前の板書</button>
                <span style="font-weight:800; color:#1E5989;">板書スライド ${activeBoardSlideIdx + 1} / ${boards.length} 枚目</span>
                <button type="button" class="lh-slide-btn" onclick="window.LessonHub.nextBoardSlide(${boards.length})" ${activeBoardSlideIdx >= boards.length - 1 ? 'disabled' : ''}>次の板書 ▶</button>
              </div>
              <a href="${boards[activeBoardSlideIdx]}" download="lesson_board_${currentRev.date}_${activeBoardSlideIdx + 1}.webp" class="lh-slide-btn" style="text-decoration:none;">📥 板書画像を保存</a>
            </div>
            <div class="lh-board-frame">
              <img src="${boards[activeBoardSlideIdx]}" alt="授業の板書スライド" />
            </div>
          </div>`;
    }

    container.innerHTML = `
      <div class="lh-review-layout">
        <!-- Left / Top: Searchable Date & Topic Index -->
        <aside class="lh-date-sidebar">
          <div class="lh-search-box">
            <input type="text" value="${escapeHtml(reviewSearchQuery)}" placeholder="🔍 習った単語・日付・文法で検索..." oninput="window.LessonHub.searchReviews(this.value)" />
          </div>
          <div class="lh-date-list">
            ${dateIndexHtml}
          </div>
        </aside>

        <!-- Right: Non-scrolling 3-Tab Switcher Content -->
        <section class="lh-review-main">
          ${currentRev ? `
            <div class="lh-review-header">
              <div>
                <div style="font-size:0.8rem; font-weight:800; color:#1486AD;">📅 ${escapeHtml(currentRev.date)} の授業復習ノート</div>
                <h3 style="font-size:1.18rem; font-weight:800; color:#143D5E; margin-top:2px;">${escapeHtml(currentRev.title)}</h3>
              </div>
              <a href="index.html" class="lh-goto-fc-btn">🎴 フラッシュカード『授業で習った言葉』を開く →</a>
            </div>

            <!-- 3 Index Switcher Pills (Zero Long Vertical Scroll!) -->
            <div class="lh-subtabs" role="tablist">
              <button type="button" class="lh-subtab-btn ${activeReviewSubTab === 'vocab' ? 'active' : ''}" onclick="window.LessonHub.switchReviewSubTab('vocab')">
                📖 ① 新しい単語・表現 (${(currentRev.vocab || []).length})
              </button>
              <button type="button" class="lh-subtab-btn ${activeReviewSubTab === 'grammar' ? 'active' : ''}" onclick="window.LessonHub.switchReviewSubTab('grammar')">
                💡 ② 文法・表現クリニック (${(currentRev.grammar || []).length})
              </button>
              <button type="button" class="lh-subtab-btn ${activeReviewSubTab === 'board' ? 'active' : ''}" onclick="window.LessonHub.switchReviewSubTab('board')">
                🎨 ③ 今日の板書 (${(currentRev.boards || []).length}枚)
              </button>
            </div>

            <div class="lh-subtab-panel">
              ${detailBodyHtml}
            </div>
          ` : detailBodyHtml}
        </section>
      </div>
    `;
  }

  // =========================================================================
  // 📝 RENDER TAB 4: 宿題 (Homework Tasks + Photo/Text Diary Submission)
  // =========================================================================
  function renderHomeworkSection() {
    const container = document.getElementById('sec-homework');
    if (!container) return;

    const studentId = getTargetStudentId();
    const hwList = getHomeworkList(studentId);
    const diaries = getDiaries(studentId);
    const pendingCount = hwList.filter(h => !h.completed).length;

    const badgeEl = document.getElementById('tab-homework-badge');
    if (badgeEl) {
      badgeEl.textContent = pendingCount;
      badgeEl.style.display = pendingCount > 0 ? 'inline-flex' : 'none';
    }

    let bodyHtml = '';
    if (activeHomeworkSubTab === 'tasks') {
      bodyHtml = `
        <div style="display:flex; flex-direction:column; gap:16px;">
          ${hwList.map(hw => {
            if (hw.type === 'mini_quiz') {
              const st = activeQuizState[hw.id] || { answers: {}, submitted: false };
              return `
                <div class="lh-hw-card ${hw.completed ? 'done' : ''}">
                  <div class="lh-hw-head">
                    <div>
                      <span class="lh-hw-status ${hw.completed ? 'done' : 'pending'}">
                        ${hw.completed ? `✅ クリア済（正解 ${hw.score}）` : '⬜ 未完了の宿題'}
                      </span>
                      <h4 style="font-size:1.05rem; font-weight:800; color:#143D5E; margin-top:6px;">${escapeHtml(hw.title)}</h4>
                    </div>
                    <span style="font-size:0.8rem; color:#64748B;">配信日: ${escapeHtml(hw.date)}</span>
                  </div>
                  <div class="lh-mini-quiz-box">
                    ${(hw.questions || []).map((qItem, qIdx) => {
                      const chosen = st.answers[qIdx];
                      return `
                        <div class="lh-mq-item">
                          <div style="font-weight:700; color:#1E293B; margin-bottom:8px;">Q${qIdx + 1}. ${escapeHtml(qItem.q)}</div>
                          <div class="lh-mq-choices">
                            ${qItem.choices.map((ch, cIdx) => {
                              let cls = 'lh-mq-choice';
                              if (chosen === cIdx) cls += ' selected';
                              if (st.submitted) {
                                if (cIdx === qItem.answer) cls += ' correct';
                                else if (chosen === cIdx && chosen !== qItem.answer) cls += ' wrong';
                              }
                              return `<button type="button" class="${cls}" onclick="window.LessonHub.selectQuizChoice('${hw.id}', ${qIdx}, ${cIdx})">${escapeHtml(ch)}</button>`;
                            }).join('')}
                          </div>
                          ${st.submitted ? `<div class="lh-mq-explain">💡 ${escapeHtml(qItem.explain)}</div>` : ''}
                        </div>
                      `;
                    }).join('')}
                    <div style="margin-top:12px; display:flex; justify-content:flex-end;">
                      <button type="button" class="lh-primary-btn" onclick="window.LessonHub.submitMiniQuiz('${hw.id}')">
                        ${st.submitted ? '🔄 もう一度採点する' : '📤 答え合わせして宿題完了にする'}
                      </button>
                    </div>
                  </div>
                </div>
              `;
            }
            return `
              <div class="lh-hw-card ${hw.completed ? 'done' : ''}">
                <div class="lh-hw-head">
                  <div>
                    <span class="lh-hw-status ${hw.completed ? 'done' : 'pending'}">${hw.completed ? '✅ 提出済' : '⬜ 未提出'}</span>
                    <h4 style="font-size:1.05rem; font-weight:800; color:#143D5E; margin-top:6px;">${escapeHtml(hw.title)}</h4>
                    ${hw.note ? `<p style="font-size:0.86rem; color:#475569; margin-top:4px;">${escapeHtml(hw.note)}</p>` : ''}
                  </div>
                  <button type="button" class="lh-primary-btn" onclick="window.LessonHub.switchHomeworkSubTab('diary')">✏️ 日記提出タブへ →</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="lh-diary-submit-box">
          <h4 style="font-size:1.05rem; font-weight:800; color:#143D5E; margin-bottom:6px;">✏️ 新しい日記・作文宿題を提出する</h4>
          <p style="font-size:0.84rem; color:#64748B; margin-bottom:14px;">ノートに手書きしてスマホで撮った写真📷でも、そのまま文字タイピング⌨️でもどちらでも提出できます（写真は自動で約0.1MBへ軽量化されます）。</p>

          <div class="lh-mode-pills" style="margin-bottom:14px;">
            <button type="button" class="lh-mode-pill ${activeDiaryInputMode === 'photo' ? 'active' : ''}" onclick="window.LessonHub.setDiaryMode('photo')">📷 手書きノートの写真で提出</button>
            <button type="button" class="lh-mode-pill ${activeDiaryInputMode === 'text' ? 'active' : ''}" onclick="window.LessonHub.setDiaryMode('text')">⌨️ タイピングで入力して提出</button>
          </div>

          ${activeDiaryInputMode === 'photo' ? `
            <div class="lh-photo-dropzone">
              <input type="file" id="diary-photo-input" accept="image/*" onchange="window.LessonHub.handleDiaryPhotoSelect(this)" style="margin-bottom:10px;" />
              <div id="diary-photo-preview-area">
                ${stagedStudentDiaryPhoto
                  ? `<div style="margin-top:8px;">
                      <span style="font-size:0.78rem; font-weight:700; color:#059669;">✅ 自動軽量化完了（約 ${stagedStudentDiaryPhoto.approxKB} KB — 容量負荷ほぼゼロ！）</span>
                      <img src="${stagedStudentDiaryPhoto.dataUrl}" alt="手書き日記プレビュー" style="max-height:240px; border-radius:10px; border:1.5px solid #CBD5E1; display:block; margin-top:6px;" />
                    </div>`
                  : `<div style="font-size:0.82rem; color:#64748B;">スマホで撮影した手書き日本語ノートの画像を選択してください</div>`}
              </div>
              <textarea id="diary-text-optional" class="lh-textarea" rows="2" placeholder="（任意）先生へのひとことメモや質問があれば入力..." style="margin-top:10px;"></textarea>
            </div>
          ` : `
            <textarea id="diary-text-main" class="lh-textarea" rows="5" placeholder="ここに日本語で日記や作文を入力してください（例：今日は仕事の後、友達とカフェに行きました...）"></textarea>
          `}

          <div style="margin-top:12px; display:flex; justify-content:flex-end;">
            <button type="button" class="lh-primary-btn" onclick="window.LessonHub.submitStudentDiary()">📤 先生に日記を提出する</button>
          </div>
        </div>

        <h4 style="font-size:1.02rem; font-weight:800; color:#143D5E; margin:24px 0 12px;">📚 提出した日記 ＆ 先生からの赤ペン添削アルバム (${diaries.length}件)</h4>
        <div style="display:flex; flex-direction:column; gap:16px;">
          ${diaries.map(d => `
            <div class="lh-diary-card">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                <span class="lh-date-pill">📅 ${escapeHtml(d.date)}（${d.mode === 'photo' ? '📷 手書き写真提出' : '⌨️ タイピング提出'}）</span>
                <span class="lh-hw-status ${d.status === 'reviewed' ? 'done' : 'pending'}">
                  ${d.status === 'reviewed' ? (escapeHtml(d.stamp || '🌸 先生の赤ペン添削済')) : '⏳ 先生の確認待ち'}
                </span>
              </div>

              ${d.photoDataUrl ? `
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px; margin-bottom:10px;">
                  <div>
                    <div style="font-size:0.78rem; font-weight:700; color:#64748B; margin-bottom:4px;">📷 提出した手書きノート</div>
                    <img src="${d.photoDataUrl}" alt="提出ノート" style="width:100%; border-radius:10px; border:1px solid #CBD5E1;" />
                  </div>
                  ${d.teacherAnnotatedDataUrl ? `
                    <div>
                      <div style="font-size:0.78rem; font-weight:800; color:#E11D48; margin-bottom:4px;">🖊️ 先生のペンタブ赤ペン添削！</div>
                      <img src="${d.teacherAnnotatedDataUrl}" alt="赤ペン添削" style="width:100%; border-radius:10px; border:2px solid #FDA4AF;" />
                    </div>
                  ` : ''}
                </div>
              ` : ''}

              ${d.studentText ? `
                <div style="background:#F8FAFC; padding:12px 14px; border-radius:10px; font-size:0.92rem; color:#1E293B;">
                  <div style="font-size:0.75rem; font-weight:700; color:#64748B; margin-bottom:3px;">✏️ 生徒の文</div>
                  ${escapeHtml(d.studentText)}
                </div>
              ` : ''}

              ${d.teacherCorrectedText ? `
                <div style="background:#F0FDF4; border-left:4px solid #10B981; padding:12px 14px; border-radius:0 10px 10px 0; margin-top:10px;">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:0.78rem; font-weight:800; color:#047857;">⭕ 自然な日本語（先生の添削）</span>
                    <button type="button" class="lh-audio-pill" onclick="window.LessonHub.speak('${escapeHtml(d.teacherCorrectedText).replace(/'/g, "\\'")}')">🔊 お手本音声</button>
                  </div>
                  <div style="font-size:0.95rem; font-weight:700; color:#064E3B; margin-top:4px;">${escapeHtml(d.teacherCorrectedText)}</div>
                </div>
              ` : ''}

              ${d.teacherComment ? `
                <div style="background:#FFFBEB; border:1px solid #FDE68A; padding:10px 14px; border-radius:10px; margin-top:10px; font-size:0.88rem; color:#78350F;">
                  <strong>👩‍🏫 先生からのコメント：</strong> ${escapeHtml(d.teacherComment)}
                </div>
              ` : ''}

              ${isTeacherModeActive() ? `
                <div style="margin-top:10px; padding-top:10px; border-top:1px dashed #CBD5E1; display:flex; gap:8px; flex-wrap:wrap;">
                  ${d.photoDataUrl ? `<button type="button" class="lh-slide-btn" onclick="window.LessonHub.openDiaryInWhiteboard('${d.id}')">🖊️ この写真をペンタブ黒板に読み込んで赤ペン添削する</button>` : ''}
                  <button type="button" class="lh-slide-btn" onclick="window.LessonHub.quickReplyDiary('${d.id}')">💬 添削文＆コメントを入力して返却</button>
                </div>
              ` : ''}
            </div>
          `).join('')}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="lh-subtabs" style="margin-bottom:20px;">
        <button type="button" class="lh-subtab-btn ${activeHomeworkSubTab === 'tasks' ? 'active' : ''}" onclick="window.LessonHub.switchHomeworkSubTab('tasks')">
          📌 出ている宿題・復習クイズ (${pendingCount}件未完了)
        </button>
        <button type="button" class="lh-subtab-btn ${activeHomeworkSubTab === 'diary' ? 'active' : ''}" onclick="window.LessonHub.switchHomeworkSubTab('diary')">
          📖 日記の提出 ＆ 先生の赤ペン返却 (${diaries.length})
        </button>
      </div>
      ${bodyHtml}
    `;
  }

  // =========================================================================
  // 👩‍🏫 TEACHER STUDIO (Pen-Tablet Whiteboard + Lesson Creator + Student Status)
  // =========================================================================
  function renderTeacherStudioPanel() {
    const wrap = document.getElementById('teacher-studio-panel');
    if (!wrap) return;

    if (!isTeacherModeActive()) {
      wrap.style.display = 'none';
      return;
    }
    wrap.style.display = 'block';

    const students = getAllSelectableStudents();
    const curStId = getTargetStudentId();
    if (!teacherSelectedStudentId) teacherSelectedStudentId = curStId;
    const autoOn = isAutoAddClassMylistEnabled(curStId);
    const hwList = getHomeworkList(curStId);
    const diaries = getDiaries(curStId);
    const unreviewedDiaries = diaries.filter(d => d.status !== 'reviewed').length;
    const completedHw = hwList.filter(h => h.completed).length;

    const todayIso = new Date().toISOString().slice(0, 10);

    wrap.innerHTML = `
      <div class="lh-teacher-studio">
        <div class="lh-ts-header">
          <div>
            <span class="lh-ts-badge">👩‍🏫 先生専用スタジオ（ペンタブ板書・授業復習作成・宿題＆日記管理）</span>
            <h3 style="font-size:1.18rem; font-weight:800; color:#FFFFFF; margin-top:4px;">授業黒板 ＆ ワンクリック復習ノート配信</h3>
          </div>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <label style="font-size:0.82rem; font-weight:700; color:#E0F2FE;">対象の生徒：</label>
            <select id="ts-student-select" onchange="window.LessonHub.changeTeacherTargetStudent(this.value)" style="padding:7px 12px; border-radius:10px; border:none; font-weight:800; color:#143D5E;">
              ${students.map(s => `<option value="${escapeHtml(s.id)}" ${s.id === curStId ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.id)})</option>`).join('')}
            </select>
          </div>
        </div>

        <!-- Student Status Bar & Hybrid Auto-Mylist Switch -->
        <div class="lh-ts-status-bar">
          <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:center;">
            <span class="lh-signal-pill ${completedHw === hwList.length ? 'ok' : 'warn'}">
              🚦 宿題進捗：${completedHw} / ${hwList.length} 完了
            </span>
            <span class="lh-signal-pill ${unreviewedDiaries > 0 ? 'alert' : 'ok'}">
              📖 未添削の日記：${unreviewedDiaries} 件
            </span>
          </div>
          <label class="lh-auto-toggle-label" title="ONにすると、この生徒に授業復習ノートを保存した瞬間に『授業で習った言葉』フォルダへ全単語が自動追加されます">
            <input type="checkbox" ${autoOn ? 'checked' : ''} onchange="window.LessonHub.toggleStudentAutoMylist(this.checked)" />
            <span>🔄 この生徒は授業単語をマイリスト『授業で習った言葉』へ<strong>自動追加する</strong>（ハイブリッド設定）</span>
          </label>
        </div>

        <!-- Pen-Tablet Live Whiteboard Canvas -->
        <div class="lh-wb-container" id="lh-wb-fullscreen-target">
          <div class="lh-wb-toolbar">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <button type="button" class="lh-wb-tool active" id="wb-tool-pen-black" onclick="window.LessonHub.setWbTool('pen', '#1E293B', this)">🖊️ 黒ペン</button>
              <button type="button" class="lh-wb-tool" id="wb-tool-pen-red" onclick="window.LessonHub.setWbTool('pen', '#E11D48', this)">🖊️ 赤ペン(添削)</button>
              <button type="button" class="lh-wb-tool" id="wb-tool-pen-blue" onclick="window.LessonHub.setWbTool('pen', '#0284C7', this)">🖊️ 青ペン</button>
              <button type="button" class="lh-wb-tool" id="wb-tool-pen-green" onclick="window.LessonHub.setWbTool('pen', '#059669', this)">🖊️ 緑ペン</button>
              <button type="button" class="lh-wb-tool" onclick="window.LessonHub.setWbTool('highlighter', '#FACC15', this)">🖍️ 蛍光ペン</button>
              <button type="button" class="lh-wb-tool" onclick="window.LessonHub.setWbTool('eraser', '#FFFDF9', this)">🧹 消しゴム</button>
              <select onchange="window.LessonHub.setWbSize(this.value)" style="padding:5px 8px; border-radius:8px; border:1px solid #CBD5E1; font-size:0.8rem; font-weight:700;">
                <option value="2.2">細字</option>
                <option value="3.2" selected>標準</option>
                <option value="5.5">太字</option>
                <option value="9.0">極太</option>
              </select>
              <select onchange="window.LessonHub.setWbBg(this.value)" style="padding:5px 8px; border-radius:8px; border:1px solid #CBD5E1; font-size:0.8rem; font-weight:700;">
                <option value="lined" selected>📄 横罫ノート</option>
                <option value="plain">⬜ 白紙</option>
                <option value="grid">📏 方眼グリッド</option>
                <option value="kanji">🀄 漢字練習マス</option>
              </select>
            </div>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <button type="button" class="lh-wb-action" onclick="window.LessonHub.promptStampText()">🔤 文字スタンプ</button>
              <button type="button" class="lh-wb-action" onclick="window.LessonHub.undoWb()">↩️ 戻る</button>
              <button type="button" class="lh-wb-action" onclick="window.LessonHub.redoWb()">↪️ 進む</button>
              <button type="button" class="lh-wb-action" onclick="window.LessonHub.clearWb()">🗑️ 消去</button>
              <button type="button" class="lh-wb-action" onclick="window.LessonHub.toggleWbFullscreen()">⛶ 全画面黒板</button>
            </div>
          </div>

          <div class="lh-wb-pagebar">
            <div id="wb-page-pills" style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;"></div>
            <div style="display:flex; align-items:center; gap:10px;">
              <span id="wb-input-status" style="font-size:0.76rem; color:#1486AD; font-weight:700;">🖊️ ペンタブ・マウス・タッチ対応（筆圧感知ON）</span>
              ${activeAnnotatingDiaryId ? `<button type="button" class="lh-primary-btn" style="background:#E11D48;" onclick="window.LessonHub.saveAnnotatedDiaryFromWb()">🌸 赤ペン添削した画像を生徒の日記へ返却する</button>` : ''}
            </div>
          </div>

          <div class="lh-wb-canvas-wrap">
            <canvas id="teacher-wb-canvas" width="960" height="500"></canvas>
          </div>
        </div>

        <!-- Lesson Review Note Creator (Replaces Google Docs Copy-Paste!) -->
        <div class="lh-creator-grid">
          <div class="lh-creator-card">
            <h4 style="font-size:0.98rem; font-weight:800; color:#143D5E; margin-bottom:8px;">① 今日の新しい単語・表現（TSV または 表コピペ）</h4>
            <div style="display:flex; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
              <input type="date" id="ts-lesson-date" value="${todayIso}" class="lh-input" style="max-width:165px;" />
              <input type="text" id="ts-lesson-title" placeholder="見出し（例：買い物表現・受身形の復習）" class="lh-input" style="flex:1; min-width:220px;" />
            </div>
            <textarea id="ts-vocab-tsv" class="lh-textarea" rows="4" placeholder="ここに単語カードスキルの『Webアプリインポート用TSV』をそのまま貼り付け（1行に1単語：単語(読み) [TAB] 意味 [TAB] 例文 [TAB] 例文訳 [TAB] 使い分け）"></textarea>
          </div>

          <div class="lh-creator-card">
            <h4 style="font-size:0.98rem; font-weight:800; color:#143D5E; margin-bottom:8px;">② 文法・表現クリニック（なぜその文法じゃダメ？解説）</h4>
            <input type="text" id="ts-gram-wrong" placeholder="❌ 生徒が言った惜しい文（例：私は看護師の仕事があります）" class="lh-input" style="width:100%; margin-bottom:6px;" />
            <input type="text" id="ts-gram-correct" placeholder="⭕ 自然で正しい日本語（例：私は看護師をしています）" class="lh-input" style="width:100%; margin-bottom:6px;" />
            <textarea id="ts-gram-why" class="lh-textarea" rows="2" placeholder="💡 なぜダメなのか・正しい文法ルール解説（日本語・英語/母国語）"></textarea>
          </div>
        </div>

        <div style="margin-top:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <label style="font-size:0.84rem; font-weight:700; color:#334155; display:flex; align-items:center; gap:6px;">
            <input type="checkbox" id="ts-include-wb" checked />
            <span>上のペンタブ黒板に描いた内容も『③ 今日の板書』にセットで添付する</span>
          </label>
          <button type="button" class="lh-primary-btn" style="padding:11px 24px; font-size:0.95rem;" onclick="window.LessonHub.publishLessonReview()">
            ✨ この日の授業復習ノートを保存・生徒ページへ公開する
          </button>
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
      <button type="button" class="lh-page-pill ${i === mainWhiteboard.currentPageIdx ? 'active' : ''}" onclick="window.LessonHub.switchWbPage(${i})">
        黒板 ${i + 1}枚目
      </button>
    `).join('') + `<button type="button" class="lh-page-pill add" onclick="window.LessonHub.addWbPage()">＋ 新しい黒板ページ</button>`;
  }

  function refreshModeToggleBanner() {
    const btn = document.getElementById('btn-toggle-teacher-preview');
    if (!btn) return;
    const active = isTeacherModeActive();
    btn.innerHTML = active
      ? '🎓 生徒から見える画面に切り替える'
      : '👩‍🏫 先生モード（ペンタブ板書・復習作成）を開く';
    btn.style.background = active ? '#FFF8E8' : '#EEF7FB';
    btn.style.color = active ? '#B45309' : '#1486AD';
    btn.style.borderColor = active ? '#F0D488' : '#80BFE0';
  }

  function renderAllHubViews() {
    refreshModeToggleBanner();
    renderTeacherStudioPanel();
    renderLessonReviewSection();
    renderHomeworkSection();
    if (typeof window.updateProfileUI === 'function') {
      window.updateProfileUI();
    }
  }

  // =========================================================================
  // 🌐 PUBLIC API ON window.LessonHub
  // =========================================================================
  window.LessonHub = {
    init() {
      renderAllHubViews();
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (params.get('studio') === '1') {
        previewRoleOverride = 'teacher';
        renderAllHubViews();
      }
      if (tabParam && typeof window.switchMypageTab === 'function') {
        window.switchMypageTab(tabParam);
      }
    },

    toggleTeacherPreview() {
      previewRoleOverride = isTeacherModeActive() ? 'student' : 'teacher';
      renderAllHubViews();
      if (isTeacherModeActive()) {
        showHubToast('👩‍🏫 先生スタジオ（ペンタブ黒板・復習ノート作成）を開きました！');
      } else {
        showHubToast('🎓 生徒目線のマイページ表示に切り替えました');
      }
    },

    changeTeacherTargetStudent(stId) {
      teacherSelectedStudentId = stId;
      selectedReviewId = null;
      renderAllHubViews();
    },

    toggleStudentAutoMylist(checked) {
      const stId = getTargetStudentId();
      setAutoAddClassMylistEnabled(stId, checked);
      renderLessonReviewSection();
      showHubToast(checked
        ? '🔄 この生徒の自動マイリスト追加を ON にしました'
        : '⭐ この生徒を手動セレクト追加モード（OFF）にしました');
    },

    selectReview(revId) {
      selectedReviewId = revId;
      activeBoardSlideIdx = 0;
      expandedVocabIdxSet = new Set([0]);
      renderLessonReviewSection();
    },

    switchReviewSubTab(subTab) {
      activeReviewSubTab = subTab;
      renderLessonReviewSection();
    },

    searchReviews(q) {
      reviewSearchQuery = q;
      renderLessonReviewSection();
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
      const res = addWordToStudentClassMylist(stId, rev.vocab[idx]);
      renderLessonReviewSection();
      if (typeof window.updateProfileUI === 'function') window.updateProfileUI();
      showHubToast(res.added
        ? `★「${rev.vocab[idx].word}」をマイリスト『授業で習った言葉』に追加しました！`
        : `✓「${rev.vocab[idx].word}」は既に追加済みのため最新情報に更新しました（重複なし）`);
    },

    addAllCurrentVocabToMylist() {
      const stId = getTargetStudentId();
      const revs = getReviews(stId);
      const rev = revs.find(r => r.id === selectedReviewId);
      if (!rev || !Array.isArray(rev.vocab)) return;
      let addedCount = 0;
      rev.vocab.forEach(v => {
        const res = addWordToStudentClassMylist(stId, v);
        if (res.added) addedCount++;
      });
      renderLessonReviewSection();
      if (typeof window.updateProfileUI === 'function') window.updateProfileUI();
      showHubToast(`📥 ${addedCount} 語をフラッシュカード『授業で習った言葉』へ重複なしで一括追加しました！`);
    },

    // ---- Whiteboard Controls ----
    setWbTool(tool, color, btnEl) {
      mainWhiteboard.tool = tool;
      mainWhiteboard.color = color;
      document.querySelectorAll('.lh-wb-tool').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
    },

    setWbSize(val) {
      mainWhiteboard.baseSize = parseFloat(val) || 3.2;
    },

    setWbBg(style) {
      mainWhiteboard.saveCurrentPageSnapshot();
      mainWhiteboard.bgStyle = style;
      mainWhiteboard.drawBackgroundAndRestore();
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

    publishLessonReview() {
      const stId = getTargetStudentId();
      const dateVal = (document.getElementById('ts-lesson-date')?.value || new Date().toISOString().slice(0, 10)).trim();
      const titleVal = (document.getElementById('ts-lesson-title')?.value || '').trim();
      const tsvVal = document.getElementById('ts-vocab-tsv')?.value || '';
      const gWrong = (document.getElementById('ts-gram-wrong')?.value || '').trim();
      const gCorrect = (document.getElementById('ts-gram-correct')?.value || '').trim();
      const gWhy = (document.getElementById('ts-gram-why')?.value || '').trim();
      const includeWb = !!document.getElementById('ts-include-wb')?.checked;

      const parsedVocab = parseTeacherVocabInput(tsvVal);
      const grammarList = (gWrong && gCorrect) ? [{ wrong: gWrong, correct: gCorrect, whyJa: gWhy || '自然な表現への言い換えポイントです。', whySub: '' }] : [];
      const boards = includeWb ? mainWhiteboard.exportAllNonEmptyPages() : [];

      if (parsedVocab.length === 0 && grammarList.length === 0 && boards.length === 0) {
        showHubToast('⚠️ 単語・文法解説・板書のいずれか1つ以上を入力してください');
        return;
      }

      const autoTitle = titleVal || (parsedVocab.slice(0, 3).map(v => v.word).join('・') || `${dateVal} のレッスン復習`);
      const newRev = {
        id: 'rev_' + Date.now(),
        date: dateVal,
        title: autoTitle,
        tags: parsedVocab.slice(0, 4).map(v => v.word),
        vocab: parsedVocab,
        grammar: grammarList,
        boards: boards
      };

      const revs = getReviews(stId);
      revs.unshift(newRev);
      saveReviews(stId, revs);

      // Hybrid Auto-Add check!
      let autoAddedMsg = '';
      if (isAutoAddClassMylistEnabled(stId) && parsedVocab.length > 0) {
        let count = 0;
        parsedVocab.forEach(v => {
          if (addWordToStudentClassMylist(stId, v).added) count++;
        });
        autoAddedMsg = `（自動追加ONのため ${count} 語を『授業で習った言葉』へ自動登録しました！）`;
      }

      // Auto-generate a quick homework quiz if vocab >= 2
      if (parsedVocab.length >= 2) {
        const hwList = getHomeworkList(stId);
        const quizQuestions = parsedVocab.slice(0, 4).map((v, idx, arr) => {
          const distractors = arr.filter((_, i) => i !== idx).map(x => x.word);
          while (distractors.length < 3) distractors.push(['割り勘', '習い事', '待受', '同居'][distractors.length]);
          const choices = [v.word, ...distractors.slice(0, 3)];
          return {
            q: `次の意味を表す日本語はどれですか？「${v.native || v.en}」`,
            choices: choices,
            answer: 0,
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

      selectedReviewId = newRev.id;
      activeReviewSubTab = parsedVocab.length > 0 ? 'vocab' : (grammarList.length > 0 ? 'grammar' : 'board');
      renderAllHubViews();
      if (typeof window.switchMypageTab === 'function') {
        window.switchMypageTab('review');
      }
      showHubToast(`✨ ${dateVal} の授業復習ノートを公開しました！${autoAddedMsg}`);
    },

    // ---- Homework & Diary Handlers ----
    switchHomeworkSubTab(sub) {
      activeHomeworkSubTab = sub;
      renderHomeworkSection();
    },

    selectQuizChoice(hwId, qIdx, cIdx) {
      if (!activeQuizState[hwId]) activeQuizState[hwId] = { answers: {}, submitted: false };
      activeQuizState[hwId].answers[qIdx] = cIdx;
      renderHomeworkSection();
    },

    submitMiniQuiz(hwId) {
      const stId = getTargetStudentId();
      const hwList = getHomeworkList(stId);
      const hw = hwList.find(h => h.id === hwId);
      if (!hw || !hw.questions) return;

      if (!activeQuizState[hwId]) activeQuizState[hwId] = { answers: {}, submitted: false };
      activeQuizState[hwId].submitted = true;

      let correct = 0;
      hw.questions.forEach((q, idx) => {
        if (activeQuizState[hwId].answers[idx] === q.answer) correct++;
      });
      hw.completed = true;
      hw.score = `${correct} / ${hw.questions.length} 問正解`;
      hw.completedAt = new Date().toISOString();
      saveHomeworkList(stId, hwList);

      renderAllHubViews();
      showHubToast(`🎉 宿題クリア！スコア：${hw.score}（先生画面にも完了通知されました）`);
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
      const dateStr = new Date().toISOString().slice(0, 10);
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
      diaries.unshift(entry);
      saveDiaries(stId, diaries);

      // Mark diary homework prompt done if present
      const hwList = getHomeworkList(stId);
      hwList.forEach(h => { if (h.type === 'diary_task') h.completed = true; });
      saveHomeworkList(stId, hwList);

      renderAllHubViews();
      showHubToast('📤 先生に日記を提出しました！');
    },

    openDiaryInWhiteboard(diaryId) {
      const stId = getTargetStudentId();
      const diaries = getDiaries(stId);
      const d = diaries.find(x => x.id === diaryId);
      if (!d || !d.photoDataUrl) return;
      activeAnnotatingDiaryId = diaryId;
      previewRoleOverride = 'teacher';
      renderAllHubViews();
      mainWhiteboard.tool = 'pen';
      mainWhiteboard.color = '#E11D48';
      mainWhiteboard.loadImageDataUrl(d.photoDataUrl);
      document.getElementById('teacher-studio-panel')?.scrollIntoView({ behavior: 'smooth' });
      showHubToast('🖊️ 生徒の手書きノートを黒板に読み込みました！赤ペンで添削して返却ボタンを押してください');
    },

    saveAnnotatedDiaryFromWb() {
      if (!activeAnnotatingDiaryId) return;
      const stId = getTargetStudentId();
      const diaries = getDiaries(stId);
      const d = diaries.find(x => x.id === activeAnnotatingDiaryId);
      if (!d) return;
      mainWhiteboard.saveCurrentPageSnapshot();
      d.teacherAnnotatedDataUrl = mainWhiteboard.pages[mainWhiteboard.currentPageIdx];
      d.status = 'reviewed';
      const comment = prompt('生徒へのひとことコメント（任意）：', d.teacherComment || '手書きで丁寧に書けていますね🌸 赤ペン部分だけ確認してみてください！');
      if (comment !== null) d.teacherComment = comment;
      d.stamp = '🌸 先生の赤ペン添削済！';
      activeAnnotatingDiaryId = null;
      saveDiaries(stId, diaries);
      renderAllHubViews();
      showHubToast('🌸 赤ペン添削画像つきで生徒の日記帳へ返却しました！');
    },

    quickReplyDiary(diaryId) {
      const stId = getTargetStudentId();
      const diaries = getDiaries(stId);
      const d = diaries.find(x => x.id === diaryId);
      if (!d) return;
      const corr = prompt('⭕ 自然な日本語（添削後の文）を入力してください：', d.teacherCorrectedText || d.studentText || '');
      if (corr === null) return;
      const comm = prompt('👩‍🏫 先生からの文法解説・コメントを入力してください：', d.teacherComment || 'よく書けています！さらに自然な言い方を添えました🌸');
      if (comm === null) return;
      d.teacherCorrectedText = corr;
      d.teacherComment = comm;
      d.status = 'reviewed';
      d.stamp = '🌸 たいへんよくできました！';
      saveDiaries(stId, diaries);
      renderAllHubViews();
      showHubToast('🌸 添削とコメントを生徒の日記帳へ返却しました！');
    }
  };

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => window.LessonHub.init(), 60);
  });
})();
