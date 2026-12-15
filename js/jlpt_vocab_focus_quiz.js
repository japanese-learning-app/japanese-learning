/**
 * JLPT N1-N5 Vocab Flashcards — 2-Step Focus 4-Choice Quiz Engine (FIX-126)
 * Unified with index.html (FIX-125):
 *   - Step 1: Clean Setup (1. Quiz Type / 2. Scope / 3. Question Count + Hint & Furigana switches)
 *   - Step 2: Distraction-free Focus Quiz (Yu Gothic 500-600 weights, zero emojis,
 *             pastel mint green #EDF8F4 / soft sakura pink #FDF5F7, white-bg navy Next button,
 *             ruby above kanji + 1-tap ON/OFF, all-4 meanings & audio after answering,
 *             [例文] + target underline + [🔊] + [訳 ∨] bar, 1-screen mobile layout)
 */
(function () {
  if (window.__jlptFocusQuizLoaded) return;
  window.__jlptFocusQuizLoaded = true;

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escRegex(s) {
    return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function sanitizeRubyHtml(str) {
    if (!str) return '';
    if (/<ruby\b/i.test(str)) {
      return String(str).replace(/<(?!\/?(?:ruby|rt|rp|br)\b)[^>]+>/gi, '');
    }
    return escHtml(str);
  }

  function buildRubyWord(item) {
    if (!item) return '';
    const word = String(item.word || '').trim();
    const reading = String(item.reading || '').replace(/（する）|\(する\)/g, '').trim();
    if (item.ruby && /<ruby\b/i.test(item.ruby)) {
      return sanitizeRubyHtml(item.ruby);
    }
    const hasKanji = /[\u4e00-\u9faf\u3400-\u4dbf]/.test(word);
    if (!hasKanji || !reading || reading === word) return escHtml(word);

    // Handle multi-part paired words (e.g. "合う・合います" / "あう・あいます")
    if (/[・\/／、]/.test(word)) {
      const wordParts = word.split(/([・\/／、])/);
      const wordTokens = wordParts.filter((_, idx) => idx % 2 === 0);
      const readTokens = reading.split(/[・\/／、,]/).map(s => s.trim()).filter(Boolean);
      if (wordTokens.length > 1 && wordTokens.length === readTokens.length && wordTokens.every(t => t.trim().length > 0)) {
        let tokenIdx = 0;
        return wordParts.map((part, idx) => {
          if (idx % 2 === 1) return escHtml(part);
          const leadSpace = (part.match(/^\s*/) || [''])[0];
          const trailSpace = (part.match(/\s*$/) || [''])[0];
          const segWord = part.trim();
          const segRead = readTokens[tokenIdx++] || '';
          return `${escHtml(leadSpace)}${buildRubyWord({ word: segWord, reading: segRead })}${escHtml(trailSpace)}`;
        }).join('');
      }
    }

    const cleanRead = reading.split(/[\/／・、,]/)[0].replace(/[（）()\[\]【】\s]/g, '').trim();
    if (!cleanRead || cleanRead === word) return escHtml(word);

    const punctEndMatch = word.match(/([？?！!。、.,・〜~]+)$/);
    const trailingPunct = punctEndMatch ? punctEndMatch[1] : '';
    const coreWord = trailingPunct ? word.slice(0, -trailingPunct.length) : word;
    const coreRead = cleanRead.replace(/[？?！!。、.,・〜~]+$/g, '');
    if (!coreRead) return escHtml(word);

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
      return `<ruby>${escHtml(coreWord)}<rt>${escHtml(coreRead)}</rt></ruby>${escHtml(trailingPunct)}`;
    }
    return `${escHtml(prefix)}<ruby>${escHtml(kanjiCore)}<rt>${escHtml(readCore)}</rt></ruby>${escHtml(suffix)}${escHtml(trailingPunct)}`;
  }

  function highlightTargetInExample(exHtml, rawWord) {
    if (!exHtml) return '';
    const safeHtml = sanitizeRubyHtml(exHtml);
    if (!rawWord) return safeHtml;
    const cleanTarget = String(rawWord).replace(/<rt>[^<]*<\/rt>/gi, '').replace(/<\/?ruby>/gi, '').replace(/[？?！!。、]/g, '').trim();
    if (!cleanTarget) return safeHtml;

    const rubyRe = new RegExp(`(<ruby>${escRegex(cleanTarget)}<rt>[^<]*<\\/rt><\\/ruby>)`);
    if (rubyRe.test(safeHtml)) {
      return safeHtml.replace(rubyRe, '<span class="jfq-target-underline">$1</span>');
    }

    const parts = safeHtml.split(/(<[^>]+>)/g);
    let done = false;
    let inRt = false;
    return parts.map(part => {
      if (part.startsWith('<')) {
        if (/^<rt\b/i.test(part)) inRt = true;
        else if (/^<\/rt>/i.test(part)) inRt = false;
        return part;
      }
      if (!done && !inRt && part.includes(cleanTarget)) {
        done = true;
        return part.replace(cleanTarget, `<span class="jfq-target-underline">${cleanTarget}</span>`);
      }
      return part;
    }).join('');
  }

  function maskTargetInExample(exHtml, rawWord) {
    if (!exHtml) return '';
    const safeHtml = sanitizeRubyHtml(exHtml);
    const cleanTarget = String(rawWord || '').replace(/<rt>[^<]*<\/rt>/gi, '').replace(/<\/?ruby>/gi, '').trim();
    if (!cleanTarget) return safeHtml;
    const slot = '<span class="jfq-blank-slot">［ ？ ］</span>';

    const rubyRe = new RegExp(`<ruby>${escRegex(cleanTarget)}<rt>[^<]*<\\/rt><\\/ruby>`, 'g');
    if (rubyRe.test(safeHtml)) {
      return safeHtml.replace(rubyRe, slot);
    }

    const parts = safeHtml.split(/(<[^>]+>)/g);
    let masked = false;
    let inRt = false;
    const out = parts.map(part => {
      if (part.startsWith('<')) {
        if (/^<rt\b/i.test(part)) inRt = true;
        else if (/^<\/rt>/i.test(part)) inRt = false;
        return part;
      }
      if (!masked && !inRt && part.includes(cleanTarget)) {
        masked = true;
        return part.replace(cleanTarget, slot);
      }
      return part;
    }).join('');
    return masked ? out : safeHtml;
  }

  function shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function injectStyles() {
    if (document.getElementById('jfq-styles')) return;
    const st = document.createElement('style');
    st.id = 'jfq-styles';
    st.textContent = `
      #jlptFocusQuizHost {
        font-family: 'Inter', "Yu Gothic", YuGothic, "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif;
      }
      #jlptFocusQuizHost ruby { ruby-align: center; ruby-position: over; }
      #jlptFocusQuizHost ruby rt {
        font-size: 0.54em;
        font-weight: 500;
        color: #4D648D;
        letter-spacing: 0.01em;
        line-height: 1.05;
        transform: translateY(-1px);
      }
      body.furigana-off #jlptFocusQuizHost rt { display: none !important; }
      #jlptFocusQuizHost .jfq-target-underline {
        border-bottom: 2px solid #D87A8E;
        padding-bottom: 1px;
        font-weight: 700;
      }
      #jlptFocusQuizHost .jfq-blank-slot {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0 8px;
        margin: 0 3px;
        border-radius: 7px;
        background: #EEF2F8;
        border: 1.5px dashed #4D648D;
        color: #283655;
        font-weight: 700;
        font-size: 0.88em;
        line-height: 1.4;
      }
      @keyframes jfqFadeSoft {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .jfq-animate-soft { animation: jfqFadeSoft 0.18s ease-out forwards; }
    `;
    document.head.appendChild(st);
  }

  function svgIcon(name, cls) {
    const c = cls || 'w-4 h-4';
    const map = {
      x: '<path d="M18 6L6 18"/><path d="M6 6l12 12"/>',
      arrowL: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
      arrowR: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
      check: '<polyline points="20 6 9 17 4 12"/>',
      vol: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
      chevDown: '<polyline points="6 9 12 15 18 9"/>'
    };
    return `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${map[name] || ''}</svg>`;
  }

  const qState = {
    open: false,
    step: 'setup', // 'setup' | 'session' | 'finished'
    quizType: 'vocab', // 'vocab' | 'fillblank'
    scope: 'all', // 'all' | 'category' | 'mylist'
    count: 10,
    showHint: localStorage.getItem('jlpt_focus_quiz_hint') !== '0',
    pool: [],
    idx: 0,
    score: 0,
    wrongItems: [],
    answered: false,
    currentItem: null
  };

  function getBridge() {
    return window._jlptFcQuizBridge || null;
  }

  function ensureHostMounted() {
    injectStyles();
    let host = document.getElementById('jlptFocusQuizHost');
    if (host) return host;

    const mainEl = document.querySelector('main');
    if (!mainEl) return null;

    host = document.createElement('div');
    host.id = 'jlptFocusQuizHost';
    host.className = 'hidden max-w-2xl mx-auto w-full flex-col select-text';
    host.innerHTML = `
      <!-- STEP 1: SETUP PANEL -->
      <div id="jlptQuizSetupPanel" class="bg-white rounded-2xl border border-[#D9DFEA] shadow-[0_6px_24px_rgba(40,54,85,0.05)] p-4 sm:p-7 space-y-3.5 sm:space-y-5">
        <div class="pb-2.5 sm:pb-3.5 border-b border-[#EDF1F7] flex items-center justify-between gap-2">
          <div class="min-w-0">
            <span id="jfqSetupScopeBadge" class="inline-block px-2.5 py-0.5 rounded-md text-[11px] font-semibold text-[#283655] bg-[#EEF2F8] truncate max-w-full">JLPT 単語</span>
            <h2 class="text-base sm:text-lg font-bold mt-1.5 sm:mt-2 text-[#1E1F26]">テスト設定</h2>
          </div>
          <button id="jfqBtnBackToCards" type="button" class="px-3 py-1.5 rounded-xl bg-white hover:bg-[#EEF2F8] border border-[#D9DFEA] text-[#283655] text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition cursor-pointer">
            ${svgIcon('arrowL', 'w-3.5 h-3.5')}
            <span>カードに戻る</span>
          </button>
        </div>

        <!-- 1. テストの種類 -->
        <div class="space-y-1.5 sm:space-y-2">
          <div class="flex items-center gap-2">
            <span class="w-5 h-5 rounded-full bg-[#283655] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">1</span>
            <span class="text-xs font-semibold text-[#1E1F26]">テストの種類</span>
          </div>
          <div class="grid grid-cols-2 gap-2 sm:gap-2.5">
            <button id="jfqModeVocab" type="button" class="p-2.5 sm:p-3 rounded-xl border text-left transition cursor-pointer">
              <div class="text-xs sm:text-sm font-semibold text-[#1E1F26]">単語クイズ</div>
              <div class="text-[11px] text-[#64748B] mt-0.5">4択で意味を確認</div>
            </button>
            <button id="jfqModeFill" type="button" class="p-2.5 sm:p-3 rounded-xl border text-left transition cursor-pointer">
              <div class="text-xs sm:text-sm font-semibold text-[#1E1F26]">例文穴埋め</div>
              <div class="text-[11px] text-[#64748B] mt-0.5">文脈から言葉を選ぶ</div>
            </button>
          </div>
        </div>

        <!-- 2. 出題範囲 -->
        <div class="space-y-1.5 sm:space-y-2">
          <div class="flex items-center gap-2">
            <span class="w-5 h-5 rounded-full bg-[#283655] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">2</span>
            <span class="text-xs font-semibold text-[#1E1F26]">出題範囲</span>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <button id="jfqScopeCat" type="button" class="py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-xl border text-center transition cursor-pointer">
              <div class="text-xs font-semibold text-[#1E1F26] truncate">このカテゴリ</div>
              <div id="jfqScopeCatCount" class="text-[11px] text-[#64748B] mt-0.5 tabular-nums">—</div>
            </button>
            <button id="jfqScopeMylist" type="button" class="py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-xl border text-center transition cursor-pointer">
              <div class="text-xs font-semibold text-[#1E1F26] truncate">マイリスト</div>
              <div id="jfqScopeMylistCount" class="text-[11px] text-[#64748B] mt-0.5 tabular-nums">—</div>
            </button>
            <button id="jfqScopeAll" type="button" class="py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-xl border text-center transition cursor-pointer">
              <div class="text-xs font-semibold text-[#1E1F26] truncate">全単語</div>
              <div id="jfqScopeAllCount" class="text-[11px] text-[#64748B] mt-0.5 tabular-nums">—</div>
            </button>
          </div>
        </div>

        <!-- 3. 問題数 -->
        <div class="space-y-1.5 sm:space-y-2">
          <div class="flex items-center gap-2">
            <span class="w-5 h-5 rounded-full bg-[#283655] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">3</span>
            <span class="text-xs font-semibold text-[#1E1F26]">問題数</span>
          </div>
          <div class="grid grid-cols-4 gap-2" id="jfqCountGroup">
            <button type="button" data-jfq-count="10" class="jfq-count-btn py-2 sm:py-2.5 px-1.5 rounded-xl border text-xs sm:text-sm font-semibold text-center transition cursor-pointer">10問</button>
            <button type="button" data-jfq-count="20" class="jfq-count-btn py-2 sm:py-2.5 px-1.5 rounded-xl border text-xs sm:text-sm font-semibold text-center transition cursor-pointer">20問</button>
            <button type="button" data-jfq-count="30" class="jfq-count-btn py-2 sm:py-2.5 px-1.5 rounded-xl border text-xs sm:text-sm font-semibold text-center transition cursor-pointer">30問</button>
            <button type="button" data-jfq-count="50" class="jfq-count-btn py-2 sm:py-2.5 px-1.5 rounded-xl border text-xs sm:text-sm font-semibold text-center transition cursor-pointer">50問</button>
          </div>
        </div>

        <!-- Support Toggles -->
        <div class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2] text-xs">
          <button id="jfqBtnHintToggle" type="button" class="inline-flex items-center gap-2 font-medium text-[#1E1F26] cursor-pointer">
            <span id="jfqHintDot" class="w-2 h-2 rounded-full bg-[#5FA894] inline-block shrink-0"></span>
            <span>ヒント表示</span>
            <span id="jfqHintState" class="text-[11px] font-semibold text-[#2F7D69]">ON</span>
          </button>
          <button id="jfqSetupFuriBtn" type="button" class="inline-flex items-center gap-2 font-medium text-[#1E1F26] cursor-pointer">
            <span>ふりがな</span>
            <span id="jfqSetupFuriTrack" class="toggle-pill-track is-on" style="width:34px;height:20px;">
              <span class="toggle-pill-thumb" style="top:2px;width:16px;height:16px;"></span>
            </span>
          </button>
        </div>

        <button id="jfqBtnStart" type="button" class="w-full py-3 sm:py-3.5 rounded-xl bg-[#283655] hover:bg-[#1E1F26] text-white font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]">
          <span id="jfqBtnStartLabel">スタート（10問）</span>
          ${svgIcon('arrowR', 'w-4 h-4')}
        </button>
      </div>

      <!-- STEP 2: DISTRACTION-FREE FOCUS QUIZ SESSION -->
      <div id="jlptQuizSessionPanel" class="hidden flex-col gap-2.5 sm:gap-4">
        <!-- Slim Focus Top Bar -->
        <div class="bg-white rounded-2xl border border-[#D9DFEA] px-3 sm:px-4 h-11 sm:h-13 flex items-center gap-2.5 sm:gap-3.5 shadow-[0_2px_8px_rgba(40,54,85,0.03)]">
          <button id="jfqBtnBackSetup" type="button" class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg border border-[#D9DFEA] bg-white hover:bg-[#EEF2F8] text-[#4D648D] flex items-center justify-center shrink-0 transition cursor-pointer" title="設定に戻る" aria-label="設定に戻る">
            ${svgIcon('x', 'w-3.5 h-3.5 sm:w-4 sm:h-4')}
          </button>
          <div class="flex-1 flex flex-col gap-1 min-w-0">
            <div class="flex items-center justify-between text-[11px] font-medium leading-none">
              <span id="jfqSessionScopeLabel" class="text-[#4D648D] truncate">JLPT</span>
              <span id="jfqProgressCount" class="text-[#283655] font-semibold tabular-nums shrink-0 ml-2">1 / 10</span>
            </div>
            <div class="h-1.5 bg-[#E6ECF5] rounded-full overflow-hidden">
              <div id="jfqProgressBar" class="h-full bg-[#283655] rounded-full transition-all duration-300" style="width:10%;"></div>
            </div>
          </div>
          <button id="jfqSessionFuriBtn" type="button" class="h-7 sm:h-8 px-2 sm:px-2.5 rounded-xl border border-[#D9DFEA] bg-[#F5F7FA] hover:bg-[#EEF2F8] flex items-center gap-1.5 sm:gap-2 shrink-0 transition cursor-pointer" title="ふりがな ON / OFF">
            <span class="text-[11px] font-semibold text-[#1E1F26]">ふりがな</span>
            <span id="jfqSessionFuriTrack" class="toggle-pill-track is-on" style="width:34px;height:20px;">
              <span class="toggle-pill-thumb" style="top:2px;width:16px;height:16px;"></span>
            </span>
          </button>
        </div>

        <!-- Question Card -->
        <div id="jfqQuestionCard" class="bg-white rounded-2xl border border-[#D9DFEA] shadow-[0_3px_14px_rgba(40,54,85,0.04)] overflow-hidden">
          <div class="h-1 bg-[#283655]"></div>
          <div class="px-4 py-3.5 sm:px-6 sm:py-6 text-center space-y-1 sm:space-y-2 select-text">
            <span id="jfqPromptLabel" class="text-[11px] sm:text-xs text-[#64748B] font-medium block">一致する日本語を選んでください</span>
            <div id="jfqFillSentenceBox" class="hidden my-2 p-3 sm:p-3.5 bg-[#F8FAFC] border border-[#D9DFEA] rounded-xl text-left font-jp text-sm sm:text-base leading-[2.0] text-[#1E1F26]"></div>
            <div id="jfqQuestionText" class="text-xl sm:text-3xl font-bold text-[#1E1F26] tracking-tight leading-snug select-text">Question</div>
            <p id="jfqQuestionHint" class="text-[11px] sm:text-xs text-[#64748B] select-text"></p>
          </div>
        </div>

        <!-- 4 Choice Cards -->
        <div id="jfqChoicesGrid" class="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 select-text"></div>

        <!-- Quiet Skip Bar -->
        <div id="jfqPreAnswerBar" class="flex justify-end px-1">
          <button id="jfqBtnSkip" type="button" class="text-xs font-medium text-[#64748B] hover:text-[#283655] transition cursor-pointer px-2 py-1">スキップ →</button>
        </div>

        <!-- Feedback Area: Soft Result Row + White/Navy Next Button + Reference-Style Example Bar -->
        <div id="jfqFeedbackBox" class="hidden space-y-2 sm:space-y-2.5 select-text">
          <div id="jfqResultRow" class="rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 border-[1.5px] flex items-center justify-between gap-2.5 bg-[#EDF8F4] border-[#A7D7C7]">
            <div class="flex items-center gap-2 min-w-0">
              <span id="jfqResultIcon" class="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shrink-0 bg-[#5FA894] text-white"></span>
              <span id="jfqResultMsg" class="text-xs sm:text-sm font-semibold truncate text-[#256656]">正解です</span>
            </div>
            <button id="jfqBtnNext" type="button" class="px-3.5 py-1.5 sm:px-5 sm:py-2 rounded-xl bg-white hover:bg-[#EEF2F8] border border-[#C0CCE0] hover:border-[#283655] text-[#283655] font-semibold text-xs sm:text-sm shrink-0 transition flex items-center gap-1.5 shadow-[0_1px_2px_rgba(40,54,85,0.06)] cursor-pointer">
              <span>次の問題へ</span>
              ${svgIcon('arrowR', 'w-3.5 h-3.5')}
            </button>
          </div>

          <div id="jfqExampleCard" class="hidden bg-white rounded-2xl border border-[#D9DFEA] px-3 py-2.5 sm:px-4 sm:py-3">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0 flex-1">
                <span class="px-2 py-0.5 rounded-md bg-[#EEF2F8] text-[#283655] text-[11px] font-semibold shrink-0">例文</span>
                <p id="jfqExampleJa" class="text-[13px] sm:text-[15px] leading-[1.75] sm:leading-[1.95] font-medium text-[#1E1F26] min-w-0"></p>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button id="jfqBtnExSpeak" type="button" class="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F4F6FA] hover:bg-[#EEF2F8] border border-[#DCE3EE] text-[#283655] flex items-center justify-center transition cursor-pointer" title="例文を聞く">
                  ${svgIcon('vol', 'w-3.5 h-3.5 sm:w-4 sm:h-4')}
                </button>
                <button id="jfqBtnExTrans" type="button" class="h-8 px-2.5 sm:h-9 sm:px-3 rounded-xl bg-white hover:bg-[#F5F7FA] border border-[#D9DFEA] text-[#283655] text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer" aria-expanded="false">
                  <span>訳</span>
                  <span id="jfqExChev" class="inline-flex transition-transform duration-150">${svgIcon('chevDown', 'w-3.5 h-3.5')}</span>
                </button>
              </div>
            </div>
            <div id="jfqExampleTransBox" class="hidden jfq-animate-soft mt-2 pt-2 border-t border-[#EDF1F7] pl-10 sm:pl-12 text-xs sm:text-sm text-[#4D648D] font-normal"></div>
          </div>
        </div>
      </div>
    `;

    mainEl.appendChild(host);
    bindHostListeners();
    return host;
  }

  function syncFuriganaSwitches() {
    const b = getBridge();
    const isOn = b ? !!b.isFuriganaOn() : !document.body.classList.contains('furigana-off');
    ['jfqSetupFuriTrack', 'jfqSessionFuriTrack'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle('is-on', isOn);
      el.classList.toggle('is-off', !isOn);
    });
  }

  function setFlashcardArenaVisible(visible) {
    const aside = document.getElementById('desktopSidebar');
    const mainEl = document.querySelector('main');
    const fcSection = mainEl ? mainEl.querySelector('section') : null;
    if (visible) {
      if (aside) aside.style.display = '';
      if (fcSection) fcSection.style.display = '';
    } else {
      if (aside) aside.style.display = 'none';
      if (fcSection) fcSection.style.display = 'none';
    }
  }

  function getPoolForScope(scope) {
    const b = getBridge();
    if (!b) return [];
    const all = b.getAllWords() || [];
    if (scope === 'category') {
      const catId = b.getCurrentCatId();
      const filtered = all.filter(w => w.cat_id === catId);
      return filtered.length ? filtered : all;
    }
    if (scope === 'mylist') {
      return b.getStarredCards ? (b.getStarredCards() || []) : [];
    }
    return all;
  }

  function getScopeLabel(scope) {
    const b = getBridge();
    const lv = b && b.levelKey ? b.levelKey.toUpperCase() : 'JLPT';
    if (scope === 'category' && b) {
      const cats = b.getCategories() || [];
      const c = cats.find(x => x.id === b.getCurrentCatId());
      return c ? `${lv} · ${c.short || c.name}` : `${lv} · このカテゴリ`;
    }
    if (scope === 'mylist') return `${lv} · マイリスト`;
    return `${lv} · 全単語`;
  }

  function updateSetupUI() {
    const b = getBridge();
    const catPool = getPoolForScope('category');
    const myPool = getPoolForScope('mylist');
    const allPool = getPoolForScope('all');
    const activePool = getPoolForScope(qState.scope);

    const badge = document.getElementById('jfqSetupScopeBadge');
    if (badge) badge.textContent = `${getScopeLabel(qState.scope)}（${activePool.length}語）`;

    const cEl = document.getElementById('jfqScopeCatCount');
    const mEl = document.getElementById('jfqScopeMylistCount');
    const aEl = document.getElementById('jfqScopeAllCount');
    if (cEl) cEl.textContent = `${catPool.length}語`;
    if (mEl) mEl.textContent = `${myPool.length}語`;
    if (aEl) aEl.textContent = `${allPool.length}語`;

    const actMode = 'p-2.5 sm:p-3 rounded-xl border border-[#283655] bg-[#EEF2F8]/70 text-left transition cursor-pointer';
    const inactMode = 'p-2.5 sm:p-3 rounded-xl border border-[#D9DFEA] bg-white hover:border-[#94A3B8] text-left transition cursor-pointer';
    const mv = document.getElementById('jfqModeVocab');
    const mf = document.getElementById('jfqModeFill');
    if (mv) mv.className = qState.quizType === 'vocab' ? actMode : inactMode;
    if (mf) mf.className = qState.quizType === 'fillblank' ? actMode : inactMode;

    const actSc = 'py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-xl border border-[#283655] bg-[#EEF2F8]/70 text-center transition cursor-pointer';
    const inactSc = 'py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-xl border border-[#D9DFEA] bg-white hover:border-[#94A3B8] text-center transition cursor-pointer';
    const sc = document.getElementById('jfqScopeCat');
    const sm = document.getElementById('jfqScopeMylist');
    const sa = document.getElementById('jfqScopeAll');
    if (sc) sc.className = qState.scope === 'category' ? actSc : inactSc;
    if (sm) sm.className = qState.scope === 'mylist' ? actSc : inactSc;
    if (sa) sa.className = qState.scope === 'all' ? actSc : inactSc;

    document.querySelectorAll('.jfq-count-btn').forEach(btn => {
      const val = Number(btn.getAttribute('data-jfq-count')) || 10;
      btn.className = (val === qState.count)
        ? 'jfq-count-btn py-2 sm:py-2.5 px-1.5 rounded-xl border border-[#283655] bg-[#283655] text-white text-xs sm:text-sm font-semibold text-center transition cursor-pointer'
        : 'jfq-count-btn py-2 sm:py-2.5 px-1.5 rounded-xl border border-[#D9DFEA] bg-white text-[#1E1F26] hover:border-[#94A3B8] text-xs sm:text-sm font-semibold text-center transition cursor-pointer';
    });

    const hDot = document.getElementById('jfqHintDot');
    const hTxt = document.getElementById('jfqHintState');
    if (hDot) hDot.className = qState.showHint ? 'w-2 h-2 rounded-full bg-[#5FA894] inline-block shrink-0' : 'w-2 h-2 rounded-full bg-slate-300 inline-block shrink-0';
    if (hTxt) {
      hTxt.className = qState.showHint ? 'text-[11px] font-semibold text-[#2F7D69]' : 'text-[11px] font-semibold text-[#64748B]';
      hTxt.textContent = qState.showHint ? 'ON' : 'OFF';
    }

    const actual = Math.min(activePool.length, qState.count);
    const startLbl = document.getElementById('jfqBtnStartLabel');
    if (startLbl) startLbl.textContent = `スタート（${actual}問）`;

    syncFuriganaSwitches();
    if (b && b.setTestScope && (qState.scope === 'all' || qState.scope === 'category')) {
      b.setTestScope(qState.scope);
    }
  }

  function showSetupStep() {
    const host = ensureHostMounted();
    if (!host) return;
    qState.open = true;
    qState.step = 'setup';
    setFlashcardArenaVisible(false);
    host.classList.remove('hidden');
    host.classList.add('flex');
    const sp = document.getElementById('jlptQuizSetupPanel');
    const ss = document.getElementById('jlptQuizSessionPanel');
    if (sp) sp.classList.remove('hidden');
    if (ss) { ss.classList.add('hidden'); ss.classList.remove('flex'); }
    updateSetupUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeToFlashcards() {
    const host = document.getElementById('jlptFocusQuizHost');
    qState.open = false;
    qState.step = 'setup';
    if (host) {
      host.classList.add('hidden');
      host.classList.remove('flex');
    }
    setFlashcardArenaVisible(true);
  }

  function launchSession(countOverride, customDeck) {
    const host = ensureHostMounted();
    const b = getBridge();
    if (!host || !b) return;

    if (typeof countOverride === 'number' && countOverride > 0) {
      qState.count = countOverride;
    }

    let source = (customDeck && customDeck.length > 0) ? customDeck.slice() : getPoolForScope(qState.scope);
    if (qState.quizType === 'fillblank') {
      const withEx = source.filter(w => w && w.ex_ja);
      if (withEx.length >= 2) source = withEx;
    }

    qState.open = true;
    qState.step = 'session';
    setFlashcardArenaVisible(false);
    host.classList.remove('hidden');
    host.classList.add('flex');
    const sp = document.getElementById('jlptQuizSetupPanel');
    const ss = document.getElementById('jlptQuizSessionPanel');
    if (sp) sp.classList.add('hidden');
    if (ss) { ss.classList.remove('hidden'); ss.classList.add('flex'); }
    syncFuriganaSwitches();

    if (source.length < 2) {
      const qCard = document.getElementById('jfqQuestionCard');
      if (qCard) qCard.classList.add('hidden');
      const preBar = document.getElementById('jfqPreAnswerBar');
      if (preBar) preBar.classList.add('hidden');
      const fb = document.getElementById('jfqFeedbackBox');
      if (fb) fb.classList.add('hidden');
      const grid = document.getElementById('jfqChoicesGrid');
      if (grid) {
        grid.className = 'w-full';
        grid.innerHTML = `
          <div class="bg-white rounded-2xl border border-[#D9DFEA] text-center py-10 px-5 text-[#64748B] text-xs space-y-3">
            <p class="font-semibold text-[#1E1F26] text-sm">テストを始めるには2語以上必要です</p>
            <button type="button" id="jfqNotEnoughBack" class="px-4 py-2 rounded-xl bg-white hover:bg-[#EEF2F8] border border-[#C0CCE0] text-[#283655] font-semibold text-xs transition cursor-pointer">設定に戻る</button>
          </div>
        `;
        const bb = document.getElementById('jfqNotEnoughBack');
        if (bb) bb.addEventListener('click', showSetupStep);
      }
      return;
    }

    const actual = Math.min(qState.count, source.length);
    qState.pool = shuffleArr(source).slice(0, actual);
    qState.idx = 0;
    qState.score = 0;
    qState.wrongItems = [];
    renderQuestion();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderQuestion() {
    const b = getBridge();
    if (!b) return;
    if (qState.idx >= qState.pool.length) {
      renderFinished();
      return;
    }

    const item = qState.pool[qState.idx];
    qState.currentItem = item;
    qState.answered = false;

    const total = qState.pool.length;
    const scopeEl = document.getElementById('jfqSessionScopeLabel');
    if (scopeEl) scopeEl.textContent = getScopeLabel(qState.scope);
    const cntEl = document.getElementById('jfqProgressCount');
    if (cntEl) cntEl.textContent = `${qState.idx + 1} / ${total}`;
    const barEl = document.getElementById('jfqProgressBar');
    if (barEl) barEl.style.width = `${Math.max(4, Math.round(((qState.idx + 1) / total) * 100))}%`;

    const qCard = document.getElementById('jfqQuestionCard');
    if (qCard) qCard.classList.remove('hidden');
    const preBar = document.getElementById('jfqPreAnswerBar');
    if (preBar) preBar.classList.remove('hidden');
    const fb = document.getElementById('jfqFeedbackBox');
    if (fb) fb.classList.add('hidden');
    const exCard = document.getElementById('jfqExampleCard');
    if (exCard) exCard.classList.add('hidden');
    const exTransBox = document.getElementById('jfqExampleTransBox');
    if (exTransBox) exTransBox.classList.add('hidden');
    const exBtn = document.getElementById('jfqBtnExTrans');
    if (exBtn) exBtn.setAttribute('aria-expanded', 'false');
    const exChev = document.getElementById('jfqExChev');
    if (exChev) exChev.style.transform = 'rotate(0deg)';

    const promptEl = document.getElementById('jfqPromptLabel');
    const fillBox = document.getElementById('jfqFillSentenceBox');
    const textEl = document.getElementById('jfqQuestionText');
    const hintEl = document.getElementById('jfqQuestionHint');

    const meaningStr = b.getDisplayMeaning(item);
    if (qState.quizType === 'fillblank' && item.ex_ja) {
      if (promptEl) promptEl.textContent = '［ ？ ］に入る言葉を選んでください';
      if (fillBox) {
        fillBox.innerHTML = maskTargetInExample(item.ex_ja, item.word);
        fillBox.classList.remove('hidden');
      }
      if (textEl) {
        textEl.textContent = '';
        textEl.className = 'hidden';
      }
      if (hintEl) hintEl.textContent = qState.showHint ? `ヒント：${meaningStr}` : '';
    } else {
      if (promptEl) promptEl.textContent = '一致する日本語を選んでください';
      if (fillBox) fillBox.classList.add('hidden');
      if (textEl) {
        textEl.className = 'text-xl sm:text-3xl font-bold text-[#1E1F26] tracking-tight leading-snug select-text';
        textEl.textContent = meaningStr || item.word;
      }
      if (hintEl) hintEl.textContent = qState.showHint ? (item.cat_short || item.cat_name || '') : '';
    }

    // Build 4 choices
    const allPool = b.getAllWords() || [];
    const sameCat = allPool.filter(w => w && w.word !== item.word && w.cat_id === item.cat_id);
    const fallbackPool = allPool.filter(w => w && w.word !== item.word);
    const distractors = [];
    const usedWords = new Set([item.word]);
    const pushFrom = (arr) => {
      for (const c of shuffleArr(arr)) {
        if (distractors.length >= 3) break;
        if (!usedWords.has(c.word)) {
          usedWords.add(c.word);
          distractors.push(c);
        }
      }
    };
    pushFrom(sameCat);
    if (distractors.length < 3) pushFrom(fallbackPool);

    const choices = shuffleArr([item, ...distractors]);
    const letters = ['A', 'B', 'C', 'D'];
    const grid = document.getElementById('jfqChoicesGrid');
    if (!grid) return;
    grid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 select-text';
    grid.innerHTML = '';

    choices.forEach((ch, i) => {
      const chMeaning = b.getDisplayMeaning(ch);
      const rubyHtml = buildRubyWord(ch);
      const card = document.createElement('div');
      card.className = 'jfq-choice-card px-3 py-2.5 sm:px-4 sm:py-3.5 rounded-xl sm:rounded-2xl border-[1.5px] border-[#D9DFEA] hover:border-[#4D648D] hover:bg-[#FAFBFD] bg-white text-[#1E1F26] text-left transition flex items-center justify-between gap-2 cursor-pointer select-text';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('data-word', ch.word);
      card.innerHTML = `
        <div class="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <span class="jfq-letter-badge w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#EEF2F8] text-[#4D648D] text-[11px] sm:text-xs font-semibold flex items-center justify-center shrink-0">${letters[i] || (i + 1)}</span>
          <div class="min-w-0">
            <div class="text-[15px] sm:text-[17px] leading-[1.65] sm:leading-[1.95] font-semibold tracking-normal select-text font-jp">${rubyHtml}</div>
            <div class="jfq-choice-meaning hidden jfq-animate-soft text-[11px] sm:text-xs leading-tight mt-0.5 text-[#64748B] select-text">${escHtml(chMeaning)}</div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" class="jfq-choice-tts hidden w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white hover:bg-[#EEF2F8] border border-[#DCE3EE] text-[#4D648D] hover:text-[#283655] flex items-center justify-center transition cursor-pointer" title="音声を聞く">
            ${svgIcon('vol', 'w-3.5 h-3.5')}
          </button>
          <span class="jfq-choice-status flex items-center shrink-0"></span>
        </div>
      `;

      const ttsBtn = card.querySelector('.jfq-choice-tts');
      if (ttsBtn) {
        ttsBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          b.speak(ch.word);
        });
      }

      card.addEventListener('click', () => {
        if (!qState.answered) {
          qState.answered = true;
          handleAnswer(ch, card, grid);
        } else {
          b.speak(ch.word);
        }
      });

      grid.appendChild(card);
    });
  }

  function handleAnswer(selected, clickedEl, grid) {
    const b = getBridge();
    const target = qState.currentItem;
    if (!b || !target) return;

    const isCorrect = (selected.word === target.word);
    const preBar = document.getElementById('jfqPreAnswerBar');
    if (preBar) preBar.classList.add('hidden');
    const fb = document.getElementById('jfqFeedbackBox');
    if (fb) fb.classList.remove('hidden');

    grid.querySelectorAll('.jfq-choice-card').forEach(el => {
      const w = el.getAttribute('data-word');
      const isTgt = (w === target.word);
      const isWrongSel = (el === clickedEl && !isCorrect);

      const mEl = el.querySelector('.jfq-choice-meaning');
      if (mEl) mEl.classList.remove('hidden');
      const tEl = el.querySelector('.jfq-choice-tts');
      if (tEl) tEl.classList.remove('hidden');
      const lEl = el.querySelector('.jfq-letter-badge');
      const sEl = el.querySelector('.jfq-choice-status');

      el.classList.remove('border-[#D9DFEA]', 'hover:border-[#4D648D]', 'hover:bg-[#FAFBFD]', 'bg-white', 'text-[#1E1F26]', 'cursor-pointer');
      el.classList.add('cursor-default');

      if (isTgt) {
        el.classList.add('bg-[#EDF8F4]', 'border-[#8EC8B5]', 'text-[#225C4D]');
        if (lEl) lEl.className = 'jfq-letter-badge w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#5FA894] text-white text-[11px] sm:text-xs font-semibold flex items-center justify-center shrink-0';
        if (mEl) mEl.className = 'jfq-choice-meaning jfq-animate-soft text-[11px] sm:text-xs leading-tight mt-0.5 text-[#2F7D69] font-medium select-text';
        if (sEl) sEl.innerHTML = `<span class="w-5 h-5 rounded-full bg-[#5FA894] text-white flex items-center justify-center shrink-0">${svgIcon('check', 'w-3 h-3')}</span>`;
      } else if (isWrongSel) {
        el.classList.add('bg-[#FDF5F7]', 'border-[#E8AEB9]', 'text-[#8F4355]');
        if (lEl) lEl.className = 'jfq-letter-badge w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#D98899] text-white text-[11px] sm:text-xs font-semibold flex items-center justify-center shrink-0';
        if (mEl) mEl.className = 'jfq-choice-meaning jfq-animate-soft text-[11px] sm:text-xs leading-tight mt-0.5 text-[#B8596E] font-medium select-text';
        if (sEl) sEl.innerHTML = `<span class="w-5 h-5 rounded-full bg-[#D98899] text-white flex items-center justify-center shrink-0">${svgIcon('x', 'w-3 h-3')}</span>`;
      } else {
        el.classList.add('bg-white', 'border-[#E5EAF2]', 'text-[#334155]');
        if (lEl) lEl.className = 'jfq-letter-badge w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#F1F5F9] text-[#64748B] text-[11px] sm:text-xs font-semibold flex items-center justify-center shrink-0';
        if (mEl) mEl.className = 'jfq-choice-meaning jfq-animate-soft text-[11px] sm:text-xs leading-tight mt-0.5 text-[#64748B] select-text';
      }
    });

    const row = document.getElementById('jfqResultRow');
    const icon = document.getElementById('jfqResultIcon');
    const msg = document.getElementById('jfqResultMsg');
    const targetRuby = buildRubyWord(target);

    if (isCorrect) {
      qState.score++;
      if (row) row.className = 'rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 border-[1.5px] flex items-center justify-between gap-2.5 bg-[#EDF8F4] border-[#A7D7C7]';
      if (icon) {
        icon.className = 'w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shrink-0 bg-[#5FA894] text-white';
        icon.innerHTML = svgIcon('check', 'w-3.5 h-3.5');
      }
      if (msg) {
        msg.className = 'text-xs sm:text-sm font-semibold truncate text-[#256656]';
        msg.textContent = '正解です';
      }
      b.speak(target.word);
    } else {
      qState.wrongItems.push(target);
      if (row) row.className = 'rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 border-[1.5px] flex items-center justify-between gap-2.5 bg-[#FDF5F7] border-[#EFC2CB]';
      if (icon) {
        icon.className = 'w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shrink-0 bg-[#D98899] text-white';
        icon.innerHTML = svgIcon('x', 'w-3.5 h-3.5');
      }
      if (msg) {
        msg.className = 'text-xs sm:text-sm font-semibold truncate text-[#9E495C]';
        msg.innerHTML = `正解：${targetRuby}`;
      }
    }

    // Example Bar ([例文] Sentence... [🔊] [訳 ∨])
    const exCard = document.getElementById('jfqExampleCard');
    const exJa = document.getElementById('jfqExampleJa');
    const exTransBox = document.getElementById('jfqExampleTransBox');
    const exBtn = document.getElementById('jfqBtnExTrans');
    const exChev = document.getElementById('jfqExChev');

    if (exCard && exJa && target.ex_ja) {
      exJa.innerHTML = highlightTargetInExample(target.ex_ja, target.word);
      exCard.classList.remove('hidden');
      const transText = b.getExampleTrans(target);
      if (exTransBox) {
        exTransBox.classList.add('hidden');
        exTransBox.textContent = transText || '';
      }
      if (exBtn) {
        exBtn.setAttribute('aria-expanded', 'false');
        exBtn.classList.toggle('hidden', !transText);
      }
      if (exChev) exChev.style.transform = 'rotate(0deg)';
    } else if (exCard) {
      exCard.classList.add('hidden');
    }
  }

  function renderFinished() {
    qState.step = 'finished';
    const total = Math.max(1, qState.pool.length);
    const pct = Math.round((qState.score / total) * 100);

    const qCard = document.getElementById('jfqQuestionCard');
    if (qCard) qCard.classList.add('hidden');
    const preBar = document.getElementById('jfqPreAnswerBar');
    if (preBar) preBar.classList.add('hidden');
    const fb = document.getElementById('jfqFeedbackBox');
    if (fb) fb.classList.add('hidden');
    const barEl = document.getElementById('jfqProgressBar');
    if (barEl) barEl.style.width = '100%';

    const grid = document.getElementById('jfqChoicesGrid');
    if (!grid) return;
    grid.className = 'w-full select-text';
    grid.innerHTML = `
      <div class="bg-white rounded-2xl border border-[#D9DFEA] shadow-[0_6px_24px_rgba(40,54,85,0.05)] p-6 sm:p-8 text-center space-y-4">
        <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#EDF8F4] border border-[#A7D7C7] text-[#2F7D69] text-xl font-bold tabular-nums">
          ${pct}%
        </div>
        <div>
          <h4 class="text-lg font-bold text-[#1E1F26]">お疲れさまでした</h4>
          <p class="text-sm text-[#4D648D] mt-1 tabular-nums">正答数：${qState.score} / ${total} 問</p>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          ${qState.wrongItems.length > 0 ? `
            <button type="button" id="jfqBtnRetryWrong" class="px-5 py-2.5 rounded-xl bg-[#FDF5F7] hover:bg-[#FAF1F3] border border-[#E8AEB9] text-[#8F4355] font-semibold text-sm transition cursor-pointer">
              間違えた問題だけ復習（${qState.wrongItems.length}問）
            </button>
          ` : ''}
          <button type="button" id="jfqBtnFinishSetup" class="px-5 py-2.5 rounded-xl bg-white hover:bg-[#EEF2F8] border border-[#C0CCE0] hover:border-[#283655] text-[#283655] font-semibold text-sm transition cursor-pointer">
            設定に戻る
          </button>
          <button type="button" id="jfqBtnFinishRetry" class="px-6 py-2.5 rounded-xl bg-[#283655] hover:bg-[#1E1F26] text-white font-semibold text-sm transition cursor-pointer">
            もう一度挑戦
          </button>
          <button type="button" id="jfqBtnFinishCards" class="px-4 py-2.5 rounded-xl text-[#4D648D] hover:text-[#283655] font-semibold text-xs transition cursor-pointer">
            カードに戻る
          </button>
        </div>
      </div>
    `;

    const rw = document.getElementById('jfqBtnRetryWrong');
    if (rw) rw.addEventListener('click', () => launchSession(qState.wrongItems.length, qState.wrongItems.slice()));
    const fs = document.getElementById('jfqBtnFinishSetup');
    if (fs) fs.addEventListener('click', showSetupStep);
    const fr = document.getElementById('jfqBtnFinishRetry');
    if (fr) fr.addEventListener('click', () => launchSession(qState.count));
    const fc = document.getElementById('jfqBtnFinishCards');
    if (fc) fc.addEventListener('click', closeToFlashcards);
  }

  function bindHostListeners() {
    const on = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };

    on('jfqBtnBackToCards', closeToFlashcards);
    on('jfqModeVocab', () => { qState.quizType = 'vocab'; updateSetupUI(); });
    on('jfqModeFill', () => { qState.quizType = 'fillblank'; updateSetupUI(); });
    on('jfqScopeCat', () => { qState.scope = 'category'; updateSetupUI(); });
    on('jfqScopeMylist', () => { qState.scope = 'mylist'; updateSetupUI(); });
    on('jfqScopeAll', () => { qState.scope = 'all'; updateSetupUI(); });

    document.querySelectorAll('.jfq-count-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        qState.count = Number(btn.getAttribute('data-jfq-count')) || 10;
        updateSetupUI();
      });
    });

    on('jfqBtnHintToggle', () => {
      qState.showHint = !qState.showHint;
      try { localStorage.setItem('jlpt_focus_quiz_hint', qState.showHint ? '1' : '0'); } catch (e) {}
      updateSetupUI();
    });

    const toggleFuri = () => {
      const b = getBridge();
      if (b && b.toggleFurigana) b.toggleFurigana();
      syncFuriganaSwitches();
    };
    on('jfqSetupFuriBtn', toggleFuri);
    on('jfqSessionFuriBtn', toggleFuri);

    on('jfqBtnStart', () => launchSession(qState.count));
    on('jfqBtnBackSetup', showSetupStep);
    on('jfqBtnSkip', () => { qState.idx++; renderQuestion(); });
    on('jfqBtnNext', () => { qState.idx++; renderQuestion(); });

    on('jfqBtnExSpeak', () => {
      const b = getBridge();
      if (b && qState.currentItem && qState.currentItem.ex_ja) {
        const plain = String(qState.currentItem.ex_ja).replace(/<rt>[^<]*<\/rt>/gi, '').replace(/<[^>]+>/g, '');
        b.speak(plain);
      }
    });

    on('jfqBtnExTrans', () => {
      const box = document.getElementById('jfqExampleTransBox');
      const btn = document.getElementById('jfqBtnExTrans');
      const chev = document.getElementById('jfqExChev');
      if (!box) return;
      const open = box.classList.contains('hidden');
      box.classList.toggle('hidden', !open);
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (chev) chev.style.transform = open ? 'rotate(180deg)' : 'rotate(0deg)';
    });
  }

  function installHooks() {
    // Expose Setup opener
    window.openJlptQuizSetup = function () {
      const b = getBridge();
      if (b && b.getTestScope) {
        const curScope = b.getTestScope();
        if (curScope === 'category' || curScope === 'all') qState.scope = curScope;
      }
      showSetupStep();
    };

    // Upgrade startRandomTest(count, customDeck) to launch our 2-Step Focus 4-Choice Quiz directly!
    window.startRandomTest = function (count, customDeck) {
      const b = getBridge();
      if (b && b.getTestScope) {
        const curScope = b.getTestScope();
        if (curScope === 'category' || curScope === 'all') qState.scope = curScope;
      }
      launchSession(Number(count) || 10, customDeck || null);
    };

    // Keep header Furigana toggle synced with quiz switches
    if (typeof window.toggleFurigana === 'function' && !window.toggleFurigana.__jfqWrapped) {
      const origToggleFuri = window.toggleFurigana;
      window.toggleFurigana = function () {
        const res = origToggleFuri.apply(this, arguments);
        syncFuriganaSwitches();
        return res;
      };
      window.toggleFurigana.__jfqWrapped = true;
    }

    // Keep language changes synced if quiz is open
    if (typeof window.changeJlptDisplayLang === 'function' && !window.changeJlptDisplayLang.__jfqWrapped) {
      const origLang = window.changeJlptDisplayLang;
      window.changeJlptDisplayLang = function () {
        const res = origLang.apply(this, arguments);
        if (qState.open) {
          if (qState.step === 'setup') updateSetupUI();
          else if (qState.step === 'session' && !qState.answered) renderQuestion();
        }
        return res;
      };
      window.changeJlptDisplayLang.__jfqWrapped = true;
    }

    // Make "ランダム実力テスト" label open Step 1 Setup cleanly + add compact "設定" button
    const startCtrl = document.getElementById('testStartControls');
    if (startCtrl && !document.getElementById('jfqOpenSetupPill')) {
      const lbl = startCtrl.querySelector('span');
      if (lbl && lbl.textContent && lbl.textContent.includes('ランダム実力テスト')) {
        lbl.style.cursor = 'pointer';
        lbl.title = 'テスト設定を開く';
        lbl.addEventListener('click', () => window.openJlptQuizSetup());
      }
      const setupBtn = document.createElement('button');
      setupBtn.id = 'jfqOpenSetupPill';
      setupBtn.type = 'button';
      setupBtn.className = 'px-2 py-0.5 rounded-full bg-white hover:bg-[#EEF2F8] border border-[#C0CCE0] hover:border-[#283655] text-[#283655] font-semibold text-[11px] transition cursor-pointer whitespace-nowrap';
      setupBtn.textContent = 'テスト設定';
      setupBtn.title = 'テストの種類・範囲・問題数を選んでスタート';
      setupBtn.addEventListener('click', () => window.openJlptQuizSetup());
      startCtrl.appendChild(setupBtn);
    }

    // Clicking header MyList button exits focus quiz back to Flashcards cleanly
    if (typeof window.toggleStarredView === 'function' && !window.toggleStarredView.__jfqWrapped) {
      const origStarView = window.toggleStarredView;
      window.toggleStarredView = function () {
        if (qState.open) closeToFlashcards();
        return origStarView.apply(this, arguments);
      };
      window.toggleStarredView.__jfqWrapped = true;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installHooks);
  } else {
    installHooks();
  }
})();
