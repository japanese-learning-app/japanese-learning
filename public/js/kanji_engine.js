/**
 * Kanji Engine:
 * 1. Mainichi-Kanji Writing Quiz (Matches user screenshot media_1789917012981.png)
 * 2. JLPT Kanji Level List (N5, N4, N3) with Stroke Order Modal (Matches Image 2)
 */

(function() {
  const KANJI_CACHE = {};
  const NS = "http://www.w3.org/2000/svg";
  const GRID = 109;

  function svgEl(name, attrs) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  async function fetchKanjiStrokes(char) {
    if (!char) return null;
    if (KANJI_CACHE[char]) return KANJI_CACHE[char];
    const hex = char.charCodeAt(0).toString(16).padStart(5, '0');
    const urls = [
      `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@master/kanji/${hex}.svg`,
      `https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${hex}.svg`
    ];

    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const svgText = await res.text();

        const pathMatches = [...svgText.matchAll(/<path[^>]*\bd="([^"]+)"/g)];
        const paths = pathMatches.map(m => m[1]);

        const numMatches = [...svgText.matchAll(/<text[^>]*transform="matrix\([^\)]+\s+([\d\.]+)\s+([\d\.]+)\)"[^>]*>(\d+)<\/text>/g)];
        const nums = numMatches.map(m => [parseFloat(m[1]), parseFloat(m[2])]);

        const data = { char, size: GRID, strokesCount: paths.length, paths, nums };
        KANJI_CACHE[char] = data;
        return data;
      } catch (e) {
        // try next fallback url
      }
    }
    console.warn("KanjiVG fetch error for " + char);
    return null;
  }

  function makeTianGridGuidelines(size) {
    const g = svgEl("g", { "stroke": "#CBD5E1", "stroke-width": "1", "stroke-dasharray": "4 4" });
    g.appendChild(svgEl("line", { x1: size / 2, y1: 2, x2: size / 2, y2: size - 2 }));
    g.appendChild(svgEl("line", { x1: 2, y1: size / 2, x2: size - 2, y2: size / 2 }));
    return g;
  }

  function getInkWidth(totalStrokes) {
    const w = 5.8 - totalStrokes * 0.14;
    return Math.max(2.6, Math.min(5.4, w));
  }

  // ============================================================
  // 漢字のレベル別 厳選例文データベース (JLPT N5〜N1対応)
  // ============================================================
  const PRESET_KANJI_EXAMPLES = {
    "一": [
      { word: "一日（いちにち）", ja: "今日（きょう）は とても 楽（たの）しい 一日（いちにち）でした。", en: "Today was a very fun day." },
      { word: "一人（ひとり）", ja: "一人（ひとり）で 日本（にほん）へ 旅行（りょこう）に 行（い）きます。", en: "I will travel to Japan alone." },
      { word: "一番（いちばん）", ja: "日本語（にほんご）が 一番（いちばん） 好（す）きな 言語（げんご）です。", en: "Japanese is my favorite language." }
    ],
    "二": [
      { word: "二人（ふたり）", ja: "二人（ふたり）で 映画（えいが）を 見（み）に 行（い）きました。", en: "The two of us went to see a movie." },
      { word: "二月（にがつ）", ja: "二月（にがつ）は 雪（ゆき）が たくさん 降（ふ）ります。", en: "It snows a lot in February." },
      { word: "二つ（ふたつ）", ja: "りんごを 二つ（ふたつ） ください。", en: "Two apples, please." }
    ],
    "三": [
      { word: "三人（さんにん）", ja: "私（わたし）の 家族（かぞく）は 三人（さんにん）です。", en: "There are three people in my family." },
      { word: "三月（さんがつ）", ja: "三月（さんがつ）に 桜（さくら）の 花（はな）が 咲（さ）きます。", en: "Cherry blossoms bloom in March." },
      { word: "三つ（みっつ）", ja: "ケーキを 三つ（みっつ） 買（か）いました。", en: "I bought three cakes." }
    ],
    "四": [
      { word: "四時（よじ）", ja: "午後（ごご） 四時（よじ）に 友達（ともだち）と 会（あ）います。", en: "I will meet my friend at 4 PM." },
      { word: "四月（しがつ）", ja: "四月（しがつ）から 新（あたら）しい 学校（がっこう）が 始（はじ）まります。", en: "A new school term starts in April." },
      { word: "四季（しき）", ja: "日本（にほん）には 美（うつく）しい 四季（しき）が あります。", en: "Japan has four beautiful seasons." }
    ],
    "五": [
      { word: "五時（ごじ）", ja: "夕方（ゆうがた） 五時（ごじ）に 仕事（しごと）が 終（お）わります。", en: "Work finishes at 5 PM." },
      { word: "五月（ごがつ）", ja: "五月（ごがつ）は とても 暖（あたた）かいです。", en: "May is very warm." },
      { word: "五つ（いつつ）", ja: "みかんが 五つ（いつつ） あります。", en: "There are five tangerines." }
    ],
    "六": [
      { word: "六時（ろくじ）", ja: "毎朝（まいあさ） 六時（ろくじ）に 起（お）きます。", en: "I get up at six every morning." },
      { word: "六月（ろくがつ）", ja: "六月（ろくがつ）は 雨（あめ）の 日（ひ）が 多（おお）いです。", en: "There are many rainy days in June." }
    ],
    "七": [
      { word: "七時（しちじ）", ja: "夜（よる） 七時（しちじ）に 晩（ばん）ごはんを 食（た）べます。", en: "I eat dinner at 7 PM." },
      { word: "七月（しちがつ）", ja: "七月（しちがつ）に 夏祭（なつまつ）りが あります。", en: "There is a summer festival in July." }
    ],
    "八": [
      { word: "八時（はちじ）", ja: "電車（でんしゃ）は 八時（はちじ）に 駅（えき）に 着（つ）きます。", en: "The train arrives at the station at 8." },
      { word: "八月（はちがつ）", ja: "八月（はちがつ）は 夏休（なつやす）みで 楽（たの）しいです。", en: "August is fun with summer vacation." }
    ],
    "九": [
      { word: "九時（くじ）", ja: "午前（ごぜん） 九時（くじ）に 授業（じゅぎょう）が 始（はじ）まります。", en: "Class begins at 9 AM." },
      { word: "九月（くがつ）", ja: "九月（くがつ）に 日本（にほん）へ 行（い）きます。", en: "I will go to Japan in September." }
    ],
    "十": [
      { word: "十（じゅう）", ja: "箱（はこ）の 中（なか）に ボールが 十個（じゅっこ） 入（はい）っています。", en: "There are ten balls inside the box." },
      { word: "十月（じゅうがつ）", ja: "十月（じゅうがつ）は 涼（すず）しいです。", en: "October is cool." },
      { word: "十日（とおか）", ja: "来月（らいげつ）の 十日（とおか）に 会（あ）いましょう。", en: "Let's meet on the 10th of next month." }
    ],
    "百": [
      { word: "百（ひゃく）", ja: "百円（ひゃくえん）の ペンを 買（か）いました。", en: "I bought a 100-yen pen." },
      { word: "百人（ひゃくにん）", ja: "百人（ひゃくにん）の 人（ひと）が 集（あつ）まりました。", en: "One hundred people gathered." }
    ],
    "千": [
      { word: "千円（せんえん）", ja: "この 本（ほん）は 千円（せんえん）です。", en: "This book is 1,000 yen." },
      { word: "千人（せんにん）", ja: "この 学校（がっこう）に 千人（せんにん）の 学生（がくせい）が います。", en: "There are 1,000 students at this school." }
    ],
    "万": [
      { word: "一万円（いちまんえん）", ja: "その 靴（くつ）は 一万円（いちまんえん）でした。", en: "Those shoes were 10,000 yen." },
      { word: "三万円（さんまんえん）", ja: "自転車（じてんしゃ）を 三万円（さんまんえん）で 買（か）いました。", en: "I bought a bicycle for 30,000 yen." }
    ],
    "円": [
      { word: "円（えん）", ja: "この 本（ほん）は 五百円（ごひゃくえん）です。", en: "This book is 500 yen." },
      { word: "百円（ひゃくえん）", ja: "この お茶（ちゃ）は 百円（ひゃくえん）です。", en: "This tea is 100 yen." }
    ],
    "年": [
      { word: "今年（ことし）", ja: "今年（ことし） 日本語（にほんご）の 試験（しけん）に 合格（ごうかく）したいです。", en: "I want to pass the Japanese exam this year." },
      { word: "去年（きょねん）", ja: "去年（きょねん） 東京（とうきょう）へ 旅行（りょこう）に 行（い）きました。", en: "I went on a trip to Tokyo last year." },
      { word: "来年（らいねん）", ja: "来年（らいねん） 大学（だいがく）を 卒業（そつぎょう）します。", en: "I will graduate from university next year." }
    ],
    "日": [
      { word: "日曜日（にちようび）", ja: "日曜日（にちようび）に 友達（ともだち）と 買い物（かいもの）に 行（い）きます。", en: "I go shopping with a friend on Sunday." },
      { word: "毎日（まいにち）", ja: "毎日（まいにち） 日本語（にほんご）を 勉強（べんきょう）しています。", en: "I study Japanese every day." },
      { word: "一日（いちにち）", ja: "今日（きょう）は とても 楽（たの）しい 一日（いちにち）でした。", en: "Today was a very fun day." }
    ],
    "月": [
      { word: "月曜日（げつようび）", ja: "月曜日（げつようび）から 金曜日（きんようび）まで 働（はたら）きます。", en: "I work from Monday to Friday." },
      { word: "今月（こんげつ）", ja: "今月（こんげつ）は 仕事（しごと）が 忙（いそが）しいです。", en: "I am busy with work this month." },
      { word: "月（つき）", ja: "今夜（こんや）は 月（つき）が とても きれいです。", en: "The moon is very beautiful tonight." }
    ],
    "火": [
      { word: "火曜日（かようび）", ja: "火曜日（かようび）に 日本語（にほんご）の テストが あります。", en: "There is a Japanese test on Tuesday." },
      { word: "火（ひ）", ja: "料理（りょうり）の あとで、火（ひ）を 消（け）します。", en: "I turn off the stove fire after cooking." }
    ],
    "水": [
      { word: "水曜日（すいようび）", ja: "水曜日（すいようび）は 学校（がっこう）が 休（やす）みです。", en: "School is off on Wednesday." },
      { word: "水（みず）", ja: "冷（つめ）たい 水（みず）を 一杯（いっぱい） 飲（の）みたいです。", en: "I would like to drink a glass of cold water." }
    ],
    "木": [
      { word: "木曜日（もくようび）", ja: "木曜日（もくようび）の 午後（ごご）に 会（あ）いましょう。", en: "Let's meet on Thursday afternoon." },
      { word: "木（き）", ja: "庭（にわ）に 大（おお）きな 木（き）が あります。", en: "There is a big tree in the garden." }
    ],
    "金": [
      { word: "金曜日（きんようび）", ja: "金曜日（きんようび）の 夜（よる）は 外食（がいしょく）します。", en: "I eat out on Friday night." },
      { word: "お金（おかね）", ja: "財布（さいふ）に お金（おかね）が 入（はい）っていません。", en: "There is no money in my wallet." }
    ],
    "土": [
      { word: "土曜日（どようび）", ja: "土曜日（どようび）は 家（いえ）で ゆっくり 休（やす）みます。", en: "I take a good rest at home on Saturday." },
      { word: "お土産（おみやげ）", ja: "旅行（りょこう）の お土産（おみやげ）を 買（か）いました。", en: "I bought souvenirs from the trip." }
    ],
    "人": [
      { word: "日本人（にほんじん）", ja: "田中（たなか）さんは 親切（しんせつ）な 日本人（にほんじん）です。", en: "Tanaka-san is a kind Japanese person." },
      { word: "人（ひと）", ja: "あの人（ひと）は 誰（だれ）ですか？", en: "Who is that person?" },
      { word: "大人（おとな）", ja: "映画（えいが）の チケットは 大人（おとな） 千円（せんえん）です。", en: "Movie tickets are 1,000 yen for adults." }
    ],
    "学": [
      { word: "学校（がっこう）", ja: "毎朝（まいあさ） 八時（はちじ）に 学校（がっこう）へ 行（い）きます。", en: "I go to school at 8 o'clock every morning." },
      { word: "学生（がくせい）", ja: "私（わたし）は 大学（だいがく）の 学生（がくせい）です。", en: "I am a university student." },
      { word: "学ぶ（まなぶ）", ja: "日本（にほん）の 文化（ぶんか）を 学（まな）びたいです。", en: "I want to learn about Japanese culture." }
    ],
    "校": [
      { word: "学校（がっこう）", ja: "この 学校（がっこう）には たくさんの 生徒（せいと）が います。", en: "There are many students in this school." },
      { word: "高校（こうこう）", ja: "弟（おとうと）は 高校（こうこう）に 通（かよ）っています。", en: "My younger brother attends high school." }
    ],
    "先": [
      { word: "先生（せんせい）", ja: "日本語（にほんご）の 先生（せんせい）に 質問（しつもん）しました。", en: "I asked the Japanese teacher a question." },
      { word: "先週（せんしゅう）", ja: "先週（せんしゅう） 京都（きょうと）へ 旅行（りょこう）に 行（い）きました。", en: "I went on a trip to Kyoto last week." },
      { word: "先に（さきに）", ja: "お先（さき）に 失礼（しつれい）します。", en: "Excuse me for leaving ahead of you." }
    ],
    "生": [
      { word: "先生（せんせい）", ja: "とても 優（やさ）しい 先生（せんせい）です。", en: "He is a very kind teacher." },
      { word: "学生（がくせい）", ja: "田中（たなか）さんは 大学（だいがく）の 学生（がくせい）です。", en: "Tanaka-san is a university student." },
      { word: "生まれる（うまれる）", ja: "私（わたし）は 四月（しがつ）に 生（う）まれました。", en: "I was born in April." }
    ],
    "大": [
      { word: "大きい（おおきい）", ja: "公園（こうえん）に 大（おお）きな 木（き）が あります。", en: "There is a big tree in the park." },
      { word: "大学（だいがく）", ja: "東京（とうきょう）の 大学（だいがく）で 勉強（べんきょう）しています。", en: "I study at a university in Tokyo." },
      { word: "大変（たいへん）", ja: "今日（きょう）は 仕事（しごと）が 大変（たいへん）でした。", en: "Work was tough today." }
    ],
    "小": [
      { word: "小さい（ちいさい）", ja: "小（ちい）さな 鳥（とり）が 歌（うた）っています。", en: "A small bird is singing." },
      { word: "小学校（しょうがっこう）", ja: "弟（おとうと）は 小学校（しょうがっこう）に 通（かよ）っています。", en: "My younger brother attends elementary school." }
    ],
    "中": [
      { word: "中（なか）", ja: "かばんの 中（なか）に 本（ほん）が あります。", "en": "There is a book inside the bag." },
      { word: "一日中（いちにちじゅう）", ja: "今日（きょう）は 一日中（いちにちじゅう） 家（いえ）に いました。", "en": "I stayed home all day today." }
    ],
    "国": [
      { word: "外国（がいこく）", ja: "外国（がいこく）へ 旅行（りょこう）に 行（い）きたいです。", en: "I want to travel abroad." },
      { word: "国（くに）", ja: "あなたの 国（くに）は どちらですか？", en: "Which country are you from?" },
      { word: "外国人（がいこくじん）", ja: "クラスに 外国人（がいこくじん）の 友達（ともだち）が います。", en: "I have a foreign friend in my class." }
    ],
    "本": [
      { word: "日本（にほん）", ja: "日本（にほん）の 春（はる）は 桜（さくら）が きれいです。", en: "In Japanese spring, the cherry blossoms are beautiful." },
      { word: "本（ほん）", ja: "図書館（としょかん）で 面白（おもしろ）い 本（ほん）を 借（か）りました。", en: "I borrowed an interesting book at the library." }
    ],
    "何": [
      { word: "何（なに）", ja: "昨日（きのう） 何（なに）を 食（た）べましたか？", en: "What did you eat yesterday?" },
      { word: "何時（なんじ）", ja: "今（いま） 何時（なんじ）ですか？", en: "What time is it now?" },
      { word: "何人（なんにん）", ja: "何人（なんにん）で 来（き）ましたか？", en: "How many people did you come with?" }
    ],
    "時": [
      { word: "時間（じかん）", ja: "映画（えいが）の 始（はじ）まる 時間（じかん）に 間（ま）に合（あ）いました。", en: "I made it in time for the start of the movie." },
      { word: "時々（ときどき）", ja: "時々（ときどき） カフェで 日本語（にほんご）を 勉強（べんきょう）します。", en: "Sometimes I study Japanese at a cafe." }
    ],
    "間": [
      { word: "時間（じかん）", ja: "一時間（いちじかん） 散歩（さんぽ）を しました。", en: "I took a walk for one hour." },
      { word: "間（あいだ）", ja: "銀行（ぎんこう）と 駅（えき）の 間（あいだ）に 本屋（ほんや）が あります。", en: "There is a bookstore between the bank and the station." }
    ],
    "分": [
      { word: "分（ふん / ぷん）", ja: "あと 十（じゅっ）分（ぷん）で 電車（でんしゃ）が 来（き）ます。", en: "The train will arrive in ten minutes." },
      { word: "自分（じぶん）", ja: "自分（じぶん）の 部屋（へや）を 掃除（そうじ）しました。", en: "I cleaned my own room." },
      { word: "分かる（わかる）", ja: "日本語（にほんご）の 意味（いみ）が よく 分（わ）かりました。", en: "I understood the meaning of the Japanese well." }
    ],
    "馬": [
      { word: "馬（うま）", ja: "牧場（ぼくじょう）で 白（しろ）い 馬（うま）を 見（み）ました。", en: "I saw a white horse at the ranch." },
      { word: "乗馬（じょうば）", ja: "週末（しゅうまつ）に 乗馬（じょうば）クラブへ 行（い）きます。", en: "I will go to a horse riding club this weekend." }
    ]
  };

  /**
   * 漢字とレベルに応じた最適な例文を取得する関数
   */
  function formatRubyText(text) {
    if (!text) return "";
    if (text.includes("<ruby>")) return text;
    return text.replace(/([一-龯々仝〆〇ヶ]+)[（\(]([ぁ-んァ-ヶー]+)[）\)]/g, "<ruby>$1<rt>$2</rt></ruby>");
  }

  /**
   * 訓読みの送り仮名表記をきれいに整形する（例: あさ.い -> あさ（い）、-び -> 〜び）
   */
  function formatKunyomi(r) {
    if (!r) return "";
    return r.replace(/\.([ぁ-ん]+)/g, "（$1）").replace(/^-/, "〜").replace(/-$/, "〜");
  }

  function getKanjiExamples(char, level) {
    // 1. プリセット辞書をチェック
    if (PRESET_KANJI_EXAMPLES && PRESET_KANJI_EXAMPLES[char]) {
      return PRESET_KANJI_EXAMPLES[char];
    }

    const results = [];
    const targetLevel = level || 'N5';
    
    // 確実に語彙データベースを取得 (window.JLPT_VOCAB または JLPT_VOCAB)
    const vocabDb = (typeof window !== 'undefined' && window.JLPT_VOCAB) 
      ? window.JLPT_VOCAB 
      : ((typeof JLPT_VOCAB !== 'undefined') ? JLPT_VOCAB : null);

    if (vocabDb) {
      // 優先1: 同一レベルで、漢字を含み例文がある単語
      const sameList = vocabDb[targetLevel] || [];
      for (let i = 0; i < sameList.length; i++) {
        const v = sameList[i];
        if (v.word && v.word.includes(char) && v.examples && v.examples.length > 0) {
          results.push({
            word: `${v.word}${v.reading ? '（' + v.reading + '）' : ''}`,
            ja: v.examples[0].ja,
            en: v.examples[0].en || (v.meanings ? v.meanings.join(', ') : '')
          });
          if (results.length >= 3) break;
        }
      }

      // 優先2: 他のレベルで、漢字を含み例文がある単語
      if (results.length < 2) {
        const otherLevels = ['N5', 'N4', 'N3', 'N2', 'N1'];
        for (let l = 0; l < otherLevels.length; l++) {
          const ol = otherLevels[l];
          if (ol === targetLevel) continue;
          const oList = vocabDb[ol] || [];
          for (let i = 0; i < oList.length; i++) {
            const v = oList[i];
            if (v.word && v.word.includes(char) && v.examples && v.examples.length > 0) {
              results.push({
                word: `${v.word}${v.reading ? '（' + v.reading + '）' : ''}`,
                ja: v.examples[0].ja,
                en: v.examples[0].en || (v.meanings ? v.meanings.join(', ') : '')
              });
              if (results.length >= 3) break;
            }
          }
          if (results.length >= 3) break;
        }
      }

      // 優先3: 例文はないが単語が存在する場合、自然な実践短文を構成
      if (results.length === 0) {
        for (const lvl of ['N5', 'N4', 'N3', 'N2', 'N1']) {
          const lList = vocabDb[lvl] || [];
          for (let i = 0; i < lList.length; i++) {
            const v = lList[i];
            if (v.word && v.word.includes(char)) {
              const r = v.reading ? `（${v.reading}）` : '';
              const m = (v.meanings && v.meanings[0]) || '';
              results.push({
                word: `${v.word}${r}`,
                ja: `日常（にちじょう）会話（かいわ）で「${v.word}${r}」を よく 使（つか）います。`,
                en: m ? `Common expression: "${v.word}" (${m})` : `Useful vocabulary containing "${char}".`
              });
              if (results.length >= 2) break;
            }
          }
          if (results.length >= 2) break;
        }
      }
    }

    // 優先4: 漢字自体の情報から自然な学習例文を生成 (ダミー文は完全撤廃)
    if (results.length === 0) {
      let kObj = null;
      if (typeof window !== 'undefined' && window.JLPT_KANJI_DATA) {
        for (const lvl of ['N5', 'N4', 'N3', 'N2', 'N1']) {
          const found = (window.JLPT_KANJI_DATA[lvl] || []).find(k => k.character === char);
          if (found) { kObj = found; break; }
        }
      }
      if (kObj) {
        const on = (kObj.onyomi && kObj.onyomi[0]) || '';
        const kun = (kObj.kunyomi && kObj.kunyomi[0]) || '';
        const mean = (kObj.meanings && kObj.meanings.slice(0, 2).join(', ')) || '';
        const yomiDisplay = kun ? `（${kun}）` : (on ? `（${on}）` : '');
        results.push({
          word: `${char}${yomiDisplay}`,
          ja: `「${char}」は「${mean || '重要'}」という意味を表す漢字です。`,
          en: `Kanji "${char}" means "${mean}".`
        });
      }
    }

    return results;
  }

  // ============================================================
  // 1. 筆順アニメーション＆コマ送りモーダル (画像2 完全再現)
  // ============================================================
  window.KanjiEngine = {
    fetchStrokes: fetchKanjiStrokes,
    currentAnimTimer: null,
    getExamples: getKanjiExamples,

    goToDailyQuiz(level, day, qIndex = 0) {
      this.closeStrokeModal();
      if (typeof switchWritingTab === 'function') {
        switchWritingTab('quiz');
      }
      setTimeout(() => {
        if (window.MainichiKanjiQuiz) {
          const btn = document.querySelector(`.quiz-top-level-bar .quiz-level-pill[onclick*="${level}"]`);
          if (typeof setWritingQuizLevel === 'function') {
            setWritingQuizLevel(level, btn);
          } else {
            window.MainichiKanjiQuiz.setLevel(level);
          }
          window.MainichiKanjiQuiz.setDay(day);
          if (typeof qIndex === 'number') {
            window.MainichiKanjiQuiz.setQuestion(qIndex);
          }
        }
      }, 50);
    },

    goToKanjiList(char, level) {
      this.closeStrokeModal();
      if (typeof switchWritingTab === 'function') {
        switchWritingTab('list');
      }
      setTimeout(() => {
        if (window.KanjiListEngine) {
          if (level) {
            window.KanjiListEngine.setLevel(level);
          }
          if (char) {
            window.KanjiListEngine.onSearch(char);
          }
        }
      }, 50);
    },

    async openStrokeModal(char, extraInfo = {}) {
      const old = document.getElementById('kanji-stroke-modal-overlay');
      if (old) old.remove();

      let data = await fetchKanjiStrokes(char);
      // 1. 正規の漢字データベースから完全かつ正確な情報を最優先取得（ダミー情報や外部汚染を完全排除）
      let canonical = null;
      if (typeof window !== 'undefined' && window.JLPT_KANJI_DATA) {
        for (const lvl of ['N5', 'N4', 'N3', 'N2', 'N1']) {
          const found = (window.JLPT_KANJI_DATA[lvl] || []).find(k => k.character === char);
          if (found) { canonical = found; break; }
        }
      }
      let kObj = canonical ? Object.assign({}, extraInfo, canonical) : (extraInfo || {});
      const strokesCount = (canonical && canonical.strokes) || (data && data.strokesCount) || (extraInfo.strokes) || 1;
      const isKana = /[\u3040-\u309F\u30A0-\u30FF]/.test(char);
      const lvl = (canonical && canonical.level) || kObj.level || (window.KanjiListEngine ? window.KanjiListEngine.currentLevel : 'N5');
      const lvlBadge = isKana ? (char >= '\u30a0' ? 'カタカナ' : 'ひらがな') : `JLPT ${lvl}`;
      const onList = kObj.onyomi || [];
      const kunList = kObj.kunyomi || [];
      const meanList = kObj.meanings || [];
      const onStr = onList.length > 0 ? onList.join('、') : '—';
      const kunStr = kunList.length > 0 ? kunList.map(formatKunyomi).join('、') : '—';
      const meanStr = meanList.length > 0 ? meanList.join(', ') : '—';

      const examples = getKanjiExamples(char, lvl);

      const overlay = document.createElement('div');
      overlay.id = 'kanji-stroke-modal-overlay';
      overlay.className = 'kanji-stroke-modal-overlay';
      overlay.onclick = (e) => { if (e.target === overlay) KanjiEngine.closeStrokeModal(); };

      const isSavedInMylist = (typeof window !== 'undefined' && window.UserProgress && typeof window.UserProgress.isVocabSaved === 'function')
        ? window.UserProgress.isVocabSaved(char)
        : false;
      const kanjiMylistPayload = {
        word: char,
        reading: [onStr !== '—' ? onStr : '', kunStr !== '—' ? kunStr : ''].filter(Boolean).join(' / ') || (kObj.romaji || char),
        meaning: meanStr !== '—' ? meanStr : char,
        level: lvlBadge,
        exampleJa: (examples && examples[0] && examples[0].ja) ? examples[0].ja : '',
        exampleNative: (examples && examples[0] && examples[0].en) ? examples[0].en : '',
        source: 'writing'
      };
      this._currentModalMylistPayload = kanjiMylistPayload;

      overlay.innerHTML = `
        <div class="kanji-modal-box">
          <div class="kanji-modal-header">
            <div class="kanji-modal-title-group">
              <span class="kanji-char-badge">${char}</span>
              <div style="display:flex; flex-direction:column; gap:2px;">
                <div style="display:flex; align-items:center; gap:6px;">
                  <span class="kanji-stroke-badge">${strokesCount}画</span>
                  <span style="background:#EEF2F8; color:#283655; font-weight:800; font-size:0.75rem; padding:2px 8px; border-radius:6px; border:1px solid #D9DFEA;">${lvlBadge}</span>
                </div>
                <div style="font-size:0.78rem; color:#52627A; max-width:240px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${meanStr}</div>
              </div>
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <button id="kanji-modal-mylist-btn" type="button" onclick="KanjiEngine.toggleModalMylist()" style="background:${isSavedInMylist ? '#283655' : '#EEF2F8'}; color:${isSavedInMylist ? '#FFFFFF' : '#283655'}; border:1px solid ${isSavedInMylist ? '#283655' : '#D9DFEA'}; padding:5px 11px; border-radius:8px; font-size:0.78rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                ${isSavedInMylist ? '★ マイリスト済' : '☆ マイリスト'}
              </button>
              <button class="kanji-modal-close-btn" onclick="KanjiEngine.closeStrokeModal()">✕</button>
            </div>
          </div>

          <div class="kanji-modal-body" style="padding:16px 20px 24px; display:flex; flex-direction:column; gap:16px;">
            ${kObj.dailyQuizRef ? `
              <!-- 毎日漢字書き取りテストとの連動案内バナー -->
              <div style="background:#EEF2F8; border:1.5px solid #C5D2E4; border-radius:12px; padding:10px 14px; display:flex; align-items:center; justify-content:space-between; gap:10px;">
                <div style="font-size:0.82rem; color:#283655;">
                  <span style="font-weight:800; background:#283655; color:#FFFFFF; padding:2px 7px; border-radius:5px; margin-right:4px;">テスト連動</span>
                  毎日漢字書き取りテストで出題中
                  <div style="font-size:0.75rem; color:#52627A; margin-top:2px;">
                    出題単語: <span style="font-weight:700; color:#1E1F26;">${kObj.dailyQuizRef.word}</span> （${kObj.dailyQuizRef.reading}）
                  </div>
                </div>
                <button onclick="KanjiEngine.goToDailyQuiz('${kObj.dailyQuizRef.level}', ${kObj.dailyQuizRef.day}, ${kObj.dailyQuizRef.qIndex})" style="background:#283655; color:white; border:none; border-radius:8px; padding:7px 12px; font-weight:800; font-size:0.78rem; cursor:pointer; white-space:nowrap;">
                  テストへ ▶
                </button>
              </div>
            ` : ''}

            <!-- 田字格アニメーション (240px) -->
            <div style="display:flex; flex-direction:column; align-items:center; gap:10px;">
              <div class="kanji-stage-box" id="kanji-modal-stage"></div>

              <!-- コントロールバー -->
              <div class="kanji-controls-bar">
                <button class="kanji-play-btn" onclick="KanjiEngine.replayAnimation('${char}')">▶ もういちど</button>
                <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; font-size:0.82rem; color:#52627A; font-weight:700;">
                  <input type="checkbox" id="kanji-slow-toggle" onchange="KanjiEngine.replayAnimation('${char}')"> ゆっくり
                </label>
                <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; font-size:0.82rem; color:#52627A; font-weight:700;">
                  <input type="checkbox" id="kanji-numbers-toggle" checked onchange="KanjiEngine.toggleNumbers()"> 番号
                </label>
                <button class="kanji-btn-trace-mode" id="btn-toggle-trace" onclick="KanjiEngine.toggleTrace('${char}')">なぞり練習</button>
              </div>
            </div>

            <!-- 1画ごとのコマ送りグリッド (新画ローズ #E11D48 × 既出濃紺 #283655) -->
            <div>
              <div style="font-size:0.78rem; font-weight:800; color:#52627A; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
                <span>筆順ステップ</span>
                <span style="color:#E11D48;">● 新しく書く画</span>
              </div>
              <div class="kanji-step-grid" id="kanji-modal-step-grid"></div>
            </div>

            <!-- 音読み・訓読み・意味の詳しい表示 -->
            <div class="kanji-detail-info-strip">
              <div class="kanji-detail-row">
                <span class="kanji-detail-label on">音読み</span>
                <span class="kanji-detail-value" style="color:#9F1239;">${onStr}</span>
              </div>
              <div class="kanji-detail-row">
                <span class="kanji-detail-label kun">訓読み</span>
                <span class="kanji-detail-value" style="color:#283655;">${kunStr}</span>
              </div>
              <div class="kanji-detail-row">
                <span class="kanji-detail-label mean">英語の意味</span>
                <span class="kanji-detail-value">${meanStr}</span>
              </div>
            </div>

            <!-- レベルに合わせた例文セクション -->
            <div class="kanji-examples-section">
              <div class="kanji-examples-header">
                <span>【${lvl}】の言葉・使い方例文</span>
                <span style="font-size:0.75rem; font-weight:700; color:#52627A;">${examples.length}件</span>
              </div>
              ${examples.map(ex => {
                const plainJa = (ex.ja || "")
                  .replace(/<rt>.*?<\/rt>/g, "")
                  .replace(/<[^>]+>/g, "")
                  .replace(/[（\(][ぁ-んァ-ヶー]+[）\)]/g, "")
                  .replace(/\s+/g, "");
                const escapedJa = plainJa.replace(/'/g, "\\x27").replace(/"/g, "&quot;");
                const rubyJa = formatRubyText(ex.ja);
                const rubyWord = formatRubyText(ex.word);
                return `
                  <div class="kanji-example-card">
                    <div class="kanji-example-word-row">
                      <span class="kanji-example-word">${rubyWord}</span>
                      <button class="kanji-example-audio-btn" onclick="playGoogleTTS('${escapedJa}')" title="音声を聴く">
                        🔊 発音
                      </button>
                    </div>
                    <div class="kanji-example-ja">${rubyJa}</div>
                    ${ex.en ? `<div class="kanji-example-en">${ex.en}</div>` : ""}
                  </div>
                `;
              }).join("")}
            </div>

            <div class="kanji-credits-note" style="text-align:center; font-size:0.72rem; color:#94A3B8; margin-top:4px;">
              筆順データ : KanjiVG (CC BY-SA 3.0) ｜ JLPT総合学習プラットフォーム
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);

      if (data) {
        this.renderStage(data);
        this.renderStepGrid(data);
      } else {
        const stage = document.getElementById('kanji-modal-stage');
        if (stage) stage.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;font-size:3.5rem;color:#1E1F26;font-family:'Klee One', serif;">${char}</div>`;
      }
    },

    toggleModalMylist() {
      const payload = this._currentModalMylistPayload;
      if (!payload || typeof UserProgress === 'undefined') return;
      const btn = document.getElementById('kanji-modal-mylist-btn');
      const already = UserProgress.isVocabSaved ? UserProgress.isVocabSaved(payload.word) : false;
      if (already) {
        UserProgress.removeSavedVocab(payload.word);
        if (btn) {
          btn.textContent = '☆ マイリスト';
          btn.style.background = '#EEF2F8';
          btn.style.color = '#283655';
          btn.style.borderColor = '#D9DFEA';
        }
      } else {
        UserProgress.addSavedVocab(payload);
        if (btn) {
          btn.textContent = '★ マイリスト済';
          btn.style.background = '#283655';
          btn.style.color = '#FFFFFF';
          btn.style.borderColor = '#283655';
        }
      }
      if (typeof updateUnifiedMylistTabCounts === 'function') updateUnifiedMylistTabCounts();
    },

    closeStrokeModal() {
      const overlay = document.getElementById('kanji-stroke-modal-overlay');
      if (overlay) overlay.remove();
      if (this.currentAnimTimer) cancelAnimationFrame(this.currentAnimTimer);
    },

    replayAnimation(char, stageId = 'kanji-modal-stage', slowToggleId = 'kanji-slow-toggle', numToggleId = 'kanji-numbers-toggle') {
      const data = KANJI_CACHE[char];
      if (data) this.renderStage(data, stageId, slowToggleId, numToggleId);
    },

    toggleNumbers(stageId = 'kanji-modal-stage', numToggleId = 'kanji-numbers-toggle') {
      const checked = document.getElementById(numToggleId)?.checked;
      const g = document.getElementById(`${stageId}-numbers-layer`) || document.getElementById('kvg-numbers-layer');
      if (g) g.style.display = checked ? 'block' : 'none';
    },

    toggleTrace(char, stageId = 'kanji-modal-stage', btnId = 'btn-toggle-trace') {
      const stage = document.getElementById(stageId);
      const data = KANJI_CACHE[char];
      const btn = document.getElementById(btnId);
      if (!stage || !data) return;

      const isTracing = stage.classList.contains('tracing-on');
      const isKanaStudio = (stageId === 'kana-trace-stage' || stageId === 'kana-trace-stage-2');
      const tools = document.getElementById(isKanaStudio ? 'kana-trace-draw-tools' : 'kanji-trace-tools');

      if (isTracing) {
        stage.classList.remove('tracing-on');
        if (btn && stageId !== 'kana-trace-stage-2') btn.textContent = "なぞり練習";
        if (tools && stageId !== 'kana-trace-stage-2') tools.style.display = 'none';
        this.renderStage(data, stageId, isKanaStudio ? 'kana-slow-toggle' : 'kanji-slow-toggle', isKanaStudio ? 'kana-numbers-toggle' : 'kanji-numbers-toggle');
      } else {
        stage.classList.add('tracing-on');
        if (btn && stageId !== 'kana-trace-stage-2') btn.textContent = "▶ お手本に戻る";
        if (tools && stageId !== 'kana-trace-stage-2') tools.style.display = 'flex';
        this.startTrace(stage, data);
      }
    },

    startTrace(container, data) {
      container.innerHTML = '';
      const size = data.size || GRID;

      const ghostSvg = svgEl("svg", {
        viewBox: `0 0 ${size} ${size}`,
        style: "position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:1;"
      });
      ghostSvg.appendChild(makeTianGridGuidelines(size));
      const strokeW = getInkWidth(data.strokesCount);
      data.paths.forEach(p => {
        ghostSvg.appendChild(svgEl("path", {
          d: p, fill: "none", stroke: "#CBD5E1",
          "stroke-width": strokeW, "stroke-linecap": "round", "stroke-linejoin": "round"
        }));
      });
      container.appendChild(ghostSvg);

      const canvas = document.createElement('canvas');
      const w = container.clientWidth || 220;
      const h = container.clientHeight || 220;
      canvas.width = w * window.devicePixelRatio;
      canvas.height = h * window.devicePixelRatio;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      canvas.style.position = "absolute";
      canvas.style.inset = "0";
      canvas.style.zIndex = "2";
      canvas.style.touchAction = "none";
      canvas.style.cursor = "crosshair";
      container.appendChild(canvas);

      const ctx = canvas.getContext('2d');
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1E1F26';
      ctx.lineWidth = 6;

      canvas._history = [];
      let currentStroke = [];
      let drawing = false;

      const getPos = (e) => {
        const rect = canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
      };

      canvas.onpointerdown = (e) => {
        canvas.setPointerCapture(e.pointerId);
        drawing = true;
        currentStroke = [];
        const p = getPos(e);
        currentStroke.push(p);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
      };

      canvas.onpointermove = (e) => {
        if (!drawing) return;
        const p = getPos(e);
        currentStroke.push(p);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      };

      const stop = () => {
        if (!drawing) return;
        drawing = false;
        if (currentStroke.length > 0) {
          canvas._history.push([...currentStroke]);
        }
      };

      canvas.onpointerup = stop;
      canvas.onpointercancel = stop;

      container._canvas = canvas;
      container._clear = () => {
        canvas._history = [];
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      };
      container._undo = () => {
        if (!canvas._history || canvas._history.length === 0) return;
        canvas._history.pop();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#1E1F26';
        ctx.lineWidth = 6;
        canvas._history.forEach(stroke => {
          if (stroke.length === 0) return;
          ctx.beginPath();
          ctx.moveTo(stroke[0].x, stroke[0].y);
          for (let i = 1; i < stroke.length; i++) {
            ctx.lineTo(stroke[i].x, stroke[i].y);
          }
          ctx.stroke();
        });
      };
    },

    renderStage(data, stageId = 'kanji-modal-stage', slowToggleId = 'kanji-slow-toggle', numToggleId = 'kanji-numbers-toggle') {
      const stage = document.getElementById(stageId);
      if (!stage) return;
      stage.innerHTML = '';
      stage.classList.remove('tracing-on');

      const isSlow = document.getElementById(slowToggleId)?.checked;
      const showNums = document.getElementById(numToggleId)?.checked ?? true;

      const size = data.size || GRID;
      const svg = svgEl("svg", { viewBox: `0 0 ${size} ${size}`, style: "width:100%; height:100%;" });
      svg.appendChild(makeTianGridGuidelines(size));

      const strokeW = getInkWidth(data.strokesCount);
      // アニメーション②: うすい下敷きガイド(#E2E8F0)の上に、いま書く画＝ローズ(#E11D48) → 完了画＝濃紺(#283655)
      const ghostG = svgEl("g", { opacity: "1" });
      data.paths.forEach((d) => {
        ghostG.appendChild(svgEl("path", {
          d: d,
          fill: "none",
          stroke: "#E2E8F0",
          "stroke-width": strokeW,
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        }));
      });
      svg.appendChild(ghostG);

      const pathNodes = [];
      data.paths.forEach((d) => {
        const p = svgEl("path", {
          d: d,
          fill: "none",
          stroke: "#E11D48",
          "stroke-width": strokeW,
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        });
        svg.appendChild(p);
        pathNodes.push(p);
      });

      const numG = svgEl("g", { id: `${stageId}-numbers-layer`, style: `display:${showNums ? 'block' : 'none'};` });
      if (data.nums) {
        data.nums.forEach(([x, y], i) => {
          const t = svgEl("text", {
            x: x, y: y,
            fill: "#43587D",
            "font-size": "9",
            "font-weight": "bold",
            "font-family": "sans-serif",
            opacity: "0.9"
          });
          t.textContent = i + 1;
          numG.appendChild(t);
        });
      }
      svg.appendChild(numG);
      stage.appendChild(svg);

      this.animatePaths(pathNodes, isSlow ? 750 : 380, stageId);
    },

    animatePaths(paths, durationPerStroke, stageId = 'kanji-modal-stage') {
      if (!this.currentAnimTimers) this.currentAnimTimers = {};
      if (this.currentAnimTimers[stageId]) {
        cancelAnimationFrame(this.currentAnimTimers[stageId]);
      }

      const lengths = paths.map(p => {
        const l = p.getTotalLength();
        p.style.strokeDasharray = l;
        p.style.strokeDashoffset = l;
        p.setAttribute("stroke", "#E11D48");
        return l;
      });

      let currentIdx = 0;
      let startTime = null;

      const step = (timestamp) => {
        if (!startTime) startTime = timestamp;
        const elapsed = timestamp - startTime;
        const progress = Math.min(1, elapsed / durationPerStroke);

        const curPath = paths[currentIdx];
        const curLen = lengths[currentIdx];
        curPath.setAttribute("stroke", "#E11D48");
        curPath.style.strokeDashoffset = curLen * (1 - progress);

        if (progress < 1) {
          this.currentAnimTimers[stageId] = requestAnimationFrame(step);
        } else {
          curPath.style.strokeDashoffset = 0;
          curPath.setAttribute("stroke", "#283655");
          currentIdx++;
          if (currentIdx < paths.length) {
            startTime = null;
            this.currentAnimTimers[stageId] = requestAnimationFrame(step);
          }
        }
      };

      this.currentAnimTimers[stageId] = requestAnimationFrame(step);
    },

    renderStepGrid(data, gridId = 'kanji-modal-step-grid') {
      const grid = document.getElementById(gridId);
      if (!grid) return;
      grid.innerHTML = '';

      const size = data.size || GRID;
      const strokeW = getInkWidth(data.strokesCount);

      data.paths.forEach((_, stepIdx) => {
        const cell = document.createElement('div');
        cell.className = 'kanji-step-cell';

        const numTag = document.createElement('span');
        numTag.className = 'kanji-step-num';
        numTag.textContent = stepIdx + 1;
        cell.appendChild(numTag);

        const svg = svgEl("svg", { viewBox: `0 0 ${size} ${size}`, style: "width:100%; height:100%;" });
        svg.appendChild(makeTianGridGuidelines(size));

        for (let i = 0; i <= stepIdx; i++) {
          const isLatest = (i === stepIdx);
          svg.appendChild(svgEl("path", {
            d: data.paths[i],
            fill: "none",
            stroke: isLatest ? "#E11D48" : "#283655",
            "stroke-width": isLatest ? strokeW * 1.15 : strokeW,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
          }));
        }

        cell.appendChild(svg);
        grid.appendChild(cell);
      });
    }
  };

  // ============================================================
  // 2. 毎日漢字スタイル 手書きテスト (写真 media_1789917012981.png 完全再現)
  //    N5〜N1対応・縦インデックス・まいにち10問ずつ
  // ============================================================
  window.MainichiKanjiQuiz = {
    currentLevel: 'N1',
    currentDay: 1,
    currentIndexInDay: 0,
    canvasHistory: [],

    getLevelData() {
      if (window.JLPT_DAILY_KANJI_DATA && window.JLPT_DAILY_KANJI_DATA[this.currentLevel]) {
        return window.JLPT_DAILY_KANJI_DATA[this.currentLevel];
      }
      return null;
    },

    getDays() {
      const lvlData = this.getLevelData();
      if (lvlData && Array.isArray(lvlData.days) && lvlData.days.length > 0) {
        return lvlData.days;
      }
      // Fallback for standalone legacy questions
      const all = window.KANJI_QUIZ_DATA || [];
      const filtered = all.filter(q => q.level === this.currentLevel);
      const fallbackList = filtered.length > 0 ? filtered : all;
      const chunks = [];
      for (let i = 0; i < fallbackList.length; i += 10) {
        chunks.push({
          day: Math.floor(i / 10) + 1,
          label: `Day ${Math.floor(i / 10) + 1}`,
          count: Math.min(10, fallbackList.length - i),
          questions: fallbackList.slice(i, i + 10)
        });
      }
      return chunks;
    },

    getCurrentDayQuestions() {
      const days = this.getDays();
      if (!days || days.length === 0) return [];
      const found = days.find(d => d.day === this.currentDay);
      return (found && found.questions) || (days[0] && days[0].questions) || [];
    },

    init(containerId, level = 'N1', day = 1) {
      this.containerId = containerId;
      this.currentLevel = level;
      this.currentDay = day;
      this.currentIndexInDay = 0;
      this.render();
    },

    setLevel(level) {
      this.currentLevel = level;
      this.currentDay = 1;
      this.currentIndexInDay = 0;
      this.render();
    },

    setDay(day) {
      this.currentDay = day;
      this.currentIndexInDay = 0;
      this.render();
      // Smooth scroll active day item in sidebar
      setTimeout(() => {
        const activeItem = document.querySelector('.mainichi-day-item.active');
        if (activeItem) activeItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }, 50);
    },

    setQuestion(idx) {
      const questions = this.getCurrentDayQuestions();
      if (idx >= 0 && idx < questions.length) {
        this.currentIndexInDay = idx;
        this.render();
      }
    },

    render() {
      const container = document.getElementById(this.containerId);
      if (!container) return;

      const lvlData = this.getLevelData();
      const days = this.getDays();
      const questions = this.getCurrentDayQuestions();

      if (days.length === 0 || questions.length === 0) {
        container.innerHTML = '<div style="padding:40px; text-align:center; color:#64748B;">クイズデータがありません。</div>';
        return;
      }

      if (this.currentIndexInDay >= questions.length) {
        this.currentIndexInDay = 0;
      }

      const q = questions[this.currentIndexInDay];
      const sentenceHtml = q.questionSentence.replace(
        `{${q.targetKana}}`,
        `<span class="mainichi-target-kana">${q.targetKana}</span>`
      );

      const isFirstQ = (this.currentIndexInDay === 0 && this.currentDay === 1);
      const isLastQInDay = (this.currentIndexInDay === questions.length - 1);
      const isLastDay = (this.currentDay >= days.length);

      // Clean speech text (prefer fullSentence for natural Japanese pronunciation)
      const cleanSent = (q.fullSentence || q.questionSentence.replace(/{|}/g, '')).replace(/[\r\n]+/g, ' ');
      const cleanWord = (q.fullWord || q.kanji || '').replace(/[\r\n]+/g, ' ');

      container.innerHTML = `
        <div class="mainichi-quiz-layout">
          <!-- 縦インデックス サイドバー (Day 1〜Day 30) -->
          <div class="mainichi-day-index-sidebar">
            <div class="mainichi-day-sidebar-title">
              <span>📅 Day 選択</span>
              <span style="font-size:0.75rem; color:#64748B;">全${days.length}日 (${lvlData ? lvlData.totalQuestions : questions.length}問)</span>
            </div>
            <div class="mainichi-day-list" id="mainichi-day-list">
              ${days.map(d => `
                <button class="mainichi-day-item ${d.day === this.currentDay ? 'active' : ''}" onclick="MainichiKanjiQuiz.setDay(${d.day})">
                  <span>${d.label}</span>
                  <span class="mainichi-day-badge">${d.count || d.questions.length}問</span>
                </button>
              `).join('')}
            </div>
          </div>

          <!-- 右側メインクイズエリア -->
          <div class="mainichi-quiz-main">
            <!-- 10問クイックジャンプバー -->
            <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:12px; background:#FFFFFF; padding:9px 14px; border-radius:12px; border:1px solid #D9DFEA;">
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-weight:800; font-size:0.94rem; color:#283655;">【${this.currentLevel}】Day ${this.currentDay}</span>
                <span style="font-size:0.8rem; color:#52627A;">全${questions.length}問</span>
              </div>
              <div class="mainichi-q-pills">
                ${questions.map((_, i) => `
                  <button class="mainichi-q-pill ${i === this.currentIndexInDay ? 'active' : ''}" onclick="MainichiKanjiQuiz.setQuestion(${i})" title="第 ${i + 1} 問へ">
                    ${i + 1}
                  </button>
                `).join('')}
              </div>
            </div>

            <!-- クイズカード (Theme A) -->
            <div class="mainichi-quiz-card" style="margin:0; max-width:100%;">
              <!-- 問題行 -->
              <div class="mainichi-question-row">
                <div class="mainichi-sentence">
                  <span style="font-weight:800; color:#283655; margin-right:4px;">${this.currentIndexInDay + 1}.</span>
                  <span>${sentenceHtml}</span>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <button onclick="playGoogleTTS('${cleanSent.replace(/'/g, "\\'")}')" title="Google音声で問題文を聞く" style="background:#EEF2F8; border:1px solid #D9DFEA; border-radius:8px; font-size:1rem; cursor:pointer; padding:4px 9px; color:#283655; display:inline-flex; align-items:center;">
                    🔊
                  </button>
                  <button class="mainichi-bookmark-btn ${typeof UserProgress !== 'undefined' && UserProgress.isVocabSaved && UserProgress.isVocabSaved(q.kanji) ? 'saved' : ''}" id="btn-quiz-bookmark" onclick="MainichiKanjiQuiz.toggleBookmark()" title="マイリストに保存 / 解除">
                    🔖
                  </button>
                </div>
              </div>

              <!-- 解答ボタン -->
              <button class="mainichi-btn-answer" id="mainichi-btn-answer" onclick="MainichiKanjiQuiz.toggleAnswer()">
                解答を見る
              </button>

              <!-- 白紙の手書きキャンバス枠 -->
              <div class="mainichi-canvas-frame">
                <canvas class="mainichi-canvas" id="mainichi-writing-canvas"></canvas>
              </div>

              <!-- キャンバス下ツールバー -->
              <div class="mainichi-canvas-toolbar">
                <div class="mainichi-tools-left">
                  <button class="mainichi-square-btn" title="全て消去" onclick="MainichiKanjiQuiz.clearCanvas()">✕</button>
                  <button class="mainichi-square-btn" title="1画戻す" onclick="MainichiKanjiQuiz.undoCanvas()">↺</button>
                  <button class="mainichi-pill-close-btn" onclick="MainichiKanjiQuiz.hideAnswer()">＾ 閉じる</button>
                </div>
                <div style="font-size:0.84rem; font-weight:700; color:#52627A;">
                  第 ${this.currentIndexInDay + 1} / ${questions.length} 問
                </div>
              </div>

              <!-- ナビゲーションバー (前へ・次へ) -->
              <div class="mainichi-nav-bar">
                <button class="mainichi-nav-btn" onclick="MainichiKanjiQuiz.prev()" ${isFirstQ ? 'disabled' : ''}>
                  ◀ 前の問題
                </button>
                <button class="mainichi-nav-btn" onclick="MainichiKanjiQuiz.next()">
                  ${isLastQInDay ? (isLastDay ? '全問達成！' : '次のDay (' + (this.currentDay + 1) + ') へ ▶') : '次の問題 ▶'}
                </button>
              </div>

              <!-- 解答展開パネル -->
              <div class="mainichi-answer-panel" id="mainichi-answer-panel" style="margin-top:16px; margin-bottom:0;">
                <div class="mainichi-answer-head">
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span class="mainichi-ans-kanji">${q.kanji}</span>
                    <span class="mainichi-ans-reading">（${q.reading}）</span>
                    <button onclick="playGoogleTTS('${cleanWord.replace(/'/g, "\\'")}')" title="単語の音声を聞く" style="background:#EEF2F8; border:1px solid #D9DFEA; border-radius:6px; font-size:0.95rem; cursor:pointer; padding:2px 8px; color:#283655;">
                      🔊
                    </button>
                  </div>
                  <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <button class="mainichi-stroke-modal-btn" onclick="KanjiEngine.openStrokeModal('${q.kanji[0]}')">
                      筆順・書き順を見る
                    </button>
                    <button class="mainichi-stroke-modal-btn" onclick="KanjiEngine.goToKanjiList('${q.kanji[0]}', '${this.currentLevel}')">
                      JLPT漢字リストで確認
                    </button>
                  </div>
                </div>
                <div class="mainichi-ans-expl">${q.explanation || ''}</div>

                <!-- 例文（ふりがな付き） -->
                <div class="mainichi-example-card" style="background:#FFFFFF; border:1px solid #D9DFEA; border-radius:10px; padding:12px 14px; margin:12px 0 14px;">
                  <div style="font-size:0.8rem; font-weight:800; color:#283655; margin-bottom:6px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                    <span>例文</span>
                    <button onclick="playGoogleTTS('${(q.fullSentence || cleanSent).replace(/'/g, "\\'")}')" title="例文の音声を再生" style="background:#EEF2F8; border:1px solid #D9DFEA; border-radius:6px; font-size:0.82rem; padding:2px 9px; color:#283655; font-weight:700; cursor:pointer;">
                      🔊 例文を聞く
                    </button>
                  </div>
                  <div style="font-size:1.12rem; font-weight:600; color:#1E1F26; line-height:2.0; margin-bottom:6px;">
                    ${q.rubySentence || q.fullSentence || cleanSent}
                  </div>
                  ${q.translation ? `
                    <div style="font-size:0.86rem; color:#52627A; border-top:1px dashed #D9DFEA; padding-top:6px; margin-top:4px;">
                      <span style="font-weight:700; color:#52627A;">訳:</span> ${q.translation}
                    </div>
                  ` : ''}
                </div>

                <div class="mainichi-self-check-bar">
                  <button class="btn-check-ok" onclick="MainichiKanjiQuiz.mark(true)">⭕ 正解した</button>
                  <button class="btn-check-ng" onclick="MainichiKanjiQuiz.mark(false)">❌ まちがえた（復習に追加）</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      this.setupCanvas();
    },

    setupCanvas() {
      const cvs = document.getElementById('mainichi-writing-canvas');
      if (!cvs) return;

      const container = cvs.parentElement;
      const w = container.clientWidth || 600;
      const h = 260;

      cvs.width = w * window.devicePixelRatio;
      cvs.height = h * window.devicePixelRatio;
      cvs.style.width = w + "px";
      cvs.style.height = h + "px";

      const ctx = cvs.getContext('2d');
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 6.5;

      this.canvasHistory = [];
      let currentStroke = [];
      let drawing = false;

      const getPos = (e) => {
        const rect = cvs.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
      };

      cvs.onpointerdown = (e) => {
        cvs.setPointerCapture(e.pointerId);
        drawing = true;
        currentStroke = [];
        const p = getPos(e);
        currentStroke.push(p);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
      };

      cvs.onpointermove = (e) => {
        if (!drawing) return;
        const p = getPos(e);
        currentStroke.push(p);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      };

      const stop = () => {
        if (!drawing) return;
        drawing = false;
        if (currentStroke.length > 0) this.canvasHistory.push([...currentStroke]);
      };

      cvs.onpointerup = stop;
      cvs.onpointercancel = stop;
    },

    clearCanvas() {
      const cvs = document.getElementById('mainichi-writing-canvas');
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      this.canvasHistory = [];
    },

    undoCanvas() {
      const cvs = document.getElementById('mainichi-writing-canvas');
      if (!cvs || this.canvasHistory.length === 0) return;
      this.canvasHistory.pop();

      const ctx = cvs.getContext('2d');
      ctx.clearRect(0, 0, cvs.width, cvs.height);

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 6.5;

      this.canvasHistory.forEach(stroke => {
        if (stroke.length === 0) return;
        ctx.beginPath();
        ctx.moveTo(stroke[0].x, stroke[0].y);
        for (let i = 1; i < stroke.length; i++) {
          ctx.lineTo(stroke[i].x, stroke[i].y);
        }
        ctx.stroke();
      });
    },

    toggleAnswer() {
      const panel = document.getElementById('mainichi-answer-panel');
      if (!panel) return;
      const isNone = (panel.style.display === 'none' || !panel.style.display);
      panel.style.display = isNone ? 'block' : 'none';
    },

    hideAnswer() {
      const panel = document.getElementById('mainichi-answer-panel');
      if (panel) panel.style.display = 'none';
    },

    buildMylistPayload(q) {
      return {
        word: q.kanji,
        reading: q.reading || '',
        meaning: q.meaning || q.explanation || (q.targetKana ? `${q.targetKana}（${q.reading || ''}）` : q.kanji),
        level: q.level || this.currentLevel || 'ライティング',
        exampleJa: q.rubySentence || q.fullSentence || '',
        exampleNative: q.translation || '',
        source: 'writing'
      };
    },

    mark(isCorrect) {
      const questions = this.getCurrentDayQuestions();
      const q = questions[this.currentIndexInDay];
      if (!isCorrect) {
        if (typeof UserProgress !== 'undefined') {
          UserProgress.addSavedVocab(this.buildMylistPayload(q));
          if (typeof updateUnifiedMylistTabCounts === 'function') updateUnifiedMylistTabCounts();
          alert(`「${q.kanji}」をマイリスト（復習リスト）に追加しました！`);
        }
      } else {
        alert("正解！よくできました！");
      }
      this.next();
    },

    toggleBookmark() {
      const questions = this.getCurrentDayQuestions();
      const q = questions[this.currentIndexInDay];
      if (!q || typeof UserProgress === 'undefined') return;
      const btn = document.getElementById('btn-quiz-bookmark');
      const isSaved = UserProgress.isVocabSaved ? UserProgress.isVocabSaved(q.kanji) : false;
      if (isSaved) {
        UserProgress.removeSavedVocab(q.kanji);
        if (btn) btn.classList.remove('saved');
        if (typeof updateUnifiedMylistTabCounts === 'function') updateUnifiedMylistTabCounts();
        alert(`「${q.kanji}」をマイリストから解除しました。`);
      } else {
        UserProgress.addSavedVocab(this.buildMylistPayload(q));
        if (btn) btn.classList.add('saved');
        if (typeof updateUnifiedMylistTabCounts === 'function') updateUnifiedMylistTabCounts();
        alert(`「${q.kanji}」をマイリストに保存しました！`);
      }
    },

    next() {
      const questions = this.getCurrentDayQuestions();
      const days = this.getDays();

      if (this.currentIndexInDay < questions.length - 1) {
        this.currentIndexInDay++;
        this.render();
      } else if (this.currentDay < days.length) {
        this.setDay(this.currentDay + 1);
      } else {
        alert("おめでとうございます！全30日分の漢字テストを修了しました！🎊");
      }
    },

    prev() {
      if (this.currentIndexInDay > 0) {
        this.currentIndexInDay--;
        this.render();
      } else if (this.currentDay > 1) {
        this.currentDay--;
        const prevQuestions = this.getCurrentDayQuestions();
        this.currentIndexInDay = Math.max(0, prevQuestions.length - 1);
        this.render();
      }
    }
  };

  // ============================================================
  // 3. JLPT漢字リスト (レベル別: N5 / N4 / N3)
  // ============================================================
  window.KanjiListEngine = {
    currentLevel: 'N1',
    currentSearch: '',

    init(containerId, level = 'N1') {
      this.containerId = containerId;
      this.currentLevel = level;
      this.render();
    },

    setLevel(level, btnEl) {
      this.currentLevel = level;
      if (btnEl && btnEl.parentElement) {
        btnEl.parentElement.querySelectorAll('.quiz-level-pill').forEach(b => b.classList.remove('active'));
        btnEl.classList.add('active');
      }
      this.render();
    },

    onSearch(val) {
      this.currentSearch = (val || '').trim().toLowerCase();
      this.render();
    },

    render() {
      const container = document.getElementById(this.containerId);
      if (!container) return;

      const allData = window.JLPT_KANJI_DATA || {};
      let list = allData[this.currentLevel] || [];

      if (this.currentSearch) {
        const query = this.currentSearch;
        const matchFn = k => {
          if (k.character.toLowerCase().includes(query)) return true;
          if (k.onyomi && k.onyomi.some(r => r.toLowerCase().includes(query))) return true;
          if (k.kunyomi && k.kunyomi.some(r => r.toLowerCase().includes(query))) return true;
          if (k.meanings && k.meanings.some(m => m.toLowerCase().includes(query))) return true;
          return false;
        };

        let matches = list.filter(matchFn);
        if (matches.length === 0) {
          // 選択中レベルで見つからない場合、全レベルから検索して即座に表示
          for (const lvl of ['N1', 'N2', 'N3', 'N4', 'N5']) {
            if (lvl === this.currentLevel) continue;
            const extra = (allData[lvl] || []).filter(matchFn);
            matches = matches.concat(extra);
          }
        }
        list = matches;
      }

      container.innerHTML = `
        <div class="kanji-list-toolbar">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <div class="quiz-level-pills">
              <button class="quiz-level-pill ${this.currentLevel === 'N1' ? 'active' : ''}" onclick="KanjiListEngine.setLevel('N1', this)">N1</button>
              <button class="quiz-level-pill ${this.currentLevel === 'N2' ? 'active' : ''}" onclick="KanjiListEngine.setLevel('N2', this)">N2</button>
              <button class="quiz-level-pill ${this.currentLevel === 'N3' ? 'active' : ''}" onclick="KanjiListEngine.setLevel('N3', this)">N3</button>
              <button class="quiz-level-pill ${this.currentLevel === 'N4' ? 'active' : ''}" onclick="KanjiListEngine.setLevel('N4', this)">N4</button>
              <button class="quiz-level-pill ${this.currentLevel === 'N5' ? 'active' : ''}" onclick="KanjiListEngine.setLevel('N5', this)">N5</button>
            </div>
          </div>
          <input type="text" class="kanji-list-search" placeholder="漢字・よみ・意味で検索..." value="${this.currentSearch}" oninput="KanjiListEngine.onSearch(this.value)">
        </div>

        <!-- 音読み・訓読みの解説ガイド (Theme A) -->
        <div class="kanji-list-yomi-guide" style="background:#FFFFFF; border:1px solid #D9DFEA; border-radius:12px; padding:12px 14px; margin-bottom:14px; font-size:0.83rem; color:#334155; line-height:1.55;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:8px;">
            <div style="background:#F8FAFC; border:1px solid #EEF2F8; border-radius:8px; padding:8px 10px;">
              <span style="font-weight:800; color:#E11D48; background:#FFF1F3; padding:2px 7px; border-radius:5px; font-size:0.75rem;">音（音読み・カタカナ）</span>
              <div style="font-size:0.78rem; color:#52627A; margin-top:4px;">主に2文字以上の熟語で使います（例: <strong>ニチ</strong>ようび / <strong>ガク</strong>こう）</div>
            </div>
            <div style="background:#F8FAFC; border:1px solid #EEF2F8; border-radius:8px; padding:8px 10px;">
              <span style="font-weight:800; color:#283655; background:#EEF2F8; padding:2px 7px; border-radius:5px; font-size:0.75rem;">訓（訓読み・ひらがな）</span>
              <div style="font-size:0.78rem; color:#52627A; margin-top:4px;">漢字1文字や送り仮名がつく言葉で使います（例: <strong>ひ</strong> / <strong>まな</strong>ぶ）</div>
            </div>
          </div>
          <div style="font-size:0.76rem; color:#52627A; margin-top:7px;">
            漢字をタップすると、書き順アニメーション（ローズ×濃紺）・なぞり練習・レベル別例文が見られます。
          </div>
        </div>



        <div class="kanji-tiles-grid">
          ${list.map(k => {
            const onList = k.onyomi || [];
            const kunList = k.kunyomi || [];
            const onStr = onList.slice(0, 2).join('、');
            const kunStr = kunList.slice(0, 2).map(formatKunyomi).join('、');
            const escapedK = JSON.stringify(k).replace(/"/g, '&quot;');
            return `
              <div class="kanji-tile-card" onclick='KanjiEngine.openStrokeModal("${k.character}", ${escapedK})'>

                <div class="kanji-tile-char">${k.character}</div>
                <div class="kanji-tile-strokes">${k.strokes}画</div>
                <div class="kanji-tile-yomi-box">
                  ${onStr ? `<div class="kanji-yomi-line on"><span class="kanji-badge-on">音</span>${onStr}</div>` : ''}
                  ${kunStr ? `<div class="kanji-yomi-line kun"><span class="kanji-badge-kun">訓</span>${kunStr}</div>` : ''}
                  ${!onStr && !kunStr ? `<div style="color:#94A3B8; font-size:0.7rem;">—</div>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
  };

  // Google TTS Player (Google Translate TTS API)
  window.playGoogleTTS = function(text) {
    if (!text) return;
    try {
      const clean = text.trim();
      const encoded = encodeURIComponent(clean);
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ja&client=tw-ob&q=${encoded}`;
      const audio = new Audio(url);
      audio.play().catch(err => {
        console.warn("Google TTS direct playback prevented, falling back:", err);
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(clean);
          u.lang = 'ja-JP';
          u.rate = 0.88;
          window.speechSynthesis.speak(u);
        }
      });
    } catch (e) {
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ja-JP';
        window.speechSynthesis.speak(u);
      }
    }
  };
})();
