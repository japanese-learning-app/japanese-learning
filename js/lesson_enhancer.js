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
      '      <a class="le-na-link" href="../textbooks.html?cat=daily&stage=' + encodeURIComponent(stageCode) + '">' + (ja ? '挑戦してみよう！日常会話 →' : 'Try Daily Conversation →') + '</a>',
      '      <a class="le-na-link" href="../textbooks.html?cat=travel&stage=' + encodeURIComponent(stageCode) + '">' + (ja ? '挑戦してみよう！旅行と日本生活 →' : 'Try Travel & Japan Life →') + '</a>',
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

    var modal = document.createElement('div');
    modal.id = 'le-dict-modal';
    modal.className = 'le-no-print';
    modal.innerHTML = '<div class="le-dict-box"><div class="le-dict-head"><strong id="le-dict-word">辞書検索</strong><button type="button" id="le-dict-close" style="background:rgba(255,255,255,0.2);border:1px solid rgba(255,255,255,0.45);color:#FFF;border-radius:999px;padding:3px 10px;cursor:pointer;font-weight:700;">✕</button></div><div class="le-dict-body" id="le-dict-body"></div></div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('show'); });
    document.getElementById('le-dict-close').addEventListener('click', function () { modal.classList.remove('show'); });

    var currentWord = '';
    function hideBar() { bar.classList.remove('show'); }

    function showSelectionBar(e) {
      if (e && (bar.contains(e.target) || modal.contains(e.target))) return;
      setTimeout(function () {
        var txt = getCleanSelectedJapanese();
        if (!txt || txt.length > 40 || !/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(txt)) {
          hideBar(); return;
        }
        currentWord = txt;
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) { hideBar(); return; }
        var rect = sel.getRangeAt(0).getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) { hideBar(); return; }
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
      var lid = getLessonIdFromPath() || 'Textbook';
      if (window.UserProgress && typeof window.UserProgress.addSavedVocab === 'function') {
        window.UserProgress.addSavedVocab({
          word: currentWord,
          reading: currentWord,
          meaning: '',
          level: 'Lesson ' + lid,
          source: 'textbook'
        });
      }
      var btn = document.getElementById('le-btn-save');
      var prev = btn.innerHTML;
      btn.classList.add('is-saved');
      btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span class="haku-lbl-full">保存しました</span><span class="haku-lbl-short">保存済</span>';
      setTimeout(function () { btn.classList.remove('is-saved'); btn.innerHTML = prev; hideBar(); }, 900);
    });

    document.getElementById('le-btn-dict').addEventListener('click', function () {
      if (!currentWord) return;
      var w = currentWord;
      hideBar();
      document.getElementById('le-dict-word').textContent = w;
      document.getElementById('le-dict-body').innerHTML = '<div style="color:#4D648D;">辞書を検索中...</div>';
      modal.classList.add('show');
      ensureSmartDictLoaded(function () {
        var lookupPromise = (window.SmartDictionary && typeof window.SmartDictionary.lookup === 'function')
          ? Promise.resolve(window.SmartDictionary.lookup(w))
          : Promise.resolve(null);
        lookupPromise.then(function (entry) {
          var reading = (entry && entry.reading) ? entry.reading : '';
          var meaning = (entry && (entry.meaning || entry.en || entry.ja)) ? (entry.meaning || entry.en || entry.ja) : '';
          var lid = getLessonIdFromPath() || 'Textbook';
          var html = '';
          if (reading) html += '<div style="font-size:0.8rem;color:#007396;font-weight:700;margin-bottom:4px;">読み：' + escHtml(reading) + '</div>';
          if (meaning) html += '<div style="font-size:0.94rem;font-weight:700;margin-bottom:12px;line-height:1.55;">' + escHtml(meaning) + '</div>';
          else html += '<div style="font-size:0.84rem;color:#4D648D;margin-bottom:12px;">内蔵辞書に詳細が見つかりませんでした。下のリンクから検索・保存できます。</div>';
          html += '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;">'
            + '<button type="button" id="le-dict-save-btn" style="background:#FDF2F5;color:#B8596E;border:1px solid #F0CDD6;border-radius:8px;padding:7px 14px;font-weight:800;cursor:pointer;">★ マイリストに保存</button>'
            + '<a href="../dictionary.html?q=' + encodeURIComponent(w) + '" target="_blank" rel="noopener" style="font-size:0.78rem;font-weight:800;color:#283655;">多言語辞書で詳しく見る →</a>'
            + '</div>';
          document.getElementById('le-dict-body').innerHTML = html;
          var sb = document.getElementById('le-dict-save-btn');
          if (sb) {
            sb.addEventListener('click', function () {
              if (window.UserProgress && typeof window.UserProgress.addSavedVocab === 'function') {
                window.UserProgress.addSavedVocab({ word: w, reading: reading || w, meaning: meaning || '', level: 'Lesson ' + lid, source: 'textbook' });
              }
              sb.textContent = '✓ マイリストに保存しました';
              sb.disabled = true;
            });
          }
        }).catch(function () {
          document.getElementById('le-dict-body').innerHTML = '<a href="../dictionary.html?q=' + encodeURIComponent(w) + '" target="_blank" rel="noopener" style="font-weight:800;color:#283655;">多言語辞書で「' + escHtml(w) + '」を開く →</a>';
        });
      });
    });
  }

  function boot() {
    injectStyles();
    enhanceHeader();
    enhanceStepRoadmap();
    enhanceDialogueAvatars();
    enhanceLessonFooter();
    initSelectionToolbar();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
