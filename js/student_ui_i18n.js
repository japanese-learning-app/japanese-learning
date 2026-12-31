/**
 * Japanese Learning App — Shared Student UI English Default Localizer
 * Defaults student-facing UI chrome (headers, buttons, tabs, controls, badges, modals)
 * to natural English while keeping teacher mode in Japanese and preserving user toggles
 * via AppAuth.getUiLang() / localStorage('haku_ui_lang').
 *
 * Strictly skips Japanese learning content (<ruby>, passages, vocab words, examples, choices).
 */
(function () {
  'use strict';

  function isTeacherActive() {
    try {
      if (window.AppAuth && typeof window.AppAuth.isTeacher === 'function') {
        return !!window.AppAuth.isTeacher();
      }
      const isTeacherSession = localStorage.getItem('haku_teacher_session') === 'true';
      const studentView = localStorage.getItem('haku_teacher_student_view_mode') === 'true';
      const previewMode = localStorage.getItem('haku_teacher_preview_mode') || '';
      return isTeacherSession && !studentView && (!previewMode || previewMode === 'teacher');
    } catch (e) {
      return false;
    }
  }

  function isEnglishUi() {
    try {
      if (window.AppAuth && typeof window.AppAuth.getUiLang === 'function') {
        return window.AppAuth.getUiLang() === 'en';
      }
      if (isTeacherActive()) {
        return localStorage.getItem('haku_teacher_ui_lang') === 'en';
      }
      return localStorage.getItem('haku_ui_lang') !== 'ja';
    } catch (e) {
      return true;
    }
  }

  // Student-private page access gate (FIX-276):
  // Business Keigo & JLPT non-flashcard/non-textbook practice pages are hidden from students
  // and remain accessible to teachers in teacher mode.
  function detectPrivatePageKind() {
    try {
      const path = (window.location && window.location.pathname) ? window.location.pathname : '';
      const file = path.split('/').pop().toLowerCase();
      if (file === 'business_keigo.html') {
        return { kind: 'keigo', file };
      }
      const m = file.match(/^jlpt_(n[1-5])_(vocab_quiz|grammar_quiz|reading|listening|mock)\.html$/);
      if (m) {
        return { kind: 'jlpt_private', file, level: m[1], section: m[2] };
      }
    } catch (e) {}
    return null;
  }

  function ensurePrivateGateStyles() {
    if (document.getElementById('tabito-private-gate-style')) return;
    const style = document.createElement('style');
    style.id = 'tabito-private-gate-style';
    style.textContent = [
      'html.tabito-private-prehide body > *:not(#tabito-private-gate-overlay),',
      'html.tabito-private-locked body > *:not(#tabito-private-gate-overlay) { display: none !important; }',
      'html.tabito-private-locked, html.tabito-private-locked body { background: #F2F5FA !important; margin: 0 !important; padding: 0 !important; overflow-x: hidden !important; }',
      '#tabito-private-gate-overlay { position: fixed; inset: 0; z-index: 2147483600; background: #F2F5FA; color: #1E1F26; display: flex; align-items: center; justify-content: center; padding: 20px; font-family: "Inter", "Yu Gothic", YuGothic, "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif; overflow-y: auto; box-sizing: border-box; }',
      '#tabito-private-gate-overlay * { box-sizing: border-box; }',
      '.tpg-card { width: 100%; max-width: 520px; background: #FFFFFF; border: 1px solid #D9DFEA; border-radius: 14px; padding: 28px 24px; text-align: center; box-shadow: 0 10px 28px rgba(40, 54, 85, 0.08); }',
      '.tpg-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 999px; background: #EEF2F8; border: 1px solid #D9DFEA; color: #4D648D; font-size: 0.74rem; font-weight: 800; letter-spacing: 0.04em; margin-bottom: 14px; }',
      '.tpg-title { margin: 0 0 10px; font-size: 1.2rem; font-weight: 800; color: #283655; line-height: 1.45; }',
      '.tpg-desc { margin: 0 0 22px; font-size: 0.88rem; color: #4D648D; line-height: 1.7; }',
      '.tpg-actions { display: flex; flex-direction: column; gap: 10px; }',
      '.tpg-btn-primary { display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: 100%; padding: 12px 16px; border-radius: 10px; background: #2F4066; color: #FFFFFF; text-decoration: none; font-size: 0.9rem; font-weight: 800; border: 1px solid #2F4066; transition: background 0.15s; }',
      '.tpg-btn-primary:hover { background: #1E2A44; }',
      '.tpg-btn-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }',
      '.tpg-btn-sub { display: inline-flex; align-items: center; justify-content: center; gap: 5px; width: 100%; padding: 10px 12px; border-radius: 10px; background: #F8FAFD; color: #283655; text-decoration: none; font-size: 0.82rem; font-weight: 700; border: 1px solid #CFD9E8; transition: background 0.15s, border-color 0.15s; }',
      '.tpg-btn-sub:hover { background: #EEF2F8; border-color: #283655; }',
      '@media (max-width: 480px) { .tpg-card { padding: 22px 18px; } .tpg-btn-row { grid-template-columns: 1fr; } }'
    ].join('\n');
    (document.head || document.documentElement).appendChild(style);
  }

  function syncPrivateAccessGate() {
    const info = detectPrivatePageKind();
    const locked = !!(info && !isTeacherActive());
    const rootEl = document.documentElement;
    if (!locked) {
      rootEl.classList.remove('tabito-private-locked', 'tabito-private-prehide');
      const existing = document.getElementById('tabito-private-gate-overlay');
      if (existing) existing.remove();
      return false;
    }

    ensurePrivateGateStyles();
    rootEl.classList.add('tabito-private-locked');
    rootEl.classList.remove('tabito-private-prehide');

    if (!document.body) return true;
    const en = isEnglishUi();
    let overlay = document.getElementById('tabito-private-gate-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'tabito-private-gate-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('data-no-ui-i18n', '1');
      document.body.appendChild(overlay);
    }

    if (info.kind === 'keigo') {
      overlay.innerHTML = `
        <div class="tpg-card">
          <div class="tpg-badge">${en ? 'Coming Soon' : '準備中'}</div>
          <h1 class="tpg-title">${en ? 'Business & Keigo is Coming Soon' : 'ビジネス敬語は現在準備中です'}</h1>
          <p class="tpg-desc">${en
            ? 'This section is currently being prepared for students and is not yet open. Please explore our live Textbooks and Flashcards in the meantime.'
            : 'この教材は現在、生徒向けの公開準備中です。公開中の基礎テキストやフラッシュカードをご活用ください。'}</p>
          <div class="tpg-actions">
            <a href="app.html" class="tpg-btn-primary">${en ? '← Back to Home' : '← ホームに戻る'}</a>
            <div class="tpg-btn-row">
              <a href="textbooks.html" class="tpg-btn-sub">${en ? 'Textbooks' : '教材一覧を見る'}</a>
              <a href="index.html" class="tpg-btn-sub">${en ? 'Flashcards' : 'フラッシュカード'}</a>
            </div>
          </div>
        </div>
      `;
    } else {
      const lvU = info.level.toUpperCase();
      const secLabels = {
        vocab_quiz:   { ja: '語彙穴埋め演習', en: 'Vocabulary Practice' },
        grammar_quiz: { ja: '文法穴埋め演習', en: 'Grammar Practice' },
        reading:      { ja: '読解演習',       en: 'Reading Practice' },
        listening:    { ja: '聴解演習',       en: 'Listening Practice' },
        mock:         { ja: '模擬試験',       en: 'Mock Exams' }
      };
      const sl = secLabels[info.section] || { ja: '演習', en: 'Practice' };
      overlay.innerHTML = `
        <div class="tpg-card">
          <div class="tpg-badge">${en ? 'Coming Soon' : '準備中'}</div>
          <h1 class="tpg-title">${en ? `JLPT ${lvU} ${sl.en} is Coming Soon` : `JLPT ${lvU} ${sl.ja}は現在準備中です`}</h1>
          <p class="tpg-desc">${en
            ? `Currently, JLPT Flashcards and Grammar Textbooks are open for students. Jump straight into JLPT ${lvU} Flashcards or Grammar Textbook below!`
            : `現在、JLPTは「フラッシュカード」と「文法テキスト」を公開しています。下のボタンから JLPT ${lvU} のフラッシュカード・文法テキストをご利用ください。`}</p>
          <div class="tpg-actions">
            <a href="app.html?tab=jlpt" class="tpg-btn-primary">${en ? '← Back to JLPT' : '← JLPTトップへ戻る'}</a>
            <div class="tpg-btn-row">
              <a href="jlpt_${info.level}_vocab_cards.html" class="tpg-btn-sub">${en ? `${lvU} Flashcards` : `${lvU} フラッシュカード`}</a>
              <a href="jlpt_${info.level}_grammar_textbook.html" class="tpg-btn-sub">${en ? `${lvU} Grammar Textbook` : `${lvU} 文法テキスト`}</a>
            </div>
          </div>
        </div>
      `;
    }
    return true;
  }

  function syncGrammarTextbookQuizCtas() {
    try {
      const teacher = isTeacherActive();
      document.documentElement.classList.toggle('tabito-teacher-active', teacher);
      document.querySelectorAll('a.dojo-cta-btn-clean[href*="_grammar_quiz.html"]').forEach((el) => {
        if (teacher) {
          el.style.removeProperty('display');
          el.removeAttribute('aria-hidden');
        } else {
          el.style.setProperty('display', 'none', 'important');
          el.setAttribute('aria-hidden', 'true');
        }
      });
    } catch (e) {}
  }

  // Exact string dictionary (UI chrome ONLY — never matches Japanese study vocabulary/examples)
  const EXACT = {
    // Common nav & controls
    'ホームに戻る': 'Back to Home',
    '← ホームに戻る': '← Back to Home',
    '← ホームへ戻る': '← Back to Home',
    '戻る': 'Back',
    '← 戻る': '← Back',
    'JLPT対策に戻る': 'Back to JLPT',
    '道場トップ': 'JLPT Home',
    '閉じる': 'Close',
    '閉じる ×': 'Close ×',
    '一覧': 'List',
    '検索': 'Search',
    '検索 Search': 'Search',
    '🔍 検索': '🔍 Search',
    '辞書': 'Dictionary',
    '辞書検索': 'Dictionary',
    '📖 辞書で検索': '📖 Look up in Dictionary',
    '外部フル辞書で開く ↗': 'Open Full Dictionary ↗',
    '翻訳': 'Translate',
    '🌐 Google翻訳': '🌐 Google Translate',
    '保存': 'Save',
    'コピー': 'Copy',
    '📋 コピー': '📋 Copy',
    'コピーしました！': 'Copied!',
    'ログイン': 'Log in',
    'ログアウト': 'Log out',
    'マイページ': 'My Page',
    'マイリスト': 'My List',
    'フラッシュカード': 'Flashcards',
    '🎴 フラッシュカード': '🎴 Flashcards',
    'JLPT実戦練習': 'JLPT Practice',
    '読み込み中...': 'Loading...',
    '問題を読み込み中...': 'Loading questions...',
    'シャッフル': 'Shuffle',
    'ふりがな': 'Furigana',
    'ふりがな ON': 'Furigana ON',
    'ふりがな OFF': 'Furigana OFF',
    'ふりがな: ON': 'Furigana: ON',
    'ふりがな: OFF': 'Furigana: OFF',
    '自動再生': 'Auto-play',
    'あとで復習': 'Review later',
    '覚えた': 'Learned',
    'あとで先生に聞く': 'Ask Teacher',
    '先生に聞く': 'Ask Teacher',
    '⭐ マイリストに追加': '⭐ Add to My List',
    '⭐ マイリストに保存': '⭐ Save to My List',
    '🔖 マイリストに保存': '🔖 Save to My List',
    'マイリストに保存しました！': 'Saved to My List!',
    'すべて': 'All',
    '全問': 'All Qs',
    '正解！': 'Correct!',
    '✓ 正解！': '✓ Correct!',
    '正解': 'Correct',
    '不正解': 'Incorrect',
    '不正解…': 'Incorrect…',
    '✕ 不正解': '✕ Incorrect',

    // dictionary.html
    '多言語辞書データを読み込んでいます…': 'Loading multilingual dictionary…',
    '日本語多言語辞書 Multilingual Dictionary': 'Multilingual Japanese Dictionary',
    '219,000+ 語収録': '219,000+ Entries',
    'Tip: ひらがな、カタカナ、漢字、英語、中国語、フランス語、ローマ字に完全対応。右上の言語メニューから母国語を選ぶと、その1言語パックだけを軽量読込します。':
      'Tip: Search in Hiragana, Katakana, Kanji, Romaji, English, Chinese, or French. Pick your native language at the top right to load its translation pack.',
    'JMdict全219,330語（466,840表記）対応': '219,330 JMdict Headwords (466,840 Forms)',
    '日本語多言語辞書（11言語対応）': 'Multilingual Japanese Dictionary (11 Languages)',
    'JMdict全219,330語（466,840表記）を軽量分割搭載した11言語対応の日本語辞書です。':
      'Fast, 11-language Japanese dictionary powered by all 219,330 JMdict headwords.',
    '未登録の新語を調べた場合も、安全フィルター確認後に自動でアプリ内蔵辞書へ追加します！':
      'New words you look up are verified and automatically added to the built-in dictionary.',
    'JMdict 全219,330語': '219,330 JMdict Words',
    '中文/台/港 65,000語': 'Chinese (TW/CN/HK) 65k',
    '仏/西/独 40k〜129k語': 'FR / ES / DE 40k–129k',
    '韓/尼/越/泰 32k〜37k語': 'KO / ID / VI / TH 32k–37k',
    'おすすめの検索例：': 'Try searching:',
    '見つかりませんでした (No results found)': 'No results found',
    'スペルを確認するか、別の言語（日本語・英語・中国語・かな）で検索してください。':
      'Check the spelling or try searching in Japanese, English, Romaji, or another language.',
    'Googleで検索': 'Search on Google',
    'さらに読み込む Load more ↓': 'Load more ↓',
    '母国語訳': 'Native Meaning',
    '発音を聴く Listen': 'Listen',
    '☆ マイリストに保存': '☆ Save to My List',
    '★ マイリストから解除': '★ Saved in My List',
    '見つかった場合は、自動的にこのアプリの辞書へ追加します。': 'If found, it will be automatically added to the built-in dictionary.',

    // business_keigo.html
    'ビジネス敬語 実践トレーニング': 'Business Keigo Training',
    '敬語変換早見表・全204選検索': 'Keigo Quick Reference (204 Phrases)',
    '練習モードを選んでください（基礎 → 4択 → 実践アウトプット）': 'Choose a Practice Mode (Basics → Quiz → Output)',
    'STEP 1 · 基礎': 'STEP 1 · Basics',
    'STEP 2 · 中級': 'STEP 2 · Quiz',
    'STEP 3 · 実践': 'STEP 3 · Output',
    '選択中': 'Active',
    '切替': 'Select',
    '表・日常': 'Front: Casual',
    '裏・敬語': 'Back: Keigo',
    '場面発話': 'Roleplay',
    'メール作成': 'Email Writing',
    '分野（3冊）：': 'Category (3 Books):',
    '分野：': 'Category:',
    'すべて（351問）': 'All (351 Qs)',
    '目上の人と会話（127問）': 'Conversation (127 Qs)',
    'ビジネスメール（114問）': 'Business Emails (114 Qs)',
    '電話・接客（110問）': 'Phone & Service (110 Qs)',
    '表：カジュアル → 裏：敬語': 'Front: Casual → Back: Keigo',
    '表：敬語 → 裏：カジュアル': 'Front: Keigo → Back: Casual',
    '問題セット：': 'Quiz Set:',
    '厳選トラップ問題（28問）': 'Tricky Traps (28 Qs)',
    '3冊まるごと4択（351問）': 'Full 3-Book Quiz (351 Qs)',
    '会話（127+）': 'Conversation (127+)',
    '電話・接客（110+）': 'Phone & Service (110+)',
    'メール（114+）': 'Emails (114+)',
    '全 379 問': '379 Questions',
    '全 231 問': '231 Exercises',
    '← 前のカード': '← Prev Card',
    '次のカード →': 'Next Card →',
    '答えを見る': 'Show Answer',
    '次の問題へ →': 'Next Question →',
    '← 前の問題へ': '← Previous',
    '← 前に戻る': '← Previous',
    '次へ行く →': 'Next →',
    '次の問題へ進む [Enter] →': 'Next Question [Enter] →',

    // jlpt_practice.html & jlpt_vocab.html
    'JLPT 対策センター': 'JLPT Practice Center',
    '日本語能力試験 N1〜N5（全5,807問・全10,827語）': 'JLPT N1–N5 (5,807 Questions · 10,827 Words)',
    '日本語能力試験 N1〜N5（フラッシュカード 10,827語・文法テキスト 612項目）': 'JLPT N1–N5 (10,827 Flashcards · 612 Grammar Points)',
    '準備中': 'Coming Soon',
    '先生限定': 'Teacher Only',
    '覚える': 'Memorize',
    '練習する': 'Practice',
    '実力を試す': 'Test Yourself',
    '文法テキスト': 'Grammar Textbook',
    '穴埋め問題（語彙）': 'Vocabulary Fill-in-the-Blank',
    '穴埋め問題（文法）': 'Grammar Fill-in-the-Blank',
    '読解': 'Reading',
    '聴解': 'Listening',
    '瞬間スピーキング': 'Instant Speaking',
    '模擬試験': 'Mock Exams',
    '全レベル対象': 'All Levels',
    'N1 のみ': 'N1 Only',
    'N2 のみ': 'N2 Only',
    'N3 のみ': 'N3 Only',
    'N4 のみ': 'N4 Only',
    'N5 のみ': 'N5 Only',
    '次の JLPT 本試験まで': 'Next JLPT Exam in',
    '勉強方法から選ぶ': 'By Study Method',
    'レベルから選ぶ': 'By Level',
    'マイリスト演習': 'My List Practice',
    '解く →': 'Start →',
    '開く →': 'Open →',
    '五十音順 単語帳': 'Gojuon Vocabulary List',
    'N1〜N5 全10,827語彙集・検索対応': 'All 10,827 JLPT N1–N5 Words · Searchable',
    '選択肢の単語・文法の意味 ＆ 単語帳登録': 'Choice Breakdown & Save to My List',
    '（タップで意味確認・単語帳に追加）': '(Tap to view meaning or save)',
    '（タップで意味確認・マイリスト追加）': '(Tap to view meaning or save)',
    '演習完了！': 'Practice Complete!',
    '演習完了！お疲れ様でした': 'Practice Complete! Great job!',
    '🌟 素晴らしい結果です！': '🌟 Great Result!',
    'もう一度解く': 'Try Again',
    '🔄 新しくシャッフルしてもう一度解く': '🔄 Shuffle & Try Again',
    'セクション選択に戻る': 'Back to Sections',
    '演習ポータルへ戻る': 'Back to JLPT Center',
    '📋 解答・解説一覧（復習リスト）': '📋 Answer & Explanation Review',
    'JLPT単語リストを読み込んでいます…': 'Loading JLPT vocabulary list…',
    '単語リスト（五十音順）': 'Vocabulary List (Gojuon Order)',
    '五十音行:': 'Kana Row:',
    '全行 (All)': 'All Rows',
    'あいうえお順 (五十音順)': 'Gojuon Order (A–I–U–E–O)',
    '条件に一致する単語が見つかりませんでした。': 'No matching words found.',

    // jlpt_n*_vocab_cards.html
    'カテゴリ選択': 'Categories',
    'ランダム実力テスト': 'Random Quiz',
    '10・30・50問': '10 · 30 · 50 Qs',
    'このカテゴリ': 'This Category',
    '10問': '10 Qs',
    '30問': '30 Qs',
    '50問': '50 Qs',
    'テスト終了': 'End Quiz',
    '英 → 日': 'EN → JP',
    '日 → 英': 'JP → EN',
    '英語の意味 (English)': 'English Meaning',
    'タップして意味・例文を確認 ⟳': 'Tap to view meaning & example ⟳',
    '意味・解説 (Meaning)': 'Meaning',
    '実戦例文 (Example)': 'Example Sentence',
    'タップして表面に戻す': 'Tap to flip back',
    '実力テスト完了！': 'Quiz Complete!',
    '出題数': 'Questions',
    '定着率スコア': 'Mastery Score',
    'もう一度テスト': 'Retake Quiz',
    '要復習を再特訓': 'Retry Missed',
    'カード学習に戻る': 'Back to Flashcards',

    // jlpt_n*_grammar_textbook.html
    '← 前の文法': '← Prev Grammar',
    '次の文法 →': 'Next Grammar →',
    '📖 内蔵辞書（219,000語・11言語対応）': '📖 Built-in Dictionary (219,000 words · 11 languages)',

    // jlpt_n*_vocab_quiz.html & grammar_quiz.html
    '漢字の読み方（漢字読み）': 'Kanji Reading',
    '漢字の書き方（表記）': 'Kanji Writing (Orthography)',
    '語形成・接辞（接頭辞・接尾辞）': 'Word Formation & Affixes',
    '文脈規定・穴埋め': 'Context Fill-in-the-Blank',
    '類義語・言い換え表現': 'Synonyms & Paraphrasing',
    '語彙の正しい用法': 'Correct Word Usage',
    '文法形式の判断（実戦演習）': 'Grammar Form Selection',
    '漢字読み': 'Kanji Reading',
    '漢字の読み': 'Kanji Reading',
    '【 】の言葉の「読み方」を選んでください': 'Choose the correct reading for the word in [ ]',
    '【 】の言葉の「漢字」を選んでください': 'Choose the correct kanji for the word in [ ]',
    '（　）に入る最もよいものを1〜4から選んでください': 'Choose the best option (1–4) for the blank ( )',
    '問題の言葉': 'Target Word',
    '正解の言葉': 'Correct Answer',
    'ニュアンスの違い・英語直訳の注意点': 'Nuance & Translation Tips',
    '🔍 似た表現・類語とのニュアンスの違い': '🔍 Nuance Differences vs. Similar Words',
    '⚠️ 英語直訳とのズレ・学習者の注意点': '⚠️ Watch Out: Literal Translation Traps',
    '🈴 漢字の構成・読み方（音読み・訓読み・意味）': '🈴 Kanji Breakdown (On/Kun Readings & Meaning)',
    '💡 この漢字を使った単語・関連語（タップで辞書検索＆保存）': '💡 Related Words Using This Kanji (Tap to look up or save)',
    '正解の完成例文:': 'Complete Correct Sentence:',
    '💡 似ている文法・関連表現:': '💡 Similar Grammar & Related Expressions:',
    'ショートカット: [←] 前へ / [→] 次へ / [Enter] 次へ / [1]〜[4] 選択': 'Shortcuts: [←] Prev · [→]/[Enter] Next · [1]–[4] Answer',
    'ショートカット: [←] 前へ / [→] 次へ / [1]〜[4] 選択': 'Shortcuts: [←] Prev · [→] Next · [1]–[4] Answer',

    // jlpt_n*_reading.html
    '前の文章': 'Prev Passage',
    '次の文章': 'Next Passage',
    '文章タイトル': 'Passage Title',
    '文字選択で辞書検索可能': 'Highlight text to look up in dictionary',
    'ビジネス通知': 'Business Notice',

    // jlpt_n*_listening.html
    '学習するセクションを選択': 'Choose a Listening Section',
    '本番同様の全問通し演習、または苦手な分野を集中して攻略できます。':
      'Take the full exam-format listening set or focus on specific question types.',
    '本番形式 / 約60分': 'Exam Format · ~60 min',
    '本番形式 / 約50分': 'Exam Format · ~50 min',
    '本番形式 / 約40分': 'Exam Format · ~40 min',
    '本番形式 / 約35分': 'Exam Format · ~35 min',
    '本番形式 / 約30分': 'Exam Format · ~30 min',
    '演習開始 →': 'Start Practice →',
    '場面イラスト連動': 'Illustrated Scenes',
    '課題理解': 'Task-based Comprehension',
    'ポイント理解': 'Key Point Comprehension',
    '概要理解': 'General Comprehension',
    '即時応答': 'Quick Response',
    '統合理解': 'Integrated Comprehension',
    '発話表現': 'Verbal Expressions',
    '理由・条件把握': 'Reasons & Conditions',
    '主旨・テーマ把握': 'Main Idea & Theme',
    '3択・スピード応答': '3-Choice Speed Drill',
    '条件比較・最難関': 'Multi-Condition Analysis',
    '← セクション選択': '← Section List',
    '【質問】': '[Question]',
    '▼ 放送された問題文と会話台本（スクリプト）を表示': '▼ Show Audio Transcript / Script',
    '▲ 放送された問題文と会話台本（スクリプト）を隠す': '▲ Hide Audio Transcript / Script',

    // jlpt_n*_mock.html
    '本番形式': 'Exam Mode',
    '解答用紙': 'Answer Sheet',
    '採点する': 'Grade Exam',
    '① 言語知識（語彙・文法）': '1. Language Knowledge (Vocab & Grammar)',
    '② 読解': '2. Reading',
    '③ 聴解': '3. Listening',
    '復習モード': 'Review Mode',
    '採点が完了しました。解説を確認できます。': 'Grading complete. Review your explanations below.',
    '間違えた問題だけ復習': 'Review Missed Only',
    '全問解説': 'All Explanations',
    '🔖 見直し': '🔖 Flag for Review',
    '成績表を見る': 'View Score Report',
    '前の科目へ': 'Prev Section',
    '試験を提出して採点する': 'Submit & Grade Exam',
    '次の科目へ': 'Next Section',
    '番号をクリックするとその問題にジャンプします': 'Click any question number to jump directly to it.'
  };

  // Strict UI regex rules (anchored ^...$ so they NEVER corrupt Japanese prose)
  const REGEX_RULES = [
    [/^JLPT\s+(N[1-5])\s+文法マスターテキスト$/, 'JLPT $1 Grammar Textbook'],
    [/^JLPT\s+(N[1-5])\s+文法一覧$/, 'JLPT $1 Grammar List'],
    [/^(N[1-5])\s*文法$/, '$1 Grammar'],
    [/^JLPT\s+(N[1-5])\s+文字・語彙\s+穴埋めマスター$/, 'JLPT $1 Vocab Fill-in-the-Blank'],
    [/^JLPT\s+(N[1-5])\s+読解実戦道場$/, 'JLPT $1 Reading Practice'],
    [/^JLPT\s+(N[1-5])\s+聴解実戦道場$/, 'JLPT $1 Listening Practice'],
    [/^JLPT\s+(N[1-5])\s+聴解実戦道場（実戦模試\s*第(\d+)回）$/, 'JLPT $1 Listening Practice (Mock #$2)'],
    [/^(N[1-5])\s+レベル$/, 'JLPT $1'],
    [/^(N[1-5])\s+模試$/, '$1 Mock'],
    [/^(N[1-5])\s+実戦模擬試験\s*\(全(\d+)回\)$/, '$1 Mock Exams ($2 Sets)'],
    [/^実戦模擬試験\s*第(\d+)回$/, 'Mock Exam #$1'],
    [/^実戦模試\s*第(\d+)回$/, 'Mock Test #$1'],
    [/^第(\d+)回\s*\(本番実戦\)$/, 'Test #$1 (Full Exam)'],
    [/^本番形式\s*全([\d,]+)問（言語知識・読解\s*(\d+)分\s*\/\s*聴解\s*(\d+)分）$/, 'Full Format · $1 Qs (Lang & Reading $2m / Listening $3m)'],
    [/^全([\d,]+)項目$/, '$1 Grammar Points'],
    [/^全([\d,]+)語$/, 'All $1 Words'],
    [/^全([\d,]+)問$/, 'All $1 Qs'],
    [/^全([\d,]+)問\s*実戦模試フルセット$/, 'Full Listening Mock ($1 Qs)'],
    [/^全([\d,]+)文法（全([\d,]+)問）$/, '$1 Grammar Points ($2 Qs)'],
    [/^全カテゴリー対象（全([\d,]+)問）$/, 'All Categories ($1 Qs)'],
    [/^カテゴリを選択\s*\(全(\d+)カテゴリ\)$/, 'Select Category ($1 Categories)'],
    [/^第\s*(\d+)\s*課$/, 'Lesson $1'],
    [/^文法\s*#(\d+)$/, 'Grammar #$1'],
    [/^問題\s*(\d+)\s*\/\s*([\d,]+)$/, 'Q $1 / $2'],
    [/^第\s*(\d+)\s*問\s*\/\s*([\d,]+)\s*問$/, 'Q $1 / $2'],
    [/^問\s*(\d+)\s*\/\s*(\d+)$/, 'Q $1 / $2'],
    [/^問\s*(\d+)〜(\d+)\s*\/\s*(\d+)$/, 'Q $1–$2 / $3'],
    [/^正解率:\s*(\d+%)\s*\((\d+)\s*\/\s*(\d+)\)$/, 'Accuracy: $1 ($2 / $3)'],
    [/^正解:\s*(\d+)\s*\/\s*(\d+)\s*\((\d+%)\)$/, 'Correct: $1 / $2 ($3)'],
    [/^正解：(\d+)番$/, 'Answer: #$1'],
    [/^(\d+)問中\s*(\d+)問正解$/, '$2 / $1 Correct'],
    [/^(\d+)問に挑戦$/, 'Start $1 Qs'],
    [/^問題(\d+)\s*\(全(\d+)問\)$/, 'Part $1 ($2 Qs)'],
    [/^問題(\d+)\s+課題理解\s*\((\d+)問\)$/, 'Part $1: Task ($2 Qs)'],
    [/^問題(\d+)\s+ポイント理解\s*\((\d+)問\)$/, 'Part $1: Key Point ($2 Qs)'],
    [/^問題(\d+)\s+概要理解\s*\((\d+)問\)$/, 'Part $1: General ($2 Qs)'],
    [/^問題(\d+)\s+即時応答\s*\((\d+)問\)$/, 'Part $1: Quick Response ($2 Qs)'],
    [/^問題(\d+)\s+統合理解\s*\((\d+)問\)$/, 'Part $1: Integrated ($2 Qs)'],
    [/^問題(\d+)\s+発話表現\s*\((\d+)問\)$/, 'Part $1: Expressions ($2 Qs)'],
    [/^問題(\d+)\s+短文読解$/, 'Part $1: Short Passage'],
    [/^問題(\d+)\s+中文読解$/, 'Part $1: Medium Passage'],
    [/^問題(\d+)\s+長文読解$/, 'Part $1: Long Passage'],
    [/^問題(\d+)\s+統合理解$/, 'Part $1: Comparison'],
    [/^問題(\d+)\s+情報検索$/, 'Part $1: Information Retrieval'],
    [/^目安：(.+)分$/, 'Est. $1 min'],
    [/^本文の重要(N[1-5])語彙・表現ミニ辞典$/, 'Key $1 Vocabulary in This Passage'],
    [/^ランダムテスト中\s*\((\d+)\s*\/\s*(\d+)問\)$/, 'Random Quiz ($1 / $2 Qs)'],
    [/^覚えた\s*(\d+)\s*\/\s*(\d+)回答$/, 'Learned $1 / $2 answered'],
    [/^全(\d+)問の自己判定が完了しました$/, 'Completed all $1 self-check cards'],
    [/^検索結果:\s*([\d,]+)\s*件$/, 'Results: $1'],
    [/^🔖\s*マイリスト:\s*([\d,]+)語$/, '🔖 My List: $1'],
    [/^(\d+)\/(\d+)\s*解答$/, '$1/$2 answered'],
    [/^マークシート解答用紙（全([\d,]+)問）$/, 'Answer Sheet ($1 Questions)'],
    [/^\((\d+)問\)$/, '($1 Qs)'],
    [/^\((\d+)問\s*\/\s*①②計(\d+)分\)$/, '($1 Qs · $2 min total)'],
    [/^\((\d+)問\s*\/\s*(\d+)分\)$/, '($1 Qs · $2 min)'],
    [/^①\s*言語知識（文字・語彙・文法）\s*\(問(\d+)〜問(\d+)\)$/, '1. Language Knowledge (Q$1–Q$2)'],
    [/^②\s*読解\s*\(問(\d+)〜問(\d+)\)$/, '2. Reading (Q$1–Q$2)'],
    [/^③\s*聴解\s*\(問(\d+)〜問(\d+)\)$/, '3. Listening (Q$1–Q$2)'],
    [/^全(\d+)文章・全(\d+)問\s*総合実戦模試.*$/, '$1 Passages · $2 Questions Full Reading Practice'],
    [/^場面イラスト・音声連動出題.*$/, 'Illustrated Audio Listening Drills (All 5 Exam Sections)'],
    [/^JLPT\s+(N[1-5])\s+読解実戦道場\s*—.*$/, 'JLPT $1 Reading Practice — Original Pedagogical Passages & Multilingual Explanations'],
    [/^Googleで「(.+)」を検索$/, 'Search "$1" on Google'],
    [/^🔍\s*「(.+)」をオンライン辞書で検索中…$/, '🔍 Searching online dictionary for "$1"…'],
    [/^表示:\s*(.+)$/, 'Display: $1']
  ];

  const PLACEHOLDER_MAP = {
    '検索...': 'Search...',
    '辞書で別の言葉を検索...': 'Look up another word...',
    '単語・漢字・ひらがなで辞書検索...': 'Search dictionary (Kanji, Kana, English)...',
    '日本語・英語・中文・Français・かな・ローマ字で検索… (例: 食べる / eat / 吃饭 / manger)':
      'Search in Japanese, English, Romaji, Chinese, or French… (e.g. 食べる / eat / taberu)',
    'このレベル内で検索… (例: 食べる / eat / たべる)': 'Search in this level… (e.g. 食べる / eat / taberu)',
    '🔍 状況や言葉で検索（例：電話、二重敬語、ご覧、了解、ご査収...）':
      '🔍 Search by situation or phrase (e.g. phone, email, ご覧, 了解...)',
    '全5,807問（N5〜N1 語彙・文法）から単語・漢字・文法表現をリアルタイム検索...（例：敬語、大切、〜わけにはいかない）':
      'Search across all 5,807 JLPT N5–N1 questions (e.g. 敬語, 大切, わけにはいかない)...'
  };

  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE', 'RUBY', 'RT', 'RP']);
  const SKIP_ANCESTOR_SEL = [
    '#cardWord', '#frontWord', '#backWord', '#cardExample', '#cardExampleJa', '#cardReading',
    '#wordText', '#readingText', '#exampleJa', '#modal-word', '#modal-examples',
    '#words-render', '#questionSentence', '#choicesGrid', '#readQuestionWord', '#readQuestionKana',
    '#readAnswerWord', '#kanjiCardsGrid', '#sentenceJp', '#expFullSentence', '#modalDictResultContent',
    '#copySnackWord', '#lessonCardContainer', '#tb-dict-body', '#sidebarCatsList',
    '#step1-card-mount', '#ref-search-list',
    '.passage-body', '.passage-content', '.script-panel', '.choice-card', '.option-text',
    '.jp-sentence', '.example-jp', '.example-ja', '#q-sentence', '#question-sentence',
    '.vocab-word-main', '.word-head', '.entry-word', '.entry-kanji', '.entry-reading',
    '.dict-word', '.dict-kanji', '.dict-reading', '.result-word', '.kanji-word',
    '[data-no-ui-i18n]'
  ].join(',');

  function translateText(raw) {
    if (!raw || !/[ぁ-んァ-ヶ一-龥]/.test(raw)) return null;
    const trimmed = raw.replace(/\s+/g, ' ').trim();
    if (!trimmed) return null;
    if (Object.prototype.hasOwnProperty.call(EXACT, trimmed)) {
      return raw.replace(trimmed, EXACT[trimmed]);
    }
    for (let i = 0; i < REGEX_RULES.length; i++) {
      const [rx, rep] = REGEX_RULES[i];
      if (rx.test(trimmed)) {
        const out = trimmed.replace(rx, rep);
        if (out !== trimmed) return out;
      }
    }
    return null;
  }

  function translatePlaceholder(ph) {
    if (!ph) return null;
    if (PLACEHOLDER_MAP[ph]) return PLACEHOLDER_MAP[ph];
    const m = ph.match(/^(N[1-5])文法を検索/);
    if (m) return `Search ${m[1]} grammar (name, meaning, reading)...`;
    return null;
  }

  let _applying = false;
  let _timer = null;

  function applyTree(root) {
    if (!root || _applying) return;
    _applying = true;
    try {
      const en = isEnglishUi();

      // Update document.title once if matched
      if (root === document.body || root === document) {
        if (en) {
          if (!document.__hakuOrigTitle) document.__hakuOrigTitle = document.title;
          const t = document.__hakuOrigTitle || '';
          let nextT = null;
          if (/^Japanese Dictionary/.test(t)) nextT = 'Japanese Multilingual Dictionary';
          else if (/ビジネス敬語/.test(t)) nextT = 'Business Keigo Training — 3-Step Practice';
          else if (/JLPT 実戦練習センター/.test(t)) nextT = 'JLPT Practice Center — N5–N1 Study Hub';
          else if (/JLPT 単語リスト/.test(t)) nextT = 'JLPT Vocabulary List — Gojuon Order';
          else {
            const m = t.match(/JLPT\s+(N[1-5])\s+(文字・語彙\s+マスター|文法マスターテキスト|文字・語彙\s+穴埋め|文法穴埋め|読解|聴解|実戦模擬試験)/);
            if (m) {
              const map = {
                '文字・語彙 マスター': 'Vocabulary Flashcards',
                '文法マスターテキスト': 'Grammar Textbook',
                '文字・語彙 穴埋め': 'Vocabulary Fill-in-the-Blank',
                '文法穴埋め': 'Grammar Fill-in-the-Blank',
                '読解': 'Reading Practice',
                '聴解': 'Listening Practice',
                '実戦模擬試験': 'Mock Exam'
              };
              nextT = `JLPT ${m[1]} ${map[m[2]] || 'Practice'}`;
            }
          }
          if (nextT && document.title !== nextT) document.title = nextT;
        } else if (document.__hakuOrigTitle && document.title !== document.__hakuOrigTitle) {
          document.title = document.__hakuOrigTitle;
        }
      }

      // Dedicated safe ID targets (avoids touching short Japanese words elsewhere)
      const cdPre = document.getElementById('jlpt-countdown-prefix');
      const cdUnit = document.getElementById('jlpt-countdown-unit');
      if (cdPre) cdPre.textContent = en ? '' : 'あと';
      if (cdUnit) cdUnit.textContent = en ? 'days left' : '日';

      // Placeholders
      const inputs = (root.querySelectorAll ? root.querySelectorAll('input[placeholder]') : []);
      inputs.forEach(inp => {
        if (en) {
          if (!inp.dataset.hakuOrigPh) inp.dataset.hakuOrigPh = inp.getAttribute('placeholder') || '';
          const nextPh = translatePlaceholder(inp.dataset.hakuOrigPh);
          if (nextPh && inp.placeholder !== nextPh) inp.placeholder = nextPh;
        } else if (inp.dataset.hakuOrigPh && inp.placeholder !== inp.dataset.hakuOrigPh) {
          inp.placeholder = inp.dataset.hakuOrigPh;
        }
      });

      // Text nodes
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        if (!parent || SKIP_TAGS.has(parent.tagName)) continue;
        if (parent.closest && parent.closest(SKIP_ANCESTOR_SEL)) continue;

        if (en) {
          const orig = (node.__hakuOrigJa !== undefined) ? node.__hakuOrigJa : node.nodeValue;
          const translated = translateText(orig);
          if (translated !== null) {
            if (node.__hakuOrigJa === undefined) node.__hakuOrigJa = node.nodeValue;
            if (node.nodeValue !== translated) node.nodeValue = translated;
          }
        } else if (node.__hakuOrigJa !== undefined) {
          if (node.nodeValue !== node.__hakuOrigJa) node.nodeValue = node.__hakuOrigJa;
        }
      }
    } finally {
      _applying = false;
    }
  }

  function scheduleApply() {
    if (_timer) return;
    _timer = setTimeout(() => {
      _timer = null;
      if (document.body) applyTree(document.body);
    }, 35);
  }

  function start() {
    if (!document.body) return;
    syncPrivateAccessGate();
    syncGrammarTextbookQuizCtas();
    applyTree(document.body);
    try {
      const obs = new MutationObserver(() => {
        if (!_applying) {
          syncGrammarTextbookQuizCtas();
          scheduleApply();
        }
      });
      obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) {}
  }

  // Enforce private access gate as early as possible
  syncPrivateAccessGate();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  window.addEventListener('haku-ui-lang-changed', () => {
    syncPrivateAccessGate();
    syncGrammarTextbookQuizCtas();
    if (document.body) applyTree(document.body);
  });
  window.addEventListener('haku-auth-synced', () => {
    syncPrivateAccessGate();
    syncGrammarTextbookQuizCtas();
    if (document.body) applyTree(document.body);
  });
  window.addEventListener('storage', (ev) => {
    if (ev && (ev.key === 'haku_ui_lang' || ev.key === 'haku_teacher_ui_lang' || ev.key === 'haku_teacher_preview_mode' || ev.key === 'haku_teacher_student_view_mode' || ev.key === 'haku_teacher_session')) {
      syncPrivateAccessGate();
      syncGrammarTextbookQuizCtas();
      if (document.body) applyTree(document.body);
    }
  });

  window.TabitoAccessGate = {
    isTeacherActive,
    detectPrivatePageKind,
    sync: () => {
      const locked = syncPrivateAccessGate();
      syncGrammarTextbookQuizCtas();
      return locked;
    }
  };

  window.StudentUiI18n = {
    isEnglishUi,
    apply: () => {
      syncPrivateAccessGate();
      syncGrammarTextbookQuizCtas();
      return document.body && applyTree(document.body);
    }
  };
})();
