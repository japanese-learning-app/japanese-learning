// JLPT N1 Listening Comprehension Data (35 Questions, Multi-Speaker Audio & 4:3 Illustrations)
window.JLPT_N1_LISTENING_DATA = {
  "test_id": "jlpt_n1_listening_test_01",
  "title": "JLPT N1 聴解実戦模試 第1回",
  "level": "N1",
  "total_questions": 35,
  "sections": [
    {
      "section_id": "sec1",
      "title": "問題1 課題理解",
      "count": 6,
      "desc": "質問を聞いて、次に何をすべきかを正確に聞き取る問題です。"
    },
    {
      "section_id": "sec2",
      "title": "問題2 ポイント理解",
      "count": 7,
      "desc": "質問を聞いた後、選択肢を読む時間があります。ポイントを聞き取ります。"
    },
    {
      "section_id": "sec3",
      "title": "問題3 概要理解",
      "count": 6,
      "desc": "全体の話の流れや話し手の主張・言いたいことを聞き取ります。"
    },
    {
      "section_id": "sec4",
      "title": "問題4 即時応答",
      "count": 13,
      "desc": "短い問いかけに対して、最も自然な返答を瞬時に選ぶ問題です（3択）。"
    },
    {
      "section_id": "sec5",
      "title": "問題5 統合理解",
      "count": 3,
      "desc": "複数の人物の会話や比較条件を聞き取り、総合的な判断を下す最難関セクションです。"
    }
  ],
  "questions": [
    {
      "q_num": 1,
      "section_id": "sec1",
      "section_name": "問題1 課題理解",
      "situation": "企業で役員と企画担当者が新規事業の提案書について話しています。男性はこのあと、まず何を修正しますか。",
      "speech_audio_text": "だいいちもん。会社で役員の女性と企画担当の男性が話しています。男の人はこのあと、まずなにを修正しますか。\n\n木村さん、新規アプリの企画書、拝見しました。市場分析や競合との独自化戦略は非常に説得力があるわね。\n\nありがとうございます。\n\nただね、収益計画のシミュレーションが少し楽観的すぎるように見受けられるの。特に初年度のユーザー獲得コストが低く見積もられているわ。\n\nはい、競合他社の実績値に照らして再試算いたします。\n\nええ、お願いね。あと、開発スケジュール全体をもういっかげつ前倒しできないか技術部と調整してほしいんだけど、まずは収益計画の数値を現実的なシナリオで見直して、全体の採算性を固めてから技術部に相談しましょう。\n\n承知いたしました。直ちに収益計画の再試算に取り掛かります。\n\n男の人はこのあと、まずなにを修正しますか。",
      "prompt": "男の人はこの後、まず何を修正しますか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q1.mp3",
      "choices": [
        "<ruby>収益<rt>しゅうえき</rt></ruby><ruby>計画<rt>けいかく</rt></ruby>のシミュレーション<ruby>数値<rt>すうち</rt></ruby>",
        "<ruby>市場<rt>しじょう</rt></ruby><ruby>分析<rt>ぶんせき</rt></ruby>と<ruby>競合<rt>きょうごう</rt></ruby>との<ruby>独自<rt>どくじ</rt></ruby><ruby>化<rt>か</rt></ruby><ruby>戦略<rt>せんりゃく</rt></ruby>",
        "アプリのアイコンデザイン",
        "<ruby>開発<rt>かいはつ</rt></ruby>スケジュール（<ruby>技術<rt>ぎじゅつ</rt></ruby><ruby>部<rt>ぶ</rt></ruby>との<ruby>納期<rt>のうき</rt></ruby><ruby>調整<rt>ちょうせい</rt></ruby>）"
      ],
      "answer": 0,
      "explanation": {
        "ja": "<ruby>役員<rt>やくいん</rt></ruby>は<ruby>技術<rt>ぎじゅつ</rt></ruby><ruby>部<rt>ぶ</rt></ruby>とのスケジュール<ruby>調整<rt>ちょうせい</rt></ruby>の<ruby>前<rt>まえ</rt></ruby>に「まずは<ruby>収益<rt>しゅうえき</rt></ruby><ruby>計画<rt>けいかく</rt></ruby>の<ruby>数値<rt>すうち</rt></ruby>を<ruby>現実<rt>げんじつ</rt></ruby><ruby>的<rt>てき</rt></ruby>なシナリオで<ruby>見直<rt>みなお</rt></ruby>して<ruby>全体<rt>ぜんたい</rt></ruby>の<ruby>採算<rt>さいさん</rt></ruby><ruby>性<rt>せい</rt></ruby>を<ruby>固<rt>かた</rt></ruby>めましょう」と<ruby>指示<rt>しじ</rt></ruby>し、<ruby>男性<rt>だんせい</rt></ruby>も「<ruby>直<rt>ただ</rt></ruby>ちに<ruby>収益<rt>しゅうえき</rt></ruby><ruby>計画<rt>けいかく</rt></ruby>の<ruby>再<rt>さい</rt></ruby><ruby>試算<rt>しさん</rt></ruby>に<ruby>取<rt>と</rt></ruby>り<ruby>掛<rt>か</rt></ruby>かります」と<ruby>答<rt>こた</rt></ruby>えているため、<ruby>選択肢<rt>せんたくし</rt></ruby>1が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The executive instructs him to revise the revenue simulation numbers realistically before contacting engineering. Choice 1 is correct.",
        "zh": "主管指示在與技術部協調時程前，應先以更符合現實的情境修正收益預估數據，男性也表示立即重新試算收益計畫，因此最先修改的是選項1。",
        "ko": "임원이 기술부와 일정 조율을 하기 전에 먼저 수익 계획 수치를 현실적인 시나리오로 재검토하라고 지시했고 남성이 즉시 착수하겠다고 했으므로 1번이 정답입니다."
      },
      "section": "問題1 課題理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>企業<rt>きぎょう</rt></ruby>で<ruby>役員<rt>やくいん</rt></ruby>と<ruby>企画<rt>きかく</rt></ruby><ruby>担当<rt>たんとう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>が<ruby>新規<rt>しんき</rt></ruby><ruby>事業<rt>じぎょう</rt></ruby>の<ruby>提案<rt>ていあん</rt></ruby><ruby>書<rt>しょ</rt></ruby>について<ruby>話<rt>はな</rt></ruby>しています。<ruby>男性<rt>だんせい</rt></ruby>はこのあと、まず<ruby>何<rt>なに</rt></ruby>を<ruby>修正<rt>しゅうせい</rt></ruby>しますか。</p><p class=\"text-xs text-slate-700\"><ruby>会社<rt>かいしゃ</rt></ruby>で<ruby>役員<rt>やくいん</rt></ruby>の<ruby>女性<rt>じょせい</rt></ruby>と<ruby>企画<rt>きかく</rt></ruby><ruby>担当<rt>たんとう</rt></ruby>の<ruby>男性<rt>だんせい</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>はこのあと、まず<ruby>何<rt>なに</rt></ruby>を<ruby>修正<rt>しゅうせい</rt></ruby>しますか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>木村<rt>きむら</rt></ruby>さん、<ruby>新規<rt>しんき</rt></ruby>アプリの<ruby>企画<rt>きかく</rt></ruby><ruby>書<rt>しょ</rt></ruby>、<ruby>拝見<rt>はいけん</rt></ruby>しました。<ruby>市場<rt>しじょう</rt></ruby><ruby>分析<rt>ぶんせき</rt></ruby>や<ruby>競合<rt>きょうごう</rt></ruby>との<ruby>独自<rt>どくじ</rt></ruby><ruby>化<rt>か</rt></ruby><ruby>戦略<rt>せんりゃく</rt></ruby>は<ruby>非常<rt>ひじょう</rt></ruby>に<ruby>説得<rt>せっとく</rt></ruby><ruby>力<rt>りょく</rt></ruby>があるわね。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>ありがとうございます。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span>ただね、<ruby>収益<rt>しゅうえき</rt></ruby><ruby>計画<rt>けいかく</rt></ruby>のシミュレーションが<ruby>少<rt>すこ</rt></ruby>し<ruby>楽観<rt>らっかん</rt></ruby><ruby>的<rt>てき</rt></ruby>すぎるように<ruby>見受<rt>みう</rt></ruby>けられるの。<ruby>特<rt>とく</rt></ruby>に<ruby>初年度<rt>しょねんど</rt></ruby>のユーザー<ruby>獲得<rt>かくとく</rt></ruby>コストが<ruby>低<rt>ひく</rt></ruby>く<ruby>見積<rt>みつ</rt></ruby>もられているわ。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>はい、<ruby>競合<rt>きょうごう</rt></ruby><ruby>他社<rt>たしゃ</rt></ruby>の<ruby>実績<rt>じっせき</rt></ruby><ruby>値<rt>ち</rt></ruby>に<ruby>照<rt>て</rt></ruby>らして<ruby>再<rt>さい</rt></ruby><ruby>試算<rt>しさん</rt></ruby>いたします。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span>ええ、お<ruby>願<rt>ねが</rt></ruby>いね。あと、<ruby>開発<rt>かいはつ</rt></ruby>スケジュール<ruby>全体<rt>ぜんたい</rt></ruby>をもう1<ruby>ヶ<rt>か</rt></ruby><ruby>月<rt>げつ</rt></ruby><ruby>前倒<rt>まえだお</rt></ruby>しできないか<ruby>技術<rt>ぎじゅつ</rt></ruby><ruby>部<rt>ぶ</rt></ruby>と<ruby>調整<rt>ちょうせい</rt></ruby>してほしいんだけど、まずは<ruby>収益<rt>しゅうえき</rt></ruby><ruby>計画<rt>けいかく</rt></ruby>の<ruby>数値<rt>すうち</rt></ruby>を<ruby>現実<rt>げんじつ</rt></ruby><ruby>的<rt>てき</rt></ruby>なシナリオで<ruby>見直<rt>みなお</rt></ruby>して、<ruby>全体<rt>ぜんたい</rt></ruby>の<ruby>採算<rt>さいさん</rt></ruby><ruby>性<rt>せい</rt></ruby>を<ruby>固<rt>かた</rt></ruby>めてから<ruby>技術<rt>ぎじゅつ</rt></ruby><ruby>部<rt>ぶ</rt></ruby>に<ruby>相談<rt>そうだん</rt></ruby>しましょう。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>承知<rt>しょうち</rt></ruby>いたしました。<ruby>直<rt>ただ</rt></ruby>ちに<ruby>収益<rt>しゅうえき</rt></ruby><ruby>計画<rt>けいかく</rt></ruby>の<ruby>再<rt>さい</rt></ruby><ruby>試算<rt>しさん</rt></ruby>に<ruby>取<rt>と</rt></ruby>り<ruby>掛<rt>か</rt></ruby>かります。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>はこのあと、まず<ruby>何<rt>なに</rt></ruby>を<ruby>修正<rt>しゅうせい</rt></ruby>しますか。</p></div>",
      "prompt_ruby": "<ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>はこの<ruby>後<rt>あと</rt></ruby>、まず<ruby>何<rt>なに</rt></ruby>を<ruby>修正<rt>しゅうせい</rt></ruby>しますか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q1.jpg",
      "image": "images/listening_n1/n1_q1.jpg",
      "choices_ruby": [
        "<ruby>収益<rt>しゅうえき</rt></ruby><ruby>計画<rt>けいかく</rt></ruby>のシミュレーション<ruby>数値<rt>すうち</rt></ruby>",
        "<ruby>市場<rt>しじょう</rt></ruby><ruby>分析<rt>ぶんせき</rt></ruby>と<ruby>競合<rt>きょうごう</rt></ruby>との<ruby>独自<rt>どくじ</rt></ruby><ruby>化<rt>か</rt></ruby><ruby>戦略<rt>せんりゃく</rt></ruby>",
        "アプリのアイコンデザイン",
        "<ruby>開発<rt>かいはつ</rt></ruby>スケジュール（<ruby>技術<rt>ぎじゅつ</rt></ruby><ruby>部<rt>ぶ</rt></ruby>との<ruby>納期<rt>のうき</rt></ruby><ruby>調整<rt>ちょうせい</rt></ruby>）"
      ]
    },
    {
      "q_num": 2,
      "section_id": "sec1",
      "section_name": "問題1 課題理解",
      "situation": "大学の研究室で教授と大学院生が論文の投稿準備について話しています。大学院生はこのあと、何をしなければなりませんか。",
      "speech_audio_text": "だいにもん。大学の研究室で教授と大学院生が話しています。大学院生はこのあと、なにをしなければなりませんか。\n\n中村君、国際学会への投稿論文、ドラフトをひととおり読ませてもらったよ。実験結果の考察は非常によく書けているね。\n\nありがとうございます！\n\nただ、図表のキャプションと単位の表記に一部ばらつきがあるようだ。学会の指定フォーマットを厳密に確認して統一しておいてくれ。\n\nわかりました。\n\nそれと、共著者全員に最終確認のサインをもらう必要があるが、それはフォーマット修正が終わってからでいい。締め切りはあさってだから、こんやじゅうに修正を完了させて僕に見せてくれるかい。\n\nはい、こんやじゅうにフォーマットと表記を統一して先生にお送りします。\n\n大学院生はこのあと、なにをしなければなりませんか。",
      "prompt": "大学院生はこの後、何をしなければなりませんか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q2.mp3",
      "choices": [
        "<ruby>共著<rt>きょうちょ</rt></ruby><ruby>者<rt>しゃ</rt></ruby><ruby>全員<rt>ぜんいん</rt></ruby>の<ruby>研究<rt>けんきゅう</rt></ruby><ruby>室<rt>しつ</rt></ruby>を<ruby>回<rt>まわ</rt></ruby>ってサインを<ruby>集<rt>あつ</rt></ruby>める。",
        "<ruby>図表<rt>ずひょう</rt></ruby>のキャプションや<ruby>単位<rt>たんい</rt></ruby><ruby>表記<rt>ひょうき</rt></ruby>を<ruby>指定<rt>してい</rt></ruby>フォーマットに<ruby>統一<rt>とういつ</rt></ruby>する。",
        "<ruby>論文<rt>ろんぶん</rt></ruby>の<ruby>考察<rt>こうさつ</rt></ruby><ruby>部分<rt>ぶぶん</rt></ruby>を<ruby>大幅<rt>おおはば</rt></ruby>に<ruby>削<rt>けず</rt></ruby>る。",
        "<ruby>実験<rt>じっけん</rt></ruby>を<ruby>最初<rt>さいしょ</rt></ruby>からやり<ruby>直<rt>なお</rt></ruby>してデータを<ruby>再<rt>さい</rt></ruby><ruby>取得<rt>しゅとく</rt></ruby>する。"
      ],
      "answer": 1,
      "explanation": {
        "ja": "<ruby>教授<rt>きょうじゅ</rt></ruby>から「<ruby>図表<rt>ずひょう</rt></ruby>のキャプションと<ruby>単位<rt>たんい</rt></ruby>の<ruby>表記<rt>ひょうき</rt></ruby>を<ruby>指定<rt>してい</rt></ruby>フォーマットに<ruby>統一<rt>とういつ</rt></ruby>し、<ruby>今夜中<rt>こんやじゅう</rt></ruby>に<ruby>見<rt>み</rt></ruby>せてほしい」と<ruby>指示<rt>しじ</rt></ruby>されており、<ruby>共著<rt>きょうちょ</rt></ruby><ruby>者<rt>しゃ</rt></ruby>のサインはその<ruby>後<rt>あと</rt></ruby>でよいとされているため、<ruby>選択肢<rt>せんたくし</rt></ruby>2が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The professor asks the student to standardize figure captions and unit formatting according to guidelines tonight. Choice 2 is correct.",
        "zh": "教授指示今晚先按照學會規定格式統一圖表標題與單位表示，共同作者的簽名則在修改後再進行，因此選項2正確。",
        "ko": "교수가 도표의 캡션과 단위 표기를 학회 지정 포맷에 맞추어 오늘 밤 안으로 수정해 보여달라고 지시했으므로 2번이 정답입니다."
      },
      "section": "問題1 課題理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>大学<rt>だいがく</rt></ruby>の<ruby>研究<rt>けんきゅう</rt></ruby><ruby>室<rt>しつ</rt></ruby>で<ruby>教授<rt>きょうじゅ</rt></ruby>と<ruby>大学院生<rt>だいがくいんせい</rt></ruby>が<ruby>論文<rt>ろんぶん</rt></ruby>の<ruby>投稿<rt>とうこう</rt></ruby><ruby>準備<rt>じゅんび</rt></ruby>について<ruby>話<rt>はな</rt></ruby>しています。<ruby>大学院生<rt>だいがくいんせい</rt></ruby>はこのあと、<ruby>何<rt>なに</rt></ruby>をしなければなりませんか。</p><p class=\"text-xs text-slate-700\"><ruby>大学<rt>だいがく</rt></ruby>の<ruby>研究<rt>けんきゅう</rt></ruby><ruby>室<rt>しつ</rt></ruby>で<ruby>教授<rt>きょうじゅ</rt></ruby>と<ruby>大学院生<rt>だいがくいんせい</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>大学院生<rt>だいがくいんせい</rt></ruby>はこのあと、<ruby>何<rt>なに</rt></ruby>をしなければなりませんか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>中村<rt>なかむら</rt></ruby><ruby>君<rt>くん</rt></ruby>、<ruby>国際<rt>こくさい</rt></ruby><ruby>学会<rt>がっかい</rt></ruby>への<ruby>投稿<rt>とうこう</rt></ruby><ruby>論文<rt>ろんぶん</rt></ruby>、ドラフトを<ruby>一通<rt>ひととお</rt></ruby>り<ruby>読<rt>よ</rt></ruby>ませてもらったよ。<ruby>実験<rt>じっけん</rt></ruby><ruby>結果<rt>けっか</rt></ruby>の<ruby>考察<rt>こうさつ</rt></ruby>は<ruby>非常<rt>ひじょう</rt></ruby>によく<ruby>書<rt>か</rt></ruby>けているね。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span>ありがとうございます！</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>ただ、<ruby>図表<rt>ずひょう</rt></ruby>のキャプションと<ruby>単位<rt>たんい</rt></ruby>の<ruby>表記<rt>ひょうき</rt></ruby>に<ruby>一部<rt>いちぶ</rt></ruby>ばらつきがあるようだ。<ruby>学会<rt>がっかい</rt></ruby>の<ruby>指定<rt>してい</rt></ruby>フォーマットを<ruby>厳密<rt>げんみつ</rt></ruby>に<ruby>確認<rt>かくにん</rt></ruby>して<ruby>統一<rt>とういつ</rt></ruby>しておいてくれ。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span>わかりました。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>それと、<ruby>共著<rt>きょうちょ</rt></ruby><ruby>者<rt>しゃ</rt></ruby><ruby>全員<rt>ぜんいん</rt></ruby>に<ruby>最終<rt>さいしゅう</rt></ruby><ruby>確認<rt>かくにん</rt></ruby>のサインをもらう<ruby>必要<rt>ひつよう</rt></ruby>があるが、それはフォーマット<ruby>修正<rt>しゅうせい</rt></ruby>が<ruby>終<rt>お</rt></ruby>わってからでいい。<ruby>締<rt>し</rt></ruby>め<ruby>切<rt>き</rt></ruby>りは<ruby>明後日<rt>あさって</rt></ruby>だから、<ruby>今夜中<rt>こんやじゅう</rt></ruby>に<ruby>修正<rt>しゅうせい</rt></ruby>を<ruby>完了<rt>かんりょう</rt></ruby>させて<ruby>僕<rt>ぼく</rt></ruby>に<ruby>見<rt>み</rt></ruby>せてくれるかい。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span>はい、<ruby>今夜中<rt>こんやじゅう</rt></ruby>にフォーマットと<ruby>表記<rt>ひょうき</rt></ruby>を<ruby>統一<rt>とういつ</rt></ruby>して<ruby>先生<rt>せんせい</rt></ruby>にお<ruby>送<rt>おく</rt></ruby>りします。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>大学院生<rt>だいがくいんせい</rt></ruby>はこのあと、<ruby>何<rt>なに</rt></ruby>をしなければなりませんか。</p></div>",
      "prompt_ruby": "<ruby>大学院生<rt>だいがくいんせい</rt></ruby>はこの<ruby>後<rt>あと</rt></ruby>、<ruby>何<rt>なに</rt></ruby>をしなければなりませんか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q2.jpg",
      "image": "images/listening_n1/n1_q2.jpg",
      "choices_ruby": [
        "<ruby>共著<rt>きょうちょ</rt></ruby><ruby>者<rt>しゃ</rt></ruby><ruby>全員<rt>ぜんいん</rt></ruby>の<ruby>研究<rt>けんきゅう</rt></ruby><ruby>室<rt>しつ</rt></ruby>を<ruby>回<rt>まわ</rt></ruby>ってサインを<ruby>集<rt>あつ</rt></ruby>める。",
        "<ruby>図表<rt>ずひょう</rt></ruby>のキャプションや<ruby>単位<rt>たんい</rt></ruby><ruby>表記<rt>ひょうき</rt></ruby>を<ruby>指定<rt>してい</rt></ruby>フォーマットに<ruby>統一<rt>とういつ</rt></ruby>する。",
        "<ruby>論文<rt>ろんぶん</rt></ruby>の<ruby>考察<rt>こうさつ</rt></ruby><ruby>部分<rt>ぶぶん</rt></ruby>を<ruby>大幅<rt>おおはば</rt></ruby>に<ruby>削<rt>けず</rt></ruby>る。",
        "<ruby>実験<rt>じっけん</rt></ruby>を<ruby>最初<rt>さいしょ</rt></ruby>からやり<ruby>直<rt>なお</rt></ruby>してデータを<ruby>再<rt>さい</rt></ruby><ruby>取得<rt>しゅとく</rt></ruby>する。"
      ]
    },
    {
      "q_num": 3,
      "section_id": "sec1",
      "section_name": "問題1 課題理解",
      "situation": "ホテルで支配人とフロント係が大規模な国際会議の対応について話しています。女性はこのあと、まず何をしますか。",
      "speech_audio_text": "だいさんもん。ホテルで支配人とフロントの女性が話しています。女の人はこのあと、まずなにをしますか。\n\nあさってチェックイン予定の国際環境会議の代表団だが、急遽フライトの遅延で到着時間がしんやれいじを過ぎる見込みだと連絡があった。\n\n深夜到着ですね。チェックインの混雑が予想されます。\n\nああ。そこで、夜勤スタッフをにめい増員してスムーズに案内できるようにしたい。総務に連絡してシフトの調整を至急要請してくれないか。\n\nかしこまりました。夜食の手配やウェルカムドリンクの用意も前倒ししたほうがよろしいでしょうか。\n\nそれも必要だが、まずは対応人員を確保することが最優先だ。人員が決まり次第、飲食部門と連携しよう。\n\n承知いたしました。すぐに総務へ連絡します。\n\n女の人はこのあと、まずなにをしますか。",
      "prompt": "女の人はこの後、まず何をしますか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q3.mp3",
      "choices": [
        "<ruby>飲食<rt>いんしょく</rt></ruby><ruby>部門<rt>ぶもん</rt></ruby>に<ruby>深夜<rt>しんや</rt></ruby>の<ruby>夜食<rt>やしょく</rt></ruby>やドリンクを<ruby>発注<rt>はっちゅう</rt></ruby>する。",
        "<ruby>深夜<rt>しんや</rt></ruby>の<ruby>部屋<rt>へや</rt></ruby><ruby>割<rt>わ</rt></ruby>りをすべてキャンセルする。",
        "<ruby>総務<rt>そうむ</rt></ruby>に<ruby>連絡<rt>れんらく</rt></ruby>して<ruby>夜勤<rt>やきん</rt></ruby>スタッフの<ruby>増員<rt>ぞういん</rt></ruby>・シフト<ruby>調整<rt>ちょうせい</rt></ruby>を<ruby>要請<rt>ようせい</rt></ruby>する。",
        "<ruby>代表<rt>だいひょう</rt></ruby><ruby>団<rt>だん</rt></ruby>のフライト<ruby>状況<rt>じょうきょう</rt></ruby>を<ruby>空港<rt>くうこう</rt></ruby>に<ruby>問<rt>と</rt></ruby>い<ruby>合<rt>あ</rt></ruby>わせる。"
      ],
      "answer": 2,
      "explanation": {
        "ja": "<ruby>支配人<rt>しはいにん</rt></ruby>は<ruby>飲食<rt>いんしょく</rt></ruby>の<ruby>手配<rt>てはい</rt></ruby>よりも「まずは<ruby>対応<rt>たいおう</rt></ruby><ruby>人員<rt>じんいん</rt></ruby>を<ruby>確保<rt>かくほ</rt></ruby>することが<ruby>最<rt>さい</rt></ruby><ruby>優先<rt>ゆうせん</rt></ruby>だ。<ruby>総務<rt>そうむ</rt></ruby>に<ruby>連絡<rt>れんらく</rt></ruby>してシフト<ruby>調整<rt>ちょうせい</rt></ruby>を<ruby>至急<rt>しきゅう</rt></ruby><ruby>要請<rt>ようせい</rt></ruby>してくれ」と<ruby>指示<rt>しじ</rt></ruby>しており、<ruby>女性<rt>じょせい</rt></ruby>も「すぐに<ruby>総務<rt>そうむ</rt></ruby>へ<ruby>連絡<rt>れんらく</rt></ruby>します」と<ruby>答<rt>こた</rt></ruby>えています。<ruby>選択肢<rt>せんたくし</rt></ruby>3が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The manager prioritizes staffing over food service and asks her to contact general affairs urgently to adjust shifts. Choice 3 is correct.",
        "zh": "總經理強調確保接待人手為第一優先，指示女性先聯絡總務部協調大夜班調派增員，因此最先做的是選項3。",
        "ko": "지배인이 식음료 준비보다 인원 확보가 최우선이라며 총무에 연락해 야간 근무 증원을 요청하라고 지시했으므로 3번이 정답입니다."
      },
      "section": "問題1 課題理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】ホテルで<ruby>支配人<rt>しはいにん</rt></ruby>とフロント<ruby>係<rt>がかり</rt></ruby>が<ruby>大<rt>だい</rt></ruby><ruby>規模<rt>きぼ</rt></ruby>な<ruby>国際<rt>こくさい</rt></ruby><ruby>会議<rt>かいぎ</rt></ruby>の<ruby>対応<rt>たいおう</rt></ruby>について<ruby>話<rt>はな</rt></ruby>しています。<ruby>女性<rt>じょせい</rt></ruby>はこのあと、まず<ruby>何<rt>なに</rt></ruby>をしますか。</p><p class=\"text-xs text-slate-700\">ホテルで<ruby>支配人<rt>しはいにん</rt></ruby>とフロントの<ruby>女性<rt>じょせい</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>女<rt>おんな</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>はこのあと、まず<ruby>何<rt>なに</rt></ruby>をしますか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>明後日<rt>あさって</rt></ruby>チェックイン<ruby>予定<rt>よてい</rt></ruby>の<ruby>国際<rt>こくさい</rt></ruby><ruby>環境<rt>かんきょう</rt></ruby><ruby>会議<rt>かいぎ</rt></ruby>の<ruby>代表<rt>だいひょう</rt></ruby><ruby>団<rt>だん</rt></ruby>だが、<ruby>急遽<rt>きゅうきょ</rt></ruby>フライトの<ruby>遅延<rt>ちえん</rt></ruby>で<ruby>到着<rt>とうちゃく</rt></ruby><ruby>時間<rt>じかん</rt></ruby>が<ruby>深夜<rt>しんや</rt></ruby>0<ruby>時<rt>じ</rt></ruby>を<ruby>過<rt>す</rt></ruby>ぎる<ruby>見込<rt>みこ</rt></ruby>みだと<ruby>連絡<rt>れんらく</rt></ruby>があった。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>深夜<rt>しんや</rt></ruby><ruby>到着<rt>とうちゃく</rt></ruby>ですね。チェックインの<ruby>混雑<rt>こんざつ</rt></ruby>が<ruby>予想<rt>よそう</rt></ruby>されます。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>ああ。そこで、<ruby>夜勤<rt>やきん</rt></ruby>スタッフを2<ruby>名<rt>めい</rt></ruby><ruby>増員<rt>ぞういん</rt></ruby>してスムーズに<ruby>案内<rt>あんない</rt></ruby>できるようにしたい。<ruby>総務<rt>そうむ</rt></ruby>に<ruby>連絡<rt>れんらく</rt></ruby>してシフトの<ruby>調整<rt>ちょうせい</rt></ruby>を<ruby>至急<rt>しきゅう</rt></ruby><ruby>要請<rt>ようせい</rt></ruby>してくれないか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span>かしこまりました。<ruby>夜食<rt>やしょく</rt></ruby>の<ruby>手配<rt>てはい</rt></ruby>やウェルカムドリンクの<ruby>用意<rt>ようい</rt></ruby>も<ruby>前倒<rt>まえだお</rt></ruby>しした<ruby>方<rt>ほう</rt></ruby>がよろしいでしょうか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>それも<ruby>必要<rt>ひつよう</rt></ruby>だが、まずは<ruby>対応<rt>たいおう</rt></ruby><ruby>人員<rt>じんいん</rt></ruby>を<ruby>確保<rt>かくほ</rt></ruby>することが<ruby>最<rt>さい</rt></ruby><ruby>優先<rt>ゆうせん</rt></ruby>だ。<ruby>人員<rt>じんいん</rt></ruby>が<ruby>決<rt>き</rt></ruby>まり<ruby>次第<rt>しだい</rt></ruby>、<ruby>飲食<rt>いんしょく</rt></ruby><ruby>部門<rt>ぶもん</rt></ruby>と<ruby>連携<rt>れんけい</rt></ruby>しよう。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>承知<rt>しょうち</rt></ruby>いたしました。すぐに<ruby>総務<rt>そうむ</rt></ruby>へ<ruby>連絡<rt>れんらく</rt></ruby>します。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>女<rt>おんな</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>はこのあと、まず<ruby>何<rt>なに</rt></ruby>をしますか。</p></div>",
      "prompt_ruby": "<ruby>女<rt>おんな</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>はこの<ruby>後<rt>あと</rt></ruby>、まず<ruby>何<rt>なに</rt></ruby>をしますか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q3.jpg",
      "image": "images/listening_n1/n1_q3.jpg",
      "choices_ruby": [
        "<ruby>飲食<rt>いんしょく</rt></ruby><ruby>部門<rt>ぶもん</rt></ruby>に<ruby>深夜<rt>しんや</rt></ruby>の<ruby>夜食<rt>やしょく</rt></ruby>やドリンクを<ruby>発注<rt>はっちゅう</rt></ruby>する。",
        "<ruby>深夜<rt>しんや</rt></ruby>の<ruby>部屋<rt>へや</rt></ruby><ruby>割<rt>わ</rt></ruby>りをすべてキャンセルする。",
        "<ruby>総務<rt>そうむ</rt></ruby>に<ruby>連絡<rt>れんらく</rt></ruby>して<ruby>夜勤<rt>やきん</rt></ruby>スタッフの<ruby>増員<rt>ぞういん</rt></ruby>・シフト<ruby>調整<rt>ちょうせい</rt></ruby>を<ruby>要請<rt>ようせい</rt></ruby>する。",
        "<ruby>代表<rt>だいひょう</rt></ruby><ruby>団<rt>だん</rt></ruby>のフライト<ruby>状況<rt>じょうきょう</rt></ruby>を<ruby>空港<rt>くうこう</rt></ruby>に<ruby>問<rt>と</rt></ruby>い<ruby>合<rt>あ</rt></ruby>わせる。"
      ]
    },
    {
      "q_num": 4,
      "section_id": "sec1",
      "section_name": "問題1 課題理解",
      "situation": "製薬会社で研究開発部長と部下が新薬の臨床試験データについて話しています。男性はこのあと、どのデータを再検証しますか。",
      "speech_audio_text": "だいよんもん。製薬会社で部長と部下の男性が話しています。男の人はこのあと、どのデータを再検証しますか。\n\n今回のフェーズツーの治験データ、全体としては良好な有効性を示しているけれど、一部の被験者群で血中濃度の低下が顕著に見られるわね。\n\nはい、高齢者グループにおいて代謝速度のばらつきが確認されております。\n\n併用薬の相互作用について詳しく調べたかしら。\n\n併用薬のチェックは完了しており、異常な相互作用は検出されませんでした。\n\nそう。ならば、食事の摂取タイミングとの相関関係を疑うべきね。食前投与と食後投与で吸収率に差が出ていないか、ログデータを洗い直してみてくれる？\n\nわかりました。投与時間と食事記録のデータを抽出し、直ちに再検証いたします。\n\n男の人はこのあと、どのデータを再検証しますか。",
      "prompt": "男の人はこの後、どのデータを再検証しますか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q4.mp3",
      "choices": [
        "<ruby>併用<rt>へいよう</rt></ruby><ruby>薬<rt>やく</rt></ruby>との<ruby>相互<rt>そうご</rt></ruby><ruby>作用<rt>さよう</rt></ruby>のデータ",
        "<ruby>若年<rt>じゃくねん</rt></ruby><ruby>層<rt>そう</rt></ruby><ruby>被験者<rt>ひけんしゃ</rt></ruby>のアレルギー<ruby>反応<rt>はんのう</rt></ruby>データ",
        "<ruby>新薬<rt>しんやく</rt></ruby>の<ruby>製造<rt>せいぞう</rt></ruby>コストの<ruby>推移<rt>すいい</rt></ruby>データ",
        "<ruby>投与<rt>とうよ</rt></ruby><ruby>時間<rt>じかん</rt></ruby>と<ruby>食事<rt>しょくじ</rt></ruby><ruby>摂取<rt>せっしゅ</rt></ruby>タイミングの<ruby>相関<rt>そうかん</rt></ruby>ログデータ"
      ],
      "answer": 3,
      "explanation": {
        "ja": "<ruby>併用<rt>へいよう</rt></ruby><ruby>薬<rt>やく</rt></ruby>の<ruby>相互<rt>そうご</rt></ruby><ruby>作用<rt>さよう</rt></ruby>には<ruby>異常<rt>いじょう</rt></ruby>がなかったため、<ruby>部長<rt>ぶちょう</rt></ruby>は「<ruby>食事<rt>しょくじ</rt></ruby>の<ruby>摂取<rt>せっしゅ</rt></ruby>タイミングとの<ruby>相関<rt>そうかん</rt></ruby><ruby>関係<rt>かんけい</rt></ruby>を<ruby>疑<rt>うたが</rt></ruby>うべき。<ruby>食前<rt>しょくぜん</rt></ruby>・<ruby>食後<rt>しょくご</rt></ruby>の<ruby>吸収<rt>きゅうしゅう</rt></ruby><ruby>率<rt>りつ</rt></ruby>の<ruby>差<rt>さ</rt></ruby>についてログデータを<ruby>洗<rt>あら</rt></ruby>い<ruby>直<rt>なお</rt></ruby>して」と<ruby>指示<rt>しじ</rt></ruby>し、<ruby>男性<rt>だんせい</rt></ruby>がそれを<ruby>再<rt>さい</rt></ruby><ruby>検証<rt>けんしょう</rt></ruby>することになります。<ruby>選択肢<rt>せんたくし</rt></ruby>4が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "Since drug interactions showed no abnormalities, the director instructs him to re-verify the log data correlating administration timing with meal intake. Choice 4 is correct.",
        "zh": "由於併用藥物的相互作用無異常，部長指示調查與用餐時間的相關性，重新分析飯前飯後給藥與吸收率的日誌數據，因此選項4正確。",
        "ko": "병용약 상호작용에는 이상이 없었으므로 식사 섭취 타이밍과의 상관관계 로그 데이터를 재검증하라고 지시했으므로 4번이 정답입니다."
      },
      "section": "問題1 課題理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>製薬<rt>せいやく</rt></ruby><ruby>会社<rt>かいしゃ</rt></ruby>で<ruby>研究<rt>けんきゅう</rt></ruby><ruby>開発<rt>かいはつ</rt></ruby><ruby>部長<rt>ぶちょう</rt></ruby>と<ruby>部下<rt>ぶか</rt></ruby>が<ruby>新薬<rt>しんやく</rt></ruby>の<ruby>臨床<rt>りんしょう</rt></ruby><ruby>試験<rt>しけん</rt></ruby>データについて<ruby>話<rt>はな</rt></ruby>しています。<ruby>男性<rt>だんせい</rt></ruby>はこのあと、どのデータを<ruby>再<rt>さい</rt></ruby><ruby>検証<rt>けんしょう</rt></ruby>しますか。</p><p class=\"text-xs text-slate-700\"><ruby>製薬<rt>せいやく</rt></ruby><ruby>会社<rt>かいしゃ</rt></ruby>で<ruby>部長<rt>ぶちょう</rt></ruby>と<ruby>部下<rt>ぶか</rt></ruby>の<ruby>男性<rt>だんせい</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>はこのあと、どのデータを<ruby>再<rt>さい</rt></ruby><ruby>検証<rt>けんしょう</rt></ruby>しますか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>今回<rt>こんかい</rt></ruby>のフェーズ2の<ruby>治験<rt>ちけん</rt></ruby>データ、<ruby>全体<rt>ぜんたい</rt></ruby>としては<ruby>良好<rt>りょうこう</rt></ruby>な<ruby>有効<rt>ゆうこう</rt></ruby><ruby>性<rt>せい</rt></ruby>を<ruby>示<rt>しめ</rt></ruby>しているけれど、<ruby>一部<rt>いちぶ</rt></ruby>の<ruby>被験者<rt>ひけんしゃ</rt></ruby><ruby>群<rt>ぐん</rt></ruby>で<ruby>血<rt>ち</rt></ruby><ruby>中<rt>ちゅう</rt></ruby><ruby>濃度<rt>のうど</rt></ruby>の<ruby>低下<rt>ていか</rt></ruby>が<ruby>顕著<rt>けんちょ</rt></ruby>に<ruby>見<rt>み</rt></ruby>られるわね。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>はい、<ruby>高齢<rt>こうれい</rt></ruby><ruby>者<rt>しゃ</rt></ruby>グループにおいて<ruby>代謝<rt>たいしゃ</rt></ruby><ruby>速度<rt>そくど</rt></ruby>のばらつきが<ruby>確認<rt>かくにん</rt></ruby>されております。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>併用<rt>へいよう</rt></ruby><ruby>薬<rt>やく</rt></ruby>の<ruby>相互<rt>そうご</rt></ruby><ruby>作用<rt>さよう</rt></ruby>について<ruby>詳<rt>くわ</rt></ruby>しく<ruby>調<rt>しら</rt></ruby>べたかしら。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>併用<rt>へいよう</rt></ruby><ruby>薬<rt>やく</rt></ruby>のチェックは<ruby>完了<rt>かんりょう</rt></ruby>しており、<ruby>異常<rt>いじょう</rt></ruby>な<ruby>相互<rt>そうご</rt></ruby><ruby>作用<rt>さよう</rt></ruby>は<ruby>検出<rt>けんしゅつ</rt></ruby>されませんでした。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span>そう。ならば、<ruby>食事<rt>しょくじ</rt></ruby>の<ruby>摂取<rt>せっしゅ</rt></ruby>タイミングとの<ruby>相関<rt>そうかん</rt></ruby><ruby>関係<rt>かんけい</rt></ruby>を<ruby>疑<rt>うたが</rt></ruby>うべきね。<ruby>食前<rt>しょくぜん</rt></ruby><ruby>投与<rt>とうよ</rt></ruby>と<ruby>食後<rt>しょくご</rt></ruby><ruby>投与<rt>とうよ</rt></ruby>で<ruby>吸収<rt>きゅうしゅう</rt></ruby><ruby>率<rt>りつ</rt></ruby>に<ruby>差<rt>さ</rt></ruby>が<ruby>出<rt>で</rt></ruby>ていないか、ログデータを<ruby>洗<rt>あら</rt></ruby>い<ruby>直<rt>なお</rt></ruby>してみてくれる？</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>わかりました。<ruby>投与<rt>とうよ</rt></ruby><ruby>時間<rt>じかん</rt></ruby>と<ruby>食事<rt>しょくじ</rt></ruby><ruby>記録<rt>きろく</rt></ruby>のデータを<ruby>抽出<rt>ちゅうしゅつ</rt></ruby>し、<ruby>直<rt>ただ</rt></ruby>ちに<ruby>再<rt>さい</rt></ruby><ruby>検証<rt>けんしょう</rt></ruby>いたします。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>はこのあと、どのデータを<ruby>再<rt>さい</rt></ruby><ruby>検証<rt>けんしょう</rt></ruby>しますか。</p></div>",
      "prompt_ruby": "<ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>はこの<ruby>後<rt>あと</rt></ruby>、どのデータを<ruby>再<rt>さい</rt></ruby><ruby>検証<rt>けんしょう</rt></ruby>しますか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q4.jpg",
      "image": "images/listening_n1/n1_q4.jpg",
      "choices_ruby": [
        "<ruby>併用<rt>へいよう</rt></ruby><ruby>薬<rt>やく</rt></ruby>との<ruby>相互<rt>そうご</rt></ruby><ruby>作用<rt>さよう</rt></ruby>のデータ",
        "<ruby>若年<rt>じゃくねん</rt></ruby><ruby>層<rt>そう</rt></ruby><ruby>被験者<rt>ひけんしゃ</rt></ruby>のアレルギー<ruby>反応<rt>はんのう</rt></ruby>データ",
        "<ruby>新薬<rt>しんやく</rt></ruby>の<ruby>製造<rt>せいぞう</rt></ruby>コストの<ruby>推移<rt>すいい</rt></ruby>データ",
        "<ruby>投与<rt>とうよ</rt></ruby><ruby>時間<rt>じかん</rt></ruby>と<ruby>食事<rt>しょくじ</rt></ruby><ruby>摂取<rt>せっしゅ</rt></ruby>タイミングの<ruby>相関<rt>そうかん</rt></ruby>ログデータ"
      ]
    },
    {
      "q_num": 5,
      "section_id": "sec1",
      "section_name": "問題1 課題理解",
      "situation": "出版社の編集部で編集長と担当者が単行本の出版方針について話しています。担当者はこのあと、まず何をしますか。",
      "speech_audio_text": "だいごもん。出版社の編集部で編集長と担当者が話しています。担当者はこのあと、まずなにをしますか。\n\n来期出版予定の環境問題をテーマにした新書だが、帯の推薦文はどなたにお願いする予定かね。\n\nだいいっせんで活躍されている生態学者の原田教授にお願いしようと考えております。\n\n原田先生か、知名度も信頼性も申し分ないね。ただ、先生は現在海外でのフィールドワーク中で、来週半ばまで連絡がつきにくいと聞いているよ。\n\nなるほど、そうでしたか。\n\nかんこうよていびに間に合わせるためには、先にデザイナーへ装丁の基本ラフ案を発注しておき、推薦文のスペースを確保したレイアウトを作ってもらうのが先決だ。\n\n承知いたしました。では装丁デザイナーに連絡し、レイアウト作成を先行して依頼します。\n\nうん、原田先生への正式な依頼状の送付は、先生のきこくにっていが確定してからでいいよ。\n\n担当者はこのあと、まずなにをしますか。",
      "prompt": "担当者はこの後、まず何をしますか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q5.mp3",
      "choices": [
        "<ruby>原田<rt>はらだ</rt></ruby><ruby>教授<rt>きょうじゅ</rt></ruby>に<ruby>海外<rt>かいがい</rt></ruby><ruby>出張<rt>しゅっちょう</rt></ruby><ruby>先<rt>さき</rt></ruby>へ<ruby>電話<rt>でんわ</rt></ruby>をかける。",
        "<ruby>装丁<rt>そうてい</rt></ruby>デザイナーに<ruby>連絡<rt>れんらく</rt></ruby>して<ruby>基本<rt>きほん</rt></ruby>レイアウトの<ruby>作成<rt>さくせい</rt></ruby>を<ruby>先行<rt>せんこう</rt></ruby><ruby>依頼<rt>いらい</rt></ruby>する。",
        "<ruby>本<rt>ほん</rt></ruby>の<ruby>原稿<rt>げんこう</rt></ruby>を<ruby>印刷所<rt>いんさつしょ</rt></ruby>に<ruby>即座<rt>そくざ</rt></ruby>に<ruby>入<rt>にゅう</rt></ruby><ruby>稿<rt>こう</rt></ruby>する。",
        "<ruby>環境<rt>かんきょう</rt></ruby><ruby>問題<rt>もんだい</rt></ruby>に<ruby>関<rt>かん</rt></ruby>する<ruby>別<rt>べつ</rt></ruby>の<ruby>新書<rt>しんしょ</rt></ruby>を<ruby>企画<rt>きかく</rt></ruby>する。"
      ],
      "answer": 1,
      "explanation": {
        "ja": "<ruby>編集<rt>へんしゅう</rt></ruby><ruby>長<rt>ちょう</rt></ruby>から「デザイナーへ<ruby>装丁<rt>そうてい</rt></ruby>の<ruby>基本<rt>きほん</rt></ruby>ラフ<ruby>案<rt>あん</rt></ruby>を<ruby>発注<rt>はっちゅう</rt></ruby>しておき、<ruby>推薦<rt>すいせん</rt></ruby><ruby>文<rt>ぶん</rt></ruby>スペースを<ruby>確保<rt>かくほ</rt></ruby>したレイアウトを<ruby>作<rt>つく</rt></ruby>ってもらうのが<ruby>先決<rt>せんけつ</rt></ruby>」と<ruby>指示<rt>しじ</rt></ruby>され、<ruby>担当<rt>たんとう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>も「<ruby>装丁<rt>そうてい</rt></ruby>デザイナーに<ruby>連絡<rt>れんらく</rt></ruby>し、レイアウト<ruby>作成<rt>さくせい</rt></ruby>を<ruby>先行<rt>せんこう</rt></ruby>して<ruby>依頼<rt>いらい</rt></ruby>します」と<ruby>答<rt>こた</rt></ruby>えています。<ruby>選択肢<rt>せんたくし</rt></ruby>2が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The editor-in-chief prioritizes having the cover designer draft layout templates with reserved space for endorsements. Choice 2 is correct.",
        "zh": "總編輯指示當務之急是先聯絡裝幀設計師製作保留推薦語版面的基礎排版草案，擔當者也表示立即先行委託設計師，因此選項2正確。",
        "ko": "편집장이 장정 디자이너에게 추천사 공간을 확보한 기본 레이아웃 제작을 먼저 의뢰하라고 지시했고 담당자가 즉시 의뢰하겠다고 했으므로 2번이 정답입니다."
      },
      "section": "問題1 課題理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>出版<rt>しゅっぱん</rt></ruby><ruby>社<rt>しゃ</rt></ruby>の<ruby>編集<rt>へんしゅう</rt></ruby><ruby>部<rt>ぶ</rt></ruby>で<ruby>編集<rt>へんしゅう</rt></ruby><ruby>長<rt>ちょう</rt></ruby>と<ruby>担当<rt>たんとう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>が<ruby>単行本<rt>たんこうぼん</rt></ruby>の<ruby>出版<rt>しゅっぱん</rt></ruby><ruby>方針<rt>ほうしん</rt></ruby>について<ruby>話<rt>はな</rt></ruby>しています。<ruby>担当<rt>たんとう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>はこのあと、まず<ruby>何<rt>なに</rt></ruby>をしますか。</p><p class=\"text-xs text-slate-700\"><ruby>出版<rt>しゅっぱん</rt></ruby><ruby>社<rt>しゃ</rt></ruby>の<ruby>編集<rt>へんしゅう</rt></ruby><ruby>部<rt>ぶ</rt></ruby>で<ruby>編集<rt>へんしゅう</rt></ruby><ruby>長<rt>ちょう</rt></ruby>と<ruby>担当<rt>たんとう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>担当<rt>たんとう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>はこのあと、まず<ruby>何<rt>なに</rt></ruby>をしますか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>来期<rt>らいき</rt></ruby><ruby>出版<rt>しゅっぱん</rt></ruby><ruby>予定<rt>よてい</rt></ruby>の<ruby>環境<rt>かんきょう</rt></ruby><ruby>問題<rt>もんだい</rt></ruby>をテーマにした<ruby>新書<rt>しんしょ</rt></ruby>だが、<ruby>帯<rt>おび</rt></ruby>の<ruby>推薦<rt>すいせん</rt></ruby><ruby>文<rt>ぶん</rt></ruby>はどなたにお<ruby>願<rt>ねが</rt></ruby>いする<ruby>予定<rt>よてい</rt></ruby>かね。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>第一線<rt>だいいっせん</rt></ruby>で<ruby>活躍<rt>かつやく</rt></ruby>されている<ruby>生態学者<rt>せいたいがくしゃ</rt></ruby>の<ruby>原田<rt>はらだ</rt></ruby><ruby>教授<rt>きょうじゅ</rt></ruby>にお<ruby>願<rt>ねが</rt></ruby>いしようと<ruby>考<rt>かんが</rt></ruby>えております。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>原田<rt>はらだ</rt></ruby><ruby>先生<rt>せんせい</rt></ruby>か、<ruby>知名度<rt>ちめいど</rt></ruby>も<ruby>信頼<rt>しんらい</rt></ruby><ruby>性<rt>せい</rt></ruby>も<ruby>申<rt>もう</rt></ruby>し<ruby>分<rt>ぶん</rt></ruby>ないね。ただ、<ruby>先生<rt>せんせい</rt></ruby>は<ruby>現在<rt>げんざい</rt></ruby><ruby>海外<rt>かいがい</rt></ruby>でのフィールドワーク<ruby>中<rt>ちゅう</rt></ruby>で、<ruby>来週<rt>らいしゅう</rt></ruby><ruby>半<rt>なか</rt></ruby>ばまで<ruby>連絡<rt>れんらく</rt></ruby>がつきにくいと<ruby>聞<rt>き</rt></ruby>いているよ。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span>なるほど、そうでしたか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>刊行予定日<rt>かんこうよていび</rt></ruby>に<ruby>間<rt>ま</rt></ruby>に<ruby>合<rt>あ</rt></ruby>わせるためには、<ruby>先<rt>さき</rt></ruby>にデザイナーへ<ruby>装丁<rt>そうてい</rt></ruby>の<ruby>基本<rt>きほん</rt></ruby>ラフ<ruby>案<rt>あん</rt></ruby>を<ruby>発注<rt>はっちゅう</rt></ruby>しておき、<ruby>推薦<rt>すいせん</rt></ruby><ruby>文<rt>ぶん</rt></ruby>のスペースを<ruby>確保<rt>かくほ</rt></ruby>したレイアウトを<ruby>作<rt>つく</rt></ruby>ってもらうのが<ruby>先決<rt>せんけつ</rt></ruby>だ。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>承知<rt>しょうち</rt></ruby>いたしました。では<ruby>装丁<rt>そうてい</rt></ruby>デザイナーに<ruby>連絡<rt>れんらく</rt></ruby>し、レイアウト<ruby>作成<rt>さくせい</rt></ruby>を<ruby>先行<rt>せんこう</rt></ruby>して<ruby>依頼<rt>いらい</rt></ruby>します。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>うん、<ruby>原田<rt>はらだ</rt></ruby><ruby>先生<rt>せんせい</rt></ruby>への<ruby>正式<rt>せいしき</rt></ruby>な<ruby>依頼<rt>いらい</rt></ruby><ruby>状<rt>じょう</rt></ruby>の<ruby>送付<rt>そうふ</rt></ruby>は、<ruby>先生<rt>せんせい</rt></ruby>の<ruby>帰国日程<rt>きこくにってい</rt></ruby>が<ruby>確定<rt>かくてい</rt></ruby>してからでいいよ。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>担当<rt>たんとう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>はこのあと、まず<ruby>何<rt>なに</rt></ruby>をしますか。</p></div>",
      "prompt_ruby": "<ruby>担当<rt>たんとう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>はこの<ruby>後<rt>あと</rt></ruby>、まず<ruby>何<rt>なに</rt></ruby>をしますか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q5.jpg",
      "image": "images/listening_n1/n1_q5.jpg",
      "choices_ruby": [
        "<ruby>原田<rt>はらだ</rt></ruby><ruby>教授<rt>きょうじゅ</rt></ruby>に<ruby>海外<rt>かいがい</rt></ruby><ruby>出張<rt>しゅっちょう</rt></ruby><ruby>先<rt>さき</rt></ruby>へ<ruby>電話<rt>でんわ</rt></ruby>をかける。",
        "<ruby>装丁<rt>そうてい</rt></ruby>デザイナーに<ruby>連絡<rt>れんらく</rt></ruby>して<ruby>基本<rt>きほん</rt></ruby>レイアウトの<ruby>作成<rt>さくせい</rt></ruby>を<ruby>先行<rt>せんこう</rt></ruby><ruby>依頼<rt>いらい</rt></ruby>する。",
        "<ruby>本<rt>ほん</rt></ruby>の<ruby>原稿<rt>げんこう</rt></ruby>を<ruby>印刷所<rt>いんさつしょ</rt></ruby>に<ruby>即座<rt>そくざ</rt></ruby>に<ruby>入<rt>にゅう</rt></ruby><ruby>稿<rt>こう</rt></ruby>する。",
        "<ruby>環境<rt>かんきょう</rt></ruby><ruby>問題<rt>もんだい</rt></ruby>に<ruby>関<rt>かん</rt></ruby>する<ruby>別<rt>べつ</rt></ruby>の<ruby>新書<rt>しんしょ</rt></ruby>を<ruby>企画<rt>きかく</rt></ruby>する。"
      ]
    },
    {
      "q_num": 6,
      "section_id": "sec1",
      "section_name": "問題1 課題理解",
      "situation": "IT企業のセキュリティ部門で責任者と技術者が不正アクセスへの対策について話しています。技術者はこのあと、まず何を行いますか。",
      "speech_audio_text": "だいろくもん。アイティーきぎょうのセキュリティ部門で責任者と技術者が話しています。技術者はこのあと、まずなにを行いますか。\n\n外部サーバーに対する不審な通信ログが検知されたわ。現在の影響範囲は確認できている？\n\nはい、侵入検知システムが遮断したため、基幹データベースへの到達は阻止されております。ただ、公開ウェブサーバーのステージング領域で一部設定ファイルの改ざんが試みられた痕跡があります。\n\n直ちに当該サーバーのネットワーク接続を隔離して、他システムへの波及を防ぎなさい。\n\n了解しました。ログの保全と侵入経路の特定はそのあとに行いますか。\n\nええ、隔離を完了させたらフォレンジック用のバックアップを取得し、攻撃手法の分析に入りましょう。\n\nわかりました。直ちに該当サーバーをネットワークから物理的・論理的に切り離します。\n\n技術者はこのあと、まずなにを行いますか。",
      "prompt": "技術者はこの後、まず何を行いますか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q6.mp3",
      "choices": [
        "<ruby>該当<rt>がいとう</rt></ruby>サーバーをネットワークから<ruby>直<rt>ただ</rt></ruby>ちに<ruby>隔離<rt>かくり</rt></ruby>・<ruby>遮断<rt>しゃだん</rt></ruby>する。",
        "<ruby>社内<rt>しゃない</rt></ruby><ruby>全体<rt>ぜんたい</rt></ruby>にサイバー<ruby>攻撃<rt>こうげき</rt></ruby>に<ruby>関<rt>かん</rt></ruby>する<ruby>警告<rt>けいこく</rt></ruby>メールを<ruby>送信<rt>そうしん</rt></ruby>する。",
        "<ruby>侵入<rt>しんにゅう</rt></ruby>ログの<ruby>詳細<rt>しょうさい</rt></ruby>なフォレンジック<ruby>分析<rt>ぶんせき</rt></ruby>を<ruby>行<rt>おこな</rt></ruby>う。",
        "<ruby>基幹<rt>きかん</rt></ruby>データベースの<ruby>全<rt>ぜん</rt></ruby>データを<ruby>消去<rt>しょうきょ</rt></ruby>する。"
      ],
      "answer": 0,
      "explanation": {
        "ja": "<ruby>責任<rt>せきにん</rt></ruby><ruby>者<rt>しゃ</rt></ruby>は「<ruby>直<rt>ただ</rt></ruby>ちに<ruby>当該<rt>とうがい</rt></ruby>サーバーのネットワーク<ruby>接続<rt>せつぞく</rt></ruby>を<ruby>隔離<rt>かくり</rt></ruby>して<ruby>他<rt>ほか</rt></ruby>システムへの<ruby>波及<rt>はきゅう</rt></ruby>を<ruby>防<rt>ふせ</rt></ruby>ぎなさい」と<ruby>最<rt>さい</rt></ruby><ruby>優先<rt>ゆうせん</rt></ruby>の<ruby>指示<rt>しじ</rt></ruby>を<ruby>出<rt>だ</rt></ruby>し、<ruby>技術<rt>ぎじゅつ</rt></ruby><ruby>者<rt>しゃ</rt></ruby>も「<ruby>直<rt>ただ</rt></ruby>ちに<ruby>該当<rt>がいとう</rt></ruby>サーバーをネットワークから<ruby>切<rt>き</rt></ruby>り<ruby>離<rt>はな</rt></ruby>します」と<ruby>答<rt>こた</rt></ruby>えています。<ruby>選択肢<rt>せんたくし</rt></ruby>1が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The manager directs him to isolate the affected server's network connection immediately to prevent lateral spread before conducting forensic analysis. Choice 1 is correct.",
        "zh": "主管命令立即隔離該伺服器的網路連線以防波及其他系統，工程師也回答立即進行切離，因此最先做的是選項1。",
        "ko": "책임자가 다른 시스템으로의 확산을 막기 위해 해당 서버의 네트워크 연결을 즉시 격리하라고 최우선 지시를 내렸으므로 1번이 정답입니다."
      },
      "section": "問題1 課題理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】IT<ruby>企業<rt>きぎょう</rt></ruby>のセキュリティ<ruby>部門<rt>ぶもん</rt></ruby>で<ruby>責任<rt>せきにん</rt></ruby><ruby>者<rt>しゃ</rt></ruby>と<ruby>技術<rt>ぎじゅつ</rt></ruby><ruby>者<rt>しゃ</rt></ruby>が<ruby>不正<rt>ふせい</rt></ruby>アクセスへの<ruby>対策<rt>たいさく</rt></ruby>について<ruby>話<rt>はな</rt></ruby>しています。<ruby>技術<rt>ぎじゅつ</rt></ruby><ruby>者<rt>しゃ</rt></ruby>はこのあと、まず<ruby>何<rt>なに</rt></ruby>を<ruby>行<rt>おこな</rt></ruby>いますか。</p><p class=\"text-xs text-slate-700\">IT<ruby>企業<rt>きぎょう</rt></ruby>のセキュリティ<ruby>部門<rt>ぶもん</rt></ruby>で<ruby>責任<rt>せきにん</rt></ruby><ruby>者<rt>しゃ</rt></ruby>と<ruby>技術<rt>ぎじゅつ</rt></ruby><ruby>者<rt>しゃ</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>技術<rt>ぎじゅつ</rt></ruby><ruby>者<rt>しゃ</rt></ruby>はこのあと、まず<ruby>何<rt>なに</rt></ruby>を<ruby>行<rt>おこな</rt></ruby>いますか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>外部<rt>がいぶ</rt></ruby>サーバーに<ruby>対<rt>たい</rt></ruby>する<ruby>不審<rt>ふしん</rt></ruby>な<ruby>通信<rt>つうしん</rt></ruby>ログが<ruby>検知<rt>けんち</rt></ruby>されたわ。<ruby>現在<rt>げんざい</rt></ruby>の<ruby>影響<rt>えいきょう</rt></ruby><ruby>範囲<rt>はんい</rt></ruby>は<ruby>確認<rt>かくにん</rt></ruby>できている？</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>はい、<ruby>侵入<rt>しんにゅう</rt></ruby><ruby>検知<rt>けんち</rt></ruby>システムが<ruby>遮断<rt>しゃだん</rt></ruby>したため、<ruby>基幹<rt>きかん</rt></ruby>データベースへの<ruby>到達<rt>とうたつ</rt></ruby>は<ruby>阻止<rt>そし</rt></ruby>されております。ただ、<ruby>公開<rt>こうかい</rt></ruby>ウェブサーバーのステージング<ruby>領域<rt>りょういき</rt></ruby>で<ruby>一部<rt>いちぶ</rt></ruby><ruby>設定<rt>せってい</rt></ruby>ファイルの<ruby>改<rt>かい</rt></ruby>ざんが<ruby>試<rt>こころ</rt></ruby>みられた<ruby>痕跡<rt>こんせき</rt></ruby>があります。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>直<rt>ただ</rt></ruby>ちに<ruby>当該<rt>とうがい</rt></ruby>サーバーのネットワーク<ruby>接続<rt>せつぞく</rt></ruby>を<ruby>隔離<rt>かくり</rt></ruby>して、<ruby>他<rt>ほか</rt></ruby>システムへの<ruby>波及<rt>はきゅう</rt></ruby>を<ruby>防<rt>ふせ</rt></ruby>ぎなさい。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>了解<rt>りょうかい</rt></ruby>しました。ログの<ruby>保全<rt>ほぜん</rt></ruby>と<ruby>侵入<rt>しんにゅう</rt></ruby><ruby>経路<rt>けいろ</rt></ruby>の<ruby>特定<rt>とくてい</rt></ruby>はその<ruby>後<rt>あと</rt></ruby>に<ruby>行<rt>おこな</rt></ruby>いますか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span>ええ、<ruby>隔離<rt>かくり</rt></ruby>を<ruby>完了<rt>かんりょう</rt></ruby>させたらフォレンジック<ruby>用<rt>よう</rt></ruby>のバックアップを<ruby>取得<rt>しゅとく</rt></ruby>し、<ruby>攻撃<rt>こうげき</rt></ruby><ruby>手法<rt>しゅほう</rt></ruby>の<ruby>分析<rt>ぶんせき</rt></ruby>に<ruby>入<rt>はい</rt></ruby>りましょう。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>わかりました。<ruby>直<rt>ただ</rt></ruby>ちに<ruby>該当<rt>がいとう</rt></ruby>サーバーをネットワークから<ruby>物理<rt>ぶつり</rt></ruby><ruby>的<rt>てき</rt></ruby>・<ruby>論理<rt>ろんり</rt></ruby><ruby>的<rt>てき</rt></ruby>に<ruby>切<rt>き</rt></ruby>り<ruby>離<rt>はな</rt></ruby>します。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>技術<rt>ぎじゅつ</rt></ruby><ruby>者<rt>しゃ</rt></ruby>はこのあと、まず<ruby>何<rt>なに</rt></ruby>を<ruby>行<rt>おこな</rt></ruby>いますか。</p></div>",
      "prompt_ruby": "<ruby>技術<rt>ぎじゅつ</rt></ruby><ruby>者<rt>しゃ</rt></ruby>はこの<ruby>後<rt>あと</rt></ruby>、まず<ruby>何<rt>なに</rt></ruby>を<ruby>行<rt>おこな</rt></ruby>いますか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q6.jpg",
      "image": "images/listening_n1/n1_q6.jpg",
      "choices_ruby": [
        "<ruby>該当<rt>がいとう</rt></ruby>サーバーをネットワークから<ruby>直<rt>ただ</rt></ruby>ちに<ruby>隔離<rt>かくり</rt></ruby>・<ruby>遮断<rt>しゃだん</rt></ruby>する。",
        "<ruby>社内<rt>しゃない</rt></ruby><ruby>全体<rt>ぜんたい</rt></ruby>にサイバー<ruby>攻撃<rt>こうげき</rt></ruby>に<ruby>関<rt>かん</rt></ruby>する<ruby>警告<rt>けいこく</rt></ruby>メールを<ruby>送信<rt>そうしん</rt></ruby>する。",
        "<ruby>侵入<rt>しんにゅう</rt></ruby>ログの<ruby>詳細<rt>しょうさい</rt></ruby>なフォレンジック<ruby>分析<rt>ぶんせき</rt></ruby>を<ruby>行<rt>おこな</rt></ruby>う。",
        "<ruby>基幹<rt>きかん</rt></ruby>データベースの<ruby>全<rt>ぜん</rt></ruby>データを<ruby>消去<rt>しょうきょ</rt></ruby>する。"
      ]
    },
    {
      "q_num": 7,
      "section_id": "sec2",
      "section_name": "問題2 ポイント理解",
      "situation": "大学のキャリア支援センターで相談員と男子学生が話しています。学生が第一志望の業界を変更した決定的な理由は何ですか。",
      "speech_audio_text": "だいななもん。大学でキャリア相談員と学生が話しています。学生がだいいちしぼうの業界を変更した決定的な理由はなんですか。\n\n佐々木君、以前は大手金融機関を目指してインターンにも参加していたわよね。最近、再生可能エネルギー関連のベンチャーに志望先を変更したと聞いたけれど。\n\nはい。金融のインターンも非常に勉強になり、待遇面でも魅力的だったのですが、業務が細分化されていて自分が社会にどう貢献できているのか手応えを感じにくかったんです。\n\nなるほどね。\n\nエネルギー企業でしゃいんのかたがたが、地域社会の課題解決に向けてひとりひとりが裁量を持って情熱的に動いている姿を目の当たりにして、自分も手触り感のある社会的インパクトを追求したいと強く実感したんです。それが一番の決め手でした。\n\n学生がだいいちしぼうの業界を変更した決定的な理由はなんですか。",
      "prompt": "学生が第一志望の業界を変更した決定的な理由は何ですか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q7.mp3",
      "choices": [
        "<ruby>金融<rt>きんゆう</rt></ruby><ruby>業界<rt>ぎょうかい</rt></ruby>の<ruby>給与<rt>きゅうよ</rt></ruby>や<ruby>待遇<rt>たいぐう</rt></ruby>が<ruby>著<rt>いちじる</rt></ruby>しく<ruby>悪化<rt>あっか</rt></ruby>したから。",
        "<ruby>教授<rt>きょうじゅ</rt></ruby>から<ruby>金融<rt>きんゆう</rt></ruby><ruby>業界<rt>ぎょうかい</rt></ruby>への<ruby>就職<rt>しゅうしょく</rt></ruby>を<ruby>強<rt>つよ</rt></ruby>く<ruby>反対<rt>はんたい</rt></ruby>されたから。",
        "<ruby>裁量<rt>さいりょう</rt></ruby>を<ruby>持<rt>も</rt></ruby>って<ruby>手触<rt>てざわ</rt></ruby>り<ruby>感<rt>かん</rt></ruby>のある<ruby>社会<rt>しゃかい</rt></ruby><ruby>貢献<rt>こうけん</rt></ruby>・<ruby>課題<rt>かだい</rt></ruby><ruby>解決<rt>かいけつ</rt></ruby>に<ruby>携<rt>たずさ</rt></ruby>わりたいと<ruby>感<rt>かん</rt></ruby>じたから。",
        "エネルギー<ruby>企業<rt>きぎょう</rt></ruby>の<ruby>試験日程<rt>しけんにってい</rt></ruby>が<ruby>早<rt>はや</rt></ruby>かったから。"
      ],
      "answer": 2,
      "explanation": {
        "ja": "<ruby>学生<rt>がくせい</rt></ruby>は、<ruby>細分<rt>さいぶん</rt></ruby><ruby>化<rt>か</rt></ruby>された<ruby>業務<rt>ぎょうむ</rt></ruby>よりも「<ruby>一人<rt>ひとり</rt></ruby>ひとりが<ruby>裁量<rt>さいりょう</rt></ruby>を<ruby>持<rt>も</rt></ruby>って<ruby>情熱<rt>じょうねつ</rt></ruby><ruby>的<rt>てき</rt></ruby>に<ruby>動<rt>うご</rt></ruby>き、<ruby>手触<rt>てざわ</rt></ruby>り<ruby>感<rt>かん</rt></ruby>のある<ruby>社会<rt>しゃかい</rt></ruby><ruby>的<rt>てき</rt></ruby>インパクトを<ruby>追求<rt>ついきゅう</rt></ruby>したいと<ruby>実感<rt>じっかん</rt></ruby>したこと」が<ruby>一番<rt>いちばん</rt></ruby>の<ruby>決<rt>き</rt></ruby>め<ruby>手<rt>て</rt></ruby>だと<ruby>語<rt>かた</rt></ruby>っています。<ruby>選択肢<rt>せんたくし</rt></ruby>3が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The decisive factor was his desire to have personal discretion and tangible, hands-on social impact solving community problems. Choice 3 is correct.",
        "zh": "決定性原因是他看到能源企業員工擁有自主裁量權並充滿熱情，從而強烈渴望親手創造具有實質手感的社會貢獻與影響力，因此選項3正確。",
        "ko": "학생은 세분화된 업무보다 개인이 재량권을 갖고 피부로 와닿는 사회적 기여와 문제 해결에 주도적으로 참여하고 싶다는 점이 결정적 이유라고 밝혔으므로 3번이 정답입니다."
      },
      "section": "問題2 ポイント理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>大学<rt>だいがく</rt></ruby>のキャリア<ruby>支援<rt>しえん</rt></ruby>センターで<ruby>相談<rt>そうだん</rt></ruby><ruby>員<rt>いん</rt></ruby>と<ruby>男子<rt>だんし</rt></ruby><ruby>学生<rt>がくせい</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>学生<rt>がくせい</rt></ruby>が<ruby>第一志望<rt>だいいちしぼう</rt></ruby>の<ruby>業界<rt>ぎょうかい</rt></ruby>を<ruby>変更<rt>へんこう</rt></ruby>した<ruby>決定的<rt>けっていてき</rt></ruby>な<ruby>理由<rt>りゆう</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p><p class=\"text-xs text-slate-700\"><ruby>大学<rt>だいがく</rt></ruby>でキャリア<ruby>相談<rt>そうだん</rt></ruby><ruby>員<rt>いん</rt></ruby>と<ruby>学生<rt>がくせい</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>学生<rt>がくせい</rt></ruby>が<ruby>第一志望<rt>だいいちしぼう</rt></ruby>の<ruby>業界<rt>ぎょうかい</rt></ruby>を<ruby>変更<rt>へんこう</rt></ruby>した<ruby>決定的<rt>けっていてき</rt></ruby>な<ruby>理由<rt>りゆう</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>佐々木<rt>ささき</rt></ruby><ruby>君<rt>くん</rt></ruby>、<ruby>以前<rt>いぜん</rt></ruby>は<ruby>大手<rt>おおて</rt></ruby><ruby>金融<rt>きんゆう</rt></ruby><ruby>機関<rt>きかん</rt></ruby>を<ruby>目指<rt>めざ</rt></ruby>してインターンにも<ruby>参加<rt>さんか</rt></ruby>していたわよね。<ruby>最近<rt>さいきん</rt></ruby>、<ruby>再生<rt>さいせい</rt></ruby><ruby>可能<rt>かのう</rt></ruby>エネルギー<ruby>関連<rt>かんれん</rt></ruby>のベンチャーに<ruby>志望<rt>しぼう</rt></ruby><ruby>先<rt>さき</rt></ruby>を<ruby>変更<rt>へんこう</rt></ruby>したと<ruby>聞<rt>き</rt></ruby>いたけれど。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>はい。<ruby>金融<rt>きんゆう</rt></ruby>のインターンも<ruby>非常<rt>ひじょう</rt></ruby>に<ruby>勉強<rt>べんきょう</rt></ruby>になり、<ruby>待遇<rt>たいぐう</rt></ruby><ruby>面<rt>めん</rt></ruby>でも<ruby>魅力<rt>みりょく</rt></ruby><ruby>的<rt>てき</rt></ruby>だったのですが、<ruby>業務<rt>ぎょうむ</rt></ruby>が<ruby>細分<rt>さいぶん</rt></ruby><ruby>化<rt>か</rt></ruby>されていて<ruby>自分<rt>じぶん</rt></ruby>が<ruby>社会<rt>しゃかい</rt></ruby>にどう<ruby>貢献<rt>こうけん</rt></ruby>できているのか<ruby>手応<rt>てごた</rt></ruby>えを<ruby>感<rt>かん</rt></ruby>じにくかったんです。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span>なるほどね。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>エネルギー<ruby>企業<rt>きぎょう</rt></ruby>で<ruby>社員<rt>しゃいん</rt></ruby>の<ruby>方々<rt>かたがた</rt></ruby>が、<ruby>地域<rt>ちいき</rt></ruby><ruby>社会<rt>しゃかい</rt></ruby>の<ruby>課題<rt>かだい</rt></ruby><ruby>解決<rt>かいけつ</rt></ruby>に<ruby>向<rt>む</rt></ruby>けて<ruby>一人<rt>ひとり</rt></ruby>ひとりが<ruby>裁量<rt>さいりょう</rt></ruby>を<ruby>持<rt>も</rt></ruby>って<ruby>情熱<rt>じょうねつ</rt></ruby><ruby>的<rt>てき</rt></ruby>に<ruby>動<rt>うご</rt></ruby>いている<ruby>姿<rt>すがた</rt></ruby>を<ruby>目<rt>ま</rt></ruby>の<ruby>当<rt>あ</rt></ruby>たりにして、<ruby>自分<rt>じぶん</rt></ruby>も<ruby>手触<rt>てざわ</rt></ruby>り<ruby>感<rt>かん</rt></ruby>のある<ruby>社会<rt>しゃかい</rt></ruby><ruby>的<rt>てき</rt></ruby>インパクトを<ruby>追求<rt>ついきゅう</rt></ruby>したいと<ruby>強<rt>つよ</rt></ruby>く<ruby>実感<rt>じっかん</rt></ruby>したんです。それが<ruby>一番<rt>いちばん</rt></ruby>の<ruby>決<rt>き</rt></ruby>め<ruby>手<rt>て</rt></ruby>でした。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>学生<rt>がくせい</rt></ruby>が<ruby>第一志望<rt>だいいちしぼう</rt></ruby>の<ruby>業界<rt>ぎょうかい</rt></ruby>を<ruby>変更<rt>へんこう</rt></ruby>した<ruby>決定的<rt>けっていてき</rt></ruby>な<ruby>理由<rt>りゆう</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p></div>",
      "prompt_ruby": "<ruby>学生<rt>がくせい</rt></ruby>が<ruby>第一志望<rt>だいいちしぼう</rt></ruby>の<ruby>業界<rt>ぎょうかい</rt></ruby>を<ruby>変更<rt>へんこう</rt></ruby>した<ruby>決定的<rt>けっていてき</rt></ruby>な<ruby>理由<rt>りゆう</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q7.jpg",
      "image": "images/listening_n1/n1_q7.jpg",
      "choices_ruby": [
        "<ruby>金融<rt>きんゆう</rt></ruby><ruby>業界<rt>ぎょうかい</rt></ruby>の<ruby>給与<rt>きゅうよ</rt></ruby>や<ruby>待遇<rt>たいぐう</rt></ruby>が<ruby>著<rt>いちじる</rt></ruby>しく<ruby>悪化<rt>あっか</rt></ruby>したから。",
        "<ruby>教授<rt>きょうじゅ</rt></ruby>から<ruby>金融<rt>きんゆう</rt></ruby><ruby>業界<rt>ぎょうかい</rt></ruby>への<ruby>就職<rt>しゅうしょく</rt></ruby>を<ruby>強<rt>つよ</rt></ruby>く<ruby>反対<rt>はんたい</rt></ruby>されたから。",
        "<ruby>裁量<rt>さいりょう</rt></ruby>を<ruby>持<rt>も</rt></ruby>って<ruby>手触<rt>てざわ</rt></ruby>り<ruby>感<rt>かん</rt></ruby>のある<ruby>社会<rt>しゃかい</rt></ruby><ruby>貢献<rt>こうけん</rt></ruby>・<ruby>課題<rt>かだい</rt></ruby><ruby>解決<rt>かいけつ</rt></ruby>に<ruby>携<rt>たずさ</rt></ruby>わりたいと<ruby>感<rt>かん</rt></ruby>じたから。",
        "エネルギー<ruby>企業<rt>きぎょう</rt></ruby>の<ruby>試験日程<rt>しけんにってい</rt></ruby>が<ruby>早<rt>はや</rt></ruby>かったから。"
      ]
    },
    {
      "q_num": 8,
      "section_id": "sec2",
      "section_name": "問題2 ポイント理解",
      "situation": "メーカーの開発会議でプロジェクトリーダーが話しています。新製品の発売を延期した最大の理由は何ですか。",
      "speech_audio_text": "だいはちもん。メーカーの開発会議でリーダーが話しています。新製品の発売を延期した最大の理由はなんですか。\n\n来月予定していた新型スマート家電のリリースですが、役員会でさんかげつの延期が決定されました。部材の調達やアプリのインターフェース設計についてはほぼ計画通りに進捗しており、製品自体の機能面での問題はありません。しかし、先週実施した最終セキュリティテストにおいて、特定のネットワーク環境下で極めて稀に暗号化通信に脆弱性がしょうじる可能性が排除できないことが判明しました。ユーザーのプライバシー保護を絶対条件とする当社のブランド理念に鑑み、このリスクを完全に解消してから市場に投入すべきであると判断しました。\n\n新製品の発売を延期した最大の理由はなんですか。",
      "prompt": "新製品の発売を延期した最大の理由は何ですか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q8.mp3",
      "choices": [
        "<ruby>海外<rt>かいがい</rt></ruby>からの<ruby>重要<rt>じゅうよう</rt></ruby><ruby>部材<rt>ぶざい</rt></ruby>の<ruby>調達<rt>ちょうたつ</rt></ruby>が<ruby>大幅<rt>おおはば</rt></ruby>に<ruby>滞<rt>とどこお</rt></ruby>っているから。",
        "<ruby>競合<rt>きょうごう</rt></ruby><ruby>他社<rt>たしゃ</rt></ruby>が<ruby>同等<rt>どうとう</rt></ruby><ruby>製品<rt>せいひん</rt></ruby>を<ruby>低<rt>てい</rt></ruby><ruby>価格<rt>かかく</rt></ruby>で<ruby>発売<rt>はつばい</rt></ruby>したから。",
        "アプリの<ruby>操作<rt>そうさ</rt></ruby><ruby>画面<rt>がめん</rt></ruby>のデザインが<ruby>役員<rt>やくいん</rt></ruby><ruby>会<rt>かい</rt></ruby>で<ruby>不評<rt>ふひょう</rt></ruby>だったから。",
        "<ruby>通信<rt>つうしん</rt></ruby><ruby>暗号<rt>あんごう</rt></ruby><ruby>化<rt>か</rt></ruby>におけるセキュリティ<ruby>脆弱<rt>ぜいじゃく</rt></ruby><ruby>性<rt>せい</rt></ruby>のリスクを<ruby>完全<rt>かんぜん</rt></ruby><ruby>解消<rt>かいしょう</rt></ruby>するため。"
      ],
      "answer": 3,
      "explanation": {
        "ja": "<ruby>部材<rt>ぶざい</rt></ruby>や<ruby>機能<rt>きのう</rt></ruby>の<ruby>問題<rt>もんだい</rt></ruby>ではなく、「<ruby>暗号<rt>あんごう</rt></ruby><ruby>化<rt>か</rt></ruby><ruby>通信<rt>つうしん</rt></ruby>に<ruby>脆弱<rt>ぜいじゃく</rt></ruby><ruby>性<rt>せい</rt></ruby>が<ruby>生<rt>しょう</rt></ruby>じる<ruby>可能<rt>かのう</rt></ruby><ruby>性<rt>せい</rt></ruby>が<ruby>判明<rt>はんめい</rt></ruby>し、プライバシー<ruby>保護<rt>ほご</rt></ruby>の<ruby>理念<rt>りねん</rt></ruby>からリスクを<ruby>完全<rt>かんぜん</rt></ruby><ruby>解消<rt>かいしょう</rt></ruby>してから<ruby>投入<rt>とうにゅう</rt></ruby>するため」と<ruby>説明<rt>せつめい</rt></ruby>されています。<ruby>選択肢<rt>せんたくし</rt></ruby>4が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The primary reason was the discovery of a rare encryption vulnerability that needed full remediation to safeguard user privacy. Choice 4 is correct.",
        "zh": "最大原因是最終測試中發現特定網路環境下加密通訊存在微小脆弱性，為了貫徹隱私保護理念必須徹底消除此風險，因此選項4正確。",
        "ko": "부품 조달이나 디자인 문제가 아니라 암호화 통신 취약점 가능성을 완전히 해소하여 사용자 프라이버시를 지키기 위함이므로 4번이 정답입니다."
      },
      "section": "問題2 ポイント理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】メーカーの<ruby>開発<rt>かいはつ</rt></ruby><ruby>会議<rt>かいぎ</rt></ruby>でプロジェクトリーダーが<ruby>話<rt>はな</rt></ruby>しています。<ruby>新<rt>しん</rt></ruby><ruby>製品<rt>せいひん</rt></ruby>の<ruby>発売<rt>はつばい</rt></ruby>を<ruby>延期<rt>えんき</rt></ruby>した<ruby>最大<rt>さいだい</rt></ruby>の<ruby>理由<rt>りゆう</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p><p class=\"text-xs text-slate-700\">メーカーの<ruby>開発<rt>かいはつ</rt></ruby><ruby>会議<rt>かいぎ</rt></ruby>でリーダーが<ruby>話<rt>はな</rt></ruby>しています。<ruby>新<rt>しん</rt></ruby><ruby>製品<rt>せいひん</rt></ruby>の<ruby>発売<rt>はつばい</rt></ruby>を<ruby>延期<rt>えんき</rt></ruby>した<ruby>最大<rt>さいだい</rt></ruby>の<ruby>理由<rt>りゆう</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>来月<rt>らいげつ</rt></ruby><ruby>予定<rt>よてい</rt></ruby>していた<ruby>新型<rt>しんがた</rt></ruby>スマート<ruby>家電<rt>かでん</rt></ruby>のリリースですが、<ruby>役員<rt>やくいん</rt></ruby><ruby>会<rt>かい</rt></ruby>で3<ruby>ヶ<rt>か</rt></ruby><ruby>月<rt>げつ</rt></ruby>の<ruby>延期<rt>えんき</rt></ruby>が<ruby>決定<rt>けってい</rt></ruby>されました。<ruby>部材<rt>ぶざい</rt></ruby>の<ruby>調達<rt>ちょうたつ</rt></ruby><ruby>遅延<rt>ちえん</rt></ruby>やアプリのインターフェース<ruby>設計<rt>せっけい</rt></ruby>についてはほぼ<ruby>計画<rt>けいかく</rt></ruby><ruby>通<rt>どお</rt></ruby>りに<ruby>進捗<rt>しんちょく</rt></ruby>しており、<ruby>製品<rt>せいひん</rt></ruby><ruby>自体<rt>じたい</rt></ruby>の<ruby>機能<rt>きのう</rt></ruby><ruby>面<rt>めん</rt></ruby>での<ruby>問題<rt>もんだい</rt></ruby>はありません。しかし、<ruby>先週<rt>せんしゅう</rt></ruby><ruby>実施<rt>じっし</rt></ruby>した<ruby>最終<rt>さいしゅう</rt></ruby>セキュリティテストにおいて、<ruby>特定<rt>とくてい</rt></ruby>のネットワーク<ruby>環境<rt>かんきょう</rt></ruby><ruby>下<rt>か</rt></ruby>で<ruby>極<rt>きわ</rt></ruby>めて<ruby>稀<rt>まれ</rt></ruby>に<ruby>暗号<rt>あんごう</rt></ruby><ruby>化<rt>か</rt></ruby><ruby>通信<rt>つうしん</rt></ruby>に<ruby>脆弱<rt>ぜいじゃく</rt></ruby><ruby>性<rt>せい</rt></ruby>が<ruby>生<rt>しょう</rt></ruby>じる<ruby>可能<rt>かのう</rt></ruby><ruby>性<rt>せい</rt></ruby>が<ruby>排除<rt>はいじょ</rt></ruby>できないことが<ruby>判明<rt>はんめい</rt></ruby>しました。ユーザーのプライバシー<ruby>保護<rt>ほご</rt></ruby>を<ruby>絶対<rt>ぜったい</rt></ruby><ruby>条件<rt>じょうけん</rt></ruby>とする<ruby>当社<rt>とうしゃ</rt></ruby>のブランド<ruby>理念<rt>りねん</rt></ruby>に<ruby>鑑<rt>かんが</rt></ruby>み、このリスクを<ruby>完全<rt>かんぜん</rt></ruby>に<ruby>解消<rt>かいしょう</rt></ruby>してから<ruby>市場<rt>しじょう</rt></ruby>に<ruby>投入<rt>とうにゅう</rt></ruby>すべきであると<ruby>判断<rt>はんだん</rt></ruby>しました。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>新<rt>しん</rt></ruby><ruby>製品<rt>せいひん</rt></ruby>の<ruby>発売<rt>はつばい</rt></ruby>を<ruby>延期<rt>えんき</rt></ruby>した<ruby>最大<rt>さいだい</rt></ruby>の<ruby>理由<rt>りゆう</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p></div>",
      "prompt_ruby": "<ruby>新<rt>しん</rt></ruby><ruby>製品<rt>せいひん</rt></ruby>の<ruby>発売<rt>はつばい</rt></ruby>を<ruby>延期<rt>えんき</rt></ruby>した<ruby>最大<rt>さいだい</rt></ruby>の<ruby>理由<rt>りゆう</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q8.jpg",
      "image": "images/listening_n1/n1_q8.jpg",
      "choices_ruby": [
        "<ruby>海外<rt>かいがい</rt></ruby>からの<ruby>重要<rt>じゅうよう</rt></ruby><ruby>部材<rt>ぶざい</rt></ruby>の<ruby>調達<rt>ちょうたつ</rt></ruby>が<ruby>大幅<rt>おおはば</rt></ruby>に<ruby>滞<rt>とどこお</rt></ruby>っているから。",
        "<ruby>競合<rt>きょうごう</rt></ruby><ruby>他社<rt>たしゃ</rt></ruby>が<ruby>同等<rt>どうとう</rt></ruby><ruby>製品<rt>せいひん</rt></ruby>を<ruby>低<rt>てい</rt></ruby><ruby>価格<rt>かかく</rt></ruby>で<ruby>発売<rt>はつばい</rt></ruby>したから。",
        "アプリの<ruby>操作<rt>そうさ</rt></ruby><ruby>画面<rt>がめん</rt></ruby>のデザインが<ruby>役員<rt>やくいん</rt></ruby><ruby>会<rt>かい</rt></ruby>で<ruby>不評<rt>ふひょう</rt></ruby>だったから。",
        "<ruby>通信<rt>つうしん</rt></ruby><ruby>暗号<rt>あんごう</rt></ruby><ruby>化<rt>か</rt></ruby>におけるセキュリティ<ruby>脆弱<rt>ぜいじゃく</rt></ruby><ruby>性<rt>せい</rt></ruby>のリスクを<ruby>完全<rt>かんぜん</rt></ruby><ruby>解消<rt>かいしょう</rt></ruby>するため。"
      ]
    },
    {
      "q_num": 9,
      "section_id": "sec2",
      "section_name": "問題2 ポイント理解",
      "situation": "地方自治体の観光課で課長と職員が話しています。今年度のインバウンド施策で最も注力すべき点は何ですか。",
      "speech_audio_text": "だいきゅうもん。自治体の観光課で課長と職員が話しています。今年度の施策で最も注力すべき点はなんですか。\n\n昨年度は多言語パンフレットの刷新やむりょうワイファイの増設など受入環境の整備を進めましたが、今年度はどのような方針で行きましょうか。\n\nインフラ整備がひととおり完了した今、求められているのは「滞在時間の長期化と消費単価の向上」だよ。名所をバスで慌ただしく巡る通過型の観光ではなく、伝統文化体験や農泊など、地域の暮らしに深く入り込む高付加価値な滞在型コンテンツの開発に予算とリソースを集中させたい。\n\nなるほど、観光客の数そのものを追うのではなく、地域経済への還元度を高めるわけですね。\n\nその通りだ。\n\n今年度の施策で最も注力すべき点はなんですか。",
      "prompt": "今年度の施策で最も注力すべき点は何ですか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q9.mp3",
      "choices": [
        "<ruby>地域<rt>ちいき</rt></ruby>の<ruby>暮<rt>く</rt></ruby>らしに<ruby>深<rt>ふか</rt></ruby>く<ruby>入<rt>はい</rt></ruby>り<ruby>込<rt>こ</rt></ruby>む<ruby>高<rt>こう</rt></ruby><ruby>付加<rt>ふか</rt></ruby><ruby>価値<rt>かち</rt></ruby>な<ruby>滞在<rt>たいざい</rt></ruby><ruby>型<rt>がた</rt></ruby>コンテンツの<ruby>開発<rt>かいはつ</rt></ruby>",
        "<ruby>観光<rt>かんこう</rt></ruby>バスの<ruby>運賃<rt>うんちん</rt></ruby><ruby>無料<rt>むりょう</rt></ruby><ruby>化<rt>か</rt></ruby>キャンペーン",
        "<ruby>観光<rt>かんこう</rt></ruby><ruby>客<rt>きゃく</rt></ruby>の<ruby>絶対<rt>ぜったい</rt></ruby><ruby>数<rt>すう</rt></ruby>を<ruby>増<rt>ふ</rt></ruby>やすための<ruby>大<rt>だい</rt></ruby><ruby>規模<rt>きぼ</rt></ruby>なテレビCM<ruby>放映<rt>ほうえい</rt></ruby>",
        "<ruby>駅前<rt>えきまえ</rt></ruby>のWi-Fiスポットのさらなる<ruby>増設<rt>ぞうせつ</rt></ruby>"
      ],
      "answer": 0,
      "explanation": {
        "ja": "<ruby>課長<rt>かちょう</rt></ruby>は「<ruby>観光<rt>かんこう</rt></ruby><ruby>客<rt>きゃく</rt></ruby>の<ruby>数<rt>かず</rt></ruby>ではなく、<ruby>滞在<rt>たいざい</rt></ruby><ruby>時間<rt>じかん</rt></ruby>の<ruby>長期<rt>ちょうき</rt></ruby><ruby>化<rt>か</rt></ruby>と<ruby>消費<rt>しょうひ</rt></ruby><ruby>単価<rt>たんか</rt></ruby><ruby>向上<rt>こうじょう</rt></ruby>を<ruby>目指<rt>めざ</rt></ruby>し、<ruby>伝統<rt>でんとう</rt></ruby><ruby>文化<rt>ぶんか</rt></ruby><ruby>体験<rt>たいけん</rt></ruby>や<ruby>農<rt>のう</rt></ruby><ruby>泊<rt>はく</rt></ruby>など<ruby>高<rt>こう</rt></ruby><ruby>付加<rt>ふか</rt></ruby><ruby>価値<rt>かち</rt></ruby>な<ruby>滞在<rt>たいざい</rt></ruby><ruby>型<rt>がた</rt></ruby>コンテンツの<ruby>開発<rt>かいはつ</rt></ruby>にリソースを<ruby>集中<rt>しゅうちゅう</rt></ruby>させる」と<ruby>明言<rt>めいげん</rt></ruby>しています。<ruby>選択肢<rt>せんたくし</rt></ruby>1が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The focus is shifting from visitor headcounts to high-value experiential stay programs that deepen engagement and economic impact. Choice 1 is correct.",
        "zh": "重點不再是追求遊客數量，而是集中資源開發深度體驗傳統文化與農宿等高附加價值的在地居留型內容，因此選項1正確。",
        "ko": "단순 관광객 수가 아니라 체류 시간 연장 및 소비 단가 향상을 위해 전통문화 체험 등 고부가가치 체류형 콘텐츠 개발에 집중하겠다고 밝혔으므로 1번이 정답입니다."
      },
      "section": "問題2 ポイント理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>地方自治体<rt>ちほうじちたい</rt></ruby>の<ruby>観光<rt>かんこう</rt></ruby><ruby>課<rt>か</rt></ruby>で<ruby>課長<rt>かちょう</rt></ruby>と<ruby>職員<rt>しょくいん</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>今年度<rt>こんねんど</rt></ruby>のインバウンド<ruby>施策<rt>しさく</rt></ruby>で<ruby>最<rt>もっと</rt></ruby>も<ruby>注力<rt>ちゅうりょく</rt></ruby>すべき<ruby>点<rt>てん</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p><p class=\"text-xs text-slate-700\"><ruby>自治体<rt>じちたい</rt></ruby>の<ruby>観光<rt>かんこう</rt></ruby><ruby>課<rt>か</rt></ruby>で<ruby>課長<rt>かちょう</rt></ruby>と<ruby>職員<rt>しょくいん</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>今年度<rt>こんねんど</rt></ruby>の<ruby>施策<rt>しさく</rt></ruby>で<ruby>最<rt>もっと</rt></ruby>も<ruby>注力<rt>ちゅうりょく</rt></ruby>すべき<ruby>点<rt>てん</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>昨年度<rt>さくねんど</rt></ruby>は<ruby>多言<rt>たげん</rt></ruby><ruby>語<rt>ご</rt></ruby>パンフレットの<ruby>刷新<rt>さっしん</rt></ruby>や<ruby>無料<rt>むりょう</rt></ruby>Wi-Fiの<ruby>増設<rt>ぞうせつ</rt></ruby>など<ruby>受入<rt>うけいれ</rt></ruby><ruby>環境<rt>かんきょう</rt></ruby>の<ruby>整備<rt>せいび</rt></ruby>を<ruby>進<rt>すす</rt></ruby>めましたが、<ruby>今年度<rt>こんねんど</rt></ruby>はどのような<ruby>方針<rt>ほうしん</rt></ruby>で<ruby>行<rt>い</rt></ruby>きましょうか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>インフラ<ruby>整備<rt>せいび</rt></ruby>が<ruby>一通<rt>ひととお</rt></ruby>り<ruby>完了<rt>かんりょう</rt></ruby>した<ruby>今<rt>いま</rt></ruby>、<ruby>求<rt>もと</rt></ruby>められているのは「<ruby>滞在<rt>たいざい</rt></ruby><ruby>時間<rt>じかん</rt></ruby>の<ruby>長期<rt>ちょうき</rt></ruby><ruby>化<rt>か</rt></ruby>と<ruby>消費<rt>しょうひ</rt></ruby><ruby>単価<rt>たんか</rt></ruby>の<ruby>向上<rt>こうじょう</rt></ruby>」だよ。<ruby>名所<rt>めいしょ</rt></ruby>をバスで<ruby>慌<rt>あわ</rt></ruby>ただしく<ruby>巡<rt>めぐ</rt></ruby>る<ruby>通過<rt>つうか</rt></ruby><ruby>型<rt>がた</rt></ruby>の<ruby>観光<rt>かんこう</rt></ruby>ではなく、<ruby>伝統<rt>でんとう</rt></ruby><ruby>文化<rt>ぶんか</rt></ruby><ruby>体験<rt>たいけん</rt></ruby>や<ruby>農<rt>のう</rt></ruby><ruby>泊<rt>はく</rt></ruby>など、<ruby>地域<rt>ちいき</rt></ruby>の<ruby>暮<rt>く</rt></ruby>らしに<ruby>深<rt>ふか</rt></ruby>く<ruby>入<rt>はい</rt></ruby>り<ruby>込<rt>こ</rt></ruby>む<ruby>高<rt>こう</rt></ruby><ruby>付加<rt>ふか</rt></ruby><ruby>価値<rt>かち</rt></ruby>な<ruby>滞在<rt>たいざい</rt></ruby><ruby>型<rt>がた</rt></ruby>コンテンツの<ruby>開発<rt>かいはつ</rt></ruby>に<ruby>予算<rt>よさん</rt></ruby>とリソースを<ruby>集中<rt>しゅうちゅう</rt></ruby>させたい。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span>なるほど、<ruby>観光<rt>かんこう</rt></ruby><ruby>客<rt>きゃく</rt></ruby>の<ruby>数<rt>すう</rt></ruby>そのものを<ruby>追<rt>お</rt></ruby>うのではなく、<ruby>地域<rt>ちいき</rt></ruby><ruby>経済<rt>けいざい</rt></ruby>への<ruby>還元<rt>かんげん</rt></ruby><ruby>度<rt>ど</rt></ruby>を<ruby>高<rt>たか</rt></ruby>めるわけですね。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>その<ruby>通<rt>とお</rt></ruby>りだ。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>今年度<rt>こんねんど</rt></ruby>の<ruby>施策<rt>しさく</rt></ruby>で<ruby>最<rt>もっと</rt></ruby>も<ruby>注力<rt>ちゅうりょく</rt></ruby>すべき<ruby>点<rt>てん</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p></div>",
      "prompt_ruby": "<ruby>今年度<rt>こんねんど</rt></ruby>の<ruby>施策<rt>しさく</rt></ruby>で<ruby>最<rt>もっと</rt></ruby>も<ruby>注力<rt>ちゅうりょく</rt></ruby>すべき<ruby>点<rt>てん</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q9.jpg",
      "image": "images/listening_n1/n1_q9.jpg",
      "choices_ruby": [
        "<ruby>地域<rt>ちいき</rt></ruby>の<ruby>暮<rt>く</rt></ruby>らしに<ruby>深<rt>ふか</rt></ruby>く<ruby>入<rt>はい</rt></ruby>り<ruby>込<rt>こ</rt></ruby>む<ruby>高<rt>こう</rt></ruby><ruby>付加<rt>ふか</rt></ruby><ruby>価値<rt>かち</rt></ruby>な<ruby>滞在<rt>たいざい</rt></ruby><ruby>型<rt>がた</rt></ruby>コンテンツの<ruby>開発<rt>かいはつ</rt></ruby>",
        "<ruby>観光<rt>かんこう</rt></ruby>バスの<ruby>運賃<rt>うんちん</rt></ruby><ruby>無料<rt>むりょう</rt></ruby><ruby>化<rt>か</rt></ruby>キャンペーン",
        "<ruby>観光<rt>かんこう</rt></ruby><ruby>客<rt>きゃく</rt></ruby>の<ruby>絶対<rt>ぜったい</rt></ruby><ruby>数<rt>すう</rt></ruby>を<ruby>増<rt>ふ</rt></ruby>やすための<ruby>大<rt>だい</rt></ruby><ruby>規模<rt>きぼ</rt></ruby>なテレビCM<ruby>放映<rt>ほうえい</rt></ruby>",
        "<ruby>駅前<rt>えきまえ</rt></ruby>のWi-Fiスポットのさらなる<ruby>増設<rt>ぞうせつ</rt></ruby>"
      ]
    },
    {
      "q_num": 10,
      "section_id": "sec2",
      "section_name": "問題2 ポイント理解",
      "situation": "建築事務所で設計責任者と若手建築士が話しています。設計コンペで採用された案が高く評価された要因は何ですか。",
      "speech_audio_text": "だいじゅうもん。建築事務所で設計責任者と建築士が話しています。コンペで採用された案が高く評価された要因はなんですか。\n\n市民図書館のコンペ、うちの事務所の提案が見事採択されたわね！\n\nありがとうございます！斬新な外観デザインが目を引いたのでしょうか。\n\nもちろん造形美も評価されたけれど、審査員が最も絶賛したのは「自然採光と通風を徹底活用した環境負荷低減のパッシブデザイン」よ。空調や照明エネルギーを極限まで抑えつつ、利用者が心地よく読書できる空間設計が、市の脱炭素目標と完璧に合致したの。\n\nなるほど、環境性能と居心地の良さの両立が評価されたのですね。\n\nコンペで採用された案が高く評価された要因はなんですか。",
      "prompt": "コンペで採用された案が高く評価された要因は何ですか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q10.mp3",
      "choices": [
        "<ruby>総<rt>そう</rt></ruby><ruby>工費<rt>こうひ</rt></ruby>が<ruby>競合<rt>きょうごう</rt></ruby><ruby>他社<rt>たしゃ</rt></ruby>の<ruby>中<rt>なか</rt></ruby>で<ruby>最<rt>もっと</rt></ruby>も<ruby>安価<rt>あんか</rt></ruby>であったこと",
        "<ruby>海外<rt>かいがい</rt></ruby>の<ruby>有名<rt>ゆうめい</rt></ruby><ruby>建築<rt>けんちく</rt></ruby><ruby>家<rt>か</rt></ruby>を<ruby>設計<rt>せっけい</rt></ruby><ruby>顧問<rt>こもん</rt></ruby>として<ruby>招聘<rt>しょうへい</rt></ruby>したこと",
        "<ruby>高層<rt>こうそう</rt></ruby>タワーを<ruby>取<rt>と</rt></ruby>り<ruby>入<rt>い</rt></ruby>れた<ruby>派手<rt>はで</rt></ruby>な<ruby>外観<rt>がいかん</rt></ruby>デザインであったこと",
        "<ruby>自然<rt>しぜん</rt></ruby><ruby>光<rt>こう</rt></ruby>と<ruby>通風<rt>つうふう</rt></ruby>を<ruby>活用<rt>かつよう</rt></ruby>し<ruby>環境<rt>かんきょう</rt></ruby><ruby>負荷<rt>ふか</rt></ruby>を<ruby>低減<rt>ていげん</rt></ruby>しながら<ruby>快適<rt>かいてき</rt></ruby><ruby>性<rt>せい</rt></ruby>を<ruby>両立<rt>りょうりつ</rt></ruby>させたこと"
      ],
      "answer": 3,
      "explanation": {
        "ja": "<ruby>審査<rt>しんさ</rt></ruby><ruby>員<rt>いん</rt></ruby>が<ruby>最<rt>もっと</rt></ruby>も<ruby>絶賛<rt>ぜっさん</rt></ruby>したのは「<ruby>自然<rt>しぜん</rt></ruby><ruby>採光<rt>さいこう</rt></ruby>と<ruby>通風<rt>つうふう</rt></ruby>を<ruby>徹底<rt>てってい</rt></ruby><ruby>活用<rt>かつよう</rt></ruby>した<ruby>環境<rt>かんきょう</rt></ruby><ruby>負荷<rt>ふか</rt></ruby><ruby>低減<rt>ていげん</rt></ruby>のパッシブデザインにより、<ruby>省<rt>しょう</rt></ruby>エネと<ruby>利用<rt>りよう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>の<ruby>居心地<rt>いごこち</rt></ruby>の<ruby>良<rt>よ</rt></ruby>さを<ruby>両立<rt>りょうりつ</rt></ruby>させた<ruby>点<rt>てん</rt></ruby>」です。<ruby>選択肢<rt>せんたくし</rt></ruby>4が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The winning factor was the passive design maximizing natural light and ventilation, balancing eco-friendly energy savings with visitor comfort. Choice 4 is correct.",
        "zh": "最受評審讚賞的是充分利用自然採光與通風、大幅降低環境負荷同時兼顧舒適閱讀環境的被動式節能設計，因此選項4正確。",
        "ko": "심사위원들이 가장 높게 평가한 요인은 자연 채광과 통풍을 극대화하여 환경 부하를 낮추면서 쾌적성을 양립시킨 패시브 디자인이었으므로 4번이 정답입니다."
      },
      "section": "問題2 ポイント理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>建築<rt>けんちく</rt></ruby><ruby>事務所<rt>じむしょ</rt></ruby>で<ruby>設計<rt>せっけい</rt></ruby><ruby>責任<rt>せきにん</rt></ruby><ruby>者<rt>しゃ</rt></ruby>と<ruby>若手<rt>わかて</rt></ruby><ruby>建築<rt>けんちく</rt></ruby><ruby>士<rt>し</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>設計<rt>せっけい</rt></ruby>コンペで<ruby>採用<rt>さいよう</rt></ruby>された<ruby>案<rt>あん</rt></ruby>が<ruby>高<rt>たか</rt></ruby>く<ruby>評価<rt>ひょうか</rt></ruby>された<ruby>要因<rt>よういん</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p><p class=\"text-xs text-slate-700\"><ruby>建築<rt>けんちく</rt></ruby><ruby>事務所<rt>じむしょ</rt></ruby>で<ruby>設計<rt>せっけい</rt></ruby><ruby>責任<rt>せきにん</rt></ruby><ruby>者<rt>しゃ</rt></ruby>と<ruby>建築<rt>けんちく</rt></ruby><ruby>士<rt>し</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。コンペで<ruby>採用<rt>さいよう</rt></ruby>された<ruby>案<rt>あん</rt></ruby>が<ruby>高<rt>たか</rt></ruby>く<ruby>評価<rt>ひょうか</rt></ruby>された<ruby>要因<rt>よういん</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>市民<rt>しみん</rt></ruby><ruby>図書館<rt>としょかん</rt></ruby>のコンペ、うちの<ruby>事務所<rt>じむしょ</rt></ruby>の<ruby>提案<rt>ていあん</rt></ruby>が<ruby>見事<rt>みごと</rt></ruby><ruby>採択<rt>さいたく</rt></ruby>されたわね！</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>ありがとうございます！<ruby>斬新<rt>ざんしん</rt></ruby>な<ruby>外観<rt>がいかん</rt></ruby>デザインが<ruby>目<rt>め</rt></ruby>を<ruby>引<rt>ひ</rt></ruby>いたのでしょうか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span>もちろん<ruby>造形<rt>ぞうけい</rt></ruby><ruby>美<rt>び</rt></ruby>も<ruby>評価<rt>ひょうか</rt></ruby>されたけれど、<ruby>審査<rt>しんさ</rt></ruby><ruby>員<rt>いん</rt></ruby>が<ruby>最<rt>もっと</rt></ruby>も<ruby>絶賛<rt>ぜっさん</rt></ruby>したのは「<ruby>自然<rt>しぜん</rt></ruby><ruby>採光<rt>さいこう</rt></ruby>と<ruby>通風<rt>つうふう</rt></ruby>を<ruby>徹底<rt>てってい</rt></ruby><ruby>活用<rt>かつよう</rt></ruby>した<ruby>環境<rt>かんきょう</rt></ruby><ruby>負荷<rt>ふか</rt></ruby><ruby>低減<rt>ていげん</rt></ruby>のパッシブデザイン」よ。<ruby>空調<rt>くうちょう</rt></ruby>や<ruby>照明<rt>しょうめい</rt></ruby>エネルギーを<ruby>極限<rt>きょくげん</rt></ruby>まで<ruby>抑<rt>おさ</rt></ruby>えつつ、<ruby>利用<rt>りよう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>が<ruby>心地<rt>ここち</rt></ruby>よく<ruby>読書<rt>どくしょ</rt></ruby>できる<ruby>空間<rt>くうかん</rt></ruby><ruby>設計<rt>せっけい</rt></ruby>が、<ruby>市<rt>し</rt></ruby>の<ruby>脱<rt>だつ</rt></ruby><ruby>炭素<rt>たんそ</rt></ruby><ruby>目標<rt>もくひょう</rt></ruby>と<ruby>完璧<rt>かんぺき</rt></ruby>に<ruby>合致<rt>がっち</rt></ruby>したの。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span>なるほど、<ruby>環境<rt>かんきょう</rt></ruby><ruby>性能<rt>せいのう</rt></ruby>と<ruby>居心地<rt>いごこち</rt></ruby>の<ruby>良<rt>よ</rt></ruby>さの<ruby>両立<rt>りょうりつ</rt></ruby>が<ruby>評価<rt>ひょうか</rt></ruby>されたのですね。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\">コンペで<ruby>採用<rt>さいよう</rt></ruby>された<ruby>案<rt>あん</rt></ruby>が<ruby>高<rt>たか</rt></ruby>く<ruby>評価<rt>ひょうか</rt></ruby>された<ruby>要因<rt>よういん</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p></div>",
      "prompt_ruby": "コンペで<ruby>採用<rt>さいよう</rt></ruby>された<ruby>案<rt>あん</rt></ruby>が<ruby>高<rt>たか</rt></ruby>く<ruby>評価<rt>ひょうか</rt></ruby>された<ruby>要因<rt>よういん</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q10.jpg",
      "image": "images/listening_n1/n1_q10.jpg",
      "choices_ruby": [
        "<ruby>総<rt>そう</rt></ruby><ruby>工費<rt>こうひ</rt></ruby>が<ruby>競合<rt>きょうごう</rt></ruby><ruby>他社<rt>たしゃ</rt></ruby>の<ruby>中<rt>なか</rt></ruby>で<ruby>最<rt>もっと</rt></ruby>も<ruby>安価<rt>あんか</rt></ruby>であったこと",
        "<ruby>海外<rt>かいがい</rt></ruby>の<ruby>有名<rt>ゆうめい</rt></ruby><ruby>建築<rt>けんちく</rt></ruby><ruby>家<rt>か</rt></ruby>を<ruby>設計<rt>せっけい</rt></ruby><ruby>顧問<rt>こもん</rt></ruby>として<ruby>招聘<rt>しょうへい</rt></ruby>したこと",
        "<ruby>高層<rt>こうそう</rt></ruby>タワーを<ruby>取<rt>と</rt></ruby>り<ruby>入<rt>い</rt></ruby>れた<ruby>派手<rt>はで</rt></ruby>な<ruby>外観<rt>がいかん</rt></ruby>デザインであったこと",
        "<ruby>自然<rt>しぜん</rt></ruby><ruby>光<rt>こう</rt></ruby>と<ruby>通風<rt>つうふう</rt></ruby>を<ruby>活用<rt>かつよう</rt></ruby>し<ruby>環境<rt>かんきょう</rt></ruby><ruby>負荷<rt>ふか</rt></ruby>を<ruby>低減<rt>ていげん</rt></ruby>しながら<ruby>快適<rt>かいてき</rt></ruby><ruby>性<rt>せい</rt></ruby>を<ruby>両立<rt>りょうりつ</rt></ruby>させたこと"
      ]
    },
    {
      "q_num": 11,
      "section_id": "sec2",
      "section_name": "問題2 ポイント理解",
      "situation": "大学の心理学の講義で教授が話しています。近年の研究で判明した「共感疲労」のメカニズムとして正しいものはどれですか。",
      "speech_audio_text": "だいじゅういちもん。大学の講義で教授が話しています。近年の研究で判明した共感疲労のメカニズムとして正しいものはどれですか。\n\n他者の苦しみや痛みに寄り添う「共感」は人間関係に不可欠ですが、過度な共感が心身を消耗させる「共感疲労」が注目されています。脳機能イメージング研究によれば、他者の痛みを「自らの痛み」として脳内で直接トレースしてしまう情動的共感が優位になると、ストレスホルモンが過剰分泌されて燃え尽きにつながることが分かっています。これに対し、相手の状況を冷静に理解しつつ自己と他者の境界を保つ「認知的共感」を働かせることが、疲弊を防ぎ持続的な支援を可能にする防壁となるのです。\n\n共感疲労のメカニズムとして正しいものはどれですか。",
      "prompt": "「共感疲労」のメカニズムとして正しいものはどれですか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q11.mp3",
      "choices": [
        "<ruby>他人<rt>たにん</rt></ruby>の<ruby>感情<rt>かんじょう</rt></ruby>にまったく<ruby>興味<rt>きょうみ</rt></ruby>を<ruby>持<rt>も</rt></ruby>てなくなること",
        "<ruby>長時間<rt>ちょうじかん</rt></ruby>の<ruby>睡眠<rt>すいみん</rt></ruby><ruby>不足<rt>ふそく</rt></ruby>によって<ruby>脳<rt>のう</rt></ruby>の<ruby>記憶<rt>きおく</rt></ruby><ruby>領域<rt>りょういき</rt></ruby>が<ruby>委縮<rt>いしゅく</rt></ruby>すること",
        "<ruby>他人<rt>たにん</rt></ruby>の<ruby>痛<rt>いた</rt></ruby>みを<ruby>自分<rt>じぶん</rt></ruby>の<ruby>痛<rt>いた</rt></ruby>みとして<ruby>直接<rt>ちょくせつ</rt></ruby>トレースする<ruby>情動<rt>じょうどう</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>共感<rt>きょうかん</rt></ruby>が<ruby>過度<rt>かど</rt></ruby>になること",
        "<ruby>他者<rt>たしゃ</rt></ruby>からの<ruby>批判<rt>ひはん</rt></ruby>を<ruby>極度<rt>きょくど</rt></ruby>に<ruby>恐<rt>おそ</rt></ruby>れて<ruby>会話<rt>かいわ</rt></ruby>を<ruby>避<rt>さ</rt></ruby>けること"
      ],
      "answer": 2,
      "explanation": {
        "ja": "<ruby>教授<rt>きょうじゅ</rt></ruby>は「<ruby>他者<rt>たしゃ</rt></ruby>の<ruby>痛<rt>いた</rt></ruby>みを<ruby>自<rt>みずか</rt></ruby>らの<ruby>痛<rt>いた</rt></ruby>みとして<ruby>脳<rt>のう</rt></ruby><ruby>内<rt>ない</rt></ruby>で<ruby>直接<rt>ちょくせつ</rt></ruby>トレースしてしまう<ruby>情動<rt>じょうどう</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>共感<rt>きょうかん</rt></ruby>が<ruby>優位<rt>ゆうい</rt></ruby>になるとストレスホルモンが<ruby>過剰<rt>かじょう</rt></ruby><ruby>分泌<rt>ぶんぴつ</rt></ruby>され<ruby>燃<rt>も</rt></ruby>え<ruby>尽<rt>つ</rt></ruby>きにつながる」と<ruby>説明<rt>せつめい</rt></ruby>しています。<ruby>選択肢<rt>せんたくし</rt></ruby>3が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "Compassion fatigue occurs when emotional empathy excessively mirrors others' suffering as one's own pain, causing stress overload. Choice 3 is correct.",
        "zh": "教授說明當大腦將他人的痛苦直接當作自身痛苦進行情動投射的「情動性共情」過度佔上風時，會過量分泌壓力荷爾蒙導致倦怠，因此選項3正確。",
        "ko": "타인의 고통을 자신의 고통으로 뇌에서 직접 트레이스하는 정동적 공감이 과도해지면 스트레스 호르몬 과다 분비로 번아웃이 발생한다고 설명했으므로 3번이 정답입니다."
      },
      "section": "問題2 ポイント理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>大学<rt>だいがく</rt></ruby>の<ruby>心理<rt>しんり</rt></ruby><ruby>学<rt>がく</rt></ruby>の<ruby>講義<rt>こうぎ</rt></ruby>で<ruby>教授<rt>きょうじゅ</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>近年<rt>きんねん</rt></ruby>の<ruby>研究<rt>けんきゅう</rt></ruby>で<ruby>判明<rt>はんめい</rt></ruby>した「<ruby>共感<rt>きょうかん</rt></ruby><ruby>疲労<rt>ひろう</rt></ruby>」のメカニズムとして<ruby>正<rt>ただ</rt></ruby>しいものはどれですか。</p><p class=\"text-xs text-slate-700\"><ruby>大学<rt>だいがく</rt></ruby>の<ruby>講義<rt>こうぎ</rt></ruby>で<ruby>教授<rt>きょうじゅ</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>近年<rt>きんねん</rt></ruby>の<ruby>研究<rt>けんきゅう</rt></ruby>で<ruby>判明<rt>はんめい</rt></ruby>した<ruby>共感<rt>きょうかん</rt></ruby><ruby>疲労<rt>ひろう</rt></ruby>のメカニズムとして<ruby>正<rt>ただ</rt></ruby>しいものはどれですか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>他者<rt>たしゃ</rt></ruby>の<ruby>苦<rt>くる</rt></ruby>しみや<ruby>痛<rt>いた</rt></ruby>みに<ruby>寄<rt>よ</rt></ruby>り<ruby>添<rt>そ</rt></ruby>う「<ruby>共感<rt>きょうかん</rt></ruby>」は<ruby>人間<rt>にんげん</rt></ruby><ruby>関係<rt>かんけい</rt></ruby>に<ruby>不可欠<rt>ふかけつ</rt></ruby>ですが、<ruby>過度<rt>かど</rt></ruby>な<ruby>共感<rt>きょうかん</rt></ruby>が<ruby>心身<rt>しんしん</rt></ruby>を<ruby>消耗<rt>しょうもう</rt></ruby>させる「<ruby>共感<rt>きょうかん</rt></ruby><ruby>疲労<rt>ひろう</rt></ruby>」が<ruby>注目<rt>ちゅうもく</rt></ruby>されています。<ruby>脳<rt>のう</rt></ruby><ruby>機能<rt>きのう</rt></ruby>イメージング<ruby>研究<rt>けんきゅう</rt></ruby>によれば、<ruby>他者<rt>たしゃ</rt></ruby>の<ruby>痛<rt>いた</rt></ruby>みを「<ruby>自<rt>みずか</rt></ruby>らの<ruby>痛<rt>いた</rt></ruby>み」として<ruby>脳<rt>のう</rt></ruby><ruby>内<rt>ない</rt></ruby>で<ruby>直接<rt>ちょくせつ</rt></ruby>トレースしてしまう<ruby>情動<rt>じょうどう</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>共感<rt>きょうかん</rt></ruby>が<ruby>優位<rt>ゆうい</rt></ruby>になると、ストレスホルモンが<ruby>過剰<rt>かじょう</rt></ruby><ruby>分泌<rt>ぶんぴつ</rt></ruby>されて<ruby>燃<rt>も</rt></ruby>え<ruby>尽<rt>つ</rt></ruby>きにつながることが<ruby>分<rt>わ</rt></ruby>かっています。これに<ruby>対<rt>たい</rt></ruby>し、<ruby>相手<rt>あいて</rt></ruby>の<ruby>状況<rt>じょうきょう</rt></ruby>を<ruby>冷静<rt>れいせい</rt></ruby>に<ruby>理解<rt>りかい</rt></ruby>しつつ<ruby>自己<rt>じこ</rt></ruby>と<ruby>他者<rt>たしゃ</rt></ruby>の<ruby>境界<rt>きょうかい</rt></ruby>を<ruby>保<rt>たも</rt></ruby>つ「<ruby>認知<rt>にんち</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>共感<rt>きょうかん</rt></ruby>」を<ruby>働<rt>はたら</rt></ruby>かせることが、<ruby>疲弊<rt>ひへい</rt></ruby>を<ruby>防<rt>ふせ</rt></ruby>ぎ<ruby>持続<rt>じぞく</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>支援<rt>しえん</rt></ruby>を<ruby>可能<rt>かのう</rt></ruby>にする<ruby>防壁<rt>ぼうへき</rt></ruby>となるのです。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>共感<rt>きょうかん</rt></ruby><ruby>疲労<rt>ひろう</rt></ruby>のメカニズムとして<ruby>正<rt>ただ</rt></ruby>しいものはどれですか。</p></div>",
      "prompt_ruby": "「<ruby>共感<rt>きょうかん</rt></ruby><ruby>疲労<rt>ひろう</rt></ruby>」のメカニズムとして<ruby>正<rt>ただ</rt></ruby>しいものはどれですか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q11.jpg",
      "image": "images/listening_n1/n1_q11.jpg",
      "choices_ruby": [
        "<ruby>他人<rt>たにん</rt></ruby>の<ruby>感情<rt>かんじょう</rt></ruby>にまったく<ruby>興味<rt>きょうみ</rt></ruby>を<ruby>持<rt>も</rt></ruby>てなくなること",
        "<ruby>長時間<rt>ちょうじかん</rt></ruby>の<ruby>睡眠<rt>すいみん</rt></ruby><ruby>不足<rt>ふそく</rt></ruby>によって<ruby>脳<rt>のう</rt></ruby>の<ruby>記憶<rt>きおく</rt></ruby><ruby>領域<rt>りょういき</rt></ruby>が<ruby>委縮<rt>いしゅく</rt></ruby>すること",
        "<ruby>他人<rt>たにん</rt></ruby>の<ruby>痛<rt>いた</rt></ruby>みを<ruby>自分<rt>じぶん</rt></ruby>の<ruby>痛<rt>いた</rt></ruby>みとして<ruby>直接<rt>ちょくせつ</rt></ruby>トレースする<ruby>情動<rt>じょうどう</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>共感<rt>きょうかん</rt></ruby>が<ruby>過度<rt>かど</rt></ruby>になること",
        "<ruby>他者<rt>たしゃ</rt></ruby>からの<ruby>批判<rt>ひはん</rt></ruby>を<ruby>極度<rt>きょくど</rt></ruby>に<ruby>恐<rt>おそ</rt></ruby>れて<ruby>会話<rt>かいわ</rt></ruby>を<ruby>避<rt>さ</rt></ruby>けること"
      ]
    },
    {
      "q_num": 12,
      "section_id": "sec2",
      "section_name": "問題2 ポイント理解",
      "situation": "食品メーカーの役員会で経営企画室長が話しています。国内市場での減益を補うために打ち出した重点戦略は何ですか。",
      "speech_audio_text": "だいじゅうにもん。食品メーカーの会議で室長が話しています。国内市場の減益を補うための重点戦略はなんですか。\n\n人口減少に伴う国内市場の縮小傾向は避けられず、従来型のマス向け低価格商品の薄利多売モデルは限界を迎えています。そこで当社としては、東南アジアの急成長市場へ進出すると同時に、国内においては健康寿命の延伸をサポートする「高機能・高付加価値なメディカルフード領域」へ経営資源を大胆にシフトさせます。単なる空腹を満たす食品から、個人の健康状態にパーソナライズされた栄養食へとポジションを転換することで、高い利益率を確保する狙いです。\n\n国内市場での減益を補うための重点戦略はなんですか。",
      "prompt": "国内市場での減益を補うための重点戦略は何ですか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q12.mp3",
      "choices": [
        "<ruby>広告<rt>こうこく</rt></ruby><ruby>宣伝<rt>せんでん</rt></ruby><ruby>費<rt>ひ</rt></ruby>を<ruby>全額<rt>ぜんがく</rt></ruby><ruby>削減<rt>さくげん</rt></ruby>してテレビCMを<ruby>廃止<rt>はいし</rt></ruby>すること",
        "<ruby>健康<rt>けんこう</rt></ruby><ruby>寿命<rt>じゅみょう</rt></ruby>を<ruby>支<rt>ささ</rt></ruby>える<ruby>高<rt>こう</rt></ruby><ruby>付加<rt>ふか</rt></ruby><ruby>価値<rt>かち</rt></ruby>なメディカルフード<ruby>領域<rt>りょういき</rt></ruby>へのシフト",
        "<ruby>既存<rt>きそん</rt></ruby>の<ruby>全<rt>ぜん</rt></ruby><ruby>製品<rt>せいひん</rt></ruby>の<ruby>価格<rt>かかく</rt></ruby>を<ruby>半額<rt>はんがく</rt></ruby>にして<ruby>販売<rt>はんばい</rt></ruby><ruby>数量<rt>すうりょう</rt></ruby>を<ruby>倍増<rt>ばいぞう</rt></ruby>させること",
        "<ruby>国内<rt>こくない</rt></ruby>の<ruby>全<rt>ぜん</rt></ruby><ruby>工場<rt>こうじょう</rt></ruby>を<ruby>閉鎖<rt>へいさ</rt></ruby>して<ruby>完全<rt>かんぜん</rt></ruby>に<ruby>輸入<rt>ゆにゅう</rt></ruby><ruby>専門<rt>せんもん</rt></ruby><ruby>企業<rt>きぎょう</rt></ruby>になること"
      ],
      "answer": 1,
      "explanation": {
        "ja": "<ruby>薄利多売<rt>はくりたばい</rt></ruby>から<ruby>脱却<rt>だっきゃく</rt></ruby>し、「<ruby>健康<rt>けんこう</rt></ruby><ruby>寿命<rt>じゅみょう</rt></ruby>の<ruby>延伸<rt>えんしん</rt></ruby>をサポートする<ruby>高<rt>こう</rt></ruby><ruby>機能<rt>きのう</rt></ruby>・<ruby>高<rt>こう</rt></ruby><ruby>付加<rt>ふか</rt></ruby><ruby>価値<rt>かち</rt></ruby>なメディカルフード<ruby>領域<rt>りょういき</rt></ruby>へ<ruby>経営<rt>けいえい</rt></ruby><ruby>資源<rt>しげん</rt></ruby>を<ruby>大胆<rt>だいたん</rt></ruby>にシフトさせる」と<ruby>述<rt>の</rt></ruby>べています。<ruby>選択肢<rt>せんたくし</rt></ruby>2が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The core strategy is shifting domestic resources toward high-value, personalized medical and functional foods supporting healthy longevity. Choice 2 is correct.",
        "zh": "核心策略是擺脫薄利多銷，將資源大膽轉向支援健康壽命延長的高機能、高附加價值醫療保健食品領域，因此選項2正確。",
        "ko": "박리다매에서 벗어나 건강수명을 지원하는 고기능·고부가가치 메디컬 푸드 영역으로 경영 자원을 과감히 전환하겠다고 밝혔으므로 2번이 정답입니다."
      },
      "section": "問題2 ポイント理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>食品<rt>しょくひん</rt></ruby>メーカーの<ruby>役員<rt>やくいん</rt></ruby><ruby>会<rt>かい</rt></ruby>で<ruby>経営<rt>けいえい</rt></ruby><ruby>企画<rt>きかく</rt></ruby><ruby>室長<rt>しつちょう</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>国内<rt>こくない</rt></ruby><ruby>市場<rt>しじょう</rt></ruby>での<ruby>減益<rt>げんえき</rt></ruby>を<ruby>補<rt>おぎな</rt></ruby>うために<ruby>打<rt>う</rt></ruby>ち<ruby>出<rt>だ</rt></ruby>した<ruby>重点<rt>じゅうてん</rt></ruby><ruby>戦略<rt>せんりゃく</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p><p class=\"text-xs text-slate-700\"><ruby>食品<rt>しょくひん</rt></ruby>メーカーの<ruby>会議<rt>かいぎ</rt></ruby>で<ruby>室長<rt>しつちょう</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>国内<rt>こくない</rt></ruby><ruby>市場<rt>しじょう</rt></ruby>の<ruby>減益<rt>げんえき</rt></ruby>を<ruby>補<rt>おぎな</rt></ruby>うための<ruby>重点<rt>じゅうてん</rt></ruby><ruby>戦略<rt>せんりゃく</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>人口<rt>じんこう</rt></ruby><ruby>減少<rt>げんしょう</rt></ruby>に<ruby>伴<rt>ともな</rt></ruby>う<ruby>国内<rt>こくない</rt></ruby><ruby>市場<rt>しじょう</rt></ruby>の<ruby>縮小<rt>しゅくしょう</rt></ruby><ruby>傾向<rt>けいこう</rt></ruby>は<ruby>避<rt>さ</rt></ruby>けられず、<ruby>従来<rt>じゅうらい</rt></ruby><ruby>型<rt>がた</rt></ruby>のマス<ruby>向<rt>む</rt></ruby>け<ruby>低<rt>てい</rt></ruby><ruby>価格<rt>かかく</rt></ruby><ruby>商品<rt>しょうひん</rt></ruby>の<ruby>薄利多売<rt>はくりたばい</rt></ruby>モデルは<ruby>限界<rt>げんかい</rt></ruby>を<ruby>迎<rt>むか</rt></ruby>えています。そこで<ruby>当社<rt>とうしゃ</rt></ruby>としては、<ruby>東南<rt>とうなん</rt></ruby>アジアの<ruby>急<rt>きゅう</rt></ruby><ruby>成長<rt>せいちょう</rt></ruby><ruby>市場<rt>しじょう</rt></ruby>へ<ruby>進出<rt>しんしゅつ</rt></ruby>すると<ruby>同時<rt>どうじ</rt></ruby>に、<ruby>国内<rt>こくない</rt></ruby>においては<ruby>健康<rt>けんこう</rt></ruby><ruby>寿命<rt>じゅみょう</rt></ruby>の<ruby>延伸<rt>えんしん</rt></ruby>をサポートする「<ruby>高<rt>こう</rt></ruby><ruby>機能<rt>きのう</rt></ruby>・<ruby>高<rt>こう</rt></ruby><ruby>付加<rt>ふか</rt></ruby><ruby>価値<rt>かち</rt></ruby>なメディカルフード<ruby>領域<rt>りょういき</rt></ruby>」へ<ruby>経営<rt>けいえい</rt></ruby><ruby>資源<rt>しげん</rt></ruby>を<ruby>大胆<rt>だいたん</rt></ruby>にシフトさせます。<ruby>単<rt>たん</rt></ruby>なる<ruby>空腹<rt>くうふく</rt></ruby>を<ruby>満<rt>み</rt></ruby>たす<ruby>食品<rt>しょくひん</rt></ruby>から、<ruby>個人<rt>こじん</rt></ruby>の<ruby>健康<rt>けんこう</rt></ruby><ruby>状態<rt>じょうたい</rt></ruby>にパーソナライズされた<ruby>栄養<rt>えいよう</rt></ruby><ruby>食<rt>しょく</rt></ruby>へとポジションを<ruby>転換<rt>てんかん</rt></ruby>することで、<ruby>高<rt>たか</rt></ruby>い<ruby>利益<rt>りえき</rt></ruby><ruby>率<rt>りつ</rt></ruby>を<ruby>確保<rt>かくほ</rt></ruby>する<ruby>狙<rt>ねら</rt></ruby>いです。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>国内<rt>こくない</rt></ruby><ruby>市場<rt>しじょう</rt></ruby>での<ruby>減益<rt>げんえき</rt></ruby>を<ruby>補<rt>おぎな</rt></ruby>うための<ruby>重点<rt>じゅうてん</rt></ruby><ruby>戦略<rt>せんりゃく</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p></div>",
      "prompt_ruby": "<ruby>国内<rt>こくない</rt></ruby><ruby>市場<rt>しじょう</rt></ruby>での<ruby>減益<rt>げんえき</rt></ruby>を<ruby>補<rt>おぎな</rt></ruby>うための<ruby>重点<rt>じゅうてん</rt></ruby><ruby>戦略<rt>せんりゃく</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q12.jpg",
      "image": "images/listening_n1/n1_q12.jpg",
      "choices_ruby": [
        "<ruby>広告<rt>こうこく</rt></ruby><ruby>宣伝<rt>せんでん</rt></ruby><ruby>費<rt>ひ</rt></ruby>を<ruby>全額<rt>ぜんがく</rt></ruby><ruby>削減<rt>さくげん</rt></ruby>してテレビCMを<ruby>廃止<rt>はいし</rt></ruby>すること",
        "<ruby>健康<rt>けんこう</rt></ruby><ruby>寿命<rt>じゅみょう</rt></ruby>を<ruby>支<rt>ささ</rt></ruby>える<ruby>高<rt>こう</rt></ruby><ruby>付加<rt>ふか</rt></ruby><ruby>価値<rt>かち</rt></ruby>なメディカルフード<ruby>領域<rt>りょういき</rt></ruby>へのシフト",
        "<ruby>既存<rt>きそん</rt></ruby>の<ruby>全<rt>ぜん</rt></ruby><ruby>製品<rt>せいひん</rt></ruby>の<ruby>価格<rt>かかく</rt></ruby>を<ruby>半額<rt>はんがく</rt></ruby>にして<ruby>販売<rt>はんばい</rt></ruby><ruby>数量<rt>すうりょう</rt></ruby>を<ruby>倍増<rt>ばいぞう</rt></ruby>させること",
        "<ruby>国内<rt>こくない</rt></ruby>の<ruby>全<rt>ぜん</rt></ruby><ruby>工場<rt>こうじょう</rt></ruby>を<ruby>閉鎖<rt>へいさ</rt></ruby>して<ruby>完全<rt>かんぜん</rt></ruby>に<ruby>輸入<rt>ゆにゅう</rt></ruby><ruby>専門<rt>せんもん</rt></ruby><ruby>企業<rt>きぎょう</rt></ruby>になること"
      ]
    },
    {
      "q_num": 13,
      "section_id": "sec2",
      "section_name": "問題2 ポイント理解",
      "situation": "美術館の学芸員が展示のコンセプトについて説明しています。今回の特別展で従来と異なる最大の試みは何ですか。",
      "speech_audio_text": "だいじゅうさんもん。美術館で学芸員が話しています。今回の特別展で従来と異なる最大の試みはなんですか。\n\n今回の近代美術展では、従来の「年代順」や「流派別」という教科書的な配列を完全に排しました。代わりに、「色彩」「質感」「光と影」といった鑑賞者の感覚に直接働きかけるテーマごとの空間構成を採用しています。予備知識のない来館者であっても、学術的な解説文に頼ることなく、作品と直感的に対話できる鑑賞体験を提供することが私たちの狙いです。\n\n今回の特別展で従来と異なる最大の試みはなんですか。",
      "prompt": "今回の特別展で従来と異なる最大の試みは何ですか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q13.mp3",
      "choices": [
        "すべての<ruby>絵画<rt>かいが</rt></ruby>の<ruby>解説<rt>かいせつ</rt></ruby><ruby>文<rt>ぶん</rt></ruby>を3<ruby>倍<rt>ばい</rt></ruby>の<ruby>長<rt>なが</rt></ruby>さに<ruby>増<rt>ふ</rt></ruby>やしたこと",
        "<ruby>入場<rt>にゅうじょう</rt></ruby><ruby>料<rt>りょう</rt></ruby>を<ruby>完全<rt>かんぜん</rt></ruby><ruby>無料<rt>むりょう</rt></ruby>にして<ruby>予約<rt>よやく</rt></ruby><ruby>制<rt>せい</rt></ruby>を<ruby>廃止<rt>はいし</rt></ruby>したこと",
        "<ruby>年代<rt>ねんだい</rt></ruby>や<ruby>流派<rt>りゅうは</rt></ruby><ruby>順<rt>じゅん</rt></ruby>の<ruby>配列<rt>はいれつ</rt></ruby>を<ruby>排<rt>はい</rt></ruby>し、<ruby>感覚<rt>かんかく</rt></ruby><ruby>的<rt>てき</rt></ruby>なテーマごとに<ruby>作品<rt>さくひん</rt></ruby>を<ruby>空間<rt>くうかん</rt></ruby><ruby>構成<rt>こうせい</rt></ruby>したこと",
        "すべての<ruby>作品<rt>さくひん</rt></ruby>を<ruby>写真<rt>しゃしん</rt></ruby><ruby>撮影<rt>さつえい</rt></ruby><ruby>禁止<rt>きんし</rt></ruby>にしたこと"
      ],
      "answer": 2,
      "explanation": {
        "ja": "「<ruby>従来<rt>じゅうらい</rt></ruby>の<ruby>年代<rt>ねんだい</rt></ruby><ruby>順<rt>じゅん</rt></ruby>や<ruby>流派<rt>りゅうは</rt></ruby><ruby>別<rt>べつ</rt></ruby>の<ruby>配列<rt>はいれつ</rt></ruby>を<ruby>完全<rt>かんぜん</rt></ruby>に<ruby>排<rt>はい</rt></ruby>し、<ruby>色彩<rt>しきさい</rt></ruby>や<ruby>質感<rt>しつかん</rt></ruby>など<ruby>鑑賞<rt>かんしょう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>の<ruby>感覚<rt>かんかく</rt></ruby>に<ruby>働<rt>はたら</rt></ruby>きかけるテーマごとの<ruby>空間<rt>くうかん</rt></ruby><ruby>構成<rt>こうせい</rt></ruby>を<ruby>採用<rt>さいよう</rt></ruby>した<ruby>点<rt>てん</rt></ruby>」が<ruby>最大<rt>さいだい</rt></ruby>の<ruby>試<rt>こころ</rt></ruby>みと<ruby>説明<rt>せつめい</rt></ruby>されています。<ruby>選択肢<rt>せんたくし</rt></ruby>3が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The key innovation is discarding chronological/school categorizations in favor of sensory theme-based spaces allowing intuitive aesthetic encounters. Choice 3 is correct.",
        "zh": "最大的突破在於完全摒棄依年代或流派排列的傳統做法，改以色彩、質感等直觸感官的主題式空間架構作品，因此選項3正確。",
        "ko": "연대순이나 유파별 배열을 배제하고 감각적 테마별 공간 구성을 채택하여 직관적으로 작품과 마주할 수 있게 한 점이 가장 큰 시도이므로 3번이 정답입니다."
      },
      "section": "問題2 ポイント理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>美術館<rt>びじゅつかん</rt></ruby>の<ruby>学芸<rt>がくげい</rt></ruby><ruby>員<rt>いん</rt></ruby>が<ruby>展示<rt>てんじ</rt></ruby>のコンセプトについて<ruby>説明<rt>せつめい</rt></ruby>しています。<ruby>今回<rt>こんかい</rt></ruby>の<ruby>特別<rt>とくべつ</rt></ruby><ruby>展<rt>てん</rt></ruby>で<ruby>従来<rt>じゅうらい</rt></ruby>と<ruby>異<rt>こと</rt></ruby>なる<ruby>最大<rt>さいだい</rt></ruby>の<ruby>試<rt>こころ</rt></ruby>みは<ruby>何<rt>なん</rt></ruby>ですか。</p><p class=\"text-xs text-slate-700\"><ruby>美術館<rt>びじゅつかん</rt></ruby>で<ruby>学芸<rt>がくげい</rt></ruby><ruby>員<rt>いん</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。<ruby>今回<rt>こんかい</rt></ruby>の<ruby>特別<rt>とくべつ</rt></ruby><ruby>展<rt>てん</rt></ruby>で<ruby>従来<rt>じゅうらい</rt></ruby>と<ruby>異<rt>こと</rt></ruby>なる<ruby>最大<rt>さいだい</rt></ruby>の<ruby>試<rt>こころ</rt></ruby>みは<ruby>何<rt>なん</rt></ruby>ですか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>今回<rt>こんかい</rt></ruby>の<ruby>近代<rt>きんだい</rt></ruby><ruby>美術<rt>びじゅつ</rt></ruby><ruby>展<rt>てん</rt></ruby>では、<ruby>従来<rt>じゅうらい</rt></ruby>の「<ruby>年代<rt>ねんだい</rt></ruby><ruby>順<rt>じゅん</rt></ruby>」や「<ruby>流派<rt>りゅうは</rt></ruby><ruby>別<rt>べつ</rt></ruby>」という<ruby>教科書<rt>きょうかしょ</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>配列<rt>はいれつ</rt></ruby>を<ruby>完全<rt>かんぜん</rt></ruby>に<ruby>排<rt>はい</rt></ruby>しました。<ruby>代<rt>か</rt></ruby>わりに、「<ruby>色彩<rt>しきさい</rt></ruby>」「<ruby>質感<rt>しつかん</rt></ruby>」「<ruby>光<rt>ひかり</rt></ruby>と<ruby>影<rt>かげ</rt></ruby>」といった<ruby>鑑賞<rt>かんしょう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>の<ruby>感覚<rt>かんかく</rt></ruby>に<ruby>直接<rt>ちょくせつ</rt></ruby><ruby>働<rt>はたら</rt></ruby>きかけるテーマごとの<ruby>空間<rt>くうかん</rt></ruby><ruby>構成<rt>こうせい</rt></ruby>を<ruby>採用<rt>さいよう</rt></ruby>しています。<ruby>予備<rt>よび</rt></ruby><ruby>知識<rt>ちしき</rt></ruby>のない<ruby>来館<rt>らいかん</rt></ruby><ruby>者<rt>しゃ</rt></ruby>であっても、<ruby>学術<rt>がくじゅつ</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>解説<rt>かいせつ</rt></ruby><ruby>文<rt>ぶん</rt></ruby>に<ruby>頼<rt>たよ</rt></ruby>ることなく、<ruby>作品<rt>さくひん</rt></ruby>と<ruby>直感<rt>ちょっかん</rt></ruby><ruby>的<rt>てき</rt></ruby>に<ruby>対話<rt>たいわ</rt></ruby>できる<ruby>鑑賞<rt>かんしょう</rt></ruby><ruby>体験<rt>たいけん</rt></ruby>を<ruby>提供<rt>ていきょう</rt></ruby>することが<ruby>私<rt>わたし</rt></ruby>たちの<ruby>狙<rt>ねら</rt></ruby>いです。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>今回<rt>こんかい</rt></ruby>の<ruby>特別<rt>とくべつ</rt></ruby><ruby>展<rt>てん</rt></ruby>で<ruby>従来<rt>じゅうらい</rt></ruby>と<ruby>異<rt>こと</rt></ruby>なる<ruby>最大<rt>さいだい</rt></ruby>の<ruby>試<rt>こころ</rt></ruby>みは<ruby>何<rt>なん</rt></ruby>ですか。</p></div>",
      "prompt_ruby": "<ruby>今回<rt>こんかい</rt></ruby>の<ruby>特別<rt>とくべつ</rt></ruby><ruby>展<rt>てん</rt></ruby>で<ruby>従来<rt>じゅうらい</rt></ruby>と<ruby>異<rt>こと</rt></ruby>なる<ruby>最大<rt>さいだい</rt></ruby>の<ruby>試<rt>こころ</rt></ruby>みは<ruby>何<rt>なん</rt></ruby>ですか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q13.jpg",
      "image": "images/listening_n1/n1_q13.jpg",
      "choices_ruby": [
        "すべての<ruby>絵画<rt>かいが</rt></ruby>の<ruby>解説<rt>かいせつ</rt></ruby><ruby>文<rt>ぶん</rt></ruby>を3<ruby>倍<rt>ばい</rt></ruby>の<ruby>長<rt>なが</rt></ruby>さに<ruby>増<rt>ふ</rt></ruby>やしたこと",
        "<ruby>入場<rt>にゅうじょう</rt></ruby><ruby>料<rt>りょう</rt></ruby>を<ruby>完全<rt>かんぜん</rt></ruby><ruby>無料<rt>むりょう</rt></ruby>にして<ruby>予約<rt>よやく</rt></ruby><ruby>制<rt>せい</rt></ruby>を<ruby>廃止<rt>はいし</rt></ruby>したこと",
        "<ruby>年代<rt>ねんだい</rt></ruby>や<ruby>流派<rt>りゅうは</rt></ruby><ruby>順<rt>じゅん</rt></ruby>の<ruby>配列<rt>はいれつ</rt></ruby>を<ruby>排<rt>はい</rt></ruby>し、<ruby>感覚<rt>かんかく</rt></ruby><ruby>的<rt>てき</rt></ruby>なテーマごとに<ruby>作品<rt>さくひん</rt></ruby>を<ruby>空間<rt>くうかん</rt></ruby><ruby>構成<rt>こうせい</rt></ruby>したこと",
        "すべての<ruby>作品<rt>さくひん</rt></ruby>を<ruby>写真<rt>しゃしん</rt></ruby><ruby>撮影<rt>さつえい</rt></ruby><ruby>禁止<rt>きんし</rt></ruby>にしたこと"
      ]
    },
    {
      "q_num": 14,
      "section_id": "sec3",
      "section_name": "問題3 概要理解",
      "situation": "経済学者がラジオで話しています。",
      "speech_audio_text": "だいじゅうよんもん。経済学者がラジオで話しています。\n\n長年、ジーディーピー、こくないそうせいさんは国の豊かさを測る唯一無二の指標として君臨してきました。しかし、どれほど物質的な生産量が増えても、環境汚染や所得格差、人々の孤独感が深刻化するならば、それを真の発展と呼べるでしょうか。近年、健康や教育、コミュニティの結びつきといった主観的幸福度を包括した新しい豊かさの指標を政策決定に反映させる動きが世界的に加速しています。経済成長という「手段」と、人々の幸福という「目的」を取り違えてはならないのです。\n\n経済学者が一番言いたいことはなんですか。",
      "prompt": "経済学者が一番言いたいことは何ですか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q14.mp3",
      "choices": [
        "すべての<ruby>国<rt>くに</rt></ruby>はGDPの<ruby>算出<rt>さんしゅつ</rt></ruby>を<ruby>即刻<rt>そっこく</rt></ruby><ruby>中止<rt>ちゅうし</rt></ruby>すべきである。",
        "<ruby>環境<rt>かんきょう</rt></ruby><ruby>破壊<rt>はかい</rt></ruby>を<ruby>食<rt>く</rt></ruby>い<ruby>止<rt>と</rt></ruby>めるには<ruby>近代<rt>きんだい</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>工業<rt>こうぎょう</rt></ruby><ruby>生産<rt>せいさん</rt></ruby>をすべて<ruby>止<rt>と</rt></ruby>めるしかない。",
        "<ruby>教育<rt>きょういく</rt></ruby><ruby>水準<rt>すいじゅん</rt></ruby>を<ruby>高<rt>たか</rt></ruby>めることだけが<ruby>国<rt>くに</rt></ruby>の<ruby>税収<rt>ぜいしゅう</rt></ruby>を<ruby>増<rt>ふ</rt></ruby>やす<ruby>道<rt>みち</rt></ruby>である。",
        "<ruby>経済<rt>けいざい</rt></ruby><ruby>成長<rt>せいちょう</rt></ruby>は<ruby>手段<rt>しゅだん</rt></ruby>に<ruby>過<rt>す</rt></ruby>ぎず、<ruby>人々<rt>ひとびと</rt></ruby>の<ruby>幸福<rt>こうふく</rt></ruby>や<ruby>社会<rt>しゃかい</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>結束<rt>けっそく</rt></ruby>を<ruby>反映<rt>はんえい</rt></ruby>した<ruby>新<rt>しん</rt></ruby><ruby>指標<rt>しひょう</rt></ruby>を<ruby>重視<rt>じゅうし</rt></ruby>すべきである。"
      ],
      "answer": 3,
      "explanation": {
        "ja": "GDP<ruby>至上<rt>しじょう</rt></ruby><ruby>主義<rt>しゅぎ</rt></ruby>を<ruby>見直<rt>みなお</rt></ruby>し、<ruby>経済<rt>けいざい</rt></ruby><ruby>成長<rt>せいちょう</rt></ruby>は<ruby>手段<rt>しゅだん</rt></ruby>であって、<ruby>人々<rt>ひとびと</rt></ruby>の<ruby>主観<rt>しゅかん</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>幸福<rt>こうふく</rt></ruby>や<ruby>社会<rt>しゃかい</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>結束<rt>けっそく</rt></ruby>を<ruby>反映<rt>はんえい</rt></ruby>した<ruby>新<rt>あたら</rt></ruby>しい<ruby>包括<rt>ほうかつ</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>指標<rt>しひょう</rt></ruby>を<ruby>重視<rt>じゅうし</rt></ruby>すべきだと<ruby>説<rt>と</rt></ruby>いています。<ruby>選択肢<rt>せんたくし</rt></ruby>4が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The speaker argues that GDP growth is merely a means, and policies must prioritize comprehensive indicators reflecting genuine well-being and social solidarity. Choice 4 is correct.",
        "zh": "學者強調經濟成長只是手段而非目的，政策制定應當重視涵蓋心靈幸福與社會連結的全新綜合指標，因此選項4正確。",
        "ko": "경제성장은 수단일 뿐이며 사람들의 진정한 행복과 공동체적 유대를 포괄하는 새로운 지표를 중시해야 한다는 주장이므로 4번이 정답입니다."
      },
      "section": "問題3 概要理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>経済<rt>けいざい</rt></ruby><ruby>学者<rt>がくしゃ</rt></ruby>がラジオで<ruby>話<rt>はな</rt></ruby>しています。</p><p class=\"text-xs text-slate-700\"><ruby>経済<rt>けいざい</rt></ruby><ruby>学者<rt>がくしゃ</rt></ruby>がラジオで<ruby>話<rt>はな</rt></ruby>しています。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>長年<rt>ながねん</rt></ruby>、GDP（<ruby>国内<rt>こくない</rt></ruby><ruby>総<rt>そう</rt></ruby><ruby>生産<rt>せいさん</rt></ruby>）は<ruby>国<rt>くに</rt></ruby>の<ruby>豊<rt>ゆた</rt></ruby>かさを<ruby>測<rt>はか</rt></ruby>る<ruby>唯一無二<rt>ゆいいつむに</rt></ruby>の<ruby>指標<rt>しひょう</rt></ruby>として<ruby>君臨<rt>くんりん</rt></ruby>してきました。しかし、どれほど<ruby>物質<rt>ぶっしつ</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>生産<rt>せいさん</rt></ruby><ruby>量<rt>りょう</rt></ruby>が<ruby>増<rt>ふ</rt></ruby>えても、<ruby>環境<rt>かんきょう</rt></ruby><ruby>汚染<rt>おせん</rt></ruby>や<ruby>所得<rt>しょとく</rt></ruby><ruby>格差<rt>かくさ</rt></ruby>、<ruby>人々<rt>ひとびと</rt></ruby>の<ruby>孤独<rt>こどく</rt></ruby><ruby>感<rt>かん</rt></ruby>が<ruby>深刻<rt>しんこく</rt></ruby><ruby>化<rt>か</rt></ruby>するならば、それを<ruby>真<rt>しん</rt></ruby>の<ruby>発展<rt>はってん</rt></ruby>と<ruby>呼<rt>よ</rt></ruby>べるでしょうか。<ruby>近年<rt>きんねん</rt></ruby>、<ruby>健康<rt>けんこう</rt></ruby>や<ruby>教育<rt>きょういく</rt></ruby>、コミュニティの<ruby>結<rt>むす</rt></ruby>びつきといった<ruby>主観<rt>しゅかん</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>幸福<rt>こうふく</rt></ruby><ruby>度<rt>ど</rt></ruby>を<ruby>包括<rt>ほうかつ</rt></ruby>した<ruby>新<rt>あたら</rt></ruby>しい<ruby>豊<rt>ゆた</rt></ruby>かさの<ruby>指標<rt>しひょう</rt></ruby>を<ruby>政策<rt>せいさく</rt></ruby><ruby>決定<rt>けってい</rt></ruby>に<ruby>反映<rt>はんえい</rt></ruby>させる<ruby>動<rt>うご</rt></ruby>きが<ruby>世界<rt>せかい</rt></ruby><ruby>的<rt>てき</rt></ruby>に<ruby>加速<rt>かそく</rt></ruby>しています。<ruby>経済<rt>けいざい</rt></ruby><ruby>成長<rt>せいちょう</rt></ruby>という「<ruby>手段<rt>しゅだん</rt></ruby>」と、<ruby>人々<rt>ひとびと</rt></ruby>の<ruby>幸福<rt>こうふく</rt></ruby>という「<ruby>目的<rt>もくてき</rt></ruby>」を<ruby>取<rt>と</rt></ruby>り<ruby>違<rt>ちが</rt></ruby>えてはならないのです。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>経済<rt>けいざい</rt></ruby><ruby>学者<rt>がくしゃ</rt></ruby>が<ruby>一番<rt>いちばん</rt></ruby><ruby>言<rt>い</rt></ruby>いたいことは<ruby>何<rt>なん</rt></ruby>ですか。</p></div>",
      "prompt_ruby": "<ruby>経済<rt>けいざい</rt></ruby><ruby>学者<rt>がくしゃ</rt></ruby>が<ruby>一番<rt>いちばん</rt></ruby><ruby>言<rt>い</rt></ruby>いたいことは<ruby>何<rt>なん</rt></ruby>ですか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q14.jpg",
      "image": "images/listening_n1/n1_q14.jpg",
      "choices_ruby": [
        "すべての<ruby>国<rt>くに</rt></ruby>はGDPの<ruby>算出<rt>さんしゅつ</rt></ruby>を<ruby>即刻<rt>そっこく</rt></ruby><ruby>中止<rt>ちゅうし</rt></ruby>すべきである。",
        "<ruby>環境<rt>かんきょう</rt></ruby><ruby>破壊<rt>はかい</rt></ruby>を<ruby>食<rt>く</rt></ruby>い<ruby>止<rt>と</rt></ruby>めるには<ruby>近代<rt>きんだい</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>工業<rt>こうぎょう</rt></ruby><ruby>生産<rt>せいさん</rt></ruby>をすべて<ruby>止<rt>と</rt></ruby>めるしかない。",
        "<ruby>教育<rt>きょういく</rt></ruby><ruby>水準<rt>すいじゅん</rt></ruby>を<ruby>高<rt>たか</rt></ruby>めることだけが<ruby>国<rt>くに</rt></ruby>の<ruby>税収<rt>ぜいしゅう</rt></ruby>を<ruby>増<rt>ふ</rt></ruby>やす<ruby>道<rt>みち</rt></ruby>である。",
        "<ruby>経済<rt>けいざい</rt></ruby><ruby>成長<rt>せいちょう</rt></ruby>は<ruby>手段<rt>しゅだん</rt></ruby>に<ruby>過<rt>す</rt></ruby>ぎず、<ruby>人々<rt>ひとびと</rt></ruby>の<ruby>幸福<rt>こうふく</rt></ruby>や<ruby>社会<rt>しゃかい</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>結束<rt>けっそく</rt></ruby>を<ruby>反映<rt>はんえい</rt></ruby>した<ruby>新<rt>しん</rt></ruby><ruby>指標<rt>しひょう</rt></ruby>を<ruby>重視<rt>じゅうし</rt></ruby>すべきである。"
      ]
    },
    {
      "q_num": 15,
      "section_id": "sec3",
      "section_name": "問題3 概要理解",
      "situation": "生物学者が講演会で話しています。",
      "speech_audio_text": "だいじゅうごもん。生物学者が講演会で話しています。男：進化論というと「弱肉強食」や「適者生存」という熾烈な競争のイメージが先行しがちです。しかし自然界を綿密に観察すると、異なる種同士が資源を分かち合い、助け合う「共生関係」こそが生態系の安定を支えていることが分かります。菌類と植物が地下のネットワークを通じて養分を交換し合ったり、動物同士が協力して外敵から身を守ったりする姿は決して例外ではありません。生き残りをかけた戦いの中で生命が獲得した最大の知恵は、排除ではなく「共生と調和」なのです。生物学者はなにについて話していますか。",
      "prompt": "生物学者は何について話していますか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q15.mp3",
      "choices": [
        "<ruby>自然<rt>しぜん</rt></ruby><ruby>界<rt>かい</rt></ruby>における<ruby>生命<rt>せいめい</rt></ruby>の<ruby>進化<rt>しんか</rt></ruby>と<ruby>生存<rt>せいぞん</rt></ruby>を<ruby>支<rt>ささ</rt></ruby>える「<ruby>共生<rt>きょうせい</rt></ruby>と<ruby>調和<rt>ちょうわ</rt></ruby>」のメカニズム",
        "<ruby>恐竜<rt>きょうりゅう</rt></ruby>が<ruby>絶滅<rt>ぜつめつ</rt></ruby>した<ruby>原因<rt>げんいん</rt></ruby>に<ruby>関<rt>かん</rt></ruby>する<ruby>最新<rt>さいしん</rt></ruby>の<ruby>地質<rt>ちしつ</rt></ruby><ruby>学<rt>がく</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>証拠<rt>しょうこ</rt></ruby>",
        "<ruby>特定<rt>とくてい</rt></ruby>の<ruby>害虫<rt>がいちゅう</rt></ruby>を<ruby>農薬<rt>のうやく</rt></ruby>で<ruby>完全<rt>かんぜん</rt></ruby>に<ruby>駆除<rt>くじょ</rt></ruby>する<ruby>技術<rt>ぎじゅつ</rt></ruby>",
        "<ruby>植物<rt>しょくぶつ</rt></ruby>の<ruby>光合成<rt>こうごうせい</rt></ruby><ruby>効率<rt>こうりつ</rt></ruby>を<ruby>高<rt>たか</rt></ruby>めるバイオテクノロジー"
      ],
      "answer": 0,
      "explanation": {
        "ja": "<ruby>進化<rt>しんか</rt></ruby><ruby>論<rt>ろん</rt></ruby>における<ruby>過度<rt>かど</rt></ruby>な<ruby>競争<rt>きょうそう</rt></ruby>のイメージを<ruby>訂正<rt>ていせい</rt></ruby>し、<ruby>自然<rt>しぜん</rt></ruby><ruby>界<rt>かい</rt></ruby>において<ruby>異<rt>こと</rt></ruby>なる<ruby>種<rt>たね</rt></ruby>が<ruby>助<rt>たす</rt></ruby>け<ruby>合<rt>あ</rt></ruby>う「<ruby>共生<rt>きょうせい</rt></ruby>と<ruby>調和<rt>ちょうわ</rt></ruby>」こそが<ruby>生態系<rt>せいたいけい</rt></ruby>と<ruby>進化<rt>しんか</rt></ruby>の<ruby>本質<rt>ほんしつ</rt></ruby>であると<ruby>述<rt>の</rt></ruby>べています。<ruby>選択肢<rt>せんたくし</rt></ruby>1が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The biologist explains that contrary to simplistic survival-of-the-fittest views, symbiotic cooperation among species is nature's foundational evolutionary strategy. Choice 1 is correct.",
        "zh": "生物學家修正了弱肉強食的單一片面觀點，指出物種之間的互助與共生調和才是支撐生態穩定與演化的最大智慧，因此選項1正確。",
        "ko": "적자생존이라는 경쟁 일변도에서 벗어나 종 간의 공생과 조화야말로 생태계 안정과 진화를 지탱하는 핵심 지혜임을 설명하므로 1번이 정답입니다."
      },
      "section": "問題3 概要理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>生物学者<rt>せいぶつがくしゃ</rt></ruby>が<ruby>講演<rt>こうえん</rt></ruby><ruby>会<rt>かい</rt></ruby>で<ruby>話<rt>はな</rt></ruby>しています。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>生物学者<rt>せいぶつがくしゃ</rt></ruby>が<ruby>講演<rt>こうえん</rt></ruby><ruby>会<rt>かい</rt></ruby>で<ruby>話<rt>はな</rt></ruby>しています。<ruby>進化<rt>しんか</rt></ruby><ruby>論<rt>ろん</rt></ruby>というと「<ruby>弱肉強食<rt>じゃくにくきょうしょく</rt></ruby>」や「<ruby>適者生存<rt>てきしゃせいぞん</rt></ruby>」という<ruby>熾烈<rt>しれつ</rt></ruby>な<ruby>競争<rt>きょうそう</rt></ruby>のイメージが<ruby>先行<rt>せんこう</rt></ruby>しがちです。しかし<ruby>自然<rt>しぜん</rt></ruby><ruby>界<rt>かい</rt></ruby>を<ruby>綿密<rt>めんみつ</rt></ruby>に<ruby>観察<rt>かんさつ</rt></ruby>すると、<ruby>異<rt>こと</rt></ruby>なる<ruby>種<rt>たね</rt></ruby><ruby>同士<rt>どうし</rt></ruby>が<ruby>資源<rt>しげん</rt></ruby>を<ruby>分<rt>わ</rt></ruby>かち<ruby>合<rt>あ</rt></ruby>い、<ruby>助<rt>たす</rt></ruby>け<ruby>合<rt>あ</rt></ruby>う「<ruby>共生<rt>きょうせい</rt></ruby><ruby>関係<rt>かんけい</rt></ruby>」こそが<ruby>生態系<rt>せいたいけい</rt></ruby>の<ruby>安定<rt>あんてい</rt></ruby>を<ruby>支<rt>ささ</rt></ruby>えていることが<ruby>分<rt>わ</rt></ruby>かります。<ruby>菌類<rt>きんるい</rt></ruby>と<ruby>植物<rt>しょくぶつ</rt></ruby>が<ruby>地下<rt>ちか</rt></ruby>のネットワークを<ruby>通<rt>つう</rt></ruby>じて<ruby>養分<rt>ようぶん</rt></ruby>を<ruby>交換<rt>こうかん</rt></ruby>し<ruby>合<rt>あ</rt></ruby>ったり、<ruby>動物<rt>どうぶつ</rt></ruby><ruby>同士<rt>どうし</rt></ruby>が<ruby>協力<rt>きょうりょく</rt></ruby>して<ruby>外敵<rt>がいてき</rt></ruby>から<ruby>身<rt>み</rt></ruby>を<ruby>守<rt>まも</rt></ruby>ったりする<ruby>姿<rt>すがた</rt></ruby>は<ruby>決<rt>けっ</rt></ruby>して<ruby>例外<rt>れいがい</rt></ruby>ではありません。<ruby>生<rt>い</rt></ruby>き<ruby>残<rt>のこ</rt></ruby>りをかけた<ruby>戦<rt>たたか</rt></ruby>いの<ruby>中<rt>なか</rt></ruby>で<ruby>生命<rt>せいめい</rt></ruby>が<ruby>獲得<rt>かくとく</rt></ruby>した<ruby>最大<rt>さいだい</rt></ruby>の<ruby>知恵<rt>ちえ</rt></ruby>は、<ruby>排除<rt>はいじょ</rt></ruby>ではなく「<ruby>共生<rt>きょうせい</rt></ruby>と<ruby>調和<rt>ちょうわ</rt></ruby>」なのです。<ruby>生物学者<rt>せいぶつがくしゃ</rt></ruby>は<ruby>何<rt>なに</rt></ruby>について<ruby>話<rt>はな</rt></ruby>していますか。</p></div>",
      "prompt_ruby": "<ruby>生物学者<rt>せいぶつがくしゃ</rt></ruby>は<ruby>何<rt>なに</rt></ruby>について<ruby>話<rt>はな</rt></ruby>していますか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q15.jpg",
      "image": "images/listening_n1/n1_q15.jpg",
      "choices_ruby": [
        "<ruby>自然<rt>しぜん</rt></ruby><ruby>界<rt>かい</rt></ruby>における<ruby>生命<rt>せいめい</rt></ruby>の<ruby>進化<rt>しんか</rt></ruby>と<ruby>生存<rt>せいぞん</rt></ruby>を<ruby>支<rt>ささ</rt></ruby>える「<ruby>共生<rt>きょうせい</rt></ruby>と<ruby>調和<rt>ちょうわ</rt></ruby>」のメカニズム",
        "<ruby>恐竜<rt>きょうりゅう</rt></ruby>が<ruby>絶滅<rt>ぜつめつ</rt></ruby>した<ruby>原因<rt>げんいん</rt></ruby>に<ruby>関<rt>かん</rt></ruby>する<ruby>最新<rt>さいしん</rt></ruby>の<ruby>地質<rt>ちしつ</rt></ruby><ruby>学<rt>がく</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>証拠<rt>しょうこ</rt></ruby>",
        "<ruby>特定<rt>とくてい</rt></ruby>の<ruby>害虫<rt>がいちゅう</rt></ruby>を<ruby>農薬<rt>のうやく</rt></ruby>で<ruby>完全<rt>かんぜん</rt></ruby>に<ruby>駆除<rt>くじょ</rt></ruby>する<ruby>技術<rt>ぎじゅつ</rt></ruby>",
        "<ruby>植物<rt>しょくぶつ</rt></ruby>の<ruby>光合成<rt>こうごうせい</rt></ruby><ruby>効率<rt>こうりつ</rt></ruby>を<ruby>高<rt>たか</rt></ruby>めるバイオテクノロジー"
      ]
    },
    {
      "q_num": 16,
      "section_id": "sec3",
      "section_name": "問題3 概要理解",
      "situation": "都市計画の専門家がシンポジウムで話しています。",
      "speech_audio_text": "だいじゅうろくもん。都市計画の専門家がシンポジウムで話しています。自動車中心のにじゅっせいきがたとしは、郊外への無秩序な拡大と中心部の空洞化をもたらしました。今、世界中で提唱されている「じゅうごふんとし」という構想は、生活に必要な商業、医療、教育、レジャー施設へ自宅から徒歩または自転車でじゅうごふんいないにアクセスできるコンパクトな街づくりを目指すものです。これにより、にさんかたんそ排出の削減のみならず、住民が街を歩くことで自然な挨拶や交流が生まれ、地域の防犯性や健康寿命の延伸にも寄与します。都市のコンパクト化は、単なるインフラ整備ではなくコミュニティの再生事業なのです。専門家はなにについて語っていますか。",
      "prompt": "専門家は何について語っていますか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q16.mp3",
      "choices": [
        "<ruby>高速<rt>こうそく</rt></ruby><ruby>道路<rt>どうろ</rt></ruby>の<ruby>車線<rt>しゃせん</rt></ruby>を<ruby>増<rt>ふ</rt></ruby>やして<ruby>渋滞<rt>じゅうたい</rt></ruby>を<ruby>解消<rt>かいしょう</rt></ruby>する<ruby>土木<rt>どぼく</rt></ruby><ruby>計画<rt>けいかく</rt></ruby>",
        "<ruby>徒歩<rt>とほ</rt></ruby><ruby>圏内<rt>けんない</rt></ruby>で<ruby>生活<rt>せいかつ</rt></ruby>が<ruby>完結<rt>かんけつ</rt></ruby>する「15<ruby>分<rt>ふん</rt></ruby><ruby>都市<rt>とし</rt></ruby>」<ruby>構想<rt>こうそう</rt></ruby>とその<ruby>多面<rt>ためん</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>波及<rt>はきゅう</rt></ruby><ruby>効果<rt>こうか</rt></ruby>",
        "<ruby>地方<rt>ちほう</rt></ruby><ruby>都市<rt>とし</rt></ruby>の<ruby>全<rt>ぜん</rt></ruby><ruby>住民<rt>じゅうみん</rt></ruby>を<ruby>大都市<rt>だいとし</rt></ruby>に<ruby>集約<rt>しゅうやく</rt></ruby>させる<ruby>移住<rt>いじゅう</rt></ruby><ruby>政策<rt>せいさく</rt></ruby>",
        "<ruby>超<rt>ちょう</rt></ruby><ruby>高層<rt>こうそう</rt></ruby>マンションの<ruby>耐震<rt>たいしん</rt></ruby><ruby>基準<rt>きじゅん</rt></ruby>の<ruby>引き上<rt>ひきあ</rt></ruby>げについて"
      ],
      "answer": 1,
      "explanation": {
        "ja": "<ruby>徒歩<rt>とほ</rt></ruby>や<ruby>自転車<rt>じてんしゃ</rt></ruby>で15<ruby>分圏内<rt>ふんけんない</rt></ruby>に<ruby>生活<rt>せいかつ</rt></ruby><ruby>機能<rt>きのう</rt></ruby>が<ruby>集約<rt>しゅうやく</rt></ruby>される「15<ruby>分都市<rt>ふんとし</rt></ruby>」<ruby>構想<rt>こうそう</rt></ruby>について、<ruby>環境<rt>かんきょう</rt></ruby><ruby>負荷<rt>ふか</rt></ruby><ruby>削減<rt>さくげん</rt></ruby>や<ruby>住民<rt>じゅうみん</rt></ruby><ruby>交流<rt>こうりゅう</rt></ruby>、<ruby>健康<rt>けんこう</rt></ruby><ruby>増進<rt>ぞうしん</rt></ruby>など<ruby>多面<rt>ためん</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>効果<rt>こうか</rt></ruby>を<ruby>語<rt>かた</rt></ruby>っています。<ruby>選択肢<rt>せんたくし</rt></ruby>2が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The expert discusses the '15-minute city' model and its multifaceted benefits for emissions reduction, community bonds, and public health. Choice 2 is correct.",
        "zh": "專家深入闡述了步行或騎車15分鐘內完成日常生活所需的「15分鐘城市」構想，以及其在減碳、社群交流與健康長壽等多元領域的效益，因此選項2正確。",
        "ko": "도보나 자전거로 15분 내에 생활 편의시설에 접근하는 '15분 도시' 구상과 그에 따른 다각적인 공동체 및 환경 효과에 대해 이야기하고 있으므로 2번이 정답입니다."
      },
      "section": "問題3 概要理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>都市<rt>とし</rt></ruby><ruby>計画<rt>けいかく</rt></ruby>の<ruby>専門<rt>せんもん</rt></ruby><ruby>家<rt>か</rt></ruby>がシンポジウムで<ruby>話<rt>はな</rt></ruby>しています。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>都市<rt>とし</rt></ruby><ruby>計画<rt>けいかく</rt></ruby>の<ruby>専門<rt>せんもん</rt></ruby><ruby>家<rt>か</rt></ruby>がシンポジウムで<ruby>話<rt>はな</rt></ruby>しています。<ruby>自動車<rt>じどうしゃ</rt></ruby><ruby>中心<rt>ちゅうしん</rt></ruby>の20<ruby>世紀型<rt>せいきがた</rt></ruby><ruby>都市<rt>とし</rt></ruby>は、<ruby>郊外<rt>こうがい</rt></ruby>への<ruby>無秩序<rt>むちつじょ</rt></ruby>な<ruby>拡大<rt>かくだい</rt></ruby>と<ruby>中心<rt>ちゅうしん</rt></ruby><ruby>部<rt>ぶ</rt></ruby>の<ruby>空洞化<rt>くうどうか</rt></ruby>をもたらしました。<ruby>今<rt>いま</rt></ruby>、<ruby>世界中<rt>せかいじゅう</rt></ruby>で<ruby>提唱<rt>ていしょう</rt></ruby>されている「15<ruby>分都市<rt>ふんとし</rt></ruby>」という<ruby>構想<rt>こうそう</rt></ruby>は、<ruby>生活<rt>せいかつ</rt></ruby>に<ruby>必要<rt>ひつよう</rt></ruby>な<ruby>商業<rt>しょうぎょう</rt></ruby>、<ruby>医療<rt>いりょう</rt></ruby>、<ruby>教育<rt>きょういく</rt></ruby>、レジャー<ruby>施設<rt>しせつ</rt></ruby>へ<ruby>自宅<rt>じたく</rt></ruby>から<ruby>徒歩<rt>とほ</rt></ruby>または<ruby>自転車<rt>じてんしゃ</rt></ruby>で15<ruby>分以内<rt>ふんいない</rt></ruby>にアクセスできるコンパクトな<ruby>街<rt>まち</rt></ruby>づくりを<ruby>目指<rt>めざ</rt></ruby>すものです。これにより、<ruby>二酸化炭素<rt>にさんかたんそ</rt></ruby><ruby>排出<rt>はいしゅつ</rt></ruby>の<ruby>削減<rt>さくげん</rt></ruby>のみならず、<ruby>住民<rt>じゅうみん</rt></ruby>が<ruby>街<rt>まち</rt></ruby>を<ruby>歩<rt>ある</rt></ruby>くことで<ruby>自然<rt>しぜん</rt></ruby>な<ruby>挨拶<rt>あいさつ</rt></ruby>や<ruby>交流<rt>こうりゅう</rt></ruby>が<ruby>生<rt>う</rt></ruby>まれ、<ruby>地域<rt>ちいき</rt></ruby>の<ruby>防犯<rt>ぼうはん</rt></ruby><ruby>性<rt>せい</rt></ruby>や<ruby>健康<rt>けんこう</rt></ruby><ruby>寿命<rt>じゅみょう</rt></ruby>の<ruby>延伸<rt>えんしん</rt></ruby>にも<ruby>寄与<rt>きよ</rt></ruby>します。<ruby>都市<rt>とし</rt></ruby>のコンパクト<ruby>化<rt>か</rt></ruby>は、<ruby>単<rt>たん</rt></ruby>なるインフラ<ruby>整備<rt>せいび</rt></ruby>ではなくコミュニティの<ruby>再生<rt>さいせい</rt></ruby><ruby>事業<rt>じぎょう</rt></ruby>なのです。<ruby>専門<rt>せんもん</rt></ruby><ruby>家<rt>か</rt></ruby>は<ruby>何<rt>なに</rt></ruby>について<ruby>語<rt>かた</rt></ruby>っていますか。</p></div>",
      "prompt_ruby": "<ruby>専門<rt>せんもん</rt></ruby><ruby>家<rt>か</rt></ruby>は<ruby>何<rt>なに</rt></ruby>について<ruby>語<rt>かた</rt></ruby>っていますか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q16.jpg",
      "image": "images/listening_n1/n1_q16.jpg",
      "choices_ruby": [
        "<ruby>高速<rt>こうそく</rt></ruby><ruby>道路<rt>どうろ</rt></ruby>の<ruby>車線<rt>しゃせん</rt></ruby>を<ruby>増<rt>ふ</rt></ruby>やして<ruby>渋滞<rt>じゅうたい</rt></ruby>を<ruby>解消<rt>かいしょう</rt></ruby>する<ruby>土木<rt>どぼく</rt></ruby><ruby>計画<rt>けいかく</rt></ruby>",
        "<ruby>徒歩<rt>とほ</rt></ruby><ruby>圏内<rt>けんない</rt></ruby>で<ruby>生活<rt>せいかつ</rt></ruby>が<ruby>完結<rt>かんけつ</rt></ruby>する「15<ruby>分<rt>ふん</rt></ruby><ruby>都市<rt>とし</rt></ruby>」<ruby>構想<rt>こうそう</rt></ruby>とその<ruby>多面<rt>ためん</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>波及<rt>はきゅう</rt></ruby><ruby>効果<rt>こうか</rt></ruby>",
        "<ruby>地方<rt>ちほう</rt></ruby><ruby>都市<rt>とし</rt></ruby>の<ruby>全<rt>ぜん</rt></ruby><ruby>住民<rt>じゅうみん</rt></ruby>を<ruby>大都市<rt>だいとし</rt></ruby>に<ruby>集約<rt>しゅうやく</rt></ruby>させる<ruby>移住<rt>いじゅう</rt></ruby><ruby>政策<rt>せいさく</rt></ruby>",
        "<ruby>超<rt>ちょう</rt></ruby><ruby>高層<rt>こうそう</rt></ruby>マンションの<ruby>耐震<rt>たいしん</rt></ruby><ruby>基準<rt>きじゅん</rt></ruby>の<ruby>引き上<rt>ひきあ</rt></ruby>げについて"
      ]
    },
    {
      "q_num": 17,
      "section_id": "sec3",
      "section_name": "問題3 概要理解",
      "situation": "文学研究者がラジオで夏目漱石の作品について話しています。",
      "speech_audio_text": "だいじゅうななもん。文学研究者がラジオで話しています。\n\nなつめそうせきが明治末期に描いた『こころ』や『それから』などの作品は、西洋化の波の中で自己のアイデンティティを見失い、孤独に苦悩する近代知識人の姿を浮き彫りにしました。封建的な共同体が崩壊し、個人の自由を獲得したはずの人間が、皮肉にも他者との断絶とエゴイズムの迷路に迷い込んでいく。漱石がひゃくよねんまえに投げかけた「近代人の孤独」という根源的な問いは、インターネット上で過剰につながりながらも深い孤独を抱える現代の私たちにこそ、極めてこんにちてきなアクチュアリティを持って迫ってきます。\n\n研究者が強調している点はなんですか。",
      "prompt": "研究者が強調している点は何ですか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q17.mp3",
      "choices": [
        "<ruby>漱石<rt>そうせき</rt></ruby>の<ruby>小説<rt>しょうせつ</rt></ruby>はすべて<ruby>英語<rt>えいご</rt></ruby>に<ruby>翻訳<rt>ほんやく</rt></ruby>されて<ruby>世界中<rt>せかいじゅう</rt></ruby>でベストセラーになったこと",
        "<ruby>漱石<rt>そうせき</rt></ruby>が<ruby>描<rt>えが</rt></ruby>いた<ruby>近代<rt>きんだい</rt></ruby><ruby>人<rt>じん</rt></ruby>のエゴイズムと<ruby>孤独<rt>こどく</rt></ruby>の<ruby>主題<rt>しゅだい</rt></ruby>は、<ruby>現代<rt>げんだい</rt></ruby><ruby>人<rt>じん</rt></ruby>にも<ruby>深<rt>ふか</rt></ruby>く<ruby>通<rt>つう</rt></ruby><ruby>底<rt>そこ</rt></ruby>しているということ",
        "<ruby>明治<rt>めいじ</rt></ruby><ruby>時代<rt>じだい</rt></ruby>の<ruby>文学<rt>ぶんがく</rt></ruby><ruby>作品<rt>さくひん</rt></ruby>は<ruby>難解<rt>なんかい</rt></ruby>すぎて<ruby>現代<rt>げんだい</rt></ruby>の<ruby>若者<rt>わかもの</rt></ruby>には<ruby>読<rt>よ</rt></ruby>めないということ",
        "<ruby>日本<rt>にほん</rt></ruby>の<ruby>近代<rt>きんだい</rt></ruby><ruby>化<rt>か</rt></ruby>は<ruby>完全<rt>かんぜん</rt></ruby>に<ruby>失敗<rt>しっぱい</rt></ruby>したため<ruby>封建<rt>ほうけん</rt></ruby><ruby>社会<rt>しゃかい</rt></ruby>に<ruby>戻<rt>もど</rt></ruby>るべきだということ"
      ],
      "answer": 1,
      "explanation": {
        "ja": "<ruby>漱石<rt>そうせき</rt></ruby>が<ruby>描<rt>えが</rt></ruby>いた「<ruby>自由<rt>じゆう</rt></ruby>と<ruby>引<rt>ひ</rt></ruby>き<ruby>換<rt>か</rt></ruby>えの<ruby>孤独<rt>こどく</rt></ruby>やエゴイズム」という<ruby>主題<rt>しゅだい</rt></ruby>が、<ruby>情報<rt>じょうほう</rt></ruby><ruby>化<rt>か</rt></ruby><ruby>時代<rt>じだい</rt></ruby>を<ruby>生<rt>い</rt></ruby>きる<ruby>現代<rt>げんだい</rt></ruby><ruby>人<rt>じん</rt></ruby>にも<ruby>強<rt>つよ</rt></ruby>い<ruby>切実<rt>せつじつ</rt></ruby>さ（アクチュアリティ）を<ruby>持<rt>も</rt></ruby>って<ruby>通<rt>つう</rt></ruby><ruby>底<rt>そこ</rt></ruby>している<ruby>点<rt>てん</rt></ruby>を<ruby>強調<rt>きょうちょう</rt></ruby>しています。<ruby>選択肢<rt>せんたくし</rt></ruby>2が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The researcher emphasizes that Soseki's themes of modern loneliness and egoism remain deeply relevant to connected yet isolated modern individuals today. Choice 2 is correct.",
        "zh": "研究者強調夏目漱石筆下對近代人自私與孤獨的深刻叩問，在當代高度連結卻依然孤立的社會中依然具有強大的現實意義，因此選項2正確。",
        "ko": "소세키가 묘사한 근대인의 에고이즘과 고독이라는 주제가 오늘날 SNS 시대를 살아가는 현대인에게도 절실한 공감을 준다는 점을 강조하므로 2번이 정답입니다."
      },
      "section": "問題3 概要理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>文学<rt>ぶんがく</rt></ruby><ruby>研究<rt>けんきゅう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>がラジオで<ruby>夏目漱石<rt>なつめそうせき</rt></ruby>の<ruby>作品<rt>さくひん</rt></ruby>について<ruby>話<rt>はな</rt></ruby>しています。</p><p class=\"text-xs text-slate-700\"><ruby>文学<rt>ぶんがく</rt></ruby><ruby>研究<rt>けんきゅう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>がラジオで<ruby>話<rt>はな</rt></ruby>しています。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>夏目漱石<rt>なつめそうせき</rt></ruby>が<ruby>明治<rt>めいじ</rt></ruby><ruby>末期<rt>まっき</rt></ruby>に<ruby>描<rt>えが</rt></ruby>いた『こころ』や『それから』などの<ruby>作品<rt>さくひん</rt></ruby>は、<ruby>西洋<rt>せいよう</rt></ruby><ruby>化<rt>か</rt></ruby>の<ruby>波<rt>なみ</rt></ruby>の<ruby>中<rt>なか</rt></ruby>で<ruby>自己<rt>じこ</rt></ruby>のアイデンティティを<ruby>見失<rt>みうしな</rt></ruby>い、<ruby>孤独<rt>こどく</rt></ruby>に<ruby>苦悩<rt>くのう</rt></ruby>する<ruby>近代<rt>きんだい</rt></ruby><ruby>知識<rt>ちしき</rt></ruby><ruby>人<rt>じん</rt></ruby>の<ruby>姿<rt>すがた</rt></ruby>を<ruby>浮<rt>う</rt></ruby>き<ruby>彫<rt>ぼ</rt></ruby>りにしました。<ruby>封建<rt>ほうけん</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>共同<rt>きょうどう</rt></ruby><ruby>体<rt>たい</rt></ruby>が<ruby>崩壊<rt>ほうかい</rt></ruby>し、<ruby>個人<rt>こじん</rt></ruby>の<ruby>自由<rt>じゆう</rt></ruby>を<ruby>獲得<rt>かくとく</rt></ruby>したはずの<ruby>人間<rt>にんげん</rt></ruby>が、<ruby>皮肉<rt>ひにく</rt></ruby>にも<ruby>他者<rt>たしゃ</rt></ruby>との<ruby>断絶<rt>だんぜつ</rt></ruby>とエゴイズムの<ruby>迷路<rt>めいろ</rt></ruby>に<ruby>迷<rt>まよ</rt></ruby>い<ruby>込<rt>こ</rt></ruby>んでいく。<ruby>漱石<rt>そうせき</rt></ruby>が<ruby>百余年前<rt>ひゃくよねんまえ</rt></ruby>に<ruby>投<rt>な</rt></ruby>げかけた「<ruby>近代<rt>きんだい</rt></ruby><ruby>人<rt>じん</rt></ruby>の<ruby>孤独<rt>こどく</rt></ruby>」という<ruby>根源<rt>こんげん</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>問<rt>と</rt></ruby>いは、インターネット<ruby>上<rt>じょう</rt></ruby>で<ruby>過剰<rt>かじょう</rt></ruby>につながりながらも<ruby>深<rt>ふか</rt></ruby>い<ruby>孤独<rt>こどく</rt></ruby>を<ruby>抱<rt>かか</rt></ruby>える<ruby>現代<rt>げんだい</rt></ruby>の<ruby>私<rt>わたし</rt></ruby>たちにこそ、<ruby>極<rt>きわ</rt></ruby>めて<ruby>今日的<rt>こんにちてき</rt></ruby>なアクチュアリティを<ruby>持<rt>も</rt></ruby>って<ruby>迫<rt>せま</rt></ruby>ってきます。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>研究<rt>けんきゅう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>が<ruby>強調<rt>きょうちょう</rt></ruby>している<ruby>点<rt>てん</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。</p></div>",
      "prompt_ruby": "<ruby>研究<rt>けんきゅう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>が<ruby>強調<rt>きょうちょう</rt></ruby>している<ruby>点<rt>てん</rt></ruby>は<ruby>何<rt>なん</rt></ruby>ですか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q17.jpg",
      "image": "images/listening_n1/n1_q17.jpg",
      "choices_ruby": [
        "<ruby>漱石<rt>そうせき</rt></ruby>の<ruby>小説<rt>しょうせつ</rt></ruby>はすべて<ruby>英語<rt>えいご</rt></ruby>に<ruby>翻訳<rt>ほんやく</rt></ruby>されて<ruby>世界中<rt>せかいじゅう</rt></ruby>でベストセラーになったこと",
        "<ruby>漱石<rt>そうせき</rt></ruby>が<ruby>描<rt>えが</rt></ruby>いた<ruby>近代<rt>きんだい</rt></ruby><ruby>人<rt>じん</rt></ruby>のエゴイズムと<ruby>孤独<rt>こどく</rt></ruby>の<ruby>主題<rt>しゅだい</rt></ruby>は、<ruby>現代<rt>げんだい</rt></ruby><ruby>人<rt>じん</rt></ruby>にも<ruby>深<rt>ふか</rt></ruby>く<ruby>通<rt>つう</rt></ruby><ruby>底<rt>そこ</rt></ruby>しているということ",
        "<ruby>明治<rt>めいじ</rt></ruby><ruby>時代<rt>じだい</rt></ruby>の<ruby>文学<rt>ぶんがく</rt></ruby><ruby>作品<rt>さくひん</rt></ruby>は<ruby>難解<rt>なんかい</rt></ruby>すぎて<ruby>現代<rt>げんだい</rt></ruby>の<ruby>若者<rt>わかもの</rt></ruby>には<ruby>読<rt>よ</rt></ruby>めないということ",
        "<ruby>日本<rt>にほん</rt></ruby>の<ruby>近代<rt>きんだい</rt></ruby><ruby>化<rt>か</rt></ruby>は<ruby>完全<rt>かんぜん</rt></ruby>に<ruby>失敗<rt>しっぱい</rt></ruby>したため<ruby>封建<rt>ほうけん</rt></ruby><ruby>社会<rt>しゃかい</rt></ruby>に<ruby>戻<rt>もど</rt></ruby>るべきだということ"
      ]
    },
    {
      "q_num": 18,
      "section_id": "sec3",
      "section_name": "問題3 概要理解",
      "situation": "脳科学者がテレビ番組で「睡眠と記憶」について解説しています。",
      "speech_audio_text": "だいじゅうはちもん。脳科学者がテレビで話しています。\n\nいちやづけの勉強が長続きしないことは経験的によく知られていますが、これには明確な脳科学的根拠があります。にっちゅうにインプットされた膨大な情報は、まず脳のかいばという領域に一時保存されます。そして睡眠中、特に深いノンレム睡眠とレム睡眠のサイクルを経る過程で、かいばからだいのうひしつへと情報が転送され、既存の長期記憶と統合されて強固に定着するのです。さらに、睡眠中には脳内の老廃物を洗い流すグリンパティックシステムも活発に働きます。じゅうぶんなすいみんを取ることは、記憶を強固にし脳のコンディションを保つための不可欠な投資なのです。\n\n脳科学者が伝えたいことはなんですか。",
      "prompt": "脳科学者が伝えたいことは何ですか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q18.mp3",
      "choices": [
        "<ruby>睡眠<rt>すいみん</rt></ruby><ruby>時間<rt>じかん</rt></ruby>を<ruby>削<rt>けず</rt></ruby>って<ruby>勉強<rt>べんきょう</rt></ruby><ruby>時間<rt>じかん</rt></ruby>を<ruby>増<rt>ふ</rt></ruby>やすことが<ruby>合格<rt>ごうかく</rt></ruby>の<ruby>秘訣<rt>ひけつ</rt></ruby>であるということ",
        "<ruby>海馬<rt>かいば</rt></ruby>の<ruby>記憶<rt>きおく</rt></ruby><ruby>容量<rt>ようりょう</rt></ruby>は<ruby>無限<rt>むげん</rt></ruby>であるため<ruby>睡眠<rt>すいみん</rt></ruby>を<ruby>取<rt>と</rt></ruby>らなくても<ruby>忘<rt>わす</rt></ruby>れないということ",
        "<ruby>大人<rt>おとな</rt></ruby>の<ruby>脳<rt>のう</rt></ruby>は<ruby>子<rt>こ</rt></ruby>どもの<ruby>脳<rt>のう</rt></ruby>よりも<ruby>睡眠<rt>すいみん</rt></ruby>を<ruby>必要<rt>ひつよう</rt></ruby>としないということ",
        "<ruby>睡眠<rt>すいみん</rt></ruby>は<ruby>記憶<rt>きおく</rt></ruby>を<ruby>大脳皮質<rt>だいのうひしつ</rt></ruby>に<ruby>定着<rt>ていちゃく</rt></ruby>させ<ruby>脳<rt>のう</rt></ruby>の<ruby>健康<rt>けんこう</rt></ruby>を<ruby>保<rt>たも</rt></ruby>つために<ruby>極<rt>きわ</rt></ruby>めて<ruby>重要<rt>じゅうよう</rt></ruby>であるということ"
      ],
      "answer": 3,
      "explanation": {
        "ja": "<ruby>睡眠<rt>すいみん</rt></ruby><ruby>中<rt>ちゅう</rt></ruby>に<ruby>情報<rt>じょうほう</rt></ruby>が<ruby>海馬<rt>かいば</rt></ruby>から<ruby>大脳皮質<rt>だいのうひしつ</rt></ruby>へ<ruby>転送<rt>てんそう</rt></ruby>・<ruby>定着<rt>ていちゃく</rt></ruby>され、<ruby>老廃<rt>ろうはい</rt></ruby><ruby>物<rt>ぶつ</rt></ruby>も<ruby>排出<rt>はいしゅつ</rt></ruby>されることから、<ruby>睡眠<rt>すいみん</rt></ruby>は<ruby>記憶<rt>きおく</rt></ruby>の<ruby>定着<rt>ていちゃく</rt></ruby>と<ruby>脳<rt>のう</rt></ruby>の<ruby>保全<rt>ほぜん</rt></ruby>に<ruby>不可欠<rt>ふかけつ</rt></ruby>な<ruby>投資<rt>とうし</rt></ruby>であると<ruby>主張<rt>しゅちょう</rt></ruby>しています。<ruby>選択肢<rt>せんたくし</rt></ruby>4が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The neuroscientist explains that sleep is a crucial investment for consolidating memories from the hippocampus to the cortex and clearing metabolic waste. Choice 4 is correct.",
        "zh": "腦科學家說明睡眠是大腦將海馬體短期記憶轉移至大腦皮質長久鞏固並代謝廢物的必要過程，因此選項4正確。",
        "ko": "수면 중에 해마에서 대뇌피질로 기억이 전송 및 정착되며 뇌 건강이 유지되므로 충분한 수면이 필수적이라는 점을 강조하므로 4번이 정답입니다."
      },
      "section": "問題3 概要理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>脳<rt>のう</rt></ruby><ruby>科学<rt>かがく</rt></ruby><ruby>者<rt>しゃ</rt></ruby>がテレビ<ruby>番組<rt>ばんぐみ</rt></ruby>で「<ruby>睡眠<rt>すいみん</rt></ruby>と<ruby>記憶<rt>きおく</rt></ruby>」について<ruby>解説<rt>かいせつ</rt></ruby>しています。</p><p class=\"text-xs text-slate-700\"><ruby>脳<rt>のう</rt></ruby><ruby>科学<rt>かがく</rt></ruby><ruby>者<rt>しゃ</rt></ruby>がテレビで<ruby>話<rt>はな</rt></ruby>しています。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>一夜漬<rt>いちやづ</rt></ruby>けの<ruby>勉強<rt>べんきょう</rt></ruby>が<ruby>長続<rt>ながつづ</rt></ruby>きしないことは<ruby>経験<rt>けいけん</rt></ruby><ruby>的<rt>てき</rt></ruby>によく<ruby>知<rt>し</rt></ruby>られていますが、これには<ruby>明確<rt>めいかく</rt></ruby>な<ruby>脳<rt>のう</rt></ruby><ruby>科学<rt>かがく</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>根拠<rt>こんきょ</rt></ruby>があります。<ruby>日中<rt>にっちゅう</rt></ruby>にインプットされた<ruby>膨大<rt>ぼうだい</rt></ruby>な<ruby>情報<rt>じょうほう</rt></ruby>は、まず<ruby>脳<rt>のう</rt></ruby>の<ruby>海馬<rt>かいば</rt></ruby>という<ruby>領域<rt>りょういき</rt></ruby>に<ruby>一時<rt>いちじ</rt></ruby><ruby>保存<rt>ほぞん</rt></ruby>されます。そして<ruby>睡眠<rt>すいみん</rt></ruby><ruby>中<rt>ちゅう</rt></ruby>、<ruby>特<rt>とく</rt></ruby>に<ruby>深<rt>ふか</rt></ruby>いノンレム<ruby>睡眠<rt>すいみん</rt></ruby>とレム<ruby>睡眠<rt>すいみん</rt></ruby>のサイクルを<ruby>経<rt>へ</rt></ruby>る<ruby>過程<rt>かてい</rt></ruby>で、<ruby>海馬<rt>かいば</rt></ruby>から<ruby>大脳皮質<rt>だいのうひしつ</rt></ruby>へと<ruby>情報<rt>じょうほう</rt></ruby>が<ruby>転送<rt>てんそう</rt></ruby>され、<ruby>既存<rt>きそん</rt></ruby>の<ruby>長期<rt>ちょうき</rt></ruby><ruby>記憶<rt>きおく</rt></ruby>と<ruby>統合<rt>とうごう</rt></ruby>されて<ruby>強固<rt>きょうこ</rt></ruby>に<ruby>定着<rt>ていちゃく</rt></ruby>するのです。さらに、<ruby>睡眠<rt>すいみん</rt></ruby><ruby>中<rt>ちゅう</rt></ruby>には<ruby>脳<rt>のう</rt></ruby><ruby>内<rt>ない</rt></ruby>の<ruby>老<rt>ろう</rt></ruby><ruby>廃物<rt>はいぶつ</rt></ruby>を<ruby>洗<rt>あら</rt></ruby>い<ruby>流<rt>なが</rt></ruby>すグリンパティックシステムも<ruby>活発<rt>かっぱつ</rt></ruby>に<ruby>働<rt>はたら</rt></ruby>きます。<ruby>十分<rt>じゅうぶん</rt></ruby>な<ruby>睡眠<rt>すいみん</rt></ruby>を<ruby>取<rt>と</rt></ruby>ることは、<ruby>記憶<rt>きおく</rt></ruby>を<ruby>強固<rt>きょうこ</rt></ruby>にし<ruby>脳<rt>のう</rt></ruby>のコンディションを<ruby>保<rt>たも</rt></ruby>つための<ruby>不可欠<rt>ふかけつ</rt></ruby>な<ruby>投資<rt>とうし</rt></ruby>なのです。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>脳<rt>のう</rt></ruby><ruby>科学<rt>かがく</rt></ruby><ruby>者<rt>しゃ</rt></ruby>が<ruby>伝<rt>つた</rt></ruby>えたいことは<ruby>何<rt>なん</rt></ruby>ですか。</p></div>",
      "prompt_ruby": "<ruby>脳<rt>のう</rt></ruby><ruby>科学<rt>かがく</rt></ruby><ruby>者<rt>しゃ</rt></ruby>が<ruby>伝<rt>つた</rt></ruby>えたいことは<ruby>何<rt>なん</rt></ruby>ですか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q18.jpg",
      "image": "images/listening_n1/n1_q18.jpg",
      "choices_ruby": [
        "<ruby>睡眠<rt>すいみん</rt></ruby><ruby>時間<rt>じかん</rt></ruby>を<ruby>削<rt>けず</rt></ruby>って<ruby>勉強<rt>べんきょう</rt></ruby><ruby>時間<rt>じかん</rt></ruby>を<ruby>増<rt>ふ</rt></ruby>やすことが<ruby>合格<rt>ごうかく</rt></ruby>の<ruby>秘訣<rt>ひけつ</rt></ruby>であるということ",
        "<ruby>海馬<rt>かいば</rt></ruby>の<ruby>記憶<rt>きおく</rt></ruby><ruby>容量<rt>ようりょう</rt></ruby>は<ruby>無限<rt>むげん</rt></ruby>であるため<ruby>睡眠<rt>すいみん</rt></ruby>を<ruby>取<rt>と</rt></ruby>らなくても<ruby>忘<rt>わす</rt></ruby>れないということ",
        "<ruby>大人<rt>おとな</rt></ruby>の<ruby>脳<rt>のう</rt></ruby>は<ruby>子<rt>こ</rt></ruby>どもの<ruby>脳<rt>のう</rt></ruby>よりも<ruby>睡眠<rt>すいみん</rt></ruby>を<ruby>必要<rt>ひつよう</rt></ruby>としないということ",
        "<ruby>睡眠<rt>すいみん</rt></ruby>は<ruby>記憶<rt>きおく</rt></ruby>を<ruby>大脳皮質<rt>だいのうひしつ</rt></ruby>に<ruby>定着<rt>ていちゃく</rt></ruby>させ<ruby>脳<rt>のう</rt></ruby>の<ruby>健康<rt>けんこう</rt></ruby>を<ruby>保<rt>たも</rt></ruby>つために<ruby>極<rt>きわ</rt></ruby>めて<ruby>重要<rt>じゅうよう</rt></ruby>であるということ"
      ]
    },
    {
      "q_num": 19,
      "section_id": "sec3",
      "section_name": "問題3 概要理解",
      "situation": "経営コンサルタントがセミナーで話しています。",
      "speech_audio_text": "だいじゅうきゅうもん。経営コンサルタントがセミナーで話しています。\n\n多くの企業が「イノベーション」を標榜し、社員に斬新なアイデアを求めますが、実際には失敗を恐れてぜんれいとうしゅうに陥るケースが後を絶ちません。真の創造性を解き放つために組織が備えるべき最も重要な土壌は、いわゆる「心理的安全性」です。突飛な提案をしても嘲笑されない、失敗を犯してもペナルティを科されず挑戦そのものが称賛される。そうした心理的安心感があって初めて、人々は慣れ親しんだ安全地帯を飛び出し、未知の領域へ果敢に踏み出せるのです。制度やツールを整える前に、互いの挑戦を受け止め合う企業文化の醸成こそが先決です。\n\nコンサルタントが最も訴えたいことはなんですか。",
      "prompt": "コンサルタントが最も訴えたいことは何ですか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q19.mp3",
      "choices": [
        "イノベーションを<ruby>生<rt>う</rt></ruby>むには<ruby>心理<rt>しんり</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>安全<rt>あんぜん</rt></ruby><ruby>性<rt>せい</rt></ruby>を<ruby>担保<rt>たんぽ</rt></ruby>した<ruby>挑戦<rt>ちょうせん</rt></ruby>を<ruby>称<rt>たた</rt></ruby>える<ruby>企業<rt>きぎょう</rt></ruby><ruby>文化<rt>ぶんか</rt></ruby>が<ruby>不可欠<rt>ふかけつ</rt></ruby>であるということ",
        "<ruby>失敗<rt>しっぱい</rt></ruby>した<ruby>社員<rt>しゃいん</rt></ruby>に<ruby>対<rt>たい</rt></ruby>して<ruby>厳罰<rt>げんばつ</rt></ruby>を<ruby>科<rt>か</rt></ruby>して<ruby>規律<rt>きりつ</rt></ruby>を<ruby>徹底<rt>てってい</rt></ruby>すべきだということ",
        "<ruby>他社<rt>たしゃ</rt></ruby>の<ruby>成功<rt>せいこう</rt></ruby><ruby>事例<rt>じれい</rt></ruby>を<ruby>忠実<rt>ちゅうじつ</rt></ruby>に<ruby>模倣<rt>もほう</rt></ruby>することが<ruby>確実<rt>かくじつ</rt></ruby>な<ruby>成長<rt>せいちょう</rt></ruby><ruby>戦略<rt>せんりゃく</rt></ruby>であるということ",
        "すべての<ruby>業務<rt>ぎょうむ</rt></ruby>プロセスを<ruby>最新<rt>さいしん</rt></ruby>のAIソフトウェアに<ruby>置<rt>お</rt></ruby>き<ruby>換<rt>か</rt></ruby>えるべきだということ"
      ],
      "answer": 0,
      "explanation": {
        "ja": "<ruby>制度<rt>せいど</rt></ruby>やツール<ruby>以前<rt>いぜん</rt></ruby>に、<ruby>失敗<rt>しっぱい</rt></ruby>を<ruby>恐<rt>おそ</rt></ruby>れず<ruby>挑戦<rt>ちょうせん</rt></ruby>できる「<ruby>心理<rt>しんり</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>安全<rt>あんぜん</rt></ruby><ruby>性<rt>せい</rt></ruby>」と、それを<ruby>称賛<rt>しょうさん</rt></ruby>する<ruby>企業<rt>きぎょう</rt></ruby><ruby>文化<rt>ぶんか</rt></ruby>の<ruby>醸成<rt>じょうせい</rt></ruby>こそがイノベーションの<ruby>絶対<rt>ぜったい</rt></ruby><ruby>条件<rt>じょうけん</rt></ruby>であると<ruby>説<rt>と</rt></ruby>いています。<ruby>選択肢<rt>せんたくし</rt></ruby>1が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The consultant stresses that fostering psychological safety and a culture of celebrating attempts without fear of failure is essential for genuine innovation. Choice 1 is correct.",
        "zh": "顧問強調在制度與工具之前，營造不怕失敗、包容並肯定嘗試的「心理安全感」組織文化才是激發創新的根本基石，因此選項1正確。",
        "ko": "혁신을 위해서는 실패를 두려워하지 않고 과감히 도전할 수 있는 심리적 안전성과 이를 격려하는 기업 문화 조성이 필수적이라는 주장이므로 1번이 정답입니다."
      },
      "section": "問題3 概要理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>経営<rt>けいえい</rt></ruby>コンサルタントがセミナーで<ruby>話<rt>はな</rt></ruby>しています。</p><p class=\"text-xs text-slate-700\"><ruby>経営<rt>けいえい</rt></ruby>コンサルタントがセミナーで<ruby>話<rt>はな</rt></ruby>しています。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>多<rt>おお</rt></ruby>くの<ruby>企業<rt>きぎょう</rt></ruby>が「イノベーション」を<ruby>標榜<rt>ひょうぼう</rt></ruby>し、<ruby>社員<rt>しゃいん</rt></ruby>に<ruby>斬新<rt>ざんしん</rt></ruby>なアイデアを<ruby>求<rt>もと</rt></ruby>めますが、<ruby>実際<rt>じっさい</rt></ruby>には<ruby>失敗<rt>しっぱい</rt></ruby>を<ruby>恐<rt>おそ</rt></ruby>れて<ruby>前例踏襲<rt>ぜんれいとうしゅう</rt></ruby>に<ruby>陥<rt>おちい</rt></ruby>るケースが<ruby>後<rt>あと</rt></ruby>を<ruby>絶<rt>た</rt></ruby>ちません。<ruby>真<rt>しん</rt></ruby>の<ruby>創造<rt>そうぞう</rt></ruby><ruby>性<rt>せい</rt></ruby>を<ruby>解<rt>と</rt></ruby>き<ruby>放<rt>はな</rt></ruby>つために<ruby>組織<rt>そしき</rt></ruby>が<ruby>備<rt>そな</rt></ruby>えるべき<ruby>最<rt>もっと</rt></ruby>も<ruby>重要<rt>じゅうよう</rt></ruby>な<ruby>土壌<rt>どじょう</rt></ruby>は、いわゆる「<ruby>心理<rt>しんり</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>安全<rt>あんぜん</rt></ruby><ruby>性<rt>せい</rt></ruby>」です。<ruby>突飛<rt>とっぴ</rt></ruby>な<ruby>提案<rt>ていあん</rt></ruby>をしても<ruby>嘲笑<rt>ちょうしょう</rt></ruby>されない、<ruby>失敗<rt>しっぱい</rt></ruby>を<ruby>犯<rt>おか</rt></ruby>してもペナルティを<ruby>科<rt>か</rt></ruby>されず<ruby>挑戦<rt>ちょうせん</rt></ruby>そのものが<ruby>称賛<rt>しょうさん</rt></ruby>される。そうした<ruby>心理<rt>しんり</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>安心<rt>あんしん</rt></ruby><ruby>感<rt>かん</rt></ruby>があって<ruby>初<rt>はじ</rt></ruby>めて、<ruby>人々<rt>ひとびと</rt></ruby>は<ruby>慣<rt>な</rt></ruby>れ<ruby>親<rt>した</rt></ruby>しんだ<ruby>安全<rt>あんぜん</rt></ruby><ruby>地帯<rt>ちたい</rt></ruby>を<ruby>飛<rt>と</rt></ruby>び<ruby>出<rt>だ</rt></ruby>し、<ruby>未知<rt>みち</rt></ruby>の<ruby>領域<rt>りょういき</rt></ruby>へ<ruby>果敢<rt>かかん</rt></ruby>に<ruby>踏<rt>ふ</rt></ruby>み<ruby>出<rt>だ</rt></ruby>せるのです。<ruby>制度<rt>せいど</rt></ruby>やツールを<ruby>整<rt>ととの</rt></ruby>える<ruby>前<rt>まえ</rt></ruby>に、<ruby>互<rt>たが</rt></ruby>いの<ruby>挑戦<rt>ちょうせん</rt></ruby>を<ruby>受<rt>う</rt></ruby>け<ruby>止<rt>と</rt></ruby>め<ruby>合<rt>あ</rt></ruby>う<ruby>企業<rt>きぎょう</rt></ruby><ruby>文化<rt>ぶんか</rt></ruby>の<ruby>醸成<rt>じょうせい</rt></ruby>こそが<ruby>先決<rt>せんけつ</rt></ruby>です。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\">コンサルタントが<ruby>最<rt>もっと</rt></ruby>も<ruby>訴<rt>うった</rt></ruby>えたいことは<ruby>何<rt>なん</rt></ruby>ですか。</p></div>",
      "prompt_ruby": "コンサルタントが<ruby>最<rt>もっと</rt></ruby>も<ruby>訴<rt>うった</rt></ruby>えたいことは<ruby>何<rt>なん</rt></ruby>ですか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q19.jpg",
      "image": "images/listening_n1/n1_q19.jpg",
      "choices_ruby": [
        "イノベーションを<ruby>生<rt>う</rt></ruby>むには<ruby>心理<rt>しんり</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>安全<rt>あんぜん</rt></ruby><ruby>性<rt>せい</rt></ruby>を<ruby>担保<rt>たんぽ</rt></ruby>した<ruby>挑戦<rt>ちょうせん</rt></ruby>を<ruby>称<rt>たた</rt></ruby>える<ruby>企業<rt>きぎょう</rt></ruby><ruby>文化<rt>ぶんか</rt></ruby>が<ruby>不可欠<rt>ふかけつ</rt></ruby>であるということ",
        "<ruby>失敗<rt>しっぱい</rt></ruby>した<ruby>社員<rt>しゃいん</rt></ruby>に<ruby>対<rt>たい</rt></ruby>して<ruby>厳罰<rt>げんばつ</rt></ruby>を<ruby>科<rt>か</rt></ruby>して<ruby>規律<rt>きりつ</rt></ruby>を<ruby>徹底<rt>てってい</rt></ruby>すべきだということ",
        "<ruby>他社<rt>たしゃ</rt></ruby>の<ruby>成功<rt>せいこう</rt></ruby><ruby>事例<rt>じれい</rt></ruby>を<ruby>忠実<rt>ちゅうじつ</rt></ruby>に<ruby>模倣<rt>もほう</rt></ruby>することが<ruby>確実<rt>かくじつ</rt></ruby>な<ruby>成長<rt>せいちょう</rt></ruby><ruby>戦略<rt>せんりゃく</rt></ruby>であるということ",
        "すべての<ruby>業務<rt>ぎょうむ</rt></ruby>プロセスを<ruby>最新<rt>さいしん</rt></ruby>のAIソフトウェアに<ruby>置<rt>お</rt></ruby>き<ruby>換<rt>か</rt></ruby>えるべきだということ"
      ]
    },
    {
      "q_num": 20,
      "section_id": "sec4",
      "section_name": "問題4 即時応答",
      "situation": "「専務、本日のプレゼンの結果ですが、先方より前向きに検討したいとのご意向を賜りました。」",
      "speech_audio_text": "だいにじゅうもん。\n\n「専務、本日のプレゼンの結果ですが、先方より前向きに検討したいとのご意向を賜りました。」\n\nいちばん。それは残念だが、次回挽回しよう。\n\nにばん。そうか、まずはいっぽぜんしんだな。ご苦労だった。\n\nさんばん。そうか、先方の要求を無条件で受け入れるわけにはいかないな。\n\n最も適切な返答を選んでください。",
      "prompt": "「専務、本日のプレゼンの結果ですが、先方より前向きに検討したいとのご意向を賜りました。」",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q20.mp3",
      "choices": [
        "それは<ruby>残念<rt>ざんねん</rt></ruby>だが、<ruby>次回<rt>じかい</rt></ruby><ruby>挽回<rt>ばんかい</rt></ruby>しよう。",
        "そうか、まずは<ruby>一歩前進<rt>いっぽぜんしん</rt></ruby>だな。ご<ruby>苦労<rt>くろう</rt></ruby>だった。",
        "そうか、<ruby>先方<rt>せんぽう</rt></ruby>の<ruby>要求<rt>ようきゅう</rt></ruby>を<ruby>無条件<rt>むじょうけん</rt></ruby>で<ruby>受<rt>う</rt></ruby>け<ruby>入<rt>い</rt></ruby>れるわけにはいかないな。"
      ],
      "answer": 1,
      "explanation": {
        "ja": "「<ruby>前向<rt>まえむ</rt></ruby>きに<ruby>検討<rt>けんとう</rt></ruby>したいとのご<ruby>意向<rt>いこう</rt></ruby>を<ruby>賜<rt>たまわ</rt></ruby>った（<ruby>好意<rt>こうい</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>感触<rt>かんしょく</rt></ruby>を<ruby>得<rt>え</rt></ruby>た）」という<ruby>部下<rt>ぶか</rt></ruby>の<ruby>成果<rt>せいか</rt></ruby><ruby>報告<rt>ほうこく</rt></ruby>に<ruby>対<rt>たい</rt></ruby>し、<ruby>上司<rt>じょうし</rt></ruby>として<ruby>労<rt>ねぎら</rt></ruby>い<ruby>評価<rt>ひょうか</rt></ruby>する「そうか、まずは<ruby>一歩前進<rt>いっぽぜんしん</rt></ruby>だな。ご<ruby>苦労<rt>くろう</rt></ruby>だった（<ruby>選択肢<rt>せんたくし</rt></ruby>2）」が<ruby>適切<rt>てきせつ</rt></ruby>です。",
        "en": "The subordinate reports that the client expressed positive intent. The superior commends the progress with Choice 2.",
        "zh": "面對下屬報告對方表示願意積極考慮的成果，主管肯定進展並表示慰勞的選項2最為合適。",
        "ko": "상대방이 긍정적으로 검토하겠다는 의향을 밝혔다는 보고에 대해 진전이라며 노고를 치하하는 2번이 정답입니다."
      },
      "section": "問題4 即時応答",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】「<ruby>専務<rt>せんむ</rt></ruby>、<ruby>本日<rt>ほんじつ</rt></ruby>のプレゼンの<ruby>結果<rt>けっか</rt></ruby>ですが、<ruby>先方<rt>せんぽう</rt></ruby>より<ruby>前向<rt>まえむ</rt></ruby>きに<ruby>検討<rt>けんとう</rt></ruby>したいとのご<ruby>意向<rt>いこう</rt></ruby>を<ruby>賜<rt>たまわ</rt></ruby>りました。」</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>：</span>「<ruby>専務<rt>せんむ</rt></ruby>、<ruby>本日<rt>ほんじつ</rt></ruby>のプレゼンの<ruby>結果<rt>けっか</rt></ruby>ですが、<ruby>先方<rt>せんぽう</rt></ruby>より<ruby>前向<rt>まえむ</rt></ruby>きに<ruby>検討<rt>けんとう</rt></ruby>したいとのご<ruby>意向<rt>いこう</rt></ruby>を<ruby>賜<rt>たまわ</rt></ruby>りました。」</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">1<ruby>番<rt>ばん</rt></ruby>：</span>それは<ruby>残念<rt>ざんねん</rt></ruby>だが、<ruby>次回<rt>じかい</rt></ruby><ruby>挽回<rt>ばんかい</rt></ruby>しよう。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">2<ruby>番<rt>ばん</rt></ruby>：</span>そうか、まずは<ruby>一歩前進<rt>いっぽぜんしん</rt></ruby>だな。ご<ruby>苦労<rt>くろう</rt></ruby>だった。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">3<ruby>番<rt>ばん</rt></ruby>：</span>そうか、<ruby>先方<rt>せんぽう</rt></ruby>の<ruby>要求<rt>ようきゅう</rt></ruby>を<ruby>無条件<rt>むじょうけん</rt></ruby>で<ruby>受<rt>う</rt></ruby>け<ruby>入<rt>い</rt></ruby>れるわけにはいかないな。</p></div>",
      "prompt_ruby": "「<ruby>専務<rt>せんむ</rt></ruby>、<ruby>本日<rt>ほんじつ</rt></ruby>のプレゼンの<ruby>結果<rt>けっか</rt></ruby>ですが、<ruby>先方<rt>せんぽう</rt></ruby>より<ruby>前向<rt>まえむ</rt></ruby>きに<ruby>検討<rt>けんとう</rt></ruby>したいとのご<ruby>意向<rt>いこう</rt></ruby>を<ruby>賜<rt>たまわ</rt></ruby>りました。」",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q20.jpg",
      "image": "images/listening_n1/n1_q20.jpg",
      "choices_ruby": [
        "それは<ruby>残念<rt>ざんねん</rt></ruby>だが、<ruby>次回<rt>じかい</rt></ruby><ruby>挽回<rt>ばんかい</rt></ruby>しよう。",
        "そうか、まずは<ruby>一歩前進<rt>いっぽぜんしん</rt></ruby>だな。ご<ruby>苦労<rt>くろう</rt></ruby>だった。",
        "そうか、<ruby>先方<rt>せんぽう</rt></ruby>の<ruby>要求<rt>ようきゅう</rt></ruby>を<ruby>無条件<rt>むじょうけん</rt></ruby>で<ruby>受<rt>う</rt></ruby>け<ruby>入<rt>い</rt></ruby>れるわけにはいかないな。"
      ]
    },
    {
      "q_num": 21,
      "section_id": "sec4",
      "section_name": "問題4 即時応答",
      "situation": "「あそこの老舗旅館、格式が高いだけあって、おもてなしが隅々まで行き届いていましたよ。」",
      "speech_audio_text": "だいにじゅういちもん。\n\n「あそこのしにせりょかん、格式が高いだけあって、おもてなしが隅々まで行き届いていましたよ。」\n\nいちばん。格式が高いのに、サービスが平凡で期待外れでしたね。\n\nにばん。ええ、部屋の隅にゴミが落ちていて残念でしたね。\n\nさんばん。さすがの名門、ひょうばんにたがわぬ素晴らしさだったんですね。\n\n最も適切な返答を選んでください。",
      "prompt": "「あそこの老舗旅館、格式が高いだけあって、おもてなしが隅々まで行き届いていましたよ。」",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q21.mp3",
      "choices": [
        "<ruby>格式<rt>かくしき</rt></ruby>が<ruby>高<rt>たか</rt></ruby>いのに、サービスが<ruby>平凡<rt>へいぼん</rt></ruby>で<ruby>期待<rt>きたい</rt></ruby><ruby>外<rt>はず</rt></ruby>れでしたね。",
        "ええ、<ruby>部屋<rt>へや</rt></ruby>の<ruby>隅<rt>すみ</rt></ruby>にゴミが<ruby>落<rt>お</rt></ruby>ちていて<ruby>残念<rt>ざんねん</rt></ruby>でしたね。",
        "さすがの<ruby>名門<rt>めいもん</rt></ruby>、<ruby>評判<rt>ひょうばん</rt></ruby>に<ruby>違<rt>たが</rt></ruby>わぬ<ruby>素晴<rt>すば</rt></ruby>らしさだったんですね。"
      ],
      "answer": 2,
      "explanation": {
        "ja": "「<ruby>格式<rt>かくしき</rt></ruby>が<ruby>高<rt>たか</rt></ruby>いだけあって〜<ruby>行<rt>い</rt></ruby>き<ruby>届<rt>とど</rt></ruby>いていた（さすが<ruby>名門<rt>めいもん</rt></ruby>で<ruby>素晴<rt>すば</rt></ruby>らしかった）」という<ruby>賞賛<rt>しょうさん</rt></ruby>・<ruby>感嘆<rt>かんたん</rt></ruby>に<ruby>対<rt>たい</rt></ruby>し、「さすがの<ruby>名門<rt>めいもん</rt></ruby>、<ruby>評判<rt>ひょうばん</rt></ruby>に<ruby>違<rt>たが</rt></ruby>わぬ<ruby>素晴<rt>すば</rt></ruby>らしさだったんですね（<ruby>選択肢<rt>せんたくし</rt></ruby>3）」と<ruby>同調<rt>どうちょう</rt></ruby>して<ruby>応<rt>こた</rt></ruby>えるのが<ruby>自然<rt>しぜん</rt></ruby>です。<ruby>選択肢<rt>せんたくし</rt></ruby>3は<ruby>逆接<rt>ぎゃくせつ</rt></ruby>と<ruby>取<rt>と</rt></ruby>り<ruby>違<rt>ちが</rt></ruby>えています。",
        "en": "Responding in agreement to high praise for a prestigious traditional inn (Choice 3) matches conversational flow.",
        "zh": "對方讚嘆老牌旅館不愧名門、款待周到，選項3「真不愧是名門，果然名不虛傳」最符合語境。",
        "ko": "유서 깊은 료칸의 격식 높은 환대에 대한 칭찬에 호응하는 3번이 자연스럽습니다."
      },
      "section": "問題4 即時応答",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】「あそこの<ruby>老舗旅館<rt>しにせりょかん</rt></ruby>、<ruby>格式<rt>かくしき</rt></ruby>が<ruby>高<rt>たか</rt></ruby>いだけあって、おもてなしが<ruby>隅々<rt>すみずみ</rt></ruby>まで<ruby>行<rt>い</rt></ruby>き<ruby>届<rt>とど</rt></ruby>いていましたよ。」</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>：</span>「あそこの<ruby>老舗旅館<rt>しにせりょかん</rt></ruby>、<ruby>格式<rt>かくしき</rt></ruby>が<ruby>高<rt>たか</rt></ruby>いだけあって、おもてなしが<ruby>隅々<rt>すみずみ</rt></ruby>まで<ruby>行<rt>い</rt></ruby>き<ruby>届<rt>とど</rt></ruby>いていましたよ。」</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">1<ruby>番<rt>ばん</rt></ruby>：</span><ruby>格式<rt>かくしき</rt></ruby>が<ruby>高<rt>たか</rt></ruby>いのに、サービスが<ruby>平凡<rt>へいぼん</rt></ruby>で<ruby>期待<rt>きたい</rt></ruby><ruby>外<rt>はず</rt></ruby>れでしたね。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">2<ruby>番<rt>ばん</rt></ruby>：</span>ええ、<ruby>部屋<rt>へや</rt></ruby>の<ruby>隅<rt>すみ</rt></ruby>にゴミが<ruby>落<rt>お</rt></ruby>ちていて<ruby>残念<rt>ざんねん</rt></ruby>でしたね。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">3<ruby>番<rt>ばん</rt></ruby>：</span>さすがの<ruby>名門<rt>めいもん</rt></ruby>、<ruby>評判<rt>ひょうばん</rt></ruby>に<ruby>違<rt>たが</rt></ruby>わぬ<ruby>素晴<rt>すば</rt></ruby>らしさだったんですね。</p></div>",
      "prompt_ruby": "「あそこの<ruby>老舗旅館<rt>しにせりょかん</rt></ruby>、<ruby>格式<rt>かくしき</rt></ruby>が<ruby>高<rt>たか</rt></ruby>いだけあって、おもてなしが<ruby>隅々<rt>すみずみ</rt></ruby>まで<ruby>行<rt>い</rt></ruby>き<ruby>届<rt>とど</rt></ruby>いていましたよ。」",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q21.jpg",
      "image": "images/listening_n1/n1_q21.jpg",
      "choices_ruby": [
        "<ruby>格式<rt>かくしき</rt></ruby>が<ruby>高<rt>たか</rt></ruby>いのに、サービスが<ruby>平凡<rt>へいぼん</rt></ruby>で<ruby>期待<rt>きたい</rt></ruby><ruby>外<rt>はず</rt></ruby>れでしたね。",
        "ええ、<ruby>部屋<rt>へや</rt></ruby>の<ruby>隅<rt>すみ</rt></ruby>にゴミが<ruby>落<rt>お</rt></ruby>ちていて<ruby>残念<rt>ざんねん</rt></ruby>でしたね。",
        "さすがの<ruby>名門<rt>めいもん</rt></ruby>、<ruby>評判<rt>ひょうばん</rt></ruby>に<ruby>違<rt>たが</rt></ruby>わぬ<ruby>素晴<rt>すば</rt></ruby>らしさだったんですね。"
      ]
    },
    {
      "q_num": 22,
      "section_id": "sec4",
      "section_name": "問題4 即時応答",
      "situation": "「部長、明日の予算会議の件、私の方からご説明差し上げましょうか。」",
      "speech_audio_text": "だいにじゅうにもん。\n\n「部長、明日の予算会議の件、わたしのほうからご説明申し上げましょうか。」\n\nいちばん。助かるよ、要点を手短にかいつまんで頼むね。\n\nにばん。予算会議は来月に延期されたよ。\n\nさんばん。いや、私が君に説明する筋合いはないよ。\n\n最も適切な返答を選んでください。",
      "prompt": "「部長、明日の予算会議の件、私の方からご説明申し上げましょうか。」",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q22.mp3",
      "choices": [
        "<ruby>助<rt>たす</rt></ruby>かるよ、<ruby>要点<rt>ようてん</rt></ruby>をかいつまんで<ruby>頼<rt>たの</rt></ruby>むね。",
        "<ruby>予算<rt>よさん</rt></ruby><ruby>会議<rt>かいぎ</rt></ruby>は<ruby>来月<rt>らいげつ</rt></ruby>に<ruby>延期<rt>えんき</rt></ruby>されたよ。",
        "いや、<ruby>私<rt>わたし</rt></ruby>が<ruby>君<rt>きみ</rt></ruby>に<ruby>説明<rt>せつめい</rt></ruby>する<ruby>筋合<rt>すじあ</rt></ruby>いはないよ。"
      ],
      "answer": 0,
      "explanation": {
        "ja": "<ruby>部下<rt>ぶか</rt></ruby>が「<ruby>私<rt>わたし</rt></ruby>の<ruby>方<rt>ほう</rt></ruby>から<ruby>説明<rt>せつめい</rt></ruby><ruby>申<rt>もう</rt></ruby>し<ruby>上<rt>あ</rt></ruby>げましょうか」と<ruby>申<rt>もう</rt></ruby>し<ruby>出<rt>で</rt></ruby>ているのに<ruby>対<rt>たい</rt></ruby>し、<ruby>上司<rt>じょうし</rt></ruby>が<ruby>快諾<rt>かいだく</rt></ruby>して<ruby>指示<rt>しじ</rt></ruby>を<ruby>出<rt>だ</rt></ruby>す「<ruby>助<rt>たす</rt></ruby>かるよ、<ruby>要点<rt>ようてん</rt></ruby>を<ruby>手短<rt>てみじか</rt></ruby>にかいつまんで<ruby>頼<rt>たの</rt></ruby>むね（<ruby>選択肢<rt>せんたくし</rt></ruby>1）」がビジネス<ruby>上<rt>じょう</rt></ruby><ruby>最<rt>もっと</rt></ruby>も<ruby>自然<rt>しぜん</rt></ruby>です。<ruby>選択肢<rt>せんたくし</rt></ruby>1は<ruby>主客<rt>しゅきゃく</rt></ruby>を<ruby>誤認<rt>ごにん</rt></ruby>しています。",
        "en": "The subordinate offers to explain the budget agenda. The boss accepts gratefully and gives guidance in Choice 1.",
        "zh": "下屬主動表示願意向部長做說明，部長表示感謝並指示簡明扼要說明的選項1最為合適。",
        "ko": "부하 직원의 설명 제안에 고맙다며 요점을 간략히 부탁하는 1번이 자연스럽습니다."
      },
      "section": "問題4 即時応答",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】「<ruby>部長<rt>ぶちょう</rt></ruby>、<ruby>明日<rt>あした</rt></ruby>の<ruby>予算<rt>よさん</rt></ruby><ruby>会議<rt>かいぎ</rt></ruby>の<ruby>件<rt>けん</rt></ruby>、<ruby>私<rt>わたし</rt></ruby>の<ruby>方<rt>ほう</rt></ruby>からご<ruby>説明<rt>せつめい</rt></ruby><ruby>差<rt>さ</rt></ruby>し<ruby>上<rt>あ</rt></ruby>げましょうか。」</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>：</span>「<ruby>部長<rt>ぶちょう</rt></ruby>、<ruby>明日<rt>あした</rt></ruby>の<ruby>予算<rt>よさん</rt></ruby><ruby>会議<rt>かいぎ</rt></ruby>の<ruby>件<rt>けん</rt></ruby>、<ruby>私<rt>わたし</rt></ruby>の<ruby>方<rt>ほう</rt></ruby>からご<ruby>説明<rt>せつめい</rt></ruby><ruby>申<rt>もう</rt></ruby>し<ruby>上<rt>あ</rt></ruby>げましょうか。」</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">1<ruby>番<rt>ばん</rt></ruby>：</span><ruby>助<rt>たす</rt></ruby>かるよ、<ruby>要点<rt>ようてん</rt></ruby>を<ruby>手短<rt>てみじか</rt></ruby>にかいつまんで<ruby>頼<rt>たの</rt></ruby>むね。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">2<ruby>番<rt>ばん</rt></ruby>：</span><ruby>予算<rt>よさん</rt></ruby><ruby>会議<rt>かいぎ</rt></ruby>は<ruby>来月<rt>らいげつ</rt></ruby>に<ruby>延期<rt>えんき</rt></ruby>されたよ。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">3<ruby>番<rt>ばん</rt></ruby>：</span>いや、<ruby>私<rt>わたし</rt></ruby>が<ruby>君<rt>きみ</rt></ruby>に<ruby>説明<rt>せつめい</rt></ruby>する<ruby>筋合<rt>すじあ</rt></ruby>いはないよ。</p></div>",
      "prompt_ruby": "「<ruby>部長<rt>ぶちょう</rt></ruby>、<ruby>明日<rt>あした</rt></ruby>の<ruby>予算<rt>よさん</rt></ruby><ruby>会議<rt>かいぎ</rt></ruby>の<ruby>件<rt>けん</rt></ruby>、<ruby>私<rt>わたし</rt></ruby>の<ruby>方<rt>ほう</rt></ruby>からご<ruby>説明<rt>せつめい</rt></ruby><ruby>申<rt>もう</rt></ruby>し<ruby>上<rt>あ</rt></ruby>げましょうか。」",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q22.jpg",
      "image": "images/listening_n1/n1_q22.jpg",
      "choices_ruby": [
        "<ruby>助<rt>たす</rt></ruby>かるよ、<ruby>要点<rt>ようてん</rt></ruby>をかいつまんで<ruby>頼<rt>たの</rt></ruby>むね。",
        "<ruby>予算<rt>よさん</rt></ruby><ruby>会議<rt>かいぎ</rt></ruby>は<ruby>来月<rt>らいげつ</rt></ruby>に<ruby>延期<rt>えんき</rt></ruby>されたよ。",
        "いや、<ruby>私<rt>わたし</rt></ruby>が<ruby>君<rt>きみ</rt></ruby>に<ruby>説明<rt>せつめい</rt></ruby>する<ruby>筋合<rt>すじあ</rt></ruby>いはないよ。"
      ]
    },
    {
      "q_num": 23,
      "section_id": "sec4",
      "section_name": "問題4 即時応答",
      "situation": "「あんなに綿密に下調べを重ねたプロジェクトが頓挫するとは、思いもよらなかったよ。」",
      "speech_audio_text": "だいにじゅうさんもん。\n\n「あんなに綿密に下調べを重ねたプロジェクトがとんざするとは、思いもよらなかったよ。」\n\nいちばん。綿密に調べた甲斐があって無事に成功しましたね。\n\nにばん。ええ、最初から失敗すると分かっていましたからね。\n\nさんばん。本当に、予期せぬ市場環境の激変にはあらがえなかったね。\n\n最も適切な返答を選んでください。",
      "prompt": "「あんなに綿密に下調べを重ねたプロジェクトが頓挫するとは、思いもよらなかったよ。」",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q23.mp3",
      "choices": [
        "<ruby>綿密<rt>めんみつ</rt></ruby>に<ruby>調<rt>しら</rt></ruby>べた<ruby>甲斐<rt>かい</rt></ruby>があって<ruby>無事<rt>ぶじ</rt></ruby>に<ruby>成功<rt>せいこう</rt></ruby>しましたね。",
        "ええ、<ruby>最初<rt>さいしょ</rt></ruby>から<ruby>失敗<rt>しっぱい</rt></ruby>すると<ruby>分<rt>わ</rt></ruby>かっていましたからね。",
        "<ruby>本当<rt>ほんとう</rt></ruby>に、<ruby>予期<rt>よき</rt></ruby>せぬ<ruby>市場<rt>しじょう</rt></ruby><ruby>環境<rt>かんきょう</rt></ruby>の<ruby>激変<rt>げきへん</rt></ruby>には<ruby>抗<rt>あらが</rt></ruby>えなかったね。"
      ],
      "answer": 2,
      "explanation": {
        "ja": "「<ruby>綿密<rt>めんみつ</rt></ruby>に<ruby>準備<rt>じゅんび</rt></ruby>したのに<ruby>頓挫<rt>とんざ</rt></ruby>する（<ruby>途中<rt>とちゅう</rt></ruby>で<ruby>計画<rt>けいかく</rt></ruby>が<ruby>挫折<rt>ざせつ</rt></ruby>する）とは<ruby>思<rt>おも</rt></ruby>わなかった」という<ruby>無念<rt>むねん</rt></ruby>さに<ruby>対<rt>たい</rt></ruby>し、「<ruby>本当<rt>ほんとう</rt></ruby>に、<ruby>予期<rt>よき</rt></ruby>せぬ<ruby>市場<rt>しじょう</rt></ruby><ruby>環境<rt>かんきょう</rt></ruby>の<ruby>激変<rt>げきへん</rt></ruby>には<ruby>抗<rt>あらが</rt></ruby>えなかったね（<ruby>選択肢<rt>せんたくし</rt></ruby>3）」と<ruby>共感<rt>きょうかん</rt></ruby>・<ruby>分析<rt>ぶんせき</rt></ruby>を<ruby>返<rt>かえ</rt></ruby>すのが<ruby>適切<rt>てきせつ</rt></ruby>です。<ruby>選択肢<rt>せんたくし</rt></ruby>3は<ruby>成功<rt>せいこう</rt></ruby>したと<ruby>誤解<rt>ごかい</rt></ruby>しています。",
        "en": "Empathizing with the unexpected setback (\"頓挫\") due to unforeseen market shifts (Choice 3) is contextually correct.",
        "zh": "對準備周密的企劃意外受挫（頓挫）表示無奈，選項3「真的，面對難以預料的市場劇變確實難以抗衡」最合情合理。",
        "ko": "치밀하게 준비한 프로젝트가 좌초된 것에 대해 안타까움과 원인을 공유하는 3번이 정답입니다."
      },
      "section": "問題4 即時応答",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】「あんなに<ruby>綿密<rt>めんみつ</rt></ruby>に<ruby>下調<rt>したしら</rt></ruby>べを<ruby>重<rt>かさ</rt></ruby>ねたプロジェクトが<ruby>頓挫<rt>とんざ</rt></ruby>するとは、<ruby>思<rt>おも</rt></ruby>いもよらなかったよ。」</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>：</span>「あんなに<ruby>綿密<rt>めんみつ</rt></ruby>に<ruby>下調<rt>したしら</rt></ruby>べを<ruby>重<rt>かさ</rt></ruby>ねたプロジェクトが<ruby>頓挫<rt>とんざ</rt></ruby>するとは、<ruby>思<rt>おも</rt></ruby>いもよらなかったよ。」</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">1<ruby>番<rt>ばん</rt></ruby>：</span><ruby>綿密<rt>めんみつ</rt></ruby>に<ruby>調<rt>しら</rt></ruby>べた<ruby>甲斐<rt>かい</rt></ruby>があって<ruby>無事<rt>ぶじ</rt></ruby>に<ruby>成功<rt>せいこう</rt></ruby>しましたね。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">2<ruby>番<rt>ばん</rt></ruby>：</span>ええ、<ruby>最初<rt>さいしょ</rt></ruby>から<ruby>失敗<rt>しっぱい</rt></ruby>すると<ruby>分<rt>わ</rt></ruby>かっていましたからね。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">3<ruby>番<rt>ばん</rt></ruby>：</span><ruby>本当<rt>ほんとう</rt></ruby>に、<ruby>予期<rt>よき</rt></ruby>せぬ<ruby>市場<rt>しじょう</rt></ruby><ruby>環境<rt>かんきょう</rt></ruby>の<ruby>激変<rt>げきへん</rt></ruby>には<ruby>抗<rt>あらが</rt></ruby>えなかったね。</p></div>",
      "prompt_ruby": "「あんなに<ruby>綿密<rt>めんみつ</rt></ruby>に<ruby>下調<rt>したしら</rt></ruby>べを<ruby>重<rt>かさ</rt></ruby>ねたプロジェクトが<ruby>頓挫<rt>とんざ</rt></ruby>するとは、<ruby>思<rt>おも</rt></ruby>いもよらなかったよ。」",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q23.jpg",
      "image": "images/listening_n1/n1_q23.jpg",
      "choices_ruby": [
        "<ruby>綿密<rt>めんみつ</rt></ruby>に<ruby>調<rt>しら</rt></ruby>べた<ruby>甲斐<rt>かい</rt></ruby>があって<ruby>無事<rt>ぶじ</rt></ruby>に<ruby>成功<rt>せいこう</rt></ruby>しましたね。",
        "ええ、<ruby>最初<rt>さいしょ</rt></ruby>から<ruby>失敗<rt>しっぱい</rt></ruby>すると<ruby>分<rt>わ</rt></ruby>かっていましたからね。",
        "<ruby>本当<rt>ほんとう</rt></ruby>に、<ruby>予期<rt>よき</rt></ruby>せぬ<ruby>市場<rt>しじょう</rt></ruby><ruby>環境<rt>かんきょう</rt></ruby>の<ruby>激変<rt>げきへん</rt></ruby>には<ruby>抗<rt>あらが</rt></ruby>えなかったね。"
      ]
    },
    {
      "q_num": 24,
      "section_id": "sec4",
      "section_name": "問題4 即時応答",
      "situation": "「この件に関しましては、私の一存では決めかねますので……」",
      "speech_audio_text": "だいにじゅうよんもん。\n\n「この件に関しましては、私のいちぞんでは決めかねますので……」\n\nいちばん。承知いたしました。では私のいちぞんで手配を進めさせていただきますね。\n\nにばん。では、一度お持ち帰りいただき、社内でご検討いただけますでしょうか。\n\nさんばん。あいにく、こちらも決裁権を委ねられておりませんので。\n\n最も適切な返答を選んでください。",
      "prompt": "「この件に関しましては、私の一存では決めかねますので……」",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q24.mp3",
      "choices": [
        "<ruby>承知<rt>しょうち</rt></ruby>いたしました。では<ruby>私<rt>わたし</rt></ruby>の<ruby>一存<rt>いちぞん</rt></ruby>で<ruby>手配<rt>てはい</rt></ruby>を<ruby>進<rt>すす</rt></ruby>めさせていただきますね。",
        "では、<ruby>一度<rt>いちど</rt></ruby>お<ruby>持ち帰<rt>もちかえ</rt></ruby>りいただき、<ruby>社内<rt>しゃない</rt></ruby>でご<ruby>検討<rt>けんとう</rt></ruby>いただけますでしょうか。",
        "あいにく、こちらも<ruby>決裁<rt>けっさい</rt></ruby><ruby>権<rt>けん</rt></ruby>を<ruby>委<rt>ゆだ</rt></ruby>ねられておりませんので。"
      ],
      "answer": 1,
      "explanation": {
        "ja": "「<ruby>私<rt>わたし</rt></ruby>の<ruby>一存<rt>いちぞん</rt></ruby>では<ruby>決<rt>き</rt></ruby>めかねる（<ruby>自分<rt>じぶん</rt></ruby>だけの<ruby>判断<rt>はんだん</rt></ruby>では<ruby>決定<rt>けってい</rt></ruby>できない）」と<ruby>相手<rt>あいて</rt></ruby>が<ruby>答<rt>こた</rt></ruby>えた<ruby>際<rt>さい</rt></ruby>、「では、<ruby>社内<rt>しゃない</rt></ruby>でお<ruby>持<rt>も</rt></ruby>ち<ruby>帰<rt>かえ</rt></ruby>りの<ruby>上<rt>うえ</rt></ruby>、ご<ruby>検討<rt>けんとう</rt></ruby>いただけますでしょうか（<ruby>選択肢<rt>せんたくし</rt></ruby>2）」と<ruby>社内<rt>しゃない</rt></ruby><ruby>協議<rt>きょうぎ</rt></ruby>を<ruby>促<rt>うなが</rt></ruby>すのが<ruby>自然<rt>しぜん</rt></ruby>な<ruby>商談<rt>しょうだん</rt></ruby>の<ruby>流<rt>なが</rt></ruby>れです。",
        "en": "When someone states they cannot decide on their sole discretion, asking them to take it back to consult internally (Choice 2) is standard.",
        "zh": "對方表示個人無法擅自作主（一存では決めかねる）時，請對方帶回內部討論的選項2最為得體。",
        "ko": "개인의 재량으로는 결정하기 어렵다는 말에 사내 검토를 부탁하는 2번이 비즈니스 상 올바릅니다."
      },
      "section": "問題4 即時応答",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】「この<ruby>件<rt>けん</rt></ruby>に<ruby>関<rt>かん</rt></ruby>しましては、<ruby>私<rt>わたし</rt></ruby>の<ruby>一存<rt>いちぞん</rt></ruby>では<ruby>決<rt>き</rt></ruby>めかねますので……」</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>：</span>「この<ruby>件<rt>けん</rt></ruby>に<ruby>関<rt>かん</rt></ruby>しましては、<ruby>私<rt>わたし</rt></ruby>の<ruby>一存<rt>いちぞん</rt></ruby>では<ruby>決<rt>き</rt></ruby>めかねますので……」</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">1<ruby>番<rt>ばん</rt></ruby>：</span><ruby>承知<rt>しょうち</rt></ruby>いたしました。では<ruby>私<rt>わたし</rt></ruby>の<ruby>一存<rt>いちぞん</rt></ruby>で<ruby>手配<rt>てはい</rt></ruby>を<ruby>進<rt>すす</rt></ruby>めさせていただきますね。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">2<ruby>番<rt>ばん</rt></ruby>：</span>では、<ruby>社内<rt>しゃない</rt></ruby>でお<ruby>持<rt>も</rt></ruby>ち<ruby>帰<rt>かえ</rt></ruby>りの<ruby>上<rt>うえ</rt></ruby>、ご<ruby>検討<rt>けんとう</rt></ruby>いただけますでしょうか。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">3<ruby>番<rt>ばん</rt></ruby>：</span>あいにく、こちらも<ruby>決裁<rt>けっさい</rt></ruby><ruby>権<rt>けん</rt></ruby>を<ruby>委<rt>ゆだ</rt></ruby>ねられておりませんので。</p></div>",
      "prompt_ruby": "「この<ruby>件<rt>けん</rt></ruby>に<ruby>関<rt>かん</rt></ruby>しましては、<ruby>私<rt>わたし</rt></ruby>の<ruby>一存<rt>いちぞん</rt></ruby>では<ruby>決<rt>き</rt></ruby>めかねますので……」",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q24.jpg",
      "image": "images/listening_n1/n1_q24.jpg",
      "choices_ruby": [
        "<ruby>承知<rt>しょうち</rt></ruby>いたしました。では<ruby>私<rt>わたし</rt></ruby>の<ruby>一存<rt>いちぞん</rt></ruby>で<ruby>手配<rt>てはい</rt></ruby>を<ruby>進<rt>すす</rt></ruby>めさせていただきますね。",
        "では、<ruby>一度<rt>いちど</rt></ruby>お<ruby>持ち帰<rt>もちかえ</rt></ruby>りいただき、<ruby>社内<rt>しゃない</rt></ruby>でご<ruby>検討<rt>けんとう</rt></ruby>いただけますでしょうか。",
        "あいにく、こちらも<ruby>決裁<rt>けっさい</rt></ruby><ruby>権<rt>けん</rt></ruby>を<ruby>委<rt>ゆだ</rt></ruby>ねられておりませんので。"
      ]
    },
    {
      "q_num": 25,
      "section_id": "sec4",
      "section_name": "問題4 即時応答",
      "situation": "「本日のシンポジウム、基調講演を引き受けてくださり痛み入ります。」",
      "speech_audio_text": "だいにじゅうごもん。\n\n「本日のシンポジウム、基調講演を引き受けてくださりいたみいります。」\n\nいちばん。とんでもございません。こちらこそお役に立てて光栄です。\n\nにばん。こちらこそ、大変恐縮しております。\n\nさんばん。お疲れの出ませんよう、どうぞご自愛ください。\n\n最も適切な返答を選んでください。",
      "prompt": "「本日のシンポジウム、基調講演を引き受けてくださり痛み入ります。」",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q25.mp3",
      "choices": [
        "とんでもございません。こちらこそお<ruby>役<rt>やく</rt></ruby>に<ruby>立<rt>た</rt></ruby>てて<ruby>光栄<rt>こうえい</rt></ruby>です。",
        "こちらこそ、<ruby>大変<rt>たいへん</rt></ruby><ruby>恐縮<rt>きょうしゅく</rt></ruby>しております。",
        "お<ruby>疲<rt>つか</rt></ruby>れの<ruby>出<rt>で</rt></ruby>ませんよう、どうぞご<ruby>自愛<rt>じあい</rt></ruby>ください。"
      ],
      "answer": 0,
      "explanation": {
        "ja": "「<ruby>引<rt>ひ</rt></ruby>き<ruby>受<rt>う</rt></ruby>けてくださり<ruby>痛<rt>いた</rt></ruby>み<ruby>入<rt>い</rt></ruby>ります（<ruby>深<rt>ふか</rt></ruby>く<ruby>感謝<rt>かんしゃ</rt></ruby>いたします）」と<ruby>丁重<rt>ていちょう</rt></ruby>に<ruby>御礼<rt>おれい</rt></ruby>を<ruby>言<rt>い</rt></ruby>われた<ruby>際<rt>さい</rt></ruby>、<ruby>謙遜<rt>けんそん</rt></ruby>して<ruby>返<rt>かえ</rt></ruby>す「とんでもございません。こちらこそお<ruby>役<rt>やく</rt></ruby>に<ruby>立<rt>た</rt></ruby>てて<ruby>光栄<rt>こうえい</rt></ruby>です（<ruby>選択肢<rt>せんたくし</rt></ruby>1）」が<ruby>最<rt>もっと</rt></ruby>も<ruby>美<rt>うつく</rt></ruby>しく<ruby>洗練<rt>せんれん</rt></ruby>された<ruby>日本語<rt>にほんご</rt></ruby>です。",
        "en": "Responding to deep gratitude (\"痛み入ります\") with humble courtesy (Choice 1) is the proper advanced Japanese etiquette.",
        "zh": "面對對方用極致敬語「痛み入ります」表達感謝受邀演講，謙遜回應「哪裡的話，能幫上忙我也深感榮幸（選項1）」最為優雅合適。",
        "ko": "깊은 감사 표현에 겸손하고 정중하게 답하는 1번이 정답입니다."
      },
      "section": "問題4 即時応答",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】「<ruby>本日<rt>ほんじつ</rt></ruby>のシンポジウム、<ruby>基調<rt>きちょう</rt></ruby><ruby>講演<rt>こうえん</rt></ruby>を<ruby>引<rt>ひ</rt></ruby>き<ruby>受<rt>う</rt></ruby>けてくださり<ruby>痛<rt>いた</rt></ruby>み<ruby>入<rt>い</rt></ruby>ります。」</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>：</span>「<ruby>本日<rt>ほんじつ</rt></ruby>のシンポジウム、<ruby>基調<rt>きちょう</rt></ruby><ruby>講演<rt>こうえん</rt></ruby>を<ruby>引<rt>ひ</rt></ruby>き<ruby>受<rt>う</rt></ruby>けてくださり<ruby>痛<rt>いた</rt></ruby>み<ruby>入<rt>い</rt></ruby>ります。」</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">1<ruby>番<rt>ばん</rt></ruby>：</span>とんでもございません。こちらこそお<ruby>役<rt>やく</rt></ruby>に<ruby>立<rt>た</rt></ruby>てて<ruby>光栄<rt>こうえい</rt></ruby>です。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">2<ruby>番<rt>ばん</rt></ruby>：</span>こちらこそ、<ruby>大変<rt>たいへん</rt></ruby><ruby>恐縮<rt>きょうしゅく</rt></ruby>しております。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">3<ruby>番<rt>ばん</rt></ruby>：</span>お<ruby>疲<rt>つか</rt></ruby>れの<ruby>出<rt>で</rt></ruby>ませんよう、どうぞお<ruby>体<rt>からだ</rt></ruby>をご<ruby>自愛<rt>じあい</rt></ruby>ください。</p></div>",
      "prompt_ruby": "「<ruby>本日<rt>ほんじつ</rt></ruby>のシンポジウム、<ruby>基調<rt>きちょう</rt></ruby><ruby>講演<rt>こうえん</rt></ruby>を<ruby>引<rt>ひ</rt></ruby>き<ruby>受<rt>う</rt></ruby>けてくださり<ruby>痛<rt>いた</rt></ruby>み<ruby>入<rt>い</rt></ruby>ります。」",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q25.jpg",
      "image": "images/listening_n1/n1_q25.jpg",
      "choices_ruby": [
        "とんでもございません。こちらこそお<ruby>役<rt>やく</rt></ruby>に<ruby>立<rt>た</rt></ruby>てて<ruby>光栄<rt>こうえい</rt></ruby>です。",
        "こちらこそ、<ruby>大変<rt>たいへん</rt></ruby><ruby>恐縮<rt>きょうしゅく</rt></ruby>しております。",
        "お<ruby>疲<rt>つか</rt></ruby>れの<ruby>出<rt>で</rt></ruby>ませんよう、どうぞご<ruby>自愛<rt>じあい</rt></ruby>ください。"
      ]
    },
    {
      "q_num": 26,
      "section_id": "sec4",
      "section_name": "問題4 即時応答",
      "situation": "「新システムの導入ですが、セキュリティ面での懸念を払拭できないことには、踏み切れませんね。」",
      "speech_audio_text": "だいにじゅうろくもん。\n\n「新システムの導入ですが、セキュリティ面での懸念をふっしょくできないことには、踏み切れませんね。」\n\nいちばん。ええ、懸念が残っているうちに早期リリースを急ぎましょう。\n\nにばん。おっしゃる通りです。だいさんしゃきかんによる監査を徹底しましょう。\n\nさんばん。そうですね、懸念がふっしょくされたので来週から稼働ですね。\n\n最も適切な返答を選んでください。",
      "prompt": "「新システムの導入ですが、セキュリティ面での懸念を払拭できないことには、踏み切れませんね。」",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q26.mp3",
      "choices": [
        "ええ、<ruby>懸念<rt>けねん</rt></ruby>が<ruby>残<rt>のこ</rt></ruby>っているうちに<ruby>早期<rt>そうき</rt></ruby>リリースを<ruby>急<rt>いそ</rt></ruby>ぎましょう。",
        "おっしゃる<ruby>通<rt>とお</rt></ruby>りです。<ruby>第三者機関<rt>だいさんしゃきかん</rt></ruby>による<ruby>監査<rt>かんさ</rt></ruby>を<ruby>徹底<rt>てってい</rt></ruby>しましょう。",
        "そうですね、<ruby>懸念<rt>けねん</rt></ruby>が<ruby>払拭<rt>ふっしょく</rt></ruby>されたので<ruby>来週<rt>らいしゅう</rt></ruby>から<ruby>稼働<rt>かどう</rt></ruby>ですね。"
      ],
      "answer": 1,
      "explanation": {
        "ja": "「〜ないことには、<ruby>踏<rt>ふ</rt></ruby>み<ruby>切<rt>き</rt></ruby>れない（<ruby>懸念<rt>けねん</rt></ruby>が<ruby>解消<rt>かいしょう</rt></ruby>されない<ruby>限<rt>かぎ</rt></ruby>り、<ruby>導入<rt>どうにゅう</rt></ruby>に<ruby>踏<rt>ふ</rt></ruby>み<ruby>切<rt>き</rt></ruby>ることはできない）」という<ruby>慎重<rt>しんちょう</rt></ruby><ruby>論<rt>ろん</rt></ruby>に<ruby>対<rt>たい</rt></ruby>し、「おっしゃる<ruby>通<rt>とお</rt></ruby>りです。<ruby>第三者機関<rt>だいさんしゃきかん</rt></ruby>による<ruby>監査<rt>かんさ</rt></ruby>を<ruby>徹底<rt>てってい</rt></ruby>しましょう（<ruby>選択肢<rt>せんたくし</rt></ruby>2）」と<ruby>対策<rt>たいさく</rt></ruby>を<ruby>述<rt>の</rt></ruby>べて<ruby>同調<rt>どうちょう</rt></ruby>するのが<ruby>論理<rt>ろんり</rt></ruby><ruby>的<rt>てき</rt></ruby>です。",
        "en": "Agreeing with the caution (\"cannot proceed unless concerns are dispelled\") by proposing thorough security audits (Choice 2).",
        "zh": "針對「不消除安全顧慮就無法貿然推行」的審慎意見，選項2「正如您所說，我們應當貫徹第三方機構的審計」最為邏輯一致。",
        "ko": "보안 우려를 불식하지 않고는 단행할 수 없다는 의견에 감사 철저를 제안하며 동조하는 2번이 정답입니다."
      },
      "section": "問題4 即時応答",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】「<ruby>新<rt>しん</rt></ruby>システムの<ruby>導入<rt>どうにゅう</rt></ruby>ですが、セキュリティ<ruby>面<rt>めん</rt></ruby>での<ruby>懸念<rt>けねん</rt></ruby>を<ruby>払拭<rt>ふっしょく</rt></ruby>できないことには、<ruby>踏<rt>ふ</rt></ruby>み<ruby>切<rt>き</rt></ruby>れませんね。」</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>：</span>「<ruby>新<rt>しん</rt></ruby>システムの<ruby>導入<rt>どうにゅう</rt></ruby>ですが、セキュリティ<ruby>面<rt>めん</rt></ruby>での<ruby>懸念<rt>けねん</rt></ruby>を<ruby>払拭<rt>ふっしょく</rt></ruby>できないことには、<ruby>踏<rt>ふ</rt></ruby>み<ruby>切<rt>き</rt></ruby>れませんね。」</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">1<ruby>番<rt>ばん</rt></ruby>：</span>ええ、<ruby>懸念<rt>けねん</rt></ruby>が<ruby>残<rt>のこ</rt></ruby>っているうちに<ruby>早期<rt>そうき</rt></ruby>リリースを<ruby>急<rt>いそ</rt></ruby>ぎましょう。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">2<ruby>番<rt>ばん</rt></ruby>：</span>おっしゃる<ruby>通<rt>とお</rt></ruby>りです。<ruby>第三者機関<rt>だいさんしゃきかん</rt></ruby>による<ruby>監査<rt>かんさ</rt></ruby>を<ruby>徹底<rt>てってい</rt></ruby>しましょう。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">3<ruby>番<rt>ばん</rt></ruby>：</span>そうですね、<ruby>懸念<rt>けねん</rt></ruby>が<ruby>払拭<rt>ふっしょく</rt></ruby>されたので<ruby>来週<rt>らいしゅう</rt></ruby>から<ruby>稼働<rt>かどう</rt></ruby>ですね。</p></div>",
      "prompt_ruby": "「<ruby>新<rt>しん</rt></ruby>システムの<ruby>導入<rt>どうにゅう</rt></ruby>ですが、セキュリティ<ruby>面<rt>めん</rt></ruby>での<ruby>懸念<rt>けねん</rt></ruby>を<ruby>払拭<rt>ふっしょく</rt></ruby>できないことには、<ruby>踏<rt>ふ</rt></ruby>み<ruby>切<rt>き</rt></ruby>れませんね。」",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q26.jpg",
      "image": "images/listening_n1/n1_q26.jpg",
      "choices_ruby": [
        "ええ、<ruby>懸念<rt>けねん</rt></ruby>が<ruby>残<rt>のこ</rt></ruby>っているうちに<ruby>早期<rt>そうき</rt></ruby>リリースを<ruby>急<rt>いそ</rt></ruby>ぎましょう。",
        "おっしゃる<ruby>通<rt>とお</rt></ruby>りです。<ruby>第三者機関<rt>だいさんしゃきかん</rt></ruby>による<ruby>監査<rt>かんさ</rt></ruby>を<ruby>徹底<rt>てってい</rt></ruby>しましょう。",
        "そうですね、<ruby>懸念<rt>けねん</rt></ruby>が<ruby>払拭<rt>ふっしょく</rt></ruby>されたので<ruby>来週<rt>らいしゅう</rt></ruby>から<ruby>稼働<rt>かどう</rt></ruby>ですね。"
      ]
    },
    {
      "q_num": 27,
      "section_id": "sec4",
      "section_name": "問題4 即時応答",
      "situation": "「あの新進気鋭のデザイナー、型破りな発想には目を見張るものがあるね。」",
      "speech_audio_text": "だいにじゅうななもん。\n\n「あのしんしんきえいのデザイナー、型破りなはっそうには、めをみはるものがあるね。」\n\nいちばん。確かに、もう少し周りの意見にも目を配ってほしいですね。\n\nにばん。そうですね、前例をとうしゅうした無難なデザインばかりですね。\n\nさんばん。本当に、既存の概念にとらわれない独創性に圧倒されますね。\n\n最も適切な返答を選んでください。",
      "prompt": "「あの新進気鋭のデザイナー、型破りな発想には目を見張るものがあるね。」",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q27.mp3",
      "choices": [
        "<ruby>確<rt>たし</rt></ruby>かに、もう<ruby>少<rt>すこ</rt></ruby>し<ruby>周<rt>まわ</rt></ruby>りの<ruby>意見<rt>いけん</rt></ruby>にも<ruby>目<rt>め</rt></ruby>を<ruby>配<rt>くば</rt></ruby>ってほしいですね。",
        "そうですね、<ruby>前例<rt>ぜんれい</rt></ruby>を<ruby>踏襲<rt>とうしゅう</rt></ruby>した<ruby>無難<rt>ぶなん</rt></ruby>なデザインばかりですね。",
        "<ruby>本当<rt>ほんとう</rt></ruby>に、<ruby>既存<rt>きそん</rt></ruby>の<ruby>概念<rt>がいねん</rt></ruby>にとらわれない<ruby>独創<rt>どくそう</rt></ruby><ruby>性<rt>せい</rt></ruby>に<ruby>圧倒<rt>あっとう</rt></ruby>されますね。"
      ],
      "answer": 2,
      "explanation": {
        "ja": "「<ruby>型破<rt>かたやぶ</rt></ruby>りな<ruby>発想<rt>はっそう</rt></ruby>には<ruby>目<rt>め</rt></ruby>を<ruby>見張<rt>みは</rt></ruby>るものがある（<ruby>常識<rt>じょうしき</rt></ruby>にとらわれない<ruby>発想<rt>はっそう</rt></ruby>が<ruby>実<rt>じつ</rt></ruby>に<ruby>素晴<rt>すば</rt></ruby>らしく<ruby>驚<rt>おどろ</rt></ruby>かされる）」という<ruby>評価<rt>ひょうか</rt></ruby>に<ruby>対<rt>たい</rt></ruby>し、「<ruby>本当<rt>ほんとう</rt></ruby>に、<ruby>既存<rt>きそん</rt></ruby>の<ruby>概念<rt>がいねん</rt></ruby>にとらわれない<ruby>独創<rt>どくそう</rt></ruby><ruby>性<rt>せい</rt></ruby>に<ruby>圧倒<rt>あっとう</rt></ruby>されますね（<ruby>選択肢<rt>せんたくし</rt></ruby>3）」と<ruby>同調<rt>どうちょう</rt></ruby>するのが<ruby>正解<rt>せいかい</rt></ruby>です。<ruby>選択肢<rt>せんたくし</rt></ruby>3は<ruby>意味<rt>いみ</rt></ruby>が<ruby>正反対<rt>せいはんたい</rt></ruby>です。",
        "en": "\"目を見張る\" conveys admiration for astonishing originality. Choice 3 naturally concurs with the praise.",
        "zh": "「型破りな発想」「目を見張る」都是對非凡創意的極高讚譽。選項3「真的，那種不受既有觀念拘束的獨創性令人折服」為正確答案。",
        "ko": "틀에 얽매이지 않는 발상과 눈부신 재능에 감탄하는 말에 깊이 공감하는 3번이 정답입니다."
      },
      "section": "問題4 即時応答",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】「あの<ruby>新進気鋭<rt>しんしんきえい</rt></ruby>のデザイナー、<ruby>型破<rt>かたやぶ</rt></ruby>りな<ruby>発想<rt>はっそう</rt></ruby>には<ruby>目<rt>め</rt></ruby>を<ruby>見張<rt>みは</rt></ruby>るものがあるね。」</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>：</span>「あの<ruby>新進気鋭<rt>しんしんきえい</rt></ruby>のデザイナー、<ruby>型破<rt>かたやぶ</rt></ruby>りな<ruby>発想<rt>はっそう</rt></ruby>には<ruby>目<rt>め</rt></ruby>を<ruby>見張<rt>みは</rt></ruby>るものがあるね。」</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">1<ruby>番<rt>ばん</rt></ruby>：</span><ruby>確<rt>たし</rt></ruby>かに、もう<ruby>少<rt>すこ</rt></ruby>し<ruby>周<rt>まわ</rt></ruby>りの<ruby>意見<rt>いけん</rt></ruby>にも<ruby>目<rt>め</rt></ruby>を<ruby>配<rt>くば</rt></ruby>ってほしいですね。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">2<ruby>番<rt>ばん</rt></ruby>：</span>そうですね、<ruby>前例<rt>ぜんれい</rt></ruby>を<ruby>踏襲<rt>とうしゅう</rt></ruby>した<ruby>無難<rt>ぶなん</rt></ruby>なデザインばかりですね。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">3<ruby>番<rt>ばん</rt></ruby>：</span><ruby>本当<rt>ほんとう</rt></ruby>に、<ruby>既存<rt>きそん</rt></ruby>の<ruby>概念<rt>がいねん</rt></ruby>にとらわれない<ruby>独創<rt>どくそう</rt></ruby><ruby>性<rt>せい</rt></ruby>に<ruby>圧倒<rt>あっとう</rt></ruby>されますね。</p></div>",
      "prompt_ruby": "「あの<ruby>新進気鋭<rt>しんしんきえい</rt></ruby>のデザイナー、<ruby>型破<rt>かたやぶ</rt></ruby>りな<ruby>発想<rt>はっそう</rt></ruby>には<ruby>目<rt>め</rt></ruby>を<ruby>見張<rt>みは</rt></ruby>るものがあるね。」",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q27.jpg",
      "image": "images/listening_n1/n1_q27.jpg",
      "choices_ruby": [
        "<ruby>確<rt>たし</rt></ruby>かに、もう<ruby>少<rt>すこ</rt></ruby>し<ruby>周<rt>まわ</rt></ruby>りの<ruby>意見<rt>いけん</rt></ruby>にも<ruby>目<rt>め</rt></ruby>を<ruby>配<rt>くば</rt></ruby>ってほしいですね。",
        "そうですね、<ruby>前例<rt>ぜんれい</rt></ruby>を<ruby>踏襲<rt>とうしゅう</rt></ruby>した<ruby>無難<rt>ぶなん</rt></ruby>なデザインばかりですね。",
        "<ruby>本当<rt>ほんとう</rt></ruby>に、<ruby>既存<rt>きそん</rt></ruby>の<ruby>概念<rt>がいねん</rt></ruby>にとらわれない<ruby>独創<rt>どくそう</rt></ruby><ruby>性<rt>せい</rt></ruby>に<ruby>圧倒<rt>あっとう</rt></ruby>されますね。"
      ]
    },
    {
      "q_num": 28,
      "section_id": "sec4",
      "section_name": "問題4 即時応答",
      "situation": "「今回の不手際、平身低頭してお詫び申し上げたところで、許される筋合いのものではございません。」",
      "speech_audio_text": "だいにじゅうはちもん。\n\n「今回の不手際、へいしんていとうしておわび申し上げるほかございません。」\n\nいちばん。ええ、言葉だけでなく、早急に具体的な損害補償案を提示しなければなりませんね。\n\nにばん。謝罪さえすれば、先方もすぐに水に流してくれますよ。\n\nさんばん。筋合いがないなら、謝る必要はありませんね。\n\n最も適切な返答を選んでください。",
      "prompt": "「今回の不手際、平身低頭してお詫び申し上げるほかございません。」",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q28.mp3",
      "choices": [
        "ええ、<ruby>言葉<rt>ことば</rt></ruby>だけでなく、<ruby>早急<rt>さっきゅう</rt></ruby>に<ruby>具体<rt>ぐたい</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>損害<rt>そんがい</rt></ruby><ruby>補償<rt>ほしょう</rt></ruby><ruby>案<rt>あん</rt></ruby>を<ruby>提示<rt>ていじ</rt></ruby>しなければなりませんね。",
        "<ruby>謝罪<rt>しゃざい</rt></ruby>さえすれば、<ruby>先方<rt>せんぽう</rt></ruby>もすぐに<ruby>水<rt>みず</rt></ruby>に<ruby>流<rt>なが</rt></ruby>してくれますよ。",
        "<ruby>筋合<rt>すじあ</rt></ruby>いがないなら、<ruby>謝<rt>あやま</rt></ruby>る<ruby>必要<rt>ひつよう</rt></ruby>はありませんね。"
      ],
      "answer": 0,
      "explanation": {
        "ja": "「<ruby>平身低頭<rt>へいしんていとう</rt></ruby>してお<ruby>詫<rt>わ</rt></ruby>び<ruby>申<rt>もう</rt></ruby>し<ruby>上<rt>あ</rt></ruby>げるほかございません（<ruby>深<rt>ふか</rt></ruby>く<ruby>平伏<rt>ひれふ</rt></ruby>して<ruby>謝罪<rt>しゃざい</rt></ruby>するしかない）」という<ruby>深刻<rt>しんこく</rt></ruby>な<ruby>不手際<rt>ふてぎわ</rt></ruby>に<ruby>対<rt>たい</rt></ruby>し、<ruby>口先<rt>くちさき</rt></ruby>だけでなく<ruby>実質<rt>じっしつ</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>対応<rt>たいおう</rt></ruby><ruby>策<rt>さく</rt></ruby>を<ruby>提示<rt>ていじ</rt></ruby>する「ええ、<ruby>言葉<rt>ことば</rt></ruby>だけでなく、<ruby>早急<rt>そうきゅう</rt></ruby>に<ruby>具体<rt>ぐたい</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>損害<rt>そんがい</rt></ruby><ruby>補償<rt>ほしょう</rt></ruby><ruby>案<rt>あん</rt></ruby>を<ruby>提示<rt>ていじ</rt></ruby>しなければなりませんね（<ruby>選択肢<rt>せんたくし</rt></ruby>1）」が<ruby>企業<rt>きぎょう</rt></ruby><ruby>危機<rt>きき</rt></ruby><ruby>管理<rt>かんり</rt></ruby>として<ruby>最<rt>もっと</rt></ruby>も<ruby>適切<rt>てきせつ</rt></ruby>です。",
        "en": "When facing severe mishandling, following up sincere apologies with concrete restitution proposals (Choice 1) is proper crisis response.",
        "zh": "面對重大過失必須極致賠罪的情況，選項1「是啊，光口頭道歉不夠，必須盡快提出具體的損害賠償方案」是符合商務危機處理的正確回答。",
        "ko": "심각한 과실에 대해 말뿐만 아니라 구체적인 보상안을 제시해야 한다는 1번이 적절합니다."
      },
      "section": "問題4 即時応答",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】「<ruby>今回<rt>こんかい</rt></ruby>の<ruby>不手際<rt>ふてぎわ</rt></ruby>、<ruby>平身低頭<rt>へいしんていとう</rt></ruby>してお<ruby>詫<rt>わ</rt></ruby>び<ruby>申<rt>もう</rt></ruby>し<ruby>上<rt>あ</rt></ruby>げたところで、<ruby>許<rt>ゆる</rt></ruby>される<ruby>筋合<rt>すじあ</rt></ruby>いのものではございません。」</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>：</span>「<ruby>今回<rt>こんかい</rt></ruby>の<ruby>不手際<rt>ふてぎわ</rt></ruby>、<ruby>平身低頭<rt>へいしんていとう</rt></ruby>してお<ruby>詫<rt>わ</rt></ruby>び<ruby>申<rt>もう</rt></ruby>し<ruby>上<rt>あ</rt></ruby>げるほかございません。」</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">1<ruby>番<rt>ばん</rt></ruby>：</span>ええ、<ruby>言葉<rt>ことば</rt></ruby>だけでなく、<ruby>早急<rt>そうきゅう</rt></ruby>に<ruby>具体<rt>ぐたい</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>損害<rt>そんがい</rt></ruby><ruby>補償<rt>ほしょう</rt></ruby><ruby>案<rt>あん</rt></ruby>を<ruby>提示<rt>ていじ</rt></ruby>しなければなりませんね。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">2<ruby>番<rt>ばん</rt></ruby>：</span><ruby>謝罪<rt>しゃざい</rt></ruby>さえすれば、<ruby>先方<rt>せんぽう</rt></ruby>もすぐに<ruby>水<rt>みず</rt></ruby>に<ruby>流<rt>なが</rt></ruby>してくれますよ。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">3<ruby>番<rt>ばん</rt></ruby>：</span><ruby>筋合<rt>すじあ</rt></ruby>いがないなら、<ruby>謝<rt>あやま</rt></ruby>る<ruby>必要<rt>ひつよう</rt></ruby>はありませんね。</p></div>",
      "prompt_ruby": "「<ruby>今回<rt>こんかい</rt></ruby>の<ruby>不手際<rt>ふてぎわ</rt></ruby>、<ruby>平身低頭<rt>へいしんていとう</rt></ruby>してお<ruby>詫<rt>わ</rt></ruby>び<ruby>申<rt>もう</rt></ruby>し<ruby>上<rt>あ</rt></ruby>げるほかございません。」",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q28.jpg",
      "image": "images/listening_n1/n1_q28.jpg",
      "choices_ruby": [
        "ええ、<ruby>言葉<rt>ことば</rt></ruby>だけでなく、<ruby>早急<rt>さっきゅう</rt></ruby>に<ruby>具体<rt>ぐたい</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>損害<rt>そんがい</rt></ruby><ruby>補償<rt>ほしょう</rt></ruby><ruby>案<rt>あん</rt></ruby>を<ruby>提示<rt>ていじ</rt></ruby>しなければなりませんね。",
        "<ruby>謝罪<rt>しゃざい</rt></ruby>さえすれば、<ruby>先方<rt>せんぽう</rt></ruby>もすぐに<ruby>水<rt>みず</rt></ruby>に<ruby>流<rt>なが</rt></ruby>してくれますよ。",
        "<ruby>筋合<rt>すじあ</rt></ruby>いがないなら、<ruby>謝<rt>あやま</rt></ruby>る<ruby>必要<rt>ひつよう</rt></ruby>はありませんね。"
      ]
    },
    {
      "q_num": 29,
      "section_id": "sec4",
      "section_name": "問題4 即時応答",
      "situation": "「先輩、先ほど提出した報告書、手直しすべき箇所がございましたら何なりとご指摘ください。」",
      "speech_audio_text": "だいにじゅうきゅうもん。\n\n「先輩、先ほど提出した企画書の草案、手直しすべき点などございましたでしょうか。」\n\nいちばん。全体的によく書けているよ。すうかしょコメントを入れたから確認してみて。\n\nにばん。いえ、手直しする余地のない完璧な出来栄えだったよ。\n\nさんばん。提出期限はとっくに過ぎているから見ないよ。\n\n最も適切な返答を選んでください。",
      "prompt": "「先輩、先ほど提出した企画書の草案、手直しすべき点などございましたでしょうか。」",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q29.mp3",
      "choices": [
        "<ruby>全体<rt>ぜんたい</rt></ruby><ruby>的<rt>てき</rt></ruby>によく<ruby>書<rt>か</rt></ruby>けているよ。<ruby>数<rt>すう</rt></ruby><ruby>箇所<rt>かしょ</rt></ruby>コメントを<ruby>入<rt>い</rt></ruby>れたから<ruby>確認<rt>かくにん</rt></ruby>してみて。",
        "いえ、<ruby>手直<rt>てなお</rt></ruby>しする<ruby>余地<rt>よち</rt></ruby>のない<ruby>完璧<rt>かんぺき</rt></ruby>な<ruby>出来栄<rt>できば</rt></ruby>えだったよ。",
        "<ruby>提出<rt>ていしゅつ</rt></ruby><ruby>期限<rt>きげん</rt></ruby>はとっくに<ruby>過<rt>す</rt></ruby>ぎているから<ruby>見<rt>み</rt></ruby>ないよ。"
      ],
      "answer": 0,
      "explanation": {
        "ja": "<ruby>後輩<rt>こうはい</rt></ruby>からの「<ruby>企画<rt>きかく</rt></ruby><ruby>書<rt>しょ</rt></ruby>の<ruby>手直<rt>てなお</rt></ruby>しすべき<ruby>点<rt>てん</rt></ruby>」の<ruby>確認<rt>かくにん</rt></ruby>に<ruby>対<rt>たい</rt></ruby>し、<ruby>建設<rt>けんせつ</rt></ruby><ruby>的<rt>てき</rt></ruby>にフィードバックを<ruby>返<rt>かえ</rt></ruby>す「<ruby>全体<rt>ぜんたい</rt></ruby><ruby>的<rt>てき</rt></ruby>によく<ruby>書<rt>か</rt></ruby>けているよ。<ruby>数箇所<rt>すうかしょ</rt></ruby>コメントを<ruby>入<rt>い</rt></ruby>れたから<ruby>確認<rt>かくにん</rt></ruby>してみて（<ruby>選択肢<rt>せんたくし</rt></ruby>1）」が<ruby>職場<rt>しょくば</rt></ruby>の<ruby>先輩<rt>せんぱい</rt></ruby>・<ruby>指導<rt>しどう</rt></ruby><ruby>者<rt>しゃ</rt></ruby>として<ruby>最<rt>もっと</rt></ruby>も<ruby>自然<rt>しぜん</rt></ruby>です。",
        "en": "The senior colleague provides constructive feedback on the junior staff draft in Choice 1.",
        "zh": "前輩對後輩草案給予肯定並附上具體修改建議的選項1「整體寫得很好，我留了幾處註解，你確認一下」最為自然。",
        "ko": "기획서 초안 검토를 요청하는 후배에게 건설적인 피드백을 주는 1번이 자연스럽습니다."
      },
      "section": "問題4 即時応答",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】「<ruby>先輩<rt>せんぱい</rt></ruby>、<ruby>先<rt>さき</rt></ruby>ほど<ruby>提出<rt>ていしゅつ</rt></ruby>した<ruby>報告<rt>ほうこく</rt></ruby><ruby>書<rt>しょ</rt></ruby>、<ruby>手直<rt>てなお</rt></ruby>しすべき<ruby>箇所<rt>かしょ</rt></ruby>がございましたら<ruby>何<rt>なん</rt></ruby>なりとご<ruby>指摘<rt>してき</rt></ruby>ください。」</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>：</span>「<ruby>先輩<rt>せんぱい</rt></ruby>、<ruby>先<rt>さき</rt></ruby>ほど<ruby>提出<rt>ていしゅつ</rt></ruby>した<ruby>企画<rt>きかく</rt></ruby><ruby>書<rt>しょ</rt></ruby>の<ruby>草案<rt>そうあん</rt></ruby>、<ruby>手直<rt>てなお</rt></ruby>しすべき<ruby>点<rt>てん</rt></ruby>などございましたでしょうか。」</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">1<ruby>番<rt>ばん</rt></ruby>：</span><ruby>全体<rt>ぜんたい</rt></ruby><ruby>的<rt>てき</rt></ruby>によく<ruby>書<rt>か</rt></ruby>けているよ。<ruby>数箇所<rt>すうかしょ</rt></ruby>コメントを<ruby>入<rt>い</rt></ruby>れたから<ruby>確認<rt>かくにん</rt></ruby>してみて。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">2<ruby>番<rt>ばん</rt></ruby>：</span>いえ、<ruby>手直<rt>てなお</rt></ruby>しする<ruby>余地<rt>よち</rt></ruby>のない<ruby>完璧<rt>かんぺき</rt></ruby>な<ruby>出来栄<rt>できば</rt></ruby>えだったよ。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">3<ruby>番<rt>ばん</rt></ruby>：</span><ruby>提出<rt>ていしゅつ</rt></ruby><ruby>期限<rt>きげん</rt></ruby>はとっくに<ruby>過<rt>す</rt></ruby>ぎているから<ruby>見<rt>み</rt></ruby>ないよ。</p></div>",
      "prompt_ruby": "「<ruby>先輩<rt>せんぱい</rt></ruby>、<ruby>先<rt>さき</rt></ruby>ほど<ruby>提出<rt>ていしゅつ</rt></ruby>した<ruby>企画<rt>きかく</rt></ruby><ruby>書<rt>しょ</rt></ruby>の<ruby>草案<rt>そうあん</rt></ruby>、<ruby>手直<rt>てなお</rt></ruby>しすべき<ruby>点<rt>てん</rt></ruby>などございましたでしょうか。」",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q29.jpg",
      "image": "images/listening_n1/n1_q29.jpg",
      "choices_ruby": [
        "<ruby>全体<rt>ぜんたい</rt></ruby><ruby>的<rt>てき</rt></ruby>によく<ruby>書<rt>か</rt></ruby>けているよ。<ruby>数<rt>すう</rt></ruby><ruby>箇所<rt>かしょ</rt></ruby>コメントを<ruby>入<rt>い</rt></ruby>れたから<ruby>確認<rt>かくにん</rt></ruby>してみて。",
        "いえ、<ruby>手直<rt>てなお</rt></ruby>しする<ruby>余地<rt>よち</rt></ruby>のない<ruby>完璧<rt>かんぺき</rt></ruby>な<ruby>出来栄<rt>できば</rt></ruby>えだったよ。",
        "<ruby>提出<rt>ていしゅつ</rt></ruby><ruby>期限<rt>きげん</rt></ruby>はとっくに<ruby>過<rt>す</rt></ruby>ぎているから<ruby>見<rt>み</rt></ruby>ないよ。"
      ]
    },
    {
      "q_num": 30,
      "section_id": "sec4",
      "section_name": "問題4 即時応答",
      "situation": "「この難題を解決するにあたっては、各部署の利害関係を調整しうる調整役の存在が不可欠ですね。」",
      "speech_audio_text": "だいさんじゅうもん。\n\n「この難題を解決するにあたっては、各部署の利害関係が複雑に絡み合って収拾がつきませんね。」\n\nいちばん。ええ、各部署の意見が一致していて安心ですね。\n\nにばん。同感です。社内で信頼の厚い中立的なベテランをアサインしましょう。\n\nさんばん。では、これ以上意見をすり合わせる必要はなさそうですね。\n\n最も適切な返答を選んでください。",
      "prompt": "「この難題を解決するにあたっては、各部署の利害関係が複雑に絡み合って収拾がつきませんね。」",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q30.mp3",
      "choices": [
        "ええ、<ruby>各部<rt>かくぶ</rt></ruby><ruby>署<rt>しょ</rt></ruby>の<ruby>意見<rt>いけん</rt></ruby>が<ruby>一致<rt>いっち</rt></ruby>していて<ruby>安心<rt>あんしん</rt></ruby>ですね。",
        "<ruby>同感<rt>どうかん</rt></ruby>です。<ruby>社内<rt>しゃない</rt></ruby>で<ruby>信頼<rt>しんらい</rt></ruby>の<ruby>厚<rt>あつ</rt></ruby>い<ruby>中立<rt>ちゅうりつ</rt></ruby><ruby>的<rt>てき</rt></ruby>なベテランをアサインしましょう。",
        "では、これ<ruby>以上<rt>いじょう</rt></ruby><ruby>意見<rt>いけん</rt></ruby>をすり<ruby>合<rt>あ</rt></ruby>わせる<ruby>必要<rt>ひつよう</rt></ruby>はなさそうですね。"
      ],
      "answer": 1,
      "explanation": {
        "ja": "「<ruby>各部<rt>かくぶ</rt></ruby><ruby>署<rt>しょ</rt></ruby>の<ruby>利害<rt>りがい</rt></ruby><ruby>対立<rt>たいりつ</rt></ruby>で<ruby>収拾<rt>しゅうしゅう</rt></ruby>がつかない」という<ruby>膠着<rt>こうちゃく</rt></ruby><ruby>状態<rt>じょうたい</rt></ruby>に<ruby>対<rt>たい</rt></ruby>し、<ruby>解決<rt>かいけつ</rt></ruby><ruby>策<rt>さく</rt></ruby>として<ruby>中立<rt>ちゅうりつ</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>調整<rt>ちょうせい</rt></ruby><ruby>役<rt>やく</rt></ruby>の<ruby>配置<rt>はいち</rt></ruby>を<ruby>提案<rt>ていあん</rt></ruby>する「<ruby>同感<rt>どうかん</rt></ruby>です。<ruby>社内<rt>しゃない</rt></ruby>で<ruby>信頼<rt>しんらい</rt></ruby>の<ruby>厚<rt>あつ</rt></ruby>い<ruby>中立<rt>ちゅうりつ</rt></ruby><ruby>的<rt>てき</rt></ruby>なベテランをアサインしましょう（<ruby>選択肢<rt>せんたくし</rt></ruby>2）」がビジネス<ruby>上<rt>じょう</rt></ruby><ruby>最<rt>もっと</rt></ruby>も<ruby>適切<rt>てきせつ</rt></ruby>な<ruby>打開<rt>だかい</rt></ruby><ruby>策<rt>さく</rt></ruby>です。",
        "en": "Resolving deadlocked departmental conflicts by appointing a respected, neutral veteran coordinator (Choice 2).",
        "zh": "面對各部門利益糾葛難以收拾的僵局，提出指派有威望的中立資深人員介入協調的選項2最為妥當。",
        "ko": "부서 간 이해관계 대립으로 수습이 안 되는 상황에서 중립적인 베테랑을 배치하자는 2번이 정답입니다."
      },
      "section": "問題4 即時応答",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】「この<ruby>難題<rt>なんだい</rt></ruby>を<ruby>解決<rt>かいけつ</rt></ruby>するにあたっては、<ruby>各部<rt>かくぶ</rt></ruby><ruby>署<rt>しょ</rt></ruby>の<ruby>利害<rt>りがい</rt></ruby><ruby>関係<rt>かんけい</rt></ruby>を<ruby>調整<rt>ちょうせい</rt></ruby>しうる<ruby>調整<rt>ちょうせい</rt></ruby><ruby>役<rt>やく</rt></ruby>の<ruby>存在<rt>そんざい</rt></ruby>が<ruby>不可欠<rt>ふかけつ</rt></ruby>ですね。」</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>：</span>「この<ruby>難題<rt>なんだい</rt></ruby>を<ruby>解決<rt>かいけつ</rt></ruby>するにあたっては、<ruby>各部<rt>かくぶ</rt></ruby><ruby>署<rt>しょ</rt></ruby>の<ruby>利害<rt>りがい</rt></ruby><ruby>関係<rt>かんけい</rt></ruby>が<ruby>複雑<rt>ふくざつ</rt></ruby>に<ruby>絡<rt>から</rt></ruby>み<ruby>合<rt>あ</rt></ruby>って<ruby>収拾<rt>しゅうしゅう</rt></ruby>がつきませんね。」</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">1<ruby>番<rt>ばん</rt></ruby>：</span>ええ、<ruby>各部<rt>かくぶ</rt></ruby><ruby>署<rt>しょ</rt></ruby>の<ruby>意見<rt>いけん</rt></ruby>が<ruby>一致<rt>いっち</rt></ruby>していて<ruby>安心<rt>あんしん</rt></ruby>ですね。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">2<ruby>番<rt>ばん</rt></ruby>：</span><ruby>同感<rt>どうかん</rt></ruby>です。<ruby>社内<rt>しゃない</rt></ruby>で<ruby>信頼<rt>しんらい</rt></ruby>の<ruby>厚<rt>あつ</rt></ruby>い<ruby>中立<rt>ちゅうりつ</rt></ruby><ruby>的<rt>てき</rt></ruby>なベテランをアサインしましょう。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">3<ruby>番<rt>ばん</rt></ruby>：</span>では、これ<ruby>以上<rt>いじょう</rt></ruby><ruby>意見<rt>いけん</rt></ruby>をすり<ruby>合<rt>あ</rt></ruby>わせる<ruby>必要<rt>ひつよう</rt></ruby>はなさそうですね。</p></div>",
      "prompt_ruby": "「この<ruby>難題<rt>なんだい</rt></ruby>を<ruby>解決<rt>かいけつ</rt></ruby>するにあたっては、<ruby>各部<rt>かくぶ</rt></ruby><ruby>署<rt>しょ</rt></ruby>の<ruby>利害<rt>りがい</rt></ruby><ruby>関係<rt>かんけい</rt></ruby>が<ruby>複雑<rt>ふくざつ</rt></ruby>に<ruby>絡<rt>から</rt></ruby>み<ruby>合<rt>あ</rt></ruby>って<ruby>収拾<rt>しゅうしゅう</rt></ruby>がつきませんね。」",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q30.jpg",
      "image": "images/listening_n1/n1_q30.jpg",
      "choices_ruby": [
        "ええ、<ruby>各部<rt>かくぶ</rt></ruby><ruby>署<rt>しょ</rt></ruby>の<ruby>意見<rt>いけん</rt></ruby>が<ruby>一致<rt>いっち</rt></ruby>していて<ruby>安心<rt>あんしん</rt></ruby>ですね。",
        "<ruby>同感<rt>どうかん</rt></ruby>です。<ruby>社内<rt>しゃない</rt></ruby>で<ruby>信頼<rt>しんらい</rt></ruby>の<ruby>厚<rt>あつ</rt></ruby>い<ruby>中立<rt>ちゅうりつ</rt></ruby><ruby>的<rt>てき</rt></ruby>なベテランをアサインしましょう。",
        "では、これ<ruby>以上<rt>いじょう</rt></ruby><ruby>意見<rt>いけん</rt></ruby>をすり<ruby>合<rt>あ</rt></ruby>わせる<ruby>必要<rt>ひつよう</rt></ruby>はなさそうですね。"
      ]
    },
    {
      "q_num": 31,
      "section_id": "sec4",
      "section_name": "問題4 即時応答",
      "situation": "「競合他社が新サービスを打ち出してきた今、我が社としても座視しているわけにはいきませんね。」",
      "speech_audio_text": "だいさんじゅういちもん。\n\n「競合他社が新サービスを打ち出してきた今、我が社としてもざししているわけにはいきませんね。」\n\nいちばん。そうですね、しばらく静観して推移を見守りましょう。\n\nにばん。ええ、他社の新サービスへの切り替えを進めましょう。\n\nさんばん。ええ、こちらも対抗策を早急に取りまとめ、迅速に反撃へ転じましょう。\n\n最も適切な返答を選んでください。",
      "prompt": "「競合他社が新サービスを打ち出してきた今、我が社としても座視しているわけにはいきませんね。」",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q31.mp3",
      "choices": [
        "そうですね、しばらく<ruby>静観<rt>せいかん</rt></ruby>して<ruby>推移<rt>すいい</rt></ruby>を<ruby>見守<rt>みまも</rt></ruby>りましょう。",
        "ええ、<ruby>他社<rt>たしゃ</rt></ruby>の<ruby>新<rt>しん</rt></ruby>サービスへの<ruby>切<rt>き</rt></ruby>り<ruby>替<rt>か</rt></ruby>えを<ruby>進<rt>すす</rt></ruby>めましょう。",
        "ええ、こちらも<ruby>対抗<rt>たいこう</rt></ruby><ruby>策<rt>さく</rt></ruby>を<ruby>早急<rt>そうきゅう</rt></ruby>に<ruby>取<rt>と</rt></ruby>りまとめ、<ruby>迅速<rt>じんそく</rt></ruby>に<ruby>反撃<rt>はんげき</rt></ruby>へ<ruby>転<rt>てん</rt></ruby>じましょう。"
      ],
      "answer": 2,
      "explanation": {
        "ja": "「<ruby>座視<rt>ざし</rt></ruby>しているわけにはいかない（<ruby>黙<rt>だま</rt></ruby>って<ruby>黙認<rt>もくにん</rt></ruby>・<ruby>放置<rt>ほうち</rt></ruby>しているわけにはいかない）」という<ruby>決意<rt>けつい</rt></ruby>に<ruby>対<rt>たい</rt></ruby>し、「ええ、こちらも<ruby>対抗<rt>たいこう</rt></ruby><ruby>策<rt>さく</rt></ruby>を<ruby>早急<rt>そうきゅう</rt></ruby>に<ruby>取<rt>と</rt></ruby>りまとめ、<ruby>迅速<rt>じんそく</rt></ruby>に<ruby>反撃<rt>はんげき</rt></ruby>へ<ruby>転<rt>てん</rt></ruby>じましょう（<ruby>選択肢<rt>せんたくし</rt></ruby>3）」と<ruby>対抗<rt>たいこう</rt></ruby>アクションで<ruby>同調<rt>どうちょう</rt></ruby>するのが<ruby>正<rt>ただ</rt></ruby>しい<ruby>応答<rt>おうとう</rt></ruby>です。",
        "en": "\"座視しているわけにはいかない\" means one cannot just sit by and watch idly. Choice 3 aligns with swift counter-strategy.",
        "zh": "「座視しているわけにはいかない」表示絕不能坐視不管。選項3「是啊，我們也應盡快整理對策、迅速轉向反擊」最為符合語境。",
        "ko": "좌시하고 있을 수만은 없다는 말에 신속히 맞대응책을 마련하자는 3번이 자연스럽습니다."
      },
      "section": "問題4 即時応答",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】「<ruby>競合<rt>きょうごう</rt></ruby><ruby>他社<rt>たしゃ</rt></ruby>が<ruby>新<rt>しん</rt></ruby>サービスを<ruby>打<rt>う</rt></ruby>ち<ruby>出<rt>だ</rt></ruby>してきた<ruby>今<rt>いま</rt></ruby>、<ruby>我<rt>わ</rt></ruby>が<ruby>社<rt>しゃ</rt></ruby>としても<ruby>座視<rt>ざし</rt></ruby>しているわけにはいきませんね。」</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>：</span>「<ruby>競合<rt>きょうごう</rt></ruby><ruby>他社<rt>たしゃ</rt></ruby>が<ruby>新<rt>しん</rt></ruby>サービスを<ruby>打<rt>う</rt></ruby>ち<ruby>出<rt>だ</rt></ruby>してきた<ruby>今<rt>いま</rt></ruby>、<ruby>我<rt>わ</rt></ruby>が<ruby>社<rt>しゃ</rt></ruby>としても<ruby>座視<rt>ざし</rt></ruby>しているわけにはいきませんね。」</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">1<ruby>番<rt>ばん</rt></ruby>：</span>そうですね、しばらく<ruby>静観<rt>せいかん</rt></ruby>して<ruby>推移<rt>すいい</rt></ruby>を<ruby>見守<rt>みまも</rt></ruby>りましょう。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">2<ruby>番<rt>ばん</rt></ruby>：</span>ええ、<ruby>他社<rt>たしゃ</rt></ruby>の<ruby>新<rt>しん</rt></ruby>サービスへの<ruby>切<rt>き</rt></ruby>り<ruby>替<rt>か</rt></ruby>えを<ruby>進<rt>すす</rt></ruby>めましょう。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">3<ruby>番<rt>ばん</rt></ruby>：</span>ええ、こちらも<ruby>対抗<rt>たいこう</rt></ruby><ruby>策<rt>さく</rt></ruby>を<ruby>早急<rt>そうきゅう</rt></ruby>に<ruby>取<rt>と</rt></ruby>りまとめ、<ruby>迅速<rt>じんそく</rt></ruby>に<ruby>反撃<rt>はんげき</rt></ruby>へ<ruby>転<rt>てん</rt></ruby>じましょう。</p></div>",
      "prompt_ruby": "「<ruby>競合<rt>きょうごう</rt></ruby><ruby>他社<rt>たしゃ</rt></ruby>が<ruby>新<rt>しん</rt></ruby>サービスを<ruby>打<rt>う</rt></ruby>ち<ruby>出<rt>だ</rt></ruby>してきた<ruby>今<rt>いま</rt></ruby>、<ruby>我<rt>わ</rt></ruby>が<ruby>社<rt>しゃ</rt></ruby>としても<ruby>座視<rt>ざし</rt></ruby>しているわけにはいきませんね。」",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q31.jpg",
      "image": "images/listening_n1/n1_q31.jpg",
      "choices_ruby": [
        "そうですね、しばらく<ruby>静観<rt>せいかん</rt></ruby>して<ruby>推移<rt>すいい</rt></ruby>を<ruby>見守<rt>みまも</rt></ruby>りましょう。",
        "ええ、<ruby>他社<rt>たしゃ</rt></ruby>の<ruby>新<rt>しん</rt></ruby>サービスへの<ruby>切<rt>き</rt></ruby>り<ruby>替<rt>か</rt></ruby>えを<ruby>進<rt>すす</rt></ruby>めましょう。",
        "ええ、こちらも<ruby>対抗<rt>たいこう</rt></ruby><ruby>策<rt>さく</rt></ruby>を<ruby>早急<rt>そうきゅう</rt></ruby>に<ruby>取<rt>と</rt></ruby>りまとめ、<ruby>迅速<rt>じんそく</rt></ruby>に<ruby>反撃<rt>はんげき</rt></ruby>へ<ruby>転<rt>てん</rt></ruby>じましょう。"
      ]
    },
    {
      "q_num": 32,
      "section_id": "sec4",
      "section_name": "問題4 即時応答",
      "situation": "「長年の地道な基礎研究が実を結び、ついに学会賞を受賞されるとは、感無量でございますね。」",
      "speech_audio_text": "だいさんじゅうにもん。\n\n「長年の地道な基礎研究が実を結び、ついに学会賞を受賞されるとは、かんむりょうでございますね。」\n\nいちばん。そうですね、受賞を逃して本当に悔しい思いをしました。\n\nにばん。ありがとうございます。支えてくれた研究室の仲間たちに心から感謝しています。\n\nさんばん。ええ、長年の苦労が水の泡となってしまいました。\n\n最も適切な返答を選んでください。",
      "prompt": "「長年の地道な基礎研究が実を結び、ついに学会賞を受賞されるとは、さぞかし感無量でいらっしゃいますね。」",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q32.mp3",
      "choices": [
        "そうですね、<ruby>受賞<rt>じゅしょう</rt></ruby>を<ruby>逃<rt>のが</rt></ruby>して<ruby>本当<rt>ほんとう</rt></ruby>に<ruby>悔<rt>くや</rt></ruby>しい<ruby>思<rt>おも</rt></ruby>いをしました。",
        "ありがとうございます。<ruby>支<rt>ささ</rt></ruby>えてくれた<ruby>研究<rt>けんきゅう</rt></ruby><ruby>室<rt>しつ</rt></ruby>の<ruby>仲間<rt>なかま</rt></ruby>たちに<ruby>心<rt>こころ</rt></ruby>から<ruby>感謝<rt>かんしゃ</rt></ruby>しています。",
        "ええ、<ruby>長年<rt>ながねん</rt></ruby>の<ruby>苦労<rt>くろう</rt></ruby>が<ruby>水の泡<rt>みずのあわ</rt></ruby>となってしまいました。"
      ],
      "answer": 1,
      "explanation": {
        "ja": "「<ruby>学会<rt>がっかい</rt></ruby><ruby>賞<rt>しょう</rt></ruby>を<ruby>受賞<rt>じゅしょう</rt></ruby>され<ruby>感無量<rt>かんむりょう</rt></ruby>ですね（<ruby>心<rt>こころ</rt></ruby>からお<ruby>慶<rt>よろこ</rt></ruby>び<ruby>申<rt>もう</rt></ruby>し<ruby>上<rt>あ</rt></ruby>げます）」という<ruby>祝福<rt>しゅくふく</rt></ruby>と<ruby>敬意<rt>けいい</rt></ruby>に<ruby>対<rt>たい</rt></ruby>し、<ruby>感謝<rt>かんしゃ</rt></ruby>と<ruby>仲間<rt>なかま</rt></ruby>への<ruby>思<rt>おも</rt></ruby>いを<ruby>述<rt>の</rt></ruby>べる「ありがとうございます。<ruby>支<rt>ささ</rt></ruby>えてくれた<ruby>研究<rt>けんきゅう</rt></ruby><ruby>室<rt>しつ</rt></ruby>の<ruby>仲間<rt>なかま</rt></ruby>たちに<ruby>心<rt>こころ</rt></ruby>から<ruby>感謝<rt>かんしゃ</rt></ruby>しています（<ruby>選択肢<rt>せんたくし</rt></ruby>2）」が<ruby>学術<rt>がくじゅつ</rt></ruby>・ビジネスの<ruby>場<rt>ば</rt></ruby>に<ruby>相応<rt>ふさわ</rt></ruby>しい<ruby>模範<rt>もはん</rt></ruby><ruby>的<rt>てき</rt></ruby><ruby>返答<rt>へんとう</rt></ruby>です。",
        "en": "Responding to congratulations on receiving an academic award with humble gratitude towards research colleagues (Choice 2).",
        "zh": "面對基礎研究開花結果榮獲學會獎的祝賀，向同僚表達感謝的選項2「謝謝您，我由衷感謝一直支持我的研究室同仁」最得體。",
        "ko": "학회상 수상 축하에 동료들에게 감사를 돌리며 인사하는 2번이 정답입니다."
      },
      "section": "問題4 即時応答",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】「<ruby>長年<rt>ながねん</rt></ruby>の<ruby>地道<rt>じみち</rt></ruby>な<ruby>基礎<rt>きそ</rt></ruby><ruby>研究<rt>けんきゅう</rt></ruby>が<ruby>実<rt>み</rt></ruby>を<ruby>結<rt>むす</rt></ruby>び、ついに<ruby>学会<rt>がっかい</rt></ruby><ruby>賞<rt>しょう</rt></ruby>を<ruby>受賞<rt>じゅしょう</rt></ruby>されるとは、<ruby>感無量<rt>かんむりょう</rt></ruby>でございますね。」</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>：</span>「<ruby>長年<rt>ながねん</rt></ruby>の<ruby>地道<rt>じみち</rt></ruby>な<ruby>基礎<rt>きそ</rt></ruby><ruby>研究<rt>けんきゅう</rt></ruby>が<ruby>実<rt>み</rt></ruby>を<ruby>結<rt>むす</rt></ruby>び、ついに<ruby>学会<rt>がっかい</rt></ruby><ruby>賞<rt>しょう</rt></ruby>を<ruby>受賞<rt>じゅしょう</rt></ruby>されるとは、<ruby>感無量<rt>かんむりょう</rt></ruby>でございますね。」</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">1<ruby>番<rt>ばん</rt></ruby>：</span>そうですね、<ruby>受賞<rt>じゅしょう</rt></ruby>を<ruby>逃<rt>のが</rt></ruby>して<ruby>本当<rt>ほんとう</rt></ruby>に<ruby>悔<rt>くや</rt></ruby>しい<ruby>思<rt>おも</rt></ruby>いをしました。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">2<ruby>番<rt>ばん</rt></ruby>：</span>ありがとうございます。<ruby>支<rt>ささ</rt></ruby>えてくれた<ruby>研究<rt>けんきゅう</rt></ruby><ruby>室<rt>しつ</rt></ruby>の<ruby>仲間<rt>なかま</rt></ruby>たちに<ruby>心<rt>こころ</rt></ruby>から<ruby>感謝<rt>かんしゃ</rt></ruby>しています。</p><p class=\"pl-3\"><span class=\"font-bold text-[#1995AD]\">3<ruby>番<rt>ばん</rt></ruby>：</span>ええ、<ruby>長年<rt>ながねん</rt></ruby>の<ruby>苦労<rt>くろう</rt></ruby>が<ruby>水<rt>みず</rt></ruby>の<ruby>泡<rt>あわ</rt></ruby>となってしまいました。</p></div>",
      "prompt_ruby": "「<ruby>長年<rt>ながねん</rt></ruby>の<ruby>地道<rt>じみち</rt></ruby>な<ruby>基礎<rt>きそ</rt></ruby><ruby>研究<rt>けんきゅう</rt></ruby>が<ruby>実<rt>み</rt></ruby>を<ruby>結<rt>むす</rt></ruby>び、ついに<ruby>学会<rt>がっかい</rt></ruby><ruby>賞<rt>しょう</rt></ruby>を<ruby>受賞<rt>じゅしょう</rt></ruby>されるとは、<ruby>感無量<rt>かんむりょう</rt></ruby>でございますね。」",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q32.jpg",
      "image": "images/listening_n1/n1_q32.jpg",
      "choices_ruby": [
        "そうですね、<ruby>受賞<rt>じゅしょう</rt></ruby>を<ruby>逃<rt>のが</rt></ruby>して<ruby>本当<rt>ほんとう</rt></ruby>に<ruby>悔<rt>くや</rt></ruby>しい<ruby>思<rt>おも</rt></ruby>いをしました。",
        "ありがとうございます。<ruby>支<rt>ささ</rt></ruby>えてくれた<ruby>研究<rt>けんきゅう</rt></ruby><ruby>室<rt>しつ</rt></ruby>の<ruby>仲間<rt>なかま</rt></ruby>たちに<ruby>心<rt>こころ</rt></ruby>から<ruby>感謝<rt>かんしゃ</rt></ruby>しています。",
        "ええ、<ruby>長年<rt>ながねん</rt></ruby>の<ruby>苦労<rt>くろう</rt></ruby>が<ruby>水の泡<rt>みずのあわ</rt></ruby>となってしまいました。"
      ]
    },
    {
      "q_num": 33,
      "section_id": "sec5",
      "section_name": "問題5 統合理解",
      "situation": "ある自治体で、閉校となった旧小学校の建物の利活用について4つの案が提示されています。説明を聞いて質問に答えてください。",
      "speech_audio_text": "だいさんじゅうさんもん。自治体の検討委員会で旧小学校跡地の利活用について説明しています。あんいちは、教室を仕切ってアイティーベンチャー向けのサテライトオフィスとして貸し出す案です。起業家の流入と雇用創出が期待されますが、通信回線や電源の改修に多額の初期費用がかかります。あんには、地域の農産物直売所と体験型レストランにする案です。観光客の集客と地元農家の所得向上につながりますが、平日の集客維持が課題です。あんさんは、災害時の広域避難拠点と防災備蓄倉庫にする案です。耐震補強を施し、非常用発電機を備えることで住民の安心安全を確保できますが、平時の経済効果は限定的です。あんよんは、シニア層向けの生涯学習センターと子育て世代の交流プラザを併設する案です。多世代のコミュニティ形成に役立ちますが、維持運営費を自治体が継続支援する必要があります。男女の委員が話しています。\n\n雇用の創出はもちろん大切だが、近年頻発する異常気象を考えると、住民の生命を守るセーフティネットの確立が最優先ではないだろうか。\n\n私も同感です。平時の収益性よりも、まんいちのさいの防災機能に特化させるべきだと思います。\n\n二人はどの案を支持していますか。",
      "prompt": "二人はどの案を支持していますか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q33.mp3",
      "choices": [
        "<ruby>案<rt>あん</rt></ruby>1（ITベンチャー<ruby>向<rt>む</rt></ruby>けサテライトオフィス）",
        "<ruby>案<rt>あん</rt></ruby>4（<ruby>生涯学習<rt>しょうがいがくしゅう</rt></ruby>・<ruby>子育<rt>こそだ</rt></ruby>て<ruby>交流<rt>こうりゅう</rt></ruby>プラザ）",
        "<ruby>案<rt>あん</rt></ruby>3（<ruby>広域<rt>こういき</rt></ruby><ruby>避難<rt>ひなん</rt></ruby><ruby>拠点<rt>きょてん</rt></ruby>と<ruby>防災<rt>ぼうさい</rt></ruby><ruby>備蓄<rt>びちく</rt></ruby><ruby>倉庫<rt>そうこ</rt></ruby>）",
        "<ruby>案<rt>あん</rt></ruby>2（<ruby>農産物<rt>のうさんぶつ</rt></ruby><ruby>直売所<rt>ちょくばいじょ</rt></ruby>と<ruby>体験<rt>たいけん</rt></ruby><ruby>型<rt>がた</rt></ruby>レストラン）"
      ],
      "answer": 2,
      "explanation": {
        "ja": "<ruby>男性<rt>だんせい</rt></ruby><ruby>委員<rt>いいん</rt></ruby>は「<ruby>異常<rt>いじょう</rt></ruby><ruby>気象<rt>きしょう</rt></ruby>を<ruby>考<rt>かんが</rt></ruby>えると<ruby>住民<rt>じゅうみん</rt></ruby>の<ruby>生命<rt>せいめい</rt></ruby>を<ruby>守<rt>まも</rt></ruby>るセーフティネットの<ruby>確立<rt>かくりつ</rt></ruby>が<ruby>最<rt>さい</rt></ruby><ruby>優先<rt>ゆうせん</rt></ruby>」、<ruby>女性<rt>じょせい</rt></ruby><ruby>委員<rt>いいん</rt></ruby>も「<ruby>平時<rt>へいじ</rt></ruby>の<ruby>収益<rt>しゅうえき</rt></ruby><ruby>性<rt>せい</rt></ruby>よりも<ruby>万一<rt>まんいち</rt></ruby>の<ruby>際<rt>さい</rt></ruby>の<ruby>防災<rt>ぼうさい</rt></ruby><ruby>機能<rt>きのう</rt></ruby>に<ruby>特<rt>とく</rt></ruby><ruby>化<rt>か</rt></ruby>させるべき」と<ruby>同意<rt>どうい</rt></ruby>しているため、<ruby>案<rt>あん</rt></ruby>3（<ruby>避難<rt>ひなん</rt></ruby><ruby>拠点<rt>きょてん</rt></ruby>・<ruby>防災<rt>ぼうさい</rt></ruby><ruby>備蓄<rt>びちく</rt></ruby>）を<ruby>支持<rt>しじ</rt></ruby>しています。<ruby>選択肢<rt>せんたくし</rt></ruby>3が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "Both commissioners emphasize disaster preparedness and safeguarding residents' lives over short-term revenue, agreeing on Option 3 (evacuation base and disaster warehouse). Choice 3 is correct.",
        "zh": "兩位委員均強調面對異常氣候守護生命的防災安全網為第一優先，一致支持方案3（防災避難據點與物資儲備倉庫），因此選項3正確。",
        "ko": "두 위원 모두 이상기후 속 주민 생명을 지키는 방재 거점 확보가 최우선이라며 방재 기능에 특화된 안3을 지지했으므로 3번이 정답입니다."
      },
      "section": "問題5 統合理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】ある<ruby>自治体<rt>じちたい</rt></ruby>で、<ruby>閉校<rt>へいこう</rt></ruby>となった<ruby>旧<rt>きゅう</rt></ruby><ruby>小学校<rt>しょうがっこう</rt></ruby>の<ruby>建物<rt>たてもの</rt></ruby>の<ruby>利<rt>り</rt></ruby><ruby>活用<rt>かつよう</rt></ruby>について4つの<ruby>案<rt>あん</rt></ruby>が<ruby>提示<rt>ていじ</rt></ruby>されています。<ruby>説明<rt>せつめい</rt></ruby>を<ruby>聞<rt>き</rt></ruby>いて<ruby>質問<rt>しつもん</rt></ruby>に<ruby>答<rt>こた</rt></ruby>えてください。</p><p class=\"text-xs text-slate-700\"><ruby>自治体<rt>じちたい</rt></ruby>の<ruby>検討<rt>けんとう</rt></ruby><ruby>委員<rt>いいん</rt></ruby><ruby>会<rt>かい</rt></ruby>で<ruby>旧<rt>きゅう</rt></ruby><ruby>小学校<rt>しょうがっこう</rt></ruby><ruby>跡<rt>あと</rt></ruby><ruby>地<rt>ち</rt></ruby>の<ruby>利<rt>り</rt></ruby><ruby>活用<rt>かつよう</rt></ruby>について<ruby>説明<rt>せつめい</rt></ruby>しています。<ruby>案<rt>あん</rt></ruby>1は、<ruby>教室<rt>きょうしつ</rt></ruby>を<ruby>仕切<rt>しき</rt></ruby>ってITベンチャー<ruby>向<rt>む</rt></ruby>けのサテライトオフィスとして<ruby>貸<rt>か</rt></ruby>し<ruby>出<rt>だ</rt></ruby>す<ruby>案<rt>あん</rt></ruby>です。<ruby>起業<rt>きぎょう</rt></ruby><ruby>家<rt>か</rt></ruby>の<ruby>流入<rt>りゅうにゅう</rt></ruby>と<ruby>雇用<rt>こよう</rt></ruby><ruby>創出<rt>そうしゅつ</rt></ruby>が<ruby>期待<rt>きたい</rt></ruby>されますが、<ruby>通信<rt>つうしん</rt></ruby><ruby>回線<rt>かいせん</rt></ruby>や<ruby>電源<rt>でんげん</rt></ruby>の<ruby>改修<rt>かいしゅう</rt></ruby>に<ruby>多額<rt>たがく</rt></ruby>の<ruby>初期<rt>しょき</rt></ruby><ruby>費用<rt>ひよう</rt></ruby>がかかります。<ruby>案<rt>あん</rt></ruby>2は、<ruby>地域<rt>ちいき</rt></ruby>の<ruby>農産物<rt>のうさんぶつ</rt></ruby><ruby>直売所<rt>ちょくばいじょ</rt></ruby>と<ruby>体験<rt>たいけん</rt></ruby><ruby>型<rt>がた</rt></ruby>レストランにする<ruby>案<rt>あん</rt></ruby>です。<ruby>観光<rt>かんこう</rt></ruby><ruby>客<rt>きゃく</rt></ruby>の<ruby>集客<rt>しゅうきゃく</rt></ruby>と<ruby>地元<rt>じもと</rt></ruby><ruby>農家<rt>のうか</rt></ruby>の<ruby>所得<rt>しょとく</rt></ruby><ruby>向上<rt>こうじょう</rt></ruby>につながりますが、<ruby>平日<rt>へいじつ</rt></ruby>の<ruby>集客<rt>しゅうきゃく</rt></ruby><ruby>維持<rt>いじ</rt></ruby>が<ruby>課題<rt>かだい</rt></ruby>です。<ruby>案<rt>あん</rt></ruby>3は、<ruby>災害<rt>さいがい</rt></ruby><ruby>時<rt>じ</rt></ruby>の<ruby>広域<rt>こういき</rt></ruby><ruby>避難<rt>ひなん</rt></ruby><ruby>拠点<rt>きょてん</rt></ruby>と<ruby>防災<rt>ぼうさい</rt></ruby><ruby>備蓄<rt>びちく</rt></ruby><ruby>倉庫<rt>そうこ</rt></ruby>にする<ruby>案<rt>あん</rt></ruby>です。<ruby>耐震<rt>たいしん</rt></ruby><ruby>補強<rt>ほきょう</rt></ruby>を<ruby>施<rt>ほどこ</rt></ruby>し、<ruby>非<rt>ひ</rt></ruby><ruby>常用<rt>じょうよう</rt></ruby><ruby>発電<rt>はつでん</rt></ruby><ruby>機<rt>き</rt></ruby>を<ruby>備<rt>そな</rt></ruby>えることで<ruby>住民<rt>じゅうみん</rt></ruby>の<ruby>安心<rt>あんしん</rt></ruby><ruby>安全<rt>あんぜん</rt></ruby>を<ruby>確保<rt>かくほ</rt></ruby>できますが、<ruby>平時<rt>へいじ</rt></ruby>の<ruby>経済<rt>けいざい</rt></ruby><ruby>効果<rt>こうか</rt></ruby>は<ruby>限定<rt>げんてい</rt></ruby><ruby>的<rt>てき</rt></ruby>です。<ruby>案<rt>あん</rt></ruby>4は、シニア<ruby>層<rt>そう</rt></ruby><ruby>向<rt>む</rt></ruby>けの<ruby>生涯学習<rt>しょうがいがくしゅう</rt></ruby>センターと<ruby>子育<rt>こそだ</rt></ruby>て<ruby>世代<rt>せだい</rt></ruby>の<ruby>交流<rt>こうりゅう</rt></ruby>プラザを<ruby>併設<rt>へいせつ</rt></ruby>する<ruby>案<rt>あん</rt></ruby>です。<ruby>多<rt>た</rt></ruby><ruby>世代<rt>せだい</rt></ruby>のコミュニティ<ruby>形成<rt>けいせい</rt></ruby>に<ruby>役立<rt>やくだ</rt></ruby>ちますが、<ruby>維持<rt>いじ</rt></ruby><ruby>運営<rt>うんえい</rt></ruby><ruby>費<rt>ひ</rt></ruby>を<ruby>自治体<rt>じちたい</rt></ruby>が<ruby>継続<rt>けいぞく</rt></ruby><ruby>支援<rt>しえん</rt></ruby>する<ruby>必要<rt>ひつよう</rt></ruby>があります。<ruby>男女<rt>だんじょ</rt></ruby>の<ruby>委員<rt>いいん</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>雇用<rt>こよう</rt></ruby>の<ruby>創出<rt>そうしゅつ</rt></ruby>はもちろん<ruby>大切<rt>たいせつ</rt></ruby>だが、<ruby>近年<rt>きんねん</rt></ruby><ruby>頻発<rt>ひんぱつ</rt></ruby>する<ruby>異常<rt>いじょう</rt></ruby><ruby>気象<rt>きしょう</rt></ruby>を<ruby>考<rt>かんが</rt></ruby>えると、<ruby>住民<rt>じゅうみん</rt></ruby>の<ruby>生命<rt>せいめい</rt></ruby>を<ruby>守<rt>まも</rt></ruby>るセーフティネットの<ruby>確立<rt>かくりつ</rt></ruby>が<ruby>最<rt>さい</rt></ruby><ruby>優先<rt>ゆうせん</rt></ruby>ではないだろうか。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>私<rt>わたし</rt></ruby>も<ruby>同感<rt>どうかん</rt></ruby>です。<ruby>平時<rt>へいじ</rt></ruby>の<ruby>収益<rt>しゅうえき</rt></ruby><ruby>性<rt>せい</rt></ruby>よりも、<ruby>万一<rt>まんいち</rt></ruby>の<ruby>際<rt>さい</rt></ruby>の<ruby>防災<rt>ぼうさい</rt></ruby><ruby>機能<rt>きのう</rt></ruby>に<ruby>特<rt>とく</rt></ruby><ruby>化<rt>か</rt></ruby>させるべきだと<ruby>思<rt>おも</rt></ruby>います。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>二人<rt>ふたり</rt></ruby>はどの<ruby>案<rt>あん</rt></ruby>を<ruby>支持<rt>しじ</rt></ruby>していますか。</p></div>",
      "prompt_ruby": "<ruby>二人<rt>ふたり</rt></ruby>はどの<ruby>案<rt>あん</rt></ruby>を<ruby>支持<rt>しじ</rt></ruby>していますか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q33.jpg",
      "image": "images/listening_n1/n1_q33.jpg",
      "choices_ruby": [
        "<ruby>案<rt>あん</rt></ruby>1（ITベンチャー<ruby>向<rt>む</rt></ruby>けサテライトオフィス）",
        "<ruby>案<rt>あん</rt></ruby>4（<ruby>生涯学習<rt>しょうがいがくしゅう</rt></ruby>・<ruby>子育<rt>こそだ</rt></ruby>て<ruby>交流<rt>こうりゅう</rt></ruby>プラザ）",
        "<ruby>案<rt>あん</rt></ruby>3（<ruby>広域<rt>こういき</rt></ruby><ruby>避難<rt>ひなん</rt></ruby><ruby>拠点<rt>きょてん</rt></ruby>と<ruby>防災<rt>ぼうさい</rt></ruby><ruby>備蓄<rt>びちく</rt></ruby><ruby>倉庫<rt>そうこ</rt></ruby>）",
        "<ruby>案<rt>あん</rt></ruby>2（<ruby>農産物<rt>のうさんぶつ</rt></ruby><ruby>直売所<rt>ちょくばいじょ</rt></ruby>と<ruby>体験<rt>たいけん</rt></ruby><ruby>型<rt>がた</rt></ruby>レストラン）"
      ]
    },
    {
      "q_num": 34,
      "section_id": "sec5",
      "section_name": "問題5 統合理解",
      "situation": "閉校となった旧小学校の利活用案について委員二人が議論しています。男性委員はどの案を支持していますか。",
      "speech_audio_text": "だいさんじゅうよんもん。自治体の検討委員会で旧小学校跡地の利活用について4つの案が提示されています。あんいちはアイティーベンチャー向けのサテライトオフィス、あんには地域の農産物直売所と体験型レストラン、あんさんは災害時の広域避難拠点と防災備蓄倉庫、あんよんはシニア生涯学習と子育て世代の交流プラザです。男女の委員二人が話しています。\n\n私は少子高齢化が進むほんちょうにおいて、高齢者の孤立を防ぎつつ若い親たちが安心して子育てできる環境づくりこそが最も急務だと考えます。自治体の財政負担がしょうじるとしても、多世代の絆を取り戻す福祉的な投資を惜しむべきではありません。\n\n福祉の充実も理解できますが、そもそも町の財政を支える税収基盤がなければ持続できません。私はアイティーきぎょうの誘致によって若い世代を都市部から呼び込み、新たな産業と雇用をうみだすことこそが再生の根本治療だと確信しています。\n\nしつもんさんじゅうよん。男性委員はどの案を支持していますか。",
      "prompt": "質問34：男性委員はどの案を支持していますか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q34.mp3",
      "choices": [
        "<ruby>案<rt>あん</rt></ruby>2（<ruby>農産物<rt>のうさんぶつ</rt></ruby><ruby>直売所<rt>ちょくばいじょ</rt></ruby>と<ruby>体験<rt>たいけん</rt></ruby><ruby>型<rt>がた</rt></ruby>レストラン）",
        "<ruby>案<rt>あん</rt></ruby>1（ITベンチャー<ruby>向<rt>む</rt></ruby>けサテライトオフィス）",
        "<ruby>案<rt>あん</rt></ruby>3（<ruby>広域<rt>こういき</rt></ruby><ruby>避難<rt>ひなん</rt></ruby><ruby>拠点<rt>きょてん</rt></ruby>と<ruby>防災<rt>ぼうさい</rt></ruby><ruby>備蓄<rt>びちく</rt></ruby><ruby>倉庫<rt>そうこ</rt></ruby>）",
        "<ruby>案<rt>あん</rt></ruby>4（シニア<ruby>生涯学習<rt>しょうがいがくしゅう</rt></ruby>と<ruby>子育<rt>こそだ</rt></ruby>て<ruby>多<rt>た</rt></ruby><ruby>世代<rt>せだい</rt></ruby><ruby>交流<rt>こうりゅう</rt></ruby>プラザ）"
      ],
      "answer": 3,
      "explanation": {
        "ja": "<ruby>男性<rt>だんせい</rt></ruby><ruby>委員<rt>いいん</rt></ruby>は「<ruby>高齢<rt>こうれい</rt></ruby><ruby>者<rt>しゃ</rt></ruby>の<ruby>孤立<rt>こりつ</rt></ruby>を<ruby>防<rt>ふせ</rt></ruby>ぎ、<ruby>若<rt>わか</rt></ruby>い<ruby>親<rt>おや</rt></ruby>たちが<ruby>安心<rt>あんしん</rt></ruby>して<ruby>子育<rt>こそだ</rt></ruby>てできる<ruby>多<rt>た</rt></ruby><ruby>世代<rt>せだい</rt></ruby>の<ruby>絆<rt>きずな</rt></ruby>を<ruby>取<rt>と</rt></ruby>り<ruby>戻<rt>もど</rt></ruby>す<ruby>環境<rt>かんきょう</rt></ruby>づくり」を<ruby>主張<rt>しゅちょう</rt></ruby>しているため、<ruby>案<rt>あん</rt></ruby>4を<ruby>支持<rt>しじ</rt></ruby>しています。<ruby>選択肢<rt>せんたくし</rt></ruby>4が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The male commissioner advocates multi-generational connection and child-rearing support, endorsing Option 4. Choice 4 is correct.",
        "zh": "男性委員強調防止高齡孤立並支援育兒的跨世代連結，支持方案4，因此選項4正確。",
        "ko": "남성 위원은 고령자 고립 방지와 육아 지원을 통한 다세대 유대 강화를 역설하며 안4를 지지했으므로 4번이 정답입니다."
      },
      "section": "問題5 統合理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>閉校<rt>へいこう</rt></ruby>となった<ruby>旧<rt>きゅう</rt></ruby><ruby>小学校<rt>しょうがっこう</rt></ruby>の<ruby>利<rt>り</rt></ruby><ruby>活用<rt>かつよう</rt></ruby><ruby>案<rt>あん</rt></ruby>について<ruby>委員<rt>いいん</rt></ruby><ruby>二人<rt>ふたり</rt></ruby>が<ruby>議論<rt>ぎろん</rt></ruby>しています。<ruby>男性<rt>だんせい</rt></ruby><ruby>委員<rt>いいん</rt></ruby>はどの<ruby>案<rt>あん</rt></ruby>を<ruby>支持<rt>しじ</rt></ruby>していますか。</p><p class=\"text-xs text-slate-700\"><ruby>自治体<rt>じちたい</rt></ruby>の<ruby>検討<rt>けんとう</rt></ruby><ruby>委員<rt>いいん</rt></ruby><ruby>会<rt>かい</rt></ruby>で<ruby>旧<rt>きゅう</rt></ruby><ruby>小学校<rt>しょうがっこう</rt></ruby><ruby>跡<rt>あと</rt></ruby><ruby>地<rt>ち</rt></ruby>の<ruby>利<rt>り</rt></ruby><ruby>活用<rt>かつよう</rt></ruby>について4つの<ruby>案<rt>あん</rt></ruby>が<ruby>提示<rt>ていじ</rt></ruby>されています。<ruby>案<rt>あん</rt></ruby>1はITベンチャー<ruby>向<rt>む</rt></ruby>けのサテライトオフィス、<ruby>案<rt>あん</rt></ruby>2は<ruby>地域<rt>ちいき</rt></ruby>の<ruby>農産物<rt>のうさんぶつ</rt></ruby><ruby>直売所<rt>ちょくばいじょ</rt></ruby>と<ruby>体験<rt>たいけん</rt></ruby><ruby>型<rt>がた</rt></ruby>レストラン、<ruby>案<rt>あん</rt></ruby>3は<ruby>災害<rt>さいがい</rt></ruby><ruby>時<rt>じ</rt></ruby>の<ruby>広域<rt>こういき</rt></ruby><ruby>避難<rt>ひなん</rt></ruby><ruby>拠点<rt>きょてん</rt></ruby>と<ruby>防災<rt>ぼうさい</rt></ruby><ruby>備蓄<rt>びちく</rt></ruby><ruby>倉庫<rt>そうこ</rt></ruby>、<ruby>案<rt>あん</rt></ruby>4はシニア<ruby>生涯学習<rt>しょうがいがくしゅう</rt></ruby>と<ruby>子育<rt>こそだ</rt></ruby>て<ruby>世代<rt>せだい</rt></ruby>の<ruby>交流<rt>こうりゅう</rt></ruby>プラザです。<ruby>男女<rt>だんじょ</rt></ruby>の<ruby>委員<rt>いいん</rt></ruby><ruby>二人<rt>ふたり</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>私<rt>わたし</rt></ruby>は<ruby>少子<rt>しょうし</rt></ruby><ruby>高齢<rt>こうれい</rt></ruby><ruby>化<rt>か</rt></ruby>が<ruby>進<rt>すす</rt></ruby>む<ruby>本町<rt>ほんまち</rt></ruby>において、<ruby>高齢<rt>こうれい</rt></ruby><ruby>者<rt>しゃ</rt></ruby>の<ruby>孤立<rt>こりつ</rt></ruby>を<ruby>防<rt>ふせ</rt></ruby>ぎつつ<ruby>若<rt>わか</rt></ruby>い<ruby>親<rt>おや</rt></ruby>たちが<ruby>安心<rt>あんしん</rt></ruby>して<ruby>子育<rt>こそだ</rt></ruby>てできる<ruby>環境<rt>かんきょう</rt></ruby>づくりこそが<ruby>最<rt>もっと</rt></ruby>も<ruby>急務<rt>きゅうむ</rt></ruby>だと<ruby>考<rt>かんが</rt></ruby>えます。<ruby>自治体<rt>じちたい</rt></ruby>の<ruby>財政<rt>ざいせい</rt></ruby><ruby>負担<rt>ふたん</rt></ruby>が<ruby>生<rt>しょう</rt></ruby>じるとしても、<ruby>多<rt>た</rt></ruby><ruby>世代<rt>せだい</rt></ruby>の<ruby>絆<rt>きずな</rt></ruby>を<ruby>取<rt>と</rt></ruby>り<ruby>戻<rt>もど</rt></ruby>す<ruby>福祉<rt>ふくし</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>投資<rt>とうし</rt></ruby>を<ruby>惜<rt>お</rt></ruby>しむべきではありません。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>福祉<rt>ふくし</rt></ruby>の<ruby>充実<rt>じゅうじつ</rt></ruby>も<ruby>理解<rt>りかい</rt></ruby>できますが、そもそも<ruby>町<rt>まち</rt></ruby>の<ruby>財政<rt>ざいせい</rt></ruby>を<ruby>支<rt>ささ</rt></ruby>える<ruby>税収<rt>ぜいしゅう</rt></ruby><ruby>基盤<rt>きばん</rt></ruby>がなければ<ruby>持続<rt>じぞく</rt></ruby>できません。<ruby>私<rt>わたし</rt></ruby>はIT<ruby>企業<rt>きぎょう</rt></ruby>の<ruby>誘致<rt>ゆうち</rt></ruby>によって<ruby>若<rt>わか</rt></ruby>い<ruby>世代<rt>せだい</rt></ruby>を<ruby>都市<rt>とし</rt></ruby><ruby>部<rt>ぶ</rt></ruby>から<ruby>呼<rt>よ</rt></ruby>び<ruby>込<rt>こ</rt></ruby>み、<ruby>新<rt>あら</rt></ruby>たな<ruby>産業<rt>さんぎょう</rt></ruby>と<ruby>雇用<rt>こよう</rt></ruby>を<ruby>生<rt>う</rt></ruby>み<ruby>出<rt>だ</rt></ruby>すことこそが<ruby>再生<rt>さいせい</rt></ruby>の<ruby>根本<rt>こんぽん</rt></ruby><ruby>治療<rt>ちりょう</rt></ruby>だと<ruby>確信<rt>かくしん</rt></ruby>しています。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>質問<rt>しつもん</rt></ruby>34。<ruby>男性<rt>だんせい</rt></ruby><ruby>委員<rt>いいん</rt></ruby>はどの<ruby>案<rt>あん</rt></ruby>を<ruby>支持<rt>しじ</rt></ruby>していますか。</p></div>",
      "prompt_ruby": "<ruby>質問<rt>しつもん</rt></ruby>34：<ruby>男性<rt>だんせい</rt></ruby><ruby>委員<rt>いいん</rt></ruby>はどの<ruby>案<rt>あん</rt></ruby>を<ruby>支持<rt>しじ</rt></ruby>していますか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q34.jpg",
      "image": "images/listening_n1/n1_q34.jpg",
      "choices_ruby": [
        "<ruby>案<rt>あん</rt></ruby>2（<ruby>農産物<rt>のうさんぶつ</rt></ruby><ruby>直売所<rt>ちょくばいじょ</rt></ruby>と<ruby>体験<rt>たいけん</rt></ruby><ruby>型<rt>がた</rt></ruby>レストラン）",
        "<ruby>案<rt>あん</rt></ruby>1（ITベンチャー<ruby>向<rt>む</rt></ruby>けサテライトオフィス）",
        "<ruby>案<rt>あん</rt></ruby>3（<ruby>広域<rt>こういき</rt></ruby><ruby>避難<rt>ひなん</rt></ruby><ruby>拠点<rt>きょてん</rt></ruby>と<ruby>防災<rt>ぼうさい</rt></ruby><ruby>備蓄<rt>びちく</rt></ruby><ruby>倉庫<rt>そうこ</rt></ruby>）",
        "<ruby>案<rt>あん</rt></ruby>4（シニア<ruby>生涯学習<rt>しょうがいがくしゅう</rt></ruby>と<ruby>子育<rt>こそだ</rt></ruby>て<ruby>多<rt>た</rt></ruby><ruby>世代<rt>せだい</rt></ruby><ruby>交流<rt>こうりゅう</rt></ruby>プラザ）"
      ]
    },
    {
      "q_num": 35,
      "section_id": "sec5",
      "section_name": "問題5 統合理解",
      "situation": "閉校となった旧小学校の利活用案について委員二人が議論しています。女性委員はどの案を支持していますか。",
      "speech_audio_text": "だいさんじゅうごもん。自治体の検討委員会で旧小学校跡地の利活用について4つの案が提示されています。あんいちはアイティーベンチャー向けのサテライトオフィス、あんには地域の農産物直売所と体験型レストラン、あんさんは災害時の広域避難拠点と防災備蓄倉庫、あんよんはシニア生涯学習と子育て世代の交流プラザです。男女の委員二人が話しています。\n\n私は少子高齢化が進むほんちょうにおいて、高齢者の孤立を防ぎつつ若い親たちが安心して子育てできる環境づくりこそが最も急務だと考えます。自治体の財政負担がしょうじるとしても、多世代の絆を取り戻す福祉的な投資を惜しむべきではありません。\n\n福祉の充実も理解できますが、そもそも町の財政を支える税収基盤がなければ持続できません。私はアイティーきぎょうの誘致によって若い世代を都市部から呼び込み、新たな産業と雇用をうみだすことこそが再生の根本治療だと確信しています。\n\nしつもんさんじゅうご。女性委員はどの案を支持していますか。",
      "prompt": "質問35：女性委員はどの案を支持していますか。",
      "audio_file": "https://pub-95dd142a51f242c2916c8214162da494.r2.dev/audio/listening/n1_q35.mp3",
      "choices": [
        "<ruby>案<rt>あん</rt></ruby>4（シニア<ruby>生涯学習<rt>しょうがいがくしゅう</rt></ruby>と<ruby>子育<rt>こそだ</rt></ruby>て<ruby>多<rt>た</rt></ruby><ruby>世代<rt>せだい</rt></ruby><ruby>交流<rt>こうりゅう</rt></ruby>プラザ）",
        "<ruby>案<rt>あん</rt></ruby>1（ITベンチャー<ruby>向<rt>む</rt></ruby>けサテライトオフィス<ruby>誘致<rt>ゆうち</rt></ruby>・<ruby>雇用<rt>こよう</rt></ruby><ruby>創出<rt>そうしゅつ</rt></ruby>）",
        "<ruby>案<rt>あん</rt></ruby>2（<ruby>農産物<rt>のうさんぶつ</rt></ruby><ruby>直売所<rt>ちょくばいじょ</rt></ruby>と<ruby>体験<rt>たいけん</rt></ruby><ruby>型<rt>がた</rt></ruby>レストラン）",
        "<ruby>案<rt>あん</rt></ruby>3（<ruby>広域<rt>こういき</rt></ruby><ruby>避難<rt>ひなん</rt></ruby><ruby>拠点<rt>きょてん</rt></ruby>と<ruby>防災<rt>ぼうさい</rt></ruby><ruby>備蓄<rt>びちく</rt></ruby><ruby>倉庫<rt>そうこ</rt></ruby>）"
      ],
      "answer": 1,
      "explanation": {
        "ja": "<ruby>女性<rt>じょせい</rt></ruby><ruby>委員<rt>いいん</rt></ruby>は「<ruby>税収<rt>ぜいしゅう</rt></ruby><ruby>基盤<rt>きばん</rt></ruby>が<ruby>必要<rt>ひつよう</rt></ruby>。IT<ruby>企業<rt>きぎょう</rt></ruby>の<ruby>誘致<rt>ゆうち</rt></ruby>によって<ruby>若<rt>わか</rt></ruby>い<ruby>世代<rt>せだい</rt></ruby>を<ruby>都市<rt>とし</rt></ruby><ruby>部<rt>ぶ</rt></ruby>から<ruby>呼<rt>よ</rt></ruby>び<ruby>込<rt>こ</rt></ruby>み、<ruby>新<rt>あら</rt></ruby>たな<ruby>産業<rt>さんぎょう</rt></ruby>と<ruby>雇用<rt>こよう</rt></ruby>を<ruby>生<rt>う</rt></ruby>み<ruby>出<rt>だ</rt></ruby>すことこそ<ruby>根本<rt>こんぽん</rt></ruby><ruby>治療<rt>ちりょう</rt></ruby>だ」と<ruby>述<rt>の</rt></ruby>べているため、<ruby>案<rt>あん</rt></ruby>1を<ruby>支持<rt>しじ</rt></ruby>しています。<ruby>選択肢<rt>せんたくし</rt></ruby>2が<ruby>正解<rt>せいかい</rt></ruby>です。",
        "en": "The female commissioner argues that tax revenue, young talent attraction, and job creation via IT ventures are fundamental, supporting Option 1. Choice 2 is correct.",
        "zh": "女性委員強調吸引IT企業、帶進青年世代並創造就業以擴大稅基才是根本，支持方案1，因此選項2正確。",
        "ko": "여성 위원은 IT 기업 유치를 통한 일자리 창출과 젊은 세대 유입, 세수 기반 확대를 주장하며 안1을 지지했으므로 2번이 정답입니다."
      },
      "section": "問題5 統合理解",
      "script_html": "<div class=\"space-y-2 text-sm leading-relaxed\"><p class=\"text-xs font-bold text-slate-500 mb-2\">【<ruby>場面<rt>ばめん</rt></ruby>】<ruby>閉校<rt>へいこう</rt></ruby>となった<ruby>旧<rt>きゅう</rt></ruby><ruby>小学校<rt>しょうがっこう</rt></ruby>の<ruby>利<rt>り</rt></ruby><ruby>活用<rt>かつよう</rt></ruby><ruby>案<rt>あん</rt></ruby>について<ruby>委員<rt>いいん</rt></ruby><ruby>二人<rt>ふたり</rt></ruby>が<ruby>議論<rt>ぎろん</rt></ruby>しています。<ruby>女性<rt>じょせい</rt></ruby><ruby>委員<rt>いいん</rt></ruby>はどの<ruby>案<rt>あん</rt></ruby>を<ruby>支持<rt>しじ</rt></ruby>していますか。</p><p class=\"text-xs text-slate-700\"><ruby>自治体<rt>じちたい</rt></ruby>の<ruby>検討<rt>けんとう</rt></ruby><ruby>委員<rt>いいん</rt></ruby><ruby>会<rt>かい</rt></ruby>で<ruby>旧<rt>きゅう</rt></ruby><ruby>小学校<rt>しょうがっこう</rt></ruby><ruby>跡<rt>あと</rt></ruby><ruby>地<rt>ち</rt></ruby>の<ruby>利<rt>り</rt></ruby><ruby>活用<rt>かつよう</rt></ruby>について4つの<ruby>案<rt>あん</rt></ruby>が<ruby>提示<rt>ていじ</rt></ruby>されています。<ruby>案<rt>あん</rt></ruby>1はITベンチャー<ruby>向<rt>む</rt></ruby>けのサテライトオフィス、<ruby>案<rt>あん</rt></ruby>2は<ruby>地域<rt>ちいき</rt></ruby>の<ruby>農産物<rt>のうさんぶつ</rt></ruby><ruby>直売所<rt>ちょくばいじょ</rt></ruby>と<ruby>体験<rt>たいけん</rt></ruby><ruby>型<rt>がた</rt></ruby>レストラン、<ruby>案<rt>あん</rt></ruby>3は<ruby>災害<rt>さいがい</rt></ruby><ruby>時<rt>じ</rt></ruby>の<ruby>広域<rt>こういき</rt></ruby><ruby>避難<rt>ひなん</rt></ruby><ruby>拠点<rt>きょてん</rt></ruby>と<ruby>防災<rt>ぼうさい</rt></ruby><ruby>備蓄<rt>びちく</rt></ruby><ruby>倉庫<rt>そうこ</rt></ruby>、<ruby>案<rt>あん</rt></ruby>4はシニア<ruby>生涯学習<rt>しょうがいがくしゅう</rt></ruby>と<ruby>子育<rt>こそだ</rt></ruby>て<ruby>世代<rt>せだい</rt></ruby>の<ruby>交流<rt>こうりゅう</rt></ruby>プラザです。<ruby>男女<rt>だんじょ</rt></ruby>の<ruby>委員<rt>いいん</rt></ruby><ruby>二人<rt>ふたり</rt></ruby>が<ruby>話<rt>はな</rt></ruby>しています。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>男<rt>おとこ</rt></ruby>：</span><ruby>私<rt>わたし</rt></ruby>は<ruby>少子<rt>しょうし</rt></ruby><ruby>高齢<rt>こうれい</rt></ruby><ruby>化<rt>か</rt></ruby>が<ruby>進<rt>すす</rt></ruby>む<ruby>本町<rt>ほんまち</rt></ruby>において、<ruby>高齢<rt>こうれい</rt></ruby><ruby>者<rt>しゃ</rt></ruby>の<ruby>孤立<rt>こりつ</rt></ruby>を<ruby>防<rt>ふせ</rt></ruby>ぎつつ<ruby>若<rt>わか</rt></ruby>い<ruby>親<rt>おや</rt></ruby>たちが<ruby>安心<rt>あんしん</rt></ruby>して<ruby>子育<rt>こそだ</rt></ruby>てできる<ruby>環境<rt>かんきょう</rt></ruby>づくりこそが<ruby>最<rt>もっと</rt></ruby>も<ruby>急務<rt>きゅうむ</rt></ruby>だと<ruby>考<rt>かんが</rt></ruby>えます。<ruby>自治体<rt>じちたい</rt></ruby>の<ruby>財政<rt>ざいせい</rt></ruby><ruby>負担<rt>ふたん</rt></ruby>が<ruby>生<rt>しょう</rt></ruby>じるとしても、<ruby>多<rt>た</rt></ruby><ruby>世代<rt>せだい</rt></ruby>の<ruby>絆<rt>きずな</rt></ruby>を<ruby>取<rt>と</rt></ruby>り<ruby>戻<rt>もど</rt></ruby>す<ruby>福祉<rt>ふくし</rt></ruby><ruby>的<rt>てき</rt></ruby>な<ruby>投資<rt>とうし</rt></ruby>を<ruby>惜<rt>お</rt></ruby>しむべきではありません。</p><p><span class=\"font-bold text-[#1995AD]\"><ruby>女<rt>おんな</rt></ruby>：</span><ruby>福祉<rt>ふくし</rt></ruby>の<ruby>充実<rt>じゅうじつ</rt></ruby>も<ruby>理解<rt>りかい</rt></ruby>できますが、そもそも<ruby>町<rt>まち</rt></ruby>の<ruby>財政<rt>ざいせい</rt></ruby>を<ruby>支<rt>ささ</rt></ruby>える<ruby>税収<rt>ぜいしゅう</rt></ruby><ruby>基盤<rt>きばん</rt></ruby>がなければ<ruby>持続<rt>じぞく</rt></ruby>できません。<ruby>私<rt>わたし</rt></ruby>はIT<ruby>企業<rt>きぎょう</rt></ruby>の<ruby>誘致<rt>ゆうち</rt></ruby>によって<ruby>若<rt>わか</rt></ruby>い<ruby>世代<rt>せだい</rt></ruby>を<ruby>都市<rt>とし</rt></ruby><ruby>部<rt>ぶ</rt></ruby>から<ruby>呼<rt>よ</rt></ruby>び<ruby>込<rt>こ</rt></ruby>み、<ruby>新<rt>あら</rt></ruby>たな<ruby>産業<rt>さんぎょう</rt></ruby>と<ruby>雇用<rt>こよう</rt></ruby>を<ruby>生<rt>う</rt></ruby>み<ruby>出<rt>だ</rt></ruby>すことこそが<ruby>再生<rt>さいせい</rt></ruby>の<ruby>根本<rt>こんぽん</rt></ruby><ruby>治療<rt>ちりょう</rt></ruby>だと<ruby>確信<rt>かくしん</rt></ruby>しています。</p><p class=\"text-xs font-bold text-[#B8596E] mt-2\"><ruby>質問<rt>しつもん</rt></ruby>35。<ruby>女性<rt>じょせい</rt></ruby><ruby>委員<rt>いいん</rt></ruby>はどの<ruby>案<rt>あん</rt></ruby>を<ruby>支持<rt>しじ</rt></ruby>していますか。</p></div>",
      "prompt_ruby": "<ruby>質問<rt>しつもん</rt></ruby>35：<ruby>女性<rt>じょせい</rt></ruby><ruby>委員<rt>いいん</rt></ruby>はどの<ruby>案<rt>あん</rt></ruby>を<ruby>支持<rt>しじ</rt></ruby>していますか。",
      "has_illustration": true,
      "illustration_url": "images/listening_n1/n1_q35.jpg",
      "image": "images/listening_n1/n1_q35.jpg",
      "choices_ruby": [
        "<ruby>案<rt>あん</rt></ruby>4（シニア<ruby>生涯学習<rt>しょうがいがくしゅう</rt></ruby>と<ruby>子育<rt>こそだ</rt></ruby>て<ruby>多<rt>た</rt></ruby><ruby>世代<rt>せだい</rt></ruby><ruby>交流<rt>こうりゅう</rt></ruby>プラザ）",
        "<ruby>案<rt>あん</rt></ruby>1（ITベンチャー<ruby>向<rt>む</rt></ruby>けサテライトオフィス<ruby>誘致<rt>ゆうち</rt></ruby>・<ruby>雇用<rt>こよう</rt></ruby><ruby>創出<rt>そうしゅつ</rt></ruby>）",
        "<ruby>案<rt>あん</rt></ruby>2（<ruby>農産物<rt>のうさんぶつ</rt></ruby><ruby>直売所<rt>ちょくばいじょ</rt></ruby>と<ruby>体験<rt>たいけん</rt></ruby><ruby>型<rt>がた</rt></ruby>レストラン）",
        "<ruby>案<rt>あん</rt></ruby>3（<ruby>広域<rt>こういき</rt></ruby><ruby>避難<rt>ひなん</rt></ruby><ruby>拠点<rt>きょてん</rt></ruby>と<ruby>防災<rt>ぼうさい</rt></ruby><ruby>備蓄<rt>びちく</rt></ruby><ruby>倉庫<rt>そうこ</rt></ruby>）"
      ]
    }
  ]
};
