/* ==========================================================================
   Shared Lesson Enhancer for All Textbook Lessons (Pre-Stage ~ Stage 14+)
   - Preserves existing [あ] [板書 B5] [ペン P1] & floating direct-pen bar 100%
   - Adds [PDF保存] + [翻訳言語選択（翻訳なし含む）] to the LEFT of [あ]
   - Adds optional "すべて表示" (Show All Steps) toggle next to STEP roadmap
   - Upgrades Step 5 speakers to 12 Fixed Storybook Pastel Avatars (images/avatars/)
   - Adds per-student ✓ Done (Firestore LWW synced) + instant "次アクション案内"
   - Adds footer future slot: "この課の表現でAIロールプレイ（将来枠）"
   - Adds B1 Text-Selection Floating Toolbar (辞書 / 翻訳 / マイリスト保存)
   ========================================================================== */
(function () {
  'use strict';
  if (window.__HAKU_LESSON_ENHANCER_LOADED__) return;
  window.__HAKU_LESSON_ENHANCER_LOADED__ = true;

  var AVATAR_BASE = '../images/avatars/';
  var SPEAKER_AVATAR_MAP = {
    '田中': 'tanaka.png',
    '鈴木': 'suzuki.png',
    '中村': 'nakamura.png',
    '高橋': 'takahashi.png',
    '佐藤': 'sato.png',
    '伊藤': 'ito.png',
    '小林': 'kobayashi.png',
    '店員': 'staff.png',
    'スタッフ': 'staff.png',
    'ホテル': 'staff.png',
    '駅員': 'staff.png',
    '先生': 'teacher.png',
    '医者': 'doctor.png',
    '薬剤師': 'doctor.png',
    'テオ': 'theo.png',
    'クロエ': 'chloe.png',
    // 現行78課の旧登場人物名への自然なフォールバック割当（1課1文法刷新時にテオ・クロエ等へ置換）
    'ブラウン': 'theo.png',
    'ウィルソン': 'theo.png',
    'クラーク': 'theo.png',
    'デイビス': 'theo.png',
    'パク': 'theo.png',
    'マーティン': 'chloe.png',
    'テイラー': 'chloe.png',
    'ガルシア': 'chloe.png',
    'ホワイト': 'chloe.png',
    'リン': 'chloe.png',
    '渡辺': 'nakamura.png',
    '山本': 'takahashi.png',
    '加藤': 'ito.png'
  };

  function getLessonIdFromPath() {
    var p = (window.location.pathname || '').replace(/\\/g, '/');
    var fname = p.split('/').pop() || '';
    if (/^PreStage_BasicRules\.html$/i.test(fname)) return 'P-1';
    var mp = fname.match(/^PreStage-Lesson(\d+)\.html$/i);
    if (mp) return 'P-' + mp[1];
    var ms = fname.match(/^Stage(\d+)-Lesson(\d+)\.html$/i);
    if (ms) return ms[1] + '-' + ms[2];
    return '';
  }

  function getStageCodeFromLessonId(lid) {
    if (!lid) return 'Stage 1';
    if (lid.indexOf('P-') === 0) return 'Stage 1';
    var n = parseInt(lid.split('-')[0], 10);
    if (isNaN(n) || n <= 1) return 'Stage 1';
    if (n <= 6) return 'Stage ' + n;
    if (n <= 10) return 'Stage 7';
    return 'Stage 11';
  }

  function isJaUi() {
    try {
      var explicit = localStorage.getItem('jp_preview_lang');
      if (explicit) return explicit === 'ja';
      if (window.AppAuth && typeof window.AppAuth.getUiLang === 'function') {
        return window.AppAuth.getUiLang() === 'ja';
      }
      return localStorage.getItem('haku_ui_lang') === 'ja';
    } catch (e) { return false; }
  }

  function isTeacherActive() {
    try {
      return !!(window.AppAuth && typeof window.AppAuth.isTeacher === 'function' && window.AppAuth.isTeacher());
    } catch (e) { return false; }
  }

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* 1. 共通CSS注入（既存青緑配色・ペンバー・A4横印刷と100%調和） */
  function injectStyles() {
    if (document.getElementById('le-shared-styles')) return;
    var style = document.createElement('style');
    style.id = 'le-shared-styles';
    style.textContent = [
      /* 翻訳なし切替モード */
      'body.le-hide-trans .trans-line, body.le-hide-trans .pq-tr, body.le-hide-trans .chat-tr, body.le-hide-trans .drill-en, body.le-hide-trans .hero-sub { display: none !important; }',
      /* すべて表示（DMM式縦スクロール切替） */
      'body.le-show-all-steps .step-panel { display: block !important; margin-bottom: 18px; }',
      'body.le-show-all-steps #panel-6:not(.le-hw-allowed) { display: none !important; }',
      /* 全78課共通：完全四角(0px)＆濃い上線・左線アクセント完全撤廃（FIX-158・丸アイコン/ヘッダー3ボタン/ペンバーは完全保護） */
      '.lesson-hero, .hero-goal, .hero-illust-frame, .hero-illust-frame img, .step-roadmap, .section-card, .formula-card, .visual-diagram-card, .vd-box-mint, .vd-box-cyan, .example-item, .example-row, .drill-card, .drill-ans, .pq-card, .pitfall-card, .pitfall-wrong, .pitfall-right, .pf-wrong, .pf-right, .japan-card, .chat-bubble, .cta-card, .hw-card, .hw-submit-card, .hw-part-card, .hw-prompt-box, .hw-quiz-item, .hw-reply-box, .hw-banner-inner, .hw-textarea, .hw-aloud-check, .hw-aloud-row, .hw-q-fb, .hw-submit-footer, .hw-teacher-bar, .content-card, .grammar-formula, .grammar-visual-card, .grammar-diagram, .dialogue-card-item, .illust-card, .kanji-box-item, .quiz-card, .quiz-feedback, .roleplay-card, .toggle-answer-box, .toggle-item, .word-pool-card, .nuance-box, .noko-banner, .pm-card, .pm-ex, .protip-strip, .talk-box, .en-script, .conj-group-label, .conj-table, .jump-card, .lesson-overview-card, .ccq-box, .rescue-box, .same-verb-box, .sv-row, .flow-box, .bf-step, .bf-bracket, .cake-compare, .cake-row, .vd-zone, .vd-pos-item, .f-block, .script-step-card, .modal-box, .le-done-card, .le-ai-rp-card, .le-teacher-guide-mini, .le-dict-box { border-radius: 0px !important; }',
      /* 濃い上線(4px〜7px)の撤廃 → 均一で清潔な1px細枠へ統一 */
      '.lesson-hero, .visual-diagram-card, .vd-box-mint, .vd-box-cyan, .drill-card, .cta-card, .content-card, .grammar-visual-card, .illust-card, .kanji-box-item, .pm-card, .jump-card.is-bad, .jump-card.is-good { border-top-width: 1px !important; border-top-color: #BFE0E6 !important; }',
      '.visual-diagram-card, .cta-card { border-top-color: #DFD9B5 !important; }',
      '.vd-box-mint { border-top-color: #7ACBC1 !important; }',
      '.vd-box-cyan { border-top-color: #9CD8E2 !important; }',
      '.jump-card.is-bad { border-top-color: #B9C4C9 !important; }',
      '.jump-card.is-good { border-top-color: #7ACBC1 !important; }',
      /* 濃い左線(3px〜7px)の撤廃 → 均一で清潔な1px細枠へ統一 */
      '.hero-goal, .formula-card, .example-item, .example-row, .drill-ans, .pq-card, .hw-reply-box, .hw-banner-inner, .conj-group-label, .dialogue-card-item, .en-script, .grammar-formula, .noko-banner, .protip-strip, .quiz-card, .roleplay-card, .talk-box, .toggle-answer-box, .toggle-item, .word-pool-card, .nuance-box, .pitfall-wrong, .pitfall-right, .le-done-card { border-left-width: 1px !important; }',
      '.hero-goal, .protip-strip { border-left-color: #DFD9B5 !important; }',
      '.hw-reply-box { border-left-color: #EAD78A !important; }',
      '.formula-card, .grammar-formula, .noko-banner, .toggle-answer-box, .nuance-box, .pitfall-right, .roleplay-card, .hw-banner-inner, .conj-group-label { border-left-color: #A8DDD2 !important; }',
      '.example-item, .example-row, .drill-ans, .pq-card, .dialogue-card-item, .quiz-card, .toggle-item, .word-pool-card, .talk-box, .en-script, .le-done-card { border-left-color: #B5DDE3 !important; }',
      '.pitfall-wrong { border-left-color: #B9C4C9 !important; }',
      /* ステップノードの上角丸も四角に揃える（下線アクティブ表示は保護） */
      '.step-node { border-radius: 0px !important; }',
      /* ヘッダー追加コントロール（既存[あ][B5][P1]の左側にスリム配置） */
      '.le-hdr-pdf-btn { display:inline-flex; align-items:center; gap:5px; height:32px; padding:0 11px; border-radius:0px; border:1px solid rgba(181,226,232,0.55); background:rgba(255,255,255,0.14); color:#FFFFFF; font-family:inherit; font-size:0.74rem; font-weight:800; cursor:pointer; white-space:nowrap; flex-shrink:0; transition:0.15s; }',
      '.le-hdr-pdf-btn:hover { background:#FFFFFF; color:#005864; }',
      '.le-trans-sel { height:32px; max-width:132px; padding:0 24px 0 10px; border-radius:0px; border:1px solid rgba(181,226,232,0.6); background:rgba(255,255,255,0.16); color:#FFFFFF; font-family:inherit; font-size:0.74rem; font-weight:700; cursor:pointer; outline:none; flex-shrink:0; }',
      '.le-trans-sel option { color:#132A2E; background:#FFFFFF; }',
      '.le-trans-sel:focus { background:rgba(255,255,255,0.28); }',
      '@media (max-width: 680px) { .le-hdr-pdf-btn .le-pdf-lbl { display:none; } .le-hdr-pdf-btn { padding:0 9px; } .le-trans-sel { max-width:98px; font-size:0.7rem; padding:0 6px; } }',
      /* ステップバー横の「すべて表示」トグル */
      '.le-show-all-wrap { display:flex; justify-content:flex-end; margin:-6px 0 12px; }',
      '.le-show-all-btn { display:inline-flex; align-items:center; gap:5px; padding:4px 12px; border-radius:0px; border:1px solid #B5DDE3; background:#FFFFFF; color:#005864; font-family:inherit; font-size:0.74rem; font-weight:800; cursor:pointer; transition:0.14s; }',
      '.le-show-all-btn:hover { background:#E4F4F9; }',
      '.le-show-all-btn.active { background:#005864; color:#FFFFFF; border-color:#005864; }',
      /* 12固定キャラクター丸アイコン（DMM風吹き出し対話） */
      '.chat-row.le-avatar-row { display:flex !important; align-items:flex-start !important; gap:12px !important; }',
      '.spk-badge.le-avatar-badge { display:flex !important; flex-direction:column !important; align-items:center !important; gap:4px !important; background:transparent !important; border:none !important; padding:0 !important; min-width:58px !important; width:58px !important; flex-shrink:0 !important; box-shadow:none !important; }',
      '.le-avatar-img { width:50px; height:50px; border-radius:50%; object-fit:cover; border:2px solid #B9DFE5; background:#FFFFFF; box-shadow:0 2px 6px rgba(0,88,100,0.1); }',
      '.le-avatar-name { font-size:0.7rem; font-weight:800; color:#005864; line-height:1.2; text-align:center; white-space:nowrap; }',
      '.chat-row.le-avatar-row .chat-bubble { position:relative; }',
      /* レッスン完了 ✓ Done ＋ 次アクション案内 ＋ AIロールプレイ将来枠（四角・濃い線なし） */
      '.le-footer-zone { margin:22px 0 14px; display:flex; flex-direction:column; gap:12px; }',
      '.le-done-card { background:#FFFFFF; border:1px solid #B5DDE3; border-radius:0px; padding:15px 18px; }',
      '.le-done-top { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }',
      '.le-done-title { font-size:0.94rem; font-weight:800; color:#004D47; }',
      '.le-done-sub { font-size:0.78rem; color:#3B595F; margin-top:2px; }',
      '.le-done-btn { display:inline-flex; align-items:center; gap:6px; padding:9px 18px; border-radius:0px; border:1.5px solid #00947A; background:#FFFFFF; color:#006E5B; font-family:inherit; font-size:0.84rem; font-weight:800; cursor:pointer; transition:0.15s; white-space:nowrap; }',
      '.le-done-btn:hover { background:#EBF8F5; }',
      '.le-done-btn.is-done { background:#00947A; color:#FFFFFF; }',
      '.le-next-actions { display:none; margin-top:14px; padding-top:13px; border-top:1px dashed #C4DFE6; }',
      '.le-next-actions.show { display:block; }',
      '.le-na-head { font-size:0.8rem; font-weight:800; color:#005864; margin-bottom:9px; }',
      '.le-na-grid { display:flex; flex-wrap:wrap; gap:8px; }',
      '.le-na-link { display:inline-flex; align-items:center; gap:6px; padding:7px 14px; border-radius:0px; border:1px solid #B7DCE3; background:#F2F9F8; color:#005864; font-size:0.78rem; font-weight:800; text-decoration:none; transition:0.14s; }',
      '.le-na-link:hover { background:#005864; color:#FFFFFF; border-color:#005864; }',
      '.le-na-link.primary { background:#005864; color:#FFFFFF; border-color:#005864; }',
      '.le-na-link.primary:hover { background:#00424B; }',
      '.le-teacher-guide-mini { margin-top:11px; background:#F4F7FC; border:1px solid #CFDCEB; border-radius:0px; padding:10px 13px; font-size:0.77rem; color:#283655; }',
      /* AIロールプレイ将来枠 */
      '.le-ai-rp-card { background:#F8FBFC; border:1px dashed #A9D3DA; border-radius:0px; padding:13px 18px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }',
      '.le-ai-rp-title { font-size:0.88rem; font-weight:800; color:#005864; display:flex; align-items:center; gap:8px; flex-wrap:wrap; }',
      '.le-ai-rp-badge { font-size:0.68rem; font-weight:800; padding:2px 8px; border-radius:0px; background:#E4F4F9; color:#006897; border:1px solid #B5DCE8; }',
      '.le-ai-rp-desc { font-size:0.76rem; color:#4A6870; margin-top:2px; }',
      '.le-ai-rp-btn { padding:7px 14px; border-radius:0px; border:1px solid #C4D6DC; background:#FFFFFF; color:#64748B; font-family:inherit; font-size:0.76rem; font-weight:800; cursor:not-allowed; }',
      /* 案Dデザイン 文字選択フローティングツールバー（ミニマル白ピル・選択語なし・PCフル/スマホ短縮） */
      '#le-sel-toolbar { position:fixed; z-index:99999; display:none; align-items:center; gap:2px; padding:4px 8px; background:rgba(255,255,255,0.98); color:#283655; border:1px solid #DCE3EE; border-radius:999px; box-shadow:0 6px 18px rgba(40,54,85,0.11); backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px); white-space:nowrap; max-width:calc(100vw - 16px); box-sizing:border-box; }',
      '#le-sel-toolbar.show { display:flex; }',
      '#le-sel-toolbar::before { content:""; position:absolute; bottom:-6px; left:50%; transform:translateX(-50%); width:0; height:0; border-left:6px solid transparent; border-right:6px solid transparent; border-top:6px solid #DCE3EE; pointer-events:none; }',
      '#le-sel-toolbar::after { content:""; position:absolute; bottom:-5px; left:50%; transform:translateX(-50%); width:0; height:0; border-left:5px solid transparent; border-right:5px solid transparent; border-top:5px solid #FFFFFF; pointer-events:none; }',
      '#le-sel-toolbar .haku-sel-sep { display:inline-block; width:1px; height:15px; background:#E5EAF2; margin:0 1px; flex-shrink:0; }',
      '.le-sel-btn { display:inline-flex; align-items:center; gap:5px; padding:5.5px 10px; border-radius:999px; border:1px solid transparent; background:transparent; font-family:inherit; font-size:12px; font-weight:700; line-height:1.15; cursor:pointer; white-space:nowrap; transition:background-color 0.14s ease, color 0.14s ease, transform 0.1s ease; }',
      '.le-sel-btn:active { transform:scale(0.97); }',
      '.le-sel-btn svg { flex-shrink:0; }',
      '.le-sel-btn.dict { color:#283655; } .le-sel-btn.dict:hover { background:#EEF2F8; }',
      '.le-sel-btn.trans { color:#158094; } .le-sel-btn.trans:hover { background:#E9F6F8; }',
      '.le-sel-btn.save { color:#AE4D63; } .le-sel-btn.save:hover { background:#FBF0F3; }',
      '.le-sel-btn.save.is-saved { background:#FBF0F3; color:#9E3D53; }',
      '#le-sel-toolbar .haku-lbl-full { display:inline; }',
      '#le-sel-toolbar .haku-lbl-short { display:none; }',
      '@media (max-width:640px) { #le-sel-toolbar { padding:4px 6px; gap:1px; } #le-sel-toolbar .haku-lbl-full { display:none !important; } #le-sel-toolbar .haku-lbl-short { display:inline !important; } .le-sel-btn { padding:5px 8px; gap:4px; font-size:12px; } }',
      /* ミニ辞書モーダル */
      '#le-dict-modal { position:fixed; inset:0; z-index:10000; background:rgba(30,31,38,0.45); display:none; align-items:center; justify-content:center; padding:16px; }',
      '#le-dict-modal.show { display:flex; }',
      '.le-dict-box { background:#FFFFFF; border:1.5px solid #283655; border-radius:0px; width:460px; max-width:100%; overflow:hidden; box-shadow:0 18px 40px rgba(30,31,38,0.24); }',
      '.le-dict-head { background:#283655; color:#FFFFFF; padding:12px 16px; display:flex; align-items:center; justify-content:space-between; }',
      '.le-dict-body { padding:16px; font-size:0.86rem; color:#1E1F26; }',
      /* A4横印刷では拡張UIを非表示にして既存4ページバランス印刷を100%保護 */
      '@media print { .le-no-print, .le-hdr-pdf-btn, .le-trans-sel, .le-show-all-wrap, .le-footer-zone, #le-sel-toolbar, #le-dict-modal { display:none !important; } }'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* 2. 右上ヘッダー：[PDF保存] ＋ [翻訳言語選択（翻訳なし含む）] を [あ] の左側へ挿入（既存3ボタン完全維持） */
  function enhanceHeader() {
    var controls = document.querySelector('.h-controls');
    var furiBtn = document.getElementById('btn-furi');
    if (!controls || !furiBtn) return;

    // PDF保存ボタン（開いたレッスン画面の上部バーへ移設）
    if (!document.getElementById('btn-lesson-pdf')) {
      var pdfBtn = document.createElement('button');
      pdfBtn.id = 'btn-lesson-pdf';
      pdfBtn.type = 'button';
      pdfBtn.className = 'le-hdr-pdf-btn le-no-print';
      pdfBtn.title = 'Save / Print A4 Landscape PDF';
      pdfBtn.setAttribute('aria-label', 'PDF Save');
      pdfBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span class="le-pdf-lbl">PDF</span>';
      pdfBtn.addEventListener('click', function () { window.print(); });
      controls.insertBefore(pdfBtn, furiBtn);
    }

    // 翻訳言語選択（翻訳なし含む）— 必ず [あ] のすぐ左側に配置！
    if (!document.getElementById('lesson-trans-lang-select')) {
      var sel = document.createElement('select');
      sel.id = 'lesson-trans-lang-select';
      sel.className = 'le-trans-sel le-no-print';
      sel.setAttribute('aria-label', 'Translation Language');
      sel.title = '翻訳言語 / Translation';
      var opts = [
        ['en', 'English'],
        ['none', '翻訳なし'],
        ['zhtw', '繁體中文'],
        ['zhcn', '简体中文'],
        ['cant', '廣東話'],
        ['ko', '한국어'],
        ['fr', 'Français']
      ];
      opts.forEach(function (o) {
        var opt = document.createElement('option');
        opt.value = o[0];
        opt.textContent = o[1];
        sel.appendChild(opt);
      });
      var saved = 'en';
      try {
        saved = localStorage.getItem('jp_lesson_trans_mode') || 'en';
      } catch (e) {}
      sel.value = saved;
      applyTranslationMode(saved);
      sel.addEventListener('change', function () {
        var val = sel.value;
        try { localStorage.setItem('jp_lesson_trans_mode', val); } catch (e) {}
        applyTranslationMode(val);
      });
      controls.insertBefore(sel, furiBtn);
    }
  }

  function applyTranslationMode(mode) {
    if (mode === 'none') {
      document.body.classList.add('le-hide-trans');
    } else {
      document.body.classList.remove('le-hide-trans');
    }
  }

  /* 3. STEPバー横に「すべて表示」トグルを追加 */
  function enhanceStepRoadmap() {
    var nav = document.querySelector('.step-roadmap');
    if (!nav || document.getElementById('le-show-all-btn')) return;
    var wrap = document.createElement('div');
    wrap.className = 'le-show-all-wrap le-no-print';
    var btn = document.createElement('button');
    btn.id = 'le-show-all-btn';
    btn.type = 'button';
    btn.className = 'le-show-all-btn';
    var ja = isJaUi();
    btn.textContent = ja ? 'すべてのステップを一括表示' : 'Show All Steps';
    btn.addEventListener('click', function () {
      var on = document.body.classList.toggle('le-show-all-steps');
      btn.classList.toggle('active', on);
      // STEP 6 はログイン許可時のみ表示
      var p6 = document.getElementById('panel-6');
      var n6 = document.getElementById('step-node-6');
      if (p6 && n6) {
        var allowed = n6.style.display !== 'none';
        p6.classList.toggle('le-hw-allowed', allowed);
      }
      btn.textContent = on
        ? (ja ? 'ステップ別表示に戻す' : 'Back to Step Tabs')
        : (ja ? 'すべてのステップを一括表示' : 'Show All Steps');
    });
    wrap.appendChild(btn);
    nav.parentNode.insertBefore(wrap, nav.nextSibling);
  }

  /* 4. Step 5 会話セクションに12固定キャラ丸アイコンを適用 */
  function enhanceDialogueAvatars() {
    var badges = document.querySelectorAll('#japan-chat-lines .spk-badge');
    badges.forEach(function (badge) {
      if (badge.classList.contains('le-avatar-badge')) return;
      var spk = (badge.getAttribute('data-spk') || badge.textContent || '').trim();
      var imgFile = SPEAKER_AVATAR_MAP[spk];
      if (!imgFile) {
        // 部分一致チェック
        Object.keys(SPEAKER_AVATAR_MAP).some(function (k) {
          if (spk.indexOf(k) !== -1) { imgFile = SPEAKER_AVATAR_MAP[k]; return true; }
          return false;
        });
      }
      if (!imgFile) imgFile = 'tanaka.png';
      var row = badge.closest('.chat-row');
      if (row) row.classList.add('le-avatar-row');
      badge.classList.add('le-avatar-badge');
      badge.innerHTML = '<img class="le-avatar-img" src="' + AVATAR_BASE + imgFile + '" alt="' + escHtml(spk) + '" loading="lazy"><span class="le-avatar-name">' + escHtml(spk) + '</span>';
    });
  }

  /* 5. レッスン末尾：✓ Done ＋ 即時「次アクション案内」＋ AIロールプレイ（将来枠） */
  function enhanceLessonFooter() {
    var pager = document.querySelector('.pager');
    if (!pager || document.getElementById('le-footer-zone')) return;

    var lid = getLessonIdFromPath();
    var stageCode = getStageCodeFromLessonId(lid);
    var ja = isJaUi();
    var nextEl = document.getElementById('pager-next');
    var nextHref = (nextEl && nextEl.getAttribute('href')) ? nextEl.getAttribute('href') : '../textbooks.html';
    var fcEl = document.getElementById('ui-fc-btn');
    var fcHref = (fcEl && fcEl.getAttribute('href')) ? fcEl.getAttribute('href') : '../index.html';

    var zone = document.createElement('section');
    zone.id = 'le-footer-zone';
    zone.className = 'le-footer-zone le-no-print';

    zone.innerHTML = [
      '<div class="le-done-card">',
      '  <div class="le-done-top">',
      '    <div>',
      '      <div class="le-done-title">' + (ja ? 'このレッスンを完了しましたか？' : 'Finished this lesson?') + '</div>',
      '      <div class="le-done-sub">' + (ja ? '✓ Done を押すと進捗がクラウド保存され、次のおすすめアクションが表示されます。' : 'Mark Done to sync your progress and see your recommended next steps.') + '</div>',
      '    </div>',
      '    <button type="button" id="le-lesson-done-btn" class="le-done-btn">✓ Done</button>',
      '  </div>',
      '  <div id="le-next-actions" class="le-next-actions">',
      '    <div class="le-na-head">' + (ja ? 'おつかれさまでした！次のおすすめアクション' : 'Great job! Recommended Next Actions') + '</div>',
      '    <div class="le-na-grid">',
      '      <a class="le-na-link primary" href="' + escHtml(nextHref) + '">' + (ja ? '次のレッスンへ進む →' : 'Next Lesson →') + '</a>',
      '      <a class="le-na-link" href="' + escHtml(fcHref) + '">' + (ja ? '連動フラッシュカードで5分復習 →' : '5-Min Linked Flashcards →') + '</a>',
      '      <a class="le-na-link" href="../textbooks.html">' + (ja ? '全78レッスン一覧を見る →' : 'View All 78 Lessons →') + '</a>',
      '      <a class="le-na-link" href="../mypage.html?mode=lesson&tab=review">' + (ja ? '授業の復習ノートを見る →' : 'Open Lesson Review Notes →') + '</a>',
      '    </div>',
      '    <div id="le-teacher-guide-mini" class="le-teacher-guide-mini" style="display:none;"></div>',
      '  </div>',
      '</div>',
      '<div id="le-ai-rp-box" class="le-ai-rp-card">',
      '  <div>',
      '    <div class="le-ai-rp-title">' + (ja ? 'この課の表現でAIロールプレイ' : 'AI Roleplay with This Lesson') + '<span class="le-ai-rp-badge">' + (ja ? '将来枠・準備中' : 'Coming Soon') + '</span></div>',
      '    <div class="le-ai-rp-desc">' + (ja ? 'この課で学んだ文法・フレーズを使って、そのままAIと実践会話できる機能を準備中です。' : 'Practice this exact grammar and vocabulary directly in a live AI conversation (planned feature).') + '</div>',
      '  </div>',
      '  <button type="button" class="le-ai-rp-btn" disabled>' + (ja ? '準備中' : 'Coming Soon') + '</button>',
      '</div>'
    ].join('\n');

    pager.parentNode.insertBefore(zone, pager);

    var doneBtn = document.getElementById('le-lesson-done-btn');
    var naBox = document.getElementById('le-next-actions');
    var tGuide = document.getElementById('le-teacher-guide-mini');

    function syncDoneUi(autoOpenNext) {
      var done = false;
      if (lid && window.UserProgress && typeof window.UserProgress.isLessonCompleted === 'function') {
        done = window.UserProgress.isLessonCompleted(lid);
      }
      doneBtn.classList.toggle('is-done', done);
      doneBtn.textContent = done ? (ja ? '✓ Done（完了済み）' : '✓ Completed') : (ja ? '✓ Done にする' : 'Mark as ✓ Done');
      if (done || autoOpenNext) {
        naBox.classList.toggle('show', done);
      }
      if (tGuide && isTeacherActive()) {
        tGuide.style.display = 'block';
        tGuide.innerHTML = '<strong>先生用・これ教えた後はこれ：</strong> ①そのまま次の文法課へ進む ／ ②会話定着なら <strong>' + escHtml(stageCode) + ' 連動の日常会話</strong> ／ ③旅行前の生徒なら <strong>旅行と日本生活</strong> へ進めます。<a href="../app.html?tab=mypage" style="margin-left:6px;font-weight:800;color:#283655;">講師ルームの指導ナビを開く →</a>';
      } else if (tGuide) {
        tGuide.style.display = 'none';
      }
    }

    doneBtn.addEventListener('click', function () {
      if (lid && window.UserProgress && typeof window.UserProgress.toggleLessonCompleted === 'function') {
        window.UserProgress.toggleLessonCompleted(lid);
      }
      syncDoneUi(true);
    });

    if (window.UserProgress && typeof window.UserProgress.onProgressChanged === 'function') {
      window.UserProgress.onProgressChanged(function () { syncDoneUi(false); });
    }
    syncDoneUi(false);
    setTimeout(function () { syncDoneUi(false); }, 600);
  }

  /* 6. B1デザイン 文字選択ツールバー（辞書で調べる / 翻訳する / マイリスト保存） */
  function getCleanSelectedJapanese() {
    var sel = window.getSelection ? window.getSelection() : null;
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return '';
    try {
      var frag = sel.getRangeAt(0).cloneContents();
      var div = document.createElement('div');
      div.appendChild(frag);
      div.querySelectorAll('rt, rp').forEach(function (n) { n.remove(); });
      return (div.textContent || '').replace(/\s+/g, ' ').trim();
    } catch (e) {
      return (sel.toString() || '').trim();
    }
  }

  function ensureSmartDictLoaded(cb) {
    if (window.SmartDictionary) { cb(); return; }
    var existing = document.getElementById('le-smart-dict-script');
    if (existing) {
      existing.addEventListener('load', cb, { once: true });
      return;
    }
    var s = document.createElement('script');
    s.id = 'le-smart-dict-script';
    s.src = '../js/smart_dictionary.js';
    s.async = true;
    s.onload = cb;
    s.onerror = cb;
    document.body.appendChild(s);
  }

  function initSelectionToolbar() {
    if (document.getElementById('le-sel-toolbar')) return;
    function isSelUiJa() {
      try {
        if (window.AppAuth && typeof window.AppAuth.getUiLang === 'function') {
          return window.AppAuth.getUiLang() === 'ja';
        }
        return isUiJa();
      } catch (e) { return false; }
    }
    var bar = document.createElement('div');
    bar.id = 'le-sel-toolbar';
    bar.className = 'haku-sel-toolbar le-no-print';
    bar.innerHTML = [
      '<button type="button" class="le-sel-btn haku-sel-btn is-dict dict" id="le-btn-dict"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><span class="haku-lbl-full">辞書で調べる</span><span class="haku-lbl-short">辞書</span></button>',
      '<span class="haku-sel-sep"></span>',
      '<button type="button" class="le-sel-btn haku-sel-btn is-trans trans" id="le-btn-trans"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M2.5 12h19"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/></svg><span class="haku-lbl-full">翻訳する</span><span class="haku-lbl-short">翻訳</span></button>',
      '<span class="haku-sel-sep"></span>',
      '<button type="button" class="le-sel-btn haku-sel-btn is-save save" id="le-btn-save"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg><span class="haku-lbl-full">マイリスト保存</span><span class="haku-lbl-short">保存</span></button>'
    ].join('');
    document.body.appendChild(bar);

    function syncLeToolbarLabels() {
      var ja = isSelUiJa();
      var defs = [
        ['le-btn-dict', ja ? '辞書で調べる' : 'Dictionary', ja ? '辞書' : 'Dict'],
        ['le-btn-trans', ja ? '翻訳する' : 'Translate', ja ? '翻訳' : 'Trans'],
        ['le-btn-save', ja ? 'マイリスト保存' : 'Save to My List', ja ? '保存' : 'Save']
      ];
      defs.forEach(function (d) {
        var b = document.getElementById(d[0]);
        if (!b || b.classList.contains('is-saved')) return;
        var f = b.querySelector('.haku-lbl-full');
        var s = b.querySelector('.haku-lbl-short');
        if (f) f.textContent = d[1];
        if (s) s.textContent = d[2];
      });
    }
    syncLeToolbarLabels();
    window.addEventListener('haku-ui-lang-changed', syncLeToolbarLabels);
    window.addEventListener('haku-auth-synced', syncLeToolbarLabels);

    var modal = document.createElement('div');
    modal.id = 'le-dict-modal';
    modal.className = 'le-no-print';
    modal.innerHTML = '<div class="le-dict-box"><div class="le-dict-head"><strong id="le-dict-word">' + (isSelUiJa() ? '辞書検索' : 'Dictionary') + '</strong><button type="button" id="le-dict-close" style="background:rgba(255,255,255,0.2);border:1px solid rgba(255,255,255,0.45);color:#FFF;border-radius:999px;padding:3px 10px;cursor:pointer;font-weight:700;">✕</button></div><div class="le-dict-body" id="le-dict-body"></div></div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('show'); });
    document.getElementById('le-dict-close').addEventListener('click', function () { modal.classList.remove('show'); });

    var currentWord = '';
    function hideBar() { bar.classList.remove('show'); }

    function showSelectionBar(e) {
      if (e && (bar.contains(e.target) || modal.contains(e.target))) return;
      if (e && e.target && e.target.closest && e.target.closest('input, textarea, [contenteditable="true"], #wb-direct-text, .le-wb-tbox-body')) {
        hideBar(); return;
      }
      setTimeout(function () {
        var activeEl = document.activeElement;
        if (activeEl && activeEl.matches && activeEl.matches('input, textarea, [contenteditable="true"]')) {
          hideBar(); return;
        }
        var txt = getCleanSelectedJapanese();
        if (!txt || txt.length > 40 || !/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(txt)) {
          hideBar(); return;
        }
        currentWord = txt;
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) { hideBar(); return; }
        var rect = sel.getRangeAt(0).getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) { hideBar(); return; }
        syncLeToolbarLabels();
        bar.classList.add('show');
        var vw = window.innerWidth || document.documentElement.clientWidth || 1024;
        var tbW = bar.offsetWidth || (vw <= 640 ? 196 : 330);
        var tbH = bar.offsetHeight || 38;
        var left = Math.max(8, Math.min(vw - tbW - 8, rect.left + rect.width / 2 - tbW / 2));
        var top = Math.max(58, rect.top - tbH - 10);
        bar.style.left = Math.round(left) + 'px';
        bar.style.top = Math.round(top) + 'px';
      }, 20);
    }

    document.addEventListener('mouseup', showSelectionBar);
    document.addEventListener('touchend', showSelectionBar);

    document.addEventListener('mousedown', function (e) {
      if (!bar.contains(e.target)) hideBar();
    });

    document.getElementById('le-btn-trans').addEventListener('click', function () {
      if (!currentWord) return;
      if (window.SmartDictionary && typeof window.SmartDictionary.openGoogleTranslate === 'function') {
        window.SmartDictionary.openGoogleTranslate(currentWord);
        hideBar();
        return;
      }
      var tl = 'en';
      try {
        var m = localStorage.getItem('jp_lesson_trans_mode') || 'en';
        var map = { en: 'en', zhtw: 'zh-TW', zhcn: 'zh-CN', cant: 'zh-TW', ko: 'ko', fr: 'fr' };
        tl = map[m] || 'en';
      } catch (e) {}
      window.open('https://translate.google.com/?sl=ja&tl=' + encodeURIComponent(tl) + '&text=' + encodeURIComponent(currentWord) + '&op=translate', '_blank', 'noopener');
      hideBar();
    });

    document.getElementById('le-btn-save').addEventListener('click', function () {
      if (!currentWord) return;
      var wSave = currentWord;
      var lid = getLessonIdFromPath() || 'Textbook';
      var doSave = function () {
        var reading = wSave;
        var meaning = '';
        if (window.SmartDictionary && typeof window.SmartDictionary.lookupLocal === 'function') {
          var hit = window.SmartDictionary.lookupLocal(wSave);
          if (hit) {
            if (hit.r) reading = hit.r;
            if (typeof window.SmartDictionary.formatEntryMeaningForStudent === 'function') {
              meaning = window.SmartDictionary.formatEntryMeaningForStudent(hit) || '';
            } else if (Array.isArray(hit.m)) {
              meaning = hit.m.slice(0, 4).join(', ');
            }
          }
        }
        if (window.UserProgress && typeof window.UserProgress.addSavedVocab === 'function') {
          window.UserProgress.addSavedVocab({
            word: wSave,
            reading: reading || wSave,
            meaning: meaning || '',
            level: 'Lesson ' + lid,
            source: 'textbook'
          });
        }
      };
      if (window.SmartDictionary) {
        doSave();
      } else {
        ensureSmartDictLoaded(doSave);
      }
      var btn = document.getElementById('le-btn-save');
      var ja = isSelUiJa();
      var prev = btn.innerHTML;
      btn.classList.add('is-saved');
      btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span class="haku-lbl-full">' + (ja ? '保存しました' : 'Saved') + '</span><span class="haku-lbl-short">' + (ja ? '保存済' : 'Saved') + '</span>';
      setTimeout(function () { btn.classList.remove('is-saved'); btn.innerHTML = prev; syncLeToolbarLabels(); hideBar(); }, 900);
    });

    document.getElementById('le-btn-dict').addEventListener('click', function () {
      if (!currentWord) return;
      var w = currentWord;
      var ja = isSelUiJa();
      hideBar();
      document.getElementById('le-dict-word').textContent = w;
      document.getElementById('le-dict-body').innerHTML = '<div style="color:#4D648D;">' + (ja ? '辞書を検索中...' : 'Searching dictionary...') + '</div>';
      modal.classList.add('show');
      ensureSmartDictLoaded(function () {
        var sd = window.SmartDictionary;
        var lookupPromise;
        if (sd && typeof sd.lookupOrFetchAndAdd === 'function') {
          lookupPromise = Promise.resolve(sd.lookupOrFetchAndAdd(w)).then(function (res) {
            return (res && res.entry) ? res.entry : (typeof sd.lookupLocal === 'function' ? sd.lookupLocal(w) : null);
          }).catch(function () {
            return (typeof sd.lookupLocal === 'function') ? sd.lookupLocal(w) : null;
          });
        } else if (sd && typeof sd.lookupLocal === 'function') {
          lookupPromise = Promise.resolve(sd.lookupLocal(w));
        } else {
          lookupPromise = Promise.resolve(null);
        }
        lookupPromise.then(function (entry) {
          var reading = (entry && (entry.r || entry.reading)) ? (entry.r || entry.reading) : '';
          var meaning = '';
          if (entry) {
            if (sd && typeof sd.formatEntryMeaningForStudent === 'function') {
              meaning = sd.formatEntryMeaningForStudent(entry) || '';
            }
            if (!meaning) {
              if (Array.isArray(entry.m) && entry.m.length) meaning = entry.m.slice(0, 4).join(', ');
              else meaning = entry.meaning || entry.en || entry.ja || '';
            }
          }
          var lid = getLessonIdFromPath() || 'Textbook';
          var html = '';
          if (reading) html += '<div style="font-size:0.8rem;color:#007396;font-weight:700;margin-bottom:4px;">' + (ja ? '読み：' : 'Reading: ') + escHtml(reading) + '</div>';
          if (meaning) html += '<div style="font-size:0.94rem;font-weight:700;margin-bottom:12px;line-height:1.55;">' + escHtml(meaning) + '</div>';
          else html += '<div style="font-size:0.84rem;color:#4D648D;margin-bottom:12px;">' + (ja ? '内蔵辞書に詳細が見つかりませんでした。下のリンクから検索・保存できます。' : 'No details found in the built-in dictionary. Open the full dictionary below to check.') + '</div>';
          html += '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;">'
            + '<button type="button" id="le-dict-save-btn" style="background:#FDF2F5;color:#B8596E;border:1px solid #F0CDD6;border-radius:8px;padding:7px 14px;font-weight:800;cursor:pointer;">' + (ja ? '★ マイリストに保存' : '★ Save to My List') + '</button>'
            + '<a href="../dictionary.html?q=' + encodeURIComponent(w) + '" target="_blank" rel="noopener" style="font-size:0.78rem;font-weight:800;color:#283655;">' + (ja ? '多言語辞書で詳しく見る →' : 'View in Full Dictionary →') + '</a>'
            + '</div>';
          document.getElementById('le-dict-body').innerHTML = html;
          var sb = document.getElementById('le-dict-save-btn');
          if (sb) {
            sb.addEventListener('click', function () {
              if (window.UserProgress && typeof window.UserProgress.addSavedVocab === 'function') {
                window.UserProgress.addSavedVocab({ word: w, reading: reading || w, meaning: meaning || '', level: 'Lesson ' + lid, source: 'textbook' });
              }
              sb.textContent = ja ? '✓ マイリストに保存しました' : '✓ Saved to My List';
              sb.disabled = true;
            });
          }
        }).catch(function () {
          document.getElementById('le-dict-body').innerHTML = '<a href="../dictionary.html?q=' + encodeURIComponent(w) + '" target="_blank" rel="noopener" style="font-weight:800;color:#283655;">' + (ja ? '多言語辞書で「' + escHtml(w) + '」を開く →' : 'Open "' + escHtml(w) + '" in Full Dictionary →') + '</a>';
        });
      });
    });
  }

  /* 7. 全78課 テキスト内ホワイトボード刷新（案1 × カラー2 チャコール無印・四角0px・T入力 横罫直打ち Klee One 400・本保存＋Firestore同期）(FIX-251) */
  function getLocalIsoDateStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function injectSplitWbStyles() {
    if (document.getElementById('le-wb-v2-styles')) return;
    var st = document.createElement('style');
    st.id = 'le-wb-v2-styles';
    st.textContent = [
      'body.wb-open .wb-split-pane { background:#FFFFFF !important; border-left:1px solid #DCE0E6 !important; box-shadow:none !important; }',
      '#wb-panel .wb-head, #wb-panel .wb-pages-bar { display:none !important; }',
      '#wb-panel .wb-toolbar { background:#FFFFFF !important; border-bottom:1px solid #DCE0E6 !important; padding:6px 10px !important; gap:4px !important; justify-content:space-between; }',
      '.le-wb-grp { display:flex; align-items:center; gap:4px; flex-wrap:wrap; }',
      '.le-wb-tbtn { display:inline-flex; align-items:center; justify-content:center; gap:4px; height:30px; min-width:30px; padding:0 7px; border:1px solid transparent; border-radius:0px !important; background:transparent; color:#4A5568; font-family:inherit; font-size:12px; font-weight:700; cursor:pointer; white-space:nowrap; transition:background-color 0.12s ease, color 0.12s ease; }',
      '.le-wb-tbtn:hover { background:#F1F3F6; color:#1E1F26; }',
      '.le-wb-tbtn.active { background:#2B303A !important; color:#FFFFFF !important; border-color:#2B303A !important; }',
      '.le-wb-tbtn.subtle-active { background:#F1F3F6 !important; color:#2B303A !important; border-color:#CFD5DF !important; }',
      '.le-wb-tbtn.is-bordered { border-color:#DCE0E6; }',
      '.le-wb-tbtn:disabled { opacity:0.35; cursor:not-allowed; }',
      '.le-wb-ink-btn { width:24px; height:24px; border-radius:999px; border:2px solid transparent; background:transparent; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; padding:0; transition:0.12s ease; }',
      '.le-wb-ink-btn:hover { background:#F1F3F6; }',
      '.le-wb-ink-btn.active { border-color:#2B303A; background:#FFFFFF; }',
      '.le-wb-ink-dot { width:13px; height:13px; border-radius:999px; display:block; }',
      '.le-wb-hl-swatch { width:14px; height:10px; border-radius:1px; background:#FDE047; border:1px solid #EAB308; display:block; }',
      '.le-wb-sep { width:1px; height:18px; background:#DCE0E6; margin:0 3px; flex-shrink:0; }',
      '.le-wb-pg-btn { height:26px; min-width:26px; padding:0 6px; border:1px solid #DCE0E6; border-radius:0px !important; background:#FFFFFF; color:#667085; font-family:inherit; font-size:11.5px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; }',
      '.le-wb-pg-btn:hover { border-color:#2B303A; color:#1E1F26; }',
      '.le-wb-pg-btn.active { background:#FFFFFF !important; border:1.5px solid #2B303A !important; color:#2B303A !important; font-weight:800; }',
      '.le-wb-pg-btn.is-add { border-style:dashed; border-color:#B8C0CC; color:#2B303A; }',
      '.le-wb-settings-pop { position:absolute; top:44px; right:10px; width:268px; max-width:calc(100% - 20px); background:#FFFFFF; border:1px solid #CFD5DF; border-radius:0px !important; box-shadow:0 12px 28px rgba(30,31,38,0.14); z-index:80; padding:12px; display:none; font-size:12px; color:#1E1F26; }',
      '.le-wb-settings-pop.open { display:block; }',
      '.le-wb-seg-grid { display:grid; gap:4px; }',
      '.le-wb-seg-btn { height:28px; border:1px solid #DCE0E6; border-radius:0px !important; background:#FFFFFF; color:#4A5568; font-family:inherit; font-size:11.5px; font-weight:700; cursor:pointer; }',
      '.le-wb-seg-btn.active { background:#2B303A; border-color:#2B303A; color:#FFFFFF; }',
      '.le-wb-pop-check { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:3px 0; font-size:12px; color:#334155; cursor:pointer; }',
      '.le-wb-pop-check input { accent-color:#2B303A; }',
      '#wb-canvas-wrap { background-color:#FFFFFF !important; }',
      '#wb-canvas-wrap[data-bg="lined"] { background-image:linear-gradient(to bottom, transparent 39px, #E6E9EE 40px) !important; background-size:100% 40px !important; }',
      '#wb-canvas-wrap[data-bg="plain"] { background-image:none !important; }',
      '#wb-canvas-wrap[data-bg="grid"] { background-image:linear-gradient(to right, #E6E9EE 1px, transparent 1px), linear-gradient(to bottom, #E6E9EE 1px, transparent 1px) !important; background-size:28px 28px !important; }',
      '#wb-canvas-wrap[data-bg="kanji"] { background-image:linear-gradient(to right, #D5DBE3 1.5px, transparent 1.5px), linear-gradient(to bottom, #D5DBE3 1.5px, transparent 1.5px), linear-gradient(to right, transparent 49.5%, #ECEFF4 49.5%, #ECEFF4 50.5%, transparent 50.5%), linear-gradient(to bottom, transparent 49.5%, #ECEFF4 49.5%, #ECEFF4 50.5%, transparent 50.5%) !important; background-size:80px 80px !important; }',
      '#wb-direct-text { position:absolute; inset:0; z-index:10; padding:4px 20px 16px; margin:0; border:none; outline:none; background:transparent; font-family:"Klee One", "Klee", "UD Digi Kyokasho N-R", "YuKyokasho", "YuKyokasho Yoko", serif; font-size:20px; font-weight:400; line-height:40px; letter-spacing:0.03em; color:#1E1F26; white-space:pre-wrap; word-break:break-word; overflow-y:auto; caret-color:#2B303A; }',
      '#wb-direct-text.is-pen-mode { pointer-events:none; user-select:none; }',
      '#wb-direct-text.is-text-mode { pointer-events:auto; cursor:text; user-select:text; }',
      '#wb-canvas-wrap.is-tbox-mode { cursor:text; }',
      '.le-wb-tbox { position:absolute; z-index:30; min-width:110px; max-width:340px; background:transparent; border:1px dashed transparent; border-radius:0px !important; padding:5px 10px; font-family:"Klee One", "Klee", "UD Digi Kyokasho N-R", "YuKyokasho", "YuKyokasho Yoko", serif; font-size:19px; font-weight:400; line-height:1.45; transition:border-color 0.12s ease, background-color 0.12s ease; }',
      '.le-wb-tbox.is-passive { pointer-events:none; user-select:none; }',
      '.le-wb-tbox.is-interactive { pointer-events:auto; cursor:move; }',
      '.le-wb-tbox.is-interactive:hover { border:1px dashed #B8C0CC; }',
      '.le-wb-tbox.is-interactive.selected { border:1px solid #2B303A; background:rgba(255,255,255,0.90); }',
      '.le-wb-tbox-body { outline:none; white-space:pre-wrap; word-break:break-word; min-height:26px; cursor:text; }',
      '.le-wb-tbox-close { position:absolute; top:-10px; right:-10px; width:20px; height:20px; border-radius:0px !important; border:1px solid #2B303A; background:#FFFFFF; color:#2B303A; font-family:-apple-system, BlinkMacSystemFont, sans-serif; font-size:11px; font-weight:700; line-height:1; display:none; align-items:center; justify-content:center; cursor:pointer; padding:0; }',
      '.le-wb-tbox-close:hover { background:#2B303A; color:#FFFFFF; }',
      '.le-wb-tbox.is-interactive.selected .le-wb-tbox-close { display:flex; }',
      '#wb-canvas { position:relative; z-index:20; }',
      '#wb-canvas.is-text-mode { pointer-events:none !important; }',
      '#wb-canvas.is-pen-mode { pointer-events:auto !important; cursor:crosshair; }',
      '#wb-panel .wb-footer { background:#FAFBFB !important; border-top:1px solid #DCE0E6 !important; padding:7px 10px !important; }',
      '#wb-panel .wb-sel { border-radius:0px !important; border:1px solid #DCE0E6 !important; color:#1E1F26 !important; height:30px; }',
      '#wb-panel .wb-save-btn { background:#2B303A !important; border:1px solid #2B303A !important; border-radius:0px !important; color:#FFFFFF !important; height:30px; padding:0 14px !important; font-size:12px !important; font-weight:700 !important; }',
      '#wb-panel .wb-save-btn:hover { background:#1A1E24 !important; border-color:#1A1E24 !important; }',
      '#wb-panel .wb-save-btn.is-saved { background:#0F766E !important; border-color:#0F766E !important; }',
      '#wb-panel .wb-save-btn:disabled { opacity:0.6; cursor:wait; }',
      '.le-wb-save-status { font-size:11.5px; font-weight:700; color:#0F766E; }',
      '.le-wb-save-status.is-err { color:#B83B5E; }'
    ].join('\n');
    document.head.appendChild(st);
  }

  function enhanceSplitWhiteboard() {
    var panel = document.getElementById('wb-panel');
    var canvas = document.getElementById('wb-canvas');
    var wrap = document.getElementById('wb-canvas-wrap');
    if (!panel || !canvas || !wrap) return;
    if (panel.dataset.leWbUpgraded === '1') return;
    panel.dataset.leWbUpgraded = '1';
    injectSplitWbStyles();

    var LINE_PITCH = 40;
    var activeTool = 'pen';
    var activePenColor = '#1E1F26';
    var activeBg = wrap.dataset.bg || 'lined';
    var pageTexts = [{ text: '', color: '#1E1F26' }];
    var pageBoxes = [[]];
    var selectedBoxId = null;
    var pageTextsByScope = {};
    var pageBoxesByScope = {};
    var lastTextScopeKey = '';

    var ICO = {
      pen: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
      eraser: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/></svg>',
      text: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
      tbox: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" stroke-dasharray="3 2"/><path d="M8 8h8"/><path d="M12 8v8"/></svg>',
      undo: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>',
      redo: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/></svg>',
      gear: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
      max: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
      close: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
      save: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>'
    };

    function getBridge() {
      return window.__HAKU_WB_BRIDGE__ || null;
    }
    function getCurPageIdx() {
      var b = getBridge();
      return (b && typeof b.getPageIdx === 'function') ? Number(b.getPageIdx() || 0) : 0;
    }
    function getPagesLen() {
      var b = getBridge();
      var arr = (b && typeof b.getPages === 'function') ? b.getPages() : null;
      return Array.isArray(arr) && arr.length ? arr.length : Math.max(1, pageTexts.length);
    }

    // 1. 直接入力レイヤー（Klee One 400・40px横罫スナップ・薄い案内文なし）を #wb-canvas-wrap に追加
    var editor = document.getElementById('wb-direct-text');
    if (!editor) {
      editor = document.createElement('div');
      editor.id = 'wb-direct-text';
      editor.className = 'is-pen-mode';
      editor.contentEditable = 'true';
      editor.spellcheck = false;
      wrap.insertBefore(editor, canvas);
    }
    canvas.classList.add('is-pen-mode');

    function getCurPageBoxes() {
      var idx = getCurPageIdx();
      while (pageBoxes.length <= idx) pageBoxes.push([]);
      return pageBoxes[idx];
    }

    function renderSplitTextBoxes() {
      wrap.querySelectorAll('.le-wb-tbox').forEach(function (el) { el.remove(); });
      var boxes = getCurPageBoxes();
      var interactive = activeTool === 'tbox';
      boxes.forEach(function (b) {
        var el = document.createElement('div');
        el.className = 'le-wb-tbox ' + (interactive ? 'is-interactive' : 'is-passive') + (interactive && selectedBoxId === b.id ? ' selected' : '');
        el.style.left = b.x + 'px';
        el.style.top = b.y + 'px';
        el.style.color = b.color || '#1E1F26';
        el.dataset.boxId = b.id;

        el.onpointerdown = function (ev) {
          if (activeTool !== 'tbox') return;
          if (ev.target.classList.contains('le-wb-tbox-close') || ev.target.classList.contains('le-wb-tbox-body')) return;
          ev.stopPropagation();
          selectedBoxId = b.id;
          wrap.querySelectorAll('.le-wb-tbox').forEach(function (x) { x.classList.toggle('selected', x.dataset.boxId === b.id); });
          var startX = ev.clientX, startY = ev.clientY;
          var origX = b.x, origY = b.y;
          function onMove(me) {
            b.x = Math.max(8, Math.min(Math.max(40, wrap.clientWidth - 120), Math.round(origX + (me.clientX - startX))));
            b.y = Math.max(10, Math.min(Math.max(40, wrap.clientHeight - 40), Math.round(origY + (me.clientY - startY))));
            el.style.left = b.x + 'px';
            el.style.top = b.y + 'px';
          }
          function onUp() {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
          }
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
        };

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'le-wb-tbox-close';
        closeBtn.textContent = '✕';
        closeBtn.title = '削除';
        closeBtn.setAttribute('aria-label', 'テキスト枠を削除');
        closeBtn.onclick = function (ev) {
          ev.stopPropagation();
          var arr = getCurPageBoxes();
          var ri = arr.findIndex(function (x) { return x.id === b.id; });
          if (ri >= 0) arr.splice(ri, 1);
          if (selectedBoxId === b.id) selectedBoxId = null;
          renderSplitTextBoxes();
        };

        var body = document.createElement('div');
        body.className = 'le-wb-tbox-body';
        body.contentEditable = interactive ? 'true' : 'false';
        body.spellcheck = false;
        body.innerText = b.text || '';
        body.onfocus = function () {
          selectedBoxId = b.id;
          wrap.querySelectorAll('.le-wb-tbox').forEach(function (x) { x.classList.toggle('selected', x.dataset.boxId === b.id); });
        };
        body.oninput = function () {
          b.text = String(body.innerText || '').replace(/\r\n/g, '\n');
        };
        body.onmousedown = function (ev) { if (activeTool === 'tbox') ev.stopPropagation(); };

        el.appendChild(closeBtn);
        el.appendChild(body);
        wrap.appendChild(el);
      });
    }

    wrap.addEventListener('mousedown', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.le-wb-tbox')) return;
      if (activeTool === 'tbox') {
        var r = wrap.getBoundingClientRect();
        var x = Math.max(12, Math.min(Math.max(40, r.width - 150), Math.round(ev.clientX - r.left - 10)));
        var y = Math.max(14, Math.min(Math.max(40, r.height - 46), Math.round(ev.clientY - r.top - 14)));
        var boxes = getCurPageBoxes();
        var nb = { id: 'ltb_' + Date.now() + '_' + Math.floor(Math.random() * 1000), x: x, y: y, color: activePenColor, text: '' };
        boxes.push(nb);
        selectedBoxId = nb.id;
        renderSplitTextBoxes();
        var bEl = wrap.querySelector('.le-wb-tbox[data-box-id="' + nb.id + '"] .le-wb-tbox-body');
        if (bEl) setTimeout(function () { bEl.focus(); }, 10);
      } else if (selectedBoxId) {
        selectedBoxId = null;
        renderSplitTextBoxes();
      }
    });

    function syncEditorToPageText() {
      var idx = getCurPageIdx();
      while (pageTexts.length <= idx) pageTexts.push({ text: '', color: activePenColor });
      pageTexts[idx] = {
        text: String(editor.innerText || '').replace(/\r\n/g, '\n'),
        color: activePenColor
      };
    }

    function restoreEditorFromPageText(idx) {
      while (pageTexts.length <= idx) pageTexts.push({ text: '', color: activePenColor });
      var pg = pageTexts[idx] || { text: '', color: activePenColor };
      editor.innerText = pg.text || '';
      editor.style.color = pg.color || activePenColor;
    }

    editor.addEventListener('input', syncEditorToPageText);
    editor.addEventListener('mousedown', function (ev) {
      if (activeTool !== 'text' || (wrap.dataset.bg || 'lined') !== 'lined') return;
      var rect = editor.getBoundingClientRect();
      var clickY = (ev.clientY - rect.top) + editor.scrollTop;
      var targetRow = Math.max(0, Math.floor((clickY - 4) / LINE_PITCH));
      var raw = String(editor.innerText || '').replace(/\r\n/g, '\n').replace(/\n$/, '');
      var lines = raw.length ? raw.split('\n') : [''];
      if (targetRow >= lines.length && targetRow <= 24) {
        ev.preventDefault();
        var pad = '\n'.repeat(targetRow - lines.length + (raw.length ? 1 : 0));
        editor.innerText = (raw.length ? raw : '') + pad;
        syncEditorToPageText();
        editor.focus();
        try {
          var range = document.createRange();
          range.selectNodeContents(editor);
          range.collapse(false);
          var sel = window.getSelection();
          if (sel) { sel.removeAllRanges(); sel.addRange(range); }
        } catch (_) {}
      }
    });

    // 2. ツールバーを「案1 × カラー2（チャコール無印）」スリム1段構成へ再構築
    var toolbar = panel.querySelector('.wb-toolbar');
    if (toolbar) {
      toolbar.innerHTML = [
        '<div class="le-wb-grp">',
        '  <button type="button" id="le-wb-btn-pen" class="le-wb-tbtn active" title="手書きペン" aria-label="手書きペン">' + ICO.pen + '</button>',
        '  <button type="button" class="le-wb-ink-btn active" data-le-col="#1E1F26" title="黒" aria-label="黒"><span class="le-wb-ink-dot" style="background:#1E1F26;"></span></button>',
        '  <button type="button" class="le-wb-ink-btn" data-le-col="#D64F72" title="赤" aria-label="赤"><span class="le-wb-ink-dot" style="background:#D64F72;"></span></button>',
        '  <button type="button" class="le-wb-ink-btn" data-le-col="#2E6F9E" title="青" aria-label="青"><span class="le-wb-ink-dot" style="background:#2E6F9E;"></span></button>',
        '  <span class="le-wb-sep"></span>',
        '  <button type="button" id="le-wb-btn-hl" class="le-wb-tbtn" title="蛍光マーカー" aria-label="蛍光マーカー"><span class="le-wb-hl-swatch"></span></button>',
        '  <button type="button" id="le-wb-btn-text" class="le-wb-tbtn" title="横罫にそのまま直接入力">' + ICO.text + '<span>入力</span></button>',
        '  <button type="button" id="le-wb-btn-tbox" class="le-wb-tbtn" title="好きな位置にテキスト枠を配置">' + ICO.tbox + '<span>枠</span></button>',
        '  <button type="button" id="le-wb-btn-eraser" class="le-wb-tbtn" title="消しゴム" aria-label="消しゴム">' + ICO.eraser + '</button>',
        '  <span class="le-wb-sep"></span>',
        '  <button type="button" id="wb-undo-btn" class="le-wb-tbtn" disabled title="戻る" aria-label="戻る">' + ICO.undo + '</button>',
        '  <button type="button" id="wb-redo-btn" class="le-wb-tbtn" disabled title="進む" aria-label="進む">' + ICO.redo + '</button>',
        '</div>',
        '<div class="le-wb-grp">',
        '  <div id="le-wb-pages-compact" style="display:flex;align-items:center;gap:3px;margin-right:2px;"></div>',
        '  <button type="button" id="le-wb-btn-settings" class="le-wb-tbtn is-bordered" title="用紙・太さ・ペンタブ設定" aria-label="設定">' + ICO.gear + '</button>',
        '  <button type="button" id="le-wb-btn-max" class="le-wb-tbtn is-bordered" title="最大化 / 分割" aria-label="最大化">' + ICO.max + '</button>',
        '  <button type="button" id="le-wb-btn-close" class="le-wb-tbtn is-bordered" title="閉じる" aria-label="閉じる">' + ICO.close + '</button>',
        '</div>'
      ].join('');
    }

    // 3. ⚙ 設定ポップオーバー（普段隠しておく詳細項目を集約）
    var pop = document.getElementById('le-wb-settings-pop');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'le-wb-settings-pop';
      pop.className = 'le-wb-settings-pop';
      pop.innerHTML = [
        '<div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:7px;margin-bottom:9px;border-bottom:1px solid #ECEFF4;">',
        '  <strong style="color:#2B303A;">板書・ペン設定</strong>',
        '  <button type="button" id="le-wb-pop-close" style="border:none;background:transparent;color:#667085;cursor:pointer;font-size:13px;padding:0 4px;">✕</button>',
        '</div>',
        '<div style="margin-bottom:9px;">',
        '  <div style="font-size:11px;font-weight:700;color:#667085;margin-bottom:5px;">用紙スタイル</div>',
        '  <div class="le-wb-seg-grid" style="grid-template-columns:repeat(4,1fr);">',
        '    <button type="button" class="le-wb-seg-btn active" data-le-bg="lined">横罫</button>',
        '    <button type="button" class="le-wb-seg-btn" data-le-bg="plain">白紙</button>',
        '    <button type="button" class="le-wb-seg-btn" data-le-bg="grid">方眼</button>',
        '    <button type="button" class="le-wb-seg-btn" data-le-bg="kanji">漢字</button>',
        '  </div>',
        '</div>',
        '<div style="margin-bottom:9px;">',
        '  <div style="font-size:11px;font-weight:700;color:#667085;margin-bottom:5px;">ペンの太さ</div>',
        '  <div class="le-wb-seg-grid" style="grid-template-columns:repeat(3,1fr);">',
        '    <button type="button" class="le-wb-seg-btn" data-le-sz="2.0">細</button>',
        '    <button type="button" class="le-wb-seg-btn active" data-le-sz="3.2">標準</button>',
        '    <button type="button" class="le-wb-seg-btn" data-le-sz="5.4">太</button>',
        '  </div>',
        '</div>',
        '<div style="padding-top:8px;border-top:1px solid #ECEFF4;margin-bottom:9px;">',
        '  <div style="font-size:11px;font-weight:700;color:#667085;margin-bottom:4px;">ペンタブ補正（標準ON）</div>',
        '  <label class="le-wb-pop-check"><span>しっかり接地（ズレ防止）</span><input type="checkbox" id="le-opt-firm" checked></label>',
        '  <label class="le-wb-pop-check"><span>美文字・手ブレ補正</span><input type="checkbox" id="le-opt-smooth" checked></label>',
        '  <label class="le-wb-pop-check"><span>手のひら誤反応防止</span><input type="checkbox" id="le-opt-palm" checked></label>',
        '  <label class="le-wb-pop-check"><span>2B 鉛筆タッチ</span><input type="checkbox" id="le-opt-pencil" checked></label>',
        '</div>',
        '<div style="padding-top:8px;border-top:1px solid #ECEFF4;display:flex;align-items:center;justify-content:space-between;">',
        '  <button type="button" id="le-wb-clear-btn" style="border:none;background:transparent;color:#B83B5E;font-size:11.5px;font-weight:700;cursor:pointer;padding:0;">このページを全消去</button>',
        '  <button type="button" id="le-wb-faq-btn" style="border:none;background:transparent;color:#2B303A;font-size:11.5px;font-weight:700;cursor:pointer;padding:0;">ペンタブFAQ</button>',
        '</div>'
      ].join('');
      panel.appendChild(pop);
    }

    // 4. フッターを整理（#wb-student-sel / #wb-self-label のプライバシー機構は100%そのまま保持）
    var saveBtn = document.getElementById('wb-save-btn');
    if (saveBtn) {
      saveBtn.innerHTML = ICO.save + '<span>保存</span>';
      var footerRight = document.createElement('div');
      footerRight.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;';
      var statusSpan = document.createElement('span');
      statusSpan.id = 'le-wb-save-status';
      statusSpan.className = 'le-wb-save-status';
      saveBtn.parentNode.insertBefore(footerRight, saveBtn);
      footerRight.appendChild(statusSpan);
      footerRight.appendChild(saveBtn);
    }

    function syncToolUi() {
      var penB = document.getElementById('le-wb-btn-pen');
      var hlB = document.getElementById('le-wb-btn-hl');
      var txtB = document.getElementById('le-wb-btn-text');
      var tboxB = document.getElementById('le-wb-btn-tbox');
      var erB = document.getElementById('le-wb-btn-eraser');
      if (penB) penB.classList.toggle('active', activeTool === 'pen');
      if (hlB) hlB.classList.toggle('subtle-active', activeTool === 'hl');
      if (txtB) txtB.classList.toggle('active', activeTool === 'text');
      if (tboxB) tboxB.classList.toggle('active', activeTool === 'tbox');
      if (erB) erB.classList.toggle('active', activeTool === 'eraser');
      panel.querySelectorAll('.le-wb-ink-btn').forEach(function (b) {
        var c = (b.getAttribute('data-le-col') || '').toLowerCase();
        b.classList.toggle('active', (activeTool === 'pen' || activeTool === 'text' || activeTool === 'tbox') && c === activePenColor.toLowerCase());
      });
      var isTxt = activeTool === 'text';
      var isTbox = activeTool === 'tbox';
      wrap.classList.toggle('is-tbox-mode', isTbox);
      editor.classList.toggle('is-text-mode', isTxt);
      editor.classList.toggle('is-pen-mode', !isTxt);
      canvas.classList.toggle('is-text-mode', isTxt || isTbox);
      canvas.classList.toggle('is-pen-mode', !isTxt && !isTbox);
      editor.style.color = activePenColor;
      if (!isTbox) selectedBoxId = null;
      renderSplitTextBoxes();
      if (isTxt || isTbox) {
        var ring = document.getElementById('wb-pen-hover-ring');
        if (ring) ring.style.display = 'none';
      }
    }

    function setSplitTool(tool, color) {
      activeTool = tool;
      if (color) {
        if (tool === 'pen' || tool === 'text' || tool === 'tbox') activePenColor = color;
      }
      if (typeof window.setWbTool === 'function') {
        var passColor = tool === 'hl' ? '#FDE047' : (tool === 'pen' ? activePenColor : '');
        window.setWbTool(tool === 'tbox' ? 'text' : tool, passColor, null);
      }
      syncToolUi();
      if (tool === 'text') {
        setTimeout(function () { editor.focus(); }, 15);
      }
    }

    function renderCompactPages() {
      var box = document.getElementById('le-wb-pages-compact');
      if (!box) return;
      var len = getPagesLen();
      var cur = getCurPageIdx();
      var html = '';
      for (var i = 0; i < len; i++) {
        html += '<button type="button" class="le-wb-pg-btn ' + (i === cur ? 'active' : '') + '" data-le-pg="' + i + '" title="ページ ' + (i + 1) + '">' + (i + 1) + '</button>';
      }
      html += '<button type="button" class="le-wb-pg-btn is-add" id="le-wb-add-pg" title="ページを追加" aria-label="ページを追加">+</button>';
      box.innerHTML = html;
      box.querySelectorAll('[data-le-pg]').forEach(function (b) {
        b.addEventListener('click', function () {
          var idx = Number(b.getAttribute('data-le-pg'));
          if (typeof window.switchWbPage === 'function') window.switchWbPage(idx);
        });
      });
      var addB = document.getElementById('le-wb-add-pg');
      if (addB) {
        addB.addEventListener('click', function () {
          if (typeof window.addWbPage === 'function') window.addWbPage();
        });
      }
    }

    // ツールボタン配線
    document.getElementById('le-wb-btn-pen').addEventListener('click', function () { setSplitTool('pen', activePenColor); });
    document.getElementById('le-wb-btn-hl').addEventListener('click', function () { setSplitTool('hl', '#FDE047'); });
    document.getElementById('le-wb-btn-text').addEventListener('click', function () { setSplitTool('text', activePenColor); });
    document.getElementById('le-wb-btn-tbox').addEventListener('click', function () { setSplitTool('tbox', activePenColor); });
    document.getElementById('le-wb-btn-eraser').addEventListener('click', function () { setSplitTool('eraser', ''); });
    panel.querySelectorAll('.le-wb-ink-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var col = b.getAttribute('data-le-col') || '#1E1F26';
        activePenColor = col;
        if (activeTool === 'text') {
          editor.style.color = col;
          syncEditorToPageText();
          syncToolUi();
          editor.focus();
        } else if (activeTool === 'tbox') {
          if (selectedBoxId) {
            var hit = getCurPageBoxes().find(function (x) { return x && x.id === selectedBoxId; });
            if (hit) hit.color = col;
          }
          syncToolUi();
        } else {
          setSplitTool('pen', col);
        }
      });
    });
    document.getElementById('wb-undo-btn').addEventListener('click', function () { if (typeof window.wbUndo === 'function') window.wbUndo(); });
    document.getElementById('wb-redo-btn').addEventListener('click', function () { if (typeof window.wbRedo === 'function') window.wbRedo(); });
    document.getElementById('le-wb-btn-settings').addEventListener('click', function () { pop.classList.toggle('open'); });
    document.getElementById('le-wb-pop-close').addEventListener('click', function () { pop.classList.remove('open'); });
    document.getElementById('le-wb-btn-max').addEventListener('click', function () { if (typeof window.toggleWbMaximize === 'function') window.toggleWbMaximize(); });
    document.getElementById('le-wb-btn-close').addEventListener('click', function () { pop.classList.remove('open'); if (typeof window.toggleWhiteboard === 'function') window.toggleWhiteboard(); });

    pop.querySelectorAll('[data-le-bg]').forEach(function (b) {
      b.addEventListener('click', function () {
        activeBg = b.getAttribute('data-le-bg') || 'lined';
        wrap.dataset.bg = activeBg;
        pop.querySelectorAll('[data-le-bg]').forEach(function (x) { x.classList.toggle('active', x === b); });
      });
    });
    pop.querySelectorAll('[data-le-sz]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = Number(b.getAttribute('data-le-sz')) || 3.2;
        var br = getBridge();
        if (br && typeof br.setSize === 'function') br.setSize(v);
        pop.querySelectorAll('[data-le-sz]').forEach(function (x) { x.classList.toggle('active', x === b); });
      });
    });
    ['firm', 'smooth', 'palm', 'pencil'].forEach(function (k) {
      var chk = document.getElementById('le-opt-' + k);
      if (!chk) return;
      chk.addEventListener('change', function () {
        var br = getBridge();
        var cfg = (br && typeof br.getCfg === 'function') ? br.getCfg() : null;
        if (cfg) cfg[k] = !!chk.checked;
        var legacyChk = document.getElementById('opt-' + k);
        if (legacyChk) legacyChk.checked = !!chk.checked;
      });
    });
    document.getElementById('le-wb-clear-btn').addEventListener('click', function () {
      pop.classList.remove('open');
      if (typeof window.wbClear === 'function') window.wbClear();
    });
    document.getElementById('le-wb-faq-btn').addEventListener('click', function () {
      pop.classList.remove('open');
      if (typeof window.openWbSettingsModal === 'function') window.openWbSettingsModal();
    });

    // 既存のページ切替・追加・消去・生徒分離関数を直接入力テキストと連動ラップ
    if (typeof window.switchWbPage === 'function' && !window.__leWrappedSwitchWb) {
      window.__leWrappedSwitchWb = true;
      var origSwitch = window.switchWbPage;
      window.switchWbPage = function (idx) {
        syncEditorToPageText();
        selectedBoxId = null;
        origSwitch(idx);
        restoreEditorFromPageText(idx);
        renderSplitTextBoxes();
        renderCompactPages();
      };
    }
    if (typeof window.addWbPage === 'function' && !window.__leWrappedAddWb) {
      window.__leWrappedAddWb = true;
      var origAdd = window.addWbPage;
      window.addWbPage = function () {
        syncEditorToPageText();
        selectedBoxId = null;
        origAdd();
        pageTexts.push({ text: '', color: activePenColor });
        pageBoxes.push([]);
        restoreEditorFromPageText(getCurPageIdx());
        renderSplitTextBoxes();
        renderCompactPages();
      };
    }
    if (typeof window.wbClear === 'function' && !window.__leWrappedClearWb) {
      window.__leWrappedClearWb = true;
      var origClear = window.wbClear;
      window.wbClear = function () {
        origClear();
        var idx = getCurPageIdx();
        pageTexts[idx] = { text: '', color: activePenColor };
        pageBoxes[idx] = [];
        selectedBoxId = null;
        editor.innerText = '';
        renderSplitTextBoxes();
      };
    }
    if (typeof window.renderWbPagesBar === 'function' && !window.__leWrappedRenderPages) {
      window.__leWrappedRenderPages = true;
      var origRenderPages = window.renderWbPagesBar;
      window.renderWbPagesBar = function () {
        try { origRenderPages(); } catch (_) {}
        renderCompactPages();
      };
    }
    if (typeof window.syncWbStudentIsolation === 'function' && !window.__leWrappedIsoWb) {
      window.__leWrappedIsoWb = true;
      var origIso = window.syncWbStudentIsolation;
      window.syncWbStudentIsolation = function () {
        var br = getBridge();
        var prevKey = lastTextScopeKey || (br && typeof br.getScopeKey === 'function' ? br.getScopeKey() : '');
        if (prevKey) {
          syncEditorToPageText();
          pageTextsByScope[prevKey] = pageTexts.map(function (p) { return { text: p.text, color: p.color }; });
          pageBoxesByScope[prevKey] = pageBoxes.map(function (arr) { return (arr || []).map(function (b) { return { id: b.id, x: b.x, y: b.y, color: b.color, text: b.text }; }); });
        }
        origIso();
        var nextKey = (br && typeof br.getScopeKey === 'function') ? br.getScopeKey() : '';
        if (nextKey && nextKey !== prevKey) {
          if (pageTextsByScope[nextKey]) {
            pageTexts = pageTextsByScope[nextKey].map(function (p) { return { text: p.text, color: p.color }; });
          } else {
            pageTexts = [{ text: '', color: activePenColor }];
          }
          if (pageBoxesByScope[nextKey]) {
            pageBoxes = pageBoxesByScope[nextKey].map(function (arr) { return (arr || []).map(function (b) { return { id: b.id, x: b.x, y: b.y, color: b.color, text: b.text }; }); });
          } else {
            pageBoxes = [[]];
          }
          selectedBoxId = null;
          restoreEditorFromPageText(getCurPageIdx());
          renderSplitTextBoxes();
          renderCompactPages();
        }
        lastTextScopeKey = nextKey || prevKey;
      };
    }

    // 5. 本物のクラウド保存エンジン（背景＋Klee One直接入力＋手書きストロークを合成してWebP書き出し→生徒の板書アルバム＆Firestore同期）
    function canvasHasVisibleInk(cvs) {
      if (!cvs || !cvs.width || !cvs.height) return false;
      try {
        var data = cvs.getContext('2d').getImageData(0, 0, cvs.width, cvs.height).data;
        for (var i = 3; i < data.length; i += 16) {
          if (data[i] > 8) return true;
        }
      } catch (_) {}
      return false;
    }

    function loadImgAsync(src) {
      return new Promise(function (resolve) {
        if (!src) { resolve(null); return; }
        var im = new Image();
        im.onload = function () { resolve(im); };
        im.onerror = function () { resolve(null); };
        im.src = src;
      });
    }

    function drawBgOnto(ctx, w, h, bgStyle, scaleRatio) {
      var s = scaleRatio || 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      if (bgStyle === 'lined') {
        ctx.strokeStyle = '#E6E9EE';
        ctx.lineWidth = Math.max(1, 1 * s);
        var pitch = LINE_PITCH * s;
        for (var y = pitch; y < h; y += pitch) {
          ctx.beginPath();
          ctx.moveTo(0, Math.round(y) - 0.5);
          ctx.lineTo(w, Math.round(y) - 0.5);
          ctx.stroke();
        }
      } else if (bgStyle === 'grid') {
        ctx.strokeStyle = '#E6E9EE';
        ctx.lineWidth = Math.max(1, 1 * s);
        var step = 28 * s;
        for (var gx = step; gx < w; gx += step) {
          ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
        }
        for (var gy = step; gy < h; gy += step) {
          ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
        }
      } else if (bgStyle === 'kanji') {
        var cell = 80 * s;
        ctx.strokeStyle = '#D5DBE3';
        ctx.lineWidth = Math.max(1, 1.4 * s);
        for (var kx = 0; kx < w; kx += cell) {
          for (var ky = 0; ky < h; ky += cell) {
            ctx.strokeRect(kx, ky, cell, cell);
            ctx.save();
            ctx.setLineDash([4 * s, 4 * s]);
            ctx.strokeStyle = '#E6E9EE';
            ctx.lineWidth = Math.max(1, 1 * s);
            ctx.beginPath();
            ctx.moveTo(kx + cell / 2, ky); ctx.lineTo(kx + cell / 2, ky + cell);
            ctx.moveTo(kx, ky + cell / 2); ctx.lineTo(kx + cell, ky + cell / 2);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    }

    function drawTextOnto(ctx, w, h, textObj, scaleRatio) {
      var raw = textObj && typeof textObj.text === 'string' ? textObj.text.replace(/\r\n/g, '\n') : '';
      if (!raw.trim()) return;
      var s = scaleRatio || 1;
      var padX = 20 * s;
      var pitch = LINE_PITCH * s;
      var fontSize = 20 * s;
      var maxWidth = Math.max(100, w - padX * 2);
      ctx.save();
      ctx.font = '400 ' + fontSize + 'px "Klee One", "Klee", "UD Digi Kyokasho N-R", "YuKyokasho", serif';
      ctx.fillStyle = (textObj && textObj.color) || '#1E1F26';
      ctx.textBaseline = 'alphabetic';
      var paras = raw.split('\n');
      var row = 0;
      for (var p = 0; p < paras.length; p++) {
        var line = paras[p];
        if (!line) { row++; continue; }
        var cur = '';
        for (var ci = 0; ci < line.length; ci++) {
          var ch = line[ci];
          if (cur && ctx.measureText(cur + ch).width > maxWidth) {
            var by1 = (row + 1) * pitch - (8 * s);
            if (by1 < h + pitch) ctx.fillText(cur, padX, by1);
            row++;
            cur = ch;
          } else {
            cur += ch;
          }
        }
        if (cur) {
          var by2 = (row + 1) * pitch - (8 * s);
          if (by2 < h + pitch) ctx.fillText(cur, padX, by2);
          row++;
        }
      }
      ctx.restore();
    }

    function drawBoxesOnto(ctx, w, h, boxes, scaleRatio) {
      if (!Array.isArray(boxes) || !boxes.length) return;
      var s = scaleRatio || 1;
      var fontSize = 19 * s;
      var lineH = 27.5 * s;
      var padX = 10 * s;
      var padY = 5 * s;
      var maxBoxW = 340 * s;
      ctx.save();
      ctx.font = '400 ' + fontSize + 'px "Klee One", "Klee", "UD Digi Kyokasho N-R", "YuKyokasho", serif';
      ctx.textBaseline = 'top';
      boxes.forEach(function (b) {
        var raw = b && typeof b.text === 'string' ? b.text.replace(/\r\n/g, '\n') : '';
        if (!raw.trim()) return;
        var bx = (Number(b.x) || 0) * s + padX;
        var by = (Number(b.y) || 0) * s + padY;
        ctx.fillStyle = (b && b.color) || '#1E1F26';
        var availW = Math.max(80 * s, Math.min(maxBoxW, w - bx - 12 * s));
        var paras = raw.split('\n');
        for (var p = 0; p < paras.length; p++) {
          var ln = paras[p];
          if (!ln) { by += lineH; continue; }
          var cur = '';
          for (var ci = 0; ci < ln.length; ci++) {
            var ch = ln[ci];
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

    async function exportSplitWbCompositePages() {
      syncEditorToPageText();
      var br = getBridge();
      var curIdx = getCurPageIdx();
      var rawPages = (br && typeof br.getPages === 'function') ? br.getPages().slice() : [null];
      if (canvas.width > 0 && canvas.height > 0) {
        rawPages[curIdx] = canvasHasVisibleInk(canvas) ? canvas.toDataURL('image/png') : null;
      }
      var rect = wrap.getBoundingClientRect();
      var cssW = Math.max(420, Math.round(rect.width || canvas.width || 720));
      var cssH = Math.max(320, Math.round(rect.height || canvas.height || 520));
      var targetW = Math.min(1120, Math.max(840, cssW));
      var scaleRatio = targetW / cssW;
      var targetH = Math.round(cssH * scaleRatio);
      var bgStyle = wrap.dataset.bg || 'lined';

      var total = Math.max(rawPages.length, pageTexts.length, pageBoxes.length);
      var out = [];
      for (var i = 0; i < total; i++) {
        var txtObj = pageTexts[i] || { text: '', color: activePenColor };
        var boxArr = Array.isArray(pageBoxes[i]) ? pageBoxes[i] : [];
        var hasText = !!(txtObj.text && txtObj.text.trim().length > 0);
        var hasBoxes = boxArr.some(function (b) { return b && String(b.text || '').trim().length > 0; });
        var strokeUrl = rawPages[i] || null;
        var strokeImg = null;
        var hasStroke = false;
        if (i === curIdx && canvas.width > 0 && canvas.height > 0) {
          hasStroke = canvasHasVisibleInk(canvas);
        } else if (strokeUrl) {
          strokeImg = await loadImgAsync(strokeUrl);
          if (strokeImg) {
            var chk = document.createElement('canvas');
            chk.width = Math.min(400, strokeImg.width || 400);
            chk.height = Math.min(300, strokeImg.height || 300);
            chk.getContext('2d').drawImage(strokeImg, 0, 0, chk.width, chk.height);
            hasStroke = canvasHasVisibleInk(chk);
          }
        }
        if (!hasText && !hasBoxes && !hasStroke) continue;

        var off = document.createElement('canvas');
        off.width = targetW;
        off.height = targetH;
        var octx = off.getContext('2d');
        drawBgOnto(octx, targetW, targetH, bgStyle, scaleRatio);
        drawTextOnto(octx, targetW, targetH, txtObj, scaleRatio);
        drawBoxesOnto(octx, targetW, targetH, boxArr, scaleRatio);
        if (i === curIdx && hasStroke) {
          octx.drawImage(canvas, 0, 0, targetW, targetH);
        } else if (hasStroke && strokeImg) {
          octx.drawImage(strokeImg, 0, 0, targetW, targetH);
        }
        var dataUrl = off.toDataURL('image/webp', 0.82);
        if (!dataUrl.startsWith('data:image/webp')) dataUrl = off.toDataURL('image/png');
        if (dataUrl.length > 350000) {
          var lighter = off.toDataURL('image/webp', 0.65);
          if (lighter.startsWith('data:image/webp')) dataUrl = lighter;
        }
        out.push(dataUrl);
      }
      return out;
    }

    function enforceSplitWbStudentIsolation() {
      var auth = window.AppAuth;
      var isT = !!(auth && typeof auth.isTeacher === 'function' && auth.isTeacher());
      var sel = document.getElementById('wb-student-sel');
      if (sel) {
        if (!isT) {
          sel.innerHTML = '';
          sel.disabled = true;
          sel.style.display = 'none';
        } else {
          sel.disabled = false;
        }
      }
    }

    function resolveR2TargetUidForSplitWb(studentId) {
      try {
        var v2 = window.TabitoPlatformV2;
        var realUser = (v2 && typeof v2.getRealSignedInUser === 'function') ? v2.getRealSignedInUser() : null;
        if (!realUser || !realUser.uid) return '';
        var auth = window.AppAuth;
        var isT = !!(auth && typeof auth.isTeacher === 'function' && auth.isTeacher());
        if (!isT) return String(realUser.uid);
        if (studentId && auth && typeof auth.getStudents === 'function') {
          var st = auth.getStudents().find(function (s) { return s && String(s.id) === String(studentId); });
          var linkedUid = st && (st.tabitoUid || st.firebaseUid);
          if (linkedUid && String(linkedUid).trim()) {
            return String(linkedUid).trim();
          }
        }
      } catch (_) {}
      return '';
    }

    function resolveSaveTarget() {
      enforceSplitWbStudentIsolation();
      var auth = window.AppAuth;
      var isT = !!(auth && typeof auth.isTeacher === 'function' && auth.isTeacher());
      var sel = document.getElementById('wb-student-sel');
      if (isT && sel && !sel.disabled && sel.style.display !== 'none' && sel.value) {
        var sid = String(sel.value);
        var optTxt = (sel.selectedIndex >= 0 && sel.options[sel.selectedIndex]) ? sel.options[sel.selectedIndex].text : sid;
        var cleanName = optTxt.replace(/\s*\([^)]*\)\s*$/, '').trim() || sid;
        return { studentId: sid, studentName: cleanName };
      }
      var st = (auth && typeof auth.getCurrentStudent === 'function') ? auth.getCurrentStudent() : (auth && auth.currentStudent ? auth.currentStudent : null);
      if (st && st.id && st.id !== 'haku' && st.id !== 'admin' && st.id !== 'guest') {
        return { studentId: String(st.id), studentName: String(st.name || st.id) };
      }
      return { studentId: '', studentName: '' };
    }

    async function performSplitWhiteboardSave() {
      var btn = document.getElementById('wb-save-btn');
      var statusEl = document.getElementById('le-wb-save-status');
      function setStatus(msg, isErr) {
        if (!statusEl) return;
        statusEl.textContent = msg || '';
        statusEl.classList.toggle('is-err', !!isErr);
      }

      var target = resolveSaveTarget();
      if (!target.studentId) {
        setStatus('保存する生徒（またはログイン）を選択してください', true);
        return { ok: false, reason: 'no_student' };
      }

      var pages = await exportSplitWbCompositePages();
      if (!pages.length) {
        setStatus('書くか入力してから保存してください', true);
        return { ok: false, reason: 'empty' };
      }

      var origHtml = btn ? btn.innerHTML : '';
      if (btn) {
        btn.disabled = true;
        btn.textContent = '保存中...';
      }
      setStatus('');

      var sid = target.studentId;
      var dateVal = getLocalIsoDateStr();
      var br = getBridge();
      var lmeta = (br && typeof br.getLessonMeta === 'function') ? br.getLessonMeta() : null;
      var lessonTitle = '';
      var lid = getLessonIdFromPath();
      var lessonTag = lid ? ('Lesson ' + lid) : 'テキスト授業';

      // Google/メール認証かつ対象生徒にUIDが紐づいている場合、非公開R2へ自動アップロード（未紐づけ4桁ID生徒は従来通りWebPのままlesson_hub_chunksで安全保存）
      var finalPages = pages.slice();
      try {
        var v2 = window.TabitoPlatformV2;
        if (v2 && typeof v2.uploadDataUrlOrBlobToPrivateR2 === 'function' && (v2.isRealGoogleOrEmailUser() || window.__TABITO_FORCE_R2_MEDIA__)) {
          var targetUid = resolveR2TargetUidForSplitWb(sid);
          if (targetUid || window.__TABITO_FORCE_R2_MEDIA__) {
            var upgraded = await Promise.all(finalPages.map(async function (p) {
              if (typeof p !== 'string' || !p.startsWith('data:image/')) return p;
              try {
                var up = await v2.uploadDataUrlOrBlobToPrivateR2(p, {
                  targetUid: targetUid || undefined,
                  category: 'boards',
                  lessonDate: dateVal
                });
                return (up && up.ok && up.key) ? up.key : p;
              } catch (_) {
                return p;
              }
            }));
            finalPages = upgraded;
          }
        }
      } catch (_) {}

      var revKey = 'haku_lesson_reviews_' + sid;
      var delKey = 'haku_deleted_lesson_reviews_' + sid;
      var list = [];
      try {
        var raw = (window.UserProgress && typeof window.UserProgress.safeLocalGet === 'function')
          ? window.UserProgress.safeLocalGet(revKey)
          : localStorage.getItem(revKey);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) list = parsed;
        }
      } catch (_) {}
      var delSet = new Set();
      try {
        var delRaw = localStorage.getItem(delKey);
        if (delRaw) {
          var delArr = JSON.parse(delRaw);
          if (Array.isArray(delArr)) delArr.forEach(function (x) { if (x) delSet.add(String(x)); });
        }
      } catch (_) {}
      list = list.filter(function (r) { return r && !r.isLegacyArchive && !delSet.has(String(r.id || '')); });
      if (sid !== '0022') {
        list = list.filter(function (r) { return !r.isSample && r.id !== 'rev_sample_20261129'; });
      }

      var isBoardOnlyRec = function (r) {
        if (!r || typeof r !== 'object') return false;
        if (r.entryKind === 'board') return true;
        var hasV = Array.isArray(r.vocab) && r.vocab.length > 0;
        var hasG = Array.isArray(r.grammar) && r.grammar.length > 0;
        var hasC = String(r.teacherComment || '').trim().length > 0;
        return !hasV && !hasG && !hasC && Array.isArray(r.boards) && r.boards.length > 0;
      };
      var existingSameDay = list.find(function (r) { return r && r.date === dateVal && !r.isSample && isBoardOnlyRec(r); });
      if (existingSameDay) {
        existingSameDay.entryKind = 'board';
        existingSameDay.boards = (Array.isArray(existingSameDay.boards) ? existingSameDay.boards : []).concat(finalPages);
        existingSameDay.updatedAt = Date.now();
        var tags = Array.isArray(existingSameDay.tags) ? existingSameDay.tags.slice() : [];
        if (lessonTag && tags.indexOf(lessonTag) === -1) tags.push(lessonTag);
        if (tags.indexOf('板書ノート') === -1) tags.push('板書ノート');
        existingSameDay.tags = tags;
      } else {
        list.unshift({
          id: 'rev_wb_' + Date.now(),
          date: dateVal,
          title: lessonTitle,
          entryKind: 'board',
          updatedAt: Date.now(),
          tags: [lessonTag, '板書ノート'],
          vocab: [],
          grammar: [],
          boards: finalPages
        });
      }

      var serialized = JSON.stringify(list);
      if (window.UserProgress && typeof window.UserProgress.safeLocalSet === 'function') {
        window.UserProgress.safeLocalSet(revKey, serialized, sid);
      } else {
        try { localStorage.setItem(revKey, serialized); } catch (_) {}
      }

      var cloudRes = { ok: false, reason: 'no_user_progress' };
      if (window.UserProgress && typeof window.UserProgress.syncLessonHubForStudent === 'function') {
        try {
          cloudRes = await window.UserProgress.syncLessonHubForStudent(sid);
        } catch (err) {
          cloudRes = { ok: false, reason: 'network_error', message: String((err && err.message) || err) };
        }
      }

      try {
        window.dispatchEvent(new CustomEvent('haku-lesson-hub-synced', { detail: { studentId: sid, source: 'textbook_wb' } }));
      } catch (_) {}

      if (btn) {
        btn.disabled = false;
        if (cloudRes && cloudRes.ok) {
          btn.classList.add('is-saved');
          btn.textContent = '✓ 保存済';
        } else {
          btn.innerHTML = origHtml;
        }
        setTimeout(function () {
          var b2 = document.getElementById('wb-save-btn');
          if (b2) {
            b2.classList.remove('is-saved');
            b2.innerHTML = origHtml;
          }
        }, 2200);
      }

      if (cloudRes && cloudRes.ok) {
        setStatus('✓ ' + target.studentName + ' さんへ保存しました（' + finalPages.length + '枚・クラウド同期済）', false);
      } else {
        setStatus('端末に保存しましたがクラウド同期に失敗しました（' + ((cloudRes && cloudRes.reason) || 'error') + '）', true);
      }
      return { ok: true, studentId: sid, studentName: target.studentName, count: finalPages.length, date: dateVal, cloud: cloudRes };
    }

    window.__HAKU_SAVE_SPLIT_WB__ = performSplitWhiteboardSave;
    window.saveWbPreview = performSplitWhiteboardSave;
    enforceSplitWbStudentIsolation();
    // Privacy guard: switching target student on #wb-student-sel must immediately isolate/clear board strokes & text
    var wbStuSelEl = document.getElementById('wb-student-sel');
    if (wbStuSelEl && !wbStuSelEl.__leBoundChange) {
      wbStuSelEl.__leBoundChange = true;
      wbStuSelEl.addEventListener('change', function () {
        var newSid = String(wbStuSelEl.value || '').trim();
        if (typeof window.syncWbStudentIsolation === 'function') {
          try { window.syncWbStudentIsolation(); } catch (_) {}
        }
        // Explicitly isolate text/boxes/canvas by selected dropdown student when switching targets directly
        var nextScope = 'sel_' + (newSid || 'none');
        if (lastTextScopeKey && lastTextScopeKey !== nextScope) {
          syncEditorToPageText();
          pageTextsByScope[lastTextScopeKey] = pageTexts.map(function (p) { return { text: p.text, color: p.color }; });
          pageBoxesByScope[lastTextScopeKey] = pageBoxes.map(function (arr) { return (arr || []).map(function (b) { return { id: b.id, x: b.x, y: b.y, color: b.color, text: b.text }; }); });
          if (pageTextsByScope[nextScope]) {
            pageTexts = pageTextsByScope[nextScope].map(function (p) { return { text: p.text, color: p.color }; });
          } else {
            pageTexts = [{ text: '', color: activePenColor }];
          }
          if (pageBoxesByScope[nextScope]) {
            pageBoxes = pageBoxesByScope[nextScope].map(function (arr) { return (arr || []).map(function (b) { return { id: b.id, x: b.x, y: b.y, color: b.color, text: b.text }; }); });
          } else {
            pageBoxes = [[]];
          }
          selectedBoxId = null;
          if (canvas && canvas.getContext) {
            try { canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height); } catch (_) {}
          }
          restoreEditorFromPageText(0);
          renderSplitTextBoxes();
          renderCompactPages();
        }
        lastTextScopeKey = nextScope;
      });
    }
    if (window.AppAuth && typeof window.AppAuth.onAuthStateChanged === 'function') {
      window.AppAuth.onAuthStateChanged(enforceSplitWbStudentIsolation);
    }
    syncToolUi();
    renderCompactPages();
  }

  function boot() {
    injectStyles();
    enhanceHeader();
    enhanceStepRoadmap();
    enhanceDialogueAvatars();
    enhanceLessonFooter();
    initSelectionToolbar();
    enhanceSplitWhiteboard();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
