/**
 * かな 練習プリント＆A4横PDFダウンロード エンジン (v5 スリム左インデックス・Klee One 400)
 * 5種類のシート: 見本（濃・空欄なし） / なぞる（全体） / なぞる＋空欄 / テスト / 練習マス
 */

(function() {
  const HIRA_50ON = [
    ["あ", "い", "う", "え", "お"],
    ["か", "き", "く", "け", "こ"],
    ["さ", "し", "す", "せ", "そ"],
    ["た", "ち", "つ", "て", "と"],
    ["な", "に", "ぬ", "ね", "の"],
    ["は", "ひ", "ふ", "へ", "ほ"],
    ["ま", "み", "む", "め", "も"],
    ["や", "", "ゆ", "", "よ"],
    ["ら", "り", "る", "れ", "ろ"],
    ["わ", "", "を", "", "ん"]
  ];

  const KATA_50ON = [
    ["ア", "イ", "ウ", "エ", "オ"],
    ["カ", "キ", "ク", "ケ", "コ"],
    ["サ", "シ", "ス", "セ", "ソ"],
    ["タ", "チ", "ツ", "テ", "ト"],
    ["ナ", "ニ", "ヌ", "ネ", "ノ"],
    ["ハ", "ヒ", "フ", "ヘ", "ホ"],
    ["マ", "ミ", "ム", "メ", "モ"],
    ["ヤ", "", "ユ", "", "ヨ"],
    ["ラ", "リ", "ル", "レ", "ロ"],
    ["ワ", "", "ヲ", "", "ン"]
  ];

  const ROMAJI_50ON = [
    ["a", "i", "u", "e", "o"],
    ["ka", "ki", "ku", "ke", "ko"],
    ["sa", "shi", "su", "se", "so"],
    ["ta", "chi", "tsu", "te", "to"],
    ["na", "ni", "nu", "ne", "no"],
    ["ha", "hi", "fu", "he", "ho"],
    ["ma", "mi", "mu", "me", "mo"],
    ["ya", "", "yu", "", "yo"],
    ["ra", "ri", "ru", "re", "ro"],
    ["wa", "", "wo", "", "n"]
  ];

  const HIRA_DAKUON = [
    ["が", "ぎ", "ぐ", "げ", "ご"],
    ["ざ", "じ", "ず", "ぜ", "ぞ"],
    ["だ", "ぢ", "づ", "で", "ど"],
    ["ば", "び", "ぶ", "べ", "ぼ"],
    ["ぱ", "ぴ", "ぷ", "ぺ", "ぽ"]
  ];

  const KATA_DAKUON = [
    ["ガ", "ギ", "グ", "ゲ", "ゴ"],
    ["ザ", "ジ", "ズ", "ゼ", "ゾ"],
    ["ダ", "ヂ", "ヅ", "デ", "ド"],
    ["バ", "ビ", "ブ", "ベ", "ボ"],
    ["パ", "ピ", "プ", "ペ", "ポ"]
  ];

  const ROMAJI_DAKUON = [
    ["ga", "gi", "gu", "ge", "go"],
    ["za", "ji", "zu", "ze", "zo"],
    ["da", "ji", "zu", "de", "do"],
    ["ba", "bi", "bu", "be", "bo"],
    ["pa", "pi", "pu", "pe", "po"]
  ];

  const HIRA_YOUON = [
    ["きゃ", "きゅ", "きょ"],
    ["しゃ", "しゅ", "しょ"],
    ["ちゃ", "ちゅ", "ちょ"],
    ["にゃ", "にゅ", "にょ"],
    ["ひゃ", "ひゅ", "ひょ"],
    ["みゃ", "みゅ", "みょ"],
    ["りゃ", "りゅ", "りょ"],
    ["ぎゃ", "ぎゅ", "ぎょ"],
    ["じゃ", "じゅ", "じょ"],
    ["びゃ", "びゅ", "びょ"],
    ["ぴゃ", "ぴゅ", "ぴょ"]
  ];

  const KATA_YOUON = [
    ["キャ", "キュ", "キョ"],
    ["シャ", "シュ", "ショ"],
    ["チャ", "チュ", "チョ"],
    ["ニャ", "ニュ", "ニョ"],
    ["ヒャ", "ヒュ", "ヒョ"],
    ["ミャ", "ミュ", "ミョ"],
    ["リャ", "リュ", "リョ"],
    ["ギャ", "ギュ", "ギョ"],
    ["ジャ", "ジュ", "ジョ"],
    ["ビャ", "ビュ", "ビョ"],
    ["ピャ", "ピュ", "ピョ"]
  ];

  const ROMAJI_YOUON = [
    ["kya", "kyu", "kyo"],
    ["sha", "shu", "sho"],
    ["cha", "chu", "cho"],
    ["nya", "nyu", "nyo"],
    ["hya", "hyu", "hyo"],
    ["mya", "myu", "myo"],
    ["rya", "ryu", "ryo"],
    ["gya", "gyu", "gyo"],
    ["ja", "ju", "jo"],
    ["bya", "byu", "byo"],
    ["pya", "pyu", "pyo"]
  ];

  const KATA_TOKUSHU = [
    ["シェ", "ジェ", "チェ", "ティ"],
    ["ディ", "デュ", "トゥ", "ドゥ"],
    ["ファ", "フィ", "フェ", "フォ"],
    ["ウィ", "ウェ", "ウォ", "ヴ"],
    ["ヴァ", "ヴィ", "ヴェ", "ヴォ"],
    ["ツァ", "ツィ", "ツェ", "ツォ"]
  ];

  const ROMAJI_TOKUSHU = [
    ["she", "je", "che", "ti"],
    ["di", "dyu", "tu", "du"],
    ["fa", "fi", "fe", "fo"],
    ["wi", "we", "wo", "vu"],
    ["va", "vi", "ve", "vo"],
    ["tsa", "tsi", "tse", "tso"]
  ];

  function ensureStyles() {
    if (typeof document === "undefined" || !document.head) return;
    const existing = document.getElementById("kana-print-engine-styles");
    if (existing) existing.remove();
    const style = document.createElement("style");
    style.id = "kana-print-engine-styles";
    style.textContent = `
      .a4-sheet-page {
        width: 100%;
        min-width: 780px;
        max-width: 880px;
        aspect-ratio: 297 / 210;
        margin: 0 auto 18px auto;
        padding: 16px 20px;
        background: #FFFFFF;
        box-shadow: 0 4px 16px rgba(30, 31, 38, 0.06);
        border: 1px solid #D9DFEA;
        border-radius: 10px;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        justify-content: center;
      }
      .page-break {
        page-break-before: always;
        break-before: page;
      }
      .tianzige-cell {
        aspect-ratio: 1 / 1;
        width: 100%;
        box-sizing: border-box;
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .kana-handwriting-glyph {
        font-family: 'Klee One', 'UD Digi Kyokasho N-R', 'YuKyokasho', cursive, sans-serif !important;
        font-weight: 400;
        line-height: 1;
        user-select: none;
      }
      .kana-glyph-single {
        font-size: 56px;
      }
      .kana-glyph-combo {
        font-size: 34px;
        letter-spacing: -1px;
      }
      .kana-pdf-scroll-hint {
        display: none;
        font-size: 0.76rem;
        color: #52627A;
        font-weight: 700;
        margin-bottom: 6px;
        text-align: center;
      }
      @media (max-width: 820px) {
        .kana-pdf-scroll-hint {
          display: block;
        }
      }
      @media print {
        @page {
          size: A4 landscape;
          margin: 8mm 10mm;
        }
        body {
          background: #FFFFFF !important;
          margin: 0 !important;
          padding: 0 !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body * {
          visibility: hidden !important;
        }
        #printable-sheet-wrapper, #printable-sheet-area, #printable-sheet-area * {
          visibility: visible !important;
        }
        #printable-sheet-wrapper {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
          overflow: visible !important;
        }
        .a4-sheet-page {
          box-shadow: none !important;
          border: none !important;
          border-radius: 0 !important;
          margin: 0 auto !important;
          padding: 0 !important;
          width: 277mm !important;
          min-width: 277mm !important;
          height: 190mm !important;
          max-width: none !important;
          aspect-ratio: auto !important;
        }
        .kana-glyph-single {
          font-size: 20.5mm !important;
        }
        .kana-glyph-combo {
          font-size: 12.5mm !important;
        }
        .no-print {
          display: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  window.KanaPrintSheetEngine = {
    containerId: "kana-print-studio-container",
    currentType: "hiragana",   // "hiragana" | "katakana"
    currentSet: "all",         // 常に全範囲まとめて一括表示・出力
    currentStyle: "model",     // "model" | "trace_full" | "trace_pair" | "test" | "blank"

    init(containerId = "kana-print-studio-container", opts = null) {
      this.containerId = containerId;
      this.currentSet = "all";
      if (window.WritingResume && typeof window.WritingResume.load === 'function') {
        const saved = window.WritingResume.load().kanaPdf;
        if (saved && saved.script) this.currentType = saved.script;
        if (saved && saved.style) this.currentStyle = saved.style;
      }
      if (opts && opts.script) this.currentType = opts.script;
      if (opts && opts.style) this.currentStyle = opts.style;
      ensureStyles();
      this.render();
    },

    setType(t) {
      this.currentType = t;
      this.currentSet = "all";
      if (window.WritingResume && typeof window.WritingResume.saveKanaPdf === 'function') {
        window.WritingResume.saveKanaPdf(this.currentType, this.currentStyle);
      }
      this.render();
    },

    setSet(s) {
      this.currentSet = "all";
      this.render();
    },

    setStyle(st) {
      this.currentStyle = st;
      if (window.WritingResume && typeof window.WritingResume.saveKanaPdf === 'function') {
        window.WritingResume.saveKanaPdf(this.currentType, this.currentStyle);
      }
      this.render();
    },

    render() {
      const container = document.getElementById(this.containerId);
      if (!container) return;

      const isHira = (this.currentType === "hiragana");

      container.innerHTML = `
        <div class="pdf-studio-grid">
          <!-- Slim 1-column left index (164px): Script (Top) -> Sheet Type (All sets combined, English UI) -->
          <div class="pdf-slim-sidebar no-print">
            <div>
              <div class="pdf-slim-sec-title">Script</div>
              <div class="pdf-slim-btn-col">
                <button type="button" class="pdf-slim-btn ${isHira ? "active-soft" : ""}" onclick="KanaPrintSheetEngine.setType('hiragana')">Hiragana</button>
                <button type="button" class="pdf-slim-btn ${!isHira ? "active-soft" : ""}" onclick="KanaPrintSheetEngine.setType('katakana')">Katakana</button>
              </div>
            </div>

            <div style="border-top:1px solid #EEF2F8; padding-top:10px;">
              <div class="pdf-slim-sec-title">Sheet Type</div>
              <div class="pdf-slim-btn-col">
                <button type="button" class="pdf-slim-btn ${this.currentStyle === "model" ? "active" : ""}" onclick="KanaPrintSheetEngine.setStyle('model')">Model</button>
                <button type="button" class="pdf-slim-btn ${this.currentStyle === "trace_full" ? "active" : ""}" onclick="KanaPrintSheetEngine.setStyle('trace_full')">Trace (Full)</button>
                <button type="button" class="pdf-slim-btn ${this.currentStyle === "trace_pair" ? "active" : ""}" onclick="KanaPrintSheetEngine.setStyle('trace_pair')">Trace + Blank</button>
                <button type="button" class="pdf-slim-btn ${this.currentStyle === "test" ? "active" : ""}" onclick="KanaPrintSheetEngine.setStyle('test')">Test</button>
                <button type="button" class="pdf-slim-btn ${this.currentStyle === "blank" ? "active" : ""}" onclick="KanaPrintSheetEngine.setStyle('blank')">Grid Paper</button>
              </div>
            </div>

            <div style="border-top:1px solid #EEF1F6; padding-top:10px; display:flex; flex-direction:column; gap:6px;">
              <button type="button" id="btn-download-pdf" onclick="KanaPrintSheetEngine.downloadPDF()" style="width:100%; background:#435E87; color:#FFFFFF; border:none; padding:9px 10px; border-radius:6px; font-weight:800; font-size:0.78rem; cursor:pointer;">
                Download PDF (A4)
              </button>
              <button type="button" onclick="KanaPrintSheetEngine.printSheet()" style="width:100%; background:#FFFFFF; color:#2F4066; border:1px solid #DCE2EC; padding:8px 10px; border-radius:6px; font-weight:800; font-size:0.78rem; cursor:pointer;">
                Print A4
              </button>
              <button type="button" onclick="KanaPrintSheetEngine.downloadStandaloneHTML()" style="width:100%; background:#FAFBFD; color:#647084; border:1px solid #E5E8EE; padding:7px 10px; border-radius:6px; font-weight:700; font-size:0.75rem; cursor:pointer;">
                Save HTML
              </button>
            </div>
          </div>

          <!-- Right A4 Preview -->
          <div style="min-width:0;">
            <div class="no-print kana-pdf-scroll-hint">Swipe left/right to preview full sheet</div>
            <div id="printable-sheet-wrapper" style="width:100%; box-sizing:border-box; background:#F2F4F7; border:1.5px solid #E5E8EE; border-radius:4px; padding:14px 10px; overflow-x:auto; -webkit-overflow-scrolling:touch;">
              <div id="printable-sheet-area" style="width:100%; min-width:780px; max-width:880px; margin:0 auto;">
                ${this.generateSheetPagesHTML()}
              </div>
            </div>
          </div>
        </div>
      `;
    },

    generateSheetPagesHTML() {
      if (this.currentStyle === "blank") {
        return `
          <div class="a4-sheet-page">
            ${this.renderBlank70GridSheet()}
          </div>
        `;
      }

      const isPairMode = (this.currentStyle === "trace_pair");
      const expand50on = () => (isPairMode ? ["50on_p1", "50on_p2"] : ["50on_single"]);

      let pageList = [];
      if (this.currentSet === "all") {
        pageList = [...expand50on(), "dakuon", "youon"];
        if (this.currentType === "katakana") {
          pageList.push("tokushu");
        }
      } else if (this.currentSet === "50on") {
        pageList = expand50on();
      } else {
        pageList = [this.currentSet];
      }

      return pageList.map((s, idx) => `
        <div class="a4-sheet-page ${idx > 0 ? "page-break" : ""}">
          ${this.renderSingleSheet(s)}
        </div>
      `).join("");
    },

    renderSingleSheet(setName) {
      if (this.currentStyle === "blank") {
        return this.renderBlank70GridSheet();
      }

      const isHira = (this.currentType === "hiragana");
      const isPairMode = (this.currentStyle === "trace_pair");
      const scriptLabel = isHira ? "ひらがな" : "カタカナ";
      const scriptLabelEn = isHira ? "Hiragana" : "Katakana";

      const styleBadgeMap = {
        model: "見本",
        trace_full: "なぞる（全体）",
        trace_pair: "なぞる＋空欄",
        test: "テスト"
      };
      const styleBadgeMapEn = {
        model: "Model",
        trace_full: "Trace Full",
        trace_pair: "Trace + Blank",
        test: "Test"
      };
      const styleLabel = styleBadgeMap[this.currentStyle] || "";
      const styleLabelEn = styleBadgeMapEn[this.currentStyle] || "";

      let setLabel = "";
      let setLabelEn = "";
      let subNote = "";
      let subNoteEn = "";
      let gridHTML = "";

      if (setName === "50on_p1" || setName === "50on_p2") {
        const isP2 = (setName === "50on_p2");
        const startCol = isP2 ? 5 : 0;
        const allCols = isHira ? HIRA_50ON : KATA_50ON;
        const cols = allCols.slice(startCol, startCol + 5);
        const romajiCols = ROMAJI_50ON.slice(startCol, startCol + 5);
        setLabel = isP2 ? "五十音（2/2：は〜わ行）" : "五十音（1/2：あ〜な行）";
        setLabelEn = isP2 ? "Basic (2/2: ha–wa rows)" : "Basic (1/2: a–na rows)";
        subNote = "右：なぞる ／ 左：空欄（自分で書く）";
        subNoteEn = "Right: Trace / Left: Write on your own";

        gridHTML = `
          <div style="display:grid; grid-template-columns:repeat(10, 1fr); gap:0; border:2px solid #475569; background:#FFFFFF; width:100%; box-sizing:border-box;">
            ${Array.from({ length: 5 }).map((_, r) => {
              return [4, 3, 2, 1, 0].map(cNum => {
                const char = cols[cNum][r] || "";
                const romaji = romajiCols[cNum][r] || "";
                const targetCell = this.renderCell(char, romaji, isHira, false);
                const practiceCell = char
                  ? this.renderCell("", "", isHira, true)
                  : this.renderCell("", "", isHira, false);
                return practiceCell + targetCell;
              }).join("");
            }).join("")}
          </div>
        `;
      } else if (setName === "50on_single" || setName === "50on") {
        const cols = isHira ? HIRA_50ON : KATA_50ON;
        const romajiCols = ROMAJI_50ON;
        setLabel = `五十音（${styleLabel}）`;
        setLabelEn = `Basic (${styleLabelEn})`;
        subNote = (this.currentStyle === "test") ? "ローマ字を見て書く" : (this.currentStyle === "trace_full" ? "うすい文字をなぞる" : "");
        subNoteEn = (this.currentStyle === "test") ? "Look at the romaji and write the kana" : (this.currentStyle === "trace_full" ? "Trace over the light gray letters" : "");
        gridHTML = `
          <div style="display:grid; grid-template-columns:repeat(10, 1fr); gap:0; border:2px solid #475569; background:#FFFFFF; width:100%; box-sizing:border-box;">
            ${Array.from({ length: 5 }).map((_, r) => {
              return Array.from({ length: 10 }).map((_, cIdx) => {
                const colNum = 9 - cIdx;
                const char = cols[colNum][r] || "";
                const romaji = romajiCols[colNum][r] || "";
                return this.renderCell(char, romaji, isHira, false);
              }).join("");
            }).join("")}
          </div>
        `;
      } else if (setName === "dakuon") {
        const cols = isHira ? HIRA_DAKUON : KATA_DAKUON;
        const romajiCols = ROMAJI_DAKUON;
        setLabel = `濁音・半濁音（${styleLabel}）`;
        setLabelEn = `Dakuon & Handakuon (${styleLabelEn})`;
        if (isPairMode) {
          subNote = "右：なぞる ／ 左：空欄（自分で書く）";
          subNoteEn = "Right: Trace / Left: Write on your own";
          gridHTML = `
            <div style="display:grid; grid-template-columns:repeat(10, 1fr); gap:0; border:2px solid #475569; background:#FFFFFF; width:100%; box-sizing:border-box;">
              ${Array.from({ length: 5 }).map((_, r) => {
                return [4, 3, 2, 1, 0].map(cNum => {
                  const char = cols[cNum][r] || "";
                  const romaji = romajiCols[cNum][r] || "";
                  const targetCell = this.renderCell(char, romaji, isHira, false);
                  const practiceCell = this.renderCell("", "", isHira, true);
                  return practiceCell + targetCell;
                }).join("");
              }).join("")}
            </div>
          `;
        } else {
          subNote = (this.currentStyle === "test") ? "ローマ字を見て書く" : (this.currentStyle === "trace_full" ? "うすい文字をなぞる" : "");
          subNoteEn = (this.currentStyle === "test") ? "Look at the romaji and write the kana" : (this.currentStyle === "trace_full" ? "Trace over the light gray letters" : "");
          gridHTML = `
            <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:0; border:2px solid #475569; background:#FFFFFF; width:56%; margin:0 auto; box-sizing:border-box;">
              ${Array.from({ length: 5 }).map((_, r) => {
                return [4, 3, 2, 1, 0].map(cNum => {
                  const char = cols[cNum][r] || "";
                  const romaji = romajiCols[cNum][r] || "";
                  return this.renderCell(char, romaji, isHira, false);
                }).join("");
              }).join("")}
            </div>
          `;
        }
      } else if (setName === "youon") {
        const cols = isHira ? HIRA_YOUON : KATA_YOUON;
        const romajiCols = ROMAJI_YOUON;
        setLabel = `拗音（${styleLabel}）`;
        setLabelEn = `Combos / Youon (${styleLabelEn})`;
        if (isPairMode) {
          subNote = "上：なぞる ／ 下：空欄（自分で書く）";
          subNoteEn = "Top: Trace / Bottom: Write on your own";
          gridHTML = `
            <div style="display:grid; grid-template-columns:repeat(11, 1fr); gap:0; border:2px solid #475569; background:#FFFFFF; width:100%; box-sizing:border-box;">
              ${Array.from({ length: 3 }).map((_, r) => {
                const modelRow = Array.from({ length: 11 }).map((_, cIdx) => {
                  const colNum = 10 - cIdx;
                  const char = cols[colNum][r] || "";
                  const romaji = romajiCols[colNum][r] || "";
                  return this.renderCell(char, romaji, isHira, false);
                }).join("");
                const practiceRow = Array.from({ length: 11 }).map(() => {
                  return this.renderCell("", "", isHira, true);
                }).join("");
                return modelRow + practiceRow;
              }).join("")}
            </div>
          `;
        } else {
          subNote = (this.currentStyle === "test") ? "ローマ字を見て書く" : (this.currentStyle === "trace_full" ? "うすい文字をなぞる" : "");
          subNoteEn = (this.currentStyle === "test") ? "Look at the romaji and write the kana" : (this.currentStyle === "trace_full" ? "Trace over the light gray letters" : "");
          gridHTML = `
            <div style="display:grid; grid-template-columns:repeat(11, 1fr); gap:0; border:2px solid #475569; background:#FFFFFF; width:100%; box-sizing:border-box;">
              ${Array.from({ length: 3 }).map((_, r) => {
                return Array.from({ length: 11 }).map((_, cIdx) => {
                  const colNum = 10 - cIdx;
                  const char = cols[colNum][r] || "";
                  const romaji = romajiCols[colNum][r] || "";
                  return this.renderCell(char, romaji, isHira, false);
                }).join("");
              }).join("")}
            </div>
          `;
        }
      } else if (setName === "tokushu") {
        const cols = KATA_TOKUSHU;
        const romajiCols = ROMAJI_TOKUSHU;
        setLabel = `外来語・特殊音（${styleLabel}）`;
        setLabelEn = `Foreign Sounds (${styleLabelEn})`;
        if (isPairMode) {
          subNote = "右：なぞる ／ 左：空欄（自分で書く）";
          subNoteEn = "Right: Trace / Left: Write on your own";
          gridHTML = `
            <div style="display:grid; grid-template-columns:repeat(12, 1fr); gap:0; border:2px solid #475569; background:#FFFFFF; width:100%; box-sizing:border-box;">
              ${Array.from({ length: 4 }).map((_, r) => {
                return [5, 4, 3, 2, 1, 0].map(cNum => {
                  const char = cols[cNum][r] || "";
                  const romaji = romajiCols[cNum][r] || "";
                  const targetCell = this.renderCell(char, romaji, isHira, false);
                  const practiceCell = this.renderCell("", "", isHira, true);
                  return practiceCell + targetCell;
                }).join("");
              }).join("")}
            </div>
          `;
        } else {
          subNote = (this.currentStyle === "test") ? "ローマ字を見て書く" : (this.currentStyle === "trace_full" ? "うすい文字をなぞる" : "");
          subNoteEn = (this.currentStyle === "test") ? "Look at the romaji and write the kana" : (this.currentStyle === "trace_full" ? "Trace over the light gray letters" : "");
          gridHTML = `
            <div style="display:grid; grid-template-columns:repeat(6, 1fr); gap:0; border:2px solid #475569; background:#FFFFFF; width:68%; margin:0 auto; box-sizing:border-box;">
              ${Array.from({ length: 4 }).map((_, r) => {
                return [5, 4, 3, 2, 1, 0].map(cNum => {
                  const char = cols[cNum][r] || "";
                  const romaji = romajiCols[cNum][r] || "";
                  return this.renderCell(char, romaji, isHira, false);
                }).join("");
              }).join("")}
            </div>
          `;
        }
      }

      return `
        <div style="width:100%; box-sizing:border-box;">
          <div class="kana-sheet-header" style="display:flex; align-items:flex-end; justify-content:space-between; margin-bottom:8px; gap:12px;">
            <div>
              <div style="font-size:1.08rem; font-weight:800; color:#1E1F26; letter-spacing:0.05em; line-height:1.25;">
                ${scriptLabel} ${setLabel}
              </div>
              <div class="kana-sheet-title-en" style="font-size:0.74rem; font-weight:700; color:#52627A; margin-top:2px; letter-spacing:0.02em;">
                ${scriptLabelEn} ${setLabelEn}
              </div>
            </div>
            ${subNote ? `
              <div style="text-align:right;">
                <div style="font-size:0.76rem; font-weight:700; color:#475569; line-height:1.25;">${subNote}</div>
                ${subNoteEn ? `<div class="kana-sheet-note-en" style="font-size:0.68rem; font-weight:600; color:#64748B; margin-top:2px;">${subNoteEn}</div>` : ""}
              </div>
            ` : ""}
          </div>
          ${gridHTML}
        </div>
      `;
    },

    renderCell(char, romaji, isHira, isBlankPractice = false) {
      if (!char && !isBlankPractice) {
        return `
          <div class="tianzige-cell" style="border:1px solid #94A3B8; background:#F8FAFC;">
            <div style="position:absolute; inset:0; pointer-events:none;">
              <div style="position:absolute; top:50%; left:0; right:0; border-top:1px dashed #CBD5E1;"></div>
              <div style="position:absolute; left:50%; top:0; bottom:0; border-left:1px dashed #CBD5E1;"></div>
            </div>
          </div>
        `;
      }

      let charContent = "";
      const glyphSizeClass = (char && char.length > 1) ? "kana-glyph-combo" : "kana-glyph-single";

      if (isBlankPractice || this.currentStyle === "blank") {
        charContent = "";
      } else if (this.currentStyle === "test") {
        charContent = `
          <div style="position:absolute; top:4px; left:6px; font-size:0.76rem; font-weight:800; color:#283655; font-family:'Courier New', monospace;">
            ${romaji}
          </div>
        `;
      } else if (this.currentStyle === "model") {
        charContent = `
          <div class="kana-handwriting-glyph ${glyphSizeClass}" style="color:#1E1F26;">
            ${char}
          </div>
          ${romaji ? `<div style="position:absolute; bottom:2px; right:4px; font-size:0.68rem; color:#64748B; font-weight:700;">${romaji}</div>` : ""}
        `;
      } else if (this.currentStyle === "trace_full" || this.currentStyle === "trace_pair") {
        charContent = `
          <div class="kana-handwriting-glyph ${glyphSizeClass}" style="color:rgba(30, 31, 38, 0.24);">
            ${char}
          </div>
          ${romaji ? `<div style="position:absolute; bottom:2px; right:4px; font-size:0.68rem; color:#94A3B8; font-weight:700;">${romaji}</div>` : ""}
        `;
      }

      return `
        <div class="tianzige-cell" style="border:1px solid #94A3B8; background:#FFFFFF;">
          <div style="position:absolute; inset:0; pointer-events:none;">
            <div style="position:absolute; top:50%; left:0; right:0; border-top:1px dashed #CBD5E1;"></div>
            <div style="position:absolute; left:50%; top:0; bottom:0; border-left:1px dashed #CBD5E1;"></div>
          </div>
          ${charContent}
        </div>
      `;
    },

    renderBlank70GridSheet() {
      return `
        <div style="width:100%; box-sizing:border-box;">
          <div class="kana-sheet-header" style="display:flex; align-items:flex-end; justify-content:space-between; margin-bottom:8px; gap:12px;">
            <div>
              <div style="font-size:1.08rem; font-weight:800; color:#1E1F26; letter-spacing:0.05em; line-height:1.25;">
                練習マス（70マス）
              </div>
              <div class="kana-sheet-title-en" style="font-size:0.74rem; font-weight:700; color:#52627A; margin-top:2px; letter-spacing:0.02em;">
                Blank Practice Grid (70 squares)
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:0.76rem; font-weight:700; color:#475569; line-height:1.25;">たて7段 × よこ10列</div>
              <div class="kana-sheet-note-en" style="font-size:0.68rem; font-weight:600; color:#64748B; margin-top:2px;">7 rows × 10 columns</div>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:repeat(10, 1fr); gap:0; border:2px solid #475569; background:#FFFFFF; width:90%; margin:0 auto; box-sizing:border-box;">
            ${Array.from({ length: 7 }).map(() => {
              return Array.from({ length: 10 }).map(() => `
                <div class="tianzige-cell" style="border:1px solid #94A3B8; background:#FFFFFF;">
                  <div style="position:absolute; inset:0; pointer-events:none;">
                    <div style="position:absolute; top:50%; left:0; right:0; border-top:1px dashed #CBD5E1;"></div>
                    <div style="position:absolute; left:50%; top:0; bottom:0; border-left:1px dashed #CBD5E1;"></div>
                  </div>
                </div>
              `).join("");
            }).join("")}
          </div>
        </div>
      `;
    },

    buildStandaloneDoc(includePrintButton = false) {
      const isHira = (this.currentType === "hiragana");
      const sheetHTML = this.generateSheetPagesHTML();
      return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <title>${isHira ? "ひらがな" : "カタカナ"} 練習プリント</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Klee+One:wght@400;600&family=Noto+Sans+JP:wght@400;700;900&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 landscape;
      margin: 8mm 10mm;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: ${includePrintButton ? "10px" : "0"};
      font-family: 'Noto Sans JP', sans-serif;
      background: #FFFFFF;
      color: #1E1F26;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .a4-sheet-page {
      width: 277mm;
      height: 190mm;
      box-sizing: border-box;
      margin: 0 auto ${includePrintButton ? "20px" : "0"} auto;
      page-break-after: always;
      break-after: page;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .a4-sheet-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .tianzige-cell {
      aspect-ratio: 1 / 1;
      width: 100%;
      box-sizing: border-box;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .page-break {
      page-break-before: always;
      break-before: page;
    }
    .kana-handwriting-glyph {
      font-family: 'Klee One', 'UD Digi Kyokasho N-R', 'YuKyokasho', cursive, sans-serif !important;
      font-weight: 400;
      line-height: 1;
    }
    .kana-glyph-single {
      font-size: 20.5mm !important;
    }
    .kana-glyph-combo {
      font-size: 12.5mm !important;
      letter-spacing: -0.4mm;
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  ${includePrintButton ? `
  <div class="no-print" style="text-align:center; padding:12px; background:#EEF2F8; border-bottom:1px solid #D9DFEA; margin-bottom:14px;">
    <button onclick="window.print()" style="background:#283655; color:white; border:none; padding:8px 20px; border-radius:8px; font-weight:800; font-size:0.95rem; cursor:pointer;">
      A4サイズで印刷する / PDFとして保存
    </button>
  </div>
  ` : ""}
  ${sheetHTML}
</body>
</html>`;
    },

    printSheet() {
      const fullDoc = this.buildStandaloneDoc(false);

      let frame = document.getElementById("kana-print-iframe");
      if (!frame) {
        frame = document.createElement("iframe");
        frame.id = "kana-print-iframe";
        frame.style.position = "fixed";
        frame.style.right = "0";
        frame.style.bottom = "0";
        frame.style.width = "0";
        frame.style.height = "0";
        frame.style.border = "none";
        frame.style.visibility = "hidden";
        document.body.appendChild(frame);
      }

      try {
        const doc = frame.contentDocument || frame.contentWindow.document;
        doc.open();
        doc.write(fullDoc);
        doc.close();

        const triggerPrint = () => {
          try {
            frame.contentWindow.focus();
            frame.contentWindow.print();
          } catch (e) {
            window.print();
          }
        };
        if (doc.fonts && doc.fonts.ready) {
          doc.fonts.ready.then(() => setTimeout(triggerPrint, 120)).catch(() => setTimeout(triggerPrint, 350));
        } else {
          setTimeout(triggerPrint, 350);
        }
      } catch (e) {
        window.print();
      }
    },

    downloadPDF() {
      const filename = `${this.currentType}_${this.currentSet}_${this.currentStyle}_A4.pdf`;

      const runDownload = () => {
        const element = document.getElementById("printable-sheet-area");
        if (!element) return;

        const btn = document.getElementById("btn-download-pdf");
        const origText = btn ? btn.innerHTML : "";
        if (btn) btn.innerHTML = "Generating PDF...";

        const opt = {
          margin: [8, 10, 8, 10],
          filename: filename,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, letterRendering: true, logging: false },
          jsPDF: { unit: "mm", format: "a4", orientation: "landscape" },
          pagebreak: { mode: ["css", "legacy"], before: ".page-break" }
        };

        const execPdf = () => {
          if (window.html2pdf) {
            window.html2pdf().set(opt).from(element).save().then(() => {
              if (btn) btn.innerHTML = origText;
            }).catch(err => {
              console.error(err);
              if (btn) btn.innerHTML = origText;
              this.printSheet();
            });
          } else {
            if (btn) btn.innerHTML = origText;
            this.printSheet();
          }
        };

        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(execPdf).catch(execPdf);
        } else {
          execPdf();
        }
      };

      if (window.html2pdf) {
        runDownload();
      } else {
        const s = document.createElement("script");
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";
        s.onload = runDownload;
        s.onerror = () => {
          this.printSheet();
        };
        document.head.appendChild(s);
      }
    },

    downloadStandaloneHTML() {
      const filename = `${this.currentType}_${this.currentSet}_${this.currentStyle}_worksheet.html`;
      const fullDoc = this.buildStandaloneDoc(true);

      const blob = new Blob([fullDoc], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };
})();
