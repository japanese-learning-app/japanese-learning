// Haku-sensei's Japanese Flashcards App Logic
// State management, multi-language switching, 3D card flipping, TTS speech, Quiz mode, Mylist, and Admin batch import

(function() {
  // 🛡️ Safe localStorage reader/writer (IndexedDB overflow backed via TabitoStorage / UserProgress):
  // prevents QuotaExceededError (e.g. iPhone Safari 5MB ceiling when student vocabulary or whiteboard data grows)
  function safeLocalStorageGet(key) {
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

  function safeLocalStorageSet(key, value) {
    // Never store redundant ~3.3MB seed copy 'haku_vocab_data' in 5MB localStorage quota (seed cards always load from js/data.js; custom cards live in haku_all_custom_cards / haku_permanent_custom_archive)
    if (key === 'haku_vocab_data') {
      try { localStorage.removeItem('haku_vocab_data'); } catch (e) {}
      return false;
    }
    const activeSid = (currentStudent && currentStudent.id) ? currentStudent.id : (localStorage.getItem('haku_current_student_id') || '');
    if (window.UserProgress && typeof window.UserProgress.safeLocalSet === 'function') {
      const r = window.UserProgress.safeLocalSet(key, value, activeSid);
      return !!(r && r.ok);
    }
    try {
      if (window.TabitoStorage && typeof window.TabitoStorage.setItem === 'function' && (String(value || '').length > 50000 || key.startsWith('haku_custom_cards_') || key === 'haku_all_custom_cards' || key === 'haku_permanent_custom_archive')) {
        window.TabitoStorage.setItem(key, value, { mirrorLocalStorage: false, activeStudentId: activeSid }).catch(() => {});
      }
      localStorage.setItem(key, value);
      return true;
    } catch (e) {
      // Auto-reclaim space from redundant caches (persisting to IndexedDB first!) and retry once
      if (window.TabitoStorage && typeof window.TabitoStorage.evictRedundantLocalStorage === 'function') {
        window.TabitoStorage.evictRedundantLocalStorage(activeSid);
      } else {
        try { localStorage.removeItem('haku_vocab_data'); } catch (_) {}
        try { localStorage.removeItem('haku_lost_cards_report'); } catch (_) {}
      }
      try {
        localStorage.setItem(key, value);
        return true;
      } catch (e2) {
        if (window.TabitoStorage && typeof window.TabitoStorage.setItem === 'function') {
          window.TabitoStorage.setItem(key, value, { mirrorLocalStorage: false, activeStudentId: activeSid }).catch(() => {});
          try { localStorage.removeItem(key); } catch (_) {}
          return true;
        }
        console.warn('[Storage Quota Guard] Skipped writing', key, e2 && e2.message);
        return false;
      }
    }
  }

  // --- State ---
  let vocabList = [];
  let students = [];
  let currentStudent = null; // null represents Guest
  let currentLang = 'en'; // default en, switches automatically per student
  let currentDeckFilter = 'all'; // 'all' (shared) or 'mine' (student specific)
  let currentCategory = 'all';
  let isReverseMode = true; // true (default): Front is Native Language + English, Back is Japanese; false: Front is Japanese
  let isCardFlipped = false;
  let currentIndex = 0;
  let currentJlptDeckLevel = 'N5'; // Selected JLPT level when playing JLPT deck
  let activeDeck = [];
  let isSearchStudyMode = false; // true when studying a specific word clicked from search results
  let isMylistStudyMode = false; // true when studying cards initiated from My List
  let mylistSet = new Set(); // store card IDs in mylist
  let mylistSortOrder = localStorage.getItem('haku_mylist_sort_order') || 'newest'; // 'newest', 'oldest', 'gojuon', 'unlearned', 'random'
  let knownSet = new Set(); // store cards marked as learned
  let isFuriganaEnabled = localStorage.getItem('haku_furigana_enabled') !== 'false'; // default true
  let isAutoAudioEnabled = localStorage.getItem('haku_auto_audio_enabled') === 'true'; // default false
  let autoAudioTimer = null; // timer for debounce / chaining

  // --- Firebase Cloud Sync Configuration ---
  const firebaseConfig = {
    apiKey: "AIzaSyBNsrBL1xRErsuOHgvI7xNs15cai-auoSE",
    authDomain: "japanese-learning-e8a53.firebaseapp.com",
    projectId: "japanese-learning-e8a53",
    storageBucket: "japanese-learning-e8a53.firebasestorage.app",
    messagingSenderId: "1052063287116",
    appId: "1:1052063287116:web:7ccf89640419c489a3f1e9"
  };

  let fbApp = null;
  let fbAuth = null;
  let fbDb = null;
  let isFirebaseReady = false;

  try {
    if (window.firebase) {
      fbApp = firebase.initializeApp(firebaseConfig);
      fbAuth = firebase.auth();
      fbDb = firebase.firestore();
      isFirebaseReady = true;
      console.log('Firebase Cloud Database initialized successfully! ☁️✨');
    }
  } catch (err) {
    console.warn('Firebase init warning:', err);
  }

  // --- Quiz State ---
  let quizPool = [];
  let quizIndex = 0;
  let quizCurrentQuestion = null;
  let quizScore = 0;

  // Fisher-Yates uniform shuffle helper
  function shuffleArray(array) {
    if (!array || !array.length) return [];
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // --- High-Fidelity TTS Speech Engine ---
  // Converts kanji sentences to pure furigana readings using <ruby><rt>furigana</rt></ruby> tags,
  // ensuring the browser's speech synthesizer never misreads words like 二重価格.
  function cleanJapaneseForSpeech(text) {
    if (!text) return '';
    let s = String(text).trim();
    // If the entire text is enclosed in parentheses, unwrap it first so it doesn't get erased
    s = s.replace(/^[（\(\[【](.*?)[）\)\]】]$/, '$1').trim();
    // 1. Remove <rt> and <rp> ruby tags so the original natural kanji text is retained intact.
    // (Inserting spaces around furigana breaks morphological parsing, causing particles like 'は' to be mispronounced as 'ha' instead of 'wa'!)
    s = s.replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '');
    s = s.replace(/<rp[^>]*>[\s\S]*?<\/rp>/gi, '');
    // 2. Replace <br> tags with natural sentence pauses (。)
    s = s.replace(/<br\s*\/?>/gi, '。');
    // 3. Remove all remaining HTML tags without inserting spaces between kanji and particles
    s = s.replace(/<[^>]+>/g, '');
    // 4. Strip speaker labels like A: or B:
    s = s.replace(/^[ABａｂＡＢ][:：]\s*/g, '');
    s = s.replace(/[。、!?！？]\s*[ABａｂＡＢ][:：]\s*/g, '。');
    // 5. Remove parenthetical readings from longer sentences (e.g. "信号（しんごう）を渡る" -> "信号を渡る")
    // but ONLY if there is text remaining outside the parentheses!
    const stripped = s.replace(/[（\(][\u3040-\u309F\u30A0-\u30FF・ー\s、。]+[）\)]/g, '');
    if (stripped.trim().length > 0) {
      s = stripped;
    } else {
      // It was purely a reading like (ねこ), strip only the bracket characters!
      s = s.replace(/[（\(\)）]/g, '');
    }
    // 5b. Strip any foreign translations appended after Japanese punctuation (e.g. English, Hangul, French, or Chinese text)
    // ONLY if the trailing part contains NO hiragana/katakana (so Japanese 2nd sentences like "日本語の学生です。" are NEVER cut!)
    s = s.replace(/([。！？])\s*([a-zA-Z\u00C0-\u024F\uAC00-\uD7A3][\s\S]*)$/, (m, punc, rest) => /[\u3040-\u30FF]/.test(rest) ? m : punc);
    s = s.replace(/([。！？])\s*([\u4e00-\u9fff]{3,}[\s\S]*)$/, (m, punc, rest) => /[\u3040-\u30FF]/.test(rest) ? m : punc);
    // 6. Clean duplicate punctuation and extra spaces
    s = s.replace(/[。]+/g, '。');
    return s.replace(/\s+/g, ' ').trim();
  }

  const MIDORI_NEW_CARD_IDS = [
    'card_midori_yoichi', 'card_midori_jiyuu', 'card_midori_tanoshimu', 'card_midori_oukasuru',
    'card_midori_kougeki', 'card_midori_tsuuchi', 'card_midori_shitsurei', 'card_midori_shitauchi',
    'card_midori_kazoekirenai', 'card_midori_iyanaomoi', 'card_midori_ekiin', 'card_midori_taidogawarui',
    'card_midori_eikyou', 'card_midori_tanseina', 'card_midori_kaodachi', 'card_midori_soudanninoru',
    'card_midori_furinosuru', 'card_midori_nisemono', 'card_midori_honmono', 'card_midori_sagi',
    'card_midori_kuyashii', 'card_midori_kiriganai', 'card_midori_haragatatsu', 'card_midori_mukatsuku',
    'card_midori_sewawosuru', 'card_midori_shugyou', 'card_midori_mukiau', 'card_midori_ajitsuke',
    'card_midori_mukumu', 'card_midori_panpan', 'card_midori_jojoni', 'card_midori_fuyasu',
    'card_midori_kobushi', 'card_midori_bai', 'card_midori_hiwotoosu', 'card_midori_atsukau',
    'card_midori_komugiko', 'card_midori_mezurashii', 'card_midori_ijou', 'card_midori_ika',
    'card_midori_enki', 'card_midori_teiji', 'card_midori_idensuru', 'card_midori_nenreikakunin',
    'card_midori_mibunshou', 'card_midori_kaoiro', 'card_midori_saikon', 'card_midori_burikko',
    'card_midori_tsukiai', 'card_midori_toshigahanareteiru'
  ];

    const MIDORI_CURATED_CARDS = [
  {
    "id": "card_midori_yoichi",
    "word": "夜市",
    "reading": "よいち",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "night market",
      "ja": "夜市",
      "zh_TW": "夜市",
      "zh_CN": "夜市",
      "ko": "야시장",
      "zh_HK": "夜市",
      "fr": "marché de nuit"
    },
    "example": {
      "ja": "<ruby>台湾<rt>たいわん</rt></ruby>に<ruby>行<rt>い</rt></ruby>ったら、<ruby>毎晩<rt>まいばん</rt></ruby><ruby>夜市<rt>よいち</rt></ruby>でおいしいものを<ruby>食<rt>た</rt></ruby>べたいです。",
      "en": "If I go to Taiwan, I want to eat delicious food at the night market every night.",
      "zh_TW": "去台灣的話，想每晚都在夜市吃美食。",
      "zh_CN": "去台湾的话，想每晚都在夜市吃美食。",
      "ko": "대만에 가면 매일 밤 야시장에서 맛있는 음식을 먹고 싶어요.",
      "zh_HK": "去台灣嘅話，想每晚都喺夜市食好嘢。",
      "fr": "Si je vais à Taïwan, je veux manger de la bonne nourriture au marché de nuit tous les soirs."
    },
    "related": "よいち（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_jiyuu",
    "word": "自由",
    "reading": "じゆう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "freedom / free",
      "ja": "自由",
      "zh_TW": "自由",
      "zh_CN": "自由",
      "ko": "자유",
      "zh_HK": "自由",
      "fr": "liberté / libre"
    },
    "example": {
      "ja": "<ruby>週末<rt>しゅうまつ</rt></ruby>は<ruby>時間<rt>じかん</rt></ruby>が<ruby>自由<rt>じゆう</rt></ruby>にあるので、<ruby>好<rt>す</rt></ruby>きな<ruby>映画<rt>えいが</rt></ruby>を<ruby>見<rt>み</rt></ruby>ます。",
      "en": "I have free time on the weekend, so I watch my favorite movies.",
      "zh_TW": "週末時間很自由，所以我會看喜歡的電影。",
      "zh_CN": "周末时间很自由，所以我看喜欢的电影。",
      "ko": "주말에는 시간이 자유로워서 좋아하는 영화를 봐요.",
      "zh_HK": "週末時間好自由，所以我會睇鍾意嘅電影。",
      "fr": "Le week-end, j'ai du temps libre, donc je regarde mes films préférés."
    },
    "related": "じゆう（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_tanoshimu",
    "word": "楽しむ",
    "reading": "たのしむ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to enjoy / to have fun",
      "ja": "楽しむ",
      "zh_TW": "享受、盡情體驗",
      "zh_CN": "享受、尽情体验",
      "ko": "즐기다",
      "zh_HK": "享受、盡情體驗",
      "fr": "profiter / s'amuser"
    },
    "example": {
      "ja": "<ruby>日本<rt>にほん</rt></ruby>での<ruby>旅行<rt>りょこう</rt></ruby>を<ruby>心<rt>こころ</rt></ruby>から<ruby>楽<rt>たの</rt></ruby>しんでいます。",
      "en": "I am enjoying my trip in Japan from the bottom of my heart.",
      "zh_TW": "我打從心底享受在日本的旅行。",
      "zh_CN": "我由衷地享受在日本的旅行。",
      "ko": "일본 여행을 진심으로 즐기고 있습니다.",
      "zh_HK": "我由心咁享受喺日本嘅旅行。",
      "fr": "Je profite pleinement de mon voyage au Japon."
    },
    "related": "たのしむ（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_oukasuru",
    "word": "謳歌する",
    "reading": "おうかする",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to celebrate / to enjoy to the fullest",
      "ja": "謳歌する",
      "zh_TW": "謳歌、盡情享受",
      "zh_CN": "讴歌、尽情享受",
      "ko": "구가하다 / 마음껏 누리다",
      "zh_HK": "謳歌、盡情享受",
      "fr": "célébrer / profiter pleinement"
    },
    "example": {
      "ja": "<ruby>若<rt>わか</rt></ruby>い<ruby>人<rt>ひと</rt></ruby>たちが<ruby>大学<rt>だいがく</rt></ruby><ruby>生活<rt>せいかつ</rt></ruby>を<ruby>謳歌<rt>おうか</rt></ruby>しています。",
      "en": "Young people are enjoying their university life to the fullest.",
      "zh_TW": "年輕人們正在盡情享受大學生活。",
      "zh_CN": "年轻人们正在尽情享受大学生活。",
      "ko": "젊은이들이 대학 생활을 마음껏 누리고 있습니다.",
      "zh_HK": "年輕人正喺度盡情享受大學生活。",
      "fr": "Les jeunes profitent pleinement de leur vie universitaire."
    },
    "related": "おうかする（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_kougeki",
    "word": "攻撃",
    "reading": "こうげき",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "attack / offensive",
      "ja": "攻撃",
      "zh_TW": "攻擊",
      "zh_CN": "攻击",
      "ko": "공격",
      "zh_HK": "攻擊",
      "fr": "attaque / offensive"
    },
    "example": {
      "ja": "ネット<ruby>上<rt>じょう</rt></ruby>で<ruby>他人<rt>たにん</rt></ruby>を<ruby>攻撃<rt>こうげき</rt></ruby>するのはやめましょう。",
      "en": "Let's avoid attacking other people on the internet.",
      "zh_TW": "請不要在網路上攻擊他人。",
      "zh_CN": "请不要在网络上攻击他人。",
      "ko": "인터넷에서 다른 사람을 공격하는 것은 그만둡시다.",
      "zh_HK": "請唔好喺網上攻擊其他人。",
      "fr": "Évitons d'attaquer les autres sur Internet."
    },
    "related": "こうげき（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_tsuuchi",
    "word": "通知",
    "reading": "つうち",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "notification / notice",
      "ja": "通知",
      "zh_TW": "通知、推播提醒",
      "zh_CN": "通知、推送提醒",
      "ko": "알림 / 통지",
      "zh_HK": "通知、推播提醒",
      "fr": "notification / avis"
    },
    "example": {
      "ja": "スマホに<ruby>新<rt>あたら</rt></ruby>しいメッセージの<ruby>通知<rt>つうち</rt></ruby>が<ruby>届<rt>とど</rt></ruby>きました。",
      "en": "A notification for a new message arrived on my smartphone.",
      "zh_TW": "手機收到了新訊息的通知。",
      "zh_CN": "手机收到了新消息的通知。",
      "ko": "스마트폰에 새 메시지 알림이 도착했습니다.",
      "zh_HK": "手機收到咗新訊息嘅通知。",
      "fr": "Une notification pour un nouveau message est arrivée sur mon smartphone."
    },
    "related": "つうち（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_shitsurei",
    "word": "失礼",
    "reading": "しつれい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "rude / discourteous",
      "ja": "失礼",
      "zh_TW": "失禮、不禮貌",
      "zh_CN": "失礼、不礼貌",
      "ko": "실례 / 무례함",
      "zh_HK": "失禮、不禮貌",
      "fr": "impoli / impolitesse"
    },
    "example": {
      "ja": "ご<ruby>挨拶<rt>あいさつ</rt></ruby>をしないのは、お<ruby>相手<rt>あいて</rt></ruby>に<ruby>対<rt>たい</rt></ruby>して<ruby>失礼<rt>しつれい</rt></ruby>です。",
      "en": "Not greeting someone is rude to that person.",
      "zh_TW": "不打招呼對對方是很失禮的。",
      "zh_CN": "不打招呼对对方是很失礼的。",
      "ko": "인사를 하지 않는 것은 상대방에 대해 실례입니다.",
      "zh_HK": "唔打招呼對對方係好失禮嘅。",
      "fr": "Ne pas saluer quelqu'un est impoli envers cette personne."
    },
    "related": "しつれい（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_shitauchi",
    "word": "舌打ち",
    "reading": "したうち",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "clicking one's tongue / tut-tutting",
      "ja": "舌打ち",
      "zh_TW": "嘖舌、彈舌",
      "zh_CN": "咂嘴、弹舌",
      "ko": "혀를 차다",
      "zh_HK": "嘖舌、彈舌",
      "fr": "claquement de langue"
    },
    "example": {
      "ja": "<ruby>彼<rt>かれ</rt></ruby>はイライラして、<ruby>思<rt>おも</rt></ruby>わず<ruby>舌打<rt>したう</rt></ruby>ちをしました。",
      "en": "He was frustrated and clicked his tongue without thinking.",
      "zh_TW": "他焦躁不安地忍不住嘖了舌。",
      "zh_CN": "他焦躁不安地忍不住咂了嘴。",
      "ko": "그는 짜증이 나서 무심코 혀를 찼습니다.",
      "zh_HK": "佢好焦躁咁忍唔住嘖咗一聲。",
      "fr": "Énervé, il a claqué de la langue sans s'en rendre compte."
    },
    "related": "したうち（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_kazoekirenai",
    "word": "数えきれないほど",
    "reading": "かぞえきれないほど",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "countless / innumerable",
      "ja": "数えきれないほど",
      "zh_TW": "數不清、不計其數",
      "zh_CN": "数不清、不计其数",
      "ko": "셀 수 없을 정도로",
      "zh_HK": "數唔清、不計其數",
      "fr": "innombrable / sans nombre"
    },
    "example": {
      "ja": "この<ruby>街<rt>まち</rt></ruby>には、<ruby>数<rt>かぞ</rt></ruby>えきれないほどの<ruby>魅力<rt>みりょく</rt></ruby>があります。",
      "en": "This city has countless charms.",
      "zh_TW": "這座城市有數不清的魅力。",
      "zh_CN": "这座城市有数不清的魅力。",
      "ko": "이 도시에는 셀 수 없을 정도로 많은 매력이 있습니다.",
      "zh_HK": "呢個城市有數唔清嘅魅力。",
      "fr": "Cette ville a d'innombrables charmes."
    },
    "related": "かぞえきれないほど（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_iyanaomoi",
    "word": "嫌な思いをする",
    "reading": "いやなおもいをする",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to have an unpleasant experience",
      "ja": "嫌な思いをする",
      "zh_TW": "感到不愉快、遭遇不快",
      "zh_CN": "感到不愉快、遭遇不快",
      "ko": "불쾌한 일을 겪다",
      "zh_HK": "感到不愉快、遭遇不快",
      "fr": "passer un mauvais moment / vivre une mauvaise expérience"
    },
    "example": {
      "ja": "<ruby>失礼<rt>しつれい</rt></ruby>なことを<ruby>言<rt>い</rt></ruby>われて、とても<ruby>嫌<rt>いや</rt></ruby>な<ruby>思<rt>おも</rt></ruby>いをしました。",
      "en": "Being told something rude gave me a very unpleasant experience.",
      "zh_TW": "被說了失禮的話，心裡感到非常不愉快。",
      "zh_CN": "被说了失礼的话，心里感到非常不愉快。",
      "ko": "무례한 말을 들어서 매우 불쾌한 기분이 들었습니다.",
      "zh_HK": "被講咗失禮嘅說話，心裏面覺得好唔舒服。",
      "fr": "On m'a dit des choses impolies, ce qui m'a mis très mal à l'aise."
    },
    "related": "いやなおもいをする（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_ekiin",
    "word": "駅員",
    "reading": "えきいん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "station staff",
      "ja": "駅員",
      "zh_TW": "站務員、車站工作人員",
      "zh_CN": "站务员、车站工作人员",
      "ko": "역무원",
      "zh_HK": "站務員、車站工作人員",
      "fr": "employé de gare"
    },
    "example": {
      "ja": "<ruby>道<rt>みち</rt></ruby>が<ruby>分<rt>わ</rt></ruby>からなかったので、<ruby>駅員<rt>えきいん</rt></ruby>さんに<ruby>尋<rt>たず</rt></ruby>ねました。",
      "en": "I didn't know the way, so I asked the station staff.",
      "zh_TW": "因為不知道路，所以向站務員詢問了。",
      "zh_CN": "因为不知道路，所以向站务员询问了。",
      "ko": "길을 몰라서 역무원에게 물어보았습니다.",
      "zh_HK": "因為唔識路，所以向站務員問路。",
      "fr": "Comme je ne connaissais pas le chemin, j'ai demandé à l'employé de gare."
    },
    "related": "えきいん（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_taidogawarui",
    "word": "態度が悪い",
    "reading": "たいどがわるい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "bad attitude / poor manners",
      "ja": "態度が悪い",
      "zh_TW": "態度惡劣、態度差",
      "zh_CN": "态度恶劣、态度差",
      "ko": "태도가 나쁘다",
      "zh_HK": "態度惡劣、態度差",
      "fr": "mauvaise attitude / mauvaise conduite"
    },
    "example": {
      "ja": "<ruby>店員<rt>てんいん</rt></ruby>の<ruby>態度<rt>たいど</rt></ruby>が<ruby>悪<rt>わる</rt></ruby>くて、<ruby>少<rt>すこ</rt></ruby>しがっかりしました。",
      "en": "The store clerk had a bad attitude, which was a bit disappointing.",
      "zh_TW": "店員的態度很差，讓人有點失望。",
      "zh_CN": "店员的态度很差，让人有点失望。",
      "ko": "점원의 태도가 나빠서 조금 실망했습니다.",
      "zh_HK": "店員嘅態度好差，令人有啲失望。",
      "fr": "L'employé avait une mauvaise attitude, ce qui était un peu décevant."
    },
    "related": "たいどがわるい（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_eikyou",
    "word": "影響",
    "reading": "えいきょう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "influence / effect",
      "ja": "影響",
      "zh_TW": "影響",
      "zh_CN": "影响",
      "ko": "영향",
      "zh_HK": "影響",
      "fr": "influence / effet"
    },
    "example": {
      "ja": "<ruby>先生<rt>せんせい</rt></ruby>の<ruby>優<rt>やさ</rt></ruby>しい<ruby>言葉<rt>ことば</rt></ruby>が、<ruby>私<rt>わたし</rt></ruby>の<ruby>将来<rt>しょうらい</rt></ruby>に<ruby>大<rt>おお</rt></ruby>きな<ruby>影響<rt>えいきょう</rt></ruby>を<ruby>与<rt>あた</rt></ruby>えました。",
      "en": "The teacher's gentle words had a great impact on my future.",
      "zh_TW": "老師溫柔的話語，對我的未來產生了很大的影響。",
      "zh_CN": "老师温柔的话语，对我的未来产生了很大的影响。",
      "ko": "선생님의 다정한 말씀이 제 미래에 큰 영향을 주었습니다.",
      "zh_HK": "老師溫柔嘅說話對我嘅未來產生咗好大嘅影響。",
      "fr": "Les paroles douces du professeur ont eu une grande influence sur mon avenir."
    },
    "related": "えいきょう（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_tanseina",
    "word": "端正な",
    "reading": "たんせいな",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "handsome / well-featured",
      "ja": "端正な",
      "zh_TW": "端正的、秀麗的",
      "zh_CN": "端正的、秀丽的",
      "ko": "단정한 / 준수한",
      "zh_HK": "端正的、秀麗的",
      "fr": "régulier / bien proportionné"
    },
    "example": {
      "ja": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>端正<rt>たんせい</rt></ruby>な<ruby>顔立<rt>かおだ</rt></ruby>ちをしていて、とても<ruby>人気<rt>にんき</rt></ruby>があります。",
      "en": "He has handsome, neat facial features and is very popular.",
      "zh_TW": "他長著端正清秀的五官，非常受歡迎。",
      "zh_CN": "他长着端正清秀的五官，非常受欢迎。",
      "ko": "그는 이목구비가 반듯해서 인기가 아주 많습니다.",
      "zh_HK": "佢生得五官端正清秀，非常受歡迎。",
      "fr": "Il a des traits réguliers et harmonieux, et il est très populaire."
    },
    "related": "たんせいな（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_kaodachi",
    "word": "顔立ち",
    "reading": "かおだち",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "facial features / looks",
      "ja": "顔立ち",
      "zh_TW": "五官容貌、長相",
      "zh_CN": "五官容貌、长相",
      "ko": "생김새 / 이목구비",
      "zh_HK": "五官容貌、長相",
      "fr": "traits du visage / physionomie"
    },
    "example": {
      "ja": "<ruby>彼女<rt>かのじょ</rt></ruby>は、お<ruby>母<rt>かあ</rt></ruby>さんにとてもよく<ruby>似<rt>に</rt></ruby>た<ruby>美<rt>うつく</rt></ruby>しい<ruby>顔立<rt>かおだ</rt></ruby>ちをしています。",
      "en": "She has beautiful facial features that closely resemble her mother's.",
      "zh_TW": "她有著與母親非常相像的美麗容貌。",
      "zh_CN": "她有着与母亲非常相像的美丽容貌。",
      "ko": "그녀는 어머니를 꼭 닮은 아름다운 생김새를 지니고 있습니다.",
      "zh_HK": "佢生得同媽媽非常似，有一張美麗嘅面孔。",
      "fr": "Elle a de beaux traits qui ressemblent beaucoup à ceux de sa mère."
    },
    "related": "かおだち（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_soudanninoru",
    "word": "相談に乗る",
    "reading": "そうだんにのる",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to give advice / to consult with",
      "ja": "相談に乗る",
      "zh_TW": "傾聽並給予建議、接受諮詢",
      "zh_CN": "倾听并给予建议、接受咨询",
      "ko": "상담에 응하다 / 조언을 해주다",
      "zh_HK": "傾聽並給予建議、接受諮詢",
      "fr": "donner des conseils / être à l'écoute"
    },
    "example": {
      "ja": "<ruby>困<rt>こま</rt></ruby>ったときは、いつでも<ruby>相談<rt>そうだん</rt></ruby>に<ruby>乗<rt>の</rt></ruby>るよ。",
      "en": "Whenever you are in trouble, I'm always here to listen and help.",
      "zh_TW": "遇到困難時，我隨時都可以幫你出主意喔。",
      "zh_CN": "遇到困难时，我随时都可以帮你出主意哦。",
      "ko": "어려울 때는 언제든지 상담해 줄게.",
      "zh_HK": "遇到困難嘅時候，我隨時都可以幫你諗計㗎。",
      "fr": "Si tu as un problème, je suis toujours là pour t'écouter et te conseiller."
    },
    "related": "そうだんにのる（授業の重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
{
    "id": "card_midori_furinosuru",
    "word": "〜のふりをする",
    "reading": "〜のふりをする",
    "meaning": {
      "ja": "〜のふりをする（見せかける）",
      "zh_TW": "假裝……、裝作……",
      "zh_CN": "假装……、装作……",
      "en": "to pretend to be...",
      "ko": "~인 척하다",
      "zh_HK": "扮……、假裝……",
      "fr": "faire semblant de..."
    },
    "example": {
      "ja": "A: <ruby>都合<rt>つごう</rt></ruby>が<ruby>悪<rt>わる</rt></ruby>くなると、<ruby>彼<rt>かれ</rt></ruby>はいつも<ruby>聞<rt>き</rt></ruby>こえないふりをします。<br/>B: それはずるいですね。しっかり<ruby>話<rt>はな</rt></ruby>し<ruby>合<rt>あ</rt></ruby>いましょう。",
      "zh_TW": "A: 情況一不利，他總是假裝沒聽見。<br/>B: 那樣太狡猾了呢。好好跟他談談吧。",
      "zh_CN": "A: 情况一不利，他总是假装没听见。<br/>B: 那样太狡猾了呢。好好跟他谈谈吧。",
      "en": "A: Whenever things become inconvenient, he always pretends not to hear.<br/>B: That's unfair. Let's have a proper talk with him.",
      "ko": "A: 상황이 불리해지면 그는 항상 안 들리는 척을 해요.<br/>B: 그건 비겁하네요. 제대로 이야기해 봐요.",
      "zh_HK": "A: 情況一唔對路，佢就成日扮聽唔到。<br/>B: 咁樣好狡猾㗎喎。同佢好好傾下啦。",
      "fr": "A: Quand la situation se complique, il fait toujours semblant de ne pas entendre.<br/>B: C'est malhonnête. Il faut en discuter sérieusement."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_midori_nisemono",
    "word": "偽物",
    "reading": "にせもの",
    "meaning": {
      "ja": "偽物",
      "zh_TW": "仿冒品、假貨",
      "zh_CN": "假货、仿冒品",
      "en": "fake / counterfeit",
      "ko": "가짜 / 모조품",
      "zh_HK": "假嘢、冒牌貨",
      "fr": "faux / contrefaçon"
    },
    "example": {
      "ja": "A: ネットで<ruby>安<rt>やす</rt></ruby>く<ruby>買<rt>か</rt></ruby>ったブランドバッグは<ruby>偽物<rt>にせもの</rt></ruby>でした。<br/>B: ええっ、それはショックですね！<ruby>返品<rt>へんぴん</rt></ruby>できますか。",
      "zh_TW": "A: 在網路上便宜買的名牌包居然是假貨。<br/>B: 咦！那太受打擊了吧！能退貨嗎？",
      "zh_CN": "A: 在网上便宜买的名牌包居然是假货。<br/>B: 咦！那太受打击了吧！能退货吗？",
      "en": "A: The designer bag I bought cheaply online turned out to be a fake.<br/>B: What! That's shocking! Can you return it?",
      "ko": "A: 인터넷에서 싸게 산 명품 가방이 가짜였어요.<br/>B: 헉, 충격이네요! 반품은 가능한가요?",
      "zh_HK": "A: 喺網上買嘅平價名牌袋竟然係假嘢。<br/>B: 吓！咁好打擊喎！退唔退到貨呀？",
      "fr": "A: Le sac de marque acheté pas cher en ligne était une contrefaçon.<br/>B: Mince alors ! Tu peux le retourner ?"
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_midori_honmono",
    "word": "本物",
    "reading": "ほんもの",
    "meaning": {
      "ja": "本物",
      "zh_TW": "真品、正品、名副其實的",
      "zh_CN": "真品、正品",
      "en": "genuine / real thing",
      "ko": "진짜 / 정품",
      "zh_HK": "真嘢、正貨",
      "fr": "vrai / authentique"
    },
    "example": {
      "ja": "A: このダイヤモンドの<ruby>指輪<rt>ゆびわ</rt></ruby>は<ruby>鑑定書<rt>かんていしょ</rt></ruby>が<ruby>付<rt>つ</rt></ruby>いている<ruby>本物<rt>ほんもの</rt></ruby>です。<br/>B: さすが、とても<ruby>輝<rt>かがや</rt></ruby>きが<ruby>綺麗<rt>きれい</rt></ruby>ですね！",
      "zh_TW": "A: 這只鑽石戒指附有鑑定書，是真品。<br/>B: 真不愧是真品，光芒非常璀璨美麗呢！",
      "zh_CN": "A: 这只钻石戒指附有鉴定证书，是真品。<br/>B: 真不愧是真品，光芒非常璀璨美丽呢！",
      "en": "A: This diamond ring comes with a certificate and is genuine.<br/>B: As expected, the sparkle is truly gorgeous!",
      "ko": "A: 이 다이아몬드 반지는 감정서가 딸린 진짜예요.<br/>B: 역시 빛이 아주 아름답네요!",
      "zh_HK": "A: 呢隻鑽石戒指有鑑定證書，係真嘢嚟㗎。<br/>B: 果然好嘢，閃得好靚呀！",
      "fr": "A: Cette bague en diamant est authentique avec certificat.<br/>B: En effet, son éclat est magnifique !"
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_midori_sagi",
    "word": "詐欺",
    "reading": "さぎ",
    "meaning": {
      "ja": "詐欺",
      "zh_TW": "詐欺、詐騙",
      "zh_CN": "诈骗、欺诈",
      "en": "fraud / scam",
      "ko": "사기",
      "zh_HK": "騙案、詐騙",
      "fr": "escroquerie / arnaque"
    },
    "example": {
      "ja": "A: <ruby>知<rt>し</rt></ruby>らない<ruby>番号<rt>ばんごう</rt></ruby>からの<ruby>電話<rt>でんわ</rt></ruby>で、<ruby>振<rt>ふ</rt></ruby>り<ruby>込<rt>こ</rt></ruby>め<ruby>詐欺<rt>さぎ</rt></ruby>に<ruby>遭<rt>あ</rt></ruby>いそうになりました。<br/>B: <ruby>危<rt>あぶ</rt></ruby>なかったですね！すぐにお<ruby>金<rt>かね</rt></ruby>を<ruby>払<rt>はら</rt></ruby>わなくてよかったです。",
      "zh_TW": "A: 接到陌生號碼的電話，差點遇上匯款詐騙。<br/>B: 太危險了！好在沒有立刻匯錢。",
      "zh_CN": "A: 接到陌生号码的电话，差点碰上汇款诈骗。<br/>B: 太危险了！好在没有立刻转账。",
      "en": "A: I almost fell for a bank transfer scam from an unknown number.<br/>B: That was close! Good thing you didn't pay right away.",
      "ko": "A: 모르는 번호로 온 전화 때문에 보이스피싱 사기를 당할 뻔했어요.<br/>B: 위험했네요! 바로 돈을 안 보내서 다행이에요.",
      "zh_HK": "A: 接到陌生電話，爭啲中咗轉賬騙局。<br/>B: 好彩冇事！好在冇即刻過數啫。",
      "fr": "A: J'ai failli me faire arnaquer par téléphone d'un numéro inconnu.<br/>B: C'était moins une ! Heureusement que tu n'as pas payé."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_midori_kuyashii",
    "word": "悔しい",
    "reading": "くやしい",
    "meaning": {
      "ja": "悔しい（思い通りにいかず残念）",
      "zh_TW": "不甘心、懊悔",
      "zh_CN": "不甘心、懊悔",
      "en": "frustrated / regrettable",
      "ko": "분하다 / 억울하다 / 아쉽다",
      "zh_HK": "唔甘心、好懊悔",
      "fr": "frustrant / dépité"
    },
    "example": {
      "ja": "A: あと<ruby>一歩<rt>いっぽ</rt></ruby>のところで<ruby>試合<rt>しあい</rt></ruby>に<ruby>負<rt>ま</rt></ruby>けてしまい、<ruby>本当<rt>ほんとう</rt></ruby>に<ruby>悔<rt>くや</rt></ruby>しいです。<br/>B: その<ruby>悔<rt>くや</rt></ruby>しさをバネに、<ruby>次<rt>つぎ</rt></ruby>はきっと<ruby>勝<rt>か</rt></ruby>ちましょう！",
      "zh_TW": "A: 只差一步就輸掉了比賽，真的很不甘心。<br/>B: 把這份不甘心化為動力，下次一定會贏的！",
      "zh_CN": "A: 只差一步就输掉了比赛，真的很不甘心。<br/>B: 把这份不甘心化为动力，下次一定会赢的！",
      "en": "A: We lost the match by just a hair, it's so frustrating.<br/>B: Turn that frustration into strength, you'll win next time!",
      "ko": "A: 한 발자국 차이로 경기에서 져서 정말 분해요.<br/>B: 그 아쉬움을 발판 삼아 다음엔 꼭 이겨요!",
      "zh_HK": "A: 爭少少輸咗場比賽，真係好唔甘心。<br/>B: 將呢種唔甘心化為動力，下次一定贏！",
      "fr": "A: Nous avons perdu le match à un cheveu, c'est tellement rageant.<br/>B: Transforme cette déception en force pour la prochaine fois !"
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_midori_kiriganai",
    "word": "キリがない",
    "reading": "きりがない",
    "meaning": {
      "ja": "キリがない（きりがない・果てがない）",
      "zh_TW": "沒完沒了、無窮無盡",
      "zh_CN": "没完没了、无穷无尽",
      "en": "endless / there is no end to it",
      "ko": "끝이 없다",
      "zh_HK": "冇完冇了、冇止境",
      "fr": "sans fin / interminable"
    },
    "example": {
      "ja": "A: <ruby>欲<rt>よく</rt></ruby>を<ruby>言<rt>い</rt></ruby>い<ruby>出<rt>だ</rt></ruby>したらキリがないので、この<ruby>辺<rt>へん</rt></ruby>で<ruby>妥協<rt>だきょう</rt></ruby>しましょう。<br/>B: そうですね、<ruby>十分<rt>じゅうぶん</rt></ruby><ruby>満足<rt>まんぞく</rt></ruby>できる<ruby>結果<rt>けっか</rt></ruby>ですよ。",
      "zh_TW": "A: 慾望如果貪求起來是沒完沒了的，就在這裡妥協吧。<br/>B: 說得對，這已經是很令人滿意的結果了。",
      "zh_CN": "A: 欲望如果贪求起来是没完没了的，就在这里妥协吧。<br/>B: 说得对，这已经是很令人满意的结果了。",
      "en": "A: There's no end to greed once you start, so let's compromise here.<br/>B: You're right, this result is plenty satisfying.",
      "ko": "A: 욕심을 부리기 시작하면 끝이 없으니 이쯤에서 타협합시다.<br/>B: 맞아요, 충분히 만족스러운 결과예요.",
      "zh_HK": "A: 貪心起上嚟真係冇完冇了，不如喺度收手啦。<br/>B: 係呀，呢個結果已經好令人滿意。",
      "fr": "A: Si on commence à trop en vouloir, ça n'en finira jamais, arrêtons-nous là.<br/>B: C'est vrai, c'est déjà très satisfaisant."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_midori_haragatatsu",
    "word": "腹が立つ",
    "reading": "はらがたつ",
    "meaning": {
      "ja": "腹が立つ（怒りを感じる）",
      "zh_TW": "生氣、發怒",
      "zh_CN": "生气、发火",
      "en": "to get angry / to take offense",
      "ko": "화가 나다",
      "zh_HK": "好嬲、發火",
      "fr": "se mettre en colère"
    },
    "example": {
      "ja": "A: <ruby>彼<rt>かれ</rt></ruby>の<ruby>無責任<rt>むせきにん</rt></ruby>な<ruby>態度<rt>たいど</rt></ruby>を<ruby>見<rt>み</rt></ruby>ていると、<ruby>本当<rt>ほんとう</rt></ruby>に<ruby>腹<rt>はら</rt></ruby>が<ruby>立<rt>た</rt></ruby>ちます。<br/>B: <ruby>気持<rt>きも</rt></ruby>ちはわかりますが、まずは<ruby>深呼吸<rt>しんこきゅう</rt></ruby>して<ruby>落<rt>お</rt></ruby>ち<ruby>着<rt>つ</rt></ruby>きましょう。",
      "zh_TW": "A: 看著他那不負責任的態度，真的很令人火大。<br/>B: 我懂你的心情，但先深呼吸冷靜一下吧。",
      "zh_CN": "A: 看着他那不负责任的态度，真的很令人火大。<br/>B: 我懂你的心情，但先深呼吸冷静一下吧。",
      "en": "A: Looking at his irresponsible attitude really makes me angry.<br/>B: I understand how you feel, but let's take a deep breath and calm down.",
      "ko": "A: 그의 무책임한 태도를 보면 정말 화가 나요.<br/>B: 기분은 알겠지만 일단 심호흡하고 진정해요.",
      "zh_HK": "A: 望住佢嗰種唔負責任嘅態度，真係好火滾。<br/>B: 明白你感受，但深呼吸冷靜下先啦。",
      "fr": "A: Son attitude irresponsable me met vraiment en colère.<br/>B: Je comprends, mais respire un grand coup pour te calmer."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_midori_mukatsuku",
    "word": "ムカつく",
    "reading": "むかつく",
    "meaning": {
      "ja": "ムカつく（腹が立つ・苛立つ）",
      "zh_TW": "令人火大、令人作嘔",
      "zh_CN": "令人火大、令人恼火",
      "en": "to feel irritated / to get ticked off",
      "ko": "짜증나다 / 화나다",
      "zh_HK": "好躁、勁火滾",
      "fr": "être énervé / agacé"
    },
    "example": {
      "ja": "A: あいつの<ruby>偉<rt>えら</rt></ruby>そうな<ruby>言<rt>い</rt></ruby>い<ruby>方<rt>かた</rt></ruby>、<ruby>本当<rt>ほんとう</rt></ruby>にムカつきます！<br/>B: まあまあ、あまり<ruby>気<rt>き</rt></ruby>にしないほうがいいですよ。",
      "zh_TW": "A: 那傢伙高高在上的說話口氣，真讓人火大！<br/>B: 好啦好啦，別太往心裡去喔。",
      "zh_CN": "A: 那家伙自以为是的说话口气，真让人火大！<br/>B: 好啦好啦，别太往心里去哦。",
      "en": "A: That guy's arrogant tone really ticks me off!<br/>B: Come on, it's best not to let it bother you.",
      "ko": "A: 저 녀석의 거만한 말투, 정말 짜증나요!<br/>B: 에이, 너무 신경 쓰지 않는 게 좋아요.",
      "zh_HK": "A: 條友懶巴閉嘅口吻，真係好令人躁！<br/>B: 好啦好啦，唔好放喺心上啦。",
      "fr": "A: Son ton condescendant me tape vraiment sur les nerfs !<br/>B: Allez, essaie de ne pas y prêter attention."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_midori_sewawosuru",
    "word": "世話をする",
    "reading": "せわをする",
    "meaning": {
      "ja": "世話をする（面倒を見る）",
      "zh_TW": "照顧、照料",
      "zh_CN": "照顾、照料",
      "en": "to look after / to take care of",
      "ko": "돌보다 / 보살피다",
      "zh_HK": "照顧、打理",
      "fr": "s'occuper de / prendre soin de"
    },
    "example": {
      "ja": "A: <ruby>毎朝<rt>まいあさ</rt></ruby><ruby>早起<rt>はやお</rt></ruby>きして、<ruby>飼<rt>か</rt></ruby>っている<ruby>犬<rt>いぬ</rt></ruby>の<ruby>世話<rt>せわ</rt></ruby>をしています。<br/>B: <ruby>散歩<rt>さんぽ</rt></ruby>やご<ruby>飯<rt>はん</rt></ruby>をあげるのは<ruby>大変<rt>たいへん</rt></ruby>ですが、とてもかわいいですね！",
      "zh_TW": "A: 我每天早起照顧家裡養的狗狗。<br/>B: 散步和餵食雖然辛苦，但牠一定很可愛吧！",
      "zh_CN": "A: 我每天早起照顾家里养的狗狗。<br/>B: 散步和喂食虽然辛苦，但它一定很可爱吧！",
      "en": "A: I wake up early every morning to take care of my dog.<br/>B: Walking and feeding takes effort, but dogs are so lovely!",
      "ko": "A: 매일 아침 일찍 일어나서 키우는 강아지를 돌봐요.<br/>B: 산책이랑 밥 주는 게 힘들지만 정말 귀엽겠네요!",
      "zh_HK": "A: 每日朝早早起照顧隻狗。<br/>B: 帶佢散步餵糧雖然辛苦，但好得意呀！",
      "fr": "A: Je me lève tôt tous les matins pour m'occuper de mon chien.<br/>B: Les promenades et les repas demandent du travail, mais c'est adorable !"
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_midori_shugyou",
    "word": "修行",
    "reading": "しゅぎょう",
    "meaning": {
      "ja": "修行（技術や精神を磨く訓練）",
      "zh_TW": "修行、修煉、學徒訓練",
      "zh_CN": "修行、学徒训练",
      "en": "ascetic training / apprentice training",
      "ko": "수행 / 수련",
      "zh_HK": "修煉、學徒訓練",
      "fr": "entraînement rigoureux / apprentissage"
    },
    "example": {
      "ja": "A: <ruby>一流<rt>いちりゅう</rt></ruby>の<ruby>寿司<rt>すし</rt></ruby><ruby>職人<rt>しょくにん</rt></ruby>になるために、<ruby>有名店<rt>ゆうめいてん</rt></ruby>で10<ruby>年間<rt>ねんかん</rt></ruby><ruby>修行<rt>しゅぎょう</rt></ruby>しました。<br/>B: 10<ruby>年<rt>ねん</rt></ruby>もの<ruby>厳<rt>きび</rt></ruby>しい<ruby>修行<rt>しゅぎょう</rt></ruby>を<ruby>乗り越え<rt>のりこえ</rt></ruby>たのは<ruby>素晴<rt>すば</rt></ruby>らしいですね！",
      "zh_TW": "A: 為了成為一流的壽司師傅，他在名店修行了10年。<br/>B: 能熬過10年嚴格的學徒修行，真的很了不起呢！",
      "zh_CN": "A: 为了成为一流的寿司师傅，他在名店修行了10年。<br/>B: 能熬过10年严格的学徒修行，真的很了不起呢！",
      "en": "A: To become a top-tier sushi chef, he trained for 10 years at a famous restaurant.<br/>B: Overcoming 10 years of rigorous training is truly admirable!",
      "ko": "A: 일류 초밥 장인이 되기 위해 유명 식당에서 10년간 수행했어요.<br/>B: 10년의 혹독한 수련을 견뎌내다니 대단하네요!",
      "zh_HK": "A: 為咗做一流嘅壽司師傅，喺名店修行咗十年。<br/>B: 捱得過十年咁嚴格嘅學徒訓練，真係好犀利！",
      "fr": "A: Pour devenir un chef sushi de premier ordre, il s'est formé 10 ans dans un grand restaurant.<br/>B: Traverser 10 ans d'apprentissage rigoureux est admirable !"
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_midori_mukiau",
    "word": "向き合う",
    "reading": "むきあう",
    "meaning": {
      "ja": "向き合う（正面から対する・真剣に対処する）",
      "zh_TW": "面對面、正視、認真面對",
      "zh_CN": "面对、正视、认真对待",
      "en": "to confront / to face honestly",
      "ko": "마주하다 / 직면하다",
      "zh_HK": "正視、認真面對",
      "fr": "faire face / affronter"
    },
    "example": {
      "ja": "A: つらい<ruby>現実<rt>げんじつ</rt></ruby>から<ruby>逃<rt>に</rt></ruby>げずに、しっかり<ruby>向<rt>む</rt></ruby>き<ruby>合<rt>あ</rt></ruby>う<ruby>勇気<rt>ゆうき</rt></ruby>が<ruby>必要<rt>ひつよう</rt></ruby>です。<br/>B: ええ、<ruby>問題<rt>もんだい</rt></ruby>から<ruby>目<rt>め</rt></ruby>を<ruby>背<rt>そむ</rt></ruby>けずに<ruby>一歩<rt>いっぽ</rt></ruby>ずつ<ruby>進<rt>すす</rt></ruby>みましょう。",
      "zh_TW": "A: 不要逃避痛苦的現實，需要好好正視它的勇氣。<br/>B: 是啊，不逃避問題，一步一步往前邁進吧。",
      "zh_CN": "A: 不要逃避痛苦的现实，需要好好正视它的勇气。<br/>B: 是啊，不逃避问题，一步一步往前迈进吧。",
      "en": "A: We need the courage to honestly face harsh reality without running away.<br/>B: Yes, let's move forward step by step without turning away from problems.",
      "ko": "A: 힘든 현실에서 도망치지 않고 정면으로 마주하는 용기가 필요해요.<br/>B: 맞아요, 문제에서 눈을 돌리지 말고 한 걸음씩 나아가요.",
      "zh_HK": "A: 唔好逃避殘酷嘅現實，要有勇氣好好正視。<br/>B: 係呀，唔好逃避，一步一步行向前啦。",
      "fr": "A: Il faut avoir le courage d'affronter la réalité sans fuir.<br/>B: Oui, avançons pas à pas sans fermer les yeux sur les difficultés."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_midori_ajitsuke",
    "word": "味付け",
    "reading": "あじつけ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "seasoning, flavoring",
      "ja": "味付け",
      "zh_TW": "調味、調味方式",
      "zh_CN": "調味、調味方式",
      "ko": "seasoning, flavoring",
      "zh_HK": "調味、調味方式",
      "fr": "seasoning, flavoring"
    },
    "example": {
      "ja": "<ruby>素材<rt>そざい</rt></ruby>の<ruby>味<rt>あじ</rt></ruby>を<ruby>生<rt>い</rt></ruby>かすために、うす<ruby>味<rt>あじ</rt></ruby>に<ruby>味付<rt>あじつ</rt></ruby>けした。",
      "en": "seasoning, flavoring",
      "zh_TW": "為了發揮食材本身的味道，做了清淡的調味。",
      "zh_CN": "為了發揮食材本身的味道，做了清淡的調味。",
      "ko": "為了發揮食材本身的味道，做了清淡的調味。",
      "zh_HK": "為了發揮食材本身的味道，做了清淡的調味。",
      "fr": "為了發揮食材本身的味道，做了清淡的調味。"
    },
    "related": "あじつけ（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_mukumu",
    "word": "浮腫む",
    "reading": "むくむ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to swell, to become swollen",
      "ja": "浮腫む",
      "zh_TW": "水腫、浮腫",
      "zh_CN": "水腫、浮腫",
      "ko": "to swell, to become swollen",
      "zh_HK": "水腫、浮腫",
      "fr": "to swell, to become swollen"
    },
    "example": {
      "ja": "<ruby>塩分<rt>えんぶん</rt></ruby>を<ruby>取<rt>と</rt></ruby>りすぎると、<ruby>翌朝<rt>よくあさ</rt></ruby><ruby>顔<rt>かお</rt></ruby>が<ruby>浮腫<rt>むく</rt></ruby>みやすい。",
      "en": "to swell, to become swollen",
      "zh_TW": "攝取過多鹽分的話，隔天早上臉部容易水腫。",
      "zh_CN": "攝取過多鹽分的話，隔天早上臉部容易水腫。",
      "ko": "攝取過多鹽分的話，隔天早上臉部容易水腫。",
      "zh_HK": "攝取過多鹽分的話，隔天早上臉部容易水腫。",
      "fr": "攝取過多鹽分的話，隔天早上臉部容易水腫。"
    },
    "related": "むくむ（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_panpan",
    "word": "パンパン",
    "reading": "ぱんぱん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "swollen tight, packed full",
      "ja": "パンパン",
      "zh_TW": "腫脹得緊繃、塞得滿滿的",
      "zh_CN": "腫脹得緊繃、塞得滿滿的",
      "ko": "swollen tight, packed full",
      "zh_HK": "腫脹得緊繃、塞得滿滿的",
      "fr": "swollen tight, packed full"
    },
    "example": {
      "ja": "<ruby>一日中<rt>いちにちじゅう</rt></ruby><ruby>立<rt>た</rt></ruby>ち<ruby>仕事<rt>しごと</rt></ruby>をして、<ruby>足<rt>あし</rt></ruby>がパンパンになった。",
      "en": "swollen tight, packed full",
      "zh_TW": "站著工作了一整天，雙腳腫脹得緊繃。",
      "zh_CN": "站著工作了一整天，雙腳腫脹得緊繃。",
      "ko": "站著工作了一整天，雙腳腫脹得緊繃。",
      "zh_HK": "站著工作了一整天，雙腳腫脹得緊繃。",
      "fr": "站著工作了一整天，雙腳腫脹得緊繃。"
    },
    "related": "ぱんぱん（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_jojoni",
    "word": "徐々に",
    "reading": "じょじょに",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "gradually, step by step",
      "ja": "徐々に",
      "zh_TW": "逐漸、逐步、慢慢地",
      "zh_CN": "逐漸、逐步、慢慢地",
      "ko": "gradually, step by step",
      "zh_HK": "逐漸、逐步、慢慢地",
      "fr": "gradually, step by step"
    },
    "example": {
      "ja": "<ruby>薬<rt>くすり</rt></ruby>を<ruby>飲<rt>の</rt></ruby>んだら、<ruby>熱<rt>ねつ</rt></ruby>が<ruby>徐々<rt>じょじょ</rt></ruby>に<ruby>下<rt>さ</rt></ruby>がってきた。",
      "en": "gradually, step by step",
      "zh_TW": "吃了藥之後，體溫逐漸退了下來。",
      "zh_CN": "吃了藥之後，體溫逐漸退了下來。",
      "ko": "吃了藥之後，體溫逐漸退了下來。",
      "zh_HK": "吃了藥之後，體溫逐漸退了下來。",
      "fr": "吃了藥之後，體溫逐漸退了下來。"
    },
    "related": "じょじょに（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_fuyasu",
    "word": "増やす",
    "reading": "ふやす",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to increase, to add to",
      "ja": "増やす",
      "zh_TW": "增加、增添",
      "zh_CN": "增加、增添",
      "ko": "to increase, to add to",
      "zh_HK": "增加、增添",
      "fr": "to increase, to add to"
    },
    "example": {
      "ja": "<ruby>将来<rt>しょうらい</rt></ruby>のために、<ruby>貯金<rt>ちょきん</rt></ruby>を<ruby>増<rt>ふ</rt></ruby>やしたい。",
      "en": "to increase, to add to",
      "zh_TW": "為了將來，我想增加儲蓄。",
      "zh_CN": "為了將來，我想增加儲蓄。",
      "ko": "為了將來，我想增加儲蓄。",
      "zh_HK": "為了將來，我想增加儲蓄。",
      "fr": "為了將來，我想增加儲蓄。"
    },
    "related": "ふやす（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_kobushi",
    "word": "拳",
    "reading": "こぶし",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "fist",
      "ja": "拳",
      "zh_TW": "拳頭",
      "zh_CN": "拳頭",
      "ko": "fist",
      "zh_HK": "拳頭",
      "fr": "fist"
    },
    "example": {
      "ja": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>怒<rt>いか</rt></ruby>りに<ruby>震<rt>ふる</rt></ruby>えながら、ぎゅっと<ruby>拳<rt>こぶし</rt></ruby>を<ruby>握<rt>にぎ</rt></ruby>りしめた。",
      "en": "fist",
      "zh_TW": "他因憤怒而顫抖，緊緊握住了拳頭。",
      "zh_CN": "他因憤怒而顫抖，緊緊握住了拳頭。",
      "ko": "他因憤怒而顫抖，緊緊握住了拳頭。",
      "zh_HK": "他因憤怒而顫抖，緊緊握住了拳頭。",
      "fr": "他因憤怒而顫抖，緊緊握住了拳頭。"
    },
    "related": "こぶし（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_bai",
    "word": "〜倍",
    "reading": "〜ばい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "... times, -fold",
      "ja": "〜倍",
      "zh_TW": "……倍",
      "zh_CN": "……倍",
      "ko": "... times, -fold",
      "zh_HK": "……倍",
      "fr": "... times, -fold"
    },
    "example": {
      "ja": "このスマホのバッテリーは、<ruby>従来<rt>じゅうらい</rt></ruby>の2<ruby>倍<rt>ばい</rt></ruby><ruby>長持<rt>ながも</rt></ruby>ちする。",
      "en": "... times, -fold",
      "zh_TW": "這款智慧型手機的電池，比以往的耐用兩倍。",
      "zh_CN": "這款智慧型手機的電池，比以往的耐用兩倍。",
      "ko": "這款智慧型手機的電池，比以往的耐用兩倍。",
      "zh_HK": "這款智慧型手機的電池，比以往的耐用兩倍。",
      "fr": "這款智慧型手機的電池，比以往的耐用兩倍。"
    },
    "related": "〜ばい（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_hiwotoosu",
    "word": "火を通す",
    "reading": "ひをとおす",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to cook thoroughly, to heat through",
      "ja": "火を通す",
      "zh_TW": "加熱煮熟、煮透",
      "zh_CN": "加熱煮熟、煮透",
      "ko": "to cook thoroughly, to heat through",
      "zh_HK": "加熱煮熟、煮透",
      "fr": "to cook thoroughly, to heat through"
    },
    "example": {
      "ja": "お<ruby>腹<rt>なか</rt></ruby>を<ruby>壊<rt>こわ</rt></ruby>さないように、<ruby>肉<rt>にく</rt></ruby>の<ruby>中心<rt>ちゅうしん</rt></ruby>までしっかり<ruby>火<rt>ひ</rt></ruby>を<ruby>通<rt>とお</rt></ruby>してください。",
      "en": "to cook thoroughly, to heat through",
      "zh_TW": "為了不吃壞肚子，請務必將肉的中心徹底加熱煮熟。",
      "zh_CN": "為了不吃壞肚子，請務必將肉的中心徹底加熱煮熟。",
      "ko": "為了不吃壞肚子，請務必將肉的中心徹底加熱煮熟。",
      "zh_HK": "為了不吃壞肚子，請務必將肉的中心徹底加熱煮熟。",
      "fr": "為了不吃壞肚子，請務必將肉的中心徹底加熱煮熟。"
    },
    "related": "ひをとおす（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_atsukau",
    "word": "扱う",
    "reading": "あつかう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to handle, to deal with",
      "ja": "扱う",
      "zh_TW": "拿取、對待、販售、處理",
      "zh_CN": "拿取、對待、販售、處理",
      "ko": "to handle, to deal with",
      "zh_HK": "拿取、對待、販售、處理",
      "fr": "to handle, to deal with"
    },
    "example": {
      "ja": "ガラス<ruby>製品<rt>せいひん</rt></ruby>は<ruby>壊<rt>こわ</rt></ruby>れやすいので、<ruby>丁寧<rt>ていねい</rt></ruby>に<ruby>扱<rt>あつか</rt></ruby>ってください。",
      "en": "to handle, to deal with",
      "zh_TW": "玻璃製品容易破損，請小心拿取。",
      "zh_CN": "玻璃製品容易破損，請小心拿取。",
      "ko": "玻璃製品容易破損，請小心拿取。",
      "zh_HK": "玻璃製品容易破損，請小心拿取。",
      "fr": "玻璃製品容易破損，請小心拿取。"
    },
    "related": "あつかう（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_komugiko",
    "word": "小麦粉",
    "reading": "こむぎこ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "flour, wheat flour",
      "ja": "小麦粉",
      "zh_TW": "麵粉",
      "zh_CN": "麵粉",
      "ko": "flour, wheat flour",
      "zh_HK": "麵粉",
      "fr": "flour, wheat flour"
    },
    "example": {
      "ja": "<ruby>小麦粉<rt>こむぎこ</rt></ruby>と<ruby>卵<rt>たまご</rt></ruby>を<ruby>混<rt>ま</rt></ruby>ぜて、パンの<ruby>生地<rt>きじ</rt></ruby>を<ruby>作<rt>つく</rt></ruby>る。",
      "en": "flour, wheat flour",
      "zh_TW": "將麵粉和雞蛋混合，製作麵包麵團。",
      "zh_CN": "將麵粉和雞蛋混合，製作麵包麵團。",
      "ko": "將麵粉和雞蛋混合，製作麵包麵團。",
      "zh_HK": "將麵粉和雞蛋混合，製作麵包麵團。",
      "fr": "將麵粉和雞蛋混合，製作麵包麵團。"
    },
    "related": "こむぎこ（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_mezurashii",
    "word": "珍しい",
    "reading": "めずらしい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "rare, unusual",
      "ja": "珍しい",
      "zh_TW": "罕見的、稀奇的",
      "zh_CN": "罕見的、稀奇的",
      "ko": "rare, unusual",
      "zh_HK": "罕見的、稀奇的",
      "fr": "rare, unusual"
    },
    "example": {
      "ja": "この<ruby>地域<rt>ちいき</rt></ruby>で<ruby>雪<rt>ゆき</rt></ruby>が<ruby>降<rt>ふ</rt></ruby>るのはとても<ruby>珍<rt>めずら</rt></ruby>しい。",
      "en": "rare, unusual",
      "zh_TW": "這個地區下雪是非常罕見的。",
      "zh_CN": "這個地區下雪是非常罕見的。",
      "ko": "這個地區下雪是非常罕見的。",
      "zh_HK": "這個地區下雪是非常罕見的。",
      "fr": "這個地區下雪是非常罕見的。"
    },
    "related": "めずらしい（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_ijou",
    "word": "以上",
    "reading": "いじょう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "more than, at least",
      "ja": "以上",
      "zh_TW": "以上（含基準）、既然……就……",
      "zh_CN": "以上（含基準）、既然……就……",
      "ko": "more than, at least",
      "zh_HK": "以上（含基準）、既然……就……",
      "fr": "more than, at least"
    },
    "example": {
      "ja": "18<ruby>歳以上<rt>さいいじょう</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>だけが、この<ruby>映画<rt>えいが</rt></ruby>を<ruby>観<rt>み</rt></ruby>ることができます。",
      "en": "more than, at least",
      "zh_TW": "只有年滿18歲以上的人才能觀看這部電影。",
      "zh_CN": "只有年滿18歲以上的人才能觀看這部電影。",
      "ko": "只有年滿18歲以上的人才能觀看這部電影。",
      "zh_HK": "只有年滿18歲以上的人才能觀看這部電影。",
      "fr": "只有年滿18歲以上的人才能觀看這部電影。"
    },
    "related": "いじょう（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_ika",
    "word": "以下",
    "reading": "いか",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "less than, below",
      "ja": "以下",
      "zh_TW": "以下（含基準）、如下",
      "zh_CN": "以下（含基準）、如下",
      "ko": "less than, below",
      "zh_HK": "以下（含基準）、如下",
      "fr": "less than, below"
    },
    "example": {
      "ja": "<ruby>小学生以下<rt>しょうがくせいいか</rt></ruby>の<ruby>子供<rt>こども</rt></ruby>は、<ruby>入場料<rt>にゅうじょうりょう</rt></ruby>が<ruby>無料<rt>むりょう</rt></ruby>です。",
      "en": "less than, below",
      "zh_TW": "小學生以下的孩童免收門票。",
      "zh_CN": "小學生以下的孩童免收門票。",
      "ko": "小學生以下的孩童免收門票。",
      "zh_HK": "小學生以下的孩童免收門票。",
      "fr": "小學生以下的孩童免收門票。"
    },
    "related": "いか（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_enki",
    "word": "延期",
    "reading": "えんき",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "postponement, delay",
      "ja": "延期",
      "zh_TW": "延期、延後",
      "zh_CN": "延期、延後",
      "ko": "postponement, delay",
      "zh_HK": "延期、延後",
      "fr": "postponement, delay"
    },
    "example": {
      "ja": "<ruby>雨<rt>あめ</rt></ruby>のため、<ruby>運動会<rt>うんどうかい</rt></ruby>は<ruby>来週<rt>らいしゅう</rt></ruby>に<ruby>延期<rt>えんき</rt></ruby>された。",
      "en": "postponement, delay",
      "zh_TW": "因為下雨，運動會延期至下週舉行。",
      "zh_CN": "因為下雨，運動會延期至下週舉行。",
      "ko": "因為下雨，運動會延期至下週舉行。",
      "zh_HK": "因為下雨，運動會延期至下週舉行。",
      "fr": "因為下雨，運動會延期至下週舉行。"
    },
    "related": "えんき（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_teiji",
    "word": "定時",
    "reading": "ていじ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "regular time, closing time",
      "ja": "定時",
      "zh_TW": "表定下班時間、規定的時間",
      "zh_CN": "表定下班時間、規定的時間",
      "ko": "regular time, closing time",
      "zh_HK": "表定下班時間、規定的時間",
      "fr": "regular time, closing time"
    },
    "example": {
      "ja": "<ruby>今日<rt>きょう</rt></ruby>は<ruby>仕事<rt>しごと</rt></ruby>が<ruby>早<rt>はや</rt></ruby>く<ruby>終<rt>お</rt></ruby>わったので、<ruby>定時<rt>ていじ</rt></ruby>で<ruby>帰<rt>かえ</rt></ruby>ります。",
      "en": "regular time, closing time",
      "zh_TW": "今天工作早早就做完了，所以要準時下班。",
      "zh_CN": "今天工作早早就做完了，所以要準時下班。",
      "ko": "今天工作早早就做完了，所以要準時下班。",
      "zh_HK": "今天工作早早就做完了，所以要準時下班。",
      "fr": "今天工作早早就做完了，所以要準時下班。"
    },
    "related": "ていじ（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_idensuru",
    "word": "遺伝する",
    "reading": "いでんする",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to be inherited, to inherit",
      "ja": "遺伝する",
      "zh_TW": "遺傳",
      "zh_CN": "遺傳",
      "ko": "to be inherited, to inherit",
      "zh_HK": "遺傳",
      "fr": "to be inherited, to inherit"
    },
    "example": {
      "ja": "<ruby>彼<rt>かれ</rt></ruby>の<ruby>高<rt>たか</rt></ruby>い<ruby>身長<rt>しんちょう</rt></ruby>は、<ruby>両親<rt>りょうしん</rt></ruby>から<ruby>遺伝<rt>いでん</rt></ruby>したようだ。",
      "en": "to be inherited, to inherit",
      "zh_TW": "他高挑的身高似乎是遺傳自父母。",
      "zh_CN": "他高挑的身高似乎是遺傳自父母。",
      "ko": "他高挑的身高似乎是遺傳自父母。",
      "zh_HK": "他高挑的身高似乎是遺傳自父母。",
      "fr": "他高挑的身高似乎是遺傳自父母。"
    },
    "related": "いでんする（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_nenreikakunin",
    "word": "年齢確認",
    "reading": "ねんれいかくにん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "age verification",
      "ja": "年齢確認",
      "zh_TW": "年齡確認、查驗年齡",
      "zh_CN": "年齡確認、查驗年齡",
      "ko": "age verification",
      "zh_HK": "年齡確認、查驗年齡",
      "fr": "age verification"
    },
    "example": {
      "ja": "お<ruby>酒<rt>さけ</rt></ruby>を<ruby>買<rt>か</rt></ruby>う<ruby>際<rt>さい</rt></ruby>に、レジで<ruby>年齢確認<rt>ねんれいかくにん</rt></ruby>をされた。",
      "en": "age verification",
      "zh_TW": "買酒時在收銀檯被查驗了年齡。",
      "zh_CN": "買酒時在收銀檯被查驗了年齡。",
      "ko": "買酒時在收銀檯被查驗了年齡。",
      "zh_HK": "買酒時在收銀檯被查驗了年齡。",
      "fr": "買酒時在收銀檯被查驗了年齡。"
    },
    "related": "ねんれいかくにん（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_mibunshou",
    "word": "身分証",
    "reading": "みぶんしょう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "identification, ID card",
      "ja": "身分証",
      "zh_TW": "身分證明文件、證件",
      "zh_CN": "身分證明文件、證件",
      "ko": "identification, ID card",
      "zh_HK": "身分證明文件、證件",
      "fr": "identification, ID card"
    },
    "example": {
      "ja": "<ruby>銀行<rt>ぎんこう</rt></ruby>の<ruby>口座<rt>こうざ</rt></ruby>を<ruby>開設<rt>かいせつ</rt></ruby>するために、<ruby>身分証<rt>みぶんしょう</rt></ruby>を<ruby>提示<rt>ていじ</rt></ruby>した。",
      "en": "identification, ID card",
      "zh_TW": "為了開立銀行帳戶，出示了身分證件。",
      "zh_CN": "為了開立銀行帳戶，出示了身分證件。",
      "ko": "為了開立銀行帳戶，出示了身分證件。",
      "zh_HK": "為了開立銀行帳戶，出示了身分證件。",
      "fr": "為了開立銀行帳戶，出示了身分證件。"
    },
    "related": "みぶんしょう（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_kaoiro",
    "word": "顔色",
    "reading": "かおいろ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "complexion, facial expression",
      "ja": "顔色",
      "zh_TW": "臉色、氣色、神色",
      "zh_CN": "臉色、氣色、神色",
      "ko": "complexion, facial expression",
      "zh_HK": "臉色、氣色、神色",
      "fr": "complexion, facial expression"
    },
    "example": {
      "ja": "<ruby>顔色<rt>かおいろ</rt></ruby>が<ruby>悪<rt>わる</rt></ruby>いようですが、どこか<ruby>具合<rt>ぐあい</rt></ruby>が<ruby>悪<rt>わる</rt></ruby>いのですか。",
      "en": "complexion, facial expression",
      "zh_TW": "你的臉色看起來不太好，是哪裡不舒服嗎？",
      "zh_CN": "你的臉色看起來不太好，是哪裡不舒服嗎？",
      "ko": "你的臉色看起來不太好，是哪裡不舒服嗎？",
      "zh_HK": "你的臉色看起來不太好，是哪裡不舒服嗎？",
      "fr": "你的臉色看起來不太好，是哪裡不舒服嗎？"
    },
    "related": "かおいろ（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_saikon",
    "word": "再婚",
    "reading": "さいこん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "remarriage",
      "ja": "再婚",
      "zh_TW": "再婚",
      "zh_CN": "再婚",
      "ko": "remarriage",
      "zh_HK": "再婚",
      "fr": "remarriage"
    },
    "example": {
      "ja": "<ruby>母<rt>はは</rt></ruby>は<ruby>離婚<rt>りこん</rt></ruby>してから5<ruby>年後<rt>ねんご</rt></ruby>に、<ruby>優<rt>やさ</rt></ruby>しい<ruby>男性<rt>だんせい</rt></ruby>と<ruby>再婚<rt>さいこん</rt></ruby>した。",
      "en": "remarriage",
      "zh_TW": "母親離婚五年後，與一位溫柔的男士再婚了。",
      "zh_CN": "母親離婚五年後，與一位溫柔的男士再婚了。",
      "ko": "母親離婚五年後，與一位溫柔的男士再婚了。",
      "zh_HK": "母親離婚五年後，與一位溫柔的男士再婚了。",
      "fr": "母親離婚五年後，與一位溫柔的男士再婚了。"
    },
    "related": "さいこん（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_burikko",
    "word": "ぶりっ子",
    "reading": "ぶりっこ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "girl playing dumb/cute, coquette",
      "ja": "ぶりっ子",
      "zh_TW": "裝可愛、裝無辜造作的女孩",
      "zh_CN": "裝可愛、裝無辜造作的女孩",
      "ko": "girl playing dumb/cute, coquette",
      "zh_HK": "裝可愛、裝無辜造作的女孩",
      "fr": "girl playing dumb/cute, coquette"
    },
    "example": {
      "ja": "<ruby>彼女<rt>かのじょ</rt></ruby>は<ruby>男性<rt>だんせい</rt></ruby>の<ruby>前<rt>まえ</rt></ruby>に<ruby>行<rt>い</rt></ruby>くと、<ruby>急<rt>きゅう</rt></ruby>にぶりっ<ruby>子<rt>こ</rt></ruby>になる。",
      "en": "girl playing dumb/cute, coquette",
      "zh_TW": "她一到男生面前，就突然變得很愛裝可愛。",
      "zh_CN": "她一到男生面前，就突然變得很愛裝可愛。",
      "ko": "她一到男生面前，就突然變得很愛裝可愛。",
      "zh_HK": "她一到男生面前，就突然變得很愛裝可愛。",
      "fr": "她一到男生面前，就突然變得很愛裝可愛。"
    },
    "related": "ぶりっこ（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_tsukiai",
    "word": "付き合い",
    "reading": "つきあい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "socializing, association",
      "ja": "付き合い",
      "zh_TW": "交際、人際應酬、交往",
      "zh_CN": "交際、人際應酬、交往",
      "ko": "socializing, association",
      "zh_HK": "交際、人際應酬、交往",
      "fr": "socializing, association"
    },
    "example": {
      "ja": "<ruby>仕事<rt>しごと</rt></ruby>の<ruby>後<rt>あと</rt></ruby>の<ruby>付<rt>つ</rt></ruby>き<ruby>合<rt>あ</rt></ruby>いで、<ruby>同僚<rt>どうりょう</rt></ruby>と<ruby>飲<rt>の</rt></ruby>みに<ruby>行<rt>い</rt></ruby>った。",
      "en": "socializing, association",
      "zh_TW": "下班後因為人際應酬，和同事去喝了一杯。",
      "zh_CN": "下班後因為人際應酬，和同事去喝了一杯。",
      "ko": "下班後因為人際應酬，和同事去喝了一杯。",
      "zh_HK": "下班後因為人際應酬，和同事去喝了一杯。",
      "fr": "下班後因為人際應酬，和同事去喝了一杯。"
    },
    "related": "つきあい（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  },
  {
    "id": "card_midori_toshigahanareteiru",
    "word": "年が離れている",
    "reading": "としがはなれている",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "far apart in age, large age gap",
      "ja": "年が離れている",
      "zh_TW": "年齡差距大、年紀差很多",
      "zh_CN": "年齡差距大、年紀差很多",
      "ko": "far apart in age, large age gap",
      "zh_HK": "年齡差距大、年紀差很多",
      "fr": "far apart in age, large age gap"
    },
    "example": {
      "ja": "<ruby>私<rt>わたし</rt></ruby>たち<ruby>夫婦<rt>ふうふ</rt></ruby>は10<ruby>歳<rt>さい</rt></ruby>も<ruby>年<rt>とし</rt></ruby>が<ruby>離<rt>はな</rt></ruby>れている。",
      "en": "far apart in age, large age gap",
      "zh_TW": "我們夫妻倆年齡相差了十歲之多。",
      "zh_CN": "我們夫妻倆年齡相差了十歲之多。",
      "ko": "我們夫妻倆年齡相差了十歲之多。",
      "zh_HK": "我們夫妻倆年齡相差了十歲之多。",
      "fr": "我們夫妻倆年齡相差了十歲之多。"
    },
    "related": "としがはなれている（みどりさんの重要表現）",
    "studentId": "0012",
    "isCustom": true
  }
];

  const DANIEL_NEW_CARD_IDS = ['card_daniel_001', 'card_daniel_002', 'card_daniel_003', 'card_daniel_004', 'card_daniel_005', 'card_daniel_006', 'card_daniel_007', 'card_daniel_008', 'card_daniel_009', 'card_daniel_010', 'card_daniel_011', 'card_daniel_012', 'card_daniel_013', 'card_daniel_014', 'card_daniel_015', 'card_daniel_016', 'card_daniel_017', 'card_daniel_018', 'card_daniel_019', 'card_daniel_020', 'card_daniel_021', 'card_daniel_022', 'card_daniel_023', 'card_daniel_024', 'card_daniel_025', 'card_daniel_026', 'card_daniel_027', 'card_daniel_028', 'card_daniel_029', 'card_daniel_030', 'card_daniel_031', 'card_daniel_032', 'card_daniel_033', 'card_daniel_034', 'card_daniel_035', 'card_daniel_036', 'card_daniel_037', 'card_daniel_038', 'card_daniel_039', 'card_daniel_040', 'card_daniel_041', 'card_daniel_042', 'card_daniel_043', 'card_daniel_044', 'card_daniel_045', 'card_daniel_046', 'card_daniel_047', 'card_daniel_048', 'card_daniel_049', 'card_daniel_050', 'card_daniel_051', 'card_daniel_052', 'card_daniel_053', 'card_daniel_054', 'card_daniel_055', 'card_daniel_056', 'card_daniel_057', 'card_daniel_058', 'card_daniel_059', 'card_daniel_060', 'card_daniel_061', 'card_daniel_062', 'card_daniel_063', 'card_daniel_064', 'card_daniel_065', 'card_daniel_066', 'card_daniel_067', 'card_daniel_068', 'card_daniel_069', 'card_daniel_070', 'card_daniel_071', 'card_daniel_072', 'card_daniel_073', 'card_daniel_074', 'card_daniel_075', 'card_daniel_076', 'card_daniel_077', 'card_daniel_078', 'card_daniel_079', 'card_daniel_080', 'card_daniel_081', 'card_daniel_082', 'card_daniel_083', 'card_daniel_084', 'card_daniel_085', 'card_daniel_086', 'card_daniel_087', 'card_daniel_088', 'card_daniel_089', 'card_daniel_090', 'card_daniel_091', 'card_daniel_092', 'card_daniel_093', 'card_daniel_094', 'card_daniel_095', 'card_daniel_096', 'card_daniel_097', 'card_daniel_098', 'card_daniel_099', 'card_daniel_100', 'card_daniel_101', 'card_daniel_102', 'card_daniel_103'];


  const DANIEL_CURATED_CARDS = [
  {
    "id": "card_daniel_001",
    "word": "展覧会",
    "reading": "てんらんかい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "exhibition",
      "ja": "展覧会",
      "zh_TW": "exhibition",
      "zh_CN": "exhibition",
      "ko": "exhibition",
      "zh_HK": "exhibition",
      "fr": "exhibition"
    },
    "example": {
      "ja": "<ruby>週末<rt>しゅうまつ</rt></ruby>、<ruby>美術館<rt>びじゅつかん</rt></ruby>の<ruby>展覧会<rt>てんらんかい</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました。",
      "en": "I went to an exhibition at the art museum on the weekend.",
      "zh_TW": "<ruby>週末<rt>しゅうまつ</rt></ruby>、<ruby>美術館<rt>びじゅつかん</rt></ruby>の<ruby>展覧会<rt>てんらんかい</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました。",
      "zh_CN": "<ruby>週末<rt>しゅうまつ</rt></ruby>、<ruby>美術館<rt>びじゅつかん</rt></ruby>の<ruby>展覧会<rt>てんらんかい</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました。",
      "ko": "<ruby>週末<rt>しゅうまつ</rt></ruby>、<ruby>美術館<rt>びじゅつかん</rt></ruby>の<ruby>展覧会<rt>てんらんかい</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました。",
      "zh_HK": "<ruby>週末<rt>しゅうまつ</rt></ruby>、<ruby>美術館<rt>びじゅつかん</rt></ruby>の<ruby>展覧会<rt>てんらんかい</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました。",
      "fr": "<ruby>週末<rt>しゅうまつ</rt></ruby>、<ruby>美術館<rt>びじゅつかん</rt></ruby>の<ruby>展覧会<rt>てんらんかい</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました。"
    },
    "related": "てんらんかい（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_002",
    "word": "営業マン",
    "reading": "えいぎょうマン",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "salesman; sales representative",
      "ja": "営業マン",
      "zh_TW": "salesman; sales representative",
      "zh_CN": "salesman; sales representative",
      "ko": "salesman; sales representative",
      "zh_HK": "salesman; sales representative",
      "fr": "salesman; sales representative"
    },
    "example": {
      "ja": "<ruby>兄<rt>あに</rt></ruby>は<ruby>車<rt>くるま</rt></ruby>の<ruby>営業<rt>えいぎょう</rt></ruby>マンです。",
      "en": "My older brother is a car salesman.",
      "zh_TW": "<ruby>兄<rt>あに</rt></ruby>は<ruby>車<rt>くるま</rt></ruby>の<ruby>営業<rt>えいぎょう</rt></ruby>マンです。",
      "zh_CN": "<ruby>兄<rt>あに</rt></ruby>は<ruby>車<rt>くるま</rt></ruby>の<ruby>営業<rt>えいぎょう</rt></ruby>マンです。",
      "ko": "<ruby>兄<rt>あに</rt></ruby>は<ruby>車<rt>くるま</rt></ruby>の<ruby>営業<rt>えいぎょう</rt></ruby>マンです。",
      "zh_HK": "<ruby>兄<rt>あに</rt></ruby>は<ruby>車<rt>くるま</rt></ruby>の<ruby>営業<rt>えいぎょう</rt></ruby>マンです。",
      "fr": "<ruby>兄<rt>あに</rt></ruby>は<ruby>車<rt>くるま</rt></ruby>の<ruby>営業<rt>えいぎょう</rt></ruby>マンです。"
    },
    "related": "えいぎょうマン（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_003",
    "word": "営業時間",
    "reading": "えいぎょうじかん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "business hours; opening hours",
      "ja": "営業時間",
      "zh_TW": "business hours; opening hours",
      "zh_CN": "business hours; opening hours",
      "ko": "business hours; opening hours",
      "zh_HK": "business hours; opening hours",
      "fr": "business hours; opening hours"
    },
    "example": {
      "ja": "このお<ruby>店<rt>みせ</rt></ruby>の<ruby>営業時間<rt>えいぎょうじかん</rt></ruby>は<ruby>何時<rt>なんじ</rt></ruby>までですか。",
      "en": "Until what time is this shop open?",
      "zh_TW": "このお<ruby>店<rt>みせ</rt></ruby>の<ruby>営業時間<rt>えいぎょうじかん</rt></ruby>は<ruby>何時<rt>なんじ</rt></ruby>までですか。",
      "zh_CN": "このお<ruby>店<rt>みせ</rt></ruby>の<ruby>営業時間<rt>えいぎょうじかん</rt></ruby>は<ruby>何時<rt>なんじ</rt></ruby>までですか。",
      "ko": "このお<ruby>店<rt>みせ</rt></ruby>の<ruby>営業時間<rt>えいぎょうじかん</rt></ruby>は<ruby>何時<rt>なんじ</rt></ruby>までですか。",
      "zh_HK": "このお<ruby>店<rt>みせ</rt></ruby>の<ruby>営業時間<rt>えいぎょうじかん</rt></ruby>は<ruby>何時<rt>なんじ</rt></ruby>までですか。",
      "fr": "このお<ruby>店<rt>みせ</rt></ruby>の<ruby>営業時間<rt>えいぎょうじかん</rt></ruby>は<ruby>何時<rt>なんじ</rt></ruby>までですか。"
    },
    "related": "えいぎょうじかん（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_004",
    "word": "営業時間外",
    "reading": "えいぎょうじかんがい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "outside business hours",
      "ja": "営業時間外",
      "zh_TW": "outside business hours",
      "zh_CN": "outside business hours",
      "ko": "outside business hours",
      "zh_HK": "outside business hours",
      "fr": "outside business hours"
    },
    "example": {
      "ja": "<ruby>営業時間外<rt>えいぎょうじかんがい</rt></ruby>なので、<ruby>電話<rt>でんわ</rt></ruby>がつながりません。",
      "en": "The phone won't connect because it's outside business hours.",
      "zh_TW": "<ruby>営業時間外<rt>えいぎょうじかんがい</rt></ruby>なので、<ruby>電話<rt>でんわ</rt></ruby>がつながりません。",
      "zh_CN": "<ruby>営業時間外<rt>えいぎょうじかんがい</rt></ruby>なので、<ruby>電話<rt>でんわ</rt></ruby>がつながりません。",
      "ko": "<ruby>営業時間外<rt>えいぎょうじかんがい</rt></ruby>なので、<ruby>電話<rt>でんわ</rt></ruby>がつながりません。",
      "zh_HK": "<ruby>営業時間外<rt>えいぎょうじかんがい</rt></ruby>なので、<ruby>電話<rt>でんわ</rt></ruby>がつながりません。",
      "fr": "<ruby>営業時間外<rt>えいぎょうじかんがい</rt></ruby>なので、<ruby>電話<rt>でんわ</rt></ruby>がつながりません。"
    },
    "related": "えいぎょうじかんがい（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_005",
    "word": "創業",
    "reading": "そうぎょう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "founding (of a business)",
      "ja": "創業",
      "zh_TW": "founding (of a business)",
      "zh_CN": "founding (of a business)",
      "ko": "founding (of a business)",
      "zh_HK": "founding (of a business)",
      "fr": "founding (of a business)"
    },
    "example": {
      "ja": "この<ruby>店<rt>みせ</rt></ruby>は<ruby>創業<rt>そうぎょう</rt></ruby>100<ruby>年<rt>ねん</rt></ruby>です。",
      "en": "This shop has been in business for 100 years.",
      "zh_TW": "この<ruby>店<rt>みせ</rt></ruby>は<ruby>創業<rt>そうぎょう</rt></ruby>100<ruby>年<rt>ねん</rt></ruby>です。",
      "zh_CN": "この<ruby>店<rt>みせ</rt></ruby>は<ruby>創業<rt>そうぎょう</rt></ruby>100<ruby>年<rt>ねん</rt></ruby>です。",
      "ko": "この<ruby>店<rt>みせ</rt></ruby>は<ruby>創業<rt>そうぎょう</rt></ruby>100<ruby>年<rt>ねん</rt></ruby>です。",
      "zh_HK": "この<ruby>店<rt>みせ</rt></ruby>は<ruby>創業<rt>そうぎょう</rt></ruby>100<ruby>年<rt>ねん</rt></ruby>です。",
      "fr": "この<ruby>店<rt>みせ</rt></ruby>は<ruby>創業<rt>そうぎょう</rt></ruby>100<ruby>年<rt>ねん</rt></ruby>です。"
    },
    "related": "そうぎょう（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_006",
    "word": "経営する",
    "reading": "けいえいする",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to run; to manage (a business)",
      "ja": "経営する",
      "zh_TW": "to run; to manage (a business)",
      "zh_CN": "to run; to manage (a business)",
      "ko": "to run; to manage (a business)",
      "zh_HK": "to run; to manage (a business)",
      "fr": "to run; to manage (a business)"
    },
    "example": {
      "ja": "<ruby>父<rt>ちち</rt></ruby>はレストランを<ruby>経営<rt>けいえい</rt></ruby>しています。",
      "en": "My father runs a restaurant.",
      "zh_TW": "<ruby>父<rt>ちち</rt></ruby>はレストランを<ruby>経営<rt>けいえい</rt></ruby>しています。",
      "zh_CN": "<ruby>父<rt>ちち</rt></ruby>はレストランを<ruby>経営<rt>けいえい</rt></ruby>しています。",
      "ko": "<ruby>父<rt>ちち</rt></ruby>はレストランを<ruby>経営<rt>けいえい</rt></ruby>しています。",
      "zh_HK": "<ruby>父<rt>ちち</rt></ruby>はレストランを<ruby>経営<rt>けいえい</rt></ruby>しています。",
      "fr": "<ruby>父<rt>ちち</rt></ruby>はレストランを<ruby>経営<rt>けいえい</rt></ruby>しています。"
    },
    "related": "けいえいする（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_007",
    "word": "家族経営",
    "reading": "かぞくけいえい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "family-run (business)",
      "ja": "家族経営",
      "zh_TW": "family-run (business)",
      "zh_CN": "family-run (business)",
      "ko": "family-run (business)",
      "zh_HK": "family-run (business)",
      "fr": "family-run (business)"
    },
    "example": {
      "ja": "ここは<ruby>家族経営<rt>かぞくけいえい</rt></ruby>の<ruby>小<rt>ちい</rt></ruby>さな<ruby>旅館<rt>りょかん</rt></ruby>です。",
      "en": "This is a small family-run inn.",
      "zh_TW": "ここは<ruby>家族経営<rt>かぞくけいえい</rt></ruby>の<ruby>小<rt>ちい</rt></ruby>さな<ruby>旅館<rt>りょかん</rt></ruby>です。",
      "zh_CN": "ここは<ruby>家族経営<rt>かぞくけいえい</rt></ruby>の<ruby>小<rt>ちい</rt></ruby>さな<ruby>旅館<rt>りょかん</rt></ruby>です。",
      "ko": "ここは<ruby>家族経営<rt>かぞくけいえい</rt></ruby>の<ruby>小<rt>ちい</rt></ruby>さな<ruby>旅館<rt>りょかん</rt></ruby>です。",
      "zh_HK": "ここは<ruby>家族経営<rt>かぞくけいえい</rt></ruby>の<ruby>小<rt>ちい</rt></ruby>さな<ruby>旅館<rt>りょかん</rt></ruby>です。",
      "fr": "ここは<ruby>家族経営<rt>かぞくけいえい</rt></ruby>の<ruby>小<rt>ちい</rt></ruby>さな<ruby>旅館<rt>りょかん</rt></ruby>です。"
    },
    "related": "かぞくけいえい（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_008",
    "word": "大家族",
    "reading": "だいかぞく",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "large family",
      "ja": "大家族",
      "zh_TW": "large family",
      "zh_CN": "large family",
      "ko": "large family",
      "zh_HK": "large family",
      "fr": "large family"
    },
    "example": {
      "ja": "<ruby>私<rt>わたし</rt></ruby>は<ruby>大家族<rt>だいかぞく</rt></ruby>で<ruby>育<rt>そだ</rt></ruby>ちました。",
      "en": "I grew up in a large family.",
      "zh_TW": "<ruby>私<rt>わたし</rt></ruby>は<ruby>大家族<rt>だいかぞく</rt></ruby>で<ruby>育<rt>そだ</rt></ruby>ちました。",
      "zh_CN": "<ruby>私<rt>わたし</rt></ruby>は<ruby>大家族<rt>だいかぞく</rt></ruby>で<ruby>育<rt>そだ</rt></ruby>ちました。",
      "ko": "<ruby>私<rt>わたし</rt></ruby>は<ruby>大家族<rt>だいかぞく</rt></ruby>で<ruby>育<rt>そだ</rt></ruby>ちました。",
      "zh_HK": "<ruby>私<rt>わたし</rt></ruby>は<ruby>大家族<rt>だいかぞく</rt></ruby>で<ruby>育<rt>そだ</rt></ruby>ちました。",
      "fr": "<ruby>私<rt>わたし</rt></ruby>は<ruby>大家族<rt>だいかぞく</rt></ruby>で<ruby>育<rt>そだ</rt></ruby>ちました。"
    },
    "related": "だいかぞく（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_009",
    "word": "亡くなる",
    "reading": "なくなる",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to pass away",
      "ja": "亡くなる",
      "zh_TW": "to pass away",
      "zh_CN": "to pass away",
      "ko": "to pass away",
      "zh_HK": "to pass away",
      "fr": "to pass away"
    },
    "example": {
      "ja": "<ruby>祖父<rt>そふ</rt></ruby>は<ruby>去年<rt>きょねん</rt></ruby><ruby>亡<rt>な</rt></ruby>くなりました。",
      "en": "My grandfather passed away last year.",
      "zh_TW": "<ruby>祖父<rt>そふ</rt></ruby>は<ruby>去年<rt>きょねん</rt></ruby><ruby>亡<rt>な</rt></ruby>くなりました。",
      "zh_CN": "<ruby>祖父<rt>そふ</rt></ruby>は<ruby>去年<rt>きょねん</rt></ruby><ruby>亡<rt>な</rt></ruby>くなりました。",
      "ko": "<ruby>祖父<rt>そふ</rt></ruby>は<ruby>去年<rt>きょねん</rt></ruby><ruby>亡<rt>な</rt></ruby>くなりました。",
      "zh_HK": "<ruby>祖父<rt>そふ</rt></ruby>は<ruby>去年<rt>きょねん</rt></ruby><ruby>亡<rt>な</rt></ruby>くなりました。",
      "fr": "<ruby>祖父<rt>そふ</rt></ruby>は<ruby>去年<rt>きょねん</rt></ruby><ruby>亡<rt>な</rt></ruby>くなりました。"
    },
    "related": "なくなる（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_010",
    "word": "肉体労働",
    "reading": "にくたいろうどう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "physical labor; manual labor",
      "ja": "肉体労働",
      "zh_TW": "physical labor; manual labor",
      "zh_CN": "physical labor; manual labor",
      "ko": "physical labor; manual labor",
      "zh_HK": "physical labor; manual labor",
      "fr": "physical labor; manual labor"
    },
    "example": {
      "ja": "<ruby>肉体労働<rt>にくたいろうどう</rt></ruby>は<ruby>大変<rt>たいへん</rt></ruby>です。",
      "en": "Manual labor is hard.",
      "zh_TW": "<ruby>肉体労働<rt>にくたいろうどう</rt></ruby>は<ruby>大変<rt>たいへん</rt></ruby>です。",
      "zh_CN": "<ruby>肉体労働<rt>にくたいろうどう</rt></ruby>は<ruby>大変<rt>たいへん</rt></ruby>です。",
      "ko": "<ruby>肉体労働<rt>にくたいろうどう</rt></ruby>は<ruby>大変<rt>たいへん</rt></ruby>です。",
      "zh_HK": "<ruby>肉体労働<rt>にくたいろうどう</rt></ruby>は<ruby>大変<rt>たいへん</rt></ruby>です。",
      "fr": "<ruby>肉体労働<rt>にくたいろうどう</rt></ruby>は<ruby>大変<rt>たいへん</rt></ruby>です。"
    },
    "related": "にくたいろうどう（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_011",
    "word": "人手不足",
    "reading": "ひとでぶそく",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "labor shortage; short-staffed",
      "ja": "人手不足",
      "zh_TW": "labor shortage; short-staffed",
      "zh_CN": "labor shortage; short-staffed",
      "ko": "labor shortage; short-staffed",
      "zh_HK": "labor shortage; short-staffed",
      "fr": "labor shortage; short-staffed"
    },
    "example": {
      "ja": "どこの<ruby>会社<rt>かいしゃ</rt></ruby>も<ruby>人手不足<rt>ひとでぶそく</rt></ruby>です。",
      "en": "Every company is short-staffed.",
      "zh_TW": "どこの<ruby>会社<rt>かいしゃ</rt></ruby>も<ruby>人手不足<rt>ひとでぶそく</rt></ruby>です。",
      "zh_CN": "どこの<ruby>会社<rt>かいしゃ</rt></ruby>も<ruby>人手不足<rt>ひとでぶそく</rt></ruby>です。",
      "ko": "どこの<ruby>会社<rt>かいしゃ</rt></ruby>も<ruby>人手不足<rt>ひとでぶそく</rt></ruby>です。",
      "zh_HK": "どこの<ruby>会社<rt>かいしゃ</rt></ruby>も<ruby>人手不足<rt>ひとでぶそく</rt></ruby>です。",
      "fr": "どこの<ruby>会社<rt>かいしゃ</rt></ruby>も<ruby>人手不足<rt>ひとでぶそく</rt></ruby>です。"
    },
    "related": "ひとでぶそく（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_012",
    "word": "足りない",
    "reading": "たりない",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "not enough; insufficient",
      "ja": "足りない",
      "zh_TW": "not enough; insufficient",
      "zh_CN": "not enough; insufficient",
      "ko": "not enough; insufficient",
      "zh_HK": "not enough; insufficient",
      "fr": "not enough; insufficient"
    },
    "example": {
      "ja": "お<ruby>金<rt>かね</rt></ruby>が<ruby>少<rt>すこ</rt></ruby>し<ruby>足<rt>た</rt></ruby>りません。",
      "en": "I'm a little short of money.",
      "zh_TW": "お<ruby>金<rt>かね</rt></ruby>が<ruby>少<rt>すこ</rt></ruby>し<ruby>足<rt>た</rt></ruby>りません。",
      "zh_CN": "お<ruby>金<rt>かね</rt></ruby>が<ruby>少<rt>すこ</rt></ruby>し<ruby>足<rt>た</rt></ruby>りません。",
      "ko": "お<ruby>金<rt>かね</rt></ruby>が<ruby>少<rt>すこ</rt></ruby>し<ruby>足<rt>た</rt></ruby>りません。",
      "zh_HK": "お<ruby>金<rt>かね</rt></ruby>が<ruby>少<rt>すこ</rt></ruby>し<ruby>足<rt>た</rt></ruby>りません。",
      "fr": "お<ruby>金<rt>かね</rt></ruby>が<ruby>少<rt>すこ</rt></ruby>し<ruby>足<rt>た</rt></ruby>りません。"
    },
    "related": "たりない（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_013",
    "word": "不足する",
    "reading": "ふそくする",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to be lacking; to run short",
      "ja": "不足する",
      "zh_TW": "to be lacking; to run short",
      "zh_CN": "to be lacking; to run short",
      "ko": "to be lacking; to run short",
      "zh_HK": "to be lacking; to run short",
      "fr": "to be lacking; to run short"
    },
    "example": {
      "ja": "<ruby>最近<rt>さいきん</rt></ruby>、<ruby>睡眠<rt>すいみん</rt></ruby>が<ruby>不足<rt>ふそく</rt></ruby>しています。",
      "en": "Lately I haven't been getting enough sleep.",
      "zh_TW": "<ruby>最近<rt>さいきん</rt></ruby>、<ruby>睡眠<rt>すいみん</rt></ruby>が<ruby>不足<rt>ふそく</rt></ruby>しています。",
      "zh_CN": "<ruby>最近<rt>さいきん</rt></ruby>、<ruby>睡眠<rt>すいみん</rt></ruby>が<ruby>不足<rt>ふそく</rt></ruby>しています。",
      "ko": "<ruby>最近<rt>さいきん</rt></ruby>、<ruby>睡眠<rt>すいみん</rt></ruby>が<ruby>不足<rt>ふそく</rt></ruby>しています。",
      "zh_HK": "<ruby>最近<rt>さいきん</rt></ruby>、<ruby>睡眠<rt>すいみん</rt></ruby>が<ruby>不足<rt>ふそく</rt></ruby>しています。",
      "fr": "<ruby>最近<rt>さいきん</rt></ruby>、<ruby>睡眠<rt>すいみん</rt></ruby>が<ruby>不足<rt>ふそく</rt></ruby>しています。"
    },
    "related": "ふそくする（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_014",
    "word": "農場",
    "reading": "のうじょう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "farm",
      "ja": "農場",
      "zh_TW": "farm",
      "zh_CN": "farm",
      "ko": "farm",
      "zh_HK": "farm",
      "fr": "farm"
    },
    "example": {
      "ja": "<ruby>北海道<rt>ほっかいどう</rt></ruby>の<ruby>農場<rt>のうじょう</rt></ruby>で<ruby>働<rt>はたら</rt></ruby>いています。",
      "en": "I work on a farm in Hokkaido.",
      "zh_TW": "<ruby>北海道<rt>ほっかいどう</rt></ruby>の<ruby>農場<rt>のうじょう</rt></ruby>で<ruby>働<rt>はたら</rt></ruby>いています。",
      "zh_CN": "<ruby>北海道<rt>ほっかいどう</rt></ruby>の<ruby>農場<rt>のうじょう</rt></ruby>で<ruby>働<rt>はたら</rt></ruby>いています。",
      "ko": "<ruby>北海道<rt>ほっかいどう</rt></ruby>の<ruby>農場<rt>のうじょう</rt></ruby>で<ruby>働<rt>はたら</rt></ruby>いています。",
      "zh_HK": "<ruby>北海道<rt>ほっかいどう</rt></ruby>の<ruby>農場<rt>のうじょう</rt></ruby>で<ruby>働<rt>はたら</rt></ruby>いています。",
      "fr": "<ruby>北海道<rt>ほっかいどう</rt></ruby>の<ruby>農場<rt>のうじょう</rt></ruby>で<ruby>働<rt>はたら</rt></ruby>いています。"
    },
    "related": "のうじょう（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_015",
    "word": "進出する",
    "reading": "しんしゅつする",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to expand into; to enter (a market)",
      "ja": "進出する",
      "zh_TW": "to expand into; to enter (a market)",
      "zh_CN": "to expand into; to enter (a market)",
      "ko": "to expand into; to enter (a market)",
      "zh_HK": "to expand into; to enter (a market)",
      "fr": "to expand into; to enter (a market)"
    },
    "example": {
      "ja": "その<ruby>会社<rt>かいしゃ</rt></ruby>は<ruby>海外<rt>かいがい</rt></ruby>に<ruby>進出<rt>しんしゅつ</rt></ruby>しました。",
      "en": "The company expanded overseas.",
      "zh_TW": "その<ruby>会社<rt>かいしゃ</rt></ruby>は<ruby>海外<rt>かいがい</rt></ruby>に<ruby>進出<rt>しんしゅつ</rt></ruby>しました。",
      "zh_CN": "その<ruby>会社<rt>かいしゃ</rt></ruby>は<ruby>海外<rt>かいがい</rt></ruby>に<ruby>進出<rt>しんしゅつ</rt></ruby>しました。",
      "ko": "その<ruby>会社<rt>かいしゃ</rt></ruby>は<ruby>海外<rt>かいがい</rt></ruby>に<ruby>進出<rt>しんしゅつ</rt></ruby>しました。",
      "zh_HK": "その<ruby>会社<rt>かいしゃ</rt></ruby>は<ruby>海外<rt>かいがい</rt></ruby>に<ruby>進出<rt>しんしゅつ</rt></ruby>しました。",
      "fr": "その<ruby>会社<rt>かいしゃ</rt></ruby>は<ruby>海外<rt>かいがい</rt></ruby>に<ruby>進出<rt>しんしゅつ</rt></ruby>しました。"
    },
    "related": "しんしゅつする（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_016",
    "word": "〜箇所",
    "reading": "〜かしょ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "counter for places/spots",
      "ja": "〜箇所",
      "zh_TW": "counter for places/spots",
      "zh_CN": "counter for places/spots",
      "ko": "counter for places/spots",
      "zh_HK": "counter for places/spots",
      "fr": "counter for places/spots"
    },
    "example": {
      "ja": "<ruby>間違<rt>まちが</rt></ruby>いが3<ruby>箇所<rt>かしょ</rt></ruby>あります。",
      "en": "There are mistakes in three places.",
      "zh_TW": "<ruby>間違<rt>まちが</rt></ruby>いが3<ruby>箇所<rt>かしょ</rt></ruby>あります。",
      "zh_CN": "<ruby>間違<rt>まちが</rt></ruby>いが3<ruby>箇所<rt>かしょ</rt></ruby>あります。",
      "ko": "<ruby>間違<rt>まちが</rt></ruby>いが3<ruby>箇所<rt>かしょ</rt></ruby>あります。",
      "zh_HK": "<ruby>間違<rt>まちが</rt></ruby>いが3<ruby>箇所<rt>かしょ</rt></ruby>あります。",
      "fr": "<ruby>間違<rt>まちが</rt></ruby>いが3<ruby>箇所<rt>かしょ</rt></ruby>あります。"
    },
    "related": "〜かしょ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_017",
    "word": "田んぼ",
    "reading": "たんぼ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "rice paddy",
      "ja": "田んぼ",
      "zh_TW": "rice paddy",
      "zh_CN": "rice paddy",
      "ko": "rice paddy",
      "zh_HK": "rice paddy",
      "fr": "rice paddy"
    },
    "example": {
      "ja": "<ruby>家<rt>いえ</rt></ruby>の<ruby>周<rt>まわ</rt></ruby>りは<ruby>田<rt>た</rt></ruby>んぼばかりです。",
      "en": "There's nothing but rice paddies around my house.",
      "zh_TW": "<ruby>家<rt>いえ</rt></ruby>の<ruby>周<rt>まわ</rt></ruby>りは<ruby>田<rt>た</rt></ruby>んぼばかりです。",
      "zh_CN": "<ruby>家<rt>いえ</rt></ruby>の<ruby>周<rt>まわ</rt></ruby>りは<ruby>田<rt>た</rt></ruby>んぼばかりです。",
      "ko": "<ruby>家<rt>いえ</rt></ruby>の<ruby>周<rt>まわ</rt></ruby>りは<ruby>田<rt>た</rt></ruby>んぼばかりです。",
      "zh_HK": "<ruby>家<rt>いえ</rt></ruby>の<ruby>周<rt>まわ</rt></ruby>りは<ruby>田<rt>た</rt></ruby>んぼばかりです。",
      "fr": "<ruby>家<rt>いえ</rt></ruby>の<ruby>周<rt>まわ</rt></ruby>りは<ruby>田<rt>た</rt></ruby>んぼばかりです。"
    },
    "related": "たんぼ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_018",
    "word": "滝",
    "reading": "たき",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "waterfall",
      "ja": "滝",
      "zh_TW": "waterfall",
      "zh_CN": "waterfall",
      "ko": "waterfall",
      "zh_HK": "waterfall",
      "fr": "waterfall"
    },
    "example": {
      "ja": "この<ruby>滝<rt>たき</rt></ruby>はとても<ruby>有名<rt>ゆうめい</rt></ruby>です。",
      "en": "This waterfall is very famous.",
      "zh_TW": "この<ruby>滝<rt>たき</rt></ruby>はとても<ruby>有名<rt>ゆうめい</rt></ruby>です。",
      "zh_CN": "この<ruby>滝<rt>たき</rt></ruby>はとても<ruby>有名<rt>ゆうめい</rt></ruby>です。",
      "ko": "この<ruby>滝<rt>たき</rt></ruby>はとても<ruby>有名<rt>ゆうめい</rt></ruby>です。",
      "zh_HK": "この<ruby>滝<rt>たき</rt></ruby>はとても<ruby>有名<rt>ゆうめい</rt></ruby>です。",
      "fr": "この<ruby>滝<rt>たき</rt></ruby>はとても<ruby>有名<rt>ゆうめい</rt></ruby>です。"
    },
    "related": "たき（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_019",
    "word": "無事",
    "reading": "ぶじ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "safe; safely; without incident",
      "ja": "無事",
      "zh_TW": "safe; safely; without incident",
      "zh_CN": "safe; safely; without incident",
      "ko": "safe; safely; without incident",
      "zh_HK": "safe; safely; without incident",
      "fr": "safe; safely; without incident"
    },
    "example": {
      "ja": "<ruby>無事<rt>ぶじ</rt></ruby>に<ruby>家<rt>いえ</rt></ruby>に<ruby>着<rt>つ</rt></ruby>きました。",
      "en": "I got home safely.",
      "zh_TW": "<ruby>無事<rt>ぶじ</rt></ruby>に<ruby>家<rt>いえ</rt></ruby>に<ruby>着<rt>つ</rt></ruby>きました。",
      "zh_CN": "<ruby>無事<rt>ぶじ</rt></ruby>に<ruby>家<rt>いえ</rt></ruby>に<ruby>着<rt>つ</rt></ruby>きました。",
      "ko": "<ruby>無事<rt>ぶじ</rt></ruby>に<ruby>家<rt>いえ</rt></ruby>に<ruby>着<rt>つ</rt></ruby>きました。",
      "zh_HK": "<ruby>無事<rt>ぶじ</rt></ruby>に<ruby>家<rt>いえ</rt></ruby>に<ruby>着<rt>つ</rt></ruby>きました。",
      "fr": "<ruby>無事<rt>ぶじ</rt></ruby>に<ruby>家<rt>いえ</rt></ruby>に<ruby>着<rt>つ</rt></ruby>きました。"
    },
    "related": "ぶじ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_020",
    "word": "地下鉄",
    "reading": "ちかてつ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "subway",
      "ja": "地下鉄",
      "zh_TW": "subway",
      "zh_CN": "subway",
      "ko": "subway",
      "zh_HK": "subway",
      "fr": "subway"
    },
    "example": {
      "ja": "<ruby>地下鉄<rt>ちかてつ</rt></ruby>で<ruby>会社<rt>かいしゃ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "en": "I go to work by subway.",
      "zh_TW": "<ruby>地下鉄<rt>ちかてつ</rt></ruby>で<ruby>会社<rt>かいしゃ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "zh_CN": "<ruby>地下鉄<rt>ちかてつ</rt></ruby>で<ruby>会社<rt>かいしゃ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "ko": "<ruby>地下鉄<rt>ちかてつ</rt></ruby>で<ruby>会社<rt>かいしゃ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "zh_HK": "<ruby>地下鉄<rt>ちかてつ</rt></ruby>で<ruby>会社<rt>かいしゃ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "fr": "<ruby>地下鉄<rt>ちかてつ</rt></ruby>で<ruby>会社<rt>かいしゃ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。"
    },
    "related": "ちかてつ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_021",
    "word": "宗教",
    "reading": "しゅうきょう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "religion",
      "ja": "宗教",
      "zh_TW": "religion",
      "zh_CN": "religion",
      "ko": "religion",
      "zh_HK": "religion",
      "fr": "religion"
    },
    "example": {
      "ja": "<ruby>日本<rt>にほん</rt></ruby>にはいろいろな<ruby>宗教<rt>しゅうきょう</rt></ruby>があります。",
      "en": "There are various religions in Japan.",
      "zh_TW": "<ruby>日本<rt>にほん</rt></ruby>にはいろいろな<ruby>宗教<rt>しゅうきょう</rt></ruby>があります。",
      "zh_CN": "<ruby>日本<rt>にほん</rt></ruby>にはいろいろな<ruby>宗教<rt>しゅうきょう</rt></ruby>があります。",
      "ko": "<ruby>日本<rt>にほん</rt></ruby>にはいろいろな<ruby>宗教<rt>しゅうきょう</rt></ruby>があります。",
      "zh_HK": "<ruby>日本<rt>にほん</rt></ruby>にはいろいろな<ruby>宗教<rt>しゅうきょう</rt></ruby>があります。",
      "fr": "<ruby>日本<rt>にほん</rt></ruby>にはいろいろな<ruby>宗教<rt>しゅうきょう</rt></ruby>があります。"
    },
    "related": "しゅうきょう（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_022",
    "word": "存在",
    "reading": "そんざい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "existence; presence",
      "ja": "存在",
      "zh_TW": "existence; presence",
      "zh_CN": "existence; presence",
      "ko": "existence; presence",
      "zh_HK": "existence; presence",
      "fr": "existence; presence"
    },
    "example": {
      "ja": "<ruby>幽霊<rt>ゆうれい</rt></ruby>の<ruby>存在<rt>そんざい</rt></ruby>を<ruby>信<rt>しん</rt></ruby>じますか。",
      "en": "Do you believe in the existence of ghosts?",
      "zh_TW": "<ruby>幽霊<rt>ゆうれい</rt></ruby>の<ruby>存在<rt>そんざい</rt></ruby>を<ruby>信<rt>しん</rt></ruby>じますか。",
      "zh_CN": "<ruby>幽霊<rt>ゆうれい</rt></ruby>の<ruby>存在<rt>そんざい</rt></ruby>を<ruby>信<rt>しん</rt></ruby>じますか。",
      "ko": "<ruby>幽霊<rt>ゆうれい</rt></ruby>の<ruby>存在<rt>そんざい</rt></ruby>を<ruby>信<rt>しん</rt></ruby>じますか。",
      "zh_HK": "<ruby>幽霊<rt>ゆうれい</rt></ruby>の<ruby>存在<rt>そんざい</rt></ruby>を<ruby>信<rt>しん</rt></ruby>じますか。",
      "fr": "<ruby>幽霊<rt>ゆうれい</rt></ruby>の<ruby>存在<rt>そんざい</rt></ruby>を<ruby>信<rt>しん</rt></ruby>じますか。"
    },
    "related": "そんざい（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_023",
    "word": "仏教",
    "reading": "ぶっきょう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "Buddhism",
      "ja": "仏教",
      "zh_TW": "Buddhism",
      "zh_CN": "Buddhism",
      "ko": "Buddhism",
      "zh_HK": "Buddhism",
      "fr": "Buddhism"
    },
    "example": {
      "ja": "<ruby>仏教<rt>ぶっきょう</rt></ruby>はインドで<ruby>生<rt>う</rt></ruby>まれました。",
      "en": "Buddhism originated in India.",
      "zh_TW": "<ruby>仏教<rt>ぶっきょう</rt></ruby>はインドで<ruby>生<rt>う</rt></ruby>まれました。",
      "zh_CN": "<ruby>仏教<rt>ぶっきょう</rt></ruby>はインドで<ruby>生<rt>う</rt></ruby>まれました。",
      "ko": "<ruby>仏教<rt>ぶっきょう</rt></ruby>はインドで<ruby>生<rt>う</rt></ruby>まれました。",
      "zh_HK": "<ruby>仏教<rt>ぶっきょう</rt></ruby>はインドで<ruby>生<rt>う</rt></ruby>まれました。",
      "fr": "<ruby>仏教<rt>ぶっきょう</rt></ruby>はインドで<ruby>生<rt>う</rt></ruby>まれました。"
    },
    "related": "ぶっきょう（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_024",
    "word": "お正月",
    "reading": "おしょうがつ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "New Year (holidays)",
      "ja": "お正月",
      "zh_TW": "New Year (holidays)",
      "zh_CN": "New Year (holidays)",
      "ko": "New Year (holidays)",
      "zh_HK": "New Year (holidays)",
      "fr": "New Year (holidays)"
    },
    "example": {
      "ja": "お<ruby>正月<rt>しょうがつ</rt></ruby>は<ruby>家族<rt>かぞく</rt></ruby>と<ruby>過<rt>す</rt></ruby>ごします。",
      "en": "I spend New Year's with my family.",
      "zh_TW": "お<ruby>正月<rt>しょうがつ</rt></ruby>は<ruby>家族<rt>かぞく</rt></ruby>と<ruby>過<rt>す</rt></ruby>ごします。",
      "zh_CN": "お<ruby>正月<rt>しょうがつ</rt></ruby>は<ruby>家族<rt>かぞく</rt></ruby>と<ruby>過<rt>す</rt></ruby>ごします。",
      "ko": "お<ruby>正月<rt>しょうがつ</rt></ruby>は<ruby>家族<rt>かぞく</rt></ruby>と<ruby>過<rt>す</rt></ruby>ごします。",
      "zh_HK": "お<ruby>正月<rt>しょうがつ</rt></ruby>は<ruby>家族<rt>かぞく</rt></ruby>と<ruby>過<rt>す</rt></ruby>ごします。",
      "fr": "お<ruby>正月<rt>しょうがつ</rt></ruby>は<ruby>家族<rt>かぞく</rt></ruby>と<ruby>過<rt>す</rt></ruby>ごします。"
    },
    "related": "おしょうがつ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_025",
    "word": "安くなる",
    "reading": "やすくなる",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to become cheaper",
      "ja": "安くなる",
      "zh_TW": "to become cheaper",
      "zh_CN": "to become cheaper",
      "ko": "to become cheaper",
      "zh_HK": "to become cheaper",
      "fr": "to become cheaper"
    },
    "example": {
      "ja": "<ruby>夜<rt>よる</rt></ruby>になると、お<ruby>弁当<rt>べんとう</rt></ruby>が<ruby>安<rt>やす</rt></ruby>くなります。",
      "en": "Bento boxes get cheaper at night.",
      "zh_TW": "<ruby>夜<rt>よる</rt></ruby>になると、お<ruby>弁当<rt>べんとう</rt></ruby>が<ruby>安<rt>やす</rt></ruby>くなります。",
      "zh_CN": "<ruby>夜<rt>よる</rt></ruby>になると、お<ruby>弁当<rt>べんとう</rt></ruby>が<ruby>安<rt>やす</rt></ruby>くなります。",
      "ko": "<ruby>夜<rt>よる</rt></ruby>になると、お<ruby>弁当<rt>べんとう</rt></ruby>が<ruby>安<rt>やす</rt></ruby>くなります。",
      "zh_HK": "<ruby>夜<rt>よる</rt></ruby>になると、お<ruby>弁当<rt>べんとう</rt></ruby>が<ruby>安<rt>やす</rt></ruby>くなります。",
      "fr": "<ruby>夜<rt>よる</rt></ruby>になると、お<ruby>弁当<rt>べんとう</rt></ruby>が<ruby>安<rt>やす</rt></ruby>くなります。"
    },
    "related": "やすくなる（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_026",
    "word": "セール",
    "reading": "セール",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "sale",
      "ja": "セール",
      "zh_TW": "sale",
      "zh_CN": "sale",
      "ko": "sale",
      "zh_HK": "sale",
      "fr": "sale"
    },
    "example": {
      "ja": "デパートでセールをしています。",
      "en": "There's a sale at the department store.",
      "zh_TW": "デパートでセールをしています。",
      "zh_CN": "デパートでセールをしています。",
      "ko": "デパートでセールをしています。",
      "zh_HK": "デパートでセールをしています。",
      "fr": "デパートでセールをしています。"
    },
    "related": "セール（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_027",
    "word": "お葬式",
    "reading": "おそうしき",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "funeral",
      "ja": "お葬式",
      "zh_TW": "funeral",
      "zh_CN": "funeral",
      "ko": "funeral",
      "zh_HK": "funeral",
      "fr": "funeral"
    },
    "example": {
      "ja": "<ruby>明日<rt>あした</rt></ruby>、<ruby>祖母<rt>そぼ</rt></ruby>のお<ruby>葬式<rt>そうしき</rt></ruby>があります。",
      "en": "My grandmother's funeral is tomorrow.",
      "zh_TW": "<ruby>明日<rt>あした</rt></ruby>、<ruby>祖母<rt>そぼ</rt></ruby>のお<ruby>葬式<rt>そうしき</rt></ruby>があります。",
      "zh_CN": "<ruby>明日<rt>あした</rt></ruby>、<ruby>祖母<rt>そぼ</rt></ruby>のお<ruby>葬式<rt>そうしき</rt></ruby>があります。",
      "ko": "<ruby>明日<rt>あした</rt></ruby>、<ruby>祖母<rt>そぼ</rt></ruby>のお<ruby>葬式<rt>そうしき</rt></ruby>があります。",
      "zh_HK": "<ruby>明日<rt>あした</rt></ruby>、<ruby>祖母<rt>そぼ</rt></ruby>のお<ruby>葬式<rt>そうしき</rt></ruby>があります。",
      "fr": "<ruby>明日<rt>あした</rt></ruby>、<ruby>祖母<rt>そぼ</rt></ruby>のお<ruby>葬式<rt>そうしき</rt></ruby>があります。"
    },
    "related": "おそうしき（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_028",
    "word": "貿易",
    "reading": "ぼうえき",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "(international) trade",
      "ja": "貿易",
      "zh_TW": "(international) trade",
      "zh_CN": "(international) trade",
      "ko": "(international) trade",
      "zh_HK": "(international) trade",
      "fr": "(international) trade"
    },
    "example": {
      "ja": "<ruby>日本<rt>にほん</rt></ruby>は<ruby>多<rt>おお</rt></ruby>くの<ruby>国<rt>くに</rt></ruby>と<ruby>貿易<rt>ぼうえき</rt></ruby>をしています。",
      "en": "Japan trades with many countries.",
      "zh_TW": "<ruby>日本<rt>にほん</rt></ruby>は<ruby>多<rt>おお</rt></ruby>くの<ruby>国<rt>くに</rt></ruby>と<ruby>貿易<rt>ぼうえき</rt></ruby>をしています。",
      "zh_CN": "<ruby>日本<rt>にほん</rt></ruby>は<ruby>多<rt>おお</rt></ruby>くの<ruby>国<rt>くに</rt></ruby>と<ruby>貿易<rt>ぼうえき</rt></ruby>をしています。",
      "ko": "<ruby>日本<rt>にほん</rt></ruby>は<ruby>多<rt>おお</rt></ruby>くの<ruby>国<rt>くに</rt></ruby>と<ruby>貿易<rt>ぼうえき</rt></ruby>をしています。",
      "zh_HK": "<ruby>日本<rt>にほん</rt></ruby>は<ruby>多<rt>おお</rt></ruby>くの<ruby>国<rt>くに</rt></ruby>と<ruby>貿易<rt>ぼうえき</rt></ruby>をしています。",
      "fr": "<ruby>日本<rt>にほん</rt></ruby>は<ruby>多<rt>おお</rt></ruby>くの<ruby>国<rt>くに</rt></ruby>と<ruby>貿易<rt>ぼうえき</rt></ruby>をしています。"
    },
    "related": "ぼうえき（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_029",
    "word": "政府",
    "reading": "せいふ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "government",
      "ja": "政府",
      "zh_TW": "government",
      "zh_CN": "government",
      "ko": "government",
      "zh_HK": "government",
      "fr": "government"
    },
    "example": {
      "ja": "<ruby>政府<rt>せいふ</rt></ruby>が<ruby>新<rt>あたら</rt></ruby>しい<ruby>政策<rt>せいさく</rt></ruby>を<ruby>発表<rt>はっぴょう</rt></ruby>しました。",
      "en": "The government announced a new policy.",
      "zh_TW": "<ruby>政府<rt>せいふ</rt></ruby>が<ruby>新<rt>あたら</rt></ruby>しい<ruby>政策<rt>せいさく</rt></ruby>を<ruby>発表<rt>はっぴょう</rt></ruby>しました。",
      "zh_CN": "<ruby>政府<rt>せいふ</rt></ruby>が<ruby>新<rt>あたら</rt></ruby>しい<ruby>政策<rt>せいさく</rt></ruby>を<ruby>発表<rt>はっぴょう</rt></ruby>しました。",
      "ko": "<ruby>政府<rt>せいふ</rt></ruby>が<ruby>新<rt>あたら</rt></ruby>しい<ruby>政策<rt>せいさく</rt></ruby>を<ruby>発表<rt>はっぴょう</rt></ruby>しました。",
      "zh_HK": "<ruby>政府<rt>せいふ</rt></ruby>が<ruby>新<rt>あたら</rt></ruby>しい<ruby>政策<rt>せいさく</rt></ruby>を<ruby>発表<rt>はっぴょう</rt></ruby>しました。",
      "fr": "<ruby>政府<rt>せいふ</rt></ruby>が<ruby>新<rt>あたら</rt></ruby>しい<ruby>政策<rt>せいさく</rt></ruby>を<ruby>発表<rt>はっぴょう</rt></ruby>しました。"
    },
    "related": "せいふ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_030",
    "word": "最優先",
    "reading": "さいゆうせん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "top priority",
      "ja": "最優先",
      "zh_TW": "top priority",
      "zh_CN": "top priority",
      "ko": "top priority",
      "zh_HK": "top priority",
      "fr": "top priority"
    },
    "example": {
      "ja": "<ruby>安全<rt>あんぜん</rt></ruby>が<ruby>最優先<rt>さいゆうせん</rt></ruby>です。",
      "en": "Safety is the top priority.",
      "zh_TW": "<ruby>安全<rt>あんぜん</rt></ruby>が<ruby>最優先<rt>さいゆうせん</rt></ruby>です。",
      "zh_CN": "<ruby>安全<rt>あんぜん</rt></ruby>が<ruby>最優先<rt>さいゆうせん</rt></ruby>です。",
      "ko": "<ruby>安全<rt>あんぜん</rt></ruby>が<ruby>最優先<rt>さいゆうせん</rt></ruby>です。",
      "zh_HK": "<ruby>安全<rt>あんぜん</rt></ruby>が<ruby>最優先<rt>さいゆうせん</rt></ruby>です。",
      "fr": "<ruby>安全<rt>あんぜん</rt></ruby>が<ruby>最優先<rt>さいゆうせん</rt></ruby>です。"
    },
    "related": "さいゆうせん（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_031",
    "word": "転生",
    "reading": "てんせい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "reincarnation",
      "ja": "転生",
      "zh_TW": "reincarnation",
      "zh_CN": "reincarnation",
      "ko": "reincarnation",
      "zh_HK": "reincarnation",
      "fr": "reincarnation"
    },
    "example": {
      "ja": "<ruby>異世界<rt>いせかい</rt></ruby>に<ruby>転生<rt>てんせい</rt></ruby>するアニメが<ruby>人気<rt>にんき</rt></ruby>です。",
      "en": "Anime about being reincarnated in another world is popular.",
      "zh_TW": "<ruby>異世界<rt>いせかい</rt></ruby>に<ruby>転生<rt>てんせい</rt></ruby>するアニメが<ruby>人気<rt>にんき</rt></ruby>です。",
      "zh_CN": "<ruby>異世界<rt>いせかい</rt></ruby>に<ruby>転生<rt>てんせい</rt></ruby>するアニメが<ruby>人気<rt>にんき</rt></ruby>です。",
      "ko": "<ruby>異世界<rt>いせかい</rt></ruby>に<ruby>転生<rt>てんせい</rt></ruby>するアニメが<ruby>人気<rt>にんき</rt></ruby>です。",
      "zh_HK": "<ruby>異世界<rt>いせかい</rt></ruby>に<ruby>転生<rt>てんせい</rt></ruby>するアニメが<ruby>人気<rt>にんき</rt></ruby>です。",
      "fr": "<ruby>異世界<rt>いせかい</rt></ruby>に<ruby>転生<rt>てんせい</rt></ruby>するアニメが<ruby>人気<rt>にんき</rt></ruby>です。"
    },
    "related": "てんせい（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_032",
    "word": "生まれ変わる",
    "reading": "うまれかわる",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to be reborn",
      "ja": "生まれ変わる",
      "zh_TW": "to be reborn",
      "zh_CN": "to be reborn",
      "ko": "to be reborn",
      "zh_HK": "to be reborn",
      "fr": "to be reborn"
    },
    "example": {
      "ja": "<ruby>生<rt>う</rt></ruby>まれ<ruby>変<rt>か</rt></ruby>わったら、<ruby>鳥<rt>とり</rt></ruby>になりたいです。",
      "en": "If I'm reborn, I want to be a bird.",
      "zh_TW": "<ruby>生<rt>う</rt></ruby>まれ<ruby>変<rt>か</rt></ruby>わったら、<ruby>鳥<rt>とり</rt></ruby>になりたいです。",
      "zh_CN": "<ruby>生<rt>う</rt></ruby>まれ<ruby>変<rt>か</rt></ruby>わったら、<ruby>鳥<rt>とり</rt></ruby>になりたいです。",
      "ko": "<ruby>生<rt>う</rt></ruby>まれ<ruby>変<rt>か</rt></ruby>わったら、<ruby>鳥<rt>とり</rt></ruby>になりたいです。",
      "zh_HK": "<ruby>生<rt>う</rt></ruby>まれ<ruby>変<rt>か</rt></ruby>わったら、<ruby>鳥<rt>とり</rt></ruby>になりたいです。",
      "fr": "<ruby>生<rt>う</rt></ruby>まれ<ruby>変<rt>か</rt></ruby>わったら、<ruby>鳥<rt>とり</rt></ruby>になりたいです。"
    },
    "related": "うまれかわる（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_033",
    "word": "救う",
    "reading": "すくう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to save; to rescue",
      "ja": "救う",
      "zh_TW": "to save; to rescue",
      "zh_CN": "to save; to rescue",
      "ko": "to save; to rescue",
      "zh_HK": "to save; to rescue",
      "fr": "to save; to rescue"
    },
    "example": {
      "ja": "<ruby>医者<rt>いしゃ</rt></ruby>は<ruby>多<rt>おお</rt></ruby>くの<ruby>命<rt>いのち</rt></ruby>を<ruby>救<rt>すく</rt></ruby>います。",
      "en": "Doctors save many lives.",
      "zh_TW": "<ruby>医者<rt>いしゃ</rt></ruby>は<ruby>多<rt>おお</rt></ruby>くの<ruby>命<rt>いのち</rt></ruby>を<ruby>救<rt>すく</rt></ruby>います。",
      "zh_CN": "<ruby>医者<rt>いしゃ</rt></ruby>は<ruby>多<rt>おお</rt></ruby>くの<ruby>命<rt>いのち</rt></ruby>を<ruby>救<rt>すく</rt></ruby>います。",
      "ko": "<ruby>医者<rt>いしゃ</rt></ruby>は<ruby>多<rt>おお</rt></ruby>くの<ruby>命<rt>いのち</rt></ruby>を<ruby>救<rt>すく</rt></ruby>います。",
      "zh_HK": "<ruby>医者<rt>いしゃ</rt></ruby>は<ruby>多<rt>おお</rt></ruby>くの<ruby>命<rt>いのち</rt></ruby>を<ruby>救<rt>すく</rt></ruby>います。",
      "fr": "<ruby>医者<rt>いしゃ</rt></ruby>は<ruby>多<rt>おお</rt></ruby>くの<ruby>命<rt>いのち</rt></ruby>を<ruby>救<rt>すく</rt></ruby>います。"
    },
    "related": "すくう（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_034",
    "word": "脱出",
    "reading": "だっしゅつ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "escape",
      "ja": "脱出",
      "zh_TW": "escape",
      "zh_CN": "escape",
      "ko": "escape",
      "zh_HK": "escape",
      "fr": "escape"
    },
    "example": {
      "ja": "<ruby>燃<rt>も</rt></ruby>えている<ruby>建物<rt>たてもの</rt></ruby>から<ruby>脱出<rt>だっしゅつ</rt></ruby>しました。",
      "en": "They escaped from the burning building.",
      "zh_TW": "<ruby>燃<rt>も</rt></ruby>えている<ruby>建物<rt>たてもの</rt></ruby>から<ruby>脱出<rt>だっしゅつ</rt></ruby>しました。",
      "zh_CN": "<ruby>燃<rt>も</rt></ruby>えている<ruby>建物<rt>たてもの</rt></ruby>から<ruby>脱出<rt>だっしゅつ</rt></ruby>しました。",
      "ko": "<ruby>燃<rt>も</rt></ruby>えている<ruby>建物<rt>たてもの</rt></ruby>から<ruby>脱出<rt>だっしゅつ</rt></ruby>しました。",
      "zh_HK": "<ruby>燃<rt>も</rt></ruby>えている<ruby>建物<rt>たてもの</rt></ruby>から<ruby>脱出<rt>だっしゅつ</rt></ruby>しました。",
      "fr": "<ruby>燃<rt>も</rt></ruby>えている<ruby>建物<rt>たてもの</rt></ruby>から<ruby>脱出<rt>だっしゅつ</rt></ruby>しました。"
    },
    "related": "だっしゅつ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_035",
    "word": "逃げる",
    "reading": "にげる",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to run away; to flee",
      "ja": "逃げる",
      "zh_TW": "to run away; to flee",
      "zh_CN": "to run away; to flee",
      "ko": "to run away; to flee",
      "zh_HK": "to run away; to flee",
      "fr": "to run away; to flee"
    },
    "example": {
      "ja": "<ruby>猫<rt>ねこ</rt></ruby>が<ruby>逃<rt>に</rt></ruby>げてしまいました。",
      "en": "The cat ran away.",
      "zh_TW": "<ruby>猫<rt>ねこ</rt></ruby>が<ruby>逃<rt>に</rt></ruby>げてしまいました。",
      "zh_CN": "<ruby>猫<rt>ねこ</rt></ruby>が<ruby>逃<rt>に</rt></ruby>げてしまいました。",
      "ko": "<ruby>猫<rt>ねこ</rt></ruby>が<ruby>逃<rt>に</rt></ruby>げてしまいました。",
      "zh_HK": "<ruby>猫<rt>ねこ</rt></ruby>が<ruby>逃<rt>に</rt></ruby>げてしまいました。",
      "fr": "<ruby>猫<rt>ねこ</rt></ruby>が<ruby>逃<rt>に</rt></ruby>げてしまいました。"
    },
    "related": "にげる（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_036",
    "word": "荷物",
    "reading": "にもつ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "luggage; baggage; package",
      "ja": "荷物",
      "zh_TW": "luggage; baggage; package",
      "zh_CN": "luggage; baggage; package",
      "ko": "luggage; baggage; package",
      "zh_HK": "luggage; baggage; package",
      "fr": "luggage; baggage; package"
    },
    "example": {
      "ja": "<ruby>荷物<rt>にもつ</rt></ruby>が<ruby>重<rt>おも</rt></ruby>いです。",
      "en": "My luggage is heavy.",
      "zh_TW": "<ruby>荷物<rt>にもつ</rt></ruby>が<ruby>重<rt>おも</rt></ruby>いです。",
      "zh_CN": "<ruby>荷物<rt>にもつ</rt></ruby>が<ruby>重<rt>おも</rt></ruby>いです。",
      "ko": "<ruby>荷物<rt>にもつ</rt></ruby>が<ruby>重<rt>おも</rt></ruby>いです。",
      "zh_HK": "<ruby>荷物<rt>にもつ</rt></ruby>が<ruby>重<rt>おも</rt></ruby>いです。",
      "fr": "<ruby>荷物<rt>にもつ</rt></ruby>が<ruby>重<rt>おも</rt></ruby>いです。"
    },
    "related": "にもつ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_037",
    "word": "多機能",
    "reading": "たきのう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "multifunctional",
      "ja": "多機能",
      "zh_TW": "multifunctional",
      "zh_CN": "multifunctional",
      "ko": "multifunctional",
      "zh_HK": "multifunctional",
      "fr": "multifunctional"
    },
    "example": {
      "ja": "この<ruby>時計<rt>とけい</rt></ruby>はとても<ruby>多機能<rt>たきのう</rt></ruby>です。",
      "en": "This watch is very multifunctional.",
      "zh_TW": "この<ruby>時計<rt>とけい</rt></ruby>はとても<ruby>多機能<rt>たきのう</rt></ruby>です。",
      "zh_CN": "この<ruby>時計<rt>とけい</rt></ruby>はとても<ruby>多機能<rt>たきのう</rt></ruby>です。",
      "ko": "この<ruby>時計<rt>とけい</rt></ruby>はとても<ruby>多機能<rt>たきのう</rt></ruby>です。",
      "zh_HK": "この<ruby>時計<rt>とけい</rt></ruby>はとても<ruby>多機能<rt>たきのう</rt></ruby>です。",
      "fr": "この<ruby>時計<rt>とけい</rt></ruby>はとても<ruby>多機能<rt>たきのう</rt></ruby>です。"
    },
    "related": "たきのう（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_038",
    "word": "限定版",
    "reading": "げんていばん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "limited edition",
      "ja": "限定版",
      "zh_TW": "limited edition",
      "zh_CN": "limited edition",
      "ko": "limited edition",
      "zh_HK": "limited edition",
      "fr": "limited edition"
    },
    "example": {
      "ja": "<ruby>限定版<rt>げんていばん</rt></ruby>のゲームを<ruby>買<rt>か</rt></ruby>いました。",
      "en": "I bought the limited edition of the game.",
      "zh_TW": "<ruby>限定版<rt>げんていばん</rt></ruby>のゲームを<ruby>買<rt>か</rt></ruby>いました。",
      "zh_CN": "<ruby>限定版<rt>げんていばん</rt></ruby>のゲームを<ruby>買<rt>か</rt></ruby>いました。",
      "ko": "<ruby>限定版<rt>げんていばん</rt></ruby>のゲームを<ruby>買<rt>か</rt></ruby>いました。",
      "zh_HK": "<ruby>限定版<rt>げんていばん</rt></ruby>のゲームを<ruby>買<rt>か</rt></ruby>いました。",
      "fr": "<ruby>限定版<rt>げんていばん</rt></ruby>のゲームを<ruby>買<rt>か</rt></ruby>いました。"
    },
    "related": "げんていばん（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_039",
    "word": "現地人",
    "reading": "げんちじん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "local (person)",
      "ja": "現地人",
      "zh_TW": "local (person)",
      "zh_CN": "local (person)",
      "ko": "local (person)",
      "zh_HK": "local (person)",
      "fr": "local (person)"
    },
    "example": {
      "ja": "<ruby>現地人<rt>げんちじん</rt></ruby>しか<ruby>知<rt>し</rt></ruby>らないお<ruby>店<rt>みせ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました。",
      "en": "I went to a shop that only locals know about.",
      "zh_TW": "<ruby>現地人<rt>げんちじん</rt></ruby>しか<ruby>知<rt>し</rt></ruby>らないお<ruby>店<rt>みせ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました。",
      "zh_CN": "<ruby>現地人<rt>げんちじん</rt></ruby>しか<ruby>知<rt>し</rt></ruby>らないお<ruby>店<rt>みせ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました。",
      "ko": "<ruby>現地人<rt>げんちじん</rt></ruby>しか<ruby>知<rt>し</rt></ruby>らないお<ruby>店<rt>みせ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました。",
      "zh_HK": "<ruby>現地人<rt>げんちじん</rt></ruby>しか<ruby>知<rt>し</rt></ruby>らないお<ruby>店<rt>みせ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました。",
      "fr": "<ruby>現地人<rt>げんちじん</rt></ruby>しか<ruby>知<rt>し</rt></ruby>らないお<ruby>店<rt>みせ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました。"
    },
    "related": "げんちじん（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_040",
    "word": "車輪",
    "reading": "しゃりん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "wheel",
      "ja": "車輪",
      "zh_TW": "wheel",
      "zh_CN": "wheel",
      "ko": "wheel",
      "zh_HK": "wheel",
      "fr": "wheel"
    },
    "example": {
      "ja": "<ruby>自転車<rt>じてんしゃ</rt></ruby>の<ruby>車輪<rt>しゃりん</rt></ruby>が<ruby>壊<rt>こわ</rt></ruby>れました。",
      "en": "The bicycle wheel broke.",
      "zh_TW": "<ruby>自転車<rt>じてんしゃ</rt></ruby>の<ruby>車輪<rt>しゃりん</rt></ruby>が<ruby>壊<rt>こわ</rt></ruby>れました。",
      "zh_CN": "<ruby>自転車<rt>じてんしゃ</rt></ruby>の<ruby>車輪<rt>しゃりん</rt></ruby>が<ruby>壊<rt>こわ</rt></ruby>れました。",
      "ko": "<ruby>自転車<rt>じてんしゃ</rt></ruby>の<ruby>車輪<rt>しゃりん</rt></ruby>が<ruby>壊<rt>こわ</rt></ruby>れました。",
      "zh_HK": "<ruby>自転車<rt>じてんしゃ</rt></ruby>の<ruby>車輪<rt>しゃりん</rt></ruby>が<ruby>壊<rt>こわ</rt></ruby>れました。",
      "fr": "<ruby>自転車<rt>じてんしゃ</rt></ruby>の<ruby>車輪<rt>しゃりん</rt></ruby>が<ruby>壊<rt>こわ</rt></ruby>れました。"
    },
    "related": "しゃりん（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_041",
    "word": "口に合わない",
    "reading": "くちにあわない",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "not to one's taste",
      "ja": "口に合わない",
      "zh_TW": "not to one's taste",
      "zh_CN": "not to one's taste",
      "ko": "not to one's taste",
      "zh_HK": "not to one's taste",
      "fr": "not to one's taste"
    },
    "example": {
      "ja": "この<ruby>料理<rt>りょうり</rt></ruby>は<ruby>私<rt>わたし</rt></ruby>の<ruby>口<rt>くち</rt></ruby>に<ruby>合<rt>あ</rt></ruby>いません。",
      "en": "This dish isn't to my taste.",
      "zh_TW": "この<ruby>料理<rt>りょうり</rt></ruby>は<ruby>私<rt>わたし</rt></ruby>の<ruby>口<rt>くち</rt></ruby>に<ruby>合<rt>あ</rt></ruby>いません。",
      "zh_CN": "この<ruby>料理<rt>りょうり</rt></ruby>は<ruby>私<rt>わたし</rt></ruby>の<ruby>口<rt>くち</rt></ruby>に<ruby>合<rt>あ</rt></ruby>いません。",
      "ko": "この<ruby>料理<rt>りょうり</rt></ruby>は<ruby>私<rt>わたし</rt></ruby>の<ruby>口<rt>くち</rt></ruby>に<ruby>合<rt>あ</rt></ruby>いません。",
      "zh_HK": "この<ruby>料理<rt>りょうり</rt></ruby>は<ruby>私<rt>わたし</rt></ruby>の<ruby>口<rt>くち</rt></ruby>に<ruby>合<rt>あ</rt></ruby>いません。",
      "fr": "この<ruby>料理<rt>りょうり</rt></ruby>は<ruby>私<rt>わたし</rt></ruby>の<ruby>口<rt>くち</rt></ruby>に<ruby>合<rt>あ</rt></ruby>いません。"
    },
    "related": "くちにあわない（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_042",
    "word": "保守的",
    "reading": "ほしゅてき",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "conservative",
      "ja": "保守的",
      "zh_TW": "conservative",
      "zh_CN": "conservative",
      "ko": "conservative",
      "zh_HK": "conservative",
      "fr": "conservative"
    },
    "example": {
      "ja": "<ruby>祖父<rt>そふ</rt></ruby>は<ruby>考<rt>かんが</rt></ruby>え<ruby>方<rt>かた</rt></ruby>が<ruby>保守的<rt>ほしゅてき</rt></ruby>です。",
      "en": "My grandfather has a conservative way of thinking.",
      "zh_TW": "<ruby>祖父<rt>そふ</rt></ruby>は<ruby>考<rt>かんが</rt></ruby>え<ruby>方<rt>かた</rt></ruby>が<ruby>保守的<rt>ほしゅてき</rt></ruby>です。",
      "zh_CN": "<ruby>祖父<rt>そふ</rt></ruby>は<ruby>考<rt>かんが</rt></ruby>え<ruby>方<rt>かた</rt></ruby>が<ruby>保守的<rt>ほしゅてき</rt></ruby>です。",
      "ko": "<ruby>祖父<rt>そふ</rt></ruby>は<ruby>考<rt>かんが</rt></ruby>え<ruby>方<rt>かた</rt></ruby>が<ruby>保守的<rt>ほしゅてき</rt></ruby>です。",
      "zh_HK": "<ruby>祖父<rt>そふ</rt></ruby>は<ruby>考<rt>かんが</rt></ruby>え<ruby>方<rt>かた</rt></ruby>が<ruby>保守的<rt>ほしゅてき</rt></ruby>です。",
      "fr": "<ruby>祖父<rt>そふ</rt></ruby>は<ruby>考<rt>かんが</rt></ruby>え<ruby>方<rt>かた</rt></ruby>が<ruby>保守的<rt>ほしゅてき</rt></ruby>です。"
    },
    "related": "ほしゅてき（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_043",
    "word": "制限する",
    "reading": "せいげんする",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to restrict; to limit",
      "ja": "制限する",
      "zh_TW": "to restrict; to limit",
      "zh_CN": "to restrict; to limit",
      "ko": "to restrict; to limit",
      "zh_HK": "to restrict; to limit",
      "fr": "to restrict; to limit"
    },
    "example": {
      "ja": "<ruby>子<rt>こ</rt></ruby>どものゲーム<ruby>時間<rt>じかん</rt></ruby>を<ruby>制限<rt>せいげん</rt></ruby>しています。",
      "en": "I limit my child's gaming time.",
      "zh_TW": "<ruby>子<rt>こ</rt></ruby>どものゲーム<ruby>時間<rt>じかん</rt></ruby>を<ruby>制限<rt>せいげん</rt></ruby>しています。",
      "zh_CN": "<ruby>子<rt>こ</rt></ruby>どものゲーム<ruby>時間<rt>じかん</rt></ruby>を<ruby>制限<rt>せいげん</rt></ruby>しています。",
      "ko": "<ruby>子<rt>こ</rt></ruby>どものゲーム<ruby>時間<rt>じかん</rt></ruby>を<ruby>制限<rt>せいげん</rt></ruby>しています。",
      "zh_HK": "<ruby>子<rt>こ</rt></ruby>どものゲーム<ruby>時間<rt>じかん</rt></ruby>を<ruby>制限<rt>せいげん</rt></ruby>しています。",
      "fr": "<ruby>子<rt>こ</rt></ruby>どものゲーム<ruby>時間<rt>じかん</rt></ruby>を<ruby>制限<rt>せいげん</rt></ruby>しています。"
    },
    "related": "せいげんする（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_044",
    "word": "あひる",
    "reading": "あひる",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "duck (domestic)",
      "ja": "あひる",
      "zh_TW": "duck (domestic)",
      "zh_CN": "duck (domestic)",
      "ko": "duck (domestic)",
      "zh_HK": "duck (domestic)",
      "fr": "duck (domestic)"
    },
    "example": {
      "ja": "<ruby>池<rt>いけ</rt></ruby>にあひるがいます。",
      "en": "There are ducks in the pond.",
      "zh_TW": "<ruby>池<rt>いけ</rt></ruby>にあひるがいます。",
      "zh_CN": "<ruby>池<rt>いけ</rt></ruby>にあひるがいます。",
      "ko": "<ruby>池<rt>いけ</rt></ruby>にあひるがいます。",
      "zh_HK": "<ruby>池<rt>いけ</rt></ruby>にあひるがいます。",
      "fr": "<ruby>池<rt>いけ</rt></ruby>にあひるがいます。"
    },
    "related": "あひる（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_045",
    "word": "渋滞",
    "reading": "じゅうたい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "traffic jam",
      "ja": "渋滞",
      "zh_TW": "traffic jam",
      "zh_CN": "traffic jam",
      "ko": "traffic jam",
      "zh_HK": "traffic jam",
      "fr": "traffic jam"
    },
    "example": {
      "ja": "<ruby>道<rt>みち</rt></ruby>が<ruby>渋滞<rt>じゅうたい</rt></ruby>しています。",
      "en": "The road is jammed with traffic.",
      "zh_TW": "<ruby>道<rt>みち</rt></ruby>が<ruby>渋滞<rt>じゅうたい</rt></ruby>しています。",
      "zh_CN": "<ruby>道<rt>みち</rt></ruby>が<ruby>渋滞<rt>じゅうたい</rt></ruby>しています。",
      "ko": "<ruby>道<rt>みち</rt></ruby>が<ruby>渋滞<rt>じゅうたい</rt></ruby>しています。",
      "zh_HK": "<ruby>道<rt>みち</rt></ruby>が<ruby>渋滞<rt>じゅうたい</rt></ruby>しています。",
      "fr": "<ruby>道<rt>みち</rt></ruby>が<ruby>渋滞<rt>じゅうたい</rt></ruby>しています。"
    },
    "related": "じゅうたい（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_046",
    "word": "お年寄り",
    "reading": "おとしより",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "elderly person",
      "ja": "お年寄り",
      "zh_TW": "elderly person",
      "zh_CN": "elderly person",
      "ko": "elderly person",
      "zh_HK": "elderly person",
      "fr": "elderly person"
    },
    "example": {
      "ja": "バスでお<ruby>年寄<rt>としよ</rt></ruby>りに<ruby>席<rt>せき</rt></ruby>を<ruby>譲<rt>ゆず</rt></ruby>りました。",
      "en": "I gave my seat to an elderly person on the bus.",
      "zh_TW": "バスでお<ruby>年寄<rt>としよ</rt></ruby>りに<ruby>席<rt>せき</rt></ruby>を<ruby>譲<rt>ゆず</rt></ruby>りました。",
      "zh_CN": "バスでお<ruby>年寄<rt>としよ</rt></ruby>りに<ruby>席<rt>せき</rt></ruby>を<ruby>譲<rt>ゆず</rt></ruby>りました。",
      "ko": "バスでお<ruby>年寄<rt>としよ</rt></ruby>りに<ruby>席<rt>せき</rt></ruby>を<ruby>譲<rt>ゆず</rt></ruby>りました。",
      "zh_HK": "バスでお<ruby>年寄<rt>としよ</rt></ruby>りに<ruby>席<rt>せき</rt></ruby>を<ruby>譲<rt>ゆず</rt></ruby>りました。",
      "fr": "バスでお<ruby>年寄<rt>としよ</rt></ruby>りに<ruby>席<rt>せき</rt></ruby>を<ruby>譲<rt>ゆず</rt></ruby>りました。"
    },
    "related": "おとしより（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_047",
    "word": "優しい人",
    "reading": "やさしいひと",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "kind person",
      "ja": "優しい人",
      "zh_TW": "kind person",
      "zh_CN": "kind person",
      "ko": "kind person",
      "zh_HK": "kind person",
      "fr": "kind person"
    },
    "example": {
      "ja": "<ruby>彼<rt>かれ</rt></ruby>はとても<ruby>優<rt>やさ</rt></ruby>しい<ruby>人<rt>ひと</rt></ruby>です。",
      "en": "He is a very kind person.",
      "zh_TW": "<ruby>彼<rt>かれ</rt></ruby>はとても<ruby>優<rt>やさ</rt></ruby>しい<ruby>人<rt>ひと</rt></ruby>です。",
      "zh_CN": "<ruby>彼<rt>かれ</rt></ruby>はとても<ruby>優<rt>やさ</rt></ruby>しい<ruby>人<rt>ひと</rt></ruby>です。",
      "ko": "<ruby>彼<rt>かれ</rt></ruby>はとても<ruby>優<rt>やさ</rt></ruby>しい<ruby>人<rt>ひと</rt></ruby>です。",
      "zh_HK": "<ruby>彼<rt>かれ</rt></ruby>はとても<ruby>優<rt>やさ</rt></ruby>しい<ruby>人<rt>ひと</rt></ruby>です。",
      "fr": "<ruby>彼<rt>かれ</rt></ruby>はとても<ruby>優<rt>やさ</rt></ruby>しい<ruby>人<rt>ひと</rt></ruby>です。"
    },
    "related": "やさしいひと（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_048",
    "word": "豆乳",
    "reading": "とうにゅう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "soy milk",
      "ja": "豆乳",
      "zh_TW": "soy milk",
      "zh_CN": "soy milk",
      "ko": "soy milk",
      "zh_HK": "soy milk",
      "fr": "soy milk"
    },
    "example": {
      "ja": "<ruby>毎朝<rt>まいあさ</rt></ruby><ruby>豆乳<rt>とうにゅう</rt></ruby>を<ruby>飲<rt>の</rt></ruby>みます。",
      "en": "I drink soy milk every morning.",
      "zh_TW": "<ruby>毎朝<rt>まいあさ</rt></ruby><ruby>豆乳<rt>とうにゅう</rt></ruby>を<ruby>飲<rt>の</rt></ruby>みます。",
      "zh_CN": "<ruby>毎朝<rt>まいあさ</rt></ruby><ruby>豆乳<rt>とうにゅう</rt></ruby>を<ruby>飲<rt>の</rt></ruby>みます。",
      "ko": "<ruby>毎朝<rt>まいあさ</rt></ruby><ruby>豆乳<rt>とうにゅう</rt></ruby>を<ruby>飲<rt>の</rt></ruby>みます。",
      "zh_HK": "<ruby>毎朝<rt>まいあさ</rt></ruby><ruby>豆乳<rt>とうにゅう</rt></ruby>を<ruby>飲<rt>の</rt></ruby>みます。",
      "fr": "<ruby>毎朝<rt>まいあさ</rt></ruby><ruby>豆乳<rt>とうにゅう</rt></ruby>を<ruby>飲<rt>の</rt></ruby>みます。"
    },
    "related": "とうにゅう（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_049",
    "word": "寒い",
    "reading": "さむい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "cold (weather, air)",
      "ja": "寒い",
      "zh_TW": "cold (weather, air)",
      "zh_CN": "cold (weather, air)",
      "ko": "cold (weather, air)",
      "zh_HK": "cold (weather, air)",
      "fr": "cold (weather, air)"
    },
    "example": {
      "ja": "<ruby>今日<rt>きょう</rt></ruby>はとても<ruby>寒<rt>さむ</rt></ruby>いです。",
      "en": "It's very cold today.",
      "zh_TW": "<ruby>今日<rt>きょう</rt></ruby>はとても<ruby>寒<rt>さむ</rt></ruby>いです。",
      "zh_CN": "<ruby>今日<rt>きょう</rt></ruby>はとても<ruby>寒<rt>さむ</rt></ruby>いです。",
      "ko": "<ruby>今日<rt>きょう</rt></ruby>はとても<ruby>寒<rt>さむ</rt></ruby>いです。",
      "zh_HK": "<ruby>今日<rt>きょう</rt></ruby>はとても<ruby>寒<rt>さむ</rt></ruby>いです。",
      "fr": "<ruby>今日<rt>きょう</rt></ruby>はとても<ruby>寒<rt>さむ</rt></ruby>いです。"
    },
    "related": "さむい（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_050",
    "word": "冷たい",
    "reading": "つめたい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "cold (to the touch); cold-hearted",
      "ja": "冷たい",
      "zh_TW": "cold (to the touch); cold-hearted",
      "zh_CN": "cold (to the touch); cold-hearted",
      "ko": "cold (to the touch); cold-hearted",
      "zh_HK": "cold (to the touch); cold-hearted",
      "fr": "cold (to the touch); cold-hearted"
    },
    "example": {
      "ja": "<ruby>冷<rt>つめ</rt></ruby>たい<ruby>水<rt>みず</rt></ruby>が<ruby>飲<rt>の</rt></ruby>みたいです。",
      "en": "I want to drink cold water.",
      "zh_TW": "<ruby>冷<rt>つめ</rt></ruby>たい<ruby>水<rt>みず</rt></ruby>が<ruby>飲<rt>の</rt></ruby>みたいです。",
      "zh_CN": "<ruby>冷<rt>つめ</rt></ruby>たい<ruby>水<rt>みず</rt></ruby>が<ruby>飲<rt>の</rt></ruby>みたいです。",
      "ko": "<ruby>冷<rt>つめ</rt></ruby>たい<ruby>水<rt>みず</rt></ruby>が<ruby>飲<rt>の</rt></ruby>みたいです。",
      "zh_HK": "<ruby>冷<rt>つめ</rt></ruby>たい<ruby>水<rt>みず</rt></ruby>が<ruby>飲<rt>の</rt></ruby>みたいです。",
      "fr": "<ruby>冷<rt>つめ</rt></ruby>たい<ruby>水<rt>みず</rt></ruby>が<ruby>飲<rt>の</rt></ruby>みたいです。"
    },
    "related": "つめたい（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_051",
    "word": "舌が肥える",
    "reading": "したがこえる",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to have a refined palate",
      "ja": "舌が肥える",
      "zh_TW": "to have a refined palate",
      "zh_CN": "to have a refined palate",
      "ko": "to have a refined palate",
      "zh_HK": "to have a refined palate",
      "fr": "to have a refined palate"
    },
    "example": {
      "ja": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>舌<rt>した</rt></ruby>が<ruby>肥<rt>こ</rt></ruby>えています。",
      "en": "He has a refined palate.",
      "zh_TW": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>舌<rt>した</rt></ruby>が<ruby>肥<rt>こ</rt></ruby>えています。",
      "zh_CN": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>舌<rt>した</rt></ruby>が<ruby>肥<rt>こ</rt></ruby>えています。",
      "ko": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>舌<rt>した</rt></ruby>が<ruby>肥<rt>こ</rt></ruby>えています。",
      "zh_HK": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>舌<rt>した</rt></ruby>が<ruby>肥<rt>こ</rt></ruby>えています。",
      "fr": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>舌<rt>した</rt></ruby>が<ruby>肥<rt>こ</rt></ruby>えています。"
    },
    "related": "したがこえる（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_052",
    "word": "蒸す",
    "reading": "むす",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to steam; to be humid",
      "ja": "蒸す",
      "zh_TW": "to steam; to be humid",
      "zh_CN": "to steam; to be humid",
      "ko": "to steam; to be humid",
      "zh_HK": "to steam; to be humid",
      "fr": "to steam; to be humid"
    },
    "example": {
      "ja": "<ruby>野菜<rt>やさい</rt></ruby>を<ruby>蒸<rt>む</rt></ruby>して<ruby>食<rt>た</rt></ruby>べます。",
      "en": "I steam vegetables to eat.",
      "zh_TW": "<ruby>野菜<rt>やさい</rt></ruby>を<ruby>蒸<rt>む</rt></ruby>して<ruby>食<rt>た</rt></ruby>べます。",
      "zh_CN": "<ruby>野菜<rt>やさい</rt></ruby>を<ruby>蒸<rt>む</rt></ruby>して<ruby>食<rt>た</rt></ruby>べます。",
      "ko": "<ruby>野菜<rt>やさい</rt></ruby>を<ruby>蒸<rt>む</rt></ruby>して<ruby>食<rt>た</rt></ruby>べます。",
      "zh_HK": "<ruby>野菜<rt>やさい</rt></ruby>を<ruby>蒸<rt>む</rt></ruby>して<ruby>食<rt>た</rt></ruby>べます。",
      "fr": "<ruby>野菜<rt>やさい</rt></ruby>を<ruby>蒸<rt>む</rt></ruby>して<ruby>食<rt>た</rt></ruby>べます。"
    },
    "related": "むす（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_053",
    "word": "湯気",
    "reading": "ゆげ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "steam (rising)",
      "ja": "湯気",
      "zh_TW": "steam (rising)",
      "zh_CN": "steam (rising)",
      "ko": "steam (rising)",
      "zh_HK": "steam (rising)",
      "fr": "steam (rising)"
    },
    "example": {
      "ja": "ラーメンから<ruby>湯気<rt>ゆげ</rt></ruby>が<ruby>出<rt>で</rt></ruby>ています。",
      "en": "Steam is rising from the ramen.",
      "zh_TW": "ラーメンから<ruby>湯気<rt>ゆげ</rt></ruby>が<ruby>出<rt>で</rt></ruby>ています。",
      "zh_CN": "ラーメンから<ruby>湯気<rt>ゆげ</rt></ruby>が<ruby>出<rt>で</rt></ruby>ています。",
      "ko": "ラーメンから<ruby>湯気<rt>ゆげ</rt></ruby>が<ruby>出<rt>で</rt></ruby>ています。",
      "zh_HK": "ラーメンから<ruby>湯気<rt>ゆげ</rt></ruby>が<ruby>出<rt>で</rt></ruby>ています。",
      "fr": "ラーメンから<ruby>湯気<rt>ゆげ</rt></ruby>が<ruby>出<rt>で</rt></ruby>ています。"
    },
    "related": "ゆげ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_054",
    "word": "風物詩",
    "reading": "ふうぶつし",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "seasonal tradition; something that evokes a season",
      "ja": "風物詩",
      "zh_TW": "seasonal tradition; something that evokes a season",
      "zh_CN": "seasonal tradition; something that evokes a season",
      "ko": "seasonal tradition; something that evokes a season",
      "zh_HK": "seasonal tradition; something that evokes a season",
      "fr": "seasonal tradition; something that evokes a season"
    },
    "example": {
      "ja": "<ruby>花火<rt>はなび</rt></ruby>は<ruby>夏<rt>なつ</rt></ruby>の<ruby>風物詩<rt>ふうぶつし</rt></ruby>です。",
      "en": "Fireworks are a classic sign of summer.",
      "zh_TW": "<ruby>花火<rt>はなび</rt></ruby>は<ruby>夏<rt>なつ</rt></ruby>の<ruby>風物詩<rt>ふうぶつし</rt></ruby>です。",
      "zh_CN": "<ruby>花火<rt>はなび</rt></ruby>は<ruby>夏<rt>なつ</rt></ruby>の<ruby>風物詩<rt>ふうぶつし</rt></ruby>です。",
      "ko": "<ruby>花火<rt>はなび</rt></ruby>は<ruby>夏<rt>なつ</rt></ruby>の<ruby>風物詩<rt>ふうぶつし</rt></ruby>です。",
      "zh_HK": "<ruby>花火<rt>はなび</rt></ruby>は<ruby>夏<rt>なつ</rt></ruby>の<ruby>風物詩<rt>ふうぶつし</rt></ruby>です。",
      "fr": "<ruby>花火<rt>はなび</rt></ruby>は<ruby>夏<rt>なつ</rt></ruby>の<ruby>風物詩<rt>ふうぶつし</rt></ruby>です。"
    },
    "related": "ふうぶつし（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_055",
    "word": "人混み",
    "reading": "ひとごみ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "crowd",
      "ja": "人混み",
      "zh_TW": "crowd",
      "zh_CN": "crowd",
      "ko": "crowd",
      "zh_HK": "crowd",
      "fr": "crowd"
    },
    "example": {
      "ja": "<ruby>人混<rt>ひとご</rt></ruby>みが<ruby>苦手<rt>にがて</rt></ruby>です。",
      "en": "I don't like crowds.",
      "zh_TW": "<ruby>人混<rt>ひとご</rt></ruby>みが<ruby>苦手<rt>にがて</rt></ruby>です。",
      "zh_CN": "<ruby>人混<rt>ひとご</rt></ruby>みが<ruby>苦手<rt>にがて</rt></ruby>です。",
      "ko": "<ruby>人混<rt>ひとご</rt></ruby>みが<ruby>苦手<rt>にがて</rt></ruby>です。",
      "zh_HK": "<ruby>人混<rt>ひとご</rt></ruby>みが<ruby>苦手<rt>にがて</rt></ruby>です。",
      "fr": "<ruby>人混<rt>ひとご</rt></ruby>みが<ruby>苦手<rt>にがて</rt></ruby>です。"
    },
    "related": "ひとごみ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_056",
    "word": "落ち着いた",
    "reading": "おちついた",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "calm; relaxed; subdued",
      "ja": "落ち着いた",
      "zh_TW": "calm; relaxed; subdued",
      "zh_CN": "calm; relaxed; subdued",
      "ko": "calm; relaxed; subdued",
      "zh_HK": "calm; relaxed; subdued",
      "fr": "calm; relaxed; subdued"
    },
    "example": {
      "ja": "<ruby>落<rt>お</rt></ruby>ち<ruby>着<rt>つ</rt></ruby>いた<ruby>雰囲気<rt>ふんいき</rt></ruby>のカフェが<ruby>好<rt>す</rt></ruby>きです。",
      "en": "I like cafés with a calm atmosphere.",
      "zh_TW": "<ruby>落<rt>お</rt></ruby>ち<ruby>着<rt>つ</rt></ruby>いた<ruby>雰囲気<rt>ふんいき</rt></ruby>のカフェが<ruby>好<rt>す</rt></ruby>きです。",
      "zh_CN": "<ruby>落<rt>お</rt></ruby>ち<ruby>着<rt>つ</rt></ruby>いた<ruby>雰囲気<rt>ふんいき</rt></ruby>のカフェが<ruby>好<rt>す</rt></ruby>きです。",
      "ko": "<ruby>落<rt>お</rt></ruby>ち<ruby>着<rt>つ</rt></ruby>いた<ruby>雰囲気<rt>ふんいき</rt></ruby>のカフェが<ruby>好<rt>す</rt></ruby>きです。",
      "zh_HK": "<ruby>落<rt>お</rt></ruby>ち<ruby>着<rt>つ</rt></ruby>いた<ruby>雰囲気<rt>ふんいき</rt></ruby>のカフェが<ruby>好<rt>す</rt></ruby>きです。",
      "fr": "<ruby>落<rt>お</rt></ruby>ち<ruby>着<rt>つ</rt></ruby>いた<ruby>雰囲気<rt>ふんいき</rt></ruby>のカフェが<ruby>好<rt>す</rt></ruby>きです。"
    },
    "related": "おちついた（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_057",
    "word": "見せびらかす",
    "reading": "みせびらかす",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to show off",
      "ja": "見せびらかす",
      "zh_TW": "to show off",
      "zh_CN": "to show off",
      "ko": "to show off",
      "zh_HK": "to show off",
      "fr": "to show off"
    },
    "example": {
      "ja": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>新<rt>あたら</rt></ruby>しい<ruby>時計<rt>とけい</rt></ruby>を<ruby>見<rt>み</rt></ruby>せびらかしています。",
      "en": "He's showing off his new watch.",
      "zh_TW": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>新<rt>あたら</rt></ruby>しい<ruby>時計<rt>とけい</rt></ruby>を<ruby>見<rt>み</rt></ruby>せびらかしています。",
      "zh_CN": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>新<rt>あたら</rt></ruby>しい<ruby>時計<rt>とけい</rt></ruby>を<ruby>見<rt>み</rt></ruby>せびらかしています。",
      "ko": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>新<rt>あたら</rt></ruby>しい<ruby>時計<rt>とけい</rt></ruby>を<ruby>見<rt>み</rt></ruby>せびらかしています。",
      "zh_HK": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>新<rt>あたら</rt></ruby>しい<ruby>時計<rt>とけい</rt></ruby>を<ruby>見<rt>み</rt></ruby>せびらかしています。",
      "fr": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>新<rt>あたら</rt></ruby>しい<ruby>時計<rt>とけい</rt></ruby>を<ruby>見<rt>み</rt></ruby>せびらかしています。"
    },
    "related": "みせびらかす（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_058",
    "word": "本屋",
    "reading": "ほんや",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "bookstore",
      "ja": "本屋",
      "zh_TW": "bookstore",
      "zh_CN": "bookstore",
      "ko": "bookstore",
      "zh_HK": "bookstore",
      "fr": "bookstore"
    },
    "example": {
      "ja": "<ruby>駅前<rt>えきまえ</rt></ruby>に<ruby>本屋<rt>ほんや</rt></ruby>があります。",
      "en": "There's a bookstore in front of the station.",
      "zh_TW": "<ruby>駅前<rt>えきまえ</rt></ruby>に<ruby>本屋<rt>ほんや</rt></ruby>があります。",
      "zh_CN": "<ruby>駅前<rt>えきまえ</rt></ruby>に<ruby>本屋<rt>ほんや</rt></ruby>があります。",
      "ko": "<ruby>駅前<rt>えきまえ</rt></ruby>に<ruby>本屋<rt>ほんや</rt></ruby>があります。",
      "zh_HK": "<ruby>駅前<rt>えきまえ</rt></ruby>に<ruby>本屋<rt>ほんや</rt></ruby>があります。",
      "fr": "<ruby>駅前<rt>えきまえ</rt></ruby>に<ruby>本屋<rt>ほんや</rt></ruby>があります。"
    },
    "related": "ほんや（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_059",
    "word": "天国",
    "reading": "てんごく",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "heaven; paradise",
      "ja": "天国",
      "zh_TW": "heaven; paradise",
      "zh_CN": "heaven; paradise",
      "ko": "heaven; paradise",
      "zh_HK": "heaven; paradise",
      "fr": "heaven; paradise"
    },
    "example": {
      "ja": "ここは<ruby>猫好<rt>ねこず</rt></ruby>きには<ruby>天国<rt>てんごく</rt></ruby>です。",
      "en": "This place is heaven for cat lovers.",
      "zh_TW": "ここは<ruby>猫好<rt>ねこず</rt></ruby>きには<ruby>天国<rt>てんごく</rt></ruby>です。",
      "zh_CN": "ここは<ruby>猫好<rt>ねこず</rt></ruby>きには<ruby>天国<rt>てんごく</rt></ruby>です。",
      "ko": "ここは<ruby>猫好<rt>ねこず</rt></ruby>きには<ruby>天国<rt>てんごく</rt></ruby>です。",
      "zh_HK": "ここは<ruby>猫好<rt>ねこず</rt></ruby>きには<ruby>天国<rt>てんごく</rt></ruby>です。",
      "fr": "ここは<ruby>猫好<rt>ねこず</rt></ruby>きには<ruby>天国<rt>てんごく</rt></ruby>です。"
    },
    "related": "てんごく（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_060",
    "word": "状況",
    "reading": "じょうきょう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "situation; circumstances",
      "ja": "状況",
      "zh_TW": "situation; circumstances",
      "zh_CN": "situation; circumstances",
      "ko": "situation; circumstances",
      "zh_HK": "situation; circumstances",
      "fr": "situation; circumstances"
    },
    "example": {
      "ja": "<ruby>今<rt>いま</rt></ruby>の<ruby>状況<rt>じょうきょう</rt></ruby>を<ruby>教<rt>おし</rt></ruby>えてください。",
      "en": "Please tell me the current situation.",
      "zh_TW": "<ruby>今<rt>いま</rt></ruby>の<ruby>状況<rt>じょうきょう</rt></ruby>を<ruby>教<rt>おし</rt></ruby>えてください。",
      "zh_CN": "<ruby>今<rt>いま</rt></ruby>の<ruby>状況<rt>じょうきょう</rt></ruby>を<ruby>教<rt>おし</rt></ruby>えてください。",
      "ko": "<ruby>今<rt>いま</rt></ruby>の<ruby>状況<rt>じょうきょう</rt></ruby>を<ruby>教<rt>おし</rt></ruby>えてください。",
      "zh_HK": "<ruby>今<rt>いま</rt></ruby>の<ruby>状況<rt>じょうきょう</rt></ruby>を<ruby>教<rt>おし</rt></ruby>えてください。",
      "fr": "<ruby>今<rt>いま</rt></ruby>の<ruby>状況<rt>じょうきょう</rt></ruby>を<ruby>教<rt>おし</rt></ruby>えてください。"
    },
    "related": "じょうきょう（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_061",
    "word": "中心地",
    "reading": "ちゅうしんち",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "center; hub",
      "ja": "中心地",
      "zh_TW": "center; hub",
      "zh_CN": "center; hub",
      "ko": "center; hub",
      "zh_HK": "center; hub",
      "fr": "center; hub"
    },
    "example": {
      "ja": "ここは<ruby>町<rt>まち</rt></ruby>の<ruby>中心地<rt>ちゅうしんち</rt></ruby>です。",
      "en": "This is the center of town.",
      "zh_TW": "ここは<ruby>町<rt>まち</rt></ruby>の<ruby>中心地<rt>ちゅうしんち</rt></ruby>です。",
      "zh_CN": "ここは<ruby>町<rt>まち</rt></ruby>の<ruby>中心地<rt>ちゅうしんち</rt></ruby>です。",
      "ko": "ここは<ruby>町<rt>まち</rt></ruby>の<ruby>中心地<rt>ちゅうしんち</rt></ruby>です。",
      "zh_HK": "ここは<ruby>町<rt>まち</rt></ruby>の<ruby>中心地<rt>ちゅうしんち</rt></ruby>です。",
      "fr": "ここは<ruby>町<rt>まち</rt></ruby>の<ruby>中心地<rt>ちゅうしんち</rt></ruby>です。"
    },
    "related": "ちゅうしんち（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_062",
    "word": "噴火",
    "reading": "ふんか",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "(volcanic) eruption",
      "ja": "噴火",
      "zh_TW": "(volcanic) eruption",
      "zh_CN": "(volcanic) eruption",
      "ko": "(volcanic) eruption",
      "zh_HK": "(volcanic) eruption",
      "fr": "(volcanic) eruption"
    },
    "example": {
      "ja": "<ruby>火山<rt>かざん</rt></ruby>が<ruby>噴火<rt>ふんか</rt></ruby>しました。",
      "en": "The volcano erupted.",
      "zh_TW": "<ruby>火山<rt>かざん</rt></ruby>が<ruby>噴火<rt>ふんか</rt></ruby>しました。",
      "zh_CN": "<ruby>火山<rt>かざん</rt></ruby>が<ruby>噴火<rt>ふんか</rt></ruby>しました。",
      "ko": "<ruby>火山<rt>かざん</rt></ruby>が<ruby>噴火<rt>ふんか</rt></ruby>しました。",
      "zh_HK": "<ruby>火山<rt>かざん</rt></ruby>が<ruby>噴火<rt>ふんか</rt></ruby>しました。",
      "fr": "<ruby>火山<rt>かざん</rt></ruby>が<ruby>噴火<rt>ふんか</rt></ruby>しました。"
    },
    "related": "ふんか（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_063",
    "word": "大人っぽい",
    "reading": "おとなっぽい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "mature-looking; grown-up",
      "ja": "大人っぽい",
      "zh_TW": "mature-looking; grown-up",
      "zh_CN": "mature-looking; grown-up",
      "ko": "mature-looking; grown-up",
      "zh_HK": "mature-looking; grown-up",
      "fr": "mature-looking; grown-up"
    },
    "example": {
      "ja": "<ruby>彼女<rt>かのじょ</rt></ruby>は<ruby>年<rt>とし</rt></ruby>のわりに<ruby>大人<rt>おとな</rt></ruby>っぽいです。",
      "en": "She looks mature for her age.",
      "zh_TW": "<ruby>彼女<rt>かのじょ</rt></ruby>は<ruby>年<rt>とし</rt></ruby>のわりに<ruby>大人<rt>おとな</rt></ruby>っぽいです。",
      "zh_CN": "<ruby>彼女<rt>かのじょ</rt></ruby>は<ruby>年<rt>とし</rt></ruby>のわりに<ruby>大人<rt>おとな</rt></ruby>っぽいです。",
      "ko": "<ruby>彼女<rt>かのじょ</rt></ruby>は<ruby>年<rt>とし</rt></ruby>のわりに<ruby>大人<rt>おとな</rt></ruby>っぽいです。",
      "zh_HK": "<ruby>彼女<rt>かのじょ</rt></ruby>は<ruby>年<rt>とし</rt></ruby>のわりに<ruby>大人<rt>おとな</rt></ruby>っぽいです。",
      "fr": "<ruby>彼女<rt>かのじょ</rt></ruby>は<ruby>年<rt>とし</rt></ruby>のわりに<ruby>大人<rt>おとな</rt></ruby>っぽいです。"
    },
    "related": "おとなっぽい（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_064",
    "word": "子供っぽい",
    "reading": "こどもっぽい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "childish",
      "ja": "子供っぽい",
      "zh_TW": "childish",
      "zh_CN": "childish",
      "ko": "childish",
      "zh_HK": "childish",
      "fr": "childish"
    },
    "example": {
      "ja": "そんなことで<ruby>怒<rt>おこ</rt></ruby>るなんて、<ruby>子供<rt>こども</rt></ruby>っぽいですね。",
      "en": "Getting angry over something like that is childish.",
      "zh_TW": "そんなことで<ruby>怒<rt>おこ</rt></ruby>るなんて、<ruby>子供<rt>こども</rt></ruby>っぽいですね。",
      "zh_CN": "そんなことで<ruby>怒<rt>おこ</rt></ruby>るなんて、<ruby>子供<rt>こども</rt></ruby>っぽいですね。",
      "ko": "そんなことで<ruby>怒<rt>おこ</rt></ruby>るなんて、<ruby>子供<rt>こども</rt></ruby>っぽいですね。",
      "zh_HK": "そんなことで<ruby>怒<rt>おこ</rt></ruby>るなんて、<ruby>子供<rt>こども</rt></ruby>っぽいですね。",
      "fr": "そんなことで<ruby>怒<rt>おこ</rt></ruby>るなんて、<ruby>子供<rt>こども</rt></ruby>っぽいですね。"
    },
    "related": "こどもっぽい（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_065",
    "word": "バツイチ",
    "reading": "バツイチ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "divorced once (colloquial)",
      "ja": "バツイチ",
      "zh_TW": "divorced once (colloquial)",
      "zh_CN": "divorced once (colloquial)",
      "ko": "divorced once (colloquial)",
      "zh_HK": "divorced once (colloquial)",
      "fr": "divorced once (colloquial)"
    },
    "example": {
      "ja": "<ruby>彼<rt>かれ</rt></ruby>はバツイチです。",
      "en": "He's been divorced once.",
      "zh_TW": "<ruby>彼<rt>かれ</rt></ruby>はバツイチです。",
      "zh_CN": "<ruby>彼<rt>かれ</rt></ruby>はバツイチです。",
      "ko": "<ruby>彼<rt>かれ</rt></ruby>はバツイチです。",
      "zh_HK": "<ruby>彼<rt>かれ</rt></ruby>はバツイチです。",
      "fr": "<ruby>彼<rt>かれ</rt></ruby>はバツイチです。"
    },
    "related": "バツイチ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_066",
    "word": "健康的",
    "reading": "けんこうてき",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "healthy",
      "ja": "健康的",
      "zh_TW": "healthy",
      "zh_CN": "healthy",
      "ko": "healthy",
      "zh_HK": "healthy",
      "fr": "healthy"
    },
    "example": {
      "ja": "<ruby>健康的<rt>けんこうてき</rt></ruby>な<ruby>食事<rt>しょくじ</rt></ruby>を<ruby>心<rt>こころ</rt></ruby>がけています。",
      "en": "I try to eat healthy meals.",
      "zh_TW": "<ruby>健康的<rt>けんこうてき</rt></ruby>な<ruby>食事<rt>しょくじ</rt></ruby>を<ruby>心<rt>こころ</rt></ruby>がけています。",
      "zh_CN": "<ruby>健康的<rt>けんこうてき</rt></ruby>な<ruby>食事<rt>しょくじ</rt></ruby>を<ruby>心<rt>こころ</rt></ruby>がけています。",
      "ko": "<ruby>健康的<rt>けんこうてき</rt></ruby>な<ruby>食事<rt>しょくじ</rt></ruby>を<ruby>心<rt>こころ</rt></ruby>がけています。",
      "zh_HK": "<ruby>健康的<rt>けんこうてき</rt></ruby>な<ruby>食事<rt>しょくじ</rt></ruby>を<ruby>心<rt>こころ</rt></ruby>がけています。",
      "fr": "<ruby>健康的<rt>けんこうてき</rt></ruby>な<ruby>食事<rt>しょくじ</rt></ruby>を<ruby>心<rt>こころ</rt></ruby>がけています。"
    },
    "related": "けんこうてき（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_067",
    "word": "皿洗い",
    "reading": "さらあらい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "dishwashing",
      "ja": "皿洗い",
      "zh_TW": "dishwashing",
      "zh_CN": "dishwashing",
      "ko": "dishwashing",
      "zh_HK": "dishwashing",
      "fr": "dishwashing"
    },
    "example": {
      "ja": "<ruby>夕食<rt>ゆうしょく</rt></ruby>の<ruby>後<rt>あと</rt></ruby>、<ruby>皿洗<rt>さらあら</rt></ruby>いをします。",
      "en": "I wash the dishes after dinner.",
      "zh_TW": "<ruby>夕食<rt>ゆうしょく</rt></ruby>の<ruby>後<rt>あと</rt></ruby>、<ruby>皿洗<rt>さらあら</rt></ruby>いをします。",
      "zh_CN": "<ruby>夕食<rt>ゆうしょく</rt></ruby>の<ruby>後<rt>あと</rt></ruby>、<ruby>皿洗<rt>さらあら</rt></ruby>いをします。",
      "ko": "<ruby>夕食<rt>ゆうしょく</rt></ruby>の<ruby>後<rt>あと</rt></ruby>、<ruby>皿洗<rt>さらあら</rt></ruby>いをします。",
      "zh_HK": "<ruby>夕食<rt>ゆうしょく</rt></ruby>の<ruby>後<rt>あと</rt></ruby>、<ruby>皿洗<rt>さらあら</rt></ruby>いをします。",
      "fr": "<ruby>夕食<rt>ゆうしょく</rt></ruby>の<ruby>後<rt>あと</rt></ruby>、<ruby>皿洗<rt>さらあら</rt></ruby>いをします。"
    },
    "related": "さらあらい（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_068",
    "word": "お皿",
    "reading": "おさら",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "plate; dish",
      "ja": "お皿",
      "zh_TW": "plate; dish",
      "zh_CN": "plate; dish",
      "ko": "plate; dish",
      "zh_HK": "plate; dish",
      "fr": "plate; dish"
    },
    "example": {
      "ja": "お<ruby>皿<rt>さら</rt></ruby>を<ruby>割<rt>わ</rt></ruby>ってしまいました。",
      "en": "I broke a plate.",
      "zh_TW": "お<ruby>皿<rt>さら</rt></ruby>を<ruby>割<rt>わ</rt></ruby>ってしまいました。",
      "zh_CN": "お<ruby>皿<rt>さら</rt></ruby>を<ruby>割<rt>わ</rt></ruby>ってしまいました。",
      "ko": "お<ruby>皿<rt>さら</rt></ruby>を<ruby>割<rt>わ</rt></ruby>ってしまいました。",
      "zh_HK": "お<ruby>皿<rt>さら</rt></ruby>を<ruby>割<rt>わ</rt></ruby>ってしまいました。",
      "fr": "お<ruby>皿<rt>さら</rt></ruby>を<ruby>割<rt>わ</rt></ruby>ってしまいました。"
    },
    "related": "おさら（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_069",
    "word": "偏食",
    "reading": "へんしょく",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "picky eating; unbalanced diet",
      "ja": "偏食",
      "zh_TW": "picky eating; unbalanced diet",
      "zh_CN": "picky eating; unbalanced diet",
      "ko": "picky eating; unbalanced diet",
      "zh_HK": "picky eating; unbalanced diet",
      "fr": "picky eating; unbalanced diet"
    },
    "example": {
      "ja": "<ruby>子<rt>こ</rt></ruby>どもの<ruby>偏食<rt>へんしょく</rt></ruby>に<ruby>困<rt>こま</rt></ruby>っています。",
      "en": "I'm struggling with my child's picky eating.",
      "zh_TW": "<ruby>子<rt>こ</rt></ruby>どもの<ruby>偏食<rt>へんしょく</rt></ruby>に<ruby>困<rt>こま</rt></ruby>っています。",
      "zh_CN": "<ruby>子<rt>こ</rt></ruby>どもの<ruby>偏食<rt>へんしょく</rt></ruby>に<ruby>困<rt>こま</rt></ruby>っています。",
      "ko": "<ruby>子<rt>こ</rt></ruby>どもの<ruby>偏食<rt>へんしょく</rt></ruby>に<ruby>困<rt>こま</rt></ruby>っています。",
      "zh_HK": "<ruby>子<rt>こ</rt></ruby>どもの<ruby>偏食<rt>へんしょく</rt></ruby>に<ruby>困<rt>こま</rt></ruby>っています。",
      "fr": "<ruby>子<rt>こ</rt></ruby>どもの<ruby>偏食<rt>へんしょく</rt></ruby>に<ruby>困<rt>こま</rt></ruby>っています。"
    },
    "related": "へんしょく（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_070",
    "word": "井戸水",
    "reading": "いどみず",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "well water",
      "ja": "井戸水",
      "zh_TW": "well water",
      "zh_CN": "well water",
      "ko": "well water",
      "zh_HK": "well water",
      "fr": "well water"
    },
    "example": {
      "ja": "この<ruby>村<rt>むら</rt></ruby>では<ruby>井戸水<rt>いどみず</rt></ruby>を<ruby>使<rt>つか</rt></ruby>っています。",
      "en": "This village uses well water.",
      "zh_TW": "この<ruby>村<rt>むら</rt></ruby>では<ruby>井戸水<rt>いどみず</rt></ruby>を<ruby>使<rt>つか</rt></ruby>っています。",
      "zh_CN": "この<ruby>村<rt>むら</rt></ruby>では<ruby>井戸水<rt>いどみず</rt></ruby>を<ruby>使<rt>つか</rt></ruby>っています。",
      "ko": "この<ruby>村<rt>むら</rt></ruby>では<ruby>井戸水<rt>いどみず</rt></ruby>を<ruby>使<rt>つか</rt></ruby>っています。",
      "zh_HK": "この<ruby>村<rt>むら</rt></ruby>では<ruby>井戸水<rt>いどみず</rt></ruby>を<ruby>使<rt>つか</rt></ruby>っています。",
      "fr": "この<ruby>村<rt>むら</rt></ruby>では<ruby>井戸水<rt>いどみず</rt></ruby>を<ruby>使<rt>つか</rt></ruby>っています。"
    },
    "related": "いどみず（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_071",
    "word": "食習慣",
    "reading": "しょくしゅうかん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "eating habits",
      "ja": "食習慣",
      "zh_TW": "eating habits",
      "zh_CN": "eating habits",
      "ko": "eating habits",
      "zh_HK": "eating habits",
      "fr": "eating habits"
    },
    "example": {
      "ja": "<ruby>国<rt>くに</rt></ruby>によって<ruby>食習慣<rt>しょくしゅうかん</rt></ruby>が<ruby>違<rt>ちが</rt></ruby>います。",
      "en": "Eating habits differ from country to country.",
      "zh_TW": "<ruby>国<rt>くに</rt></ruby>によって<ruby>食習慣<rt>しょくしゅうかん</rt></ruby>が<ruby>違<rt>ちが</rt></ruby>います。",
      "zh_CN": "<ruby>国<rt>くに</rt></ruby>によって<ruby>食習慣<rt>しょくしゅうかん</rt></ruby>が<ruby>違<rt>ちが</rt></ruby>います。",
      "ko": "<ruby>国<rt>くに</rt></ruby>によって<ruby>食習慣<rt>しょくしゅうかん</rt></ruby>が<ruby>違<rt>ちが</rt></ruby>います。",
      "zh_HK": "<ruby>国<rt>くに</rt></ruby>によって<ruby>食習慣<rt>しょくしゅうかん</rt></ruby>が<ruby>違<rt>ちが</rt></ruby>います。",
      "fr": "<ruby>国<rt>くに</rt></ruby>によって<ruby>食習慣<rt>しょくしゅうかん</rt></ruby>が<ruby>違<rt>ちが</rt></ruby>います。"
    },
    "related": "しょくしゅうかん（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_072",
    "word": "生活習慣",
    "reading": "せいかつしゅうかん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "lifestyle habits",
      "ja": "生活習慣",
      "zh_TW": "lifestyle habits",
      "zh_CN": "lifestyle habits",
      "ko": "lifestyle habits",
      "zh_HK": "lifestyle habits",
      "fr": "lifestyle habits"
    },
    "example": {
      "ja": "<ruby>生活習慣<rt>せいかつしゅうかん</rt></ruby>を<ruby>見直<rt>みなお</rt></ruby>しましょう。",
      "en": "Let's review our lifestyle habits.",
      "zh_TW": "<ruby>生活習慣<rt>せいかつしゅうかん</rt></ruby>を<ruby>見直<rt>みなお</rt></ruby>しましょう。",
      "zh_CN": "<ruby>生活習慣<rt>せいかつしゅうかん</rt></ruby>を<ruby>見直<rt>みなお</rt></ruby>しましょう。",
      "ko": "<ruby>生活習慣<rt>せいかつしゅうかん</rt></ruby>を<ruby>見直<rt>みなお</rt></ruby>しましょう。",
      "zh_HK": "<ruby>生活習慣<rt>せいかつしゅうかん</rt></ruby>を<ruby>見直<rt>みなお</rt></ruby>しましょう。",
      "fr": "<ruby>生活習慣<rt>せいかつしゅうかん</rt></ruby>を<ruby>見直<rt>みなお</rt></ruby>しましょう。"
    },
    "related": "せいかつしゅうかん（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_073",
    "word": "育つ",
    "reading": "そだつ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to grow up; to be raised",
      "ja": "育つ",
      "zh_TW": "to grow up; to be raised",
      "zh_CN": "to grow up; to be raised",
      "ko": "to grow up; to be raised",
      "zh_HK": "to grow up; to be raised",
      "fr": "to grow up; to be raised"
    },
    "example": {
      "ja": "<ruby>私<rt>わたし</rt></ruby>は<ruby>大阪<rt>おおさか</rt></ruby>で<ruby>育<rt>そだ</rt></ruby>ちました。",
      "en": "I grew up in Osaka.",
      "zh_TW": "<ruby>私<rt>わたし</rt></ruby>は<ruby>大阪<rt>おおさか</rt></ruby>で<ruby>育<rt>そだ</rt></ruby>ちました。",
      "zh_CN": "<ruby>私<rt>わたし</rt></ruby>は<ruby>大阪<rt>おおさか</rt></ruby>で<ruby>育<rt>そだ</rt></ruby>ちました。",
      "ko": "<ruby>私<rt>わたし</rt></ruby>は<ruby>大阪<rt>おおさか</rt></ruby>で<ruby>育<rt>そだ</rt></ruby>ちました。",
      "zh_HK": "<ruby>私<rt>わたし</rt></ruby>は<ruby>大阪<rt>おおさか</rt></ruby>で<ruby>育<rt>そだ</rt></ruby>ちました。",
      "fr": "<ruby>私<rt>わたし</rt></ruby>は<ruby>大阪<rt>おおさか</rt></ruby>で<ruby>育<rt>そだ</rt></ruby>ちました。"
    },
    "related": "そだつ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_074",
    "word": "子育て",
    "reading": "こそだて",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "child-rearing; parenting",
      "ja": "子育て",
      "zh_TW": "child-rearing; parenting",
      "zh_CN": "child-rearing; parenting",
      "ko": "child-rearing; parenting",
      "zh_HK": "child-rearing; parenting",
      "fr": "child-rearing; parenting"
    },
    "example": {
      "ja": "<ruby>子育<rt>こそだ</rt></ruby>ては<ruby>大変<rt>たいへん</rt></ruby>ですが、<ruby>楽<rt>たの</rt></ruby>しいです。",
      "en": "Raising children is hard but fun.",
      "zh_TW": "<ruby>子育<rt>こそだ</rt></ruby>ては<ruby>大変<rt>たいへん</rt></ruby>ですが、<ruby>楽<rt>たの</rt></ruby>しいです。",
      "zh_CN": "<ruby>子育<rt>こそだ</rt></ruby>ては<ruby>大変<rt>たいへん</rt></ruby>ですが、<ruby>楽<rt>たの</rt></ruby>しいです。",
      "ko": "<ruby>子育<rt>こそだ</rt></ruby>ては<ruby>大変<rt>たいへん</rt></ruby>ですが、<ruby>楽<rt>たの</rt></ruby>しいです。",
      "zh_HK": "<ruby>子育<rt>こそだ</rt></ruby>ては<ruby>大変<rt>たいへん</rt></ruby>ですが、<ruby>楽<rt>たの</rt></ruby>しいです。",
      "fr": "<ruby>子育<rt>こそだ</rt></ruby>ては<ruby>大変<rt>たいへん</rt></ruby>ですが、<ruby>楽<rt>たの</rt></ruby>しいです。"
    },
    "related": "こそだて（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_075",
    "word": "海岸",
    "reading": "かいがん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "coast; seashore",
      "ja": "海岸",
      "zh_TW": "coast; seashore",
      "zh_CN": "coast; seashore",
      "ko": "coast; seashore",
      "zh_HK": "coast; seashore",
      "fr": "coast; seashore"
    },
    "example": {
      "ja": "<ruby>海岸<rt>かいがん</rt></ruby>を<ruby>散歩<rt>さんぽ</rt></ruby>しました。",
      "en": "I took a walk along the coast.",
      "zh_TW": "<ruby>海岸<rt>かいがん</rt></ruby>を<ruby>散歩<rt>さんぽ</rt></ruby>しました。",
      "zh_CN": "<ruby>海岸<rt>かいがん</rt></ruby>を<ruby>散歩<rt>さんぽ</rt></ruby>しました。",
      "ko": "<ruby>海岸<rt>かいがん</rt></ruby>を<ruby>散歩<rt>さんぽ</rt></ruby>しました。",
      "zh_HK": "<ruby>海岸<rt>かいがん</rt></ruby>を<ruby>散歩<rt>さんぽ</rt></ruby>しました。",
      "fr": "<ruby>海岸<rt>かいがん</rt></ruby>を<ruby>散歩<rt>さんぽ</rt></ruby>しました。"
    },
    "related": "かいがん（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_076",
    "word": "会談",
    "reading": "かいだん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "talks; meeting (formal)",
      "ja": "会談",
      "zh_TW": "talks; meeting (formal)",
      "zh_CN": "talks; meeting (formal)",
      "ko": "talks; meeting (formal)",
      "zh_HK": "talks; meeting (formal)",
      "fr": "talks; meeting (formal)"
    },
    "example": {
      "ja": "<ruby>両国<rt>りょうこく</rt></ruby>の<ruby>首脳<rt>しゅのう</rt></ruby>が<ruby>会談<rt>かいだん</rt></ruby>しました。",
      "en": "The leaders of the two countries held talks.",
      "zh_TW": "<ruby>両国<rt>りょうこく</rt></ruby>の<ruby>首脳<rt>しゅのう</rt></ruby>が<ruby>会談<rt>かいだん</rt></ruby>しました。",
      "zh_CN": "<ruby>両国<rt>りょうこく</rt></ruby>の<ruby>首脳<rt>しゅのう</rt></ruby>が<ruby>会談<rt>かいだん</rt></ruby>しました。",
      "ko": "<ruby>両国<rt>りょうこく</rt></ruby>の<ruby>首脳<rt>しゅのう</rt></ruby>が<ruby>会談<rt>かいだん</rt></ruby>しました。",
      "zh_HK": "<ruby>両国<rt>りょうこく</rt></ruby>の<ruby>首脳<rt>しゅのう</rt></ruby>が<ruby>会談<rt>かいだん</rt></ruby>しました。",
      "fr": "<ruby>両国<rt>りょうこく</rt></ruby>の<ruby>首脳<rt>しゅのう</rt></ruby>が<ruby>会談<rt>かいだん</rt></ruby>しました。"
    },
    "related": "かいだん（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_077",
    "word": "研究室",
    "reading": "けんきゅうしつ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "laboratory; professor's office",
      "ja": "研究室",
      "zh_TW": "laboratory; professor's office",
      "zh_CN": "laboratory; professor's office",
      "ko": "laboratory; professor's office",
      "zh_HK": "laboratory; professor's office",
      "fr": "laboratory; professor's office"
    },
    "example": {
      "ja": "<ruby>先生<rt>せんせい</rt></ruby>の<ruby>研究室<rt>けんきゅうしつ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "en": "I'm going to the professor's lab.",
      "zh_TW": "<ruby>先生<rt>せんせい</rt></ruby>の<ruby>研究室<rt>けんきゅうしつ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "zh_CN": "<ruby>先生<rt>せんせい</rt></ruby>の<ruby>研究室<rt>けんきゅうしつ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "ko": "<ruby>先生<rt>せんせい</rt></ruby>の<ruby>研究室<rt>けんきゅうしつ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "zh_HK": "<ruby>先生<rt>せんせい</rt></ruby>の<ruby>研究室<rt>けんきゅうしつ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "fr": "<ruby>先生<rt>せんせい</rt></ruby>の<ruby>研究室<rt>けんきゅうしつ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。"
    },
    "related": "けんきゅうしつ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_078",
    "word": "片付ける",
    "reading": "かたづける",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to tidy up; to put away",
      "ja": "片付ける",
      "zh_TW": "to tidy up; to put away",
      "zh_CN": "to tidy up; to put away",
      "ko": "to tidy up; to put away",
      "zh_HK": "to tidy up; to put away",
      "fr": "to tidy up; to put away"
    },
    "example": {
      "ja": "<ruby>部屋<rt>へや</rt></ruby>を<ruby>片付<rt>かたづ</rt></ruby>けてください。",
      "en": "Please tidy up your room.",
      "zh_TW": "<ruby>部屋<rt>へや</rt></ruby>を<ruby>片付<rt>かたづ</rt></ruby>けてください。",
      "zh_CN": "<ruby>部屋<rt>へや</rt></ruby>を<ruby>片付<rt>かたづ</rt></ruby>けてください。",
      "ko": "<ruby>部屋<rt>へや</rt></ruby>を<ruby>片付<rt>かたづ</rt></ruby>けてください。",
      "zh_HK": "<ruby>部屋<rt>へや</rt></ruby>を<ruby>片付<rt>かたづ</rt></ruby>けてください。",
      "fr": "<ruby>部屋<rt>へや</rt></ruby>を<ruby>片付<rt>かたづ</rt></ruby>けてください。"
    },
    "related": "かたづける（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_079",
    "word": "嘘をつく",
    "reading": "うそをつく",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to tell a lie",
      "ja": "嘘をつく",
      "zh_TW": "to tell a lie",
      "zh_CN": "to tell a lie",
      "ko": "to tell a lie",
      "zh_HK": "to tell a lie",
      "fr": "to tell a lie"
    },
    "example": {
      "ja": "<ruby>嘘<rt>うそ</rt></ruby>をついてはいけません。",
      "en": "You must not tell lies.",
      "zh_TW": "<ruby>嘘<rt>うそ</rt></ruby>をついてはいけません。",
      "zh_CN": "<ruby>嘘<rt>うそ</rt></ruby>をついてはいけません。",
      "ko": "<ruby>嘘<rt>うそ</rt></ruby>をついてはいけません。",
      "zh_HK": "<ruby>嘘<rt>うそ</rt></ruby>をついてはいけません。",
      "fr": "<ruby>嘘<rt>うそ</rt></ruby>をついてはいけません。"
    },
    "related": "うそをつく（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_080",
    "word": "嘘つき",
    "reading": "うそつき",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "liar",
      "ja": "嘘つき",
      "zh_TW": "liar",
      "zh_CN": "liar",
      "ko": "liar",
      "zh_HK": "liar",
      "fr": "liar"
    },
    "example": {
      "ja": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>嘘<rt>うそ</rt></ruby>つきです。",
      "en": "He is a liar.",
      "zh_TW": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>嘘<rt>うそ</rt></ruby>つきです。",
      "zh_CN": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>嘘<rt>うそ</rt></ruby>つきです。",
      "ko": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>嘘<rt>うそ</rt></ruby>つきです。",
      "zh_HK": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>嘘<rt>うそ</rt></ruby>つきです。",
      "fr": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>嘘<rt>うそ</rt></ruby>つきです。"
    },
    "related": "うそつき（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_081",
    "word": "ウイルス",
    "reading": "ウイルス",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "virus",
      "ja": "ウイルス",
      "zh_TW": "virus",
      "zh_CN": "virus",
      "ko": "virus",
      "zh_HK": "virus",
      "fr": "virus"
    },
    "example": {
      "ja": "パソコンがウイルスに<ruby>感染<rt>かんせん</rt></ruby>しました。",
      "en": "My computer got infected with a virus.",
      "zh_TW": "パソコンがウイルスに<ruby>感染<rt>かんせん</rt></ruby>しました。",
      "zh_CN": "パソコンがウイルスに<ruby>感染<rt>かんせん</rt></ruby>しました。",
      "ko": "パソコンがウイルスに<ruby>感染<rt>かんせん</rt></ruby>しました。",
      "zh_HK": "パソコンがウイルスに<ruby>感染<rt>かんせん</rt></ruby>しました。",
      "fr": "パソコンがウイルスに<ruby>感染<rt>かんせん</rt></ruby>しました。"
    },
    "related": "ウイルス（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_082",
    "word": "お湯",
    "reading": "おゆ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "hot water",
      "ja": "お湯",
      "zh_TW": "hot water",
      "zh_CN": "hot water",
      "ko": "hot water",
      "zh_HK": "hot water",
      "fr": "hot water"
    },
    "example": {
      "ja": "お<ruby>湯<rt>ゆ</rt></ruby>を<ruby>沸<rt>わ</rt></ruby>かします。",
      "en": "I'll boil some water.",
      "zh_TW": "お<ruby>湯<rt>ゆ</rt></ruby>を<ruby>沸<rt>わ</rt></ruby>かします。",
      "zh_CN": "お<ruby>湯<rt>ゆ</rt></ruby>を<ruby>沸<rt>わ</rt></ruby>かします。",
      "ko": "お<ruby>湯<rt>ゆ</rt></ruby>を<ruby>沸<rt>わ</rt></ruby>かします。",
      "zh_HK": "お<ruby>湯<rt>ゆ</rt></ruby>を<ruby>沸<rt>わ</rt></ruby>かします。",
      "fr": "お<ruby>湯<rt>ゆ</rt></ruby>を<ruby>沸<rt>わ</rt></ruby>かします。"
    },
    "related": "おゆ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_083",
    "word": "目印",
    "reading": "めじるし",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "landmark; marker",
      "ja": "目印",
      "zh_TW": "landmark; marker",
      "zh_CN": "landmark; marker",
      "ko": "landmark; marker",
      "zh_HK": "landmark; marker",
      "fr": "landmark; marker"
    },
    "example": {
      "ja": "<ruby>駅<rt>えき</rt></ruby>の<ruby>前<rt>まえ</rt></ruby>の<ruby>赤<rt>あか</rt></ruby>いビルが<ruby>目印<rt>めじるし</rt></ruby>です。",
      "en": "The red building in front of the station is the landmark.",
      "zh_TW": "<ruby>駅<rt>えき</rt></ruby>の<ruby>前<rt>まえ</rt></ruby>の<ruby>赤<rt>あか</rt></ruby>いビルが<ruby>目印<rt>めじるし</rt></ruby>です。",
      "zh_CN": "<ruby>駅<rt>えき</rt></ruby>の<ruby>前<rt>まえ</rt></ruby>の<ruby>赤<rt>あか</rt></ruby>いビルが<ruby>目印<rt>めじるし</rt></ruby>です。",
      "ko": "<ruby>駅<rt>えき</rt></ruby>の<ruby>前<rt>まえ</rt></ruby>の<ruby>赤<rt>あか</rt></ruby>いビルが<ruby>目印<rt>めじるし</rt></ruby>です。",
      "zh_HK": "<ruby>駅<rt>えき</rt></ruby>の<ruby>前<rt>まえ</rt></ruby>の<ruby>赤<rt>あか</rt></ruby>いビルが<ruby>目印<rt>めじるし</rt></ruby>です。",
      "fr": "<ruby>駅<rt>えき</rt></ruby>の<ruby>前<rt>まえ</rt></ruby>の<ruby>赤<rt>あか</rt></ruby>いビルが<ruby>目印<rt>めじるし</rt></ruby>です。"
    },
    "related": "めじるし（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_084",
    "word": "お墓参り",
    "reading": "おはかまいり",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "visiting a family grave",
      "ja": "お墓参り",
      "zh_TW": "visiting a family grave",
      "zh_CN": "visiting a family grave",
      "ko": "visiting a family grave",
      "zh_HK": "visiting a family grave",
      "fr": "visiting a family grave"
    },
    "example": {
      "ja": "お<ruby>盆<rt>ぼん</rt></ruby>にお<ruby>墓参<rt>はかまい</rt></ruby>りに<ruby>行<rt>い</rt></ruby>きます。",
      "en": "I visit the family grave during Obon.",
      "zh_TW": "お<ruby>盆<rt>ぼん</rt></ruby>にお<ruby>墓参<rt>はかまい</rt></ruby>りに<ruby>行<rt>い</rt></ruby>きます。",
      "zh_CN": "お<ruby>盆<rt>ぼん</rt></ruby>にお<ruby>墓参<rt>はかまい</rt></ruby>りに<ruby>行<rt>い</rt></ruby>きます。",
      "ko": "お<ruby>盆<rt>ぼん</rt></ruby>にお<ruby>墓参<rt>はかまい</rt></ruby>りに<ruby>行<rt>い</rt></ruby>きます。",
      "zh_HK": "お<ruby>盆<rt>ぼん</rt></ruby>にお<ruby>墓参<rt>はかまい</rt></ruby>りに<ruby>行<rt>い</rt></ruby>きます。",
      "fr": "お<ruby>盆<rt>ぼん</rt></ruby>にお<ruby>墓参<rt>はかまい</rt></ruby>りに<ruby>行<rt>い</rt></ruby>きます。"
    },
    "related": "おはかまいり（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_085",
    "word": "祖先",
    "reading": "そせん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "ancestor",
      "ja": "祖先",
      "zh_TW": "ancestor",
      "zh_CN": "ancestor",
      "ko": "ancestor",
      "zh_HK": "ancestor",
      "fr": "ancestor"
    },
    "example": {
      "ja": "<ruby>祖先<rt>そせん</rt></ruby>を<ruby>大切<rt>たいせつ</rt></ruby>にします。",
      "en": "We honor our ancestors.",
      "zh_TW": "<ruby>祖先<rt>そせん</rt></ruby>を<ruby>大切<rt>たいせつ</rt></ruby>にします。",
      "zh_CN": "<ruby>祖先<rt>そせん</rt></ruby>を<ruby>大切<rt>たいせつ</rt></ruby>にします。",
      "ko": "<ruby>祖先<rt>そせん</rt></ruby>を<ruby>大切<rt>たいせつ</rt></ruby>にします。",
      "zh_HK": "<ruby>祖先<rt>そせん</rt></ruby>を<ruby>大切<rt>たいせつ</rt></ruby>にします。",
      "fr": "<ruby>祖先<rt>そせん</rt></ruby>を<ruby>大切<rt>たいせつ</rt></ruby>にします。"
    },
    "related": "そせん（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_086",
    "word": "墓",
    "reading": "はか",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "grave; tomb",
      "ja": "墓",
      "zh_TW": "grave; tomb",
      "zh_CN": "grave; tomb",
      "ko": "grave; tomb",
      "zh_HK": "grave; tomb",
      "fr": "grave; tomb"
    },
    "example": {
      "ja": "<ruby>祖父<rt>そふ</rt></ruby>の<ruby>墓<rt>はか</rt></ruby>は<ruby>山<rt>やま</rt></ruby>の<ruby>上<rt>うえ</rt></ruby>にあります。",
      "en": "My grandfather's grave is on the mountain.",
      "zh_TW": "<ruby>祖父<rt>そふ</rt></ruby>の<ruby>墓<rt>はか</rt></ruby>は<ruby>山<rt>やま</rt></ruby>の<ruby>上<rt>うえ</rt></ruby>にあります。",
      "zh_CN": "<ruby>祖父<rt>そふ</rt></ruby>の<ruby>墓<rt>はか</rt></ruby>は<ruby>山<rt>やま</rt></ruby>の<ruby>上<rt>うえ</rt></ruby>にあります。",
      "ko": "<ruby>祖父<rt>そふ</rt></ruby>の<ruby>墓<rt>はか</rt></ruby>は<ruby>山<rt>やま</rt></ruby>の<ruby>上<rt>うえ</rt></ruby>にあります。",
      "zh_HK": "<ruby>祖父<rt>そふ</rt></ruby>の<ruby>墓<rt>はか</rt></ruby>は<ruby>山<rt>やま</rt></ruby>の<ruby>上<rt>うえ</rt></ruby>にあります。",
      "fr": "<ruby>祖父<rt>そふ</rt></ruby>の<ruby>墓<rt>はか</rt></ruby>は<ruby>山<rt>やま</rt></ruby>の<ruby>上<rt>うえ</rt></ruby>にあります。"
    },
    "related": "はか（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_087",
    "word": "港",
    "reading": "みなと",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "port; harbor",
      "ja": "港",
      "zh_TW": "port; harbor",
      "zh_CN": "port; harbor",
      "ko": "port; harbor",
      "zh_HK": "port; harbor",
      "fr": "port; harbor"
    },
    "example": {
      "ja": "<ruby>港<rt>みなと</rt></ruby>に<ruby>大<rt>おお</rt></ruby>きな<ruby>船<rt>ふね</rt></ruby>が<ruby>泊<rt>と</rt></ruby>まっています。",
      "en": "A big ship is docked at the port.",
      "zh_TW": "<ruby>港<rt>みなと</rt></ruby>に<ruby>大<rt>おお</rt></ruby>きな<ruby>船<rt>ふね</rt></ruby>が<ruby>泊<rt>と</rt></ruby>まっています。",
      "zh_CN": "<ruby>港<rt>みなと</rt></ruby>に<ruby>大<rt>おお</rt></ruby>きな<ruby>船<rt>ふね</rt></ruby>が<ruby>泊<rt>と</rt></ruby>まっています。",
      "ko": "<ruby>港<rt>みなと</rt></ruby>に<ruby>大<rt>おお</rt></ruby>きな<ruby>船<rt>ふね</rt></ruby>が<ruby>泊<rt>と</rt></ruby>まっています。",
      "zh_HK": "<ruby>港<rt>みなと</rt></ruby>に<ruby>大<rt>おお</rt></ruby>きな<ruby>船<rt>ふね</rt></ruby>が<ruby>泊<rt>と</rt></ruby>まっています。",
      "fr": "<ruby>港<rt>みなと</rt></ruby>に<ruby>大<rt>おお</rt></ruby>きな<ruby>船<rt>ふね</rt></ruby>が<ruby>泊<rt>と</rt></ruby>まっています。"
    },
    "related": "みなと（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_088",
    "word": "広告",
    "reading": "こうこく",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "advertisement",
      "ja": "広告",
      "zh_TW": "advertisement",
      "zh_CN": "advertisement",
      "ko": "advertisement",
      "zh_HK": "advertisement",
      "fr": "advertisement"
    },
    "example": {
      "ja": "<ruby>電車<rt>でんしゃ</rt></ruby>の<ruby>中<rt>なか</rt></ruby>に<ruby>広告<rt>こうこく</rt></ruby>がたくさんあります。",
      "en": "There are many ads on the train.",
      "zh_TW": "<ruby>電車<rt>でんしゃ</rt></ruby>の<ruby>中<rt>なか</rt></ruby>に<ruby>広告<rt>こうこく</rt></ruby>がたくさんあります。",
      "zh_CN": "<ruby>電車<rt>でんしゃ</rt></ruby>の<ruby>中<rt>なか</rt></ruby>に<ruby>広告<rt>こうこく</rt></ruby>がたくさんあります。",
      "ko": "<ruby>電車<rt>でんしゃ</rt></ruby>の<ruby>中<rt>なか</rt></ruby>に<ruby>広告<rt>こうこく</rt></ruby>がたくさんあります。",
      "zh_HK": "<ruby>電車<rt>でんしゃ</rt></ruby>の<ruby>中<rt>なか</rt></ruby>に<ruby>広告<rt>こうこく</rt></ruby>がたくさんあります。",
      "fr": "<ruby>電車<rt>でんしゃ</rt></ruby>の<ruby>中<rt>なか</rt></ruby>に<ruby>広告<rt>こうこく</rt></ruby>がたくさんあります。"
    },
    "related": "こうこく（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_089",
    "word": "人口",
    "reading": "じんこう",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "population",
      "ja": "人口",
      "zh_TW": "population",
      "zh_CN": "population",
      "ko": "population",
      "zh_HK": "population",
      "fr": "population"
    },
    "example": {
      "ja": "<ruby>日本<rt>にほん</rt></ruby>の<ruby>人口<rt>じんこう</rt></ruby>は<ruby>減<rt>へ</rt></ruby>っています。",
      "en": "Japan's population is decreasing.",
      "zh_TW": "<ruby>日本<rt>にほん</rt></ruby>の<ruby>人口<rt>じんこう</rt></ruby>は<ruby>減<rt>へ</rt></ruby>っています。",
      "zh_CN": "<ruby>日本<rt>にほん</rt></ruby>の<ruby>人口<rt>じんこう</rt></ruby>は<ruby>減<rt>へ</rt></ruby>っています。",
      "ko": "<ruby>日本<rt>にほん</rt></ruby>の<ruby>人口<rt>じんこう</rt></ruby>は<ruby>減<rt>へ</rt></ruby>っています。",
      "zh_HK": "<ruby>日本<rt>にほん</rt></ruby>の<ruby>人口<rt>じんこう</rt></ruby>は<ruby>減<rt>へ</rt></ruby>っています。",
      "fr": "<ruby>日本<rt>にほん</rt></ruby>の<ruby>人口<rt>じんこう</rt></ruby>は<ruby>減<rt>へ</rt></ruby>っています。"
    },
    "related": "じんこう（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_090",
    "word": "候補",
    "reading": "こうほ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "candidate; option",
      "ja": "候補",
      "zh_TW": "candidate; option",
      "zh_CN": "candidate; option",
      "ko": "candidate; option",
      "zh_HK": "candidate; option",
      "fr": "candidate; option"
    },
    "example": {
      "ja": "<ruby>旅行先<rt>りょこうさき</rt></ruby>の<ruby>候補<rt>こうほ</rt></ruby>がいくつかあります。",
      "en": "We have several possible travel destinations.",
      "zh_TW": "<ruby>旅行先<rt>りょこうさき</rt></ruby>の<ruby>候補<rt>こうほ</rt></ruby>がいくつかあります。",
      "zh_CN": "<ruby>旅行先<rt>りょこうさき</rt></ruby>の<ruby>候補<rt>こうほ</rt></ruby>がいくつかあります。",
      "ko": "<ruby>旅行先<rt>りょこうさき</rt></ruby>の<ruby>候補<rt>こうほ</rt></ruby>がいくつかあります。",
      "zh_HK": "<ruby>旅行先<rt>りょこうさき</rt></ruby>の<ruby>候補<rt>こうほ</rt></ruby>がいくつかあります。",
      "fr": "<ruby>旅行先<rt>りょこうさき</rt></ruby>の<ruby>候補<rt>こうほ</rt></ruby>がいくつかあります。"
    },
    "related": "こうほ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_091",
    "word": "底",
    "reading": "そこ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "bottom",
      "ja": "底",
      "zh_TW": "bottom",
      "zh_CN": "bottom",
      "ko": "bottom",
      "zh_HK": "bottom",
      "fr": "bottom"
    },
    "example": {
      "ja": "<ruby>鍋<rt>なべ</rt></ruby>の<ruby>底<rt>そこ</rt></ruby>が<ruby>焦<rt>こ</rt></ruby>げました。",
      "en": "The bottom of the pot got burned.",
      "zh_TW": "<ruby>鍋<rt>なべ</rt></ruby>の<ruby>底<rt>そこ</rt></ruby>が<ruby>焦<rt>こ</rt></ruby>げました。",
      "zh_CN": "<ruby>鍋<rt>なべ</rt></ruby>の<ruby>底<rt>そこ</rt></ruby>が<ruby>焦<rt>こ</rt></ruby>げました。",
      "ko": "<ruby>鍋<rt>なべ</rt></ruby>の<ruby>底<rt>そこ</rt></ruby>が<ruby>焦<rt>こ</rt></ruby>げました。",
      "zh_HK": "<ruby>鍋<rt>なべ</rt></ruby>の<ruby>底<rt>そこ</rt></ruby>が<ruby>焦<rt>こ</rt></ruby>げました。",
      "fr": "<ruby>鍋<rt>なべ</rt></ruby>の<ruby>底<rt>そこ</rt></ruby>が<ruby>焦<rt>こ</rt></ruby>げました。"
    },
    "related": "そこ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_092",
    "word": "お客様",
    "reading": "おきゃくさま",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "customer; guest (polite)",
      "ja": "お客様",
      "zh_TW": "customer; guest (polite)",
      "zh_CN": "customer; guest (polite)",
      "ko": "customer; guest (polite)",
      "zh_HK": "customer; guest (polite)",
      "fr": "customer; guest (polite)"
    },
    "example": {
      "ja": "お<ruby>客様<rt>きゃくさま</rt></ruby>、こちらへどうぞ。",
      "en": "This way, please.",
      "zh_TW": "お<ruby>客様<rt>きゃくさま</rt></ruby>、こちらへどうぞ。",
      "zh_CN": "お<ruby>客様<rt>きゃくさま</rt></ruby>、こちらへどうぞ。",
      "ko": "お<ruby>客様<rt>きゃくさま</rt></ruby>、こちらへどうぞ。",
      "zh_HK": "お<ruby>客様<rt>きゃくさま</rt></ruby>、こちらへどうぞ。",
      "fr": "お<ruby>客様<rt>きゃくさま</rt></ruby>、こちらへどうぞ。"
    },
    "related": "おきゃくさま（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_093",
    "word": "十分です",
    "reading": "じゅうぶんです",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "That's enough; sufficient",
      "ja": "十分です",
      "zh_TW": "That's enough; sufficient",
      "zh_CN": "That's enough; sufficient",
      "ko": "That's enough; sufficient",
      "zh_HK": "That's enough; sufficient",
      "fr": "That's enough; sufficient"
    },
    "example": {
      "ja": "もう<ruby>十分<rt>じゅうぶん</rt></ruby>です。ありがとうございます。",
      "en": "That's plenty, thank you.",
      "zh_TW": "もう<ruby>十分<rt>じゅうぶん</rt></ruby>です。ありがとうございます。",
      "zh_CN": "もう<ruby>十分<rt>じゅうぶん</rt></ruby>です。ありがとうございます。",
      "ko": "もう<ruby>十分<rt>じゅうぶん</rt></ruby>です。ありがとうございます。",
      "zh_HK": "もう<ruby>十分<rt>じゅうぶん</rt></ruby>です。ありがとうございます。",
      "fr": "もう<ruby>十分<rt>じゅうぶん</rt></ruby>です。ありがとうございます。"
    },
    "related": "じゅうぶんです（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_094",
    "word": "夜行バス",
    "reading": "やこうバス",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "overnight bus",
      "ja": "夜行バス",
      "zh_TW": "overnight bus",
      "zh_CN": "overnight bus",
      "ko": "overnight bus",
      "zh_HK": "overnight bus",
      "fr": "overnight bus"
    },
    "example": {
      "ja": "<ruby>夜行<rt>やこう</rt></ruby>バスで<ruby>東京<rt>とうきょう</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "en": "I'm going to Tokyo by overnight bus.",
      "zh_TW": "<ruby>夜行<rt>やこう</rt></ruby>バスで<ruby>東京<rt>とうきょう</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "zh_CN": "<ruby>夜行<rt>やこう</rt></ruby>バスで<ruby>東京<rt>とうきょう</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "ko": "<ruby>夜行<rt>やこう</rt></ruby>バスで<ruby>東京<rt>とうきょう</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "zh_HK": "<ruby>夜行<rt>やこう</rt></ruby>バスで<ruby>東京<rt>とうきょう</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      "fr": "<ruby>夜行<rt>やこう</rt></ruby>バスで<ruby>東京<rt>とうきょう</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。"
    },
    "related": "やこうバス（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_095",
    "word": "馬車",
    "reading": "ばしゃ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "horse-drawn carriage",
      "ja": "馬車",
      "zh_TW": "horse-drawn carriage",
      "zh_CN": "horse-drawn carriage",
      "ko": "horse-drawn carriage",
      "zh_HK": "horse-drawn carriage",
      "fr": "horse-drawn carriage"
    },
    "example": {
      "ja": "<ruby>昔<rt>むかし</rt></ruby>は<ruby>馬車<rt>ばしゃ</rt></ruby>で<ruby>移動<rt>いどう</rt></ruby>していました。",
      "en": "People used to travel by horse-drawn carriage.",
      "zh_TW": "<ruby>昔<rt>むかし</rt></ruby>は<ruby>馬車<rt>ばしゃ</rt></ruby>で<ruby>移動<rt>いどう</rt></ruby>していました。",
      "zh_CN": "<ruby>昔<rt>むかし</rt></ruby>は<ruby>馬車<rt>ばしゃ</rt></ruby>で<ruby>移動<rt>いどう</rt></ruby>していました。",
      "ko": "<ruby>昔<rt>むかし</rt></ruby>は<ruby>馬車<rt>ばしゃ</rt></ruby>で<ruby>移動<rt>いどう</rt></ruby>していました。",
      "zh_HK": "<ruby>昔<rt>むかし</rt></ruby>は<ruby>馬車<rt>ばしゃ</rt></ruby>で<ruby>移動<rt>いどう</rt></ruby>していました。",
      "fr": "<ruby>昔<rt>むかし</rt></ruby>は<ruby>馬車<rt>ばしゃ</rt></ruby>で<ruby>移動<rt>いどう</rt></ruby>していました。"
    },
    "related": "ばしゃ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_096",
    "word": "考え事をする",
    "reading": "かんがえごとをする",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to be lost in thought",
      "ja": "考え事をする",
      "zh_TW": "to be lost in thought",
      "zh_CN": "to be lost in thought",
      "ko": "to be lost in thought",
      "zh_HK": "to be lost in thought",
      "fr": "to be lost in thought"
    },
    "example": {
      "ja": "<ruby>考<rt>かんが</rt></ruby>え<ruby>事<rt>ごと</rt></ruby>をしていて、<ruby>駅<rt>えき</rt></ruby>を<ruby>乗<rt>の</rt></ruby>り<ruby>過<rt>す</rt></ruby>ごしました。",
      "en": "I was lost in thought and missed my stop.",
      "zh_TW": "<ruby>考<rt>かんが</rt></ruby>え<ruby>事<rt>ごと</rt></ruby>をしていて、<ruby>駅<rt>えき</rt></ruby>を<ruby>乗<rt>の</rt></ruby>り<ruby>過<rt>す</rt></ruby>ごしました。",
      "zh_CN": "<ruby>考<rt>かんが</rt></ruby>え<ruby>事<rt>ごと</rt></ruby>をしていて、<ruby>駅<rt>えき</rt></ruby>を<ruby>乗<rt>の</rt></ruby>り<ruby>過<rt>す</rt></ruby>ごしました。",
      "ko": "<ruby>考<rt>かんが</rt></ruby>え<ruby>事<rt>ごと</rt></ruby>をしていて、<ruby>駅<rt>えき</rt></ruby>を<ruby>乗<rt>の</rt></ruby>り<ruby>過<rt>す</rt></ruby>ごしました。",
      "zh_HK": "<ruby>考<rt>かんが</rt></ruby>え<ruby>事<rt>ごと</rt></ruby>をしていて、<ruby>駅<rt>えき</rt></ruby>を<ruby>乗<rt>の</rt></ruby>り<ruby>過<rt>す</rt></ruby>ごしました。",
      "fr": "<ruby>考<rt>かんが</rt></ruby>え<ruby>事<rt>ごと</rt></ruby>をしていて、<ruby>駅<rt>えき</rt></ruby>を<ruby>乗<rt>の</rt></ruby>り<ruby>過<rt>す</rt></ruby>ごしました。"
    },
    "related": "かんがえごとをする（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_097",
    "word": "厳しい",
    "reading": "きびしい",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "strict; severe; harsh",
      "ja": "厳しい",
      "zh_TW": "strict; severe; harsh",
      "zh_CN": "strict; severe; harsh",
      "ko": "strict; severe; harsh",
      "zh_HK": "strict; severe; harsh",
      "fr": "strict; severe; harsh"
    },
    "example": {
      "ja": "<ruby>父<rt>ちち</rt></ruby>はとても<ruby>厳<rt>きび</rt></ruby>しいです。",
      "en": "My father is very strict.",
      "zh_TW": "<ruby>父<rt>ちち</rt></ruby>はとても<ruby>厳<rt>きび</rt></ruby>しいです。",
      "zh_CN": "<ruby>父<rt>ちち</rt></ruby>はとても<ruby>厳<rt>きび</rt></ruby>しいです。",
      "ko": "<ruby>父<rt>ちち</rt></ruby>はとても<ruby>厳<rt>きび</rt></ruby>しいです。",
      "zh_HK": "<ruby>父<rt>ちち</rt></ruby>はとても<ruby>厳<rt>きび</rt></ruby>しいです。",
      "fr": "<ruby>父<rt>ちち</rt></ruby>はとても<ruby>厳<rt>きび</rt></ruby>しいです。"
    },
    "related": "きびしい（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_098",
    "word": "最低賃金",
    "reading": "さいていちんぎん",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "minimum wage",
      "ja": "最低賃金",
      "zh_TW": "minimum wage",
      "zh_CN": "minimum wage",
      "ko": "minimum wage",
      "zh_HK": "minimum wage",
      "fr": "minimum wage"
    },
    "example": {
      "ja": "<ruby>最低賃金<rt>さいていちんぎん</rt></ruby>が<ruby>上<rt>あ</rt></ruby>がりました。",
      "en": "The minimum wage went up.",
      "zh_TW": "<ruby>最低賃金<rt>さいていちんぎん</rt></ruby>が<ruby>上<rt>あ</rt></ruby>がりました。",
      "zh_CN": "<ruby>最低賃金<rt>さいていちんぎん</rt></ruby>が<ruby>上<rt>あ</rt></ruby>がりました。",
      "ko": "<ruby>最低賃金<rt>さいていちんぎん</rt></ruby>が<ruby>上<rt>あ</rt></ruby>がりました。",
      "zh_HK": "<ruby>最低賃金<rt>さいていちんぎん</rt></ruby>が<ruby>上<rt>あ</rt></ruby>がりました。",
      "fr": "<ruby>最低賃金<rt>さいていちんぎん</rt></ruby>が<ruby>上<rt>あ</rt></ruby>がりました。"
    },
    "related": "さいていちんぎん（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_099",
    "word": "引っ越す",
    "reading": "ひっこす",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to move (house)",
      "ja": "引っ越す",
      "zh_TW": "to move (house)",
      "zh_CN": "to move (house)",
      "ko": "to move (house)",
      "zh_HK": "to move (house)",
      "fr": "to move (house)"
    },
    "example": {
      "ja": "<ruby>来月<rt>らいげつ</rt></ruby>、<ruby>大阪<rt>おおさか</rt></ruby>に<ruby>引<rt>ひ</rt></ruby>っ<ruby>越<rt>こ</rt></ruby>します。",
      "en": "I'm moving to Osaka next month.",
      "zh_TW": "<ruby>来月<rt>らいげつ</rt></ruby>、<ruby>大阪<rt>おおさか</rt></ruby>に<ruby>引<rt>ひ</rt></ruby>っ<ruby>越<rt>こ</rt></ruby>します。",
      "zh_CN": "<ruby>来月<rt>らいげつ</rt></ruby>、<ruby>大阪<rt>おおさか</rt></ruby>に<ruby>引<rt>ひ</rt></ruby>っ<ruby>越<rt>こ</rt></ruby>します。",
      "ko": "<ruby>来月<rt>らいげつ</rt></ruby>、<ruby>大阪<rt>おおさか</rt></ruby>に<ruby>引<rt>ひ</rt></ruby>っ<ruby>越<rt>こ</rt></ruby>します。",
      "zh_HK": "<ruby>来月<rt>らいげつ</rt></ruby>、<ruby>大阪<rt>おおさか</rt></ruby>に<ruby>引<rt>ひ</rt></ruby>っ<ruby>越<rt>こ</rt></ruby>します。",
      "fr": "<ruby>来月<rt>らいげつ</rt></ruby>、<ruby>大阪<rt>おおさか</rt></ruby>に<ruby>引<rt>ひ</rt></ruby>っ<ruby>越<rt>こ</rt></ruby>します。"
    },
    "related": "ひっこす（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_100",
    "word": "新鮮な",
    "reading": "しんせんな",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "fresh",
      "ja": "新鮮な",
      "zh_TW": "fresh",
      "zh_CN": "fresh",
      "ko": "fresh",
      "zh_HK": "fresh",
      "fr": "fresh"
    },
    "example": {
      "ja": "この<ruby>魚<rt>さかな</rt></ruby>はとても<ruby>新鮮<rt>しんせん</rt></ruby>です。",
      "en": "This fish is very fresh.",
      "zh_TW": "この<ruby>魚<rt>さかな</rt></ruby>はとても<ruby>新鮮<rt>しんせん</rt></ruby>です。",
      "zh_CN": "この<ruby>魚<rt>さかな</rt></ruby>はとても<ruby>新鮮<rt>しんせん</rt></ruby>です。",
      "ko": "この<ruby>魚<rt>さかな</rt></ruby>はとても<ruby>新鮮<rt>しんせん</rt></ruby>です。",
      "zh_HK": "この<ruby>魚<rt>さかな</rt></ruby>はとても<ruby>新鮮<rt>しんせん</rt></ruby>です。",
      "fr": "この<ruby>魚<rt>さかな</rt></ruby>はとても<ruby>新鮮<rt>しんせん</rt></ruby>です。"
    },
    "related": "しんせんな（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_101",
    "word": "特に",
    "reading": "とくに",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "especially; particularly",
      "ja": "特に",
      "zh_TW": "especially; particularly",
      "zh_CN": "especially; particularly",
      "ko": "especially; particularly",
      "zh_HK": "especially; particularly",
      "fr": "especially; particularly"
    },
    "example": {
      "ja": "<ruby>果物<rt>くだもの</rt></ruby>が<ruby>好<rt>す</rt></ruby>きです。<ruby>特<rt>とく</rt></ruby>にりんごが<ruby>好<rt>す</rt></ruby>きです。",
      "en": "I like fruit, especially apples.",
      "zh_TW": "<ruby>果物<rt>くだもの</rt></ruby>が<ruby>好<rt>す</rt></ruby>きです。<ruby>特<rt>とく</rt></ruby>にりんごが<ruby>好<rt>す</rt></ruby>きです。",
      "zh_CN": "<ruby>果物<rt>くだもの</rt></ruby>が<ruby>好<rt>す</rt></ruby>きです。<ruby>特<rt>とく</rt></ruby>にりんごが<ruby>好<rt>す</rt></ruby>きです。",
      "ko": "<ruby>果物<rt>くだもの</rt></ruby>が<ruby>好<rt>す</rt></ruby>きです。<ruby>特<rt>とく</rt></ruby>にりんごが<ruby>好<rt>す</rt></ruby>きです。",
      "zh_HK": "<ruby>果物<rt>くだもの</rt></ruby>が<ruby>好<rt>す</rt></ruby>きです。<ruby>特<rt>とく</rt></ruby>にりんごが<ruby>好<rt>す</rt></ruby>きです。",
      "fr": "<ruby>果物<rt>くだもの</rt></ruby>が<ruby>好<rt>す</rt></ruby>きです。<ruby>特<rt>とく</rt></ruby>にりんごが<ruby>好<rt>す</rt></ruby>きです。"
    },
    "related": "とくに（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_102",
    "word": "見逃す",
    "reading": "みのがす",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "to miss (seeing); to overlook",
      "ja": "見逃す",
      "zh_TW": "to miss (seeing); to overlook",
      "zh_CN": "to miss (seeing); to overlook",
      "ko": "to miss (seeing); to overlook",
      "zh_HK": "to miss (seeing); to overlook",
      "fr": "to miss (seeing); to overlook"
    },
    "example": {
      "ja": "<ruby>好<rt>す</rt></ruby>きなドラマを<ruby>見逃<rt>みのが</rt></ruby>しました。",
      "en": "I missed my favorite drama.",
      "zh_TW": "<ruby>好<rt>す</rt></ruby>きなドラマを<ruby>見逃<rt>みのが</rt></ruby>しました。",
      "zh_CN": "<ruby>好<rt>す</rt></ruby>きなドラマを<ruby>見逃<rt>みのが</rt></ruby>しました。",
      "ko": "<ruby>好<rt>す</rt></ruby>きなドラマを<ruby>見逃<rt>みのが</rt></ruby>しました。",
      "zh_HK": "<ruby>好<rt>す</rt></ruby>きなドラマを<ruby>見逃<rt>みのが</rt></ruby>しました。",
      "fr": "<ruby>好<rt>す</rt></ruby>きなドラマを<ruby>見逃<rt>みのが</rt></ruby>しました。"
    },
    "related": "みのがす（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  },
  {
    "id": "card_daniel_103",
    "word": "賄賂",
    "reading": "わいろ",
    "category": "授業で習った言葉",
    "meaning": {
      "en": "bribe",
      "ja": "賄賂",
      "zh_TW": "bribe",
      "zh_CN": "bribe",
      "ko": "bribe",
      "zh_HK": "bribe",
      "fr": "bribe"
    },
    "example": {
      "ja": "<ruby>政治家<rt>せいじか</rt></ruby>が<ruby>賄賂<rt>わいろ</rt></ruby>を<ruby>受<rt>う</rt></ruby>け<ruby>取<rt>と</rt></ruby>りました。",
      "en": "A politician accepted a bribe.",
      "zh_TW": "<ruby>政治家<rt>せいじか</rt></ruby>が<ruby>賄賂<rt>わいろ</rt></ruby>を<ruby>受<rt>う</rt></ruby>け<ruby>取<rt>と</rt></ruby>りました。",
      "zh_CN": "<ruby>政治家<rt>せいじか</rt></ruby>が<ruby>賄賂<rt>わいろ</rt></ruby>を<ruby>受<rt>う</rt></ruby>け<ruby>取<rt>と</rt></ruby>りました。",
      "ko": "<ruby>政治家<rt>せいじか</rt></ruby>が<ruby>賄賂<rt>わいろ</rt></ruby>を<ruby>受<rt>う</rt></ruby>け<ruby>取<rt>と</rt></ruby>りました。",
      "zh_HK": "<ruby>政治家<rt>せいじか</rt></ruby>が<ruby>賄賂<rt>わいろ</rt></ruby>を<ruby>受<rt>う</rt></ruby>け<ruby>取<rt>と</rt></ruby>りました。",
      "fr": "<ruby>政治家<rt>せいじか</rt></ruby>が<ruby>賄賂<rt>わいろ</rt></ruby>を<ruby>受<rt>う</rt></ruby>け<ruby>取<rt>と</rt></ruby>りました。"
    },
    "related": "わいろ（授業の重要表現）",
    "studentId": "0014",
    "isCustom": true
  }
];

  const ELIIE_NEW_CARD_IDS = ["card_1791710688293_deirhe__祖父", "card_1791710688303_fh3t7j__小弟", "card_1791710688311_9zfvb5__上課", "card_1791710688319_zs3yra__查某囝", "card_1791710688325_7evzn9__表兄弟", "card_1791710688336_q6wafx__毋是", "card_1791710688346_73s76l__毋是按呢", "card_1791710688353_f3bg8v__國小學生", "card_1791710688364_qe1b03__國中學生", "card_1791710688376_iy5cb6__高中學生", "card_1791710688382_9oq0pi__大學生", "card_1791710688402_ry1bj3__請問你是佗一位？", "card_1791710688408_d265ew__教室", "card_1791710688415_he8qrr__辭典", "card_1791710688423_uigyv2__拊仔", "card_1791710688436_hob5io__家己煮", "card_1791710688454_nx4xci__趁錢", "card_1791710688468_79djqd__銀行", "card_1791710688474_g6755p__事務所", "card_1791710688480_rwo43z__桌仔", "card_1791710688494_kh4lzt__會議室", "card_1791710688516_ik2gk3__有飼", "card_1791710688526_e0wuwh__感情好", "card_1791710688541_0y0x7v__無好", "card_1791710688558_cwqljh__大人", "card_1791710688572_8rnism__揀食", "card_1791710688584_skej7u__茄仔", "card_1791710688591_goll5a__青椒", "card_1791710688597_v9gkjw__紅菜頭", "card_1791710688604_h9kaib__口感", "card_1791710688612_euyhaw__日式蒸卵", "card_eliie_kyuushoku", "card_eliie_kangoshi", "card_eliie_nuigurumi", "card_eliie_ryourinin", "card_eliie_anaba", "card_eliie_okashizukuri"];

  const ELIIE_CURATED_CARDS = [
  {
    "id": "card_1791710688293_deirhe__祖父",
    "word": "祖父",
    "reading": "そふ",
    "meaning": {
      "ja": "祖父（おじいちゃん）",
      "zh_TW": "祖父、爺爺",
      "zh_CN": "祖父、爷爷",
      "en": "grandfather",
      "ko": "할아버지",
      "zh_HK": "阿爺、爺爺",
      "fr": "grand-père"
    },
    "example": {
      "ja": "A: <ruby>祖父<rt>そふ</rt></ruby>は<ruby>毎朝<rt>まいあさ</rt></ruby><ruby>散歩<rt>さんぽ</rt></ruby>をして、とても<ruby>元気<rt>げんき</rt></ruby>です。<br/>B: いつまでも<ruby>健康<rt>けんこう</rt></ruby>でいてほしいですね。",
      "zh_TW": "A: 爺爺每天早晨都去散步，身體非常硬朗。<br/>B: 真希望他能一直健健康康的呢。",
      "zh_CN": "A: 爷爷每天早晨都去散步，身体非常硬朗。<br/>B: 真希望他能一直健健康康的呢。",
      "en": "A: My grandfather takes a walk every morning and is very healthy.<br/>B: I hope he stays healthy for a long time.",
      "ko": "A: 할아버지는 매일 아침 산책을 하셔서 아주 건강하십니다.<br/>B: 언제까지나 건강하게 계시면 좋겠네요.",
      "zh_HK": "A: 爺爺每日朝早都去散步，身體非常精神。<br/>B: 真係想佢一直健健康康呀。",
      "fr": "A: Mon grand-père se promène tous les matins et est très énergique.<br/>B: J'espère qu'il restera toujours en bonne santé."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688303_fh3t7j__小弟",
    "word": "弟",
    "reading": "おとうと",
    "meaning": {
      "ja": "弟",
      "zh_TW": "弟弟",
      "zh_CN": "弟弟",
      "en": "younger brother",
      "ko": "남동생",
      "zh_HK": "細佬",
      "fr": "petit frère"
    },
    "example": {
      "ja": "A: <ruby>弟<rt>おとうと</rt></ruby>さんは<ruby>何歳<rt>なんさい</rt></ruby>ですか。<br/>B: <ruby>今年<rt>ことし</rt></ruby><ruby>高校生<rt>こうこうせい</rt></ruby>になりました。",
      "zh_TW": "A: 弟弟幾歲了呢？<br/>B: 今年升上高中了。",
      "zh_CN": "A: 弟弟几岁了呢？<br/>B: 今年升上高中了。",
      "en": "A: How old is your younger brother?<br/>B: He became a high school student this year.",
      "ko": "A: 남동생은 몇 살이에요?<br/>B: 올해 고등학생이 되었어요.",
      "zh_HK": "A: 細佬幾多歲呀？<br/>B: 今年升咗高中喇。",
      "fr": "A: Quel âge a ton petit frère ?<br/>B: Il est entré au lycée cette année."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688311_9zfvb5__上課",
    "word": "授業",
    "reading": "じゅぎょう",
    "meaning": {
      "ja": "授業",
      "zh_TW": "上課、課堂",
      "zh_CN": "上课、课堂",
      "en": "class / lesson",
      "ko": "수업",
      "zh_HK": "上堂、課堂",
      "fr": "cours / leçon"
    },
    "example": {
      "ja": "A: <ruby>今日<rt>きょう</rt></ruby>の<ruby>授業<rt>じゅぎょう</rt></ruby>は<ruby>何時<rt>なんじ</rt></ruby>からですか。<br/>B: <ruby>午後<rt>ごご</rt></ruby>2<ruby>時<rt>じ</rt></ruby>から<ruby>始<rt>はじ</rt></ruby>まりますよ。",
      "zh_TW": "A: 今天的課幾點開始？<br/>B: 下午兩點開始喔。",
      "zh_CN": "A: 今天的课几点开始？<br/>B: 下午两点开始哦。",
      "en": "A: What time does today's class start?<br/>B: It starts at 2:00 PM.",
      "ko": "A: 오늘 수업은 몇 시부터예요?<br/>B: 오후 2시부터 시작해요.",
      "zh_HK": "A: 今日堂課幾點開始呀？<br/>B: 下晝兩點開始呀。",
      "fr": "A: À quelle heure commence le cours d'aujourd'hui ?<br/>B: Il commence à 14h."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688319_zs3yra__查某囝",
    "word": "娘",
    "reading": "むすめ",
    "meaning": {
      "ja": "娘",
      "zh_TW": "女兒",
      "zh_CN": "女儿",
      "en": "daughter",
      "ko": "딸",
      "zh_HK": "女、女兒",
      "fr": "fille (la sienne)"
    },
    "example": {
      "ja": "A: <ruby>娘<rt>むすめ</rt></ruby>さんはおいくつですか。<br/>B: <ruby>今年<rt>ことし</rt></ruby>7<ruby>歳<rt>さい</rt></ruby>で、とても<ruby>元気<rt>げんき</rt></ruby>です。",
      "zh_TW": "A: 令媛幾歲了呢？<br/>B: 今年7歲，非常活潑。",
      "zh_CN": "A: 您女儿几岁了呢？<br/>B: 今年7岁，非常活泼。",
      "en": "A: How old is your daughter?<br/>B: She is 7 years old this year and very lively.",
      "ko": "A: 따님은 몇 살인가요?<br/>B: 올해 7살인데 아주 활발해요.",
      "zh_HK": "A: 你個女幾多歲呀？<br/>B: 今年7歲，好生猛。",
      "fr": "A: Quel âge a votre fille ?<br/>B: Elle a 7 ans cette année et est très vive."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688325_7evzn9__表兄弟",
    "word": "いとこ",
    "reading": "いとこ",
    "meaning": {
      "ja": "いとこ",
      "zh_TW": "堂表兄弟姊妹",
      "zh_CN": "堂表兄弟姐妹",
      "en": "cousin",
      "ko": "사촌",
      "zh_HK": "表兄弟姊妹",
      "fr": "cousin / cousine"
    },
    "example": {
      "ja": "A: <ruby>週末<rt>しゅうまつ</rt></ruby>はいとこの<ruby>家<rt>いえ</rt></ruby>へ<ruby>遊<rt>あそ</rt></ruby>びに<ruby>行<rt>い</rt></ruby>きました。<br/>B: <ruby>久<rt>ひさ</rt></ruby>しぶりに<ruby>会<rt>あ</rt></ruby>えて<ruby>楽<rt>たの</rt></ruby>しかったですね！",
      "zh_TW": "A: 週末我去了表親家玩。<br/>B: 久別重逢一定很開心吧！",
      "zh_CN": "A: 周末我去了堂表亲家玩。<br/>B: 久别重逢一定很开心吧！",
      "en": "A: I went to play at my cousin's house over the weekend.<br/>B: It must have been fun catching up after so long!",
      "ko": "A: 주말에 사촌 집에 놀러 갔어요.<br/>B: 오랜만에 만나서 즐거웠겠네요!",
      "zh_HK": "A: 週末我去咗表親屋企玩。<br/>B: 好耐冇見一定好開心啦！",
      "fr": "A: Ce week-end, je suis allé chez mon cousin.<br/>B: C'était chouette de se revoir après si longtemps !"
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688336_q6wafx__毋是",
    "word": "違います",
    "reading": "ちがいます",
    "meaning": {
      "ja": "違います",
      "zh_TW": "不是、不對",
      "zh_CN": "不是、不对",
      "en": "No, that's wrong / incorrect",
      "ko": "아닙니다 / 틀립니다",
      "zh_HK": "唔係、唔啱",
      "fr": "Ce n'est pas ça / C'est faux"
    },
    "example": {
      "ja": "A: あの<ruby>人<rt>ひと</rt></ruby>は<ruby>田中<rt>たなか</rt></ruby>さんですか。<br/>B: いいえ、<ruby>違<rt>ちが</rt></ruby>います。<ruby>佐藤<rt>さとう</rt></ruby>さんですよ。",
      "zh_TW": "A: 那個人是田中先生嗎？<br/>B: 不，不是喔。那位是佐藤先生。",
      "zh_CN": "A: 那个人是田中先生吗？<br/>B: 不，不是哦。那位是佐藤先生。",
      "en": "A: Is that person Mr. Tanaka?<br/>B: No, that's not right. That is Mr. Sato.",
      "ko": "A: 저 사람은 다나카 씨인가요?<br/>B: 아니요, 아닙니다. 사토 씨예요.",
      "zh_HK": "A: 嗰個人係咪田中先生呀？<br/>B: 唔係，嗰個係佐藤先生呀。",
      "fr": "A: Cette personne est M. Tanaka ?<br/>B: Non, ce n'est pas lui. C'est M. Sato."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688346_73s76l__毋是按呢",
    "word": "そうじゃありません",
    "reading": "そうじゃありません",
    "meaning": {
      "ja": "そうじゃありません",
      "zh_TW": "不是那樣的",
      "zh_CN": "不是那样的",
      "en": "That is not so / Not like that",
      "ko": "그렇지 않습니다",
      "zh_HK": "唔係咁㗎",
      "fr": "Ce n'est pas comme ça"
    },
    "example": {
      "ja": "A: <ruby>怒<rt>おこ</rt></ruby>っているんですか。<br/>B: いいえ、そうじゃありませんよ。<ruby>少<rt>すこ</rt></ruby>し<ruby>疲<rt>つか</rt></ruby>れているだけです。",
      "zh_TW": "A: 你在生氣嗎？<br/>B: 不，不是那樣的。我只是有點累而已。",
      "zh_CN": "A: 你在生气吗？<br/>B: 不，不是那样的。我只是有点累而已。",
      "en": "A: Are you angry?<br/>B: No, it's not like that. I'm just a little tired.",
      "ko": "A: 화나셨나요?<br/>B: 아니요, 그렇지 않아요. 조금 피곤할 뿐이에요.",
      "zh_HK": "A: 你係咪嬲緊呀？<br/>B: 唔係，唔係咁㗎。我只係有啲攰啫。",
      "fr": "A: Tu es en colère ?<br/>B: Non, pas du tout. Je suis juste un peu fatigué."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688353_f3bg8v__國小學生",
    "word": "小学生",
    "reading": "しょうがくせい",
    "meaning": {
      "ja": "小学生",
      "zh_TW": "國小生、小學生",
      "zh_CN": "小学生",
      "en": "elementary school student",
      "ko": "초등학생",
      "zh_HK": "小學生",
      "fr": "élève d'école primaire"
    },
    "example": {
      "ja": "A: お<ruby>子<rt>こ</rt></ruby>さんは<ruby>小学生<rt>しょうがくせい</rt></ruby>ですか。<br/>B: はい、<ruby>今年<rt>ことし</rt></ruby><ruby>小学校<rt>しょうがっこう</rt></ruby>3<ruby>年生<rt>ねんせい</rt></ruby>です。",
      "zh_TW": "A: 您的孩子是小學生嗎？<br/>B: 是的，今年讀小學三年級。",
      "zh_CN": "A: 您的孩子是小学生吗？<br/>B: 是的，今年读小学三年级。",
      "en": "A: Is your child an elementary school student?<br/>B: Yes, in third grade this year.",
      "ko": "A: 아이는 초등학생인가요?<br/>B: 네, 올해 초등학교 3학년이에요.",
      "zh_HK": "A: 你小朋友讀小學㗎？<br/>B: 係呀，今年讀小學三年級。",
      "fr": "A: Votre enfant est à l'école primaire ?<br/>B: Oui, il est en troisième année."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688364_qe1b03__國中學生",
    "word": "中学生",
    "reading": "ちゅうがくせい",
    "meaning": {
      "ja": "中学生",
      "zh_TW": "國中生",
      "zh_CN": "初中生",
      "en": "junior high school student",
      "ko": "중학생",
      "zh_HK": "初中生",
      "fr": "collégien"
    },
    "example": {
      "ja": "A: <ruby>弟<rt>おとうと</rt></ruby>は<ruby>来年<rt>らいねん</rt></ruby>から<ruby>中学生<rt>ちゅうがくせい</rt></ruby>になります。<br/>B: もう<ruby>中学生<rt>ちゅうがくせい</rt></ruby>ですか、<ruby>大<rt>おお</rt></ruby>きくなりましたね！",
      "zh_TW": "A: 我弟弟明年就要升國中了。<br/>B: 已經是國中生了呀，長得真快！",
      "zh_CN": "A: 我弟弟明年就要升初中了。<br/>B: 已经是初中生了呀，长得真快！",
      "en": "A: My brother will become a junior high student next year.<br/>B: Junior high already? He has grown so much!",
      "ko": "A: 남동생은 내년부터 중학생이 돼요.<br/>B: 벌써 중학생인가요, 많이 컸네요!",
      "zh_HK": "A: 細佬出年升中學喇。<br/>B: 已經升中喇？大得真係快！",
      "fr": "A: Mon frère entrera au collège l'année prochaine.<br/>B: Déjà au collège ? Il a tellement grandi !"
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688376_iy5cb6__高中學生",
    "word": "高校生",
    "reading": "こうこうせい",
    "meaning": {
      "ja": "高校生",
      "zh_TW": "高中生",
      "zh_CN": "高中生",
      "en": "high school student",
      "ko": "고등학생",
      "zh_HK": "高中生",
      "fr": "lycéen"
    },
    "example": {
      "ja": "A: <ruby>妹<rt>いもうと</rt></ruby>は<ruby>高校生<rt>こうこうせい</rt></ruby>で、<ruby>毎朝<rt>まいあさ</rt></ruby><ruby>電車<rt>でんしゃ</rt></ruby>で<ruby>通学<rt>つうがく</rt></ruby>しています。<br/>B: <ruby>勉強<rt>べんきょう</rt></ruby>も<ruby>部活<rt>ぶかつ</rt></ruby>も<ruby>頑張<rt>がんば</rt></ruby>っているんですね。",
      "zh_TW": "A: 妹妹是高中生，每天早上搭電車上學。<br/>B: 課業和社團活動都很努力呢。",
      "zh_CN": "A: 妹妹是高中生，每天早上乘电车上学。<br/>B: 课业和社团活动都很努力呢。",
      "en": "A: My sister is a high school student and commutes by train every morning.<br/>B: She must be working hard in both studies and clubs.",
      "ko": "A: 여동생은 고등학생이라 매일 아침 전철로 통학해요.<br/>B: 공부도 동아리 활동도 열심히 하고 있네요.",
      "zh_HK": "A: 妹頭係高中生，每日朝早搭火車返學。<br/>B: 讀書同課外活動都好努力喎。",
      "fr": "A: Ma sœur est lycéenne et prend le train tous les matins.<br/>B: Elle travaille dur pour ses études et ses activités."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688382_9oq0pi__大學生",
    "word": "大学生",
    "reading": "だいがくせい",
    "meaning": {
      "ja": "大学生",
      "zh_TW": "大學生",
      "zh_CN": "大学生",
      "en": "college student / university student",
      "ko": "대학생",
      "zh_HK": "大學生",
      "fr": "étudiant universitaire"
    },
    "example": {
      "ja": "A: <ruby>兄<rt>あに</rt></ruby>は<ruby>今<rt>いま</rt></ruby><ruby>大学生<rt>だいがくせい</rt></ruby>で、<ruby>一人暮<rt>ひとりぐ</rt></ruby>らしをしています。<br/>B: <ruby>大学<rt>だいがく</rt></ruby>でどんなことを<ruby>学<rt>まな</rt></ruby>んでいるんですか。",
      "zh_TW": "A: 哥哥現在是大學生，正在一個人住。<br/>B: 他在大學主修什麼呢？",
      "zh_CN": "A: 哥哥现在是大学生，一个人在外面住。<br/>B: 他在大学学什么专业呢？",
      "en": "A: My older brother is currently a college student living alone.<br/>B: What is he studying at university?",
      "ko": "A: 형은 지금 대학생이고 자취를 하고 있어요.<br/>B: 대학교에서 어떤 것을 공부하고 있나요?",
      "zh_HK": "A: 呀哥依家係大學生，自己一個人住。<br/>B: 佢喺大學讀緊咩科呀？",
      "fr": "A: Mon grand frère est étudiant et vit seul.<br/>B: Qu'étudie-t-il à l'université ?"
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688402_ry1bj3__請問你是佗一位？",
    "word": "どちら様ですか",
    "reading": "どちらさまですか",
    "meaning": {
      "ja": "どちら様ですか（失礼ですが、お名前を伺ってもよろしいですか）",
      "zh_TW": "請問您是哪位？",
      "zh_CN": "请问您是哪位？",
      "en": "May I ask who is calling/speaking?",
      "ko": "어느 분이신가요? / 누구십니까?",
      "zh_HK": "請問邊位呀？",
      "fr": "Puis-je savoir qui est à l'appareil ?"
    },
    "example": {
      "ja": "A: お<ruby>電話<rt>でんわ</rt></ruby>ありがとうございます、ハク<ruby>日本語<rt>にほんご</rt></ruby><ruby>教室<rt>きょうしつ</rt></ruby>です。<br/>B: <ruby>失礼<rt>しつれい</rt></ruby>ですが、どちら<ruby>様<rt>さま</rt></ruby>でしょうか。",
      "zh_TW": "A: 謝謝您的來電，這裡是哈克日語教室。<br/>B: 請問您是哪位呢？",
      "zh_CN": "A: 感谢您的来电，这里是哈克日语教室。<br/>B: 请问您是哪位呢？",
      "en": "A: Thank you for calling Haku Japanese Class.<br/>B: May I ask who is calling, please?",
      "ko": "A: 전화 감사합니다, 하쿠 일본어 교실입니다.<br/>B: 실례지만 어느 분이신가요?",
      "zh_HK": "A: 多謝你打嚟，呢度係哈克日語教室。<br/>B: 請問邊位呀？",
      "fr": "A: Merci d'avoir appelé le cours de japonais Haku.<br/>B: Puis-je vous demander à qui j'ai l'honneur ?"
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688408_d265ew__教室",
    "word": "教室",
    "reading": "きょうしつ",
    "meaning": {
      "ja": "教室",
      "zh_TW": "教室",
      "zh_CN": "教室",
      "en": "classroom",
      "ko": "교실",
      "zh_HK": "課室、教室",
      "fr": "salle de classe"
    },
    "example": {
      "ja": "A: <ruby>次<rt>つぎ</rt></ruby>の<ruby>授業<rt>じゅぎょう</rt></ruby>はどの<ruby>教室<rt>きょうしつ</rt></ruby>ですか。<br/>B: 3<ruby>階<rt>かい</rt></ruby>の201<ruby>教室<rt>きょうしつ</rt></ruby>ですよ。",
      "zh_TW": "A: 下一堂課在哪間教室呢？<br/>B: 在3樓的201教室喔。",
      "zh_CN": "A: 下一节课在哪个教室呢？<br/>B: 在3楼的201教室哦。",
      "en": "A: Which classroom is the next lesson in?<br/>B: It's in classroom 201 on the 3rd floor.",
      "ko": "A: 다음 수업은 어느 교실인가요?<br/>B: 3층 201호 교실이에요.",
      "zh_HK": "A: 下一堂喺邊間課室上呀？<br/>B: 喺3樓嘅201課室呀。",
      "fr": "A: Dans quelle salle a lieu le prochain cours ?<br/>B: C'est en salle 201 au 3e étage."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688415_he8qrr__辭典",
    "word": "辞書",
    "reading": "じしょ",
    "meaning": {
      "ja": "辞書",
      "zh_TW": "字典、辭典",
      "zh_CN": "词典、字典",
      "en": "dictionary",
      "ko": "사전",
      "zh_HK": "字典、辭典",
      "fr": "dictionnaire"
    },
    "example": {
      "ja": "A: わからない<ruby>言葉<rt>ことば</rt></ruby>があったらどうしますか。<br/>B: スマホの<ruby>辞書<rt>じしょ</rt></ruby>アプリで<ruby>調<rt>しら</rt></ruby>べています。",
      "zh_TW": "A: 遇到不懂的單字該怎麼辦？<br/>B: 我都用手機上的辭典App查。",
      "zh_CN": "A: 遇到不懂的词汇该怎么办？<br/>B: 我都用手机上的词典App查。",
      "en": "A: What do you do when there's a word you don't know?<br/>B: I look it up on a smartphone dictionary app.",
      "ko": "A: 모르는 단어가 나오면 어떻게 하나요?<br/>B: 스마트폰 사전 앱으로 찾아요.",
      "zh_HK": "A: 唔識嘅字你會點做呀？<br/>B: 我會用手機字典App查。",
      "fr": "A: Que fais-tu quand tu ne connais pas un mot ?<br/>B: Je le cherche sur une appli de dictionnaire."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688423_uigyv2__拊仔",
    "word": "消しゴム",
    "reading": "けしごむ",
    "meaning": {
      "ja": "消しゴム",
      "zh_TW": "橡皮擦",
      "zh_CN": "橡皮擦",
      "en": "eraser",
      "ko": "지우개",
      "zh_HK": "擦膠",
      "fr": "gomme"
    },
    "example": {
      "ja": "A: すみません、<ruby>消<rt>け</rt></ruby>しゴムを<ruby>忘<rt>わす</rt></ruby>れてしまいました。<br/>B: <ruby>私<rt>わたし</rt></ruby>のを<ruby>使<rt>つか</rt></ruby>ってもいいですよ。",
      "zh_TW": "A: 不好意思，我忘了帶橡皮擦。<br/>B: 可以借你用我的喔。",
      "zh_CN": "A: 不好意思，我忘了带橡皮擦。<br/>B: 可以借你用我的哦。",
      "en": "A: Excuse me, I forgot my eraser.<br/>B: You can borrow mine!",
      "ko": "A: 죄송해요, 지우개를 깜빡했어요.<br/>B: 제 것을 쓰셔도 돼요.",
      "zh_HK": "A: 唔好意思，我唔記得帶擦膠添。<br/>B: 你可以用我嗰嚿㗎。",
      "fr": "A: Excusez-moi, j'ai oublié ma gomme.<br/>B: Tu peux utiliser la mienne !"
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688436_hob5io__家己煮",
    "word": "自炊",
    "reading": "じすい",
    "meaning": {
      "ja": "自炊（自分で料理を作ること）",
      "zh_TW": "自己煮、自炊",
      "zh_CN": "自己做饭、自炊",
      "en": "cooking for oneself",
      "ko": "자취 요리 / 직접 요리하기",
      "zh_HK": "自己煮飯",
      "fr": "cuisiner soi-même"
    },
    "example": {
      "ja": "A: <ruby>普段<rt>ふだん</rt></ruby>は<ruby>自炊<rt>じすい</rt></ruby>をしていますか。<br/>B: はい、<ruby>健康<rt>けんこう</rt></ruby>と<ruby>節約<rt>せつやく</rt></ruby>のために<ruby>家<rt>いえ</rt></ruby>で<ruby>作<rt>つく</rt></ruby>っています。",
      "zh_TW": "A: 平常你會自己煮飯嗎？<br/>B: 會的，為了健康和省錢都在家自己煮。",
      "zh_CN": "A: 平常你会自己做饭吗？<br/>B: 会的，为了健康和省钱都在家做饭。",
      "en": "A: Do you usually cook for yourself?<br/>B: Yes, I cook at home for health and to save money.",
      "ko": "A: 평소에 직접 요리를 해 드시나요?<br/>B: 네, 건강과 절약을 위해 집에서 만들어 먹어요.",
      "zh_HK": "A: 平時你會唔會自己煮飯食㗎？<br/>B: 會呀，為咗健康同慳錢多數自己煮。",
      "fr": "A: Cuisines-tu toi-même d'habitude ?<br/>B: Oui, pour la santé et pour économiser."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688454_nx4xci__趁錢",
    "word": "稼ぐ",
    "reading": "かせぐ",
    "meaning": {
      "ja": "稼ぐ（お金を得る）",
      "zh_TW": "賺錢",
      "zh_CN": "赚钱",
      "en": "to earn (money)",
      "ko": "벌다 (돈을 벌다)",
      "zh_HK": "賺錢、搵錢",
      "fr": "gagner (de l'argent)"
    },
    "example": {
      "ja": "A: アルバイトでお<ruby>金<rt>かね</rt></ruby>を<ruby>稼<rt>かせ</rt></ruby>いで、<ruby>日本<rt>にほん</rt></ruby><ruby>旅行<rt>りょこう</rt></ruby>へ<ruby>行<rt>い</rt></ruby>きたいです。<br/>B: <ruby>素晴<rt>すば</rt></ruby>らしいですね！<ruby>応援<rt>おうえん</rt></ruby>しています。",
      "zh_TW": "A: 我想靠打工賺錢去日本旅行。<br/>B: 太棒了！我支持你。",
      "zh_CN": "A: 我想靠兼职打工赚钱去日本旅行。<br/>B: 太棒了！我支持你。",
      "en": "A: I want to earn money from a part-time job to travel to Japan.<br/>B: That's wonderful! I'm cheering for you.",
      "ko": "A: 아르바이트로 돈을 벌어서 일본 여행을 가고 싶어요.<br/>B: 멋지네요! 응원할게요.",
      "zh_HK": "A: 我想做兼職搵錢去日本旅行呀。<br/>B: 好正喎！撐你！",
      "fr": "A: Je veux gagner de l'argent avec un petit boulot pour voyager au Japon.<br/>B: C'est formidable ! Je t'encourage."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688468_79djqd__銀行",
    "word": "銀行",
    "reading": "ぎんこう",
    "meaning": {
      "ja": "銀行",
      "zh_TW": "銀行",
      "zh_CN": "银行",
      "en": "bank",
      "ko": "은행",
      "zh_HK": "銀行",
      "fr": "banque"
    },
    "example": {
      "ja": "A: これから<ruby>駅前<rt>えきまえ</rt></ruby>の<ruby>銀行<rt>ぎんこう</rt></ruby>へ<ruby>行<rt>い</rt></ruby>ってきます。<br/>B: ついでにお<ruby>金<rt>かね</rt></ruby>をおろしてきてもらえますか。",
      "zh_TW": "A: 我現在要去站前的銀行一趟。<br/>B: 能順便幫我領點錢嗎？",
      "zh_CN": "A: 我现在要去站前的银行一趟。<br/>B: 能顺便帮我取点钱吗？",
      "en": "A: I'm going to the bank in front of the station now.<br/>B: Could you withdraw some cash for me while you're there?",
      "ko": "A: 지금부터 역 앞 은행에 다녀올게요.<br/>B: 가는 김에 돈 좀 찾아다 줄 수 있어요?",
      "zh_HK": "A: 我依家去站前嗰間銀行一趟。<br/>B: 可唔可以順便幫我撳啲錢呀？",
      "fr": "A: Je vais à la banque devant la gare.<br/>B: Peux-tu me retirer un peu d'argent en passant ?"
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688474_g6755p__事務所",
    "word": "事務所",
    "reading": "じむしょ",
    "meaning": {
      "ja": "事務所（オフィス）",
      "zh_TW": "辦公室、事務所",
      "zh_CN": "办公室、事务所",
      "en": "office",
      "ko": "사무소 / 사무실",
      "zh_HK": "寫字樓、辦公室",
      "fr": "bureau / cabinet"
    },
    "example": {
      "ja": "A: <ruby>提出<rt>ていしゅつ</rt></ruby><ruby>書類<rt>しょるい</rt></ruby>はどちらへ<ruby>持<rt>も</rt></ruby>って<ruby>行<rt>い</rt></ruby>けばいいですか。<br/>B: 1<ruby>階<rt>かい</rt></ruby>の<ruby>事務所<rt>じむしょ</rt></ruby>へ<ruby>提出<rt>ていしゅつ</rt></ruby>してください。",
      "zh_TW": "A: 要繳交的文件該送到哪裡呢？<br/>B: 請交到1樓的辦公室。",
      "zh_CN": "A: 要提交的文件该交到哪里呢？<br/>B: 请交到1楼的办公室。",
      "en": "A: Where should I take the documents to submit?<br/>B: Please submit them to the office on the 1st floor.",
      "ko": "A: 제출 서류는 어디로 가져가면 되나요?<br/>B: 1층 사무실에 제출해 주세요.",
      "zh_HK": "A: 份文件要交去邊度呀？<br/>B: 請交去1樓辦公室。",
      "fr": "A: Où dois-je apporter les documents à déposer ?<br/>B: Déposez-les au bureau du rez-de-chaussée."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688480_rwo43z__桌仔",
    "word": "机",
    "reading": "つくえ",
    "meaning": {
      "ja": "机",
      "zh_TW": "桌子、書桌",
      "zh_CN": "桌子、书桌",
      "en": "desk",
      "ko": "책상",
      "zh_HK": "書枱、枱",
      "fr": "bureau (meuble)"
    },
    "example": {
      "ja": "A: テキストはどこに<ruby>置<rt>お</rt></ruby>きましたか。<br/>B: <ruby>机<rt>つくえ</rt></ruby>の<ruby>上<rt>うえ</rt></ruby>に<ruby>置<rt>お</rt></ruby>いてありますよ。",
      "zh_TW": "A: 課本放在哪裡了？<br/>B: 就放在桌上喔。",
      "zh_CN": "A: 课本放在哪里了？<br/>B: 就放在桌子上哦。",
      "en": "A: Where did you put the textbook?<br/>B: It's on top of the desk.",
      "ko": "A: 교재는 어디에 두었나요?<br/>B: 책상 위에 올려져 있어요.",
      "zh_HK": "A: 本書擺咗喺邊呀？<br/>B: 擺咗喺書枱上面呀。",
      "fr": "A: Où as-tu mis le manuel ?<br/>B: Il est posé sur le bureau."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688494_kh4lzt__會議室",
    "word": "会議室",
    "reading": "かいぎしつ",
    "meaning": {
      "ja": "会議室",
      "zh_TW": "會議室",
      "zh_CN": "会议室",
      "en": "meeting room / conference room",
      "ko": "회의실",
      "zh_HK": "會議室",
      "fr": "salle de réunion"
    },
    "example": {
      "ja": "A: <ruby>午後<rt>ごご</rt></ruby>のミーティングはどこで<ruby>行<rt>おこな</rt></ruby>いますか。<br/>B: 2<ruby>階<rt>かい</rt></ruby>の<ruby>会議室<rt>かいぎしつ</rt></ruby>Aに<ruby>集<rt>あつ</rt></ruby>まってください。",
      "zh_TW": "A: 下午的會議在哪裡開呢？<br/>B: 請大家到2樓的A會議室集合。",
      "zh_CN": "A: 下午的会议在哪里开呢？<br/>B: 请大家到2楼的A会议室集合。",
      "en": "A: Where will the afternoon meeting be held?<br/>B: Please gather in Conference Room A on the 2nd floor.",
      "ko": "A: 오후 미팅은 어디서 하나요?<br/>B: 2층 회의실 A로 모여 주세요.",
      "zh_HK": "A: 下晝個會喺邊度開呀？<br/>B: 請去2樓A會議室集合。",
      "fr": "A: Où se tiendra la réunion de l'après-midi ?<br/>B: Rendez-vous en salle de réunion A au 2e étage."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688516_ik2gk3__有飼",
    "word": "飼っています",
    "reading": "かっています",
    "meaning": {
      "ja": "飼っています（ペットを飼育している）",
      "zh_TW": "有養（寵物）",
      "zh_CN": "养着（宠物）",
      "en": "keeping / raising (a pet)",
      "ko": "기르고 있습니다 / 키우고 있습니다",
      "zh_HK": "養緊（寵物）",
      "fr": "élever / avoir (un animal de compagnie)"
    },
    "example": {
      "ja": "A: ペットは<ruby>何<rt>なに</rt></ruby>か<ruby>飼<rt>か</rt></ruby>っていますか。<br/>B: はい、かわいい<ruby>猫<rt>ねこ</rt></ruby>を2<ruby>匹<rt>ひき</rt></ruby><ruby>飼<rt>か</rt></ruby>っていますよ。",
      "zh_TW": "A: 你有養什麼寵物嗎？<br/>B: 有的，我養了兩隻可愛的貓咪喔。",
      "zh_CN": "A: 你有养什么宠物吗？<br/>B: 有的，我养了两只可爱的猫咪哦。",
      "en": "A: Do you have any pets?<br/>B: Yes, I have two cute cats.",
      "ko": "A: 반려동물 키우고 계신가요?<br/>B: 네, 귀여운 고양이 두 마리를 키우고 있어요.",
      "zh_HK": "A: 你有冇養寵物呀？<br/>B: 有呀，我養咗兩隻好得意嘅貓貓。",
      "fr": "A: Avez-vous des animaux de compagnie ?<br/>B: Oui, j'ai deux chats adorables."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688526_e0wuwh__感情好",
    "word": "仲が良い",
    "reading": "なかがいい",
    "meaning": {
      "ja": "仲が良い",
      "zh_TW": "感情好、關係融洽",
      "zh_CN": "关系好、感情好",
      "en": "on good terms / close with",
      "ko": "사이가 좋다",
      "zh_HK": "好老友、感情好",
      "fr": "bien s'entendre / être proches"
    },
    "example": {
      "ja": "A: あの2<ruby>人<rt>ふたり</rt></ruby>はいつも<ruby>一緒<rt>いっしょ</rt></ruby>ですね。<br/>B: ええ、<ruby>昔<rt>むかし</rt></ruby>からとても<ruby>仲<rt>なか</rt></ruby>が<ruby>良<rt>よ</rt></ruby>い<ruby>親友<rt>しんゆう</rt></ruby>なんです。",
      "zh_TW": "A: 那兩個人總是在一起呢。<br/>B: 是啊，他們從小就是感情非常好的摯友。",
      "zh_CN": "A: 那两个人总是在一起呢。<br/>B: 是啊，他们从小就是感情非常好的挚友。",
      "en": "A: Those two are always together, aren't they?<br/>B: Yes, they've been very close best friends for a long time.",
      "ko": "A: 저 두 사람은 언제나 함께 있네요.<br/>B: 네, 예전부터 사이가 아주 좋은 절친이에요.",
      "zh_HK": "A: 嗰兩條友成日黐埋一齊嘅。<br/>B: 係呀，佢哋由細到大都係好老友嘅知己嚟㗎。",
      "fr": "A: Ces deux-là sont toujours ensemble, n'est-ce pas ?<br/>B: Oui, ce sont de très bons amis de longue date."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688541_0y0x7v__無好",
    "word": "よくない",
    "reading": "よくない",
    "meaning": {
      "ja": "よくない（良くない）",
      "zh_TW": "不好、不太好",
      "zh_CN": "不好、不妥",
      "en": "not good",
      "ko": "좋지 않다",
      "zh_HK": "唔好",
      "fr": "pas bien / mauvais"
    },
    "example": {
      "ja": "A: <ruby>夜遅<rt>よるおそ</rt></ruby>くまでスマホを<ruby>見<rt>み</rt></ruby>るのはよくないですよ。<br/>B: そうですね、<ruby>今日<rt>きょう</rt></ruby>からは<ruby>早<rt>はや</rt></ruby>く<ruby>寝<rt>ね</rt></ruby>ます。",
      "zh_TW": "A: 看手機看到深夜對身體不好喔。<br/>B: 說得也是，今天起我會早點睡。",
      "zh_CN": "A: 玩手机玩到深夜对身体不好哦。<br/>B: 说的也是，今天起我会早点睡。",
      "en": "A: Looking at your smartphone late into the night is not good for you.<br/>B: You're right, I'll go to sleep early starting tonight.",
      "ko": "A: 밤늦게까지 스마트폰을 보는 건 좋지 않아요.<br/>B: 맞아요, 오늘부터는 일찍 잘게요.",
      "zh_HK": "A: 睇手機睇到咁夜對身體唔好㗎。<br/>B: 係呀，今晚開始我早啲瞓喇。",
      "fr": "A: Regarder son smartphone tard le soir n'est pas bon pour la santé.<br/>B: C'est vrai, je vais me coucher tôt dès ce soir."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688558_cwqljh__大人",
    "word": "大人",
    "reading": "おとな",
    "meaning": {
      "ja": "大人（成人）",
      "zh_TW": "大人、成人",
      "zh_CN": "大人、成年人",
      "en": "adult",
      "ko": "어른 / 성인",
      "zh_HK": "大人",
      "fr": "adulte"
    },
    "example": {
      "ja": "A: <ruby>日本<rt>にほん</rt></ruby>では<ruby>何歳<rt>なんさい</rt></ruby>から<ruby>大人<rt>おとな</rt></ruby>になりますか。<br/>B: <ruby>法律<rt>ほうりつ</rt></ruby><ruby>上<rt>じょう</rt></ruby>は18<ruby>歳<rt>さい</rt></ruby>から<ruby>成人<rt>せいじん</rt></ruby>ですよ。",
      "zh_TW": "A: 在日本幾歲算成年大人呢？<br/>B: 法律上滿18歲就是成人了喔。",
      "zh_CN": "A: 在日本几岁算成年大人呢？<br/>B: 法律上满18岁就是成人了哦。",
      "en": "A: At what age does someone become an adult in Japan?<br/>B: Legally, one becomes an adult at age 18.",
      "ko": "A: 일본에서는 몇 살부터 어른이 되나요?<br/>B: 법률상으로는 18세부터 성인이에요.",
      "zh_HK": "A: 喺日本幾多歲先算大人呀？<br/>B: 法律上18歲就係成年人喇。",
      "fr": "A: À quel âge devient-on adulte au Japon ?<br/>B: Légalement, la majorité est à 18 ans."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688572_8rnism__揀食",
    "word": "偏食",
    "reading": "へんしょく",
    "meaning": {
      "ja": "偏食（好き嫌いが多いこと）",
      "zh_TW": "挑食、偏食",
      "zh_CN": "挑食、偏食",
      "en": "picky eating / unbalanced diet",
      "ko": "편식",
      "zh_HK": "揀飲擇食、偏食",
      "fr": "alimentation déséquilibrée / faire le difficile"
    },
    "example": {
      "ja": "A: <ruby>子<rt>こ</rt></ruby>どもの<ruby>頃<rt>ころ</rt></ruby>は<ruby>野菜<rt>やさい</rt></ruby>が<ruby>嫌<rt>きら</rt></ruby>いで<ruby>偏食<rt>へんしょく</rt></ruby>でした。<br/>B: <ruby>今<rt>いま</rt></ruby>は<ruby>何<rt>なん</rt></ruby>でも<ruby>食<rt>た</rt></ruby>べられるようになりましたか。",
      "zh_TW": "A: 小時候我很討厭蔬菜，非常挑食。<br/>B: 現在什麼都吃得下了嗎？",
      "zh_CN": "A: 小时候我很讨厌蔬菜，非常挑食。<br/>B: 现在什么都能吃了吗？",
      "en": "A: When I was a child, I hated vegetables and was a picky eater.<br/>B: Can you eat everything now?",
      "ko": "A: 어릴 때는 채소를 싫어해서 편식을 했어요.<br/>B: 지금은 뭐든지 잘 먹게 되었나요?",
      "zh_HK": "A: 細個嗰陣我好憎食菜，好揀飲擇食。<br/>B: 依家係咪咩都食得喇？",
      "fr": "A: Enfant, je détestais les légumes et je faisais le difficile.<br/>B: Peux-tu tout manger maintenant ?"
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688584_skej7u__茄仔",
    "word": "ナス",
    "reading": "なす",
    "meaning": {
      "ja": "ナス（茄子）",
      "zh_TW": "茄子",
      "zh_CN": "茄子",
      "en": "eggplant / aubergine",
      "ko": "가지",
      "zh_HK": "矮瓜、茄子",
      "fr": "aubergine"
    },
    "example": {
      "ja": "A: <ruby>夏野菜<rt>なつやさい</rt></ruby>の<ruby>中<rt>なか</rt></ruby>ではナスが<ruby>一番<rt>いちばん</rt></ruby><ruby>好<rt>す</rt></ruby>きです。<br/>B: <ruby>焼<rt>や</rt></ruby>きナスや<ruby>天<rt>てん</rt></ruby>ぷらにすると<ruby>美味<rt>おい</rt></ruby>しいですね。",
      "zh_TW": "A: 夏天蔬菜當中我最喜歡茄子。<br/>B: 做成烤茄子或天婦羅非常美味呢。",
      "zh_CN": "A: 夏季蔬菜当中我最喜欢茄子。<br/>B: 做成烤茄子或天妇罗非常美味呢。",
      "en": "A: Among summer vegetables, I like eggplant the best.<br/>B: It's delicious grilled or made into tempura.",
      "ko": "A: 여름 채소 중에서는 가지를 제일 좋아해요.<br/>B: 가지구이나 튀김으로 먹으면 정말 맛있죠.",
      "zh_HK": "A: 咁多夏天蔬菜之中我最鍾意食矮瓜。<br/>B: 整燒茄子或者天婦羅都好好食㗎。",
      "fr": "A: Parmi les légumes d'été, c'est l'aubergine que je préfère.<br/>B: C'est délicieux grillé ou en tempura."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688591_goll5a__青椒",
    "word": "ピーマン",
    "reading": "ぴーまん",
    "meaning": {
      "ja": "ピーマン",
      "zh_TW": "青椒",
      "zh_CN": "青椒",
      "en": "green bell pepper",
      "ko": "피망",
      "zh_HK": "青椒",
      "fr": "poivron vert"
    },
    "example": {
      "ja": "A: <ruby>今晩<rt>こんばん</rt></ruby>はピーマンと<ruby>牛肉<rt>ぎゅうにく</rt></ruby>の<ruby>炒<rt>いた</rt></ruby>め<ruby>物<rt>もの</rt></ruby>を<ruby>作<rt>つく</rt></ruby>ります。<br/>B: ピーマンがシャキシャキして<ruby>美味<rt>おい</rt></ruby>しそうですね！",
      "zh_TW": "A: 今晚要做青椒炒牛肉。<br/>B: 青椒脆脆的一定很下飯美味！",
      "zh_CN": "A: 今晚要做青椒炒牛肉。<br/>B: 青椒脆脆的一定很下饭美味！",
      "en": "A: Tonight I'm making stir-fried beef with bell peppers.<br/>B: The crisp peppers sound delicious!",
      "ko": "A: 오늘 저녁엔 피망 소고기 볶음을 만들 거예요.<br/>B: 피망이 아삭아삭해서 맛있겠네요!",
      "zh_HK": "A: 今晚我會炒青椒牛肉。<br/>B: 青椒爽爽脆脆咁一定好好食！",
      "fr": "A: Ce soir, je prépare du bœuf sauté aux poivrons verts.<br/>B: Les poivrons bien croquants, ça a l'air délicieux !"
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688597_v9gkjw__紅菜頭",
    "word": "にんじん",
    "reading": "にんじん",
    "meaning": {
      "ja": "にんじん（人参）",
      "zh_TW": "紅蘿蔔、胡蘿蔔",
      "zh_CN": "胡萝卜",
      "en": "carrot",
      "ko": "당근",
      "zh_HK": "紅蘿蔔",
      "fr": "carotte"
    },
    "example": {
      "ja": "A: カレーにはにんじんをたっぷり<ruby>入<rt>い</rt></ruby>れます。<br/>B: <ruby>甘<rt>あま</rt></ruby>みが<ruby>出<rt>で</rt></ruby>てとても<ruby>美味<rt>おい</rt></ruby>しくなりますね。",
      "zh_TW": "A: 煮咖哩時我會放很多紅蘿蔔。<br/>B: 會散發自然的甜味，變得非常好吃呢。",
      "zh_CN": "A: 煮咖喱时我会放很多胡萝卜。<br/>B: 会散发自然的甜味，变得非常好吃呢。",
      "en": "A: I put lots of carrots in curry.<br/>B: It brings out the sweetness and makes it very delicious.",
      "ko": "A: 카레에는 당근을 듬뿍 넣어요.<br/>B: 단맛이 우러나서 아주 맛있어지죠.",
      "zh_HK": "A: 煮咖喱我會落好多紅蘿蔔。<br/>B: 出晒甜味咁好正㗎。",
      "fr": "A: Je mets beaucoup de carottes dans le curry.<br/>B: Cela apporte de la douceur et c'est délicieux."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688604_h9kaib__口感",
    "word": "食感",
    "reading": "しょっかん",
    "meaning": {
      "ja": "食感（食べたときの口当たりの感じ）",
      "zh_TW": "口感",
      "zh_CN": "口感",
      "en": "food texture / mouthfeel",
      "ko": "식감",
      "zh_HK": "口感",
      "fr": "texture en bouche"
    },
    "example": {
      "ja": "A: このお<ruby>餅<rt>もち</rt></ruby>はモチモチした<ruby>食感<rt>しょっかん</rt></ruby>が<ruby>最高<rt>さいこう</rt></ruby>ですね。<br/>B: ええ、<ruby>食<rt>た</rt></ruby>べごたえがあってとても<ruby>美味<rt>おい</rt></ruby>しいです。",
      "zh_TW": "A: 這款麻糬Q彈的口感真是絕品。<br/>B: 是啊，很有嚼勁非常好吃。",
      "zh_CN": "A: 这款麻薯Q弹的口感真是绝品。<br/>B: 是啊，很有嚼劲非常好吃。",
      "en": "A: This mochi has the best chewy texture.<br/>B: Yes, it's very satisfying and delicious.",
      "ko": "A: 이 떡은 쫄깃쫄깃한 식감이 최고네요.<br/>B: 네, 씹는 맛이 있어서 아주 맛있어요.",
      "zh_HK": "A: 呢舊麻糬煙煙韌韌嘅口感真係正。<br/>B: 係呀，好有咬口好好食。",
      "fr": "A: Ce mochi a une texture moelleuse formidable.<br/>B: Oui, c'est très consistant et savoureux."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_1791710688612_euyhaw__日式蒸卵",
    "word": "茶碗蒸し",
    "reading": "ちゃわんむし",
    "meaning": {
      "ja": "茶碗蒸し",
      "zh_TW": "日式茶碗蒸",
      "zh_CN": "日式茶碗蒸",
      "en": "chawanmushi (savory steamed egg custard)",
      "ko": "차완무시 (일본식 달걀찜)",
      "zh_HK": "日式茶碗蒸、日式燉蛋",
      "fr": "chawanmushi (flan aux œufs salé à la japonaise)"
    },
    "example": {
      "ja": "A: <ruby>和食<rt>わしょく</rt></ruby>の<ruby>茶碗蒸<rt>ちゃわんむ</rt></ruby>しを<ruby>食<rt>た</rt></ruby>べたことがありますか。<br/>B: はい、<ruby>出汁<rt>だし</rt></ruby>の<ruby>味<rt>あじ</rt></ruby>がして、なめらかで<ruby>大好<rt>だいす</rt></ruby>きです。",
      "zh_TW": "A: 你吃過日式料理的茶碗蒸嗎？<br/>B: 吃過，高湯的味道很濃郁，口感滑嫩，我很喜歡。",
      "zh_CN": "A: 你吃过日料里的茶碗蒸吗？<br/>B: 吃过，高汤味很浓，口感滑嫩，我很喜欢。",
      "en": "A: Have you ever eaten Japanese chawanmushi?<br/>B: Yes, it has a rich dashi flavor, is so smooth, and I love it.",
      "ko": "A: 일본 요리인 차완무시를 드셔 본 적이 있나요?<br/>B: 네, 육수 맛이 나고 부드러워서 정말 좋아해요.",
      "zh_HK": "A: 你食過日本料理嘅茶碗蒸未呀？<br/>B: 食過呀，好香高湯味又滑，我好鍾意。",
      "fr": "A: As-tu déjà goûté au chawanmushi japonais ?<br/>B: Oui, c'est doux, riche en bouillon dashi et j'adore ça."
    },
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_eliie_kyuushoku",
    "word": "給食",
    "reading": "きゅうしょく",
    "meaning": {
      "ja": "給食",
      "zh_TW": "學校營養午餐、學校供餐",
      "zh_CN": "学校营养午餐、学校配餐",
      "en": "school lunch, provided meal",
      "ko": "급식",
      "zh_HK": "學校午餐、學校供餐",
      "fr": "repas scolaire, cantine"
    },
    "example": {
      "ja": "<ruby>小学校<rt>しょうがっこう</rt></ruby>の<ruby>頃<rt>ころ</rt></ruby>、<ruby>給食<rt>きゅうしょく</rt></ruby>の<ruby>時間<rt>じかん</rt></ruby>がいちばん<ruby>楽<rt>たの</rt></ruby>しみだった。",
      "zh_TW": "小學時，營養午餐時間是我最期待的時光。",
      "zh_CN": "小学时，吃营养午餐的时间是我最期待的时光。",
      "en": "When I was in elementary school, school lunch time was what I looked forward to the most.",
      "ko": "초등학교 시절, 급식 시간이 가장 기다려졌다.",
      "zh_HK": "小學嗰陣，食午餐嘅時間係我最期待嘅時光。",
      "fr": "À l'école primaire, le moment de la cantine était ce que j'attendais avec le plus d'impatience."
    },
    "related": "きゅうしょく（授業の重要表現）",
    "studentId": "0010",
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_eliie_kangoshi",
    "word": "看護師",
    "reading": "かんごし",
    "meaning": {
      "ja": "看護師",
      "zh_TW": "護理師",
      "zh_CN": "护士、护理师",
      "en": "nurse",
      "ko": "간호사",
      "zh_HK": "護士",
      "fr": "infirmier, infirmière"
    },
    "example": {
      "ja": "<ruby>彼女<rt>かのじょ</rt></ruby>は<ruby>大<rt>おお</rt></ruby>きな<ruby>総合病院<rt>そうごうびょういん</rt></ruby>で<ruby>看護師<rt>かんごし</rt></ruby>として<ruby>働<rt>はたら</rt></ruby>いている。",
      "zh_TW": "她在一家大型綜合醫院擔任護理師。",
      "zh_CN": "她在一家大型综合医院担任护士。",
      "en": "She works as a nurse at a large general hospital.",
      "ko": "그녀는 큰 종합병원에서 간호사로 일하고 있다.",
      "zh_HK": "佢喺一間大型綜合醫院做護士。",
      "fr": "Elle travaille comme infirmière dans un grand hôpital général."
    },
    "related": "かんごし（授業の重要表現）",
    "studentId": "0010",
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_eliie_nuigurumi",
    "word": "ぬいぐるみ",
    "reading": "ぬいぐるみ",
    "meaning": {
      "ja": "ぬいぐるみ",
      "zh_TW": "絨毛玩偶、布偶",
      "zh_CN": "毛绒玩偶、布偶",
      "en": "stuffed animal, plush toy",
      "ko": "봉제 인형",
      "zh_HK": "毛公仔、布公仔",
      "fr": "peluche, doudou"
    },
    "example": {
      "ja": "<ruby>子供<rt>こども</rt></ruby>の<ruby>誕生日<rt>たんじょうび</rt></ruby>に、<ruby>大<rt>おお</rt></ruby>きなクマのぬいぐるみをプレゼントした。",
      "zh_TW": "在孩子的生日時，送了一隻大熊絨毛玩偶當禮物。",
      "zh_CN": "在孩子生日时，送了一只大熊毛绒玩偶当礼物。",
      "en": "For my child's birthday, I gave them a big teddy bear plush toy as a present.",
      "ko": "아이 생일에 커다란 곰 인형을 선물했다.",
      "zh_HK": "喺仔女嘅生日嗰陣，送咗隻大熊毛公仔做禮物。",
      "fr": "Pour l'anniversaire de mon enfant, j'ai offert une grande peluche d'ours en cadeau."
    },
    "related": "ぬいぐるみ（授業の重要表現）",
    "studentId": "0010",
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_eliie_ryourinin",
    "word": "料理人",
    "reading": "りょうりにん",
    "meaning": {
      "ja": "料理人",
      "zh_TW": "廚師、料理人",
      "zh_CN": "厨师、料理人",
      "en": "chef, cook",
      "ko": "요리사",
      "zh_HK": "廚師、料理人",
      "fr": "cuisinier, chef"
    },
    "example": {
      "ja": "<ruby>彼<rt>かれ</rt></ruby>はフランスで<ruby>修行<rt>しゅぎょう</rt></ruby>を<ruby>積<rt>つ</rt></ruby>んだ<ruby>一流<rt>いちりゅう</rt></ruby>の<ruby>料理人<rt>りょうりにん</rt></ruby>だ。",
      "zh_TW": "他是在法國經歷嚴格磨練的一流廚師。",
      "zh_CN": "他是在法国经历严格磨炼的一流厨师。",
      "en": "He is a top-notch chef who trained in France.",
      "ko": "그는 프랑스에서 수련을 쌓은 일류 요리사이다.",
      "zh_HK": "佢係喺法國磨練過嘅一流廚師。",
      "fr": "C'est un cuisinier de premier ordre qui a fait son apprentissage en France."
    },
    "related": "りょうりにん（授業の重要表現）",
    "studentId": "0010",
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_eliie_anaba",
    "word": "穴場",
    "reading": "あなば",
    "meaning": {
      "ja": "穴場",
      "zh_TW": "私房景點、私房好去處、秘境",
      "zh_CN": "小众好去处、秘境",
      "en": "hidden gem, little-known good spot",
      "ko": "숨은 명소",
      "zh_HK": "私房好去處、秘境",
      "fr": "bon plan secret, lieu méconnu"
    },
    "example": {
      "ja": "ここは<ruby>観光客<rt>かんこうきゃく</rt></ruby>がほとんど<ruby>来<rt>こ</rt></ruby>ない、<ruby>地元<rt>じもと</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>だけが<ruby>知<rt>し</rt></ruby>る<ruby>穴場<rt>あなば</rt></ruby>のカフェだ。",
      "zh_TW": "這裡幾乎沒有觀光客來，是只有當地人才知道的私房咖啡廳。",
      "zh_CN": "这里几乎没有游客来，是只有当地人才知道的宝藏咖啡馆。",
      "en": "This is a hidden gem cafe where hardly any tourists come and only locals know about it.",
      "ko": "이곳은 관광객이 거의 오지 않는, 현지인들만 아는 숨은 카페이다.",
      "zh_HK": "呢度差唔多無遊客嚟，係得當地人先知嘅私房咖啡店。",
      "fr": "C'est un café secret où viennent très peu de touristes et que seuls les locaux connaissent."
    },
    "related": "あなば（授業の重要表現）",
    "studentId": "0010",
    "category": "授業で習った言葉",
    "isCustom": true
  },
  {
    "id": "card_eliie_okashizukuri",
    "word": "お菓子作り",
    "reading": "おかしづくり",
    "meaning": {
      "ja": "お菓子作り",
      "zh_TW": "做點心、做甜點、烘焙",
      "zh_CN": "做点心、做甜品、烘焙",
      "en": "making sweets, baking",
      "ko": "과자 만들기, 제과",
      "zh_HK": "整甜品、整糕點、烘焙",
      "fr": "pâtisserie, confection de confiseries"
    },
    "example": {
      "ja": "<ruby>彼女<rt>かのじょ</rt></ruby>の<ruby>趣味<rt>しゅみ</rt></ruby>はお<ruby>菓子作<rt>かしづく</rt></ruby>りで、<ruby>週末<rt>しゅうまつ</rt></ruby>によくクッキーを<ruby>焼<rt>や</rt></ruby>いている。",
      "zh_TW": "她的興趣是做甜點，週末經常烤餅乾。",
      "zh_CN": "她的爱好是做甜点，周末经常烤饼干。",
      "en": "Her hobby is baking sweets, and she often bakes cookies on weekends.",
      "ko": "그녀의 취미는 과자 만들기라 주말마다 쿠키를 굽곤 한다.",
      "zh_HK": "佢嘅興趣係整甜品，週末成日焗曲奇。",
      "fr": "Son passe-temps est la pâtisserie, et elle prépare souvent des biscuits le week-end."
    },
    "related": "おかしづくり（授業の重要表現）",
    "studentId": "0010",
    "category": "授業で習った言葉",
    "isCustom": true
  }
];

  const ARUN_NEW_CARD_IDS = ["card_0023_shitami", "card_0023_suugakusha", "card_0023_houritsu", "card_0023_irairasuru", "card_0023_koukai", "card_0023_hikoukai", "card_0023_okodukai", "card_0023_koukai_regret", "card_0023_kuchipaku", "card_0023_nokawarini", "card_0023_manten", "card_0023_tensai", "card_0023_souko", "card_0023_otoshita", "card_0023_burikko", "card_0023_damasareru", "card_0023_karimenkyo", "card_0023_shuukan", "card_0023_kitanai", "card_0023_chirakatteiru", "card_0023_shitsugyouritsu"];
  const ARUN_CLASS_WORD_IDS = ["class_word_1603", "class_word_1181", "class_word_0387", "class_word_1604", "class_word_1605", "class_word_1606", "class_word_1607", "class_word_0112", "class_word_1608", "class_word_1609", "class_word_1610", "class_word_1611", "class_word_1612", "class_word_1613", "class_word_1614", "class_word_1615", "class_word_1616", "class_word_1617", "class_word_1598", "class_word_1618", "class_word_1619", "class_word_1281", "class_word_1620", "class_word_1621", "class_word_1622", "class_word_1623", "class_word_1624", "class_word_1432", "class_word_1335", "class_word_1625", "class_word_1626", "class_word_1627", "class_word_1628", "class_word_1629", "class_word_1630", "class_word_1631", "class_word_1632", "class_word_1633", "class_word_1369", "class_word_1634", "class_word_1635", "class_word_1636", "class_word_1637", "class_word_1638", "class_word_0003", "class_word_1639", "class_word_1640", "class_word_1641", "class_word_0336", "class_word_1642", "class_word_0155", "class_word_1643", "class_word_1644", "class_word_1645", "class_word_1646", "class_word_1647", "class_word_1648", "class_word_1649", "class_word_1650", "class_word_1651", "class_word_1652", "class_word_1653", "class_word_1654", "class_word_1131", "class_word_1655", "class_word_0291", "class_word_1252", "class_word_1656", "class_word_1657", "class_word_1459", "class_word_1658", "class_word_1659", "class_word_0476", "class_word_1660", "class_word_1661", "class_word_1329", "class_word_1662", "class_word_1663", "class_word_1664", "class_word_1665", "class_word_0526", "class_word_1585", "class_word_1666", "class_word_1667", "class_word_1668", "class_word_1669", "class_word_1345", "class_word_1066", "class_word_0172", "class_word_1670", "class_word_1671", "class_word_1186", "class_word_1672", "class_word_0417", "class_word_1673", "class_word_1674", "class_word_1675", "class_word_1676", "class_word_1677", "class_word_0474", "class_word_1678", "class_word_1679", "class_word_0912", "class_word_1680", "class_word_1681", "class_word_1682", "class_word_1683", "class_word_1684", "class_word_1685", "class_word_1686", "class_word_1687", "class_word_1688", "class_word_1689", "class_word_1690", "class_word_1691", "class_word_1692", "class_word_0227", "class_word_1693", "class_word_1694", "class_word_1439", "class_word_1695", "class_word_1696", "class_word_1697", "class_word_1698", "class_word_1699", "class_word_1700", "class_word_0401", "class_word_1701", "class_word_0114", "class_word_1702", "class_word_1703", "class_word_0462", "class_word_0403", "class_word_1704", "class_word_1705", "class_word_1706", "class_word_1707", "class_word_1708", "class_word_1709", "class_word_1412", "class_word_1710", "class_word_1711", "class_word_0266", "class_word_1055", "class_word_0555", "class_word_0029", "class_word_1464", "class_word_1712", "class_word_0012", "class_word_1115", "class_word_0376", "class_word_1713", "class_word_1714", "class_word_1715", "class_word_1716", "class_word_1717", "class_word_1718", "class_word_1719", "class_word_1720", "class_word_1721", "class_word_1434", "class_word_0557", "class_word_1722", "class_word_1723", "class_word_1724", "class_word_1725", "class_word_1726", "class_word_1497", "class_word_1498", "class_word_1727", "class_word_1728", "class_word_1729", "class_word_1730", "class_word_1513", "class_word_1731", "class_word_1732", "class_word_1733", "class_word_1734", "class_word_1349", "class_word_0081", "class_word_1735", "class_word_1736", "class_word_1737", "class_word_1241", "class_word_1738", "class_word_0702", "class_word_1739", "class_word_1740", "class_word_1741", "class_word_1742", "class_word_1743", "class_word_1744", "class_word_1745", "class_word_1428", "class_word_1430", "class_word_1746", "class_word_1747", "class_word_1748", "class_word_1749", "class_word_1750", "class_word_1751", "class_word_0247", "class_word_1468", "class_word_1752", "class_word_1753", "class_word_0929", "class_word_0014", "class_word_1754", "class_word_0303", "class_word_1755", "class_word_1756", "class_word_0636", "class_word_1757", "class_word_1758", "class_word_0672", "class_word_1759", "class_word_1760", "class_word_1761", "class_word_1762", "class_word_1763", "class_word_1764", "class_word_1765", "class_word_1766", "class_word_1767", "class_word_1768", "class_word_1769", "class_word_1770", "class_word_1771", "class_word_1772", "class_word_1773", "class_word_1774", "class_word_1337", "class_word_1775", "class_word_1776", "class_word_1777", "class_word_1778", "class_word_1779", "class_word_1780", "class_word_1781", "class_word_1782", "class_word_1783", "class_word_1784", "class_word_1785", "class_word_1786", "class_word_0385", "class_word_1787", "class_word_1788", "class_word_1105", "class_word_1789", "class_word_1790", "class_word_1791", "class_word_0845", "class_word_1792", "class_word_1793", "class_word_1794", "class_word_1795", "class_word_1796", "class_word_1797", "class_word_1798", "class_word_1572", "class_word_1799", "class_word_1800", "class_word_1144", "class_word_1801", "class_word_1802", "class_word_1803", "class_word_1804", "class_word_1805", "class_word_1806", "class_word_1807", "class_word_1489", "class_word_1808", "class_word_1809", "class_word_1810", "class_word_1811", "class_word_1812", "class_word_1813", "class_word_0217", "class_word_1814", "class_word_1815", "class_word_1816", "class_word_1817", "class_word_0055", "class_word_1069", "class_word_1818", "class_word_1819", "class_word_1820", "class_word_1821", "class_word_1209", "class_word_1822", "class_word_1823", "class_word_0170", "class_word_1824", "class_word_1825", "class_word_1826", "class_word_1827", "class_word_1828", "class_word_1829", "class_word_1830", "class_word_1831", "class_word_1832", "class_word_1833", "class_word_1834", "class_word_1835", "class_word_1836", "class_word_1837", "class_word_1838", "class_word_1839", "class_word_1840", "class_word_1841", "class_word_1842", "class_word_1843", "class_word_0116", "class_word_1844", "class_word_1845", "class_word_1846", "class_word_1847", "class_word_1848", "class_word_1849", "class_word_1850", "class_word_1851", "class_word_1852", "class_word_1853", "class_word_1854", "class_word_1855", "class_word_1856", "class_word_0591", "class_word_1857", "class_word_0886", "class_word_1858", "class_word_1859", "class_word_1860", "class_word_1861", "class_word_1862", "class_word_1202", "class_word_0425", "class_word_1863", "class_word_1327", "class_word_1864", "class_word_1865", "class_word_1866", "class_word_1867", "class_word_1868", "class_word_1869", "class_word_1870", "class_word_1871", "class_word_1872", "class_word_0335", "class_word_1873", "class_word_1874", "class_word_0841", "class_word_1875", "class_word_1876", "class_word_1877", "class_word_1878", "class_word_1879", "class_word_1880", "class_word_1881", "class_word_1882", "class_word_1883", "class_word_1884", "class_word_1885", "class_word_1886", "class_word_1887", "class_word_1888", "class_word_1889", "class_word_1426", "class_word_1890", "class_word_1891", "class_word_1892", "class_word_1893", "class_word_1894", "class_word_1895", "class_word_1896", "class_word_1897", "class_word_1898", "class_word_1899", "class_word_1900", "class_word_1901", "class_word_1902", "class_word_1903", "class_word_1904", "class_word_1905", "class_word_1906", "class_word_1907", "class_word_1908", "class_word_1909", "class_word_1910", "class_word_1911", "class_word_1912", "class_word_1913", "class_word_0693", "class_word_1914", "class_word_1915", "class_word_1916", "class_word_0883", "class_word_1917", "class_word_1918", "class_word_1919", "class_word_1920", "class_word_1921", "class_word_1922", "class_word_1923", "class_word_1924", "class_word_1925", "class_word_1926", "class_word_1927", "class_word_1928", "class_word_1180", "class_word_1929", "class_word_1930", "class_word_1931", "class_word_1932", "class_word_1933", "class_word_1934", "class_word_1935", "class_word_1936", "class_word_1937", "class_word_0769", "class_word_1938", "class_word_1939", "class_word_1503", "class_word_1940", "class_word_1941", "class_word_1942", "class_word_1943", "class_word_1944", "class_word_0289", "class_word_1945", "class_word_1946", "class_word_1947", "class_word_1948", "class_word_1949", "class_word_1950", "class_word_1951", "class_word_1952", "class_word_1521", "class_word_1953", "class_word_1954", "class_word_1955", "class_word_1956", "class_word_1957", "class_word_1958", "class_word_1959", "class_word_1960", "class_word_1961", "class_word_1962", "class_word_1963", "class_word_1964", "class_word_1965", "class_word_1966", "class_word_1967", "class_word_1968", "class_word_1969", "class_word_1970", "class_word_1971", "class_word_1972", "class_word_1973", "class_word_1974", "class_word_1975", "class_word_1976", "class_word_1977", "class_word_1978", "class_word_1979", "class_word_1980", "class_word_1981", "class_word_1982", "class_word_0429", "class_word_1983", "class_word_0898", "class_word_1984", "class_word_1985", "class_word_1986", "class_word_1987", "class_word_1988", "class_word_1989", "class_word_0465", "class_word_0459", "class_word_1990", "class_word_1991", "class_word_1992", "class_word_1993", "class_word_1994", "class_word_1995", "class_word_0471", "class_word_1996", "class_word_0242", "class_word_0729", "class_word_1997", "class_word_1998", "class_word_1130", "class_word_0621", "class_word_1999", "class_word_2000", "class_word_2001", "class_word_2002", "class_word_2003", "class_word_2004", "class_word_2005", "class_word_2006", "class_word_2007", "class_word_2008", "class_word_2009", "class_word_2010", "class_word_2011", "class_word_2012", "class_word_2013", "class_word_2014", "class_word_2015", "class_word_2016", "class_word_2017", "class_word_2018", "class_word_2019", "class_word_1482", "class_word_0797", "class_word_2020", "class_word_2021", "class_word_2022", "class_word_2023", "class_word_2024", "class_word_2025", "class_word_2026", "class_word_2027"];
  if (typeof window !== "undefined") window.CLASS_ARUN_IDS = window.CLASS_ARUN_IDS || ARUN_CLASS_WORD_IDS;

  const ARUN_CURATED_CARDS = [
  {
    "id": "card_0023_shitami",
    "word": "下見",
    "reading": "したみ",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "下見",
      "en": "preview, preliminary inspection, viewing (property)",
      "zh_TW": "預先查看、勘查、看房",
      "ko": "사전 답사, 미리 보기"
    },
    "example": {
      "ja": "<ruby>結婚式<rt>けっこんしき</rt></ruby>の<ruby>会場<rt>かいじょう</rt></ruby>を<ruby>下見<rt>したみ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きました。",
      "en": "I went to preview the wedding venue.",
      "zh_TW": "去預先查看了婚禮會場。",
      "ko": "결혼식장을 사전 답사하러 갔습니다."
    },
    "related": "したみ（授業の重要表現）"
  },
  {
    "id": "card_0023_suugakusha",
    "word": "数学者",
    "reading": "すうがくしゃ",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "数学者",
      "en": "mathematician",
      "zh_TW": "數學家",
      "ko": "수학자"
    },
    "example": {
      "ja": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>世界的<rt>せかいてき</rt></ruby>に<ruby>有名<rt>ゆうめい</rt></ruby>な<ruby>数学者<rt>すうがくしゃ</rt></ruby>として<ruby>知<rt>し</rt></ruby>られています。",
      "en": "He is known as a world-famous mathematician.",
      "zh_TW": "他作為世界聞名的數學家而廣為人知。",
      "ko": "그는 세계적으로 유명한 수학자로 알려져 있습니다."
    },
    "related": "すうがくしゃ（授業の重要表現）"
  },
  {
    "id": "card_0023_houritsu",
    "word": "法律",
    "reading": "ほうりつ",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "法律",
      "en": "law, legislation",
      "zh_TW": "法律",
      "ko": "법률"
    },
    "example": {
      "ja": "<ruby>国民<rt>こくみん</rt></ruby>は<ruby>法律<rt>ほうりつ</rt></ruby>を<ruby>守<rt>まも</rt></ruby>る<ruby>義務<rt>ぎむ</rt></ruby>があります。",
      "en": "Citizens have an obligation to abide by the law.",
      "zh_TW": "國民有遵守法律的義務。",
      "ko": "국민은 법률을 준수할 의무가 있습니다."
    },
    "related": "ほうりつ（授業の重要表現）"
  },
  {
    "id": "card_0023_irairasuru",
    "word": "イライラする",
    "reading": "いらいらする",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "イライラする",
      "en": "to feel irritated, to be frustrated, to lose patience",
      "zh_TW": "焦躁不安、惱火、心煩",
      "ko": "안달하다, 짜증나다"
    },
    "example": {
      "ja": "<ruby>電車<rt>でんしゃ</rt></ruby>が<ruby>遅<rt>おく</rt></ruby>れていて、だんだんイライラしてきました。",
      "en": "The train was delayed, and I gradually started to get irritated.",
      "zh_TW": "電車延誤了，讓人漸漸感到焦躁惱火。",
      "ko": "전철이 늦어져서 점점 짜증이 나기 시작했습니다."
    },
    "related": "いらいらする（授業の重要表現）"
  },
  {
    "id": "card_0023_koukai",
    "word": "公開",
    "reading": "こうかい",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "公開",
      "en": "opening to the public, public release, disclosure",
      "zh_TW": "公開、上映、對外開放",
      "ko": "공개"
    },
    "example": {
      "ja": "<ruby>話題<rt>わだい</rt></ruby>の<ruby>新作映画<rt>しんさくえいが</rt></ruby>が<ruby>来週<rt>らいしゅう</rt></ruby>の<ruby>金曜日<rt>きんようび</rt></ruby>に<ruby>公開<rt>こうかい</rt></ruby>されます。",
      "en": "The much-talked-about new movie will be released in theaters next Friday.",
      "zh_TW": "備受熱議的新電影將於下週五上映。",
      "ko": "화제의 신작 영화가 다음 주 금요일에 개봉(공개)됩니다."
    },
    "related": "こうかい（授業の重要表現）"
  },
  {
    "id": "card_0023_hikoukai",
    "word": "非公開",
    "reading": "ひこうかい",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "非公開",
      "en": "private, closed to the public, undisclosed",
      "zh_TW": "不公開、非公開、私人",
      "ko": "비공개"
    },
    "example": {
      "ja": "プライバシーを<ruby>守<rt>まも</rt></ruby>るために、SNSのアカウントを<ruby>非公開<rt>ひこうかい</rt></ruby>にしています。",
      "en": "To protect my privacy, I keep my social media account set to private.",
      "zh_TW": "為了保護隱私，我把SNS帳號設為不公開。",
      "ko": "사생활을 보호하기 위해 SNS 계정을 비공개로 해 두고 있습니다."
    },
    "related": "ひこうかい（授業の重要表現）"
  },
  {
    "id": "card_0023_okodukai",
    "word": "お小遣い",
    "reading": "おこづかい",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "お小遣い",
      "en": "pocket money, allowance, spending money",
      "zh_TW": "零用錢",
      "ko": "용돈"
    },
    "example": {
      "ja": "<ruby>毎月<rt>まいつき</rt></ruby>1<ruby>日<rt>ついたち</rt></ruby>に<ruby>親<rt>おや</rt></ruby>からお<ruby>小遣<rt>こづか</rt></ruby>いをもらいます。",
      "en": "I receive an allowance from my parents on the 1st of every month.",
      "zh_TW": "每個月1號我會從父母那裡拿零用錢。",
      "ko": "매월 1일에 부모님께 용돈을 받습니다."
    },
    "related": "おこづかい（授業の重要表現）"
  },
  {
    "id": "card_0023_koukai_regret",
    "word": "後悔",
    "reading": "こうかい",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "後悔",
      "en": "regret, remorse",
      "zh_TW": "後悔",
      "ko": "후회"
    },
    "example": {
      "ja": "<ruby>若<rt>わか</rt></ruby>い<ruby>時<rt>とき</rt></ruby>にもっと<ruby>勉強<rt>べんきょう</rt></ruby>しておけばよかったと<ruby>後悔<rt>こうかい</rt></ruby>しています。",
      "en": "I regret that I didn't study more when I was younger.",
      "zh_TW": "我很後悔年輕時沒有多用功讀書。",
      "ko": "젊었을 때 좀 더 공부해 둘 걸 그랬다고 후회하고 있습니다."
    },
    "related": "こうかい（授業の重要表現）"
  },
  {
    "id": "card_0023_kuchipaku",
    "word": "口パク",
    "reading": "くちぱく",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "口パク",
      "en": "lip-syncing, mouthing words silently",
      "zh_TW": "對嘴、假唱、動嘴型不出聲",
      "ko": "립싱크, 벙긋거림"
    },
    "example": {
      "ja": "<ruby>彼<rt>かれ</rt></ruby>はライブコンサートで<ruby>口<rt>くち</rt></ruby>パクをしていたと<ruby>批判<rt>ひはん</rt></ruby>された。",
      "en": "He was criticized for lip-syncing at the live concert.",
      "zh_TW": "他因為在現場演唱會上對嘴假唱而受到批評。",
      "ko": "그는 라이브 콘서트에서 립싱크를 했다고 비판을 받았다."
    },
    "related": "くちぱく（授業の重要表現）"
  },
  {
    "id": "card_0023_nokawarini",
    "word": "〜の代わりに",
    "reading": "〜のかわりに",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "〜の代わりに",
      "en": "instead of..., in place of..., on behalf of...",
      "zh_TW": "代替……、作為……的交換",
      "ko": "~대신에"
    },
    "example": {
      "ja": "<ruby>体調<rt>たいちょう</rt></ruby>を<ruby>崩<rt>くず</rt></ruby>した<ruby>部長<rt>ぶちょう</rt></ruby>の<ruby>代<rt>か</rt></ruby>わりに、<ruby>私<rt>わたし</rt></ruby>が<ruby>会議<rt>かいぎ</rt></ruby>に<ruby>出席<rt>しゅっせき</rt></ruby>しました。",
      "en": "In place of the department manager who fell ill, I attended the meeting.",
      "zh_TW": "代替身體不適的部長，我出席了會議。",
      "ko": "컨디션이 안 좋아진 부장님 대신에 제가 회의에 참석했습니다."
    },
    "related": "〜のかわりに（授業の重要表現）"
  },
  {
    "id": "card_0023_manten",
    "word": "満点",
    "reading": "まんてん",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "満点",
      "en": "perfect score, full marks",
      "zh_TW": "滿分",
      "ko": "만점"
    },
    "example": {
      "ja": "<ruby>数学<rt>すうがく</rt></ruby>のテストで<ruby>満点<rt>まんてん</rt></ruby>を<ruby>取<rt>と</rt></ruby>ることができた。",
      "en": "I was able to get a perfect score on the math test.",
      "zh_TW": "我在數學考試中拿到了滿分。",
      "ko": "수학 시험에서 만점을 받을 수 있었다."
    },
    "related": "まんてん（授業の重要表現）"
  },
  {
    "id": "card_0023_tensai",
    "word": "天才",
    "reading": "てんさい",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "天才",
      "en": "genius, prodigy",
      "zh_TW": "天才",
      "ko": "천재"
    },
    "example": {
      "ja": "<ruby>彼<rt>かれ</rt></ruby>は<ruby>幼<rt>おさな</rt></ruby>い<ruby>頃<rt>ころ</rt></ruby>からピアノの<ruby>天才<rt>てんさい</rt></ruby>として<ruby>知<rt>し</rt></ruby>られていた。",
      "en": "He has been known as a piano prodigy since he was young.",
      "zh_TW": "他從小就被稱為鋼琴天才。",
      "ko": "그는 어린 시절부터 피아노 천재로 알려져 있었다."
    },
    "related": "てんさい（授業の重要表現）"
  },
  {
    "id": "card_0023_souko",
    "word": "倉庫",
    "reading": "そうこ",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "倉庫",
      "en": "warehouse, storehouse",
      "zh_TW": "倉庫",
      "ko": "창고"
    },
    "example": {
      "ja": "<ruby>使<rt>つか</rt></ruby>わなくなった<ruby>家具<rt>かぐ</rt></ruby>や<ruby>季節<rt>きせつ</rt></ruby>の<ruby>道具<rt>どうぐ</rt></ruby>を<ruby>倉庫<rt>そうこ</rt></ruby>に<ruby>片付<rt>かたづ</rt></ruby>けた。",
      "en": "I stored unused furniture and seasonal tools away in the storage room.",
      "zh_TW": "把不再使用的家具和季節性用具整理收進了倉庫。",
      "ko": "사용하지 않게 된 가구와 계절 용품을 창고에 정리했다."
    },
    "related": "そうこ（授業の重要表現）"
  },
  {
    "id": "card_0023_otoshita",
    "word": "落とした",
    "reading": "おとした",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "落とした",
      "en": "dropped, lost",
      "zh_TW": "掉落、弄丟了",
      "ko": "떨어뜨렸다, 잃어버렸다"
    },
    "example": {
      "ja": "<ruby>歩<rt>ある</rt></ruby>いている<ruby>途中<rt>とちゅう</rt></ruby>で、ポケットから<ruby>財布<rt>さいふ</rt></ruby>を<ruby>落<rt>お</rt></ruby>としてしまった。",
      "en": "While walking, I accidentally dropped my wallet out of my pocket.",
      "zh_TW": "在走路途中，錢包不小心從口袋裡掉出來了。",
      "ko": "걷는 도중에 주머니에서 지갑을 떨어뜨려 버렸다."
    },
    "related": "おとした（授業の重要表現）"
  },
  {
    "id": "card_0023_burikko",
    "word": "ぶりっ子",
    "reading": "ぶりっこ",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "ぶりっ子",
      "en": "girl playing dumb/cute, feigning innocence",
      "zh_TW": "裝可愛的女生、做作女",
      "ko": "귀여운 척하는 사람, 내숭쟁이"
    },
    "example": {
      "ja": "<ruby>彼女<rt>かのじょ</rt></ruby>は<ruby>男性<rt>だんせい</rt></ruby>の<ruby>前<rt>まえ</rt></ruby>に<ruby>行<rt>い</rt></ruby>くと、<ruby>急<rt>きゅう</rt></ruby>にぶりっ<ruby>子<rt>こ</rt></ruby>になる。",
      "en": "Whenever she is around men, she suddenly acts all cute and helpless.",
      "zh_TW": "她一到了男生面前，就會突然裝起可愛來。",
      "ko": "그녀는 남자 앞에 가면 갑자기 애교를 부린다."
    },
    "related": "ぶりっこ（授業の重要表現）"
  },
  {
    "id": "card_0023_damasareru",
    "word": "騙される",
    "reading": "だまされる",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "騙される",
      "en": "to be deceived, to be tricked",
      "zh_TW": "被騙、受騙",
      "ko": "속다, 사기당하다"
    },
    "example": {
      "ja": "<ruby>甘<rt>あま</rt></ruby>い<ruby>投資話<rt>とうしばなし</rt></ruby>に<ruby>騙<rt>だま</rt></ruby>されて、<ruby>大金<rt>たいきん</rt></ruby>を<ruby>失<rt>うしな</rt></ruby>ってしまった。",
      "en": "I was deceived by an enticing investment story and lost a large sum of money.",
      "zh_TW": "被誘人的投資話術所騙，損失了一大筆錢。",
      "ko": "달콤한 투자 권유에 속아 큰돈을 잃어버렸다."
    },
    "related": "だまされる（授業の重要表現）"
  },
  {
    "id": "card_0023_karimenkyo",
    "word": "仮免許",
    "reading": "かりめんきょ",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "仮免許",
      "en": "learner's permit, provisional driving license",
      "zh_TW": "學習駕照、臨時駕照",
      "ko": "임시 운전면허, 연습 면허"
    },
    "example": {
      "ja": "<ruby>仮免許<rt>かりめんきょ</rt></ruby>の<ruby>試験<rt>しけん</rt></ruby>に<ruby>一発<rt>いっぱつ</rt></ruby>で<ruby>合格<rt>ごうかく</rt></ruby>して、<ruby>明日<rt>あした</rt></ruby>から<ruby>路上教習<rt>ろじょうきょうしゅう</rt></ruby>が<ruby>始<rt>はじ</rt></ruby>まる。",
      "en": "I passed the learner's permit test on my first try, and on-road driving lessons start tomorrow.",
      "zh_TW": "我一次就考過了臨時駕照考試，明天開始上路練習。",
      "ko": "연습 면허 시험에 한 번에 합격해서 내일부터 도로 주행 교육이 시작된다."
    },
    "related": "かりめんきょ（授業の重要表現）"
  },
  {
    "id": "card_0023_shuukan",
    "word": "習慣",
    "reading": "しゅうかん",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "習慣",
      "en": "habit, custom",
      "zh_TW": "習慣",
      "ko": "습관"
    },
    "example": {
      "ja": "<ruby>毎朝<rt>まいあさ</rt></ruby><ruby>起<rt>お</rt></ruby>きたら<ruby>白湯<rt>さゆ</rt></ruby>を<ruby>一杯<rt>いっぱい</rt></ruby><ruby>飲<rt>の</rt></ruby>むのが<ruby>私<rt>わたし</rt></ruby>の<ruby>習慣<rt>しゅうかん</rt></ruby>だ。",
      "en": "Drinking a cup of warm water every morning upon waking up is my habit.",
      "zh_TW": "每天早上起床後喝一杯溫開水是我的習慣。",
      "ko": "매일 아침 일어나면 따뜻한 물 한 잔을 마시는 것이 나의 습관이다."
    },
    "related": "しゅうかん（授業の重要表現）"
  },
  {
    "id": "card_0023_kitanai",
    "word": "汚い",
    "reading": "きたない",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "汚い",
      "en": "dirty, filthy, underhanded",
      "zh_TW": "髒的、不乾淨的、骯髒卑鄙的",
      "ko": "더럽다, 지저분하다, 치사하다"
    },
    "example": {
      "ja": "<ruby>泥遊<rt>どろあそ</rt></ruby>びをしたので、<ruby>服<rt>ふく</rt></ruby>も<ruby>手<rt>て</rt></ruby>も<ruby>真<rt>ま</rt></ruby>っ<ruby>黒<rt>くろ</rt></ruby>に<ruby>汚<rt>きたな</rt></ruby>い。",
      "en": "Since I played in the mud, both my clothes and hands are pitch-black dirty.",
      "zh_TW": "因為玩了泥巴，衣服和手都髒得黑漆漆的。",
      "ko": "흙장난을 해서 옷도 손도 새까맣게 더럽다."
    },
    "related": "きたない（授業の重要表現）"
  },
  {
    "id": "card_0023_chirakatteiru",
    "word": "散らかっている",
    "reading": "ちらかっている",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "散らかっている",
      "en": "messy, cluttered, scattered around",
      "zh_TW": "凌亂、散落一地",
      "ko": "어질러져 있다, 널려 있다"
    },
    "example": {
      "ja": "<ruby>部屋中<rt>へやじゅう</rt></ruby>に<ruby>服<rt>ふく</rt></ruby>や<ruby>本<rt>ほん</rt></ruby>が<ruby>散<rt>ち</rt></ruby>らかっていて、<ruby>足<rt>あし</rt></ruby>の<ruby>踏<rt>ふ</rt></ruby>み<ruby>場<rt>ば</rt></ruby>もない。",
      "en": "Clothes and books are scattered all over the room, leaving nowhere even to step.",
      "zh_TW": "房間裡到處散落著衣服和書本，連落腳的地方都沒有。",
      "ko": "방 안에 옷과 책이 널려 있어서 발 디딜 틈도 없다."
    },
    "related": "ちらかっている（授業の重要表現）"
  },
  {
    "id": "card_0023_shitsugyouritsu",
    "word": "失業率",
    "reading": "しつぎょうりつ",
    "category": "授業で習った言葉",
    "meaning": {
      "ja": "失業率",
      "en": "unemployment rate",
      "zh_TW": "失業率",
      "ko": "실업률"
    },
    "example": {
      "ja": "<ruby>景気<rt>けいき</rt></ruby>の<ruby>悪化<rt>あっか</rt></ruby>に<ruby>伴<rt>ともな</rt></ruby>い、<ruby>国内<rt>こくない</rt></ruby>の<ruby>完全失業率<rt>かんぜんしつぎょうりつ</rt></ruby>が<ruby>上昇<rt>じょうしょう</rt></ruby>した。",
      "en": "Accompanied by the economic downturn, the domestic unemployment rate rose.",
      "zh_TW": "隨著景氣惡化，國內的完全失業率上升了。",
      "ko": "경기 악화에 따라 국내의 완전 실업률이 상승했다."
    },
    "related": "しつぎょうりつ（授業の重要表現）"
  }
];



  const MIDORI_NEW_WORDS = new Set([
    '夜市', '自由', '楽しむ', '謳歌する',
    '攻撃', '通知', '失礼', '舌打ち',
    '数えきれないほど', '嫌な思いをする', '駅員', '態度が悪い',
    '影響', '端正な', '顔立ち', '相談に乗る',
    '〜のふりをする', '偽物', '本物', '詐欺', '悔しい', 'キリがない', '腹が立つ', 'ムカつく', '世話をする', '修行', '向き合う'
  ]);

  // Validator to determine if an ID belongs to a custom card (not seed card or class word)
  function isCustomCardId(id) {
    return typeof id === 'string' && !id.startsWith('class_word_') && !/^card_\d{4}$/.test(id);
  }

  // Automatic validator to detect any corrupted / reversed dialect cards
  const isCorruptedCard = (c) => {
    if (!c) return false;
    const w = (c.word || '').trim();
    const r = (c.reading || '').trim();
    const id = c.id || '';
    if (/^フラッシュカードインポート用|^インポート用[:：]?$|^単語一覧[:：]?$/.test(w)) return true;
    if (typeof ELIIE_NEW_CARD_IDS !== 'undefined' && ELIIE_NEW_CARD_IDS.includes(id)) return false;
    const exJa = (c.example && c.example.ja) ? c.example.ja : '';
    if (w.includes('面模仔') || r.includes('bīn') || exJa.includes('bīn-bôo-á') || exJa.includes('伊的面模仔')) return true;
    if (exJa.includes('他長著端正清秀的五官') || exJa.includes('かれはたんせいなかおかたち')) return true;
    if (/[āēīōūáéíóúàèìòùâêîôûǎěǐǒǔ]/.test(w) || /[āēīōūáéíóúàèìòùâêîôûǎěǐǒǔ]/.test(r)) return true;
    // Korean Hangul corruption check: word or reading must NOT be Hangul
    if (/[\uAC00-\uD7AF]/.test(w) || /[\uAC00-\uD7AF]/.test(r)) return true;
    // Auto-heal legacy Korean imports where meaning.ja stored Hangul while word/reading is valid Japanese
    if (c.meaning && typeof c.meaning.ja === 'string' && /[\uAC00-\uD7AF]/.test(c.meaning.ja)) {
      c.meaning.ja = w || c.meaning.en || '';
    }
    return false;
  };

  let isSpeaking = false;
  let speechSequenceTimer = null;
  let globalGoogleAudioInstance = null;
  let googleAudioQueue = [];
  let isGoogleTtsPlaying = false;

  function stopJapaneseSpeech() {
    if (speechSequenceTimer) {
      clearTimeout(speechSequenceTimer);
      speechSequenceTimer = null;
    }
    if (autoAudioTimer) {
      clearTimeout(autoAudioTimer);
      autoAudioTimer = null;
    }
    googleAudioQueue = [];
    isGoogleTtsPlaying = false;
    if (globalGoogleAudioInstance) {
      try {
        globalGoogleAudioInstance.pause();
        globalGoogleAudioInstance.currentTime = 0;
      } catch (e) {}
      globalGoogleAudioInstance = null;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch (e) {}
    }
    window._activeUtterance = null;
    isSpeaking = false;
  }

  // Google TTS 最優先コア再生関数（長文チャンクキュー再生対応）
  function ensureNoReferrerMeta() {
    if (typeof document === 'undefined' || !document.head) return;
    let meta = document.querySelector('meta[name="referrer"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'referrer';
      meta.content = 'no-referrer';
      document.head.insertBefore(meta, document.head.firstChild);
    } else if (meta.content !== 'no-referrer') {
      meta.content = 'no-referrer';
    }
  }
  ensureNoReferrerMeta();

  const R2_CUSTOM_BASE_URL = 'https://audio.tabitojapanese.com';
  const R2_DEFAULT_BASE_URL = 'https://pub-95dd142a51f242c2916c8214162da494.r2.dev';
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
    if (window.TabitoAutoTts && typeof window.TabitoAutoTts.getR2AudioUrls === 'function') {
      const urls = window.TabitoAutoTts.getR2AudioUrls(text);
      if (urls && urls.length > 0) return urls[0];
    }
    if (!window.R2_TTS_SET || !window.R2_TTS_SET.size) return null;
    const h = computeR2TtsHash(text);
    if (h && window.R2_TTS_SET.has(h)) {
      const base = String(window.R2_AUDIO_BASE_URL || R2_CUSTOM_BASE_URL || R2_DEFAULT_BASE_URL).replace(/\/+$/, '');
      return `${base}/tts/${h}.mp3`;
    }
    return null;
  }
  window.computeR2TtsHash = computeR2TtsHash;
  window.getR2OfficialTtsUrl = getR2OfficialTtsUrl;

  let fcTtsSessionSeq = 0;
  function playGoogleTTSCore(cleanText, onEnd = null) {
    if (!cleanText) {
      if (onEnd) onEnd();
      return;
    }
    ensureNoReferrerMeta();
    const mySession = ++fcTtsSessionSeq;

    // 1. 公式Cloud TTS (R2事前生成 or Workers自動保存済みMP3) に全文がある場合はチャンク分割せず即再生
    const fullR2Url = getR2OfficialTtsUrl(cleanText);
    const chunks = [];
    if (fullR2Url) {
      chunks.push(cleanText);
    } else {
      // 170文字以内のチャンクに分割（句読点区切り）
      const parts = cleanText.split(/(?<=[。！？\n])/);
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
      if (chunks.length === 0) chunks.push(cleanText.slice(0, 170));
    }

    // iOS Safari async gesture unlock for Workers auto-TTS
    let unlockedAudio = null;
    if (!fullR2Url && window.TabitoAutoTts && typeof window.TabitoAutoTts.canCallWorkersTts === 'function' && window.TabitoAutoTts.canCallWorkersTts()) {
      try {
        unlockedAudio = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA');
        const up = unlockedAudio.play();
        if (up && typeof up.catch === 'function') up.catch(() => {});
      } catch (_) {
        unlockedAudio = null;
      }
    }

    googleAudioQueue = chunks;
    isGoogleTtsPlaying = true;
    isSpeaking = true;

    function playUrlsForChunk(chunk, candidateUrls) {
      const urlQueue = (candidateUrls || []).filter(Boolean).slice();
      let didFallback = false;
      const triggerWebSpeechFallback = (reason, err) => {
        if (didFallback || mySession !== fcTtsSessionSeq) return;
        didFallback = true;
        console.warn(reason, err);
        const remaining = chunk + (googleAudioQueue.length ? ' ' + googleAudioQueue.join(' ') : '');
        googleAudioQueue = [];
        isGoogleTtsPlaying = false;
        fallbackSpeechSynthesis(remaining, onEnd);
      };

      function tryNextUrl() {
        if (mySession !== fcTtsSessionSeq) return;
        if (urlQueue.length === 0) {
          triggerWebSpeechFallback('All TTS audio sources failed, falling back to Web Speech API');
          return;
        }
        const url = urlQueue.shift();
        const audio = unlockedAudio || new Audio();
        globalGoogleAudioInstance = audio;

        let settled = false;
        let loadTimer = null;
        const clearLoadTimer = () => {
          if (loadTimer) {
            clearTimeout(loadTimer);
            loadTimer = null;
          }
        };
        const failCurrentUrl = (reason, err) => {
          if (settled || mySession !== fcTtsSessionSeq) return;
          settled = true;
          clearLoadTimer();
          if (url.indexOf(R2_CUSTOM_BASE_URL) === 0 && window.TabitoAutoTts && typeof window.TabitoAutoTts.markCustomDomainFailed === 'function') {
            window.TabitoAutoTts.markCustomDomainFailed();
          }
          try { audio.pause(); } catch (e) {}
          if (urlQueue.length > 0) {
            tryNextUrl();
          } else {
            triggerWebSpeechFallback(reason, err);
          }
        };

        loadTimer = setTimeout(() => {
          failCurrentUrl('Google TTS audio load timeout (3.5s), falling back to Web Speech API');
        }, 3500);

        audio.onplaying = clearLoadTimer;
        audio.oncanplay = clearLoadTimer;
        audio.onended = () => {
          if (settled || mySession !== fcTtsSessionSeq) return;
          settled = true;
          clearLoadTimer();
          playNext();
        };
        audio.onerror = (err) => {
          failCurrentUrl('Google TTS audio playback failed, falling back to Web Speech API:', err);
        };

        try {
          audio.src = url;
          const p = audio.play();
          if (p !== undefined) {
            p.catch(err => {
              failCurrentUrl('Google TTS audio play catch, falling back:', err);
            });
          }
        } catch (err) {
          failCurrentUrl('Google TTS audio exception, falling back:', err);
        }
      }
      tryNextUrl();
    }

    function playNext() {
      if (mySession !== fcTtsSessionSeq) return;
      if (!isGoogleTtsPlaying || googleAudioQueue.length === 0) {
        isGoogleTtsPlaying = false;
        isSpeaking = false;
        globalGoogleAudioInstance = null;
        if (onEnd) onEnd();
        return;
      }

      const chunk = googleAudioQueue.shift();
      const translateUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ja&client=tw-ob&q=${encodeURIComponent(chunk)}`;
      const knownUrls = (window.TabitoAutoTts && typeof window.TabitoAutoTts.getR2AudioUrls === 'function')
        ? window.TabitoAutoTts.getR2AudioUrls(chunk)
        : (getR2OfficialTtsUrl(chunk) ? [getR2OfficialTtsUrl(chunk)] : []);

      if (knownUrls.length > 0) {
        playUrlsForChunk(chunk, [...knownUrls, translateUrl]);
        return;
      }

      // Workers 1-time Official Neural2 synthesis + permanent R2 auto-save (FIX-273)
      if (window.TabitoAutoTts && typeof window.TabitoAutoTts.canCallWorkersTts === 'function' && window.TabitoAutoTts.canCallWorkersTts()) {
        window.TabitoAutoTts.requestWorkersOfficialTts(chunk).then(res => {
          if (mySession !== fcTtsSessionSeq) return;
          const urls = (res && Array.isArray(res.urls) && res.urls.length > 0)
            ? [...res.urls, translateUrl]
            : [translateUrl];
          playUrlsForChunk(chunk, urls);
        }).catch(() => {
          if (mySession !== fcTtsSessionSeq) return;
          playUrlsForChunk(chunk, [translateUrl]);
        });
        return;
      }

      playUrlsForChunk(chunk, [translateUrl]);
    }

    playNext();
  }

  function fallbackSpeechSynthesis(cleanText, onEnd = null) {
    if (!('speechSynthesis' in window)) {
      if (onEnd) onEnd();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'ja-JP';
      utterance.rate = 0.9;
      const voices = window.speechSynthesis.getVoices();
      const badVoiceRe = /Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Kathy|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox/i;
      const jaVoice = voices.find(v => (v.lang === 'ja-JP' || v.lang === 'ja_JP') && v.name.includes('Google') && !badVoiceRe.test(v.name)) ||
                      voices.find(v => (v.lang === 'ja-JP' || v.lang === 'ja_JP') && /Kyoko|O-Ren|Otoya|Siri|Nanami|Keita|Haruka|Ayumi|Ichiro|Sayaka|Hattori/i.test(v.name)) ||
                      voices.find(v => (v.lang === 'ja-JP' || v.lang === 'ja_JP') && !badVoiceRe.test(v.name));
      if (jaVoice) utterance.voice = jaVoice;
      utterance.onend = () => {
        isSpeaking = false;
        window._activeUtterance = null;
        if (onEnd) onEnd();
      };
      utterance.onerror = () => {
        isSpeaking = false;
        window._activeUtterance = null;
        if (onEnd) onEnd();
      };
      isSpeaking = true;
      window._activeUtterance = utterance;
      window.speechSynthesis.speak(utterance);
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch (e) {
      isSpeaking = false;
      if (onEnd) onEnd();
    }
  }

  // Accepts either a string OR a card object { word, reading, example }
  // When given a card, prefers card.reading (e.g. にじゅうかかく) so kanji is read 100% accurately!
  // Powered by Google TTS First (High quality neural speech) with fallback to Web Speech API
  function speakJapanese(target, onEnd = null) {
    stopJapaneseSpeech();

    let textToSpeak = '';
    if (target && typeof target === 'object') {
      let r = (target.reading || '').trim().replace(/^[（\(\[【](.*?)[）\)\]】]$/, '$1');
      r = r.split(/[/／・]/)[0].trim();
      textToSpeak = r || target.word || '';
    } else {
      textToSpeak = String(target || '');
    }

    let cleanText = cleanJapaneseForSpeech(textToSpeak);
    if (!cleanText && target && typeof target === 'object' && target.word) {
      cleanText = cleanJapaneseForSpeech(target.word);
    }
    if (!cleanText) {
      if (onEnd) onEnd();
      return;
    }

    // Google TTS 最優先で再生！
    playGoogleTTSCore(cleanText, onEnd);
  }

  // 連続再生（単語を発音後、例文を続けて再生）- Google TTS 最優先
  function speakJapaneseSequence(firstTarget, secondTarget) {
    if (!firstTarget && !secondTarget) return;
    if (!secondTarget) {
      speakJapanese(firstTarget);
      return;
    }
    if (!firstTarget) {
      speakJapanese(secondTarget);
      return;
    }

    stopJapaneseSpeech();

    // 1. 単語を Google TTS で再生
    speakJapanese(firstTarget, () => {
      // 2. 単語終了後、自然な間（380ms）を空けて例文を Google TTS で再生
      speechSequenceTimer = setTimeout(() => {
        speechSequenceTimer = null;
        let textToSpeak = '';
        if (typeof secondTarget === 'object') {
          const r = (secondTarget.reading || '').split(/[/／・]/)[0].trim();
          textToSpeak = r || secondTarget.word || '';
        } else {
          textToSpeak = String(secondTarget || '');
        }
        const cleanText = cleanJapaneseForSpeech(textToSpeak);
        if (!cleanText) return;

        // 例文も Google TTS 最優先で再生！
        playGoogleTTSCore(cleanText);
      }, 380);
    });
  }

  // 音声ボタンクリック時に再生中なら即座に停止（トグル動作）するヘルパー
  function toggleJapaneseSpeech(target) {
    if (isSpeaking || isGoogleTtsPlaying || ('speechSynthesis' in window && window.speechSynthesis.speaking)) {
      stopJapaneseSpeech();
      return;
    }
    speakJapanese(target);
  }

  // 互換性および将来の新規ページ・スクリプト用のグローバル公開
  window.playGoogleTTS = function(text, onEnd) {
    const clean = cleanJapaneseForSpeech(text);
    playGoogleTTSCore(clean, onEnd);
  };
  window.speakJapanese = speakJapanese;
  window.speakJapaneseSequence = speakJapaneseSequence;
  window.speakJapaneseText = function(text, onEnd) {
    const clean = cleanJapaneseForSpeech(text);
    playGoogleTTSCore(clean, onEnd);
  };
  window.stopJapaneseSpeech = stopJapaneseSpeech;

  // --- 全11言語フラッシュカードパック（es/de/id/vi/th オンデマンド読込）＆先生モード判定 ---
  const FC_EXTERNAL_PACK_LANGS = new Set(['es', 'de', 'id', 'vi', 'th']);
  const fcLangPackCache = Object.create(null);   // lang -> { card_0001: { m, e }, ... }
  const fcLangPackLoading = Object.create(null); // lang -> Promise

  function isTeacherModeActive() {
    try {
      if (window.AppAuth && typeof window.AppAuth.isTeacher === 'function' && window.AppAuth.isTeacher()) {
        return true;
      }
    } catch (e) {}
    return !!(currentStudent && (currentStudent.id === 'haku' || currentStudent.id === 'admin'));
  }

  function formatDualSubText(nativeSub, enSub, lang) {
    const l = lang || currentLang;
    if (!l || l === 'ja') return nativeSub || '';
    if (l === 'en') return enSub || nativeSub || '';
    const n = (nativeSub || '').trim();
    let e = (enSub || '').trim();
    if (isTeacherModeActive() && n && e && n !== e) {
      // If both halves share the same N5/N4 prefix + range (folder subtitles), keep English concise to prevent truncation
      if (/^N[1-5]\s/.test(n) && /^N[1-5]\s/.test(e)) {
        e = e.replace(/^N[1-5]\s+/, '').replace(/\s+\d+[–-]\d+$/, '').trim();
      }
      return e && e !== n ? `${n} · ${e}` : n;
    }
    return n || e || '';
  }

  function applyFcLangPackToCards(lang, pack) {
    if (!lang || !pack) return;
    const applyOne = (c) => {
      if (!c || !c.id) return;
      const entry = pack[c.id];
      if (!entry) return;
      if (!c.meaning || typeof c.meaning !== 'object') c.meaning = {};
      if (entry.m) c.meaning[lang] = entry.m;
      if (entry.e) {
        if (!c.example || typeof c.example !== 'object') c.example = {};
        c.example[lang] = entry.e;
      }
    };
    if (Array.isArray(window.INITIAL_VOCAB_DATA)) window.INITIAL_VOCAB_DATA.forEach(applyOne);
    if (Array.isArray(vocabList)) vocabList.forEach(applyOne);
    if (Array.isArray(activeDeck)) activeDeck.forEach(applyOne);
  }

  const CURRENT_DATA_VERSION = 'v67_permanent_future_word_protection_v71_romaji_loop_6582815006';

  function loadFlashcardLangPack(lang) {
    if (!lang || lang === 'ja') return Promise.resolve(null);
    try {
      if (window.SmartDictionary) {
        if (typeof window.SmartDictionary.setPreferredLang === 'function') {
          window.SmartDictionary.setPreferredLang(lang);
        } else if (typeof window.SmartDictionary.setDisplayLang === 'function') {
          window.SmartDictionary.setDisplayLang(lang);
        }
        if (lang !== 'en' && typeof window.SmartDictionary.loadLanguagePack === 'function') {
          window.SmartDictionary.loadLanguagePack(lang).catch(() => {});
        }
      }
    } catch (e) {}
    if (!FC_EXTERNAL_PACK_LANGS.has(lang)) return Promise.resolve(null);
    if (fcLangPackCache[lang]) {
      applyFcLangPackToCards(lang, fcLangPackCache[lang]);
      return Promise.resolve(fcLangPackCache[lang]);
    }
    if (fcLangPackLoading[lang]) return fcLangPackLoading[lang];
    const ver = encodeURIComponent(typeof CURRENT_DATA_VERSION !== 'undefined' ? CURRENT_DATA_VERSION : 'v1');
    const p = fetch(`database/fc_langs/${lang}.json?v=${ver}`)
      .then(r => (r.ok ? r.json() : null))
      .then(pack => {
        if (pack && typeof pack === 'object') {
          fcLangPackCache[lang] = pack;
          applyFcLangPackToCards(lang, pack);
          if (currentLang === lang) {
            if (typeof renderCurrentCard === 'function') renderCurrentCard();
            if (typeof renderFolderOverview === 'function') renderFolderOverview();
            const myView = document.getElementById('viewMylist');
            if (myView && !myView.classList.contains('hidden') && typeof renderMylistView === 'function') {
              renderMylistView();
            }
          }
        }
        delete fcLangPackLoading[lang];
        return pack;
      })
      .catch(err => {
        console.warn(`fc_langs/${lang}.json load skipped:`, err);
        delete fcLangPackLoading[lang];
        return null;
      });
    fcLangPackLoading[lang] = p;
    return p;
  }

  const jlptTabPackCache = Object.create(null);   // `${lv}_${lang}` -> { word -> {m, e}, id -> {m, e} }
  const jlptTabPackLoading = Object.create(null);

  function loadJlptTabLangPack(level, lang) {
    const lv = String(level || currentJlptLevel || 'N5').toLowerCase();
    const lg = lang || currentLang;
    if (!lg || lg === 'en' || lg === 'ja') return Promise.resolve(null);
    const key = `${lv}_${lg}`;
    if (jlptTabPackCache[key]) return Promise.resolve(jlptTabPackCache[key]);
    if (jlptTabPackLoading[key]) return jlptTabPackLoading[key];
    const ver = encodeURIComponent(typeof CURRENT_DATA_VERSION !== 'undefined' ? CURRENT_DATA_VERSION : 'v1');
    const p = fetch(`database/jlpt_langs/${lv}/${lg}.json?v=${ver}`)
      .then(r => (r.ok ? r.json() : null))
      .then(pack => {
        if (pack && typeof pack === 'object') {
          jlptTabPackCache[key] = pack;
          const vJlpt = document.getElementById('viewJlpt');
          if (vJlpt && !vJlpt.classList.contains('hidden') && typeof renderJlptPage === 'function') {
            renderJlptPage();
          }
          if (typeof currentDeckFilter !== 'undefined' && currentDeckFilter === 'jlpt' && typeof updateActiveDeck === 'function') {
            updateActiveDeck(true);
          }
        }
        delete jlptTabPackLoading[key];
        return pack;
      })
      .catch(() => { delete jlptTabPackLoading[key]; return null; });
    jlptTabPackLoading[key] = p;
    return p;
  }

  function getJlptTabBilingualMeaning(w, lang) {
    const lg = lang || currentLang;
    const enText = (w.meanings || []).slice(0, 3).join(', ');
    if (!lg || lg === 'en' || lg === 'ja') return enText;
    const lv = String(w.level || currentJlptLevel || 'N5').toLowerCase();
    const pack = jlptTabPackCache[`${lv}_${lg}`];
    let nat = '';
    if (pack) {
      const hit = (w.id && pack[w.id]) || (w.word && pack[w.word]);
      if (hit && hit.m) nat = hit.m;
    }
    if (!nat && window.SmartDictionary) {
      try {
        if (typeof window.SmartDictionary.getTranslationSync === 'function') {
          nat = window.SmartDictionary.getTranslationSync(w.word, null, lg) || '';
        } else if (typeof window.SmartDictionary.getLangMeaningSync === 'function') {
          nat = window.SmartDictionary.getLangMeaningSync(w.word, lg) || '';
        }
      } catch (e) {}
    }
    if (!pack) loadJlptTabLangPack(lv, lg);
    if (nat && enText && nat.trim().toLowerCase() !== enText.trim().toLowerCase()) {
      return `${nat} (${enText})`;
    }
    return nat || enText;
  }

  function getJlptTabBilingualExample(w, ex, lang) {
    const lg = lang || currentLang;
    const enEx = (ex && ex.en) || '';
    if (!lg || lg === 'en' || lg === 'ja') return enEx;
    const lv = String((w && w.level) || currentJlptLevel || 'N5').toLowerCase();
    const pack = jlptTabPackCache[`${lv}_${lg}`];
    let natEx = '';
    if (pack && w) {
      const hit = (w.id && pack[w.id]) || (w.word && pack[w.word]);
      if (hit && hit.e) natEx = hit.e;
    }
    if (!pack) loadJlptTabLangPack(lv, lg);
    if (natEx && enEx && natEx.trim().toLowerCase() !== enEx.trim().toLowerCase()) {
      return `${escapeHtml(natEx)} <span class="text-slate-400 font-normal">(${escapeHtml(enEx)})</span>`;
    }
    return escapeHtml(natEx || enEx || '');
  }

  window.__loadFcLangPack = loadFlashcardLangPack;
  window.__loadJlptTabLangPack = loadJlptTabLangPack;
  window.__isTeacherModeActive = isTeacherModeActive;
  window.__FC_QUIZ_HELPERS__ = {
    conjugateJapaneseVerb,
    getBaseVerbFromConjugated,
    isCorruptedJapaneseInEnglishField,
    getBilingualMeaning,
    getCardSortTimestamp,
    toHiragana
  };

  // Helper to find a student's native translation when card meaning is English-only
  function getFallbackMeaningForWord(word, lang) {
    if (!word || !lang || lang === 'en' || lang === 'ja') return '';
    // 1. Check INITIAL_VOCAB_DATA
    if (window.INITIAL_VOCAB_DATA && Array.isArray(window.INITIAL_VOCAB_DATA)) {
      const found = window.INITIAL_VOCAB_DATA.find(c => c.word === word);
      if (found && found.meaning && found.meaning[lang] && found.meaning[lang] !== found.meaning.en) {
        return found.meaning[lang];
      }
    }
    // 2. Check CLASS_VOCAB_DATA
    if (window.CLASS_VOCAB_DATA && Array.isArray(window.CLASS_VOCAB_DATA)) {
      const found = window.CLASS_VOCAB_DATA.find(c => c.word === word);
      if (found && found.meaning && found.meaning[lang] && found.meaning[lang] !== found.meaning.en) {
        return found.meaning[lang];
      }
    }
    // 3. Check DICT_DATA (has zh and fr)
    if (window.DICT_DATA && Array.isArray(window.DICT_DATA)) {
      const entry = window.DICT_DATA.find(d => d.w === word);
      if (entry) {
        if ((lang === 'zh_TW' || lang === 'zh_CN' || lang === 'zh_HK') && entry.zh && entry.zh.length > 0) {
          return entry.zh.join(', ');
        }
        if (lang === 'fr' && entry.fr && entry.fr.length > 0) {
          return entry.fr.join(', ');
        }
      }
    }
    // 4. Check SmartDictionary 11-language pack (es/de/id/vi/th/zh_TW/zh_CN/zh_HK/ko/fr)
    try {
      if (window.SmartDictionary) {
        const cleanW = String(word).split(/[・（(／/]/)[0].trim();
        const sdLookup = (term) => (typeof window.SmartDictionary.getTranslationSync === 'function'
          ? window.SmartDictionary.getTranslationSync(term, null, lang)
          : (typeof window.SmartDictionary.getLangMeaningSync === 'function' ? window.SmartDictionary.getLangMeaningSync(term, lang) : ''));
        const sdHit = sdLookup(word) || (cleanW && cleanW !== word ? sdLookup(cleanW) : '');
        if (sdHit && typeof sdHit === 'string') return sdHit;
      }
    } catch (e) {}
    return '';
  }

  // --- Bilingual Translation Formatters (必ず母国語 & 英語) ---
  // 🛡️ 英語訳フォールバック補完（先生モード＆非英語生徒で「生徒の言語＋英語」を100%表示するため）
  function getFallbackEnglishMeaning(jpWord) {
    const cleanW = (jpWord || '').replace(/<[^>]+>/g, '').replace(/[（(][^）)]*[）)]/g, '').trim();
    if (!cleanW) return '';
    const isValidEn = (str) => !!(str && typeof str === 'string' && /[A-Za-z]/.test(str) && !/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(str));
    try {
      if (window.SmartDictionary && typeof window.SmartDictionary.lookupLocal === 'function') {
        const hit = window.SmartDictionary.lookupLocal(cleanW);
        if (hit) {
          const m = Array.isArray(hit.m) ? hit.m.slice(0, 2).join(', ') : (hit.en || hit.meaning || '');
          if (isValidEn(m)) return m;
        }
      }
    } catch (e) {}
    try {
      const seedHit = (window.INITIAL_VOCAB_DATA || []).find(c => c && c.word === cleanW && c.meaning && isValidEn(c.meaning.en));
      if (seedHit) return seedHit.meaning.en;
    } catch (e) {}
    try {
      const dictMatch = (window.DICT_DATA || []).find(d => d && d.w === cleanW) || (window.JLPT_VOCAB_ALL || []).find(d => d && (d.word === cleanW || d.w === cleanW));
      if (dictMatch) {
        const m = Array.isArray(dictMatch.m) ? dictMatch.m.slice(0, 2).join(', ')
          : (Array.isArray(dictMatch.meanings) ? dictMatch.meanings.slice(0, 2).join(', ') : (dictMatch.en || ''));
        if (isValidEn(m)) return m;
      }
    } catch (e) {}
    return '';
  }

  // 英訳欄に日本語が丸ごと誤混入しているか判定（英語訳中の括弧付き日本語補足 e.g. "just one day (duration — NOT ついたち!)" は正常保持 FIX-272）
  function isCorruptedJapaneseInEnglishField(str) {
    if (!str || typeof str !== 'string') return false;
    const jpMatches = str.match(/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/g);
    if (!jpMatches) return false;
    const latinMatches = str.match(/[A-Za-z]/g);
    if (latinMatches && latinMatches.length >= 2 && latinMatches.length >= jpMatches.length) {
      return false;
    }
    return true;
  }

  function getBilingualMeaning(meaningObj, lang, cardWord) {
    if (!meaningObj) return '—';
    const targetLang = lang || currentLang;
    let nativeMeaning = (meaningObj[targetLang]) || '';
    let enMeaning = meaningObj.en || '';

    // 🛡️ Nuance / Distinction Defense: Ensure "vs" / "【使い分け】" is NEVER displayed in Meaning / Translation (1st place)
    // It strictly belongs in the 2nd place (Related / Conjugations)
    const cleanDistinction = (text) => {
      if (!text || typeof text !== 'string') return text;
      if (/\bvs\b|【使い分け】/i.test(text)) {
        const m = text.match(/\(([^)]+)\)\s*$/);
        if (m && m[1] && !/\bvs\b/i.test(m[1])) {
          return m[1].trim();
        }
        return '';
      }
      return text;
    };
    nativeMeaning = cleanDistinction(nativeMeaning);
    enMeaning = cleanDistinction(enMeaning);

    // 日本語が英語欄に誤混入していた場合のみクリアして辞書から正規英語訳を補完（英語＋日本語補足は保護）
    if (isCorruptedJapaneseInEnglishField(enMeaning)) {
      enMeaning = '';
    }
    if (!enMeaning && cardWord) {
      enMeaning = getFallbackEnglishMeaning(cardWord);
    }
    if (!nativeMeaning) {
      nativeMeaning = enMeaning || cardWord || '';
    }
    if (!enMeaning) {
      enMeaning = cardWord || '';
    }

    // If native meaning is missing or identical to English, attempt fallback dictionary lookup
    if ((!nativeMeaning || nativeMeaning === enMeaning) && targetLang !== 'en' && targetLang !== 'ja') {
      const w = cardWord || meaningObj.ja;
      if (w) {
        const fb = getFallbackMeaningForWord(w, targetLang);
        if (fb) nativeMeaning = fb;
      }
    }

    if (targetLang === 'en') {
      return enMeaning || nativeMeaning || Object.values(meaningObj)[0] || '—';
    }
    if (targetLang === 'ja') {
      return nativeMeaning || enMeaning || Object.values(meaningObj)[0] || '—';
    }
    // For foreign language learners (zh_TW, ko, fr, zh_HK, zh_CN, etc.)
    // 必ず母国語と英語を併記！(すでに括弧英語が含まれている場合は二重付与を防ぐ)
    if (nativeMeaning) {
      const _nmLow = nativeMeaning.trim().toLowerCase();
      const _enLow = (enMeaning || '').trim().toLowerCase();
      if (_enLow && _nmLow.includes(`(${_enLow})`)) {
        return nativeMeaning;
      }
      if (enMeaning && _nmLow !== _enLow) {
        return `${nativeMeaning} (${enMeaning})`;
      }
    }
    return nativeMeaning || enMeaning || Object.values(meaningObj)[0] || '—';
  }

  function getBilingualExampleTrans(exampleObj, lang) {
    if (!exampleObj) return '';
    const targetLang = lang || currentLang;
    const nativeEx = (exampleObj[targetLang]) || '';
    const enEx = exampleObj.en || '';

    if (targetLang === 'en') {
      return enEx || nativeEx || '';
    }
    if (targetLang === 'ja') {
      return nativeEx || enEx || '';
    }
    if (nativeEx && enEx && nativeEx !== enEx) {
      return `${nativeEx} <span class="text-slate-400 font-normal">(${enEx})</span>`;
    }
    return nativeEx || enEx || '';
  }

  // --- Toast Notification (FIX-247: 縦40%付近・通常=セージ案A・エラー=ピンク案1) ---
  function showToast(msg, durationMs, variant) {
    const toast = document.getElementById('toastNotification');
    if (!toast) return;
    const raw = String(msg || '');
    const isErr = variant === 'error' || (variant !== 'success' && (/[⚠️❌]|エラー|失敗|検出されません|入力してください|見つかりません|既に使用されています|ありません|必要です|Invalid|Please log in|No cards|No words/.test(raw)));
    const cleanText = raw.replace(/^\s*(?:⚠️|❌|✅|🎓|✨|☁️)\s*/u, '');
    const icoBg = isErr ? '#B86B80' : '#568875';
    const icoSvg = isErr
      ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="7" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
      : '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
    toast.innerHTML = `<span style="width:20px;height:20px;border-radius:999px;background:${icoBg};color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;" aria-hidden="true">${icoSvg}</span><span>${escapeHtml(cleanText)}</span>`;
    toast.setAttribute('data-variant', isErr ? 'error' : 'success');
    toast.style.top = '40%';
    toast.style.left = '50%';
    toast.style.transform = 'translate(-50%, -50%)';
    if (isErr) {
      toast.style.background = '#FDF3F6';
      toast.style.color = '#6F2F42';
      toast.style.borderColor = '#E0B2BF';
      toast.style.boxShadow = '0 10px 26px rgba(111, 47, 66, 0.14)';
    } else {
      toast.style.background = '#EFF7F3';
      toast.style.color = '#23493C';
      toast.style.borderColor = '#9FC4B5';
      toast.style.boxShadow = '0 10px 26px rgba(38, 77, 63, 0.16)';
    }
    toast.classList.remove('opacity-0');
    toast.classList.add('opacity-100', 'pointer-events-none');
    clearTimeout(toast._toastTimer);
    const ms = Number(durationMs) > 0 ? Number(durationMs) : (isErr ? 4800 : 3400);
    toast._toastTimer = setTimeout(() => {
      toast.classList.remove('opacity-100');
      toast.classList.add('opacity-0', 'pointer-events-none');
    }, ms);
  }

  // --- Kana / Romaji Normalizer for Search ---
  function toHiragana(str) {
    if (!str) return '';
    // Convert Full-width Romaji/Alphabet to Half-width
    let s = str.replace(/[Ａ-Ｚａ-ｚ０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).toLowerCase();
    // Convert Katakana to Hiragana (30A1-30F6 -> 3041-3096)
    s = s.replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
    return s;
  }

  // --- UI Localization (日本語モード ⇄ 英語モード) ---
  // When 'ja' is selected, UI chrome adapts to Japanese. For all other languages, English is preserved.
  function applyUiLanguage(lang) {
    const isJa = (lang === 'ja');
    const syncDrawerLangSel = document.getElementById('drawerLangSelect');
    if (syncDrawerLangSel && syncDrawerLangSel.value !== lang) syncDrawerLangSel.value = lang;
    const syncCardLangSel = document.getElementById('cardLangSelect');
    if (syncCardLangSel && syncCardLangSel.value !== lang) syncCardLangSel.value = lang;
    const syncHeaderLangSel = document.getElementById('headerLangSelect');
    if (syncHeaderLangSel && syncHeaderLangSel.value !== lang) syncHeaderLangSel.value = lang;
    loadFlashcardLangPack(lang);
    if (lang && lang !== 'en' && lang !== 'ja') {
      loadJlptTabLangPack(currentJlptLevel || 'N5', lang);
    }

    // 1. Top Header & Search
    const searchPlaceholders = {
      ja: '辞書・単語検索...',
      en: 'Search words...',
      zh_TW: '搜尋單字...',
      zh_CN: '搜索单词...',
      ko: '단어 검색...',
      zh_HK: '搜尋單字...',
      fr: 'Chercher un mot...',
      es: 'Buscar palabras...',
      de: 'Wörter suchen...',
      id: 'Cari kosakata...',
      vi: 'Tìm từ vựng...',
      th: 'ค้นหาคำศัพท์...'
    };
    const topSearch = document.getElementById('globalTopSearchInput');
    if (topSearch) {
      topSearch.placeholder = searchPlaceholders[lang] || 'Search words...';
    }

    // 2. Header Home & Navigation Tabs (Clean consistent wording)
    const btnHeaderHomeLabel = document.getElementById('btnHeaderHomeLabel');
    if (btnHeaderHomeLabel) btnHeaderHomeLabel.textContent = isJa ? 'ホーム' : 'Home';
    const navStudyLabel = document.getElementById('navStudyLabel');
    if (navStudyLabel) navStudyLabel.textContent = isJa ? 'カード' : 'Cards';
    const navQuizLabel = document.getElementById('navQuizLabel');
    if (navQuizLabel) navQuizLabel.textContent = isJa ? 'テスト' : 'Quiz';
    const navMylistLabel = document.getElementById('navMylistLabel');
    if (navMylistLabel) navMylistLabel.textContent = isJa ? 'マイリスト' : 'My List';
    const navJlptLabel = document.getElementById('navJlptLabel');
    if (navJlptLabel) navJlptLabel.textContent = 'JLPT';
    const drawerJlptLabel = document.getElementById('drawerJlptLabel');
    if (drawerJlptLabel) drawerJlptLabel.textContent = isJa ? 'JLPT 単語リスト' : 'JLPT Vocab List';
    const jlptMasterTitle = document.getElementById('jlptMasterFlashcardTitle');
    if (jlptMasterTitle) {
      const lv = currentJlptLevel || 'N5';
      jlptMasterTitle.textContent = isJa ? `${lv} カードで学ぶ` : `${lv} Flashcards`;
    }

    // 3. Left Sidebar Curriculum Header
    const sideCurricTitle = document.getElementById('sidebarCurriculumTitle');
    if (sideCurricTitle) sideCurricTitle.textContent = isJa ? 'カリキュラム一覧' : 'Curriculum';
    const sideCurricSub = document.getElementById('sidebarCurriculumSub');
    if (sideCurricSub) sideCurricSub.textContent = isJa ? '全4ステージ / 44単元' : '4 Stages / 44 Units';
    const btnShuffleSideLabel = document.getElementById('btnShuffleAllSidebarLabel');
    if (btnShuffleSideLabel) btnShuffleSideLabel.textContent = isJa ? '全シャッフル' : 'Shuffle All';

    // 4. Reverse Mode Button (Compact & clear across all 11 languages + Teacher dual indicator)
    const reverseLabel = document.getElementById('reverseModeLabel');
    if (reverseLabel) {
      const langShorts = {
        en: 'EN', zh_TW: '中文', zh_CN: '中文', zh_HK: '粵語', ko: '한국어',
        fr: 'FR', es: 'ES', de: 'DE', id: 'ID', vi: 'VI', th: 'TH'
      };
      if (isJa) {
        reverseLabel.textContent = isReverseMode ? '英 ⇄ 日' : '日 ⇄ 英';
      } else {
        const s = langShorts[lang] || 'EN';
        const tag = (isTeacherModeActive() && lang !== 'en') ? `${s}/EN` : s;
        reverseLabel.textContent = isReverseMode ? `${tag} ⇄ JP` : `JP ⇄ ${tag}`;
      }
    }

    // 5. Folder & Unit Panels (FIX-232: 2-Pane Directory + Back Button i18n)
    const folderOverTitle = document.getElementById('folderOverviewTitle');
    if (folderOverTitle) folderOverTitle.textContent = isJa ? '単元を選択' : 'Select Unit';
    const fcDirSub = document.getElementById('fcDirectorySubtitle');
    if (fcDirSub) {
      const dirSubs = {
        ja: '学習する単元を選んでください',
        en: 'Choose a unit to start studying',
        zh_TW: '請選擇要學習的單元',
        zh_CN: '请选择要学习的单元',
        zh_HK: '請揀想學嘅單元',
        ko: '학습할 단원을 선택하세요',
        fr: 'Choisissez une unité à étudier',
        es: 'Elige una unidad para estudiar',
        de: 'Wähle eine Einheit zum Lernen',
        id: 'Pilih unit untuk mulai belajar',
        vi: 'Chọn bài học để bắt đầu',
        th: 'เลือกบทเรียนที่ต้องการฝึก'
      };
      fcDirSub.textContent = dirSubs[lang] || dirSubs.en;
    }
    const fcMobFallback = document.getElementById('fcMobileTitleFallback');
    if (fcMobFallback) fcMobFallback.textContent = isJa ? '単元を選択' : 'Select Unit';
    const btnShuffleAllLabel = document.getElementById('btnShuffleAllLabel');
    if (btnShuffleAllLabel) btnShuffleAllLabel.textContent = isJa ? '全単元シャッフル' : 'Shuffle All';
    const btnResumeLbl = document.getElementById('btnResumeLastDeckLabel');
    if (btnResumeLbl) btnResumeLbl.textContent = isJa ? '続きから' : 'Resume';
    const btnResumeMobLbl = document.getElementById('btnResumeLastDeckMobileLabel');
    if (btnResumeMobLbl) btnResumeMobLbl.textContent = isJa ? '続き' : 'Resume';
    if (typeof updateResumeLastDeckButton === 'function') updateResumeLastDeckButton();
    if (typeof syncFlashcardStepUI === 'function') syncFlashcardStepUI();
    if (typeof renderFolderOverview === 'function') renderFolderOverview();

    const btnBackToFoldersLabel = document.getElementById('btnBackToFoldersLabel');
    if (btnBackToFoldersLabel) btnBackToFoldersLabel.textContent = isJa ? 'フォルダ一覧に戻る' : 'Back to Folders';
    const unitSelectHint = document.getElementById('unitSelectHint');
    if (unitSelectHint) unitSelectHint.textContent = isJa ? '学習する単元を選択してください' : 'Select a unit to study';
    const btnStudyFolderLabel = document.getElementById('btnStudyEntireFolderLabel');
    if (btnStudyFolderLabel) btnStudyFolderLabel.textContent = isJa ? '全学習' : 'Study All';
    const btnTestFolderLabel = document.getElementById('btnTestEntireFolderLabel');
    if (btnTestFolderLabel) btnTestFolderLabel.textContent = isJa ? 'テスト' : 'Test';

    // 6. Active Study Header Buttons
    const btnTestCurLabel = document.getElementById('btnTestCurrentLabel');
    if (btnTestCurLabel) btnTestCurLabel.textContent = isJa ? 'テスト' : 'Test';
    const btnShuffleCurLabel = document.getElementById('btnShuffleCurrentLabel');
    if (btnShuffleCurLabel) btnShuffleCurLabel.textContent = isJa ? 'シャッフル' : 'Shuffle';

    // 7. Flashcard Face Prompts
    const frontSubtext = document.getElementById('frontSubtext');
    if (frontSubtext) frontSubtext.textContent = isJa ? 'タップして答えを表示' : 'Tap to show answer';
    const frontFlipPrompt = document.getElementById('frontFlipPrompt');
    if (frontFlipPrompt) frontFlipPrompt.textContent = isJa ? 'タップで裏面' : 'Tap to flip';
    const backMeaningLabel = document.getElementById('backMeaningLabel');
    if (backMeaningLabel) backMeaningLabel.textContent = isJa ? '意味・翻訳' : 'Meaning / Translation';
    const backExampleLabel = document.getElementById('backExampleLabel');
    if (backExampleLabel) backExampleLabel.textContent = isJa ? '例文・会話' : 'Example';
    const exampleWordChipsLabel = document.getElementById('exampleWordChipsLabel');
    if (exampleWordChipsLabel) exampleWordChipsLabel.textContent = isJa ? '単語辞書:' : 'Dictionary:';
    const backRelatedLabel = document.getElementById('backRelatedLabel');
    if (backRelatedLabel) backRelatedLabel.textContent = isJa ? '関連語・活用形' : 'Related / Conjugations';
    const backFlipPrompt = document.getElementById('backFlipPrompt');
    if (backFlipPrompt) backFlipPrompt.textContent = isJa ? 'タップして表面に戻る' : 'Tap to flip back';

    // 8. Flashcard Bottom Navigation & Mobile Swipe Guide (12-Language Multilingual, English Default)
    const btnPrevLabel = document.getElementById('btnPrevLabel');
    if (btnPrevLabel) btnPrevLabel.textContent = isJa ? '前へ' : 'Prev';
    const btnMarkReviewLabel = document.getElementById('btnMarkReviewLabel');
    if (btnMarkReviewLabel) btnMarkReviewLabel.textContent = isJa ? 'あとで復習' : 'Review later';
    const btnMarkKnownLabel = document.getElementById('btnMarkKnownLabel');
    if (btnMarkKnownLabel) btnMarkKnownLabel.textContent = isJa ? '覚えた' : 'Learned';
    const btnNextLabel = document.getElementById('btnNextLabel');
    if (btnNextLabel) btnNextLabel.textContent = isJa ? '次へ' : 'Next';

    const SWIPE_UI_I18N = {
      en: {
        hint: '← Swipe left for Next · Swipe right for Back →',
        nextBadge: 'Next →', backBadge: '← Back',
        title: 'Swipe to Navigate Cards',
        sub: 'Swipe left or right to switch cards, and use the buttons below to sort them.',
        leftTitle: '← Swipe left', leftSub: 'Next card',
        rightTitle: 'Swipe right →', rightSub: 'Previous card',
        review: 'Review later', learned: 'Learned', ok: 'Got it (Start)'
      },
      ja: {
        hint: '← 左へスワイプで次へ・右へ戻る →',
        nextBadge: '次へ →', backBadge: '← 戻る',
        title: 'スワイプでカードを移動',
        sub: 'カードを左右にスワイプして切り替え、下のボタンで仕分けできます。',
        leftTitle: '← 左にスワイプ', leftSub: '次のカードへ',
        rightTitle: '右にスワイプ →', rightSub: '前のカードへ戻る',
        review: 'あとで復習', learned: '覚えた', ok: 'わかった（はじめる）'
      },
      zh_TW: {
        hint: '← 向左滑動下一個・向右返回 →',
        nextBadge: '下一個 →', backBadge: '← 返回',
        title: '左右滑動切換字卡',
        sub: '左右滑動可切換前後字卡，點選下方按鈕進行分類。',
        leftTitle: '← 向左滑動', leftSub: '下一張字卡',
        rightTitle: '向右滑動 →', rightSub: '上一張字卡',
        review: '稍後複習', learned: '已記住', ok: '知道了（開始）'
      },
      zh_HK: {
        hint: '← 向左掃下一個・向右返去 →',
        nextBadge: '下一個 →', backBadge: '← 返回',
        title: '左右掃動切換生字卡',
        sub: '左右掃動切換前後生字卡，撳下面掣分類。',
        leftTitle: '← 向左掃', leftSub: '下一張卡',
        rightTitle: '向右掃 →', rightSub: '上一張卡',
        review: '遲啲溫習', learned: '已記住', ok: '明白（開始）'
      },
      zh_CN: {
        hint: '← 向左滑动下一个・向右返回 →',
        nextBadge: '下一个 →', backBadge: '← 返回',
        title: '左右滑动切换卡片',
        sub: '左右滑动可切换前后卡片，点击下方按钮进行分类。',
        leftTitle: '← 向左滑动', leftSub: '下一张卡片',
        rightTitle: '向右滑动 →', rightSub: '上一张卡片',
        review: '稍后复习', learned: '已记住', ok: '知道了（开始）'
      },
      ko: {
        hint: '← 왼쪽으로 밀어 다음 · 오른쪽으로 이전 →',
        nextBadge: '다음 →', backBadge: '← 이전',
        title: '스와이프로 카드 이동',
        sub: '카드를 좌우로 밀어 이동하고, 아래 버튼으로 분류하세요.',
        leftTitle: '← 왼쪽 스와이프', leftSub: '다음 카드',
        rightTitle: '오른쪽 스와이프 →', rightSub: '이전 카드',
        review: '나중에 복습', learned: '외웠어요', ok: '확인 (시작)'
      },
      fr: {
        hint: '← Glissez à gauche : Suivant · à droite : Précédent →',
        nextBadge: 'Suivant →', backBadge: '← Précédent',
        title: 'Glissez pour naviguer',
        sub: 'Glissez à gauche ou à droite pour changer de carte, puis triez avec les boutons.',
        leftTitle: '← Glisser à gauche', leftSub: 'Carte suivante',
        rightTitle: 'Glisser à droite →', rightSub: 'Carte précédente',
        review: 'À revoir', learned: 'Appris', ok: 'Compris (Commencer)'
      },
      es: {
        hint: '← Desliza izq.: Siguiente · der.: Anterior →',
        nextBadge: 'Siguiente →', backBadge: '← Anterior',
        title: 'Desliza para navegar',
        sub: 'Desliza a la izquierda o derecha para cambiar de tarjeta y usa los botones abajo.',
        leftTitle: '← Izquierda', leftSub: 'Siguiente tarjeta',
        rightTitle: 'Derecha →', rightSub: 'Tarjeta anterior',
        review: 'Repasar luego', learned: 'Aprendido', ok: 'Entendido (Empezar)'
      },
      vi: {
        hint: '← Vuốt trái: Tiếp theo · Vuốt phải: Quay lại →',
        nextBadge: 'Tiếp →', backBadge: '← Trước',
        title: 'Vuốt để chuyển thẻ',
        sub: 'Vuốt trái hoặc phải để chuyển thẻ, dùng nút bên dưới để phân loại.',
        leftTitle: '← Vuốt trái', leftSub: 'Thẻ tiếp theo',
        rightTitle: 'Vuốt phải →', rightSub: 'Thẻ trước',
        review: 'Ôn lại sau', learned: 'Đã thuộc', ok: 'Đã hiểu (Bắt đầu)'
      },
      id: {
        hint: '← Geser kiri: Berikutnya · Geser kanan: Kembali →',
        nextBadge: 'Berikutnya →', backBadge: '← Kembali',
        title: 'Geser untuk Pindah Kartu',
        sub: 'Geser kiri atau kanan untuk pindah kartu, gunakan tombol di bawah untuk menandai.',
        leftTitle: '← Geser kiri', leftSub: 'Kartu berikutnya',
        rightTitle: 'Geser kanan →', rightSub: 'Kartu sebelumnya',
        review: 'Ulangi nanti', learned: 'Hafal', ok: 'Mengerti (Mulai)'
      },
      th: {
        hint: '← ปัดซ้าย: ถัดไป · ปัดขวา: ก่อนหน้า →',
        nextBadge: 'ถัดไป →', backBadge: '← ก่อนหน้า',
        title: 'ปัดเพื่อเลื่อนการ์ด',
        sub: 'ปัดซ้ายหรือขวาเพื่อเปลี่ยนการ์ด แล้วกดปุ่มด้านล่างเพื่อจัดหมวดหมู่',
        leftTitle: '← ปัดซ้าย', leftSub: 'การ์ดถัดไป',
        rightTitle: 'ปัดขวา →', rightSub: 'การ์ดก่อนหน้า',
        review: 'ทบทวนภายหลัง', learned: 'จำได้แล้ว', ok: 'เข้าใจแล้ว (เริ่ม)'
      },
      de: {
        hint: '← Links wischen: Weiter · Rechts: Zurück →',
        nextBadge: 'Weiter →', backBadge: '← Zurück',
        title: 'Wischen zum Blättern',
        sub: 'Nach links oder rechts wischen zum Wechseln, unten zum Sortieren tippen.',
        leftTitle: '← Links wischen', leftSub: 'Nächste Karte',
        rightTitle: 'Rechts wischen →', rightSub: 'Vorherige Karte',
        review: 'Später üben', learned: 'Gelernt', ok: 'Verstanden (Start)'
      }
    };
    const swUi = SWIPE_UI_I18N[currentLang] || SWIPE_UI_I18N.en;
    const mobileSwipeHint = document.getElementById('mobileSwipeHint');
    if (mobileSwipeHint) mobileSwipeHint.textContent = swUi.hint;
    const swBadgeNext = document.getElementById('swipeBadgeReview');
    if (swBadgeNext) swBadgeNext.textContent = swUi.nextBadge;
    const swBadgeBack = document.getElementById('swipeBadgeLearned');
    if (swBadgeBack) swBadgeBack.textContent = swUi.backBadge;
    const swSet = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    swSet('swipeGuideTitle', swUi.title);
    swSet('swipeGuideSubtitle', swUi.sub);
    swSet('swipeGuideLeftTitle', swUi.leftTitle);
    swSet('swipeGuideLeftSub', swUi.leftSub);
    swSet('swipeGuideRightTitle', swUi.rightTitle);
    swSet('swipeGuideRightSub', swUi.rightSub);
    swSet('swipeGuideChipReview', swUi.review);
    swSet('swipeGuideChipLearned', swUi.learned);
    swSet('swipeGuideOkBtn', swUi.ok);

    // 9. Quiz View (2-Step Focus UI)
    const quizBadgeTitle = document.getElementById('quizBadgeTitle');
    if (quizBadgeTitle) {
      if (currentQuizMode === 'test') {
        quizBadgeTitle.textContent = isJa ? '実践テスト' : 'Practice Test';
      } else {
        quizBadgeTitle.textContent = isJa ? '単語クイズ' : 'Review Quiz';
      }
    }
    const quizSetupTitle = document.getElementById('quizSetupTitle');
    if (quizSetupTitle) quizSetupTitle.textContent = isJa ? 'テスト設定' : 'Quiz Setup';
    const quizStep1Label = document.getElementById('quizStep1Label');
    if (quizStep1Label) quizStep1Label.textContent = isJa ? 'テストの種類' : 'Quiz Type';
    const modeQuizLabel = document.getElementById('modeQuizLabel');
    if (modeQuizLabel) modeQuizLabel.textContent = isJa ? '単語クイズ' : 'Word Quiz';
    const modeQuizDesc = document.getElementById('modeQuizDesc');
    if (modeQuizDesc) modeQuizDesc.textContent = isJa ? '4択で意味を確認' : '4-choice vocabulary check';
    const modeTestLabel = document.getElementById('modeTestLabel');
    if (modeTestLabel) modeTestLabel.textContent = isJa ? '実践テスト' : 'Practice Test';
    const modeTestDesc = document.getElementById('modeTestDesc');
    if (modeTestDesc) modeTestDesc.textContent = isJa ? '例文穴埋め・活用' : 'Fill-in-blank & conjugation';
    const quizScopeLabel = document.getElementById('quizScopeLabel');
    if (quizScopeLabel) quizScopeLabel.textContent = isJa ? '出題範囲' : 'Range';
    const quizCountLabel = document.getElementById('quizCountLabel');
    if (quizCountLabel) quizCountLabel.textContent = isJa ? '問題数' : 'Questions';
    const mobFolderBadge = document.getElementById('mobileFolderToggleBadge');
    if (mobFolderBadge) mobFolderBadge.textContent = isJa ? '一覧' : 'List';
    document.querySelectorAll('#quizCountBtnGroup .quiz-count-btn').forEach(btn => {
      const cnt = btn.getAttribute('data-count');
      if (cnt === 'all') btn.textContent = isJa ? '全問' : 'All';
      else if (cnt) btn.textContent = isJa ? `${cnt}問` : `${cnt} Qs`;
    });
    const qSetupFuri = document.getElementById('quizSetupFuriganaLabel');
    if (qSetupFuri) qSetupFuri.textContent = isJa ? 'ふりがな' : 'Furigana';
    const qSessFuri = document.getElementById('quizSessionFuriganaLabel');
    if (qSessFuri) qSessFuri.textContent = isJa ? 'ふりがな' : 'Furigana';
    const btnQuizScopeCurTitle = document.getElementById('btnQuizScopeCurrentTitle');
    if (btnQuizScopeCurTitle) btnQuizScopeCurTitle.textContent = isJa ? '現在の単元' : 'Current Unit';
    const btnQuizScopeMyTitle = document.getElementById('btnQuizScopeMylistTitle');
    if (btnQuizScopeMyTitle) btnQuizScopeMyTitle.textContent = isJa ? 'マイリスト' : 'My List';
    const btnQuizScopeAlTitle = document.getElementById('btnQuizScopeAllTitle');
    if (btnQuizScopeAlTitle) btnQuizScopeAlTitle.textContent = isJa ? '全シャッフル' : 'Shuffle All';
    const quizQuestionPrompt = document.getElementById('quizQuestionPrompt');
    if (quizQuestionPrompt) quizQuestionPrompt.textContent = isJa ? '一致する日本語を選んでください' : 'Select the matching Japanese word';
    const btnQuizNextLabel = document.getElementById('btnQuizNextLabel');
    if (btnQuizNextLabel) btnQuizNextLabel.textContent = isJa ? '次の問題へ' : 'Next';
    const btnQuizSkip = document.getElementById('btnQuizSkip');
    if (btnQuizSkip) btnQuizSkip.textContent = isJa ? 'スキップ →' : 'Skip →';
    const quizExampleBadge = document.getElementById('quizExampleBadge');
    if (quizExampleBadge) quizExampleBadge.textContent = isJa ? '例文' : 'Example';
    const btnQuizExTransLabel = document.getElementById('btnQuizExampleTransLabel');
    if (btnQuizExTransLabel) btnQuizExTransLabel.textContent = isJa ? '訳' : 'Trans';
    const multiLabel = document.getElementById('multilingualToggleLabel');
    if (multiLabel) multiLabel.textContent = isJa ? 'ヒント表示' : 'Show Hints';
    if (typeof updateQuizSetupUI === 'function') updateQuizSetupUI();

    // 10. Mylist View
    const mylistHeaderTitle = document.getElementById('mylistHeaderTitle');
    if (mylistHeaderTitle) {
      if (lang === 'ja') mylistHeaderTitle.textContent = 'マイリスト';
      else if (lang === 'zh_TW' || lang === 'zh_HK') mylistHeaderTitle.textContent = '我的清單';
      else if (lang === 'zh_CN') mylistHeaderTitle.textContent = '我的清单';
      else if (lang === 'ko') mylistHeaderTitle.textContent = '마이 리스트';
      else if (lang === 'fr') mylistHeaderTitle.textContent = 'Ma liste';
      else if (lang === 'es') mylistHeaderTitle.textContent = 'Mi lista';
      else if (lang === 'de') mylistHeaderTitle.textContent = 'Meine Liste';
      else if (lang === 'id') mylistHeaderTitle.textContent = 'Daftar Saya';
      else if (lang === 'vi') mylistHeaderTitle.textContent = 'Danh sách của tôi';
      else if (lang === 'th') mylistHeaderTitle.textContent = 'รายการของฉัน';
      else mylistHeaderTitle.textContent = 'My List';
    }
    const btnToggleFoldersLabel = document.getElementById('btnToggleMylistFoldersLabel');
    if (btnToggleFoldersLabel) {
      if (lang === 'ja') btnToggleFoldersLabel.textContent = 'フォルダ';
      else if (lang === 'zh_TW' || lang === 'zh_HK') btnToggleFoldersLabel.textContent = '資料夾';
      else if (lang === 'zh_CN') btnToggleFoldersLabel.textContent = '文件夹';
      else if (lang === 'ko') btnToggleFoldersLabel.textContent = '폴더';
      else if (lang === 'fr') btnToggleFoldersLabel.textContent = 'Dossiers';
      else if (lang === 'es') btnToggleFoldersLabel.textContent = 'Carpetas';
      else if (lang === 'de') btnToggleFoldersLabel.textContent = 'Ordner';
      else if (lang === 'id') btnToggleFoldersLabel.textContent = 'Folder';
      else if (lang === 'vi') btnToggleFoldersLabel.textContent = 'Thư mục';
      else if (lang === 'th') btnToggleFoldersLabel.textContent = 'โฟลเดอร์';
      else btnToggleFoldersLabel.textContent = 'Folders';
    }
    const mylistFolderSectionTitle = document.getElementById('mylistFolderSectionTitle');
    if (mylistFolderSectionTitle) {
      if (lang === 'ja') mylistFolderSectionTitle.textContent = '📁 フォルダを選択';
      else if (lang === 'zh_TW' || lang === 'zh_HK') mylistFolderSectionTitle.textContent = '📁 選擇資料夾';
      else if (lang === 'zh_CN') mylistFolderSectionTitle.textContent = '📁 选择文件夹';
      else if (lang === 'ko') mylistFolderSectionTitle.textContent = '📁 폴더 선택';
      else if (lang === 'fr') mylistFolderSectionTitle.textContent = '📁 Choisir un dossier';
      else if (lang === 'es') mylistFolderSectionTitle.textContent = '📁 Elegir carpeta';
      else if (lang === 'de') mylistFolderSectionTitle.textContent = '📁 Ordner wählen';
      else if (lang === 'id') mylistFolderSectionTitle.textContent = '📁 Pilih Folder';
      else if (lang === 'vi') mylistFolderSectionTitle.textContent = '📁 Chọn thư mục';
      else if (lang === 'th') mylistFolderSectionTitle.textContent = '📁 เลือกโฟลเดอร์';
      else mylistFolderSectionTitle.textContent = '📁 Select Folder';
    }
    const btnCreateMylistLabel = document.getElementById('btnCreateMylistFolderLabel');
    if (btnCreateMylistLabel) {
      if (lang === 'ja') btnCreateMylistLabel.textContent = '+ 新規フォルダ';
      else if (lang === 'zh_TW' || lang === 'zh_HK') btnCreateMylistLabel.textContent = '+ 新增資料夾';
      else if (lang === 'zh_CN') btnCreateMylistLabel.textContent = '+ 新建文件夹';
      else if (lang === 'ko') btnCreateMylistLabel.textContent = '+ 새 폴더';
      else if (lang === 'fr') btnCreateMylistLabel.textContent = '+ Nouveau dossier';
      else if (lang === 'es') btnCreateMylistLabel.textContent = '+ Nueva carpeta';
      else if (lang === 'de') btnCreateMylistLabel.textContent = '+ Neuer Ordner';
      else if (lang === 'id') btnCreateMylistLabel.textContent = '+ Folder Baru';
      else if (lang === 'vi') btnCreateMylistLabel.textContent = '+ Thư mục mới';
      else if (lang === 'th') btnCreateMylistLabel.textContent = '+ สร้างโฟลเดอร์';
      else btnCreateMylistLabel.textContent = '+ New Folder';
    }
    const btnStudyMylist = document.getElementById('btnStudyMylist');
    const btnStudyMylistLabel = document.getElementById('btnStudyMylistLabel');
    if (btnStudyMylistLabel) {
      let labelText = '練習カード';
      let titleText = '練習カードで学習する';
      if (lang === 'ja') {
        labelText = '練習カード';
        titleText = '練習カードで学習する';
      } else if (lang === 'zh_TW' || lang === 'zh_HK') {
        labelText = '練習卡片';
        titleText = '使用練習卡片學習';
      } else if (lang === 'zh_CN') {
        labelText = '练习卡片';
        titleText = '使用练习卡片学习';
      } else if (lang === 'ko') {
        labelText = '연습 카드';
        titleText = '연습 카드로 학습하기';
      } else if (lang === 'fr') {
        labelText = 'Cartes';
        titleText = 'Pratiquer avec les cartes mémoire';
      } else {
        labelText = 'Study Cards';
        titleText = 'Practice with flashcards';
      }
      btnStudyMylistLabel.textContent = labelText;
      if (btnStudyMylist) btnStudyMylist.setAttribute('title', titleText);
    }
    const btnTestMylistLabel = document.getElementById('btnTestMylistLabel');
    if (btnTestMylistLabel) {
      if (lang === 'ja') btnTestMylistLabel.textContent = 'テスト';
      else if (lang === 'zh_TW' || lang === 'zh_HK') btnTestMylistLabel.textContent = '測驗';
      else if (lang === 'zh_CN') btnTestMylistLabel.textContent = '测验';
      else if (lang === 'ko') btnTestMylistLabel.textContent = '테스트';
      else if (lang === 'fr') btnTestMylistLabel.textContent = 'Test';
      else btnTestMylistLabel.textContent = 'Test';
    }

    // Mylist Sort Toolbar Translations
    const labelMylistSort = document.getElementById('labelMylistSort');
    if (labelMylistSort) {
      if (lang === 'ja') labelMylistSort.textContent = '並び替え:';
      else if (lang === 'zh_TW' || lang === 'zh_HK') labelMylistSort.textContent = '排序方式:';
      else if (lang === 'zh_CN') labelMylistSort.textContent = '排序方式:';
      else if (lang === 'ko') labelMylistSort.textContent = '정렬:';
      else if (lang === 'fr') labelMylistSort.textContent = 'Trier par :';
      else labelMylistSort.textContent = 'Sort by:';
    }
    const selectMylistSort = document.getElementById('selectMylistSort');
    if (selectMylistSort) {
      const optNewest = selectMylistSort.querySelector('option[value="newest"]');
      const optOldest = selectMylistSort.querySelector('option[value="oldest"]');
      const optGojuon = selectMylistSort.querySelector('option[value="gojuon"]');
      const optUnlearned = selectMylistSort.querySelector('option[value="unlearned"]');
      const optRandom = selectMylistSort.querySelector('option[value="random"]');

      if (lang === 'ja') {
        if (optNewest) optNewest.textContent = '追加が新しい順';
        if (optOldest) optOldest.textContent = '追加が古い順';
        if (optGojuon) optGojuon.textContent = '五十音順（あ〜ん）';
        if (optUnlearned) optUnlearned.textContent = '未暗記優先（復習）';
        if (optRandom) optRandom.textContent = 'ランダム';
      } else if (lang === 'zh_TW' || lang === 'zh_HK') {
        if (optNewest) optNewest.textContent = '由新到舊（最新）';
        if (optOldest) optOldest.textContent = '由舊到新（最早）';
        if (optGojuon) optGojuon.textContent = '五十音順（あ〜ん）';
        if (optUnlearned) optUnlearned.textContent = '尚未掌握優先（複習）';
        if (optRandom) optRandom.textContent = '隨機順序';
      } else if (lang === 'zh_CN') {
        if (optNewest) optNewest.textContent = '由新到旧（最新）';
        if (optOldest) optOldest.textContent = '由旧到新（最早）';
        if (optGojuon) optGojuon.textContent = '五十音顺序（あ〜ん）';
        if (optUnlearned) optUnlearned.textContent = '尚未掌握优先（复习）';
        if (optRandom) optRandom.textContent = '随机顺序';
      } else if (lang === 'ko') {
        if (optNewest) optNewest.textContent = '최신 추가순';
        if (optOldest) optOldest.textContent = '오래된 순';
        if (optGojuon) optGojuon.textContent = '오십음도순 (あ〜ん)';
        if (optUnlearned) optUnlearned.textContent = '미암기 우선 (복습)';
        if (optRandom) optRandom.textContent = '무작위 (랜덤)';
      } else if (lang === 'fr') {
        if (optNewest) optNewest.textContent = 'Plus récents d\'abord';
        if (optOldest) optOldest.textContent = 'Plus anciens d\'abord';
        if (optGojuon) optGojuon.textContent = 'Ordre alphabétique (あ〜ん)';
        if (optUnlearned) optUnlearned.textContent = 'Non mémorisés d\'abord';
        if (optRandom) optRandom.textContent = 'Aléatoire';
      } else {
        if (optNewest) optNewest.textContent = 'Newest First';
        if (optOldest) optOldest.textContent = 'Oldest First';
        if (optGojuon) optGojuon.textContent = 'Japanese A-Z (あ〜ん)';
        if (optUnlearned) optUnlearned.textContent = 'Needs Review (Unlearned)';
        if (optRandom) optRandom.textContent = 'Shuffle / Random';
      }
    }

    // 11. Side Drawer Menu
    const drawerMenuLabel = document.getElementById('drawerMenuLabel');
    if (drawerMenuLabel) drawerMenuLabel.textContent = isJa ? 'メニュー' : 'Navigation Menu';
    const drawerPortalHomeLabel = document.getElementById('drawerPortalHomeLabel');
    if (drawerPortalHomeLabel) drawerPortalHomeLabel.textContent = isJa ? 'ホームに戻る' : 'Back to Home';
    const drawerHomeLabel = document.getElementById('drawerHomeLabel');
    if (drawerHomeLabel) drawerHomeLabel.textContent = isJa ? 'フラッシュカード' : 'Flashcards';
    const drawerMylistLabel = document.getElementById('drawerMylistLabel');
    if (drawerMylistLabel) drawerMylistLabel.textContent = isJa ? 'マイリスト' : 'My List';
    const drawerQuizLabel = document.getElementById('drawerQuizLabel');
    if (drawerQuizLabel) {
      if (lang === 'ja') drawerQuizLabel.textContent = 'テスト';
      else if (lang === 'zh_TW' || lang === 'zh_HK') drawerQuizLabel.textContent = '測驗 / 考試';
      else if (lang === 'zh_CN') drawerQuizLabel.textContent = '测验 / 考试';
      else if (lang === 'ko') drawerQuizLabel.textContent = '퀴즈 / 테스트';
      else if (lang === 'fr') drawerQuizLabel.textContent = 'Quiz / Test';
      else drawerQuizLabel.textContent = 'Quiz / Test';
    }
    const drawerHelpBtnText = document.getElementById('drawerHelpBtnText');
    if (drawerHelpBtnText) {
      if (lang === 'ja') drawerHelpBtnText.textContent = '使い方ガイド';
      else if (lang === 'zh_TW' || lang === 'zh_HK') drawerHelpBtnText.textContent = '使用指南';
      else if (lang === 'zh_CN') drawerHelpBtnText.textContent = '使用指南';
      else if (lang === 'ko') drawerHelpBtnText.textContent = '이용 가이드';
      else if (lang === 'fr') drawerHelpBtnText.textContent = 'Guide d\'utilisation';
      else drawerHelpBtnText.textContent = 'Help Guide';
    }
    const drawerLangLabel = document.getElementById('drawerLangLabel');
    if (drawerLangLabel) drawerLangLabel.textContent = isJa ? '母国語設定' : 'Native Language';
    const drawerStudentLabel = document.getElementById('drawerStudentLabel');
    if (drawerStudentLabel) drawerStudentLabel.textContent = isJa ? '生徒アカウント' : 'Student Account';
    const drawerHelpLabel = document.getElementById('drawerHelpLabel');
    if (drawerHelpLabel) drawerHelpLabel.textContent = isJa ? 'ヘルプ・ガイド' : 'Help & Guide';

    // Update student badge in top header
    const headerStudentBadge = document.getElementById('headerStudentBadge');
    if (headerStudentBadge) {
      if (currentStudent) {
        const isDirectTeacher = (currentStudent.id === 'haku' || currentStudent.id === 'admin');
        const isEffectiveTeacher = (window.AppAuth && typeof window.AppAuth.isTeacher === 'function')
          ? window.AppAuth.isTeacher()
          : isDirectTeacher;
        if (isEffectiveTeacher) {
          headerStudentBadge.textContent = isDirectTeacher ? 'ハク先生' : `先生 → ${currentStudent.name}`;
        } else {
          headerStudentBadge.textContent = isJa ? `生徒: ${currentStudent.name}` : `Student: ${currentStudent.name}`;
        }
      } else {
        headerStudentBadge.textContent = isJa ? '生徒: ゲスト' : 'Student: Guest';
      }
    }

    // 12. Re-render folder overview & units with updated bilingual titles
    if (typeof renderFolderOverview === 'function') {
      renderFolderOverview();
    }
    if (typeof renderSidebarFolderTree === 'function' && !sidebarSearchQuery) {
      renderSidebarFolderTree();
    }
    // Update active study metadata (header bar itself stays permanently hidden)
    const activeSecEl = document.getElementById('activeStudySectionName');
    const activeFoldEl = document.getElementById('activeStudyFolderName');
    if (activeSecEl && typeof FOLDER_CONFIGS !== 'undefined') {
      const fc = FOLDER_CONFIGS.find(f => f.id === currentFolder);
      if (currentSection !== 'all') {
        const secInfo = getCatalogSection(currentSection);
        const rawSecTitle = secInfo ? secInfo.title : `単元${currentSection}`;
        const biTitle = getBilingualSectionTitle(currentSection, rawSecTitle, lang);
        activeSecEl.textContent = biTitle;
        if (quizScope === 'current') quizScopeDetails = { type: 'current', id: currentSection, title: biTitle };
        const mobLbl = document.getElementById('mobileFolderToggleLabel');
        if (mobLbl && currentNavLevel === 'study') mobLbl.textContent = biTitle;
      } else if (fc) {
        const biFoldTitle = `${getBilingualFolderTitle(fc, lang)} (${isJa ? '全単元' : 'All Units'})`;
        activeSecEl.textContent = biFoldTitle;
        if (quizScope === 'folder') quizScopeDetails = { type: 'folder', id: currentFolder, title: biFoldTitle };
        const mobLbl = document.getElementById('mobileFolderToggleLabel');
        if (mobLbl && currentNavLevel === 'study') mobLbl.textContent = biFoldTitle;
      }
      if (activeFoldEl && fc) {
        activeFoldEl.textContent = getBilingualFolderTitle(fc, lang);
      }
    }
    if (typeof updateQuizSetupUI === 'function') updateQuizSetupUI();
  }

  // --- Data Loading & Persistence ---
  // --- Data Loading & Persistence ---
  function initData() {
    // Master data version check to ensure newly added cards & furigana updates are immediately visible
    const savedVersion = localStorage.getItem('haku_vocab_version');

    // 🛡️ Active Auto-Heal: Purge/clean any cards in localStorage where meaning was polluted with "vs" distinction
    ['haku_all_custom_cards', 'haku_permanent_custom_archive', 'haku_vocab_data'].forEach(storageKey => {
      try {
        let items = JSON.parse(localStorage.getItem(storageKey) || '[]');
        if (Array.isArray(items) && items.length > 0) {
          let modified = false;
          items = items.map(c => {
            if (!c || !c.meaning) return c;
            let changed = false;
            for (const langKey of Object.keys(c.meaning)) {
              const val = c.meaning[langKey];
              if (typeof val === 'string' && (/\bvs\b|【使い分け】/i.test(val))) {
                if (!c.related || c.related === c.reading || c.related === '重要表現') {
                  c.related = val;
                } else if (!c.related.includes(val)) {
                  c.related = `${val}\n${c.related}`;
                }
                c.meaning[langKey] = (c.meaning.en && !/\bvs\b/i.test(c.meaning.en)) ? c.meaning.en : (c.word || '');
                changed = true;
              }
            }
            if (changed) modified = true;
            return c;
          });
          // Also purge old custom card duplicates for student 0027 and 0028
          if (window.CLASS_0027_IDS && window.CLASS_0027_IDS.length > 0) {
            const beforeLen = items.length;
            items = items.filter(c => !(c && c.studentId === '0027' && typeof c.id === 'string' && !c.id.startsWith('class_word_0027_')));
            if (items.length !== beforeLen) modified = true;
          }
          if (window.CLASS_0028_IDS && window.CLASS_0028_IDS.length > 0) {
            const beforeLen = items.length;
            items = items.filter(c => !(c && c.studentId === '0028' && typeof c.id === 'string' && !c.id.startsWith('class_word_0028_')));
            if (items.length !== beforeLen) modified = true;
          }
          if (modified) {
            safeLocalStorageSet(storageKey, JSON.stringify(items));
          }
        }
      } catch (e) {}
    });

    const seedCards = window.INITIAL_VOCAB_DATA || [];
    const seedCardMap = new Map();
    seedCards.forEach(c => seedCardMap.set(c.id, c));

    // Load and preserve ALL custom cards across all students (strictly excluding seed/curriculum cards)
    let allCustomCards = [];
    try {
      const fromArchive = JSON.parse(safeLocalStorageGet('haku_permanent_custom_archive') || '[]');
      if (Array.isArray(fromArchive)) {
        fromArchive.forEach(c => {
          if (c && c.id && !seedCardMap.has(c.id) && c.section_num === undefined && isCustomCardId(c.id)) {
            allCustomCards.push(c);
          }
        });
      }
    } catch(e) {}
    try {
      const fromAll = JSON.parse(safeLocalStorageGet('haku_all_custom_cards') || '[]');
      if (Array.isArray(fromAll)) {
        fromAll.forEach(c => {
          if (c && c.id && !seedCardMap.has(c.id) && c.section_num === undefined && isCustomCardId(c.id)) {
            if (!allCustomCards.find(existing => existing.id === c.id)) {
              allCustomCards.push(c);
            }
          }
        });
      }
    } catch(e) {}

    const savedVocab = localStorage.getItem('haku_vocab_data');
    if (savedVocab) {
      try {
        const oldList = JSON.parse(savedVocab);
        oldList.forEach(c => {
          if (c && c.id && !seedCardMap.has(c.id) && c.section_num === undefined && isCustomCardId(c.id)) {
            if (!allCustomCards.find(existing => existing.id === c.id)) {
              allCustomCards.push(c);
            }
          }
        });
      } catch (e) {}
    }

    // 1c. Also absorb any custom cards & JLPT savedVocab from UserProgress / JLPT pages
    try {
      const activeSid = localStorage.getItem('haku_current_student_id') || 'guest';
      const studentKeysToCheck = Array.from(new Set([activeSid, 'guest']));
      studentKeysToCheck.forEach(sid => {
        const removedSet = new Set(JSON.parse(localStorage.getItem(`haku_removed_ids_${sid}`) || '[]'));
        const stCustom = JSON.parse(safeLocalStorageGet(`haku_custom_cards_${sid}`) || '[]');
        if (Array.isArray(stCustom)) {
          stCustom.forEach(c => {
            if (c && c.id && c.word && !removedSet.has(c.id) && !removedSet.has(c.word) && !seedCardMap.has(c.id) && c.section_num === undefined && isCustomCardId(c.id)) {
              if (!allCustomCards.find(existing => existing.id === c.id)) {
                allCustomCards.push({ ...c, isCustom: true });
              }
            }
          });
        }
        const progRaw = localStorage.getItem(`jlpt_progress_${sid}`);
        if (progRaw) {
          const prog = JSON.parse(progRaw);
          if (prog && Array.isArray(prog.savedVocab)) {
            prog.savedVocab.forEach(v => {
              if (!v || !v.word || removedSet.has(v.word) || (v.id && removedSet.has(v.id))) return;
              const existingByWord = allCustomCards.find(existing => existing.word === v.word || existing.id === v.id);
              if (!existingByWord) {
                const cId = v.cardId || v.id || `card_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
                if (isCustomCardId(cId) && !seedCardMap.has(cId)) {
                  const mStr = v.meaning || v.word;
                  const safeJa = /[\uAC00-\uD7AF]/.test(mStr) ? v.word : mStr;
                  allCustomCards.push({
                    id: cId,
                    word: v.word,
                    reading: v.reading || '',
                    category: v.level || 'JLPT',
                    level: v.level || 'JLPT',
                    meaning: { en: mStr, ja: safeJa, zh_TW: mStr, zh_CN: mStr, ko: mStr, zh_HK: mStr, fr: mStr },
                    example: {
                      ja: v.exampleJa || '',
                      en: v.exampleNative || '',
                      zh_TW: v.exampleNative || '',
                      zh_CN: v.exampleNative || '',
                      ko: v.exampleNative || '',
                      zh_HK: v.exampleNative || '',
                      fr: v.exampleNative || ''
                    },
                    studentId: sid,
                    isCustom: true,
                    source: v.source || 'jlpt',
                    createdAt: v.addedAt ? (new Date(v.addedAt).getTime() || Date.now()) : Date.now()
                  });
                }
              }
            });
          }
        }
      });
    } catch (e) {}

    // Ensure Midori's card_1791393927923_pd4xbi and Arun's new cards are present in custom pool
    const ensureCustomCard = (card) => {
      const idx = allCustomCards.findIndex(c => c.id === card.id);
      if (idx >= 0) allCustomCards[idx] = { ...allCustomCards[idx], ...card };
      else allCustomCards.push(card);
    };

    ensureCustomCard({
      id: 'card_1791393927923_pd4xbi',
      word: '先延ばし',
      reading: 'さきのばし',
      category: '授業で習った言葉',
      studentId: '0012',
      isCustom: true,
      meaning: {
        en: 'procrastination / putting things off',
        ja: '先延ばし',
        zh_TW: '拖延 / 延期',
        zh_CN: '拖延 / 延期',
        ko: '미루기 / 연기',
        zh_HK: '拖延 / 推遲',
        fr: 'procrastination / remise à plus tard'
      },
      example: {
        ja: 'A: <ruby>嫌<rt>いや</rt></ruby>なことをつい<ruby>先延<rt>さきの</rt></ruby>ばしにしてしまいます。<br/>B: <ruby>先延<rt>さきの</rt></ruby>ばしにすると、<ruby>後<rt>あと</rt></ruby>でさらに<ruby>大変<rt>たいへん</rt></ruby>になりますよ。',
        en: "A: I tend to put off things I dislike doing.<br/>B: If you procrastinate, it gets even harder later on.",
        zh_TW: 'A: 我總是忍不住把討厭的事拖延下去。<br/>B: 如果拖延的話，之後會變得更加麻煩喔。',
        zh_CN: 'A: 我总是忍不住把讨厌的事拖延下去。<br/>B: 如果拖延的话，之后会变得更加麻烦哦。',
        ko: 'A: 싫은 일을 자꾸 뒤로 미루게 돼요.<br/>B: 미루면 나중에 더 힘들어져요.',
        zh_HK: 'A: 我成日都忍唔住將討厭嘅事拖延落去。<br/>B: 如果拖延嘅話，之後會仲更加麻煩㗎。',
        fr: "A: J'ai tendance à remettre à plus tard les choses que je n'aime pas.<br/>B: Si vous procrastinez, ce sera encore plus difficile par la suite."
      },
      related: '先延ばしにする（授業の重要表現）'
    });

    ensureCustomCard({
      id: 'card_arun_houritsu',
      word: '法律',
      reading: 'ほうりつ',
      category: '授業で習った言葉',
      studentId: '0023',
      isCustom: true,
      meaning: {
        en: 'law / statute',
        ja: '法律',
        zh_TW: '法律',
        zh_CN: '法律',
        ko: '법률',
        zh_HK: '法律',
        fr: 'loi / législation'
      },
      example: {
        ja: 'A: <ruby>社会<rt>しゃかい</rt></ruby>のルールとして<ruby>法律<rt>ほうりつ</rt></ruby>を<ruby>守<rt>まも</rt></ruby>ることはとても<ruby>大切<rt>たいせつ</rt></ruby>です。<br/>B: はい、どんな<ruby>場合<rt>ばあい</rt></ruby>でも<ruby>法律<rt>ほうりつ</rt></ruby>に<ruby>基<rt>もと</rt></ruby>づいて<ruby>行動<rt>こうどう</rt></ruby>すべきですね。',
        en: 'A: Obeying the law as a social rule is very important.<br/>B: Yes, we should always act in accordance with the law.',
        zh_TW: 'A: 遵守法律作為社會規則是非常重要的。<br/>B: 是的，無論在任何情況下都應當依據法律行事。',
        zh_CN: 'A: 遵守法律作为社会规则是非常重要的。<br/>B: 是的，无论在任何情况下都应当依据法律行事。',
        ko: 'A: 사회 규칙으로서 법률을 지키는 것은 매우 중요합니다.<br/>B: 네, 어떤 경우라도 법률에 근거해 행동해야 하죠.',
        zh_HK: 'A: 遵守法律作為社會規則係非常重要嘅。<br/>B: 係呀，無論任何情況下都應該根據法律行事。',
        fr: 'A: Il est essentiel de respecter la loi comme règle sociale.<br/>B: Oui, nous devons toujours agir conformément à la loi.'
      },
      related: 'ほうりつ（授業の重要表現）'
    });

    ensureCustomCard({
      id: 'card_arun_koukai',
      word: '公開',
      reading: 'こうかい',
      category: '授業で習った言葉',
      studentId: '0023',
      isCustom: true,
      meaning: {
        en: 'opening to public / release / premiere',
        ja: '公開',
        zh_TW: '公開 / 上映',
        zh_CN: '公开 / 上映',
        ko: '공개 / 개봉',
        zh_HK: '公開 / 上映',
        fr: 'ouverture au public / sortie'
      },
      example: {
        ja: 'A: <ruby>楽<rt>たの</rt></ruby>しみにしていた<ruby>映画<rt>えいが</rt></ruby>が<ruby>来週<rt>らいしゅう</rt></ruby><ruby>公開<rt>こうかい</rt></ruby>されますね！<br/>B: ええ、<ruby>公開<rt>こうかい</rt></ruby><ruby>初日<rt>しょにち</rt></ruby>に<ruby>見<rt>み</rt></ruby>に<ruby>行<rt>い</rt></ruby>くつもりです。',
        en: "A: The movie I've been looking forward to will be released next week!<br/>B: Yes, I plan to go see it on opening day.",
        zh_TW: 'A: 期待已久的電影下週就要上映了呢！<br/>B: 是的，我打算在上映首日就去看。',
        zh_CN: 'A: 期待已久的电影下周就要上映了呢！<br/>B: 是的，我打算在上映首日就去看。',
        ko: 'A: 기대하던 영화가 다음 주에 개봉하네요!<br/>B: 네, 개봉 첫날에 보러 갈 생각이에요.',
        zh_HK: 'A: 好期待嗰部戲下個禮拜就上映喇！<br/>B: 係呀，我打算上映第一日就去睇。',
        fr: 'A: Le film que j\'attendais sort la semaine prochaine !<br/>B: Oui, je compte aller le voir dès le premier jour.'
      },
      related: 'こうかい（授業の重要表現）'
    });

    ensureCustomCard({
      id: 'card_arun_hikoukai',
      word: '非公開',
      reading: 'ひこうかい',
      category: '授業で習った言葉',
      studentId: '0023',
      isCustom: true,
      meaning: {
        en: 'private / confidential / unlisted',
        ja: '非公開',
        zh_TW: '不公開 / 私密',
        zh_CN: '不公开 / 私密',
        ko: '비공개',
        zh_HK: '唔公開 / 私人',
        fr: 'privé / confidentiel'
      },
      example: {
        ja: 'A: このミーティングの<ruby>内容<rt>ないよう</rt></ruby>は<ruby>完全<rt>かんぜん</rt></ruby>に<ruby>非公開<rt>ひこうかい</rt></ruby>ですか？<br/>B: はい、<ruby>関係者<rt>かんけいしゃ</rt></ruby><ruby>以外<rt>いがい</rt></ruby>には<ruby>非公開<rt>ひこうかい</rt></ruby>となっています。',
        en: 'A: Is the content of this meeting strictly confidential?<br/>B: Yes, it is kept private from everyone except authorized parties.',
        zh_TW: 'A: 這次會議的內容是完全不公開的嗎？<br/>B: 是的，除了相關人員之外一律不公開。',
        zh_CN: 'A: 这次会议的内容是完全不公开的吗？<br/>B: 是的，除了相关人员之外一律不公开。',
        ko: 'A: 이 미팅의 내용은 완전히 비공개인가요?<br/>B: 네, 관계자 이외에는 비공개로 되어 있습니다.',
        zh_HK: 'A: 呢個會議嘅內容係咪完全唔公開㗎？<br/>B: 係呀，除咗相關人員之外一律都係非公開嘅。',
        fr: 'A: Le contenu de cette réunion est-il totalement confidentiel ?<br/>B: Oui, il reste privé pour toute personne extérieure.'
      },
      related: 'ひこうかい（授業の重要表現）'
    });

    // Ensure all 16 of Midori-san's new curated cards are always loaded in custom pool
    if (typeof MIDORI_CURATED_CARDS !== 'undefined') {
      MIDORI_CURATED_CARDS.forEach(c => ensureCustomCard(c));
    }
    if (typeof DANIEL_CURATED_CARDS !== 'undefined') {
      DANIEL_CURATED_CARDS.forEach(c => ensureCustomCard(c));
    }
    if (typeof ELIIE_CURATED_CARDS !== 'undefined') {
      ELIIE_CURATED_CARDS.forEach(c => ensureCustomCard(c));
    }
    if (typeof ARUN_CURATED_CARDS !== 'undefined') {
      ARUN_CURATED_CARDS.forEach(c => ensureCustomCard(c));
    }

    // Auto-purge any corrupted cards or seed duplicates from custom pool
    const seenCustomIds = new Set();
    allCustomCards = allCustomCards.filter(c => {
      if (!c || !c.id || isStubCard(c) || isCorruptedCard(c)) return false;
      if (seedCardMap.has(c.id) || c.section_num !== undefined || !isCustomCardId(c.id)) return false;
      if (seenCustomIds.has(c.id)) return false;
      seenCustomIds.add(c.id);
      return true;
    });

    safeLocalStorageSet('haku_all_custom_cards', JSON.stringify(allCustomCards));
    safeLocalStorageSet('haku_permanent_custom_archive', JSON.stringify(allCustomCards));

    // Construct vocabList strictly: seed cards first, then custom cards (guaranteed 0 duplicates)
    const seenVocabIds = new Set();
    const finalVocabList = [];
    seedCards.forEach(c => {
      if (c && c.id && !seenVocabIds.has(c.id)) {
        seenVocabIds.add(c.id);
        finalVocabList.push(c);
      }
    });
    allCustomCards.forEach(c => {
      if (c && c.id && !seenVocabIds.has(c.id) && c.section_num === undefined) {
        seenVocabIds.add(c.id);
        finalVocabList.push(c);
      }
    });
    vocabList = finalVocabList;
    safeLocalStorageSet('haku_vocab_data', JSON.stringify(vocabList));

    if (savedVersion !== CURRENT_DATA_VERSION) {
      // Reload latest master list when version updates, while preserving edits & newly added ones
      if (!window.INITIAL_STUDENTS && window.AppAuth && typeof window.AppAuth.getStudents === 'function') {
        window.INITIAL_STUDENTS = window.AppAuth.getStudents();
      }
      const seedStudents = (window.AppAuth && typeof window.AppAuth.getStudents === 'function') 
        ? window.AppAuth.getStudents() 
        : (window.INITIAL_STUDENTS || []);
      const savedStudents = localStorage.getItem('haku_students');
      if (savedStudents) {
        try {
          const parsed = JSON.parse(savedStudents);
          const savedMap = new Map((Array.isArray(parsed) ? parsed : []).map(s => [s.id, s]));
          // Apply teacher's edited names/passcodes onto seed students, or fallback to seed
          students = seedStudents.map(seed => {
            const saved = savedMap.get(seed.id);
            return saved ? { ...seed, ...saved } : seed;
          });
          // Also include any new students added beyond seed
          const seedIds = new Set(seedStudents.map(s => s.id));
          const customExtra = (Array.isArray(parsed) ? parsed : []).filter(s => s && s.id && !seedIds.has(s.id) && !s.id.startsWith('student_'));
          students = [...students, ...customExtra];
        } catch (e) {
          students = seedStudents;
        }
      } else {
        students = seedStudents;
      }
      safeLocalStorageSet('haku_students', JSON.stringify(students));

      // Initialize per-student exact tab card mappings
      const CLASS_FOLDER_ID = 'folder_class_words';
      const CLASS_FOLDER_NAME = '授業で習った言葉';

      const STUDENT_DOC_RANGES = {
        '0012': [1, 289],      // みどりさん (289語 + 1追加語)
        '0011': [290, 498],    // Keyvinさん (209語)
        '0013': [499, 538],    // ななさん (40語)
        '0014': [539, 639],    // Danielさん (101語)
        '0015': [640, 873],    // Stephenさん (234語)
        '0016': [874, 1144],   // ジウンさん (271語)
        '0017': [1145, 1213],  // ハウンさん (69語)
        '0018': [1214, 1232],  // Justinさん (19語)
        '0019': [1233, 1314],  // ミンギさん (82語)
        '0020': [1315, 1397],  // Colinさん (83語)
        '0021': [1398, 1598],  // ともやさん (201語)
        '0022': [1599, 1602]   // 生徒22 (追加語彙)
      };

      const allStudentIds = Array.from(new Set([
        ...Object.keys(STUDENT_DOC_RANGES),
        ...students.map(s => s.id),
        '0027',
        '0028',
        '0023',
        '0013',
        '0010',
        'guest'
      ]));
      allStudentIds.forEach(stId => {
        const key = `haku_mylist_${stId}`;
        const foldersKey = `haku_mylist_folders_${stId}`;
        const mapKey = `haku_mylist_card_map_${stId}`;

        // Ensure "授業で習った言葉" folder exists
        let stFolders = [];
        try { stFolders = JSON.parse(localStorage.getItem(foldersKey) || '[]'); } catch (e) { stFolders = []; }
        if (!stFolders.find(f => f.id === CLASS_FOLDER_ID)) {
          stFolders.unshift({ id: CLASS_FOLDER_ID, name: CLASS_FOLDER_NAME });
          safeLocalStorageSet(foldersKey, JSON.stringify(stFolders));
        }
        // Preserve all existing student cards and add all tagged class words (Non-destructive union)
        let stSet = [];
        try { stSet = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { stSet = []; }
        let stMap = {};
        try { stMap = JSON.parse(localStorage.getItem(mapKey) || '{}'); } catch (e) { stMap = {}; }
        if (!stMap || typeof stMap !== 'object' || Array.isArray(stMap)) stMap = {};

        const cleanedStudentIds = (Array.isArray(stSet) ? stSet : [])
          .map(x => (x && typeof x === 'object' && typeof x.id === 'string') ? x.id : x)
          .filter(x => typeof x === 'string');
        const finalStudentSet = new Set(cleanedStudentIds);
        const studentCardIds = new Set();

        // 1. Auto-discover all cards tagged for this student from CLASS_VOCAB_DATA
        (window.CLASS_VOCAB_DATA || []).forEach(c => {
          if (c && c.id && (c.studentId === stId || (Array.isArray(c.studentIds) && c.studentIds.includes(stId)))) {
            studentCardIds.add(c.id);
          }
        });

        // 2. Legacy student doc ranges fallback
        const range = STUDENT_DOC_RANGES[stId];
        if (range) {
          const [startNum, endNum] = range;
          for (let num = startNum; num <= endNum; num++) {
            studentCardIds.add(`class_word_${String(num).padStart(4, '0')}`);
          }
        }

        // 3. Fallbacks for curated cards
        if (stId === '0028') {
          finalStudentSet.forEach(id => {
            if (typeof id === 'string' && id.startsWith('card_') && !id.startsWith('class_word_0028_')) {
              finalStudentSet.delete(id);
              delete stMap[id];
            }
          });
          const ids0028 = window.CLASS_0028_IDS || (window.CLASS_VOCAB_DATA || []).filter(c => c && c.studentId === '0028').map(c => c.id);
          ids0028.forEach(cId => {
            studentCardIds.add(cId);
            finalStudentSet.add(cId);
            stMap[cId] = CLASS_FOLDER_ID;
          });
        }
        if (stId === '0027') {
          finalStudentSet.forEach(id => {
            if (typeof id === 'string' && id.startsWith('card_') && !id.startsWith('class_word_0027_')) {
              finalStudentSet.delete(id);
              delete stMap[id];
            }
          });
          const ids0027 = window.CLASS_0027_IDS || (window.CLASS_VOCAB_DATA || []).filter(c => c && c.studentId === '0027').map(c => c.id);
          ids0027.forEach(cId => {
            studentCardIds.add(cId);
            finalStudentSet.add(cId);
            stMap[cId] = CLASS_FOLDER_ID;
          });
        }
        if (stId === '0023') {
          const arunIds = window.CLASS_ARUN_IDS || (typeof ARUN_CLASS_WORD_IDS !== 'undefined' ? ARUN_CLASS_WORD_IDS : []);
          arunIds.forEach(cId => studentCardIds.add(cId));
          if (typeof ARUN_NEW_CARD_IDS !== 'undefined') {
            ARUN_NEW_CARD_IDS.forEach(cId => studentCardIds.add(cId));
          }
        }
        if (stId === '0012') {
          studentCardIds.add('card_1791393927923_pd4xbi');
          if (typeof MIDORI_NEW_CARD_IDS !== 'undefined') {
            MIDORI_NEW_CARD_IDS.forEach(id => studentCardIds.add(id));
          }
        }
        if (stId === '0014' && typeof DANIEL_NEW_CARD_IDS !== 'undefined') {
          DANIEL_NEW_CARD_IDS.forEach(id => studentCardIds.add(id));
        }
        if (stId === '0010' && typeof ELIIE_NEW_CARD_IDS !== 'undefined') {
          ELIIE_NEW_CARD_IDS.forEach(id => studentCardIds.add(id));
        }

        // Add discovered cards and assign to class folder
        studentCardIds.forEach(cId => {
          finalStudentSet.add(cId);
          if (!stMap[cId]) {
            stMap[cId] = CLASS_FOLDER_ID;
          }
        });

        safeLocalStorageSet(key, JSON.stringify(Array.from(finalStudentSet)));
        safeLocalStorageSet(mapKey, JSON.stringify(stMap));
      });

      // Purge any corrupted cards from local storage across custom cards and student mylists
      try {
        let storedCustom = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]');
        if (Array.isArray(storedCustom)) {
          storedCustom = storedCustom.filter(c => !isCorruptedCard(c));
          safeLocalStorageSet('haku_all_custom_cards', JSON.stringify(storedCustom));
        }
        let storedVocab = JSON.parse(localStorage.getItem('haku_vocab_data') || '[]');
        if (Array.isArray(storedVocab)) {
          storedVocab = storedVocab.filter(c => !isCorruptedCard(c));
          safeLocalStorageSet('haku_vocab_data', JSON.stringify(storedVocab));
        }
      } catch(e) {}

      safeLocalStorageSet('haku_vocab_version', CURRENT_DATA_VERSION);
    }

    const activeSeedStudents = (window.AppAuth && typeof window.AppAuth.getStudents === 'function') 
      ? window.AppAuth.getStudents() 
      : (window.INITIAL_STUDENTS || []);
    const savedStudents = localStorage.getItem('haku_students');
    if (savedStudents) {
      try {
        const parsed = JSON.parse(savedStudents);
        const savedMap = new Map((Array.isArray(parsed) ? parsed : []).map(s => [s.id, s]));
        students = activeSeedStudents.map(seed => {
          const saved = savedMap.get(seed.id);
          return saved ? { ...seed, ...saved } : seed;
        });
        const seedIds = new Set(activeSeedStudents.map(s => s.id));
        const customExtra = (Array.isArray(parsed) ? parsed : []).filter(s => s && s.id && !seedIds.has(s.id) && !s.id.startsWith('student_'));
        students = [...students, ...customExtra];
      } catch (e) {
        students = activeSeedStudents;
      }
    } else {
      students = activeSeedStudents;
    }

    // Load active student session if stored
    const savedStudentId = localStorage.getItem('haku_current_student_id');
    if (savedStudentId === 'trial' && window.AppAuth && typeof window.AppAuth.isTrialMode === 'function' && window.AppAuth.isTrialMode()) {
      setStudent({
        id: 'trial',
        name: '体験',
        lang: (typeof window.AppAuth.getTrialLang === 'function') ? window.AppAuth.getTrialLang() : 'en',
        passcode: '',
        isTrial: true
      }, { fromExternalSync: true });
    } else if (savedStudentId) {
      const found = students.find(s => s.id === savedStudentId) || (window.AppAuth && window.AppAuth.getStudents().find(s => s.id === savedStudentId));
      if (found) {
        setStudent(found);
      }
    }

    // 現代若者言葉・推し活・SNSネットスラング辞書の統合（最優先ヒット・async dictionary_data.js 後着時の上書き保護付き）
    const mergeModernSlangIntoDict = () => {
      if (window.MODERN_SLANG_DATA && Array.isArray(window.MODERN_SLANG_DATA)) {
        if (window.DICT_DATA && Array.isArray(window.DICT_DATA)) {
          const slangKeys = new Set(window.MODERN_SLANG_DATA.map(s => s.w));
          window.DICT_DATA = [...window.MODERN_SLANG_DATA, ...window.DICT_DATA.filter(d => !slangKeys.has(d.w))];
        } else {
          window.DICT_DATA = [...window.MODERN_SLANG_DATA];
        }
      }
    };
    mergeModernSlangIntoDict();
    try {
      document.querySelectorAll('script[src*="dictionary_data.js"]').forEach((sc) => {
        if (!sc.__fcSlangMergeBound) {
          sc.__fcSlangMergeBound = true;
          sc.addEventListener('load', mergeModernSlangIntoDict);
        }
      });
    } catch (_) {}

    loadMylistForCurrentStudent();
    applyUiLanguage(currentLang);
    renderFolderOverview();
    initSidebarWordList();
    initLayoutMode();
    updateActiveDeck();
    renderAdminStudentList();
  }

  // --- Left Sidebar Wordbook & Unified Search with Inline Accordion ---
  // --- Left Sidebar Vertical Folders & Curriculum List (PC版: 縦の箇条書き) ---
  let sidebarSearchQuery = '';
  let expandedFolderIds = new Set(); // all closed by default; only one open at a time
  let expandedWordId = null; // Track currently expanded accordion item

  function initSidebarWordList() {
    renderSidebarContent();

    const topSearch = document.getElementById('globalTopSearchInput');
    const clearTopBtn = document.getElementById('btnClearTopSearch');

    if (topSearch) {
      topSearch.addEventListener('input', (e) => {
        sidebarSearchQuery = e.target.value.trim().toLowerCase();
        if (clearTopBtn) {
          clearTopBtn.classList.toggle('hidden', !sidebarSearchQuery);
        }
        renderSidebarContent();
      });

      // Show dropdown on focus if input has value
      topSearch.addEventListener('focus', () => {
        if (sidebarSearchQuery) {
          const dropdown = document.getElementById('searchDropdownContainer');
          if (dropdown) dropdown.classList.remove('hidden');
        }
      });
    }

    if (clearTopBtn) {
      clearTopBtn.addEventListener('click', () => {
        if (topSearch) topSearch.value = '';
        sidebarSearchQuery = '';
        clearTopBtn.classList.add('hidden');
        const dropdown = document.getElementById('searchDropdownContainer');
        if (dropdown) dropdown.classList.add('hidden');
        renderSidebarContent();

        // If the user was viewing a searched word card, return to folder overview
        if (isSearchStudyMode) {
          backToFolderOverview();
        }
      });
    }

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
      const topSearchContainer = document.getElementById('globalTopSearchInput')?.parentElement;
      const dropdown = document.getElementById('searchDropdownContainer');
      if (dropdown && topSearchContainer && !topSearchContainer.contains(e.target)) {
        dropdown.classList.add('hidden');
      }
    });

    // Connect sidebar shuffle button
    const btnShuffleSidebar = document.getElementById('btnShuffleAllSidebar');
    if (btnShuffleSidebar) {
      btnShuffleSidebar.addEventListener('click', () => {
        currentFolder = 'all';
        currentSection = 'all';
        const isJa = currentLang === 'ja';
        const allShufTitle = isJa ? '全単元 (全シャッフル)' : 'All Units (Shuffle All)';
        const secElS = document.getElementById('activeStudySectionName');
        const foldElS = document.getElementById('activeStudyFolderName');
        if (secElS) secElS.textContent = allShufTitle;
        if (foldElS) foldElS.textContent = isJa ? 'カリキュラム一覧' : 'Curriculum';
        quizScopeDetails = { type: 'current', id: 'all', title: allShufTitle };
        const mobLblS = document.getElementById('mobileFolderToggleLabel');
        if (mobLblS) mobLblS.textContent = allShufTitle;
        document.getElementById('folderOverviewPanel').classList.add('hidden');
        document.getElementById('unitListPanel').classList.add('hidden');
        document.getElementById('activeStudyHeader')?.classList.add('hidden');

        updateActiveDeck();
        activeDeck = shuffleArray(activeDeck);
        currentIndex = 0;
        renderCurrentCard();
      });
    }
  }

  // Smart dispatch: show vertical folders by default, or matched search words when searching
  function renderSidebarContent() {
    const rawQuery = (sidebarSearchQuery || '').trim();
    if (rawQuery) {
      renderUnifiedSearchResults(rawQuery);
    } else {
      const dropdown = document.getElementById('searchDropdownContainer');
      if (dropdown) dropdown.classList.add('hidden');
      renderSidebarFolderTree();
    }
  }

  // --- Filtering & Deck Navigation System ---
  let currentFolder = 'all'; // 'folder_1', 'folder_2', 'folder_3', 'folder_4'
  let currentSection = 'all'; // 1 to 43 or 'all'
  let currentNavLevel = 'folders'; // 'folders' (level 1), 'units' (level 2), 'study' (level 3)

  const FOLDER_CONFIGS = [
    {
      id: 'folder_1',
      title: 'N5 基本 1–10',
      desc: 'あいさつ・仕事・家族・もの・場所・位置・数字',
      range: [1, 10],
      badge: 'N5 ①',
      trans: {
        en: 'N5 Basics 1–10',
        zh_TW: 'N5 基礎 1–10',
        zh_CN: 'N5 基础 1–10',
        ko: 'N5 기초 1–10',
        zh_HK: 'N5 基礎 1–10',
        fr: 'N5 Bases 1–10',
        es: 'N5 Básico 1–10',
        de: 'N5 Grundlagen 1–10',
        id: 'N5 Dasar 1–10',
        vi: 'N5 Cơ bản 1–10',
        th: 'N5 พื้นฐาน 1–10'
      }
    },
    {
      id: 'folder_2',
      title: 'N5 時間・基本動詞 11–23',
      desc: '時間・食べ物・基本動詞①〜⑤・頻度・あいづち',
      range: [11, 23],
      badge: 'N5 ②',
      trans: {
        en: 'N5 Time & Basic Verbs 11–23',
        zh_TW: 'N5 時間與基本動詞 11–23',
        zh_CN: 'N5 时间与基本动词 11–23',
        ko: 'N5 시간·기본 동사 11–23',
        zh_HK: 'N5 時間同基本動詞 11–23',
        fr: 'N5 Temps & Verbes de base 11–23',
        es: 'N5 Tiempo y Verbos básicos 11–23',
        de: 'N5 Zeit & Grundverben 11–23',
        id: 'N5 Waktu & Verba Dasar 11–23',
        vi: 'N5 Thời gian & Động từ 11–23',
        th: 'N5 เวลาและคำกริยาพื้นฐาน 11–23'
      }
    },
    {
      id: 'folder_3',
      title: 'N5 形容詞・生活 24–33',
      desc: 'い/な形容詞・色・趣味・天気・お出かけ・駅・体調',
      range: [24, 33],
      badge: 'N5 ③',
      trans: {
        en: 'N5 Adjectives & Daily Life 24–33',
        zh_TW: 'N5 形容詞與生活 24–33',
        zh_CN: 'N5 形容词与生活 24–33',
        ko: 'N5 형용사·생활 24–33',
        zh_HK: 'N5 形容詞同生活 24–33',
        fr: 'N5 Adjectifs & Vie quotidienne 24–33',
        es: 'N5 Adjetivos y Vida diaria 24–33',
        de: 'N5 Adjektive & Alltag 24–33',
        id: 'N5 Kata Sifat & Kehidupan 24–33',
        vi: 'N5 Tính từ & Đời sống 24–33',
        th: 'N5 คำคุณศัพท์และชีวิตประจำวัน 24–33'
      }
    },
    {
      id: 'folder_4',
      title: 'N5 動詞活用 34–53',
      desc: 'て形①〜⑤・ない形①〜⑤・た形①〜⑤・可能形①〜⑤',
      range: [34, 53],
      badge: 'N5 ④',
      trans: {
        en: 'N5 Verb Forms 34–53',
        zh_TW: 'N5 動詞變化 34–53',
        zh_CN: 'N5 动词变化 34–53',
        ko: 'N5 동사 활용 34–53',
        zh_HK: 'N5 動詞變化 34–53',
        fr: 'N5 Conjugaisons 34–53',
        es: 'N5 Conjugaciones 34–53',
        de: 'N5 Verbformen 34–53',
        id: 'N5 Konjugasi 34–53',
        vi: 'N5 Chia động từ 34–53',
        th: 'N5 การผันกริยา 34–53'
      }
    },
    {
      id: 'folder_5',
      title: 'N5 総復習 54–64',
      desc: '街・道案内・N5総まとめ・カタカナ',
      range: [54, 64],
      badge: 'N5 完',
      trans: {
        en: 'N5 Review 54–64',
        zh_TW: 'N5 總複習 54–64',
        zh_CN: 'N5 总复习 54–64',
        ko: 'N5 총복습 54–64',
        zh_HK: 'N5 總複習 54–64',
        fr: 'N5 Révision 54–64',
        es: 'N5 Repaso 54–64',
        de: 'N5 Wiederholung 54–64',
        id: 'N5 Ulasan 54–64',
        vi: 'N5 Ôn tập 54–64',
        th: 'N5 ทบทวน 54–64'
      }
    },
    {
      id: 'folder_6',
      title: 'N4 本編 65–80',
      desc: '感情・授受・自他動詞・条件・受身・使役・敬語',
      range: [65, 80],
      badge: 'N4 ①',
      trans: {
        en: 'N4 Core 65–80',
        zh_TW: 'N4 主修 65–80',
        zh_CN: 'N4 主修 65–80',
        ko: 'N4 핵심 65–80',
        zh_HK: 'N4 主修 65–80',
        fr: 'N4 Essentiel 65–80',
        es: 'N4 Principal 65–80',
        de: 'N4 Hauptteil 65–80',
        id: 'N4 Inti 65–80',
        vi: 'N4 Trọng tâm 65–80',
        th: 'N4 เนื้อหาหลัก 65–80'
      }
    },
    {
      id: 'folder_7',
      title: 'N4 総復習 81–96',
      desc: 'N4 動詞・形容詞・名詞・副詞・カタカナ',
      range: [81, 96],
      badge: 'N4 完',
      trans: {
        en: 'N4 Review 81–96',
        zh_TW: 'N4 總複習 81–96',
        zh_CN: 'N4 总复习 81–96',
        ko: 'N4 총복습 81–96',
        zh_HK: 'N4 總複習 81–96',
        fr: 'N4 Révision 81–96',
        es: 'N4 Repaso 81–96',
        de: 'N4 Wiederholung 81–96',
        id: 'N4 Ulasan 81–96',
        vi: 'N4 Ôn tập 81–96',
        th: 'N4 ทบทวน 81–96'
      }
    }
  ];

  // Master Catalog of all 97 curriculum units (0 to 96) to guarantee 100% availability
  const MASTER_SECTIONS_CATALOG = [
    { num: 0, title: '授業のことば', folder_id: 'folder_1' },
    { num: 1, title: '基本フレーズ', folder_id: 'folder_1' },
    { num: 2, title: '仕事・職業', folder_id: 'folder_1' },
    { num: 3, title: '国・地名', folder_id: 'folder_1' },
    { num: 4, title: '人・家族', folder_id: 'folder_1' },
    { num: 5, title: '身の回りのもの', folder_id: 'folder_1' },
    { num: 6, title: '場所', folder_id: 'folder_1' },
    { num: 7, title: '動物', folder_id: 'folder_1' },
    { num: 8, title: '位置・方向', folder_id: 'folder_1' },
    { num: 9, title: '基本の数字', folder_id: 'folder_1' },
    { num: 10, title: '日付（月・日）', folder_id: 'folder_1' },
    { num: 11, title: '時間・時間帯', folder_id: 'folder_2' },
    { num: 12, title: '数え方', folder_id: 'folder_2' },
    { num: 13, title: 'いつ・時制', folder_id: 'folder_2' },
    { num: 14, title: '乗り物', folder_id: 'folder_2' },
    { num: 15, title: '食べ物・飲み物', folder_id: 'folder_2' },
    { num: 16, title: '基本動詞 ①', folder_id: 'folder_2' },
    { num: 17, title: '基本動詞 ②', folder_id: 'folder_2' },
    { num: 18, title: 'する動詞', folder_id: 'folder_2' },
    { num: 19, title: '頻度・期間', folder_id: 'folder_2' },
    { num: 20, title: '基本動詞 ③', folder_id: 'folder_2' },
    { num: 21, title: '基本動詞 ④', folder_id: 'folder_2' },
    { num: 22, title: '基本動詞 ⑤', folder_id: 'folder_2' },
    { num: 23, title: 'あいづち・接続詞', folder_id: 'folder_2' },
    { num: 24, title: 'い形容詞 ①', folder_id: 'folder_3' },
    { num: 25, title: 'い形容詞 ②', folder_id: 'folder_3' },
    { num: 26, title: 'な形容詞', folder_id: 'folder_3' },
    { num: 27, title: '色・味', folder_id: 'folder_3' },
    { num: 28, title: '趣味・スポーツ', folder_id: 'folder_3' },
    { num: 29, title: '季節・天気', folder_id: 'folder_3' },
    { num: 30, title: 'お出かけ', folder_id: 'folder_3' },
    { num: 31, title: '電車・駅', folder_id: 'folder_3' },
    { num: 32, title: 'からだ', folder_id: 'folder_3' },
    { num: 33, title: '病気・体調', folder_id: 'folder_3' },
    { num: 34, title: 'て形 ①', folder_id: 'folder_4' },
    { num: 35, title: 'て形 ②', folder_id: 'folder_4' },
    { num: 36, title: 'て形 ③', folder_id: 'folder_4' },
    { num: 37, title: 'て形 ④', folder_id: 'folder_4' },
    { num: 38, title: 'て形 ⑤', folder_id: 'folder_4' },
    { num: 39, title: 'ない形 ①', folder_id: 'folder_4' },
    { num: 40, title: 'ない形 ②', folder_id: 'folder_4' },
    { num: 41, title: 'ない形 ③', folder_id: 'folder_4' },
    { num: 42, title: 'ない形 ④', folder_id: 'folder_4' },
    { num: 43, title: 'ない形 ⑤', folder_id: 'folder_4' },
    { num: 44, title: 'た形 ①', folder_id: 'folder_4' },
    { num: 45, title: 'た形 ②', folder_id: 'folder_4' },
    { num: 46, title: 'た形 ③', folder_id: 'folder_4' },
    { num: 47, title: 'た形 ④', folder_id: 'folder_4' },
    { num: 48, title: 'た形 ⑤', folder_id: 'folder_4' },
    { num: 49, title: '可能形 ①', folder_id: 'folder_4' },
    { num: 50, title: '可能形 ②', folder_id: 'folder_4' },
    { num: 51, title: '可能形 ③', folder_id: 'folder_4' },
    { num: 52, title: '可能形 ④', folder_id: 'folder_4' },
    { num: 53, title: '可能形 ⑤', folder_id: 'folder_4' },
    { num: 54, title: '街・道案内', folder_id: 'folder_5' },
    { num: 55, title: 'こそあど・疑問詞', folder_id: 'folder_5' },
    { num: 56, title: '家・服・身の回り', folder_id: 'folder_5' },
    { num: 57, title: '自然・学習・趣味', folder_id: 'folder_5' },
    { num: 58, title: 'N5 動詞・形容詞', folder_id: 'folder_5' },
    { num: 59, title: 'N5 日常の名詞', folder_id: 'folder_5' },
    { num: 60, title: 'N5 時間・位置・人', folder_id: 'folder_5' },
    { num: 61, title: 'N5 会話フレーズ', folder_id: 'folder_5' },
    { num: 62, title: 'N5 頻出動詞・副詞', folder_id: 'folder_5' },
    { num: 63, title: 'N5 カタカナ ①', folder_id: 'folder_5' },
    { num: 64, title: 'N5 カタカナ ②', folder_id: 'folder_5' },
    { num: 65, title: '生活・送迎・様子', folder_id: 'folder_6' },
    { num: 66, title: '感情・トラブル', folder_id: 'folder_6' },
    { num: 67, title: '買い物・サイズ', folder_id: 'folder_6' },
    { num: 68, title: '授受・相手の家族', folder_id: 'folder_6' },
    { num: 69, title: '自動詞・他動詞 ①', folder_id: 'folder_6' },
    { num: 70, title: '自動詞・他動詞 ②', folder_id: 'folder_6' },
    { num: 71, title: '条件形（〜ば）', folder_id: 'folder_6' },
    { num: 72, title: '条件・逆接（のに）', folder_id: 'folder_6' },
    { num: 73, title: '目的・様態（〜そう）', folder_id: 'folder_6' },
    { num: 74, title: '意向形（〜よう）', folder_id: 'folder_6' },
    { num: 75, title: '目標・習慣', folder_id: 'folder_6' },
    { num: 76, title: '天気・手順・標識', folder_id: 'folder_6' },
    { num: 77, title: '伝聞・推量', folder_id: 'folder_6' },
    { num: 78, title: '受身形・歴史', folder_id: 'folder_6' },
    { num: 79, title: '使役形・許可', folder_id: 'folder_6' },
    { num: 80, title: '敬語（尊敬・謙譲）', folder_id: 'folder_6' },
    { num: 81, title: 'N4 動詞 ①（行動）', folder_id: 'folder_7' },
    { num: 82, title: 'N4 動詞 ②（思考）', folder_id: 'folder_7' },
    { num: 83, title: 'N4 形容詞・状態', folder_id: 'folder_7' },
    { num: 84, title: 'N4 名詞 ①（暮らし）', folder_id: 'folder_7' },
    { num: 85, title: 'N4 名詞 ②（社会）', folder_id: 'folder_7' },
    { num: 86, title: 'N4 名詞 ③（自然）', folder_id: 'folder_7' },
    { num: 87, title: 'N4 名詞 ④（人・抽象）', folder_id: 'folder_7' },
    { num: 88, title: 'N4 副詞・接続詞', folder_id: 'folder_7' },
    { num: 89, title: 'N4 お出かけ・体調', folder_id: 'folder_7' },
    { num: 90, title: 'N4 学校・仕事', folder_id: 'folder_7' },
    { num: 91, title: 'N4 気持ち・時間', folder_id: 'folder_7' },
    { num: 92, title: 'N4 数量・自然', folder_id: 'folder_7' },
    { num: 93, title: 'N4 動詞 ③（敬語・日常）', folder_id: 'folder_7' },
    { num: 94, title: 'N4 形容詞・副詞', folder_id: 'folder_7' },
    { num: 95, title: 'N4 接続・文法語', folder_id: 'folder_7' },
    { num: 96, title: 'N4 カタカナ', folder_id: 'folder_7' }
  ];

  function getCatalogSection(secNum) {
    const n = Number(secNum);
    const item = MASTER_SECTIONS_CATALOG.find(s => s.num === n);
    if (item) return item;
    if (window.SECTIONS_DATA && Array.isArray(window.SECTIONS_DATA)) {
      const fromWin = window.SECTIONS_DATA.find(s => Number(s.num) === n);
      if (fromWin) return fromWin;
    }
    if (window.SECTIONS && window.SECTIONS[secNum]) {
      return { num: n, title: window.SECTIONS[secNum] };
    }
    return { num: n, title: `単元${secNum}` };
  }

  // Multilingual translations for all 97 curriculum unit titles (0 to 96)
  const SECTION_TRANSLATIONS = {
    0: { en: "Classroom Words", zh_TW: "課堂用語", zh_CN: "课堂用语", ko: "수업 용어", zh_HK: "課堂用語", fr: "Mots de classe", es: "Palabras de clase", de: "Unterrichtswörter", id: "Kosakata Kelas", vi: "Từ vựng lớp học", th: "คำศัพท์ในห้องเรียน" },
    1: { en: "Basic Phrases", zh_TW: "基本短句", zh_CN: "基本短句", ko: "기본 표현", zh_HK: "基本短句", fr: "Phrases de base", es: "Frases básicas", de: "Grundphrasen", id: "Frasa Dasar", vi: "Mẫu câu cơ bản", th: "วลีพื้นฐาน" },
    2: { en: "Jobs & Roles", zh_TW: "職業與身分", zh_CN: "职业与身份", ko: "직업·신분", zh_HK: "職業與身分", fr: "Métiers", es: "Trabajos y oficios", de: "Berufe", id: "Pekerjaan", vi: "Nghề nghiệp", th: "อาชีพและงาน" },
    3: { en: "Countries & Cities", zh_TW: "國家與地名", zh_CN: "国家与地名", ko: "국가·지명", zh_HK: "國家與地名", fr: "Pays & Villes", es: "Países y ciudades", de: "Länder & Städte", id: "Negara & Kota", vi: "Quốc gia & Địa danh", th: "ประเทศและชื่อสถานที่" },
    4: { en: "People & Family", zh_TW: "人物與家人", zh_CN: "人物与家人", ko: "사람·가족", zh_HK: "人物與家人", fr: "Personnes & Famille", es: "Personas y familia", de: "Menschen & Familie", id: "Orang & Keluarga", vi: "Con người & Gia đình", th: "ผู้คนและครอบครัว" },
    5: { en: "Everyday Items", zh_TW: "隨身物品", zh_CN: "随身物品", ko: "주변 사물", zh_HK: "隨身物品", fr: "Objets du quotidien", es: "Objetos cotidianos", de: "Alltagsgegenstände", id: "Benda Sehari-hari", vi: "Đồ vật quanh ta", th: "สิ่งของรอบตัว" },
    6: { en: "Places", zh_TW: "場所", zh_CN: "场所", ko: "장소", zh_HK: "場所", fr: "Lieux", es: "Lugares", de: "Orte", id: "Tempat", vi: "Địa điểm", th: "สถานที่" },
    7: { en: "Animals", zh_TW: "動物", zh_CN: "动物", ko: "동물", zh_HK: "動物", fr: "Animaux", es: "Animales", de: "Tiere", id: "Hewan", vi: "Động vật", th: "สัตว์" },
    8: { en: "Positions", zh_TW: "位置與方向", zh_CN: "位置与方向", ko: "위치·방향", zh_HK: "位置與方向", fr: "Positions", es: "Posiciones y dirección", de: "Positionen & Richtung", id: "Posisi & Arah", vi: "Vị trí & Phương hướng", th: "ตำแหน่งและทิศทาง" },
    9: { en: "Numbers", zh_TW: "基本數字", zh_CN: "基本数字", ko: "기본 숫자", zh_HK: "基本數字", fr: "Nombres", es: "Números básicos", de: "Grundzahlen", id: "Angka Dasar", vi: "Số đếm cơ bản", th: "ตัวเลขพื้นฐาน" },
    10: { en: "Dates", zh_TW: "日期（月・日）", zh_CN: "日期（月・日）", ko: "날짜 (월·일)", zh_HK: "日期（月・日）", fr: "Dates", es: "Fechas (mes y día)", de: "Datum (Monat & Tag)", id: "Tanggal (Bulan & Hari)", vi: "Ngày tháng", th: "วันที่ (เดือนและวัน)" },
    11: { en: "Time of Day", zh_TW: "時間與時段", zh_CN: "时间与时段", ko: "시간·시간대", zh_HK: "時間與時段", fr: "Heures", es: "Hora y momentos del día", de: "Uhrzeit & Tageszeiten", id: "Waktu & Jam", vi: "Thời gian & Giờ giấc", th: "เวลาและช่วงเวลา" },
    12: { en: "Counters", zh_TW: "計數詞", zh_CN: "量词", ko: "세는 단위", zh_HK: "計數詞", fr: "Compteurs", es: "Contadores", de: "Zählwörter", id: "Kata Bantu Bilangan", vi: "Cách đếm", th: "ลักษณนามและการนับ" },
    13: { en: "Time Words", zh_TW: "時間表現", zh_CN: "时间表达", ko: "시간 표현", zh_HK: "時間表現", fr: "Repères temporels", es: "Tiempo y adverbios", de: "Zeitangaben", id: "Keterangan Waktu", vi: "Thời gian & Thì", th: "คำบอกเวลา" },
    14: { en: "Transport", zh_TW: "交通工具", zh_CN: "交通工具", ko: "교통수단", zh_HK: "交通工具", fr: "Transports", es: "Transporte", de: "Verkehrsmittel", id: "Transportasi", vi: "Phương tiện giao thông", th: "ยานพาหนะ" },
    15: { en: "Food & Drink", zh_TW: "食物與飲料", zh_CN: "食物与饮料", ko: "음식·음료", zh_HK: "食物與飲料", fr: "Alimentation", es: "Comida y bebida", de: "Essen & Trinken", id: "Makanan & Minuman", vi: "Đồ ăn & Thức uống", th: "อาหารและเครื่องดื่ม" },
    16: { en: "Basic Verbs 1", zh_TW: "基本動詞 ①", zh_CN: "基本动词 ①", ko: "기본 동사 ①", zh_HK: "基本動詞 ①", fr: "Verbes de base 1", es: "Verbos básicos 1", de: "Grundverben 1", id: "Kata Kerja Dasar 1", vi: "Động từ cơ bản 1", th: "คำกริยาพื้นฐาน 1" },
    17: { en: "Basic Verbs 2", zh_TW: "基本動詞 ②", zh_CN: "基本动词 ②", ko: "기본 동사 ②", zh_HK: "基本動詞 ②", fr: "Verbes de base 2", es: "Verbos básicos 2", de: "Grundverben 2", id: "Kata Kerja Dasar 2", vi: "Động từ cơ bản 2", th: "คำกริยาพื้นฐาน 2" },
    18: { en: "Suru Verbs", zh_TW: "する動詞", zh_CN: "する动词", ko: "する 동사", zh_HK: "する動詞", fr: "Verbes en suru", es: "Verbos con Suru", de: "Suru-Verben", id: "Kata Kerja Suru", vi: "Động từ nhóm Suru", th: "คำกริยา Suru" },
    19: { en: "Frequency", zh_TW: "頻率與期間", zh_CN: "频率与期间", ko: "빈도·기간", zh_HK: "頻率與期間", fr: "Fréquence", es: "Frecuencia y duración", de: "Häufigkeit & Dauer", id: "Frekuensi & Durasi", vi: "Tần suất & Thời lượng", th: "ความถี่และระยะเวลา" },
    20: { en: "Basic Verbs 3", zh_TW: "基本動詞 ③", zh_CN: "基本动词 ③", ko: "기본 동사 ③", zh_HK: "基本動詞 ③", fr: "Verbes de base 3", es: "Verbos básicos 3", de: "Grundverben 3", id: "Kata Kerja Dasar 3", vi: "Động từ cơ bản 3", th: "คำกริยาพื้นฐาน 3" },
    21: { en: "Basic Verbs 4", zh_TW: "基本動詞 ④", zh_CN: "基本动词 ④", ko: "기본 동사 ④", zh_HK: "基本動詞 ④", fr: "Verbes de base 4", es: "Verbos básicos 4", de: "Grundverben 4", id: "Kata Kerja Dasar 4", vi: "Động từ cơ bản 4", th: "คำกริยาพื้นฐาน 4" },
    22: { en: "Basic Verbs 5", zh_TW: "基本動詞 ⑤", zh_CN: "基本动词 ⑤", ko: "기본 동사 ⑤", zh_HK: "基本動詞 ⑤", fr: "Verbes de base 5", es: "Verbos básicos 5", de: "Grundverben 5", id: "Kata Kerja Dasar 5", vi: "Động từ cơ bản 5", th: "คำกริยาพื้นฐาน 5" },
    23: { en: "Fillers & Connectors", zh_TW: "附和語與連接詞", zh_CN: "附和语与连接词", ko: "맞장구·접속사", zh_HK: "附和語與連接詞", fr: "Connecteurs", es: "Muletillas y conectores", de: "Reaktionen & Konjunktionen", id: "Respons & Kata Sambung", vi: "Từ đệm & Liên từ", th: "คำขานรับและคำเชื่อม" },
    24: { en: "I-Adjectives 1", zh_TW: "い形容詞 ①", zh_CN: "い形容词 ①", ko: "い형용사 ①", zh_HK: "い形容詞 ①", fr: "Adjectifs en -i 1", es: "Adjetivos en -i 1", de: "i-Adjektive 1", id: "Kata Sifat -i 1", vi: "Tính từ đuôi -i 1", th: "คำคุณศัพท์อิ 1" },
    25: { en: "I-Adjectives 2", zh_TW: "い形容詞 ②", zh_CN: "い形容词 ②", ko: "い형용사 ②", zh_HK: "い形容詞 ②", fr: "Adjectifs en -i 2", es: "Adjetivos en -i 2", de: "i-Adjektive 2", id: "Kata Sifat -i 2", vi: "Tính từ đuôi -i 2", th: "คำคุณศัพท์อิ 2" },
    26: { en: "Na-Adjectives", zh_TW: "な形容詞", zh_CN: "な形容词", ko: "な형용사", zh_HK: "な形容詞", fr: "Adjectifs en -na", es: "Adjetivos en -na", de: "na-Adjektive", id: "Kata Sifat -na", vi: "Tính từ đuôi -na", th: "คำคุณศัพท์นะ" },
    27: { en: "Colors & Tastes", zh_TW: "顏色與味道", zh_CN: "颜色与味道", ko: "색상·맛", zh_HK: "顏色與味道", fr: "Couleurs & Goûts", es: "Colores y sabores", de: "Farben & Geschmack", id: "Warna & Rasa", vi: "Màu sắc & Hương vị", th: "สีและรสชาติ" },
    28: { en: "Hobbies & Sports", zh_TW: "興趣與運動", zh_CN: "兴趣与运动", ko: "취미·스포츠", zh_HK: "興趣與運動", fr: "Loisirs & Sports", es: "Aficiones y deportes", de: "Hobbys & Sport", id: "Hobi & Olahraga", vi: "Sở thích & Thể thao", th: "งานอดิเรกและกีฬา" },
    29: { en: "Seasons & Weather", zh_TW: "季節與天氣", zh_CN: "季节与天气", ko: "계절·날씨", zh_HK: "季節與天氣", fr: "Saisons & Météo", es: "Estaciones y clima", de: "Jahreszeiten & Wetter", id: "Musim & Cuaca", vi: "Mùa & Thời tiết", th: "ฤดูกาลและอากาศ" },
    30: { en: "Going Out", zh_TW: "外出", zh_CN: "外出", ko: "외출", zh_HK: "外出", fr: "Sorties", es: "Salir y pasear", de: "Ausgehen", id: "Bepergian", vi: "Đi chơi & Ra ngoài", th: "การออกไปข้างนอก" },
    31: { en: "Trains & Stations", zh_TW: "電車與車站", zh_CN: "电车与车站", ko: "전철·역", zh_HK: "電車與車站", fr: "Trains & Gares", es: "Trenes y estaciones", de: "Züge & Bahnhöfe", id: "Kereta & Stasiun", vi: "Tàu điện & Nhà ga", th: "รถไฟและสถานี" },
    32: { en: "Body Parts", zh_TW: "身體部位", zh_CN: "身体部位", ko: "신체 부위", zh_HK: "身體部位", fr: "Corps humain", es: "Partes del cuerpo", de: "Körperteile", id: "Bagian Tubuh", vi: "Bộ phận cơ thể", th: "อวัยวะร่างกาย" },
    33: { en: "Health & Illness", zh_TW: "疾病與症狀", zh_CN: "疾病与症状", ko: "질병·증상", zh_HK: "疾病與症狀", fr: "Santé & Maladie", es: "Salud y síntomas", de: "Krankheit & Gesundheit", id: "Kesehatan & Gejala", vi: "Bệnh tật & Sức khỏe", th: "อาการป่วยและสุขภาพ" },
    34: { en: "Te-form 1", zh_TW: "て形 ①", zh_CN: "て形 ①", ko: "て형 ①", zh_HK: "て形 ①", fr: "Forme en -te 1", es: "Forma Te 1", de: "Te-Form 1", id: "Bentuk Te 1", vi: "Thể Te 1", th: "รูป Te 1" },
    35: { en: "Te-form 2", zh_TW: "て形 ②", zh_CN: "て形 ②", ko: "て형 ②", zh_HK: "て形 ②", fr: "Forme en -te 2", es: "Forma Te 2", de: "Te-Form 2", id: "Bentuk Te 2", vi: "Thể Te 2", th: "รูป Te 2" },
    36: { en: "Te-form 3", zh_TW: "て形 ③", zh_CN: "て形 ③", ko: "て형 ③", zh_HK: "て形 ③", fr: "Forme en -te 3", es: "Forma Te 3", de: "Te-Form 3", id: "Bentuk Te 3", vi: "Thể Te 3", th: "รูป Te 3" },
    37: { en: "Te-form 4", zh_TW: "て形 ④", zh_CN: "て形 ④", ko: "て형 ④", zh_HK: "て形 ④", fr: "Forme en -te 4", es: "Forma Te 4", de: "Te-Form 4", id: "Bentuk Te 4", vi: "Thể Te 4", th: "รูป Te 4" },
    38: { en: "Te-form 5", zh_TW: "て形 ⑤", zh_CN: "て形 ⑤", ko: "て형 ⑤", zh_HK: "て形 ⑤", fr: "Forme en -te 5", es: "Forma Te 5", de: "Te-Form 5", id: "Bentuk Te 5", vi: "Thể Te 5", th: "รูป Te 5" },
    39: { en: "Nai-form 1", zh_TW: "ない形 ①", zh_CN: "ない形 ①", ko: "ない형 ①", zh_HK: "ない形 ①", fr: "Forme en -nai 1", es: "Forma Nai 1", de: "Nai-Form 1", id: "Bentuk Nai 1", vi: "Thể Nai 1", th: "รูป Nai 1" },
    40: { en: "Nai-form 2", zh_TW: "ない形 ②", zh_CN: "ない形 ②", ko: "ない형 ②", zh_HK: "ない形 ②", fr: "Forme en -nai 2", es: "Forma Nai 2", de: "Nai-Form 2", id: "Bentuk Nai 2", vi: "Thể Nai 2", th: "รูป Nai 2" },
    41: { en: "Nai-form 3", zh_TW: "ない形 ③", zh_CN: "ない形 ③", ko: "ない형 ③", zh_HK: "ない形 ③", fr: "Forme en -nai 3", es: "Forma Nai 3", de: "Nai-Form 3", id: "Bentuk Nai 3", vi: "Thể Nai 3", th: "รูป Nai 3" },
    42: { en: "Nai-form 4", zh_TW: "ない形 ④", zh_CN: "ない形 ④", ko: "ない형 ④", zh_HK: "ない形 ④", fr: "Forme en -nai 4", es: "Forma Nai 4", de: "Nai-Form 4", id: "Bentuk Nai 4", vi: "Thể Nai 4", th: "รูป Nai 4" },
    43: { en: "Nai-form 5", zh_TW: "ない形 ⑤", zh_CN: "ない形 ⑤", ko: "ない형 ⑤", zh_HK: "ない形 ⑤", fr: "Forme en -nai 5", es: "Forma Nai 5", de: "Nai-Form 5", id: "Bentuk Nai 5", vi: "Thể Nai 5", th: "รูป Nai 5" },
    44: { en: "Ta-form 1", zh_TW: "た形 ①", zh_CN: "た形 ①", ko: "た형 ①", zh_HK: "た形 ①", fr: "Forme en -ta 1", es: "Forma Ta 1", de: "Ta-Form 1", id: "Bentuk Ta 1", vi: "Thể Ta 1", th: "รูป Ta 1" },
    45: { en: "Ta-form 2", zh_TW: "た形 ②", zh_CN: "た形 ②", ko: "た형 ②", zh_HK: "た形 ②", fr: "Forme en -ta 2", es: "Forma Ta 2", de: "Ta-Form 2", id: "Bentuk Ta 2", vi: "Thể Ta 2", th: "รูป Ta 2" },
    46: { en: "Ta-form 3", zh_TW: "た形 ③", zh_CN: "た形 ③", ko: "た형 ③", zh_HK: "た形 ③", fr: "Forme en -ta 3", es: "Forma Ta 3", de: "Ta-Form 3", id: "Bentuk Ta 3", vi: "Thể Ta 3", th: "รูป Ta 3" },
    47: { en: "Ta-form 4", zh_TW: "た形 ④", zh_CN: "た形 ④", ko: "た형 ④", zh_HK: "た形 ④", fr: "Forme en -ta 4", es: "Forma Ta 4", de: "Ta-Form 4", id: "Bentuk Ta 4", vi: "Thể Ta 4", th: "รูป Ta 4" },
    48: { en: "Ta-form 5", zh_TW: "た形 ⑤", zh_CN: "た形 ⑤", ko: "た형 ⑤", zh_HK: "た形 ⑤", fr: "Forme en -ta 5", es: "Forma Ta 5", de: "Ta-Form 5", id: "Bentuk Ta 5", vi: "Thể Ta 5", th: "รูป Ta 5" },
    49: { en: "Potential Form 1", zh_TW: "可能形 ①", zh_CN: "可能形 ①", ko: "가능형 ①", zh_HK: "可能形 ①", fr: "Forme potentielle 1", es: "Forma potencial 1", de: "Potentialform 1", id: "Bentuk Potensial 1", vi: "Thể khả năng 1", th: "รูปสามารถ 1" },
    50: { en: "Potential Form 2", zh_TW: "可能形 ②", zh_CN: "可能形 ②", ko: "가능형 ②", zh_HK: "可能形 ②", fr: "Forme potentielle 2", es: "Forma potencial 2", de: "Potentialform 2", id: "Bentuk Potensial 2", vi: "Thể khả năng 2", th: "รูปสามารถ 2" },
    51: { en: "Potential Form 3", zh_TW: "可能形 ③", zh_CN: "可能形 ③", ko: "가능형 ③", zh_HK: "可能形 ③", fr: "Forme potentielle 3", es: "Forma potencial 3", de: "Potentialform 3", id: "Bentuk Potensial 3", vi: "Thể khả năng 3", th: "รูปสามารถ 3" },
    52: { en: "Potential Form 4", zh_TW: "可能形 ④", zh_CN: "可能形 ④", ko: "가능형 ④", zh_HK: "可能形 ④", fr: "Forme potentielle 4", es: "Forma potencial 4", de: "Potentialform 4", id: "Bentuk Potensial 4", vi: "Thể khả năng 4", th: "รูปสามารถ 4" },
    53: { en: "Potential Form 5", zh_TW: "可能形 ⑤", zh_CN: "可能形 ⑤", ko: "가능형 ⑤", zh_HK: "可能形 ⑤", fr: "Forme potentielle 5", es: "Forma potencial 5", de: "Potentialform 5", id: "Bentuk Potensial 5", vi: "Thể khả năng 5", th: "รูปสามารถ 5" },
    54: { en: "Town & Directions", zh_TW: "街道與問路", zh_CN: "街道与问路", ko: "거리·길 안내", zh_HK: "街道與問路", fr: "Ville & Directions", es: "Ciudad y direcciones", de: "Stadt & Wegbeschreibung", id: "Kota & Penunjuk Arah", vi: "Phố xá & Chỉ đường", th: "เมืองและการบอกทาง" },
    55: { en: "Demonstratives & Questions", zh_TW: "指示詞與疑問詞", zh_CN: "指示词与疑问词", ko: "지시어·의문사", zh_HK: "指示詞與疑問詞", fr: "Démonstratifs & Questions", es: "Demostrativos e interrogativos", de: "Demonstrativa & Fragewörter", id: "Kata Tunjuk & Tanya", vi: "Đại từ chỉ định & Nghi vấn", th: "คำชี้เฉพาะและคำถาม" },
    56: { en: "Home & Clothes", zh_TW: "居家與服飾", zh_CN: "居家与服饰", ko: "집·옷·생활용품", zh_HK: "居家與服飾", fr: "Maison & Vêtements", es: "Casa y ropa", de: "Haus & Kleidung", id: "Rumah & Pakaian", vi: "Nhà cửa & Quần áo", th: "บ้านและเสื้อผ้า" },
    57: { en: "Nature & Study", zh_TW: "自然與學習", zh_CN: "自然与学习", ko: "자연·학습·취미", zh_HK: "自然與學習", fr: "Nature & Études", es: "Naturaleza y estudio", de: "Natur & Lernen", id: "Alam & Belajar", vi: "Thiên nhiên & Học tập", th: "ธรรมชาติและการเรียน" },
    58: { en: "N5 Verbs & Adjectives", zh_TW: "N5 動詞與形容詞", zh_CN: "N5 动词与形容词", ko: "N5 동사·형용사", zh_HK: "N5 動詞與形容詞", fr: "Verbes & Adjectifs N5", es: "Verbos y adjetivos N5", de: "N5 Verben & Adjektive", id: "Kata Kerja & Sifat N5", vi: "Động từ & Tính từ N5", th: "คำกริยาและคุณศัพท์ N5" },
    59: { en: "N5 Daily Nouns", zh_TW: "N5 日常名詞", zh_CN: "N5 日常名词", ko: "N5 일상 명사", zh_HK: "N5 日常名詞", fr: "Noms quotidiens N5", es: "Sustantivos cotidianos N5", de: "N5 Alltagsnomen", id: "Kata Benda Harian N5", vi: "Danh từ đời sống N5", th: "คำนามประจำวัน N5" },
    60: { en: "N5 Time & People", zh_TW: "N5 時間與人物", zh_CN: "N5 时间与人物", ko: "N5 시간·위치·사람", zh_HK: "N5 時間與人物", fr: "Temps & Personnes N5", es: "Tiempo, lugar y personas N5", de: "N5 Zeit, Ort & Personen", id: "Waktu, Tempat & Orang N5", vi: "Thời gian, Vị trí & Người N5", th: "เวลา สถานที่ และผู้คน N5" },
    61: { en: "N5 Useful Phrases", zh_TW: "N5 常用會話", zh_CN: "N5 常用会话", ko: "N5 필수 회화", zh_HK: "N5 常用會話", fr: "Expressions utiles N5", es: "Frases de conversación N5", de: "N5 Gesprächsphrasen", id: "Frasa Percakapan N5", vi: "Câu giao tiếp N5", th: "วลีสนทนา N5" },
    62: { en: "N5 Core Verbs & Adverbs", zh_TW: "N5 必備動詞與副詞", zh_CN: "N5 必备动词与副词", ko: "N5 필수 동사·부사", zh_HK: "N5 必備動詞與副詞", fr: "Verbes & Adverbes N5", es: "Verbos y adverbios N5", de: "N5 Verben & Adverbien", id: "Verba & Adverbia N5", vi: "Động từ & Phó từ N5", th: "คำกริยาและวิเศษณ์ N5" },
    63: { en: "N5 Katakana 1", zh_TW: "N5 片假名 ①", zh_CN: "N5 片假名 ①", ko: "N5 가타카나 ①", zh_HK: "N5 片假名 ①", fr: "Katakana N5 1", es: "Katakana N5 1", de: "N5 Katakana 1", id: "Katakana N5 1", vi: "Katakana N5 1", th: "คาตาคานะ N5 1" },
    64: { en: "N5 Katakana 2", zh_TW: "N5 片假名 ②", zh_CN: "N5 片假名 ②", ko: "N5 가타카나 ②", zh_HK: "N5 片假名 ②", fr: "Katakana N5 2", es: "Katakana N5 2", de: "N5 Katakana 2", id: "Katakana N5 2", vi: "Katakana N5 2", th: "คาตาคานะ N5 2" },
    65: { en: "Daily Life & Actions", zh_TW: "生活與行動", zh_CN: "生活与行动", ko: "생활·일상 동작", zh_HK: "生活與行動", fr: "Vie quotidienne", es: "Vida diaria y acciones", de: "Alltag & Handlungen", id: "Aktivitas Sehari-hari", vi: "Đời sống & Hành động", th: "ชีวิตประจำวันและการกระทำ" },
    66: { en: "Feelings & Trouble", zh_TW: "情緒與突發狀況", zh_CN: "情绪与突发状况", ko: "감정·트러블", zh_HK: "情緒與突發狀況", fr: "Émotions & Problèmes", es: "Sentimientos y problemas", de: "Gefühle & Probleme", id: "Perasaan & Masalah", vi: "Cảm xúc & Sự cố", th: "ความรู้สึกและปัญหา" },
    67: { en: "Shopping & Sizing", zh_TW: "購物與尺寸", zh_CN: "购物与尺寸", ko: "쇼핑·사이즈", zh_HK: "購物與尺寸", fr: "Achats & Tailles", es: "Compras y tallas", de: "Einkaufen & Größen", id: "Belanja & Ukuran", vi: "Mua sắm & Kích cỡ", th: "การซื้อของและขนาด" },
    68: { en: "Giving, Receiving & Family", zh_TW: "授受表現與家人", zh_CN: "授受表达与家人", ko: "수수 표현·가족", zh_HK: "授受表現與家人", fr: "Donner, Recevoir & Famille", es: "Dar, recibir y familia", de: "Geben, Nehmen & Familie", id: "Memberi, Menerima & Keluarga", vi: "Cho nhận & Gia đình", th: "การให้รับและครอบครัว" },
    69: { en: "Transitive & Intransitive 1", zh_TW: "自動詞與他動詞 ①", zh_CN: "自动词与他动词 ①", ko: "자동사·타동사 ①", zh_HK: "自動詞與他動詞 ①", fr: "Verbes transitifs/intransitifs 1", es: "Transitivos e intransitivos 1", de: "Transitiv & Intransitiv 1", id: "Transitif & Intransitif 1", vi: "Tha động từ & Tự động từ 1", th: "สกรรมกริยาและอกรรมกริยา 1" },
    70: { en: "Transitive & Intransitive 2", zh_TW: "自動詞與他動詞 ②", zh_CN: "自动词与他动词 ②", ko: "자동사·타동사 ②", zh_HK: "自動詞與他動詞 ②", fr: "Verbes transitifs/intransitifs 2", es: "Transitivos e intransitivos 2", de: "Transitiv & Intransitiv 2", id: "Transitif & Intransitif 2", vi: "Tha động từ & Tự động từ 2", th: "สกรรมกริยาและอกรรมกริยา 2" },
    71: { en: "Conditional (-ba)", zh_TW: "條件形（〜ば）", zh_CN: "条件形（〜ば）", ko: "조건형 (〜ば)", zh_HK: "條件形（〜ば）", fr: "Conditionnel (-ba)", es: "Condicional (-ba)", de: "Konditional (-ba)", id: "Bentuk Pengandaian (-ba)", vi: "Thể điều kiện (-ba)", th: "รูปเงื่อนไข (-ba)" },
    72: { en: "Conditions & Contrast", zh_TW: "條件與逆接", zh_CN: "条件与转折", ko: "조건·역접 (のに)", zh_HK: "條件與逆接", fr: "Conditions & Contraste", es: "Condición y contraste (noni)", de: "Bedingung & Gegensatz (noni)", id: "Syarat & Kontras (noni)", vi: "Điều kiện & Nghịch tiếp (noni)", th: "เงื่อนไขและขัดแย้ง (noni)" },
    73: { en: "Purpose & Appearance", zh_TW: "目的與樣態（〜そう）", zh_CN: "目的与样态（〜そう）", ko: "목적·양태 (〜そう)", zh_HK: "目的與樣態（〜そう）", fr: "But & Apparence", es: "Propósito y apariencia (-sou)", de: "Zweck & Aussehen (-sou)", id: "Tujuan & Tampilan (-sou)", vi: "Mục đích & Trạng thái (-sou)", th: "จุดประสงค์และลักษณะ (-sou)" },
    74: { en: "Volitional (-you)", zh_TW: "意向形（〜よう）", zh_CN: "意向形（〜よう）", ko: "의향형 (〜よう)", zh_HK: "意向形（〜よう）", fr: "Forme volitive (-you)", es: "Forma volitiva (-you)", de: "Volitivform (-you)", id: "Bentuk Ajakan (-you)", vi: "Thể ý chí (-you)", th: "รูปชักชวนตั้งใจ (-you)" },
    75: { en: "Goals & Habits", zh_TW: "目標與習慣", zh_CN: "目标与习惯", ko: "목표·습관", zh_HK: "目標與習慣", fr: "Objectifs & Habitudes", es: "Metas y hábitos", de: "Ziele & Gewohnheiten", id: "Target & Kebiasaan", vi: "Mục tiêu & Thói quen", th: "เป้าหมายและกิจวัตร" },
    76: { en: "Weather & Signs", zh_TW: "天氣與標誌步驟", zh_CN: "天气与标志步骤", ko: "날씨·절차·표지", zh_HK: "天氣與標誌步驟", fr: "Météo & Panneaux", es: "Clima, pasos y señales", de: "Wetter, Schritte & Schilder", id: "Cuaca, Langkah & Tanda", vi: "Thời tiết, Trình tự & Biển báo", th: "อากาศ ขั้นตอน และป้าย" },
    77: { en: "Hearsay & Guessing", zh_TW: "傳聞與推量", zh_CN: "传闻与推测", ko: "전문·추량", zh_HK: "傳聞與推量", fr: "Ouï-dire & Supposition", es: "Rumores y suposición", de: "Hörensagen & Vermutung", id: "Kabar & Dugaan", vi: "Truyền đạt & Phỏng đoán", th: "การบอกเล่าและการคาดคะเน" },
    78: { en: "Passive Form & History", zh_TW: "被動形與歷史", zh_CN: "被动形与历史", ko: "수동형·역사", zh_HK: "被動形與歷史", fr: "Passif & Histoire", es: "Voz pasiva e historia", de: "Passiv & Geschichte", id: "Bentuk Pasif & Sejarah", vi: "Thể bị động & Lịch sử", th: "รูปถูกกระทำและประวัติศาสตร์" },
    79: { en: "Causative & Permission", zh_TW: "使役形與許可", zh_CN: "使役形与许可", ko: "사역형·허가", zh_HK: "使役形與許可", fr: "Causatif & Permission", es: "Causativo y permiso", de: "Kausativ & Erlaubnis", id: "Kausatif & Izin", vi: "Thể sai khiến & Cho phép", th: "รูปให้กระทำและการอนุญาต" },
    80: { en: "Keigo (Polite Japanese)", zh_TW: "敬語（尊敬・謙讓）", zh_CN: "敬语（尊敬・谦让）", ko: "경어 (존경·겸양)", zh_HK: "敬語（尊敬・謙讓）", fr: "Keigo (Politesse)", es: "Keigo (lenguaje respetuoso)", de: "Keigo (Höflichkeitssprache)", id: "Keigo (Bahasa Sopan)", vi: "Kính ngữ (Keigo)", th: "คำสุภาพยกย่อง (Keigo)" },
    81: { en: "N4 Verbs 1 (Actions)", zh_TW: "N4 動詞 ①（行動）", zh_CN: "N4 动词 ①（行动）", ko: "N4 동사 ① (행동)", zh_HK: "N4 動詞 ①（行動）", fr: "Verbes N4 1 (Actions)", es: "Verbos N4 1 (Acciones)", de: "N4 Verben 1 (Handlungen)", id: "Kata Kerja N4 1 (Tindakan)", vi: "Động từ N4 1 (Hành động)", th: "คำกริยา N4 1 (การกระทำ)" },
    82: { en: "N4 Verbs 2 (Thinking)", zh_TW: "N4 動詞 ②（思考）", zh_CN: "N4 动词 ②（思考）", ko: "N4 동사 ② (사고)", zh_HK: "N4 動詞 ②（思考）", fr: "Verbes N4 2 (Pensée)", es: "Verbos N4 2 (Pensamiento)", de: "N4 Verben 2 (Denken)", id: "Kata Kerja N4 2 (Pikiran)", vi: "Động từ N4 2 (Tư duy)", th: "คำกริยา N4 2 (ความคิด)" },
    83: { en: "N4 Adjectives", zh_TW: "N4 形容詞與狀態", zh_CN: "N4 形容词与状态", ko: "N4 형용사·상태", zh_HK: "N4 形容詞與狀態", fr: "Adjectifs N4", es: "Adjetivos y estados N4", de: "N4 Adjektive & Zustände", id: "Kata Sifat & Keadaan N4", vi: "Tính từ & Trạng thái N4", th: "คำคุณศัพท์และสภาพ N4" },
    84: { en: "N4 Nouns 1 (Living)", zh_TW: "N4 名詞 ①（生活）", zh_CN: "N4 名词 ①（生活）", ko: "N4 명사 ① (생활)", zh_HK: "N4 名詞 ①（生活）", fr: "Noms N4 1 (Vie)", es: "Sustantivos N4 1 (Vida)", de: "N4 Nomen 1 (Alltag)", id: "Kata Benda N4 1 (Kehidupan)", vi: "Danh từ N4 1 (Đời sống)", th: "คำนาม N4 1 (ชีวิตประจำวัน)" },
    85: { en: "N4 Nouns 2 (Society)", zh_TW: "N4 名詞 ②（社會）", zh_CN: "N4 名词 ②（社会）", ko: "N4 명사 ② (사회)", zh_HK: "N4 名詞 ②（社會）", fr: "Noms N4 2 (Société)", es: "Sustantivos N4 2 (Sociedad)", de: "N4 Nomen 2 (Gesellschaft)", id: "Kata Benda N4 2 (Sosial)", vi: "Danh từ N4 2 (Xã hội)", th: "คำนาม N4 2 (สังคม)" },
    86: { en: "N4 Nouns 3 (Nature)", zh_TW: "N4 名詞 ③（自然）", zh_CN: "N4 名词 ③（自然）", ko: "N4 명사 ③ (자연)", zh_HK: "N4 名詞 ③（自然）", fr: "Noms N4 3 (Nature)", es: "Sustantivos N4 3 (Naturaleza)", de: "N4 Nomen 3 (Natur)", id: "Kata Benda N4 3 (Alam)", vi: "Danh từ N4 3 (Thiên nhiên)", th: "คำนาม N4 3 (ธรรมชาติ)" },
    87: { en: "N4 Nouns 4 (People)", zh_TW: "N4 名詞 ④（人物・抽象）", zh_CN: "N4 名词 ④（人物・抽象）", ko: "N4 명사 ④ (사람·추상)", zh_HK: "N4 名詞 ④（人物・抽象）", fr: "Noms N4 4 (Personnes)", es: "Sustantivos N4 4 (Personas)", de: "N4 Nomen 4 (Menschen)", id: "Kata Benda N4 4 (Orang)", vi: "Danh từ N4 4 (Con người)", th: "คำนาม N4 4 (ผู้คนและนามธรรม)" },
    88: { en: "N4 Adverbs & Connectors", zh_TW: "N4 副詞與連接詞", zh_CN: "N4 副词与连接词", ko: "N4 부사·접속사", zh_HK: "N4 副詞與連接詞", fr: "Adverbes & Connecteurs N4", es: "Adverbios y conectores N4", de: "N4 Adverbien & Konjunktionen", id: "Adverbia & Konjungsi N4", vi: "Phó từ & Liên từ N4", th: "คำวิเศษณ์และคำเชื่อม N4" },
    89: { en: "N4 Outings & Health", zh_TW: "N4 外出與健康", zh_CN: "N4 外出与健康", ko: "N4 외출·건강", zh_HK: "N4 外出與健康", fr: "Sorties & Santé N4", es: "Salidas y salud N4", de: "N4 Ausgehen & Gesundheit", id: "Bepergian & Kesehatan N4", vi: "Ra ngoài & Sức khỏe N4", th: "การออกไปข้างนอกและสุขภาพ N4" },
    90: { en: "N4 School & Work", zh_TW: "N4 學校與工作", zh_CN: "N4 学校与工作", ko: "N4 학교·직장", zh_HK: "N4 學校與工作", fr: "École & Travail N4", es: "Escuela y trabajo N4", de: "N4 Schule & Arbeit", id: "Sekolah & Kerja N4", vi: "Trường học & Công việc N4", th: "โรงเรียนและการทำงาน N4" },
    91: { en: "N4 Feelings & Time", zh_TW: "N4 心情與時間", zh_CN: "N4 心情与时间", ko: "N4 감정·시간", zh_HK: "N4 心情與時間", fr: "Émotions & Temps N4", es: "Emociones y tiempo N4", de: "N4 Gefühle & Zeit", id: "Perasaan & Waktu N4", vi: "Cảm xúc & Thời gian N4", th: "อารมณ์และเวลา N4" },
    92: { en: "N4 Quantities & Nature", zh_TW: "N4 數量與自然", zh_CN: "N4 数量与自然", ko: "N4 수량·자연", zh_HK: "N4 數量與自然", fr: "Quantités & Nature N4", es: "Cantidad y naturaleza N4", de: "N4 Menge & Natur", id: "Jumlah & Alam N4", vi: "Số lượng & Thiên nhiên N4", th: "จำนวนและธรรมชาติ N4" },
    93: { en: "N4 Verbs 3 (Daily & Keigo)", zh_TW: "N4 動詞 ③（敬語・日常）", zh_CN: "N4 动词 ③（敬语・日常）", ko: "N4 동사 ③ (경어·일상)", zh_HK: "N4 動詞 ③（敬語・日常）", fr: "Verbes N4 3 (Politesse)", es: "Verbos N4 3 (Keigo y diario)", de: "N4 Verben 3 (Keigo & Alltag)", id: "Kata Kerja N4 3 (Keigo)", vi: "Động từ N4 3 (Kính ngữ)", th: "คำกริยา N4 3 (คำสุภาพและทั่วไป)" },
    94: { en: "N4 Adjectives & Adverbs", zh_TW: "N4 形容詞與副詞", zh_CN: "N4 形容词与副词", ko: "N4 형용사·부사", zh_HK: "N4 形容詞與副詞", fr: "Adjectifs & Adverbes N4", es: "Adjetivos y adverbios N4", de: "N4 Adjektive & Adverbien", id: "Kata Sifat & Keterangan N4", vi: "Tính từ & Phó từ N4", th: "คำคุณศัพท์และวิเศษณ์ N4" },
    95: { en: "N4 Grammar Words", zh_TW: "N4 連接與文法詞", zh_CN: "N4 连接与语法词", ko: "N4 접속·문법어", zh_HK: "N4 連接與文法詞", fr: "Mots de grammaire N4", es: "Palabras gramaticales N4", de: "N4 Grammatikwörter", id: "Kata Tata Bahasa N4", vi: "Từ ngữ pháp N4", th: "คำไวยากรณ์ N4" },
    96: { en: "N4 Katakana", zh_TW: "N4 片假名", zh_CN: "N4 片假名", ko: "N4 가타카나", zh_HK: "N4 片假名", fr: "Katakana N4", es: "Katakana N4", de: "N4 Katakana", id: "Katakana N4", vi: "Katakana N4", th: "คาตาคานะ N4" }
  };

  // Helper to format bilingual title: 日本語 (各言語訳) — 先生モード時は「選択言語 / 英語」両表示
  function getBilingualSectionTitle(secNum, rawJapaneseTitle, lang) {
    const sInfo = getCatalogSection(secNum);
    const jpTitle = rawJapaneseTitle || (sInfo ? sInfo.title : `単元${secNum}`);
    if (lang === 'ja' || !lang) {
      return jpTitle;
    }
    const tMap = SECTION_TRANSLATIONS[secNum];
    if (!tMap) return jpTitle;
    const trans = tMap[lang] || tMap.en;
    const enTrans = tMap.en || '';
    if (!trans) return jpTitle;
    if (isTeacherModeActive() && lang !== 'en' && enTrans && trans !== enTrans) {
      return `${jpTitle} (${trans} / ${enTrans})`;
    }
    return `${jpTitle} (${trans})`;
  }

  function getBilingualFolderTitle(fc, lang) {
    if (!fc) return '';
    if (lang === 'ja' || !lang) return fc.title;
    const trans = fc.trans ? (fc.trans[lang] || fc.trans.en) : null;
    const enTrans = fc.trans ? (fc.trans.en || '') : '';
    if (!trans || trans === fc.title) return fc.title;
    if (isTeacherModeActive() && lang !== 'en' && enTrans && trans !== enTrans) {
      return `${fc.title} (${trans} / ${enTrans})`;
    }
    return `${fc.title} (${trans})`;
  }

  // Render vertical bullet / hierarchical folder tree (PC版 縦の箇条書きスタイル)
  function renderSidebarFolderTree() {
    const container = document.getElementById('sidebarFolderListContainer');
    if (!container) return;
    container.innerHTML = '';

    const sectionsCatalog = window.SECTIONS_DATA || [];
    const sectionsMap = window.SECTIONS || {};

    FOLDER_CONFIGS.forEach(fc => {
      const isExpanded = expandedFolderIds.has(fc.id);
      const folderCards = vocabList.filter(c => c.folder_id === fc.id);
      const bilingualFolderTitle = getBilingualFolderTitle(fc, currentLang);

      // Folder Item Container
      const folderWrapper = document.createElement('div');
      folderWrapper.className = 'border border-softBorder rounded-2xl bg-white shadow-2xs overflow-hidden transition-all shrink-0';

      // Folder Header (2-line clean layout: Japanese title + count on line 1, localized subtitle — Teacher Mode shows Native · English)
      const folderSubText = (currentLang && currentLang !== 'ja' && fc.trans)
        ? formatDualSubText(fc.trans[currentLang] || fc.trans.en || '', fc.trans.en || '', currentLang)
        : (fc.desc || '');
      const headerDiv = document.createElement('div');
      headerDiv.className = 'px-3 py-2.5 bg-slate-50/80 hover:bg-lightBlueBg/40 cursor-pointer flex items-center justify-between gap-1.5 transition select-none';
      headerDiv.innerHTML = `
        <div class="flex items-center space-x-2 min-w-0 flex-1 pr-1">
          <i data-lucide="${isExpanded ? 'folder-open' : 'folder'}" class="w-4 h-4 text-deepNavy shrink-0"></i>
          <div class="min-w-0 flex-1 leading-tight">
            <div class="flex items-baseline gap-1.5 flex-wrap">
              <span class="text-xs font-extrabold text-darkNavyText">${fc.title}</span>
              <span class="text-[10px] text-slate-400 font-semibold shrink-0">${folderCards.length}語</span>
            </div>
            ${folderSubText && folderSubText !== fc.title ? `<div class="text-[10px] text-slate-500 font-medium truncate mt-0.5">${folderSubText}</div>` : ''}
          </div>
        </div>
        <div class="flex items-center space-x-1 shrink-0">
          <button class="btn-folder-play p-1 text-deepNavy hover:bg-white rounded-lg transition" title="Study this entire folder">
            <i data-lucide="play" class="w-3.5 h-3.5 fill-deepNavy text-deepNavy"></i>
          </button>
          <button class="btn-folder-test p-1 text-emerald-600 hover:bg-white rounded-lg transition" title="Quiz this folder">
            <i data-lucide="check-circle-2" class="w-3.5 h-3.5 text-emerald-600"></i>
          </button>
          <i data-lucide="${isExpanded ? 'chevron-up' : 'chevron-down'}" class="w-4 h-4 text-slate-400"></i>
        </div>
      `;

      // Click header toggles folder collapse
      headerDiv.addEventListener('click', (e) => {
        if (e.target.closest('.btn-folder-play')) {
          e.stopPropagation();
          currentFolder = fc.id;
          startStudyingEntireFolder();
          renderSidebarFolderTree();
          return;
        }
        if (e.target.closest('.btn-folder-test')) {
          e.stopPropagation();
          currentFolder = fc.id;
          startQuizWithScope('folder', fc.id, fc.title);
          return;
        }
        if (expandedFolderIds.has(fc.id)) {
          expandedFolderIds.delete(fc.id);
        } else {
          expandedFolderIds.clear(); expandedFolderIds.add(fc.id);
        }
        renderSidebarFolderTree();
      });

      folderWrapper.appendChild(headerDiv);

      // Units Bullet List inside Folder
      if (isExpanded) {
        const unitsContainer = document.createElement('div');
        unitsContainer.className = 'py-1 px-1.5 space-y-0.5 border-t border-slate-100 bg-white max-h-[340px] sm:max-h-[400px] overflow-y-auto overscroll-contain units-scroll-container';

        const [minSec, maxSec] = fc.range;
        // For folder_1, also check for Section 0 (まずは授業で使う単語を覚えよう！)
        const secNumsToRender = [];
        if (fc.id === 'folder_1') {
          secNumsToRender.push(0);
        }
        for (let s = minSec; s <= maxSec; s++) {
          secNumsToRender.push(s);
        }

        secNumsToRender.forEach(secNum => {
          const secInfo = getCatalogSection(secNum);
          const rawSecTitle = (secInfo && secInfo.title) || `${secNum}. 単元${secNum}`;
          const bilingualTitle = getBilingualSectionTitle(secNum, rawSecTitle, currentLang);
          const count = vocabList.filter(c => Number(c.section_num) === Number(secNum)).length;
          const isCurrentActive = (Number(currentSection) === Number(secNum) && currentFolder === fc.id);
          const numDisplay = secNum === 0 ? '★' : `${secNum}`;

          const unitItem = document.createElement('div');
          unitItem.className = `group flex items-center justify-between px-2.5 py-1.5 rounded-xl cursor-pointer transition text-xs ${
            isCurrentActive 
              ? 'bg-lightBlueBg/70 text-deepNavy font-bold border border-softBorder shadow-2xs' 
              : 'text-slate-700 hover:bg-slate-50 font-medium'
          }`;

          const secTransMap = SECTION_TRANSLATIONS[secNum];
          const secSubText = (currentLang && currentLang !== 'ja' && secTransMap)
            ? formatDualSubText(secTransMap[currentLang] || secTransMap.en || '', secTransMap.en || '', currentLang)
            : '';
          unitItem.innerHTML = `
            <div class="flex items-center space-x-2 min-w-0 flex-1 pr-2">
              <span class="w-1.5 h-1.5 rounded-full shrink-0 ${isCurrentActive ? 'bg-deepNavy' : 'bg-slate-300 group-hover:bg-coralPink'}"></span>
              <span class="text-[11px] font-bold text-slate-400 w-4 text-center shrink-0">${numDisplay}</span>
              <div class="min-w-0 flex-1 leading-tight">
                <div class="text-[11.5px] font-bold truncate">${rawSecTitle}</div>
                ${secSubText && secSubText !== rawSecTitle ? `<div class="text-[10px] text-slate-400 font-medium truncate">${secSubText}</div>` : ''}
              </div>
            </div>
            <div class="flex items-center space-x-1 shrink-0">
              <span class="text-[9px] px-1.5 py-0.2 rounded-full font-bold ${isCurrentActive ? 'bg-deepNavy text-white' : 'bg-slate-100 text-slate-500'}">${count}語</span>
              <i data-lucide="chevron-right" class="w-3 h-3 text-slate-300 group-hover:text-deepNavy transition"></i>
            </div>
          `;

          unitItem.addEventListener('click', () => {
            currentFolder = fc.id;
            startStudyingSection(secNum, rawSecTitle);
            renderSidebarFolderTree();
          });

          unitsContainer.appendChild(unitItem);
        });

        folderWrapper.appendChild(unitsContainer);
      }

      container.appendChild(folderWrapper);
    });

    if (window.lucide) lucide.createIcons({ root: container });
  }

  // Render unified search results both into Dropdown (Mobile/PC instant preview) and Sidebar (PC tree)
  // Helper to calculate relevance score for search query
  function calculateSearchRelevance(item, rawQuery, hiraQuery) {
    let score = 0;
    const w = (item.word || '').toLowerCase();
    const r = (item.reading || '').toLowerCase();
    const rHira = toHiragana(r);
    const wHira = toHiragana(w);

    // Exact match on word or reading (highest priority)
    if (w === rawQuery || r === rawQuery || wHira === hiraQuery || rHira === hiraQuery) {
      score += 10000;
    } else if (w.startsWith(rawQuery) || r.startsWith(rawQuery) || wHira.startsWith(hiraQuery) || rHira.startsWith(hiraQuery)) {
      score += 5000;
    } else if (w.includes(rawQuery) || r.includes(rawQuery) || wHira.includes(hiraQuery) || rHira.includes(hiraQuery)) {
      score += 2000;
    }

    // Meaning matches (English, Chinese, etc.)
    const meaningObj = item.meaning || {};
    const meaningsList = Object.values(meaningObj).filter(Boolean);
    const combinedMeanings = meaningsList.join(' ').toLowerCase();

    // Check individual meanings or words
    let exactMeaningMatch = false;
    let wordBoundaryMatch = false;

    // Regex for word boundary in English/alphabetic queries (e.g., "\bcat\b")
    const isAlpha = /^[a-zA-Z0-9\s]+$/.test(rawQuery);
    const boundRegex = isAlpha ? new RegExp(`\\b${rawQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i') : null;

    for (const m of meaningsList) {
      const mStr = String(m).toLowerCase();
      // Split by comma or semicolon
      const subMeanings = mStr.split(/[,;\/|]/).map(s => s.trim());
      for (const sm of subMeanings) {
        if (sm === rawQuery) {
          exactMeaningMatch = true;
          break;
        }
      }
      if (boundRegex && boundRegex.test(mStr)) {
        wordBoundaryMatch = true;
      }
    }

    if (exactMeaningMatch) {
      score += 8000;
    } else if (wordBoundaryMatch) {
      score += 4000;
    } else if (combinedMeanings.startsWith(rawQuery)) {
      score += 3000;
    } else if (combinedMeanings.includes(rawQuery)) {
      score += 1500;
    }

    // Example sentence matches
    const exJa = (item.example && item.example.ja ? item.example.ja.replace(/<[^>]+>/g, '') : '').toLowerCase();
    const exJaHira = toHiragana(exJa);
    if (exJa.includes(rawQuery) || exJaHira.includes(hiraQuery)) {
      score += 300;
    }
    const exTrans = Object.values(item.example || {}).join(' ').toLowerCase();
    if (exTrans.includes(rawQuery)) {
      score += 200;
    }

    // Boost curriculum cards slightly over dictionary entries when scores are comparable
    if (!item.isDict) {
      score += 50;
    }

    // Prefer shorter words when matching query (e.g., "cat" -> "猫" over long expressions)
    if (w.length > 0 && score > 0) {
      score += Math.max(0, 30 - w.length);
    }

    return score;
  }

  // Render unified search results both into Dropdown (Mobile/PC instant preview) and Sidebar (PC tree)
  function renderUnifiedSearchResults(rawQuery) {
    const sidebarContainer = document.getElementById('sidebarFolderListContainer');
    const dropdownContainer = document.getElementById('searchDropdownContainer');

    const hiraQuery = toHiragana(rawQuery);

    // 1. Search Curriculum Words (shared by everyone)
    let curFiltered = vocabList.map(c => {
      const score = calculateSearchRelevance(c, rawQuery, hiraQuery);
      return { card: c, score };
    }).filter(item => item.score > 0);

    // 2. Search Current Student's Personal My List ONLY
    const studentMylistCards = getMylistCards();
    const curriculumIds = new Set(vocabList.map(c => c.id));
    const curriculumWords = new Set(vocabList.map(c => c.word));
    let mylistFiltered = [];
    studentMylistCards.forEach(c => {
      if (!c || curriculumIds.has(c.id) || curriculumWords.has(c.word)) return;
      const score = calculateSearchRelevance(c, rawQuery, hiraQuery);
      if (score > 0) {
        // Boost relevance so the student's own learned words appear prominently
        mylistFiltered.push({ card: c, score: score + 120 });
      }
    });

    // 3. Search Dictionary Words
    const dictSource = window.DICT_DATA || [];
    const exMap = window.DICT_EXAMPLES_MAP || {};
    const knownWords = new Set([
      ...vocabList.map(c => c.word),
      ...studentMylistCards.map(c => c.word)
    ]);

    let dictFiltered = [];
    for (let idx = 0; idx < dictSource.length; idx++) {
      const entry = dictSource[idx];
      if (knownWords.has(entry.w)) continue;

      const w = (entry.w || '').toLowerCase();
      const r = (entry.r || '').toLowerCase();
      const mList = (entry.m || []).join(' ').toLowerCase();
      const zhList = (entry.zh || []).join(' ').toLowerCase();
      const frList = (entry.fr || []).join(' ').toLowerCase();

      if (
        w.includes(rawQuery) ||
        r.includes(rawQuery) ||
        w.includes(hiraQuery) ||
        r.includes(hiraQuery) ||
        mList.includes(rawQuery) ||
        zhList.includes(rawQuery) ||
        frList.includes(rawQuery)
      ) {
        const matchedEx = exMap[entry.w] || (entry.r ? exMap[entry.r] : null);
        const dictCard = {
          id: `dict_${entry.w}_${idx}`,
          word: entry.w,
          reading: entry.r || entry.w,
          category: entry.l ? `JLPT ${entry.l}` : '辞書',
          section_title: '日本語大辞書',
          meaning: {
            en: (entry.m && entry.m.join(', ')) || '—',
            zh_TW: (entry.zh && entry.zh.join(', ')) || (entry.m && entry.m.join(', ')) || '—',
            zh_CN: (entry.zh && entry.zh.join(', ')) || (entry.m && entry.m.join(', ')) || '—',
            ko: (entry.m && entry.m.join(', ')) || '—',
            zh_HK: (entry.zh && entry.zh.join(', ')) || (entry.m && entry.m.join(', ')) || '—',
            fr: (entry.fr && entry.fr.join(', ')) || (entry.m && entry.m.join(', ')) || '—'
          },
          example: {
            ja: matchedEx ? matchedEx.ja : '',
            en: matchedEx ? (matchedEx.en || '') : ''
          },
          related: `【品詞】${entry.p || '一般'} / 【JLPT】${entry.l || '一般'}`,
          isDict: true
        };
        const score = calculateSearchRelevance(dictCard, rawQuery, hiraQuery);
        dictFiltered.push({ card: dictCard, score });
        if (dictFiltered.length >= 120) break; // Keep search fast
      }
    }

    // Combine and sort strictly by relevance score descending
    const allScored = [...curFiltered, ...mylistFiltered, ...dictFiltered];
    allScored.sort((a, b) => b.score - a.score);

    const results = allScored.map(item => item.card);

    // Save previous scroll position of dropdown before re-rendering
    const prevScrollTop = dropdownContainer ? dropdownContainer.scrollTop : 0;

    // Build DOM elements for a given container
    function populateContainer(targetDom, isDropdown = false) {
      if (!targetDom) return;
      targetDom.innerHTML = '';

      const summaryHeader = document.createElement('div');
      summaryHeader.className = 'px-3 py-1.5 text-xs sm:text-sm font-bold text-slate-600 flex items-center justify-between border-b border-slate-200 pb-2';
      summaryHeader.innerHTML = `
        <div class="flex items-center space-x-1.5">
          <span>${currentLang === 'ja' ? '検索結果' : 'Search Results'}: <strong class="text-coralPink font-black text-sm sm:text-base">${results.length}</strong> ${currentLang === 'ja' ? '件' : 'words'}</span>
        </div>
        <div class="flex items-center space-x-2">
          <span class="text-[11px] sm:text-xs text-slate-400 hidden sm:inline">${currentLang === 'ja' ? 'タップで詳細・例文・学習' : 'Tap for details'}</span>
          <button class="btn-close-dropdown px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center space-x-1 transition">
            <i data-lucide="x" class="w-3.5 h-3.5"></i>
            <span>${currentLang === 'ja' ? '閉じる' : 'Close'}</span>
          </button>
        </div>
      `;
      const btnCloseDrop = summaryHeader.querySelector('.btn-close-dropdown');
      if (btnCloseDrop) {
        btnCloseDrop.addEventListener('click', (e) => {
          e.stopPropagation();
          const topSearch = document.getElementById('globalTopSearchInput');
          const clearTopBtn = document.getElementById('btnClearTopSearch');
          const dropdown = document.getElementById('searchDropdownContainer');
          if (topSearch) topSearch.value = '';
          if (clearTopBtn) clearTopBtn.classList.add('hidden');
          if (dropdown) dropdown.classList.add('hidden');
          sidebarSearchQuery = '';
          if (isSearchStudyMode) {
            backToFolderOverview();
          }
        });
      }
      targetDom.appendChild(summaryHeader);

      if (results.length === 0) {
        const emptyDiv = document.createElement('div');
        emptyDiv.className = 'text-center py-10 text-slate-400 text-sm';
        const qTrim = (sidebarSearchQuery || '').trim();
        if (window.SmartDictionary && window.SmartDictionary.isSafeJapaneseTerm(qTrim) && window._fcAutoDictTried !== qTrim) {
          emptyDiv.innerHTML = `
            <p class="font-bold text-sky-600 mb-1">🔍 「${escapeHtml(qTrim)}」をオンライン辞書から検索中…</p>
            <p class="text-xs text-slate-400">見つかった場合、自動的にこのアプリの辞書へ追加します</p>
          `;
          targetDom.appendChild(emptyDiv);
          if (!window._fcAutoDictFetching || window._fcAutoDictFetching !== qTrim) {
            window._fcAutoDictFetching = qTrim;
            window.SmartDictionary.lookupOrFetchAndAdd(qTrim).then(res => {
              window._fcAutoDictTried = qTrim;
              window._fcAutoDictFetching = null;
              if (res && res.entry && (sidebarSearchQuery || '').trim() === qTrim) {
                renderUnifiedSearchResults(qTrim);
              } else if ((sidebarSearchQuery || '').trim() === qTrim) {
                emptyDiv.innerHTML = `
                  <i data-lucide="search-x" class="w-8 h-8 mx-auto mb-2 text-slate-300"></i>
                  <p class="font-bold">${currentLang === 'ja' ? '一致する単語が見つかりませんでした' : 'No matching words found'}</p>
                `;
                if (window.lucide) lucide.createIcons({ root: targetDom });
              }
            }).catch(() => {
              window._fcAutoDictTried = qTrim;
              window._fcAutoDictFetching = null;
            });
          }
          return;
        }
        emptyDiv.innerHTML = `
          <i data-lucide="search-x" class="w-8 h-8 mx-auto mb-2 text-slate-300"></i>
          <p class="font-bold">${currentLang === 'ja' ? '一致する単語が見つかりませんでした' : 'No matching words found'}</p>
        `;
        targetDom.appendChild(emptyDiv);
        if (window.lucide) lucide.createIcons({ root: targetDom });
        return;
      }

      results.slice(0, 100).forEach(card => {
        const isStarred = mylistSet.has(card.id) || mylistSet.has(card.word);
        const isExpanded = expandedWordId === card.id;

        let displayCategory = card.category || (card.isDict ? '辞書' : '一般');
        if (displayCategory === '授業で習った言葉' && !isStarred) {
          displayCategory = card.isDict ? '辞書' : '一般';
        }

        const itemCard = document.createElement('div');
        itemCard.className = `rounded-2xl border transition-all overflow-hidden ${
          isExpanded
            ? 'bg-blue-50/60 border-deepNavy shadow-md'
            : 'bg-white border-slate-200 hover:border-softBorder hover:bg-slate-50'
        }`;

        const targetMeaning = getBilingualMeaning(card.meaning, currentLang);
        const targetExTrans = getBilingualExampleTrans(card.example, currentLang);

        itemCard.innerHTML = `
          <div class="search-item-header p-3 sm:p-3.5 flex items-center justify-between cursor-pointer select-none">
            <div class="flex-1 min-w-0 pr-2 pointer-events-none">
              <div class="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                <span class="text-base sm:text-lg font-black text-darkNavyText font-jp leading-tight">${card.word}</span>
                ${card.reading && card.reading !== card.word ? `<span class="text-xs sm:text-sm font-bold text-coralPink font-jp">（${card.reading}）</span>` : ''}
                ${displayCategory ? `<span class="text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-bold ${card.isDict ? 'bg-slate-100 text-slate-600' : 'bg-lightBlueBg text-deepNavy'}">${displayCategory}</span>` : ''}
              </div>
              <p class="text-xs sm:text-sm text-slate-700 font-medium leading-snug truncate mt-1">${targetMeaning}</p>
            </div>
            <div class="flex items-center space-x-1 sm:space-x-1.5 shrink-0">
              <button class="btn-play-card p-2 rounded-full hover:bg-slate-100 text-deepNavy transition active:scale-95" title="${currentLang === 'ja' ? 'カードで学習' : 'Study Card'}">
                <i data-lucide="play" class="w-4 h-4 fill-deepNavy"></i>
              </button>
              <button class="btn-search-star p-2 rounded-full hover:bg-slate-100 text-slate-300 hover:text-amber-400 transition active:scale-95" title="マイリスト">
                <i data-lucide="star" class="w-4 h-4 ${isStarred ? 'fill-amber-400 text-amber-400' : ''}"></i>
              </button>
              <div class="p-1.5 rounded-full text-slate-400">
                <i data-lucide="${isExpanded ? 'chevron-up' : 'chevron-down'}" class="w-4 h-4"></i>
              </div>
            </div>
          </div>

          <div class="${isExpanded ? 'block' : 'hidden'} px-3.5 pb-3.5 pt-2 border-t border-softBorder/60 bg-white/90 space-y-2.5">
            <div class="rounded-xl p-3 bg-lightBlueBg/40 border border-softBorder/60 flex items-center justify-between">
              <div>
                <span class="text-xs font-bold text-deepNavy uppercase block mb-0.5">${currentLang === 'ja' ? '意味・訳' : 'Meaning / Translation'}</span>
                <p class="text-sm sm:text-base font-black text-darkNavyText leading-snug">${targetMeaning}</p>
              </div>
              <button class="btn-audio-word p-1.5 rounded-full bg-deepNavy text-white hover:opacity-90 shadow-2xs active:scale-95 transition" title="音声">
                <i data-lucide="volume-2" class="w-4 h-4"></i>
              </button>
            </div>

            ${card.example && card.example.ja ? `
              <div class="rounded-xl p-3 bg-slate-50 border border-slate-200">
                <div class="flex items-center justify-between mb-1.5">
                  <span class="text-xs font-bold text-slate-700 flex items-center space-x-1">
                    <i data-lucide="message-square" class="w-3.5 h-3.5 text-deepNavy"></i>
                    <span>${currentLang === 'ja' ? '例文' : 'Example'}</span>
                  </span>
                  <button class="btn-audio-example text-deepNavy hover:opacity-80 p-1 active:scale-95 transition" title="例文音声">
                    <i data-lucide="volume-2" class="w-4 h-4"></i>
                  </button>
                </div>
                <p class="text-sm sm:text-base font-bold text-slate-800 leading-relaxed font-jp mb-1.5">${card.example.ja}</p>
                ${targetExTrans ? `<p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${targetExTrans}</p>` : ''}
              </div>
            ` : ''}

            ${card.related ? `
              <div class="rounded-xl p-3 bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                <span class="font-bold text-slate-700 block mb-1">${currentLang === 'ja' ? '活用形・情報' : 'Related / Conjugations'}</span>
                ${card.related.replace(/\n/g, '<br/>')}
              </div>
            ` : ''}

            <div class="pt-1.5 flex items-center justify-end">
              <button class="btn-study-this-card px-4 py-2 rounded-full bg-deepNavy text-white font-bold text-xs sm:text-sm shadow-sm hover:opacity-90 flex items-center space-x-1.5 transition active:scale-95">
                <i data-lucide="play" class="w-3.5 h-3.5 fill-white"></i>
                <span>${currentLang === 'ja' ? 'この単語をカードで練習する' : 'Study this card'}</span>
              </button>
            </div>
          </div>
        `;

        if (window.lucide) lucide.createIcons({ root: itemCard });

        // Toggling accordion on clicking card header (excluding explicit buttons)
        const itemHeader = itemCard.querySelector('.search-item-header');
        if (itemHeader) {
          itemHeader.addEventListener('click', (e) => {
            // Ignore if clicked on play button or star button
            if (e.target.closest('.btn-play-card') || e.target.closest('.btn-search-star')) {
              return;
            }
            e.stopPropagation();
            expandedWordId = (expandedWordId === card.id) ? null : card.id;
            renderUnifiedSearchResults(rawQuery);
          });
        }

        // Voice audio buttons
        const audioWordBtn = itemCard.querySelector('.btn-audio-word');
        if (audioWordBtn) {
          audioWordBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleJapaneseSpeech(card);
          });
        }
        const audioExBtn = itemCard.querySelector('.btn-audio-example');
        if (audioExBtn && card.example && card.example.ja) {
          audioExBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleJapaneseSpeech(card.example.ja);
          });
        }

        // Study this card directly in flashcards view
        const studyCardHandler = (e) => {
          e.stopPropagation();
          // Hide dropdown if open
          if (dropdownContainer) dropdownContainer.classList.add('hidden');
          // Switch activeDeck to focus on this card
          isSearchStudyMode = true;
          currentNavLevel = 'study';
          activeDeck = [card];
          currentIndex = 0;
          switchView('flashcards');
          if (typeof syncFlashcardStepUI === 'function') syncFlashcardStepUI();
          document.getElementById('folderOverviewPanel')?.classList.add('hidden');
          document.getElementById('unitListPanel')?.classList.add('hidden');
          document.getElementById('activeStudyHeader')?.classList.add('hidden');
          document.getElementById('activeStudySectionName').textContent = card.word;
          let studyCat = displayCategory || (currentLang === 'ja' ? '検索単語' : 'Search Word');
          document.getElementById('activeStudyFolderName').textContent = studyCat;
          const mobLblSrc = document.getElementById('mobileFolderToggleLabel');
          if (mobLblSrc) mobLblSrc.textContent = card.word;
          renderCurrentCard();
        };

        const playBtn = itemCard.querySelector('.btn-play-card');
        if (playBtn) playBtn.addEventListener('click', studyCardHandler);
        const studyThisBtn = itemCard.querySelector('.btn-study-this-card');
        if (studyThisBtn) studyThisBtn.addEventListener('click', studyCardHandler);

        // Star toggle
        const starBtn = itemCard.querySelector('.btn-search-star');
        if (starBtn) {
          starBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            promptFolderSelectAndAdd(card, () => {
              renderUnifiedSearchResults(rawQuery);
            });
          });
        }

        targetDom.appendChild(itemCard);
      });
    }

    // Populate Sidebar
    if (sidebarContainer) {
      populateContainer(sidebarContainer, false);
    }

    // Populate Dropdown under search input and show it
    if (dropdownContainer) {
      dropdownContainer.classList.remove('hidden');
      populateContainer(dropdownContainer, true);
      // Restore previous scroll position so user doesn't lose place when expanding/collapsing
      if (prevScrollTop > 0) {
        dropdownContainer.scrollTop = prevScrollTop;
      }
    }
  }

  // --- PC / Tablet / Mobile Layout (Responsive 2-Column on Desktop & Tablet, Centered on Mobile) ---
  function isTabletOrDesktop() {
    const ua = navigator.userAgent || '';
    const touchPoints = navigator.maxTouchPoints || 0;
    // iPad (including iPadOS 13+ which presents as MacIntel with touch points)
    const isIpad = (/iPad/i.test(ua)) || (/Macintosh/i.test(ua) && touchPoints > 1);
    // Android tablet: Android UA without Mobile, or containing Tablet
    const isAndroidTablet = (/Android/i.test(ua) && !/Mobile/i.test(ua)) || (/Tablet/i.test(ua));
    // Screen width: tablets / PC screens (>= 768px)
    const isWide = (window.innerWidth || 0) >= 768;
    return isIpad || isAndroidTablet || isWide;
  }

  function initLayoutMode() {
    const sidebar = document.getElementById('vocabSidebar');
    const mainContainer = document.getElementById('mainContainer');
    const viewFlashcards = document.getElementById('viewFlashcards');
    const btnMarkReview = document.getElementById('btnMarkReview');
    const btnMarkKnown = document.getElementById('btnMarkKnown');
    const containerToggleAutoAudio = document.getElementById('containerToggleAutoAudio');
    const containerToggleFurigana = document.getElementById('containerToggleFurigana');
    const btnToggleAutoAudioMobile = document.getElementById('btnToggleAutoAudioMobile');
    const btnToggleFuriganaMobile = document.getElementById('btnToggleFuriganaMobile');
    const folderOverviewPanel = document.getElementById('folderOverviewPanel');

    function applyLayout() {
      const isDesktop = isTabletOrDesktop();

      // 1. FIX-232: Layout is cleanly controlled by #fcAppShell (PC left rail / Mobile top 4-tab bar)
      // Keep mainContainer full-width inside #fcAppShell on pure white canvas
      if (mainContainer) {
        mainContainer.className = isDesktop
          ? 'flex-1 min-w-0 w-full bg-white px-6 pt-5 pb-5 transition-all'
          : 'flex-1 min-w-0 w-full bg-white px-2 pt-1.5 pb-3 transition-all';
      }

      // 2. Keep #viewFlashcards as clean block wrapper for 2-step Directory → Front Study Stage
      if (viewFlashcards) {
        viewFlashcards.classList.remove('flex-row', 'items-start', 'flex-col');
      }

      // 3. 「あとで復習」「覚えた」は全デバイスで常時表示、左右矢印はPC/タブレットのみ、スワイプ案内はスマホのみ
      if (btnMarkReview) {
        btnMarkReview.classList.remove('hidden');
        btnMarkReview.classList.add('flex');
      }
      if (btnMarkKnown) {
        btnMarkKnown.classList.remove('hidden');
        btnMarkKnown.classList.add('flex');
      }
      const btnPrevEl = document.getElementById('btnPrev');
      const btnNextEl = document.getElementById('btnNext');
      const mobileCardPager = document.getElementById('mobileCardPager');
      const mobileSwipeHintEl = document.getElementById('mobileSwipeHint');
      if (btnPrevEl) {
        btnPrevEl.classList.toggle('hidden', !isDesktop);
        btnPrevEl.classList.toggle('flex', isDesktop);
      }
      if (btnNextEl) {
        btnNextEl.classList.toggle('hidden', !isDesktop);
        btnNextEl.classList.toggle('flex', isDesktop);
      }
      if (mobileCardPager) {
        mobileCardPager.classList.add('hidden');
        mobileCardPager.classList.remove('flex');
      }
      if (mobileSwipeHintEl) {
        mobileSwipeHintEl.classList.toggle('hidden', isDesktop);
      }

      // 4. Header Audio, Furigana & PC Language Switches
      if (containerToggleAutoAudio) {
        if (isDesktop) {
          containerToggleAutoAudio.classList.remove('hidden');
          containerToggleAutoAudio.classList.add('flex');
        } else {
          containerToggleAutoAudio.classList.add('hidden');
          containerToggleAutoAudio.classList.remove('flex');
        }
      }
      if (containerToggleFurigana) {
        if (isDesktop) {
          containerToggleFurigana.classList.remove('hidden');
          containerToggleFurigana.classList.add('flex');
        } else {
          containerToggleFurigana.classList.add('hidden');
          containerToggleFurigana.classList.remove('flex');
        }
      }
      const headerLangSel = document.getElementById('headerLangSelect');
      if (headerLangSel) {
        headerLangSel.classList.toggle('hidden', !isDesktop);
      }
      if (btnToggleAutoAudioMobile) {
        if (isDesktop) btnToggleAutoAudioMobile.classList.add('hidden');
        else btnToggleAutoAudioMobile.classList.remove('hidden');
      }
      if (btnToggleFuriganaMobile) {
        if (isDesktop) btnToggleFuriganaMobile.classList.add('hidden');
        else btnToggleFuriganaMobile.classList.remove('hidden');
      }

      // 5. Sync 2-step Directory ↔ Front Flashcard visibility
      if (typeof syncFlashcardStepUI === 'function') syncFlashcardStepUI();
    }

    let mobileFolderPickerOpen = false;
    window.__syncMobileFolderPickerUI = function(openState) {
      if (typeof openState === 'boolean') mobileFolderPickerOpen = openState;
      applyLayout();
    };
    const _mobToggleBtn = document.getElementById('mobileFolderToggleBar');
    if (_mobToggleBtn && !_mobToggleBtn.dataset.boundMobileToggle) {
      _mobToggleBtn.dataset.boundMobileToggle = '1';
      _mobToggleBtn.addEventListener('click', () => {
        if (currentNavLevel === 'study') {
          currentNavLevel = 'folders';
          mobileFolderPickerOpen = true;
        } else {
          mobileFolderPickerOpen = !mobileFolderPickerOpen;
        }
        applyLayout();
      });
    }

    applyLayout();
    window.addEventListener('resize', applyLayout);
    window.addEventListener('orientationchange', () => setTimeout(applyLayout, 100));
  }

  let _isSettingStudentInternal = false;
  let _isFlashcardBootComplete = false;
  let _setStudentSeq = 0;
  let _lastEffectiveTeacherFlag = null;

  async function setStudent(student, opts) {
    const fromExternalSync = !!(opts && opts.fromExternalSync);
    const mySeq = ++_setStudentSeq;
    _isSettingStudentInternal = true;
    currentStudent = student;
    if (student && (student.id === 'haku' || student.id === 'admin') && !fromExternalSync) {
      safeLocalStorageSet('haku_teacher_session', 'true');
      safeLocalStorageSet('haku_teacher_student_view_mode', 'false');
    }
    const isDirectTeacher = !!(student && (student.id === 'haku' || student.id === 'admin'));
    const isTeacher = (window.AppAuth && typeof window.AppAuth.isTeacher === 'function')
      ? window.AppAuth.isTeacher()
      : isDirectTeacher;
    _lastEffectiveTeacherFlag = isTeacher;

    const drawerBtnOpenAdmin = document.getElementById('drawerBtnOpenAdmin');
    if (drawerBtnOpenAdmin) {
      if (isTeacher) {
        drawerBtnOpenAdmin.classList.remove('hidden');
      } else {
        drawerBtnOpenAdmin.classList.add('hidden');
        const vAdm = document.getElementById('viewAdmin');
        if (vAdm && !vAdm.classList.contains('hidden')) {
          switchView('flashcards');
        }
      }
    }
    const headerTeacherBtn = document.getElementById('userBtn');
    if (headerTeacherBtn) {
      if (isTeacher) {
        headerTeacherBtn.classList.remove('hidden');
        headerTeacherBtn.classList.add('flex');
      } else {
        headerTeacherBtn.classList.add('hidden');
        headerTeacherBtn.classList.remove('flex');
      }
    }

    const drawerName = document.getElementById('drawerStudentName');
    const drawerStatus = document.getElementById('drawerStudentStatus');
    const drawerBtnLogin = document.getElementById('drawerBtnLogin');
    const drawerBtnLogout = document.getElementById('drawerBtnLogout');
    const btnLoginLogout = document.getElementById('btnLoginLogout');

    if (student) {
      try {
        safeLocalStorageSet('haku_current_student_id', student.id);
        if (window.AppAuth && typeof window.AppAuth.refreshCurrentStudent === 'function') {
          window.AppAuth.refreshCurrentStudent();
          if (!fromExternalSync && typeof window.AppAuth.broadcastAuthSync === 'function') {
            window.AppAuth.broadcastAuthSync();
          }
          window.AppAuth.updateAllHeaderUI();
        }
      } finally {
        _isSettingStudentInternal = false;
      }
      const isTrialStudent = !!(student && student.id === 'trial');
      const badgeEl = document.getElementById('headerStudentBadge');
      if (badgeEl) {
        if (isTrialStudent) {
          badgeEl.textContent = '体験';
          badgeEl.style.background = '#EFF7F3';
          badgeEl.style.borderColor = '#A8CBB9';
          badgeEl.style.color = '#205442';
        } else {
          badgeEl.style.background = '';
          badgeEl.style.borderColor = '';
          badgeEl.style.color = '';
          badgeEl.textContent = isTeacher
            ? (isDirectTeacher ? 'ハク先生' : `先生 → ${student.name}`)
            : `Student: ${student.name}`;
        }
      }
      // Update drawer student display
      if (drawerName) drawerName.textContent = isTrialStudent ? '体験' : student.name;
      if (drawerStatus) drawerStatus.textContent = isTrialStudent ? 'Trial Mode' : (isTeacher ? 'Teacher Mode' : 'Logged In');
      if (drawerBtnLogin) drawerBtnLogin.textContent = 'Switch ID';
      if (drawerBtnLogout) drawerBtnLogout.classList.remove('hidden');
      if (btnLoginLogout) btnLoginLogout.classList.remove('hidden');

      // Auto-switch language based on student profile!
      // If teacher is previewing student view without picking a target student, default to English.
      currentLang = isTrialStudent
        ? (student.lang || localStorage.getItem('haku_trial_lang_v1') || 'en')
        : ((!isTeacher && isDirectTeacher) ? 'en' : (student.lang || 'en'));
      const drawerLangSelect = document.getElementById('drawerLangSelect');
      if (drawerLangSelect) drawerLangSelect.value = currentLang;
      const cardLangSelect = document.getElementById('cardLangSelect');
      if (cardLangSelect) cardLangSelect.value = currentLang;
      const headerLangSelect = document.getElementById('headerLangSelect');
      if (headerLangSelect) headerLangSelect.value = currentLang;

      if (!isTeacher && !fromExternalSync) {
        showToast(`Logged in as ${student.name}`);
      }

      // First load local cache immediately for instantaneous UI responsiveness
      loadMylistForCurrentStudent();
      applyUiLanguage(currentLang);
      updateActiveDeck();
      if (typeof updateResumeLastDeckButton === 'function') updateResumeLastDeckButton();

      // Authenticate with Firebase & sync latest cloud data safely (REST-first, zero Auth collision!)
      const beforeMylistJson = localStorage.getItem(`haku_mylist_${student.id}`) || '[]';
      let cloudChanged = false;
      try {
        cloudChanged = await syncStudentFromCloud(student.id);
        if (mySeq !== _setStudentSeq) return;
      } catch (err) {
        console.warn('setStudent cloud sync note:', err);
      }
      if (mySeq !== _setStudentSeq) return;
      const afterMylistJson = localStorage.getItem(`haku_mylist_${student.id}`) || '[]';
      if (cloudChanged || afterMylistJson !== beforeMylistJson) {
        loadMylistForCurrentStudent();
        updateMylistBadge();
        const mvAfterLogin = document.getElementById('viewMylist');
        if (mvAfterLogin && !mvAfterLogin.classList.contains('hidden')) {
          renderMylistView();
        }
        // ★ 起動直後にユーザーがすでにカードをめくったり次へ進めていた場合、現在位置や表裏を勝手にリセットしない！
        if (currentDeckFilter === 'mine' && !isMylistStudyMode && !isSearchStudyMode) {
          updateActiveDeck(true);
        }
      }
    } else {
      try {
        if (!fromExternalSync && window.AppAuth && typeof window.AppAuth.logout === 'function') {
          window.AppAuth.logout();
        } else {
          localStorage.removeItem('haku_current_student_id');
          if (window.AppAuth && typeof window.AppAuth.refreshCurrentStudent === 'function') {
            window.AppAuth.refreshCurrentStudent();
            window.AppAuth.updateAllHeaderUI();
          }
        }
      } finally {
        _isSettingStudentInternal = false;
      }
      const badgeEl = document.getElementById('headerStudentBadge');
      if (badgeEl) {
        badgeEl.textContent = 'Student: Guest';
        badgeEl.style.background = '';
        badgeEl.style.borderColor = '';
        badgeEl.style.color = '';
      }
      if (drawerName) drawerName.textContent = 'Guest';
      if (drawerStatus) drawerStatus.textContent = 'Not logged in';
      if (drawerBtnLogin) drawerBtnLogin.textContent = 'Log In';
      if (drawerBtnLogout) drawerBtnLogout.classList.add('hidden');
      if (btnLoginLogout) btnLoginLogout.classList.add('hidden');
      if (drawerBtnOpenAdmin) drawerBtnOpenAdmin.classList.add('hidden');
      const vAdm2 = document.getElementById('viewAdmin');
      if (vAdm2 && !vAdm2.classList.contains('hidden')) {
        switchView('flashcards');
      }
      if (fbAuth && fbAuth.currentUser) {
        fbAuth.signOut().catch(() => {});
      }
      if (currentLang === 'ja' && (!window.AppAuth || typeof window.AppAuth.isEnglishUi !== 'function' || window.AppAuth.isEnglishUi())) {
        currentLang = 'en';
        const drawerLangSelect = document.getElementById('drawerLangSelect');
        if (drawerLangSelect) drawerLangSelect.value = currentLang;
        const cardLangSelect = document.getElementById('cardLangSelect');
        if (cardLangSelect) cardLangSelect.value = currentLang;
        const headerLangSelect = document.getElementById('headerLangSelect');
        if (headerLangSelect) headerLangSelect.value = currentLang;
      }
      loadMylistForCurrentStudent();
      applyUiLanguage(currentLang);
      updateActiveDeck();
      if (typeof updateResumeLastDeckButton === 'function') updateResumeLastDeckButton();
    }
  }

  let mylistFolders = []; // array of { id, name }
  let mylistCardFolderMap = {}; // cardId -> folderId (or null for root/unfiled)
  let activeMylistFolderId = 'all'; // 'all' or folderId

  // ★ 生徒別データ完全分離ガード: 他生徒専用の予約済みIDレンジ・専用カードIDの混入を永久ブロック
  const EXCLUSIVE_STUDENT_DOC_RANGES = {
    '0012': [1, 289],      // みどりさん
    '0011': [290, 498],    // Keyvinさん
    '0013': [499, 538],    // ななさん
    '0014': [539, 639],    // Danielさん
    '0015': [640, 873],    // Stephenさん
    '0016': [874, 1144],   // ジウンさん
    '0017': [1145, 1213],  // ハウンさん
    '0018': [1214, 1232],  // Justinさん
    '0019': [1233, 1314],  // ミンギさん
    '0020': [1315, 1397],  // Colinさん
    '0021': [1398, 1598],  // ともやさん
    '0022': [1599, 1602]   // 生徒22
  };

  function isForeignExclusiveCardIdForStudent(studentId, cardId) {
    if (!studentId || studentId === 'guest' || studentId === 'haku' || studentId === 'admin') return false;
    if (!cardId || typeof cardId !== 'string') return false;
    // みどりさん(0012)専用キュレーションID
    if (cardId.startsWith('card_midori_') || cardId === 'card_1791393927923_pd4xbi') {
      return studentId !== '0012';
    }
    // 生徒専用名前付きプレフィックス
    if (cardId.startsWith('class_word_nana_')) {
      if (studentId === '0013') return false;
      if (studentId === '0023' && Array.isArray(window.CLASS_ARUN_IDS) && window.CLASS_ARUN_IDS.includes(cardId)) return false;
      return true;
    }
    if (cardId.startsWith('class_word_0027_')) return studentId !== '0027';
    if (cardId.startsWith('class_word_0028_')) return studentId !== '0028';
    if (cardId.startsWith('card_0023_')) return studentId !== '0023';
    if (cardId.startsWith('card_0034_')) return studentId !== '0034';
    const migCardMatch = /^card_mig_([^_]+)_/.exec(cardId);
    if (migCardMatch) return migCardMatch[1] !== studentId;
    // 連番レンジ class_word_0001..1602 の所有者チェック（Arun 0023 の公式 CLASS_ARUN_IDS は許可）
    if (/^class_word_\d{4}$/.test(cardId)) {
      const num = parseInt(cardId.slice('class_word_'.length), 10);
      if (studentId === '0023' && Array.isArray(window.CLASS_ARUN_IDS) && window.CLASS_ARUN_IDS.includes(cardId)) {
        return false;
      }
      for (const [ownerId, range] of Object.entries(EXCLUSIVE_STUDENT_DOC_RANGES)) {
        if (num >= range[0] && num <= range[1]) {
          return ownerId !== studentId;
        }
      }
    }
    return false;
  }

  function fcLocalYmd(rawVal) {
    if (rawVal) {
      if (typeof rawVal === 'string') {
        const t = rawVal.trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
        const d = new Date(t);
        if (!isNaN(d.getTime()) && d.getFullYear() >= 2015 && d.getFullYear() <= 2100) {
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }
      } else if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
        const d = new Date(rawVal);
        if (!isNaN(d.getTime()) && d.getFullYear() >= 2015 && d.getFullYear() <= 2100) {
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }
      }
    }
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  function mergeMylistMetaMaps(cloudMeta, localMeta) {
    const out = {};
    const cObj = (cloudMeta && typeof cloudMeta === 'object' && !Array.isArray(cloudMeta)) ? cloudMeta : {};
    const lObj = (localMeta && typeof localMeta === 'object' && !Array.isArray(localMeta)) ? localMeta : {};
    const keys = new Set([...Object.keys(cObj), ...Object.keys(lObj)]);
    keys.forEach(k => {
      const cm = (cObj[k] && typeof cObj[k] === 'object') ? cObj[k] : null;
      const lm = (lObj[k] && typeof lObj[k] === 'object') ? lObj[k] : null;
      if (!cm && lm) { out[k] = { ...lm }; return; }
      if (cm && !lm) { out[k] = { ...cm }; return; }
      if (!cm && !lm) return;
      const cmNewer = Boolean(cm.updatedAt && (!lm.updatedAt || cm.updatedAt > lm.updatedAt));
      const base = cmNewer ? { ...lm, ...cm } : { ...cm, ...lm };
      if (!base.addedAt) base.addedAt = lm.addedAt || cm.addedAt || '';
      if (!base.savedDate) base.savedDate = lm.savedDate || cm.savedDate || '';
      out[k] = base;
    });
    return out;
  }

  // ★ クラウド正本リセット同期 (localResetRev): サーバー側で混入浄化を実施した際、
  //    各端末の古いローカルキャッシュから混入データがクラウドへ逆流しないよう1回で正本置換する
  function applyCloudResetSnapshotForStudent(studentId, cloudData) {
    if (!studentId || studentId === 'guest' || studentId === 'trial' || !cloudData || typeof cloudData !== 'object') return false;
    const cloudRev = Number(cloudData.localResetRev || 0);
    if (!cloudRev || cloudRev <= 0) return false;
    const revKey = `haku_synced_rev_${studentId}`;
    const localRev = Number(localStorage.getItem(revKey) || 0);
    if (localRev >= cloudRev) return false;

    const cleanRemoved = Array.isArray(cloudData.removedIds) ? cloudData.removedIds.filter(Boolean) : [];
    const remSet = new Set(cleanRemoved);
    const cleanMylist = Array.from(new Set(
      (Array.isArray(cloudData.mylist) ? cloudData.mylist : [])
        .filter(id => typeof id === 'string' && id && !remSet.has(id) && !isForeignExclusiveCardIdForStudent(studentId, id))
    ));
    const cleanMylistSet = new Set(cleanMylist);

    const cleanCustomCards = (Array.isArray(cloudData.customCards) ? cloudData.customCards : [])
      .filter(c => c && c.id && !isStubCard(c) && !isCorruptedCard(c) && !remSet.has(c.id) && !remSet.has(c.word) && !isForeignExclusiveCardIdForStudent(studentId, c.id));

    // vocabList と haku_all_custom_cards に正本カスタムカード定義を補完（他生徒のカードは壊さない）
    try {
      let storedAll = [];
      try { storedAll = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]'); } catch (e) {}
      if (!Array.isArray(storedAll)) storedAll = [];
      let vocabUpdated = false;
      cleanCustomCards.forEach(card => {
        const isOverwriteSafe = !card.id.startsWith('class_word_');
        const vIdx = vocabList.findIndex(c => c && c.id === card.id);
        if (vIdx < 0) {
          vocabList.push({ ...card, isCustom: true });
          vocabUpdated = true;
        } else if (isStubCard(vocabList[vIdx]) || isOverwriteSafe) {
          vocabList[vIdx] = { ...vocabList[vIdx], ...card, isCustom: true };
          vocabUpdated = true;
        }
        const sIdx = storedAll.findIndex(c => c && c.id === card.id);
        if (sIdx < 0) {
          storedAll.push({ ...card, isCustom: true });
          vocabUpdated = true;
        } else if (isStubCard(storedAll[sIdx]) || isOverwriteSafe) {
          storedAll[sIdx] = { ...storedAll[sIdx], ...card, isCustom: true };
          vocabUpdated = true;
        }
      });
      if (vocabUpdated) {
        safeLocalStorageSet('haku_vocab_data', JSON.stringify(vocabList));
        safeLocalStorageSet('haku_all_custom_cards', JSON.stringify(storedAll));
      }
    } catch (e) {}

    const rawFolderMap = (cloudData.cardFolderMap && typeof cloudData.cardFolderMap === 'object' && !Array.isArray(cloudData.cardFolderMap))
      ? cloudData.cardFolderMap : {};
    const cleanFolderMap = {};
    Object.keys(rawFolderMap).forEach(k => {
      if (cleanMylistSet.has(k) && !isForeignExclusiveCardIdForStudent(studentId, k)) {
        cleanFolderMap[k] = rawFolderMap[k];
      }
    });

    const cleanFolders = Array.isArray(cloudData.folders) && cloudData.folders.length > 0
      ? cloudData.folders
      : (Array.isArray(cloudData.mylistFolders) && cloudData.mylistFolders.length > 0
        ? cloudData.mylistFolders
        : [
            { id: 'folder_class_words', name: '授業で習った言葉' },
            { id: 'folder_learned', name: '覚えた！' },
            { id: 'folder_review', name: 'もう一度！' }
          ]);

    safeLocalStorageSet(`haku_removed_ids_${studentId}`, JSON.stringify(cleanRemoved));
    safeLocalStorageSet(`haku_mylist_${studentId}`, JSON.stringify(cleanMylist));
    safeLocalStorageSet(`haku_custom_cards_${studentId}`, JSON.stringify(cleanCustomCards));
    safeLocalStorageSet(`haku_mylist_card_map_${studentId}`, JSON.stringify(cleanFolderMap));
    safeLocalStorageSet(`haku_mylist_folders_${studentId}`, JSON.stringify(cleanFolders));
    if (cloudData.mylistMeta && typeof cloudData.mylistMeta === 'object' && !Array.isArray(cloudData.mylistMeta)) {
      try {
        const localMeta = JSON.parse(localStorage.getItem(`haku_mylist_meta_${studentId}`) || '{}') || {};
        safeLocalStorageSet(`haku_mylist_meta_${studentId}`, JSON.stringify(mergeMylistMetaMaps(cloudData.mylistMeta, localMeta)));
      } catch (e) {}
    }

    if (cloudData.wordNames && typeof cloudData.wordNames === 'object') {
      try { mergeWordNames(cloudData.wordNames); } catch (e) {}
    }

    // jlpt_progress_{studentId}.savedVocab もクラウド正本へ丸ごと置換（古い混入savedVocabの逆流を完全防止）
    try {
      const progKey = `jlpt_progress_${studentId}`;
      let prog = {};
      try { prog = JSON.parse(localStorage.getItem(progKey) || '{}') || {}; } catch (e) { prog = {}; }
      const cleanSavedVocab = (Array.isArray(cloudData.savedVocab) ? cloudData.savedVocab : [])
        .filter(v => v && v.word && !remSet.has(v.word) && (!v.id || (!remSet.has(v.id) && !isForeignExclusiveCardIdForStudent(studentId, v.id))));
      prog.savedVocab = cleanSavedVocab;
      if (Array.isArray(cloudData.completedLessons) || (cloudData.completedLessonsMeta && typeof cloudData.completedLessonsMeta === 'object')) {
        const normMeta = (arr, meta) => {
          const out = {};
          if (meta && typeof meta === 'object' && !Array.isArray(meta)) {
            Object.keys(meta).forEach(lid => {
              const e = meta[lid];
              if (e && typeof e === 'object') {
                const ts = Number(e.updatedAt || 0);
                out[lid] = { done: !!e.done, updatedAt: Number.isFinite(ts) && ts > 0 ? ts : 1 };
              }
            });
          }
          if (Array.isArray(arr)) {
            arr.forEach(lid => { if (typeof lid === 'string' && lid && !out[lid]) out[lid] = { done: true, updatedAt: 1 }; });
          }
          return out;
        };
        const locM = normMeta(prog.completedLessons, prog.completedLessonsMeta);
        const cldM = normMeta(cloudData.completedLessons, cloudData.completedLessonsMeta);
        const mergedM = {};
        new Set([...Object.keys(locM), ...Object.keys(cldM)]).forEach(lid => {
          const a = locM[lid], b = cldM[lid];
          if (a && !b) mergedM[lid] = a;
          else if (!a && b) mergedM[lid] = b;
          else if (b.updatedAt > a.updatedAt) mergedM[lid] = b;
          else if (a.updatedAt > b.updatedAt) mergedM[lid] = a;
          else mergedM[lid] = { done: !!(a.done || b.done), updatedAt: a.updatedAt };
        });
        prog.completedLessonsMeta = mergedM;
        prog.completedLessons = Object.keys(mergedM).filter(lid => mergedM[lid] && mergedM[lid].done);
      }
      safeLocalStorageSet(progKey, JSON.stringify(prog));
    } catch (e) {}

    safeLocalStorageSet(revKey, String(cloudRev));
    console.log(`Applied authoritative cloud reset snapshot (rev ${cloudRev}) for student ${studentId} 🧹✨`);
    return true;
  }

  function loadMylistForCurrentStudent() {
    const studentPrefix = currentStudent ? currentStudent.id : 'guest';
    const key = `haku_mylist_${studentPrefix}`;
    const foldersKey = `haku_mylist_folders_${studentPrefix}`;
    const mapKey = `haku_mylist_card_map_${studentPrefix}`;

    const saved = localStorage.getItem(key);
    const removedSet = new Set(JSON.parse(localStorage.getItem(`haku_removed_ids_${studentPrefix}`) || '[]'));
    const rawSavedList = saved ? JSON.parse(saved) : [];
    mylistSet = new Set((Array.isArray(rawSavedList) ? rawSavedList : []).filter(id => id && !removedSet.has(id) && !isForeignExclusiveCardIdForStudent(studentPrefix, id)));
    let foreignPurgedOnLoad = Array.isArray(rawSavedList) && mylistSet.size !== rawSavedList.filter(id => id && !removedSet.has(id)).length;

    // Sync any items saved in JLPT / Portal (jlpt_progress_{studentPrefix}.savedVocab) into mylistSet & vocabList
    try {
      const stCustom = JSON.parse(safeLocalStorageGet(`haku_custom_cards_${studentPrefix}`) || '[]');
      if (Array.isArray(stCustom)) {
        stCustom.forEach(c => {
          if (c && c.id && c.word && !removedSet.has(c.id) && !removedSet.has(c.word) && !isCorruptedCard(c) && !isForeignExclusiveCardIdForStudent(studentPrefix, c.id)) {
            if (!vocabList.find(v => v.id === c.id)) vocabList.push({ ...c, isCustom: true });
          }
        });
      }
      const progRaw = localStorage.getItem(`jlpt_progress_${studentPrefix}`);
      if (progRaw) {
        const prog = JSON.parse(progRaw);
        if (prog && Array.isArray(prog.savedVocab)) {
          let storedAll = [];
          try { storedAll = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]'); } catch(e) {}
          let storedAllChanged = false;
          prog.savedVocab.forEach(v => {
            if (!v || !v.word || removedSet.has(v.word) || (v.id && (removedSet.has(v.id) || isForeignExclusiveCardIdForStudent(studentPrefix, v.id)))) return;
            // 1) ID完全一致を最優先（他生徒専用IDを絶対に拾わない）
            let matchedCard = (v.id && vocabList.find(c => c && c.id === v.id && !isForeignExclusiveCardIdForStudent(studentPrefix, c.id))) || null;
            // 2) ID一致が無い場合のみ、他生徒専用IDを除いた同一単語（自生徒カード→シードカード→その他）で照合
            if (!matchedCard) {
              const candidates = vocabList.filter(c => c && c.word === v.word && !isForeignExclusiveCardIdForStudent(studentPrefix, c.id));
              matchedCard =
                candidates.find(c => c.studentId === studentPrefix) ||
                candidates.find(c => c.id && !c.id.startsWith('class_word_') && !c.studentId) ||
                candidates.find(c => c.id && !c.id.startsWith('class_word_')) ||
                candidates[0] ||
                null;
            }
            if (!matchedCard) {
              const cId = v.cardId || v.id || `card_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
              const mStr = v.meaning || v.word;
              const safeJa = /[\uAC00-\uD7AF]/.test(mStr) ? v.word : mStr;
              matchedCard = {
                id: cId,
                word: v.word,
                reading: v.reading || '',
                category: v.level || 'JLPT',
                level: v.level || 'JLPT',
                meaning: { en: mStr, ja: safeJa, zh_TW: mStr, zh_CN: mStr, ko: mStr, zh_HK: mStr, fr: mStr },
                example: {
                  ja: v.exampleJa || '',
                  en: v.exampleNative || '',
                  zh_TW: v.exampleNative || '',
                  zh_CN: v.exampleNative || '',
                  ko: v.exampleNative || '',
                  zh_HK: v.exampleNative || '',
                  fr: v.exampleNative || ''
                },
                studentId: studentPrefix,
                isCustom: true,
                source: v.source || 'jlpt',
                createdAt: v.addedAt ? (new Date(v.addedAt).getTime() || Date.now()) : Date.now()
              };
              vocabList.push(matchedCard);
              if (!storedAll.find(c => c.id === matchedCard.id)) {
                storedAll.push(matchedCard);
                storedAllChanged = true;
              }
            }
            if (matchedCard && matchedCard.id && !isForeignExclusiveCardIdForStudent(studentPrefix, matchedCard.id) && !mylistSet.has(matchedCard.id)) {
              mylistSet.add(matchedCard.id);
            }
          });
          if (storedAllChanged) {
            safeLocalStorageSet('haku_all_custom_cards', JSON.stringify(storedAll));
            safeLocalStorageSet('haku_vocab_data', JSON.stringify(vocabList));
          }
        }
      }
    } catch (e) {}

    const savedFolders = localStorage.getItem(foldersKey);
    mylistFolders = savedFolders ? JSON.parse(savedFolders) : [];

    // Ensure the default folders are always present for every student:
    // 1. "授業で習った言葉" (folder_class_words)
    // 2. "覚えた！" (folder_learned)
    // 3. "もう一度！" (folder_review)
    const CLASS_FOLDER_ID = 'folder_class_words';
    const CLASS_FOLDER_NAME = '授業で習った言葉';
    const LEARNED_FOLDER_ID = 'folder_learned';
    const LEARNED_FOLDER_NAME = '覚えた！';
    const REVIEW_FOLDER_ID = 'folder_review';
    const REVIEW_FOLDER_NAME = 'もう一度！';

    let foldersUpdated = false;
    if (!mylistFolders.find(f => f.id === CLASS_FOLDER_ID || f.name === CLASS_FOLDER_NAME)) {
      mylistFolders.unshift({ id: CLASS_FOLDER_ID, name: CLASS_FOLDER_NAME });
      foldersUpdated = true;
    }
    if (!mylistFolders.find(f => f.id === LEARNED_FOLDER_ID || f.name === LEARNED_FOLDER_NAME)) {
      mylistFolders.push({ id: LEARNED_FOLDER_ID, name: LEARNED_FOLDER_NAME });
      foldersUpdated = true;
    }
    if (!mylistFolders.find(f => f.id === REVIEW_FOLDER_ID || f.name === REVIEW_FOLDER_NAME)) {
      mylistFolders.push({ id: REVIEW_FOLDER_ID, name: REVIEW_FOLDER_NAME });
      foldersUpdated = true;
    }
    if (foldersUpdated) {
      safeLocalStorageSet(foldersKey, JSON.stringify(mylistFolders));
    }

    const savedMap = localStorage.getItem(mapKey);
    mylistCardFolderMap = savedMap ? JSON.parse(savedMap) : {};

    // Exact Google Doc Tab Word Mappings per Student
    // 1: みどりさん (0012) -> class_word_0001 ~ class_word_0289 (289 words)
    // 2: Keyvinさん (0011) -> class_word_0290 ~ class_word_0498 (209 words)
    // 3: ななさん (0013) -> class_word_0499 ~ class_word_0538 (40 words)
    // 4: Danielさん (0014) -> class_word_0539 ~ class_word_0639 (101 words)
    // 5: Stephenさん (0015) -> class_word_0640 ~ class_word_0873 (234 words)
    // 6: ジウンさん (0016) -> class_word_0874 ~ class_word_1144 (271 words)
    // 7: ハウンさん (0017) -> class_word_1145 ~ class_word_1213 (69 words)
    // 8: Justinさん (0018) -> class_word_1214 ~ class_word_1232 (19 words)
    // 9: ミンギさん (0019) -> class_word_1233 ~ class_word_1314 (82 words)
    // 10: Colinさん (0020) -> class_word_1315 ~ class_word_1397 (83 words)
    // 11: ともやさん (0021) -> class_word_1398 ~ class_word_1598 (201 words)
    // 12: 生徒22 (0022) -> class_word_1599 ~ class_word_1602 (追加語彙)
    const STUDENT_DOC_RANGES = {
      '0012': [1, 289],
      '0011': [290, 498],
      '0013': [499, 538],
      '0014': [539, 639],
      '0015': [640, 873],
      '0016': [874, 1144],
      '0017': [1145, 1213],
      '0018': [1214, 1232],
      '0019': [1233, 1314],
      '0020': [1315, 1397],
      '0021': [1398, 1598],
      '0022': [1599, 1602]
    };

    const studentRange = STUDENT_DOC_RANGES[studentPrefix];
    if (studentRange) {
      let needsSave = false;
      const [startNum, endNum] = studentRange;
      for (let num = startNum; num <= endNum; num++) {
        const cId = `class_word_${String(num).padStart(4, '0')}`;
        if (!mylistSet.has(cId)) {
          mylistSet.add(cId);
          needsSave = true;
        }
        if (!mylistCardFolderMap[cId]) {
          mylistCardFolderMap[cId] = CLASS_FOLDER_ID;
          needsSave = true;
        }
      }
      if (studentPrefix === '0012') {
        const mCardId = 'card_1791393927923_pd4xbi';
        if (!mylistSet.has(mCardId)) {
          mylistSet.add(mCardId);
          needsSave = true;
        }
        if (!mylistCardFolderMap[mCardId]) {
          mylistCardFolderMap[mCardId] = CLASS_FOLDER_ID;
          needsSave = true;
        }
        // Ensure Midori's curated cards are present
        MIDORI_NEW_CARD_IDS.forEach(id => {
          if (!mylistSet.has(id)) {
            mylistSet.add(id);
            needsSave = true;
          }
          if (!mylistCardFolderMap[id]) {
            mylistCardFolderMap[id] = CLASS_FOLDER_ID;
            needsSave = true;
          }
        });
      }
      if (currentStudent && currentStudent.id === '0014') {
        DANIEL_NEW_CARD_IDS.forEach(id => {
          if (!mylistSet.has(id)) {
            mylistSet.add(id);
            needsSave = true;
          }
          if (!mylistCardFolderMap[id]) {
            mylistCardFolderMap[id] = CLASS_FOLDER_ID;
            needsSave = true;
          }
        });
      }

      // Universal self-healing: automatically purge any corrupted/dialect card from this student's mylist
      Array.from(mylistSet).forEach(cId => {
        const card = getCardById(cId);
        if (card && isCorruptedCard(card)) {
          mylistSet.delete(cId);
          delete mylistCardFolderMap[cId];
          needsSave = true;
        }
      });

      if (needsSave) {
        safeLocalStorageSet(key, JSON.stringify(Array.from(mylistSet)));
        safeLocalStorageSet(mapKey, JSON.stringify(mylistCardFolderMap));
      }
    } else if (studentPrefix === '0013') {
      let needsSave = false;
      const nanaIds = window.CLASS_NANA_IDS || [];
      nanaIds.forEach(cId => {
        if (!mylistSet.has(cId)) {
          mylistSet.add(cId);
          needsSave = true;
        }
        if (!mylistCardFolderMap[cId]) {
          mylistCardFolderMap[cId] = CLASS_FOLDER_ID;
          needsSave = true;
        }
      });
      if (needsSave) {
        safeLocalStorageSet(key, JSON.stringify(Array.from(mylistSet)));
        safeLocalStorageSet(mapKey, JSON.stringify(mylistCardFolderMap));
      }
    } else if (studentPrefix === '0013') {
      let needsSave = false;
      const nanaIds = window.CLASS_NANA_IDS || [];
      nanaIds.forEach(cId => {
        if (!mylistSet.has(cId)) {
          mylistSet.add(cId);
          needsSave = true;
        }
        if (!mylistCardFolderMap[cId]) {
          mylistCardFolderMap[cId] = CLASS_FOLDER_ID;
          needsSave = true;
        }
      });
      if (needsSave) {
        safeLocalStorageSet(key, JSON.stringify(Array.from(mylistSet)));
        safeLocalStorageSet(mapKey, JSON.stringify(mylistCardFolderMap));
      }
    } else if (studentPrefix === '0023') {
      let needsSave = false;
      const arunIds = window.CLASS_ARUN_IDS || (typeof ARUN_CLASS_WORD_IDS !== 'undefined' ? ARUN_CLASS_WORD_IDS : []);
      arunIds.forEach(cId => {
        if (!mylistSet.has(cId)) {
          mylistSet.add(cId);
          needsSave = true;
        }
        if (!mylistCardFolderMap[cId]) {
          mylistCardFolderMap[cId] = CLASS_FOLDER_ID;
          needsSave = true;
        }
      });
      if (typeof ARUN_NEW_CARD_IDS !== 'undefined') {
        ARUN_NEW_CARD_IDS.forEach(cId => {
          if (!mylistSet.has(cId)) {
            mylistSet.add(cId);
            needsSave = true;
          }
          if (!mylistCardFolderMap[cId]) {
            mylistCardFolderMap[cId] = CLASS_FOLDER_ID;
            needsSave = true;
          }
        });
      }
      if (needsSave) {
        safeLocalStorageSet(key, JSON.stringify(Array.from(mylistSet)));
        safeLocalStorageSet(mapKey, JSON.stringify(mylistCardFolderMap));
      }
    } else if (studentPrefix === '0010' && typeof ELIIE_CURATED_CARDS !== 'undefined') {
      let needsSave = false;
      ELIIE_NEW_CARD_IDS.forEach(cId => {
        if (!mylistSet.has(cId)) {
          mylistSet.add(cId);
          needsSave = true;
        }
        if (!mylistCardFolderMap[cId]) {
          mylistCardFolderMap[cId] = CLASS_FOLDER_ID;
          needsSave = true;
        }
      });
      if (needsSave) {
        safeLocalStorageSet(key, JSON.stringify(Array.from(mylistSet)));
        safeLocalStorageSet(mapKey, JSON.stringify(mylistCardFolderMap));
      }
    } else if (studentPrefix === '0027') {
      let needsSave = false;
      const ids0027 = window.CLASS_0027_IDS || (window.CLASS_VOCAB_DATA || []).filter(c => c && c.studentId === '0027').map(c => c.id);
      Array.from(mylistSet).forEach(cId => {
        if (typeof cId !== 'string' || (cId.startsWith('card_') && !cId.startsWith('class_word_0027_'))) {
          mylistSet.delete(cId);
          delete mylistCardFolderMap[cId];
          needsSave = true;
        }
      });
      ids0027.forEach(cId => {
        if (!mylistSet.has(cId)) {
          mylistSet.add(cId);
          needsSave = true;
        }
        if (!mylistCardFolderMap[cId]) {
          mylistCardFolderMap[cId] = CLASS_FOLDER_ID;
          needsSave = true;
        }
      });
      if (needsSave) {
        safeLocalStorageSet(key, JSON.stringify(Array.from(mylistSet)));
        safeLocalStorageSet(mapKey, JSON.stringify(mylistCardFolderMap));
      }
    } else if (studentPrefix === '0028') {
      let needsSave = false;
      const ids0028 = window.CLASS_0028_IDS || (window.CLASS_VOCAB_DATA || []).filter(c => c && c.studentId === '0028').map(c => c.id);
      Array.from(mylistSet).forEach(cId => {
        if (typeof cId !== 'string' || (cId.startsWith('card_') && !cId.startsWith('class_word_0028_'))) {
          mylistSet.delete(cId);
          delete mylistCardFolderMap[cId];
          needsSave = true;
        }
      });
      ids0028.forEach(cId => {
        if (!mylistSet.has(cId)) {
          mylistSet.add(cId);
          needsSave = true;
        }
        if (!mylistCardFolderMap[cId]) {
          mylistCardFolderMap[cId] = CLASS_FOLDER_ID;
          needsSave = true;
        }
      });
      if (needsSave) {
        safeLocalStorageSet(key, JSON.stringify(Array.from(mylistSet)));
        safeLocalStorageSet(mapKey, JSON.stringify(mylistCardFolderMap));
      }
    }

    // Universal auto-discovery: ensure static CLASS_VOCAB_DATA cards tagged with this student ID are included
    // (NOTE: Do NOT auto-sweep dynamic vocabList custom cards here, so shared/other-student imports never leak across students)
    let autoDiscoveredAny = false;
    const staticClassCards = (window.CLASS_VOCAB_DATA || []);
    staticClassCards.forEach(c => {
      if (c && c.id && !isForeignExclusiveCardIdForStudent(studentPrefix, c.id) && (c.studentId === studentPrefix || (Array.isArray(c.studentIds) && c.studentIds.includes(studentPrefix)))) {
        if (!mylistSet.has(c.id)) {
          mylistSet.add(c.id);
          autoDiscoveredAny = true;
        }
        if (!mylistCardFolderMap[c.id]) {
          mylistCardFolderMap[c.id] = CLASS_FOLDER_ID;
          autoDiscoveredAny = true;
        }
      }
    });
    if (autoDiscoveredAny) {
      safeLocalStorageSet(key, JSON.stringify(Array.from(mylistSet)));
      safeLocalStorageSet(mapKey, JSON.stringify(mylistCardFolderMap));
    }

    // Universal self-healing & strict deduplication for any student
    let needsCleanSave = !!foreignPurgedOnLoad;

    // 1. Purge corrupted cards, dialect cards, foreign-exclusive IDs, and duplicate manual imports
    Array.from(mylistSet).forEach(cId => {
      if (isForeignExclusiveCardIdForStudent(studentPrefix, cId)) {
        mylistSet.delete(cId);
        delete mylistCardFolderMap[cId];
        needsCleanSave = true;
        return;
      }
      const card = getCardById(cId);
      if (card && isCorruptedCard(card)) {
        mylistSet.delete(cId);
        delete mylistCardFolderMap[cId];
        needsCleanSave = true;
      }
    });

    // 2. Strict Deduplication by Japanese Word across My List
    // If multiple cards share the exact same Japanese word, keep only the highest quality/canonical card
    const wordCardMap = new Map();
    Array.from(mylistSet).forEach(cId => {
      const card = getCardById(cId);
      if (!card || isStubCard(card)) return;
      const w = (card.word || '').trim();
      if (!w) return;

      if (!wordCardMap.has(w)) {
        wordCardMap.set(w, { id: cId, card });
      } else {
        const existing = wordCardMap.get(w);
        const getScore = (id, c) => {
          if (id && (id.startsWith('class_word_0027_') || id.startsWith('class_word_0028_'))) return 3000;
          if ((typeof MIDORI_NEW_CARD_IDS !== 'undefined' && MIDORI_NEW_CARD_IDS.includes(id)) ||
              (typeof DANIEL_NEW_CARD_IDS !== 'undefined' && DANIEL_NEW_CARD_IDS.includes(id)) ||
              (typeof ELIIE_NEW_CARD_IDS !== 'undefined' && ELIIE_NEW_CARD_IDS.includes(id))) return 2000;
          if (id && id.startsWith('class_word_')) {
            const exLen = (c && c.example && c.example.ja) ? c.example.ja.length : 0;
            return 1500 + exLen;
          }
          if (id && id.startsWith('card_')) {
            const exLen = (c && c.example && c.example.ja) ? c.example.ja.length : 0;
            return 600 + exLen;
          }
          if (id && id.startsWith('seed_')) return 400;
          let s = 100;
          if (c && c.example && c.example.ja && !c.example.ja.includes('(')) s += 50;
          return s;
        };

        const newScore = getScore(cId, card);
        const oldScore = getScore(existing.id, existing.card);

        if (newScore > oldScore) {
          // Replace with better card
          mylistSet.delete(existing.id);
          delete mylistCardFolderMap[existing.id];
          wordCardMap.set(w, { id: cId, card });
        } else {
          // Keep existing card
          mylistSet.delete(cId);
          delete mylistCardFolderMap[cId];
        }
        needsCleanSave = true;
      }
    });


    if (needsCleanSave) {
      safeLocalStorageSet(key, JSON.stringify(Array.from(mylistSet)));
      safeLocalStorageSet(mapKey, JSON.stringify(mylistCardFolderMap));
    }

    updateMylistBadge();
  }

  // Master passcode registry across all students for reliable cloud auth
  const MASTER_STUDENT_PASSCODES = {
    'haku': 'ppooii0099',
    'admin': 'ppooii0099',
    'guest': '0000',
    '0001': '1122',
    '0002': '2233',
    '0003': '3344',
    '0004': '4455',
    '0005': '5566',
    '0006': '6677',
    '0007': '7788',
    '0008': '8899',
    '0009': '9900',
    '0010': '1133',
    '0011': '2244',
    '0012': '3355',
    '0013': '4466',
    '0014': '5577',
    '0015': '6688',
    '0016': '7799',
    '0017': '8800',
    '0018': '1155',
    '0019': '2266',
    '0020': '3377',
    '0021': '4488',
    '0022': '5599',
    '0023': '6600',
    '0024': '7788',
    '0025': '8899',
    '0026': '9900',
    '0027': '1122',
    '0028': '2233',
    '0029': '8877',
    '0030': '6688'
  };

  function getFcAuthCooldownStore() {
    if (typeof window === 'undefined') return {};
    window.__HAKU_AUTH_FAIL_COOLDOWN__ = window.__HAKU_AUTH_FAIL_COOLDOWN__ || {};
    return window.__HAKU_AUTH_FAIL_COOLDOWN__;
  }

  function isFcAuthCoolingDown(studentId, passcode) {
    const store = getFcAuthCooldownStore();
    const now = Date.now();
    const sid = String(studentId || '').toLowerCase();
    if (store[`${sid}::*`] && store[`${sid}::*`] > now) return true;
    if (passcode && store[`${sid}::${passcode}`] && store[`${sid}::${passcode}`] > now) return true;
    return false;
  }

  function markFcAuthCooldown(studentId, passcode, ms, lockWholeStudent = false) {
    const store = getFcAuthCooldownStore();
    const until = Date.now() + (ms || 5 * 60 * 1000);
    const sid = String(studentId || '').toLowerCase();
    if (passcode) store[`${sid}::${passcode}`] = until;
    if (lockWholeStudent) store[`${sid}::*`] = until;
  }

  // --- Firebase Cloud Sync Core ---
  // Authenticates student behind the scenes using internal virtual email (e.g. 0001@haku.local)
  // This satisfies Gemini's security rule: request.auth.token.email == studentId + '@haku.local'
  async function ensureStudentCloudAuth(studentId, passcode, options = {}) {
    if (!isFirebaseReady || !fbAuth || !studentId) return false;
    const lowerSid = String(studentId).toLowerCase();
    const curEmail = (fbAuth.currentUser && fbAuth.currentUser.email) ? String(fbAuth.currentUser.email).toLowerCase() : '';
    if (fcIsTeacherSessionNow() && lowerSid !== 'haku' && lowerSid !== 'admin' && !options.forceStudentSelf) {
      if (curEmail === 'haku@haku.local' || curEmail === 'admin@haku.local') return true;
      return ensureStudentCloudAuth('haku', 'ppooii0099', { allowCreate: false });
    }
    const virtualEmail = `${lowerSid}@haku.local`;
    const masterPass = (typeof MASTER_STUDENT_PASSCODES !== 'undefined' && MASTER_STUDENT_PASSCODES[studentId]) || '';
    const allowCreate = (typeof options.allowCreate === 'boolean') ? options.allowCreate : (lowerSid !== 'haku' && lowerSid !== 'admin');
    let passList = Array.from(new Set([passcode, masterPass].filter(Boolean)));
    if (lowerSid === 'haku' || lowerSid === 'admin') {
      passList = Array.from(new Set(['ppooii0099', 'ppooiillkk', passcode].filter(Boolean)));
    } else if (lowerSid === 'guest') {
      passList = ['0000', '1122'];
    }

    try {
      if (curEmail === virtualEmail && !options.force) {
        return true;
      }
      // Try sign in with candidate passcodes
      for (const curPass of passList) {
        if (!options.force && isFcAuthCoolingDown(studentId, curPass)) continue;
        const passwordStr = `haku_${curPass}_sec`;
        try {
          await fbAuth.signInWithEmailAndPassword(virtualEmail, passwordStr);
          return true;
        } catch (signInErr) {
          const code = (signInErr && signInErr.code) || '';
          const msg = String((signInErr && signInErr.message) || '').toUpperCase();
          if (code === 'auth/too-many-requests' || msg.includes('TOO_MANY_ATTEMPTS') || msg.includes('QUOTA_EXCEEDED')) {
            markFcAuthCooldown(studentId, curPass, 15 * 60 * 1000, true);
            return false;
          }
          if (code === 'auth/too-many-requests') {
            markFcAuthCooldown(studentId, curPass, 15 * 60 * 1000, true);
            return false;
          }
          if (allowCreate && (code === 'auth/user-not-found' || code === 'auth/invalid-credential')) {
            try {
              await fbAuth.createUserWithEmailAndPassword(virtualEmail, passwordStr);
              return true;
            } catch (createErr) {
              const cCode = (createErr && createErr.code) || '';
              if (cCode === 'auth/too-many-requests') {
                markFcAuthCooldown(studentId, curPass, 15 * 60 * 1000, true);
                return false;
              }
              markFcAuthCooldown(studentId, curPass, 5 * 60 * 1000, false);
            }
          } else {
            markFcAuthCooldown(studentId, curPass, 5 * 60 * 1000, false);
          }
        }
      }
    } catch (err) {
      console.warn('Firebase student auth note:', err.message);
    }
    return !!(fbAuth.currentUser && fbAuth.currentUser.email === virtualEmail);
  }

  // Sequential Promise Mutex to guarantee Firebase Auth switches never collide
  let cloudSyncMutex = Promise.resolve();
  function runWithCloudSyncLock(fn) {
    const next = cloudSyncMutex.then(() => fn().catch(err => {
      console.warn('Locked cloud sync operation error:', err);
      throw err;
    }));
    cloudSyncMutex = next.catch(() => {});
    return next;
  }

  // Direct REST API helpers for student cloud sync (shared sessionStorage cache + refreshToken + teacher-first token -> ZERO QUOTA_EXCEEDED!)
  const FC_SHARED_TOKENS_KEY = 'haku_shared_rest_tokens_v1';
  const fcRestTokenCache = (typeof window !== 'undefined')
    ? (window.__HAKU_SHARED_REST_TOKENS__ = window.__HAKU_SHARED_REST_TOKENS__ || {})
    : {}; // sid.toLowerCase() -> { token, refreshToken, passcode, expiresAt }
  const fcRestTokenInflight = (typeof window !== 'undefined')
    ? (window.__HAKU_REST_TOKEN_INFLIGHT__ = window.__HAKU_REST_TOKEN_INFLIGHT__ || {})
    : {};
  const FC_FIREBASE_API_KEY = "AIzaSyBNsrBL1xRErsuOHgvI7xNs15cai-auoSE";
  const FC_FIREBASE_PROJECT_ID = "japanese-learning-e8a53";

  function fcIsTeacherSessionNow() {
    try {
      if (window.AppAuth && typeof window.AppAuth.hasTeacherSession === 'function') {
        return !!window.AppAuth.hasTeacherSession();
      }
      if (typeof localStorage !== 'undefined' && localStorage.getItem('haku_teacher_session') === 'true') {
        return true;
      }
    } catch (e) {}
    return false;
  }

  function fcReadSharedToken(cacheKey) {
    const key = String(cacheKey || '').toLowerCase();
    if (!key) return null;
    if (fcRestTokenCache[key] && fcRestTokenCache[key].token) return fcRestTokenCache[key];
    try {
      if (typeof sessionStorage !== 'undefined') {
        const raw = sessionStorage.getItem(FC_SHARED_TOKENS_KEY);
        if (raw) {
          const map = JSON.parse(raw);
          if (map && typeof map === 'object' && map[key] && typeof map[key] === 'object') {
            fcRestTokenCache[key] = map[key];
            return map[key];
          }
        }
      }
    } catch (e) {}
    return null;
  }

  function fcWriteSharedToken(cacheKey, entry) {
    const key = String(cacheKey || '').toLowerCase();
    if (!key || !entry || !entry.token) return;
    fcRestTokenCache[key] = entry;
    try {
      if (typeof sessionStorage !== 'undefined') {
        let map = {};
        try {
          const raw = sessionStorage.getItem(FC_SHARED_TOKENS_KEY);
          if (raw) map = JSON.parse(raw) || {};
        } catch (_) { map = {}; }
        if (!map || typeof map !== 'object' || Array.isArray(map)) map = {};
        map[key] = entry;
        sessionStorage.setItem(FC_SHARED_TOKENS_KEY, JSON.stringify(map));
      }
    } catch (e) {}
  }

  async function fcRefreshWithRefreshToken(cacheKey, refreshToken, passcode) {
    if (!refreshToken) return null;
    try {
      const resp = await fetch(`https://securetoken.googleapis.com/v1/token?key=${FC_FIREBASE_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`
      });
      if (resp && resp.ok) {
        const json = await resp.json();
        const newTok = json && (json.id_token || json.idToken);
        const newRef = (json && (json.refresh_token || json.refreshToken)) || refreshToken;
        if (newTok) {
          fcWriteSharedToken(cacheKey, {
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

  function fromFsValueShared(v) {
    if (!v || typeof v !== 'object') return null;
    if ('stringValue' in v) return v.stringValue;
    if ('booleanValue' in v) return Boolean(v.booleanValue);
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('timestampValue' in v) return v.timestampValue;
    if ('nullValue' in v) return null;
    if ('arrayValue' in v) return ((v.arrayValue && v.arrayValue.values) || []).map(fromFsValueShared);
    if ('mapValue' in v) {
      const out = {};
      const f = (v.mapValue && v.mapValue.fields) || {};
      for (const [k, fv] of Object.entries(f)) out[k] = fromFsValueShared(fv);
      return out;
    }
    return null;
  }

  async function getStudentRestIdToken(studentId, passcode) {
    if (!studentId || studentId === 'guest' || studentId === 'trial') return null;
    const opts = (arguments.length > 2 && arguments[2] && typeof arguments[2] === 'object') ? arguments[2] : {};

    // ★ 先生ログイン中は haku@haku.local のトークン1本を最優先使用（生徒アカウントのパスワード検証クォータ消費ゼロ！）
    if (!opts.forceStudentSelf && studentId !== 'haku' && studentId !== 'admin' && fcIsTeacherSessionNow()) {
      if (window.UserProgress && typeof window.UserProgress.getTeacherRestIdToken === 'function') {
        const tTok = await window.UserProgress.getTeacherRestIdToken({ force: !!opts.force });
        if (tTok) return tTok;
      } else {
        const tTok = await getStudentRestIdToken('haku', 'ppooii0099', { forceStudentSelf: true, force: !!opts.force });
        if (tTok) return tTok;
      }
    }

    const cacheKey = String(studentId).toLowerCase();
    const cached = fcReadSharedToken(cacheKey);
    if (!opts.force && cached && cached.token && cached.expiresAt > Date.now() + 60000) {
      return cached.token;
    }
    if (!opts.force && fcRestTokenInflight[cacheKey]) {
      return fcRestTokenInflight[cacheKey];
    }

    const runFetch = async () => {
      // 1) Firebase Auth SDK セッション再利用（パスワード検証ゼロ）
      try {
        if (!opts.force && fbAuth && fbAuth.currentUser && String(fbAuth.currentUser.email || '').toLowerCase() === `${cacheKey}@haku.local`) {
          const sdkTok = await fbAuth.currentUser.getIdToken(false);
          if (sdkTok) {
            fcWriteSharedToken(cacheKey, {
              token: sdkTok,
              refreshToken: fbAuth.currentUser.refreshToken || (cached && cached.refreshToken) || '',
              passcode: passcode || (cached && cached.passcode) || '',
              expiresAt: Date.now() + 45 * 60 * 1000
            });
            return sdkTok;
          }
        }
      } catch (e) {}

      // 2) refreshToken 更新（パスワード検証クォータ消費ゼロ）
      if (cached && cached.refreshToken) {
        const refreshed = await fcRefreshWithRefreshToken(cacheKey, cached.refreshToken, passcode || cached.passcode || '');
        if (refreshed) return refreshed;
      }

      const authUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FC_FIREBASE_API_KEY}`;
      const masterPass = (typeof MASTER_STUDENT_PASSCODES !== 'undefined' && MASTER_STUDENT_PASSCODES[studentId]) || '';
      const candidatePasses = (studentId === 'haku' || studentId === 'admin')
        ? Array.from(new Set(['ppooii0099', 'ppooiillkk', passcode, masterPass].filter(Boolean)))
        : Array.from(new Set([passcode, masterPass].filter(Boolean)));
      for (const p of candidatePasses) {
        if (!opts.force && isFcAuthCoolingDown(studentId, p)) continue;
        try {
          const authRes = await fetch(authUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: `${cacheKey}@haku.local`,
              password: `haku_${p}_sec`,
              returnSecureToken: true
            })
          });
          if (authRes.ok) {
            const authData = await authRes.json();
            if (authData && authData.idToken) {
              fcWriteSharedToken(cacheKey, {
                token: authData.idToken,
                refreshToken: authData.refreshToken || '',
                passcode: p,
                expiresAt: Date.now() + 45 * 60 * 1000
              });
              return authData.idToken;
            }
          } else {
            try {
              const errData = await authRes.json();
              const errMsg = String((errData && errData.error && errData.error.message) || '');
              if (errMsg.toUpperCase().includes('TOO_MANY_ATTEMPTS_TRY_LATER') || errMsg.toUpperCase().includes('QUOTA_EXCEEDED')) {
                markFcAuthCooldown(studentId, p, 15 * 60 * 1000, true);
                window.__hakuLastFcSyncError = { studentId, reason: 'quota_exceeded', status: 429, message: errMsg };
                return null;
              }
              if (errMsg === 'EMAIL_NOT_FOUND' || (errMsg === 'INVALID_LOGIN_CREDENTIALS' && !!MASTER_STUDENT_PASSCODES[studentId])) {
                const signUpUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FC_FIREBASE_API_KEY}`;
                const signUpRes = await fetch(signUpUrl, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    email: `${cacheKey}@haku.local`,
                    password: `haku_${p}_sec`,
                    returnSecureToken: true
                  })
                });
                if (signUpRes.ok) {
                  const signUpData = await signUpRes.json();
                  if (signUpData && signUpData.idToken) {
                    fcWriteSharedToken(cacheKey, {
                      token: signUpData.idToken,
                      refreshToken: signUpData.refreshToken || '',
                      passcode: p,
                      expiresAt: Date.now() + 45 * 60 * 1000
                    });
                    return signUpData.idToken;
                  }
                } else {
                  markFcAuthCooldown(studentId, p, 5 * 60 * 1000, false);
                }
              } else {
                markFcAuthCooldown(studentId, p, 5 * 60 * 1000, false);
              }
            } catch (errJson) {
              markFcAuthCooldown(studentId, p, 5 * 60 * 1000, false);
            }
          }
        } catch (e) {}
      }
      return null;
    };

    const p = runFetch().finally(() => {
      if (fcRestTokenInflight[cacheKey] === p) delete fcRestTokenInflight[cacheKey];
    });
    fcRestTokenInflight[cacheKey] = p;
    return p;
  }

  // =========================================================================
  // 🛡️ Firestore 1MB上限永久回避（user_progress.js と完全共通スキーマ：mylist_chunks/cc_0..）
  // =========================================================================
  const FC_CLOUD_DOC_SAFE_BYTES = 650000;
  const FC_CLOUD_CHUNK_TARGET_BYTES = 240000;
  const FC_CLOUD_HEAD_CARDS_BYTES = 120000;
  const FC_CLOUD_CHUNKS_COL = 'mylist_chunks';

  function fcUtf8ByteLength(str) {
    const s = String(str || '');
    if (typeof TextEncoder !== 'undefined') {
      try { return new TextEncoder().encode(s).length; } catch (e) {}
    }
    return unescape(encodeURIComponent(s)).length;
  }

  function fcEstimateFirestoreBytes(val) {
    if (val === null || val === undefined || typeof val === 'boolean') return 1;
    if (typeof val === 'number') return 8;
    if (typeof val === 'string') return fcUtf8ByteLength(val) + 1;
    if (Array.isArray(val)) {
      let sum = 0;
      for (let i = 0; i < val.length; i++) sum += fcEstimateFirestoreBytes(val[i]);
      return sum;
    }
    if (typeof val === 'object') {
      let sum = 0;
      const keys = Object.keys(val);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (val[k] === undefined) continue;
        sum += fcUtf8ByteLength(k) + 1 + fcEstimateFirestoreBytes(val[k]);
      }
      return sum;
    }
    return 8;
  }

  function fcToFsValueShared(val) {
    if (val === null || val === undefined) return { nullValue: null };
    if (typeof val === 'string') return { stringValue: val };
    if (typeof val === 'boolean') return { booleanValue: val };
    if (typeof val === 'number') return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
    if (Array.isArray(val)) {
      if (val.length === 0) return { arrayValue: {} };
      return { arrayValue: { values: val.map(fcToFsValueShared) } };
    }
    if (typeof val === 'object') {
      const fields = {};
      for (const [k, v] of Object.entries(val)) {
        if (v !== undefined) fields[k] = fcToFsValueShared(v);
      }
      if (Object.keys(fields).length === 0) return { mapValue: {} };
      return { mapValue: { fields } };
    }
    return { stringValue: String(val) };
  }

  function fcGetStudentLang(studentId) {
    const st = (Array.isArray(students) ? students.find(s => s && String(s.id) === String(studentId)) : null)
      || (currentStudent && String(currentStudent.id) === String(studentId) ? currentStudent : null)
      || (window.AppAuth && typeof window.AppAuth.getStudents === 'function' ? window.AppAuth.getStudents().find(s => s && String(s.id) === String(studentId)) : null);
    return (st && st.lang) || 'en';
  }

  function fcCompactCustomCardForCloud(card, studentLang) {
    if (!card || typeof card !== 'object') return card;
    const lang = studentLang || 'en';
    const out = { ...card };
    if (out.meaning && typeof out.meaning === 'object' && !Array.isArray(out.meaning)) {
      const m = out.meaning;
      const en = (typeof m.en === 'string') ? m.en : '';
      const nat = (lang && typeof m[lang] === 'string') ? m[lang] : '';
      const ja = (typeof m.ja === 'string') ? m.ja : '';
      const nm = {};
      if (en) nm.en = en;
      if (lang && lang !== 'en' && nat && nat !== en) nm[lang] = nat;
      else if (lang && lang !== 'en' && nat && !en) nm[lang] = nat;
      if (ja && ja !== en && ja !== nat) nm.ja = ja;
      Object.keys(m).forEach(k => {
        if (k === 'en' || k === 'ja' || k === lang) return;
        const v = m[k];
        if (!v || typeof v !== 'string') return;
        if (v !== en && v !== nat) nm[k] = v;
      });
      if (Object.keys(nm).length === 0) {
        if (en) nm.en = en;
        else if (nat) nm[lang] = nat;
        else if (ja) nm.ja = ja;
      }
      out.meaning = nm;
    }
    if (out.example && typeof out.example === 'object' && !Array.isArray(out.example)) {
      const ex = out.example;
      const ja = (typeof ex.ja === 'string') ? ex.ja : '';
      const en = (typeof ex.en === 'string') ? ex.en : '';
      const nat = (lang && typeof ex[lang] === 'string') ? ex[lang] : '';
      const ne = {};
      if (ja) ne.ja = ja;
      if (en) ne.en = en;
      if (lang && lang !== 'en' && lang !== 'ja' && nat && nat !== en && nat !== ja) ne[lang] = nat;
      else if (lang && lang !== 'en' && lang !== 'ja' && nat && !en && nat !== ja) ne[lang] = nat;
      Object.keys(ex).forEach(k => {
        if (k === 'ja' || k === 'en' || k === lang) return;
        const v = ex[k];
        if (!v || typeof v !== 'string') return;
        if (v !== en && v !== nat && v !== ja) ne[k] = v;
      });
      out.example = ne;
    }
    return out;
  }

  function fcCompactSavedVocabForCloud(savedVocabArr, customCardsArr) {
    if (!Array.isArray(savedVocabArr) || savedVocabArr.length === 0) return [];
    const ccIds = new Set();
    const ccWords = new Set();
    (Array.isArray(customCardsArr) ? customCardsArr : []).forEach(c => {
      if (!c || typeof c !== 'object') return;
      if (c.id) ccIds.add(String(c.id));
      const w = String(c.word || '').trim();
      if (w) ccWords.add(w);
    });
    return savedVocabArr.map(sv => {
      if (!sv || typeof sv !== 'object') return sv;
      const sid = sv.id ? String(sv.id) : '';
      const w = String(sv.word || '').trim();
      if (!((sid && ccIds.has(sid)) || (w && ccWords.has(w)))) return sv;
      const compact = {};
      if (sv.id) compact.id = sv.id;
      if (sv.cardId && sv.cardId !== sv.id) compact.cardId = sv.cardId;
      if (sv.word) compact.word = sv.word;
      if (sv.reading) compact.reading = sv.reading;
      if (sv.meaning) {
        const mStr = String(sv.meaning);
        compact.meaning = mStr.length > 140 ? mStr.slice(0, 140) : mStr;
      }
      if (sv.level) compact.level = sv.level;
      if (sv.source) compact.source = sv.source;
      if (sv.isFlashcard) compact.isFlashcard = true;
      if (sv.addedAt) compact.addedAt = sv.addedAt;
      if (sv.savedDate) compact.savedDate = sv.savedDate;
      if (sv.savedAt && !sv.addedAt) compact.savedAt = sv.savedAt;
      return compact;
    });
  }

  function fcSplitCustomCardsIntoChunks(cards, headLimitBytes, chunkLimitBytes) {
    const list = Array.isArray(cards) ? cards : [];
    const hLim = (typeof headLimitBytes === 'number' && headLimitBytes >= 0) ? headLimitBytes : FC_CLOUD_HEAD_CARDS_BYTES;
    const cLim = (typeof chunkLimitBytes === 'number' && chunkLimitBytes > 20000) ? chunkLimitBytes : FC_CLOUD_CHUNK_TARGET_BYTES;
    const headCards = [];
    let headBytes = 0;
    let idx = 0;
    while (idx < list.length && hLim > 0) {
      const card = list[idx];
      const b = fcEstimateFirestoreBytes(card) + 16;
      if (headBytes + b > hLim) break;
      headCards.push(card);
      headBytes += b;
      idx++;
    }
    const chunks = [];
    let curChunk = [];
    let curBytes = 0;
    for (; idx < list.length; idx++) {
      const card = list[idx];
      const b = fcEstimateFirestoreBytes(card) + 16;
      if (curChunk.length > 0 && curBytes + b > cLim) {
        chunks.push(curChunk);
        curChunk = [];
        curBytes = 0;
      }
      curChunk.push(card);
      curBytes += b;
    }
    if (curChunk.length > 0) chunks.push(curChunk);
    return { headCards, chunks };
  }

  function fcIsSizeError(status, rawText) {
    const txt = String(rawText || '').toLowerCase();
    return status === 400 && (
      txt.includes('maximum size') || txt.includes('1048576') ||
      txt.includes('too large') || txt.includes('exceeds') || txt.includes('invalid_argument')
    );
  }

  function fcDedupeCards(arr) {
    const out = [];
    const seenIds = new Set();
    (Array.isArray(arr) ? arr : []).forEach(c => {
      if (c && c.id && !seenIds.has(c.id)) {
        seenIds.add(c.id);
        out.push(c);
      }
    });
    return out;
  }

  async function fcHydrateChunksViaRest(studentId, idToken, parsedDoc) {
    if (!parsedDoc || typeof parsedDoc !== 'object') return { ok: true, data: parsedDoc };
    const chunkCount = Number(parsedDoc.customCardsChunkCount || 0);
    if (!(chunkCount > 0)) return { ok: true, data: parsedDoc };
    const baseChunksUrl = `https://firestore.googleapis.com/v1/projects/${FC_FIREBASE_PROJECT_ID}/databases/(default)/documents/students/${encodeURIComponent(studentId)}/${FC_CLOUD_CHUNKS_COL}`;
    const byIdx = new Array(chunkCount);
    let failed = false;
    await Promise.all(Array.from({ length: chunkCount }, (_, i) => (async () => {
      try {
        const res = await fetch(`${baseChunksUrl}/cc_${i}`, { headers: { 'Authorization': `Bearer ${idToken}` } });
        if (res.status === 404) { byIdx[i] = []; return; }
        if (!res.ok) { failed = true; byIdx[i] = []; return; }
        const raw = await res.json();
        const cardsField = raw && raw.fields && raw.fields.cards;
        const cards = cardsField ? fromFsValueShared(cardsField) : [];
        byIdx[i] = Array.isArray(cards) ? cards : [];
      } catch (e) {
        failed = true;
        byIdx[i] = [];
      }
    })()));
    const merged = [...(Array.isArray(parsedDoc.customCards) ? parsedDoc.customCards : [])];
    for (let i = 0; i < chunkCount; i++) {
      if (Array.isArray(byIdx[i]) && byIdx[i].length > 0) merged.push(...byIdx[i]);
    }
    const nextDoc = { ...parsedDoc, customCards: fcDedupeCards(merged) };
    if (failed) nextDoc._customCardsIncomplete = true;
    return { ok: !failed, data: nextDoc };
  }

  async function fcHydrateChunksViaSdk(docRef, parsedDoc) {
    if (!parsedDoc || typeof parsedDoc !== 'object') return { ok: true, data: parsedDoc };
    const chunkCount = Number(parsedDoc.customCardsChunkCount || 0);
    if (!(chunkCount > 0) || !docRef || typeof docRef.collection !== 'function') return { ok: true, data: parsedDoc };
    const byIdx = new Array(chunkCount);
    let failed = false;
    await Promise.all(Array.from({ length: chunkCount }, (_, i) => (async () => {
      try {
        const snap = await docRef.collection(FC_CLOUD_CHUNKS_COL).doc(`cc_${i}`).get();
        if (snap && snap.exists) {
          const d = snap.data() || {};
          byIdx[i] = Array.isArray(d.cards) ? d.cards : [];
        } else {
          byIdx[i] = [];
        }
      } catch (e) {
        failed = true;
        byIdx[i] = [];
      }
    })()));
    const merged = [...(Array.isArray(parsedDoc.customCards) ? parsedDoc.customCards : [])];
    for (let i = 0; i < chunkCount; i++) {
      if (Array.isArray(byIdx[i]) && byIdx[i].length > 0) merged.push(...byIdx[i]);
    }
    const nextDoc = { ...parsedDoc, customCards: fcDedupeCards(merged) };
    if (failed) nextDoc._customCardsIncomplete = true;
    return { ok: !failed, data: nextDoc };
  }

  async function fcWriteChunksViaRest(studentId, idToken, chunks, oldChunkCount) {
    const baseChunksUrl = `https://firestore.googleapis.com/v1/projects/${FC_FIREBASE_PROJECT_ID}/databases/(default)/documents/students/${encodeURIComponent(studentId)}/${FC_CLOUD_CHUNKS_COL}`;
    const nowMs = Date.now();
    for (let i = 0; i < chunks.length; i++) {
      const payload = { chunkIndex: i, cards: chunks[i], updatedAtMs: nowMs };
      const fields = {};
      const mask = [];
      for (const [k, v] of Object.entries(payload)) {
        fields[k] = fcToFsValueShared(v);
        mask.push(`updateMask.fieldPaths=${encodeURIComponent(k)}`);
      }
      const res = await fetch(`${baseChunksUrl}/cc_${i}?${mask.join('&')}`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${idToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields })
      });
      if (!res.ok) {
        let txt = '';
        try { txt = await res.text(); } catch (e) {}
        return { ok: false, reason: 'chunk_write_failed', status: res.status, message: txt };
      }
    }
    const oldN = Number(oldChunkCount || 0);
    for (let i = chunks.length; i < oldN; i++) {
      try {
        await fetch(`${baseChunksUrl}/cc_${i}?updateMask.fieldPaths=chunkIndex&updateMask.fieldPaths=cards&updateMask.fieldPaths=updatedAtMs`, {
          method: 'PATCH',
          headers: { 'Authorization': `Bearer ${idToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: { chunkIndex: fcToFsValueShared(i), cards: fcToFsValueShared([]), updatedAtMs: fcToFsValueShared(nowMs) } })
        });
      } catch (e) {}
    }
    return { ok: true, count: chunks.length };
  }

  async function fcWriteChunksViaSdk(docRef, chunks, oldChunkCount) {
    const nowMs = Date.now();
    const col = docRef.collection(FC_CLOUD_CHUNKS_COL);
    for (let i = 0; i < chunks.length; i++) {
      await col.doc(`cc_${i}`).set({ chunkIndex: i, cards: chunks[i], updatedAtMs: nowMs }, { merge: true });
    }
    const oldN = Number(oldChunkCount || 0);
    for (let i = chunks.length; i < oldN; i++) {
      try { await col.doc(`cc_${i}`).set({ chunkIndex: i, cards: [], updatedAtMs: nowMs }, { merge: true }); } catch (e) {}
    }
    return { ok: true, count: chunks.length };
  }

  const FC_REST_TIMEOUT_MS = 15000;
  function fcFetchWithTimeout(url, opts, timeoutMs) {
    const ms = (typeof timeoutMs === 'number' && timeoutMs > 0)
      ? timeoutMs
      : ((typeof window !== 'undefined' && Number(window.__HAKU_REST_TIMEOUT_MS__) > 0) ? Number(window.__HAKU_REST_TIMEOUT_MS__) : FC_REST_TIMEOUT_MS);
    const nextOpts = { ...(opts || {}) };
    if (nextOpts.signal || typeof AbortController === 'undefined') return fetch(url, nextOpts);
    const ctrl = new AbortController();
    nextOpts.signal = ctrl.signal;
    const timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, ms);
    return fetch(url, nextOpts).finally(() => clearTimeout(timer));
  }

  async function fetchStudentDocViaRest(studentId, passcode) {
    const idToken = await getStudentRestIdToken(studentId, passcode);
    if (!idToken) return { ok: false, exists: false, data: null };
    const docUrl = `https://firestore.googleapis.com/v1/projects/${FC_FIREBASE_PROJECT_ID}/databases/(default)/documents/students/${encodeURIComponent(studentId)}`;
    try {
      const res = await fcFetchWithTimeout(docUrl, { headers: { 'Authorization': `Bearer ${idToken}` } });
      if (res.status === 404) return { ok: true, exists: false, data: null };
      if (!res.ok) return { ok: false, exists: false, data: null };
      const rawDoc = await res.json();
      const parsed = {};
      for (const [k, fv] of Object.entries((rawDoc && rawDoc.fields) || {})) {
        parsed[k] = fromFsValueShared(fv);
      }
      const hyd = await fcHydrateChunksViaRest(studentId, idToken, parsed);
      return { ok: true, exists: true, data: hyd.data || parsed };
    } catch (e) {
      return { ok: false, exists: false, data: null };
    }
  }

  // Direct REST API fallback for student cloud sync (never blocks on JS SDK auth switches)
  async function syncStudentViaRest(studentId, passcode, dataToSync) {
    const PROJECT_ID = FC_FIREBASE_PROJECT_ID;
    const idToken = await getStudentRestIdToken(studentId, passcode);
    if (!idToken) {
      console.warn(`REST auth failed for ${studentId} with candidate passes`);
      window.__hakuLastFcSyncError = { studentId, reason: 'no_auth_token', status: 401, message: '' };
      return false;
    }

    const toFsValue = fcToFsValueShared;
    const fromFsValue = fromFsValueShared;

    // ★ 非破壊マージ保証: REST送信前にも必ずクラウド既存データ（チャンク含む）を取得し、既存の mylist / customCards を絶対に上書き消失させない
    // ★ さらにクラウド側に localResetRev がある未同期端末からの古い混入データ逆流も完全遮断する
    const forceDeltaIds = Array.isArray(dataToSync._forceDeltaCardIds) ? dataToSync._forceDeltaCardIds : null;
    if ('_forceDeltaCardIds' in dataToSync) {
      delete dataToSync._forceDeltaCardIds;
    }
    const baseDocUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/students/${studentId}`;
    let oldChunkCount = 0;
    let existingOtherBytes = 128;
    try {
      const getRes = await fcFetchWithTimeout(baseDocUrl, { headers: { 'Authorization': `Bearer ${idToken}` } });
      if (getRes.ok) {
        const rawDoc = await getRes.json();
        let cloudData = {};
        for (const [k, fv] of Object.entries((rawDoc && rawDoc.fields) || {})) {
          cloudData[k] = fromFsValue(fv);
        }
        oldChunkCount = Number(cloudData.customCardsChunkCount || 0);
        const hyd = await fcHydrateChunksViaRest(studentId, idToken, cloudData);
        if (!hyd.ok) {
          window.__hakuLastFcSyncError = { studentId, reason: 'chunk_read_failed', status: 0, message: 'Existing chunks could not be loaded' };
          return false;
        }
        cloudData = hyd.data || cloudData;
        const incomingKeys = new Set([...Object.keys(dataToSync), 'customCardsChunkCount', 'customCardsChunkVer', 'updatedAt', '_customCardsIncomplete']);
        Object.keys(cloudData).forEach(k => {
          if (!incomingKeys.has(k)) {
            existingOtherBytes += fcUtf8ByteLength(k) + 1 + fcEstimateFirestoreBytes(cloudData[k]);
          }
        });

        const cloudRev = Number(cloudData.localResetRev || 0);
        const localRev = Number(localStorage.getItem(`haku_synced_rev_${studentId}`) || 0);
        if (cloudRev > 0 && localRev < cloudRev) {
          applyCloudResetSnapshotForStudent(studentId, cloudData);
          if (!forceDeltaIds || forceDeltaIds.length === 0) {
            if (currentStudent && currentStudent.id === studentId) {
              loadMylistForCurrentStudent();
              updateMylistBadge();
            }
            return true;
          }
          // 新規インポート差分のみをクリーンなクラウド正本にマージして保存
          const deltaSet = new Set(forceDeltaIds.filter(id => id && !isForeignExclusiveCardIdForStudent(studentId, id)));
          const baseMylist = (Array.isArray(cloudData.mylist) ? cloudData.mylist : []).filter(id => id && !isForeignExclusiveCardIdForStudent(studentId, id));
          const mergedMylist = new Set(baseMylist);
          deltaSet.forEach(id => mergedMylist.add(id));
          dataToSync.mylist = Array.from(mergedMylist);
          const baseCards = (Array.isArray(cloudData.customCards) ? cloudData.customCards : []).filter(c => c && c.id && !isForeignExclusiveCardIdForStudent(studentId, c.id));
          const deltaCards = (Array.isArray(dataToSync.customCards) ? dataToSync.customCards : []).filter(c => c && c.id && deltaSet.has(c.id));
          const dedupDelta = [];
          const seenDelta = new Set();
          [...deltaCards, ...baseCards].forEach(c => {
            if (c && c.id && !seenDelta.has(c.id) && !isStubCard(c) && !isCorruptedCard(c)) {
              seenDelta.add(c.id);
              dedupDelta.push(c);
            }
          });
          dataToSync.customCards = dedupDelta;
          const baseMap = (cloudData.cardFolderMap && typeof cloudData.cardFolderMap === 'object') ? { ...cloudData.cardFolderMap } : {};
          deltaSet.forEach(id => {
            if (dataToSync.cardFolderMap && dataToSync.cardFolderMap[id]) baseMap[id] = dataToSync.cardFolderMap[id];
          });
          dataToSync.cardFolderMap = baseMap;
          dataToSync.folders = Array.isArray(cloudData.folders) && cloudData.folders.length ? cloudData.folders : (dataToSync.folders || []);
          safeLocalStorageSet(`haku_mylist_${studentId}`, JSON.stringify(dataToSync.mylist));
          safeLocalStorageSet(`haku_custom_cards_${studentId}`, JSON.stringify(dataToSync.customCards));
          safeLocalStorageSet(`haku_mylist_card_map_${studentId}`, JSON.stringify(dataToSync.cardFolderMap));
        } else {
          const explicitRem = Array.isArray(dataToSync.removedIds) ? dataToSync.removedIds : null;
          const cloudRemoved = new Set(explicitRem !== null ? explicitRem : (Array.isArray(cloudData.removedIds) ? cloudData.removedIds : []));

          if (Array.isArray(dataToSync.mylist)) {
            const incomingSet = new Set(dataToSync.mylist.filter(id => id && !isForeignExclusiveCardIdForStudent(studentId, id)));
            const mergedMylist = new Set((Array.isArray(cloudData.mylist) ? cloudData.mylist : []).filter(id => id && !cloudRemoved.has(id) && !isForeignExclusiveCardIdForStudent(studentId, id)));
            incomingSet.forEach(id => { if (id && (explicitRem === null || !cloudRemoved.has(id))) mergedMylist.add(id); });
            dataToSync.mylist = Array.from(mergedMylist);
          }
          if (Array.isArray(dataToSync.customCards) || Array.isArray(cloudData.customCards)) {
            const dedup = [];
            const seenCIds = new Set();
            [...(dataToSync.customCards || []), ...(cloudData.customCards || [])].forEach(c => {
              if (c && c.id && !seenCIds.has(c.id) && !isStubCard(c) && !isCorruptedCard(c) && !cloudRemoved.has(c.id) && !cloudRemoved.has(c.word) && !isForeignExclusiveCardIdForStudent(studentId, c.id)) {
                seenCIds.add(c.id);
                dedup.push(c);
              }
            });
            dataToSync.customCards = dedup;
          }
          if (cloudData.cardFolderMap && typeof dataToSync.cardFolderMap === 'object') {
            dataToSync.cardFolderMap = { ...cloudData.cardFolderMap, ...dataToSync.cardFolderMap };
          }
          if (cloudData.wordNames && typeof dataToSync.wordNames === 'object') {
            dataToSync.wordNames = { ...cloudData.wordNames, ...dataToSync.wordNames };
          }
          if ((cloudData.mylistMeta && typeof cloudData.mylistMeta === 'object') || (dataToSync.mylistMeta && typeof dataToSync.mylistMeta === 'object')) {
            dataToSync.mylistMeta = mergeMylistMetaMaps(cloudData.mylistMeta, dataToSync.mylistMeta);
          }
          if (Array.isArray(cloudData.folders) && Array.isArray(dataToSync.folders)) {
            const fIds = new Set(dataToSync.folders.map(f => f && f.id));
            cloudData.folders.forEach(f => {
              if (f && f.id && !fIds.has(f.id)) {
                dataToSync.folders.push(f);
                fIds.add(f.id);
              }
            });
          }
        }
      }
    } catch (mergeErr) {
      console.warn(`REST pre-merge note for ${studentId}:`, mergeErr);
    }

    // 非破壊コンパクト化 ＋ 650KB超過時のサブコレクション自動チャンク分割
    const stuLang = fcGetStudentLang(studentId);
    const fullCompactedCards = Array.isArray(dataToSync.customCards)
      ? dataToSync.customCards.map(c => fcCompactCustomCardForCloud(c, stuLang))
      : null;
    if (fullCompactedCards !== null) {
      dataToSync.customCards = fullCompactedCards;
    }
    if (Array.isArray(dataToSync.savedVocab)) {
      dataToSync.savedVocab = fcCompactSavedVocabForCloud(dataToSync.savedVocab, fullCompactedCards || []);
    }

    const executePatch = async (forceAllToChunks) => {
      const payloadToSend = { ...dataToSync };
      delete payloadToSend.updatedAt;
      let chunks = [];
      if (Array.isArray(fullCompactedCards)) {
        const estMain = existingOtherBytes + fcEstimateFirestoreBytes(payloadToSend);
        const needChunking = !!forceAllToChunks || (estMain > FC_CLOUD_DOC_SAFE_BYTES && fullCompactedCards.length > 0);
        if (needChunking) {
          const headBudget = forceAllToChunks ? 0 : Math.max(0, Math.min(FC_CLOUD_HEAD_CARDS_BYTES, FC_CLOUD_DOC_SAFE_BYTES - (estMain - fcEstimateFirestoreBytes(fullCompactedCards)) - 80000));
          const splitRes = fcSplitCustomCardsIntoChunks(fullCompactedCards, headBudget, FC_CLOUD_CHUNK_TARGET_BYTES);
          chunks = splitRes.chunks;
          payloadToSend.customCards = splitRes.headCards;
          payloadToSend.customCardsChunkCount = chunks.length;
          payloadToSend.customCardsChunkVer = Date.now();
        } else {
          payloadToSend.customCardsChunkCount = 0;
        }
      }

      if (chunks.length > 0) {
        const chRes = await fcWriteChunksViaRest(studentId, idToken, chunks, oldChunkCount);
        if (!chRes.ok) return { ok: false, status: chRes.status || 0, text: chRes.message || '', reason: chRes.reason || 'chunk_write_failed', chunked: true };
      } else if (oldChunkCount > 0 && Array.isArray(fullCompactedCards)) {
        await fcWriteChunksViaRest(studentId, idToken, [], oldChunkCount);
      }

      const fields = {};
      const fieldPaths = [];
      for (const [k, v] of Object.entries(payloadToSend)) {
        if (k === 'updatedAt') continue;
        fields[k] = toFsValue(v);
        fieldPaths.push(`updateMask.fieldPaths=${encodeURIComponent(k)}`);
      }
      const docUrl = `${baseDocUrl}?${fieldPaths.join('&')}`;
      const patchRes = await fcFetchWithTimeout(docUrl, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ fields })
      });
      if (patchRes.ok) return { ok: true, status: patchRes.status };
      let errTxt = '';
      try { errTxt = await patchRes.text(); } catch (e) {}
      return { ok: false, status: patchRes.status, text: errTxt, chunked: chunks.length > 0 };
    };

    try {
      let res = await executePatch(false);
      if (!res.ok && fcIsSizeError(res.status, res.text) && !res.chunked && Array.isArray(fullCompactedCards) && fullCompactedCards.length > 0) {
        res = await executePatch(true);
      }
      if (res.ok) {
        window.__hakuLastFcSyncError = null;
        return true;
      }
      const reason = res.reason || (fcIsSizeError(res.status, res.text) ? 'size_limit' : (res.status === 403 ? 'permission_denied' : (res.status === 401 ? 'no_auth_token' : 'http_error')));
      window.__hakuLastFcSyncError = { studentId, reason, status: res.status || 0, message: String(res.text || '').slice(0, 300) };
      console.warn(`REST PATCH failed for ${studentId}: status=${res.status}, reason=${reason}`);
      return false;
    } catch (err) {
      const isAbort = Boolean(err && (err.name === 'AbortError' || err.code === 'timeout' || String(err.message || '').toLowerCase().includes('abort')));
      window.__hakuLastFcSyncError = { studentId, reason: isAbort ? 'timeout' : 'network_error', status: 0, message: String((err && err.message) || err || '') };
      console.warn(`REST PATCH error for ${studentId}:`, err);
      return false;
    }
  }

  // Push student's mylist, folders, and mapping to Cloud Firestore with explicit auth
  async function syncStudentToCloudDirect(studentId, dataToSync) {
    if (!studentId || studentId === 'guest' || studentId === 'trial') return false;
    const targetStudent = students.find(s => s.id === studentId)
      || (currentStudent && currentStudent.id === studentId ? currentStudent : null)
      || (window.AppAuth && typeof window.AppAuth.getStudents === 'function' ? window.AppAuth.getStudents().find(s => s && s.id === studentId) : null);
    const effectivePasscode = (targetStudent && targetStudent.passcode)
      || (window.AppAuth && typeof window.AppAuth.getPasscodeForStudent === 'function' ? window.AppAuth.getPasscodeForStudent(studentId) : '')
      || (typeof MASTER_STUDENT_PASSCODES !== 'undefined' && MASTER_STUDENT_PASSCODES[studentId]) || '';
    const originalStudent = currentStudent;
    const forceDeltaIds = Array.isArray(dataToSync && dataToSync._forceDeltaCardIds) ? dataToSync._forceDeltaCardIds.slice() : null;

    // High-speed safe REST direct push (avoids browser Auth session switches that cause PERMISSION_DENIED)
    try {
      const restPayload = { ...dataToSync };
      const restOk = await syncStudentViaRest(studentId, effectivePasscode, restPayload);
      if (restOk) {
        console.log(`Cloud sync direct REST succeeded instantly for ${studentId} ☁️`);
        return true;
      }
    } catch (e) {
      console.warn(`Initial REST direct attempt note for ${studentId}:`, e);
    }

    return runWithCloudSyncLock(async () => {
      try {
        const syncOperation = async () => {
          const payloadToWrite = { ...dataToSync };
          if ('_forceDeltaCardIds' in payloadToWrite) delete payloadToWrite._forceDeltaCardIds;
          // Authenticate as target student to satisfy Firestore security rules
          await ensureStudentCloudAuth(studentId, (targetStudent && targetStudent.passcode) || effectivePasscode);
          const docRef = fbDb.collection('students').doc(studentId);
          let oldChunkCount = 0;
          let existingOtherBytes = 128;
          try {
            const snap = await docRef.get();
            if (snap.exists) {
              const rawCloudData = snap.data() || {};
              oldChunkCount = Number(rawCloudData.customCardsChunkCount || 0);
              const hyd = await fcHydrateChunksViaSdk(docRef, rawCloudData);
              if (!hyd.ok) throw new Error('SDK chunk read failed');
              const cloudData = hyd.data || rawCloudData;
              const managedK = new Set([...Object.keys(payloadToWrite), 'customCardsChunkCount', 'customCardsChunkVer', 'updatedAt', '_customCardsIncomplete']);
              Object.keys(cloudData).forEach(k => {
                if (!managedK.has(k)) existingOtherBytes += fcUtf8ByteLength(k) + 1 + fcEstimateFirestoreBytes(cloudData[k]);
              });
              const cloudRev = Number(cloudData.localResetRev || 0);
              const localRev = Number(localStorage.getItem(`haku_synced_rev_${studentId}`) || 0);
              if (cloudRev > 0 && localRev < cloudRev) {
                applyCloudResetSnapshotForStudent(studentId, cloudData);
                if (!forceDeltaIds || forceDeltaIds.length === 0) {
                  return;
                }
                const deltaSet = new Set(forceDeltaIds.filter(id => id && !isForeignExclusiveCardIdForStudent(studentId, id)));
                const baseMylist = (Array.isArray(cloudData.mylist) ? cloudData.mylist : []).filter(id => id && !isForeignExclusiveCardIdForStudent(studentId, id));
                const mergedMylist = new Set(baseMylist);
                deltaSet.forEach(id => mergedMylist.add(id));
                payloadToWrite.mylist = Array.from(mergedMylist);
                const baseCards = (Array.isArray(cloudData.customCards) ? cloudData.customCards : []).filter(c => c && c.id && !isForeignExclusiveCardIdForStudent(studentId, c.id));
                const deltaCards = (Array.isArray(payloadToWrite.customCards) ? payloadToWrite.customCards : []).filter(c => c && c.id && deltaSet.has(c.id));
                const dedupDelta = [];
                const seenDelta = new Set();
                [...deltaCards, ...baseCards].forEach(c => {
                  if (c && c.id && !seenDelta.has(c.id) && !isStubCard(c) && !isCorruptedCard(c)) {
                    seenDelta.add(c.id);
                    dedupDelta.push(c);
                  }
                });
                payloadToWrite.customCards = dedupDelta;
              } else {
                const cloudRemoved = new Set(Array.isArray(cloudData.removedIds) ? cloudData.removedIds : []);

                // Merge wordNames
                if (cloudData.wordNames) {
                  payloadToWrite.wordNames = { ...cloudData.wordNames, ...(payloadToWrite.wordNames || {}) };
                }

                // Merge customCards
                const cloudCards = Array.isArray(cloudData.customCards) ? cloudData.customCards : [];
                if (Array.isArray(payloadToWrite.customCards)) {
                  const haveIds = new Set(payloadToWrite.customCards.map(c => c.id));
                  cloudCards.forEach(c => {
                    if (c && c.id && !isStubCard(c) && !isCorruptedCard(c) && !isForeignExclusiveCardIdForStudent(studentId, c.id) && !haveIds.has(c.id)) {
                      payloadToWrite.customCards.push(c);
                      haveIds.add(c.id);
                    }
                  });
                  payloadToWrite.customCards = payloadToWrite.customCards.filter(c => !isCorruptedCard(c) && !isForeignExclusiveCardIdForStudent(studentId, c.id));
                } else {
                  payloadToWrite.customCards = cloudCards.filter(c => !isCorruptedCard(c) && !isForeignExclusiveCardIdForStudent(studentId, c.id));
                }

                // ★ 超重要: mylist 双方向結合マージ（ローカルの縮小や消滅でクラウドを上書きしない）
                if (Array.isArray(cloudData.mylist) && Array.isArray(payloadToWrite.mylist)) {
                  const mergedMylist = new Set(cloudData.mylist.filter(id => !cloudRemoved.has(id) && !isForeignExclusiveCardIdForStudent(studentId, id)));
                  payloadToWrite.mylist.forEach(id => {
                    if (!cloudRemoved.has(id) && !isForeignExclusiveCardIdForStudent(studentId, id)) mergedMylist.add(id);
                  });
                  payloadToWrite.mylist = Array.from(mergedMylist);
                }

                // Merge cardFolderMap
                if (cloudData.cardFolderMap && typeof payloadToWrite.cardFolderMap === 'object') {
                  payloadToWrite.cardFolderMap = { ...cloudData.cardFolderMap, ...payloadToWrite.cardFolderMap };
                }

                // Merge mylistMeta (preserving savedDate & addedAt non-destructively)
                if ((cloudData.mylistMeta && typeof cloudData.mylistMeta === 'object') || (payloadToWrite.mylistMeta && typeof payloadToWrite.mylistMeta === 'object')) {
                  payloadToWrite.mylistMeta = mergeMylistMetaMaps(cloudData.mylistMeta, payloadToWrite.mylistMeta);
                }

                // Merge folders
                if (Array.isArray(cloudData.folders) && Array.isArray(payloadToWrite.folders)) {
                  const folderIds = new Set(payloadToWrite.folders.map(f => f.id));
                  cloudData.folders.forEach(f => {
                    if (f && f.id && !folderIds.has(f.id)) {
                      payloadToWrite.folders.push(f);
                      folderIds.add(f.id);
                    }
                  });
                }
              }
            }
          } catch (e) {
            console.warn('Pre-push cloud direct merge note:', e);
          }
          const stuLangDirect = fcGetStudentLang(studentId);
          if (Array.isArray(payloadToWrite.customCards)) {
            payloadToWrite.customCards = payloadToWrite.customCards.map(c => fcCompactCustomCardForCloud(c, stuLangDirect));
          }
          if (Array.isArray(payloadToWrite.savedVocab)) {
            payloadToWrite.savedVocab = fcCompactSavedVocabForCloud(payloadToWrite.savedVocab, payloadToWrite.customCards || []);
          }
          const directCardsAll = Array.isArray(payloadToWrite.customCards) ? payloadToWrite.customCards : null;
          const directEst = existingOtherBytes + fcEstimateFirestoreBytes(payloadToWrite);
          if (directCardsAll && directEst > FC_CLOUD_DOC_SAFE_BYTES && directCardsAll.length > 0) {
            const headB = Math.max(0, Math.min(FC_CLOUD_HEAD_CARDS_BYTES, FC_CLOUD_DOC_SAFE_BYTES - (directEst - fcEstimateFirestoreBytes(directCardsAll)) - 80000));
            const sp = fcSplitCustomCardsIntoChunks(directCardsAll, headB, FC_CLOUD_CHUNK_TARGET_BYTES);
            await fcWriteChunksViaSdk(docRef, sp.chunks, oldChunkCount);
            payloadToWrite.customCards = sp.headCards;
            payloadToWrite.customCardsChunkCount = sp.chunks.length;
            payloadToWrite.customCardsChunkVer = Date.now();
          } else if (directCardsAll) {
            if (oldChunkCount > 0) await fcWriteChunksViaSdk(docRef, [], oldChunkCount);
            payloadToWrite.customCardsChunkCount = 0;
          }
          await docRef.set(payloadToWrite, { merge: true });
          console.log(`Cloud sync direct pushed for student ${studentId} ☁️`);

          // Restore original session asynchronously without blocking
          if (originalStudent && originalStudent.id !== studentId) {
            ensureStudentCloudAuth(originalStudent.id, originalStudent.passcode).catch(e => {
              console.warn('Session restore note:', e);
            });
          }
        };

        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Cloud sync direct timeout (20s)')), 20000));
        await Promise.race([syncOperation(), timeoutPromise]);
        return true;
      } catch (err) {
        console.warn(`Cloud sync direct JS SDK note for ${studentId}, attempting REST fallback:`, err.message);
        try {
          const restOk = await syncStudentViaRest(studentId, effectivePasscode, { ...dataToSync });
          if (restOk) {
            console.log(`Cloud sync direct REST fallback succeeded for ${studentId} ☁️`);
            return true;
          }
        } catch (restErr) {
          console.warn('REST fallback error:', restErr);
        }
        if (originalStudent && originalStudent.id !== studentId) {
          try { ensureStudentCloudAuth(originalStudent.id, originalStudent.passcode).catch(() => {}); } catch(e) {}
        }
        return false;
      }
    });
  }

  // Push student's mylist, folders, and mapping to Cloud Firestore (STRICTLY ISOLATED per studentId; never reads/mutates shared globals across await)
  async function syncStudentToCloud(studentId) {
    if (!studentId || studentId === 'guest' || studentId === 'trial') return;
    if (typeof window !== 'undefined' && window.location && /[?&](__e2e_test|__colin_parity|__audit_sid)=/.test(window.location.search || '')) return;
    const targetStudent = students.find(s => s.id === studentId) || (currentStudent && currentStudent.id === studentId ? currentStudent : null);
    const passcode = targetStudent ? targetStudent.passcode : ((typeof MASTER_STUDENT_PASSCODES !== 'undefined' && MASTER_STUDENT_PASSCODES[studentId]) || '0000');

    // ★ 重要: await 前に「対象生徒ID専用の不変スナップショット」を localStorage から取得し、
    //    通信中に別生徒へ切り替わっても絶対に他生徒の mylistSet が混入・上書きされないよう完全分離する
    let localRemoved = [];
    try { localRemoved = JSON.parse(localStorage.getItem(`haku_removed_ids_${studentId}`) || '[]'); } catch (e) {}
    const removedSet = new Set(Array.isArray(localRemoved) ? localRemoved : []);

    let snapshotMylistArr = [];
    try {
      const rawMl = localStorage.getItem(`haku_mylist_${studentId}`);
      if (rawMl) {
        const parsed = JSON.parse(rawMl);
        if (Array.isArray(parsed)) snapshotMylistArr = parsed;
      } else if (currentStudent && currentStudent.id === studentId) {
        snapshotMylistArr = Array.from(mylistSet);
      }
    } catch (e) {
      if (currentStudent && currentStudent.id === studentId) snapshotMylistArr = Array.from(mylistSet);
    }
    const targetMylistSet = new Set(
      snapshotMylistArr.filter(id => typeof id === 'string' && id && !removedSet.has(id) && !isForeignExclusiveCardIdForStudent(studentId, id))
    );

    let targetFolders = [];
    try {
      const rawFl = localStorage.getItem(`haku_mylist_folders_${studentId}`);
      targetFolders = rawFl ? JSON.parse(rawFl) : (currentStudent && currentStudent.id === studentId ? mylistFolders.slice() : []);
    } catch (e) { targetFolders = []; }
    if (!Array.isArray(targetFolders)) targetFolders = [];

    let targetFolderMap = {};
    try {
      const rawMp = localStorage.getItem(`haku_mylist_card_map_${studentId}`);
      targetFolderMap = rawMp ? JSON.parse(rawMp) : (currentStudent && currentStudent.id === studentId ? { ...mylistCardFolderMap } : {});
    } catch (e) { targetFolderMap = {}; }
    if (!targetFolderMap || typeof targetFolderMap !== 'object' || Array.isArray(targetFolderMap)) targetFolderMap = {};
    Object.keys(targetFolderMap).forEach(k => {
      if (isForeignExclusiveCardIdForStudent(studentId, k)) delete targetFolderMap[k];
    });

    let localSavedVocab = [];
    try {
      const prog = JSON.parse(localStorage.getItem(`jlpt_progress_${studentId}`) || '{}');
      if (Array.isArray(prog.savedVocab)) {
        localSavedVocab = prog.savedVocab.filter(v => v && v.word && (!v.id || !isForeignExclusiveCardIdForStudent(studentId, v.id)));
      }
    } catch (e) {}

    let localMylistMeta = {};
    try {
      const rawMeta = JSON.parse(localStorage.getItem(`haku_mylist_meta_${studentId}`) || '{}');
      if (rawMeta && typeof rawMeta === 'object' && !Array.isArray(rawMeta)) localMylistMeta = rawMeta;
    } catch (e) {}

    // Gather any card objects that this student has in their mylist and aren't in INITIAL_VOCAB_DATA or CLASS_VOCAB_DATA
    const seedIds = new Set((window.INITIAL_VOCAB_DATA || []).map(c => c.id));
    const classIds = new Set((window.CLASS_VOCAB_DATA || []).map(c => c.id));
    const customCardsToSync = [];
    const seenSyncIds = new Set();
    const seenSyncWords = new Set();
    targetMylistSet.forEach(cId => {
      if (!seedIds.has(cId) && !classIds.has(cId) && !cId.startsWith('class_word_') && !isForeignExclusiveCardIdForStudent(studentId, cId)) {
        const resolvedCard = getCardById(cId);
        if (resolvedCard && !isStubCard(resolvedCard) && !resolvedCard.isRebuilt && !isCorruptedCard(resolvedCard)) {
          const wKey = (resolvedCard.word || '').trim();
          if (!seenSyncIds.has(resolvedCard.id) && (!wKey || !seenSyncWords.has(wKey))) {
            seenSyncIds.add(resolvedCard.id);
            if (wKey) seenSyncWords.add(wKey);
            customCardsToSync.push(resolvedCard);
          }
        }
      }
    });

    // ★ 高速 REST API 最優先（600KB超ドキュメントでのSDK WebChannel 2分半フリーズを完全根治）
    recordWordNames(customCardsToSync);
    const wordNamesToSyncFast = buildWordNamesFor(Array.from(targetMylistSet));
    const restDirectPayload = {
      mylist: Array.from(targetMylistSet),
      folders: targetFolders,
      cardFolderMap: targetFolderMap,
      mylistMeta: localMylistMeta,
      customCards: customCardsToSync.filter(c => !isCorruptedCard(c) && !isForeignExclusiveCardIdForStudent(studentId, c.id)),
      savedVocab: localSavedVocab,
      removedIds: Array.from(removedSet),
      wordNames: wordNamesToSyncFast
    };
    const restFastOk = await syncStudentViaRest(studentId, passcode, restDirectPayload);
    if (restFastOk) {
      if (currentStudent && currentStudent.id === studentId) {
        loadMylistForCurrentStudent();
      }
      console.log(`Cloud sync REST-first succeeded instantly for student ${studentId} ☁️`);
      return;
    }

    if (!isFirebaseReady || !fbDb) {
      return;
    }
    const lastFcErr = window.__hakuLastFcSyncError;
    if (lastFcErr && (lastFcErr.reason === 'quota_exceeded' || lastFcErr.reason === 'size_limit' || lastFcErr.reason === 'permission_denied' || lastFcErr.reason === 'no_auth_token' || lastFcErr.reason === 'timeout')) {
      return;
    }

    return runWithCloudSyncLock(async () => {
      try {
        await ensureStudentCloudAuth(studentId, passcode);

        const docRef = fbDb.collection('students').doc(studentId);

        // ★ 単語名レジストリ（定義が消えても単語名から復元できるように）
        recordWordNames(customCardsToSync);
        let wordNamesToSync = buildWordNamesFor(Array.from(targetMylistSet));
        let mergedSavedVocab = localSavedVocab.slice();
        const haveVocabWords = new Set(mergedSavedVocab.map(v => v && v.word).filter(Boolean));
        let mergedFolderMap = { ...targetFolderMap };
        let mergedFolders = targetFolders.slice();
        let mergedMylistMeta = { ...localMylistMeta };

        // ★ クラウドに既にある正しいカード定義（チャンク含む）を消さないよう、必ずマージしてから保存
        let oldChunkCount = 0;
        let existingOtherBytes = 128;
        try {
          const snap = await docRef.get();
          if (snap.exists) {
            const rawCloudData = snap.data() || {};
            oldChunkCount = Number(rawCloudData.customCardsChunkCount || 0);
            const hyd = await fcHydrateChunksViaSdk(docRef, rawCloudData);
            if (!hyd.ok) throw new Error('SDK chunk read failed');
            const cloudData = hyd.data || rawCloudData;
            const managedSet = new Set(['mylist', 'folders', 'cardFolderMap', 'mylistMeta', 'customCards', 'customCardsChunkCount', 'customCardsChunkVer', 'savedVocab', 'removedIds', 'wordNames', 'updatedAt', '_customCardsIncomplete']);
            Object.keys(cloudData).forEach(k => {
              if (!managedSet.has(k)) existingOtherBytes += fcUtf8ByteLength(k) + 1 + fcEstimateFirestoreBytes(cloudData[k]);
            });
            // ★ サーバー側で混入浄化 (localResetRev) が実施済みなら、古いローカルからの逆流プッシュを即中止し正本を取り込む
            const cloudRev = Number(cloudData.localResetRev || 0);
            const localRev = Number(localStorage.getItem(`haku_synced_rev_${studentId}`) || 0);
            if (cloudRev > 0 && localRev < cloudRev) {
              applyCloudResetSnapshotForStudent(studentId, cloudData);
              if (currentStudent && currentStudent.id === studentId) {
                loadMylistForCurrentStudent();
                updateMylistBadge();
                const mv = document.getElementById('viewMylist');
                if (mv && !mv.classList.contains('hidden')) renderMylistView();
              }
              return;
            }

            if (cloudData.wordNames) {
              mergeWordNames(cloudData.wordNames);
              wordNamesToSync = buildWordNamesFor(Array.from(targetMylistSet));
            }
            const cloudRemoved = new Set(Array.isArray(cloudData.removedIds) ? cloudData.removedIds : []);
            cloudRemoved.forEach(r => {
              if (!targetMylistSet.has(r) && !haveVocabWords.has(r)) removedSet.add(r);
            });

            const cloudCards = Array.isArray(cloudData.customCards) ? cloudData.customCards : [];
            const haveIds = new Set(customCardsToSync.map(c => c.id));
            cloudCards.forEach(c => {
              if (c && c.id && !removedSet.has(c.id) && !removedSet.has(c.word) && !isStubCard(c) && !isCorruptedCard(c) && !isForeignExclusiveCardIdForStudent(studentId, c.id) && !haveIds.has(c.id) && (targetMylistSet.has(c.id) || (Array.isArray(cloudData.mylist) && cloudData.mylist.includes(c.id)))) {
                customCardsToSync.push(c);
                haveIds.add(c.id);
              }
            });

            if (Array.isArray(cloudData.savedVocab)) {
              cloudData.savedVocab.forEach(sv => {
                if (sv && sv.word && !removedSet.has(sv.word) && !removedSet.has(sv.id) && (!sv.id || !isForeignExclusiveCardIdForStudent(studentId, sv.id)) && !haveVocabWords.has(sv.word)) {
                  mergedSavedVocab.push(sv);
                  haveVocabWords.add(sv.word);
                }
              });
            }

            // ★ 超重要: クラウドの mylist を双方向結合マージ（クラウドの既存単語を絶対に消さない・対象生徒キーのみ更新）
            if (Array.isArray(cloudData.mylist) && cloudData.mylist.length > 0) {
              let localAddedFromCloud = false;
              cloudData.mylist.forEach(id => {
                if (!id || typeof id !== 'string' || isForeignExclusiveCardIdForStudent(studentId, id)) return;
                const c = getCardById(id);
                const wName = c ? c.word : '';
                if (!removedSet.has(id) && (!wName || !removedSet.has(wName)) && !targetMylistSet.has(id)) {
                  targetMylistSet.add(id);
                  localAddedFromCloud = true;
                }
              });
              if (localAddedFromCloud) {
                safeLocalStorageSet(`haku_mylist_${studentId}`, JSON.stringify(Array.from(targetMylistSet)));
              }
            }
            if (cloudData.cardFolderMap && typeof cloudData.cardFolderMap === 'object') {
              mergedFolderMap = { ...cloudData.cardFolderMap, ...mergedFolderMap };
              Object.keys(mergedFolderMap).forEach(k => {
                if (isForeignExclusiveCardIdForStudent(studentId, k)) delete mergedFolderMap[k];
              });
              safeLocalStorageSet(`haku_mylist_card_map_${studentId}`, JSON.stringify(mergedFolderMap));
            }
            if (cloudData.mylistMeta && typeof cloudData.mylistMeta === 'object') {
              mergedMylistMeta = mergeMylistMetaMaps(cloudData.mylistMeta, mergedMylistMeta);
              safeLocalStorageSet(`haku_mylist_meta_${studentId}`, JSON.stringify(mergedMylistMeta));
            }
            if (Array.isArray(cloudData.folders)) {
              const fIds = new Set(mergedFolders.map(f => f && f.id));
              cloudData.folders.forEach(f => {
                if (f && f.id && !fIds.has(f.id)) {
                  mergedFolders.push(f);
                  fIds.add(f.id);
                }
              });
            }
          }
        } catch (e) {
          console.warn('Pre-push cloud merge note:', e);
        }

        const stuLangPush = fcGetStudentLang(studentId);
        const compactedPushCards = customCardsToSync
          .filter(c => !isCorruptedCard(c) && !isForeignExclusiveCardIdForStudent(studentId, c.id))
          .map(c => fcCompactCustomCardForCloud(c, stuLangPush));
        const compactedPushSaved = fcCompactSavedVocabForCloud(mergedSavedVocab, compactedPushCards);
        const payload = {
          mylist: Array.from(targetMylistSet),
          folders: mergedFolders,
          cardFolderMap: mergedFolderMap,
          mylistMeta: mergedMylistMeta,
          customCards: compactedPushCards,
          customCardsChunkCount: 0,
          savedVocab: compactedPushSaved,
          removedIds: Array.from(removedSet),
          wordNames: wordNamesToSync
        };
        const estPushBytes = existingOtherBytes + fcEstimateFirestoreBytes(payload);
        if (estPushBytes > FC_CLOUD_DOC_SAFE_BYTES && compactedPushCards.length > 0) {
          const headB = Math.max(0, Math.min(FC_CLOUD_HEAD_CARDS_BYTES, FC_CLOUD_DOC_SAFE_BYTES - (estPushBytes - fcEstimateFirestoreBytes(compactedPushCards)) - 80000));
          const sp = fcSplitCustomCardsIntoChunks(compactedPushCards, headB, FC_CLOUD_CHUNK_TARGET_BYTES);
          await fcWriteChunksViaSdk(docRef, sp.chunks, oldChunkCount);
          payload.customCards = sp.headCards;
          payload.customCardsChunkCount = sp.chunks.length;
          payload.customCardsChunkVer = Date.now();
        } else if (oldChunkCount > 0) {
          await fcWriteChunksViaSdk(docRef, [], oldChunkCount);
        }
        await docRef.set({
          ...payload,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        if (currentStudent && currentStudent.id === studentId) {
          loadMylistForCurrentStudent();
        }
        console.log(`Cloud sync pushed for student ${studentId} ☁️`);
      } catch (err) {
        console.warn('Cloud sync push note, trying REST fallback:', err.message);
        recordWordNames(customCardsToSync);
        const wordNamesToSync = buildWordNamesFor(Array.from(targetMylistSet));
        await syncStudentViaRest(studentId, passcode, {
          mylist: Array.from(targetMylistSet),
          folders: targetFolders,
          cardFolderMap: targetFolderMap,
          mylistMeta: localMylistMeta,
          customCards: customCardsToSync.filter(c => !isCorruptedCard(c) && !isForeignExclusiveCardIdForStudent(studentId, c.id)),
          savedVocab: localSavedVocab,
          removedIds: Array.from(removedSet),
          wordNames: wordNamesToSync
        });
      }
    });
  }

  // Pull student's mylist, folders, and mapping from Cloud Firestore
  // ★ REST-first (per-student independent idToken) -> zero Firebase Auth switch collision / zero PERMISSION_DENIED on rapid teacher student-switching!
  async function syncStudentFromCloud(studentId) {
    if (typeof window !== 'undefined' && window.location && /[?&](__e2e_test|__colin_parity|__audit_sid)=/.test(window.location.search || '') && !window.__HAKU_ALLOW_MOCK_CLOUD_PULL__) return false;
    if (!studentId || studentId === 'guest' || studentId === 'trial') return false;
    return runWithCloudSyncLock(async () => {
      try {
        const targetStudent = students.find(s => s.id === studentId)
          || (currentStudent && currentStudent.id === studentId ? currentStudent : null)
          || (window.AppAuth && typeof window.AppAuth.getStudents === 'function' ? window.AppAuth.getStudents().find(s => s && s.id === studentId) : null);
        const passcode = (targetStudent && targetStudent.passcode)
          || (window.AppAuth && typeof window.AppAuth.getPasscodeForStudent === 'function' ? window.AppAuth.getPasscodeForStudent(studentId) : '')
          || ((typeof MASTER_STUDENT_PASSCODES !== 'undefined' && MASTER_STUDENT_PASSCODES[studentId]) || '0000');

        let data = null;
        let docExists = false;

        // 1) 最優先: 生徒別独立トークンの REST 直接取得（他生徒Authセッション競合・PERMISSION_DENIED ゼロ！）
        const restRes = await fetchStudentDocViaRest(studentId, passcode);
        if (restRes && restRes.ok) {
          docExists = !!restRes.exists;
          data = restRes.data || null;
        } else if (isFirebaseReady && fbDb) {
          // 2) フォールバック: Firebase JS SDK
          await ensureStudentCloudAuth(studentId, passcode);
          const docRef = fbDb.collection('students').doc(studentId);
          const snap = await docRef.get();
          if (snap.exists) {
            docExists = true;
            const rawSdk = snap.data() || {};
            const hyd = await fcHydrateChunksViaSdk(docRef, rawSdk);
            data = hyd.data || rawSdk;
          }
        }

        if (docExists && data) {

          // ★ 1. クラウド側で混入浄化(localResetRev)が発行されている場合は、ローカルを正本置換して完了
          const cloudRev = Number(data.localResetRev || 0);
          const localRev = Number(localStorage.getItem(`haku_synced_rev_${studentId}`) || 0);
          if (cloudRev > 0 && localRev < cloudRev) {
            applyCloudResetSnapshotForStudent(studentId, data);
            try {
              if (window._fcMylistBroadcast) {
                window._fcisBroadcasting = true;
                window._fcMylistBroadcast.postMessage({ type: 'mylist_updated', studentId, ts: Date.now() });
                setTimeout(() => { window._fcisBroadcasting = false; }, 100);
              }
            } catch (e) {}
            if (currentStudent && currentStudent.id === studentId) {
              loadMylistForCurrentStudent();
              updateMylistBadge();
              if (window.UserProgress && typeof window.UserProgress.init === 'function') {
                try { window.UserProgress.init(); } catch (e) {}
              }
              const mylistViewElem = document.getElementById('viewMylist');
              if (mylistViewElem && !mylistViewElem.classList.contains('hidden')) {
                renderMylistView();
              }
            }
            return true;
          }

          let changed = false;

          // ★ 2. グローバル変数 mylistSet / mylistFolders / mylistCardFolderMap は絶対に直接触らない！
          //    必ず対象 studentId 専用の localStorage からローカル変数へ読み込んで完結させる
          const key = `haku_mylist_${studentId}`;
          const foldersKey = `haku_mylist_folders_${studentId}`;
          const mapKey = `haku_mylist_card_map_${studentId}`;

          let localRemoved = [];
          try { localRemoved = JSON.parse(localStorage.getItem(`haku_removed_ids_${studentId}`) || '[]'); } catch (e) {}
          const removedSet = new Set([...(Array.isArray(data.removedIds) ? data.removedIds : []), ...(Array.isArray(localRemoved) ? localRemoved : [])]);
          try { safeLocalStorageSet(`haku_removed_ids_${studentId}`, JSON.stringify(Array.from(removedSet))); } catch (e) {}

          let targetMylistArr = [];
          try { targetMylistArr = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { targetMylistArr = []; }
          const targetMylistSet = new Set(
            (Array.isArray(targetMylistArr) ? targetMylistArr : [])
              .filter(id => typeof id === 'string' && id && !removedSet.has(id) && !isForeignExclusiveCardIdForStudent(studentId, id))
          );

          let targetFolders = [];
          try { targetFolders = JSON.parse(localStorage.getItem(foldersKey) || '[]'); } catch (e) { targetFolders = []; }
          if (!Array.isArray(targetFolders)) targetFolders = [];

          let targetFolderMap = {};
          try { targetFolderMap = JSON.parse(localStorage.getItem(mapKey) || '{}'); } catch (e) { targetFolderMap = {}; }
          if (!targetFolderMap || typeof targetFolderMap !== 'object' || Array.isArray(targetFolderMap)) targetFolderMap = {};

          // 1. Sync custom card definitions (e.g. newly imported cards from PC or JLPT savedVocab)
          const incomingCustomCards = Array.isArray(data.customCards)
            ? data.customCards.filter(c => c && c.id && !isForeignExclusiveCardIdForStudent(studentId, c.id))
            : [];
          if (Array.isArray(data.savedVocab)) {
            data.savedVocab.forEach(sv => {
              if (!sv || !sv.word || removedSet.has(sv.word) || removedSet.has(sv.id) || (sv.id && isForeignExclusiveCardIdForStudent(studentId, sv.id))) return;
              const cid = sv.id || ('jlpt_saved_' + encodeURIComponent(sv.word));
              if (!incomingCustomCards.find(c => c && (c.id === cid || c.word === sv.word))) {
                const fallbackDlg = getNaturalDefaultDialogue(sv.word, sv.reading || '');
                incomingCustomCards.push({
                  id: cid,
                  word: sv.word,
                  reading: sv.reading || sv.word,
                  category: sv.level ? `JLPT ${sv.level}` : 'マイリスト',
                  section_title: sv.level ? `JLPT ${sv.level}` : 'JLPT・辞書保存',
                  meaning: {
                    en: sv.meaning || '—',
                    ja: /[\uAC00-\uD7AF]/.test(String(sv.meaning_ja || '')) ? sv.word : (sv.meaning_ja || sv.word),
                    zh_TW: sv.meaning_zh_TW || sv.meaning || '—',
                    zh_CN: sv.meaning_zh_CN || sv.meaning || '—',
                    ko: sv.meaning_ko || sv.meaning || '—',
                    zh_HK: sv.meaning_zh_HK || sv.meaning || '—',
                    fr: sv.meaning_fr || sv.meaning || '—'
                  },
                  example: {
                    ja: sv.exampleJa || fallbackDlg.ja,
                    en: sv.exampleNative || fallbackDlg.en
                  },
                  isCustom: true,
                  isJlptSaved: true
                });
              }
            });
          }

          if (incomingCustomCards.length > 0) {
            let vocabChanged = false;
            let storedCustom = [];
            try {
              storedCustom = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]');
            } catch(e) { storedCustom = []; }

            const classIds = new Set((window.CLASS_VOCAB_DATA || []).map(c => c.id));
            const seedIds = new Set((window.INITIAL_VOCAB_DATA || []).map(c => c.id));
            incomingCustomCards.forEach(card => {
              if (!card || isStubCard(card) || isCorruptedCard(card)) return;
              if (removedSet.has(card.id) || removedSet.has(card.word) || isForeignExclusiveCardIdForStudent(studentId, card.id)) return;
              if (card && card.id && !card.isRebuilt && !classIds.has(card.id) && !seedIds.has(card.id) && !card.id.startsWith('class_word_')) {
                card.isCustom = true;
                const vIdx = vocabList.findIndex(c => c.id === card.id);
                if (vIdx >= 0 && isStubCard(vocabList[vIdx])) {
                  vocabList[vIdx] = card;
                  vocabChanged = true;
                } else if (vIdx < 0) {
                  vocabList.push(card);
                  vocabChanged = true;
                }
                const sIdx = storedCustom.findIndex(c => c.id === card.id);
                if (sIdx >= 0) {
                  storedCustom[sIdx] = isStubCard(storedCustom[sIdx]) ? card : { ...storedCustom[sIdx], ...card };
                } else {
                  storedCustom.push(card);
                  vocabChanged = true;
                }
              }
            });
            if (vocabChanged) {
              safeLocalStorageSet('haku_vocab_data', JSON.stringify(vocabList));
              safeLocalStorageSet('haku_all_custom_cards', JSON.stringify(storedCustom));
              safeLocalStorageSet(`haku_custom_cards_${studentId}`, JSON.stringify(incomingCustomCards));
              changed = true;
            }
          }

          // 1b. Sync word-name registry
          if (data.wordNames && typeof data.wordNames === 'object') {
            if (mergeWordNames(data.wordNames)) changed = true;
          }

          // 2. Sync mylist IDs（削除した単語・他生徒専用IDは端末からも消す）
          removedSet.forEach(id => { if (targetMylistSet.has(id)) { targetMylistSet.delete(id); changed = true; } });
          if (Array.isArray(data.mylist)) {
            data.mylist.filter(id => id && !removedSet.has(id) && !isForeignExclusiveCardIdForStudent(studentId, id)).forEach(id => {
              const c = getCardById(id);
              if (c && (isCorruptedCard(c) || removedSet.has(c.word))) return;
              if (!targetMylistSet.has(id)) {
                targetMylistSet.add(id);
                changed = true;
              }
            });
          }
          // Also ensure any savedVocab from JLPT is in targetMylistSet
          if (Array.isArray(data.savedVocab)) {
            data.savedVocab.forEach(sv => {
              if (!sv || !sv.word || removedSet.has(sv.word) || removedSet.has(sv.id) || (sv.id && isForeignExclusiveCardIdForStudent(studentId, sv.id))) return;
              const cid = sv.id || ('jlpt_saved_' + encodeURIComponent(sv.word));
              const alreadyHasWord = Array.from(targetMylistSet).some(id => {
                if (id === cid || id === sv.word) return true;
                const c = getCardById(id);
                return c && c.word === sv.word;
              });
              if (!alreadyHasWord) {
                targetMylistSet.add(cid);
                changed = true;
              }
            });
          }

          // 3. Sync custom folders
          if (Array.isArray(data.folders) && data.folders.length > 0) {
            data.folders.forEach(f => {
              if (f && f.id && !targetFolders.find(ex => ex && ex.id === f.id)) {
                targetFolders.push(f);
                changed = true;
              }
            });
          }

          // 4. Sync card to folder mapping
          if (data.cardFolderMap && typeof data.cardFolderMap === 'object') {
            Object.entries(data.cardFolderMap).forEach(([k, v]) => {
              if (k && !isForeignExclusiveCardIdForStudent(studentId, k) && targetFolderMap[k] !== v) {
                targetFolderMap[k] = v;
                changed = true;
              }
            });
          }

          // 5. Strict Word Deduplication after cloud pull
          const wordCardMap = new Map();
          Array.from(targetMylistSet).forEach(cId => {
            if (isForeignExclusiveCardIdForStudent(studentId, cId)) {
              targetMylistSet.delete(cId);
              delete targetFolderMap[cId];
              changed = true;
              return;
            }
            const card = getCardById(cId);
            if (!card || isStubCard(card) || isCorruptedCard(card)) {
              if (card && isCorruptedCard(card)) {
                targetMylistSet.delete(cId);
                delete targetFolderMap[cId];
                changed = true;
              }
              return;
            }
            const w = (card.word || '').trim();
            if (!w) return;
            if (!wordCardMap.has(w)) {
              wordCardMap.set(w, { id: cId, card });
            } else {
              const existing = wordCardMap.get(w);
              const getScore = (id, c) => {
                if (id && (id.startsWith('class_word_0027_') || id.startsWith('class_word_0028_'))) return 3000;
                if ((typeof MIDORI_NEW_CARD_IDS !== 'undefined' && MIDORI_NEW_CARD_IDS.includes(id)) ||
                    (typeof DANIEL_NEW_CARD_IDS !== 'undefined' && DANIEL_NEW_CARD_IDS.includes(id)) ||
                    (typeof ELIIE_NEW_CARD_IDS !== 'undefined' && ELIIE_NEW_CARD_IDS.includes(id))) return 2000;
                if (id && id.startsWith('class_word_')) return 1500 + ((c && c.example && c.example.ja) ? c.example.ja.length : 0);
                if (id && id.startsWith('card_')) return 600 + ((c && c.example && c.example.ja) ? c.example.ja.length : 0);
                if (id && id.startsWith('seed_')) return 400;
                return 100;
              };
              if (getScore(cId, card) > getScore(existing.id, existing.card)) {
                targetMylistSet.delete(existing.id);
                delete targetFolderMap[existing.id];
                wordCardMap.set(w, { id: cId, card });
              } else {
                targetMylistSet.delete(cId);
                delete targetFolderMap[cId];
              }
              changed = true;
            }
          });

          // Hoist any custom cards to the top of newest sort (ONLY mark changed if order actually changed!)
          const dynamicCustomCards = Array.from(targetMylistSet).filter(id => {
            return !id.startsWith('class_word_') &&
                   !(typeof MIDORI_NEW_CARD_IDS !== 'undefined' && MIDORI_NEW_CARD_IDS.includes(id)) &&
                   !(typeof DANIEL_NEW_CARD_IDS !== 'undefined' && DANIEL_NEW_CARD_IDS.includes(id)) &&
                   !(typeof ELIIE_NEW_CARD_IDS !== 'undefined' && ELIIE_NEW_CARD_IDS.includes(id));
          });
          if (dynamicCustomCards.length > 0) {
            const orderBeforeHoist = Array.from(targetMylistSet).join('|');
            dynamicCustomCards.forEach(id => {
              targetMylistSet.delete(id);
              targetMylistSet.add(id);
            });
            if (Array.from(targetMylistSet).join('|') !== orderBeforeHoist) {
              changed = true;
            }
          }

          if (data.mylistMeta && typeof data.mylistMeta === 'object' && !Array.isArray(data.mylistMeta)) {
            try {
              const metaKey = `haku_mylist_meta_${studentId}`;
              const prevMetaStr = localStorage.getItem(metaKey) || '{}';
              const prevMeta = JSON.parse(prevMetaStr) || {};
              const nextMeta = mergeMylistMetaMaps(data.mylistMeta, prevMeta);
              const nextMetaStr = JSON.stringify(nextMeta);
              if (nextMetaStr !== prevMetaStr) {
                safeLocalStorageSet(metaKey, nextMetaStr);
                changed = true;
              }
            } catch (e) {}
          }

          if (changed) {
            // Update ONLY this studentId's local cache
            safeLocalStorageSet(key, JSON.stringify(Array.from(targetMylistSet)));
            safeLocalStorageSet(foldersKey, JSON.stringify(targetFolders));
            safeLocalStorageSet(mapKey, JSON.stringify(targetFolderMap));

            // Also sync down to jlpt_progress_${studentId}.savedVocab so JLPT pages see cloud items
            if (Array.isArray(data.savedVocab)) {
              try {
                const progKey = `jlpt_progress_${studentId}`;
                const prog = JSON.parse(localStorage.getItem(progKey) || '{}');
                const existingSaved = Array.isArray(prog.savedVocab) ? prog.savedVocab.filter(v => v && v.word && !removedSet.has(v.word) && !removedSet.has(v.id) && (!v.id || !isForeignExclusiveCardIdForStudent(studentId, v.id))) : [];
                const existingWords = new Set(existingSaved.map(v => v.word));
                data.savedVocab.forEach(sv => {
                  if (sv && sv.word && !removedSet.has(sv.word) && !removedSet.has(sv.id) && (!sv.id || !isForeignExclusiveCardIdForStudent(studentId, sv.id)) && !existingWords.has(sv.word)) {
                    existingSaved.push(sv);
                    existingWords.add(sv.word);
                  }
                });
                prog.savedVocab = existingSaved;
                safeLocalStorageSet(progKey, JSON.stringify(prog));
              } catch (e) {}
            }
            console.log(`Cloud data successfully synced down for ${studentId}! ☁️✨`);
          }

          // ★ 重要: 通信完了時点で今も同じ studentId が選択中かつ実際に変更があった場合のみ画面状態・UIに反映する
          // （変更なし時の不要な全件再ロードによるメインスレッド負荷や、別生徒への混入を完全防止）
          if (changed && currentStudent && currentStudent.id === studentId) {
            loadMylistForCurrentStudent();
            updateMylistBadge();
            const mylistViewElem = document.getElementById('viewMylist');
            if (mylistViewElem && !mylistViewElem.classList.contains('hidden')) {
              renderMylistView();
            }
          }
          return changed;
        }
        return false;
      } catch (err) {
        console.warn('Cloud sync pull note:', err.message);
        return false;
      }
    });
  }

  // Expose pure isolation & reset helpers for automated regression tests
  window.__hakuIsForeignExclusiveCardId = isForeignExclusiveCardIdForStudent;
  window.__hakuApplyCloudResetSnapshot = applyCloudResetSnapshotForStudent;
  window.__hakuSyncStudentFromCloud = syncStudentFromCloud;

  // ★ 先生ログイン時: 失われたカード定義を「先生PCの保存データ＋全生徒のクラウドデータ」から集めて復元し、
  //    定義が欠けている生徒のクラウドへ配り直す（マイリストのランダムID文字化けの修復）
  let isRecoveringCards = false;
  async function recoverLostCustomCards() {
    if (isRecoveringCards || !isFirebaseReady || !fbDb) return;
    isRecoveringCards = true;
    const teacher = currentStudent;
    try {
      const pool = new Map();
      const addToPool = (c) => { if (c && c.id && !isStubCard(c) && !pool.has(c.id)) pool.set(c.id, c); };

      // 1. この端末に保存されている正しい定義
      let storedCustom = [];
      try { storedCustom = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]'); } catch (e) {}
      storedCustom.forEach(c => {
        if (c && c.id && isCustomCardId(c.id) && c.section_num === undefined && !isStubCard(c)) {
          addToPool(c);
        }
      });
      vocabList.forEach(c => {
        if (c && c.id && isCustomCardId(c.id) && c.section_num === undefined && !isStubCard(c)) {
          addToPool(c);
        }
      });

      // 2. 全生徒のクラウドデータ
      const docsById = {};
      for (const st of students) {
        if (!st || !st.id || st.id === 'haku' || st.id === 'admin') continue;
        try {
          await ensureStudentCloudAuth(st.id, st.passcode);
          const snap = await fbDb.collection('students').doc(st.id).get();
          if (snap.exists) {
            const d = snap.data();
            docsById[st.id] = d;
            (d.customCards || []).forEach(c => {
              if (c && c.id && isCustomCardId(c.id) && c.section_num === undefined && !isStubCard(c)) {
                addToPool(c);
              }
            });
            if (d.wordNames) mergeWordNames(d.wordNames);
          }
        } catch (e) {}
      }

      // 3. この端末のダミーを削除し、正しい定義で上書き（教材カードは絶対に混入させない）
      const cleaned = storedCustom.filter(c => !isStubCard(c) && isCustomCardId(c.id) && c.section_num === undefined);
      pool.forEach(c => {
        if (c && c.id && isCustomCardId(c.id) && c.section_num === undefined && !cleaned.find(x => x.id === c.id)) {
          cleaned.push(c);
        }
      });
      safeLocalStorageSet('haku_all_custom_cards', JSON.stringify(cleaned));

      vocabList = vocabList.filter(c => !isStubCard(c));
      const existingVocabIds = new Set(vocabList.map(c => c.id));
      pool.forEach(c => {
        if (c && c.id && isCustomCardId(c.id) && c.section_num === undefined && !existingVocabIds.has(c.id)) {
          vocabList.push({ ...c, isCustom: true });
          existingVocabIds.add(c.id);
        }
      });
      safeLocalStorageSet('haku_vocab_data', JSON.stringify(vocabList));

      recordWordNames(Array.from(pool.values()));

      // 4. 定義が欠けている／ダミーになっている生徒へ配り直す ＋ 単語名も不明な単語を一覧化
      let repaired = 0;
      const lostReport = {};
      for (const [sid, d] of Object.entries(docsById)) {
        const ids = Array.isArray(d.mylist) ? d.mylist : [];
        const current = (d.customCards || []).filter(c => !isStubCard(c));
        const haveIds = new Set(current.map(c => c.id));
        const hadStubs = (d.customCards || []).some(c => isStubCard(c));
        let added = 0;
        ids.forEach(id => {
          if (!haveIds.has(id) && pool.has(id)) { current.push(pool.get(id)); haveIds.add(id); added++; }
        });
        const lost = ids.filter(id => isCustomCardId(id) && id.startsWith('card_') && !haveIds.has(id) && !getKnownWordName(id));
        if (lost.length) lostReport[sid] = lost;
        const names = buildWordNamesFor(ids);
        const needNames = Object.keys(names).some(id => !(d.wordNames && d.wordNames[id]));
        if (added > 0 || hadStubs || needNames) {
          const st = students.find(s => s.id === sid);
          try {
            await ensureStudentCloudAuth(sid, st.passcode);
            await fbDb.collection('students').doc(sid).set({ customCards: current, wordNames: names }, { merge: true });
            repaired++;
          } catch (e) {}
        }
      }
      try { safeLocalStorageSet('haku_lost_cards_report', JSON.stringify({ at: Date.now(), report: lostReport })); } catch (e) {}
      renderLostCardsReport();
      console.log(`Card recovery: pool=${pool.size}, repaired students=${repaired}`);
    } catch (err) {
      console.warn('Card recovery note:', err.message);
    } finally {
      if (teacher) { try { await ensureStudentCloudAuth(teacher.id, teacher.passcode); } catch (e) {} }
      isRecoveringCards = false;
      updateMylistBadge();
      const mv = document.getElementById('viewMylist');
      if (mv && !mv.classList.contains('hidden')) renderMylistView();
    }
  }

  // ★ 管理画面: 単語名も不明な単語を「生徒 × 追加日」ごとに一覧表示
  function renderLostCardsReport() {
    const box = document.getElementById('lostCardsReport');
    if (!box) return;
    let data = null;
    try { data = JSON.parse(localStorage.getItem('haku_lost_cards_report') || 'null'); } catch (e) {}
    const report = (data && data.report) || {};
    const sids = Object.keys(report).filter(sid => report[sid] && report[sid].length);
    if (!sids.length) { box.classList.add('hidden'); box.innerHTML = ''; return; }

    const fmt = (d) => d ? `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}` : '日付不明';
    let total = 0;
    let html = '';
    sids.forEach(sid => {
      const st = students.find(s => s.id === sid);
      const groups = {};
      report[sid].forEach(id => {
        const key = fmt(getCardCreatedDate(id));
        (groups[key] = groups[key] || []).push(id);
      });
      total += report[sid].length;
      html += `<div class="mt-1.5"><p class="text-[11px] font-bold text-slate-700">${st ? st.name : sid}（${sid}）</p>`;
      Object.entries(groups).forEach(([day, ids]) => {
        html += `
          <div class="flex items-center justify-between text-[11px] bg-white rounded-lg border border-amber-200 px-2 py-1 mt-1">
            <span class="text-slate-700">${day} に追加した単語：<b>${ids.length}件</b></span>
            <button class="btn-remove-lost text-[10px] px-2 py-0.5 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-600 font-bold" data-sid="${sid}" data-ids="${ids.join(',')}">マイリストから削除</button>
          </div>`;
      });
      html += `</div>`;
    });

    box.innerHTML = `
      <div class="rounded-2xl border-2 border-amber-300 bg-amber-50 p-2.5">
        <p class="text-xs font-bold text-amber-800">⚠️ 中身が見つからない単語：${total}件</p>
        <p class="text-[10px] text-amber-700 mt-0.5 leading-snug">古い形式で保存され、データも単語名も失われた単語です。授業メモと日付を照らし合わせて、下のインポートからもう一度追加してください（新しく追加した単語は単語名が必ず残るので、今後は自動で復元されます）。</p>
        ${html}
      </div>`;
    box.classList.remove('hidden');

    box.querySelectorAll('.btn-remove-lost').forEach(btn => {
      btn.addEventListener('click', async () => {
        const sid = btn.getAttribute('data-sid');
        const ids = (btn.getAttribute('data-ids') || '').split(',').filter(Boolean);
        if (!ids.length || !confirm(`${ids.length}件をこの生徒のマイリストから削除しますか？`)) return;
        // ローカル
        const key = `haku_mylist_${sid}`;
        try {
          const arr = JSON.parse(localStorage.getItem(key) || '[]').filter(id => !ids.includes(id));
          safeLocalStorageSet(key, JSON.stringify(arr));
        } catch (e) {}
        if (currentStudent && currentStudent.id === sid) ids.forEach(id => mylistSet.delete(id));
        // クラウド
        const st = students.find(s => s.id === sid);
        const teacher = currentStudent;
        if (isFirebaseReady && fbDb && st) {
          try {
            await ensureStudentCloudAuth(sid, st.passcode);
            await fbDb.collection('students').doc(sid).update({ mylist: firebase.firestore.FieldValue.arrayRemove(...ids), removedIds: firebase.firestore.FieldValue.arrayUnion(...ids) });
          } catch (e) { console.warn('remove lost note:', e.message); }
          if (teacher && teacher.id !== sid) { try { await ensureStudentCloudAuth(teacher.id, teacher.passcode); } catch (e) {} }
        }
        // レポート更新
        try {
          const d = JSON.parse(localStorage.getItem('haku_lost_cards_report') || '{}');
          if (d.report && d.report[sid]) d.report[sid] = d.report[sid].filter(id => !ids.includes(id));
          safeLocalStorageSet('haku_lost_cards_report', JSON.stringify(d));
        } catch (e) {}
        renderLostCardsReport();
        updateMylistBadge();
      });
    });
  }

  // Unified removal helper so removing in Flashcards also removes from JLPT savedVocab & tracks in removedIds
  function removeCardFromUnifiedMylist(cardOrId, wordOpt) {
    const studentPrefix = currentStudent ? currentStudent.id : 'guest';
    const cardObj = (typeof cardOrId === 'object' && cardOrId) ? cardOrId : getCardById(cardOrId);
    const idToRemove = (typeof cardOrId === 'object' && cardOrId) ? cardOrId.id : String(cardOrId || '');
    const wordToRemove = wordOpt || (cardObj && cardObj.word) || '';

    if (idToRemove) {
      mylistSet.delete(idToRemove);
      delete mylistCardFolderMap[idToRemove];
    }
    if (wordToRemove) {
      Array.from(mylistSet).forEach(existingId => {
        if (existingId === wordToRemove || existingId === ('jlpt_saved_' + encodeURIComponent(wordToRemove)) || (existingId.startsWith('jlpt_') && existingId.endsWith(`_${wordToRemove}`))) {
          mylistSet.delete(existingId);
          delete mylistCardFolderMap[existingId];
        } else {
          const c = getCardById(existingId);
          if (c && c.word === wordToRemove) {
            mylistSet.delete(existingId);
            delete mylistCardFolderMap[existingId];
          }
        }
      });
    }

    // Record in haku_removed_ids_${studentPrefix} so cloud sync doesn't re-add it
    try {
      const remKey = `haku_removed_ids_${studentPrefix}`;
      const remArr = JSON.parse(localStorage.getItem(remKey) || '[]');
      const remSet = new Set(Array.isArray(remArr) ? remArr : []);
      if (idToRemove) remSet.add(idToRemove);
      if (wordToRemove) {
        remSet.add(wordToRemove);
        remSet.add('jlpt_saved_' + encodeURIComponent(wordToRemove));
      }
      safeLocalStorageSet(remKey, JSON.stringify(Array.from(remSet)));
    } catch (e) {}

    // Remove from jlpt_progress_${studentPrefix}.savedVocab and legacy JLPT keys
    if (wordToRemove) {
      try {
        const progKey = `jlpt_progress_${studentPrefix}`;
        const prog = JSON.parse(localStorage.getItem(progKey) || '{}');
        if (Array.isArray(prog.savedVocab)) {
          prog.savedVocab = prog.savedVocab.filter(v => v && v.word !== wordToRemove && v.id !== idToRemove);
          safeLocalStorageSet(progKey, JSON.stringify(prog));
        }
      } catch (e) {}
      if (window.UserProgress && typeof window.UserProgress.removeSavedVocab === 'function') {
        try { window.UserProgress.removeSavedVocab(wordToRemove); } catch (e) {}
      }
    }
  }

  function saveMylistForCurrentStudent() {
    const studentPrefix = currentStudent ? currentStudent.id : 'guest';
    const key = `haku_mylist_${studentPrefix}`;
    const foldersKey = `haku_mylist_folders_${studentPrefix}`;
    const mapKey = `haku_mylist_card_map_${studentPrefix}`;

    safeLocalStorageSet(key, JSON.stringify(Array.from(mylistSet)));
    safeLocalStorageSet(foldersKey, JSON.stringify(mylistFolders));
    safeLocalStorageSet(mapKey, JSON.stringify(mylistCardFolderMap));

    const mylistCards = getMylistCards();
    try { recordWordNames(mylistCards); } catch (e) {}

    // Unmark any currently present card IDs/words from haku_removed_ids_${studentPrefix}
    let removedSet = new Set();
    try {
      const remKey = `haku_removed_ids_${studentPrefix}`;
      const remArr = JSON.parse(localStorage.getItem(remKey) || '[]');
      removedSet = new Set(Array.isArray(remArr) ? remArr : []);
      let remModified = false;
      mylistSet.forEach(id => {
        if (removedSet.delete(id)) remModified = true;
      });
      mylistCards.forEach(c => {
        if (c && c.word) {
          if (removedSet.delete(c.word)) remModified = true;
          if (removedSet.delete('jlpt_saved_' + encodeURIComponent(c.word))) remModified = true;
        }
      });
      if (remModified) {
        safeLocalStorageSet(remKey, JSON.stringify(Array.from(removedSet)));
      }
    } catch (e) {}

    // Materialize custom/JLPT/dict cards into haku_custom_cards_${studentPrefix}, haku_all_custom_cards, and jlpt_progress_${studentPrefix}.savedVocab
    try {
      const presetHomeworkSet = new Set([
        ...(typeof MIDORI_NEW_CARD_IDS !== 'undefined' ? MIDORI_NEW_CARD_IDS : []),
        ...(typeof DANIEL_NEW_CARD_IDS !== 'undefined' ? DANIEL_NEW_CARD_IDS : []),
        ...(typeof ELIIE_NEW_CARD_IDS !== 'undefined' ? ELIIE_NEW_CARD_IDS : []),
        ...(typeof ARUN_NEW_CARD_IDS !== 'undefined' ? ARUN_NEW_CARD_IDS : [])
      ]);

      let studentCustom = [];
      try { studentCustom = JSON.parse(localStorage.getItem(`haku_custom_cards_${studentPrefix}`) || '[]'); } catch (e) {}
      if (!Array.isArray(studentCustom)) studentCustom = [];

      let allCustom = [];
      try { allCustom = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]'); } catch (e) {}
      if (!Array.isArray(allCustom)) allCustom = [];

      const progKey = `jlpt_progress_${studentPrefix}`;
      let prog = {};
      try { prog = JSON.parse(localStorage.getItem(progKey) || '{}'); } catch (e) {}
      if (!Array.isArray(prog.savedVocab)) prog.savedVocab = [];
      prog.savedVocab = prog.savedVocab.filter(v => v && v.word && !removedSet.has(v.word) && !removedSet.has(v.id));

      let customModified = false;
      let progModified = false;

      mylistCards.forEach(c => {
        if (!c || !c.id || !c.word || isStubCard(c) || isCorruptedCard(c)) return;
        const isPresetHomework = c.id.startsWith('class_word_') || presetHomeworkSet.has(c.id);
        if (isPresetHomework) return;

        if (!studentCustom.find(sc => sc && sc.id === c.id)) {
          studentCustom.push({ ...c, isCustom: true });
          customModified = true;
        }
        if (!allCustom.find(ac => ac && ac.id === c.id)) {
          allCustom.push({ ...c, isCustom: true });
          customModified = true;
        }
        if (!vocabList.find(vc => vc && vc.id === c.id)) {
          vocabList.push({ ...c, isCustom: true });
          customModified = true;
        }

        const existingSv = prog.savedVocab.find(v => v && (v.word === c.word || v.id === c.id));
        if (!existingSv) {
          const mObj = (c.meaning && typeof c.meaning === 'object') ? c.meaning : { en: String(c.meaning || '') };
          const exObj = (c.example && typeof c.example === 'object') ? c.example : { ja: '', en: '' };
          prog.savedVocab.unshift({
            id: c.id,
            word: c.word,
            reading: c.reading || '',
            meaning: mObj.en || mObj.ja || '',
            meaning_en: mObj.en || '',
            meaning_zh_TW: mObj.zh_TW || mObj.en || '',
            meaning_zh_CN: mObj.zh_CN || mObj.zh_TW || mObj.en || '',
            meaning_ko: mObj.ko || mObj.en || '',
            meaning_zh_HK: mObj.zh_HK || mObj.zh_TW || mObj.en || '',
            meaning_fr: mObj.fr || mObj.en || '',
            exampleJa: exObj.ja || '',
            exampleNative: exObj.en || '',
            level: (c.category || '').replace(/^JLPT\s*/i, '') || 'マイリスト',
            source: 'flashcard',
            savedAt: new Date().toISOString()
          });
          progModified = true;
        }
      });

      if (customModified) {
        const dedupedStudentCustom = [];
        const seenScIds = new Set();
        studentCustom.forEach(sc => {
          if (sc && sc.id && !seenScIds.has(sc.id)) {
            seenScIds.add(sc.id);
            dedupedStudentCustom.push(sc);
          }
        });
        safeLocalStorageSet(`haku_custom_cards_${studentPrefix}`, JSON.stringify(dedupedStudentCustom));
        safeLocalStorageSet('haku_all_custom_cards', JSON.stringify(allCustom));
        safeLocalStorageSet('haku_vocab_data', JSON.stringify(vocabList));
      }
      if (progModified) {
        safeLocalStorageSet(progKey, JSON.stringify(prog));
      }
    } catch (e) {
      console.warn('Unified local sync note:', e);
    }

    updateMylistBadge();

    try {
      if (window._fcMylistBroadcast) {
        window._fcisBroadcasting = true;
        window._fcMylistBroadcast.postMessage({ type: 'mylist_updated', studentId: studentPrefix, ts: Date.now() });
        window._fcisBroadcasting = false;
      }
    } catch (e) {}

    // Trigger asynchronous cloud sync to persist on all devices!
    syncStudentToCloud(studentPrefix);
  }

  // Listen for changes from JLPT pages / Portal / Textbooks / other tabs / UserProgress cloud sync
  function refreshUnifiedMylistUI() {
    loadMylistForCurrentStudent();
    updateMylistBadge();
    if (typeof updateJlptHeaderSavedCount === 'function') updateJlptHeaderSavedCount();
    const mv = document.getElementById('viewMylist');
    if (mv && !mv.classList.contains('hidden')) renderMylistView();
    const jv = document.getElementById('viewJlpt');
    if (jv && !jv.classList.contains('hidden') && typeof renderJlptPage === 'function') renderJlptPage();
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      window._fcMylistBroadcast = new BroadcastChannel('haku_mylist_sync');
      window._fcMylistBroadcast.onmessage = (ev) => {
        if (!window._fcisBroadcasting && ev && ev.data && ev.data.type === 'mylist_updated') {
          refreshUnifiedMylistUI();
        }
      };
    }
  } catch (e) {}
  function syncFlashcardSessionFromAppAuth() {
    if (!_isFlashcardBootComplete || _isSettingStudentInternal) return;
    if (window.AppAuth && typeof window.AppAuth.getStudents === 'function') {
      const latestList = window.AppAuth.getStudents();
      if (Array.isArray(latestList) && latestList.length) {
        students = latestList.map(s => ({ ...s }));
      }
    }
    const storedSid = localStorage.getItem('haku_current_student_id') || '';
    const effectiveTeacher = !!(window.AppAuth && typeof window.AppAuth.isTeacher === 'function' && window.AppAuth.isTeacher());
    const curSid = currentStudent ? currentStudent.id : '';

    if (!storedSid || storedSid === 'guest') {
      if (currentStudent !== null || _lastEffectiveTeacherFlag !== false) {
        setStudent(null, { fromExternalSync: true });
      }
      return;
    }

    let found = null;
    if (storedSid === 'trial') {
      if (window.AppAuth && typeof window.AppAuth.hasTeacherSession === 'function' && window.AppAuth.hasTeacherSession()) {
        found = {
          id: 'trial',
          name: '体験',
          lang: (typeof window.AppAuth.getTrialLang === 'function') ? window.AppAuth.getTrialLang() : (localStorage.getItem('haku_trial_lang_v1') || 'en'),
          passcode: '',
          isTrial: true
        };
      } else {
        if (currentStudent !== null || _lastEffectiveTeacherFlag !== false) {
          setStudent(null, { fromExternalSync: true });
        }
        return;
      }
    } else {
      found = students.find(s => s && s.id.toLowerCase() === storedSid.toLowerCase());
      if (!found && window.AppAuth && typeof window.AppAuth.getStudents === 'function') {
        found = window.AppAuth.getStudents().find(s => s && s.id.toLowerCase() === storedSid.toLowerCase());
      }
      if (!found && (storedSid === 'haku' || storedSid === 'admin')) {
        found = { id: 'haku', name: 'ハク先生', lang: 'ja', passcode: 'ppooiillkk' };
      }
      if (!found) {
        found = { id: storedSid, name: `生徒 ${storedSid}`, lang: 'en', passcode: '' };
      }
    }

    const profileChanged = !!(currentStudent && found && (
      currentStudent.name !== found.name ||
      currentStudent.lang !== found.lang ||
      currentStudent.passcode !== found.passcode
    ));
    if (storedSid === curSid && effectiveTeacher === _lastEffectiveTeacherFlag && !profileChanged) return;

    setStudent(found, { fromExternalSync: true });
  }

  window.syncFlashcardSessionFromAppAuth = syncFlashcardSessionFromAppAuth;

  if (window.AppAuth && typeof window.AppAuth.onAuthStateChanged === 'function') {
    window.AppAuth.onAuthStateChanged(() => {
      syncFlashcardSessionFromAppAuth();
    });
  }
  window.addEventListener('haku-roster-synced', () => {
    syncFlashcardSessionFromAppAuth();
    if (typeof renderAdminStudentList === 'function') renderAdminStudentList();
  });
  window.addEventListener('pageshow', () => syncFlashcardSessionFromAppAuth());
  window.addEventListener('focus', () => syncFlashcardSessionFromAppAuth());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncFlashcardSessionFromAppAuth();
  });

  window.addEventListener('haku-trial-reset', () => {
    loadMylistForCurrentStudent();
    updateMylistBadge();
    if (currentStudent && currentStudent.id === 'trial') {
      currentIndex = 0;
      isCardFlipped = false;
      if (currentNavLevel === 'study') renderCurrentCard();
    }
    if (typeof updateResumeLastDeckButton === 'function') updateResumeLastDeckButton();
    if (typeof renderFolderOverview === 'function') renderFolderOverview();
  });

  window.addEventListener('storage', (e) => {
    if (!e || !e.key) return;
    if (
      e.key === 'haku_current_student_id' ||
      e.key === 'haku_trial_lang_v1' ||
      e.key === 'haku_teacher_session' ||
      e.key === 'haku_teacher_student_view_mode' ||
      e.key === 'haku_auth_sync_ts'
    ) {
      syncFlashcardSessionFromAppAuth();
      if (typeof updateResumeLastDeckButton === 'function') updateResumeLastDeckButton();
      return;
    }
    const studentPrefix = currentStudent ? currentStudent.id : 'guest';
    if (
      e.key === `haku_mylist_${studentPrefix}` ||
      e.key === `haku_mylist_folders_${studentPrefix}` ||
      e.key === `haku_mylist_card_map_${studentPrefix}` ||
      e.key === `haku_mylist_meta_${studentPrefix}` ||
      e.key === `jlpt_progress_${studentPrefix}` ||
      e.key === `haku_custom_cards_${studentPrefix}` ||
      e.key === 'haku_unified_mylist' ||
      e.key === 'jlpt_custom_vocab_terms'
    ) {
      refreshUnifiedMylistUI();
    }
  });
  if (window.UserProgress && typeof window.UserProgress.onProgressChanged === 'function') {
    window.UserProgress.onProgressChanged(() => {
      refreshUnifiedMylistUI();
    });
  }
  window.addEventListener('haku-migrated-cards-loaded', (ev) => {
    const evSid = ev && ev.detail && ev.detail.studentId;
    const curSid = (currentStudent && currentStudent.id) ? String(currentStudent.id) : '';
    if (!evSid || !curSid || String(evSid) === curSid) {
      refreshUnifiedMylistUI();
    }
  });

  function getActiveMigratedCardsForCurrentStudent() {
    const sid = (currentStudent && currentStudent.id) ? String(currentStudent.id) : '';
    if (!sid || sid === 'guest' || sid === 'haku' || sid === 'admin') return [];
    const cache = window.__HAKU_MIGRATED_CARDS_CACHE__;
    const arr = (cache && Array.isArray(cache[sid])) ? cache[sid] : [];
    if (!arr.length) return [];
    let remSet = new Set();
    try {
      const rem = JSON.parse(localStorage.getItem(`haku_removed_ids_${sid}`) || '[]');
      if (Array.isArray(rem)) remSet = new Set(rem);
    } catch (e) {}
    return arr.filter(c => c && c.id && c.word && !remSet.has(c.id) && !remSet.has(String(c.word).trim()) && !isForeignExclusiveCardIdForStudent(sid, c.id));
  }

  function isMigratedCardActiveInMylist(cardId) {
    if (!cardId) return false;
    return getActiveMigratedCardsForCurrentStudent().some(c => c.id === cardId);
  }

  // --- Folder Picker Modal for Adding Cards to My List ---
  function promptFolderSelectAndAdd(card, onComplete) {
    // If already in mylist, toggle off directly
    if (mylistSet.has(card.id) || isMigratedCardActiveInMylist(card.id)) {
      removeCardFromUnifiedMylist(card, card.word);
      saveMylistForCurrentStudent();
      if (onComplete) onComplete(false);
      return;
    }

    // 共通ネイビー帯・コンパクト保存カード（あとで復習 / 覚えた / 先生に聞く + フォルダ選択）を優先使用
    if (window.UserProgress && typeof window.UserProgress.openSaveCard === 'function') {
      const mObj = card.meaning || {};
      const exObj = card.example || {};
      const meaningText = typeof mObj === 'string'
        ? mObj
        : (mObj[currentLang] || mObj.en || mObj.ja || Object.values(mObj).find(Boolean) || '');
      const exJa = typeof exObj === 'string' ? exObj : (exObj.ja || '');
      const exNat = typeof exObj === 'string' ? '' : (exObj[currentLang] || exObj.en || '');
      window.UserProgress.openSaveCard({
        id: card.id,
        word: card.word,
        reading: card.reading || '',
        meaning: meaningText,
        exampleJa: exJa,
        exampleNative: exNat,
        level: card.level || card.category || 'フラッシュカード',
        source: 'flashcard'
      }, {
        subtitle: 'フラッシュカードを保存',
        onSaved: (savedPayload) => {
          mylistSet.add(card.id);
          if (savedPayload && savedPayload.folderId) {
            mylistCardFolderMap[card.id] = savedPayload.folderId;
          }
          if (savedPayload && savedPayload.status === 'known') knownSet.add(card.id);
          else knownSet.delete(card.id);
          if (window.UserProgress && typeof window.UserProgress.getMylistFolders === 'function') {
            const latestFolders = window.UserProgress.getMylistFolders();
            latestFolders.forEach(lf => {
              if (!mylistFolders.find(f => f && f.id === lf.id)) mylistFolders.push(lf);
            });
          }
          saveMylistForCurrentStudent();
          refreshUnifiedMylistUI();
          if (onComplete) onComplete(true);
        }
      });
      return;
    }

    // Existing folders
    const CLASS_FOLDER_ID = 'folder_class_words';
    const CLASS_FOLDER_NAME = '授業で習った言葉';
    if (!mylistFolders.find(f => f.id === CLASS_FOLDER_ID || f.name === CLASS_FOLDER_NAME)) {
      mylistFolders.unshift({ id: CLASS_FOLDER_ID, name: CLASS_FOLDER_NAME });
    }

    // Build modal overlay
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in';
    
    let folderOptionsButtons = `
      <button data-folder-id="" class="w-full text-left px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-bold text-slate-700 transition">
        <span class="flex items-center space-x-2"><span>📂</span><span>${currentLang === 'ja' ? 'フォルダ指定なし（未分類）' : 'Unfiled (No folder)'}</span></span>
        <span class="text-[10px] text-slate-400">Default</span>
      </button>
    `;

    mylistFolders.forEach(f => {
      folderOptionsButtons += `
        <button data-folder-id="${f.id}" class="w-full text-left px-3.5 py-2.5 rounded-xl border border-softBorder bg-white hover:bg-lightBlueBg/40 flex items-center justify-between text-xs font-bold text-deepNavy transition">
          <span class="flex items-center space-x-2"><span>📁</span><span>${f.name}</span></span>
          <i data-lucide="chevron-right" class="w-3.5 h-3.5 text-slate-400"></i>
        </button>
      `;
    });

    overlay.innerHTML = `
      <div class="bg-white rounded-3xl p-5 max-w-sm w-full shadow-2xl border border-softBorder space-y-4 animate-scale-up" onclick="event.stopPropagation()">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 class="text-sm font-bold text-deepNavy flex items-center space-x-1.5">
              <span>⭐</span>
              <span>${currentLang === 'ja' ? 'マイリストの保存先フォルダ' : 'Choose Folder'}</span>
            </h3>
            <p class="text-[11px] text-slate-500 mt-0.5">${currentLang === 'ja' ? `「${card.word}」の保存先を選択してください` : `Save "${card.word}" into:`}</p>
          </div>
          <button class="btn-close-modal p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>
        </div>

        <div class="space-y-2 max-h-60 overflow-y-auto pr-1">
          ${folderOptionsButtons}
        </div>

        <div class="pt-2 border-t border-slate-100">
          <button class="btn-cancel-modal w-full py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition">
            ${currentLang === 'ja' ? 'キャンセル' : 'Cancel'}
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    if (window.lucide) lucide.createIcons({ root: overlay });

    const closeModal = () => {
      overlay.classList.add('opacity-0');
      setTimeout(() => {
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      }, 150);
    };

    overlay.querySelector('.btn-close-modal').addEventListener('click', closeModal);
    overlay.querySelector('.btn-cancel-modal').addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });

    overlay.querySelectorAll('[data-folder-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const destFolderId = btn.getAttribute('data-folder-id') || null;
        const wasInMylist = mylistSet.has(card.id);
        mylistSet.add(card.id);
        if (destFolderId) {
          mylistCardFolderMap[card.id] = destFolderId;
        } else {
          delete mylistCardFolderMap[card.id];
        }
        saveMylistForCurrentStudent();
        if (!wasInMylist && window.UserProgress && typeof window.UserProgress.updateMylistItemMeta === 'function') {
          window.UserProgress.updateMylistItemMeta(card.word || card.id, { addedAt: new Date().toISOString() });
        }

        const folderObj = mylistFolders.find(f => f.id === destFolderId);
        const folderName = folderObj ? folderObj.name : (currentLang === 'ja' ? '未分類' : 'Unfiled');

        closeModal();
        if (onComplete) onComplete(true);
      });
    });
  }

  function updateMylistBadge() {
    const count = getMylistCards().length;
    const badge = document.getElementById('mylistCountBadge');
    if (badge) badge.textContent = count;
    const drawerBadge = document.getElementById('drawerMylistBadge');
    if (drawerBadge) drawerBadge.textContent = count;
  }

  // --- Sliding Menu Drawer Controls (2枚目画像スタイル) ---
  function openMenuDrawer() {
    const drawer = document.getElementById('portalDrawer');
    const overlay = document.getElementById('portalDrawerOverlay');
    if (!drawer || !overlay) return;

    if (window.lucide) {
      lucide.createIcons({ root: drawer });
    }

    overlay.classList.remove('hidden');
    // trigger reflow for smooth animation
    void overlay.offsetWidth;
    overlay.classList.remove('opacity-0');
    drawer.classList.remove('-translate-x-full');
  }

  function closeMenuDrawer() {
    const drawer = document.getElementById('portalDrawer');
    const overlay = document.getElementById('portalDrawerOverlay');
    if (!drawer || !overlay) return;

    overlay.classList.add('opacity-0');
    drawer.classList.add('-translate-x-full');
    setTimeout(() => {
      overlay.classList.add('hidden');
    }, 300);
  }

  let expandedOverviewFolderIds = new Set(); // tracks which folders are open in Level 1 overview

  function createFolderElement(fc) {
    const isExpanded = expandedOverviewFolderIds.has(fc.id);
    const folderCards = vocabList.filter(c => c.folder_id === fc.id);
    const bilingualFolderTitle = getBilingualFolderTitle(fc, currentLang);

    // Plan A: JLPT N5 Pastel Periwinkle Folder Card
    const folderWrapper = document.createElement('div');
    folderWrapper.className = `border-[1.5px] rounded-2xl overflow-hidden transition-all shrink-0 ${
      isExpanded
        ? 'border-deepNavy bg-lightBlueBg shadow-sm'
        : 'border-pastelBorder bg-lightBlueBg hover:border-deepNavy hover:bg-lightBlueHover'
    }`;

    // Clean 2-line folder header: Line 1 = crisp Japanese title + count; Line 2 = localized subtitle (Teacher Mode: Native · English)
    const folderSubText = (currentLang && currentLang !== 'ja' && fc.trans)
      ? formatDualSubText(fc.trans[currentLang] || fc.trans.en || '', fc.trans.en || '', currentLang)
      : (fc.desc || '');
    const headerDiv = document.createElement('div');
    headerDiv.className = 'px-3 lg:px-3.5 py-2.5 lg:py-3 cursor-pointer flex items-center justify-between gap-1.5 select-none transition';
    headerDiv.innerHTML = `
      <div class="flex items-center space-x-2 min-w-0 flex-1">
        <div class="min-w-0 flex-1 leading-tight">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-xs lg:text-[13.5px] font-extrabold text-deepNavy tracking-tight">${fc.title}</span>
            <span class="text-[10px] px-2 py-0.5 rounded-full bg-white/80 text-indigoMid font-extrabold shrink-0">${folderCards.length}語</span>
          </div>
          ${folderSubText && folderSubText !== fc.title ? `<div class="text-[10px] lg:text-[11px] text-[#6E7B91] font-semibold truncate mt-0.5">${folderSubText}</div>` : ''}
        </div>
      </div>
      <div class="flex items-center space-x-1 lg:space-x-1.5 shrink-0">
        <button class="btn-overview-play p-1 text-deepNavy hover:bg-white/80 rounded-lg transition" title="このフォルダの全単語を学習">
          <i data-lucide="play" class="w-3.5 h-3.5 lg:w-4 lg:h-4 fill-deepNavy text-deepNavy"></i>
        </button>
        <button class="btn-overview-test p-1 text-[#0E877D] hover:bg-white/80 rounded-lg transition" title="このフォルダのテストを開始">
          <i data-lucide="check-circle-2" class="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#0E877D]"></i>
        </button>
        <button class="btn-overview-toggle w-6 h-6 rounded-full bg-deepNavy text-white flex items-center justify-center shadow-2xs transition" title="${isExpanded ? '閉じる' : '開く'}">
          <i data-lucide="${isExpanded ? 'chevron-up' : 'chevron-down'}" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    `;

    // Header click toggles open/close
    headerDiv.addEventListener('click', (e) => {
      if (e.target.closest('.btn-overview-play')) {
        e.stopPropagation();
        currentFolder = fc.id;
        startStudyingEntireFolder();
        return;
      }
      if (e.target.closest('.btn-overview-test')) {
        e.stopPropagation();
        currentFolder = fc.id;
        startQuizWithScope('folder', fc.id, fc.title);
        return;
      }

      // Toggle open/collapse
      if (expandedOverviewFolderIds.has(fc.id)) {
        expandedOverviewFolderIds.delete(fc.id);
      } else {
        expandedOverviewFolderIds.clear(); expandedOverviewFolderIds.add(fc.id);
      }
      renderFolderOverview();
    });

    folderWrapper.appendChild(headerDiv);

    // Collapsible units list inside this folder (Plan A: Clean White Inner List)
    if (isExpanded) {
      const unitsContainer = document.createElement('div');
      unitsContainer.className = 'p-2 space-y-1 border-t border-softBorder bg-white max-h-[340px] sm:max-h-[400px] overflow-y-auto overscroll-contain units-scroll-container';

      const [minSec, maxSec] = fc.range;
      const secNumsToRender = [];
      if (fc.id === 'folder_1') {
        secNumsToRender.push(0);
      }
      for (let s = minSec; s <= maxSec; s++) {
        secNumsToRender.push(s);
      }

      secNumsToRender.forEach(secNum => {
        const secInfo = getCatalogSection(secNum);
        const rawSecTitle = (secInfo && secInfo.title) || `${secNum}. 単元${secNum}`;
        const bilingualTitle = getBilingualSectionTitle(secNum, rawSecTitle, currentLang);
        const secCards = vocabList.filter(c => Number(c.section_num) === Number(secNum));
        const numDisplay = secNum === 0 ? '★' : `${secNum}`;

        const isCurrentActive = (Number(currentSection) === Number(secNum) && currentFolder === fc.id);

        const secTransMap = SECTION_TRANSLATIONS[secNum];
        const secSubText = (currentLang && currentLang !== 'ja' && secTransMap)
          ? formatDualSubText(secTransMap[currentLang] || secTransMap.en || '', secTransMap.en || '', currentLang)
          : '';
        const unitItem = document.createElement('div');
        unitItem.className = `group flex items-center justify-between px-2.5 py-2 rounded-xl cursor-pointer transition text-xs ${
          isCurrentActive
            ? 'bg-lightBlueBg border border-pastelBorder text-deepNavy font-bold'
            : 'bg-transparent border border-transparent hover:border-softBorder hover:bg-[#F5F7FA] text-darkNavyText'
        }`;
        unitItem.innerHTML = `
          <div class="flex items-center space-x-2 min-w-0 flex-1 pr-2">
            <span class="w-6 h-6 rounded-lg ${isCurrentActive ? 'bg-deepNavy text-white' : 'bg-[#F5F7FA] text-indigoMid'} font-extrabold text-[11px] flex items-center justify-center shrink-0">${numDisplay}</span>
            <div class="min-w-0 flex-1 leading-tight">
              <div class="font-bold text-xs truncate">${rawSecTitle}</div>
              ${secSubText && secSubText !== rawSecTitle ? `<div class="text-[10px] text-[#6E7B91] font-medium truncate mt-0.5">${secSubText}</div>` : ''}
            </div>
          </div>
          <div class="flex items-center space-x-1 shrink-0 text-[#6E7B91]">
            <span class="text-[10px] font-bold ${isCurrentActive ? 'text-deepNavy' : 'text-[#6E7B91]'}">${secCards.length}語</span>
            <i data-lucide="chevron-right" class="w-3.5 h-3.5 text-slate-300 group-hover:text-deepNavy transition"></i>
          </div>
        `;

        unitItem.addEventListener('click', (e) => {
          e.stopPropagation();
          currentFolder = fc.id;
          startStudyingSection(secNum, rawSecTitle);
        });

        unitsContainer.appendChild(unitItem);
      });

      folderWrapper.appendChild(unitsContainer);
    }

    return folderWrapper;
  }

  let activeDirectoryFolderId = 'folder_1'; // FIX-232: Always default to N5 基本 1-10 so Basic Phrases is visible immediately

  function syncFlashcardStepUI() {
    const dirView = document.getElementById('fcDirectoryView');
    const studyStage = document.getElementById('fcStudyStage');
    const isStudy = (currentNavLevel === 'study');
    if (dirView) {
      dirView.classList.toggle('hidden', isStudy);
    }
    if (studyStage) {
      studyStage.classList.toggle('hidden', !isStudy);
      studyStage.classList.toggle('flex', isStudy);
    }
    const backLbl = document.getElementById('btnBackToUnitDirectoryLabel');
    if (backLbl) {
      const isJa = (currentLang === 'ja');
      if (isMylistStudyMode) {
        backLbl.textContent = isJa ? 'マイリストに戻る' : 'Back to My List';
      } else if (currentDeckFilter === 'jlpt') {
        backLbl.textContent = isJa ? 'JLPTに戻る' : 'Back to JLPT';
      } else {
        const backLabels = {
          ja: '一覧に戻る',
          en: 'Back to Units',
          zh_TW: '返回單元列表',
          zh_CN: '返回单元列表',
          zh_HK: '返回單元列表',
          ko: '단원 목록으로',
          fr: 'Retour aux unités',
          es: 'Volver a unidades',
          de: 'Zur Übersicht',
          id: 'Kembali ke daftar',
          vi: 'Quay lại danh sách',
          th: 'กลับไปรายการ'
        };
        backLbl.textContent = backLabels[currentLang] || backLabels.en;
      }
    }
  }

  function createStudentCustomDeckBanner(myCardsCount) {
    const isJa = currentLang === 'ja';
    const isSelected = (currentDeckFilter === 'mine');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnCustomDeckBanner';
    // FIX-234: No sparkles icon; soft sakura pink (#FFF5F8 / #F0C6D4); sharp square corners; 1-row ultra-compact on mobile
    btn.className = `w-full h-[36px] md:h-auto px-2.5 md:px-4 md:py-2.5 rounded-md border-[1.5px] transition flex items-center justify-between text-left cursor-pointer ${
      isSelected
        ? 'bg-[#FFEBF1] border-[#283655]'
        : 'bg-[#FFF5F8] border-[#F0C6D4] hover:border-[#283655] hover:bg-[#FFEBF1]'
    }`;
    const title = isJa ? 'あなた専用の単語帳' : 'My Custom Deck';
    const sub = isJa ? '授業で追加された専用カード' : 'Personal lesson vocabulary';
    const countLabel = isJa ? `${myCardsCount}語` : `${myCardsCount}`;
    btn.innerHTML = `
      <div class="min-w-0 leading-tight">
        <div class="text-[11.5px] md:text-sm font-extrabold text-[#181C24] truncate">${title}</div>
        <div class="hidden md:block text-[11px] text-[#667085] font-medium truncate mt-0.5">${sub}</div>
      </div>
      <div class="flex items-center gap-1.5 shrink-0 ml-2">
        <span class="text-[10px] md:text-xs font-extrabold px-1.5 md:px-2.5 py-0.5 rounded-[4px] bg-white text-[#8C3555] border border-[#EFC3D2]">${countLabel}</span>
        <i data-lucide="chevron-right" class="w-3.5 h-3.5 md:w-4 md:h-4 text-[#8C3555]"></i>
      </div>
    `;
    btn.addEventListener('click', () => {
      currentDeckFilter = 'mine';
      currentFolder = 'all';
      currentSection = 'all';
      currentNavLevel = 'study';
      isMylistStudyMode = false;
      isSearchStudyMode = false;
      const secName = document.getElementById('activeStudySectionName');
      const foldName = document.getElementById('activeStudyFolderName');
      if (secName) secName.textContent = title;
      if (foldName) foldName.textContent = currentStudent ? currentStudent.name : '';
      document.getElementById('folderOverviewPanel')?.classList.add('hidden');
      document.getElementById('unitListPanel')?.classList.add('hidden');
      document.getElementById('activeStudyHeader')?.classList.add('hidden');
      quizScopeDetails = { type: 'current', id: 'lesson_vocab', title: title };
      const mobLblL = document.getElementById('mobileFolderToggleLabel');
      if (mobLblL) mobLblL.textContent = title;
      syncFlashcardStepUI();
      updateActiveDeck();
      renderFolderOverview();
      checkAndShowSwipeGuide();
    });
    return btn;
  }

  function renderFolderOverview() {
    const customSlot = document.getElementById('fcCustomDeckSlot');
    const mobFallback = document.getElementById('fcMobileTitleFallback');
    const railEl = document.getElementById('fcLevelRail');
    const headerEl = document.getElementById('fcFolderPaneHeader');
    const unitsEl = document.getElementById('fcUnitsList');

    // 1. Student Custom Deck Banner (Bright light yellow, NO sparkles, auto-hidden when 0 cards)
    let hasCustomDeck = false;
    if (customSlot) {
      customSlot.innerHTML = '';
      if (currentStudent) {
        const myCardsCount = vocabList.filter(c => c.studentId === currentStudent.id).length;
        if (myCardsCount > 0) {
          hasCustomDeck = true;
          customSlot.appendChild(createStudentCustomDeckBanner(myCardsCount));
        }
      }
    }
    if (mobFallback) {
      mobFallback.classList.toggle('hidden', hasCustomDeck);
    }

    if (!railEl || !headerEl || !unitsEl) return;

    const activeFc = FOLDER_CONFIGS.find(f => f.id === activeDirectoryFolderId) || FOLDER_CONFIGS[0];
    activeDirectoryFolderId = activeFc.id;

    // 2. Left Level Rail (Style ② Clear Navy Blue #E8EFF8 / #CED8E6, NO thick dark left bar!)
    railEl.innerHTML = '';
    FOLDER_CONFIGS.forEach(fc => {
      const isSelected = (fc.id === activeFc.id);
      const rangeStr = `${fc.range[0]}–${fc.range[1]}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.folderId = fc.id;
      btn.className = `w-full py-2 md:py-3 px-1 md:px-2 text-center transition cursor-pointer border-b border-[#CED8E6] last:border-b-0 ${
        isSelected
          ? 'bg-white text-[#283655] font-extrabold'
          : 'bg-[#E8EFF8] text-[#5C6C84] hover:bg-[#DCE6F5] hover:text-[#283655] font-bold'
      }`;
      btn.innerHTML = `
        <div class="text-[10.5px] md:text-xs leading-tight">${fc.badge}</div>
        <div class="text-[9px] md:text-[10.5px] opacity-80 mt-0.5">${rangeStr}</div>
      `;
      btn.addEventListener('click', () => {
        activeDirectoryFolderId = fc.id;
        renderFolderOverview();
      });
      railEl.appendChild(btn);
    });

    // 3. Right Pane Folder Header (Title + word count + Study All / Quiz buttons)
    const folderCards = vocabList.filter(c => c.folder_id === activeFc.id);
    const folderSubText = (currentLang && currentLang !== 'ja' && activeFc.trans)
      ? formatDualSubText(activeFc.trans[currentLang] || activeFc.trans.en || '', activeFc.trans.en || '', currentLang)
      : (activeFc.desc || '');
    const isJa = (currentLang === 'ja');
    const studyAllTxt = isJa ? '全部' : 'All';
    const quizTxt = isJa ? 'テスト' : 'Quiz';

    headerEl.innerHTML = `
      <div class="min-w-0 flex-1 leading-tight">
        <div class="flex items-baseline gap-1.5 flex-wrap">
          <span class="text-[11.5px] md:text-sm font-extrabold text-[#283655] truncate">${activeFc.title}</span>
          <span class="text-[9.5px] md:text-[11px] font-bold text-[#667085] shrink-0">${folderCards.length}語</span>
        </div>
        ${folderSubText && folderSubText !== activeFc.title ? `<div class="hidden md:block text-[10.5px] text-[#667085] font-medium truncate mt-0.5">${folderSubText}</div>` : ''}
      </div>
      <div class="flex items-center gap-1 md:gap-1.5 shrink-0">
        <button type="button" id="btnDirStudyFolderAll" class="px-2 md:px-2.5 py-1 rounded-[4px] md:rounded-md bg-[#283655] hover:bg-[#1B253B] text-white text-[10px] md:text-[11px] font-bold flex items-center gap-1 cursor-pointer transition" title="${isJa ? 'このフォルダの全単語を学習' : 'Study all words in this folder'}">
          <i data-lucide="play" class="w-2.5 h-2.5 md:w-3 md:h-3 fill-white text-white"></i>
          <span>${studyAllTxt}</span>
        </button>
        <button type="button" id="btnDirQuizFolder" class="px-2 md:px-2.5 py-1 rounded-[4px] md:rounded-md bg-[#EDF7F5] hover:bg-[#D7EFEA] border border-[#A9D6CE] text-[#0E6B62] text-[10px] md:text-[11px] font-bold flex items-center gap-1 cursor-pointer transition" title="${isJa ? 'このフォルダのテストを開始' : 'Quiz this folder'}">
          <i data-lucide="check-circle-2" class="w-3 h-3 text-[#0E6B62]"></i>
          <span class="hidden md:inline">${quizTxt}</span>
        </button>
      </div>
    `;

    const btnStudyAll = document.getElementById('btnDirStudyFolderAll');
    if (btnStudyAll) {
      btnStudyAll.addEventListener('click', () => {
        currentFolder = activeFc.id;
        startStudyingEntireFolder();
      });
    }
    const btnQuizFolder = document.getElementById('btnDirQuizFolder');
    if (btnQuizFolder) {
      btnQuizFolder.addEventListener('click', () => {
        currentFolder = activeFc.id;
        startQuizWithScope('folder', activeFc.id, activeFc.title);
      });
    }

    // 4. Right Pane Units List (Style ① Sharp Rows + Style ② Blue Highlight for Active Unit)
    unitsEl.innerHTML = '';
    const [minSec, maxSec] = activeFc.range;
    const secNumsToRender = [];
    if (activeFc.id === 'folder_1') secNumsToRender.push(0);
    for (let s = minSec; s <= maxSec; s++) secNumsToRender.push(s);

    secNumsToRender.forEach(secNum => {
      const secInfo = getCatalogSection(secNum);
      const rawSecTitle = (secInfo && secInfo.title) || `${secNum}. 単元${secNum}`;
      const secCards = vocabList.filter(c => Number(c.section_num) === Number(secNum));
      const numDisplay = secNum === 0 ? '★' : `${secNum}`;
      const isCurrentActive = (currentDeckFilter !== 'mine' && Number(currentSection) === Number(secNum) && currentFolder === activeFc.id);

      const secTransMap = SECTION_TRANSLATIONS[secNum];
      const secSubText = (currentLang && currentLang !== 'ja' && secTransMap)
        ? formatDualSubText(secTransMap[currentLang] || secTransMap.en || '', secTransMap.en || '', currentLang)
        : '';

      const unitBtn = document.createElement('button');
      unitBtn.type = 'button';
      unitBtn.dataset.sectionNum = String(secNum);
      unitBtn.className = `w-full group flex items-center justify-between px-2 py-1.5 md:px-3 md:py-2.5 rounded-[5px] md:rounded-md cursor-pointer transition text-left ${
        isCurrentActive
          ? 'bg-[#E6EEF8] border-[1.5px] border-[#283655] text-[#283655]'
          : 'bg-white border border-transparent hover:border-[#DCDFE4] hover:bg-[#FAFAF8] text-[#181C24]'
      }`;
      unitBtn.innerHTML = `
        <div class="flex items-center gap-2 md:gap-3 min-w-0 flex-1 pr-1.5">
          <span class="w-6 h-6 md:w-8 md:h-8 rounded-[4px] font-extrabold text-[10.5px] md:text-xs flex items-center justify-center shrink-0 transition ${
            isCurrentActive
              ? 'bg-[#283655] text-white'
              : 'bg-[#E6EEF8] text-[#283655] group-hover:bg-[#283655] group-hover:text-white'
          }">${numDisplay}</span>
          <div class="min-w-0 flex-1 leading-tight md:leading-snug">
            <div class="text-[11.5px] md:text-[13.5px] font-extrabold truncate">${rawSecTitle}</div>
            ${secSubText && secSubText !== rawSecTitle ? `<div class="text-[9.5px] md:text-[11px] text-[#667085] font-medium truncate md:mt-0.5">${secSubText}</div>` : ''}
          </div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <span class="text-[10px] md:text-xs font-bold ${isCurrentActive ? 'text-[#283655]' : 'text-[#667085]'}">${secCards.length}語</span>
          <i data-lucide="chevron-right" class="w-3.5 h-3.5 ${isCurrentActive ? 'text-[#283655]' : 'text-[#9BA7B8] group-hover:text-[#283655]'} transition"></i>
        </div>
      `;
      unitBtn.addEventListener('click', () => {
        currentFolder = activeFc.id;
        activeDirectoryFolderId = activeFc.id;
        startStudyingSection(secNum, rawSecTitle);
      });
      unitsEl.appendChild(unitBtn);
    });

    const dirRoot = document.getElementById('fcDirectoryView');
    if (window.lucide && dirRoot) lucide.createIcons({ root: dirRoot });
  }

  function openFolderUnits(folderId) {
    currentFolder = folderId;
    currentNavLevel = 'units';

    const fc = FOLDER_CONFIGS.find(f => f.id === folderId);
    const bilingualFolderTitle = getBilingualFolderTitle(fc, currentLang);
    document.getElementById('currentFolderTitle').textContent = fc ? bilingualFolderTitle : '単元一覧';

    const container = document.getElementById('unitButtonsContainer');
    container.innerHTML = '';

    const [minSec, maxSec] = fc.range;

    const secNumsToRender = [];
    if (folderId === 'folder_1') {
      secNumsToRender.push(0);
    }
    for (let s = minSec; s <= maxSec; s++) {
      secNumsToRender.push(s);
    }

    secNumsToRender.forEach(secNum => {
      const secInfo = getCatalogSection(secNum);
      const rawSecTitle = (secInfo && secInfo.title) || `${secNum}. 単元${secNum}`;
      const bilingualTitle = getBilingualSectionTitle(secNum, rawSecTitle, currentLang);
      const secCards = vocabList.filter(c => Number(c.section_num) === Number(secNum));
      const numDisplay = secNum === 0 ? '★' : `${secNum}`;

      const secTransMap = SECTION_TRANSLATIONS[secNum];
      const secSubText = (currentLang && currentLang !== 'ja' && secTransMap)
        ? formatDualSubText(secTransMap[currentLang] || secTransMap.en || '', secTransMap.en || '', currentLang)
        : '';
      const unitBtn = document.createElement('button');
      unitBtn.className = 'w-full p-2.5 rounded-xl border border-slate-200 bg-white hover:border-rose-300 hover:bg-rose-50/50 flex items-center justify-between text-left transition text-xs font-semibold text-slate-800 shadow-2xs';
      unitBtn.innerHTML = `
        <div class="flex items-center space-x-2 min-w-0 flex-1 pr-2">
          <span class="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[11px] shrink-0">${numDisplay}</span>
          <div class="min-w-0 flex-1 leading-tight">
            <div class="font-bold text-xs truncate">${rawSecTitle}</div>
            ${secSubText && secSubText !== rawSecTitle ? `<div class="text-[10px] text-slate-500 font-medium truncate mt-0.5">${secSubText}</div>` : ''}
          </div>
        </div>
        <div class="flex items-center space-x-1 text-slate-400 shrink-0">
          <span class="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded">${secCards.length}語</span>
          <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
        </div>
      `;
      if (window.lucide) lucide.createIcons({ root: unitBtn });

      unitBtn.addEventListener('click', () => {
        startStudyingSection(secNum, rawSecTitle);
      });
      container.appendChild(unitBtn);
    });

    // Toggle panels
    document.getElementById('folderOverviewPanel').classList.add('hidden');
    document.getElementById('unitListPanel').classList.remove('hidden');
    document.getElementById('activeStudyHeader').classList.add('hidden');
    if (typeof window.__syncMobileFolderPickerUI === 'function') window.__syncMobileFolderPickerUI(false);
  }

  function startStudyingSection(sectionNum, sectionTitle) {
    currentDeckFilter = 'all';
    currentSection = sectionNum;
    currentNavLevel = 'study';
    isMylistStudyMode = false;
    isSearchStudyMode = false;

    // Update active study header with bilingual titles
    const fc = FOLDER_CONFIGS.find(f => f.id === currentFolder);
    const bilingualSec = getBilingualSectionTitle(sectionNum, sectionTitle, currentLang);
    const bilingualFold = getBilingualFolderTitle(fc, currentLang);
    document.getElementById('activeStudySectionName').textContent = bilingualSec;
    document.getElementById('activeStudyFolderName').textContent = fc ? bilingualFold : '';
    quizScopeDetails = { type: 'current', id: sectionNum, title: bilingualSec };
    const mobLblSec = document.getElementById('mobileFolderToggleLabel');
    if (mobLblSec) mobLblSec.textContent = bilingualSec;

    // Switch to Step 2: Front Flashcard Stage
    document.getElementById('folderOverviewPanel')?.classList.add('hidden');
    document.getElementById('unitListPanel')?.classList.add('hidden');
    document.getElementById('activeStudyHeader')?.classList.add('hidden');
    if (typeof syncFlashcardStepUI === 'function') syncFlashcardStepUI();

    updateActiveDeck();
    renderFolderOverview();

    // スマホ版ならスワイプ操作ガイドポップアップを表示
    checkAndShowSwipeGuide();
  }

  function startStudyingEntireFolder() {
    currentDeckFilter = 'all';
    currentSection = 'all';
    currentNavLevel = 'study';
    isMylistStudyMode = false;
    isSearchStudyMode = false;

    const fc = FOLDER_CONFIGS.find(f => f.id === currentFolder);
    if (fc) activeDirectoryFolderId = fc.id;
    const isJa = currentLang === 'ja';
    const entireFoldTitle = fc
      ? `${getBilingualFolderTitle(fc, currentLang)} (${isJa ? '全単元' : 'All Units'})`
      : (isJa ? 'フォルダ全体' : 'All Units');
    document.getElementById('activeStudySectionName').textContent = entireFoldTitle;
    document.getElementById('activeStudyFolderName').textContent = isJa ? '全単語' : 'All Words';
    quizScopeDetails = { type: 'current', id: currentFolder, title: entireFoldTitle };
    const mobLblFld = document.getElementById('mobileFolderToggleLabel');
    if (mobLblFld) mobLblFld.textContent = entireFoldTitle;

    document.getElementById('folderOverviewPanel')?.classList.add('hidden');
    document.getElementById('unitListPanel')?.classList.add('hidden');
    document.getElementById('activeStudyHeader')?.classList.add('hidden');
    if (typeof syncFlashcardStepUI === 'function') syncFlashcardStepUI();

    updateActiveDeck();
    renderFolderOverview();

    // スマホ版ならスワイプ操作ガイドポップアップを表示
    checkAndShowSwipeGuide();
  }

  function backToFolderOverview() {
    if (typeof stopJapaneseSpeech === 'function') stopJapaneseSpeech();
    currentNavLevel = 'folders';
    if (isMylistStudyMode) {
      isMylistStudyMode = false;
      isSearchStudyMode = false;
      document.getElementById('activeStudyHeader')?.classList.add('hidden');
      syncFlashcardStepUI();
      switchView('mylist');
      return;
    }
    if (currentDeckFilter === 'jlpt') {
      currentDeckFilter = 'all';
      isSearchStudyMode = false;
      document.getElementById('activeStudyHeader')?.classList.add('hidden');
      syncFlashcardStepUI();
      switchView('jlpt');
      return;
    }
    isSearchStudyMode = false;
    document.getElementById('unitListPanel')?.classList.add('hidden');
    document.getElementById('activeStudyHeader')?.classList.add('hidden');
    syncFlashcardStepUI();
    renderFolderOverview();
    if (typeof updateResumeLastDeckButton === 'function') updateResumeLastDeckButton();
  }

  function makeSafeRubyWord(word, reading) {
    if (!word) return '';
    const hasKanji = /[\u4e00-\u9faf\u3400-\u4dbf]/.test(word);
    if (!hasKanji || !reading || reading === word) {
      return word;
    }
    return `<ruby>${word}<rt>${reading}</rt></ruby>`;
  }

  function getNaturalDefaultDialogue(word, reading) {
    const rw = makeSafeRubyWord(word, reading);
    return {
      ja: `A: 「${rw}」はどういう<ruby>意味<rt>いみ</rt></ruby>ですか？<br/>B: <ruby>日常<rt>にちじょう</rt></ruby><ruby>会話<rt>かいわ</rt></ruby>でもよく<ruby>使<rt>つか</rt></ruby>われる<ruby>表現<rt>ひょうげん</rt></ruby>ですよ。`,
      en: `A: What does "${word}" mean?<br/>B: It is a common expression used in daily conversation.`,
      zh_TW: `A: 「${word}」是什麼意思呢？<br/>B: 這是日常生活中非常常用的表達方式喔。`,
      zh_CN: `A: 「${word}」是什么意思呢？<br/>B: 这是日常生活中非常常用的表达方式哦。`,
      ko: `A: "${word}"은(는) 무슨 뜻인가요?<br/>B: 일상 대화에서도 자주 쓰이는 표현이에요.`,
      zh_HK: `A: 「${word}」係咩意思呢？<br/>B: 呢個係日常生活好常用嘅表達嚟㗎。`,
      fr: `A: Que signifie « ${word} » ?<br/>B: C'est une expression couramment utilisée dans la conversation quotidienne.`
    };
  }

  // --- Flashcard Deck Progress Persistence (Per-Student Isolated + Resume Last Deck Button FIX-277) ---
  function getDeckProgressStorageKey() {
    const sid = (currentStudent && currentStudent.id)
      ? String(currentStudent.id)
      : (localStorage.getItem('haku_current_student_id') || 'guest');
    return `haku_deck_progress_map_${sid}`;
  }

  function getDeckProgressKey() {
    if (isSearchStudyMode && !isMylistStudyMode) return null;
    if (isMylistStudyMode) return 'progress_mylist_study';
    if (currentDeckFilter === 'mine') return 'progress_custom_mine';
    if (currentDeckFilter === 'jlpt') return `progress_jlpt_${currentJlptDeckLevel || 'N5'}`;
    if (currentSection !== 'all') return `progress_section_${currentSection}`;
    if (currentFolder !== 'all') return `progress_folder_${currentFolder}`;
    return 'progress_all_curriculum';
  }

  function buildCurrentDeckResumeMeta() {
    if (isSearchStudyMode && !isMylistStudyMode) return null;
    if (isMylistStudyMode) {
      return { kind: 'mylist', shortBadge: '★', labelJa: 'マイリスト', labelEn: 'My List' };
    }
    if (currentDeckFilter === 'mine') {
      return { kind: 'mine', shortBadge: '専用', labelJa: '専用単語帳', labelEn: 'Custom' };
    }
    if (currentDeckFilter === 'jlpt') {
      const lvl = currentJlptDeckLevel || 'N5';
      return { kind: 'jlpt', jlptLevel: lvl, shortBadge: lvl, labelJa: `JLPT ${lvl}`, labelEn: `JLPT ${lvl}` };
    }
    if (currentSection !== 'all') {
      const secNum = Number(currentSection);
      const secInfo = getCatalogSection(secNum);
      const rawTitle = (secInfo && secInfo.title) || `単元${secNum}`;
      const fcMatch = FOLDER_CONFIGS.find(f => f.id === currentFolder)
        || FOLDER_CONFIGS.find(f => (secNum === 0 && f.includeZero) || (secNum >= f.range[0] && secNum <= f.range[1]));
      return {
        kind: 'section',
        folderId: fcMatch ? fcMatch.id : (currentFolder !== 'all' ? currentFolder : 'folder_1'),
        sectionNum: secNum,
        shortBadge: secNum === 0 ? '★' : `L${secNum}`,
        labelJa: rawTitle,
        labelEn: getBilingualSectionTitle(secNum, rawTitle, 'en')
      };
    }
    if (currentFolder !== 'all') {
      const fc = FOLDER_CONFIGS.find(f => f.id === currentFolder);
      const shortMap = { folder_1: 'N5①', folder_2: 'N5②', folder_3: 'N4①', folder_4: 'N4②' };
      return {
        kind: 'folder',
        folderId: currentFolder,
        shortBadge: shortMap[currentFolder] || 'ALL',
        labelJa: fc ? fc.title : 'フォルダ',
        labelEn: fc ? getBilingualFolderTitle(fc, 'en') : 'Folder'
      };
    }
    return { kind: 'all', shortBadge: 'ALL', labelJa: '全単元', labelEn: 'All' };
  }

  function saveCurrentDeckProgress() {
    if (currentNavLevel !== 'study') return;
    const key = getDeckProgressKey();
    if (!key || !activeDeck || activeDeck.length === 0) return;
    try {
      const storageKey = getDeckProgressStorageKey();
      const raw = localStorage.getItem(storageKey);
      const map = raw ? JSON.parse(raw) : {};
      const card = activeDeck[currentIndex];
      const entry = {
        index: currentIndex,
        cardId: card ? card.id : null,
        total: activeDeck.length,
        timestamp: Date.now()
      };
      map[key] = entry;
      const meta = buildCurrentDeckResumeMeta();
      if (meta) {
        map.__lastDeck = {
          ...meta,
          key,
          index: currentIndex,
          cardId: card ? card.id : null,
          total: activeDeck.length,
          timestamp: entry.timestamp
        };
      }
      safeLocalStorageSet(storageKey, JSON.stringify(map));
      if (typeof updateResumeLastDeckButton === 'function') updateResumeLastDeckButton();
    } catch (e) {}
  }

  function getSavedDeckProgress(key) {
    if (!key) return null;
    try {
      const raw = localStorage.getItem(getDeckProgressStorageKey());
      if (!raw) return null;
      const map = JSON.parse(raw);
      return map[key] || null;
    } catch (e) {
      return null;
    }
  }

  function getLastDeckResumeInfo() {
    try {
      const raw = localStorage.getItem(getDeckProgressStorageKey());
      if (!raw) return null;
      const map = JSON.parse(raw);
      const last = map && map.__lastDeck;
      if (!last || typeof last !== 'object' || !last.kind) return null;
      const total = Math.max(0, Number(last.total || 0));
      if (total <= 0) return null;
      const idx = Math.min(Math.max(0, Number(last.index || 0)), total - 1);
      return { ...last, index: idx, total };
    } catch (e) {
      return null;
    }
  }

  function updateResumeLastDeckButton() {
    const pcBtn = document.getElementById('btnResumeLastDeck');
    const pcChip = document.getElementById('btnResumeLastDeckChip');
    const mobBtn = document.getElementById('btnResumeLastDeckMobile');
    const mobChip = document.getElementById('btnResumeLastDeckMobileChip');
    const last = getLastDeckResumeInfo();
    const isJa = (currentLang === 'ja');

    if (!last) {
      if (pcBtn) { pcBtn.classList.add('hidden'); pcBtn.classList.remove('flex'); }
      if (mobBtn) { mobBtn.classList.add('hidden'); mobBtn.classList.remove('flex'); }
      return;
    }

    const posNum = last.index + 1;
    const pcChipTxt = last.shortBadge ? `${last.shortBadge} · ${posNum}/${last.total}` : `${posNum}/${last.total}`;
    const mobChipTxt = `${posNum}/${last.total}`;
    const tipTitle = (isJa ? (last.labelJa || last.shortBadge || '') : (last.labelEn || last.labelJa || last.shortBadge || ''));
    const fullTitle = isJa ? `前回の続きから再開（${tipTitle} ${posNum}/${last.total}）` : `Resume (${tipTitle} ${posNum}/${last.total})`;

    if (pcBtn) {
      pcBtn.classList.remove('hidden');
      pcBtn.classList.add('flex');
      pcBtn.title = fullTitle;
    }
    if (pcChip) pcChip.textContent = pcChipTxt;
    if (mobBtn) {
      mobBtn.classList.remove('hidden');
      mobBtn.classList.add('flex');
      mobBtn.title = fullTitle;
    }
    if (mobChip) mobChip.textContent = mobChipTxt;
  }

  function resumeLastStudiedDeck() {
    const last = getLastDeckResumeInfo();
    if (!last) {
      showToast(currentLang === 'ja' ? 'まだ学習履歴がありません' : 'No previous session yet');
      return;
    }
    if (last.kind === 'section' && last.sectionNum !== undefined && last.sectionNum !== null) {
      const secNum = Number(last.sectionNum);
      const fc = FOLDER_CONFIGS.find(f => f.id === last.folderId)
        || FOLDER_CONFIGS.find(f => (secNum === 0 && f.includeZero) || (secNum >= f.range[0] && secNum <= f.range[1]))
        || FOLDER_CONFIGS[0];
      currentFolder = fc ? fc.id : 'folder_1';
      activeDirectoryFolderId = currentFolder;
      const secInfo = getCatalogSection(secNum);
      const rawTitle = (secInfo && secInfo.title) || last.labelJa || `${secNum}. 単元${secNum}`;
      startStudyingSection(secNum, rawTitle);
      applyDeckIndexPersistence(false, last.cardId || null, last.index);
      return;
    }
    if (last.kind === 'folder' && last.folderId) {
      currentFolder = last.folderId;
      activeDirectoryFolderId = last.folderId;
      startStudyingEntireFolder();
      applyDeckIndexPersistence(false, last.cardId || null, last.index);
      return;
    }
    if (last.kind === 'jlpt') {
      if (typeof selectJlptLevelForCards === 'function') {
        selectJlptLevelForCards(last.jlptLevel || 'N5');
        applyDeckIndexPersistence(false, last.cardId || null, last.index);
      }
      return;
    }
    if (last.kind === 'mine') {
      currentDeckFilter = 'mine';
      currentFolder = 'all';
      currentSection = 'all';
      currentNavLevel = 'study';
      isMylistStudyMode = false;
      isSearchStudyMode = false;
      syncFlashcardStepUI();
      updateActiveDeck(false, last.cardId || null, last.index);
      return;
    }
    if (last.kind === 'mylist') {
      const cards = getMylistCards();
      if (cards && cards.length > 0) {
        activeDeck = cards;
        currentNavLevel = 'study';
        isMylistStudyMode = true;
        isSearchStudyMode = true;
        switchView('flashcards');
        syncFlashcardStepUI();
        applyDeckIndexPersistence(false, last.cardId || null, last.index);
        return;
      }
    }
    currentDeckFilter = 'all';
    currentFolder = 'all';
    currentSection = 'all';
    currentNavLevel = 'study';
    isMylistStudyMode = false;
    isSearchStudyMode = false;
    syncFlashcardStepUI();
    updateActiveDeck(false, last.cardId || null, last.index);
  }

  function updateActiveDeck(preserveTarget = false, targetCardId = null, targetIndex = null) {
    const lrBan = document.getElementById('fc-lesson-review-banner');
    if (lrBan) lrBan.remove();
    if (currentDeckFilter === 'jlpt') {
      const lvl = currentJlptDeckLevel || 'N5';
      const jlptVocabDb = window.JLPT_VOCAB || (typeof JLPT_VOCAB !== 'undefined' ? (window.JLPT_VOCAB = JLPT_VOCAB) : null);
      const jlptList = (jlptVocabDb && jlptVocabDb[lvl]) || [];
      const dictMap = window.DICT_EXAMPLES_MAP || {};
      const _lg = currentLang || 'en';
      const _lvKey = `${String(lvl).toLowerCase()}_${_lg}`;
      const _jlptPack = (_lg !== 'en' && _lg !== 'ja') ? jlptTabPackCache[_lvKey] : null;
      if (_lg !== 'en' && _lg !== 'ja' && !_jlptPack) loadJlptTabLangPack(lvl, _lg);
      activeDeck = jlptList.map((entry, idx) => {
        const dictEx = dictMap[entry.word] || (entry.reading && dictMap[entry.reading]);
        const ex = (entry.examples && entry.examples[0]) ? entry.examples[0] : (dictEx || null);
        const fallbackDlg = getNaturalDefaultDialogue(entry.word, entry.reading || entry.k);
        const meaningText = (entry.meanings || []).join(', ') || '—';
        const _hit = _jlptPack && _jlptPack[entry.word];
        const _mObj = { en: meaningText, ja: entry.word };
        if (_hit && _hit.m && _lg !== 'en' && _lg !== 'ja') _mObj[_lg] = _hit.m;
        const _exObj = {
          ja: ex ? ex.ja : fallbackDlg.ja,
          en: ex ? (ex.en || '') : fallbackDlg.en
        };
        if (_hit && _hit.e && _lg !== 'en' && _lg !== 'ja') _exObj[_lg] = _hit.e;
        return {
          id: `jlpt_${entry.level || lvl}_${idx}_${entry.word}`,
          word: entry.word,
          reading: entry.reading || entry.k || entry.word,
          category: `JLPT ${entry.level || lvl}`,
          section_title: `JLPT ${entry.level || lvl} 単語`,
          folder_id: `jlpt_${lvl}`,
          meaning: _mObj,
          example: _exObj,
          related: `【JLPT】${entry.level || lvl} / 【行】${entry.row || '—'}`,
          isJlpt: true
        };
      });
      applyDeckIndexPersistence(preserveTarget, targetCardId, targetIndex);
      return;
    }

    let pool = vocabList.filter(card => {
      // Shared vs Student dedicated
      if (currentDeckFilter === 'mine') {
        if (!currentStudent) return false;
        return card.studentId === currentStudent.id;
      } else {
        return !card.studentId || card.studentId === 'all';
      }
    });

    // Filter by Folder
    if (currentFolder !== 'all') {
      pool = pool.filter(card => card.folder_id === currentFolder);
    }

    // Filter by Section
    if (currentSection !== 'all') {
      pool = pool.filter(card => Number(card.section_num) === Number(currentSection));
    }

    activeDeck = pool;
    applyDeckIndexPersistence(preserveTarget, targetCardId, targetIndex);
  }

  function applyDeckIndexPersistence(preserveTarget = false, targetCardId = null, targetIndex = null) {
    if (!activeDeck || activeDeck.length === 0) {
      currentIndex = 0;
      isCardFlipped = false;
      renderCurrentCard();
      return;
    }

    let desiredIndex = 0;
    const progressKey = getDeckProgressKey();
    const saved = getSavedDeckProgress(progressKey);

    if (targetCardId) {
      const foundIdx = activeDeck.findIndex(c => c.id === targetCardId);
      if (foundIdx !== -1) {
        desiredIndex = foundIdx;
      } else if (targetIndex !== null && targetIndex >= 0 && targetIndex < activeDeck.length) {
        desiredIndex = targetIndex;
      }
    } else if (preserveTarget) {
      if (typeof currentIndex === 'number' && currentIndex >= 0 && currentIndex < activeDeck.length) {
        desiredIndex = currentIndex;
      } else if (saved && typeof saved.index === 'number') {
        desiredIndex = Math.min(Math.max(0, saved.index), activeDeck.length - 1);
      }
    } else {
      if (saved) {
        if (saved.cardId) {
          const foundIdx = activeDeck.findIndex(c => c.id === saved.cardId);
          if (foundIdx !== -1) desiredIndex = foundIdx;
          else if (typeof saved.index === 'number') desiredIndex = Math.min(Math.max(0, saved.index), activeDeck.length - 1);
        } else if (typeof saved.index === 'number') {
          desiredIndex = Math.min(Math.max(0, saved.index), activeDeck.length - 1);
        }
      }
    }

    desiredIndex = Math.min(Math.max(0, desiredIndex), activeDeck.length - 1);
    currentIndex = desiredIndex;
    isCardFlipped = false;
    renderCurrentCard();
    saveCurrentDeckProgress();
  }

  // --- Kana to Hepburn Romaji Conversion Engine ---
  const KANA_ROMAJI_MULTI = {
    'きゃ': 'kya', 'きゅ': 'kyu', 'きょ': 'kyo',
    'しゃ': 'sha', 'しゅ': 'shu', 'しょ': 'sho', 'しぇ': 'she',
    'ちゃ': 'cha', 'ちゅ': 'chu', 'ちょ': 'cho', 'ちぇ': 'che',
    'にゃ': 'nya', 'にゅ': 'nyu', 'にょ': 'nyo',
    'ひゃ': 'hya', 'ひゅ': 'hyu', 'ひょ': 'hyo',
    'みゃ': 'mya', 'みゅ': 'myu', 'みょ': 'myo',
    'りゃ': 'rya', 'りゅ': 'ryu', 'りょ': 'ryo',
    'ぎゃ': 'gya', 'ぎゅ': 'gyu', 'ぎょ': 'gyo',
    'じゃ': 'ja', 'じゅ': 'ju', 'じょ': 'jo', 'じぇ': 'je',
    'ぢゃ': 'ja', 'ぢゅ': 'ju', 'ぢょ': 'jo',
    'びゃ': 'bya', 'びゅ': 'byu', 'びょ': 'byo',
    'ぴゃ': 'pya', 'ぴゅ': 'pyu', 'ぴょ': 'pyo',
    'ふぁ': 'fa', 'ふぃ': 'fi', 'ふぇ': 'fe', 'ふぉ': 'fo', 'ふゅ': 'fyu',
    'てぃ': 'ti', 'でぃ': 'di', 'とぅ': 'tu', 'どぅ': 'du',
    'うぃ': 'wi', 'うぇ': 'we', 'うぉ': 'wo',
    'ゔぁ': 'va', 'ゔぃ': 'vi', 'ゔ': 'vu', 'ゔぇ': 've', 'ゔぉ': 'vo',
    'つぁ': 'tsa', 'つぃ': 'tsi', 'つぇ': 'tse', 'つぉ': 'tso'
  };

  const KANA_ROMAJI_SINGLE = {
    'あ': 'a', 'い': 'i', 'う': 'u', 'え': 'e', 'お': 'o',
    'か': 'ka', 'き': 'ki', 'く': 'ku', 'け': 'ke', 'こ': 'ko',
    'さ': 'sa', 'し': 'shi', 'す': 'su', 'せ': 'se', 'そ': 'so',
    'た': 'ta', 'ち': 'chi', 'つ': 'tsu', 'て': 'te', 'と': 'to',
    'な': 'na', 'に': 'ni', 'ぬ': 'nu', 'ね': 'ne', 'の': 'no',
    'は': 'ha', 'ひ': 'hi', 'ふ': 'fu', 'へ': 'he', 'ほ': 'ho',
    'ま': 'ma', 'み': 'mi', 'む': 'mu', 'め': 'me', 'も': 'mo',
    'や': 'ya', 'ゆ': 'yu', 'よ': 'yo',
    'ら': 'ra', 'り': 'ri', 'る': 'ru', 'れ': 're', 'ろ': 'ro',
    'わ': 'wa', 'を': 'o', 'ん': 'n',
    'が': 'ga', 'ぎ': 'gi', 'ぐ': 'gu', 'げ': 'ge', 'ご': 'go',
    'ざ': 'za', 'じ': 'ji', 'ず': 'zu', 'ぜ': 'ze', 'ぞ': 'zo',
    'だ': 'da', 'ぢ': 'ji', 'づ': 'zu', 'で': 'de', 'ど': 'do',
    'ば': 'ba', 'び': 'bi', 'ぶ': 'bu', 'べ': 'be', 'ぼ': 'bo',
    'ぱ': 'pa', 'ぴ': 'pi', 'ぷ': 'pu', 'ぺ': 'pe', 'ぽ': 'po',
    'ぁ': 'a', 'ぃ': 'i', 'ぅ': 'u', 'ぇ': 'e', 'ぉ': 'o',
    'ゔ': 'vu'
  };

  const ROMAJI_EXACT_PHRASES = {
    'どうぞ': 'douzo',
    'はい': 'hai',
    'いいえ': 'iie',
    'こんにちは': 'konnichiwa',
    'こんばんは': 'konbanwa',
    'では': 'dewa',
    'それでは': 'soredewa',
    'おはようございます': 'ohayou gozaimasu',
    'ありがとうございます': 'arigatou gozaimasu',
    'ありがとうございました': 'arigatou gozaimashita',
    'おつかれさまです': 'otsukaresama desu',
    'おつかれさまでした': 'otsukaresama deshita',
    'お疲れ様でした': 'otsukaresama deshita',
    'ごちそうさまでした': 'gochisousama deshita',
    'よろしくおねがいします': 'yoroshiku onegaishimasu',
    'よろしくお願いします': 'yoroshiku onegaishimasu',
    'はじめまして': 'hajimemashite',
    'さようなら': 'sayounara',
    'おやすみなさい': 'oyasuminasai',
    'いってきます': 'ittekimasu',
    'いってらっしゃい': 'itterasshai',
    'おかえりなさい': 'okaerinasai',
    'ただいま': 'tadaima',
    'いただきます': 'itadakimasu',
    'すみません': 'sumimasen',
    'ごめんなさい': 'gomennasai',
    'どういたしまして': 'douitashimashite',
    'かんぱい': 'kanpai',
    '乾杯': 'kanpai',
    'ちがいます': 'chigaimasu',
    'またあした': 'mata ashita',
    'これはどうですか？': 'kore wa dou desu ka?',
    'これはどうですか': 'kore wa dou desu ka',
    'わかりますか？': 'wakarimasu ka?',
    'わかりますか': 'wakarimasu ka',
    'できますか？': 'dekimasu ka?',
    'できますか': 'dekimasu ka',
    '元気ですか？': 'genki desu ka?',
    '元気ですか': 'genki desu ka',
    '元気です': 'genki desu',
    '大丈夫ですか？': 'daijoubu desu ka?',
    '大丈夫ですか': 'daijoubu desu ka',
    '大丈夫です': 'daijoubu desu',
    'そうです': 'sou desu',
    '難しいです': 'muzukashii desu',
    '簡単です': 'kantan desu',
    '日本語でなんと言いますか？': 'nihongo de nan to iimasu ka?',
    '日本語でなんといいますか？': 'nihongo de nan to iimasu ka?',
    '日本語で答えてください': 'nihongo de kotaete kudasai',
    'にほんごでこたえてください': 'nihongo de kotaete kudasai',
    'ちょっと待ってください': 'chotto matte kudasai',
    'ちょっとまってください': 'chotto matte kudasai',
    'もう一度言ってください': 'mou ichido itte kudasai',
    'もういちどいってください': 'mou ichido itte kudasai',
    'ゆっくり言ってください': 'yukkuri itte kudasai',
    'ゆっくりいってください': 'yukkuri itte kudasai',
    'あたまがいたい': 'atama ga itai',
    'おなかがいたい': 'onaka ga itai',
    'はがいたい': 'ha ga itai',
    'ねつがある': 'netsu ga aru',
    'めまいがする': 'memai ga suru',
    'しょくよくがない': 'shokuyoku ga nai',
    'かたがこる': 'kata ga koru',
    'からだがだるい': 'karada ga darui',
    'むかえにいく': 'mukae ni iku',
    'むかえにくる': 'mukae ni kuru',
    'にんきがある': 'ninki ga aru',
    'つごうがいい': 'tsugou ga ii',
    'つごうがわるい': 'tsugou ga warui',
    'かける（かぎを）': 'kakeru (kagi o)',
    'きもちがいい': 'kimochi ga ii',
    'おせわになる': 'osewa ni naru',
    'やくにたつ': 'yaku ni tatsu',
    'やくにたちます': 'yaku ni tachimasu',
    'あじがする': 'aji ga suru',
    'においがする': 'nioi ga suru',
    'おとがする': 'oto ga suru',
    'こえがする': 'koe ga suru',
    'かんじがする': 'kanji ga suru',
    '〜によると': '~ni yoru to',
    '〜ようです': '~you desu',
    '〜みたいです': '~mitai desu',
    'ごらんになる': 'goran ni naru',
    'ごらんになります': 'goran ni narimasu',
    'めしあがる': 'meshiagaru',
    'めしあがります': 'meshiagarimasu',
    'おなくなりになる': 'onakunari ni naru',
    'おかえりになる': 'okaeri ni naru',
    'およみになる': 'oyomi ni naru',
    'おめにかかる': 'ome ni kakaru',
    '〜でございます': '~de gozaimasu',
    'きをつける': 'ki o tsukeru',
    'きをつけます': 'ki o tsukemasu',
    'きをつけて': 'ki o tsukete',
    'きをつけない': 'ki o tsukenai',
    'きをつけた': 'ki o tsuketa',
    'きをつけられる': 'ki o tsukerareru',
    'そうですね': 'sou desu ne',
    'そうですか': 'sou desu ka',
    'ほんとうですか': 'hontou desu ka',
    'いいですね': 'ii desu ne',
    'いいですよ': 'ii desu yo'
  };

  function toRomaji(rawText) {
    if (!rawText) return '';
    const text = String(rawText).trim();
    if (!text) return '';
    if (ROMAJI_EXACT_PHRASES[text]) return ROMAJI_EXACT_PHRASES[text];

    for (const sep of ['・', ' / ', '/', '／']) {
      if (text.includes(sep)) {
        return text.split(sep).map(p => toRomaji(p)).filter(Boolean).join(' / ');
      }
    }

    let clause = text;
    clause = clause.replace(/([てで])ください/g, '$1 kudasai');
    clause = clause.replace(/([いしりちきみぎびじずえめねけげてでかすん])ですか/g, '$1 desu ka');
    clause = clause.replace(/([いしりちきみぎびじずえめねけげてでかすん])です/g, '$1 desu');
    clause = clause.replace(/([いしりちきみぎびじずえめねけげてでかすん])でした/g, '$1 deshita');
    clause = clause.replace(/([^a-zA-Z\s])を/g, '$1 o ');
    clause = clause.replace(/([きぎちりしびみい])すぎる/g, '$1 sugiru');

    let hira = '';
    for (let idx = 0; idx < clause.length; idx++) {
      const code = clause.charCodeAt(idx);
      if (code >= 0x30A1 && code <= 0x30F6) {
        hira += String.fromCharCode(code - 0x60);
      } else {
        hira += clause[idx];
      }
    }

    const result = [];
    let i = 0;
    const n = hira.length;

    while (i < n) {
      const ch = hira[i];

      if (ch === ' ' || ch === '\t' || ch === '　') {
        result.push(' ');
        i++;
        continue;
      }
      if (ch === '?' || ch === '？') {
        result.push('?');
        i++;
        continue;
      }
      if (ch === '!' || ch === '！') {
        result.push('!');
        i++;
        continue;
      }
      if (ch === '~' || ch === '〜' || ch === '-' || ch === '—') {
        result.push('~');
        i++;
        continue;
      }
      if (ch === '(' || ch === '（') {
        result.push('(');
        i++;
        continue;
      }
      if (ch === ')' || ch === '）') {
        result.push(')');
        i++;
        continue;
      }

      if (ch === 'ー') {
        let prevVowel = 'a';
        for (let j = result.length - 1; j >= 0; j--) {
          const token = result[j];
          for (let k = token.length - 1; k >= 0; k--) {
            if ('aiueo'.includes(token[k])) {
              prevVowel = token[k];
              break;
            }
          }
          if (prevVowel !== 'a') break;
        }
        result.push(prevVowel);
        i++;
        continue;
      }

      if (ch === 'っ') {
        if (i + 1 < n) {
          const nextTwo = hira.slice(i + 1, i + 3);
          const nextRomaji = KANA_ROMAJI_MULTI[nextTwo] || KANA_ROMAJI_SINGLE[hira[i + 1]];
          if (nextRomaji) {
            if (nextRomaji.startsWith('ch')) {
              result.push('t');
            } else {
              result.push(nextRomaji[0]);
            }
            i++;
            continue;
          }
        }
        result.push('tsu');
        i++;
        continue;
      }

      if (ch === 'ん') {
        if (i + 1 < n) {
          const nextTwo = hira.slice(i + 1, i + 3);
          const nextRomaji = KANA_ROMAJI_MULTI[nextTwo] || KANA_ROMAJI_SINGLE[hira[i + 1]];
          if (nextRomaji && ('aiueoy'.includes(nextRomaji[0]))) {
            result.push("n'");
            i++;
            continue;
          }
        }
        result.push('n');
        i++;
        continue;
      }

      if (i + 1 < n) {
        const two = hira.slice(i, i + 2);
        if (KANA_ROMAJI_MULTI[two]) {
          result.push(KANA_ROMAJI_MULTI[two]);
          i += 2;
          continue;
        }
      }

      if (KANA_ROMAJI_SINGLE[ch]) {
        result.push(KANA_ROMAJI_SINGLE[ch]);
        i++;
        continue;
      }

      result.push(ch);
      i++;
    }

    return result.join('').replace(/\s+/g, ' ').trim();
  }

  function getCardRomaji(card, jpWord, readingText) {
    if (card && card.romaji) return card.romaji;
    const baseText = readingText || (card && card.reading) || jpWord || '';
    return toRomaji(baseText);
  }

  // --- 3D Card Rendering & Interaction ---
  function renderCurrentCard() {
    const cardEl = document.getElementById('flashcardElement');
    if (!cardEl) return;

    // Reset flip animation & scroll position (次のカードを開いたとき裏面のスクロールを常に最上部へリセット)
    isCardFlipped = false;
    cardEl.classList.remove('rotate-y-180');
    const cardBackEl = document.getElementById('cardBack');
    if (cardBackEl) cardBackEl.scrollTop = 0;

    if (!activeDeck || activeDeck.length === 0) {
      const progressTextEl0 = document.getElementById('cardProgressText');
      if (progressTextEl0) progressTextEl0.textContent = '0 / 0';
      const mobilePager0 = document.getElementById('mobileCardPagerText');
      if (mobilePager0) mobilePager0.textContent = '0 / 0';
      const frontCounter0 = document.getElementById('frontCardCounter');
      if (frontCounter0) frontCounter0.textContent = '';
      const backCounter0 = document.getElementById('backCardCounter');
      if (backCounter0) backCounter0.textContent = '';
      const frontTopBar0 = document.getElementById('cardFrontProgressBar');
      if (frontTopBar0) frontTopBar0.style.width = '0%';
      document.getElementById('frontWord').textContent = 'カードがありません';
      document.getElementById('frontReading').textContent = '';
      document.getElementById('frontCategoryBadge').textContent = '空';
      document.getElementById('backMeaning').textContent = 'カードを追加してください';
      return;
    }

    if (currentIndex >= activeDeck.length) currentIndex = activeDeck.length - 1;
    if (currentIndex < 0) currentIndex = 0;

    const card = activeDeck[currentIndex];
    const cardCounterLabel = `${currentIndex + 1} / ${activeDeck.length}`;
    const progressTextEl = document.getElementById('cardProgressText');
    if (progressTextEl) progressTextEl.textContent = cardCounterLabel;
    const mobilePagerEl = document.getElementById('mobileCardPagerText');
    if (mobilePagerEl) mobilePagerEl.textContent = cardCounterLabel;
    const frontCounterEl = document.getElementById('frontCardCounter');
    if (frontCounterEl) frontCounterEl.textContent = cardCounterLabel;
    const backCounterEl = document.getElementById('backCardCounter');
    if (backCounterEl) backCounterEl.textContent = cardCounterLabel;
    const cardProgressBar = document.getElementById('cardProgressBar');
    if (cardProgressBar && activeDeck.length > 0) {
      const pct = Math.round(((currentIndex + 1) / activeDeck.length) * 100);
      cardProgressBar.style.width = `${pct}%`;
    }
    const frontTopBar = document.getElementById('cardFrontProgressBar');
    if (frontTopBar && activeDeck.length > 0) {
      const exactPct = (((currentIndex + 1) / activeDeck.length) * 100).toFixed(2);
      frontTopBar.style.width = `${exactPct}%`;
    }
    saveCurrentDeckProgress();

    // 🛡️ カード表裏整合ガード: もし word が外国語で meaning に日本語がある場合は自動スワップ
    let jpWord = card.word;
    let readingText = card.reading || '';
    let meaningObj = card.meaning || {};
    let exampleObj = card.example || {};

    const hasJpInWord = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(card.word);
    if (!hasJpInWord && typeof card.meaning === 'object') {
      const candidateJp = card.meaning.ja || Object.values(card.meaning).find(v => typeof v === 'string' && /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(v));
      if (candidateJp) {
        jpWord = candidateJp;
        meaningObj = { ...card.meaning, [currentLang]: card.word };
        if (!readingText || readingText === card.word || /[\uAC00-\uD7AF]/.test(readingText)) {
          readingText = '';
        }
      }
    }

    const romajiText = getCardRomaji(card, jpWord, readingText);

    // Check Star / Mylist state (Sync both Front & Back card star buttons)
    const isStarred = mylistSet.has(card.id);
    const btnStar = document.getElementById('btnStarCurrent');
    if (btnStar) {
      btnStar.innerHTML = isStarred
        ? `<i data-lucide="star" class="w-5 h-5 fill-amber-400 text-amber-400"></i>`
        : `<i data-lucide="star" class="w-5 h-5 text-slate-400"></i>`;
      if (window.lucide) lucide.createIcons({ root: btnStar });
    }
    const btnStarBack = document.getElementById('btnStarBack');
    if (btnStarBack) {
      btnStarBack.innerHTML = isStarred
        ? `<i data-lucide="star" class="w-4 h-4 fill-amber-400 text-amber-400"></i>`
        : `<i data-lucide="star" class="w-4 h-4 text-slate-400"></i>`;
      if (window.lucide) lucide.createIcons({ root: btnStarBack });
    }

    // 11言語パック（es/de/id/vi/th）がキャッシュ済みなら最新訳を確実に反映
    const cachedPackEntry = (fcLangPackCache[currentLang] && card.id) ? fcLangPackCache[currentLang][card.id] : null;
    if (cachedPackEntry) {
      if (cachedPackEntry.m && (!meaningObj[currentLang] || meaningObj[currentLang] === meaningObj.en)) {
        meaningObj = { ...meaningObj, [currentLang]: cachedPackEntry.m };
      }
      if (cachedPackEntry.e && (!exampleObj[currentLang] || exampleObj[currentLang] === exampleObj.en)) {
        exampleObj = { ...exampleObj, [currentLang]: cachedPackEntry.e };
      }
    }

    // Multi-language translation lookup (全11言語＆先生モードは必ず「選択言語＋英語」)
    const targetMeaning = getBilingualMeaning(meaningObj, currentLang, jpWord);
    const targetExTrans = getBilingualExampleTrans(exampleObj, currentLang);

    // Reverse Mode handling: 日本語 ⇄ 母国語
    const backMeaningLabel = document.getElementById('backMeaningLabel');
    const btnSpeakFrontEl = document.getElementById('btnSpeakFront');
    if (!isReverseMode) {
      // Normal: Front is Japanese, Back is Native & English Meaning
      if (btnSpeakFrontEl) btnSpeakFrontEl.classList.remove('hidden');
      if (backMeaningLabel) backMeaningLabel.textContent = (currentLang === 'ja') ? '意味・翻訳' : 'Meaning / Translation';
      document.getElementById('frontWord').textContent = jpWord;
      document.getElementById('frontWord').className = 'text-3xl sm:text-4xl font-extrabold text-darkNavyText tracking-tight leading-snug';
      const hasKanji = /[\u4e00-\u9faf]/.test(jpWord);
      const showReading = hasKanji || (readingText && readingText !== jpWord);
      document.getElementById('frontReading').textContent = showReading ? readingText : '';
      document.getElementById('frontReading').className = 'text-base sm:text-lg font-bold text-coralPink tracking-wider mb-1 font-jp min-h-[1.5rem]';
      document.getElementById('frontReading').classList.remove('hidden');
      document.getElementById('backMeaning').textContent = targetMeaning;
    } else {
      // Reverse: Front is Native & English Meaning (NO audio button on non-Japanese front), Back is Japanese
      if (btnSpeakFrontEl) btnSpeakFrontEl.classList.add('hidden');
      if (backMeaningLabel) backMeaningLabel.textContent = (currentLang === 'ja') ? '読み方' : '読み方 (Reading)';
      const targetLang = currentLang;
      const packEntry = (fcLangPackCache[targetLang] && card.id) ? fcLangPackCache[targetLang][card.id] : null;
      let nativeMeaning = (packEntry && packEntry.m) || (meaningObj ? (meaningObj[targetLang] || '') : '');
      let enMeaning = meaningObj ? (meaningObj.en || '') : '';

      if (Array.isArray(card.meanings)) {
        enMeaning = card.meanings.join(', ');
      }

      // Safeguard: Ensure enMeaning is not corrupted Japanese-only, while preserving English notes with parenthetical Japanese
      if (isCorruptedJapaneseInEnglishField(enMeaning)) {
        enMeaning = '';
      }
      if (!enMeaning) {
        enMeaning = getFallbackEnglishMeaning(jpWord);
      }

      // If nativeMeaning is missing or identical to English, search fallback dictionary
      if ((!nativeMeaning || nativeMeaning === enMeaning) && targetLang !== 'en' && targetLang !== 'ja') {
        const fallback = getFallbackMeaningForWord(jpWord, targetLang);
        if (fallback) nativeMeaning = fallback;
      }

      // 🛡️ 先生モード＆非英語生徒: 常に「上 (英語) ＋ 下メイン (生徒の母国語)」に完全統一 (FIX-143)
      // ※中国語等で日本語と同じ漢字（例: 睡眠不足・扁平足・投資）になっても読み方は異なるため、上下を逆転させず常に母国語メイン＋上段(英語)で統一表示する
      const isUntranslatedJpKana = nativeMeaning && nativeMeaning === jpWord && /[\u3040-\u309F\u30A0-\u30FF]/.test(nativeMeaning);

      if (targetLang === 'ja' || targetLang === 'en' || !nativeMeaning || nativeMeaning === enMeaning || isUntranslatedJpKana) {
        const primaryText = enMeaning || nativeMeaning || jpWord;
        document.getElementById('frontWord').textContent = primaryText;
        document.getElementById('frontWord').className = 'text-2xl sm:text-3xl font-extrabold text-darkNavyText tracking-tight leading-snug';
        document.getElementById('frontReading').textContent = '';
        document.getElementById('frontReading').classList.add('hidden');
      } else {
        // Non-English student (zh_TW, zh_HK, zh_CN, ko, fr, etc.):
        // Always show English in top parentheses and Native language prominently as the main word!
        let displayNative = nativeMeaning;
        if (enMeaning) {
          const suffix = `(${enMeaning})`;
          if (displayNative.endsWith(suffix)) {
            const stripped = displayNative.slice(0, -suffix.length).trim();
            if (stripped) displayNative = stripped;
          }
        }
        document.getElementById('frontWord').textContent = displayNative;
        document.getElementById('frontWord').className = 'text-2xl sm:text-3xl font-extrabold text-darkNavyText tracking-tight leading-snug';
        if (enMeaning && !displayNative.includes(`(${enMeaning})`)) {
          document.getElementById('frontReading').textContent = `(${enMeaning})`;
          document.getElementById('frontReading').className = 'text-sm sm:text-base font-bold text-slate-500 mb-1.5 tracking-normal';
          document.getElementById('frontReading').classList.remove('hidden');
        } else {
          document.getElementById('frontReading').textContent = '';
          document.getElementById('frontReading').classList.add('hidden');
        }
      }

      const displayKana = readingText || jpWord;
      document.getElementById('backMeaning').textContent = `${displayKana}${romajiText ? ` （${romajiText}）` : ''}`;
    }

    let currentCardCategory = card.category || '一般';
    if (currentCardCategory === '授業で習った言葉' && !mylistSet.has(card.id) && !mylistSet.has(card.word)) {
      currentCardCategory = card.isDict ? '辞書' : '一般';
    }
    document.getElementById('frontCategoryBadge').textContent = currentCardCategory;
    document.getElementById('backCategoryBadge').textContent = currentCardCategory;
    document.getElementById('backWordHeader').textContent = jpWord;
    document.getElementById('backReadingHeader').textContent = romajiText ? `（${romajiText}）` : '';

    // Example sentence & Translation (Render HTML <ruby> tags for furigana and <br> for dialogues)
    let exJa = (card.example && card.example.ja) || '';
    let exTrans = targetExTrans;

    // 🛡️ 例文表裏ガード: もし exJa が外国語で始まっていて括弧内に日本語がある場合、日本語を抽出
    if (exJa && !/^[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF<]/.test(exJa) && /[（(]([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF].+?)[）)]/.test(exJa)) {
      const match = exJa.match(/[（(]([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF].+?)[）)]/);
      if (match) {
        const foreignPart = exJa.replace(match[0], '').trim();
        exJa = match[1];
        if (!exTrans) exTrans = foreignPart;
      }
    }

    // Auto-convert Kanji(furigana) parentheses in exJa to <ruby> tags if not already ruby
    if (exJa && !exJa.includes('<ruby>') && /([\u4e00-\u9faf\u3400-\u4dbf]+)[（\(]([\u3040-\u309f]+)[）\)]/.test(exJa)) {
      exJa = exJa.replace(/([\u4e00-\u9faf\u3400-\u4dbf]+)[（\(]([\u3040-\u309f]+)[）\)]/g, '<ruby>$1<rt>$2</rt></ruby>');
    }

    if (exJa) {
      document.getElementById('backExampleJa').innerHTML = exJa;
      document.getElementById('backExampleTranslation').innerHTML = exTrans;
      document.getElementById('backExampleJa').parentElement.classList.remove('hidden');
      // ★ 例文から単語辞書ボタンチップを自動抽出して描画
      if (typeof renderExampleWordChips === 'function') {
        renderExampleWordChips(exJa);
      }
    } else {
      document.getElementById('backExampleJa').parentElement.classList.add('hidden');
      const chipsCont = document.getElementById('exampleWordChipsContainer');
      if (chipsCont) chipsCont.classList.add('hidden');
    }

    // Related Words / Verb Conjugations (関連する言葉は日本語、説明は母国語)
    const relContainer = document.getElementById('backRelatedContainer');
    let rawRelated = (card.related && card.related.trim()) || '';
    if (card.meaning) {
      for (const v of Object.values(card.meaning)) {
        if (typeof v === 'string' && (/\bvs\b|【使い分け】/i.test(v))) {
          if (!rawRelated || rawRelated === card.reading || rawRelated === '重要表現') {
            rawRelated = v;
          } else if (!rawRelated.includes(v)) {
            rawRelated = `${v}\n${rawRelated}`;
          }
          break;
        }
      }
    }
    if (rawRelated) {
      relContainer.classList.remove('hidden');

      // Dictionary of linguistic terms for all 11 languages (+ Teacher Mode dual English)
      const LINGUISTIC_TERMS = {
        '名詞': { en: 'Noun', zh_TW: '名詞', zh_CN: '名词', ko: '명사', zh_HK: '名詞', fr: 'Nom', es: 'Sustantivo', de: 'Substantiv', id: 'Kata benda', vi: 'Danh từ', th: 'คำนาม' },
        '動詞': { en: 'Verb', zh_TW: '動詞', zh_CN: '动词', ko: '동사', zh_HK: '動詞', fr: 'Verbe', es: 'Verbo', de: 'Verb', id: 'Kata kerja', vi: 'Động từ', th: 'คำกริยา' },
        'い形容詞': { en: 'I-Adjective', zh_TW: 'い形容詞', zh_CN: 'い形容词', ko: 'い형용사', zh_HK: 'い形容詞', fr: 'Adjectif en -i', es: 'Adjetivo en -i', de: 'i-Adjektiv', id: 'Kata sifat -i', vi: 'Tính từ -i', th: 'คำคุณศัพท์อิ' },
        'な形容詞': { en: 'Na-Adjective', zh_TW: 'な形容詞', zh_CN: 'な形容词', ko: 'な형용사', zh_HK: 'な形容詞', fr: 'Adjectif en -na', es: 'Adjetivo en -na', de: 'na-Adjektiv', id: 'Kata sifat -na', vi: 'Tính từ -na', th: 'คำคุณศัพท์นะ' },
        '相槌': { en: 'Interjection / Backchannel', zh_TW: '附和語 / 應答', zh_CN: '附和语 / 应答', ko: '맞장구 / 리액션', zh_HK: '附和語 / 應答', fr: 'Interjection', es: 'Interjección', de: 'Reaktion / Interjektion', id: 'Kata seru', vi: 'Từ đệm hội thoại', th: 'คำขานรับ' },
        '場所': { en: 'Place / Facility', zh_TW: '場所 / 設施', zh_CN: '场所 / 设施', ko: '장소 / 시설', zh_HK: '場所 / 設施', fr: 'Lieu / Installation', es: 'Lugar', de: 'Ort / Einrichtung', id: 'Tempat', vi: 'Địa điểm', th: 'สถานที่' },
        '代名詞': { en: 'Pronoun / Family', zh_TW: '代名詞 / 家族', zh_CN: '代名词 / 家族', ko: '대명사 / 가족', zh_HK: '代名詞 / 家族', fr: 'Pronom / Famille', es: 'Pronombre / Familia', de: 'Pronomen / Familie', id: 'Kata ganti / Keluarga', vi: 'Đại từ / Gia đình', th: 'สรรพนาม / ครอบครัว' },
        '文法': { en: 'Grammar', zh_TW: '文法', zh_CN: '语法', ko: '문법', zh_HK: '語法', fr: 'Grammaire', es: 'Gramática', de: 'Grammatik', id: 'Tata bahasa', vi: 'Ngữ pháp', th: 'ไวยากรณ์' },
        '原型（辞書形）': { en: 'Dictionary Form', zh_TW: '原形（辭書形）', zh_CN: '原形（辞书形）', ko: '기본형 (사전형)', zh_HK: '原形（辭書形）', fr: 'Forme du dictionnaire', es: 'Forma de diccionario', de: 'Wörterbuchform', id: 'Bentuk kamus', vi: 'Thể từ điển', th: 'รูปพจนานุกรม' },
        'ます形': { en: 'Masu Form', zh_TW: 'ます形', zh_CN: 'ます形', ko: 'ます형 (정중형)', zh_HK: 'ます形', fr: 'Forme en -masu', es: 'Forma -masu', de: 'Masu-Form', id: 'Bentuk Masu', vi: 'Thể Masu', th: 'รูป Masu' },
        'て形': { en: 'Te Form', zh_TW: 'て形', zh_CN: 'て形', ko: 'て형 (연결형)', zh_HK: 'て形', fr: 'Forme en -te', es: 'Forma -te', de: 'Te-Form', id: 'Bentuk Te', vi: 'Thể Te', th: 'รูป Te' },
        'ない形': { en: 'Nai Form', zh_TW: 'ない形', zh_CN: 'ない形', ko: 'ない형 (부정형)', zh_HK: 'ない形', fr: 'Forme en -nai', es: 'Forma -nai', de: 'Nai-Form', id: 'Bentuk Nai', vi: 'Thể Nai', th: 'รูป Nai' },
        'た形': { en: 'Ta Form', zh_TW: 'た形', zh_CN: 'た形', ko: 'た형 (과거형)', zh_HK: 'た形', fr: 'Forme en -ta', es: 'Forma -ta', de: 'Ta-Form', id: 'Bentuk Ta', vi: 'Thể Ta', th: 'รูป Ta' },
        'グループ・連語': { en: 'Group & Collocation', zh_TW: '分類與慣用搭配', zh_CN: '分类与惯用搭配', ko: '그룹 및 연어', zh_HK: '分類與慣用搭配', fr: 'Groupe & Collocation', es: 'Grupo y colocación', de: 'Gruppe & Kollokation', id: 'Grup & Kolokasi', vi: 'Nhóm & Cụm từ', th: 'กลุ่มคำและคำร่วม' },
        '日常会話の重要語彙': { en: 'Essential daily vocabulary', zh_TW: '日常會話重要語彙', zh_CN: '日常会话重要词汇', ko: '일상 회화 중요 어휘', zh_HK: '日常會話重要字詞', fr: 'Vocabulaire essentiel du quotidien', es: 'Vocabulario cotidiano esencial', de: 'Wichtiger Alltagswortschatz', id: 'Kosakata penting sehari-hari', vi: 'Từ vựng giao tiếp thiết yếu', th: 'คำศัพท์สำคัญในชีวิตประจำวัน' }
      };

      let formattedRelated = rawRelated;
      // Add native translation explanation if applicable and currentLang is not 'ja'
      if (currentLang !== 'ja') {
        formattedRelated = formattedRelated.split('\n').map(line => {
          let translatedSub = '';
          for (const [jpKey, transMap] of Object.entries(LINGUISTIC_TERMS)) {
            if (line.includes(`【${jpKey}】`) || line.includes(jpKey)) {
              const nat = transMap[currentLang] || transMap.en || '';
              const enV = transMap.en || '';
              translatedSub = (isTeacherModeActive() && currentLang !== 'en' && nat && enV && nat !== enV)
                ? `${nat} / ${enV}`
                : nat;
              break;
            }
          }
          if (translatedSub) {
            return `${line} <span class="text-[10px] text-slate-400 font-normal">(${translatedSub})</span>`;
          }
          return line;
        }).join('<br/>');
      } else {
        formattedRelated = formattedRelated.replace(/\n/g, '<br/>');
      }

      document.getElementById('backRelated').innerHTML = formattedRelated;
    } else {
      relContainer.classList.add('hidden');
    }

    // ★ 音声自動再生: 表面が表示された瞬間に単語を即座に自動再生（リバースモード時はネタバレ防止のため裏面で発音）
    // モバイルのタップ・クリックのユーザー操作コンテキストを即時利用してブロックを完全回避
    if (isAutoAudioEnabled && card) {
      if (autoAudioTimer) clearTimeout(autoAudioTimer);
      if (!isCardFlipped && !isReverseMode) {
        speakJapanese(card);
      }
    }
  }

  function flipCard() {
    const cardEl = document.getElementById('flashcardElement');
    if (!cardEl) return;
    isCardFlipped = !isCardFlipped;
    if (isCardFlipped) {
      const cardBackEl = document.getElementById('cardBack');
      if (cardBackEl) cardBackEl.scrollTop = 0;
      cardEl.classList.add('rotate-y-180');
      // ★ 音声自動再生: 裏面が表示された瞬間に単語と例文を連続自動再生
      if (isAutoAudioEnabled && activeDeck[currentIndex]) {
        const card = activeDeck[currentIndex];
        const exampleJa = (card.example && card.example.ja) ? card.example.ja : null;
        speakJapaneseSequence(card, exampleJa);
      }
    } else {
      cardEl.classList.remove('rotate-y-180');
      // 表面に戻ったとき（リバース時はネタバレ防止）
      if (isAutoAudioEnabled && activeDeck[currentIndex] && !isReverseMode) {
        speakJapanese(activeDeck[currentIndex]);
      }
    }
  }

  // --- Quiz & Test Mode Logic ---
  let currentQuizMode = 'quiz'; // 'quiz' (単語クイズ) or 'test' (実践テスト)
  let currentTestSubtype = 'all'; // 'all' (A+B), 'fillblank' (A: 穴埋め), 'conjugation' (B: 活用)
  let isMultilingualEnabled = (localStorage.getItem('haku_multilingual_quiz') !== 'false'); // true (ON) by default
  let isQuizAutoPlayEnabled = (localStorage.getItem('haku_quiz_autoplay_audio') !== 'false'); // true (ON) by default
  let currentQuestionMeta = null; // Stores question metadata for answer feedback
  let quizQuestionLimit = 10; // 10, 20, 30, or 99999 ('all')

  // Conjugates Japanese verbs into standard forms (Godan, Ichidan, Suru, Kuru)
  function conjugateJapaneseVerb(dictForm, reading, category) {
    if (!dictForm) return null;
    dictForm = dictForm.trim();
    dictForm = dictForm.replace(/<rt>[^<]*<\/rt>/g, '').replace(/<\/?ruby>/g, '').trim();

    if (dictForm === 'する' || dictForm.endsWith('する') || (category && category.includes('する動詞'))) {
      const base = dictForm.endsWith('する') ? dictForm.slice(0, -2) : dictForm;
      return {
        dict: base + 'する',
        masu: base + 'します',
        nai: base + 'しない',
        te: base + 'して',
        ta: base + 'した',
        pot: base + 'できる',
        group: '3グループ (サ変)'
      };
    }
    if (dictForm === '来る' || dictForm === 'くる' || (dictForm.endsWith('来る') && dictForm.length >= 3)) {
      const pre = dictForm.slice(0, -2);
      const isKana = dictForm === 'くる';
      return {
        dict: isKana ? 'くる' : (pre + '来る'),
        masu: isKana ? 'きます' : (pre + '来ます'),
        nai: isKana ? 'こない' : (pre + '来ない'),
        te: isKana ? 'きて' : (pre + '来て'),
        ta: isKana ? 'きた' : (pre + '来た'),
        pot: isKana ? 'こられる' : (pre + '来られる'),
        group: '3グループ (カ変)'
      };
    }
    if (dictForm === '行く' || dictForm === 'いく' || dictForm.endsWith('行く')) {
      const pre = dictForm === 'いく' ? '' : dictForm.slice(0, -2);
      const isKana = dictForm === 'いく';
      return {
        dict: isKana ? 'いく' : (pre + '行く'),
        masu: isKana ? 'いきます' : (pre + '行きます'),
        nai: isKana ? 'いかない' : (pre + '行かない'),
        te: isKana ? 'いって' : (pre + '行って'),
        ta: isKana ? 'いった' : (pre + '行った'),
        pot: isKana ? 'いける' : (pre + '行ける'),
        group: '1グループ (五段)'
      };
    }
    if (dictForm === 'ある' || dictForm === '有る' || dictForm === '在る') {
      const stemA = dictForm.slice(0, -1);
      return {
        dict: dictForm,
        masu: stemA + 'ります',
        nai: 'ない',
        te: stemA + 'って',
        ta: stemA + 'った',
        pot: 'あり得る',
        group: '1グループ (五段)'
      };
    }

    const ichidanExactOrSuffix = [
      '見る', '着る', '出る', '寝る', '居る', 'いる', '似る', '煮る', '得る', '経る',
      '借りる', '答える', '覚える', '教える', '起きる', '開ける', '閉める', '忘れる',
      '変える', '助ける', '食べる', '調べる', '考える', '始める', '続ける', '見せる',
      '見つける', '集める', '決める', '止める', '辞める', '入れる', '上げる', '下げる',
      '投げる', '逃げる', '負ける', '掛ける', '付ける', '受ける', '焼ける', '届ける',
      '遅れる', '別れる', '生まれる', '慣れる', '疲れる', '晴れる', '濡れる', '倒れる',
      '壊れる', '折れる', '切れる', '割れる', '汚れる', '落ちる', '降りる', '過ぎる',
      '浴びる', '伸びる', '信じる', '感じる', '閉じる', 'できる', '出来る'
    ];
    const godanExceptions = [
      '作る', '帰る', '入る', '走る', '知る', '切る', '要る', '限る', '喋る', '減る',
      '滑る', '蹴る', '焦る', '練る', '照る', '握る', '散る', '混じる', '交じる',
      '裏切る', '遮る', '茂る', '嘲る', '覆る', '蘇る', 'ちぎる', 'かじる', 'いじる', 'ひねる'
    ];
    const endsWithRu = dictForm.endsWith('る');
    const cleanReading = String(reading || '').replace(/<[^>]+>/g, '').trim();
    const secondLast = dictForm.length >= 2 ? dictForm[dictForm.length - 2] : '';
    const readingSecondLast = (cleanReading.endsWith('る') && cleanReading.length >= 2) ? cleanReading[cleanReading.length - 2] : '';
    const isIorE = /[いきしちにひみりぎじぢびぴえけせてねへめれげぜでべぺ]/.test(secondLast)
      || (secondLast && /[\u4e00-\u9fff]/.test(secondLast) && /[いきしちにひみりぎじぢびぴえけせてねへめれげぜでべぺ]/.test(readingSecondLast));
    const isGodanException = godanExceptions.some(g => dictForm === g || dictForm.endsWith(g));
    const isIchidanExplicit = ichidanExactOrSuffix.some(ic => dictForm === ic || (ic.length >= 2 && dictForm.endsWith(ic)));

    const isIchidan = endsWithRu && !isGodanException && (isIchidanExplicit || isIorE);

    if (isIchidan && endsWithRu) {
      const stem = dictForm.slice(0, -1);
      return {
        dict: dictForm,
        masu: stem + 'ます',
        nai: stem + 'ない',
        te: stem + 'て',
        ta: stem + 'た',
        pot: stem + 'られる',
        group: '2グループ (一段)'
      };
    }

    const last = dictForm[dictForm.length - 1];
    const stem = dictForm.slice(0, -1);
    const godanMap = {
      'う': { nai: 'わない', masu: 'います', pot: 'える', te: 'って', ta: 'った' },
      'く': { nai: 'かない', masu: 'きます', pot: 'ける', te: 'いて', ta: 'いた' },
      'ぐ': { nai: 'がない', masu: 'ぎます', pot: 'げる', te: 'いで', ta: 'いだ' },
      'す': { nai: 'さない', masu: 'します', pot: 'せる', te: 'して', ta: 'した' },
      'つ': { nai: 'たない', masu: 'ちます', pot: 'てる', te: 'って', ta: 'った' },
      'ぬ': { nai: 'なない', masu: 'にます', pot: 'ねる', te: 'んで', ta: 'んだ' },
      'ぶ': { nai: 'ばない', masu: 'びます', pot: 'べる', te: 'んで', ta: 'んだ' },
      'む': { nai: 'まない', masu: 'みます', pot: 'める', te: 'んで', ta: 'んだ' },
      'る': { nai: 'らない', masu: 'ります', pot: 'れる', te: 'って', ta: 'った' },
    };

    if (godanMap[last]) {
      const m = godanMap[last];
      return {
        dict: dictForm,
        masu: stem + m.masu,
        nai: stem + m.nai,
        te: stem + m.te,
        ta: stem + m.ta,
        pot: stem + m.pot,
        group: '1グループ (五段)'
      };
    }
    return null;
  }

  // Resolves the dictionary form of a conjugated verb (ます形・ない形・て形・た形・可能形 全対応 FIX-272)
  function getBaseVerbFromConjugated(word, category) {
    if (!word) return '';
    word = word.replace(/<rt>[^<]*<\/rt>/g, '').replace(/<\/?ruby>/g, '').trim();
    const cat = String(category || '');
    const pool = (window.INITIAL_VOCAB_DATA || []);

    // ます形
    if (word.endsWith('します')) return word.slice(0, -3) + 'する';
    if (word === '来ます' || word === 'きます') return '来る';
    if (word === '行きます' || word === 'いきます') return '行く';
    if (word.endsWith('ます') && word.length >= 3) {
      const stem = word.slice(0, -2);
      const ichi = stem + 'る';
      const cIchi = conjugateJapaneseVerb(ichi);
      if (cIchi && cIchi.masu === word) return ichi;
      const iToU = { 'い': 'う', 'き': 'く', 'ぎ': 'ぐ', 'し': 'す', 'ち': 'つ', 'に': 'ぬ', 'び': 'ぶ', 'み': 'む', 'り': 'る' };
      const lastC = stem[stem.length - 1];
      if (iToU[lastC]) {
        const goCand = stem.slice(0, -1) + iToU[lastC];
        const cGo = conjugateJapaneseVerb(goCand);
        if (cGo && cGo.masu === word) return goCand;
      }
    }

    // ない形
    if (word.endsWith('しない')) return word.slice(0, -3) + 'する';
    if (word === '来ない' || word === 'こない') return '来る';
    if (word === '行かない' || word === 'いかない') return '行く';
    if (word.endsWith('ない') && word.length >= 3) {
      const stem = word.slice(0, -2);
      const ichidanCandidate = stem + 'る';
      const c1 = conjugateJapaneseVerb(ichidanCandidate);
      if (c1 && c1.nai === word) return ichidanCandidate;
      const aToU = { 'わ': 'う', 'か': 'く', 'が': 'ぐ', 'さ': 'す', 'た': 'つ', 'な': 'ぬ', 'ば': 'ぶ', 'ま': 'む', 'ら': 'る' };
      const lastChar = stem[stem.length - 1];
      if (aToU[lastChar]) {
        return stem.slice(0, -1) + aToU[lastChar];
      }
    }

    // て形
    if (word.endsWith('して')) return word.slice(0, -2) + 'する';
    if (word === '来て' || word === 'きて') return '来る';
    if (word === '行って' || word === 'いって') return '行く';
    if (word.endsWith('て') || word.endsWith('で')) {
      const found = pool.find(c => {
        if (!c || !c.word || c.word === word) return false;
        const conj = conjugateJapaneseVerb(c.word, c.reading, c.category);
        return conj && conj.te === word;
      });
      if (found) return found.word;
      if (word.endsWith('て') && word.length >= 2) {
        const ichi = word.slice(0, -1) + 'る';
        const cI = conjugateJapaneseVerb(ichi);
        if (cI && cI.te === word) return ichi;
      }
    }

    // た形
    if (word.endsWith('した')) return word.slice(0, -2) + 'する';
    if (word === '来た' || word === 'きた') return '来る';
    if (word === '行った' || word === 'いった') return '行く';
    if ((word.endsWith('た') || word.endsWith('だ')) && word.length >= 2) {
      const foundTa = pool.find(c => {
        if (!c || !c.word || c.word === word) return false;
        const conj = conjugateJapaneseVerb(c.word, c.reading, c.category);
        return conj && conj.ta === word;
      });
      if (foundTa) return foundTa.word;
      if (word.endsWith('いた') && word.length >= 3) {
        const candK = word.slice(0, -2) + 'く';
        const cK = conjugateJapaneseVerb(candK);
        if (cK && cK.ta === word) return candK;
      }
      if (word.endsWith('いだ') && word.length >= 3) {
        const candG = word.slice(0, -2) + 'ぐ';
        const cG = conjugateJapaneseVerb(candG);
        if (cG && cG.ta === word) return candG;
      }
      if (word.endsWith('た') && !word.endsWith('った')) {
        const ichiTa = word.slice(0, -1) + 'る';
        const cI = conjugateJapaneseVerb(ichiTa);
        if (cI && cI.ta === word) return ichiTa;
      }
    }

    // 可能形
    if (word === '来られる' || word === 'こられる') return '来る';
    if (word === 'できる' && cat.includes('可能形')) return 'する';
    if (word.endsWith('できる') && word.length >= 4 && cat.includes('可能形')) {
      return word.slice(0, -3) + 'する';
    }
    if (word.endsWith('られる') && word.length >= 4) {
      const ichiPot = word.slice(0, -3) + 'る';
      const cP = conjugateJapaneseVerb(ichiPot);
      if (cP && cP.pot === word) return ichiPot;
    }
    if (cat.includes('可能形') && word.endsWith('る') && word.length >= 3) {
      const foundPot = pool.find(c => {
        if (!c || !c.word || c.word === word) return false;
        const conj = conjugateJapaneseVerb(c.word, c.reading, c.category);
        return conj && conj.pot === word;
      });
      if (foundPot) return foundPot.word;
      const eToU = { 'え': 'う', 'け': 'く', 'げ': 'ぐ', 'せ': 'す', 'て': 'つ', 'ね': 'ぬ', 'べ': 'ぶ', 'め': 'む', 'れ': 'る' };
      const prevC = word[word.length - 2];
      if (eToU[prevC]) {
        const candPot = word.slice(0, -2) + eToU[prevC];
        const cP2 = conjugateJapaneseVerb(candPot);
        if (cP2 && cP2.pot === word) return candPot;
      }
    }

    return word;
  }

  function escapeRegex(s) {
    if (!s) return '';
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // --- Ruby-Aware Japanese Target Matcher for Fill-in-the-blank & Example Highlight (FIX-208) ---
  function quizKataToHira(s) {
    return String(s || '').replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
  }

  function quizToHalfWidthAlnum(s) {
    return String(s || '').replace(/[０-９Ａ-Ｚａ-ｚ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0));
  }

  function tokenizeQuizRubyHtml(html) {
    const tokens = [];
    const re = /(<ruby\b[^>]*>[\s\S]*?<\/ruby>)|(<[^>]+>)/gi;
    let lastIdx = 0;
    let m;
    while ((m = re.exec(html)) !== null) {
      if (m.index > lastIdx) {
        const txt = html.slice(lastIdx, m.index);
        for (const ch of txt) {
          tokens.push({ type: 'text', raw: ch, surface: ch, reading: quizKataToHira(ch) });
        }
      }
      if (m[1]) {
        const raw = m[1];
        const inner = raw.replace(/^<ruby\b[^>]*>/i, '').replace(/<\/ruby>$/i, '');
        const rtMatches = [];
        let rtM;
        const rtRe = /<rt\b[^>]*>([\s\S]*?)<\/rt>/gi;
        while ((rtM = rtRe.exec(inner)) !== null) rtMatches.push(rtM[1]);
        const base = inner
          .replace(/<rt\b[^>]*>[\s\S]*?<\/rt>/gi, '')
          .replace(/<rp\b[^>]*>[\s\S]*?<\/rp>/gi, '')
          .replace(/<[^>]+>/g, '');
        const read = rtMatches.length > 0 ? rtMatches.join('') : base;
        tokens.push({ type: 'ruby', raw, surface: base, reading: quizKataToHira(read) });
      } else if (m[2]) {
        tokens.push({ type: 'tag', raw: m[2], surface: '', reading: '' });
      }
      lastIdx = re.lastIndex;
    }
    if (lastIdx < html.length) {
      const txt = html.slice(lastIdx);
      for (const ch of txt) {
        tokens.push({ type: 'text', raw: ch, surface: ch, reading: quizKataToHira(ch) });
      }
    }
    return tokens;
  }

  function buildQuizTokenCharMaps(tokens) {
    let plainSurface = '';
    const surfMap = [];
    let plainReading = '';
    const readMap = [];
    for (let ti = 0; ti < tokens.length; ti++) {
      const t = tokens[ti];
      if (t.surface) {
        const len = t.surface.length;
        for (let ci = 0; ci < len; ci++) {
          plainSurface += t.surface[ci];
          surfMap.push({ tokIdx: ti, charOffset: ci, tokLen: len });
        }
      }
      if (t.reading) {
        const len = t.reading.length;
        for (let ci = 0; ci < len; ci++) {
          plainReading += t.reading[ci];
          readMap.push({ tokIdx: ti, charOffset: ci, tokLen: len });
        }
      }
    }
    return { plainSurface, surfMap, plainReading, readMap };
  }

  function renderQuizTokenSpans(tokens, spans, replacer) {
    const sorted = spans.slice().sort((a, b) => a.startTok - b.startTok || a.startCharOffset - b.startCharOffset);
    const nonOverlap = [];
    for (const sp of sorted) {
      if (nonOverlap.length === 0) {
        nonOverlap.push(sp);
      } else {
        const prev = nonOverlap[nonOverlap.length - 1];
        if (sp.startTok > prev.endTok || (sp.startTok === prev.endTok && sp.startCharOffset >= prev.endCharOffset)) {
          nonOverlap.push(sp);
        }
      }
    }

    let out = '';
    let ti = 0;
    let spIdx = 0;
    while (ti < tokens.length) {
      const sp = nonOverlap[spIdx];
      if (!sp || ti < sp.startTok) {
        out += tokens[ti].raw;
        ti++;
        continue;
      }
      if (ti === sp.startTok) {
        const startTok = tokens[sp.startTok];
        const endTok = tokens[sp.endTok];
        if (sp.startCharOffset > 0 && startTok.surface) {
          out += escapeHtml(startTok.surface.slice(0, sp.startCharOffset));
        }
        if (typeof replacer === 'function') {
          let seg = '';
          if (sp.startTok === sp.endTok) {
            if (sp.startCharOffset === 0 && sp.endCharOffset === startTok.surface.length) {
              seg = startTok.raw;
            } else {
              seg = escapeHtml(startTok.surface.slice(sp.startCharOffset, sp.endCharOffset));
            }
          } else {
            seg += (sp.startCharOffset === 0) ? startTok.raw : escapeHtml(startTok.surface.slice(sp.startCharOffset));
            for (let k = sp.startTok + 1; k < sp.endTok; k++) seg += tokens[k].raw;
            seg += (sp.endCharOffset === endTok.surface.length) ? endTok.raw : escapeHtml(endTok.surface.slice(0, sp.endCharOffset));
          }
          out += replacer(seg);
        } else {
          out += replacer;
        }

        if (endTok.surface && sp.endCharOffset < endTok.surface.length) {
          const nextSp = nonOverlap[spIdx + 1];
          if (nextSp && nextSp.startTok === sp.endTok) {
            out += escapeHtml(endTok.surface.slice(sp.endCharOffset, nextSp.startCharOffset));
            spIdx++;
            continue;
          } else {
            out += escapeHtml(endTok.surface.slice(sp.endCharOffset));
          }
        }
        ti = sp.endTok + 1;
        spIdx++;
      }
    }
    return out;
  }

  function collectQuizAllSpans(plain, charMap, needles, requireTokenBoundary) {
    const occupied = new Uint8Array(plain.length);
    const spans = [];
    const sortedNeedles = needles.slice().sort((a, b) => b.length - a.length);
    const passes = requireTokenBoundary ? [true] : [true, false];
    for (const alignedOnly of passes) {
      for (const needle of sortedNeedles) {
        if (!needle) continue;
        let idx = 0;
        while ((idx = plain.indexOf(needle, idx)) !== -1) {
          const endPos = idx + needle.length;
          let overlap = false;
          for (let p = idx; p < endPos; p++) {
            if (occupied[p]) { overlap = true; break; }
          }
          if (!overlap) {
            const startInfo = charMap[idx];
            const endInfo = charMap[endPos - 1];
            if (startInfo && endInfo) {
              const aligned = (startInfo.charOffset === 0) && (endInfo.charOffset === endInfo.tokLen - 1);
              if (!alignedOnly || aligned) {
                for (let p = idx; p < endPos; p++) occupied[p] = 1;
                spans.push({
                  startTok: startInfo.tokIdx,
                  endTok: endInfo.tokIdx,
                  startCharOffset: startInfo.charOffset,
                  endCharOffset: endInfo.charOffset + 1
                });
              }
            }
          }
          idx += 1;
        }
      }
    }
    return spans;
  }

  function generateQuizTargetConjugations(form) {
    const strong = [];
    const weak = [];
    if (!form || form.length < 2) return { strong, weak };
    const addS = s => { if (s && s !== form && !strong.includes(s)) strong.push(s); };
    const addW = s => { if (s && s !== form && !strong.includes(s) && !weak.includes(s)) weak.push(s); };

    if (form.endsWith('する')) {
      const base = form.slice(0, -2);
      const bases = [base];
      if (base.endsWith('を') && base.length >= 2) bases.push(base.slice(0, -1));
      const suruForms = [
        'しませんでした', 'しなかった', 'しなければ', 'しました', 'しません', 'します', 'しなくて', 'しない',
        'されて', 'された', 'される', 'されます', 'されました', 'されない', 'され',
        'させて', 'させた', 'させる', 'させます', 'させない', 'させ',
        'できる', 'できます', 'できました', 'できた', 'できて', 'できない', 'できなかった',
        'すれば', 'しよう', 'した', 'して', 'せず', 'しろ', 'せよ', 'する'
      ];
      for (const b of bases) {
        for (const sf of suruForms) addS(b + sf);
      }
      if (base.length >= 2 && !base.endsWith('を')) addW(base);
      return { strong, weak };
    }

    if (form.endsWith('来る') || form.endsWith('くる')) {
      const pre = form.slice(0, -2);
      if (form.endsWith('来る')) {
        ['来ませんでした', '来なかった', '来なければ', '来ました', '来ません', '来ます', '来なくて', '来ない', '来られる', '来られた', '来られて', '来られない', '来れば', '来よう', '来た', '来て'].forEach(s => addS(pre + s));
        ['きませんでした', 'こなかった', 'こなければ', 'きました', 'きません', 'きます', 'こなくて', 'こない', 'きた', 'きて'].forEach(s => addS(pre + s));
      } else {
        ['きませんでした', 'こなかった', 'こなければ', 'きました', 'きません', 'きます', 'こなくて', 'こない', 'こられる', 'くれば', 'こよう', 'きた', 'きて'].forEach(s => addS(pre + s));
      }
      return { strong, weak };
    }

    if (form.endsWith('行く') || form.endsWith('いく')) {
      const pre = form.slice(0, -2);
      const head = form.endsWith('行く') ? '行' : 'い';
      ['きませんでした', 'かなかった', 'かなければ', 'きました', 'きません', 'きます', 'かなくて', 'かない', 'った', 'って', 'ける', 'けた', 'けて', 'けない', 'けます', 'けば', 'こう'].forEach(s => addS(pre + head + s));
      addW(pre + head + 'き');
      return { strong, weak };
    }

    if (form === 'いい' || form === 'よい' || form === '良い') {
      ['よくありませんでした', 'よくありません', 'よくなかった', 'よくなければ', 'よくない', 'よかった', 'よくて', 'よければ', 'よく', 'よい', '良かった', '良くない', '良く', '良い'].forEach(addS);
      return { strong, weak };
    }

    if (form.endsWith('ですか')) {
      const b = form.slice(0, -3);
      ['ですか', 'でしたか', 'でございます', 'です', 'でした', 'じゃないですか', 'ではありませんか'].forEach(s => addS(b + s));
    } else if (form.endsWith('です')) {
      const b = form.slice(0, -2);
      ['でございます', 'でございました', 'ではありませんでした', 'ではありません', 'じゃないです', 'でした', 'ですか'].forEach(s => addS(b + s));
    } else if (form.endsWith('ますか')) {
      const b = form.slice(0, -3);
      ['ますか', 'ましたか', 'ません', 'ませんでした', 'ます', 'ました'].forEach(s => addS(b + s));
    } else if (form.endsWith('ます')) {
      const b = form.slice(0, -2);
      ['ませんでした', 'ました', 'ません', 'ますか', 'ましたか'].forEach(s => addS(b + s));
    }

    const last = form[form.length - 1];
    const stem = form.slice(0, -1);

    if (last === 'て') addS(stem + 'た');
    else if (last === 'た') addS(stem + 'て');
    else if (last === 'で') addS(stem + 'だ');
    else if (last === 'だ' && stem.length >= 2) addS(stem + 'で');

    if (last === 'い' && stem.length >= 1) {
      [
        'くありませんでした', 'くありません', 'くなかった', 'くなければ', 'くなくて', 'くない',
        'かったら', 'かった', 'くて', 'ければ', 'すぎる', 'すぎて', 'すぎた', 'そう', 'く', 'さ'
      ].forEach(e => addS(stem + e));
    }

    if ((last === 'な' || last === 'だ') && stem.length >= 2) {
      ['な', 'に', 'だ', 'です', 'だった', 'でした', 'じゃない', 'ではない', 'で'].forEach(e => addS(stem + e));
      addW(stem);
    }

    const godanTable = {
      'う': { i: 'い', a: 'わ', e: 'え', o: 'お', te: 'って', ta: 'った' },
      'く': { i: 'き', a: 'か', e: 'け', o: 'こ', te: 'いて', ta: 'いた' },
      'ぐ': { i: 'ぎ', a: 'が', e: 'げ', o: 'ご', te: 'いで', ta: 'いだ' },
      'す': { i: 'し', a: 'さ', e: 'せ', o: 'そ', te: 'して', ta: 'した' },
      'つ': { i: 'ち', a: 'た', e: 'て', o: 'と', te: 'って', ta: 'った' },
      'ぬ': { i: 'に', a: 'な', e: 'ね', o: 'の', te: 'んで', ta: 'んだ' },
      'ぶ': { i: 'び', a: 'ば', e: 'べ', o: 'ぼ', te: 'んで', ta: 'んだ' },
      'む': { i: 'み', a: 'ま', e: 'め', o: 'も', te: 'んで', ta: 'んだ' },
      'る': { i: 'り', a: 'ら', e: 'れ', o: 'ろ', te: 'って', ta: 'った' }
    };

    if (last === 'る') {
      [
        'ませんでした', 'なかった', 'なければ', 'ました', 'ません', 'ます', 'なくて', 'ない',
        'られました', 'られません', 'られます', 'られなかった', 'られない', 'られて', 'られた', 'られる', 'られ',
        'させました', 'させます', 'させない', 'させて', 'させた', 'させる', 'させ',
        'たかった', 'たくない', 'たい', 'ながら', 'すぎる', 'すぎて', 'すぎた', 'やすい', 'にくい',
        'れば', 'よう', 'ずに', 'ず', 'ぬ', 'たら', 'たり', 'た', 'て', 'ろ', 'よ'
      ].forEach(e => addS(stem + e));
    }

    if (godanTable[last]) {
      const g = godanTable[last];
      [
        g.i + 'ませんでした', g.i + 'ました', g.i + 'ません', g.i + 'ます',
        g.a + 'なかった', g.a + 'なければ', g.a + 'なくて', g.a + 'ない',
        g.a + 'れました', g.a + 'れます', g.a + 'れない', g.a + 'れて', g.a + 'れた', g.a + 'れる', g.a + 'れ',
        g.a + 'せました', g.a + 'せます', g.a + 'せない', g.a + 'せて', g.a + 'せた', g.a + 'せる', g.a + 'せ',
        g.e + 'ませんでした', g.e + 'ました', g.e + 'ません', g.e + 'ます',
        g.e + 'なかった', g.e + 'ない', g.e + 'て', g.e + 'た', g.e + 'る', g.e + 'ば',
        g.o + 'う',
        g.i + 'たかった', g.i + 'たくない', g.i + 'たい', g.i + 'ながら', g.i + 'やすい', g.i + 'にくい', g.i + 'すぎる', g.i + 'すぎた',
        g.a + 'ずに', g.a + 'ず', g.a + 'ぬ',
        g.ta + 'ら', g.ta + 'り', g.ta, g.te
      ].forEach(e => addS(stem + e));
      if ((stem + g.i).length >= 2) addW(stem + g.i);
    }

    if (last === 'る' && stem.length >= 2) addW(stem);
    if (last === 'に' && stem.length >= 2) addW(stem);

    return { strong, weak };
  }

  function expandQuizTargetVariants(rawWord) {
    const clean = String(rawWord || '').replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '').replace(/<\/?ruby>/gi, '').trim();
    if (!clean) return { exact: [], splitTilde: [] };

    const kanjiNumMap = { '一': '1', '二': '2', '三': '3', '四': '4', '五': '5', '六': '6', '七': '7', '八': '8', '九': '9', '十': '10', '零': '0' };
    const rawForms = new Set();
    const addForm = s => {
      const t = String(s || '').trim();
      if (t) {
        rawForms.add(t);
        const hw = quizToHalfWidthAlnum(t);
        if (hw !== t) rawForms.add(hw);
      }
    };

    addForm(clean);
    const noParens = clean.replace(/[（(][^）)]*[）)]/g, '').replace(/[【\[][^】\]]*[】\]]/g, '').trim();
    if (noParens) addForm(noParens);

    if (/[（(]\s*する\s*[）)]/.test(clean) && noParens) addForm(noParens + 'する');

    const parenRe = /[（(]([^）)]+)[）)]/g;
    let pm;
    while ((pm = parenRe.exec(clean)) !== null) {
      let inner = pm[1].trim();
      const exMatch = inner.match(/^例[：:]\s*(.+)$/);
      if (exMatch) inner = exMatch[1].trim();
      if (inner && inner.length >= 2 && !/^(接続|時間|費用|量|自動詞|他動詞|名詞|動詞|形容詞|副詞|敬語|丁寧|普通|口語|文語|否定|肯定|〜ない|~ない)$/.test(inner) && !/[・\/]/.test(inner)) {
        if (/[ぁ-んァ-ヶ一-龥]/.test(inner) && !/[A-Za-z]/.test(inner)) addForm(inner);
      }
    }

    const expanded = new Set();
    for (const f of Array.from(rawForms)) {
      expanded.add(f);
      if (/[・\/／、,;；]/.test(f)) {
        for (const part of f.split(/[・\/／、,;；]/)) {
          const pt = part.trim();
          if (pt) expanded.add(pt);
        }
      }
    }

    const exact = [];
    const splitTilde = [];
    const pushExact = s => {
      const t = String(s || '').trim();
      if (t && !exact.includes(t)) exact.push(t);
    };

    for (const f of Array.from(expanded)) {
      const strippedPunct = f.replace(/[？?！!。、.,]+$/g, '').trim();
      const noEdgeTilde = strippedPunct.replace(/^[〜~～…・\s]+|[〜~～…・\s]+$/g, '').trim();
      if (!noEdgeTilde) continue;

      if (/[〜~～]/.test(noEdgeTilde)) {
        const segs = noEdgeTilde.split(/[〜~～]+/).map(s => s.trim()).filter(Boolean);
        if (segs.length >= 2) splitTilde.push(segs);
        const longest = segs.slice().sort((a, b) => b.length - a.length)[0];
        if (longest && longest.length >= 2) pushExact(longest);
      } else {
        pushExact(noEdgeTilde);
        if (noEdgeTilde.startsWith('させて') && noEdgeTilde.length >= 5) pushExact(noEdgeTilde.slice(1));
        if (/[ヶかカ箇]月/.test(noEdgeTilde)) {
          ['か月', 'ヶ月', 'カ月', '箇月'].forEach(k => pushExact(noEdgeTilde.replace(/[ヶかカ箇]月/g, k)));
        }
        if (noEdgeTilde.length === 1 && kanjiNumMap[noEdgeTilde]) pushExact(kanjiNumMap[noEdgeTilde]);
      }
    }

    exact.sort((a, b) => b.length - a.length);
    return { exact, splitTilde };
  }

  function findQuizTargetSpansInTokens(tokens, rawWord, rawReading) {
    const { plainSurface, surfMap, plainReading, readMap } = buildQuizTokenCharMaps(tokens);
    const { exact, splitTilde } = expandQuizTargetVariants(rawWord);
    const hasEdgeTilde = /[〜~～]/.test(String(rawWord || ''));

    // Pass 1: Middle-tilde split patterns (e.g. 特に〜じゃない, 〜から〜の間に)
    for (const segs of splitTilde) {
      if (segs.length === 2) {
        const [a, b] = segs;
        const aVariants = [a, ...generateQuizTargetConjugations(a).strong];
        const bVariants = [b, ...generateQuizTargetConjugations(b).strong];
        const splitSpans = [];
        for (const av of aVariants) {
          for (const bv of bVariants) {
            const re = new RegExp(`(${escapeRegex(av)})([^。！？!?\\n]{1,14}?)(${escapeRegex(bv)})`, 'g');
            let m;
            while ((m = re.exec(plainSurface)) !== null) {
              const aStart = m.index;
              const aEnd = aStart + m[1].length - 1;
              const bStart = aStart + m[1].length + m[2].length;
              const bEnd = bStart + m[3].length - 1;
              const s1 = surfMap[aStart], e1 = surfMap[aEnd];
              const s2 = surfMap[bStart], e2 = surfMap[bEnd];
              if (s1 && e1 && s2 && e2) {
                splitSpans.push(
                  { startTok: s1.tokIdx, endTok: e1.tokIdx, startCharOffset: s1.charOffset, endCharOffset: e1.charOffset + 1 },
                  { startTok: s2.tokIdx, endTok: e2.tokIdx, startCharOffset: s2.charOffset, endCharOffset: e2.charOffset + 1 }
                );
              }
            }
          }
        }
        if (splitSpans.length > 0) return splitSpans;
      }
    }

    // Pass 2: Exact surface + strong conjugations (masks all occurrences in A/B dialogues)
    const strongSet = [];
    const weakSet = [];
    const pushU = (arr, s) => { if (s && !arr.includes(s)) arr.push(s); };
    for (const cand of exact) {
      if (cand.length === 1 && /^[ぁ-ん]$/.test(cand) && hasEdgeTilde) continue;
      pushU(strongSet, cand);
      if (cand.length >= 2) {
        const { strong, weak } = generateQuizTargetConjugations(cand);
        for (const s of strong) if (s.length >= 2) pushU(strongSet, s);
        for (const w of weak) if (w.length >= 2) pushU(weakSet, w);
      }
    }
    let spans = collectQuizAllSpans(plainSurface, surfMap, strongSet, false);
    if (spans.length > 0) return spans;

    // Pass 3: Weak conjugations (bare verb stem / adverbial に-drop)
    if (weakSet.length > 0) {
      spans = collectQuizAllSpans(plainSurface, surfMap, weakSet, false);
      if (spans.length > 0) return spans;
    }

    // Pass 4: Reading-based matching (token-boundary aligned, >=2 chars)
    const readingBase = [];
    if (rawReading) {
      const { exact: rExact } = expandQuizTargetVariants(rawReading);
      for (const rc of rExact) {
        const h = quizKataToHira(rc);
        if (h.length >= 2 && !readingBase.includes(h)) readingBase.push(h);
      }
    }
    for (const cand of exact) {
      const h = quizKataToHira(cand);
      if (h.length >= 2 && !/[\u4e00-\u9fff]/.test(h) && !readingBase.includes(h)) readingBase.push(h);
    }
    if (readingBase.length > 0) {
      const readStrong = [];
      const readWeak = [];
      for (const rb of readingBase) {
        pushU(readStrong, rb);
        const { strong, weak } = generateQuizTargetConjugations(rb);
        for (const s of strong) if (s.length >= 2) pushU(readStrong, s);
        for (const w of weak) if (w.length >= 2) pushU(readWeak, w);
      }
      spans = collectQuizAllSpans(plainSurface, surfMap, readStrong, true);
      if (spans.length > 0) return spans;
      spans = collectQuizAllSpans(plainReading, readMap, readStrong, true);
      if (spans.length > 0) return spans;
      if (readWeak.length > 0) {
        spans = collectQuizAllSpans(plainSurface, surfMap, readWeak, true);
        if (spans.length > 0) return spans;
        spans = collectQuizAllSpans(plainReading, readMap, readWeak, true);
        if (spans.length > 0) return spans;
      }
    }

    return [];
  }

  // Masks the target word (including ruby compounds, tildes, parens, conjugations, multi-occurrences) in a Japanese example sentence
  function maskTargetWordInSentence(sentenceHtml, word, reading = '') {
    if (!sentenceHtml || !word) return sentenceHtml || '';
    const safeHtml = (typeof formatRubyHtml === 'function') ? formatRubyHtml(sentenceHtml) : String(sentenceHtml);
    const blankHtml = '<span class="quiz-blank-slot" aria-label="blank">&nbsp;&nbsp;&nbsp;&nbsp;</span>';
    const tokens = tokenizeQuizRubyHtml(safeHtml);
    const spans = findQuizTargetSpansInTokens(tokens, word, reading);
    if (spans.length === 0) return safeHtml;

    let result = renderQuizTokenSpans(tokens, spans, blankHtml);
    // Absolute Safety Net: ensure no <ruby> or <rt> wraps or follows the blank slot
    result = result.replace(/<ruby>\s*(<span class="quiz-blank-slot"[^>]*>[^<]*<\/span>)\s*<rt>[^<]*<\/rt><\/ruby>/g, '$1');
    result = result.replace(/(<span class="quiz-blank-slot"[^>]*>[^<]*<\/span>)\s*<rt>[^<]*<\/rt>/g, '$1');
    result = result.replace(/<ruby>\s*([^<]*?<span class="quiz-blank-slot"[^>]*>[^<]*<\/span>[^<]*?)\s*<rt>[^<]*<\/rt><\/ruby>/g, '$1');
    return result;
  }

  // Extracts the exact Japanese surface form masked in the sentence (for grammatical consistency in Type A fill-in-the-blank FIX-272)
  function extractMaskedSurfaceInSentence(sentenceHtml, word, reading = '') {
    if (!sentenceHtml || !word) return '';
    const safeHtml = (typeof formatRubyHtml === 'function') ? formatRubyHtml(sentenceHtml) : String(sentenceHtml);
    const tokens = tokenizeQuizRubyHtml(safeHtml);
    const spans = findQuizTargetSpansInTokens(tokens, word, reading);
    if (!spans || spans.length === 0) return '';
    const sp = spans[0];
    if (!sp || typeof sp.startTok !== 'number' || typeof sp.endTok !== 'number') return '';
    const startTok = tokens[sp.startTok];
    const endTok = tokens[sp.endTok];
    if (!startTok || !endTok) return '';
    let surf = '';
    if (sp.startTok === sp.endTok) {
      surf = (startTok.surface || '').slice(sp.startCharOffset || 0, sp.endCharOffset);
    } else {
      surf += (startTok.surface || '').slice(sp.startCharOffset || 0);
      for (let i = sp.startTok + 1; i < sp.endTok; i++) {
        surf += (tokens[i] && tokens[i].surface) ? tokens[i].surface : '';
      }
      surf += (endTok.surface || '').slice(0, sp.endCharOffset);
    }
    return surf.trim();
  }

  function canCardBeFillBlank(card) {
    if (!card || !card.word || !card.example || !card.example.ja) return false;
    const masked = maskTargetWordInSentence(card.example.ja, card.word, card.reading || '');
    return masked.includes('quiz-blank-slot');
  }

  function fillQuizChoicesToFour(existingChoices, targetCard) {
    const out = [];
    const usedIds = new Set();
    const usedWords = new Set();
    const pushCard = c => {
      if (!c) return;
      const w = String(c.word || '').trim();
      if (!w || usedWords.has(w)) return;
      if (c.id && usedIds.has(c.id)) return;
      if (c.id) usedIds.add(c.id);
      usedWords.add(w);
      out.push(c);
    };
    const seedList = (Array.isArray(existingChoices) && existingChoices.length > 0) ? existingChoices : [targetCard];
    seedList.forEach(pushCard);
    if (targetCard && !usedWords.has(String(targetCard.word || '').trim())) {
      pushCard(targetCard);
    }
    const primaryPool = (quizScope === 'all' ? getAllowedQuizCards() : (activeDeck && activeDeck.length >= 4 ? activeDeck : getAllowedQuizCards()));
    for (const c of shuffleArray(primaryPool)) {
      if (out.length >= 4) break;
      if (c && (c.reading || c.word)) pushCard(c);
    }
    if (out.length < 4) {
      for (const c of shuffleArray(getAllowedQuizCards())) {
        if (out.length >= 4) break;
        if (c && (c.reading || c.word)) pushCard(c);
      }
    }
    return shuffleArray(out.slice(0, 4));
  }

  // Adaptive 2-tier question renderer (Plan A+B): splits trailing (English) sub-translation & scales font size by text length
  function renderAdaptiveQuizQuestionText(textEl, rawText, formTag = '') {
    if (!textEl) return;
    const clean = String(rawText || '').trim();
    const tagHtml = formTag
      ? ` <span class="inline-flex items-center px-2 py-0.5 ml-1 rounded-full bg-[#EEF2F8] border border-[#D9DFEA] text-[#283655] text-[11px] font-semibold align-middle">${escapeHtml(formTag)}</span>`
      : '';

    const splitMatch = clean.match(/^(.+?)\s*[\(（]([A-Za-z0-9][^()（）]*[A-Za-z][^()（）]*)[\)）]\s*$/);
    if (splitMatch && splitMatch[1].trim().length >= 1) {
      const mainPart = splitMatch[1].trim();
      const subPart = splitMatch[2].trim();
      const mainLen = mainPart.length;
      const sizeTier = mainLen <= 14 ? 'quiz-q-size-lg' : (mainLen <= 28 ? 'quiz-q-size-md' : 'quiz-q-size-sm');
      textEl.className = 'my-0.5 text-center select-text font-jp';
      textEl.innerHTML = `<div class="quiz-q-split"><div class="quiz-q-main ${sizeTier}">${escapeHtml(mainPart)}${tagHtml}</div><div class="quiz-q-sub font-sans">${escapeHtml(subPart)}</div></div>`;
      return;
    }

    const totalLen = clean.length;
    const sizeTier = totalLen <= 18 ? 'quiz-q-size-lg' : (totalLen <= 40 ? 'quiz-q-size-md' : 'quiz-q-size-sm');
    textEl.className = `quiz-q-single ${sizeTier} select-text font-jp`;
    textEl.innerHTML = `${escapeHtml(clean)}${tagHtml}`;
  }

  // --- Smart Ruby Builder for Quiz Choices (漢字の上にのみルビを配置、カタカナ・送り仮名には付けない) ---
  function buildQuizRubyWord(word, reading) {
    if (!word) return '';
    if (/<ruby\b/i.test(word)) return formatRubyHtml(word);
    const hasKanji = /[\u4e00-\u9faf\u3400-\u4dbf]/.test(word);
    if (!hasKanji || !reading) return escapeHtml(word);

    // Handle multi-part paired words (e.g. "合う・合います" / "あう・あいます", "文章・文" / "ぶんしょう・ぶん")
    if (/[・\/／、]/.test(word)) {
      const wordParts = String(word).split(/([・\/／、])/);
      const wordTokens = wordParts.filter((_, idx) => idx % 2 === 0);
      const readTokens = String(reading).split(/[・\/／、,]/).map(s => s.trim()).filter(Boolean);
      if (wordTokens.length > 1 && wordTokens.length === readTokens.length && wordTokens.every(t => t.trim().length > 0)) {
        let tokenIdx = 0;
        return wordParts.map((part, idx) => {
          if (idx % 2 === 1) return escapeHtml(part);
          const leadSpace = (part.match(/^\s*/) || [''])[0];
          const trailSpace = (part.match(/\s*$/) || [''])[0];
          const segWord = part.trim();
          const segRead = readTokens[tokenIdx++] || '';
          return `${escapeHtml(leadSpace)}${buildQuizRubyWord(segWord, segRead)}${escapeHtml(trailSpace)}`;
        }).join('');
      }
    }

    // Take primary hiragana reading before slash/delimiter if any
    let cleanRead = String(reading)
      .split(/[\/／・、,]/)[0]
      .replace(/[（）()\[\]【】\s]/g, '')
      .trim();
    if (!cleanRead || cleanRead === word) return escapeHtml(word);

    // Split leading/trailing non-kanji punctuation
    const punctEndMatch = word.match(/([？?！!。、.,・〜~]+)$/);
    const trailingPunct = punctEndMatch ? punctEndMatch[1] : '';
    const coreWord = trailingPunct ? word.slice(0, -trailingPunct.length) : word;
    const coreRead = cleanRead.replace(/[？?！!。、.,・〜~]+$/g, '');

    if (!coreRead) return escapeHtml(word);

    // Strip matching kana prefix (e.g. お願いします -> お + 願 + いします)
    let pLen = 0;
    while (
      pLen < coreWord.length &&
      pLen < coreRead.length &&
      !/[\u4e00-\u9faf\u3400-\u4dbf]/.test(coreWord[pLen]) &&
      coreWord[pLen] === coreRead[pLen]
    ) {
      pLen++;
    }
    const prefix = coreWord.slice(0, pLen);
    const remWord = coreWord.slice(pLen);
    const remRead = coreRead.slice(pLen);

    // Strip matching kana suffix (e.g. 大丈夫ですか -> 大丈夫 + ですか, 高い -> 高 + い)
    let sLen = 0;
    while (
      sLen < remWord.length &&
      sLen < remRead.length &&
      !/[\u4e00-\u9faf\u3400-\u4dbf]/.test(remWord[remWord.length - 1 - sLen]) &&
      remWord[remWord.length - 1 - sLen] === remRead[remRead.length - 1 - sLen]
    ) {
      sLen++;
    }
    const suffix = sLen > 0 ? remWord.slice(remWord.length - sLen) : '';
    const kanjiCore = sLen > 0 ? remWord.slice(0, remWord.length - sLen) : remWord;
    const readCore = sLen > 0 ? remRead.slice(0, remRead.length - sLen) : remRead;

    if (!kanjiCore || !readCore || !/[\u4e00-\u9faf\u3400-\u4dbf]/.test(kanjiCore)) {
      return `<ruby>${escapeHtml(coreWord)}<rt>${escapeHtml(coreRead)}</rt></ruby>${escapeHtml(trailingPunct)}`;
    }
    return `${escapeHtml(prefix)}<ruby>${escapeHtml(kanjiCore)}<rt>${escapeHtml(readCore)}</rt></ruby>${escapeHtml(suffix)}${escapeHtml(trailingPunct)}`;
  }

  // Safely highlight target word in example HTML with soft sakura underline without breaking <ruby> tags
  function highlightQuizTargetInExample(exampleHtml, rawWord, rawReading = '') {
    if (!exampleHtml) return '';
    const safeHtml = formatRubyHtml(exampleHtml);
    if (!rawWord) return safeHtml;
    const tokens = tokenizeQuizRubyHtml(safeHtml);
    const spans = findQuizTargetSpansInTokens(tokens, rawWord, rawReading);
    if (spans.length === 0) return safeHtml;
    return renderQuizTokenSpans(tokens, spans, seg => `<span class="quiz-target-underline">${seg}</span>`);
  }

  let isQuizSessionActive = false;

  function applyQuizSupportToggleRow(isOn, iconId, badgeId, trackId, descId, descOn, descOff) {
    const ico = document.getElementById(iconId);
    const badge = document.getElementById(badgeId);
    const track = document.getElementById(trackId);
    const desc = document.getElementById(descId);
    if (ico) {
      ico.style.background = isOn ? '#EDF7F9' : '#F1F5F9';
      ico.style.color = isOn ? '#0F6B7D' : '#94A3B8';
    }
    if (badge) {
      badge.textContent = isOn ? 'ON' : 'OFF';
      badge.style.background = isOn ? '#EDF7F9' : '#F1F5F9';
      badge.style.color = isOn ? '#0F6B7D' : '#64748B';
    }
    if (track) {
      track.classList.toggle('is-on', isOn);
      track.classList.toggle('is-off', !isOn);
    }
    if (desc) desc.textContent = isOn ? descOn : descOff;
  }

  function updateMultilingualButtonUI() {
    const isJa = (currentLang === 'ja');
    const lbl = document.getElementById('multilingualToggleLabel');
    if (lbl) lbl.textContent = isJa ? 'ヒント表示' : 'Show Hints';
    applyQuizSupportToggleRow(
      isMultilingualEnabled,
      'quizHintsIconBox',
      'multilingualToggleText',
      'multilingualToggleTrack',
      'quizHintsDesc',
      isJa ? '例文訳・意味・カテゴリなどのヒントを表示します' : 'Shows translation, meaning & category hints',
      isJa ? 'ヒントを非表示にして実力チェックします' : 'Hidden — challenge yourself without hints'
    );
  }

  function updateQuizAutoPlayUI() {
    const isJa = (currentLang === 'ja');
    const lbl = document.getElementById('quizAutoPlayLabel');
    if (lbl) lbl.textContent = isJa ? '答えの単語・例文を自動再生' : 'Auto-Play Answer Audio (Word & Example)';
    applyQuizSupportToggleRow(
      isQuizAutoPlayEnabled,
      'quizAutoPlayIconBox',
      'quizAutoPlayBadge',
      'quizAutoPlayTrack',
      'quizAutoPlayDesc',
      isJa ? '答えを見た瞬間に「単語 → 例文」を自動で再生します' : 'Plays answer word & example automatically when answer appears',
      isJa ? '自動再生なし（音声ボタンを押したときだけ再生します）' : 'Manual only — plays only when you tap the speaker button'
    );
  }

  function updateQuizSetupFuriganaRowUI() {
    const isJa = (currentLang === 'ja');
    const lbl = document.getElementById('quizSetupFuriganaLabel');
    if (lbl) lbl.textContent = isJa ? 'ふりがな' : 'Furigana';
    applyQuizSupportToggleRow(
      isFuriganaEnabled,
      'quizFuriIconBox',
      'quizSetupFuriganaBadge',
      'quizSetupFuriganaTrack',
      'quizSetupFuriganaDesc',
      isJa ? '漢字の上にひらがなの読みを表示します' : 'Shows hiragana readings above kanji',
      isJa ? 'ふりがなを非表示にして漢字だけで挑戦します' : 'Kanji only — hides hiragana readings'
    );
  }

  function setQuizMode(mode) {
    currentQuizMode = (mode === 'test') ? 'test' : 'quiz';
    const btnModeQuiz = document.getElementById('btnModeQuiz');
    const btnModeTest = document.getElementById('btnModeTest');
    const testTypeContainer = document.getElementById('testTypeSelectorContainer');
    const quizBadgeTitle = document.getElementById('quizBadgeTitle');
    const activeCard = 'p-2.5 sm:p-3 rounded-xl border border-[#283655] bg-[#EEF2F8]/70 text-left transition cursor-pointer';
    const inactiveCard = 'p-2.5 sm:p-3 rounded-xl border border-[#D9DFEA] bg-white hover:border-[#94A3B8] text-left transition cursor-pointer';

    if (currentQuizMode === 'test') {
      if (btnModeQuiz) btnModeQuiz.className = inactiveCard;
      if (btnModeTest) btnModeTest.className = activeCard;
      if (testTypeContainer) testTypeContainer.classList.remove('hidden');
      if (quizBadgeTitle) quizBadgeTitle.textContent = (currentLang === 'ja') ? '実践テスト' : 'Practice Test';
    } else {
      if (btnModeQuiz) btnModeQuiz.className = activeCard;
      if (btnModeTest) btnModeTest.className = inactiveCard;
      if (testTypeContainer) testTypeContainer.classList.add('hidden');
      if (quizBadgeTitle) quizBadgeTitle.textContent = (currentLang === 'ja') ? '単語クイズ' : 'Review Quiz';
    }
  }

  function getFcFolderTitle(fc) {
    if (!fc) return '';
    if (currentLang === 'ja') return fc.title || '';
    return (fc.trans && fc.trans[currentLang]) || (fc.trans && fc.trans.en) || fc.title || '';
  }

  function getFcFolderCards(folderId) {
    const fc = FOLDER_CONFIGS.find(f => f.id === folderId);
    if (!fc) return [];
    if (Array.isArray(fc.range) && fc.range.length === 2) {
      return vocabList.filter(c => c && typeof c.section_num === 'number' && c.section_num >= fc.range[0] && c.section_num <= fc.range[1]);
    }
    return vocabList.filter(c => c && c.folder_id === folderId);
  }

  function getFcUnitsForFolder(folderId) {
    const cards = getFcFolderCards(folderId);
    const map = new Map();
    cards.forEach(c => {
      const sn = c.section_num;
      if (sn === undefined || sn === null) return;
      if (!map.has(sn)) {
        const title = (typeof getBilingualSectionTitle === 'function')
          ? getBilingualSectionTitle(sn, c.section_title || `Unit ${sn}`, currentLang)
          : (c.section_title || `Unit ${sn}`);
        map.set(sn, { section_num: sn, title: String(title || `Unit ${sn}`).trim(), count: 0 });
      }
      map.get(sn).count++;
    });
    return Array.from(map.values()).sort((a, b) => a.section_num - b.section_num);
  }

  function getFcUnifiedMylistItems() {
    if (window.UserProgress && typeof window.UserProgress.getUnifiedMylist === 'function') {
      try {
        const list = window.UserProgress.getUnifiedMylist();
        if (Array.isArray(list)) return list;
      } catch (e) {}
    }
    return getMylistCards().map(c => ({
      id: c.id,
      cardId: c.id,
      word: c.word || '',
      reading: c.reading || '',
      meaning: getBilingualMeaning(c.meaning, currentLang, c.word),
      level: c.category || 'フラッシュカード',
      exampleJa: (c.example && c.example.ja) || '',
      exampleNative: (c.example && (c.example[currentLang] || c.example.en)) || '',
      category: 'flashcard',
      subTag: 'フラッシュカード',
      status: knownSet.has(c.id) ? 'known' : 'review',
      folderId: mylistCardFolderMap[c.id] || 'folder_class_words',
      folderName: '授業で習った言葉',
      askTeacher: false,
      isWrong: false,
      addedAt: c.createdAt || '',
      savedDate: c.createdAt ? fcLocalYmd(c.createdAt) : ''
    }));
  }

  function resolveUnifiedItemToPlayableCard(item) {
    if (!item) return null;
    const byId = (item.cardId && getCardById(item.cardId)) || (item.id && getCardById(item.id));
    if (byId && !isStubCard(byId)) return byId;
    const cleanW = String(item.word || '').trim();
    if (cleanW) {
      const byWord = vocabList.find(c => c && c.word === cleanW) || getMylistCards().find(c => c && c.word === cleanW);
      if (byWord && !isStubCard(byWord)) return byWord;
    }
    return {
      id: item.cardId || item.id || `ml_${cleanW}`,
      word: cleanW,
      reading: item.reading || cleanW,
      category: item.folderName || item.level || '授業で習った言葉',
      meaning: {
        ja: item.meaning || cleanW,
        en: item.meaning || cleanW,
        zh_TW: item.meaning || cleanW,
        zh_CN: item.meaning || cleanW,
        zh_HK: item.meaning || cleanW,
        ko: item.meaning || cleanW,
        fr: item.meaning || cleanW
      },
      example: {
        ja: item.exampleJa || '',
        en: item.exampleNative || ''
      },
      createdAt: item.addedAt || ''
    };
  }

  function getFcItemSavedDateKey(item) {
    if (!item) return '';
    if (item.savedDate && /^\d{4}-\d{2}-\d{2}$/.test(item.savedDate)) return item.savedDate;
    if (window.UserProgress && typeof window.UserProgress.toLocalDateKey === 'function') {
      const k = window.UserProgress.toLocalDateKey(item.addedAt);
      if (k) return k;
      if (typeof window.UserProgress.extractDateKeyFromId === 'function') {
        const ki = window.UserProgress.extractDateKeyFromId(item.id) || window.UserProgress.extractDateKeyFromId(item.cardId);
        if (ki) return ki;
      }
    }
    return item.addedAt ? fcLocalYmd(item.addedAt) : '';
  }

  function filterUnifiedItemsByNav(items, navType, navValue, jlptSub, jlptLevel) {
    let list = Array.isArray(items) ? items.slice() : [];
    if (navType === 'status') {
      if (navValue === 'review') list = list.filter(i => i.status !== 'known');
      else if (navValue === 'known') list = list.filter(i => i.status === 'known');
      else if (navValue === 'ask') list = list.filter(i => i.askTeacher);
      else if (navValue === 'wrong') list = list.filter(i => i.isWrong);
    } else if (navType === 'category') {
      list = list.filter(i => i.category === navValue);
      if (navValue === 'jlpt') {
        if (jlptSub && jlptSub !== 'all') list = list.filter(i => i.jlptSub === jlptSub);
        if (jlptLevel && jlptLevel !== 'all') list = list.filter(i => i.jlptLevel === jlptLevel);
      }
    } else if (navType === 'folder') {
      if (navValue && navValue !== 'all') list = list.filter(i => i.folderId === navValue);
    } else if (navType === 'date' && navValue) {
      list = list.filter(i => getFcItemSavedDateKey(i) === navValue);
    }
    return list;
  }

  function getQuizSourcePoolForScope(scopeOverride) {
    const scope = scopeOverride || quizScope;
    if (scope === 'all') {
      return getAllowedQuizCards();
    } else if (scope === 'mylist') {
      const mlf = (quizScopeDetails && quizScopeDetails.mylistFilter) ? quizScopeDetails.mylistFilter : null;
      if (mlf && mlf.navType) {
        const filtered = filterUnifiedItemsByNav(getFcUnifiedMylistItems(), mlf.navType, mlf.navValue, mlf.jlptSub, mlf.jlptLevel);
        return filtered.map(resolveUnifiedItemToPlayableCard).filter(Boolean);
      }
      let starredCards = getMylistCards();
      if (activeMylistFolderId && activeMylistFolderId !== 'all') {
        starredCards = starredCards.filter(c => mylistCardFolderMap[c.id] === activeMylistFolderId);
      }
      return starredCards;
    } else if (scope === 'folder') {
      const folderId = (quizScopeDetails && quizScopeDetails.id) || currentFolder;
      const fcCards = getFcFolderCards(folderId);
      return fcCards.length > 0 ? fcCards : vocabList.filter(c => c.folder_id === folderId);
    } else {
      if (quizScopeDetails && quizScopeDetails.sectionNum !== undefined && quizScopeDetails.sectionNum !== null) {
        const unitCards = vocabList.filter(c => c && c.section_num === quizScopeDetails.sectionNum);
        if (unitCards.length > 0) return unitCards;
      }
      return (activeDeck && activeDeck.length >= 2) ? [...activeDeck] : getAllowedQuizCards();
    }
  }

  function getQuizScopeDisplayName() {
    const isJa = (currentLang === 'ja');
    if (quizScope === 'all') {
      return isJa ? '全単元シャッフル' : 'Shuffle All Units';
    } else if (quizScope === 'mylist') {
      if (quizScopeDetails && quizScopeDetails.title && quizScopeDetails.mylistFilter) {
        return quizScopeDetails.title;
      }
      const folderObj = mylistFolders.find(f => f.id === activeMylistFolderId);
      return folderObj ? `${isJa ? 'マイリスト' : 'My List'} · ${folderObj.name}` : (isJa ? 'マイリスト' : 'My List');
    } else if (quizScope === 'folder') {
      const fc = FOLDER_CONFIGS.find(f => f.id === ((quizScopeDetails && quizScopeDetails.id) || currentFolder));
      return fc ? getFcFolderTitle(fc) : (isJa ? 'フォルダ全体' : 'Entire Folder');
    } else {
      const activeName = document.getElementById('activeStudySectionName')?.textContent?.trim();
      if (quizScopeDetails && quizScopeDetails.title && quizScopeDetails.title !== '現在の単元' && quizScopeDetails.title !== '選択中スコープ') {
        return quizScopeDetails.title;
      }
      if (activeName && activeName !== 'Unit Name') return activeName;
      return isJa ? '現在の単元' : 'Current Unit';
    }
  }

  function populateQuizSetupPickers() {
    const catSel = document.getElementById('quizPickerCategorySelect');
    const unitSel = document.getElementById('quizPickerUnitSelect');
    if (!catSel || !unitSel) return;

    const isJa = (currentLang === 'ja');
    const unified = getFcUnifiedMylistItems();

    // Determine active category value
    let activeCatVal = 'folder_1';
    if (quizScope === 'mylist') {
      activeCatVal = 'mylist_group';
    } else if (quizScope === 'folder' && quizScopeDetails && quizScopeDetails.id) {
      activeCatVal = quizScopeDetails.id;
    } else {
      // Find which folder contains currentSection / quizScopeDetails.sectionNum
      const secNum = (quizScopeDetails && quizScopeDetails.sectionNum != null) ? quizScopeDetails.sectionNum : currentSection;
      const foundFc = FOLDER_CONFIGS.find(f => Array.isArray(f.range) && typeof secNum === 'number' && secNum >= f.range[0] && secNum <= f.range[1])
        || FOLDER_CONFIGS.find(f => f.id === currentFolder)
        || FOLDER_CONFIGS[0];
      if (foundFc) activeCatVal = foundFc.id;
    }

    // Populate Category Select (ZERO emojis, ZERO ★)
    const catOpts = FOLDER_CONFIGS.map(f => {
      const cnt = getFcFolderCards(f.id).length;
      const lbl = getFcFolderTitle(f);
      return `<option value="${escapeHtml(f.id)}">${escapeHtml(lbl)} (${cnt})</option>`;
    });
    catOpts.push(`<option value="mylist_group">${escapeHtml(isJa ? 'マイリスト・フォルダ・保存日' : 'My List / Folders / Saved Dates')} (${unified.length})</option>`);
    catSel.innerHTML = catOpts.join('');
    catSel.value = activeCatVal;

    // Populate Unit / Sub-list Select (ZERO emojis, ZERO ★)
    if (activeCatVal === 'mylist_group') {
      const mlOpts = [];
      const cntRev = unified.filter(i => i.status !== 'known').length;
      const cntKno = unified.filter(i => i.status === 'known').length;
      const cntAsk = unified.filter(i => i.askTeacher).length;
      const cntWrg = unified.filter(i => i.isWrong).length;
      mlOpts.push(`<option value="ml_status:all">${isJa ? 'マイリストすべて' : 'All My List'} (${unified.length})</option>`);
      mlOpts.push(`<option value="ml_status:review">${isJa ? 'あとで復習' : 'Review later'} (${cntRev})</option>`);
      mlOpts.push(`<option value="ml_status:known">${isJa ? '覚えた' : 'Learned'} (${cntKno})</option>`);
      if (cntAsk > 0) mlOpts.push(`<option value="ml_status:ask">${isJa ? '先生に聞く' : 'Ask Teacher'} (${cntAsk})</option>`);
      if (cntWrg > 0) mlOpts.push(`<option value="ml_status:wrong">${isJa ? '不正解' : 'Missed'} (${cntWrg})</option>`);

      const folders = (window.UserProgress && typeof window.UserProgress.getMylistFolders === 'function')
        ? window.UserProgress.getMylistFolders()
        : [{ id: 'folder_class_words', name: '授業で習った言葉' }];
      folders.forEach(f => {
        const fCnt = unified.filter(i => i.folderId === f.id).length;
        const fLbl = (!isJa && f.name === '授業で習った言葉') ? 'Class Vocabulary' : f.name;
        mlOpts.push(`<option value="ml_folder:${escapeHtml(f.id)}">${isJa ? 'フォルダ：' : 'Folder: '}${escapeHtml(fLbl)} (${fCnt})</option>`);
      });

      const dateCounts = {};
      unified.forEach(i => {
        const dk = getFcItemSavedDateKey(i);
        if (dk) dateCounts[dk] = (dateCounts[dk] || 0) + 1;
      });
      const mNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      Object.keys(dateCounts).sort().reverse().slice(0, 20).forEach(dk => {
        const [yy, mm, dd] = dk.split('-').map(Number);
        const dLbl = isJa ? `保存日：${mm}月${dd}日` : `Saved Date: ${mNames[mm - 1]} ${dd}`;
        mlOpts.push(`<option value="ml_date:${dk}">${escapeHtml(dLbl)} (${dateCounts[dk]})</option>`);
      });

      unitSel.innerHTML = mlOpts.join('');
      const mlf = (quizScopeDetails && quizScopeDetails.mylistFilter) ? quizScopeDetails.mylistFilter : null;
      let targetVal = 'ml_status:all';
      if (mlf && mlf.navType === 'status') targetVal = `ml_status:${mlf.navValue}`;
      else if (mlf && mlf.navType === 'folder') targetVal = `ml_folder:${mlf.navValue}`;
      else if (mlf && mlf.navType === 'date') targetVal = `ml_date:${mlf.navValue}`;
      else if (activeMylistFolderId && activeMylistFolderId !== 'all') targetVal = `ml_folder:${activeMylistFolderId}`;
      if (Array.from(unitSel.options).some(o => o.value === targetVal)) {
        unitSel.value = targetVal;
      }
    } else {
      const folderCards = getFcFolderCards(activeCatVal);
      const units = getFcUnitsForFolder(activeCatVal);
      const uOpts = [
        `<option value="folder_all:${escapeHtml(activeCatVal)}">${isJa ? 'このフォルダ全体' : 'All in this folder'} (${folderCards.length})</option>`
      ];
      units.forEach(u => {
        uOpts.push(`<option value="unit:${u.section_num}">${escapeHtml(u.title)} (${u.count})</option>`);
      });
      unitSel.innerHTML = uOpts.join('');

      if (quizScope === 'folder') {
        unitSel.value = `folder_all:${activeCatVal}`;
      } else {
        const secNum = (quizScopeDetails && quizScopeDetails.sectionNum != null) ? quizScopeDetails.sectionNum : currentSection;
        const unitVal = `unit:${secNum}`;
        if (Array.from(unitSel.options).some(o => o.value === unitVal)) {
          unitSel.value = unitVal;
        }
      }
    }
  }

  function updateQuizSetupUI() {
    const isJa = (currentLang === 'ja');
    setQuizMode(currentQuizMode);
    updateMultilingualButtonUI();
    updateQuizAutoPlayUI();
    updateQuizSetupFuriganaRowUI();
    populateQuizSetupPickers();

    const curPool = getQuizSourcePoolForScope(quizScope === 'folder' ? 'folder' : 'current');
    const myPool = getQuizSourcePoolForScope('mylist');
    const allPool = getQuizSourcePoolForScope('all');
    const activePool = getQuizSourcePoolForScope(quizScope);

    const curCountEl = document.getElementById('quizScopeCurrentCount');
    const myCountEl = document.getElementById('quizScopeMylistCount');
    const allCountEl = document.getElementById('quizScopeAllCount');
    if (curCountEl) curCountEl.textContent = isJa ? `${curPool.length}語` : `${curPool.length}`;
    if (myCountEl) myCountEl.textContent = isJa ? `${myPool.length}語` : `${myPool.length}`;
    if (allCountEl) allCountEl.textContent = isJa ? `${allPool.length}語` : `${allPool.length}`;

    const scopeLabel = getQuizScopeDisplayName();
    const prefixEl = document.getElementById('quizScopePrefixLabel');
    const nameEl = document.getElementById('quizScopeSummaryName');
    const countPillEl = document.getElementById('quizScopeCountPill');
    const summaryBadge = document.getElementById('quizScopeSummaryBadge');
    const isUnitScope = (quizScope === 'current' || quizScope === 'folder');
    const prefixTxt = isJa
      ? (isUnitScope ? '現在選択中の単元 →' : '現在選択中の範囲 →')
      : (isUnitScope ? 'Selected Unit →' : 'Selected Scope →');
    const countTxt = isJa ? `${activePool.length}語` : `${activePool.length}`;
    if (prefixEl && nameEl) {
      prefixEl.textContent = prefixTxt;
      nameEl.textContent = countPillEl ? scopeLabel : (isJa ? `${scopeLabel}（${activePool.length}語）` : `${scopeLabel} (${activePool.length})`);
      if (countPillEl) countPillEl.textContent = countTxt;
    } else if (summaryBadge) {
      summaryBadge.textContent = `${prefixTxt} ${scopeLabel} (${activePool.length})`;
    }
    const sessionScopeEl = document.getElementById('quizSessionScopeLabel');
    if (sessionScopeEl) sessionScopeEl.textContent = scopeLabel;

    // Highlight active scope card
    const btnCur = document.getElementById('btnQuizScopeCurrent');
    const btnMy = document.getElementById('btnQuizScopeMylist');
    const btnAll = document.getElementById('btnQuizScopeAll');
    const activeScopeCls = 'py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-xl border border-[#283655] bg-[#EEF2F8]/70 text-center transition cursor-pointer';
    const inactiveScopeCls = 'py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-xl border border-[#D9DFEA] bg-white hover:border-[#94A3B8] text-center transition cursor-pointer';
    if (btnCur) btnCur.className = (quizScope === 'current' || quizScope === 'folder') ? activeScopeCls : inactiveScopeCls;
    if (btnMy) btnMy.className = (quizScope === 'mylist') ? activeScopeCls : inactiveScopeCls;
    if (btnAll) btnAll.className = (quizScope === 'all') ? activeScopeCls : inactiveScopeCls;

    // Highlight active count button
    document.querySelectorAll('.quiz-count-btn').forEach(b => {
      const val = b.getAttribute('data-count');
      const isSelected = (val === 'all' && quizQuestionLimit >= 9999) || (val !== 'all' && Number(val) === quizQuestionLimit);
      b.className = isSelected
        ? 'quiz-count-btn active py-2 sm:py-2.5 px-1.5 rounded-xl border border-[#283655] bg-[#283655] text-white text-xs sm:text-sm font-semibold text-center transition cursor-pointer'
        : 'quiz-count-btn py-2 sm:py-2.5 px-1.5 rounded-xl border border-[#D9DFEA] bg-white text-[#1E1F26] hover:border-[#94A3B8] text-xs sm:text-sm font-semibold text-center transition cursor-pointer';
    });

    // Update Start CTA label
    const startLabel = document.getElementById('btnStartQuizSessionLabel');
    if (startLabel) {
      const effCount = (quizQuestionLimit >= 9999) ? activePool.length : Math.min(activePool.length, quizQuestionLimit);
      if (quizQuestionLimit >= 9999) {
        startLabel.textContent = isJa ? `スタート（全${effCount}問）` : `Start (All ${effCount})`;
      } else {
        startLabel.textContent = isJa ? `スタート（${effCount}問）` : `Start (${effCount})`;
      }
    }
  }

  function showQuizSetup() {
    isQuizSessionActive = false;
    const setupEl = document.getElementById('quizSetupPanel');
    const sessionEl = document.getElementById('quizSessionPanel');
    if (setupEl) setupEl.classList.remove('hidden');
    if (sessionEl) {
      sessionEl.classList.add('hidden');
      sessionEl.classList.remove('flex');
    }
    updateQuizSetupUI();
    if (window.lucide && setupEl) lucide.createIcons({ root: setupEl });
  }

  function showQuizSession() {
    isQuizSessionActive = true;
    const setupEl = document.getElementById('quizSetupPanel');
    const sessionEl = document.getElementById('quizSessionPanel');
    if (setupEl) setupEl.classList.add('hidden');
    if (sessionEl) {
      sessionEl.classList.remove('hidden');
      sessionEl.classList.add('flex');
    }
    if (window.lucide && sessionEl) lucide.createIcons({ root: sessionEl });
  }

  function getEffectiveQuizLimit() {
    if (quizQuestionLimit === 'all' || quizQuestionLimit >= 9999) {
      return quizPool.length;
    }
    return Math.min(quizPool.length, quizQuestionLimit);
  }

  // --- Allowed Quiz Vocabulary Pool (生徒マイリスト + 全員共有単語のみ) ---
  function getAllowedQuizCards() {
    const currentId = currentStudent ? currentStudent.id : 'guest';
    const isTeacher = !!(currentStudent && (currentStudent.id === 'haku' || currentStudent.id === 'admin'));

    return vocabList.filter(c => {
      if (!c || isStubCard(c) || isCorruptedCard(c)) return false;
      // 1. マイリストに入っている単語は生徒本人の学習対象なので最優先で含める！
      if (mylistSet && mylistSet.has(c.id)) return true;
      // 2. 先生ログイン中は全単語対象
      if (isTeacher) return true;
      // 3. 全員共有単語（seedカード、または studentId が未設定 / 'all' の単語）
      if (!c.studentId || c.studentId === 'all') return true;
      // 4. 自分自身の生徒ID宛ての単語
      if (currentId !== 'guest' && c.studentId === currentId) return true;
      // 5. それ以外の生徒専用カード（他の生徒専用カード）は絶対に除外！
      return false;
    });
  }
  let quizScope = 'current'; // 'current', 'folder', 'mylist', 'all'
  let quizScopeDetails = { type: 'current', id: null, title: '現在の単元' };

  function startQuizWithScope(type, id = null, title = '') {
    quizScope = type;
    quizScopeDetails = { type, id, title: title || '現在の単元' };
    switchView('quiz');
    showQuizSetup();
  }

  function startQuiz() {
    setQuizMode(currentQuizMode);
    updateQuizSetupUI();
    let sourcePool = getQuizSourcePoolForScope(quizScope);
    if (currentQuizMode === 'test' && currentTestSubtype === 'fillblank') {
      const fillable = sourcePool.filter(canCardBeFillBlank);
      if (fillable.length >= 2) sourcePool = fillable;
    }

    if (sourcePool.length < 2) {
      showQuizSession();
      const qCard = document.getElementById('quizQuestionCard');
      if (qCard) qCard.classList.add('hidden');
      const preBar = document.getElementById('quizPreAnswerBar');
      if (preBar) preBar.classList.add('hidden');
      const fbBox = document.getElementById('quizFeedbackBox');
      if (fbBox) fbBox.classList.add('hidden');
      const container = document.getElementById('quizChoicesContainer');
      if (container) {
        container.className = 'w-full select-text';
        container.innerHTML = `
          <div class="bg-white rounded-2xl border border-[#D9DFEA] text-center py-10 px-5 text-[#64748B] text-xs space-y-3">
            <p class="font-semibold text-[#1E1F26] text-sm">${currentLang === 'ja' ? 'テストを始めるには2語以上必要です' : 'At least 2 words are required to start a test.'}</p>
            <button type="button" id="btnQuizNotEnoughBack" class="px-4 py-2 rounded-xl bg-white hover:bg-[#EEF2F8] border border-[#C0CCE0] text-[#283655] font-semibold text-xs transition cursor-pointer">${currentLang === 'ja' ? '設定に戻る' : 'Back to Setup'}</button>
          </div>
        `;
        const backBtn = document.getElementById('btnQuizNotEnoughBack');
        if (backBtn) backBtn.addEventListener('click', showQuizSetup);
      }
      return;
    }

    // Shuffle cards for quiz pool (満遍なくシャッフル & 全問シャッフル)
    if (quizScope === 'all' && quizQuestionLimit < 9999 && sourcePool.length > quizQuestionLimit) {
      const groups = new Map();
      sourcePool.forEach(c => {
        const key = c.folder_id || c.section || 'default';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(c);
      });
      const shuffledGroups = new Map();
      groups.forEach((cards, key) => shuffledGroups.set(key, shuffleArray(cards)));
      const groupKeys = shuffleArray(Array.from(shuffledGroups.keys()));
      const picked = [];
      while (picked.length < quizQuestionLimit && groupKeys.length > 0) {
        const currentRound = shuffleArray([...groupKeys]);
        let added = 0;
        for (const k of currentRound) {
          if (picked.length >= quizQuestionLimit) break;
          const list = shuffledGroups.get(k);
          if (list && list.length > 0) {
            picked.push(list.pop());
            added++;
          }
        }
        if (added === 0) break;
      }
      quizPool = shuffleArray(picked);
    } else {
      quizPool = shuffleArray(sourcePool);
    }
    quizIndex = 0;
    quizScore = 0;
    showQuizSession();
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const effectiveLimit = getEffectiveQuizLimit();
    if (quizIndex >= effectiveLimit) {
      showQuizFinished();
      return;
    }

    quizCurrentQuestion = quizPool[quizIndex];
    const scoreBadge = document.getElementById('quizScoreBadge');
    if (scoreBadge) scoreBadge.textContent = `${quizIndex + 1} / ${effectiveLimit}`;
    const progressBar = document.getElementById('quizProgressBar');
    if (progressBar) {
      const pct = Math.max(4, Math.round(((quizIndex + 1) / Math.max(1, effectiveLimit)) * 100));
      progressBar.style.width = `${pct}%`;
    }
    const sessionScopeEl = document.getElementById('quizSessionScopeLabel');
    if (sessionScopeEl) sessionScopeEl.textContent = getQuizScopeDisplayName();

    updateMultilingualButtonUI();

    const meaning = getBilingualMeaning(quizCurrentQuestion.meaning, currentLang);
    const isJa = (currentLang === 'ja');

    const qCard = document.getElementById('quizQuestionCard');
    if (qCard) qCard.classList.remove('hidden');
    const promptEl = document.getElementById('quizQuestionPrompt');
    const textEl = document.getElementById('quizQuestionText');
    const hintEl = document.getElementById('quizQuestionHint');
    const typeBadgeContainer = document.getElementById('quizQuestionTypeBadgeContainer');
    const typeBadge = document.getElementById('quizQuestionTypeBadge');
    const sentenceBox = document.getElementById('quizSentenceBox');
    const sentenceText = document.getElementById('quizSentenceText');
    const sentenceTrans = document.getElementById('quizSentenceTrans');
    const container = document.getElementById('quizChoicesContainer');
    if (container) {
      container.className = 'grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 select-text';
      container.innerHTML = '';
    }

    const preAnswerBar = document.getElementById('quizPreAnswerBar');
    if (preAnswerBar) preAnswerBar.classList.remove('hidden');

    const feedbackBox = document.getElementById('quizFeedbackBox');
    if (feedbackBox) feedbackBox.classList.add('hidden');
    const feedbackDetail = document.getElementById('quizFeedbackDetail');
    if (feedbackDetail) {
      feedbackDetail.classList.add('hidden');
      feedbackDetail.innerHTML = '';
    }
    const exampleCard = document.getElementById('quizExampleCard');
    if (exampleCard) exampleCard.classList.add('hidden');
    const exampleTransBox = document.getElementById('quizExampleTransBox');
    if (exampleTransBox) exampleTransBox.classList.add('hidden');
    const exTransBtn = document.getElementById('btnQuizExampleTrans');
    if (exTransBtn) exTransBtn.setAttribute('aria-expanded', 'false');
    const exChevron = document.getElementById('iconQuizExampleTransChevron');
    if (exChevron) exChevron.style.transform = 'rotate(0deg)';

    const btnNext = document.getElementById('btnQuizNext');
    if (btnNext) {
      btnNext.disabled = true;
      btnNext.classList.remove('hidden');
    }

    let hasAnsweredThisQuestion = false;

    // Determine Question Type
    const isTestMode = (currentQuizMode === 'test');
    let chosenTestType = isTestMode ? currentTestSubtype : 'quiz';
    const baseVerb = getBaseVerbFromConjugated(quizCurrentQuestion.word, quizCurrentQuestion.category);
    const hasVerbConjugation = !!(baseVerb && (baseVerb !== quizCurrentQuestion.word || (quizCurrentQuestion.category && (quizCurrentQuestion.category.includes('動詞') || quizCurrentQuestion.category.includes('form') || quizCurrentQuestion.category.includes('形')))));

    if (isTestMode) {
      if (chosenTestType === 'all') {
        chosenTestType = (hasVerbConjugation && Math.random() < 0.5) ? 'conjugation' : 'fillblank';
      }
      if (chosenTestType === 'conjugation' && !hasVerbConjugation) {
        chosenTestType = 'fillblank';
      }
    }

    let choices = [];
    const exObj = quizCurrentQuestion.example || {};
    const exTransResolved = exObj[currentLang] || exObj.en || exObj.zh_TW || exObj.ko || '';
    const maskedFillBlankHtml = (isTestMode && chosenTestType === 'fillblank')
      ? maskTargetWordInSentence(exObj.ja || '', quizCurrentQuestion.word, quizCurrentQuestion.reading || '')
      : '';
    // Absolute safety net: NEVER show an unmasked sentence as a Fill-in-the-blank question
    if (isTestMode && chosenTestType === 'fillblank' && !maskedFillBlankHtml.includes('quiz-blank-slot')) {
      chosenTestType = 'quiz';
    }
    currentQuestionMeta = {
      mode: currentQuizMode,
      type: chosenTestType,
      baseWord: baseVerb || quizCurrentQuestion.word,
      targetCard: quizCurrentQuestion,
      bilingualMeaning: meaning,
      sentenceHtml: exObj.ja || '',
      sentenceTrans: exTransResolved
    };

    if (isTestMode && chosenTestType === 'fillblank') {
      // ===== TYPE A: 例文 穴埋めテスト =====
      if (typeBadgeContainer) {
        typeBadgeContainer.classList.remove('hidden');
        if (typeBadge) typeBadge.textContent = isJa ? 'A: 例文 穴埋め' : 'A: Fill-in-the-blank';
      }
      if (sentenceBox) {
        sentenceBox.classList.remove('hidden');
        if (sentenceText) sentenceText.innerHTML = maskedFillBlankHtml;
        if (sentenceTrans) {
          if (isMultilingualEnabled && currentQuestionMeta.sentenceTrans) {
            let transText = currentQuestionMeta.sentenceTrans.replace(/<br\s*\/?>/gi, '<br/>');
            transText = transText.replace(/\([ぁ-んァ-ヶ一-龥]+\)/g, '_____');
            const { exact: transTargets } = expandQuizTargetVariants(quizCurrentQuestion.word || '');
            for (const tw of transTargets) {
              if (tw.length >= 2) {
                transText = transText.replace(new RegExp(escapeRegex(tw), 'g'), '_____');
              }
            }
            if (quizCurrentQuestion.reading) {
              const cleanRead = String(quizCurrentQuestion.reading).replace(/^[〜~～]+|[〜~～]+$/g, '').trim();
              if (cleanRead.length >= 2) {
                transText = transText.replace(new RegExp(escapeRegex(cleanRead), 'g'), '_____');
              }
            }
            sentenceTrans.innerHTML = transText;
            sentenceTrans.classList.remove('hidden');
          } else {
            sentenceTrans.classList.add('hidden');
          }
        }
      }

      if (promptEl) promptEl.textContent = isJa ? '空欄に入る言葉を選んでください' : 'Select the word/form that fits the blank';
      if (textEl) {
        textEl.className = 'my-1 text-center select-text font-jp';
        if (hasVerbConjugation && currentQuestionMeta.baseWord !== quizCurrentQuestion.word) {
          textEl.innerHTML = `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2F8] text-xs font-semibold text-[#283655]">変化させる動詞：「${escapeHtml(currentQuestionMeta.baseWord)}」${isMultilingualEnabled ? ` (${escapeHtml(meaning)})` : ''}</span>`;
        } else if (isMultilingualEnabled) {
          textEl.innerHTML = `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#E5EAF2] text-xs font-medium text-[#4D648D]">ヒント：${escapeHtml(meaning)}</span>`;
        } else {
          textEl.innerHTML = '';
        }
      }
      if (hintEl) hintEl.textContent = isMultilingualEnabled ? (quizCurrentQuestion.category || '') : '';

      if (hasVerbConjugation) {
        const conj = conjugateJapaneseVerb(currentQuestionMeta.baseWord, quizCurrentQuestion.reading, quizCurrentQuestion.category);
        if (conj) {
          const maskedSurface = extractMaskedSurfaceInSentence(exObj.ja || '', quizCurrentQuestion.word, quizCurrentQuestion.reading || '');
          const expectedFillWord = (maskedSurface && maskedSurface.length >= 2) ? maskedSurface : quizCurrentQuestion.word;
          currentQuestionMeta.expectedWord = expectedFillWord;
          const isExactCardWord = (expectedFillWord === quizCurrentQuestion.word);
          const formCandidates = [
            { id: isExactCardWord ? quizCurrentQuestion.id : 'f_expected', word: expectedFillWord, reading: isExactCardWord ? (quizCurrentQuestion.reading || '') : '', meaning: quizCurrentQuestion.meaning, formLabel: '正解' },
            { id: 'f_masu', word: conj.masu, reading: '', meaning: { en: 'masu-form' }, formLabel: 'ます形' },
            { id: 'f_nai', word: conj.nai, reading: '', meaning: { en: 'nai-form' }, formLabel: 'ない形' },
            { id: 'f_te', word: conj.te, reading: '', meaning: { en: 'te-form' }, formLabel: 'て形' },
            { id: 'f_ta', word: conj.ta, reading: '', meaning: { en: 'ta-form' }, formLabel: 'た形' },
            { id: 'f_dict', word: conj.dict, reading: '', meaning: { en: 'dictionary-form' }, formLabel: '辞書形' },
            { id: 'f_pot', word: conj.pot, reading: '', meaning: { en: 'potential-form' }, formLabel: '可能形' }
          ];
          const uniqueWords = new Set([expectedFillWord]);
          const selectedForms = [formCandidates[0]];
          formCandidates.slice(1).forEach(fc => {
            if (fc.word && !uniqueWords.has(fc.word) && selectedForms.length < 4) {
              uniqueWords.add(fc.word);
              selectedForms.push(fc);
            }
          });
          choices = shuffleArray(selectedForms);
        }
      }
      if (choices.length < 4) {
        choices = fillQuizChoicesToFour(choices, quizCurrentQuestion);
      }

    } else if (isTestMode && chosenTestType === 'conjugation') {
      // ===== TYPE B: 活用・文法変換テスト =====
      if (typeBadgeContainer) {
        typeBadgeContainer.classList.remove('hidden');
        if (typeBadge) typeBadge.textContent = isJa ? 'B: 活用・文法' : 'B: Conjugation';
      }
      if (sentenceBox) sentenceBox.classList.add('hidden');

      const conj = conjugateJapaneseVerb(currentQuestionMeta.baseWord, quizCurrentQuestion.reading, quizCurrentQuestion.category);
      const catStr = String(quizCurrentQuestion.category || '');
      let targetFormName = 'ます形';
      let expectedConjWord = conj ? conj.masu : quizCurrentQuestion.word;
      let wrongPattern = currentQuestionMeta.baseWord + 'ます';

      if (catStr.includes('てform') || catStr.includes('て形') || (currentQuestionMeta.baseWord !== quizCurrentQuestion.word && (quizCurrentQuestion.word.endsWith('て') || quizCurrentQuestion.word.endsWith('で')))) {
        targetFormName = 'て形';
        expectedConjWord = conj ? conj.te : quizCurrentQuestion.word;
        wrongPattern = currentQuestionMeta.baseWord.slice(0, -1) + 'りて';
      } else if (catStr.includes('たform') || catStr.includes('た形') || (currentQuestionMeta.baseWord !== quizCurrentQuestion.word && (quizCurrentQuestion.word.endsWith('た') || quizCurrentQuestion.word.endsWith('だ')))) {
        targetFormName = 'た形（過去）';
        expectedConjWord = conj ? conj.ta : quizCurrentQuestion.word;
        wrongPattern = currentQuestionMeta.baseWord.slice(0, -1) + 'りた';
      } else if (catStr.includes('可能形') || (conj && quizCurrentQuestion.word === conj.pot && currentQuestionMeta.baseWord !== quizCurrentQuestion.word)) {
        targetFormName = '可能形（できる）';
        expectedConjWord = conj ? conj.pot : quizCurrentQuestion.word;
        wrongPattern = currentQuestionMeta.baseWord + 'られる';
      } else if (catStr.includes('ないform') || catStr.includes('ない形') || (currentQuestionMeta.baseWord !== quizCurrentQuestion.word && quizCurrentQuestion.word.endsWith('ない'))) {
        targetFormName = 'ない形（否定）';
        expectedConjWord = conj ? conj.nai : quizCurrentQuestion.word;
        wrongPattern = currentQuestionMeta.baseWord + 'ない';
      } else {
        targetFormName = 'ます形';
        expectedConjWord = conj ? conj.masu : quizCurrentQuestion.word;
        wrongPattern = currentQuestionMeta.baseWord + 'ます';
      }
      if (wrongPattern === expectedConjWord) {
        wrongPattern = currentQuestionMeta.baseWord + 'り';
      }
      currentQuestionMeta.formName = targetFormName;
      currentQuestionMeta.expectedWord = expectedConjWord;

      if (promptEl) promptEl.textContent = isJa ? '指定された活用形を選んでください' : 'Select the requested verb form';
      if (textEl) {
        textEl.className = 'my-1 text-center select-text font-jp';
        textEl.innerHTML = `
          <div class="flex flex-col items-center justify-center gap-1.5">
            <span class="text-lg sm:text-2xl font-semibold text-[#1E1F26]">「${escapeHtml(currentQuestionMeta.baseWord)}」</span>
            <span class="inline-flex items-center px-3 py-0.5 rounded-full bg-[#EDF8F4] border border-[#A7D7C7] text-[#2F7D69] text-xs font-semibold">${escapeHtml(targetFormName)}</span>
            ${isMultilingualEnabled ? `<span class="text-xs text-[#64748B]">${escapeHtml(meaning)}</span>` : ''}
          </div>
        `;
      }
      if (hintEl) hintEl.textContent = conj ? conj.group : (quizCurrentQuestion.category || '');

      if (conj) {
        const isOrigTarget = (expectedConjWord === quizCurrentQuestion.word);
        const poolOptions = [
          { id: isOrigTarget ? quizCurrentQuestion.id : 'f_expected', word: expectedConjWord, reading: isOrigTarget ? (quizCurrentQuestion.reading || '') : '', meaning: quizCurrentQuestion.meaning, formLabel: targetFormName },
          { id: 'f_wrong', word: wrongPattern, reading: '', meaning: { en: 'Incorrect form' }, formLabel: '誤答例' },
          { id: 'f_masu', word: conj.masu, reading: '', meaning: { en: 'masu-form' }, formLabel: 'ます形' },
          { id: 'f_te', word: conj.te, reading: '', meaning: { en: 'te-form' }, formLabel: 'て形' },
          { id: 'f_ta', word: conj.ta, reading: '', meaning: { en: 'ta-form' }, formLabel: 'た形' },
          { id: 'f_nai', word: conj.nai, reading: '', meaning: { en: 'nai-form' }, formLabel: 'ない形' },
          { id: 'f_dict', word: conj.dict, reading: '', meaning: { en: 'dict-form' }, formLabel: '辞書形' }
        ];
        const uniqueWords = new Set();
        const selectedForms = [];
        poolOptions.forEach(p => {
          if (p.word && !uniqueWords.has(p.word) && selectedForms.length < 4) {
            uniqueWords.add(p.word);
            selectedForms.push(p);
          }
        });
        choices = shuffleArray(selectedForms);
      }
      if (choices.length < 4) {
        choices = fillQuizChoicesToFour(choices, quizCurrentQuestion);
      }

    } else {
      // ===== STANDARD QUIZ: 単語・意味マッチ =====
      if (typeBadgeContainer) typeBadgeContainer.classList.add('hidden');
      if (sentenceBox) sentenceBox.classList.add('hidden');

      if (promptEl) promptEl.textContent = isJa ? '一致する日本語を選んでください' : 'Select the matching Japanese word';
      if (textEl) {
        let formTag = '';
        if (quizCurrentQuestion.category && quizCurrentQuestion.category.includes('ないform')) formTag = 'ない形';
        else if (quizCurrentQuestion.category && quizCurrentQuestion.category.includes('てform')) formTag = 'て形';
        else if (quizCurrentQuestion.category && quizCurrentQuestion.category.includes('可能形')) formTag = '可能形';
        renderAdaptiveQuizQuestionText(textEl, meaning || quizCurrentQuestion.word, formTag);
      }
      if (hintEl) {
        hintEl.textContent = (isMultilingualEnabled && quizCurrentQuestion.category) ? quizCurrentQuestion.category : '';
      }

      choices = fillQuizChoicesToFour([], quizCurrentQuestion);
    }

    const letters = ['A', 'B', 'C', 'D'];
    choices.forEach((card, idx) => {
      const cardMeaningText = getBilingualMeaning(card.meaning, currentLang) || card.formLabel || '';
      const rubyWordHtml = buildQuizRubyWord(card.word, card.reading);

      const btn = document.createElement('div');
      btn.className = 'quiz-choice-card px-3 py-2.5 sm:px-4 sm:py-3.5 rounded-xl sm:rounded-2xl border-[1.5px] border-[#D9DFEA] hover:border-[#4D648D] hover:bg-[#FAFBFD] bg-white text-[#1E1F26] text-left transition flex items-center justify-between gap-2 cursor-pointer select-text';
      btn.setAttribute('role', 'button');
      btn.setAttribute('tabindex', '0');
      btn.setAttribute('data-choice-idx', String(idx));
      btn.setAttribute('data-card-id', card.id || card.word);
      btn.setAttribute('data-card-word', card.word);

      btn.innerHTML = `
        <div class="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <span class="choice-letter-badge w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#EEF2F8] text-[#4D648D] text-[11px] sm:text-xs font-semibold flex items-center justify-center shrink-0">${letters[idx] || (idx + 1)}</span>
          <div class="min-w-0">
            <div class="choice-word text-[15px] sm:text-[17px] leading-[1.65] sm:leading-[1.95] font-semibold tracking-normal select-text font-jp">${rubyWordHtml}</div>
            <div class="choice-meaning-panel hidden quiz-animate-soft text-[11px] sm:text-xs leading-tight mt-0.5 text-[#64748B] select-text">${escapeHtml(cardMeaningText)}</div>
          </div>
        </div>
        <div class="choice-action-row flex items-center gap-1.5 shrink-0">
          <button type="button" class="btn-choice-tts hidden w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white hover:bg-[#EEF2F8] border border-[#DCE3EE] text-[#4D648D] hover:text-[#283655] flex items-center justify-center transition cursor-pointer" title="音声を聞く">
            <i data-lucide="volume-2" class="w-3.5 h-3.5"></i>
          </button>
          <span class="choice-badge-indicator flex items-center shrink-0"></span>
        </div>
      `;
      if (window.lucide) lucide.createIcons({ root: btn });

      // Post-answer TTS Audio
      const ttsBtn = btn.querySelector('.btn-choice-tts');
      if (ttsBtn) {
        ttsBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          speakJapanese(card);
        });
      }

      // Card click
      btn.addEventListener('click', () => {
        if (!hasAnsweredThisQuestion) {
          hasAnsweredThisQuestion = true;
          handleQuizAnswer(card, btn, container, choices);
        } else {
          speakJapanese(card);
        }
      });

      container.appendChild(btn);
    });
  }

  function handleQuizAnswer(selectedCard, clickedBtn, container, choices) {
    const isJa = (currentLang === 'ja');
    const preAnswerBar = document.getElementById('quizPreAnswerBar');
    if (preAnswerBar) preAnswerBar.classList.add('hidden');

    const feedbackBox = document.getElementById('quizFeedbackBox');
    if (feedbackBox) feedbackBox.classList.remove('hidden');

    const expectedAnswerWord = (currentQuestionMeta && currentQuestionMeta.expectedWord) || quizCurrentQuestion.word;
    const isCorrect = (selectedCard.word === expectedAnswerWord)
      || (expectedAnswerWord === quizCurrentQuestion.word && selectedCard.id === quizCurrentQuestion.id);
    const allCards = container.querySelectorAll('.quiz-choice-card');

    // Reveal meaning & audio button on ALL 4 choice cards with gentle pastel styling
    allCards.forEach(cardEl => {
      const cWord = cardEl.getAttribute('data-card-word');
      const isTarget = (cWord === expectedAnswerWord);
      const isChosenWrong = (cardEl === clickedBtn && !isCorrect);

      const panel = cardEl.querySelector('.choice-meaning-panel');
      if (panel) panel.classList.remove('hidden');

      const ttsBtn = cardEl.querySelector('.btn-choice-tts');
      if (ttsBtn) ttsBtn.classList.remove('hidden');

      const letterBadge = cardEl.querySelector('.choice-letter-badge');
      const indicator = cardEl.querySelector('.choice-badge-indicator');

      cardEl.classList.remove('border-[#D9DFEA]', 'hover:border-[#4D648D]', 'hover:bg-[#FAFBFD]', 'bg-white', 'text-[#1E1F26]', 'cursor-pointer');
      cardEl.classList.add('cursor-default');

      if (isTarget) {
        // やさしい淡いミントグリーン
        cardEl.classList.add('bg-[#EDF8F4]', 'border-[#8EC8B5]', 'text-[#225C4D]');
        if (letterBadge) letterBadge.className = 'choice-letter-badge w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#5FA894] text-white text-[11px] sm:text-xs font-semibold flex items-center justify-center shrink-0';
        if (panel) panel.className = 'choice-meaning-panel quiz-animate-soft text-[11px] sm:text-xs leading-tight mt-0.5 text-[#2F7D69] font-medium select-text';
        if (indicator) {
          indicator.innerHTML = '<span class="w-5 h-5 rounded-full bg-[#5FA894] text-white flex items-center justify-center shrink-0"><i data-lucide="check" class="w-3 h-3"></i></span>';
        }
      } else if (isChosenWrong) {
        // やさしい淡いサクラピンク
        cardEl.classList.add('bg-[#FDF5F7]', 'border-[#E8AEB9]', 'text-[#8F4355]');
        if (letterBadge) letterBadge.className = 'choice-letter-badge w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#D98899] text-white text-[11px] sm:text-xs font-semibold flex items-center justify-center shrink-0';
        if (panel) panel.className = 'choice-meaning-panel quiz-animate-soft text-[11px] sm:text-xs leading-tight mt-0.5 text-[#B8596E] font-medium select-text';
        if (indicator) {
          indicator.innerHTML = '<span class="w-5 h-5 rounded-full bg-[#D98899] text-white flex items-center justify-center shrink-0"><i data-lucide="x" class="w-3 h-3"></i></span>';
        }
      } else {
        // 正解以外の選択肢も意味がはっきり読める落ち着いた白
        cardEl.classList.add('bg-white', 'border-[#E5EAF2]', 'text-[#334155]');
        if (letterBadge) letterBadge.className = 'choice-letter-badge w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#F1F5F9] text-[#64748B] text-[11px] sm:text-xs font-semibold flex items-center justify-center shrink-0';
        if (panel) panel.className = 'choice-meaning-panel quiz-animate-soft text-[11px] sm:text-xs leading-tight mt-0.5 text-[#64748B] select-text';
      }
      if (window.lucide && indicator) lucide.createIcons({ root: indicator });
    });

    // Update Result Row (Soft pastel background + White-bg Navy "次の問題へ" button)
    const resultRow = document.getElementById('quizResultRow');
    const resultIcon = document.getElementById('quizResultIcon');
    const msgEl = document.getElementById('quizFeedbackMessage');
    const targetRubyHtml = (expectedAnswerWord === quizCurrentQuestion.word)
      ? buildQuizRubyWord(quizCurrentQuestion.word, quizCurrentQuestion.reading)
      : escapeHtml(expectedAnswerWord);

    if (isCorrect) {
      quizScore++;
      if (resultRow) resultRow.className = 'rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 border-[1.5px] flex items-center justify-between gap-2.5 bg-[#EDF8F4] border-[#A7D7C7]';
      if (resultIcon) {
        resultIcon.className = 'w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shrink-0 bg-[#5FA894] text-white';
        resultIcon.innerHTML = '<i data-lucide="check" class="w-3.5 h-3.5"></i>';
      }
      if (msgEl) {
        msgEl.className = 'text-xs sm:text-sm font-semibold truncate text-[#256656]';
        msgEl.textContent = isJa ? '正解です' : 'Correct';
      }
    } else {
      if (resultRow) resultRow.className = 'rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 border-[1.5px] flex items-center justify-between gap-2.5 bg-[#FDF5F7] border-[#EFC2CB]';
      if (resultIcon) {
        resultIcon.className = 'w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shrink-0 bg-[#D98899] text-white';
        resultIcon.innerHTML = '<i data-lucide="x" class="w-3.5 h-3.5"></i>';
      }
      if (msgEl) {
        msgEl.className = 'text-xs sm:text-sm font-semibold truncate text-[#9E495C]';
        msgEl.innerHTML = `${isJa ? '正解：' : 'Answer: '}${targetRubyHtml}`;
      }
      const wasQuizWordInMylist = mylistSet.has(quizCurrentQuestion.id);
      mylistSet.add(quizCurrentQuestion.id);
      saveMylistForCurrentStudent();
      if (!wasQuizWordInMylist && window.UserProgress && typeof window.UserProgress.updateMylistItemMeta === 'function') {
        window.UserProgress.updateMylistItemMeta(quizCurrentQuestion.word || quizCurrentQuestion.id, { addedAt: new Date().toISOString() });
      }
    }
    if (window.lucide && resultRow) lucide.createIcons({ root: resultRow });

    // Conjugation rule detail (Type B only)
    const detailEl = document.getElementById('quizFeedbackDetail');
    if (detailEl) {
      if (currentQuestionMeta && currentQuestionMeta.type === 'conjugation') {
        detailEl.innerHTML = `
          <div class="bg-white rounded-2xl border border-[#D9DFEA] px-3.5 py-2.5 text-xs text-[#4D648D] font-jp">
            <span class="px-2 py-0.5 rounded-md bg-[#EEF2F8] text-[#283655] text-[11px] font-semibold mr-2">活用</span>
            ${escapeHtml(currentQuestionMeta.baseWord)} → <span class="font-semibold text-[#225C4D]">${targetRubyHtml}</span>（${escapeHtml(currentQuestionMeta.formName || '')}）
          </div>
        `;
        detailEl.classList.remove('hidden');
      } else {
        detailEl.classList.add('hidden');
        detailEl.innerHTML = '';
      }
    }

    // Exact Reference-Style Example Row: [例文] Sentence... [🔊] [訳 ∨]
    const exampleCard = document.getElementById('quizExampleCard');
    const exampleJaEl = document.getElementById('quizExampleJa');
    const exampleTransBox = document.getElementById('quizExampleTransBox');
    const btnExTrans = document.getElementById('btnQuizExampleTrans');
    const exChevron = document.getElementById('iconQuizExampleTransChevron');

    const rawExampleJa = (currentQuestionMeta && currentQuestionMeta.sentenceHtml)
      ? currentQuestionMeta.sentenceHtml
      : (quizCurrentQuestion.example && quizCurrentQuestion.example.ja ? quizCurrentQuestion.example.ja : '');
    const rawExampleTrans = (currentQuestionMeta && currentQuestionMeta.sentenceTrans)
      ? currentQuestionMeta.sentenceTrans
      : '';

    if (exampleCard && exampleJaEl && rawExampleJa) {
      exampleJaEl.innerHTML = highlightQuizTargetInExample(rawExampleJa, quizCurrentQuestion.word, quizCurrentQuestion.reading || '');
      exampleCard.classList.remove('hidden');
      if (exampleTransBox) {
        exampleTransBox.classList.add('hidden');
        exampleTransBox.innerHTML = rawExampleTrans ? rawExampleTrans.replace(/<br\s*\/?>/gi, '<br/>') : '';
      }
      if (btnExTrans) {
        btnExTrans.setAttribute('aria-expanded', 'false');
        btnExTrans.classList.toggle('hidden', !rawExampleTrans);
      }
      if (exChevron) exChevron.style.transform = 'rotate(0deg)';
    } else if (exampleCard) {
      exampleCard.classList.add('hidden');
    }

    // 答え表示時の自動再生 ON/OFF（ON: 答えの単語 → 例文を連続再生 / OFF: ボタン押下時のみ）
    if (isQuizAutoPlayEnabled) {
      if (rawExampleJa) {
        speakJapaneseSequence(quizCurrentQuestion, rawExampleJa);
      } else {
        speakJapanese(quizCurrentQuestion);
      }
    }

    const btnNext = document.getElementById('btnQuizNext');
    if (btnNext) btnNext.disabled = false;
  }

  function showQuizFinished() {
    const isJa = (currentLang === 'ja');
    const total = Math.max(1, getEffectiveQuizLimit());
    const pct = Math.round((quizScore / total) * 100);

    const qCard = document.getElementById('quizQuestionCard');
    if (qCard) qCard.classList.add('hidden');
    const preBar = document.getElementById('quizPreAnswerBar');
    if (preBar) preBar.classList.add('hidden');
    const fbBox = document.getElementById('quizFeedbackBox');
    if (fbBox) fbBox.classList.add('hidden');

    const progressBar = document.getElementById('quizProgressBar');
    if (progressBar) progressBar.style.width = '100%';

    const container = document.getElementById('quizChoicesContainer');
    if (container) {
      container.className = 'w-full select-text';
      container.innerHTML = `
        <div class="bg-white rounded-2xl border border-[#D9DFEA] shadow-[0_6px_24px_rgba(40,54,85,0.05)] p-6 sm:p-8 text-center space-y-4">
          <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#EDF8F4] border border-[#A7D7C7] text-[#2F7D69] text-xl font-bold tabular-nums">
            ${pct}%
          </div>
          <div>
            <h4 class="text-lg font-bold text-[#1E1F26]">${isJa ? 'お疲れさまでした' : 'Quiz Completed'}</h4>
            <p class="text-sm text-[#4D648D] mt-1 tabular-nums">${isJa ? `正答数：${quizScore} / ${total} 問` : `Score: ${quizScore} / ${total}`}</p>
          </div>
          <div class="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button type="button" id="btnQuizBackSetupFinish" class="px-5 py-2.5 rounded-xl bg-white hover:bg-[#EEF2F8] border border-[#C0CCE0] hover:border-[#283655] text-[#283655] font-semibold text-sm transition cursor-pointer">
              ${isJa ? '設定に戻る' : 'Back to Setup'}
            </button>
            <button type="button" id="btnRestartQuiz" class="px-6 py-2.5 rounded-xl bg-[#283655] hover:bg-[#1E1F26] text-white font-semibold text-sm transition cursor-pointer">
              ${isJa ? 'もう一度挑戦' : 'Try Again'}
            </button>
          </div>
        </div>
      `;
      const btnRestart = document.getElementById('btnRestartQuiz');
      if (btnRestart) btnRestart.addEventListener('click', startQuiz);
      const btnBack = document.getElementById('btnQuizBackSetupFinish');
      if (btnBack) btnBack.addEventListener('click', showQuizSetup);
    }
  }

  // --- Card Resolution Helper for My List & Study ---
  // Resolves a card by ID or word across vocabList, CLASS_VOCAB_DATA, INITIAL_VOCAB_DATA, and DICT_DATA
  function getCardById(cardId) {
    if (!cardId) return null;
    // 0. Check CLASS_VOCAB_DATA first for curated accuracy & official translations
    if (window.CLASS_VOCAB_DATA && Array.isArray(window.CLASS_VOCAB_DATA)) {
      const cCard = window.CLASS_VOCAB_DATA.find(c => c && (c.id === cardId || c.word === cardId));
      if (cCard) return cCard;
    }
    // 0b. Check lazy-loaded per-student migrated flashcards (database/migrated_cards/<sid>.json)
    const activeMigCards = getActiveMigratedCardsForCurrentStudent();
    if (activeMigCards.length > 0) {
      const migHit = activeMigCards.find(c => c && (c.id === cardId || c.word === cardId));
      if (migHit) return migHit;
    }
    if (typeof MIDORI_CURATED_CARDS !== 'undefined') {
      const mCurated = MIDORI_CURATED_CARDS.find(c => c.id === cardId || c.word === cardId);
      if (mCurated) return mCurated;
    }
    if (typeof DANIEL_CURATED_CARDS !== 'undefined') {
      const dCurated = DANIEL_CURATED_CARDS.find(c => c.id === cardId || c.word === cardId);
      if (dCurated) return dCurated;
    }
    if (typeof ELIIE_CURATED_CARDS !== 'undefined') {
      const eCurated = ELIIE_CURATED_CARDS.find(c => c.id === cardId || c.word === cardId);
      if (eCurated) return eCurated;
    }
    if (typeof ARUN_CURATED_CARDS !== 'undefined') {
      const aCurated = ARUN_CURATED_CARDS.find(c => c.id === cardId || c.word === cardId);
      if (aCurated) return aCurated;
    }
    // 1. Check current in-memory vocabList
    let found = vocabList.find(c => (c.id === cardId || c.word === cardId) && !isStubCard(c));
    if (found) return found;

    // 1b. Check haku_all_custom_cards from localStorage
    try {
      const storedCustom = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]');
      if (Array.isArray(storedCustom)) {
        found = storedCustom.find(c => (c.id === cardId || c.word === cardId) && !isStubCard(c));
        if (found) {
          found.isCustom = true;
          if (!vocabList.find(c => c.id === found.id)) vocabList.push(found);
          return found;
        }
      }
    } catch (e) {}

    // 1c. Check haku_custom_cards_${studentPrefix} and jlpt_progress_${studentPrefix}.savedVocab
    try {
      const studentPrefix = currentStudent ? currentStudent.id : 'guest';
      const studentCustom = JSON.parse(localStorage.getItem(`haku_custom_cards_${studentPrefix}`) || '[]');
      if (Array.isArray(studentCustom)) {
        found = studentCustom.find(c => c && (c.id === cardId || c.word === cardId));
        if (found) {
          if (!found.example || !found.example.ja) {
            const dlg = getNaturalDefaultDialogue(found.word || '', found.reading || '');
            found.example = { ja: dlg.ja, en: (found.example && found.example.en) || dlg.en };
          }
          found.isCustom = true;
          if (!vocabList.find(c => c.id === found.id)) vocabList.push(found);
          return found;
        }
      }
      const prog = JSON.parse(localStorage.getItem(`jlpt_progress_${studentPrefix}`) || '{}');
      if (Array.isArray(prog.savedVocab)) {
        let targetWord = cardId;
        if (cardId.startsWith('jlpt_saved_')) {
          try { targetWord = decodeURIComponent(cardId.slice('jlpt_saved_'.length)); } catch (e) {}
        }
        const sv = prog.savedVocab.find(v => v && (v.id === cardId || v.word === cardId || v.word === targetWord));
        if (sv && sv.word) {
          const dlg = getNaturalDefaultDialogue(sv.word, sv.reading || '');
          const built = {
            id: sv.id || ('jlpt_saved_' + encodeURIComponent(sv.word)),
            word: sv.word,
            reading: sv.reading || sv.word,
            category: sv.level ? `JLPT ${sv.level}` : 'マイリスト',
            section_title: sv.level ? `JLPT ${sv.level}` : 'JLPT・辞書保存',
            meaning: {
              en: sv.meaning || '—',
              ja: /[\uAC00-\uD7AF]/.test(String(sv.meaning_ja || '')) ? sv.word : (sv.meaning_ja || sv.word),
              zh_TW: sv.meaning_zh_TW || sv.meaning || '—',
              zh_CN: sv.meaning_zh_CN || sv.meaning || '—',
              ko: sv.meaning_ko || sv.meaning || '—',
              zh_HK: sv.meaning_zh_HK || sv.meaning || '—',
              fr: sv.meaning_fr || sv.meaning || '—'
            },
            example: {
              ja: sv.exampleJa || dlg.ja,
              en: sv.exampleNative || dlg.en
            },
            isCustom: true,
            isJlptSaved: true
          };
          if (!vocabList.find(c => c.id === built.id)) vocabList.push(built);
          return built;
        }
      }
    } catch (e) {}

    // 2. Check CLASS_VOCAB_DATA
    if (window.CLASS_VOCAB_DATA) {
      found = window.CLASS_VOCAB_DATA.find(c => c.id === cardId || c.word === cardId);
      if (found) return found;
    }

    // 3. Check INITIAL_VOCAB_DATA
    if (window.INITIAL_VOCAB_DATA) {
      found = window.INITIAL_VOCAB_DATA.find(c => c.id === cardId || c.word === cardId);
      if (found) return found;
    }

    // 4. Check DICT_DATA
    if (window.DICT_DATA) {
      let wordToFind = cardId;
      if (cardId.startsWith('dict_')) {
        const parts = cardId.split('_');
        if (parts.length >= 3) {
          wordToFind = parts.slice(1, parts.length - 1).join('_');
        }
      }
      const entry = (window.SmartDictionary && typeof window.SmartDictionary.lookupLocal === 'function')
        ? (window.SmartDictionary.lookupLocal(wordToFind) || window.SmartDictionary.lookupLocal(cardId))
        : window.DICT_DATA.find(d => d.w === wordToFind || d.w === cardId);
      if (entry) {
        const exMap = window.DICT_EXAMPLES_MAP || {};
        const matchedEx = exMap[entry.w] || (entry.r ? exMap[entry.r] : null);
        const fallbackDlg = getNaturalDefaultDialogue(entry.w, entry.r);
        return {
          id: cardId,
          word: entry.w,
          reading: entry.r || entry.w,
          category: entry.l ? `JLPT ${entry.l}` : '辞書',
          section_title: '日本語大辞書',
          meaning: {
            en: (entry.m && entry.m.join(', ')) || '—',
            ja: entry.w,
            zh_TW: (entry.zh && entry.zh.join(', ')) || (entry.m && entry.m.join(', ')) || '—',
            zh_CN: (entry.zh && entry.zh.join(', ')) || (entry.m && entry.m.join(', ')) || '—',
            ko: (entry.m && entry.m.join(', ')) || '—',
            zh_HK: (entry.zh && entry.zh.join(', ')) || (entry.m && entry.m.join(', ')) || '—',
            fr: (entry.fr && entry.fr.join(', ')) || (entry.m && entry.m.join(', ')) || '—'
          },
          example: {
            ja: matchedEx ? matchedEx.ja : fallbackDlg.ja,
            en: matchedEx ? (matchedEx.en || '') : fallbackDlg.en
          },
          related: `【品詞】${entry.p || '一般'} / 【JLPT】${entry.l || '一般'}`,
          isDict: true
        };
      }
    }

    // 5. Check JLPT_VOCAB
    const jlptVocabDbForCard = window.JLPT_VOCAB || (typeof JLPT_VOCAB !== 'undefined' ? (window.JLPT_VOCAB = JLPT_VOCAB) : null);
    if (jlptVocabDbForCard) {
      let jlptWordToFind = cardId;
      if (cardId.startsWith('jlpt_')) {
        const parts = cardId.split('_');
        if (parts.length >= 4) {
          jlptWordToFind = parts.slice(3).join('_');
        } else if (parts.length >= 3) {
          jlptWordToFind = parts.slice(1, parts.length - 1).join('_');
        }
      }
      for (const lvl of ['N5', 'N4', 'N3', 'N2', 'N1']) {
        const list = jlptVocabDbForCard[lvl] || [];
        const entry = list.find(w => w.word === jlptWordToFind || w.word === cardId);
        if (entry) {
          const dictMap = window.DICT_EXAMPLES_MAP || {};
          const dictEx = dictMap[entry.word] || (entry.reading && dictMap[entry.reading]);
          const ex = (entry.examples && entry.examples[0]) ? entry.examples[0] : (dictEx || null);
          const fallbackDlg = getNaturalDefaultDialogue(entry.word, entry.reading || entry.k);
          const meaningText = (entry.meanings || []).join(', ') || '—';
          return {
            id: cardId,
            word: entry.word,
            reading: entry.reading || entry.k || entry.word,
            category: `JLPT ${entry.level || lvl}`,
            section_title: `JLPT ${entry.level || lvl} 単語`,
            meaning: {
              en: meaningText,
              ja: entry.word,
              zh_TW: meaningText,
              zh_CN: meaningText,
              ko: meaningText,
              zh_HK: meaningText,
              fr: meaningText
            },
            example: {
              ja: ex ? ex.ja : fallbackDlg.ja,
              en: ex ? (ex.en || '') : fallbackDlg.en
            },
            related: `【JLPT】${entry.level || lvl} / 【行】${entry.row || '—'}`,
            isJlpt: true
          };
        }
      }
    }

    // 6. 単語名がわかる場合は、辞書・授業の単語・ネット辞書から自動で作り直す
    const nameInfo = getKnownWordName(cardId);
    if (nameInfo && nameInfo.w && nameInfo.w !== cardId) {
      const base = getCardById(nameInfo.w);
      if (base && !isStubCard(base) && !base.isNameOnly) {
        const resolved = { ...base, id: cardId, word: nameInfo.w, reading: nameInfo.r || base.reading, category: '授業で習った言葉', isRebuilt: true };
        if (!vocabList.find(c => c.id === cardId)) vocabList.push(resolved);
        return resolved;
      }
      const online = getOnlineDictCache()[nameInfo.w];
      if (online && online.en) {
        const fallbackDlg = getNaturalDefaultDialogue(nameInfo.w, nameInfo.r);
        const resolved = {
          id: cardId, word: nameInfo.w, reading: nameInfo.r || '', category: '授業で習った言葉',
          meaning: { en: online.en, ja: nameInfo.w, zh_TW: online.en, zh_CN: online.en, ko: online.en, zh_HK: online.en, fr: online.en },
          example: { ja: fallbackDlg.ja, en: fallbackDlg.en },
          related: '', isRebuilt: true
        };
        if (!vocabList.find(c => c.id === cardId)) vocabList.push(resolved);
        return resolved;
      }
      scheduleOnlineLookup(nameInfo.w);
      const looking = onlineLookupFailed.has(nameInfo.w)
        ? { en: 'Meaning could not be loaded (check connection)', ja: '意味を読み込めませんでした（通信を確認）', zh_TW: '無法載入意思（請檢查網路）', zh_CN: '无法加载意思（请检查网络）', ko: '뜻을 불러오지 못했습니다 (연결 확인)', zh_HK: '載入唔到意思（請檢查網絡）', fr: 'Sens indisponible (vérifiez la connexion)' }
        : { en: 'Looking up meaning…', ja: '意味を調べています…', zh_TW: '正在查詢意思…', zh_CN: '正在查询意思…', ko: '뜻을 찾는 중…', zh_HK: '正在查意思…', fr: 'Recherche du sens…' };
      const fallbackDlg = getNaturalDefaultDialogue(nameInfo.w, nameInfo.r);
      const resolved = {
        id: cardId, word: nameInfo.w, reading: nameInfo.r || '', category: '授業で習った言葉',
        meaning: looking,
        example: { ja: fallbackDlg.ja, en: fallbackDlg.en },
        related: '', isRebuilt: true, isNameOnly: true
      };
      if (!vocabList.find(c => c.id === cardId)) vocabList.push(resolved);
      return resolved;
    }

    // 7. 単語名も不明（古い形式のIDでデータが失われたもの）。isStub を付けてクラウドへは送らない
    return {
      id: cardId,
      word: cardId.replace(/^card_\d+_/, '').replace(/^dict_/, '').replace(/_\d+$/, '') || cardId,
      reading: '',
      category: 'マイリスト',
      meaning: { en: 'Saved Word', ja: cardId, zh_TW: '單詞', zh_CN: '单词', ko: '단어', zh_HK: '單詞', fr: 'Mot' },
      example: { ja: '', en: '' },
      isStub: true
    };
  }

  // --- 単語名レジストリ（ID → 単語名・読み）。定義が消えても単語名だけは必ず残す ---
  function getWordNameRegistry() {
    try { return JSON.parse(localStorage.getItem('haku_word_names') || '{}') || {}; } catch (e) { return {}; }
  }
  function saveWordNameRegistry(reg) {
    try { safeLocalStorageSet('haku_word_names', JSON.stringify(reg)); } catch (e) {}
  }
  function isCustomCardId(id) {
    return typeof id === 'string' && !id.startsWith('class_word_') && !/^card_\d{4}$/.test(id);
  }
  // 実際のカードから単語名を記録（複数まとめて）
  function recordWordNames(cards) {
    const reg = getWordNameRegistry();
    let changed = false;
    (cards || []).forEach(c => {
      if (!c || !c.id || !c.word || isStubCard(c) || c.isNameOnly || !isCustomCardId(c.id)) return;
      const cur = reg[c.id];
      if (!cur || cur.w !== c.word || (c.reading && cur.r !== c.reading)) {
        reg[c.id] = { w: c.word, r: c.reading || '' };
        changed = true;
      }
    });
    if (changed) saveWordNameRegistry(reg);
    return reg;
  }
  function mergeWordNames(obj) {
    if (!obj || typeof obj !== 'object') return false;
    const reg = getWordNameRegistry();
    let changed = false;
    Object.entries(obj).forEach(([id, v]) => {
      if (v && v.w && !reg[id]) { reg[id] = { w: v.w, r: v.r || '' }; changed = true; }
    });
    if (changed) saveWordNameRegistry(reg);
    return changed;
  }
  // ID から単語名を取得（レジストリ → ID埋め込みの単語名）
  function getKnownWordName(id) {
    if (!id || typeof id !== 'string') return null;
    const reg = getWordNameRegistry();
    if (reg[id] && reg[id].w) return reg[id];
    let m = id.match(/^card_\d+_[a-z0-9]+__(.+)$/);
    if (m) return { w: m[1], r: '' };
    m = id.match(/^(?:custom_ex|custom_dict|dict|jlpt)_(.+)_\d+$/);
    if (m) return { w: m[1], r: '' };
    return null;
  }
  // 指定IDの単語名一覧（クラウド保存用）
  function buildWordNamesFor(ids) {
    const reg = getWordNameRegistry();
    const out = {};
    (ids || []).forEach(id => { if (reg[id]) out[id] = reg[id]; });
    return out;
  }
  // IDの作成日時（card_<timestamp>_...）
  function getCardCreatedDate(id) {
    const m = String(id || '').match(/^card_(\d{12,})_/);
    if (!m) return null;
    const d = new Date(Number(m[1]));
    return isNaN(d.getTime()) ? null : d;
  }

  // --- ネット辞書（Wiktionary）での意味検索。辞書にない単語用 ---
  function getOnlineDictCache() {
    try { return JSON.parse(localStorage.getItem('haku_online_dict_cache') || '{}') || {}; } catch (e) { return {}; }
  }
  const onlineLookupPending = new Set();
  const onlineLookupFailed = new Set(); // 通信失敗した単語はこのセッション中は再検索しない
  let onlineLookupRerenderTimer = null;
  function scheduleOnlineLookup(word) {
    if (!word || onlineLookupPending.has(word) || onlineLookupFailed.has(word) || typeof fetch !== 'function') return;
    const cache = getOnlineDictCache();
    if (cache[word]) return;
    onlineLookupPending.add(word);
    fetch(`https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(word)}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        let en = '';
        const ja = data && data.ja;
        if (Array.isArray(ja)) {
          const defs = [];
          ja.forEach(sec => (sec.definitions || []).forEach(d => {
            const txt = String(d.definition || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
            if (txt && defs.length < 2) defs.push(txt);
          }));
          en = defs.join(' / ');
        }
        const c = getOnlineDictCache();
        c[word] = { en: en || '(meaning not found — please ask your teacher)', t: Date.now() };
        try { safeLocalStorageSet('haku_online_dict_cache', JSON.stringify(c)); } catch (e) {}
      })
      .catch(() => { onlineLookupFailed.add(word); })
      .finally(() => {
        onlineLookupPending.delete(word);
        if (onlineLookupRerenderTimer) clearTimeout(onlineLookupRerenderTimer);
        onlineLookupRerenderTimer = setTimeout(() => {
          try {
            updateMylistBadge();
            const mv = document.getElementById('viewMylist');
            if (mv && !mv.classList.contains('hidden')) renderMylistView();
          } catch (e) {}
        }, 400);
      });
  }

  // 定義が失われた「ダミーカード」（ランダムIDが単語として表示される文字化けの原因）を判定
  function isStubCard(c) {
    if (!c || typeof c !== 'object') return true;
    if (c.isStub) return true;
    const m = c.meaning || {};
    if (m.en === 'Saved Word' && (!c.example || !c.example.ja)) return true;
    if (m.ja && m.ja === c.id && !c.reading) return true;
    return false;
  }

  // Returns all resolved card objects currently in My List (strictly preserving insertion order)
  function getMylistCards() {
    const cards = [];
    const seenWords = new Set();

    mylistSet.forEach(id => {
      const card = getCardById(id);
      if (card && !isStubCard(card) && !isCorruptedCard(card)) {
        const w = (card.word || '').trim();
        if (!seenWords.has(w)) {
          seenWords.add(w);
          cards.push(card);
        }
      }
    });

    // Include lazy-loaded per-student migrated flashcards in memory (zero localStorage/Firestore bloat)
    getActiveMigratedCardsForCurrentStudent().forEach(card => {
      if (card && !isStubCard(card) && !isCorruptedCard(card)) {
        const w = (card.word || '').trim();
        if (w && !seenWords.has(w)) {
          seenWords.add(w);
          cards.push(card);
        }
      }
    });

    return cards;
  }

  function getGojuonSortKey(card) {
    if (!card) return '';
    const raw = card.reading || card.word || '';
    // Strip leading punctuation like 〜, ・, -, quotes, brackets, spaces
    const clean = raw.replace(/^[〜\-\s・\(\)（）「」『』\/\\]+/, '');
    return toHiragana(clean);
  }

  // Helper to extract a numerical timestamp for strict chronological sorting of cards
  function getCardSortTimestamp(card, originalIndex) {
    if (!card) return originalIndex != null ? originalIndex : 0;

    // 1. Explicit timestamp fields
    if (typeof card.createdAt === 'number' && card.createdAt > 0) return card.createdAt;
    if (card.createdAt) {
      const t = new Date(card.createdAt).getTime();
      if (!isNaN(t) && t > 0) return t;
    }
    if (typeof card.addedAt === 'number' && card.addedAt > 0) return card.addedAt;
    if (card.addedAt) {
      const t = new Date(card.addedAt).getTime();
      if (!isNaN(t) && t > 0) return t;
    }

    // 2. Embedded 13-digit Unix millisecond timestamp in ID (e.g. card_1792595245476_... or custom_ex_word_1792...)
    if (card.id && typeof card.id === 'string') {
      const m = card.id.match(/(?:card_|custom_|dict_|_|^)(\d{13})(?:_|$)/) || card.id.match(/(\d{13})/);
      if (m) {
        const val = Number(m[1]);
        if (val >= 1500000000000 && val <= 3000000000000) {
          return val;
        }
      }
    }

    // 2.5. Migrated / review-linked cards with YYYY-MM-DD savedDate (FIX-272)
    if (card.savedDate && typeof card.savedDate === 'string') {
      const dm = card.savedDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (dm) {
        const dt = Date.UTC(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]));
        if (!isNaN(dt) && dt > 0) {
          return dt + (originalIndex != null ? originalIndex : 0);
        }
      }
    }

    // 3. Curriculum / preset seed cards (class_word_*, card_midori_*, card_daniel_*, seed_*)
    // Baseline introduction sequence (older than dynamic custom cards, preserving relative index)
    return 1000000000000 + (originalIndex != null ? originalIndex : 0);
  }

  // Sorts My List cards according to selected sort order
  function sortMylistCards(cards, order) {
    if (!cards || cards.length <= 1) return cards ? cards.slice() : [];
    const list = cards.slice();

    if (order === 'oldest') {
      // Oldest first: lowest timestamp / earliest introduction first
      return list.map((card, idx) => ({ card, idx, ts: getCardSortTimestamp(card, idx) }))
        .sort((a, b) => (a.ts !== b.ts ? a.ts - b.ts : a.idx - b.idx))
        .map(item => item.card);
    }
    if (order === 'newest') {
      // Latest added = first (highest timestamp first; tie-breaker: later insertion index first)
      return list.map((card, idx) => ({ card, idx, ts: getCardSortTimestamp(card, idx) }))
        .sort((a, b) => (b.ts !== a.ts ? b.ts - a.ts : b.idx - a.idx))
        .map(item => item.card);
    }
    if (order === 'gojuon') {
      // Japanese alphabetical (あ〜ん) by reading/word
      return list.sort((a, b) => {
        const ra = getGojuonSortKey(a);
        const rb = getGojuonSortKey(b);
        return ra.localeCompare(rb, 'ja');
      });
    }
    if (order === 'unlearned') {
      // Needs review / Unlearned first, then learned (secondary sort: newest first)
      const sortedNewest = list.map((card, idx) => ({ card, idx, ts: getCardSortTimestamp(card, idx) }))
        .sort((a, b) => (b.ts !== a.ts ? b.ts - a.ts : b.idx - a.idx))
        .map(item => item.card);
      const unlearned = [];
      const learned = [];
      sortedNewest.forEach(c => {
        const isLearned = knownSet.has(c.id) || mylistCardFolderMap[c.id] === 'folder_learned';
        if (isLearned) {
          learned.push(c);
        } else {
          unlearned.push(c);
        }
      });
      return unlearned.concat(learned);
    }
    if (order === 'random') {
      // Fisher-Yates shuffle
      const shuffled = list.slice();
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return shuffled;
    }
    return list.map((card, idx) => ({ card, idx, ts: getCardSortTimestamp(card, idx) }))
      .sort((a, b) => (b.ts !== a.ts ? b.ts - a.ts : b.idx - a.idx))
      .map(item => item.card);
  }

  // --- Full-Width 2-Column Flashcards My List (fcml) ---
  const fcMlState = {
    navType: 'status', // 'status' | 'category' | 'folder' | 'date'
    navValue: 'all',
    jlptSub: 'all',
    jlptLevel: 'all',
    openKeys: new Set(),
    allOpen: false,
    editingMemoKey: null,
    selectedDate: null,
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth()
  };

  function fcMlIco(name, size) {
    const s = size || 14;
    const a = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"`;
    const p = {
      layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
      rotate: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
      check: '<polyline points="20 6 9 17 4 12"/>',
      checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
      help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
      xCircle: '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
      cards: '<rect x="3" y="5" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
      book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
      message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
      pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
      folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
      volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>',
      chevronDown: '<polyline points="6 9 12 15 18 9"/>',
      trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
      calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
      play: '<polygon points="5 3 19 12 5 21 5 3"/>'
    };
    return `<svg ${a}>${p[name] || ''}</svg>`;
  }

  function fcMlFormatFolderLabel(name, isJa) {
    if (isJa) return name || '授業で習った言葉';
    if (!name || name === '授業で習った言葉') return 'Class Vocabulary';
    return name;
  }

  function fcMlFormatDateHeading(dateStr, isJa) {
    const parts = String(dateStr || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return dateStr || '';
    const [y, m, d] = parts;
    if (isJa) return `${y}年${m}月${d}日`;
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${names[m - 1] || ''} ${d}, ${y}`;
  }

  function fcMlFormatMonthLabel(y, mIdx, isJa) {
    if (isJa) return `${y}年${mIdx + 1}月`;
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${names[mIdx] || ''} ${y}`;
  }

  function fcMlFormatShortDate(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
    const [y, m, d] = dateStr.split('-');
    const curY = String(new Date().getFullYear());
    return y === curY ? `${Number(m)}/${Number(d)}` : `${y}/${Number(m)}/${Number(d)}`;
  }

  function fcMlCloseMobileSidebar() {
    const sb = document.getElementById('fcMylistSidebar');
    const bd = document.getElementById('fcMylistBackdrop');
    if (sb) sb.classList.remove('mobile-open');
    if (bd) bd.classList.remove('show');
  }

  const FC_MYLIST_PAGE_SIZE = 50;
  let _fcMlRenderedItems = [];
  let _fcMlRenderedHeading = '';
  let _fcMlLoadObserver = null;
  let _fcMlDelegatedBound = false;

  function fcMlResetVisibleCount() {
    fcMlState.visibleCount = FC_MYLIST_PAGE_SIZE;
  }

  function fcMlSelectNav(type, value) {
    fcMlState.navType = type;
    fcMlState.navValue = value;
    fcMlState.selectedDate = (type === 'date') ? value : null;
    fcMlResetVisibleCount();
    if (type === 'folder') {
      activeMylistFolderId = value;
    } else {
      activeMylistFolderId = 'all';
    }
    fcMlCloseMobileSidebar();
    renderMylistView();
  }

  function fcMlSelectDate(dateStr) {
    if (!dateStr) return;
    if (fcMlState.navType === 'date' && fcMlState.selectedDate === dateStr) {
      fcMlClearDate();
      return;
    }
    fcMlState.navType = 'date';
    fcMlState.navValue = dateStr;
    fcMlState.selectedDate = dateStr;
    fcMlResetVisibleCount();
    activeMylistFolderId = 'all';
    fcMlCloseMobileSidebar();
    renderMylistView();
  }

  function fcMlClearDate() {
    fcMlState.selectedDate = null;
    fcMlResetVisibleCount();
    if (fcMlState.navType === 'date') {
      fcMlState.navType = 'status';
      fcMlState.navValue = 'all';
    }
    renderMylistView();
  }

  function fcMlShiftMonth(delta) {
    let m = fcMlState.calMonth + delta;
    let y = fcMlState.calYear;
    if (m < 0) { m = 11; y -= 1; }
    if (m > 11) { m = 0; y += 1; }
    fcMlState.calYear = y;
    fcMlState.calMonth = m;
    renderFcMylistCalendar(getFcUnifiedMylistItems());
  }

  function renderFcMylistCalendar(unifiedList) {
    const el = document.getElementById('fcMylistCalendarCard');
    if (!el) return;
    const isJa = (currentLang === 'ja');
    const list = Array.isArray(unifiedList) ? unifiedList : [];
    const countsByDate = Object.create(null);
    for (let i = 0; i < list.length; i++) {
      const dk = getFcItemSavedDateKey(list[i]);
      if (dk) countsByDate[dk] = (countsByDate[dk] || 0) + 1;
    }

    const y = Number.isInteger(fcMlState.calYear) ? fcMlState.calYear : new Date().getFullYear();
    const m = Number.isInteger(fcMlState.calMonth) ? fcMlState.calMonth : new Date().getMonth();
    const firstDow = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const ymPrefix = `${y}-${String(m + 1).padStart(2, '0')}-`;

    let savedDaysInMonth = 0;
    let savedWordsInMonth = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${ymPrefix}${String(d).padStart(2, '0')}`;
      const c = countsByDate[key] || 0;
      if (c > 0) {
        savedDaysInMonth++;
        savedWordsInMonth += c;
      }
    }

    const monthLabel = fcMlFormatMonthLabel(y, m, isJa);
    const countBadgeText = isJa
      ? `${savedWordsInMonth}語`
      : `${savedWordsInMonth} ${savedWordsInMonth === 1 ? 'word' : 'words'}`;
    const legendText = isJa
      ? `保存あり（${savedDaysInMonth}日）`
      : `Saved (${savedDaysInMonth}d)`;

    const dows = isJa ? ['日', '月', '火', '水', '木', '金', '土'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const dowHtml = dows.map((lbl, idx) => {
      const cls = idx === 0 ? 'sun' : (idx === 6 ? 'sat' : '');
      return `<span class="${cls}">${lbl}</span>`;
    }).join('');

    let cellsHtml = '';
    for (let i = 0; i < firstDow; i++) cellsHtml += '<div class="fcml-cal-empty"></div>';
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${ymPrefix}${String(d).padStart(2, '0')}`;
      const cnt = countsByDate[key] || 0;
      const isSel = fcMlState.navType === 'date' && fcMlState.selectedDate === key;
      const cls = isSel ? 'fcml-cal-cell selected' : (cnt > 0 ? 'fcml-cal-cell saved' : 'fcml-cal-cell unsaved');
      const tip = cnt > 0
        ? (isJa ? `${fcMlFormatDateHeading(key, true)}：${cnt}件保存` : `${fcMlFormatDateHeading(key, false)}: ${cnt} ${cnt === 1 ? 'word' : 'words'}`)
        : (isJa ? `${fcMlFormatDateHeading(key, true)}：保存なし` : `${fcMlFormatDateHeading(key, false)}: No saved words`);
      cellsHtml += `<button type="button" class="${cls}" data-fcml-date="${key}" data-fcml-count="${cnt}" title="${escapeHtml(tip)}">${d}</button>`;
    }

    el.innerHTML = `
      <div class="fcml-cal-head">
        <div class="fcml-cal-month-wrap">
          ${fcMlIco('calendar', 13)}
          <span id="fcMylistCalMonthLabel" style="white-space:nowrap;">${escapeHtml(monthLabel)}</span>
        </div>
        <div style="display:flex; align-items:center; gap:2px; flex-shrink:0;">
          <button type="button" id="fcMylistCalPrev" class="fcml-cal-nav-btn" aria-label="${isJa ? '前の月' : 'Previous month'}">‹</button>
          <button type="button" id="fcMylistCalNext" class="fcml-cal-nav-btn" aria-label="${isJa ? '次の月' : 'Next month'}">›</button>
        </div>
      </div>
      <div>
        <div class="fcml-cal-dow">${dowHtml}</div>
        <div class="fcml-cal-grid" id="fcMylistCalGrid">${cellsHtml}</div>
      </div>
      <div class="fcml-cal-foot">
        <span class="fcml-cal-legend"><span class="fcml-cal-swatch"></span><span id="fcMylistCalLegend">${escapeHtml(legendText)}</span></span>
        <span class="fcml-cal-words-badge" id="fcMylistCalMonthCount">${escapeHtml(countBadgeText)}</span>
      </div>
    `;

    el.querySelector('#fcMylistCalPrev')?.addEventListener('click', () => fcMlShiftMonth(-1));
    el.querySelector('#fcMylistCalNext')?.addEventListener('click', () => fcMlShiftMonth(1));
    el.querySelectorAll('.fcml-cal-cell[data-fcml-date]').forEach(btn => {
      btn.addEventListener('click', () => fcMlSelectDate(btn.getAttribute('data-fcml-date')));
    });
  }

  function getFcMylistHeadingText(isJa) {
    if (fcMlState.navType === 'date' && fcMlState.navValue) {
      return fcMlFormatDateHeading(fcMlState.navValue, isJa);
    }
    if (fcMlState.navType === 'status') {
      const m = isJa
        ? { all: 'すべて', review: 'あとで復習', known: '覚えた', ask: '先生に聞く', wrong: '不正解' }
        : { all: 'All', review: 'Review later', known: 'Learned', ask: 'Ask Teacher', wrong: 'Missed' };
      return m[fcMlState.navValue] || (isJa ? 'すべて' : 'All');
    }
    if (fcMlState.navType === 'category') {
      const m = isJa
        ? { flashcard: 'フラッシュカード', jlpt: 'JLPT', conversation: '会話・敬語', writing: '漢字・書き取り' }
        : { flashcard: 'Flashcards', jlpt: 'JLPT', conversation: 'Conversation & Keigo', writing: 'Kanji & Writing' };
      return m[fcMlState.navValue] || (isJa ? '教材' : 'Materials');
    }
    const folders = (window.UserProgress && typeof window.UserProgress.getMylistFolders === 'function')
      ? window.UserProgress.getMylistFolders()
      : mylistFolders;
    const hit = folders.find(f => f && f.id === fcMlState.navValue);
    return hit ? fcMlFormatFolderLabel(hit.name, isJa) : (isJa ? 'フォルダ' : 'Folder');
  }

  function getFcMylistSortedFilteredItems(unifiedList) {
    const query = (document.getElementById('fcMylistSearchInput')?.value || '').trim().toLowerCase();
    let items = filterUnifiedItemsByNav(unifiedList, fcMlState.navType, fcMlState.navValue, fcMlState.jlptSub, fcMlState.jlptLevel);
    if (query) {
      items = items.filter(i =>
        (i.word && i.word.toLowerCase().includes(query)) ||
        (i.reading && i.reading.toLowerCase().includes(query)) ||
        (i.meaning && i.meaning.toLowerCase().includes(query)) ||
        (i.exampleJa && i.exampleJa.toLowerCase().includes(query)) ||
        (i.askMemo && i.askMemo.toLowerCase().includes(query)) ||
        (i.folderName && i.folderName.toLowerCase().includes(query))
      );
    }
    // Sort respecting mylistSortOrder
    if (mylistSortOrder === 'random') {
      const sh = items.slice();
      for (let i = sh.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [sh[i], sh[j]] = [sh[j], sh[i]];
      }
      return sh;
    }
    if (mylistSortOrder === 'gojuon') {
      return items.slice().sort((a, b) => getGojuonSortKey(a).localeCompare(getGojuonSortKey(b), 'ja'));
    }
    if (mylistSortOrder === 'unlearned') {
      return items.slice().sort((a, b) => {
        const ka = a.status === 'known' ? 1 : 0;
        const kb = b.status === 'known' ? 1 : 0;
        if (ka !== kb) return ka - kb;
        return getCardSortTimestamp(b, 0) - getCardSortTimestamp(a, 0);
      });
    }
    if (mylistSortOrder === 'oldest') {
      return items.map((it, idx) => ({ it, idx, ts: getCardSortTimestamp({ id: it.cardId || it.id, createdAt: it.addedAt }, idx) }))
        .sort((a, b) => (a.ts !== b.ts ? a.ts - b.ts : a.idx - b.idx))
        .map(x => x.it);
    }
    return items.map((it, idx) => ({ it, idx, ts: getCardSortTimestamp({ id: it.cardId || it.id, createdAt: it.addedAt }, idx) }))
      .sort((a, b) => (b.ts !== a.ts ? b.ts - a.ts : a.idx - b.idx))
      .map(x => x.it);
  }

  function renderMylistView() {
    const unified = getFcUnifiedMylistItems();
    renderMylistFolderTabs(unified);
    renderMylistItems(unified);
  }

  function renderMylistFolderTabs(precomputedUnified) {
    const isJa = (currentLang === 'ja');
    const unified = Array.isArray(precomputedUnified) ? precomputedUnified : getFcUnifiedMylistItems();

    const totalEl = document.getElementById('fcMylistTotalCount');
    if (totalEl) totalEl.textContent = String(unified.length);
    const secSt = document.getElementById('fcMylistSecStatus');
    if (secSt) secSt.textContent = isJa ? 'ステータス' : 'Status';
    const secMat = document.getElementById('fcMylistSecMaterials');
    if (secMat) secMat.textContent = isJa ? '教材' : 'Materials';
    const secFld = document.getElementById('fcMylistSecFolders');
    if (secFld) secFld.textContent = isJa ? 'フォルダ' : 'Folders';
    const mobBtnLbl = document.getElementById('btnFcMylistMobileSidebarLabel');
    if (mobBtnLbl) mobBtnLbl.textContent = isJa ? '絞り込み・カレンダー' : 'Filter & Calendar';

    const navBtnHtml = (type, val, icoName, label, cnt) => {
      const act = fcMlState.navType === type && fcMlState.navValue === val;
      return `<button type="button" class="fcml-nav-btn ${act ? 'active' : ''}" data-fcml-nav-type="${escapeHtml(type)}" data-fcml-nav-val="${escapeHtml(val)}">
        <span class="fcml-nav-btn-left">${fcMlIco(icoName, 14)}<span class="fcml-nav-btn-label">${escapeHtml(label)}</span></span>
        <span class="fcml-nav-cnt">${cnt}</span>
      </button>`;
    };

    const stEl = document.getElementById('fcMylistNavStatus');
    if (stEl) {
      stEl.innerHTML = [
        navBtnHtml('status', 'all', 'layers', isJa ? 'すべて' : 'All', unified.length),
        navBtnHtml('status', 'review', 'rotate', isJa ? 'あとで復習' : 'Review later', unified.filter(i => i.status !== 'known').length),
        navBtnHtml('status', 'known', 'checkCircle', isJa ? '覚えた' : 'Learned', unified.filter(i => i.status === 'known').length),
        navBtnHtml('status', 'ask', 'help', isJa ? '先生に聞く' : 'Ask Teacher', unified.filter(i => i.askTeacher).length),
        navBtnHtml('status', 'wrong', 'xCircle', isJa ? '不正解' : 'Missed', unified.filter(i => i.isWrong).length)
      ].join('');
    }

    const catEl = document.getElementById('fcMylistNavCategory');
    if (catEl) {
      catEl.innerHTML = [
        navBtnHtml('category', 'flashcard', 'cards', isJa ? 'フラッシュカード' : 'Flashcards', unified.filter(i => i.category === 'flashcard').length),
        navBtnHtml('category', 'jlpt', 'book', 'JLPT', unified.filter(i => i.category === 'jlpt').length),
        navBtnHtml('category', 'conversation', 'message', isJa ? '会話・敬語' : 'Conversation & Keigo', unified.filter(i => i.category === 'conversation').length),
        navBtnHtml('category', 'writing', 'pen', isJa ? '漢字・書き取り' : 'Kanji & Writing', unified.filter(i => i.category === 'writing').length)
      ].join('');
    }

    const folders = (window.UserProgress && typeof window.UserProgress.getMylistFolders === 'function')
      ? window.UserProgress.getMylistFolders()
      : [{ id: 'folder_class_words', name: '授業で習った言葉' }];

    const fEl = document.getElementById('fcMylistNavFolders');
    if (fEl) {
      fEl.innerHTML = folders.map(f =>
        navBtnHtml('folder', f.id, 'folder', fcMlFormatFolderLabel(f.name, isJa), unified.filter(i => i.folderId === f.id).length)
      ).join('');
    }

    document.querySelectorAll('#fcMylistSidebar .fcml-nav-btn[data-fcml-nav-type]').forEach(btn => {
      btn.addEventListener('click', () => {
        fcMlSelectNav(btn.getAttribute('data-fcml-nav-type'), btn.getAttribute('data-fcml-nav-val'));
      });
    });

    renderFcMylistCalendar(unified);

    // Custom folder Rename / Delete bar (only for user-created folders, not Class Vocabulary)
    const actionBar = document.getElementById('mylistFolderActionBar');
    const folderNameElem = document.getElementById('currentMylistFolderName');
    if (actionBar && folderNameElem) {
      if (fcMlState.navType === 'folder' && fcMlState.navValue && fcMlState.navValue !== 'folder_class_words') {
        const hitF = folders.find(f => f.id === fcMlState.navValue);
        if (hitF) {
          actionBar.classList.remove('hidden');
          folderNameElem.textContent = `${isJa ? 'フォルダ：' : 'Folder: '}${hitF.name}`;
        } else {
          actionBar.classList.add('hidden');
        }
      } else {
        actionBar.classList.add('hidden');
      }
    }
  }

  function ensureFcMylistDelegation(container) {
    if (_fcMlDelegatedBound || !container) return;
    _fcMlDelegatedBound = true;

    container.addEventListener('click', (e) => {
      const moreBtn = e.target.closest('#btnFcMlLoadMore');
      if (moreBtn) {
        fcMlState.visibleCount = (fcMlState.visibleCount || FC_MYLIST_PAGE_SIZE) + FC_MYLIST_PAGE_SIZE;
        renderMylistItems();
        return;
      }
      const allBtn = e.target.closest('#btnFcMlLoadAll');
      if (allBtn) {
        fcMlState.visibleCount = Math.max(_fcMlRenderedItems.length, FC_MYLIST_PAGE_SIZE);
        renderMylistItems();
        return;
      }
      const row = e.target.closest('.fcml-row[data-fcml-idx]');
      if (!row) return;
      const idx = Number(row.getAttribute('data-fcml-idx'));
      const item = _fcMlRenderedItems[idx];
      if (!item) return;
      const k = String(item.word || item.id || '').trim();

      if (e.target.closest('.fcml-speak-word')) {
        e.stopPropagation();
        const playable = resolveUnifiedItemToPlayableCard(item);
        toggleJapaneseSpeech(playable || item.word);
        return;
      }
      if (e.target.closest('.fcml-speak-ex')) {
        e.stopPropagation();
        toggleJapaneseSpeech(item.exampleJa);
        return;
      }
      if (e.target.closest('.fcml-set-review')) {
        e.stopPropagation();
        knownSet.delete(item.cardId || item.id);
        if (window.UserProgress && typeof window.UserProgress.updateMylistItemMeta === 'function') {
          window.UserProgress.updateMylistItemMeta(k, { status: 'review' });
        }
        renderMylistView();
        return;
      }
      if (e.target.closest('.fcml-set-known')) {
        e.stopPropagation();
        knownSet.add(item.cardId || item.id);
        if (window.UserProgress && typeof window.UserProgress.updateMylistItemMeta === 'function') {
          window.UserProgress.updateMylistItemMeta(k, { status: 'known' });
        }
        renderMylistView();
        return;
      }
      if (e.target.closest('.fcml-toggle-ask')) {
        e.stopPropagation();
        const nextAsk = !item.askTeacher;
        if (window.UserProgress && typeof window.UserProgress.updateMylistItemMeta === 'function') {
          window.UserProgress.updateMylistItemMeta(k, { askTeacher: nextAsk });
        }
        fcMlState.editingMemoKey = nextAsk ? k : null;
        renderMylistView();
        return;
      }
      if (e.target.closest('.fcml-memo-edit')) {
        e.stopPropagation();
        fcMlState.editingMemoKey = k;
        renderMylistItems();
        return;
      }
      if (e.target.closest('.fcml-memo-cancel')) {
        e.stopPropagation();
        fcMlState.editingMemoKey = null;
        renderMylistItems();
        return;
      }
      if (e.target.closest('.fcml-memo-save')) {
        e.stopPropagation();
        const val = row.querySelector('.fcml-memo-inp')?.value || '';
        if (window.UserProgress && typeof window.UserProgress.updateMylistItemMeta === 'function') {
          window.UserProgress.updateMylistItemMeta(k, { askTeacher: true, askMemo: val });
        }
        fcMlState.editingMemoKey = null;
        renderMylistView();
        return;
      }
      if (e.target.closest('.fcml-memo-resolve')) {
        e.stopPropagation();
        if (window.UserProgress && typeof window.UserProgress.updateMylistItemMeta === 'function') {
          window.UserProgress.updateMylistItemMeta(k, { askTeacher: false });
        }
        fcMlState.editingMemoKey = null;
        renderMylistView();
        return;
      }
      if (e.target.closest('.fcml-open-card')) {
        e.stopPropagation();
        const deck = _fcMlRenderedItems.map(resolveUnifiedItemToPlayableCard).filter(Boolean);
        if (deck.length === 0) return;
        activeDeck = deck;
        currentIndex = Math.min(idx, deck.length - 1);
        currentNavLevel = 'study';
        isSearchStudyMode = true;
        isMylistStudyMode = true;
        switchView('flashcards');
        if (typeof syncFlashcardStepUI === 'function') syncFlashcardStepUI();
        document.getElementById('folderOverviewPanel')?.classList.add('hidden');
        document.getElementById('unitListPanel')?.classList.add('hidden');
        document.getElementById('activeStudyHeader')?.classList.add('hidden');
        const secEl = document.getElementById('activeStudySectionName');
        if (secEl) secEl.textContent = _fcMlRenderedHeading;
        const mobLbl = document.getElementById('mobileFolderToggleLabel');
        if (mobLbl) mobLbl.textContent = _fcMlRenderedHeading;
        renderCurrentCard();
        return;
      }
      if (e.target.closest('.fcml-del-item')) {
        e.stopPropagation();
        const playable = resolveUnifiedItemToPlayableCard(item);
        removeCardFromUnifiedMylist(playable || item.cardId || item.id, item.word);
        if (window.UserProgress && typeof window.UserProgress.removeSavedVocab === 'function') {
          window.UserProgress.removeSavedVocab(item.word);
        }
        saveMylistForCurrentStudent();
        fcMlState.openKeys.delete(k);
        renderMylistView();
        renderCurrentCard();
        return;
      }
      if (e.target.closest('.fcml-row-head')) {
        if (fcMlState.openKeys.has(k)) fcMlState.openKeys.delete(k);
        else fcMlState.openKeys.add(k);
        renderMylistItems();
      }
    });

    container.addEventListener('change', (e) => {
      const sel = e.target.closest('.fcml-folder-sel');
      if (!sel) return;
      const row = sel.closest('.fcml-row[data-fcml-idx]');
      if (!row) return;
      const idx = Number(row.getAttribute('data-fcml-idx'));
      const item = _fcMlRenderedItems[idx];
      if (!item) return;
      const k = String(item.word || item.id || '').trim();
      const nextFid = sel.value;
      if (nextFid) mylistCardFolderMap[item.cardId || item.id] = nextFid;
      if (window.UserProgress && typeof window.UserProgress.updateMylistItemMeta === 'function') {
        window.UserProgress.updateMylistItemMeta(k, { folderId: nextFid });
      }
      saveMylistForCurrentStudent();
      renderMylistView();
    });
  }

  function renderMylistItems(precomputedUnified) {
    const container = document.getElementById('mylistItemsContainer');
    if (!container) return;
    ensureFcMylistDelegation(container);

    const isJa = (currentLang === 'ja');
    const unified = Array.isArray(precomputedUnified) ? precomputedUnified : getFcUnifiedMylistItems();
    const items = getFcMylistSortedFilteredItems(unified);
    const heading = getFcMylistHeadingText(isJa);
    _fcMlRenderedItems = items;
    _fcMlRenderedHeading = heading;

    const hEl = document.getElementById('fcMylistHeading');
    if (hEl) hEl.textContent = heading;
    const mobCrumb = document.getElementById('fcMylistMobileCrumb');
    if (mobCrumb) mobCrumb.textContent = heading;
    const subEl = document.getElementById('fcMylistSub');
    if (subEl) subEl.textContent = isJa ? '項目をタップすると意味・例文が開きます' : 'Tap an item to view its meaning and example';

    const wordCountElem = document.getElementById('mylistWordCountText');
    if (wordCountElem) {
      wordCountElem.textContent = isJa ? `${items.length}件` : `${items.length} ${items.length === 1 ? 'item' : 'items'}`;
    }

    const clearDateBtn = document.getElementById('btnFcMylistClearDate');
    if (clearDateBtn) {
      if (fcMlState.navType === 'date' && fcMlState.selectedDate) {
        clearDateBtn.style.display = 'inline-flex';
        clearDateBtn.textContent = isJa ? '× 日付を解除' : '× Clear date';
      } else {
        clearDateBtn.style.display = 'none';
      }
    }

    const studyLbl = document.getElementById('btnStudyMylistLabel');
    if (studyLbl) studyLbl.textContent = isJa ? `練習カード (${items.length})` : `Study ${items.length} Cards`;
    const testLbl = document.getElementById('btnTestMylistLabel');
    if (testLbl) testLbl.textContent = isJa ? `テスト (${items.length})` : `Quiz (${items.length})`;

    const searchInp = document.getElementById('fcMylistSearchInput');
    if (searchInp) searchInp.placeholder = isJa ? '検索（単語・文法・メモ・フォルダ）' : 'Search (words, grammar, notes, folders)';

    const expandLbl = document.getElementById('btnFcMylistExpandAllLabel');
    if (expandLbl) {
      expandLbl.textContent = fcMlState.allOpen
        ? (isJa ? 'すべて閉じる' : 'Collapse all')
        : (isJa ? '意味をすべて開く' : 'Expand all meanings');
    }

    const copyAskBtn = document.getElementById('btnFcMylistCopyAsk');
    const copyAskLbl = document.getElementById('btnFcMylistCopyAskLabel');
    if (copyAskBtn) copyAskBtn.style.display = (fcMlState.navType === 'status' && fcMlState.navValue === 'ask') ? 'inline-flex' : 'none';
    if (copyAskLbl) copyAskLbl.textContent = isJa ? '質問リストをコピー' : 'Copy Question List';

    const jlptBar = document.getElementById('fcMylistJlptSubbar');
    if (jlptBar) {
      if (fcMlState.navType === 'category' && fcMlState.navValue === 'jlpt') {
        jlptBar.classList.add('show');
        const subs = isJa
          ? [{ id: 'all', label: '全分野' }, { id: 'vocab', label: '語彙' }, { id: 'grammar', label: '文法' }, { id: 'test', label: '模試・問題' }, { id: 'reading_listening', label: '読解・聴解' }]
          : [{ id: 'all', label: 'All Sections' }, { id: 'vocab', label: 'Vocab' }, { id: 'grammar', label: 'Grammar' }, { id: 'test', label: 'Quizzes & Mocks' }, { id: 'reading_listening', label: 'Reading & Listening' }];
        const lvls = ['all', 'N1', 'N2', 'N3', 'N4', 'N5'];
        jlptBar.innerHTML =
          subs.map(s => `<button type="button" class="fcml-chip ${fcMlState.jlptSub === s.id ? 'active' : ''}" data-jlpt-sub="${s.id}">${s.label}</button>`).join('') +
          '<span style="width:1px; height:16px; background:#E2E8F0; margin:0 2px;"></span>' +
          lvls.map(l => `<button type="button" class="fcml-chip ${fcMlState.jlptLevel === l ? 'active' : ''}" data-jlpt-lvl="${l}">${l === 'all' ? (isJa ? '全級' : 'All Levels') : l}</button>`).join('');
        jlptBar.querySelectorAll('[data-jlpt-sub]').forEach(b => b.addEventListener('click', () => { fcMlState.jlptSub = b.getAttribute('data-jlpt-sub'); fcMlResetVisibleCount(); renderMylistItems(); }));
        jlptBar.querySelectorAll('[data-jlpt-lvl]').forEach(b => b.addEventListener('click', () => { fcMlState.jlptLevel = b.getAttribute('data-jlpt-lvl'); fcMlResetVisibleCount(); renderMylistItems(); }));
      } else {
        jlptBar.classList.remove('show');
        jlptBar.innerHTML = '';
      }
    }

    const selectSortElem = document.getElementById('selectMylistSort');
    if (selectSortElem && selectSortElem.value !== mylistSortOrder) {
      selectSortElem.value = mylistSortOrder;
    }

    if (_fcMlLoadObserver) {
      try { _fcMlLoadObserver.disconnect(); } catch (e) {}
      _fcMlLoadObserver = null;
    }

    if (items.length === 0) {
      const isDateEmpty = fcMlState.navType === 'date' && Boolean(fcMlState.selectedDate);
      container.innerHTML = `
        <div style="text-align:center; padding:64px 20px; color:#64748B;">
          <div style="display:inline-flex; padding:12px; border-radius:999px; background:#F1F5F9; color:#94A3B8; margin-bottom:12px;">
            ${fcMlIco(isDateEmpty ? 'calendar' : 'folder', 22)}
          </div>
          <div style="font-weight:700; font-size:0.96rem; color:#0F172A; margin-bottom:6px;">
            ${isDateEmpty
              ? (isJa ? 'この日に保存された単語はありません' : 'No words saved on this date')
              : (isJa ? 'この条件に一致する項目はありません' : 'No saved items match this filter')}
          </div>
          <p style="font-size:0.8rem; color:#94A3B8; max-width:360px; margin:0 auto;">
            ${isDateEmpty
              ? (isJa ? 'カレンダーの色がついた日付をタップすると、その日に保存した単語が表示されます。' : 'Tap any highlighted date in the calendar to view words saved on that day.')
              : (isJa ? 'フラッシュカード・JLPT・テキストから保存すると、ここに自動でまとまります。' : 'Items you save in Flashcards, JLPT, or Textbooks will automatically appear here.')}
          </p>
          ${isDateEmpty ? `<button type="button" id="btnFcMlEmptyShowAll" class="fcml-util-btn" style="margin-top:14px;">${isJa ? 'すべて表示に戻す' : 'Show all items'}</button>` : ''}
        </div>
      `;
      container.querySelector('#btnFcMlEmptyShowAll')?.addEventListener('click', fcMlClearDate);
      return;
    }

    const folders = (window.UserProgress && typeof window.UserProgress.getMylistFolders === 'function')
      ? window.UserProgress.getMylistFolders()
      : [{ id: 'folder_class_words', name: '授業で習った言葉' }];

    if (!fcMlState.visibleCount || fcMlState.visibleCount < FC_MYLIST_PAGE_SIZE) {
      fcMlState.visibleCount = FC_MYLIST_PAGE_SIZE;
    }
    const visibleLimit = Math.min(items.length, fcMlState.visibleCount);
    const htmlParts = new Array(visibleLimit);

    for (let idx = 0; idx < visibleLimit; idx++) {
      const item = items[idx];
      const k = String(item.word || item.id || '').trim();
      const isOpen = fcMlState.openKeys.has(k);
      const isKnown = item.status === 'known';
      const isEditingMemo = fcMlState.editingMemoKey === k;
      const itemDateStr = getFcItemSavedDateKey(item);
      const shortDateBadge = itemDateStr ? ` · ${fcMlFormatShortDate(itemDateStr)}` : '';
      const subMeta = `${item.subTag || (isJa ? 'フラッシュカード' : 'Flashcards')} · ${fcMlFormatFolderLabel(item.folderName, isJa)}${shortDateBadge}`;

      const statusPill = isKnown
        ? `<span class="fcml-pill fcml-st-known">${fcMlIco('check', 11)}<span>${isJa ? '覚えた' : 'Learned'}</span></span>`
        : `<span class="fcml-pill fcml-st-review">${fcMlIco('rotate', 11)}<span>${isJa ? '復習' : 'Review'}</span></span>`;
      const askPill = item.askTeacher
        ? `<span class="fcml-pill fcml-st-ask">${fcMlIco('help', 11)}<span>${isJa ? '質問' : 'Question'}</span></span>`
        : '';
      const wrongPill = item.isWrong
        ? `<span class="fcml-pill fcml-st-wrong">${fcMlIco('xCircle', 11)}<span>${isJa ? '不正解' : 'Missed'}</span></span>`
        : '';

      let detailHtml = '';
      if (isOpen) {
        let memoHtml = '';
        if (item.askTeacher || isEditingMemo) {
          if (isEditingMemo) {
            memoHtml = `
              <div style="display:flex; gap:6px; align-items:center;" class="fcml-stop">
                <input type="text" class="fcml-memo-inp" value="${escapeHtml(item.askMemo || '')}" placeholder="${isJa ? '先生に聞きたいことを一言メモ...' : 'Add a quick note to ask your teacher...'}" style="flex:1; padding:7px 10px; border-radius:10px; border:1.25px solid #B9DFBD; background:#FFFFFF; font-size:0.8rem; outline:none;">
                <button type="button" class="fcml-navy-btn fcml-memo-save" style="padding:6px 12px;">${isJa ? '保存' : 'Save'}</button>
                <button type="button" class="fcml-util-btn fcml-memo-cancel">${isJa ? '取消' : 'Cancel'}</button>
              </div>`;
          } else {
            memoHtml = `
              <div class="fcml-ask-box fcml-stop">
                <div style="display:flex; align-items:center; gap:6px; min-width:0;">
                  ${fcMlIco('help', 14)}
                  <span>${escapeHtml(item.askMemo || (isJa ? '質問メモ未入力（編集から追記できます）' : 'No note yet (click Edit to add)'))}</span>
                </div>
                <div style="display:flex; gap:6px; flex-shrink:0;">
                  <button type="button" class="fcml-util-btn fcml-memo-edit" style="padding:3px 9px; font-size:0.72rem;">${isJa ? '編集' : 'Edit'}</button>
                  <button type="button" class="fcml-act-btn on-known fcml-memo-resolve" style="padding:3px 9px; font-size:0.72rem;">${isJa ? '解決' : 'Resolved'}</button>
                </div>
              </div>`;
          }
        }
        const exNatClean = String(item.exampleNative || '').replace(/<br\s*\/?>/gi, '\n');
        detailHtml = `
          <div class="fcml-row-detail fcml-stop">
            <div>
              ${item.reading ? `<div class="card-reading-text" style="font-size:0.78rem; color:#64748B; font-weight:600;">${escapeHtml(item.reading)}</div>` : ''}
              <div style="font-size:0.9rem; color:#0F172A; font-weight:700; line-height:1.45;">${escapeHtml(item.meaning || (isJa ? '（意味なし）' : '(No meaning)'))}</div>
            </div>
            ${item.exampleJa ? `
              <div class="fcml-example">
                <div style="min-width:0;">
                  <div class="jp-font" style="font-size:0.86rem; color:#0F172A; line-height:1.65;">${item.exampleJa}</div>
                  ${exNatClean ? `<div style="font-size:0.76rem; color:#64748B; margin-top:4px; line-height:1.45; white-space:pre-line;">${escapeHtml(exNatClean)}</div>` : ''}
                </div>
                <button type="button" class="fcml-icon-btn fcml-speak-ex" title="${isJa ? '例文音声' : 'Play example'}">${fcMlIco('volume', 14)}</button>
              </div>` : ''}
            ${memoHtml}
            <div class="fcml-actions">
              <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px;">
                <button type="button" class="fcml-act-btn fcml-set-review ${!isKnown ? 'on-review' : ''}">${fcMlIco('rotate', 12)}<span>${isJa ? 'あとで復習' : 'Review later'}</span></button>
                <button type="button" class="fcml-act-btn fcml-set-known ${isKnown ? 'on-known' : ''}">${fcMlIco('check', 12)}<span>${isJa ? '覚えた' : 'Learned'}</span></button>
                <button type="button" class="fcml-act-btn fcml-toggle-ask ${item.askTeacher ? 'on-ask' : ''}">${fcMlIco('help', 12)}<span>${isJa ? '先生に聞く' : 'Ask Teacher'}</span></button>
                <button type="button" class="fcml-act-btn fcml-open-card">${fcMlIco('play', 11)}<span>${isJa ? 'カードで見る' : 'Practice'}</span></button>
                <div style="display:inline-flex; align-items:center; gap:5px; padding:4px 10px; border-radius:999px; background:#FFFFFF; border:1px solid #E2E8F0; color:#64748B;">
                  ${fcMlIco('folder', 12)}
                  <select class="fcml-folder-sel" style="border:none; background:transparent; outline:none; font-size:0.74rem; font-weight:700; color:#334155; cursor:pointer; max-width:145px;">
                    ${folders.map(f => `<option value="${escapeHtml(f.id)}" ${item.folderId === f.id ? 'selected' : ''}>${escapeHtml(fcMlFormatFolderLabel(f.name, isJa))}</option>`).join('')}
                  </select>
                </div>
              </div>
              <button type="button" class="fcml-icon-btn fcml-del-item" title="${isJa ? '削除' : 'Remove'}">${fcMlIco('trash', 15)}</button>
            </div>
          </div>`;
      }

      htmlParts[idx] = `
        <div class="fcml-row" data-fcml-idx="${idx}">
          <div class="fcml-row-head">
            <div style="min-width:0;">
              <div class="fcml-row-title jp-font ${isKnown ? 'known' : ''}">${escapeHtml(item.word || '')}</div>
              <div class="fcml-row-meta">${escapeHtml(subMeta)}</div>
            </div>
            <div class="fcml-row-right">
              ${wrongPill}${askPill}${statusPill}
              <button type="button" class="fcml-icon-btn fcml-speak-word" title="${isJa ? '発音を再生' : 'Play audio'}">${fcMlIco('volume', 15)}</button>
              <span style="color:#94A3B8; display:inline-flex; transition:transform 0.14s; ${isOpen ? 'transform:rotate(180deg);' : ''}">${fcMlIco('chevronDown', 15)}</span>
            </div>
          </div>
          ${detailHtml}
        </div>`;
    }

    const remaining = items.length - visibleLimit;
    if (remaining > 0) {
      const nextStep = Math.min(FC_MYLIST_PAGE_SIZE, remaining);
      htmlParts.push(`
        <div id="fcMlLoadMoreSentinel" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:8px; padding:18px 12px 24px;">
          <button type="button" id="btnFcMlLoadMore" class="fcml-util-btn" style="font-weight:700; padding:8px 16px;">
            ${isJa ? `さらに ${nextStep}件 を表示（残り ${remaining}件）` : `Show ${nextStep} more (${remaining} left)`}
          </button>
          <button type="button" id="btnFcMlLoadAll" class="fcml-util-btn" style="padding:8px 14px; color:#64748B;">
            ${isJa ? `すべて表示 (${items.length}件)` : `Show all (${items.length})`}
          </button>
        </div>`);
    }

    container.innerHTML = htmlParts.join('');

    if (remaining > 0 && typeof IntersectionObserver !== 'undefined') {
      const sentinel = document.getElementById('fcMlLoadMoreSentinel');
      if (sentinel) {
        _fcMlLoadObserver = new IntersectionObserver((entries) => {
          if (entries.some(en => en.isIntersecting)) {
            if (_fcMlLoadObserver) { _fcMlLoadObserver.disconnect(); _fcMlLoadObserver = null; }
            fcMlState.visibleCount = Math.min(items.length, (fcMlState.visibleCount || FC_MYLIST_PAGE_SIZE) + FC_MYLIST_PAGE_SIZE);
            renderMylistItems();
          }
        }, { rootMargin: '240px' });
        _fcMlLoadObserver.observe(sentinel);
      }
    }
  }

  // --- Admin Student Management Rendering ---
  function renderAdminStudentList() {
    const container = document.getElementById('adminStudentList');
    const targetSelect = document.getElementById('adminTargetStudent');

    // Populate Quick Student Switcher at top of Teacher Dashboard Manager
    const quickSwitchSelect = document.getElementById('adminQuickSwitchStudent');
    if (quickSwitchSelect) {
      const curSid = currentStudent ? currentStudent.id : 'haku';
      let swHtml = `<option value="haku" ${(curSid === 'haku' || curSid === 'admin') ? 'selected' : ''}>ハク先生のみ（生徒未選択）</option>`;
      students.filter(s => s.id !== 'haku' && s.id !== 'admin').forEach(st => {
        swHtml += `<option value="${st.id}" ${st.id === curSid ? 'selected' : ''}>${st.id}: ${st.name} [${(st.lang || 'en').toUpperCase()}]</option>`;
      });
      quickSwitchSelect.innerHTML = swHtml;
      quickSwitchSelect.value = curSid;
    }

    // Populate Target Student dropdown for adding cards
    if (targetSelect) {
      const curSid = (currentStudent && currentStudent.id !== 'haku' && currentStudent.id !== 'admin') ? currentStudent.id : 'all';
      const currentSelected = (targetSelect.dataset.userPicked === '1' && targetSelect.value) ? targetSelect.value : curSid;
      let optionsHtml = `<option value="all">全員共有デッキ (All Students)</option>`;
      students.filter(s => s.id !== 'haku' && s.id !== 'admin').forEach(st => {
        optionsHtml += `<option value="${st.id}">[${st.id}] ${st.name} (${st.lang})</option>`;
      });
      targetSelect.innerHTML = optionsHtml;
      targetSelect.value = currentSelected;
    }

    const subAll = (window.AppAuth && typeof window.AppAuth.getAllSubmissionsSummary === 'function')
      ? window.AppAuth.getAllSubmissionsSummary()
      : { totalGreenCount: 0, byStudent: {} };

    const dashGreenBadge = document.getElementById('adminDashboardGreenBadge');
    if (dashGreenBadge) {
      if (subAll.totalGreenCount > 0) {
        dashGreenBadge.textContent = `${subAll.totalGreenCount}件提出あり`;
        dashGreenBadge.classList.remove('hidden');
      } else {
        dashGreenBadge.classList.add('hidden');
      }
    }

    if (!container) return;
    container.innerHTML = '';

    students.forEach(st => {
      // Don't show admin entries in normal student list or mark specially
      const isTeacher = (st.id === 'haku' || st.id === 'admin');
      const isCurrentLoggedIn = currentStudent && currentStudent.id === st.id;
      const stSub = (!isTeacher && subAll.byStudent) ? subAll.byStudent[st.id] : null;
      const hasGreenSub = !!(stSub && stSub.hasGreenSubmission);
      const row = document.createElement('div');
      row.className = `flex items-center justify-between p-1.5 sm:p-2 rounded-xl bg-white border transition ${
        hasGreenSub
          ? 'border-emerald-400 bg-emerald-50/40 ring-1 ring-emerald-300/50'
          : (isCurrentLoggedIn ? 'border-coralPink bg-rose-50/30 ring-1 ring-coralPink/30' : 'border-slate-200 hover:border-slate-300')
      } shadow-2xs text-xs gap-1`;
      row.innerHTML = `
        <div class="btn-select-student flex-1 min-w-0 flex items-center space-x-1 sm:space-x-1.5 cursor-pointer hover:opacity-80 py-0.5" title="${isTeacher ? 'クリックして先生ダッシュボードを開く' : 'クリックしてこの生徒としてログイン'}">
          ${hasGreenSub ? '<span class="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" title="未確認の宿題・日記提出あり"></span>' : ''}
          <span class="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">${st.id}</span>
          <span class="font-bold text-slate-800 truncate text-xs sm:text-sm font-jp">${st.name}</span>
          <span class="text-[9px] px-1.5 py-0.2 rounded font-semibold bg-lightBlueBg text-deepNavy shrink-0">${st.lang}</span>
          ${hasGreenSub ? `<span class="text-[9px] px-1.5 py-0.2 rounded-full font-extrabold bg-emerald-500 text-white shrink-0">🟢 提出(${stSub.greenCount})</span>` : ''}
          ${isCurrentLoggedIn ? '<span class="text-[9px] px-1.5 py-0.2 rounded font-bold bg-coralPink text-white shrink-0">利用中</span>' : ''}
        </div>
        <div class="flex items-center space-x-0.5 shrink-0">
          <span class="font-mono text-[10px] text-rose-600 font-bold bg-rose-50 px-1.5 py-0.5 rounded-md border border-rose-100 whitespace-nowrap" title="パスコード">
            PIN: ${st.passcode}
          </span>
          ${!isTeacher ? `
            <button class="btn-login-as-student p-1 sm:p-1.5 rounded-lg ${isCurrentLoggedIn ? 'bg-coralPink text-white shadow-2xs' : 'bg-slate-100 hover:bg-deepNavy hover:text-white text-slate-700'} transition flex items-center justify-center active:scale-95" title="${st.name}としてログイン">
              <i data-lucide="log-in" class="w-3.5 h-3.5"></i>
            </button>
            <button class="btn-edit-student p-1 sm:p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition active:scale-95" title="生徒情報を編集">
              <i data-lucide="edit-3" class="w-3.5 h-3.5"></i>
            </button>
            <button class="btn-delete-student p-1 sm:p-1.5 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition active:scale-95" title="生徒を削除">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          ` : '<button type="button" class="btn-open-teacher-dash text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2 py-0.5 rounded-full transition whitespace-nowrap" title="先生ダッシュボードを開く">ダッシュボード ↗</button>'}
        </div>
      `;
      if (window.lucide) lucide.createIcons({ root: row });

      if (isTeacher) {
        const openTeacherDash = () => {
          window.location.href = 'teacher_dashboard.html';
        };
        const selectTeacherBtn = row.querySelector('.btn-select-student');
        if (selectTeacherBtn) selectTeacherBtn.addEventListener('click', openTeacherDash);
        const dashBtn = row.querySelector('.btn-open-teacher-dash');
        if (dashBtn) {
          dashBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openTeacherDash();
          });
        }
      } else {
        const handleLoginAs = async () => {
          await setStudent(st);
          renderAdminStudentList();
          switchView('mylist');
          showToast(`生徒「${st.name}」としてログインしました！🎓`);
        };

        const selectStudentBtn = row.querySelector('.btn-select-student');
        if (selectStudentBtn) {
          selectStudentBtn.addEventListener('click', handleLoginAs);
        }

        const loginBtn = row.querySelector('.btn-login-as-student');
        if (loginBtn) {
          loginBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            handleLoginAs();
          });
        }

        const editBtn = row.querySelector('.btn-edit-student');
        if (editBtn) {
          editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openEditStudentModal(st);
          });
        }

        const delBtn = row.querySelector('.btn-delete-student');
        if (delBtn) {
          delBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!confirm(`生徒「${st.name}」（ID: ${st.id}）を削除しますか？`)) return;
            students = students.filter(s => s.id !== st.id);
            safeLocalStorageSet('haku_students', JSON.stringify(students));
            renderAdminStudentList();
          });
        }
      }

      container.appendChild(row);
    });
  }

  // --- Batch Import Logic for Haku-sensei ---
  function showImportBanner(isSuccess, title, message, wordsList = [], studentObj = null) {
    const banner = document.getElementById('adminImportResultBanner');
    const icon = document.getElementById('adminImportResultIcon');
    const titleEl = document.getElementById('adminImportResultTitle');
    const textEl = document.getElementById('adminImportResultText');
    const chipsEl = document.getElementById('adminImportWordChips');
    const btn = document.getElementById('btnAdminViewStudentMylist');
    if (!banner) return;

    banner.classList.remove('hidden', 'bg-emerald-50', 'border-emerald-300', 'text-emerald-900', 'bg-rose-50', 'border-rose-300', 'text-rose-900', 'bg-[#EAF7F5]', 'border-[#A7DCD7]', 'text-[#0B6B63]', 'bg-[#F2F8F5]', 'border-[#C5DDD2]', 'text-[#264E40]');
    if (isSuccess) {
      banner.classList.add('bg-[#F2F8F5]', 'border-[#C5DDD2]', 'text-[#264E40]');
      if (icon) {
        icon.className = 'w-5 h-5 text-[#548774] shrink-0 mt-0.5';
        icon.setAttribute('data-lucide', 'check-circle');
      }
      if (titleEl) {
        titleEl.textContent = title || '追加できました';
        titleEl.className = 'font-extrabold text-sm mb-1 leading-snug text-[#264E40]';
      }
      if (textEl) {
        textEl.textContent = message;
        textEl.className = 'text-xs text-[#3D6A5A] leading-relaxed';
      }
      if (chipsEl) {
        if (wordsList && wordsList.length > 0) {
          chipsEl.innerHTML = wordsList.map(w => `<span class="px-2 py-0.5 bg-white border border-[#CDE0D7] text-[#2D5A4B] rounded-lg text-[11px] font-bold">${escapeHtml(w)}</span>`).join('');
          chipsEl.classList.remove('hidden');
        } else {
          chipsEl.classList.add('hidden');
        }
      }
      if (btn) {
        btn.className = 'shrink-0 px-3 py-1.5 bg-white hover:bg-[#EAF4EF] text-[#264E40] border border-[#9FC4B5] rounded-full text-xs font-bold transition';
        if (studentObj && studentObj.id !== 'all') {
          btn.textContent = `生徒「${studentObj.name}」の画面で確認 →`;
          btn.onclick = async () => {
            btn.disabled = true;
            btn.textContent = '読込中...';
            try {
              await setStudent(studentObj);
              switchView('mylist');
            } finally {
              btn.disabled = false;
              btn.textContent = `生徒「${studentObj.name}」の画面で確認 →`;
            }
          };
          btn.classList.remove('hidden');
        } else {
          btn.textContent = 'マイリストを確認 →';
          btn.onclick = () => {
            switchView('mylist');
          };
          btn.classList.remove('hidden');
        }
      }
    } else {
      banner.classList.add('bg-rose-50', 'border-rose-300', 'text-rose-900');
      if (icon) {
        icon.className = 'w-5 h-5 text-rose-600 shrink-0 mt-0.5';
        icon.setAttribute('data-lucide', 'alert-circle');
      }
      if (titleEl) {
        titleEl.textContent = title || 'エラー：追加できませんでした';
        titleEl.className = 'font-extrabold text-sm mb-1 leading-snug text-rose-900';
      }
      if (textEl) {
        textEl.textContent = message;
        textEl.className = 'text-xs text-rose-800 leading-relaxed';
      }
      if (chipsEl) chipsEl.classList.add('hidden');
      if (btn) btn.classList.add('hidden');
    }
    if (window.lucide) lucide.createIcons();
  }

  // --- Batch Import Logic for Haku-sensei ---
  let isImporting = false;
  async function executeImport() {
    if (isImporting) return;
    const btnExecute = document.getElementById('btnExecuteImport');
    const originalBtnHtml = btnExecute ? btnExecute.innerHTML : '';

    const rawText = document.getElementById('adminImportText').value.trim();
    const target = document.getElementById('adminTargetStudent').value;
    const targetFolderSelect = document.getElementById('adminImportFolderSelect')?.value || 'folder_class_words';
    if (!rawText) {
      showImportBanner(false, '❌ エラー：テキストが入力されていません', '貼り付けエリアに単語テキストを入力してから「デッキに一括追加する」を押してください。');
      showToast('インポートするテキストを入力してください');
      return;
    }

    isImporting = true;
    if (btnExecute) {
      btnExecute.disabled = true;
      btnExecute.innerHTML = '<span class="inline-block animate-spin mr-2">⏳</span>クラウドへ保存中...';
    }

    try {
      // Smart splitting: support newline-separated, single-line comma/space-separated, and markdown tables
      let rawItems = [];
      if (rawText.includes('\n')) {
        rawItems = rawText.split('\n');
      } else {
        // Single continuous line like: 観光地（かんこうち）,tourist destination 飲食店（いんしょくてん）,restaurant
        const regexPattern = /([^\s,，\t]+(?:（[^）]+）|\([^)]+\))?)\s*[,，\t]\s*([^,，\t\n]+?)(?=(?:\s+[^\s,，\t]+(?:（[^）]+）|\([^)]+\))?\s*[,，\t])|$)/g;
        let match;
        while ((match = regexPattern.exec(rawText)) !== null) {
          if (match[1] && match[2]) {
            rawItems.push(`${match[1].trim()}\t${match[2].trim()}`);
          }
        }
        if (rawItems.length === 0) {
          rawItems = [rawText];
        }
      }

      let addedCount = 0;
      const addedCardIds = [];
      const addedWords = [];

      const importLangOption = document.getElementById('adminImportLangSelect')?.value || 'auto';
      const targetStudentObj = students.find(s => s.id === target);
      const targetStudentLang = targetStudentObj ? targetStudentObj.lang : 'en';

      // Helper: Dictionary lookup across DICT_DATA, CLASS_VOCAB_DATA, INITIAL_VOCAB_DATA, JLPT_VOCAB
      const lookupDictionary = (w) => {
        if (!w) return null;
        if (window.DICT_DATA && Array.isArray(window.DICT_DATA)) {
          const entry = window.DICT_DATA.find(d => d.w === w);
          if (entry) {
            return {
              reading: entry.r || entry.w,
              en: (entry.m && entry.m.join(', ')) || '',
              zh: (entry.zh && entry.zh.join(', ')) || '',
              fr: (entry.fr && entry.fr.join(', ')) || ''
            };
          }
        }
        if (window.CLASS_VOCAB_DATA && Array.isArray(window.CLASS_VOCAB_DATA)) {
          const c = window.CLASS_VOCAB_DATA.find(x => x.word === w);
          if (c) {
            return {
              reading: c.reading || c.word,
              en: (c.meaning && c.meaning.en) || '',
              zh: (c.meaning && (c.meaning.zh_TW || c.meaning.zh_CN || c.meaning.zh_HK)) || '',
              ko: (c.meaning && c.meaning.ko) || '',
              fr: (c.meaning && c.meaning.fr) || ''
            };
          }
        }
        if (window.INITIAL_VOCAB_DATA && Array.isArray(window.INITIAL_VOCAB_DATA)) {
          const c = window.INITIAL_VOCAB_DATA.find(x => x.word === w);
          if (c) {
            return {
              reading: c.reading || c.word,
              en: (c.meaning && c.meaning.en) || '',
              zh: (c.meaning && (c.meaning.zh_TW || c.meaning.zh_CN || c.meaning.zh_HK)) || '',
              ko: (c.meaning && c.meaning.ko) || '',
              fr: (c.meaning && c.meaning.fr) || ''
            };
          }
        }
        const jlptVocabDbForLookup = window.JLPT_VOCAB || (typeof JLPT_VOCAB !== 'undefined' ? (window.JLPT_VOCAB = JLPT_VOCAB) : null);
        if (jlptVocabDbForLookup) {
          for (const lvl of ['N5', 'N4', 'N3', 'N2', 'N1']) {
            const list = jlptVocabDbForLookup[lvl] || [];
            const entry = list.find(x => x.word === w);
            if (entry) {
              return {
                reading: entry.reading || entry.k || entry.word,
                en: (entry.meanings && entry.meanings.join(', ')) || ''
              };
            }
          }
        }
        return null;
      };

      let allCustomCards = [];
      try {
        allCustomCards = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]');
      } catch (e) { allCustomCards = []; }

      rawItems.forEach(line => {
        line = line.trim();
        if (!line || line.startsWith('#')) return;
        // Skip table header divider e.g. |---|---|
        if (/^\|?\s*[-:\s|]+\s*\|?$/.test(line)) return;
        // Skip header lines or metadata labels
        if (/^(フラッシュカード|単語一覧|今日の単語|インポート用|コピー用|リスト用|【|#|No\.|番号)/i.test(line) || 
            line.endsWith('インポート用:') || line.endsWith('インポート用：') || 
            line.endsWith('一覧:') || line.endsWith('一覧：')) return;
        if (/^\|?\s*(単語|言葉|語彙|Word|Japanese|No)\s*\|/i.test(line)) return;

        // Strip leading numbers (1. / ① / (1)) and bullet points (・ / ◆ / ■ / ● / ★ / ☆ / - / *)
        line = line.replace(/^[\(\（]?[①-⑳\d]+[\)\）\.\:\s、\-]+/, '').trim();
        line = line.replace(/^[・◆■●★☆\-*]\s*/, '').trim();
        if (!line) return;

        // Universal column parsing
        let parts = [];
        if (line.includes('|')) {
          parts = line.split('|').map(s => s.trim()).filter((s, idx, arr) => {
            if ((idx === 0 || idx === arr.length - 1) && s === '') return false;
            return true;
          });
        } else if (line.includes('\t')) {
          parts = line.split('\t').map(s => s.trim()).filter(s => s !== '');
        } else if (line.includes('  ') || line.includes('\u3000')) {
          parts = line.split(/[\t\u3000]|\s{2,}/).map(s => s.trim()).filter(s => s !== '');
        } else if (/^[^:：\s]+(?:（[^）]+）|\([^)]+\))?\s*[:：]\s*.+$/.test(line)) {
          const colonIdx = line.search(/[:：]/);
          parts = [line.slice(0, colonIdx).trim(), line.slice(colonIdx + 1).trim()];
        } else if (/^[^-\s]+(?:（[^）]+）|\([^)]+\))?\s+[-–—]\s+.+$/.test(line)) {
          const dashMatch = line.match(/^(.*?)\s+[-–—]\s+(.*)$/);
          if (dashMatch) {
            parts = [dashMatch[1].trim(), dashMatch[2].trim()];
          } else {
            parts = [line.trim()];
          }
        } else if (line.includes(',') || line.includes('，')) {
          parts = line.split(/[,，]/).map(s => s.trim()).filter(s => s !== '');
        } else {
          parts = [line.trim()];
        }

        if (parts.length >= 1) {
          const rawWord = parts[0].trim();
          if (!rawWord) return;

          // 1. Extract word and reading
          let word = rawWord;
          let reading = '';
          let cols = parts.slice(1);

          // Safeguard 1: Reverse order detection!
          // If word has NO Japanese kana or kanji, and any col has Japanese, automatically swap them!
          const hasKanaOrKanji = (s) => /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf]/.test(s);
          const hasRomanOrForeign = (s) => /[a-zA-Z\uac00-\ud7a3āēīōūáéíóúàèìòùâêîôûǎěǐǒǔ]/.test(s);
          if (cols.length >= 1 && !hasKanaOrKanji(word)) {
            const jpColIdx = cols.findIndex(c => hasKanaOrKanji(c));
            if (jpColIdx >= 0) {
              const temp = cols[jpColIdx];
              cols[jpColIdx] = word;
              word = temp;
            }
          }

          const match = word.match(/^(.*?)[（\(](.*?)[）\)]/);
          if (match) {
            word = match[1].trim();
            reading = match[2].trim();
          } else if (cols.length >= 2 && /^[ぁ-んァ-ヶー〜・\s]+$/.test(cols[0])) {
            // Format where col 0 is Word and col 1 is Reading: e.g. 食べる \t たべる \t 吃 \t to eat
            reading = cols[0].trim();
            cols = cols.slice(1);
          }

          // Safeguard 2: Ensure reading is strictly Japanese kana
          if (reading && hasRomanOrForeign(reading)) {
            reading = '';
          }

          // Dictionary lookup for missing reading or missing meanings
          const dictInfo = lookupDictionary(word);
          if (!reading && dictInfo && dictInfo.reading) {
            reading = dictInfo.reading;
          }

          let parsedNative = '';
          let parsedEn = '';
          let exJa = '';
          let exTrans = '';
          let related = '';

          // Helper detection functions
          const isEnglish = (s) => /^[a-zA-Z0-9\s,.'"\(\)\/\-]+$/.test(s.trim()) && /[a-zA-Z]{2,}/.test(s);
          const isJapaneseSentence = (s) => /[\u3040-\u309f]/.test(s) && (/[。、！？]/.test(s) || s.includes('A:') || s.includes('A：') || s.length > 10);

          // Distribute columns intelligently
          if (cols.length >= 4 && isJapaneseSentence(cols[1])) {
            // 5-column format: [0]意味(母国語(英語)) \t [1]日本語例文 \t [2]例文訳 \t [3]関連語・使い分け解説(related)
            if (isEnglish(cols[0])) {
              parsedEn = cols[0];
            } else {
              parsedNative = cols[0];
            }
            exJa = cols[1];
            exTrans = cols[2];
            related = cols.slice(3).join('\t');
          } else if (cols.length === 3 && isJapaneseSentence(cols[1])) {
            if (isEnglish(cols[0])) {
              parsedEn = cols[0];
            } else {
              parsedNative = cols[0];
            }
            exJa = cols[1];
            exTrans = cols[2];
          } else if (cols.length === 2 && isJapaneseSentence(cols[1])) {
            if (isEnglish(cols[0])) {
              parsedEn = cols[0];
            } else {
              parsedNative = cols[0];
            }
            exJa = cols[1];
          } else {
            for (const col of cols) {
              const c = col.trim();
              if (!c) continue;
              if (isJapaneseSentence(c) && !exJa) {
                exJa = c;
              } else if (exJa && !exTrans) {
                exTrans = c;
              } else if (isEnglish(c) && !parsedEn) {
                parsedEn = c;
              } else if (!parsedNative) {
                parsedNative = c;
              } else if (!parsedEn) {
                parsedEn = c;
              } else if (!exJa) {
                exJa = c;
              } else if (!exTrans) {
                exTrans = c;
              } else if (!related) {
                related = c;
              }
            }
          }

          // 🛡️ Nuance / Distinction Guard: Ensure "vs" explanations NEVER leak into Meaning (1st place)
          // Difference explanations strictly belong in Related / Conjugations (2nd place)
          if (parsedNative && (/\bvs\b|【使い分け】|とは違/i.test(parsedNative))) {
            if (!related) related = parsedNative;
            else if (!related.includes(parsedNative)) related = `${related}\n${parsedNative}`;
            parsedNative = '';
          }
          if (parsedEn && (/\bvs\b|【使い分け】/i.test(parsedEn))) {
            if (!related) related = parsedEn;
            else if (!related.includes(parsedEn)) related = `${related}\n${parsedEn}`;
            parsedEn = '';
          }

          // Smart parser for packed bilingual meaning (e.g. "吃 (to eat)" or "去 / to go")
          if (parsedNative && !parsedEn) {
            const parenMatch = parsedNative.match(/^(.*?)[（\(\[](.*?)[）\)\]]$/);
            if (parenMatch) {
              const p1 = parenMatch[1].trim();
              const p2 = parenMatch[2].trim();
              if (isEnglish(p2)) {
                parsedNative = p1 || p2;
                parsedEn = p2;
              } else if (isEnglish(p1)) {
                parsedNative = p2;
                parsedEn = p1;
              }
            } else if (parsedNative.includes('/')) {
              const slashParts = parsedNative.split('/').map(s => s.trim());
              const enPart = slashParts.find(s => isEnglish(s));
              const nativePart = slashParts.find(s => !isEnglish(s));
              if (enPart && nativePart) {
                parsedEn = enPart;
                parsedNative = nativePart;
              }
            }
          }

          // Automatic fallback lookup if either or both are missing
          if (!parsedEn && !parsedNative && dictInfo) {
            if (dictInfo.en) parsedEn = dictInfo.en;
            if (dictInfo.zh) parsedNative = dictInfo.zh;
            if (dictInfo.ko && targetStudentLang === 'ko') parsedNative = dictInfo.ko;
            if (dictInfo.fr && targetStudentLang === 'fr') parsedNative = dictInfo.fr;
          }
          if (!parsedNative && parsedEn) {
            const fb = getFallbackMeaningForWord(word, targetStudentLang);
            if (fb) parsedNative = fb;
          }
          if (!parsedEn && parsedNative) {
            if (dictInfo && dictInfo.en) {
              parsedEn = dictInfo.en;
            }
          }

          if (!parsedEn && !parsedNative) {
            parsedEn = word;
            parsedNative = word;
          }

          // Determine specific language to assign
          const activeLangKey = (importLangOption !== 'auto') ? importLangOption : (targetStudentLang !== 'en' ? targetStudentLang : 'zh_TW');

          const meaningObj = {
            en: parsedEn || parsedNative || 'Meaning',
            ja: word,
            zh_TW: parsedNative || parsedEn || '意思',
            zh_CN: parsedNative || parsedEn || '意思',
            ko: parsedNative || parsedEn || '뜻',
            zh_HK: parsedNative || parsedEn || '意思',
            fr: parsedEn || parsedNative || 'Sens'
          };

          if (activeLangKey && activeLangKey !== 'en') {
            meaningObj[activeLangKey] = parsedNative || parsedEn;
          }
          if (parsedEn) {
            meaningObj.en = parsedEn;
          }
          if (parsedNative) {
            if (!meaningObj.zh_TW || meaningObj.zh_TW === '意思') meaningObj.zh_TW = parsedNative;
            if (!meaningObj.zh_CN || meaningObj.zh_CN === '意思') meaningObj.zh_CN = parsedNative;
            if (!meaningObj.zh_HK || meaningObj.zh_HK === '意思') meaningObj.zh_HK = parsedNative;
          }

          // Find dictionary example if exJa is not explicitly provided
          let resolvedJa = '';
          let resolvedEn = '';
          let resolvedZhTW = '';
          let resolvedZhCN = '';
          let resolvedKo = '';
          let resolvedZhHK = '';
          let resolvedFr = '';

          if (exJa) {
            let cleanExJa = exJa.trim();
            let extractedExTrans = '';

            if (exTrans) {
              // 別カラムに訳文がある場合は日本語例文内の「〜ですか？」等で誤分割しない
              extractedExTrans = exTrans.trim();
            } else {
              const matchExWithTrans = cleanExJa.match(/^([\s\S]*?[。！？](?:」|』)?(?:\s*[（\(][\u3040-\u309F\u30A0-\u30FF・ー\s、。]+[）\)])?)\s+([^（\(「』」]+.*)$/);
              if (matchExWithTrans) {
                cleanExJa = matchExWithTrans[1].trim();
                extractedExTrans = matchExWithTrans[2].trim();
              }
            }

            cleanExJa = cleanExJa.replace(/\s*[（\(][\u3040-\u309F\u30A0-\u30FF・ー\s、。]+[）\)]\s*$/, '').trim();
            cleanExJa = cleanExJa.replace(/([\u4e00-\u9faf\u3400-\u4dbf]+)[（\(]([\u3040-\u309f]+)[）\)]/g, '<ruby>$1<rt>$2</rt></ruby>');

            resolvedJa = cleanExJa;
            if (extractedExTrans) {
              const trailingEnMatch = extractedExTrans.match(/\(([^()]*[a-zA-Z]{2,}[^()]*)\)\s*$/);
              const extractedEnOnly = trailingEnMatch ? trailingEnMatch[1].trim() : (isEnglish(extractedExTrans) ? extractedExTrans : '');
              resolvedZhTW = extractedExTrans;
              resolvedZhCN = extractedExTrans;
              resolvedZhHK = extractedExTrans;
              resolvedEn = extractedEnOnly || resolvedJa;
              resolvedKo = extractedExTrans;
              resolvedFr = extractedEnOnly || extractedExTrans;
            } else {
              resolvedEn = resolvedJa;
              resolvedZhTW = resolvedJa;
              resolvedZhCN = resolvedJa;
              resolvedKo = resolvedJa;
              resolvedZhHK = resolvedJa;
              resolvedFr = resolvedJa;
            }
          }

          if (!resolvedJa) {
            const dictMap = window.DICT_EXAMPLES_MAP || {};
            const matchedEx = dictMap[word] || (reading ? dictMap[reading] : null);
            if (matchedEx && matchedEx.ja) {
              resolvedJa = matchedEx.ja;
              resolvedEn = matchedEx.en || matchedEx.ja;
              resolvedZhTW = matchedEx.zh_TW || matchedEx.en || matchedEx.ja;
              resolvedZhCN = matchedEx.zh_CN || matchedEx.en || matchedEx.ja;
              resolvedKo = matchedEx.ko || matchedEx.en || matchedEx.ja;
              resolvedZhHK = matchedEx.zh_HK || matchedEx.en || matchedEx.ja;
              resolvedFr = matchedEx.fr || matchedEx.en || matchedEx.ja;
            } else {
              const fallbackDlg = getNaturalDefaultDialogue(word, reading);
              resolvedJa = fallbackDlg.ja;
              resolvedEn = fallbackDlg.en;
              resolvedZhTW = fallbackDlg.zh_TW;
              resolvedZhCN = fallbackDlg.zh_CN;
              resolvedKo = fallbackDlg.ko;
              resolvedZhHK = fallbackDlg.zh_HK;
              resolvedFr = fallbackDlg.fr;
            }
          }

          // Card ID & deduplication (STRICTLY per-student: never reuse or overwrite another student's card ID/translation!)
          const targetOwnerId = (target === 'all') ? null : target;
          let cardId;
          const existingCustom = (Array.isArray(allCustomCards) ? allCustomCards : []).find(
            c => c && c.word === word && (c.studentId || null) === targetOwnerId && !isStubCard(c) && !isCorruptedCard(c) && !isForeignExclusiveCardIdForStudent(targetOwnerId, c.id)
          );
          if (existingCustom && existingCustom.id) {
            cardId = existingCustom.id;
          } else {
            cardId = `card_${Date.now()}_${Math.random().toString(36).substr(2, 6)}__${String(word).replace(/[\/\s]/g, '')}`;
          }

          const newCard = {
            id: cardId,
            word: word,
            reading: reading || word,
            category: '授業で習った言葉',
            studentId: target === 'all' ? null : target,
            meaning: meaningObj,
            example: {
              ja: resolvedJa,
              en: resolvedEn || resolvedJa,
              zh_TW: resolvedZhTW || resolvedJa,
              zh_CN: resolvedZhCN || resolvedJa,
              ko: resolvedKo || resolvedJa,
              zh_HK: resolvedZhHK || resolvedJa,
              fr: resolvedFr || resolvedJa
            },
            related: related || (reading ? `${reading}` : '重要表現'),
            createdAt: Date.now()
          };

          try {
            const stored = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]');
            const exIdx = stored.findIndex(c => c.id === newCard.id);
            if (exIdx >= 0) stored[exIdx] = newCard;
            else stored.push(newCard);
            safeLocalStorageSet('haku_all_custom_cards', JSON.stringify(stored));

            // Permanent immutable local archive backup
            const archive = JSON.parse(localStorage.getItem('haku_permanent_custom_archive') || '[]');
            const exAIdx = archive.findIndex(c => c.id === newCard.id);
            if (exAIdx >= 0) archive[exAIdx] = newCard;
            else archive.push(newCard);
            safeLocalStorageSet('haku_permanent_custom_archive', JSON.stringify(archive));
          } catch (e) {}

          const vIdx = vocabList.findIndex(c => c.id === newCard.id);
          if (vIdx >= 0) vocabList[vIdx] = newCard;
          else vocabList.push(newCard);

          recordWordNames([newCard]);
          addedCardIds.push(cardId);
          addedWords.push(word);
          addedCount++;
        }
      });

      if (addedCount === 0) {
        showImportBanner(false, '❌ エラー：単語を検出できませんでした', '貼り付けられた内容から単語を認識できませんでした。形式をご確認の上、再度お試しください。');
        showToast('単語が検出されませんでした。形式をご確認ください');
        return;
      }

      // どの生徒向けにインポートした場合でも、常にアプリのカスタム辞書マスターに登録
      safeLocalStorageSet('haku_vocab_data', JSON.stringify(vocabList));

      // 自己進化型辞書：インポートした単語・関連語・似た言葉・例文内の未登録語を自動チェック＆共有辞書へ自動追加
      if (window.SmartDictionary && typeof window.SmartDictionary.harvestLessonVocabulary === 'function') {
        const importedCardsForDict = addedCardIds
          .map(cid => vocabList.find(c => c && c.id === cid))
          .filter(Boolean);
        if (importedCardsForDict.length > 0) {
          window.SmartDictionary.harvestLessonVocabulary(importedCardsForDict, { source: 'flashcard_bulk_import' });
        }
      }

      const syncErrors = [];

      // Auto-add to My List and assign to requested folder!
      if (targetFolderSelect !== 'none') {
        const destFolderId = (targetFolderSelect === 'folder_class_words') ? 'folder_class_words' : '';
        const destFolderName = '授業で習った言葉';

        // Targets: if 'all', all students + guest; else the specific student
        const recipientStudentIds = (target === 'all') 
          ? [...students.map(s => s.id), 'guest'] 
          : [target];

        for (const stId of recipientStudentIds) {
          const key = `haku_mylist_${stId}`;
          const foldersKey = `haku_mylist_folders_${stId}`;
          const mapKey = `haku_mylist_card_map_${stId}`;

          // Folders
          let stFolders = [];
          try { stFolders = JSON.parse(localStorage.getItem(foldersKey) || '[]'); } catch (e) { stFolders = []; }
          if (destFolderId === 'folder_class_words') {
            if (!stFolders.find(f => f.id === 'folder_class_words')) {
              stFolders.unshift({ id: 'folder_class_words', name: destFolderName });
              safeLocalStorageSet(foldersKey, JSON.stringify(stFolders));
            }
          }

          // Card folder map
          let stMap = {};
          try { stMap = JSON.parse(localStorage.getItem(mapKey) || '{}'); } catch (e) { stMap = {}; }
          if (destFolderId) {
            addedCardIds.forEach(id => { stMap[id] = destFolderId; });
            safeLocalStorageSet(mapKey, JSON.stringify(stMap));
          }

          // Mylist items
          let stSet = [];
          try { stSet = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { stSet = []; }
          const setObj = new Set([...stSet, ...addedCardIds]);
          safeLocalStorageSet(key, JSON.stringify(Array.from(setObj)));

          // Record savedDate / addedAt in haku_mylist_meta_${stId} for every imported word (preserving earlier dates if already saved)
          const metaKey = `haku_mylist_meta_${stId}`;
          let stMeta = {};
          try { stMeta = JSON.parse(localStorage.getItem(metaKey) || '{}') || {}; } catch (e) { stMeta = {}; }
          if (!stMeta || typeof stMeta !== 'object' || Array.isArray(stMeta)) stMeta = {};
          const importNowIso = new Date().toISOString();
          const importTodayYmd = fcLocalYmd(importNowIso);
          addedWords.forEach(wRaw => {
            const wNorm = String(wRaw || '').replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '').replace(/<[^>]+>/g, '').replace(/[（\(].*?[）\)]/g, '').trim();
            if (!wNorm) return;
            const curM = (stMeta[wNorm] && typeof stMeta[wNorm] === 'object') ? stMeta[wNorm] : {};
            stMeta[wNorm] = {
              ...curM,
              ...(destFolderId ? { folderId: curM.folderId || destFolderId } : {}),
              addedAt: curM.addedAt || importNowIso,
              savedDate: curM.savedDate || importTodayYmd,
              updatedAt: importNowIso
            };
          });
          safeLocalStorageSet(metaKey, JSON.stringify(stMeta));

          // Synchronize to Cloud for this student safely through mutex with await
          if (stId !== 'guest') {
            const mylistCardIds = new Set(setObj);
            let studentCustomCards = [];
            try {
              const storedCustom = JSON.parse(localStorage.getItem('haku_all_custom_cards') || '[]');
              const existingStCustom = JSON.parse(localStorage.getItem(`haku_custom_cards_${stId}`) || '[]');
              const seenImportIds = new Set();
              [...vocabList, ...storedCustom, ...(Array.isArray(existingStCustom) ? existingStCustom : [])].forEach(c => {
                if (c && c.id && !seenImportIds.has(c.id) && mylistCardIds.has(c.id) && isCustomCardId(c.id) && c.section_num === undefined && !isStubCard(c) && !isCorruptedCard(c) && !c.isRebuilt) {
                  seenImportIds.add(c.id);
                  studentCustomCards.push(c);
                }
              });
              safeLocalStorageSet(`haku_custom_cards_${stId}`, JSON.stringify(studentCustomCards));
            } catch (e) {
              const seenFallback = new Set();
              vocabList.forEach(c => {
                if (c && c.id && !seenFallback.has(c.id) && mylistCardIds.has(c.id) && isCustomCardId(c.id) && c.section_num === undefined && !isStubCard(c) && !c.isRebuilt) {
                  seenFallback.add(c.id);
                  studentCustomCards.push(c);
                }
              });
            }
            if (isFirebaseReady && fbDb) {
              try {
                const ok = await syncStudentToCloudDirect(stId, {
                  mylist: Array.from(setObj),
                  folders: stFolders,
                  cardFolderMap: stMap,
                  mylistMeta: stMeta,
                  customCards: studentCustomCards,
                  wordNames: buildWordNamesFor(Array.from(setObj)),
                  _forceDeltaCardIds: addedCardIds,
                  updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                if (!ok) syncErrors.push(stId);
              } catch (syncErr) {
                console.warn('Sync student error during import:', syncErr);
                syncErrors.push(stId);
              }
            }
          }
        }

        // If the current logged in student is one of the recipients, reload their mylist state immediately
        const currentId = currentStudent ? currentStudent.id : 'guest';
        if (recipientStudentIds.includes(currentId)) {
          loadMylistForCurrentStudent();
        }
      }

      document.getElementById('adminImportText').value = '';
      updateActiveDeck();

      const targetName = (target && target !== 'all' && targetStudentObj) ? targetStudentObj.name : '全員共有デッキ';
      if (syncErrors.length > 0) {
        const warnTitle = `追加完了（一部クラウド同期エラー: ${syncErrors.join(', ')}）`;
        const errDetail = (window.UserProgress && typeof window.UserProgress.formatCloudSyncErrorJa === 'function' && window.__hakuLastFcSyncError)
          ? window.UserProgress.formatCloudSyncErrorJa(window.__hakuLastFcSyncError)
          : 'Firebaseクラウド同期で一部通信エラーが発生しました。通信環境をご確認ください。';
        const warnMsg = `生徒「${targetName}」の端末保存は完了しましたが、クラウド同期に失敗しました。原因：${errDetail}`;
        showImportBanner(false, warnTitle, warnMsg, addedWords, targetStudentObj);
        showToast(warnTitle, 5200);
      } else {
        const successTitle = `追加が完了しました！（全${addedCount}件）`;
        const successMsg = `追加先：生徒「${targetName}」のマイリスト（授業で習った言葉）へ反映・クラウド同期が完了しました。`;
        showImportBanner(true, successTitle, successMsg, addedWords, targetStudentObj);
        const bannerEl = document.getElementById('adminImportResultBanner');
        if (bannerEl && typeof bannerEl.scrollIntoView === 'function') {
          try { bannerEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
        }
      }

      if (typeof renderAdminStudentList === 'function') {
        renderAdminStudentList();
      }
    } catch (err) {
      console.error('Fatal import error:', err);
      showImportBanner(false, 'エラーが発生しました', err.message || 'インポート中にエラーが発生しました');
      showToast('エラーが発生しました');
    } finally {
      isImporting = false;
      if (btnExecute) {
        btnExecute.disabled = false;
        btnExecute.innerHTML = 'デッキに一括追加する';
      }
    }
  }

  // --- View Switching Navigation ---
  function switchView(viewName) {
    if (typeof stopJapaneseSpeech === 'function') stopJapaneseSpeech();
    document.getElementById('viewFlashcards').classList.add('hidden');
    document.getElementById('viewQuiz').classList.add('hidden');
    document.getElementById('viewMylist').classList.add('hidden');
    const viewJlptEl = document.getElementById('viewJlpt');
    if (viewJlptEl) viewJlptEl.classList.add('hidden');
    document.getElementById('viewAdmin').classList.add('hidden');

    const navStudy = document.getElementById('navStudy');
    const navQuiz = document.getElementById('navQuiz');
    const navMylist = document.getElementById('navMylist');
    const navJlpt = document.getElementById('navJlpt');

    const inactiveClass = 'fc-nav-btn whitespace-nowrap';
    const activeClass = 'fc-nav-btn fc-nav-active whitespace-nowrap';

    if (navStudy) navStudy.className = (viewName === 'flashcards') ? activeClass : inactiveClass;
    if (navQuiz) navQuiz.className = (viewName === 'quiz' || viewName === 'test') ? activeClass : inactiveClass;
    if (navMylist) navMylist.className = (viewName === 'mylist') ? activeClass : inactiveClass;
    if (navJlpt) navJlpt.className = (viewName === 'jlpt') ? activeClass : inactiveClass;

    // Context-aware ribbon card controls: hide Shuffle & EN⇄JP on non-card tabs
    const _ribCtrl = document.getElementById('ribbonCardControls');
    const _revBtn = document.getElementById('btnToggleReverse');
    const _shufBtn = document.getElementById('btnShuffleCurrent');
    if (_revBtn) {
      _revBtn.classList.toggle('hidden', viewName !== 'flashcards');
    }
    if (_shufBtn) {
      _shufBtn.classList.toggle('hidden', viewName !== 'flashcards');
    }
    if (_ribCtrl) {
      const _hideBar = (viewName === 'quiz' || viewName === 'test' || viewName === 'mylist' || viewName === 'admin');
      _ribCtrl.classList.toggle('hidden', _hideBar);
    }

    if (viewName === 'flashcards') {
      document.getElementById('viewFlashcards').classList.remove('hidden');
      if (typeof syncFlashcardStepUI === 'function') syncFlashcardStepUI();
      if (currentNavLevel === 'study') checkAndShowSwipeGuide();
    } else if (viewName === 'quiz') {
      setQuizMode('quiz');
      document.getElementById('viewQuiz').classList.remove('hidden');
      showQuizSetup();
    } else if (viewName === 'test') {
      setQuizMode('test');
      document.getElementById('viewQuiz').classList.remove('hidden');
      showQuizSetup();
    } else if (viewName === 'mylist') {
      document.getElementById('viewMylist').classList.remove('hidden');
      renderMylistView();
      // Instantly pull any new data from cloud when opening My List (FIX-233: clean cloud pull re-render)
      if (currentStudent && currentStudent.id !== 'guest' && currentStudent.id !== 'trial') {
        const pullSid = currentStudent.id;
        syncStudentFromCloud(pullSid).then(changed => {
          if (changed && currentStudent && currentStudent.id === pullSid) {
            if (typeof updateMylistBadge === 'function') updateMylistBadge();
            renderMylistView();
            if (typeof renderFolderOverview === 'function') renderFolderOverview();
          }
        }).catch(() => {});
      }
    } else if (viewName === 'jlpt') {
      if (viewJlptEl) {
        viewJlptEl.classList.remove('hidden');
        initJlptView();
      }
    } else if (viewName === 'admin') {
      const viewAdmin = document.getElementById('viewAdmin');
      if (viewAdmin) viewAdmin.classList.remove('hidden');
      if (typeof renderAdminStudentList === 'function') {
        renderAdminStudentList();
      }
      try { renderLostCardsReport(); } catch (e) {}
    }
  }

  // --- Setup Event Listeners ---
  function setupListeners() {
    let hasMovedBeyondTapThreshold = false;

    // Navigation tabs
    document.getElementById('navStudy').addEventListener('click', () => {
      // Clear search query and close dropdown
      const topSearch = document.getElementById('globalTopSearchInput');
      const clearTopBtn = document.getElementById('btnClearTopSearch');
      const dropdown = document.getElementById('searchDropdownContainer');
      if (topSearch) topSearch.value = '';
      if (clearTopBtn) clearTopBtn.classList.add('hidden');
      if (dropdown) dropdown.classList.add('hidden');
      sidebarSearchQuery = '';

      // ★ すでにCards画面の学習中にもう一度Cardsタブを押したら一覧に戻る。別タブからの切替時は途中位置を保持して再開！
      const alreadyOnFlashcards = !document.getElementById('viewFlashcards').classList.contains('hidden');
      if (alreadyOnFlashcards && currentNavLevel === 'study') {
        backToFolderOverview();
        switchView('flashcards');
      } else if (currentNavLevel === 'study' && activeDeck.length > 0) {
        switchView('flashcards');
        renderCurrentCard();
      } else {
        backToFolderOverview();
        switchView('flashcards');
      }
    });
    const btnBackToDir = document.getElementById('btnBackToUnitDirectory');
    if (btnBackToDir) {
      btnBackToDir.addEventListener('click', () => backToFolderOverview());
    }
    document.getElementById('navQuiz').addEventListener('click', () => switchView('quiz'));
    document.getElementById('navMylist').addEventListener('click', () => switchView('mylist'));
    const navJlptEl = document.getElementById('navJlpt');
    if (navJlptEl) {
      navJlptEl.addEventListener('click', () => switchView('jlpt'));
    }
    // Discreet Teacher Admin Drawer Trigger (先生でログイン中のみドロワー内に表示)
    const drawerBtnOpenAdmin = document.getElementById('drawerBtnOpenAdmin');
    if (drawerBtnOpenAdmin) {
      drawerBtnOpenAdmin.addEventListener('click', () => {
        if (typeof closeMenuDrawer === 'function') closeMenuDrawer();
        switchView('admin');
      });
    }

    const btnAdminBackToCards = document.getElementById('btnAdminBackToCards');
    if (btnAdminBackToCards) {
      btnAdminBackToCards.addEventListener('click', () => {
        switchView('flashcards');
      });
    }

    // --- Furigana & Auto Audio Toggle Controls (Top Header) ---
    function updateFuriganaUi() {
      const btn = document.getElementById('btnToggleFurigana');
      if (document.body) {
        document.body.classList.toggle('furigana-off', !isFuriganaEnabled);
      }
      if (btn) {
        btn.setAttribute('aria-checked', isFuriganaEnabled ? 'true' : 'false');
        if (isFuriganaEnabled) {
          btn.classList.add('is-on');
          btn.classList.remove('is-off');
        } else {
          btn.classList.remove('is-on');
          btn.classList.add('is-off');
        }
      }

      // スマホ版「あ」ボタンのUI更新（Plan A 白ヘッダー対応インディゴ切替）
      const btnMobile = document.getElementById('btnToggleFuriganaMobile');
      const labelMobile = document.getElementById('labelToggleFuriganaMobile');
      if (btnMobile && labelMobile) {
        if (isFuriganaEnabled) {
          btnMobile.className = 'md:hidden w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-deepNavy hover:bg-deepNavyHover text-white border border-deepNavy flex items-center justify-center transition active:scale-95';
          labelMobile.className = 'text-xs font-black leading-none font-jp text-white';
        } else {
          btnMobile.className = 'md:hidden w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#F5F7FA] hover:bg-lightBlueBg text-slate-400 border border-softBorder flex items-center justify-center transition active:scale-95';
          labelMobile.className = 'text-xs font-bold leading-none font-jp text-slate-400 line-through';
        }
      }

      // クイズ設定画面＆問題画面内のふりがなスイッチを同期
      ['quizSetupFuriganaTrack', 'quizSessionFuriganaTrack'].forEach(tid => {
        const track = document.getElementById(tid);
        if (track) {
          track.classList.toggle('is-on', isFuriganaEnabled);
          track.classList.toggle('is-off', !isFuriganaEnabled);
        }
      });
      if (typeof updateQuizSetupFuriganaRowUI === 'function') updateQuizSetupFuriganaRowUI();
    }

    function updateAutoAudioUi() {
      const btn = document.getElementById('btnToggleAutoAudio');
      if (btn) {
        btn.setAttribute('aria-checked', isAutoAudioEnabled ? 'true' : 'false');
        if (isAutoAudioEnabled) {
          btn.classList.add('is-on');
          btn.classList.remove('is-off');
        } else {
          btn.classList.remove('is-on');
          btn.classList.add('is-off');
        }
      }

      // スマホ版「音のマーク」ボタンのUI更新（Plan A 白ヘッダー対応インディゴ切替）
      const btnMobile = document.getElementById('btnToggleAutoAudioMobile');
      if (btnMobile) {
        if (isAutoAudioEnabled) {
          btnMobile.className = 'md:hidden w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-deepNavy hover:bg-deepNavyHover text-white border border-deepNavy flex items-center justify-center transition active:scale-95';
          btnMobile.innerHTML = '<i data-lucide="volume-2" class="w-3.5 h-3.5 text-white"></i>';
        } else {
          btnMobile.className = 'md:hidden w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#F5F7FA] hover:bg-lightBlueBg text-slate-400 border border-softBorder flex items-center justify-center transition active:scale-95';
          btnMobile.innerHTML = '<i data-lucide="volume-x" class="w-3.5 h-3.5 text-slate-400"></i>';
        }
        if (window.lucide) {
          lucide.createIcons({ root: btnMobile });
        }
      }
    }

    // Initial state setup on boot
    updateFuriganaUi();
    updateAutoAudioUi();

    function handleToggleFurigana() {
      isFuriganaEnabled = !isFuriganaEnabled;
      safeLocalStorageSet('haku_furigana_enabled', isFuriganaEnabled ? 'true' : 'false');
      updateFuriganaUi();
    }

    const btnToggleFuri = document.getElementById('btnToggleFurigana');
    if (btnToggleFuri) {
      btnToggleFuri.addEventListener('click', handleToggleFurigana);
    }
    const btnToggleFuriMobile = document.getElementById('btnToggleFuriganaMobile');
    if (btnToggleFuriMobile) {
      btnToggleFuriMobile.addEventListener('click', handleToggleFurigana);
    }
    const containerToggleFuri = document.getElementById('containerToggleFurigana');
    if (containerToggleFuri) {
      containerToggleFuri.addEventListener('click', (e) => {
        if (!e.target.closest('#btnToggleFurigana')) {
          handleToggleFurigana();
        }
      });
    }

    function handleToggleAutoAudio() {
      isAutoAudioEnabled = !isAutoAudioEnabled;
      safeLocalStorageSet('haku_auto_audio_enabled', isAutoAudioEnabled ? 'true' : 'false');
      updateAutoAudioUi();
      if (isAutoAudioEnabled && activeDeck[currentIndex]) {
        const card = activeDeck[currentIndex];
        if (!isCardFlipped) {
          speakJapanese(card);
        } else {
          const exampleJa = (card.example && card.example.ja) ? card.example.ja : null;
          speakJapaneseSequence(card, exampleJa);
        }
      }
    }

    const btnToggleAudio = document.getElementById('btnToggleAutoAudio');
    if (btnToggleAudio) {
      btnToggleAudio.addEventListener('click', handleToggleAutoAudio);
    }
    const btnToggleAudioMobile = document.getElementById('btnToggleAutoAudioMobile');
    if (btnToggleAudioMobile) {
      btnToggleAudioMobile.addEventListener('click', handleToggleAutoAudio);
    }
    const containerToggleAudio = document.getElementById('containerToggleAutoAudio');
    if (containerToggleAudio) {
      containerToggleAudio.addEventListener('click', (e) => {
        if (!e.target.closest('#btnToggleAutoAudio')) {
          handleToggleAutoAudio();
        }
      });
    }

    // PC版 / スマホ版の自動切り替え連動（画面リサイズ・回転時）
    window.addEventListener('resize', () => {
      updateAutoAudioUi();
      updateFuriganaUi();
    });

    // Portal Drawer Open/Close controls (2枚目写真仕様)
    const btnOpenDrawer = document.getElementById('btnOpenMenuDrawer');
    if (btnOpenDrawer) {
      btnOpenDrawer.addEventListener('click', openMenuDrawer);
    }

    const btnCloseDrawer = document.getElementById('btnCloseMenuDrawer');
    if (btnCloseDrawer) {
      btnCloseDrawer.addEventListener('click', closeMenuDrawer);
    }

    const drawerOverlay = document.getElementById('portalDrawerOverlay');
    if (drawerOverlay) {
      drawerOverlay.addEventListener('click', closeMenuDrawer);
    }

    // Portal Drawer Menu Buttons
    const drawerBtnHome = document.getElementById('drawerBtnHome');
    if (drawerBtnHome) {
      drawerBtnHome.addEventListener('click', () => {
        closeMenuDrawer();
        const topSearch = document.getElementById('globalTopSearchInput');
        const clearTopBtn = document.getElementById('btnClearTopSearch');
        const dropdown = document.getElementById('searchDropdownContainer');
        if (topSearch) topSearch.value = '';
        if (clearTopBtn) clearTopBtn.classList.add('hidden');
        if (dropdown) dropdown.classList.add('hidden');
        sidebarSearchQuery = '';

        if (currentNavLevel === 'study' && activeDeck.length > 0) {
          switchView('flashcards');
          renderCurrentCard();
        } else {
          backToFolderOverview();
          switchView('flashcards');
        }
      });
    }

    const drawerBtnMylist = document.getElementById('drawerBtnMylist');
    if (drawerBtnMylist) {
      drawerBtnMylist.addEventListener('click', () => {
        closeMenuDrawer();
        switchView('mylist');
      });
    }

    const drawerBtnJlpt = document.getElementById('drawerBtnJlpt');
    if (drawerBtnJlpt) {
      drawerBtnJlpt.addEventListener('click', () => {
        closeMenuDrawer();
        switchView('jlpt');
      });
    }

    const drawerBtnQuiz = document.getElementById('drawerBtnQuiz');
    if (drawerBtnQuiz) {
      drawerBtnQuiz.addEventListener('click', () => {
        closeMenuDrawer();
        switchView('quiz');
      });
    }

    const drawerBtnLogin = document.getElementById('drawerBtnLogin');
    if (drawerBtnLogin) {
      drawerBtnLogin.addEventListener('click', () => {
        closeMenuDrawer();
        if (window.AppAuth && typeof window.AppAuth.openLoginModal === 'function') {
          window.AppAuth.openLoginModal();
        } else {
          document.getElementById('loginModal').classList.remove('hidden');
        }
      });
    }

    const drawerBtnLogout = document.getElementById('drawerBtnLogout');
    if (drawerBtnLogout) {
      drawerBtnLogout.addEventListener('click', () => {
        closeMenuDrawer();
        setStudent(null);
        showToast('Logged out / ログアウトしました');
      });
    }

    const drawerBtnHelpGuide = document.getElementById('drawerBtnHelpGuide');
    if (drawerBtnHelpGuide) {
      drawerBtnHelpGuide.addEventListener('click', () => {
        closeMenuDrawer();
        openHelpGuideModal();
      });
    }

    // Language selectors in Drawer, Header (PC) & Card Toolbar (母国語設定 — 全プルダウンを完全同期)
    const drawerLangSelect = document.getElementById('drawerLangSelect');
    const cardLangSelect = document.getElementById('cardLangSelect');
    const headerLangSelect = document.getElementById('headerLangSelect');
    const handleFlashcardLanguageChange = (newLang) => {
      if (!newLang) return;
      currentLang = newLang;
      if (currentStudent && currentStudent.id === 'trial') {
        currentStudent.lang = newLang;
        if (window.AppAuth && typeof window.AppAuth.setTrialLang === 'function') {
          window.AppAuth.setTrialLang(newLang, { silent: true });
        } else {
          try { safeLocalStorageSet('haku_trial_lang_v1', newLang); } catch (e) {}
        }
      }
      if (drawerLangSelect && drawerLangSelect.value !== newLang) drawerLangSelect.value = newLang;
      if (cardLangSelect && cardLangSelect.value !== newLang) cardLangSelect.value = newLang;
      if (headerLangSelect && headerLangSelect.value !== newLang) headerLangSelect.value = newLang;
      applyUiLanguage(currentLang);
      renderCurrentCard();
      renderSidebarContent();
      loadFlashcardLangPack(currentLang);
    };
    if (drawerLangSelect) {
      drawerLangSelect.addEventListener('change', (e) => handleFlashcardLanguageChange(e.target.value));
    }
    if (cardLangSelect) {
      cardLangSelect.addEventListener('change', (e) => handleFlashcardLanguageChange(e.target.value));
    }
    if (headerLangSelect) {
      headerLangSelect.addEventListener('change', (e) => handleFlashcardLanguageChange(e.target.value));
    }

    // Deck toggle: Shared vs Student Dedicated vs JLPT
    const filterAllBtn = document.getElementById('filterAllDeck');
    const filterMyBtn = document.getElementById('filterMyDeck');
    const filterJlptBtn = document.getElementById('filterJlptDeck');

    function updateDeckFilterPillUi() {
      const activeClass = 'px-2.5 py-0.5 rounded-full bg-deepNavy text-white font-bold transition text-[11px] shadow-xs';
      const inactiveClass = 'px-2.5 py-0.5 rounded-full text-slate-600 font-semibold transition text-[11px] hover:text-slate-900';

      if (filterAllBtn) filterAllBtn.className = (currentDeckFilter === 'all') ? activeClass : inactiveClass;
      if (filterMyBtn) filterMyBtn.className = (currentDeckFilter === 'mine') ? activeClass : inactiveClass;
      if (filterJlptBtn) {
        if (currentDeckFilter === 'jlpt') {
          filterJlptBtn.className = 'px-2.5 py-0.5 rounded-full bg-teal-600 text-white font-bold transition text-[11px] shadow-xs';
          filterJlptBtn.textContent = `JLPT (${currentJlptDeckLevel})`;
        } else {
          filterJlptBtn.className = inactiveClass;
          filterJlptBtn.textContent = 'JLPT';
        }
      }
    }

    if (filterAllBtn) {
      filterAllBtn.addEventListener('click', () => {
        currentDeckFilter = 'all';
        updateDeckFilterPillUi();
        updateActiveDeck();
      });
    }

    if (filterMyBtn) {
      filterMyBtn.addEventListener('click', () => {
        if (!currentStudent) {
          showToast('Please log in with student credentials');
          document.getElementById('loginModal').classList.remove('hidden');
          return;
        }
        currentDeckFilter = 'mine';
        updateDeckFilterPillUi();
        updateActiveDeck();
      });
    }

    if (filterJlptBtn) {
      filterJlptBtn.addEventListener('click', () => {
        // Show JLPT Level Select modal first so user can pick N5..N1
        openJlptLevelSelectModal();
      });
    }

    // Flip card click
    document.getElementById('flashcardElement').addEventListener('click', (e) => {
      // Prevent flipping if clicked on button or if user is selecting text in example
      if (e.target.closest('button')) return;
      // If user performed a drag / swipe gesture, do not flip
      if (hasMovedBeyondTapThreshold) {
        hasMovedBeyondTapThreshold = false;
        return;
      }
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) return;
      if (e.target.closest('#exampleTextContainer')) return;
      flipCard();
    });

    // Reverse Mode (Front: Japanese ⇄ English / Native)
    document.getElementById('btnToggleReverse').addEventListener('click', () => {
      isReverseMode = !isReverseMode;
      const reverseLabel = document.getElementById('reverseModeLabel');
      if (reverseLabel) {
        const langShorts = {
          en: 'EN', zh_TW: '中文', zh_CN: '中文', zh_HK: '粵語', ko: '한국어',
          fr: 'FR', es: 'ES', de: 'DE', id: 'ID', vi: 'VI', th: 'TH'
        };
        if (currentLang === 'ja') {
          reverseLabel.textContent = isReverseMode ? '英 ⇄ 日' : '日 ⇄ 英';
        } else {
          const s = langShorts[currentLang] || 'EN';
          const tag = (isTeacherModeActive() && currentLang !== 'en') ? `${s}/EN` : s;
          reverseLabel.textContent = isReverseMode ? `${tag} ⇄ JP` : `JP ⇄ ${tag}`;
        }
      }
      renderCurrentCard();
    });

    // Folder & Unit Navigation Listeners
    document.getElementById('btnBackToFolders').addEventListener('click', backToFolderOverview);
    document.getElementById('btnStudyEntireFolder').addEventListener('click', startStudyingEntireFolder);
    const _btnChangeUnitEl = document.getElementById('btnChangeUnit');
    if (_btnChangeUnitEl) {
      _btnChangeUnitEl.addEventListener('click', () => {
        if (isMylistStudyMode || isSearchStudyMode) {
          backToFolderOverview();
        } else {
          openFolderUnits(currentFolder === 'all' ? 'folder_1' : currentFolder);
        }
      });
    }

    // Shuffle current unit or current deck
    document.getElementById('btnShuffleCurrent').addEventListener('click', () => {
      if (activeDeck.length === 0) {
        showToast('No cards in this deck');
        return;
      }
      activeDeck = shuffleArray(activeDeck);
      currentIndex = 0;
      renderCurrentCard();
    });

    // Shuffle ALL cards
    document.getElementById('btnShuffleAll').addEventListener('click', () => {
      currentDeckFilter = 'all';
      currentFolder = 'all';
      currentSection = 'all';
      currentNavLevel = 'study';
      isMylistStudyMode = false;
      isSearchStudyMode = false;
      const isJa = currentLang === 'ja';
      const allShuf2 = isJa ? '全単元 (全シャッフル)' : 'All Units (Shuffle All)';
      document.getElementById('activeStudySectionName').textContent = allShuf2;
      document.getElementById('activeStudyFolderName').textContent = isJa ? 'カリキュラム一覧' : 'Curriculum';
      quizScopeDetails = { type: 'current', id: 'all', title: allShuf2 };
      const mobLblAll = document.getElementById('mobileFolderToggleLabel');
      if (mobLblAll) mobLblAll.textContent = allShuf2;
      document.getElementById('folderOverviewPanel')?.classList.add('hidden');
      document.getElementById('unitListPanel')?.classList.add('hidden');
      document.getElementById('activeStudyHeader')?.classList.add('hidden');
      if (typeof syncFlashcardStepUI === 'function') syncFlashcardStepUI();

      updateActiveDeck();
      activeDeck = shuffleArray(activeDeck);
      currentIndex = 0;
      renderCurrentCard();
    });

    // Prev / Next Card Controls (PC/Tablet丸矢印 ＋ スマホ極小 ‹ 1/20 › ＆ スワイプ共通)
    const goPrevCard = () => {
      if (!activeDeck || activeDeck.length === 0) return;
      if (currentIndex > 0) {
        stopJapaneseSpeech();
        currentIndex--;
        renderCurrentCard();
      } else {
      }
    };
    const goNextCard = () => {
      if (!activeDeck || activeDeck.length === 0) return;
      stopJapaneseSpeech();
      if (currentIndex < activeDeck.length - 1) {
        currentIndex++;
        renderCurrentCard();
      } else {
        currentIndex = 0;
        renderCurrentCard();
      }
    };

    const btnPrevMain = document.getElementById('btnPrev');
    if (btnPrevMain) btnPrevMain.addEventListener('click', goPrevCard);
    const btnNextMain = document.getElementById('btnNext');
    if (btnNextMain) btnNextMain.addEventListener('click', goNextCard);
    const btnPrevMobile = document.getElementById('btnPrevMobile');
    if (btnPrevMobile) btnPrevMobile.addEventListener('click', goPrevCard);
    const btnNextMobile = document.getElementById('btnNextMobile');
    if (btnNextMobile) btnNextMobile.addEventListener('click', goNextCard);

    // Star / Mylist Toggle on current card (Front & Back synced)
    const handleStarCurrentClick = (e) => {
      e.stopPropagation();
      if (!activeDeck[currentIndex]) return;
      const card = activeDeck[currentIndex];
      promptFolderSelectAndAdd(card, () => {
        renderCurrentCard();
      });
    };
    const btnStarCurrentEl = document.getElementById('btnStarCurrent');
    if (btnStarCurrentEl) btnStarCurrentEl.addEventListener('click', handleStarCurrentClick);
    const btnStarBackEl = document.getElementById('btnStarBack');
    if (btnStarBackEl) btnStarBackEl.addEventListener('click', handleStarCurrentClick);

    // --- Card Marking Helpers (覚えた！ & もう一度！) ---
    function markCardLearned(cardToMark = null) {
      const card = cardToMark || activeDeck[currentIndex];
      if (!card) return;
      const LEARNED_FOLDER_ID = 'folder_learned';
      const LEARNED_FOLDER_NAME = '覚えた！';

      // フォルダ存在確認
      if (!mylistFolders.find(f => f.id === LEARNED_FOLDER_ID || f.name === LEARNED_FOLDER_NAME)) {
        mylistFolders.push({ id: LEARNED_FOLDER_ID, name: LEARNED_FOLDER_NAME });
      }

      // マイリストに追加＆フォルダ割り当て
      const wasInMylistLearned = mylistSet.has(card.id);
      mylistSet.add(card.id);
      mylistCardFolderMap[card.id] = LEARNED_FOLDER_ID;
      knownSet.add(card.id);
      saveMylistForCurrentStudent();
      if (window.UserProgress && typeof window.UserProgress.updateMylistItemMeta === 'function') {
        const patchLearned = { status: 'known' };
        if (!wasInMylistLearned) patchLearned.addedAt = new Date().toISOString();
        window.UserProgress.updateMylistItemMeta(card.word || card.id, patchLearned);
      }

      // 自動的に次のカードへ進む
      if (currentIndex < activeDeck.length - 1) {
        currentIndex++;
        renderCurrentCard();
      } else {
        renderCurrentCard();
      }
    }

    function markCardReview(cardToMark = null) {
      const card = cardToMark || activeDeck[currentIndex];
      if (!card) return;
      const REVIEW_FOLDER_ID = 'folder_review';
      const REVIEW_FOLDER_NAME = 'もう一度！';

      // フォルダ存在確認
      if (!mylistFolders.find(f => f.id === REVIEW_FOLDER_ID || f.name === REVIEW_FOLDER_NAME)) {
        mylistFolders.push({ id: REVIEW_FOLDER_ID, name: REVIEW_FOLDER_NAME });
      }

      // マイリストに追加＆フォルダ割り当て
      const wasInMylistReview = mylistSet.has(card.id);
      mylistSet.add(card.id);
      mylistCardFolderMap[card.id] = REVIEW_FOLDER_ID;
      knownSet.delete(card.id); // まだ覚えていないので既習フラグを外す
      saveMylistForCurrentStudent();
      if (window.UserProgress && typeof window.UserProgress.updateMylistItemMeta === 'function') {
        const patchReview = { status: 'review' };
        if (!wasInMylistReview) patchReview.addedAt = new Date().toISOString();
        window.UserProgress.updateMylistItemMeta(card.word || card.id, patchReview);
      }

      // 自動的に次のカードへ進む
      if (currentIndex < activeDeck.length - 1) {
        currentIndex++;
        renderCurrentCard();
      } else {
        renderCurrentCard();
      }
    }

    // 「覚えた！」ボタン (右側): マイリストに追加し「覚えた！」フォルダに保存して次のカードへ進む
    const btnMarkKnown = document.getElementById('btnMarkKnown');
    if (btnMarkKnown) {
      btnMarkKnown.addEventListener('click', () => markCardLearned());
    }

    // 「もう一度！」ボタン (左側): マイリストに追加し「もう一度！」フォルダに保存して次のカードへ進む
    const btnMarkReview = document.getElementById('btnMarkReview');
    if (btnMarkReview) {
      btnMarkReview.addEventListener('click', () => markCardReview());
    }

    // --- スマホ版スワイプ操作 (右スワイプ: 覚えた！ / 左スワイプ: もう一回！) ---
    
    // --- Keyboard Shortcuts for Desktop / Tablet (Space to Flip, Arrows to Navigate) ---
    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable)) return;

      const viewFlashcards = document.getElementById('viewFlashcards');
      if (!viewFlashcards || viewFlashcards.classList.contains('hidden')) return;

      const openModals = document.querySelectorAll('.modal:not(.hidden), [id$="Modal"]:not(.hidden)');
      let hasOpenModal = false;
      openModals.forEach(m => {
        if (m.offsetParent !== null && !m.classList.contains('hidden') && m.id !== 'searchDropdownContainer') {
          hasOpenModal = true;
        }
      });
      if (hasOpenModal) return;

      if (e.code === 'Space') {
        e.preventDefault();
        flipCard();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        const btnNext = document.getElementById('btnNext');
        if (btnNext) btnNext.click();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        const btnPrev = document.getElementById('btnPrev');
        if (btnPrev) btnPrev.click();
      } else if (e.code === 'KeyR' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (activeDeck && activeDeck[currentIndex]) {
          if (isCardFlipped && activeDeck[currentIndex].example) {
            toggleJapaneseSpeech(activeDeck[currentIndex].example.ja);
          } else {
            toggleJapaneseSpeech(activeDeck[currentIndex]);
          }
        }
      } else if (e.code === 'Digit1' || e.code === 'Numpad1') {
        const btnReview = document.getElementById('btnMarkReview');
        if (btnReview) btnReview.click();
      } else if (e.code === 'Digit2' || e.code === 'Numpad2') {
        const btnKnown = document.getElementById('btnMarkKnown');
        if (btnKnown) btnKnown.click();
      }
    });

    const flashcardEl = document.getElementById('flashcardElement');
    const badgeLearned = document.getElementById('swipeBadgeLearned');
    const badgeReview = document.getElementById('swipeBadgeReview');

    let touchStartX = 0;
    let touchStartY = 0;
    let touchCurrentX = 0;
    let touchCurrentY = 0;
    let isSwiping = false;
    hasMovedBeyondTapThreshold = false;

    if (flashcardEl) {
      flashcardEl.addEventListener('touchstart', (e) => {
        // ボタンやテキスト選択エリアでのタッチは無視
        if (e.target.closest('button') || e.target.closest('#exampleTextContainer')) return;
        const touch = e.touches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        touchCurrentX = touch.clientX;
        touchCurrentY = touch.clientY;
        isSwiping = true;
        hasMovedBeyondTapThreshold = false;
      }, { passive: true });

      flashcardEl.addEventListener('touchmove', (e) => {
        if (!isSwiping || !activeDeck[currentIndex]) return;
        const touch = e.touches[0];
        touchCurrentX = touch.clientX;
        touchCurrentY = touch.clientY;

        const deltaX = touchCurrentX - touchStartX;
        const deltaY = touchCurrentY - touchStartY;

        // タップ判定の閾値（8px以上動いたらスワイプ動作とみなす）
        if (Math.abs(deltaX) > 8 || Math.abs(deltaY) > 8) {
          hasMovedBeyondTapThreshold = true;
        }

        // 横スワイプが縦スクロールより優勢な場合にカードを物理的に追従
        if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 12) {
          // 水平スクロールをキャンセル
          if (e.cancelable) e.preventDefault();

          const rotation = (deltaX / 18); // 傾き効果
          const baseRotateY = isCardFlipped ? 180 : 0;
          flashcardEl.style.transition = 'none';
          flashcardEl.style.transform = `translateX(${deltaX}px) rotate(${rotation}deg) rotateY(${baseRotateY}deg)`;

          // バッジの透明度調整 (スマホ標準: 左スワイプ=次へ / 右スワイプ=戻る)
          if (deltaX > 25) {
            // 右スワイプ: 戻る
            const opacity = Math.min(1, (deltaX - 25) / 60);
            if (badgeLearned) badgeLearned.style.opacity = opacity;
            if (badgeReview) badgeReview.style.opacity = '0';
          } else if (deltaX < -25) {
            // 左スワイプ: 次へ
            const opacity = Math.min(1, (Math.abs(deltaX) - 25) / 60);
            if (badgeReview) badgeReview.style.opacity = opacity;
            if (badgeLearned) badgeLearned.style.opacity = '0';
          } else {
            if (badgeLearned) badgeLearned.style.opacity = '0';
            if (badgeReview) badgeReview.style.opacity = '0';
          }
        }
      }, { passive: false });

      const handleTouchEnd = (e) => {
        if (!isSwiping) return;
        isSwiping = false;

        const deltaX = touchCurrentX - touchStartX;
        const deltaY = touchCurrentY - touchStartY;
        const SWIPE_THRESHOLD = 70; // スワイプ成立とみなす移動距離 (px)
        const baseRotateY = isCardFlipped ? 180 : 0;

        // バッジリセット
        if (badgeLearned) badgeLearned.style.opacity = '0';
        if (badgeReview) badgeReview.style.opacity = '0';

        // スワイプ成立判定 (スマホ標準: 左スワイプ=次へ / 右スワイプ=戻る)
        if (Math.abs(deltaX) > SWIPE_THRESHOLD && Math.abs(deltaX) > Math.abs(deltaY)) {
          if ('speechSynthesis' in window && window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          if (deltaX < 0) {
            // ★ 左スワイプ: 次のカードへ
            flashcardEl.style.transition = 'transform 0.2s cubic-bezier(0.2, 0.8, 0.4, 1), opacity 0.2s ease';
            flashcardEl.style.transform = `translateX(-115%) rotate(-12deg) rotateY(${baseRotateY}deg)`;
            flashcardEl.style.opacity = '0';

            setTimeout(() => {
              flashcardEl.style.transition = 'none';
              flashcardEl.style.transform = '';
              flashcardEl.style.opacity = '1';
              goNextCard();
            }, 200);
          } else {
            // ★ 右スワイプ: 前のカードへ戻る
            flashcardEl.style.transition = 'transform 0.2s cubic-bezier(0.2, 0.8, 0.4, 1), opacity 0.2s ease';
            flashcardEl.style.transform = `translateX(115%) rotate(12deg) rotateY(${baseRotateY}deg)`;
            flashcardEl.style.opacity = '0';

            setTimeout(() => {
              flashcardEl.style.transition = 'none';
              flashcardEl.style.transform = '';
              flashcardEl.style.opacity = '1';
              goPrevCard();
            }, 200);
          }
        } else {
          // スワイプキャンセル: 元の位置にスムーズに戻す
          flashcardEl.style.transition = 'transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
          flashcardEl.style.transform = `translateX(0px) rotate(0deg) rotateY(${baseRotateY}deg)`;
        }
      };

      flashcardEl.addEventListener('touchend', handleTouchEnd);
      flashcardEl.addEventListener('touchcancel', handleTouchEnd);
    }

    // Speech Audio buttons
    document.getElementById('btnSpeakFront').addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeDeck[currentIndex]) {
        // 表面が日本語以外（英語・母国語）のときは音声を再生しない（裏面の日本語のみ再生）
        if (isReverseMode) return;
        toggleJapaneseSpeech(activeDeck[currentIndex]);
      }
    });

    document.getElementById('btnSpeakBack').addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeDeck[currentIndex]) {
        toggleJapaneseSpeech(activeDeck[currentIndex]);
      }
    });

    document.getElementById('btnSpeakExample').addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeDeck[currentIndex] && activeDeck[currentIndex].example) {
        toggleJapaneseSpeech(activeDeck[currentIndex].example.ja);
      }
    });

    // Quiz Scope Switchers (Step 1 Setup only — updates UI without jumping into session)
    const btnQuizScopeCur = document.getElementById('btnQuizScopeCurrent');
    if (btnQuizScopeCur) {
      btnQuizScopeCur.addEventListener('click', () => {
        quizScope = 'current';
        updateQuizSetupUI();
      });
    }

    const btnQuizScopeMy = document.getElementById('btnQuizScopeMylist');
    if (btnQuizScopeMy) {
      btnQuizScopeMy.addEventListener('click', () => {
        quizScope = 'mylist';
        if (!quizScopeDetails || !quizScopeDetails.mylistFilter) {
          quizScopeDetails = {
            type: 'mylist',
            id: 'ml_status:all',
            title: currentLang === 'ja' ? 'マイリストすべて' : 'All My List',
            mylistFilter: { navType: 'status', navValue: 'all' }
          };
        }
        updateQuizSetupUI();
      });
    }

    const btnQuizScopeAl = document.getElementById('btnQuizScopeAll');
    if (btnQuizScopeAl) {
      btnQuizScopeAl.addEventListener('click', () => {
        quizScope = 'all';
        updateQuizSetupUI();
      });
    }

    // Quiz Question Count Buttons (10問 / 20問 / 30問 / 全問 — Step 1 Setup)
    document.querySelectorAll('.quiz-count-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const countVal = e.currentTarget.getAttribute('data-count');
        quizQuestionLimit = (countVal === 'all') ? 99999 : (Number(countVal) || 10);
        updateQuizSetupUI();
      });
    });

    // Step 1 -> Step 2 Start CTA
    const btnStartQuizSession = document.getElementById('btnStartQuizSession');
    if (btnStartQuizSession) {
      btnStartQuizSession.addEventListener('click', () => {
        startQuiz();
      });
    }

    // Step 2 -> Step 1 Back to Setup button (✕)
    const btnQuizBackToSetup = document.getElementById('btnQuizBackToSetup');
    if (btnQuizBackToSetup) {
      btnQuizBackToSetup.addEventListener('click', () => {
        stopJapaneseSpeech();
        showQuizSetup();
      });
    }

    // Plan 2 Inline 2-Dropdown Pickers inside Quiz Setup
    const quizCatSel = document.getElementById('quizPickerCategorySelect');
    const quizUnitSel = document.getElementById('quizPickerUnitSelect');
    if (quizCatSel) {
      quizCatSel.addEventListener('change', (e) => {
        const val = e.target.value;
        const isJa = (currentLang === 'ja');
        if (val === 'mylist_group') {
          quizScope = 'mylist';
          quizScopeDetails = {
            type: 'mylist',
            id: 'ml_status:all',
            title: isJa ? 'マイリストすべて' : 'All My List',
            mylistFilter: { navType: 'status', navValue: 'all' }
          };
        } else {
          const fc = FOLDER_CONFIGS.find(f => f.id === val);
          currentFolder = val;
          quizScope = 'folder';
          quizScopeDetails = {
            type: 'folder',
            id: val,
            title: fc ? getFcFolderTitle(fc) : val
          };
        }
        updateQuizSetupUI();
      });
    }
    if (quizUnitSel) {
      quizUnitSel.addEventListener('change', (e) => {
        const val = e.target.value;
        const isJa = (currentLang === 'ja');
        const selText = (e.target.selectedOptions && e.target.selectedOptions[0])
          ? e.target.selectedOptions[0].textContent.replace(/\s*\(\d+\)\s*$/, '').trim()
          : val;
        if (val.startsWith('folder_all:')) {
          const fid = val.slice('folder_all:'.length);
          const fc = FOLDER_CONFIGS.find(f => f.id === fid);
          currentFolder = fid;
          quizScope = 'folder';
          quizScopeDetails = { type: 'folder', id: fid, title: fc ? getFcFolderTitle(fc) : fid };
        } else if (val.startsWith('unit:')) {
          const secNum = Number(val.slice('unit:'.length));
          const unitCards = vocabList.filter(c => c && c.section_num === secNum);
          if (unitCards.length > 0) {
            activeDeck = unitCards.slice();
            currentSection = secNum;
          }
          quizScope = 'current';
          quizScopeDetails = { type: 'current', id: secNum, sectionNum: secNum, title: selText };
        } else if (val.startsWith('ml_status:')) {
          const sv = val.slice('ml_status:'.length);
          quizScope = 'mylist';
          quizScopeDetails = { type: 'mylist', id: val, title: selText, mylistFilter: { navType: 'status', navValue: sv } };
        } else if (val.startsWith('ml_folder:')) {
          const fid = val.slice('ml_folder:'.length);
          quizScope = 'mylist';
          quizScopeDetails = { type: 'mylist', id: val, title: selText, mylistFilter: { navType: 'folder', navValue: fid } };
        } else if (val.startsWith('ml_date:')) {
          const dk = val.slice('ml_date:'.length);
          quizScope = 'mylist';
          quizScopeDetails = { type: 'mylist', id: val, title: selText, mylistFilter: { navType: 'date', navValue: dk } };
        }
        updateQuizSetupUI();
      });
    }

    // Quiz Answer Auto-Play Audio (Word & Example) Toggle
    const btnQuizAutoPlay = document.getElementById('btnQuizAutoPlayAudio');
    if (btnQuizAutoPlay) {
      btnQuizAutoPlay.addEventListener('click', () => {
        isQuizAutoPlayEnabled = !isQuizAutoPlayEnabled;
        safeLocalStorageSet('haku_quiz_autoplay_audio', isQuizAutoPlayEnabled ? 'true' : 'false');
        updateQuizAutoPlayUI();
      });
    }

    // In-quiz Furigana Switches (Setup & Session)
    const btnQuizSetupFuri = document.getElementById('btnQuizSetupFurigana');
    if (btnQuizSetupFuri) btnQuizSetupFuri.addEventListener('click', handleToggleFurigana);
    const btnQuizSessionFuri = document.getElementById('btnQuizSessionFurigana');
    if (btnQuizSessionFuri) btnQuizSessionFuri.addEventListener('click', handleToggleFurigana);

    // Step 2 Skip button
    const btnQuizSkip = document.getElementById('btnQuizSkip');
    if (btnQuizSkip) {
      btnQuizSkip.addEventListener('click', () => {
        stopJapaneseSpeech();
        quizIndex++;
        renderQuizQuestion();
      });
    }

    // Step 2 Example Audio & [訳 ∨] Toggle
    const btnQuizExampleSpeak = document.getElementById('btnQuizExampleSpeak');
    if (btnQuizExampleSpeak) {
      btnQuizExampleSpeak.addEventListener('click', () => {
        const exJa = (currentQuestionMeta && currentQuestionMeta.sentenceHtml)
          ? currentQuestionMeta.sentenceHtml
          : (quizCurrentQuestion && quizCurrentQuestion.example ? quizCurrentQuestion.example.ja : '');
        if (exJa) toggleJapaneseSpeech(exJa);
      });
    }
    const btnQuizExampleTrans = document.getElementById('btnQuizExampleTrans');
    if (btnQuizExampleTrans) {
      btnQuizExampleTrans.addEventListener('click', () => {
        const box = document.getElementById('quizExampleTransBox');
        const chev = document.getElementById('iconQuizExampleTransChevron');
        if (!box) return;
        const willOpen = box.classList.contains('hidden');
        box.classList.toggle('hidden', !willOpen);
        btnQuizExampleTrans.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        if (chev) chev.style.transform = willOpen ? 'rotate(180deg)' : 'rotate(0deg)';
      });
    }

    // Direct Test button on active study header
    const btnTestCur = document.getElementById('btnTestCurrent');
    if (btnTestCur) {
      btnTestCur.addEventListener('click', () => {
        startQuizWithScope('current', currentSection, document.getElementById('activeStudySectionName')?.textContent);
      });
    }

    // Direct Test button on folder overview panel
    const btnTestEntireFld = document.getElementById('btnTestEntireFolder');
    if (btnTestEntireFld) {
      btnTestEntireFld.addEventListener('click', () => {
        const fc = FOLDER_CONFIGS.find(f => f.id === currentFolder);
        startQuizWithScope('folder', currentFolder, fc ? fc.title : 'フォルダ全体');
      });
    }

    // Quiz Next Button
    document.getElementById('btnQuizNext').addEventListener('click', () => {
      stopJapaneseSpeech();
      quizIndex++;
      renderQuizQuestion();
    });

    // Quiz & Test Mode Switcher Buttons (単語クイズ vs 実践テスト)
    const btnModeQuiz = document.getElementById('btnModeQuiz');
    if (btnModeQuiz) {
      btnModeQuiz.addEventListener('click', () => {
        setQuizMode('quiz');
        updateQuizSetupUI();
      });
    }
    const btnModeTest = document.getElementById('btnModeTest');
    if (btnModeTest) {
      btnModeTest.addEventListener('click', () => {
        setQuizMode('test');
        updateQuizSetupUI();
      });
    }

    // Test Subtype Selector Buttons (A+B すべて, A: 例文 穴埋め, B: 活用・文法)
    document.querySelectorAll('.test-type-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const type = e.currentTarget.getAttribute('data-test-type');
        currentTestSubtype = type || 'all';
        document.querySelectorAll('.test-type-btn').forEach(b => {
          if (b === e.currentTarget) {
            b.className = 'test-type-btn active py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-[#283655] text-white border border-[#283655] transition text-center truncate cursor-pointer';
          } else {
            b.className = 'test-type-btn py-1.5 px-2 rounded-lg text-[11px] font-semibold border border-[#D9DFEA] bg-white text-[#4D648D] hover:border-[#283655] transition text-center truncate cursor-pointer';
          }
        });
        const badge = document.getElementById('testTypeBadge');
        if (badge) {
          if (currentTestSubtype === 'fillblank') badge.textContent = 'A: 例文 穴埋め';
          else if (currentTestSubtype === 'conjugation') badge.textContent = 'B: 活用・文法';
          else badge.textContent = 'A + B MIX';
        }
      });
    });

    // Multilingual Hint Toggle Button (ON / OFF)
    const btnToggleMulti = document.getElementById('btnToggleMultilingual');
    if (btnToggleMulti) {
      btnToggleMulti.addEventListener('click', () => {
        isMultilingualEnabled = !isMultilingualEnabled;
        safeLocalStorageSet('haku_multilingual_quiz', isMultilingualEnabled ? 'true' : 'false');
        updateMultilingualButtonUI();
        if (isQuizSessionActive) renderQuizQuestion();
      });
    }

    // Toggle Folders Dropdown in Mylist
    const btnToggleFolders = document.getElementById('btnToggleMylistFolders');
    const foldersContainer = document.getElementById('mylistFoldersDropdownContainer');
    const arrowIcon = document.getElementById('iconToggleFoldersArrow');
    if (btnToggleFolders && foldersContainer) {
      btnToggleFolders.addEventListener('click', () => {
        const isHidden = foldersContainer.classList.contains('hidden');
        foldersContainer.classList.toggle('hidden', !isHidden);
        if (arrowIcon) {
          arrowIcon.style.transform = isHidden ? 'rotate(180deg)' : 'rotate(0deg)';
        }
      });
    }

    // Create New Custom Folder in Mylist
    const btnCreateFolder = document.getElementById('btnCreateMylistFolder');
    if (btnCreateFolder) {
      btnCreateFolder.addEventListener('click', () => {
        const isJa = (currentLang === 'ja');
        const folderName = window.prompt(isJa ? '新しいフォルダ名を入力してください（例：N5動詞、旅行フレーズ、テスト対策）' : 'Enter new folder name (e.g. N5 Verbs, Travel Phrases, Exam Prep):');
        if (!folderName || !folderName.trim()) return;
        const trimmed = folderName.trim();
        let createdId = `mf_${Date.now()}`;
        if (window.UserProgress && typeof window.UserProgress.createMylistFolder === 'function') {
          const created = window.UserProgress.createMylistFolder(trimmed);
          if (created && created.id) createdId = created.id;
        }
        if (!mylistFolders.find(f => f && f.id === createdId)) {
          mylistFolders.push({ id: createdId, name: trimmed });
        }
        activeMylistFolderId = createdId;
        fcMlState.navType = 'folder';
        fcMlState.navValue = createdId;
        fcMlState.selectedDate = null;
        saveMylistForCurrentStudent();
        renderMylistView();
      });
    }

    // Full-Width My List Search, Expand All, Clear Date, Copy Ask, Mobile Drawer
    const fcMlSearch = document.getElementById('fcMylistSearchInput');
    if (fcMlSearch) {
      fcMlSearch.addEventListener('input', () => renderMylistItems());
    }
    const btnFcMlClearDate = document.getElementById('btnFcMylistClearDate');
    if (btnFcMlClearDate) {
      btnFcMlClearDate.addEventListener('click', fcMlClearDate);
    }
    const btnFcMlExpandAll = document.getElementById('btnFcMylistExpandAll');
    if (btnFcMlExpandAll) {
      btnFcMlExpandAll.addEventListener('click', () => {
        fcMlState.allOpen = !fcMlState.allOpen;
        if (fcMlState.allOpen) {
          getFcMylistSortedFilteredItems(getFcUnifiedMylistItems()).forEach(it => {
            const key = String(it.word || it.id || '').trim();
            if (key) fcMlState.openKeys.add(key);
          });
        } else {
          fcMlState.openKeys.clear();
        }
        renderMylistItems();
      });
    }
    const btnFcMlCopyAsk = document.getElementById('btnFcMylistCopyAsk');
    if (btnFcMlCopyAsk) {
      btnFcMlCopyAsk.addEventListener('click', () => {
        const askItems = getFcUnifiedMylistItems().filter(i => i.askTeacher);
        if (askItems.length === 0) return;
        const lines = askItems.map(i => `・${i.word}${i.reading ? `（${i.reading}）` : ''}${i.askMemo ? `：${i.askMemo}` : ''}`).join('\n');
        try { navigator.clipboard.writeText(lines); } catch (e) {}
      });
    }
    const btnFcMlMob = document.getElementById('btnFcMylistMobileSidebar');
    const fcMlBackdrop = document.getElementById('fcMylistBackdrop');
    if (btnFcMlMob) {
      btnFcMlMob.addEventListener('click', () => {
        const sb = document.getElementById('fcMylistSidebar');
        const open = sb ? !sb.classList.contains('mobile-open') : false;
        if (sb) sb.classList.toggle('mobile-open', open);
        if (fcMlBackdrop) fcMlBackdrop.classList.toggle('show', open);
      });
    }
    if (fcMlBackdrop) {
      fcMlBackdrop.addEventListener('click', fcMlCloseMobileSidebar);
    }

    // Rename Custom Folder
    const btnRenameFolder = document.getElementById('btnRenameMylistFolder');
    if (btnRenameFolder) {
      btnRenameFolder.addEventListener('click', () => {
        if (activeMylistFolderId === 'all') return;
        const folder = mylistFolders.find(f => f.id === activeMylistFolderId);
        if (!folder) return;
        const newName = window.prompt('Enter new folder name:', folder.name);
        if (!newName || !newName.trim()) return;
        folder.name = newName.trim();
        saveMylistForCurrentStudent();
        renderMylistView();
      });
    }

    // Delete Custom Folder
    const btnDeleteFolder = document.getElementById('btnDeleteMylistFolder');
    if (btnDeleteFolder) {
      btnDeleteFolder.addEventListener('click', () => {
        if (activeMylistFolderId === 'all') return;
        const folder = mylistFolders.find(f => f.id === activeMylistFolderId);
        if (!folder) return;
        if (!confirm(`Delete folder "${folder.name}"?\n(Words will remain in My List)`)) return;
        
        // Remove folder and unassign cards from it
        mylistFolders = mylistFolders.filter(f => f.id !== folder.id);
        Object.keys(mylistCardFolderMap).forEach(cardId => {
          if (mylistCardFolderMap[cardId] === folder.id) {
            delete mylistCardFolderMap[cardId];
          }
        });
        activeMylistFolderId = 'all';
        fcMlState.navType = 'status';
        fcMlState.navValue = 'all';
        fcMlState.selectedDate = null;
        saveMylistForCurrentStudent();
        renderMylistView();
      });
    }

    // Mylist Sort select handler
    const selectMylistSortElem = document.getElementById('selectMylistSort');
    if (selectMylistSortElem) {
      selectMylistSortElem.value = mylistSortOrder;
      selectMylistSortElem.addEventListener('change', (e) => {
        mylistSortOrder = e.target.value;
        safeLocalStorageSet('haku_mylist_sort_order', mylistSortOrder);
        renderMylistItems();
      });
    }

    // Mylist Study button (Studies exact currently filtered list — date / status / folder / search)
    document.getElementById('btnStudyMylist').addEventListener('click', () => {
      const filteredItems = getFcMylistSortedFilteredItems(getFcUnifiedMylistItems());
      const targetCards = filteredItems.map(resolveUnifiedItemToPlayableCard).filter(Boolean);
      if (targetCards.length === 0) {
        showToast(currentLang === 'ja' ? '学習する単語がありません' : 'No words to study');
        return;
      }
      const isJa = (currentLang === 'ja');
      const scopeName = getFcMylistHeadingText(isJa);

      activeDeck = targetCards;
      currentIndex = 0;
      currentNavLevel = 'study';
      isSearchStudyMode = true;
      isMylistStudyMode = true;

      switchView('flashcards');
      if (typeof syncFlashcardStepUI === 'function') syncFlashcardStepUI();

      document.getElementById('folderOverviewPanel')?.classList.add('hidden');
      document.getElementById('unitListPanel').classList.add('hidden');
      document.getElementById('activeStudyHeader')?.classList.add('hidden');
      document.getElementById('activeStudySectionName').textContent = scopeName;
      const mobLblMy2 = document.getElementById('mobileFolderToggleLabel');
      if (mobLblMy2) mobLblMy2.textContent = scopeName;
      renderCurrentCard();
    });

    // Mylist Test button (Quizzes exact currently filtered list — date / status / folder)
    const btnTestMy = document.getElementById('btnTestMylist');
    if (btnTestMy) {
      btnTestMy.addEventListener('click', () => {
        const filteredItems = getFcMylistSortedFilteredItems(getFcUnifiedMylistItems());
        const targetCards = filteredItems.map(resolveUnifiedItemToPlayableCard).filter(Boolean);
        if (targetCards.length < 2) {
          showToast(currentLang === 'ja' ? 'テストを開始するには2語以上必要です' : 'At least 2 words are required to start a test');
          return;
        }
        const isJa = (currentLang === 'ja');
        const scopeTitle = getFcMylistHeadingText(isJa);
        quizScope = 'mylist';
        quizScopeDetails = {
          type: 'mylist',
          id: `${fcMlState.navType}:${fcMlState.navValue}`,
          title: scopeTitle,
          mylistFilter: {
            navType: fcMlState.navType,
            navValue: fcMlState.navValue,
            jlptSub: fcMlState.jlptSub,
            jlptLevel: fcMlState.jlptLevel
          }
        };
        switchView('quiz');
        showQuizSetup();
      });
    }

    // Admin execute import
    document.getElementById('btnExecuteImport').addEventListener('click', executeImport);

    // Help guide modal toggle & slide controls
    const btnHelpGuide = document.getElementById('btnHelpGuide');
    if (btnHelpGuide) {
      btnHelpGuide.addEventListener('click', openHelpGuideModal);
    }
    const btnHelpGuidePrev = document.getElementById('btnHelpGuidePrev');
    if (btnHelpGuidePrev) {
      btnHelpGuidePrev.addEventListener('click', prevHelpGuideSlide);
    }
    const btnHelpGuideNext = document.getElementById('btnHelpGuideNext');
    if (btnHelpGuideNext) {
      btnHelpGuideNext.addEventListener('click', nextHelpGuideSlide);
    }

    // Mobile shuffle all button
    const btnShuffleAllMobile = document.getElementById('btnShuffleAllMobile');
    if (btnShuffleAllMobile) {
      btnShuffleAllMobile.addEventListener('click', () => {
        document.getElementById('btnShuffleAll')?.click();
      });
    }

    const btnResumeLastDeckEl = document.getElementById('btnResumeLastDeck');
    if (btnResumeLastDeckEl) {
      btnResumeLastDeckEl.addEventListener('click', () => resumeLastStudiedDeck());
    }
    const btnResumeLastDeckMobEl = document.getElementById('btnResumeLastDeckMobile');
    if (btnResumeLastDeckMobEl) {
      btnResumeLastDeckMobEl.addEventListener('click', () => resumeLastStudiedDeck());
    }
    updateResumeLastDeckButton();

    // Teacher Dashboard & Student Manager header icon button (先生専用・押すと生徒切替＆マイリスト追加管理画面を開く)
    const userBtnEl = document.getElementById('userBtn');
    if (userBtnEl) {
      userBtnEl.addEventListener('click', () => {
        const isTeacherNow = (window.AppAuth && typeof window.AppAuth.isTeacher === 'function')
          ? window.AppAuth.isTeacher()
          : !!(currentStudent && (currentStudent.id === 'haku' || currentStudent.id === 'admin'));
        if (isTeacherNow) {
          const vAdm = document.getElementById('viewAdmin');
          if (vAdm && !vAdm.classList.contains('hidden')) {
            switchView('flashcards');
          } else {
            switchView('admin');
          }
        }
      });
    }

    // Teacher Manager: Quick Student Switcher synced with Global Teacher Bar & Target Student
    const adminQuickSwitchEl = document.getElementById('adminQuickSwitchStudent');
    if (adminQuickSwitchEl) {
      adminQuickSwitchEl.addEventListener('change', (e) => {
        const sid = e.target.value;
        const targetSel = document.getElementById('adminTargetStudent');
        if (targetSel) {
          targetSel.dataset.userPicked = '0';
          targetSel.value = (sid && sid !== 'haku' && sid !== 'admin') ? sid : 'all';
        }
        if (window.AppAuth && typeof window.AppAuth.switchTeacherTargetStudent === 'function') {
          window.AppAuth.switchTeacherTargetStudent(sid);
        } else {
          const found = students.find(s => s.id === sid);
          if (found) setStudent(found);
        }
      });
    }
    const adminTargetSelEl = document.getElementById('adminTargetStudent');
    if (adminTargetSelEl) {
      adminTargetSelEl.addEventListener('change', () => {
        adminTargetSelEl.dataset.userPicked = '1';
      });
    }

    document.getElementById('btnLoginCancel').addEventListener('click', () => {
      document.getElementById('loginModal').classList.add('hidden');
    });

    document.getElementById('btnLoginSubmit').addEventListener('click', async () => {
      const studentIdInput = document.getElementById('loginStudentId').value.trim();
      const passcodeInput = document.getElementById('loginPasscode').value.trim();

      if (window.AppAuth && typeof window.AppAuth.login === 'function') {
        try {
          const logged = await window.AppAuth.login(studentIdInput || 'haku', passcodeInput);
          await setStudent(logged, { fromExternalSync: true });
          document.getElementById('loginModal').classList.add('hidden');
          if (typeof closeMenuDrawer === 'function') closeMenuDrawer();
          if (logged && (logged.id === 'haku' || logged.id === 'admin')) {
            switchView('admin');
            showToast('ハク先生・管理者モードを開きました');
          } else if (logged) {
            showToast(`ログインしました: ${logged.name} さん`);
          }
          return;
        } catch (err) {
          showToast(err && err.message ? err.message : 'Invalid Student ID or passcode');
          return;
        }
      }

      // Check if user is logging in as Haku-sensei / Admin using the passcode ppooiillkk
      const isTeacherId = (!studentIdInput || studentIdInput.toLowerCase() === 'haku' || studentIdInput === 'ハク' || studentIdInput.toLowerCase() === 'admin' || studentIdInput === '先生');
      if (passcodeInput === 'ppooiillkk' && isTeacherId) {
        let teacherUser = students.find(s => s.id === 'haku');
        if (!teacherUser) {
          teacherUser = { id: 'haku', name: 'ハク先生', lang: 'ja', passcode: 'ppooiillkk' };
          students.unshift(teacherUser);
          safeLocalStorageSet('haku_students', JSON.stringify(students));
        }
        setStudent(teacherUser);
        document.getElementById('loginModal').classList.add('hidden');
        if (typeof closeMenuDrawer === 'function') closeMenuDrawer();
        switchView('admin');
        showToast('ハク先生・管理者モードを開きました');
        return;
      }

      let student = students.find(s => 
        (s.id.toLowerCase() === studentIdInput.toLowerCase() || s.name.toLowerCase() === studentIdInput.toLowerCase()) &&
        s.passcode === passcodeInput
      );

      // If not matched locally, attempt Cloud Firebase authentication check (sign-in only; NEVER auto-create unknown accounts)
      if (!student && isFirebaseReady && fbAuth && studentIdInput) {
        try {
          const authSuccess = await ensureStudentCloudAuth(studentIdInput, passcodeInput, { allowCreate: false, force: true });
          if (authSuccess) {
            // Find existing student entry or create placeholder entry
            student = students.find(s => s.id.toLowerCase() === studentIdInput.toLowerCase());
            if (!student) {
              student = { id: studentIdInput, name: `生徒${studentIdInput}`, lang: 'en', passcode: passcodeInput };
              students.push(student);
              safeLocalStorageSet('haku_students', JSON.stringify(students));
            } else {
              student.passcode = passcodeInput;
              safeLocalStorageSet('haku_students', JSON.stringify(students));
            }
          }
        } catch (authErr) {
          console.warn('Cloud login attempt error:', authErr);
        }
      }

      if (student) {
        setStudent(student);
        document.getElementById('loginModal').classList.add('hidden');
      } else {
        showToast('Invalid Student ID or passcode');
      }
    });

    const btnLoginLogout = document.getElementById('btnLoginLogout');
    if (btnLoginLogout) {
      btnLoginLogout.addEventListener('click', () => {
        setStudent(null);
        document.getElementById('loginModal').classList.add('hidden');
        showToast('Logged out / ログアウトしました');
      });
    }

    // Add new student button in admin (Opens modal with auto-suggested ID and passcode)
    const btnAddNewStudent = document.getElementById('btnAddNewStudent');
    const addStudentModal = document.getElementById('addStudentModal');
    const nameInput = document.getElementById('newStudentNameInput');
    const idInput = document.getElementById('newStudentIdInput');
    const passcodeInput = document.getElementById('newStudentPasscodeInput');
    const langSelect = document.getElementById('newStudentLangSelect');
    const btnCancelAddStudent = document.getElementById('btnCancelAddStudent');
    const btnSaveNewStudent = document.getElementById('btnSaveNewStudent');

    if (btnAddNewStudent && addStudentModal) {
      btnAddNewStudent.addEventListener('click', () => {
        // Calculate next numeric ID e.g. 0022
        const numericIds = students
          .map(s => parseInt(s.id, 10))
          .filter(n => !isNaN(n));
        const nextNum = numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1;
        const nextIdStr = String(nextNum).padStart(4, '0');
        // Generate memorable paired digits (e.g. 1122, 2233, 3344, 4455, 5566...)
        const d1 = (nextNum % 9) + 1;
        const d2 = ((nextNum + 1) % 9) + 1;
        const nextPasscodeStr = `${d1}${d1}${d2}${d2}`;

        if (nameInput) nameInput.value = '';
        if (idInput) idInput.value = nextIdStr;
        if (passcodeInput) passcodeInput.value = nextPasscodeStr;
        if (langSelect) langSelect.value = 'en';

        addStudentModal.classList.remove('hidden');
        if (nameInput) nameInput.focus();
      });
    }

    if (btnCancelAddStudent && addStudentModal) {
      btnCancelAddStudent.addEventListener('click', () => {
        addStudentModal.classList.add('hidden');
      });
    }

    if (btnSaveNewStudent && addStudentModal) {
      btnSaveNewStudent.addEventListener('click', async () => {
        const nameVal = nameInput ? nameInput.value.trim() : '';
        const idVal = idInput ? idInput.value.trim() : '';
        const pinVal = passcodeInput ? passcodeInput.value.trim() : '';
        const langVal = langSelect ? langSelect.value : 'en';

        if (!nameVal) {
          showToast('生徒の名前を入力してください');
          if (nameInput) nameInput.focus();
          return;
        }

        if (!idVal) {
          showToast('生徒IDを入力してください');
          return;
        }

        if (!pinVal || pinVal.length < 4) {
          showToast('4桁のパスコードを入力してください');
          return;
        }

        // Check if ID is duplicate
        if (students.some(s => s.id.toLowerCase() === idVal.toLowerCase())) {
          showToast('この生徒IDは既に使用されています');
          return;
        }

        const newStudent = {
          id: idVal,
          name: nameVal,
          lang: langVal,
          passcode: pinVal,
          deferLocalUntilAuth: true,
          autoSkipOccupiedId: true
        };

        // ☁️ AppAuth.addStudent に一本化（Firebase Auth作成[既存ID衝突時は自動で次IDへ繰り上げ] + 本人トークンでFirestore名前/言語保存 + 先生名簿クラウド同期）
        let cloudSyncOk = true;
        let cloudSyncReason = '';
        let cloudSyncErrInfo = null;
        let finalId = idVal;
        let autoSkippedIds = [];
        try {
          if (window.AppAuth && typeof window.AppAuth.addStudent === 'function') {
            const added = window.AppAuth.addStudent(newStudent);
            const res = (added && added._cloudSyncPromise) ? await added._cloudSyncPromise : { ok: true, authOk: true, profileOk: true, rosterOk: true, assignedId: idVal };
            students = window.AppAuth.getStudents().map(s => ({ ...s }));
            cloudSyncOk = !!(res && res.ok && res.authOk !== false && res.profileOk !== false && res.rosterOk !== false);
            cloudSyncReason = (res && res.reason) || '';
            cloudSyncErrInfo = (res && res.errorInfo) || null;
            if (res && res.assignedId) finalId = res.assignedId;
            if (res && Array.isArray(res.autoSkippedIds)) autoSkippedIds = res.autoSkippedIds;
            if (!cloudSyncOk && res && res.nextSuggestedId && idInput) {
              idInput.value = res.nextSuggestedId;
            }
          } else {
            students.push(newStudent);
            safeLocalStorageSet('haku_students', JSON.stringify(students));
            if (window.AppAuth && typeof window.AppAuth.provisionStudentCloudAuth === 'function') {
              const prov = await window.AppAuth.provisionStudentCloudAuth(idVal, pinVal);
              cloudSyncOk = !!(prov && prov.ok);
              cloudSyncReason = (prov && prov.reason) || '';
            }
          }
          if (cloudSyncOk) console.log(`Cloud auth + profile + roster synced for student ${finalId} ☁️✨`);
        } catch (cloudErr) {
          cloudSyncOk = false;
          cloudSyncReason = (cloudErr && cloudErr.message) || '';
          console.warn('Initial cloud auth provisioning note:', cloudErr);
        }

        if (!cloudSyncOk) {
          const errInfo = cloudSyncErrInfo || (window.AppAuth && typeof window.AppAuth.formatCloudSyncError === 'function'
            ? window.AppAuth.formatCloudSyncError({ reason: cloudSyncReason, authOk: false }, finalId)
            : { title: `Firebase 認証同期に失敗しました（${cloudSyncReason || '要確認'}）`, action: '通信状態を確認して、もう一度お試しください。' });
          renderAdminStudentList();
          alert(`【Firebase 同期エラー】\n\n${errInfo.title}\n\n${errInfo.action}`);
          return;
        }

        // Initialize empty "授業で習った言葉" folder for this confirmed student ID
        const CLASS_FOLDER_ID = 'folder_class_words';
        const CLASS_FOLDER_NAME = '授業で習った言葉';
        const foldersKey = `haku_mylist_folders_${finalId}`;
        safeLocalStorageSet(foldersKey, JSON.stringify([{ id: CLASS_FOLDER_ID, name: CLASS_FOLDER_NAME }]));

        if (typeof MASTER_STUDENT_PASSCODES !== 'undefined') {
          MASTER_STUDENT_PASSCODES[finalId] = pinVal;
        }

        renderAdminStudentList();
        addStudentModal.classList.add('hidden');
        const skipNote = autoSkippedIds.length
          ? `\n※ID ${autoSkippedIds.join('・')} はクラウドで使用済みだったため、自動で ID ${finalId} に繰り上げました。`
          : '';
        showToast(autoSkippedIds.length
          ? `ID ${autoSkippedIds.join('・')} 使用済みのため自動で ID ${finalId}「${nameVal}」を登録しました`
          : `生徒「${nameVal}」（ID: ${finalId} / PIN: ${pinVal}）を追加しました！✨`);
        alert(`【新規生徒アカウント発行完了】\n\n生徒名: ${nameVal}\n生徒ID: ${finalId}\nパスコード (PIN): ${pinVal}${skipNote}\n\n※Firebaseクラウド認証アカウントも自動連携されました！`);
      });
    }

    // --- Edit Student Modal Handling ---
    const editStudentModal = document.getElementById('editStudentModal');
    const editIdInput = document.getElementById('editStudentIdInput');
    const editNameInput = document.getElementById('editStudentNameInput');
    const editPasscodeInput = document.getElementById('editStudentPasscodeInput');
    const editLangSelect = document.getElementById('editStudentLangSelect');
    const btnCancelEditStudent = document.getElementById('btnCancelEditStudent');
    const btnSaveEditStudent = document.getElementById('btnSaveEditStudent');
    let studentBeingEdited = null;

    window.openEditStudentModal = function(studentObj) {
      if (!studentObj || !editStudentModal) return;
      studentBeingEdited = studentObj;
      if (editIdInput) editIdInput.value = studentObj.id;
      if (editNameInput) editNameInput.value = studentObj.name;
      if (editPasscodeInput) editPasscodeInput.value = studentObj.passcode;
      if (editLangSelect) editLangSelect.value = studentObj.lang || 'en';
      editStudentModal.classList.remove('hidden');
      if (editNameInput) editNameInput.focus();
    };

    if (btnCancelEditStudent && editStudentModal) {
      btnCancelEditStudent.addEventListener('click', () => {
        editStudentModal.classList.add('hidden');
        studentBeingEdited = null;
      });
    }

    if (btnSaveEditStudent && editStudentModal) {
      btnSaveEditStudent.addEventListener('click', async () => {
        if (!studentBeingEdited) return;
        const newName = editNameInput ? editNameInput.value.trim() : '';
        const newPin = editPasscodeInput ? editPasscodeInput.value.trim() : '';
        const newLang = editLangSelect ? editLangSelect.value : 'en';

        if (!newName) {
          showToast('生徒の名前を入力してください');
          if (editNameInput) editNameInput.focus();
          return;
        }

        if (!newPin || newPin.length < 4) {
          showToast('4桁以上のパスコードを入力してください');
          if (editPasscodeInput) editPasscodeInput.focus();
          return;
        }

        const oldPin = studentBeingEdited.passcode;
        const studentId = studentBeingEdited.id;

        // 1 & 2. AppAuth.updateStudentProfile に一本化（Firebaseパスワード更新 + 本人トークンでFirestore名前/言語保存 + 先生名簿クラウド同期）
        let cloudPwdOk = true;
        let cloudPwdReason = '';
        let cloudPwdErrInfo = null;
        if (window.AppAuth && typeof window.AppAuth.updateStudentProfile === 'function' && studentId !== 'haku' && studentId !== 'admin') {
          try {
            const updated = window.AppAuth.updateStudentProfile(studentId, {
              name: newName,
              lang: newLang,
              passcode: newPin
            });
            students = window.AppAuth.getStudents().map(s => ({ ...s }));
            const syncRes = (updated && updated._cloudSyncPromise) ? await updated._cloudSyncPromise : { ok: true };
            cloudPwdOk = !!(syncRes && syncRes.ok);
            cloudPwdReason = (syncRes && syncRes.reason) || '';
            cloudPwdErrInfo = (syncRes && syncRes.errorInfo) || null;
            if (cloudPwdOk) console.log(`Cloud profile + password + roster updated for student ${studentId} ☁️🔑`);
          } catch (cloudErr) {
            cloudPwdOk = false;
            cloudPwdReason = (cloudErr && cloudErr.message) || '';
            console.warn('Cloud profile/password sync notice:', cloudErr);
          }
        } else {
          studentBeingEdited.name = newName;
          studentBeingEdited.passcode = newPin;
          studentBeingEdited.lang = newLang;
          const idx = students.findIndex(s => s.id === studentId);
          if (idx !== -1) students[idx] = { ...studentBeingEdited };
          safeLocalStorageSet('haku_students', JSON.stringify(students));
          if (studentId !== 'haku' && studentId !== 'admin' && newPin !== oldPin) {
            try {
              if (window.AppAuth && typeof window.AppAuth.syncStudentCloudPassword === 'function') {
                const syncRes = await window.AppAuth.syncStudentCloudPassword(studentId, oldPin, newPin);
                cloudPwdOk = !!(syncRes && syncRes.ok);
                cloudPwdReason = (syncRes && syncRes.reason) || '';
              }
            } catch (cloudErr) {
              cloudPwdOk = false;
              cloudPwdReason = (cloudErr && cloudErr.message) || '';
            }
          }
        }

        // If currently logged-in student is this student, update session info
        if (currentStudent && currentStudent.id === studentId) {
          currentStudent.name = newName;
          currentStudent.passcode = newPin;
          currentStudent.lang = newLang;
          document.getElementById('headerStudentBadge').textContent = `Student: ${newName}`;
          const drawerName = document.getElementById('drawerStudentName');
          if (drawerName) drawerName.textContent = newName;
        }

        renderAdminStudentList();
        if (cloudPwdOk) {
          editStudentModal.classList.add('hidden');
        } else {
          const errInfo = cloudPwdErrInfo || (window.AppAuth && typeof window.AppAuth.formatCloudSyncError === 'function'
            ? window.AppAuth.formatCloudSyncError({ reason: cloudPwdReason, authOk: false }, studentId)
            : { title: `Firebase パスワード同期に失敗しました（${cloudPwdReason || '要確認'}）`, action: '通信状態やパスワード設定を確認して再保存してください。' });
          alert(`【Firebase 同期エラー】\n\n${errInfo.title}\n\n${errInfo.action}`);
        }
      });
    }

    // --- JLPT View Controls ---
    const btnJlptBackHome = document.getElementById('btnJlptBackHome');
    if (btnJlptBackHome) {
      btnJlptBackHome.addEventListener('click', () => {
        switchView('flashcards');
      });
    }

    const btnJlptPracticeCards = document.getElementById('btnJlptPracticeCards');
    if (btnJlptPracticeCards) {
      btnJlptPracticeCards.addEventListener('click', () => {
        selectJlptLevelForCards(currentJlptLevel || 'N5');
      });
    }

    const btnJlptViewCard = document.getElementById('btnJlptViewCard');
    const btnJlptViewList = document.getElementById('btnJlptViewList');
    if (btnJlptViewCard && btnJlptViewList) {
      btnJlptViewCard.addEventListener('click', () => {
        currentJlptViewMode = 'card';
        btnJlptViewCard.className = 'p-1 rounded-md bg-deepNavy text-white transition';
        btnJlptViewList.className = 'p-1 rounded-md text-slate-500 hover:text-slate-800 transition';
        renderJlptPage();
      });
      btnJlptViewList.addEventListener('click', () => {
        currentJlptViewMode = 'list';
        btnJlptViewList.className = 'p-1 rounded-md bg-deepNavy text-white transition';
        btnJlptViewCard.className = 'p-1 rounded-md text-slate-500 hover:text-slate-800 transition';
        renderJlptPage();
      });
    }

    const jlptSearchInput = document.getElementById('jlptSearchInput');
    if (jlptSearchInput) {
      jlptSearchInput.addEventListener('input', () => {
        currentJlptPage = 1;
        filterJlptWords();
      });
    }

    const btnJlptModalSpeak = document.getElementById('btnJlptModalSpeak');
    if (btnJlptModalSpeak) {
      btnJlptModalSpeak.addEventListener('click', () => {
        if (currentJlptModalWord) {
          speakJapanese(currentJlptModalWord);
        }
      });
    }

    const btnJlptModalSave = document.getElementById('btnJlptModalSave');
    if (btnJlptModalSave) {
      btnJlptModalSave.addEventListener('click', toggleJlptModalSave);
    }
  }


  // =========================================================================
  // ★ 写真完全再現: 例文の文字選択 ＆ 辞書で調べる / マイリスト保存ポップアップ
  // =========================================================================

  let currentSelectedExampleWord = '';
  let currentSelectedExampleReading = '';

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function sanitizeSelectedWordText(raw) {
    if (!raw) return '';
    let t = raw.replace(/<rt>.*?<\/rt>/gi, '')
               .replace(/<[^>]+>/g, '')
               .trim();
    // 句読点、記号、かっこなどを除去
    t = t.replace(/^[、。！？!?「」『』（）()[\]\s…・:：;；〜~\-\—]+|[、。！？!?「」『』（）()[\]\s…・:：;；〜~\-\—]+$/g, '');
    return t;
  }

  // 例文から重要単語チップ（ボタン）を自動抽出して表示
  function extractKeywordsFromExampleHtml(htmlText) {
    if (!htmlText) return [];
    const candidates = [];
    const seen = new Set();

    // 1. <ruby>漢字<rt>読み</rt></ruby> から漢字単語と読みを抽出
    const rubyRegex = /<ruby>([^<]+)<rt>([^<]+)<\/rt><\/ruby>/g;
    let m;
    while ((m = rubyRegex.exec(htmlText)) !== null) {
      const k = m[1].trim();
      const r = m[2].trim();
      if (k && !seen.has(k)) {
        seen.add(k);
        candidates.push({ word: k, reading: r });
      }
    }

    // 2. 漢字熟語（2文字以上）やカタカナ単語（2文字以上）を抽出
    const plain = htmlText.replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]+>/g, '');
    const kanjiMatches = plain.match(/[一-龥]{2,}/g) || [];
    const katakanaMatches = plain.match(/[゠-ヿ]{2,}/g) || [];

    [...kanjiMatches, ...katakanaMatches].forEach(w => {
      const clean = w.trim();
      if (clean && !seen.has(clean) && clean.length >= 2) {
        seen.add(clean);
        candidates.push({ word: clean, reading: '' });
      }
    });

    return candidates.slice(0, 6);
  }

  function renderExampleWordChips(exampleHtml) {
    const container = document.getElementById('exampleWordChipsContainer');
    const list = document.getElementById('exampleWordChipsList');
    if (!container || !list) return;

    const chips = extractKeywordsFromExampleHtml(exampleHtml);
    if (!chips || chips.length === 0) {
      container.classList.add('hidden');
      list.innerHTML = '';
      return;
    }

    container.classList.remove('hidden');
    list.innerHTML = chips.map(c => {
      return `
        <button class="btn-example-word-chip px-2 py-0.5 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-bold cursor-pointer transition shadow-2xs active:scale-95" 
          data-word="${escapeHtml(c.word)}" 
          data-reading="${escapeHtml(c.reading || '')}"
          title="タップして辞書で調べる">
          ${escapeHtml(c.word)}
        </button>
      `;
    }).join('');

    list.querySelectorAll('.btn-example-word-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation(); // カード反転を防止
        const w = btn.getAttribute('data-word');
        const r = btn.getAttribute('data-reading') || '';
        openDictLookupModal(w, r);
      });
    });
  }

  // 例文のテキスト選択ツールバー（案D統一デザイン: ミニマル白ピル・辞書 / 翻訳 / マイリスト保存）
  function initExampleSelectionToolbar() {
    const area = document.getElementById('exampleTextContainer');
    const toolbar = document.getElementById('textSelectionToolbar');
    const previewEl = document.getElementById('selectionTextPreview');
    const btnDict = document.getElementById('btnToolbarDict');
    const btnTranslate = document.getElementById('btnToolbarTranslate');
    const btnSave = document.getElementById('btnToolbarMylist');

    if (!toolbar) return;

    function updateToolbar() {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) {
        toolbar.classList.add('hidden');
        toolbar.classList.remove('flex');
        return;
      }

      const range = sel.getRangeAt(0);
      let containerNode = range.commonAncestorContainer;
      if (containerNode.nodeType === 3) containerNode = containerNode.parentElement;
      if (!containerNode) return;

      // Don't trigger if inside form input/textarea/select
      if (containerNode.closest && containerNode.closest('input, textarea, select')) {
        toolbar.classList.add('hidden');
        toolbar.classList.remove('flex');
        return;
      }

      // Check if selection is within selectable areas (example sentence, quiz view, flashcards, my list, main container)
      const mainContainer = document.getElementById('mainContainer');
      const isInsideSelectable = (
        (area && area.contains(containerNode)) ||
        (document.getElementById('viewQuiz') && document.getElementById('viewQuiz').contains(containerNode)) ||
        (mainContainer && mainContainer.contains(containerNode))
      );

      if (!isInsideSelectable) {
        toolbar.classList.add('hidden');
        toolbar.classList.remove('flex');
        return;
      }

      // レンジのクローンから<rt>（ふりがな）タグを完全除去して本文の漢字・かなのみ抽出
      let cleaned = '';
      let hintReading = '';
      try {
        const clonedFragment = range.cloneContents();
        const rts = clonedFragment.querySelectorAll ? clonedFragment.querySelectorAll('rt') : [];
        if (rts && rts.length > 0) {
          hintReading = Array.from(rts).map(rt => rt.textContent.trim()).filter(Boolean).join('');
          rts.forEach(rt => rt.remove());
        }
        cleaned = sanitizeSelectedWordText(clonedFragment.textContent);
      } catch (err) {
        cleaned = sanitizeSelectedWordText(sel.toString());
      }

      if (!cleaned || cleaned.length > 30) {
        toolbar.classList.add('hidden');
        toolbar.classList.remove('flex');
        return;
      }

      // ルビ付き要素なら読み仮名も自動取得（もしhintReadingが空の場合）
      if (!hintReading) {
        try {
          const rubyEl = containerNode.closest ? containerNode.closest('ruby') : null;
          if (rubyEl) {
            const rt = rubyEl.querySelector('rt');
            if (rt) hintReading = rt.innerText.trim();
          }
        } catch (e) {}
      }

      // もしクイズの選択肢内なら、そのカードの読み仮名を取得
      try {
        const choiceCard = containerNode.closest ? containerNode.closest('.quiz-choice-card') : null;
        if (choiceCard) {
          const cId = choiceCard.getAttribute('data-card-id');
          const resolved = getCardById(cId);
          if (resolved && (resolved.word === cleaned || cleaned.includes(resolved.word) || resolved.word.includes(cleaned))) {
            hintReading = resolved.reading || '';
          }
        }
      } catch(e) {}

      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        toolbar.classList.add('hidden');
        toolbar.classList.remove('flex');
        return;
      }

      currentSelectedExampleWord = cleaned;
      currentSelectedExampleReading = hintReading;

      if (previewEl) previewEl.textContent = cleaned;

      toolbar.classList.remove('hidden');
      toolbar.classList.add('flex');

      // 画面上部や左右にはみ出さないよう実幅ベースで座標を補正
      if (window.SmartDictionary && typeof window.SmartDictionary.positionSelectionToolbar === 'function') {
        window.SmartDictionary.positionSelectionToolbar(toolbar, rect);
      } else {
        const tbW = toolbar.offsetWidth || (window.innerWidth <= 640 ? 196 : 330);
        const tbH = toolbar.offsetHeight || 38;
        const top = Math.max(8, rect.top - tbH - 10);
        const left = Math.max(8, Math.min(window.innerWidth - tbW - 8, rect.left + rect.width / 2 - tbW / 2));
        toolbar.style.top = `${Math.round(top)}px`;
        toolbar.style.left = `${Math.round(left)}px`;
      }
    }

    // Attach listeners on mouseup, touchend, and copy
    document.addEventListener('mouseup', () => setTimeout(updateToolbar, 60));
    document.addEventListener('touchend', () => setTimeout(updateToolbar, 120));

    // クリップボードへのコピー時もルビ（<rt>）を巻き込まず、本文の文字列のみをコピー
    document.addEventListener('copy', (e) => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      try {
        const range = sel.getRangeAt(0);
        const clonedFragment = range.cloneContents();
        const rts = clonedFragment.querySelectorAll ? clonedFragment.querySelectorAll('rt') : [];
        if (rts && rts.length > 0) {
          rts.forEach(rt => rt.remove());
          const cleanText = clonedFragment.textContent;
          if (e.clipboardData && cleanText) {
            e.clipboardData.setData('text/plain', cleanText);
            e.preventDefault();
          }
        }
      } catch (err) {}
      setTimeout(updateToolbar, 80);
    });

    document.addEventListener('selectionchange', () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        if (!toolbar.classList.contains('hidden')) {
          toolbar.classList.add('hidden');
          toolbar.classList.remove('flex');
        }
      }
    });

    if (btnDict) {
      btnDict.addEventListener('click', (e) => {
        e.stopPropagation();
        if (currentSelectedExampleWord) {
          openDictLookupModal(currentSelectedExampleWord, currentSelectedExampleReading);
          toolbar.classList.add('hidden');
          toolbar.classList.remove('flex');
        }
      });
    }

    if (btnTranslate) {
      btnTranslate.addEventListener('click', (e) => {
        e.stopPropagation();
        if (currentSelectedExampleWord) {
          if (window.SmartDictionary && typeof window.SmartDictionary.openGoogleTranslate === 'function') {
            window.SmartDictionary.openGoogleTranslate(currentSelectedExampleWord);
          } else {
            window.open('https://translate.google.com/?sl=ja&tl=en&text=' + encodeURIComponent(currentSelectedExampleWord) + '&op=translate', '_blank', 'noopener');
          }
          toolbar.classList.add('hidden');
          toolbar.classList.remove('flex');
        }
      });
    }

    if (btnSave) {
      btnSave.addEventListener('click', (e) => {
        e.stopPropagation();
        if (currentSelectedExampleWord) {
          quickSaveExampleWordToMylist(currentSelectedExampleWord, currentSelectedExampleReading);
          toolbar.classList.add('hidden');
          toolbar.classList.remove('flex');
        }
      });
    }
  }

  // ==========================================
  // 日本語形態素 活用形復元（辞書形・原形）エンジン
  // ==========================================
  function deinflectJapaneseWord(word) {
    if (!word || typeof word !== 'string') return [];
    const clean = word.trim();
    if (!clean) return [];

    const candidates = [];
    const seen = new Set([clean]);

    function addCandidate(w, ruleName) {
      if (!w || typeof w !== 'string') return;
      const trimmed = w.trim();
      if (!trimmed || seen.has(trimmed)) return;
      seen.add(trimmed);
      candidates.push({ word: trimmed, rule: ruleName || '辞書形・原形' });
    }

    // 1. 接頭語の除去 (お・ご) と お〜連用形 の動詞・定型表現復元
    if ((clean.startsWith('お') || clean.startsWith('ご')) && clean.length >= 2) {
      const bare = clean.slice(1);
      addCandidate(bare, '接頭語除去');
      expandRenyoukei(bare); // お疲れ -> 疲れる, お待ち -> 待つ, お話し -> 話す
      if (clean === 'お疲れ' || clean === 'おつかれ') {
        addCandidate('お疲れ様', '定型表現');
        addCandidate('疲れる', '動詞・辞書形');
      }
      if (clean === 'お願い' || clean === 'おねがい') {
        addCandidate('お願いします', '定型表現');
        addCandidate('願う', '動詞・辞書形');
      }
    }

    // 2. 挨拶・丁寧語尾の除去 (様でした, でした, です, 様)
    const politeEndings = ['様でした', 'さまでした', 'でした', 'です', '様', 'さま'];
    for (const pe of politeEndings) {
      if (clean.endsWith(pe) && clean.length > pe.length) {
        const stem = clean.slice(0, -pe.length);
        addCandidate(stem, '丁寧語尾除去');
        if (stem.startsWith('お') || stem.startsWith('ご')) {
          const bare = stem.slice(1);
          addCandidate(bare, '接頭語除去');
          expandRenyoukei(bare);
        }
      }
    }

    // 3. 助詞・付属語の除去
    const particles = [
      'とか', 'など', 'より', 'から', 'まで', 'だけ', 'ほど', 'ばかり', 'くらい', 'ぐらい',
      'な', 'だ', 'に', 'を', 'の', 'が', 'は', 'で', 'と', 'へ', 'も', 'よ', 'ね', 'か'
    ];
    for (const p of particles) {
      if (clean.endsWith(p) && clean.length > p.length) {
        addCandidate(clean.slice(0, -p.length), '助詞除去');
      }
    }

    // 3. い形容詞 (新しく, 新しくて, 新しかった, 新しくない, 新しければ)
    const adjSuffixes = ['くなかった', 'かった', 'くない', 'くて', 'く', 'ければ'];
    for (const sfx of adjSuffixes) {
      if (clean.endsWith(sfx) && clean.length > sfx.length) {
        const stem = clean.slice(0, -sfx.length);
        addCandidate(stem + 'い', 'い形容詞・原形');
      }
    }

    // 4. な形容詞 (静かだ, 静かで, 静かな, 静かに)
    const naSuffixes = ['だった', 'ではない', 'じゃない', 'なら', 'だ', 'で', 'な', 'に'];
    for (const sfx of naSuffixes) {
      if (clean.endsWith(sfx) && clean.length > sfx.length) {
        addCandidate(clean.slice(0, -sfx.length), 'な形容詞・語幹');
      }
    }

    // 5. ます形 (丁寧語)
    const masuSuffixes = ['ませんでした', 'ましょう', 'ました', 'ません', 'ます'];
    for (const sfx of masuSuffixes) {
      if (clean.endsWith(sfx) && clean.length > sfx.length) {
        const stem = clean.slice(0, -sfx.length);
        addCandidate(stem, 'ます形語幹');
        expandRenyoukei(stem);
      }
    }

    // 6. 連用形そのものの判定 (例: はかどり、買い、話し、読み、調べ)
    const godanRenyouEnding = 'いきぎしちにびみり';
    const ichidanRenyouEnding = 'えけげせてねべめれいきぎしちにびみり';
    const lastChar = clean.slice(-1);
    if (godanRenyouEnding.includes(lastChar) || ichidanRenyouEnding.includes(lastChar)) {
      expandRenyoukei(clean);
    }

    function expandRenyoukei(stem) {
      if (!stem || stem.length < 1) return;
      const last = stem.slice(-1);
      const stemBase = stem.slice(0, -1);

      // 五段動詞の連用形 -> 終止形 (う段)
      const godanMap = {
        'い': 'う', // 買い -> 買う
        'き': 'く', // 行き -> 行く, 書き -> 書く
        'ぎ': 'ぐ', // 泳ぎ -> 泳ぐ, 急ぎ -> 急ぐ
        'し': 'す', // 話し -> 話す, 落とし -> 落とす
        'ち': 'つ', // 立ち -> 立つ, 待ち -> 待つ
        'に': 'ぬ', // 死に -> 死ぬ
        'び': 'ぶ', // 呼び -> 呼ぶ, 遊び -> 遊ぶ
        'み': 'む', // 読み -> 読む, 飲み -> 飲む, 進み -> 進む
        'り': 'る'  // はかどり -> はかどる, 作り -> 作る, 走り -> 走る
      };
      if (godanMap[last]) {
        addCandidate(stemBase + godanMap[last], '五段動詞・辞書形');
      }

      // 一段動詞の連用形 -> 終止形 (stem + る)
      addCandidate(stem + 'る', '一段動詞・辞書形');

      // サ変動詞 (stem + する)
      if (stem.endsWith('し')) {
        addCandidate(stem.slice(0, -1) + 'する', 'サ変動詞');
        addCandidate(stem.slice(0, -1), 'サ変名詞');
      }
    }

    // 7. て形・た形 (音便の復元)
    if (clean.endsWith('って') || clean.endsWith('った')) {
      const stem = clean.slice(0, -2);
      addCandidate(stem + 'る', '五段動詞(る)');
      addCandidate(stem + 'つ', '五段動詞(つ)');
      addCandidate(stem + 'う', '五段動詞(う)');
      addCandidate(stem + 'く', '五段動詞(く/行く)');
    } else if (clean.endsWith('いて') || clean.endsWith('いた')) {
      const stem = clean.slice(0, -2);
      addCandidate(stem + 'く', '五段動詞(く)');
    } else if (clean.endsWith('いで') || clean.endsWith('いだ')) {
      const stem = clean.slice(0, -2);
      addCandidate(stem + 'ぐ', '五段動詞(ぐ)');
    } else if (clean.endsWith('して') || clean.endsWith('した')) {
      const stem = clean.slice(0, -2);
      addCandidate(stem + 'す', '五段動詞(す)');
      addCandidate(stem + 'する', 'サ変動詞(する)');
      addCandidate(stem, 'サ変名詞');
    } else if (clean.endsWith('んで') || clean.endsWith('んだ')) {
      const stem = clean.slice(0, -2);
      addCandidate(stem + 'む', '五段動詞(む)');
      addCandidate(stem + 'ぶ', '五段動詞(ぶ)');
      addCandidate(stem + 'ぬ', '五段動詞(ぬ)');
    } else if (clean.endsWith('て') || clean.endsWith('た')) {
      const stem = clean.slice(0, -1);
      addCandidate(stem + 'る', '一段動詞・辞書形');
    }

    // 8. ない形・否定形 (未然形)
    const naiSuffixes = ['なかった', 'なくて', 'ない', 'ず', 'ぬ'];
    for (const sfx of naiSuffixes) {
      if (clean.endsWith(sfx) && clean.length > sfx.length) {
        const stem = clean.slice(0, -sfx.length);
        addCandidate(stem + 'る', '一段動詞(ない形)');
        const mizenMap = {
          'わ': 'う', 'か': 'く', 'が': 'ぐ', 'さ': 'す',
          'た': 'つ', 'な': 'ぬ', 'ば': 'ぶ', 'ま': 'む', 'ら': 'る'
        };
        const last = stem.slice(-1);
        if (mizenMap[last]) {
          addCandidate(stem.slice(0, -1) + mizenMap[last], '五段動詞(ない形)');
        }
      }
    }

    // 9. サ変動詞
    if (clean.endsWith('する') && clean.length > 2) {
      addCandidate(clean.slice(0, -2), 'サ変名詞');
    }
    if (clean.endsWith('できる') && clean.length > 3) {
      addCandidate(clean.slice(0, -3) + 'する', 'サ変動詞');
      addCandidate(clean.slice(0, -3), 'サ変名詞');
    }

    // 10. カ変動詞
    if (['来ます', '来て', '来た', '来ない', 'こない', 'きたり', 'きた'].includes(clean)) {
      addCandidate('来る', 'カ変動詞');
    }

    return candidates;
  }

  // 辞書データベースの品詞コード記号（[vg], [n], [v5r] 等）を除去してきれいに整形
  function cleanDefinitionText(str) {
    if (!str || typeof str !== 'string') return '';
    return str
      .replace(/\[[a-z0-9|\-]+\]/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // 辞書データの兄弟エントリ（漢字表記とかな表記のペア）から不足している訳文・レベルを相互補完
  function enrichDictEntry(d) {
    if (!d) return d;
    const w = d.w || '';
    const r = d.r || '';
    let zh = (d.zh && d.zh.length) ? [...d.zh] : [];
    let fr = (d.fr && d.fr.length) ? [...d.fr] : [];
    let m = (d.m && d.m.length) ? [...d.m] : [];
    let l = d.l || '';

    if (window.DICT_DATA && Array.isArray(window.DICT_DATA)) {
      let sibling = null;
      if (r) {
        sibling = window.DICT_DATA.find(x => x.w === r && (x.zh?.length || x.fr?.length || x.l));
      } else if (w) {
        sibling = window.DICT_DATA.find(x => x.r === w && (x.zh?.length || x.fr?.length || x.l));
      }
      if (sibling) {
        if (!zh.length && sibling.zh?.length) zh = [...sibling.zh];
        if (!fr.length && sibling.fr?.length) fr = [...sibling.fr];
        if (!l && sibling.l) l = sibling.l;
        if (m.length <= 1 && sibling.m?.length > m.length) m = [...sibling.m];
      }
    }
    return { ...d, w, r, zh, fr, m, l };
  }

  // オンライン辞書（Google翻訳API + ウィクショナリーREST API）から語義を取得
  async function fetchOnlineDictionaryDefinition(query) {
    if (!query) return null;
    const clean = query.trim();
    if (!clean) return null;
    const enc = encodeURIComponent(clean);

    try {
      const tlEnUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ja&tl=en&dt=t&q=${enc}`;
      const tlZhUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ja&tl=zh-TW&dt=t&q=${enc}`;
      const tlFrUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ja&tl=fr&dt=t&q=${enc}`;
      const tlKoUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ja&tl=ko&dt=t&q=${enc}`;
      const wikUrl = `https://ja.wiktionary.org/w/api.php?action=query&prop=extracts&explaintext=1&titles=${enc}&format=json&origin=*`;

      const [enRes, zhRes, frRes, koRes, wikRes] = await Promise.allSettled([
        fetch(tlEnUrl).then(r => r.json()),
        fetch(tlZhUrl).then(r => r.json()),
        fetch(tlFrUrl).then(r => r.json()),
        fetch(tlKoUrl).then(r => r.json()),
        fetch(wikUrl).then(r => r.json())
      ]);

      function parseTranslate(res) {
        if (res.status === 'fulfilled' && res.value && res.value[0] && Array.isArray(res.value[0])) {
          return res.value[0].map(item => item[0]).filter(Boolean).join(' ').trim();
        }
        return '';
      }

      const enText = parseTranslate(enRes);
      const zhText = parseTranslate(zhRes);
      const frText = parseTranslate(frRes);
      const koText = parseTranslate(koRes);

      let jaExplain = '';
      if (wikRes.status === 'fulfilled' && wikRes.value?.query?.pages) {
        const pages = wikRes.value.query.pages;
        for (const pid in pages) {
          if (pid !== '-1' && pages[pid].extract) {
            const rawExt = pages[pid].extract;
            const lines = rawExt.split('\n')
              .map(l => l.trim())
              .filter(l => l && !l.startsWith('=') && !l.includes('青空文庫') && !l.includes('閲覧。'));
            jaExplain = lines.slice(0, 3).join(' ');
            break;
          }
        }
      }

      return {
        en: enText || clean,
        zh_TW: zhText || enText || clean,
        zh_CN: zhText || enText || clean,
        ko: koText || enText || clean,
        fr: frText || enText || clean,
        ja: jaExplain || ''
      };
    } catch (err) {
      console.warn('Online dictionary lookup error:', err);
      return null;
    }
  }

  // なぞった単語をワンタップでマイリストに追加（またはフォルダ選択）
  function quickSaveExampleWordToMylist(word, hintReading) {
    const cleanWord = sanitizeSelectedWordText(word);
    if (!cleanWord) return;

    // 1. 既存カード・辞書を直接探索
    let card = vocabList.find(c => c.word === cleanWord || c.id === cleanWord);
    if (!card) {
      card = getMylistCards().find(c => c.word === cleanWord || c.id === cleanWord);
    }
    if (!card && window.CLASS_VOCAB_DATA) {
      const classCard = window.CLASS_VOCAB_DATA.find(c => c.word === cleanWord);
      if (classCard) {
        card = {
          ...classCard,
          id: `custom_ex_${cleanWord}_${Date.now()}`,
          category: '例文から保存',
          section_title: '例文から保存した単語'
        };
      }
    }
    if (!card && window.DICT_DATA) {
      const rawEntry = window.DICT_DATA.find(d => d.w === cleanWord || (d.r && d.r === cleanWord));
      if (rawEntry) {
        const entry = enrichDictEntry(rawEntry);
        card = {
          id: `dict_${entry.w}_${Date.now()}`,
          word: entry.w,
          reading: entry.r || hintReading || entry.w,
          category: entry.category || (entry.l ? `JLPT ${entry.l}` : '辞書'),
          section_title: '例文から保存した単語',
          meaning: {
            en: (entry.m && entry.m.map(cleanDefinitionText).join(', ')) || '—',
            zh_TW: (entry.zh && entry.zh.map(cleanDefinitionText).join(', ')) || (entry.m && entry.m.map(cleanDefinitionText).join(', ')) || '—',
            zh_CN: (entry.zh_CN && entry.zh_CN.map(cleanDefinitionText).join(', ')) || (entry.zh && entry.zh.map(cleanDefinitionText).join(', ')) || (entry.m && entry.m.map(cleanDefinitionText).join(', ')) || '—',
            ko: (entry.ko && entry.ko.map(cleanDefinitionText).join(', ')) || (entry.m && entry.m.map(cleanDefinitionText).join(', ')) || '—',
            fr: (entry.fr && entry.fr.map(cleanDefinitionText).join(', ')) || (entry.m && entry.m.map(cleanDefinitionText).join(', ')) || '—'
          }
        };
      }
    }

    // 2. 直接見つからなければ活用形（辞書形・語幹）から探索
    if (!card) {
      const lemmas = deinflectJapaneseWord(cleanWord);
      for (const lm of lemmas) {
        const lw = lm.word;
        card = vocabList.find(c => c.word === lw || (c.reading && c.reading === lw));
        if (card) break;
        card = getMylistCards().find(c => c.word === lw || (c.reading && c.reading === lw));
        if (card) break;
        if (window.CLASS_VOCAB_DATA) {
          const classCard = window.CLASS_VOCAB_DATA.find(c => c.word === lw || (c.reading && c.reading === lw));
          if (classCard) {
            card = {
              ...classCard,
              id: `custom_ex_${classCard.word}_${Date.now()}`,
              category: '例文から保存',
              section_title: '例文から保存した単語'
            };
            break;
          }
        }
        if (window.DICT_DATA) {
          const rawEntry = window.DICT_DATA.find(d => d.w === lw || (d.r && d.r === lw));
          if (rawEntry) {
            const entry = enrichDictEntry(rawEntry);
            card = {
              id: `dict_${entry.w}_${Date.now()}`,
              word: entry.w,
              reading: entry.r || (entry.w === lw ? '' : lw),
              category: entry.category || (entry.l ? `JLPT ${entry.l}` : '辞書'),
              section_title: '例文から保存した単語',
              meaning: {
                en: (entry.m && entry.m.map(cleanDefinitionText).join(', ')) || '—',
                zh_TW: (entry.zh && entry.zh.map(cleanDefinitionText).join(', ')) || (entry.m && entry.m.map(cleanDefinitionText).join(', ')) || '—',
                zh_CN: (entry.zh_CN && entry.zh_CN.map(cleanDefinitionText).join(', ')) || (entry.zh && entry.zh.map(cleanDefinitionText).join(', ')) || (entry.m && entry.m.map(cleanDefinitionText).join(', ')) || '—',
                ko: (entry.ko && entry.ko.map(cleanDefinitionText).join(', ')) || (entry.m && entry.m.map(cleanDefinitionText).join(', ')) || '—',
                fr: (entry.fr && entry.fr.map(cleanDefinitionText).join(', ')) || (entry.m && entry.m.map(cleanDefinitionText).join(', ')) || '—'
              }
            };
            break;
          }
        }
      }
    }

    // 3. 辞書にもなければ新規単語として構成
    if (!card) {
      card = {
        id: `custom_ex_${cleanWord}_${Date.now()}`,
        word: cleanWord,
        reading: hintReading || cleanWord,
        category: '例文から保存',
        section_title: '例文から保存した単語',
        meaning: {
          en: cleanWord,
          zh_TW: cleanWord,
          zh_CN: cleanWord,
          ko: cleanWord,
          fr: cleanWord
        }
      };
    }

    // フォルダ選択モーダルを開いて保存
    promptFolderSelectAndAdd(card, () => {
      updateMylistBadge();
      renderCurrentCard();
    });
  }

  // 単語辞書検索 ＆ 詳細モーダル (活用形復元・形態素優先・オンライン辞書連携)
  function openDictLookupModal(queryWord, hintReading) {
    if (!queryWord) return;
    const cleanWord = sanitizeSelectedWordText(queryWord);
    if (!cleanWord) return;

    const modal = document.getElementById('dictPopupModal');
    const content = document.getElementById('dictPopupModalContent');
    if (!modal || !content) return;

    // --- 1. 形態素・活用形復元リストの生成 ---
    const lemmas = deinflectJapaneseWord(cleanWord);
    const lemmaMap = new Map(); // word -> ruleName
    lemmas.forEach(l => {
      if (!lemmaMap.has(l.word)) lemmaMap.set(l.word, l.rule);
    });
    const lemmaWords = Array.from(lemmaMap.keys());

    // 漢字部分文字列（例: 「10分以上」→「以上」のように漢字が複数連続する場合のみ）
    const kanjiSubWords = [];
    const kanjiMatches = cleanWord.match(/[\u4e00-\u9fff]{2,}/g) || [];
    kanjiMatches.forEach(km => {
      if (km !== cleanWord && !kanjiSubWords.includes(km)) {
        kanjiSubWords.push(km);
      }
    });

    // 漢字1文字リスト
    const singleKanjiList = Array.from(new Set(cleanWord.match(/[\u4e00-\u9fff]/g) || []));

    // --- 2. カリキュラム単語 ＋ マイリスト単語の検索 ---
    let matchedCurriculumCards = [];
    const lookupPool = [...vocabList];
    const poolIds = new Set(vocabList.map(c => c.id));
    getMylistCards().forEach(mc => {
      if (mc && !poolIds.has(mc.id)) {
        lookupPool.push(mc);
        poolIds.add(mc.id);
      }
    });

    lookupPool.forEach(c => {
      let score = 0;
      let matchType = '';
      const w = c.word || '';
      const r = c.reading || '';

      if (w === cleanWord) {
        score = 10000;
        matchType = '完全一致';
      } else if (r && r === cleanWord) {
        score = 9500;
        matchType = '読み完全一致';
      } else if (lemmaMap.has(w)) {
        score = 9000;
        matchType = lemmaMap.get(w);
      } else if (r && lemmaMap.has(r)) {
        score = 8500;
        matchType = lemmaMap.get(r);
      } else if (w.startsWith(cleanWord)) {
        score = 5000 - w.length * 10;
        matchType = '前方一致';
      } else if (w.includes(cleanWord)) {
        score = 3000 - w.length * 10;
        matchType = '部分一致';
      }

      if (score > 0) {
        matchedCurriculumCards.push({ card: c, score, matchType, targetWord: w });
      }
    });
    matchedCurriculumCards.sort((a, b) => b.score - a.score);

    // --- 3. DICT_DATA (日本語大辞書 68,000語) からの検索 ---
    let dictScoredMatches = [];
    const seenDictKeys = new Set();
    const lvlScoreMap = { 'N5': 80, 'N4': 60, 'N3': 40, 'N2': 20, 'N1': 10 };

    if (window.DICT_DATA && Array.isArray(window.DICT_DATA)) {
      for (const rawD of window.DICT_DATA) {
        const w = rawD.w || '';
        const r = rawD.r || '';
        const key = `${w}_${r}`;
        if (seenDictKeys.has(key)) continue;

        let score = 0;
        let matchType = '';

        if (w === cleanWord) {
          score = 10000;
          matchType = '完全一致';
        } else if (r && r === cleanWord) {
          score = 9500;
          matchType = '読み完全一致';
        } else if (lemmaMap.has(w)) {
          score = 9000;
          matchType = lemmaMap.get(w);
        } else if (r && lemmaMap.has(r)) {
          score = 8500;
          matchType = lemmaMap.get(r);
        } else if (w.startsWith(cleanWord) && cleanWord.length >= 2) {
          score = 5000 - w.length * 10;
          matchType = '前方一致';
        } else if (w.includes(cleanWord) && cleanWord.length >= 2) {
          score = 3000 - w.length * 10;
          matchType = '部分一致';
        }

        if (score > 0) {
          score += (lvlScoreMap[rawD.l] || 0);
          if (hintReading && r === hintReading) score += 500;
          seenDictKeys.add(key);
          dictScoredMatches.push({ item: enrichDictEntry(rawD), score, matchType, targetWord: w });
        }
      }
      dictScoredMatches.sort((a, b) => b.score - a.score);
    }

    // --- 4. 最高スコアが不十分（未検出）の場合のみ漢字複合語・漢字1文字でフォールバック ---
    const highestCurriculumScore = matchedCurriculumCards[0]?.score || 0;
    const highestDictScore = dictScoredMatches[0]?.score || 0;
    const maxScore = Math.max(highestCurriculumScore, highestDictScore);

    if (maxScore < 7000 && (kanjiSubWords.length > 0 || singleKanjiList.length > 0)) {
      if (window.DICT_DATA && Array.isArray(window.DICT_DATA)) {
        for (const rawD of window.DICT_DATA) {
          const w = rawD.w || '';
          const r = rawD.r || '';
          const key = `${w}_${r}`;
          if (seenDictKeys.has(key)) continue;

          let fbScore = 0;
          let fbType = '';

          for (const ksw of kanjiSubWords) {
            if (w === ksw) { fbScore = Math.max(fbScore, 2000 - w.length * 5); fbType = '関連語'; break; }
            else if (w.startsWith(ksw)) { fbScore = Math.max(fbScore, 1500 - w.length * 5); fbType = '関連語'; break; }
          }
          if (fbScore === 0) {
            for (const sk of singleKanjiList) {
              if (w.startsWith(sk)) { fbScore = Math.max(fbScore, 500 - w.length * 5); fbType = '関連漢字'; break; }
            }
          }

          if (fbScore > 0) {
            fbScore += (lvlScoreMap[rawD.l] || 0);
            seenDictKeys.add(key);
            dictScoredMatches.push({ item: enrichDictEntry(rawD), score: fbScore, matchType: fbType, targetWord: w });
          }
        }
        dictScoredMatches.sort((a, b) => b.score - a.score);
      }
    }

    // --- 5. 訳文取得用ヘルパー（全11言語パック＋先生モード/非英語生徒は選択言語＋英語両表示） ---
    function formatDictMeaning(d) {
      const enriched = enrichDictEntry(d);
      const mList = (enriched.m || []).map(cleanDefinitionText).filter(Boolean).join(', ');
      const zhList = (enriched.zh || []).map(cleanDefinitionText).filter(Boolean).join(', ');
      const zhCnList = (enriched.zh_CN || enriched.zh || []).map(cleanDefinitionText).filter(Boolean).join(', ');
      const koList = (enriched.ko || []).map(cleanDefinitionText).filter(Boolean).join(', ');
      const frList = (enriched.fr || []).map(cleanDefinitionText).filter(Boolean).join(', ');

      // 11言語パック (database/dict_langs/{lang}.json) から優先取得
      let sdNative = '';
      if (currentLang && currentLang !== 'en' && currentLang !== 'ja' && window.SmartDictionary) {
        try {
          if (typeof window.SmartDictionary.getTranslationSync === 'function') {
            sdNative = window.SmartDictionary.getTranslationSync(d.w || enriched.w, null, currentLang) || '';
          } else if (typeof window.SmartDictionary.getLangMeaningSync === 'function') {
            sdNative = window.SmartDictionary.getLangMeaningSync(d.w || enriched.w, currentLang) || '';
          }
        } catch (e) {}
      }

      let nativeText = sdNative;
      if (!nativeText) {
        if (currentLang === 'zh_TW' || currentLang === 'zh_HK') nativeText = zhList;
        else if (currentLang === 'zh_CN') nativeText = zhCnList || zhList;
        else if (currentLang === 'fr') nativeText = frList;
        else if (currentLang === 'ko') nativeText = koList;
      }

      let res = mList || '—';
      if (currentLang && currentLang !== 'en' && currentLang !== 'ja') {
        if (nativeText && mList && nativeText !== mList) {
          res = `${nativeText} (${mList})`;
        } else {
          res = nativeText || mList || '—';
        }
      }

      if (d.note) {
        res += ` （※ ${d.note}）`;
      }
      return res;
    }

    // --- 6. トップ表示する単語カードの決定 ---
    let topWord = cleanWord;
    let topReading = hintReading || '';
    let topCategory = '辞書';
    let topMeaningText = '';
    let topCardForSave = null;
    let topMatchRule = '';
    let isNeedOnlineFetch = false;

    const bestCurriculum = matchedCurriculumCards[0];
    const bestDict = dictScoredMatches[0];

    if (bestCurriculum && bestCurriculum.score >= 8000) {
      const c = bestCurriculum.card;
      const isStarred = mylistSet.has(c.id) || mylistSet.has(c.word);
      topWord = c.word;
      topReading = c.reading || hintReading || '';
      let cat = c.category || '一般';
      if (cat === '授業で習った言葉' && !isStarred) cat = '辞書';
      topCategory = cat;
      topMeaningText = getBilingualMeaning(c.meaning, currentLang);
      topCardForSave = c;
      topMatchRule = bestCurriculum.matchType;
    } else if (bestDict && bestDict.score >= 8000) {
      const d = bestDict.item;
      topWord = d.w;
      topReading = d.r || hintReading || '';
      topCategory = d.category || (d.l ? `JLPT ${d.l}` : '辞書');
      topMeaningText = formatDictMeaning(d);
      topCardForSave = {
        id: `dict_${d.w}_${d.r || ''}`,
        word: d.w,
        reading: topReading,
        category: topCategory,
        meaning: {
          en: (d.m || []).map(cleanDefinitionText).join(', ') || '—',
          zh_TW: (d.zh || d.m || []).map(cleanDefinitionText).join(', ') || '—',
          zh_CN: (d.zh_CN || d.zh || d.m || []).map(cleanDefinitionText).join(', ') || '—',
          ko: (d.ko || d.m || []).map(cleanDefinitionText).join(', ') || '—',
          fr: (d.fr || d.m || []).map(cleanDefinitionText).join(', ') || '—'
        }
      };
      topMatchRule = bestDict.matchType;
    } else if (bestCurriculum) {
      const c = bestCurriculum.card;
      topWord = c.word;
      topReading = c.reading || hintReading || '';
      topCategory = c.category || '辞書';
      topMeaningText = getBilingualMeaning(c.meaning, currentLang);
      topCardForSave = c;
      topMatchRule = bestCurriculum.matchType || '関連語';
    } else if (bestDict) {
      const d = bestDict.item;
      topWord = d.w;
      topReading = d.r || hintReading || '';
      topCategory = d.category || (d.l ? `JLPT ${d.l}` : '辞書');
      topMeaningText = formatDictMeaning(d);
      topCardForSave = {
        id: `dict_${d.w}_${d.r || ''}`,
        word: d.w,
        reading: topReading,
        category: topCategory,
        meaning: {
          en: (d.m || []).map(cleanDefinitionText).join(', ') || '—',
          zh_TW: (d.zh || d.m || []).map(cleanDefinitionText).join(', ') || '—',
          zh_CN: (d.zh_CN || d.zh || d.m || []).map(cleanDefinitionText).join(', ') || '—',
          ko: (d.ko || d.m || []).map(cleanDefinitionText).join(', ') || '—',
          fr: (d.fr || d.m || []).map(cleanDefinitionText).join(', ') || '—'
        }
      };
      topMatchRule = bestDict.matchType || '関連語';
    } else {
      // 辞書・カリキュラム未登録の単語 -> オンライン辞書APIで自動取得
      topWord = cleanWord;
      topReading = hintReading || cleanWord;
      topCategory = '辞書 (Web連携)';
      topMeaningText = 'オンライン辞書・翻訳から検索中...';
      isNeedOnlineFetch = true;
      topCardForSave = {
        id: `custom_dict_${cleanWord}_${Date.now()}`,
        word: cleanWord,
        reading: topReading,
        category: '例文から保存',
        meaning: {
          en: cleanWord,
          zh_TW: cleanWord,
          zh_CN: cleanWord,
          ko: cleanWord,
          fr: cleanWord
        }
      };
    }

    const isAlreadySaved = mylistSet.has(topCardForSave.id) || mylistSet.has(topWord) || (topReading && mylistSet.has(topReading));

    // --- 7. 関連単語リスト（無関係な音片を排除し、真の派生語・関連語のみ選出） ---
    const relatedList = [];
    const usedWordKeys = new Set([topWord]);

    // 形態素・活用形の相方（例: 「はかどる」に対して「捗る」など）を優先追加
    lemmaWords.forEach(lm => {
      if (!usedWordKeys.has(lm) && window.DICT_DATA) {
        const sibling = window.DICT_DATA.find(d => d.w === lm || (d.r && d.r === lm));
        if (sibling && !usedWordKeys.has(sibling.w)) {
          usedWordKeys.add(sibling.w);
          const enr = enrichDictEntry(sibling);
          relatedList.push({
            word: enr.w,
            reading: enr.r || '',
            category: enr.l ? `JLPT ${enr.l}` : '辞書',
            badgeClass: enr.l ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-700',
            meaning: formatDictMeaning(enr),
            cardObj: {
              id: `dict_${enr.w}_${enr.r || ''}`,
              word: enr.w,
              reading: enr.r || '',
              category: enr.l ? `JLPT ${enr.l}` : '辞書',
              meaning: {
                en: (enr.m || []).map(cleanDefinitionText).join(', ') || '—',
                zh_TW: (enr.zh || enr.m || []).map(cleanDefinitionText).join(', ') || '—',
                zh_CN: (enr.zh || enr.m || []).map(cleanDefinitionText).join(', ') || '—',
                ko: (enr.m || []).map(cleanDefinitionText).join(', ') || '—',
                fr: (enr.fr || enr.m || []).map(cleanDefinitionText).join(', ') || '—'
              }
            }
          });
        }
      }
    });

    // カリキュラム単語のヒットを追加
    matchedCurriculumCards.forEach(mc => {
      if (!usedWordKeys.has(mc.card.word) && mc.score >= 3000 && relatedList.length < 8) {
        usedWordKeys.add(mc.card.word);
        const isStarred = mylistSet.has(mc.card.id) || mylistSet.has(mc.card.word);
        let cat = mc.card.category || '一般';
        if (cat === '授業で習った言葉' && !isStarred) cat = '辞書';
        relatedList.push({
          word: mc.card.word,
          reading: mc.card.reading || '',
          category: cat,
          badgeClass: (cat === '授業で習った言葉') ? 'bg-lightBlueBg text-deepNavy' : 'bg-rose-100 text-rose-800',
          meaning: getBilingualMeaning(mc.card.meaning, currentLang),
          cardObj: mc.card
        });
      }
    });

    // 辞書の高スコア語彙を追加（スコア3000以上＝接頭一致・重要語のみに厳選）
    dictScoredMatches.forEach(dm => {
      if (!usedWordKeys.has(dm.item.w) && dm.score >= 3000 && relatedList.length < 10) {
        usedWordKeys.add(dm.item.w);
        const d = dm.item;
        const meaning = formatDictMeaning(d);
        relatedList.push({
          word: d.w,
          reading: d.r || '',
          category: d.category || (d.l ? `JLPT ${d.l}` : '辞書'),
          badgeClass: d.category ? 'bg-pink-100 text-pink-800 border border-pink-200' : (d.l ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-700'),
          meaning: meaning,
          cardObj: {
            id: `dict_${d.w}_${d.r || ''}`,
            word: d.w,
            reading: d.r || '',
            category: d.category || (d.l ? `JLPT ${d.l}` : '辞書'),
            meaning: {
              en: (d.m || []).map(cleanDefinitionText).join(', ') || '—',
              zh_TW: (d.zh || d.m || []).map(cleanDefinitionText).join(', ') || '—',
              zh_CN: (d.zh_CN || d.zh || d.m || []).map(cleanDefinitionText).join(', ') || '—',
              ko: (d.ko || d.m || []).map(cleanDefinitionText).join(', ') || '—',
              fr: (d.fr || d.m || []).map(cleanDefinitionText).join(', ') || '—'
            }
          }
        });
      }
    });

    // --- 8. モーダルHTML生成 ---
    let headerNoticeHtml = '';
    if (topWord !== cleanWord) {
      if (topMatchRule && (topMatchRule.includes('辞書形') || topMatchRule.includes('動詞') || topMatchRule.includes('原形'))) {
        headerNoticeHtml = `
          <div class="px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs flex items-center justify-between shadow-2xs">
            <span>活用形 <strong>「${escapeHtml(cleanWord)}」</strong> の辞書形（原形）: <strong class="text-blue-900 font-bold font-jp">「${escapeHtml(topWord)}」</strong></span>
            <span class="text-[10px] font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full shrink-0 ml-2">${escapeHtml(topMatchRule)}</span>
          </div>
        `;
      } else if (topMatchRule === '助詞除去') {
        headerNoticeHtml = `
          <div class="px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs flex items-center justify-between shadow-2xs">
            <span>助詞を除去: <strong>「${escapeHtml(cleanWord)}」</strong> → <strong class="text-blue-900 font-bold font-jp">「${escapeHtml(topWord)}」</strong></span>
            <span class="text-[10px] font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full shrink-0 ml-2">助詞除去</span>
          </div>
        `;
      } else {
        headerNoticeHtml = `
          <div class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between shadow-2xs">
            <span>選択: <strong>「${escapeHtml(cleanWord)}」</strong> に関連する単語: <strong class="text-amber-900 font-bold font-jp">「${escapeHtml(topWord)}」</strong></span>
            <span class="text-[10px] font-bold bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-md shrink-0 ml-2">関連検索</span>
          </div>
        `;
      }
    }

    let modalHtml = `
      ${headerNoticeHtml}

      <!-- メインヒット単語カード -->
      <div class="p-4 sm:p-5 rounded-2xl bg-sky-50/80 border border-sky-200 space-y-3 shadow-2xs">
        <div class="flex items-baseline justify-between flex-wrap gap-2">
          <div>
            <span class="text-[10px] sm:text-xs font-extrabold bg-sky-600 text-white px-2.5 py-0.5 rounded-full mr-1.5">${topCategory}</span>
            <span class="text-2xl sm:text-3xl font-black text-slate-900 font-jp">${escapeHtml(topWord)}</span>
            ${topReading && topReading !== topWord ? `<span class="text-sm sm:text-base font-bold text-coralPink ml-1.5 font-jp">【${escapeHtml(topReading)}】</span>` : ''}
          </div>
          <div class="flex items-center space-x-1.5">
            <button id="btnModalSpeakWord" class="p-2 sm:px-3 sm:py-2 rounded-xl bg-white border border-sky-200 text-sky-700 hover:bg-sky-100 transition shadow-2xs font-bold text-xs sm:text-sm flex items-center space-x-1" title="発音を聞く">
              <span>🔊</span>
              <span>発音</span>
            </button>
            <button id="btnModalSaveWord" class="px-3 py-2 rounded-xl font-bold text-xs sm:text-sm transition shadow-2xs flex items-center space-x-1 text-white ${isAlreadySaved ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-emerald-600 hover:bg-emerald-500'}" title="マイリストに保存">
              <span>${isAlreadySaved ? '✅' : '🔖'}</span>
              <span>${isAlreadySaved ? 'マイリスト保存中' : 'マイリストに追加'}</span>
            </button>
          </div>
        </div>

        <div class="pt-2 border-t border-sky-200/60 text-sm sm:text-base text-slate-700 leading-relaxed">
          <strong class="text-slate-900 block mb-0.5 text-xs sm:text-sm font-bold">意味・訳:</strong>
          <p id="dictModalMeaningText" class="font-bold text-slate-900 text-sm sm:text-base">${escapeHtml(topMeaningText)}</p>
        </div>

        ${isNeedOnlineFetch ? `
          <div id="dictOnlineStatusBox" class="mt-2 p-2.5 rounded-xl bg-sky-100/70 border border-sky-200 text-sky-800 text-xs flex items-center justify-between">
            <span id="dictOnlineStatusText" class="flex items-center space-x-1.5">
              <span class="inline-block animate-spin">⏳</span>
              <span>オンライン辞書・Web翻訳から解説を取得中...</span>
            </span>
            <span class="text-[10px] font-bold bg-sky-200 text-sky-800 px-2 py-0.5 rounded-md shrink-0">Web自動連携</span>
          </div>
        ` : ''}

        <!-- 外部辞書クイック検索リンク -->
        <div class="pt-1 flex items-center flex-wrap gap-2 text-xs">
          <a href="https://www.google.com/search?q=${encodeURIComponent(topWord + ' 意味')}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-sky-700 hover:border-sky-300 font-bold transition flex items-center space-x-1 shadow-2xs">
            <span>🔍 Googleで調べる</span>
          </a>
          <a href="https://kotobank.jp/word/${encodeURIComponent(topWord)}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-sky-700 hover:border-sky-300 font-bold transition flex items-center space-x-1 shadow-2xs">
            <span>📖 コトバンク</span>
          </a>
          <a href="https://ja.wiktionary.org/wiki/${encodeURIComponent(topWord)}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-sky-700 hover:border-sky-300 font-bold transition flex items-center space-x-1 shadow-2xs">
            <span>📚 ウィクショナリー</span>
          </a>
        </div>
      </div>
    `;

    // 関連単語リストのレンダリング
    if (relatedList.length > 0) {
      modalHtml += `
        <div class="space-y-2 pt-1">
          <h4 class="text-xs sm:text-sm font-bold text-slate-700 flex items-center justify-between">
            <span class="flex items-center space-x-1">
              <span>📚</span>
              <span>「${escapeHtml(cleanWord)}」に関連する単語 (${relatedList.length}件)</span>
            </span>
            <span class="text-[10px] sm:text-xs text-slate-400 font-normal">タップで詳細表示</span>
          </h4>
          <div class="space-y-2 max-h-[42vh] overflow-y-auto pr-1">
            ${relatedList.map((rel, idx) => {
              const isRelSaved = mylistSet.has(rel.cardObj.id) || mylistSet.has(rel.word);
              return `
                <div class="rel-word-item p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs sm:text-sm hover:bg-blue-50/50 hover:border-sky-300 transition cursor-pointer shadow-2xs" data-idx="${idx}">
                  <div class="flex items-baseline space-x-2 truncate pr-2">
                    <span class="font-bold text-slate-900 text-sm sm:text-base font-jp">${escapeHtml(rel.word)}</span>
                    ${rel.reading ? `<span class="text-xs sm:text-sm text-coralPink font-bold font-jp">（${escapeHtml(rel.reading)}）</span>` : ''}
                    <span class="text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded font-bold ${rel.badgeClass} shrink-0">${rel.category}</span>
                    <span class="text-xs sm:text-sm text-slate-600 ml-1 truncate font-medium">${escapeHtml(rel.meaning)}</span>
                  </div>
                  <div class="flex items-center space-x-1 shrink-0">
                    <button class="btn-sub-speak-word p-1.5 text-slate-400 hover:text-sky-600 rounded transition" title="発音を聞く" data-word="${escapeHtml(rel.word)}">
                      <span>🔊</span>
                    </button>
                    <button class="btn-sub-save-word px-2.5 py-1 rounded-lg border font-bold text-xs transition ${isRelSaved ? 'bg-emerald-100 border-emerald-400 text-emerald-800' : 'bg-white border-emerald-300 text-emerald-700 hover:bg-emerald-50'}"
                      data-idx="${idx}">
                      ${isRelSaved ? '✓ 保存中' : '🔖 保存'}
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    content.innerHTML = modalHtml;

    // --- 9. 未登録単語のオンライン非同期辞書取得 ---
    if (isNeedOnlineFetch) {
      fetchOnlineDictionaryDefinition(cleanWord).then(onlineData => {
        const meaningEl = content.querySelector('#dictModalMeaningText');
        const statusBox = content.querySelector('#dictOnlineStatusBox');
        const statusText = content.querySelector('#dictOnlineStatusText');

        if (onlineData) {
          let displayText = '';
          if (currentLang === 'zh_TW' || currentLang === 'zh_HK') displayText = onlineData.zh_TW;
          else if (currentLang === 'zh_CN') displayText = onlineData.zh_CN;
          else if (currentLang === 'fr') displayText = onlineData.fr;
          else if (currentLang === 'ko') displayText = onlineData.ko;
          else displayText = onlineData.en;

          if (onlineData.ja) {
            displayText = `${displayText} (${onlineData.ja})`;
          }

          if (meaningEl) meaningEl.textContent = displayText || '日本語表現・単語';
          topCardForSave.meaning = {
            en: onlineData.en || cleanWord,
            zh_TW: onlineData.zh_TW || cleanWord,
            zh_CN: onlineData.zh_CN || cleanWord,
            ko: onlineData.ko || cleanWord,
            fr: onlineData.fr || cleanWord
          };

          if (statusBox) {
            statusBox.className = 'mt-2 p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between';
            if (statusText) statusText.innerHTML = '<span>✅ オンライン辞書から解説を取得しました</span>';
          }
        } else {
          if (statusBox) {
            statusBox.className = 'mt-2 p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between';
            if (statusText) statusText.innerHTML = '<span>辞書に見つかりませんでした。下のGoogleまたはコトバンクで検索できます。</span>';
          }
        }
      });
    }

    // --- 10. イベントリスナーの接続 ---
    const btnSpeak = content.querySelector('#btnModalSpeakWord');
    if (btnSpeak) {
      btnSpeak.addEventListener('click', () => {
        toggleJapaneseSpeech(topWord);
      });
    }

    const btnSave = content.querySelector('#btnModalSaveWord');
    if (btnSave) {
      btnSave.addEventListener('click', () => {
        promptFolderSelectAndAdd(topCardForSave, () => {
          updateMylistBadge();
          renderCurrentCard();
          openDictLookupModal(queryWord, hintReading); // モーダル内のボタン表示を更新
        });
      });
    }

    // 関連単語クリックでその単語の詳細をモーダルで開く
    content.querySelectorAll('.rel-word-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        const idx = parseInt(item.getAttribute('data-idx'), 10);
        const targetRel = relatedList[idx];
        if (targetRel) {
          openDictLookupModal(targetRel.word, targetRel.reading);
        }
      });
    });

    // 関連単語の発音ボタン
    content.querySelectorAll('.btn-sub-speak-word').forEach(spkBtn => {
      spkBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sw = spkBtn.getAttribute('data-word');
        if (sw) toggleJapaneseSpeech(sw);
      });
    });

    // 関連単語の保存ボタン
    content.querySelectorAll('.btn-sub-save-word').forEach(subBtn => {
      subBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(subBtn.getAttribute('data-idx'), 10);
        const targetRel = relatedList[idx];
        if (!targetRel) return;

        promptFolderSelectAndAdd(targetRel.cardObj, () => {
          updateMylistBadge();
          renderCurrentCard();
          openDictLookupModal(queryWord, hintReading);
        });
      });
    });

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeDictPopupModal() {
    const modal = document.getElementById('dictPopupModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  // --- スワイプ操作ガイド ポップアップ (スマホ版案内) ---
  function openSwipeGuideModal() {
    const modal = document.getElementById('swipeGuideModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }
  }

  function closeSwipeGuideModal() {
    const modal = document.getElementById('swipeGuideModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
    sessionStorage.setItem('haku_swipe_guide_shown', 'true');
  }

  function checkAndShowSwipeGuide(force = false) {
    if (!isTabletOrDesktop()) {
      const alreadyShown = sessionStorage.getItem('haku_swipe_guide_shown');
      if (!alreadyShown || force) {
        openSwipeGuideModal();
      }
    }
  }

  window.openSwipeGuideModal = openSwipeGuideModal;
  window.closeSwipeGuideModal = closeSwipeGuideModal;
  window.checkAndShowSwipeGuide = checkAndShowSwipeGuide;

  // ==========================================
  // --- 使い方ガイド (Help Guide) スライド式コントローラー ---
  // ==========================================
  let currentHelpGuideSlideIndex = 0;

  const HELP_GUIDE_SLIDES = [
    {
      id: 'search',
      badge: { ja: 'ステップ 1 / 検索', en: 'Step 1 / Search' },
      title: { ja: '🔍 検索窓で探してマイリストへ追加', en: 'Search & Add to My List' },
      subtitle: {
        ja: '上部の検索バーに日本語（漢字・ひらがな・ローマ字）や母国語を入力するだけで、瞬時に目的の単語が見つかります。',
        en: 'Type Japanese (kanji, hiragana, romaji) or your native language in the top search bar to find words instantly.'
      },
      diagramHtml: `
        <div class="rounded-2xl bg-gradient-to-br from-slate-50 to-sky-50 border border-sky-100 p-3 shadow-inner space-y-2.5">
          <!-- 検索バーのイラスト風UI -->
          <div class="flex items-center space-x-2 bg-deepNavy text-white px-3 py-2 rounded-full shadow-sm">
            <span class="text-xs">🔍</span>
            <span class="text-[11px] font-mono text-white/90 bg-white/20 px-2 py-0.5 rounded-full font-bold">ねこ / cat / 猫</span>
            <span class="text-[10px] text-white/60 ml-auto">母国語・日本語OK</span>
          </div>
          <!-- 検索結果のカード例 -->
          <div class="bg-white rounded-xl p-2.5 border border-slate-200 shadow-2xs flex items-center justify-between">
            <div>
              <div class="flex items-baseline space-x-1.5">
                <span class="text-sm font-black text-slate-800">猫</span>
                <span class="text-[11px] font-bold text-deepNavy">（ねこ）</span>
              </div>
              <p class="text-[10px] text-slate-500 font-medium">cat / 猫咪 / 고양이</p>
            </div>
            <!-- アクションボタン -->
            <div class="flex items-center space-x-1">
              <span class="text-[10px] font-bold px-2 py-1 rounded-lg bg-amber-50 border border-amber-300 text-amber-700 flex items-center space-x-0.5 shadow-2xs">
                <span>⭐</span>
                <span>マイリスト追加</span>
              </span>
            </div>
          </div>
        </div>
      `,
      tips: {
        ja: '💡 漢字一文字や「〜の時」のような語句でも、関連する単語を自動的に探してくれます！',
        en: '💡 Search works with single kanji, phrases, or grammar patterns too!'
      }
    },
    {
      id: 'swipe_marking',
      badge: { ja: 'ステップ 2 / 移動と仕分け', en: 'Step 2 / Navigate & Sort' },
      title: { ja: 'スワイプで移動・下ボタンで仕分け', en: 'Swipe to Move · Tap Buttons to Sort' },
      subtitle: {
        ja: 'スマホでは左へスワイプで次へ・右へスワイプで戻り、下の「あとで復習」「覚えた」ボタンで仕分けできます。',
        en: 'Swipe left for Next, swipe right for Back, and use the buttons below to mark "Review later" or "Learned".'
      },
      diagramHtml: `
        <div class="rounded-2xl bg-slate-50 border border-slate-200 p-3 shadow-inner space-y-3">
          <div class="relative bg-white rounded-2xl border-2 border-dashed border-slate-300 p-3 text-center shadow-xs overflow-hidden">
            <div class="text-[11px] font-extrabold text-slate-400 mb-1.5">Swipe Navigation</div>
            <div class="flex items-center justify-between px-2">
              <div class="flex flex-col items-center">
                <span class="text-[10px] font-black px-2.5 py-1 rounded-full bg-slate-100 text-deepNavy border border-slate-300">← Left: Next</span>
              </div>
              <div class="w-20 py-2 rounded-xl bg-deepNavy text-white text-[11px] font-bold shadow-md">
                Card
              </div>
              <div class="flex flex-col items-center">
                <span class="text-[10px] font-black px-2.5 py-1 rounded-full bg-slate-100 text-deepNavy border border-slate-300">Right: Back →</span>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2 text-xs text-center">
            <span class="px-3 py-1.5 rounded-full bg-[#FFFDF2] border border-[#E7DDA8] text-[#7C6A2A] font-extrabold">あとで復習</span>
            <span class="px-3 py-1.5 rounded-full bg-[#EDF7F9] border border-[#8ECDD9] text-[#0F6B7D] font-extrabold">覚えた</span>
          </div>
        </div>
      `,
      tips: {
        ja: '💡 PC・タブレットではカード左右の矢印（‹ / ›）やキーボードの ← / → キーでも快適に移動できます。',
        en: '💡 On PC/Tablet, use the side arrows (‹ / ›) or keyboard ← / → keys to navigate.'
      }
    },
    {
      id: 'dict_card',
      badge: { ja: 'ステップ 3 / 辞書機能', en: 'Step 3 / Dictionary' },
      title: { ja: '📖 充実の辞書で言葉を深く理解', en: 'Rich Built-in Dictionary' },
      subtitle: {
        ja: '検索結果や単語カードをタップすると「辞書カード」が開きます。正確なふりがな・音声・母国語訳・実践的な会話例文・関連語までまとめて学べます！',
        en: 'Tap any search result or card to open the Dictionary Card. Check accurate furigana, audio playback, native translations, real dialogues, and related words!'
      },
      diagramHtml: (isJa) => `
        <div class="rounded-2xl bg-gradient-to-br from-sky-50/70 via-indigo-50/50 to-purple-50/70 border border-sky-200 p-2.5 sm:p-3 shadow-inner space-y-2">
          <!-- 辞書カードのモックアップ -->
          <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-2.5 sm:p-3 space-y-2">
            <!-- 単語ヘッダー -->
            <div class="flex items-center justify-between pb-1.5 border-b border-slate-100">
              <div>
                <ruby class="text-base sm:text-lg font-black text-slate-900 font-jp">図書館<rt class="text-coralPink font-bold text-[10px]">としょかん</rt></ruby>
                <span class="text-[9px] font-black px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 ml-1.5">N5</span>
              </div>
              <!-- 発音ボタン -->
              <span class="px-2 py-0.5 rounded-full bg-deepNavy text-white text-[10px] font-bold flex items-center space-x-0.5 shadow-2xs">
                <span>🔊</span>
                <span>${isJa ? '発音' : 'Audio'}</span>
              </span>
            </div>

            <!-- 意味（多言語対応） -->
            <div class="space-y-0.5">
              <span class="text-[9px] font-black uppercase tracking-wider text-slate-400 block">${isJa ? '意味・母国語訳' : 'Meaning / Native'}</span>
              <p class="text-xs font-bold text-slate-800">
                library / 圖書館 / 图书馆 / 도서관 / bibliothèque
              </p>
            </div>

            <!-- 会話例文 -->
            <div class="bg-slate-50 rounded-xl p-2 border border-slate-200/80 space-y-0.5">
              <span class="text-[9px] font-bold text-slate-400 block">${isJa ? '会話例文と対訳' : 'Real Dialogue & Translation'}</span>
              <p class="text-[11px] font-bold text-slate-800 leading-tight font-jp">
                A: 明日、図書館へ行きませんか？<br/>
                B: いいですね、一緒に行きましょう！
              </p>
              <p class="text-[9px] text-slate-500 font-medium leading-tight">
                A: Shall we go to the library tomorrow? B: Sounds great, let's go together!
              </p>
            </div>

            <!-- 関連語 ＆ マイリスト追加ボタン -->
            <div class="flex items-center justify-between pt-0.5">
              <div class="text-[10px] text-slate-600 flex items-center space-x-1">
                <span class="font-bold text-slate-400">${isJa ? '関連:' : 'Related:'}</span>
                <span class="bg-slate-100 px-1.5 py-0.2 rounded text-[9px] font-medium text-slate-700">本（ほん）</span>
                <span class="bg-slate-100 px-1.5 py-0.2 rounded text-[9px] font-medium text-slate-700">読書</span>
              </div>
              <span class="px-2.5 py-1 rounded-full bg-amber-500 text-white font-extrabold text-[10px] shadow-2xs flex items-center space-x-0.5">
                <span>⭐</span>
                <span>${isJa ? 'マイリストに保存' : 'Save to List'}</span>
              </span>
            </div>
          </div>
        </div>
      `,
      tips: {
        ja: '💡 動詞の活用形（「行った」「食べた」「待って」）でも自動で元の辞書形（行く・食べる・待つ）を判定して表示してくれます！',
        en: '💡 Automatically recognizes conjugated verbs (e.g. 行った, 食べた) and finds their base dictionary forms!'
      }
    },
    {
      id: 'dict_lookup',
      badge: { ja: 'ステップ 4 / 例文検索', en: 'Step 4 / Sentence Lookup' },
      title: { ja: '🔍 例文の言葉をなぞって辞書へ', en: 'Lookup & Save from Sentences' },
      subtitle: {
        ja: '例文の中で知らない単語や漢字があったら、指やマウスで選択（なぞる）だけですぐにツールバーが出現！辞書で調べたりマイリストへ即保存できます。',
        en: 'Highlight any unknown word or kanji in the example sentence to lookup and save instantly!'
      },
      diagramHtml: (isJa) => `
        <div class="rounded-2xl bg-gradient-to-br from-sky-50 to-indigo-50 border border-sky-200 p-2.5 sm:p-3 shadow-inner space-y-2.5">
          <!-- 選択ツールバーのイラスト風再現 -->
          <div class="bg-white rounded-xl p-2.5 border border-slate-200 shadow-2xs">
            <p class="text-xs text-slate-700 leading-relaxed font-jp">
              明日、友達と<span class="bg-sky-200 text-sky-900 font-bold px-1 rounded shadow-xs">図書館</span>へ行きます。
            </p>
          </div>
          <!-- ツールバーの吹き出し -->
          <div class="flex items-center justify-center space-x-1.5 bg-slate-900 text-white px-3 py-1.5 rounded-xl shadow-lg border border-slate-700 text-xs">
            <span class="font-extrabold text-sky-400 text-[11px] font-jp">図書館</span>
            <span class="px-2 py-0.5 rounded-lg bg-sky-600 font-bold text-[10px] flex items-center space-x-0.5 shadow-2xs">
              <span>🔍</span>
              <span>${isJa ? '辞書で調べる' : 'Lookup'}</span>
            </span>
            <span class="px-2 py-0.5 rounded-lg bg-emerald-600 font-bold text-[10px] flex items-center space-x-0.5 shadow-2xs">
              <span>🔖</span>
              <span>${isJa ? '保存' : 'Save'}</span>
            </span>
          </div>
        </div>
      `,
      tips: {
        ja: '💡 なぞった単語から辞書を開いて詳しい例文を確認でき、例文中の単語も次々と調べられます！',
        en: '💡 Lookup words from any sentence and add them to your My List in one tap!'
      }
    },
    {
      id: 'custom_folders',
      badge: { ja: 'ステップ 5 / 整理', en: 'Step 5 / Folders' },
      title: { ja: '📁 フォルダを自由に作成して整理', en: 'Create Custom Folders' },
      subtitle: {
        ja: '「旅行用」「苦手な漢字」「第5課復習」など、自分で好きなフォルダを作って単語を自由にまとめられます。',
        en: 'Organize words into your own custom folders like "Travel", "Tricky Kanji", or "Lesson 5".'
      },
      diagramHtml: `
        <div class="rounded-2xl bg-gradient-to-br from-amber-50/60 to-orange-50/60 border border-amber-200 p-3 shadow-inner space-y-2">
          <!-- フォルダ作成ヘッダー -->
          <div class="flex items-center justify-between bg-white px-3 py-1.5 rounded-xl border border-amber-200 shadow-2xs">
            <span class="text-xs font-bold text-amber-900 flex items-center space-x-1">
              <span>📁</span>
              <span>マイリストのフォルダ</span>
            </span>
            <span class="text-[10px] font-black px-2 py-0.5 rounded-full bg-deepNavy text-white shadow-2xs">
              ＋ フォルダ作成
            </span>
          </div>
          <!-- フォルダタグ一覧例 -->
          <div class="grid grid-cols-3 gap-1.5 pt-1">
            <div class="bg-white p-2 rounded-xl border border-slate-200 text-center shadow-2xs">
              <span class="text-[10px] font-bold text-slate-700">日常会話</span>
            </div>
            <div class="bg-white p-2 rounded-xl border border-slate-200 text-center shadow-2xs">
              <span class="text-[10px] font-bold text-slate-700">旅行・買い物</span>
            </div>
            <div class="bg-white p-2 rounded-xl border border-slate-200 text-center shadow-2xs">
              <span class="text-[10px] font-bold text-slate-700">苦手な動詞</span>
            </div>
          </div>
        </div>
      `,
      tips: {
        ja: '💡 単語の保存時に保存先フォルダを選べるほか、フォルダごとの集中テストもできます！',
        en: '💡 Choose which folder to save each word to, and take quizzes by folder!'
      }
    },
    {
      id: 'auto_audio',
      badge: { ja: 'ステップ 6 / 音声機能', en: 'Step 6 / Audio & Voice' },
      title: { ja: '🔊 音声自動再生で耳から覚える', en: 'Auto Audio Playback' },
      subtitle: {
        ja: '画面上部の「自動再生」（スマホ版は「？」マークの左隣にある音のマーク 🔊）をONにすると、カードを表示した時やめくった時に単語と例文が自動で流れます。',
        en: 'Turn on "Auto Audio" in the top bar (on mobile, tap the speaker icon 🔊 next to "?") to automatically hear words and example sentences.'
      },
      diagramHtml: (isJa) => `
        <div class="rounded-2xl bg-gradient-to-br from-rose-50/60 to-sky-50/60 border border-softBorder p-2.5 sm:p-3 shadow-inner space-y-2.5">
          <!-- スマホ版 vs PC版のUI比較カード -->
          <div class="bg-deepNavy text-white p-2.5 rounded-xl shadow-xs space-y-2.5">
            <!-- 📱 スマホ版: 音マークアイコン -->
            <div class="flex items-center justify-between pb-2 border-b border-white/10">
              <div class="flex items-center space-x-1.5">
                <span class="text-xs">📱</span>
                <div>
                  <span class="text-[11px] font-bold block leading-tight">${isJa ? 'スマホ版（ヘッダー上部）' : 'Mobile (Top Header)'}</span>
                  <span class="text-[9px] text-blue-200">${isJa ? '「？」の左隣の音マーク' : 'Speaker icon next to "?"'}</span>
                </div>
              </div>
              <div class="flex items-center space-x-1.5 shrink-0">
                <!-- ON -->
                <div class="flex items-center space-x-1 bg-white/20 px-2 py-0.5 rounded-lg border border-white/30">
                  <span class="w-6 h-6 rounded-full bg-white/30 text-white flex items-center justify-center text-xs shadow-2xs font-bold ring-1 ring-white/50">🔊</span>
                  <span class="text-[10px] font-black text-emerald-300">ON</span>
                </div>
                <!-- OFF -->
                <div class="flex items-center space-x-1 bg-white/5 px-2 py-0.5 rounded-lg border border-white/10 opacity-70">
                  <span class="w-6 h-6 rounded-full bg-white/10 text-white/50 flex items-center justify-center text-xs shadow-2xs">🔇</span>
                  <span class="text-[10px] font-bold text-slate-300">OFF</span>
                </div>
              </div>
            </div>

            <!-- 💻 PC版: スイッチ -->
            <div class="flex items-center justify-between pt-0.5">
              <div class="flex items-center space-x-1.5">
                <span class="text-xs">💻</span>
                <span class="text-[11px] font-bold">${isJa ? 'PC版（トグルスイッチ）' : 'PC / Desktop (Switch)'}</span>
              </div>
              <div class="flex items-center space-x-1.5">
                <span class="text-[10px] font-bold text-slate-200">${isJa ? '自動再生' : 'Auto Audio'}</span>
                <div class="flex items-center space-x-1 bg-coralPink px-2.5 py-0.5 rounded-full border border-white text-[10px] font-black text-white shadow-2xs">
                  <span>ON</span>
                  <span class="w-2.5 h-2.5 rounded-full bg-white ml-0.5 inline-block"></span>
                </div>
              </div>
            </div>
          </div>

          <!-- 音声ストップ機能の図解 -->
          <div class="bg-white rounded-xl p-2 sm:p-2.5 border border-slate-200 shadow-2xs space-y-1">
            <div class="flex items-center space-x-1.5 text-[11px] font-bold text-slate-700">
              <span class="w-4 h-4 rounded-full bg-coralPink text-white flex items-center justify-center text-[9px] shadow-2xs">🔊</span>
              <span>${isJa ? '音声ボタンをもう一度押すと停止（Stop）' : 'Tap voice button again to Stop'}</span>
            </div>
            <p class="text-[10px] text-slate-500 leading-relaxed pl-5.5">
              ${isJa ? '再生中に音声ボタンをもう一度タップすると、いつでもすぐにストップできます。' : 'Tap the voice button while playing to stop immediately anytime.'}
            </p>
          </div>
        </div>
      `,
      tips: {
        ja: '💡 例文も自然な日本語イントネーションで発音されます。シャドーイングの練習に最適です！',
        en: '💡 Plays natural Japanese intonation, perfect for shadowing practice!'
      }
    },
    {
      id: 'furigana',
      badge: { ja: 'ステップ 7 / 漢字練習', en: 'Step 7 / Furigana OFF' },
      title: { ja: '✍️ ふりがなOFFで漢字テスト', en: 'Practice Reading Kanji' },
      subtitle: {
        ja: '「ふりがな」（スマホ版は音マークの左隣にある「あ」マーク）をOFFに切り替えると、漢字の上の読みが隠れるので、漢字を自力で読めるか確認・特訓できます。',
        en: 'Turn Furigana OFF (on mobile, tap the "あ" icon next to speaker) to hide readings above kanji and test your memory.'
      },
      diagramHtml: (isJa) => `
        <div class="rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-300 p-2.5 sm:p-3 shadow-inner space-y-2.5">
          <!-- スマホ版 vs PC版のUI比較カード -->
          <div class="bg-deepNavy text-white p-2.5 rounded-xl shadow-xs space-y-2.5">
            <!-- 📱 スマホ版: 「あ」アイコン -->
            <div class="flex items-center justify-between pb-2 border-b border-white/10">
              <div class="flex items-center space-x-1.5">
                <span class="text-xs">📱</span>
                <div>
                  <span class="text-[11px] font-bold block leading-tight">${isJa ? 'スマホ版（ヘッダー上部）' : 'Mobile (Top Header)'}</span>
                  <span class="text-[9px] text-blue-200">${isJa ? '音マークの左隣の「あ」マーク' : '"あ" icon next to speaker'}</span>
                </div>
              </div>
              <div class="flex items-center space-x-1.5 shrink-0">
                <!-- ON -->
                <div class="flex items-center space-x-1 bg-white/20 px-2 py-0.5 rounded-lg border border-white/30">
                  <span class="w-6 h-6 rounded-full bg-white/30 text-white flex items-center justify-center text-xs shadow-2xs font-black font-jp ring-1 ring-white/50">あ</span>
                  <span class="text-[10px] font-black text-emerald-300">ON</span>
                </div>
                <!-- OFF -->
                <div class="flex items-center space-x-1 bg-white/5 px-2 py-0.5 rounded-lg border border-white/10 opacity-70">
                  <span class="w-6 h-6 rounded-full bg-white/10 text-white/50 flex items-center justify-center text-xs shadow-2xs font-bold font-jp line-through">あ</span>
                  <span class="text-[10px] font-bold text-slate-300">OFF</span>
                </div>
              </div>
            </div>

            <!-- 💻 PC版: スイッチ -->
            <div class="flex items-center justify-between pt-0.5">
              <div class="flex items-center space-x-1.5">
                <span class="text-xs">💻</span>
                <span class="text-[11px] font-bold">${isJa ? 'PC版（トグルスイッチ）' : 'PC / Desktop (Switch)'}</span>
              </div>
              <div class="flex items-center space-x-1.5">
                <span class="text-[10px] font-bold text-slate-200">${isJa ? 'ふりがな' : 'Furigana'}</span>
                <div class="flex items-center space-x-1 bg-slate-600 px-2.5 py-0.5 rounded-full border border-white text-[10px] font-black text-white shadow-2xs">
                  <span class="w-2.5 h-2.5 rounded-full bg-white mr-0.5 inline-block"></span>
                  <span>OFF</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 比較イラスト -->
          <div class="grid grid-cols-2 gap-2 text-center text-xs">
            <div class="bg-white p-2 rounded-xl border border-slate-200 shadow-2xs">
              <span class="text-[10px] font-bold text-slate-400 block mb-0.5">${isJa ? '【ON】 読みつき' : '【ON】 With Furigana'}</span>
              <ruby class="text-sm font-bold text-slate-800">朝ご飯<rt class="text-deepNavy">あさごはん</rt></ruby>
            </div>
            <div class="bg-white p-2 rounded-xl border-2 border-coralPink shadow-2xs">
              <span class="text-[10px] font-bold text-coralPink block mb-0.5">${isJa ? '【OFF】 漢字チャレンジ' : '【OFF】 Kanji Quiz'}</span>
              <span class="text-sm font-black text-slate-900">朝ご飯</span>
            </div>
          </div>
        </div>
      `,
      tips: {
        ja: '💡 辞書を開いたときは、OFF時でも常に正確なふりがなが表示されるので安心です！',
        en: '💡 Furigana is always available inside the dictionary lookup modal!'
      }
    }
  ];

  function renderHelpGuideSlide(index) {
    if (index < 0) index = 0;
    if (index >= HELP_GUIDE_SLIDES.length) index = HELP_GUIDE_SLIDES.length - 1;
    currentHelpGuideSlideIndex = index;

    const slide = HELP_GUIDE_SLIDES[currentHelpGuideSlideIndex];
    const isJa = (currentLang === 'ja');
    const total = HELP_GUIDE_SLIDES.length;

    // ステップバッジ更新
    const stepBadge = document.getElementById('helpGuideStepBadge');
    if (stepBadge) {
      stepBadge.textContent = `${currentHelpGuideSlideIndex + 1} / ${total}`;
    }

    // スライド本体更新
    const container = document.getElementById('helpGuideSlideContainer');
    if (container) {
      const badgeText = isJa ? slide.badge.ja : slide.badge.en;
      const titleText = isJa ? slide.title.ja : slide.title.en;
      const subtitleText = isJa ? slide.subtitle.ja : slide.subtitle.en;
      const tipText = isJa ? slide.tips.ja : slide.tips.en;

      container.innerHTML = `
        <div class="space-y-3.5">
          <!-- 上部バッジ & タイトル -->
          <div>
            <span class="inline-block px-2.5 py-0.5 rounded-full bg-deepNavy/10 text-deepNavy text-[11px] font-extrabold mb-1">
              ${badgeText}
            </span>
            <h3 class="text-base sm:text-lg font-black text-slate-800 leading-snug">
              ${titleText}
            </h3>
            <p class="text-xs text-slate-600 leading-relaxed mt-1">
              ${subtitleText}
            </p>
          </div>

          <!-- イラスト・図解カード -->
          <div>
            ${typeof slide.diagramHtml === 'function' ? slide.diagramHtml(isJa) : slide.diagramHtml}
          </div>

          <!-- ヒント・アドバイス -->
          <div class="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-900 font-medium leading-relaxed">
            ${tipText}
          </div>
        </div>
      `;
    }

    // ドット インジケーター更新
    const dotsContainer = document.getElementById('helpGuideDotsContainer');
    if (dotsContainer) {
      dotsContainer.innerHTML = HELP_GUIDE_SLIDES.map((_, i) => {
        const isActive = (i === currentHelpGuideSlideIndex);
        return `
          <button onclick="goToHelpGuideSlide(${i})" class="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full transition-all duration-200 ${isActive ? 'bg-deepNavy w-5 sm:w-6' : 'bg-slate-300 hover:bg-slate-400'}" title="Slide ${i + 1}"></button>
        `;
      }).join('');
    }

    // ナビゲーションボタン更新
    const btnPrev = document.getElementById('btnHelpGuidePrev');
    const btnNext = document.getElementById('btnHelpGuideNext');
    const prevText = document.getElementById('helpGuidePrevText');
    const nextText = document.getElementById('helpGuideNextText');

    if (btnPrev) {
      btnPrev.disabled = (currentHelpGuideSlideIndex === 0);
    }
    if (prevText) {
      prevText.textContent = isJa ? '前へ' : 'Prev';
    }

    if (btnNext && nextText) {
      const isLast = (currentHelpGuideSlideIndex === total - 1);
      if (isLast) {
        nextText.textContent = isJa ? '完了 (閉じる)' : 'Done (Close)';
        btnNext.className = 'px-4 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition text-xs flex items-center space-x-1 shadow-xs active:scale-95';
      } else {
        nextText.textContent = isJa ? '次へ' : 'Next';
        btnNext.className = 'px-4 py-1.5 rounded-full bg-deepNavy hover:bg-slate-800 text-white font-bold transition text-xs flex items-center space-x-1 shadow-xs active:scale-95';
      }
    }

    // Lucide アイコン再初期化
    if (window.lucide) {
      const modalEl = document.getElementById('helpGuideModal');
      if (modalEl) lucide.createIcons({ root: modalEl });
    }
  }

  function goToHelpGuideSlide(index) {
    renderHelpGuideSlide(index);
  }

  function nextHelpGuideSlide() {
    if (currentHelpGuideSlideIndex < HELP_GUIDE_SLIDES.length - 1) {
      renderHelpGuideSlide(currentHelpGuideSlideIndex + 1);
    } else {
      closeHelpGuideModal();
    }
  }

  function prevHelpGuideSlide() {
    if (currentHelpGuideSlideIndex > 0) {
      renderHelpGuideSlide(currentHelpGuideSlideIndex - 1);
    }
  }

  function openHelpGuideModal() {
    const modal = document.getElementById('helpGuideModal');
    if (modal) {
      currentHelpGuideSlideIndex = 0;
      renderHelpGuideSlide(0);
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }
  }

  function closeHelpGuideModal() {
    const modal = document.getElementById('helpGuideModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  // ==================== JLPT CONTROLLER & LEVEL PICKER ====================
  function getJlptVocabDb() {
    if (typeof window !== 'undefined' && window.JLPT_VOCAB) return window.JLPT_VOCAB;
    if (typeof JLPT_VOCAB !== 'undefined') {
      if (typeof window !== 'undefined') window.JLPT_VOCAB = JLPT_VOCAB;
      return JLPT_VOCAB;
    }
    return null;
  }

  const JLPT_LEVEL_INFO = {
    N5: { title: 'JLPT N5 — 初級 (Beginner)', sub: '基本の日常生活単語。日本語学習のスタートライン。', cls: 'banner-n5', count: '863', fcUrl: 'jlpt_n5_vocab_cards.html', fcCount: '全863語' },
    N4: { title: 'JLPT N4 — 初中級 (Elementary)', sub: '身近な日常会話・よく使われる表現。', cls: 'banner-n4', count: '844', fcUrl: 'jlpt_n4_vocab_cards.html', fcCount: '全844語' },
    N3: { title: 'JLPT N3 — 中級 (Intermediate)', sub: '日常の幅広い場面で使われる重要単語。', cls: 'banner-n3', count: '1,923', fcUrl: 'jlpt_n3_vocab_cards.html', fcCount: '全1,923語' },
    N2: { title: 'JLPT N2 — 上級 (Upper Intermediate)', sub: '新聞・ビジネス・幅広いトピックの語彙。', cls: 'banner-n2', count: '3,521', fcUrl: 'jlpt_n2_vocab_cards.html', fcCount: '全3,521語' },
    N1: { title: 'JLPT N1 — 最上級 (Advanced)', sub: '論理的・専門的で高度な表現を含む総合語彙。', cls: 'banner-n1', count: '3,676', fcUrl: 'jlpt_n1_vocab_cards.html', fcCount: '全3,676語' },
  };

  const JLPT_PAGE_SIZE = 60;
  let currentJlptLevel = 'N5';
  let currentJlptRow = 'all';
  let currentJlptViewMode = 'card'; // 'card' or 'list'
  let filteredJlptWords = [];
  let currentJlptPage = 1;
  let currentJlptModalWord = null;

  function initJlptView() {
    updateJlptHeaderSavedCount();
    const db = getJlptVocabDb();
    if (!db) {
      const container = document.getElementById('jlptWordsContainer');
      const emptyEl = document.getElementById('jlptEmptyState');
      if (emptyEl) emptyEl.classList.add('hidden');
      if (container) {
        container.innerHTML = '<div class="col-span-full text-center py-10 bg-white rounded-2xl border border-softBorder text-slate-500 text-xs font-bold">⏳ JLPT単語データを読み込み中...</div>';
      }
      return;
    }
    if (db) {
      let totalAll = 0;
      ['N5', 'N4', 'N3', 'N2', 'N1'].forEach(lvl => {
        const len = (db[lvl] || []).length;
        totalAll += len;
        const tabCountEl = document.getElementById('jlptTabCount-' + lvl);
        if (tabCountEl && len > 0) {
          tabCountEl.textContent = len.toLocaleString();
        }
      });
      const totalAllEl = document.getElementById('jlptTotalAllLevelsBadge');
      if (totalAllEl && totalAll > 0) {
        totalAllEl.textContent = totalAll.toLocaleString() + ' words';
      }
    }
    switchJlptLevel(currentJlptLevel || 'N5');
  }

  window.__onJlptVocabLoaded = function() {
    const viewJlptEl = document.getElementById('viewJlpt');
    if (viewJlptEl && !viewJlptEl.classList.contains('hidden')) {
      initJlptView();
    }
  };

  function updateJlptHeaderSavedCount() {
    const el = document.getElementById('jlptSavedCount');
    if (el) {
      el.textContent = getMylistCards().length;
    }
  }

  function switchJlptLevel(level) {
    currentJlptLevel = level;
    if (currentLang && currentLang !== 'en' && currentLang !== 'ja') {
      loadJlptTabLangPack(level, currentLang);
    }
    currentJlptRow = 'all';
    currentJlptPage = 1;

    const searchInput = document.getElementById('jlptSearchInput');
    if (searchInput) searchInput.value = '';

    ['N5', 'N4', 'N3', 'N2', 'N1'].forEach(lvl => {
      const tabs = document.querySelectorAll(`.jlpt-level-tab.${lvl.toLowerCase()}`);
      tabs.forEach(tab => {
        tab.classList.toggle('active', lvl === level);
      });
    });

    // Reset Gojuon buttons
    document.querySelectorAll('.jlpt-gojuon-btn').forEach(btn => btn.classList.remove('active'));
    const allBtn = document.getElementById('jlptRow-all');
    if (allBtn) allBtn.classList.add('active');

    // Update Master Flashcard CTA for current level (Single concise button)
    const info = JLPT_LEVEL_INFO[level] || JLPT_LEVEL_INFO['N5'];
    const fcBanner = document.getElementById('jlptMasterFlashcardBanner');
    if (fcBanner && info.fcUrl) {
      fcBanner.setAttribute('href', info.fcUrl);
    }
    const fcTitle = document.getElementById('jlptMasterFlashcardTitle');
    if (fcTitle) {
      fcTitle.textContent = (currentLang === 'ja') ? `${level} カードで学ぶ` : `${level} Flashcards`;
    }
    const fcCount = document.getElementById('jlptMasterFlashcardCount');
    if (fcCount && info.fcCount) {
      fcCount.textContent = info.fcCount.replace(/^全/, '');
    }

    const bannerBox = document.getElementById('jlptBannerBox');
    if (bannerBox) {
      bannerBox.className = 'rounded-2xl p-3 sm:p-4 flex items-center justify-between flex-wrap gap-2 shadow-2xs ' + info.cls;
    }
    const badge = document.getElementById('jlptBannerLevelBadge');
    if (badge) badge.textContent = level;
    const title = document.getElementById('jlptBannerTitle');
    if (title) title.textContent = info.title;
    const sub = document.getElementById('jlptBannerSub');
    if (sub) sub.textContent = info.sub;

    filterJlptWords();
  }

  function filterJlptRow(row) {
    currentJlptRow = row;
    currentJlptPage = 1;
    document.querySelectorAll('.jlpt-gojuon-btn').forEach(btn => btn.classList.remove('active'));
    const target = document.getElementById('jlptRow-' + row);
    if (target) target.classList.add('active');
    filterJlptWords();
  }

  function filterJlptWords() {
    const searchInput = document.getElementById('jlptSearchInput');
    const q = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const db = getJlptVocabDb();
    const allWords = (db && db[currentJlptLevel]) || [];

    filteredJlptWords = allWords.filter(w => {
      if (currentJlptRow !== 'all' && w.row !== currentJlptRow) {
        return false;
      }
      if (q.length > 0) {
        const wordMatch = (w.word || '').toLowerCase().includes(q);
        const readingMatch = (w.reading || '').toLowerCase().includes(q) || (w.k || '').toLowerCase().includes(q);
        const meaningMatch = (w.meanings || []).some(m => String(m).toLowerCase().includes(q));
        return wordMatch || readingMatch || meaningMatch;
      }
      return true;
    });

    renderJlptPage();
  }

  function isJlptWordInMylist(word) {
    if (!word) return false;
    for (const id of mylistSet) {
      if (id === word) return true;
      if (id.startsWith('jlpt_') && id.endsWith(`_${word}`)) return true;
      const card = getCardById(id);
      if (card && card.word === word) return true;
    }
    return false;
  }

  function toggleJlptWordMylist(event, idx) {
    if (event) event.stopPropagation();
    const w = filteredJlptWords[idx];
    if (!w) return;

    const cardId = `jlpt_${currentJlptLevel}_${idx}_${w.word}`;
    let existingId = null;
    for (const id of mylistSet) {
      if (id === w.word || id === ('jlpt_saved_' + encodeURIComponent(w.word)) || (id.startsWith('jlpt_') && id.endsWith(`_${w.word}`))) {
        existingId = id;
        break;
      }
      const c = getCardById(id);
      if (c && c.word === w.word) {
        existingId = id;
        break;
      }
    }

    if (existingId) {
      removeCardFromUnifiedMylist(existingId, w.word);
      saveMylistForCurrentStudent();
    } else {
      mylistSet.add(cardId);
      saveMylistForCurrentStudent();
      if (window.UserProgress && typeof window.UserProgress.updateMylistItemMeta === 'function') {
        window.UserProgress.updateMylistItemMeta(w.word || cardId, { addedAt: new Date().toISOString() });
      }
    }

    updateJlptHeaderSavedCount();
    renderJlptPage();
  }

  function renderJlptPage() {
    const totalWords = filteredJlptWords.length;
    const totalPages = Math.ceil(totalWords / JLPT_PAGE_SIZE);
    const start = (currentJlptPage - 1) * JLPT_PAGE_SIZE;
    const end = Math.min(start + JLPT_PAGE_SIZE, totalWords);
    const pageWords = filteredJlptWords.slice(start, end);

    const totalCountEl = document.getElementById('jlptTotalLevelCount');
    if (totalCountEl) totalCountEl.textContent = totalWords.toLocaleString();

    const rangeEl = document.getElementById('jlptShownRange');
    if (rangeEl) {
      rangeEl.textContent = totalWords > 0 ? `${(start + 1)}-${end}` : '0';
    }

    const container = document.getElementById('jlptWordsContainer');
    const empty = document.getElementById('jlptEmptyState');
    if (!container) return;

    if (totalWords === 0) {
      container.innerHTML = '';
      if (empty) empty.classList.remove('hidden');
      renderJlptPagination(0);
      return;
    }
    if (empty) empty.classList.add('hidden');

    if (currentJlptViewMode === 'card') {
      container.className = 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5';
      container.innerHTML = pageWords.map((w, i) => buildJlptCardHtml(w, start + i)).join('');
    } else {
      container.className = 'flex flex-col space-y-2';
      container.innerHTML = pageWords.map((w, i) => buildJlptListItemHtml(w, start + i)).join('');
    }

    renderJlptPagination(totalPages);

    if (window.lucide) {
      lucide.createIcons({ root: container });
    }
  }

  function buildJlptCardHtml(w, globalIdx) {
    const reading = (w.reading && w.reading !== w.word) ? w.reading : (w.k || '');
    const meaningsText = getJlptTabBilingualMeaning(w, currentLang);
    const isSaved = isJlptWordInMylist(w.word);

    return `
      <div class="jlpt-word-card bg-white rounded-[14px] border border-[#D9DFEA] hover:border-[#283655] p-3.5 transition shadow-2xs cursor-pointer flex flex-col justify-between" onclick="openJlptModal(${globalIdx})">
        <div>
          <div class="flex items-start justify-between gap-2 mb-1">
            <span class="text-xs text-[#6E7B91] font-semibold leading-none">${globalIdx + 1}</span>
            <div class="flex items-center space-x-1.5" onclick="event.stopPropagation()">
              ${w.row ? `<span class="text-[10px] px-2 py-0.5 rounded-md bg-[#EEF2F8] text-[#4D648D] font-bold leading-tight">${escapeHtml(w.row)}</span>` : ''}
              <button class="jlpt-save-btn ${isSaved ? 'saved' : ''}" onclick="toggleJlptWordMylist(event, ${globalIdx})" title="${isSaved ? 'マイリストから解除' : 'マイリストに保存'}">
                ${isSaved ? '★ 保存' : '☆ 保存'}
              </button>
              <button class="jlpt-tts-btn" onclick="event.stopPropagation(); speakJapanese('${escapeHtml((w.reading && w.reading !== w.word) ? w.reading : w.word)}')" title="発音を聴く">
                <i data-lucide="volume-2" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>
          <div class="text-[1.45rem] font-bold text-[#1E1F26] leading-tight font-jp mt-1">${escapeHtml(w.word)}</div>
          ${reading ? `<div class="text-[0.82rem] font-semibold text-[#4D648D] mt-0.5 font-jp">${escapeHtml(reading)}</div>` : ''}
          <div class="text-[0.82rem] text-[#334155] mt-2 line-clamp-2 leading-relaxed font-sans">${escapeHtml(meaningsText)}</div>
        </div>
      </div>`;
  }

  function buildJlptListItemHtml(w, globalIdx) {
    const reading = (w.reading && w.reading !== w.word) ? w.reading : (w.k || '');
    const meaningsText = getJlptTabBilingualMeaning(w, currentLang);
    const isSaved = isJlptWordInMylist(w.word);

    return `
      <div class="bg-white rounded-xl border border-softBorder px-3.5 py-2.5 flex items-center justify-between gap-3 hover:border-[#283655] transition shadow-2xs cursor-pointer" onclick="openJlptModal(${globalIdx})">
        <div class="flex items-center space-x-3 min-w-0">
          <span class="text-xs text-[#6E7B91] font-semibold font-sans w-7 shrink-0">${globalIdx + 1}</span>
          <div class="truncate">
            <div class="flex items-baseline space-x-2">
              <span class="font-bold text-base text-[#1E1F26] font-jp">${escapeHtml(w.word)}</span>
              ${reading ? `<span class="text-xs font-semibold text-[#4D648D] font-jp">${escapeHtml(reading)}</span>` : ''}
              ${w.row ? `<span class="text-[10px] text-[#4D648D] bg-[#EEF2F8] px-1.5 py-0.5 rounded font-bold">${escapeHtml(w.row)}</span>` : ''}
            </div>
            <div class="text-xs text-[#334155] truncate font-sans">${escapeHtml(meaningsText)}</div>
          </div>
        </div>
        <div class="flex items-center space-x-1.5 shrink-0" onclick="event.stopPropagation()">
          <button class="jlpt-save-btn ${isSaved ? 'saved' : ''}" onclick="toggleJlptWordMylist(event, ${globalIdx})">
            ${isSaved ? '★ 保存' : '☆ 保存'}
          </button>
          <button class="jlpt-tts-btn" onclick="event.stopPropagation(); speakJapanese('${escapeHtml((w.reading && w.reading !== w.word) ? w.reading : w.word)}')">
            <i data-lucide="volume-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>`;
  }

  function renderJlptPagination(totalPages) {
    const container = document.getElementById('jlptPaginationContainer');
    if (!container) return;

    if (totalPages <= 1) {
      container.innerHTML = '';
      return;
    }

    let html = '';
    if (currentJlptPage > 1) {
      html += `<button class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs" onclick="goJlptPage(${currentJlptPage - 1})">← 前へ</button>`;
    }

    const start = Math.max(1, currentJlptPage - 2);
    const end = Math.min(totalPages, currentJlptPage + 2);

    if (start > 1) {
      html += `<button class="w-7 h-7 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs" onclick="goJlptPage(1)">1</button>`;
      if (start > 2) html += `<span class="text-xs text-slate-400">…</span>`;
    }

    for (let p = start; p <= end; p++) {
      const active = (p === currentJlptPage);
      html += `<button class="w-7 h-7 rounded-lg text-xs font-black shadow-2xs transition ${active ? 'bg-deepNavy text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}" onclick="goJlptPage(${p})">${p}</button>`;
    }

    if (end < totalPages) {
      if (end < totalPages - 1) html += `<span class="text-xs text-slate-400">…</span>`;
      html += `<button class="w-7 h-7 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs" onclick="goJlptPage(${totalPages})">${totalPages}</button>`;
    }

    if (currentJlptPage < totalPages) {
      html += `<button class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs" onclick="goJlptPage(${currentJlptPage + 1})">次へ →</button>`;
    }

    container.innerHTML = html;
  }

  function goJlptPage(p) {
    currentJlptPage = p;
    renderJlptPage();
    const container = document.getElementById('viewJlpt');
    if (container) {
      container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  let currentJlptModalWordExamples = [];

  function formatRubyHtml(str) {
    if (!str) return '';
    if (/<ruby\b/i.test(str)) {
      return str.replace(/<(?!\/?(?:ruby|rt|rp|br)\b)[^>]+>/gi, '');
    }
    return escapeHtml(str);
  }

  function getJlptWordFallbackExample(w) {
    if (!w) return null;
    const vocabLists = [window.CLASS_VOCAB_DATA, window.INITIAL_VOCAB_DATA];
    for (const list of vocabLists) {
      if (!list) continue;
      const item = list.find(v => v && (v.word === w.word || (w.reading && v.reading === w.reading)));
      if (item && item.example && item.example.ja) {
        return item.example;
      }
    }
    if (window.DICT_EXAMPLES_MAP) {
      const ex = window.DICT_EXAMPLES_MAP[w.word] || (w.reading && window.DICT_EXAMPLES_MAP[w.reading]);
      if (ex && ex.ja) {
        return ex;
      }
    }
    return null;
  }

  function speakJlptExampleByIndex(idx) {
    const ex = currentJlptModalWordExamples[idx];
    if (ex && ex.ja) {
      speakJapanese(ex.ja);
    }
  }

  function openJlptModal(idx) {
    const w = filteredJlptWords[idx];
    if (!w) return;
    currentJlptModalWord = w;

    const modal = document.getElementById('jlptDetailModal');
    if (!modal) return;

    document.getElementById('jlptModalBadgeLevel').textContent = currentJlptLevel;
    document.getElementById('jlptModalWord').textContent = w.word;
    document.getElementById('jlptModalReading').textContent = (w.reading && w.reading !== w.word) ? w.reading : (w.k || '');

    const meaningsList = document.getElementById('jlptModalMeanings');
    const _modalBiling = getJlptTabBilingualMeaning(w, currentLang);
    if (currentLang && currentLang !== 'en' && currentLang !== 'ja' && _modalBiling) {
      meaningsList.innerHTML = `<div class="flex items-start space-x-2"><span class="w-4 h-4 rounded-full bg-slate-100 text-[10px] font-black text-slate-600 flex items-center justify-center shrink-0 mt-0.5">1</span><span class="font-bold text-slate-800">${escapeHtml(_modalBiling)}</span></div>`;
    } else {
      meaningsList.innerHTML = (w.meanings || []).map((m, i) =>
        `<div class="flex items-start space-x-2"><span class="w-4 h-4 rounded-full bg-slate-100 text-[10px] font-black text-slate-600 flex items-center justify-center shrink-0 mt-0.5">${i + 1}</span><span>${escapeHtml(m)}</span></div>`
      ).join('');
    }

    const exSec = document.getElementById('jlptModalExamplesSection');
    const exList = document.getElementById('jlptModalExamplesList');
    let examples = (w.examples && w.examples.length > 0) ? [...w.examples] : [];
    if (examples.length === 0) {
      const fallbackEx = getJlptWordFallbackExample(w);
      if (fallbackEx) {
        examples = [fallbackEx];
      }
    }
    currentJlptModalWordExamples = examples;

    if (examples.length > 0) {
      exSec.style.display = 'block';
      exList.innerHTML = examples.map((ex, exIdx) => {
        const trans = getJlptTabBilingualExample(w, ex, currentLang) || getBilingualExampleTrans(ex, currentLang) || ex.en || '';
        const jaHtml = formatRubyHtml(ex.ja);
        return `
        <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
          <div class="flex items-start justify-between gap-2">
            <div class="font-medium text-slate-900 font-jp leading-relaxed select-text">${jaHtml}</div>
            <button class="w-6 h-6 rounded-full bg-white text-slate-700 flex items-center justify-center shrink-0 border border-slate-200 shadow-2xs hover:bg-slate-100 transition active:scale-95" onclick="speakJlptExampleByIndex(${exIdx})" title="発音を聞く">
              ▶
            </button>
          </div>
          ${trans ? `<div class="text-[12px] text-slate-600 font-medium">${trans}</div>` : ''}
        </div>`;
      }).join('');
    } else {
      exSec.style.display = 'none';
      exList.innerHTML = '';
    }

    updateJlptModalSaveBtn();
    modal.classList.remove('hidden');
    modal.classList.add('flex');

    if (window.lucide) lucide.createIcons({ root: modal });
  }

  function closeJlptModal() {
    const modal = document.getElementById('jlptDetailModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function updateJlptModalSaveBtn() {
    const btn = document.getElementById('btnJlptModalSave');
    const textEl = document.getElementById('btnJlptModalSaveText');
    if (!btn || !textEl || !currentJlptModalWord) return;

    const isSaved = isJlptWordInMylist(currentJlptModalWord.word);
    if (isSaved) {
      btn.className = 'flex-1 py-2 px-3 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs flex items-center justify-center space-x-1 shadow-xs transition';
      textEl.textContent = '★ マイリストから解除';
    } else {
      btn.className = 'flex-1 py-2 px-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center space-x-1 shadow-xs transition';
      textEl.textContent = '🔖 マイリストに保存';
    }
  }

  function toggleJlptModalSave() {
    if (!currentJlptModalWord) return;
    const word = currentJlptModalWord.word;
    const cardId = `jlpt_${currentJlptLevel}_0_${word}`;

    let existingId = null;
    for (const id of mylistSet) {
      if (id === word || id === ('jlpt_saved_' + encodeURIComponent(word)) || (id.startsWith('jlpt_') && id.endsWith(`_${word}`))) {
        existingId = id;
        break;
      }
      const c = getCardById(id);
      if (c && c.word === word) {
        existingId = id;
        break;
      }
    }

    if (existingId) {
      removeCardFromUnifiedMylist(existingId, word);
      saveMylistForCurrentStudent();
    } else {
      mylistSet.add(cardId);
      saveMylistForCurrentStudent();
      if (window.UserProgress && typeof window.UserProgress.updateMylistItemMeta === 'function') {
        window.UserProgress.updateMylistItemMeta(word || cardId, { addedAt: new Date().toISOString() });
      }
    }

    updateJlptModalSaveBtn();
    updateJlptHeaderSavedCount();
    renderJlptPage();
  }

  // --- JLPT Flashcards Level Selector Modal ---
  function openJlptLevelSelectModal() {
    const modal = document.getElementById('jlptLevelSelectModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      if (window.lucide) lucide.createIcons({ root: modal });
    }
  }

  function closeJlptLevelSelectModal() {
    const modal = document.getElementById('jlptLevelSelectModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function selectJlptLevelForCards(level) {
    currentJlptDeckLevel = level;
    currentDeckFilter = 'jlpt';
    currentNavLevel = 'study';
    isMylistStudyMode = false;
    isSearchStudyMode = false;
    closeJlptLevelSelectModal();

    // Update pill UI
    const filterAllBtn = document.getElementById('filterAllDeck');
    const filterMyBtn = document.getElementById('filterMyDeck');
    const filterJlptBtn = document.getElementById('filterJlptDeck');
    const inactiveClass = 'px-2.5 py-0.5 rounded-full text-slate-600 font-semibold transition text-[11px] hover:text-slate-900';

    if (filterAllBtn) filterAllBtn.className = inactiveClass;
    if (filterMyBtn) filterMyBtn.className = inactiveClass;
    if (filterJlptBtn) {
      filterJlptBtn.className = 'px-2.5 py-0.5 rounded-full bg-teal-600 text-white font-bold transition text-[11px] shadow-xs';
      filterJlptBtn.textContent = `JLPT (${level})`;
    }

    switchView('flashcards');
    updateActiveDeck();
  }

  // グローバル露出（インラインイベント等からの呼出用）
  window.switchJlptLevel = switchJlptLevel;
  window.filterJlptRow = filterJlptRow;
  window.filterJlptWords = filterJlptWords;
  window.goJlptPage = goJlptPage;
  window.openJlptModal = openJlptModal;
  window.closeJlptModal = closeJlptModal;
  window.speakJlptExampleByIndex = speakJlptExampleByIndex;
  window.toggleJlptWordMylist = toggleJlptWordMylist;
  window.toggleJlptModalSave = toggleJlptModalSave;
  window.openJlptLevelSelectModal = openJlptLevelSelectModal;
  window.closeJlptLevelSelectModal = closeJlptLevelSelectModal;
  window.selectJlptLevelForCards = selectJlptLevelForCards;

  window.closeDictPopupModal = closeDictPopupModal;
  window.openDictLookupModal = openDictLookupModal;
  window.openHelpGuideModal = openHelpGuideModal;
  window.closeHelpGuideModal = closeHelpGuideModal;
  window.goToHelpGuideSlide = goToHelpGuideSlide;
  window.nextHelpGuideSlide = nextHelpGuideSlide;
  window.prevHelpGuideSlide = prevHelpGuideSlide;

  // --- App Startup ---
  function startup() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
    initData();
    _isFlashcardBootComplete = true;
    syncFlashcardSessionFromAppAuth();
    setupListeners();
    if (window.lucide && typeof window.lucide.createIcons === 'function' && document.querySelector('[data-lucide]:not(svg)')) {
      window.lucide.createIcons();
    }
    // ★ 例文のテキスト選択ツールバー（辞書で調べる / マイリスト保存）初期化
    if (typeof initExampleSelectionToolbar === 'function') {
      initExampleSelectionToolbar();
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
      try { window.speechSynthesis.getVoices(); } catch (e) {}
    }
    // Mobile WebKit speech audio unlock listeners (prevent iOS pausing)
    const resumeSpeechAudio = () => {
      if ('speechSynthesis' in window && window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    };
    document.addEventListener('touchstart', resumeSpeechAudio, { passive: true });
    document.addEventListener('touchend', resumeSpeechAudio, { passive: true });
    document.addEventListener('click', resumeSpeechAudio, { passive: true });
    // 📱 端末間同期: 別タブ・別端末から戻った時の静かなバックグラウンド同期
    // ★ 重要: visibilitychange と focus の二重発火を1本化＋15秒クールダウンし、
    //    フラッシュカード学習中の現在カード(currentIndex)・表裏・マイリスト/シャッフル順を絶対に巻き戻さない！
    let _tabReturnSyncInFlight = false;
    let _lastTabReturnSyncAt = 0;
    function applyQuietTabReturnSyncResult(syncedStudentId, changed) {
      if (!changed || !currentStudent || currentStudent.id !== syncedStudentId) return;
      loadMylistForCurrentStudent();
      updateMylistBadge();
      // マイリスト一覧画面が開いているときだけ一覧を更新（カード学習画面のデッキや現在位置は絶対に上書き・巻き戻ししない！）
      const mv = document.getElementById('viewMylist');
      if (mv && !mv.classList.contains('hidden')) {
        renderMylistView();
      }
      // 学習中の現在カードの★アイコンだけ静かに最新化（カード移動・表裏リセットは一切行わない）
      const activeCard = (activeDeck && activeDeck[currentIndex]) ? activeDeck[currentIndex] : null;
      if (activeCard) {
        const isStarredNow = mylistSet.has(activeCard.id);
        const btnStar = document.getElementById('btnStarCurrent');
        if (btnStar) {
          btnStar.innerHTML = isStarredNow
            ? `<i data-lucide="star" class="w-5 h-5 fill-amber-400 text-amber-400"></i>`
            : `<i data-lucide="star" class="w-5 h-5 text-slate-400"></i>`;
          if (window.lucide) lucide.createIcons({ root: btnStar });
        }
        const btnStarBack = document.getElementById('btnStarBack');
        if (btnStarBack) {
          btnStarBack.innerHTML = isStarredNow
            ? `<i data-lucide="star" class="w-4 h-4 fill-amber-400 text-amber-400"></i>`
            : `<i data-lucide="star" class="w-4 h-4 text-slate-400"></i>`;
          if (window.lucide) lucide.createIcons({ root: btnStarBack });
        }
      }
    }
    function scheduleQuietTabReturnCloudSync() {
      if (document.hidden || !currentStudent || currentStudent.id === 'guest' || currentStudent.id === 'trial') return;
      const now = Date.now();
      if (_tabReturnSyncInFlight || (now - _lastTabReturnSyncAt) < 15000) return;
      const sid = currentStudent.id;
      _tabReturnSyncInFlight = true;
      _lastTabReturnSyncAt = now;
      syncStudentFromCloud(sid).then(changed => {
        applyQuietTabReturnSyncResult(sid, changed);
      }).catch(() => {}).finally(() => {
        _tabReturnSyncInFlight = false;
      });
    }
    window.__hakuApplyQuietTabReturnSyncResult = applyQuietTabReturnSyncResult;
    window.__hakuGetFlashcardStudyState = () => ({
      currentIndex,
      cardId: (activeDeck && activeDeck[currentIndex]) ? activeDeck[currentIndex].id : null,
      deckLen: activeDeck ? activeDeck.length : 0,
      isCardFlipped,
      isMylistStudyMode
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) scheduleQuietTabReturnCloudSync();
    });

    window.addEventListener('focus', () => {
      scheduleQuietTabReturnCloudSync();
    });

  let _pendingLessonReviewQuery = null;

  function _normalizeLessonCardWord(s) {
    return String(s || '').replace(/<rt>[\s\S]*?<\/rt>/gi, '').replace(/<[^>]+>/g, '').replace(/[（(][^）)]*[）)]/g, '').replace(/[\s　]+/g, '').trim();
  }

  function _clearLessonReviewBanner(restoreDeck) {
    _pendingLessonReviewQuery = null;
    const el = document.getElementById('fc-lesson-review-banner');
    if (el) el.remove();
    if (restoreDeck) {
      isMylistStudyMode = false;
      isSearchStudyMode = false;
      currentDeckFilter = 'all';
      updateActiveDeck();
      renderCurrentCard();
      try {
        if (window.location.search && (window.location.search.includes('lesson_date=') || window.location.search.includes('review_id='))) {
          history.replaceState(null, '', 'index.html');
        }
      } catch (e) {}
    }
  }

  function _renderLessonReviewBanner(lessonDate, reviewTitle, count) {
    const isJa = (currentLang === 'ja');
    const prevBtn = document.getElementById('btnPrev');
    const stageRow = prevBtn ? prevBtn.parentElement : null;
    if (!stageRow || !stageRow.parentNode) return;
    let bar = document.getElementById('fc-lesson-review-banner');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'fc-lesson-review-banner';
      bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:#EBF5FF;border:1px solid #BFDCFA;color:#1F3B5C;padding:8px 14px;margin-bottom:10px;border-radius:8px;font-size:12.5px;';
      stageRow.parentNode.insertBefore(bar, stageRow);
    }
    const labelTitle = reviewTitle || (isJa ? '授業の復習カード' : 'Lesson Review Cards');
    const countTxt = isJa ? `${count}語` : `${count} ${count === 1 ? 'card' : 'cards'}`;
    bar.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;">
        ${lessonDate ? `<span style="background:#FFFFFF;border:1px solid #B6D7F8;color:#1E5A99;font-size:11.5px;font-weight:800;padding:2px 8px;border-radius:3px;font-variant-numeric:tabular-nums;">${escapeHtml(lessonDate)}</span>` : ''}
        <span style="font-weight:800;color:#1F3B5C;">${escapeHtml(labelTitle)}</span>
        <span style="font-weight:700;color:#2B63A3;font-size:12px;">(${escapeHtml(countTxt)})</span>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
        <a href="mypage.html?mode=lesson&tab=review" style="background:#FFFFFF;border:1px solid #B6D7F8;color:#1E5A99;text-decoration:none;padding:4px 10px;border-radius:4px;font-size:11.5px;font-weight:700;">${isJa ? '← 復習ノートへ戻る' : '← Back to review'}</a>
        <button type="button" id="btnClearLessonReviewScope" style="background:transparent;border:1px solid #9EC5EC;color:#1F3B5C;padding:4px 9px;border-radius:4px;font-size:11.5px;font-weight:700;cursor:pointer;">${isJa ? 'すべて表示' : 'Show all'}</button>
      </div>
    `;
    const clr = bar.querySelector('#btnClearLessonReviewScope');
    if (clr) clr.addEventListener('click', () => _clearLessonReviewBanner(true));
  }

  function launchLessonReviewStudyDeck(lessonDate, reviewId) {
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(lessonDate || '').trim()) ? String(lessonDate).trim() : '';
    const cleanRevId = String(reviewId || '').trim();
    if (!cleanDate && !cleanRevId) return false;

    const sid = (currentStudent && currentStudent.id)
      ? String(currentStudent.id)
      : (localStorage.getItem('haku_current_student_id') || '');
    let matchedRev = null;
    if (sid && sid !== 'guest') {
      try {
        const storedRevs = JSON.parse(localStorage.getItem(`haku_lesson_reviews_${sid}`) || '[]');
        const cachedMig = (window.__HAKU_MIGRATED_REVIEWS_FC_CACHE__ && Array.isArray(window.__HAKU_MIGRATED_REVIEWS_FC_CACHE__[sid]))
          ? window.__HAKU_MIGRATED_REVIEWS_FC_CACHE__[sid]
          : [];
        const allRevs = [...(Array.isArray(storedRevs) ? storedRevs : []), ...cachedMig];
        if (allRevs.length > 0) {
          if (cleanRevId) {
            matchedRev = allRevs.find(r => r && String(r.id) === cleanRevId) || null;
          }
          if (!matchedRev && cleanDate) {
            matchedRev = allRevs.find(r => r && String(r.date || '').trim() === cleanDate) || null;
          }
        }
      } catch (e) {}
      const hasMigratedRev = (window.LessonHub && typeof window.LessonHub.hasMigratedReviewsForStudent === 'function' && window.LessonHub.hasMigratedReviewsForStudent(sid))
        || (window.UserProgress && typeof window.UserProgress.hasMigratedCardsForStudent === 'function' && window.UserProgress.hasMigratedCardsForStudent(sid))
        || ['0010', '0016', '0023', '0031', '0034', '0035', '0036', '0037', '0038', '0039', '0040', '0041', '0042', '0043', '0044', '0045', '0046', '0047', '0048', '0049', '0050'].includes(sid)
        || cleanRevId.startsWith('rev_migrated_');
      if (!matchedRev && hasMigratedRev) {
        window.__HAKU_MIGRATED_REVIEWS_FC_CACHE__ = window.__HAKU_MIGRATED_REVIEWS_FC_CACHE__ || {};
        window.__HAKU_MIGRATED_REVIEWS_FC_FETCHING__ = window.__HAKU_MIGRATED_REVIEWS_FC_FETCHING__ || {};
        if (!window.__HAKU_MIGRATED_REVIEWS_FC_CACHE__[sid] && !window.__HAKU_MIGRATED_REVIEWS_FC_FETCHING__[sid] && typeof fetch === 'function') {
          window.__HAKU_MIGRATED_REVIEWS_FC_FETCHING__[sid] = true;
          fetch(`database/migrated_reviews/${encodeURIComponent(sid)}.json?v=20261231`, { cache: 'default' })
            .then(res => (res && res.ok) ? res.json() : [])
            .then(arr => {
              window.__HAKU_MIGRATED_REVIEWS_FC_CACHE__[sid] = Array.isArray(arr) ? arr : [];
              window.__HAKU_MIGRATED_REVIEWS_FC_FETCHING__[sid] = false;
              launchLessonReviewStudyDeck(cleanDate, cleanRevId);
            })
            .catch(() => {
              window.__HAKU_MIGRATED_REVIEWS_FC_CACHE__[sid] = [];
              window.__HAKU_MIGRATED_REVIEWS_FC_FETCHING__[sid] = false;
            });
          return true;
        }
      }
    }

    const effectiveDate = cleanDate || (matchedRev && /^\d{4}-\d{2}-\d{2}$/.test(String(matchedRev.date || '').trim()) ? String(matchedRev.date).trim() : '');
    const effectiveTitle = (matchedRev && matchedRev.title) ? String(matchedRev.title).trim() : '';

    // 1. Sync MyList calendar & filter state to that exact lesson date
    if (effectiveDate) {
      fcMlState.navType = 'date';
      fcMlState.navValue = effectiveDate;
      fcMlState.selectedDate = effectiveDate;
      const parts = effectiveDate.split('-').map(Number);
      if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        fcMlState.calYear = parts[0];
        fcMlState.calMonth = parts[1] - 1;
      }
      activeMylistFolderId = 'all';
    }

    // 2. Build exact card list: prioritize review.vocab (matched to existing student cards first -> fallback synthetic card),
    //    then fall back to MyList items saved on that exact date.
    const unified = getFcUnifiedMylistItems();
    const allMylistPlayable = getMylistCards();
    const targetCards = [];
    const seenCardKeys = new Set();

    const pushUniqueCard = (card) => {
      if (!card || !card.word) return;
      const k = _normalizeLessonCardWord(card.word) || String(card.id || '');
      if (seenCardKeys.has(k)) return;
      seenCardKeys.add(k);
      targetCards.push(card);
    };

    if (matchedRev && Array.isArray(matchedRev.vocab) && matchedRev.vocab.length > 0) {
      matchedRev.vocab.forEach((v, idx) => {
        if (!v || !v.word) return;
        const normW = _normalizeLessonCardWord(v.word);
        const existing = allMylistPlayable.find(c => c && _normalizeLessonCardWord(c.word) === normW && !isStubCard(c))
          || vocabList.find(c => c && _normalizeLessonCardWord(c.word) === normW && !isStubCard(c));
        if (existing) {
          pushUniqueCard(existing);
        } else {
          const ex0 = (Array.isArray(v.examples) && v.examples[0]) ? v.examples[0] : null;
          const meaningMain = v.native || v.en || v.word;
          const meaningEn = v.en || v.native || v.word;
          const exJa = (ex0 && ex0.jp) || v.exampleJa || '';
          const exTrans = (ex0 && (ex0.native || ex0.en)) || v.exampleTrans || '';
          const noteMerged = [v.noteJa || v.nuance || '', v.noteNative || ''].filter(Boolean).join('\n');
          pushUniqueCard({
            id: `lesson_rev_${matchedRev.id || effectiveDate}_${idx}`,
            word: String(v.word).trim(),
            reading: String(v.reading || v.word).trim(),
            category: '授業で習った言葉',
            meaning: {
              ja: meaningMain,
              en: meaningEn,
              zh_TW: meaningMain,
              zh_CN: meaningMain,
              zh_HK: meaningMain,
              ko: meaningMain,
              fr: meaningMain
            },
            example: {
              ja: exJa,
              en: (ex0 && ex0.en) || exTrans,
              zh_TW: exTrans,
              zh_CN: exTrans,
              zh_HK: exTrans,
              ko: exTrans,
              fr: exTrans
            },
            related: noteMerged,
            createdAt: effectiveDate ? `${effectiveDate}T12:00:00` : ''
          });
        }
      });
    }

    if (targetCards.length === 0 && effectiveDate) {
      const dateItems = unified.filter(item => getFcItemSavedDateKey(item) === effectiveDate);
      dateItems.forEach(item => {
        const card = resolveUnifiedItemToPlayableCard(item);
        if (card) pushUniqueCard(card);
      });
    }

    if (targetCards.length === 0) {
      _pendingLessonReviewQuery = { lessonDate: effectiveDate, reviewId: cleanRevId };
      return false;
    }

    _pendingLessonReviewQuery = null;
    const isJa = (currentLang === 'ja');
    const scopeName = effectiveTitle
      ? (effectiveDate ? `${effectiveDate} · ${effectiveTitle}` : effectiveTitle)
      : (effectiveDate ? (isJa ? `${effectiveDate} の授業復習` : `${effectiveDate} Lesson Review`) : (isJa ? '授業の復習' : 'Lesson Review'));

    activeDeck = targetCards;
    currentIndex = 0;
    currentNavLevel = 'study';
    isSearchStudyMode = true;
    isMylistStudyMode = true;
    if (effectiveDate) {
      quizScope = 'mylist';
      quizScopeDetails = {
        type: 'mylist',
        id: `date:${effectiveDate}`,
        title: scopeName,
        mylistFilter: { navType: 'date', navValue: effectiveDate, jlptSub: 'all', jlptLevel: 'all' }
      };
    }

    switchView('flashcards');
    document.getElementById('folderOverviewPanel')?.classList.add('hidden');
    document.getElementById('unitListPanel')?.classList.add('hidden');
    document.getElementById('activeStudyHeader')?.classList.add('hidden');
    const secNameEl = document.getElementById('activeStudySectionName');
    if (secNameEl) secNameEl.textContent = scopeName;
    const mobLbl = document.getElementById('mobileFolderToggleLabel');
    if (mobLbl) mobLbl.textContent = scopeName;
    _renderLessonReviewBanner(effectiveDate, effectiveTitle, targetCards.length);
    renderCurrentCard();
    return true;
  }

    const urlParams = new URLSearchParams(window.location.search);
    const reqLessonDate = urlParams.get('lesson_date') || urlParams.get('date') || '';
    const reqReviewId = urlParams.get('review_id') || '';
    const reqView = urlParams.get('view');
    if (reqLessonDate || reqReviewId) {
      launchLessonReviewStudyDeck(reqLessonDate, reqReviewId);
      window.addEventListener('haku-lesson-hub-synced', () => {
        if (_pendingLessonReviewQuery) {
          launchLessonReviewStudyDeck(_pendingLessonReviewQuery.lessonDate, _pendingLessonReviewQuery.reviewId);
        }
      });
    } else if (reqView) {
      if (reqView !== 'admin' || (window.AppAuth && typeof window.AppAuth.isTeacher === 'function' && window.AppAuth.isTeacher())) {
        switchView(reqView);
      }
    }
    if (urlParams.get('section') !== null) {
      const secNum = Number(urlParams.get('section'));
      if (!Number.isNaN(secNum)) {
        const secInfo = getCatalogSection(secNum);
        const title = secInfo ? secInfo.title : `単元${secNum}`;
        currentDeckFilter = 'all';
        currentFolder = (secInfo && secInfo.folder_id) ? secInfo.folder_id : 'all';
        startStudyingSection(secNum, title);
      }
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', startup);
  } else {
    startup();
  }

})();
