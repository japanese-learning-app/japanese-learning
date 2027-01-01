/**
 * Kanji Engine:
 * 1. Mainichi-Kanji Writing Quiz (Matches user screenshot media_1789917012981.png)
 * 2. JLPT Kanji Level List (N5, N4, N3) with Stroke Order Modal (Matches Image 2)
 */

(function() {
  const KANJI_CACHE = {};
  const NS = "http://www.w3.org/2000/svg";
  const GRID = 109;
  const SPK_LINE_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
  const SPK_CIRCLE_STYLE = 'width:32px; height:32px; border-radius:50%; background:#FAFBFD; border:1px solid #DCE2EC; color:#2F4066; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; flex-shrink:0; padding:0;';
  const _prevKanjiPlayGoogleTTS = (typeof window.playGoogleTTS === 'function') ? window.playGoogleTTS : null;

  function isWritingUiEn() {
    try {
      if (typeof window.dpGetLang === 'function') return window.dpGetLang() === 'en';
      if (window.AppAuth && typeof window.AppAuth.getUiLang === 'function') return window.AppAuth.getUiLang() === 'en';
      if (localStorage.getItem('haku_teacher_session') === 'true' && localStorage.getItem('haku_teacher_student_view_mode') !== 'true') {
        return localStorage.getItem('haku_teacher_ui_lang') === 'en';
      }
      return localStorage.getItem('haku_ui_lang') !== 'ja';
    } catch (_) {
      return false;
    }
  }

  // ============================================================
  // ライティング進捗・前回の続きからマネージャー (生徒ID別完全分離・FIX-277)
  // ============================================================
  window.WritingResume = {
    STORAGE_PREFIX: 'tabito_writing_resume_v1_',

    getStudentScopeId() {
      try {
        if (window.AppAuth && typeof window.AppAuth.getCurrentUser === 'function') {
          const u = window.AppAuth.getCurrentUser();
          if (u && u.id) return String(u.id).trim();
        }
        const sid = localStorage.getItem('haku_current_student_id');
        if (sid && String(sid).trim()) return String(sid).trim();
      } catch (_) {}
      return 'guest';
    },

    getStorageKey() {
      return this.STORAGE_PREFIX + this.getStudentScopeId();
    },

    load() {
      try {
        const raw = localStorage.getItem(this.getStorageKey());
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
      } catch (_) {
        return {};
      }
    },

    save(data) {
      try {
        localStorage.setItem(this.getStorageKey(), JSON.stringify(data || {}));
      } catch (_) {}
    },

    _addUnique(arr, val) {
      const list = Array.isArray(arr) ? arr.slice() : [];
      if (!list.includes(val)) list.push(val);
      return list;
    },

    saveKanjiDrill(level, day, wordIndex, mode, opts) {
      const o = opts || {};
      const data = this.load();
      const kd = (data.kanjiDrill && typeof data.kanjiDrill === 'object') ? data.kanjiDrill : {};
      kd.level = level || kd.level || 'N1';
      kd.day = parseInt(day, 10) || 1;
      kd.wordIndex = Math.max(0, parseInt(wordIndex, 10) || 0);
      kd.mode = (mode === 'check') ? 'check' : 'practice';
      if (!kd.practicedByKey || typeof kd.practicedByKey !== 'object') kd.practicedByKey = {};
      if (!kd.completedDays || typeof kd.completedDays !== 'object') kd.completedDays = {};
      const key = `${kd.level}_${kd.day}`;
      if (typeof o.markPracticedIdx === 'number' && o.markPracticedIdx >= 0) {
        kd.practicedByKey[key] = this._addUnique(kd.practicedByKey[key], o.markPracticedIdx);
        const total = parseInt(o.totalWords, 10) || 10;
        if (kd.practicedByKey[key].length >= total) {
          kd.completedDays[kd.level] = this._addUnique(kd.completedDays[kd.level], kd.day);
        }
      }
      if (o.markDayComplete) {
        kd.completedDays[kd.level] = this._addUnique(kd.completedDays[kd.level], kd.day);
      }
      data.kanjiDrill = kd;
      data.lastActivity = {
        tab: 'kanji_drill',
        level: kd.level,
        day: kd.day,
        wordIndex: kd.wordIndex,
        mode: kd.mode,
        wordText: o.wordText || '',
        totalWords: parseInt(o.totalWords, 10) || 10,
        updatedAt: Date.now()
      };
      this.save(data);
      this.renderHomeBanner();
    },

    saveDailyQuiz(level, day, indexInDay, opts) {
      const o = opts || {};
      const data = this.load();
      const dq = (data.dailyQuiz && typeof data.dailyQuiz === 'object') ? data.dailyQuiz : {};
      dq.level = level || dq.level || 'N1';
      dq.day = parseInt(day, 10) || 1;
      dq.indexInDay = Math.max(0, parseInt(indexInDay, 10) || 0);
      if (!dq.solvedByKey || typeof dq.solvedByKey !== 'object') dq.solvedByKey = {};
      if (!dq.masteredByKey || typeof dq.masteredByKey !== 'object') dq.masteredByKey = {};
      if (!dq.reviewByKey || typeof dq.reviewByKey !== 'object') dq.reviewByKey = {};
      if (!dq.completedDays || typeof dq.completedDays !== 'object') dq.completedDays = {};
      const key = `${dq.level}_${dq.day}`;
      if (typeof o.markSolvedIdx === 'number' && o.markSolvedIdx >= 0) {
        dq.solvedByKey[key] = this._addUnique(dq.solvedByKey[key], o.markSolvedIdx);
        const total = parseInt(o.totalQuestions, 10) || 10;
        if (dq.solvedByKey[key].length >= total) {
          dq.completedDays[dq.level] = this._addUnique(dq.completedDays[dq.level], dq.day);
        }
      }
      if (typeof o.markMasteredIdx === 'number' && o.markMasteredIdx >= 0) {
        dq.masteredByKey[key] = this._addUnique(dq.masteredByKey[key], o.markMasteredIdx);
        if (Array.isArray(dq.reviewByKey[key])) {
          dq.reviewByKey[key] = dq.reviewByKey[key].filter(x => x !== o.markMasteredIdx);
        }
      }
      if (typeof o.markReviewIdx === 'number' && o.markReviewIdx >= 0) {
        dq.reviewByKey[key] = this._addUnique(dq.reviewByKey[key], o.markReviewIdx);
        if (Array.isArray(dq.masteredByKey[key])) {
          dq.masteredByKey[key] = dq.masteredByKey[key].filter(x => x !== o.markReviewIdx);
        }
      }
      if (o.markDayComplete) {
        dq.completedDays[dq.level] = this._addUnique(dq.completedDays[dq.level], dq.day);
      }
      data.dailyQuiz = dq;
      data.lastActivity = {
        tab: 'quiz',
        level: dq.level,
        day: dq.day,
        indexInDay: dq.indexInDay,
        totalQuestions: parseInt(o.totalQuestions, 10) || 10,
        updatedAt: Date.now()
      };
      this.save(data);
      this.renderHomeBanner();
    },

    isQuizQuestionMastered(level, day, idx) {
      const dq = this.load().dailyQuiz;
      const arr = dq && dq.masteredByKey && dq.masteredByKey[`${level}_${day}`];
      return Array.isArray(arr) && arr.includes(idx);
    },

    getQuizMasteredCount(level) {
      const dq = this.load().dailyQuiz;
      const map = dq && dq.masteredByKey;
      if (!map || typeof map !== 'object') return 0;
      const prefix = `${level}_`;
      let total = 0;
      Object.keys(map).forEach(k => {
        if (k.startsWith(prefix) && Array.isArray(map[k])) total += map[k].length;
      });
      return total;
    },

    saveKana(script, category, char, romaji, markPracticed) {
      const data = this.load();
      const kn = (data.kana && typeof data.kana === 'object') ? data.kana : {};
      kn.script = (script === 'katakana') ? 'katakana' : 'hiragana';
      kn.category = category || 'seion';
      kn.char = char || (kn.script === 'katakana' ? 'ア' : 'あ');
      kn.romaji = romaji || 'a';
      if (!kn.practiced || typeof kn.practiced !== 'object') kn.practiced = { hiragana: [], katakana: [] };
      if (markPracticed && kn.char) {
        kn.practiced[kn.script] = this._addUnique(kn.practiced[kn.script], kn.char);
      }
      data.kana = kn;
      data.lastActivity = {
        tab: 'kana',
        script: kn.script,
        category: kn.category,
        char: kn.char,
        romaji: kn.romaji,
        updatedAt: Date.now()
      };
      this.save(data);
      this.renderHomeBanner();
    },

    saveKanaQuiz(script, category, mode, extractCount, extra) {
      const data = this.load();
      const prev = (data.kanaQuiz && typeof data.kanaQuiz === 'object') ? data.kanaQuiz : {};
      const next = {
        script: (script === 'katakana') ? 'katakana' : 'hiragana',
        category: category || 'all',
        mode: mode || 'sequential',
        extractCount: parseInt(extractCount, 10) || 10
      };
      if (extra && typeof extra === 'object') {
        if (typeof extra.currentIndex === 'number') next.currentIndex = Math.max(0, extra.currentIndex);
        if (extra.answers && typeof extra.answers === 'object') next.answers = extra.answers;
        if (Array.isArray(extra.questionChars)) next.questionChars = extra.questionChars;
        if (typeof extra.isCompleted === 'boolean') next.isCompleted = extra.isCompleted;
      } else if (prev.script === next.script && prev.category === next.category && prev.mode === next.mode && prev.extractCount === next.extractCount) {
        if (typeof prev.currentIndex === 'number') next.currentIndex = prev.currentIndex;
        if (prev.answers && typeof prev.answers === 'object') next.answers = prev.answers;
        if (Array.isArray(prev.questionChars)) next.questionChars = prev.questionChars;
      }
      data.kanaQuiz = next;
      data.lastActivity = {
        tab: 'kana_quiz',
        script: data.kanaQuiz.script,
        category: data.kanaQuiz.category,
        updatedAt: Date.now()
      };
      this.save(data);
      this.renderHomeBanner();
    },

    saveKanjiList(level) {
      const data = this.load();
      data.kanjiList = { level: level || 'N1' };
      data.lastActivity = {
        tab: 'list',
        level: data.kanjiList.level,
        updatedAt: Date.now()
      };
      this.save(data);
      this.renderHomeBanner();
    },

    saveKanjiPdf(level, day) {
      const data = this.load();
      data.kanjiPdf = { level: level || 'N1', day: parseInt(day, 10) || 1 };
      data.lastActivity = {
        tab: 'kanji_pdf',
        level: data.kanjiPdf.level,
        day: data.kanjiPdf.day,
        updatedAt: Date.now()
      };
      this.save(data);
      this.renderHomeBanner();
    },

    saveKanaPdf(script, style) {
      const data = this.load();
      data.kanaPdf = {
        script: (script === 'katakana') ? 'katakana' : 'hiragana',
        style: style || 'model'
      };
      data.lastActivity = {
        tab: 'pdf',
        script: data.kanaPdf.script,
        style: data.kanaPdf.style,
        updatedAt: Date.now()
      };
      this.save(data);
      this.renderHomeBanner();
    },

    isDrillWordPracticed(level, day, idx) {
      const kd = this.load().kanjiDrill;
      const arr = kd && kd.practicedByKey && kd.practicedByKey[`${level}_${day}`];
      return Array.isArray(arr) && arr.includes(idx);
    },

    isDrillDayCompleted(level, day) {
      const kd = this.load().kanjiDrill;
      const arr = kd && kd.completedDays && kd.completedDays[level];
      return Array.isArray(arr) && arr.includes(parseInt(day, 10));
    },

    isQuizDayCompleted(level, day) {
      const dq = this.load().dailyQuiz;
      const arr = dq && dq.completedDays && dq.completedDays[level];
      return Array.isArray(arr) && arr.includes(parseInt(day, 10));
    },

    isKanaPracticed(script, char) {
      const kn = this.load().kana;
      const sc = (script === 'katakana') ? 'katakana' : 'hiragana';
      const arr = kn && kn.practiced && kn.practiced[sc];
      return Array.isArray(arr) && arr.includes(char);
    },

    formatBannerTitle(act) {
      if (!act || !act.tab) return '';
      const isEn = (typeof window.dpGetLang === 'function' && window.dpGetLang() === 'en');
      if (act.tab === 'kanji_drill') {
        if (act.mode === 'check') {
          return isEn
            ? `Kanji Drill · ${act.level} Day ${act.day} (Review Check)`
            : `Kanji Drill · ${act.level} Day ${act.day}（確認問題）`;
        }
        const n = (parseInt(act.wordIndex, 10) || 0) + 1;
        const tot = parseInt(act.totalWords, 10) || 10;
        const wPart = act.wordText ? `「${act.wordText}」` : '';
        return isEn
          ? `Kanji Drill · ${act.level} Day ${act.day} (${n}/${tot}${wPart})`
          : `Kanji Drill · ${act.level} Day ${act.day}（${n} / ${tot}語目${wPart}から）`;
      }
      if (act.tab === 'quiz') {
        const n = (parseInt(act.indexInDay, 10) || 0) + 1;
        const tot = parseInt(act.totalQuestions, 10) || 10;
        return isEn
          ? `Daily Writing Quiz · ${act.level} Day ${act.day} (Q${n}/${tot})`
          : `Daily Writing Quiz · ${act.level} Day ${act.day}（${n} / ${tot}問目から）`;
      }
      if (act.tab === 'kana') {
        const sc = act.script === 'katakana' ? 'Katakana' : 'Hiragana';
        return `Chart & Stroke Order · ${sc}「${act.char || 'あ'}」`;
      }
      if (act.tab === 'kana_quiz') {
        const sc = act.script === 'katakana' ? 'Katakana' : 'Hiragana';
        return `Writing Quiz · ${sc}`;
      }
      if (act.tab === 'list') {
        return `JLPT Kanji List · ${act.level || 'N1'}`;
      }
      if (act.tab === 'kanji_pdf') {
        return `Kanji Drill Sheets (PDF) · ${act.level || 'N1'} Day ${act.day || 1}`;
      }
      if (act.tab === 'pdf') {
        const sc = act.script === 'katakana' ? 'Katakana' : 'Hiragana';
        return `Practice Sheets (PDF) · ${sc}`;
      }
      return '';
    },

    renderHomeBanner() {
      const bar = document.getElementById('writing-resume-bar');
      const titleEl = document.getElementById('writing-resume-title');
      const btnEl = document.getElementById('writing-resume-open-btn');
      if (!bar || !titleEl) return;
      const data = this.load();
      const act = data && data.lastActivity;
      if (!act || !act.tab) {
        bar.style.display = 'none';
        return;
      }
      const isEn = (typeof window.dpGetLang === 'function' && window.dpGetLang() === 'en');
      titleEl.textContent = this.formatBannerTitle(act);
      if (btnEl) btnEl.textContent = isEn ? 'Continue →' : '続きを開く →';
      bar.style.display = 'flex';
    },

    openLastActivity() {
      const data = this.load();
      const act = data && data.lastActivity;
      if (!act || !act.tab) return;
      if (typeof window.switchWritingTab === 'function') {
        window.switchWritingTab(act.tab, { resume: true, activity: act });
      }
    }
  };

  // ============================================================
  // 共通 2B 鉛筆描画エンジン（テキスト板書の2B鉛筆モードと完全同一アルゴリズム）
  // ============================================================
  const Haku2BPencil = {
    color: '#2B343B',
    _hash(seed) {
      const v = Math.sin(seed) * 43758.5453123;
      return v - Math.floor(v);
    },
    clearCanvas(cvs) {
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      ctx.restore();
    },
    drawSegment(ctx, p1, p2, pressure, baseSize = 4.2, color = '#2B343B') {
      const hex = (color || '#2B343B').replace('#', '');
      const r = parseInt(hex.slice(0, 2), 16) || 43;
      const g = parseInt(hex.slice(2, 4), 16) || 52;
      const b = parseInt(hex.slice(4, 6), 16) || 59;
      const pVal = (typeof pressure === 'number' && pressure > 0) ? pressure : 0.5;
      const sz = Math.max(1.4, (baseSize || 4.2) * (0.65 + pVal * 0.75));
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
          const seedBase = cx * 12.9898 + cy * 78.233 + k * 37.719;
          const px = cx + (this._hash(seedBase) - 0.5) * 2 * rad;
          const py = cy + (this._hash(seedBase + 19.19) - 0.5) * 2 * rad;
          const tooth = (Math.sin(px * 1.9) * Math.cos(py * 1.9) + 1) * 0.5;
          if (tooth < 0.22) continue;
          ctx.fillStyle = `rgba(${r},${g},${b},${(0.22 * (0.45 + 0.55 * tooth)).toFixed(3)})`;
          ctx.fillRect(px, py, 1.15, 1.15);
        }
      }
      ctx.restore();
    },
    drawCurve(ctx, pStart, pCtrl, pEnd, baseSize = 4.2, color = '#2B343B') {
      if (!pStart || !pCtrl || !pEnd) return;
      const pMid = ((pStart.pressure || 0.5) + (pEnd.pressure || 0.5)) * 0.5;
      const q1 = {
        x: 0.25 * pStart.x + 0.5 * pCtrl.x + 0.25 * pEnd.x,
        y: 0.25 * pStart.y + 0.5 * pCtrl.y + 0.25 * pEnd.y
      };
      this.drawSegment(ctx, pStart, q1, pMid, baseSize, color);
      this.drawSegment(ctx, q1, pEnd, pMid, baseSize, color);
    },
    drawDot(ctx, pt, baseSize = 4.2, color = '#2B343B') {
      this.drawSegment(ctx, pt, { x: pt.x + 0.5, y: pt.y + 0.5 }, pt.pressure, baseSize, color);
    },
    redrawStrokes(cvs, strokes, baseSize = 4.2, color = '#2B343B') {
      if (!cvs) return;
      this.clearCanvas(cvs);
      if (!strokes || !strokes.length) return;
      const ctx = cvs.getContext('2d');
      for (const stroke of strokes) {
        if (!stroke || !stroke.length) continue;
        if (stroke.length === 1) {
          this.drawDot(ctx, stroke[0], baseSize, color);
          continue;
        }
        let smoothPt = { x: stroke[0].x, y: stroke[0].y, pressure: stroke[0].pressure || 0.5 };
        let lastMidPt = { x: stroke[0].x, y: stroke[0].y, pressure: stroke[0].pressure || 0.5 };
        this.drawDot(ctx, smoothPt, baseSize, color);
        for (let i = 1; i < stroke.length; i++) {
          const raw = stroke[i];
          const dx = raw.x - smoothPt.x;
          const dy = raw.y - smoothPt.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 0.35) continue;
          if (distSq > 14400) break;
          const nextSmooth = {
            x: smoothPt.x + dx * 0.56,
            y: smoothPt.y + dy * 0.56,
            pressure: smoothPt.pressure * 0.35 + (raw.pressure || 0.5) * 0.65
          };
          const mid = {
            x: (smoothPt.x + nextSmooth.x) * 0.5,
            y: (smoothPt.y + nextSmooth.y) * 0.5,
            pressure: (smoothPt.pressure + nextSmooth.pressure) * 0.5
          };
          this.drawCurve(ctx, lastMidPt, smoothPt, mid, baseSize, color);
          lastMidPt = mid;
          smoothPt = nextSmooth;
        }
        const tailDx = smoothPt.x - lastMidPt.x;
        const tailDy = smoothPt.y - lastMidPt.y;
        if ((tailDx * tailDx + tailDy * tailDy) > 0.25) {
          this.drawSegment(ctx, lastMidPt, smoothPt, smoothPt.pressure, baseSize, color);
        }
      }
    },
    attach(cvs, opts = {}) {
      if (!cvs) return;
      const baseSize = opts.baseSize || 4.2;
      const color = opts.color || this.color;
      const ctx = cvs.getContext('2d');
      cvs._pencilBaseSize = baseSize;
      cvs._pencilColor = color;
      if (!Array.isArray(opts.strokes)) {
        cvs._strokes = Array.isArray(cvs._strokes) ? cvs._strokes : [];
      }
      const getStrokesArr = () => (Array.isArray(opts.strokes) ? opts.strokes : cvs._strokes);

      let drawing = false;
      let activePointerId = null;
      let currentStroke = [];
      let smoothPt = null;
      let lastMidPt = null;

      const getPos = (e) => {
        const r = cvs.getBoundingClientRect();
        const p = (typeof e.pressure === 'number' && e.pressure > 0 && e.pointerType === 'pen') ? e.pressure : 0.5;
        return { x: e.clientX - r.left, y: e.clientY - r.top, pressure: p };
      };

      const finish = (e) => {
        if (e && activePointerId !== null && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
        if (!drawing) {
          activePointerId = null;
          return;
        }
        if (lastMidPt && smoothPt) {
          const tailDx = smoothPt.x - lastMidPt.x;
          const tailDy = smoothPt.y - lastMidPt.y;
          if ((tailDx * tailDx + tailDy * tailDy) > 0.25) {
            this.drawSegment(ctx, lastMidPt, smoothPt, smoothPt.pressure, baseSize, color);
          }
        }
        drawing = false;
        activePointerId = null;
        lastMidPt = null;
        smoothPt = null;
        if (currentStroke.length > 0) {
          const saved = currentStroke.slice();
          getStrokesArr().push(saved);
          if (typeof opts.onStrokeEnd === 'function') opts.onStrokeEnd(saved, cvs);
        }
        currentStroke = [];
      };

      cvs.onpointerdown = (e) => {
        if (e.button && e.button !== 0) return;
        e.preventDefault();
        try { cvs.setPointerCapture(e.pointerId); } catch (_) {}
        drawing = true;
        activePointerId = e.pointerId;
        if (typeof opts.onStrokeStart === 'function') opts.onStrokeStart(cvs);
        const pt = getPos(e);
        currentStroke = [pt];
        smoothPt = { x: pt.x, y: pt.y, pressure: pt.pressure };
        lastMidPt = { x: pt.x, y: pt.y, pressure: pt.pressure };
        this.drawDot(ctx, pt, baseSize, color);
      };

      cvs.onpointermove = (e) => {
        if (!drawing) return;
        if (activePointerId !== null && e.pointerId !== activePointerId) return;
        if (typeof e.buttons === 'number' && (e.buttons & 1) === 0) {
          finish(e);
          return;
        }
        e.preventDefault();
        const ce = (typeof e.getCoalescedEvents === 'function') ? e.getCoalescedEvents() : null;
        const events = (ce && ce.length) ? ce : [e];
        for (const ev of events) {
          if (typeof ev.buttons === 'number' && (ev.buttons & 1) === 0) {
            finish(ev);
            return;
          }
          const raw = getPos(ev);
          const dx = raw.x - smoothPt.x;
          const dy = raw.y - smoothPt.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 0.35) continue;
          if (distSq > 14400) {
            finish(ev);
            return;
          }
          currentStroke.push(raw);
          const nextSmooth = {
            x: smoothPt.x + dx * 0.56,
            y: smoothPt.y + dy * 0.56,
            pressure: smoothPt.pressure * 0.35 + raw.pressure * 0.65
          };
          const mid = {
            x: (smoothPt.x + nextSmooth.x) * 0.5,
            y: (smoothPt.y + nextSmooth.y) * 0.5,
            pressure: (smoothPt.pressure + nextSmooth.pressure) * 0.5
          };
          this.drawCurve(ctx, lastMidPt, smoothPt, mid, baseSize, color);
          lastMidPt = mid;
          smoothPt = nextSmooth;
        }
      };

      cvs.onpointerup = finish;
      cvs.onpointercancel = finish;
    }
  };
  window.Haku2BPencil = Haku2BPencil;

  function formatHighlightSentence(q) {
    const raw = String((q && (q.fullSentence || (q.questionSentence || '').replace(/{|}/g, ''))) || '').trim();
    const target = String((q && (q.fullWord || q.kanji)) || '').trim();
    if (!raw) return '';
    if (target && raw.includes(target)) {
      const idx = raw.indexOf(target);
      return escapeHtmlText(raw.slice(0, idx)) +
        `<strong style="color:#1E1F26; font-weight:800; border-bottom:2px solid #E11D48; padding-bottom:1px;">${escapeHtmlText(target)}</strong>` +
        escapeHtmlText(raw.slice(idx + target.length));
    }
    return escapeHtmlText(raw);
  }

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
      const lvlBadge = isKana ? (char >= '\u30a0' ? 'Katakana' : 'Hiragana') : `JLPT ${lvl}`;
      const strokeLabel = `${strokesCount} ${strokesCount === 1 ? 'stroke' : 'strokes'}`;
      const onList = kObj.onyomi || [];
      const kunList = kObj.kunyomi || [];
      const meanList = kObj.meanings || [];
      const onStr = onList.length > 0 ? onList.join('、') : '—';
      const kunStr = kunList.length > 0 ? kunList.map(formatKunyomi).join('、') : '—';
      const meanStr = meanList.length > 0 ? meanList.join(', ') : '—';
      const headerSubStr = isKana ? (kObj.romaji ? `[ ${kObj.romaji} ]` : '') : meanStr;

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
            <div class="kanji-modal-title-group" style="min-width:0; flex:1;">
              <span class="kanji-char-badge">${char}</span>
              <div style="display:flex; flex-direction:column; gap:2px; min-width:0; flex:1;">
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <span class="kanji-stroke-badge">${strokeLabel}</span>
                  <span style="background:#EEF3FA; color:#435E87; font-weight:800; font-size:0.74rem; padding:2px 9px; border-radius:999px; border:1px solid #DCE2EC; white-space:nowrap;">${lvlBadge}</span>
                </div>
                ${headerSubStr ? `<div style="font-size:0.78rem; color:#647084; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${headerSubStr}</div>` : ''}
              </div>
            </div>
            <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
              <button id="kanji-modal-mylist-btn" type="button" onclick="KanjiEngine.toggleModalMylist()" style="background:${isSavedInMylist ? '#FFFDF3' : '#FFFFFF'}; color:${isSavedInMylist ? '#8A7132' : '#2F4066'}; border:1.5px solid ${isSavedInMylist ? '#EFE0A6' : '#DCE2EC'}; padding:5px 10px; border-radius:6px; font-size:0.76rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                ${isSavedInMylist ? '★ Saved' : '☆ My List'}
              </button>
              <button class="kanji-modal-close-btn" onclick="KanjiEngine.closeStrokeModal()" aria-label="Close" title="Close">✕</button>
            </div>
          </div>

          <div class="kanji-modal-body" style="padding:16px 20px 24px; display:flex; flex-direction:column; align-items:stretch; gap:16px;">
            ${kObj.dailyQuizRef ? `
              <!-- Daily Kanji Writing Quiz link banner -->
              <div style="background:#FAFBFD; border:1.5px solid #E5E8EE; border-radius:4px; padding:10px 14px; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                <div style="font-size:0.82rem; color:#2F4066;">
                  <span style="font-weight:800; background:#EEF3FA; color:#435E87; padding:2px 8px; border-radius:999px; margin-right:5px;">Quiz Link</span>
                  Featured in Daily Kanji Writing Quiz
                  <div style="font-size:0.75rem; color:#647084; margin-top:2px;">
                    Target word: <span style="font-weight:700; color:#1E1F26;">${kObj.dailyQuizRef.word}</span> (${kObj.dailyQuizRef.reading})
                  </div>
                </div>
                <button onclick="KanjiEngine.goToDailyQuiz('${kObj.dailyQuizRef.level}', ${kObj.dailyQuizRef.day}, ${kObj.dailyQuizRef.qIndex})" style="background:#435E87; color:white; border:none; border-radius:6px; padding:7px 12px; font-weight:800; font-size:0.78rem; cursor:pointer; white-space:nowrap;">
                  Go to Quiz ▶
                </button>
              </div>
            ` : ''}

            <!-- Stroke order animation stage (240px) -->
            <div style="display:flex; flex-direction:column; align-items:center; gap:10px; width:100%;">
              <div class="kanji-stage-box" id="kanji-modal-stage"></div>

              <!-- Controls bar (default Slow speed; Slow toggle removed) -->
              <div class="kanji-controls-bar">
                <button class="kanji-play-btn" onclick="KanjiEngine.replayAnimation('${char}')">▶ Replay</button>
                <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; font-size:0.82rem; color:#52627A; font-weight:700;">
                  <input type="checkbox" id="kanji-numbers-toggle" checked onchange="KanjiEngine.toggleNumbers()"> Numbers
                </label>
                <button class="kanji-btn-trace-mode" id="btn-toggle-trace" onclick="KanjiEngine.toggleTrace('${char}')">Trace Practice</button>
              </div>
              <div id="kanji-trace-tools" style="display:none; gap:8px; width:100%; justify-content:center;">
                <button type="button" onclick="KanjiEngine.clearModalTrace()" style="background:#FFFFFF; border:1px solid #D9DFEA; color:#283655; padding:5px 12px; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer;">Clear</button>
                <button type="button" onclick="KanjiEngine.undoModalTrace()" style="background:#FFFFFF; border:1px solid #D9DFEA; color:#283655; padding:5px 12px; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer;">Undo</button>
              </div>
            </div>

            <!-- Stroke-by-stroke step grid -->
            <div style="width:100%;">
              <div style="font-size:0.78rem; font-weight:800; color:#52627A; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
                <span>Stroke Order</span>
                <span style="color:#E11D48;">● Current stroke</span>
              </div>
              <div class="kanji-step-grid" id="kanji-modal-step-grid" style="margin:0 auto;"></div>
            </div>

            <!-- Readings & meaning info strip -->
            <div class="kanji-detail-info-strip" style="width:100%; box-sizing:border-box;">
              ${isKana ? `
                <div class="kanji-detail-row">
                  <span class="kanji-detail-label kun">Script</span>
                  <span class="kanji-detail-value" style="color:#283655;">${lvlBadge}</span>
                </div>
                ${kObj.romaji ? `
                <div class="kanji-detail-row">
                  <span class="kanji-detail-label mean">Reading</span>
                  <span class="kanji-detail-value">${kObj.romaji}</span>
                </div>
                ` : ''}
              ` : `
                <div class="kanji-detail-row">
                  <span class="kanji-detail-label on">On'yomi</span>
                  <span class="kanji-detail-value" style="color:#9F1239;">${onStr}</span>
                </div>
                <div class="kanji-detail-row">
                  <span class="kanji-detail-label kun">Kun'yomi</span>
                  <span class="kanji-detail-value" style="color:#283655;">${kunStr}</span>
                </div>
                <div class="kanji-detail-row">
                  <span class="kanji-detail-label mean">Meaning</span>
                  <span class="kanji-detail-value">${meanStr}</span>
                </div>
              `}
            </div>

            ${examples.length > 0 ? `
            <!-- Example sentences section (Japanese examples kept intact) -->
            <div class="kanji-examples-section" style="width:100%; box-sizing:border-box;">
              <div class="kanji-examples-header">
                <span>${isKana ? 'Example Words & Sentences' : `${lvl} Vocabulary & Examples`}</span>
                <span style="font-size:0.75rem; font-weight:700; color:#52627A;">${examples.length} ${examples.length === 1 ? 'item' : 'items'}</span>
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
                      <button class="kanji-example-audio-btn" onclick="playGoogleTTS('${escapedJa}')" title="Listen" style="display:inline-flex; align-items:center; gap:4px; white-space:nowrap; flex-shrink:0;">
                        ${SPK_LINE_SVG} Listen
                      </button>
                    </div>
                    <div class="kanji-example-ja">${rubyJa}</div>
                    ${ex.en ? `<div class="kanji-example-en">${ex.en}</div>` : ""}
                  </div>
                `;
              }).join("")}
            </div>
            ` : ''}

            <div class="kanji-credits-note" style="text-align:center; font-size:0.72rem; color:#94A3B8; margin-top:4px;">
              Stroke Data: KanjiVG (CC BY-SA 3.0) | JLPT Learning Studio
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
          btn.textContent = '☆ My List';
          btn.style.background = '#FFFFFF';
          btn.style.color = '#2F4066';
          btn.style.borderColor = '#DCE2EC';
        }
      } else {
        UserProgress.addSavedVocab(payload);
        if (btn) {
          btn.textContent = '★ Saved';
          btn.style.background = '#FFFDF3';
          btn.style.color = '#8A7132';
          btn.style.borderColor = '#EFE0A6';
        }
      }
      if (typeof updateUnifiedMylistTabCounts === 'function') updateUnifiedMylistTabCounts();
    },

    clearModalTrace() {
      const stage = document.getElementById('kanji-modal-stage');
      if (stage && typeof stage._clear === 'function') stage._clear();
    },

    undoModalTrace() {
      const stage = document.getElementById('kanji-modal-stage');
      if (stage && typeof stage._undo === 'function') stage._undo();
    },

    closeStrokeModal() {
      this.cancelStageAnimation('kanji-modal-stage');
      const overlay = document.getElementById('kanji-stroke-modal-overlay');
      if (overlay) overlay.remove();
      if (this.currentAnimTimer) cancelAnimationFrame(this.currentAnimTimer);
    },

    cancelStageAnimation(stageId = 'kanji-modal-stage') {
      if (this.currentAnimTimers && this.currentAnimTimers[stageId]) {
        cancelAnimationFrame(this.currentAnimTimers[stageId]);
        delete this.currentAnimTimers[stageId];
      }
      if (this.currentAnimFallbackTimers && this.currentAnimFallbackTimers[stageId]) {
        clearTimeout(this.currentAnimFallbackTimers[stageId]);
        delete this.currentAnimFallbackTimers[stageId];
      }
      if (!this.currentAnimTokens) this.currentAnimTokens = {};
      this.currentAnimTokens[stageId] = (this.currentAnimTokens[stageId] || 0) + 1;
    },

    replayAnimation(char, stageId = 'kanji-modal-stage', slowToggleId = null, numToggleId = 'kanji-numbers-toggle', onComplete = null) {
      const data = KANJI_CACHE[char];
      if (stageId === 'kanji-modal-stage') {
        const btn = document.getElementById('btn-toggle-trace');
        const tools = document.getElementById('kanji-trace-tools');
        if (btn) btn.textContent = 'Trace Practice';
        if (tools) tools.style.display = 'none';
      }
      if (data) this.renderStage(data, stageId, slowToggleId, numToggleId, onComplete);
    },

    toggleNumbers(stageId = 'kanji-modal-stage', numToggleId = 'kanji-numbers-toggle') {
      const checked = document.getElementById(numToggleId)?.checked;
      const g = document.getElementById(`${stageId}-numbers-layer`) || document.getElementById('kvg-numbers-layer');
      if (g) g.style.display = checked ? 'block' : 'none';
    },

    toggleTrace(char, stageId = 'kanji-modal-stage', btnId = 'btn-toggle-trace', onComplete = null) {
      const stage = document.getElementById(stageId);
      const data = KANJI_CACHE[char];
      const btn = document.getElementById(btnId);
      if (!stage || !data) return;

      const isTracing = stage.classList.contains('tracing-on');
      const isKanaStudio = (stageId === 'kana-trace-stage' || stageId === 'kana-trace-stage-2');
      const tools = document.getElementById(isKanaStudio ? 'kana-trace-draw-tools' : 'kanji-trace-tools');

      if (isTracing) {
        stage.classList.remove('tracing-on');
        if (btn && stageId !== 'kana-trace-stage-2') btn.textContent = "Trace Practice";
        if (tools && stageId !== 'kana-trace-stage-2') tools.style.display = 'none';
        this.renderStage(data, stageId, null, isKanaStudio ? 'kana-numbers-toggle' : 'kanji-numbers-toggle', onComplete);
      } else {
        this.cancelStageAnimation(stageId);
        stage.classList.add('tracing-on');
        if (btn && stageId !== 'kana-trace-stage-2') btn.textContent = "▶ Back to Model";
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
      ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);

      canvas._history = [];
      Haku2BPencil.attach(canvas, {
        baseSize: 4.8,
        strokes: canvas._history
      });

      container._canvas = canvas;
      container._clear = () => {
        canvas._history.length = 0;
        Haku2BPencil.clearCanvas(canvas);
      };
      container._undo = () => {
        if (!canvas._history || canvas._history.length === 0) return;
        canvas._history.pop();
        Haku2BPencil.redrawStrokes(canvas, canvas._history, 4.8);
      };
    },

    renderStage(data, stageId = 'kanji-modal-stage', slowToggleId = null, numToggleId = 'kanji-numbers-toggle', onComplete = null) {
      const stage = document.getElementById(stageId);
      if (!stage) return;
      if (data && data.char) KANJI_CACHE[data.char] = data;
      this.cancelStageAnimation(stageId);
      stage.innerHTML = '';
      stage.classList.remove('tracing-on');

      // Default to Slow speed (750ms per stroke) when no slow toggle exists
      const slowEl = slowToggleId ? document.getElementById(slowToggleId) : null;
      const strokeDurationMs = (slowEl && !slowEl.checked) ? 380 : 750;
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

      this.animatePaths(pathNodes, strokeDurationMs, stageId, onComplete);
    },

    animatePaths(paths, durationPerStroke, stageId = 'kanji-modal-stage', onComplete = null) {
      if (!this.currentAnimTimers) this.currentAnimTimers = {};
      if (!this.currentAnimFallbackTimers) this.currentAnimFallbackTimers = {};
      if (!this.currentAnimTokens) this.currentAnimTokens = {};
      this.cancelStageAnimation(stageId);
      const myToken = this.currentAnimTokens[stageId];

      if (!paths || paths.length === 0) {
        if (typeof onComplete === 'function') onComplete();
        return;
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
      let finished = false;

      const finishAll = () => {
        if (finished || this.currentAnimTokens[stageId] !== myToken) return;
        finished = true;
        if (this.currentAnimTimers[stageId]) {
          cancelAnimationFrame(this.currentAnimTimers[stageId]);
          delete this.currentAnimTimers[stageId];
        }
        if (this.currentAnimFallbackTimers[stageId]) {
          clearTimeout(this.currentAnimFallbackTimers[stageId]);
          delete this.currentAnimFallbackTimers[stageId];
        }
        if (typeof onComplete === 'function') onComplete();
      };

      const step = (timestamp) => {
        if (finished || this.currentAnimTokens[stageId] !== myToken) return;
        if (startTime === null) startTime = timestamp;
        const elapsed = Math.max(0, timestamp - startTime);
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
          } else {
            finishAll();
          }
        }
      };

      // Safety fallback in case requestAnimationFrame is throttled (e.g. background tab / power saving)
      const fallbackMs = Math.max(120, paths.length * durationPerStroke + 260);
      this.currentAnimFallbackTimers[stageId] = setTimeout(() => {
        if (finished || this.currentAnimTokens[stageId] !== myToken) return;
        paths.forEach(p => {
          p.style.strokeDashoffset = 0;
          p.setAttribute("stroke", "#283655");
        });
        finishAll();
      }, fallbackMs);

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
  // 2. 毎日漢字スタイル 手書きテスト (シンプル刷新版)
  //    N1〜N5対応・スリムDay選択・解答を見る＆案1訳⌄アコーディオン
  // ============================================================
  const _dailyDataWaiters = new Set();
  let _dailyDataPollTimer = null;

  function registerDailyDataWaiter(fn) {
    if (typeof fn !== 'function') return;
    _dailyDataWaiters.add(fn);
    if (!_dailyDataPollTimer) {
      let tries = 0;
      _dailyDataPollTimer = setInterval(() => {
        tries++;
        if (window.JLPT_DAILY_KANJI_DATA) {
          clearInterval(_dailyDataPollTimer);
          _dailyDataPollTimer = null;
          if (typeof window._onKanjiDailyDataReady === 'function') {
            window._onKanjiDailyDataReady();
          }
        } else if (tries >= 75) {
          clearInterval(_dailyDataPollTimer);
          _dailyDataPollTimer = null;
        }
      }, 200);
    }
  }

  window._onKanjiDailyDataReady = function() {
    if (!window.JLPT_DAILY_KANJI_DATA) return;
    const fns = Array.from(_dailyDataWaiters);
    _dailyDataWaiters.clear();
    fns.forEach(fn => {
      try { fn(); } catch (_) {}
    });
  };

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

    init(containerId, level, day, opts) {
      this.containerId = containerId;
      const saved = (window.WritingResume && window.WritingResume.load().dailyQuiz) || null;
      const useSaved = (opts && opts.resume) || (!level && !day && saved);
      if (useSaved && saved) {
        this.currentLevel = saved.level || level || 'N1';
        this.currentDay = saved.day || day || 1;
        this.currentIndexInDay = Math.max(0, parseInt(saved.indexInDay, 10) || 0);
      } else {
        this.currentLevel = level || (saved && saved.level) || 'N1';
        this.currentDay = day || (saved && saved.level === this.currentLevel ? saved.day : 1) || 1;
        this.currentIndexInDay = (saved && saved.level === this.currentLevel && saved.day === this.currentDay && !day)
          ? Math.max(0, parseInt(saved.indexInDay, 10) || 0)
          : 0;
      }
      if (typeof window.currentWritingQuizLevel !== 'undefined') {
        window.currentWritingQuizLevel = this.currentLevel;
      }
      this._syncTopLevelPills();
      this.render();
    },

    _syncTopLevelPills() {
      const quizPanel = document.getElementById('writing-tab-quiz');
      if (!quizPanel) return;
      quizPanel.querySelectorAll('.quiz-top-level-bar .quiz-level-pill').forEach(btn => {
        btn.classList.toggle('active', btn.textContent.trim() === this.currentLevel);
      });
    },

    _persistProgress(opts) {
      if (!window.WritingResume) return;
      const questions = this.getCurrentDayQuestions();
      window.WritingResume.saveDailyQuiz(this.currentLevel, this.currentDay, this.currentIndexInDay, Object.assign({
        totalQuestions: questions.length || 10
      }, opts || {}));
    },

    setLevel(level) {
      this.currentLevel = level;
      const saved = (window.WritingResume && window.WritingResume.load().dailyQuiz) || null;
      if (saved && saved.level === level && saved.day) {
        this.currentDay = saved.day;
        this.currentIndexInDay = Math.max(0, parseInt(saved.indexInDay, 10) || 0);
      } else {
        this.currentDay = 1;
        this.currentIndexInDay = 0;
      }
      this._syncTopLevelPills();
      this._persistProgress();
      this.render();
    },

    setDay(day) {
      this.currentDay = day;
      this.currentIndexInDay = 0;
      this._persistProgress();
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
        this._persistProgress();
        this.render();
      }
    },

    render() {
      const container = document.getElementById(this.containerId);
      if (!container) return;

      const days = this.getDays();
      const questions = this.getCurrentDayQuestions();
      const isEn = isWritingUiEn();

      if (days.length === 0 || questions.length === 0) {
        container.innerHTML = `<div style="padding:36px; text-align:center; color:#52627A; background:#FFFFFF; border:1px solid #D9DFEA; border-radius:14px;">${isEn ? 'Loading quiz data...' : 'テストデータを読み込み中です...'}</div>`;
        registerDailyDataWaiter(() => this.render());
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

      const cleanSent = (q.fullSentence || q.questionSentence.replace(/{|}/g, '')).replace(/[\r\n]+/g, ' ');
      const cleanWord = (q.fullWord || q.kanji || '').replace(/[\r\n]+/g, ' ');
      const isSaved = (typeof UserProgress !== 'undefined' && UserProgress.isVocabSaved) ? UserProgress.isVocabSaved(q.kanji) : false;
      const isMastered = !!(window.WritingResume && typeof window.WritingResume.isQuizQuestionMastered === 'function' && window.WritingResume.isQuizQuestionMastered(this.currentLevel, this.currentDay, this.currentIndexInDay));
      const masteredCount = (window.WritingResume && typeof window.WritingResume.getQuizMasteredCount === 'function') ? window.WritingResume.getQuizMasteredCount(this.currentLevel) : 0;
      const kanjiChars = extractKanjiChars(q.kanji || '');

      container.innerHTML = `
        <div class="mainichi-quiz-layout">
          <!-- スリム縦インデックス (Day 選択・選択中＝薄イエロー・完了＝丸チェック・途中文字なし) -->
          <div class="mainichi-day-index-sidebar">
            <div class="mainichi-day-sidebar-title">
              <span>${this.currentLevel} · ${isEn ? 'Days' : 'Day 選択'}</span>
              <span style="font-size:0.72rem; color:#8B95A8; font-weight:700;">${isEn ? `${days.length} Days` : `全${days.length}日`}${masteredCount > 0 ? (isEn ? ` · ✓ ${masteredCount}` : ` · 習得${masteredCount}`) : ''}</span>
            </div>
            <div class="mainichi-day-list" id="mainichi-day-list">
              ${days.map(d => {
                const isActive = (d.day === this.currentDay);
                const isDone = !!(window.WritingResume && window.WritingResume.isQuizDayCompleted(this.currentLevel, d.day));
                return `
                <button type="button" class="mainichi-day-item ${isActive ? 'active' : ''} ${isDone ? 'is-done' : ''}" onclick="MainichiKanjiQuiz.setDay(${d.day})">
                  <span class="mainichi-day-left">
                    <span class="mainichi-day-num-circle">${(!isActive && isDone) ? '✓' : d.day}</span>
                    <span>${d.label}</span>
                  </span>
                  <span class="mainichi-day-badge">${d.count || d.questions.length}</span>
                </button>
              `;
              }).join('')}
            </div>
          </div>

          <!-- 右側 メインカード（③バランス版） -->
          <div class="mainichi-quiz-main">
            <div class="mainichi-quiz-card" style="margin:0; max-width:100%;">
              <!-- 問題行 -->
              <div class="mainichi-question-row" style="align-items:center; margin-bottom:14px;">
                <div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1; flex-wrap:wrap;">
                  <span style="background:#EEF3FA; color:#435E87; font-size:0.76rem; font-weight:800; padding:3px 10px; border-radius:999px; flex-shrink:0;">${this.currentIndexInDay + 1} / ${questions.length}</span>
                  ${isMastered ? `<span id="mainichi-mastered-pill" style="background:#EDF7F9; color:#0F6B7D; border:1px solid #8ECDD9; font-size:0.72rem; font-weight:800; padding:2px 8px; border-radius:999px; flex-shrink:0;">${isEn ? '✓ Learned' : '✓ 覚えた'}</span>` : ''}
                  <div class="mainichi-sentence" style="margin:0;">${sentenceHtml}</div>
                </div>
                <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                  <button type="button" onclick="playGoogleTTS('${escapeJsStr(cleanSent)}')" title="${isEn ? 'Listen to sentence' : '問題文を聞く'}" style="${SPK_CIRCLE_STYLE}">
                    ${SPK_LINE_SVG}
                  </button>
                  <button type="button" class="mainichi-bookmark-btn ${isSaved ? 'saved' : ''}" id="btn-quiz-bookmark" onclick="MainichiKanjiQuiz.toggleBookmark()" title="${isEn ? 'Save / Remove from My List' : 'マイリストに保存 / 解除'}" style="font-size:0.78rem; font-weight:800; padding:5px 11px; border-radius:6px; border:1.5px solid ${isSaved ? '#EFE0A6' : '#DCE2EC'}; background:${isSaved ? '#FFFDF3' : '#FFFFFF'}; color:${isSaved ? '#8A7132' : '#2F4066'}; white-space:nowrap;">
                    ${isSaved ? (isEn ? '★ Saved' : '★ 保存済') : (isEn ? '☆ My List' : '☆ マイリスト')}
                  </button>
                </div>
              </div>

              <!-- 手書きキャンバス（うっすら十字ガイド付き） -->
              <div class="mainichi-canvas-frame">
                <canvas class="mainichi-canvas" id="mainichi-writing-canvas"></canvas>
              </div>

              <!-- キャンバス直下アクションバー（消去・戻す ／ 解答を見る） -->
              <div class="mainichi-canvas-toolbar" style="margin-bottom:14px;">
                <div class="mainichi-tools-left">
                  <button type="button" onclick="MainichiKanjiQuiz.clearCanvas()" style="background:#FAFBFD; border:1px solid #DCE2EC; color:#647084; padding:7px 13px; border-radius:6px; font-size:0.82rem; font-weight:700; cursor:pointer;">${isEn ? 'Clear' : '消去'}</button>
                  <button type="button" onclick="MainichiKanjiQuiz.undoCanvas()" style="background:#FAFBFD; border:1px solid #DCE2EC; color:#647084; padding:7px 13px; border-radius:6px; font-size:0.82rem; font-weight:700; cursor:pointer;">${isEn ? 'Undo Stroke' : '1画戻す'}</button>
                </div>
                <button type="button" class="mainichi-btn-answer" id="mainichi-btn-answer" onclick="MainichiKanjiQuiz.toggleAnswer()" style="margin:0;">
                  ${isEn ? 'Show Answer' : '解答を見る'}
                </button>
              </div>

              <!-- 解答展開パネル（初期非表示・シンプル構成） -->
              <div class="mainichi-answer-panel" id="mainichi-answer-panel" style="margin:0 0 14px 0; padding:16px; background:#FAFBFD; border:1.5px solid #E5E8EE; border-radius:4px;">
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
                  <div style="display:flex; align-items:baseline; flex-wrap:wrap; gap:10px;">
                    <span class="mainichi-ans-kanji" style="font-size:2.35rem; margin-right:0;">${escapeHtmlText(q.kanji)}</span>
                    <span style="font-size:0.98rem; font-weight:800; color:#435E87;">${escapeHtmlText(cleanWord)}（${escapeHtmlText(q.reading || '')}）</span>
                    ${q.meaning ? `<span style="font-size:0.84rem; color:#666D7A; font-weight:600;">${escapeHtmlText(q.meaning)}</span>` : ''}
                  </div>
                  <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                    <button type="button" onclick="playGoogleTTS('${escapeJsStr(cleanWord)}')" title="${isEn ? 'Listen to word' : '単語を聞く'}" style="${SPK_CIRCLE_STYLE}">${SPK_LINE_SVG}</button>
                    ${kanjiChars.slice(0, 2).map(kc => `
                      <button type="button" class="mainichi-stroke-modal-btn" onclick="KanjiEngine.openStrokeModal('${escapeJsStr(kc)}')">
                        ${isEn ? `Strokes: ${escapeHtmlText(kc)}` : `「${escapeHtmlText(kc)}」の筆順`}
                      </button>
                    `).join('')}
                  </div>
                </div>

                <!-- 例文（案1完全再現: 赤下線 ＋ 丸線アイコンスピーカー ＋ 訳 ⌄ ピル） -->
                <div class="kdrill-example-box" id="mainichi-example-box" style="margin-bottom:12px; background:#FAFBFD; border:1px solid #E5E8EE; border-radius:4px;">
                  <div class="kdrill-example-row" onclick="document.getElementById('mainichi-example-box')?.classList.toggle('open')">
                    <div style="display:flex; align-items:center; gap:9px; min-width:0; flex:1; flex-wrap:wrap;">
                      <span style="background:#EEF3FA; color:#435E87; font-size:0.72rem; font-weight:800; padding:2px 9px; border-radius:999px; flex-shrink:0;">${isEn ? 'Ex' : '例文'}</span>
                      <span style="font-size:0.96rem; font-weight:700; color:#1E1F26; line-height:1.65;">${formatHighlightSentence(q)}</span>
                    </div>
                    <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                      <button type="button" onclick="event.stopPropagation(); playGoogleTTS('${escapeJsStr(cleanSent)}');" title="${isEn ? 'Listen to example' : '例文を聞く'}" style="${SPK_CIRCLE_STYLE}">${SPK_LINE_SVG}</button>
                      ${q.translation ? `
                      <button type="button" onclick="event.stopPropagation(); document.getElementById('mainichi-example-box')?.classList.toggle('open');" style="display:inline-flex; align-items:center; gap:4px; background:#FFFFFF; border:1px solid #DCE2EC; color:#2F4066; padding:5px 10px; border-radius:6px; font-size:0.78rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                        <span>${isEn ? 'Trans' : '訳'}</span>
                        <svg class="kdrill-example-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                      </button>
                      ` : ''}
                    </div>
                  </div>
                  ${q.translation ? `
                  <div class="kdrill-example-trans">
                    <span style="font-size:0.72rem; font-weight:800; color:#647084; flex-shrink:0;">${isEn ? 'Trans' : '訳'}</span>
                    <span style="font-size:0.86rem; color:#334155; font-weight:600; line-height:1.5;">${escapeHtmlText(q.translation)}</span>
                  </div>
                  ` : ''}
                </div>

                <!-- 自己採点（案1統一2ボタン：あとで復習 / 覚えた） -->
                <div class="mainichi-self-check-bar">
                  <button type="button" class="btn-check-ng" onclick="MainichiKanjiQuiz.mark(false)">${isEn ? 'Review later' : 'あとで復習'}</button>
                  <button type="button" class="btn-check-ok" onclick="MainichiKanjiQuiz.mark(true)">${isEn ? 'Learned' : '覚えた'}</button>
                </div>
              </div>

              <!-- 控えめな前後ナビ -->
              <div class="mainichi-nav-bar" style="align-items:center; padding-top:4px;">
                <button type="button" class="mainichi-nav-btn" onclick="MainichiKanjiQuiz.prev()" ${isFirstQ ? 'disabled' : ''}>
                  ${isEn ? '◀ Prev' : '◀ 前の問題'}
                </button>
                <span id="mainichi-toast-msg" style="font-size:0.78rem; font-weight:700; color:#647084;">
                  ${this.currentLevel} · Day ${this.currentDay}（${this.currentIndexInDay + 1}/${questions.length}）
                </span>
                <button type="button" class="mainichi-nav-btn" onclick="MainichiKanjiQuiz.next()">
                  ${isLastQInDay ? (isLastDay ? (isEn ? 'Finish' : '修了') : (isEn ? `Day ${this.currentDay + 1} ▶` : 'Day ' + (this.currentDay + 1) + ' へ ▶')) : (isEn ? 'Next ▶' : '次の問題 ▶')}
                </button>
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
      const h = 220;

      const dpr = window.devicePixelRatio || 1;
      cvs.width = w * dpr;
      cvs.height = h * dpr;
      cvs.style.width = w + "px";
      cvs.style.height = h + "px";

      const ctx = cvs.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      this.canvasHistory = [];
      Haku2BPencil.attach(cvs, {
        baseSize: 4.8,
        strokes: this.canvasHistory,
        onStrokeEnd: () => {
          this._persistProgress();
        }
      });
    },

    clearCanvas() {
      const cvs = document.getElementById('mainichi-writing-canvas');
      if (!cvs) return;
      this.canvasHistory.length = 0;
      Haku2BPencil.clearCanvas(cvs);
    },

    undoCanvas() {
      const cvs = document.getElementById('mainichi-writing-canvas');
      if (!cvs || this.canvasHistory.length === 0) return;
      this.canvasHistory.pop();
      Haku2BPencil.redrawStrokes(cvs, this.canvasHistory, 4.8);
    },

    toggleAnswer() {
      const panel = document.getElementById('mainichi-answer-panel');
      const btn = document.getElementById('mainichi-btn-answer');
      if (!panel) return;
      const isEn = isWritingUiEn();
      const isNone = (panel.style.display === 'none' || !panel.style.display);
      panel.style.display = isNone ? 'block' : 'none';
      if (btn) btn.textContent = isNone ? (isEn ? 'Hide Answer' : '解答を隠す') : (isEn ? 'Show Answer' : '解答を見る');
    },

    hideAnswer() {
      const panel = document.getElementById('mainichi-answer-panel');
      const btn = document.getElementById('mainichi-btn-answer');
      const isEn = isWritingUiEn();
      if (panel) panel.style.display = 'none';
      if (btn) btn.textContent = isEn ? 'Show Answer' : '解答を見る';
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

    showInlineNotice(msg) {
      const el = document.getElementById('mainichi-toast-msg');
      if (!el) return;
      el.textContent = msg;
      el.style.color = '#283655';
    },

    mark(isCorrect) {
      const questions = this.getCurrentDayQuestions();
      const q = questions[this.currentIndexInDay];
      if (!isCorrect && q && typeof UserProgress !== 'undefined') {
        UserProgress.addSavedVocab(this.buildMylistPayload(q));
        if (typeof updateUnifiedMylistTabCounts === 'function') updateUnifiedMylistTabCounts();
      }
      const isLastInDay = (this.currentIndexInDay >= questions.length - 1);
      this._persistProgress({
        markSolvedIdx: this.currentIndexInDay,
        markMasteredIdx: isCorrect ? this.currentIndexInDay : undefined,
        markReviewIdx: !isCorrect ? this.currentIndexInDay : undefined,
        markDayComplete: isLastInDay
      });
      this.next();
    },

    toggleBookmark() {
      const questions = this.getCurrentDayQuestions();
      const q = questions[this.currentIndexInDay];
      if (!q || typeof UserProgress === 'undefined') return;
      const isEn = isWritingUiEn();
      const btn = document.getElementById('btn-quiz-bookmark');
      const isSaved = UserProgress.isVocabSaved ? UserProgress.isVocabSaved(q.kanji) : false;
      if (isSaved) {
        UserProgress.removeSavedVocab(q.kanji);
        if (btn) {
          btn.classList.remove('saved');
          btn.textContent = isEn ? '☆ My List' : '☆ マイリスト';
          btn.style.background = '#FFFFFF';
          btn.style.color = '#2F4066';
          btn.style.borderColor = '#DCE2EC';
        }
        if (typeof updateUnifiedMylistTabCounts === 'function') updateUnifiedMylistTabCounts();
        this.showInlineNotice(isEn ? `Removed "${q.kanji}" from My List` : `「${q.kanji}」をマイリストから解除しました`);
      } else {
        UserProgress.addSavedVocab(this.buildMylistPayload(q));
        if (btn) {
          btn.classList.add('saved');
          btn.textContent = isEn ? '★ Saved' : '★ 保存済';
          btn.style.background = '#FFFDF3';
          btn.style.color = '#8A7132';
          btn.style.borderColor = '#EFE0A6';
        }
        if (typeof updateUnifiedMylistTabCounts === 'function') updateUnifiedMylistTabCounts();
        this.showInlineNotice(isEn ? `Saved "${q.kanji}" to My List` : `「${q.kanji}」をマイリストに保存しました`);
      }
    },

    next() {
      const questions = this.getCurrentDayQuestions();
      const days = this.getDays();

      if (this.currentIndexInDay < questions.length - 1) {
        this.currentIndexInDay++;
        this._persistProgress();
        this.render();
      } else if (this.currentDay < days.length) {
        this._persistProgress({ markDayComplete: true });
        this.setDay(this.currentDay + 1);
      } else {
        this._persistProgress({ markDayComplete: true });
        const totalDays = days.length || 1;
        const isEn = isWritingUiEn();
        this.render();
        this.showInlineNotice(
          isEn
            ? `Congratulations! Completed all ${totalDays} days of ${this.currentLevel} Kanji Quiz!`
            : `おめでとうございます！${this.currentLevel} 全${totalDays}日分の漢字テストを修了しました！`
        );
      }
    },

    prev() {
      if (this.currentIndexInDay > 0) {
        this.currentIndexInDay--;
        this._persistProgress();
        this.render();
      } else if (this.currentDay > 1) {
        this.currentDay--;
        const prevQuestions = this.getCurrentDayQuestions();
        this.currentIndexInDay = Math.max(0, prevQuestions.length - 1);
        this._persistProgress();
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

    init(containerId, level, opts) {
      this.containerId = containerId;
      const savedList = (window.WritingResume && window.WritingResume.load().kanjiList) || null;
      const savedDrill = (window.WritingResume && window.WritingResume.load().kanjiDrill) || null;
      if ((opts && opts.resume) && savedList && savedList.level) {
        this.currentLevel = savedList.level;
      } else if (level) {
        this.currentLevel = level;
      } else if (savedList && savedList.level) {
        this.currentLevel = savedList.level;
      } else if (savedDrill && savedDrill.level) {
        this.currentLevel = savedDrill.level;
      } else {
        this.currentLevel = 'N1';
      }
      this.render();
    },

    setLevel(level, btnEl) {
      this.currentLevel = level;
      if (btnEl && btnEl.parentElement) {
        btnEl.parentElement.querySelectorAll('.quiz-level-pill').forEach(b => b.classList.remove('active'));
        btnEl.classList.add('active');
      }
      if (window.WritingResume) window.WritingResume.saveKanjiList(level);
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

        <!-- 音読み・訓読みの解説ガイド (③バランス版) -->
        <div class="kanji-list-yomi-guide" style="background:#FFFFFF; border:1.5px solid #E5E8EE; border-radius:4px; padding:12px 14px; margin-bottom:14px; font-size:0.83rem; color:#334155; line-height:1.55;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:8px;">
            <div style="background:#FAFBFD; border:1px solid #EEF1F6; border-radius:4px; padding:8px 10px;">
              <span style="font-weight:800; color:#9E425D; background:#FAECF1; padding:2px 8px; border-radius:999px; font-size:0.75rem;">音（音読み・カタカナ）</span>
              <div style="font-size:0.78rem; color:#647084; margin-top:4px;">主に2文字以上の熟語で使います（例: <strong>ニチ</strong>ようび / <strong>ガク</strong>こう）</div>
            </div>
            <div style="background:#FAFBFD; border:1px solid #EEF1F6; border-radius:4px; padding:8px 10px;">
              <span style="font-weight:800; color:#43587D; background:#EDF1F9; padding:2px 8px; border-radius:999px; font-size:0.75rem;">訓（訓読み・ひらがな）</span>
              <div style="font-size:0.78rem; color:#647084; margin-top:4px;">漢字1文字や送り仮名がつく言葉で使います（例: <strong>ひ</strong> / <strong>まな</strong>ぶ）</div>
            </div>
          </div>
          <div style="font-size:0.76rem; color:#647084; margin-top:7px;">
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

  // ============================================================
  // 4. 漢字ドリル (小学生ドリル形式の熟語練習＋確認問題)
  //    JLPT N1〜N5 / JLPT_DAILY_KANJI_DATA (Day 1〜) 完全連動
  //    Klee One 400 / 案1 訳⌄アコーディオン
  // ============================================================
  function escapeHtmlText(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeJsStr(str) {
    return String(str || '')
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/\r?\n/g, ' ');
  }

  function extractKanjiChars(str) {
    const matches = String(str || '').match(/[\u4E00-\u9FFF\u3400-\u4DBF]/g) || [];
    return [...new Set(matches)];
  }

  function attachDrillCanvasDrawing(cvs, onStrokeEnd) {
    if (!cvs) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = cvs.getBoundingClientRect();
    const cssW = Math.max(48, Math.round(rect.width || parseInt(cvs.style.width, 10) || 74));
    const cssH = Math.max(48, Math.round(rect.height || parseInt(cvs.style.height, 10) || 74));

    cvs.width = Math.round(cssW * dpr);
    cvs.height = Math.round(cssH * dpr);

    const ctx = cvs.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cvs._strokes = [];
    const baseSize = Math.max(2.6, Math.min(3.8, cssW * 0.048));
    Haku2BPencil.attach(cvs, {
      baseSize,
      strokes: cvs._strokes,
      onStrokeEnd: (stroke, el) => {
        if (typeof onStrokeEnd === 'function') onStrokeEnd(el);
      }
    });
  }

  window.KanjiDrillEngine = {
    containerId: 'kanji-drill-container',
    currentLevel: 'N1',
    currentDay: 1,
    currentWordIndex: 0,
    currentMode: 'practice', // 'practice' | 'check'
    isTranslationOpen: false,
    checkRevealed: {},
    undoStack: [],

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
      return [];
    },

    getCurrentDayQuestions() {
      const days = this.getDays();
      if (!days.length) return [];
      const found = days.find(d => d.day === this.currentDay);
      return (found && found.questions) || (days[0] && days[0].questions) || [];
    },

    init(containerId = 'kanji-drill-container', level, day, opts) {
      this.containerId = containerId;
      const saved = (window.WritingResume && window.WritingResume.load().kanjiDrill) || null;
      const useSaved = (opts && opts.resume) || (!level && !day && saved);
      if (useSaved && saved) {
        this.currentLevel = saved.level || level || 'N1';
        this.currentDay = saved.day || day || 1;
        this.currentWordIndex = Math.max(0, parseInt(saved.wordIndex, 10) || 0);
        this.currentMode = (saved.mode === 'check') ? 'check' : 'practice';
        this.isTranslationOpen = false;
        this.checkRevealed = {};
      } else if (level && level !== this.currentLevel) {
        this.currentLevel = level;
        this.currentDay = day || 1;
        this.currentWordIndex = 0;
        this.currentMode = 'practice';
        this.isTranslationOpen = false;
        this.checkRevealed = {};
      } else if (day) {
        this.currentDay = day;
        this.currentWordIndex = 0;
        this.currentMode = 'practice';
        this.isTranslationOpen = false;
        this.checkRevealed = {};
      }
      if (typeof window.currentWritingQuizLevel !== 'undefined') {
        window.currentWritingQuizLevel = this.currentLevel;
      }
      this.render();
    },

    _persistProgress(opts) {
      if (!window.WritingResume) return;
      const questions = this.getCurrentDayQuestions();
      const q = questions[this.currentWordIndex] || null;
      window.WritingResume.saveKanjiDrill(this.currentLevel, this.currentDay, this.currentWordIndex, this.currentMode, Object.assign({
        wordText: q ? (q.fullWord || q.kanji || '') : '',
        totalWords: questions.length || 10
      }, opts || {}));
    },

    setLevel(level) {
      this.currentLevel = level;
      const saved = (window.WritingResume && window.WritingResume.load().kanjiDrill) || null;
      if (saved && saved.level === level && saved.day) {
        this.currentDay = saved.day;
        this.currentWordIndex = Math.max(0, parseInt(saved.wordIndex, 10) || 0);
        this.currentMode = (saved.mode === 'check') ? 'check' : 'practice';
      } else {
        this.currentDay = 1;
        this.currentWordIndex = 0;
        this.currentMode = 'practice';
      }
      this.isTranslationOpen = false;
      this.checkRevealed = {};
      if (typeof window.currentWritingQuizLevel !== 'undefined') {
        window.currentWritingQuizLevel = level;
      }
      this._persistProgress();
      this.render();
    },

    setDay(dayNum) {
      const days = this.getDays();
      const maxDay = days.length ? days[days.length - 1].day : 1;
      const clamped = Math.max(1, Math.min(maxDay, parseInt(dayNum, 10) || 1));
      this.currentDay = clamped;
      this.currentWordIndex = 0;
      this.currentMode = 'practice';
      this.isTranslationOpen = false;
      this.checkRevealed = {};
      this._persistProgress();
      this.render();
    },

    setWord(idx) {
      const questions = this.getCurrentDayQuestions();
      if (idx >= 0 && idx < questions.length) {
        this.currentMode = 'practice';
        this.currentWordIndex = idx;
        this.isTranslationOpen = false;
        this._persistProgress();
        this.render();
      }
    },

    prevWord() {
      if (this.currentWordIndex > 0) {
        this.setWord(this.currentWordIndex - 1);
      }
    },

    nextWord() {
      const questions = this.getCurrentDayQuestions();
      const finishedIdx = this.currentWordIndex;
      if (this.currentWordIndex < questions.length - 1) {
        this._persistProgress({ markPracticedIdx: finishedIdx });
        this.setWord(this.currentWordIndex + 1);
      } else {
        this._persistProgress({ markPracticedIdx: finishedIdx, markDayComplete: true });
        this.setMode('check');
      }
    },

    setMode(mode) {
      this.currentMode = (mode === 'check') ? 'check' : 'practice';
      this._persistProgress();
      this.render();
    },

    toggleTranslation() {
      this.isTranslationOpen = !this.isTranslationOpen;
      const box = document.getElementById('kdrill-example-box');
      if (box) {
        box.classList.toggle('open', this.isTranslationOpen);
      }
    },

    buildMylistPayload(q) {
      const wordText = q.fullWord || q.kanji || '';
      return {
        word: wordText,
        reading: q.reading || '',
        meaning: q.meaning || q.explanation || wordText,
        level: q.level || this.currentLevel || 'ライティング',
        exampleJa: q.rubySentence || q.fullSentence || '',
        exampleNative: q.translation || '',
        source: 'writing'
      };
    },

    toggleMylist() {
      const questions = this.getCurrentDayQuestions();
      const q = questions[this.currentWordIndex];
      if (!q || typeof UserProgress === 'undefined') return;
      const keyWord = q.fullWord || q.kanji;
      const isSaved = UserProgress.isVocabSaved ? UserProgress.isVocabSaved(keyWord) : false;
      const btn = document.getElementById('kdrill-mylist-btn');
      if (isSaved) {
        UserProgress.removeSavedVocab(keyWord);
        if (btn) {
          btn.textContent = '☆ マイリスト';
          btn.style.background = '#FFFFFF';
          btn.style.color = '#2F4066';
          btn.style.borderColor = '#DCE2EC';
        }
      } else {
        UserProgress.addSavedVocab(this.buildMylistPayload(q));
        if (btn) {
          btn.textContent = '★ マイリスト済';
          btn.style.background = '#FFFDF3';
          btn.style.color = '#8A7132';
          btn.style.borderColor = '#EFE0A6';
        }
      }
      if (typeof updateUnifiedMylistTabCounts === 'function') updateUnifiedMylistTabCounts();
    },

    clearAllCanvases() {
      const container = document.getElementById(this.containerId);
      if (!container) return;
      container.querySelectorAll('canvas.kdrill-draw-canvas').forEach(cvs => {
        if (Array.isArray(cvs._strokes)) cvs._strokes.length = 0;
        Haku2BPencil.clearCanvas(cvs);
      });
      this.undoStack = [];
    },

    clearCanvasBySelector(selector) {
      const container = document.getElementById(this.containerId);
      if (!container) return;
      const cleared = new Set();
      container.querySelectorAll(selector).forEach(cvs => {
        if (Array.isArray(cvs._strokes)) cvs._strokes.length = 0;
        Haku2BPencil.clearCanvas(cvs);
        cleared.add(cvs);
      });
      this.undoStack = this.undoStack.filter(item => !cleared.has(item.canvas));
    },

    undoLastStroke() {
      while (this.undoStack.length > 0) {
        const last = this.undoStack.pop();
        const cvs = last && last.canvas;
        if (cvs && Array.isArray(cvs._strokes) && cvs._strokes.length > 0) {
          cvs._strokes.pop();
          Haku2BPencil.redrawStrokes(cvs, cvs._strokes, cvs._pencilBaseSize || 3.4);
          return;
        }
      }
    },

    undoCheckStroke(qIdx) {
      const hasTargetIdx = (typeof qIdx === 'number');
      for (let i = this.undoStack.length - 1; i >= 0; i--) {
        const entry = this.undoStack[i];
        const matchQ = hasTargetIdx
          ? (entry && entry.canvas && entry.canvas.classList.contains(`kdrill-check-q-${qIdx}`))
          : (entry && entry.isCheck);
        if (matchQ && entry.canvas && Array.isArray(entry.canvas._strokes) && entry.canvas._strokes.length > 0) {
          this.undoStack.splice(i, 1);
          entry.canvas._strokes.pop();
          Haku2BPencil.redrawStrokes(entry.canvas, entry.canvas._strokes, entry.canvas._pencilBaseSize || 3.4);
          return;
        }
      }
    },

    toggleCheckAnswer(idx) {
      this.checkRevealed[idx] = !this.checkRevealed[idx];
      const ansEl = document.getElementById(`kdrill-check-ans-${idx}`);
      const btnEl = document.getElementById(`kdrill-check-btn-${idx}`);
      if (ansEl) ansEl.style.display = this.checkRevealed[idx] ? 'flex' : 'none';
      if (btnEl) btnEl.textContent = this.checkRevealed[idx] ? '答えを隠す' : '答えを見る';
    },

    setAllCheckAnswers(visible) {
      const questions = this.getCurrentDayQuestions();
      questions.forEach((_, idx) => {
        this.checkRevealed[idx] = visible;
        const ansEl = document.getElementById(`kdrill-check-ans-${idx}`);
        const btnEl = document.getElementById(`kdrill-check-btn-${idx}`);
        if (ansEl) ansEl.style.display = visible ? 'flex' : 'none';
        if (btnEl) btnEl.textContent = visible ? '答えを隠す' : '答えを見る';
      });
    },

    openPdfForCurrentDay() {
      if (typeof window.KanjiDrillPdfEngine !== 'undefined') {
        window.KanjiDrillPdfEngine.currentLevel = this.currentLevel;
        window.KanjiDrillPdfEngine.currentDay = this.currentDay;
      }
      if (typeof window.currentWritingQuizLevel !== 'undefined') {
        window.currentWritingQuizLevel = this.currentLevel;
      }
      if (typeof window.switchWritingTab === 'function') {
        window.switchWritingTab('kanji_pdf');
      }
    },

    openDailyQuizForCurrentDay() {
      if (typeof window.switchWritingTab === 'function') {
        window.switchWritingTab('quiz');
      }
      const quizPanel = document.getElementById('writing-tab-quiz');
      if (quizPanel) {
        quizPanel.querySelectorAll('.quiz-level-pill').forEach(btn => {
          btn.classList.toggle('active', btn.textContent.trim() === this.currentLevel);
        });
      }
      if (typeof window.MainichiKanjiQuiz !== 'undefined') {
        window.MainichiKanjiQuiz.init('mainichi-quiz-card', this.currentLevel, this.currentDay);
      }
    },

    render() {
      const container = document.getElementById(this.containerId);
      if (!container) return;

      const days = this.getDays();
      const questions = this.getCurrentDayQuestions();
      if (!days.length || !questions.length) {
        container.innerHTML = '<div style="padding:36px; text-align:center; color:#52627A; background:#FFFFFF; border:1px solid #D9DFEA; border-radius:14px;">ドリルデータを読み込み中です...</div>';
        registerDailyDataWaiter(() => this.render());
        return;
      }

      if (this.currentWordIndex >= questions.length) {
        this.currentWordIndex = 0;
      }

      const maxDay = days[days.length - 1].day;
      const topBarHtml = `
        <div style="background:#FFFFFF; border:1.5px solid #E5E8EE; border-radius:4px; padding:12px 16px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <div class="quiz-level-pills">
              ${['N1', 'N2', 'N3', 'N4', 'N5'].map(lvl => `
                <button type="button" class="quiz-level-pill ${this.currentLevel === lvl ? 'active' : ''}" onclick="KanjiDrillEngine.setLevel('${lvl}')">${lvl}</button>
              `).join('')}
            </div>

            <div style="display:inline-flex; align-items:center; gap:4px;">
              <button type="button" class="kana-step-nav-btn" onclick="KanjiDrillEngine.setDay(${this.currentDay - 1})" ${this.currentDay <= 1 ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''} title="前のDay">‹</button>
              <select onchange="KanjiDrillEngine.setDay(this.value)" style="padding:6px 10px; border-radius:4px; border:1px solid #DCE2EC; background:#FFFFFF; color:#1E1F26; font-weight:800; font-size:0.82rem; cursor:pointer;">
                ${days.map(d => {
                  const done = !!(window.WritingResume && window.WritingResume.isDrillDayCompleted(this.currentLevel, d.day));
                  return `<option value="${d.day}" ${d.day === this.currentDay ? 'selected' : ''}>${done ? '✓ ' : ''}${d.label}（${d.count || d.questions.length}語）</option>`;
                }).join('')}
              </select>
              <button type="button" class="kana-step-nav-btn" onclick="KanjiDrillEngine.setDay(${this.currentDay + 1})" ${this.currentDay >= maxDay ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''} title="次のDay">›</button>
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <button type="button" onclick="KanjiDrillEngine.openPdfForCurrentDay()" style="background:#FAFBFD; color:#2F4066; border:1px solid #DCE2EC; padding:6px 12px; border-radius:6px; font-size:0.8rem; font-weight:800; cursor:pointer; white-space:nowrap;">
              PDFプリント →
            </button>
          </div>
        </div>
      `;

      const wordStripHtml = this.renderWordStrip(questions);
      const bodyHtml = (this.currentMode === 'check')
        ? this.renderCheckMode(questions)
        : this.renderPracticeMode(questions);

      this.undoStack = [];
      container.innerHTML = `<div id="kdrill-shell" style="max-width:740px; width:100%; margin:0 auto;">${topBarHtml}${wordStripHtml}${bodyHtml}</div>`;

      requestAnimationFrame(() => {
        container.querySelectorAll('canvas.kdrill-draw-canvas').forEach(cvs => {
          attachDrillCanvasDrawing(cvs, (el) => {
            this.undoStack.push({
              canvas: el,
              isCheck: el.classList.contains('kdrill-check-canvas')
            });
            if (!el.classList.contains('kdrill-check-canvas')) {
              this._persistProgress({ markPracticedIdx: this.currentWordIndex });
            } else {
              this._persistProgress();
            }
          });
        });
      });
    },

    renderWordStrip(questions) {
      const isCheckActive = (this.currentMode === 'check');
      return `
        <div id="kdrill-word-strip" style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px; align-items:center;">
          ${questions.map((item, idx) => {
            const w = item.fullWord || item.kanji || '';
            const labelText = isCheckActive ? (item.reading || '•••') : w;
            const active = (!isCheckActive && idx === this.currentWordIndex);
            const practiced = !!(window.WritingResume && window.WritingResume.isDrillWordPracticed(this.currentLevel, this.currentDay, idx));
            const borderCol = active ? '#EFE0A6' : (practiced ? '#B0DCEA' : '#E5E8EE');
            const bgCol = active ? '#FFFDF3' : (practiced ? '#E6F5F9' : '#FFFFFF');
            const txtCol = active ? '#8A7132' : (practiced ? '#187E96' : (isCheckActive ? '#647084' : '#1E1F26'));
            return `
              <button type="button" onclick="KanjiDrillEngine.setWord(${idx})" title="${isCheckActive ? 'クリックしてドリル練習に戻る' : ''}" style="flex-shrink:0; padding:5px 11px; border-radius:999px; border:1.5px solid ${borderCol}; background:${bgCol}; color:${txtCol}; cursor:pointer; display:inline-flex; align-items:center; gap:4px; transition:all 0.14s;">
                <span style="font-size:0.72rem; font-weight:800; opacity:${active || practiced ? '1' : '0.6'};">${(!active && practiced) ? '✓' : (idx + 1) + '.'}</span>
                <span style="font-family:'Klee One',serif; font-weight:400; font-size:${isCheckActive ? '0.88rem' : '0.94rem'};">${escapeHtmlText(labelText)}</span>
              </button>
            `;
          }).join('')}
          <button type="button" id="kdrill-strip-check-btn" onclick="KanjiDrillEngine.setMode('check')" style="flex-shrink:0; padding:5px 13px; border-radius:999px; border:1.5px solid ${isCheckActive ? '#EFE0A6' : '#8ECDD9'}; background:${isCheckActive ? '#FFFDF3' : '#EDF7F9'}; color:${isCheckActive ? '#8A7132' : '#0F6B7D'}; font-size:0.82rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:5px; white-space:nowrap; transition:all 0.14s;">
            確認問題
          </button>
        </div>
      `;
    },

    renderPracticeMode(questions) {
      const q = questions[this.currentWordIndex];
      const wordText = q.fullWord || q.kanji || '';
      const chars = Array.from(wordText);
      const kanjiChars = extractKanjiChars(q.kanji || wordText);
      const fullSent = (q.fullSentence || q.questionSentence.replace(/{|}/g, '') || '').trim();
      const isSaved = (typeof UserProgress !== 'undefined' && UserProgress.isVocabSaved) ? UserProgress.isVocabSaved(wordText) : false;

      // Dynamic square size so longer words fit neatly on both PC and narrow 360px mobile
      const isNarrowMob = (typeof window !== 'undefined' && window.innerWidth <= 420);
      const sqSize = isNarrowMob
        ? (chars.length >= 6 ? 46 : (chars.length >= 5 ? 54 : 62))
        : (chars.length >= 6 ? 58 : (chars.length >= 5 ? 64 : 74));
      const glyphPx = Math.round(sqSize * 0.64);

      const renderRowSquares = (rowType) => {
        return `
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${chars.map((ch, cIdx) => {
              const cid = `kdrill-cvs-${rowType}-${this.currentWordIndex}-${cIdx}`;
              if (rowType === 'model') {
                return `
                  <div class="kdrill-sq" style="width:${sqSize}px; height:${sqSize}px; border:1.5px solid #2F4066; border-radius:2px;">
                    <span style="position:relative; z-index:2; font-family:'Klee One',serif; font-weight:400; font-size:${glyphPx}px; color:#1E1F26; line-height:1;">${escapeHtmlText(ch)}</span>
                  </div>
                `;
              } else if (rowType === 'trace') {
                return `
                  <div class="kdrill-sq" style="width:${sqSize}px; height:${sqSize}px; border:1.5px solid #CBD3DF; border-radius:2px; overflow:hidden;">
                    <span style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; z-index:1; font-family:'Klee One',serif; font-weight:400; font-size:${glyphPx}px; color:rgba(30,31,38,0.22); line-height:1; pointer-events:none; user-select:none;">${escapeHtmlText(ch)}</span>
                    <canvas id="${cid}" class="kdrill-draw-canvas kdrill-row-trace" style="position:relative; z-index:2; width:${sqSize}px; height:${sqSize}px; touch-action:none; cursor:crosshair; display:block;"></canvas>
                  </div>
                `;
              } else {
                return `
                  <div class="kdrill-sq" style="width:${sqSize}px; height:${sqSize}px; border:1.5px solid #CBD3DF; border-radius:2px; overflow:hidden;">
                    <canvas id="${cid}" class="kdrill-draw-canvas kdrill-row-blank" style="position:relative; z-index:2; width:${sqSize}px; height:${sqSize}px; touch-action:none; cursor:crosshair; display:block;"></canvas>
                  </div>
                `;
              }
            }).join('')}
          </div>
        `;
      };

      return `
        <div style="background:#FFFFFF; border:1.5px solid #E5E8EE; border-radius:4px; padding:18px 20px;">
          <!-- 熟語ヘッダー -->
          <div style="display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:12px; margin-bottom:14px; padding-bottom:14px; border-bottom:1px solid #EEF1F6;">
            <div style="display:flex; flex-direction:column; align-items:flex-start; gap:6px; min-width:0;">
              <span style="background:#EEF3FA; color:#435E87; font-size:0.74rem; font-weight:800; padding:3px 10px; border-radius:999px; white-space:nowrap;">${this.currentLevel} Day ${this.currentDay}・${this.currentWordIndex + 1}/${questions.length}</span>
              <div style="display:flex; align-items:baseline; flex-wrap:wrap; gap:8px;">
                <span style="font-family:'Klee One',serif; font-weight:400; font-size:1.95rem; color:#1E1F26; line-height:1.15;">${escapeHtmlText(wordText)}</span>
                <span style="font-size:0.94rem; font-weight:700; color:#435E87;">${escapeHtmlText(q.reading || '')}</span>
                ${q.meaning ? `<span style="font-size:0.84rem; color:#666D7A; font-weight:600;">— ${escapeHtmlText(q.meaning)}</span>` : ''}
              </div>
            </div>

            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <button type="button" onclick="playGoogleTTS('${escapeJsStr(wordText)}')" title="発音を聞く" style="background:#FAFBFD; border:1px solid #DCE2EC; color:#2F4066; border-radius:6px; padding:6px 11px; font-size:0.82rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px;">${SPK_LINE_SVG} 発音</button>
              ${kanjiChars.slice(0, 3).map(kc => `
                <button type="button" onclick="KanjiEngine.openStrokeModal('${escapeJsStr(kc)}')" style="background:#FFFFFF; border:1px solid #DCE2EC; color:#2F4066; border-radius:6px; padding:6px 10px; font-size:0.8rem; font-weight:700; cursor:pointer;">「${escapeHtmlText(kc)}」の筆順</button>
              `).join('')}
              <button type="button" id="kdrill-mylist-btn" onclick="KanjiDrillEngine.toggleMylist()" style="background:${isSaved ? '#FFFDF3' : '#FFFFFF'}; color:${isSaved ? '#8A7132' : '#2F4066'}; border:1.5px solid ${isSaved ? '#EFE0A6' : '#DCE2EC'}; border-radius:6px; padding:5px 11px; font-size:0.8rem; font-weight:800; cursor:pointer;">
                ${isSaved ? '★ マイリスト済' : '☆ マイリスト'}
              </button>
            </div>
          </div>

          <!-- 例文ボックス（案1完全再現: 赤下線 ＋ 丸線アイコンスピーカー ＋ 訳 ⌄ ピル） -->
          <div class="kdrill-example-box ${this.isTranslationOpen ? 'open' : ''}" id="kdrill-example-box">
            <div class="kdrill-example-row" onclick="KanjiDrillEngine.toggleTranslation()">
              <div style="display:flex; align-items:center; gap:9px; min-width:0; flex:1; flex-wrap:wrap;">
                <span style="background:#EEF3FA; color:#435E87; font-size:0.72rem; font-weight:800; padding:2px 9px; border-radius:999px; flex-shrink:0;">例文</span>
                <span style="font-size:0.98rem; font-weight:700; color:#1E1F26; line-height:1.65;">${formatHighlightSentence(q)}</span>
              </div>
              <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                <button type="button" onclick="event.stopPropagation(); playGoogleTTS('${escapeJsStr(fullSent)}');" title="例文の音声を聞く" style="${SPK_CIRCLE_STYLE}">${SPK_LINE_SVG}</button>
                ${q.translation ? `
                <button type="button" onclick="event.stopPropagation(); KanjiDrillEngine.toggleTranslation();" style="display:inline-flex; align-items:center; gap:4px; background:#FFFFFF; border:1px solid #DCE2EC; color:#2F4066; padding:5px 10px; border-radius:6px; font-size:0.78rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                  <span>訳</span>
                  <svg class="kdrill-example-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                </button>
                ` : ''}
              </div>
            </div>
            ${q.translation ? `
            <div class="kdrill-example-trans">
              <span style="font-size:0.72rem; font-weight:800; color:#647084; flex-shrink:0;">訳</span>
              <span style="font-size:0.86rem; color:#334155; font-weight:600; line-height:1.5;">${escapeHtmlText(q.translation)}</span>
            </div>
            ` : ''}
          </div>

          <!-- 小学生ドリル式 3ステップ練習マス -->
          <div style="display:flex; flex-direction:column; gap:14px;">
            <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
              <div style="width:106px; flex-shrink:0;">
                <div style="font-size:0.78rem; font-weight:800; color:#1E1F26;">1. お手本</div>
                <div style="font-size:0.7rem; color:#8B95A8;">形をよく見る</div>
              </div>
              ${renderRowSquares('model')}
            </div>

            <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap; padding-top:10px; border-top:1px solid #F0F2F6;">
              <div style="width:106px; flex-shrink:0;">
                <div style="font-size:0.78rem; font-weight:800; color:#1E1F26;">2. なぞって書く</div>
                <div style="font-size:0.7rem; color:#8B95A8;">うすい字をなぞる</div>
              </div>
              ${renderRowSquares('trace')}
            </div>

            <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap; padding-top:10px; border-top:1px solid #F0F2F6;">
              <div style="width:106px; flex-shrink:0;">
                <div style="font-size:0.78rem; font-weight:800; color:#1E1F26;">3. じぶんで書く</div>
                <div style="font-size:0.7rem; color:#8B95A8;">見ないで書いてみる</div>
              </div>
              ${renderRowSquares('blank')}
            </div>
          </div>

          <!-- 下部アクションバー -->
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-top:18px; padding-top:14px; border-top:1px solid #EEF1F6;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <button type="button" id="kdrill-undo-btn" onclick="KanjiDrillEngine.undoLastStroke()" style="background:#FFFFFF; border:1px solid #DCE2EC; color:#2F4066; padding:8px 14px; border-radius:6px; font-size:0.82rem; font-weight:800; cursor:pointer;">
                ↩ 1画戻る
              </button>
              <button type="button" onclick="KanjiDrillEngine.clearAllCanvases()" style="background:#FAFBFD; border:1px solid #DCE2EC; color:#647084; padding:8px 14px; border-radius:6px; font-size:0.82rem; font-weight:700; cursor:pointer;">
                ✕ ぜんぶ消去
              </button>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <button type="button" class="mainichi-nav-btn" onclick="KanjiDrillEngine.prevWord()" ${this.currentWordIndex <= 0 ? 'disabled' : ''}>◀ 前の語</button>
              <button type="button" onclick="KanjiDrillEngine.nextWord()" style="background:${this.currentWordIndex < questions.length - 1 ? '#435E87' : '#0F6B7D'}; color:#FFFFFF; border:none; padding:9px 18px; border-radius:6px; font-size:0.84rem; font-weight:800; cursor:pointer;">
                ${this.currentWordIndex < questions.length - 1 ? '次の語 ▶' : '確認問題へ →'}
              </button>
            </div>
          </div>
        </div>
      `;
    },

    renderCheckMode(questions) {
      return `
        <div id="kdrill-check-section" style="background:#FFFFFF; border:1.5px solid #E5E8EE; border-radius:4px; padding:16px 18px;">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:14px; padding-bottom:12px; border-bottom:1px solid #EEF1F6;">
            <div>
              <div style="font-weight:800; font-size:0.98rem; color:#1E1F26;">【${this.currentLevel}】Day ${this.currentDay} 確認問題（全${questions.length}問）</div>
              <div style="font-size:0.78rem; color:#647084; margin-top:2px;">赤線のカタカナを漢字で書いてから「答えを見る」で確認しましょう</div>
            </div>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <button type="button" onclick="KanjiDrillEngine.setAllCheckAnswers(true)" style="background:#FAFBFD; border:1px solid #DCE2EC; color:#2F4066; padding:6px 11px; border-radius:6px; font-size:0.78rem; font-weight:700; cursor:pointer;">すべて答えを見る</button>
              <button type="button" onclick="KanjiDrillEngine.setAllCheckAnswers(false)" style="background:#FFFFFF; border:1px solid #DCE2EC; color:#647084; padding:6px 11px; border-radius:6px; font-size:0.78rem; font-weight:700; cursor:pointer;">すべて隠す</button>
              <button type="button" onclick="KanjiDrillEngine.clearAllCanvases()" style="background:#FFFFFF; border:1px solid #DCE2EC; color:#647084; padding:6px 11px; border-radius:6px; font-size:0.78rem; font-weight:700; cursor:pointer;">✕ ぜんぶ消去</button>
              <button type="button" onclick="KanjiDrillEngine.openDailyQuizForCurrentDay()" style="background:#435E87; color:#FFFFFF; border:none; padding:6px 12px; border-radius:6px; font-size:0.78rem; font-weight:800; cursor:pointer;">毎日テストへ →</button>
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:12px;">
            ${questions.map((q, idx) => {
              const targetKanjiChars = Array.from(q.kanji || '');
              const sentenceHtml = (q.questionSentence || '').replace(
                `{${q.targetKana}}`,
                `<span class="mainichi-target-kana">${escapeHtmlText(q.targetKana)}</span>`
              );
              const fullSent = (q.fullSentence || '').trim();
              const isOpen = !!this.checkRevealed[idx];
              return `
                <div style="background:#FAFBFD; border:1px solid #E5E8EE; border-radius:4px; padding:12px 14px; display:flex; flex-direction:column; gap:10px;">
                  <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                    <div style="font-size:1.05rem; font-weight:600; color:#1E1F26; line-height:1.55;">
                      <span style="font-weight:800; color:#435E87; margin-right:6px;">${idx + 1}.</span>${sentenceHtml}
                    </div>
                    <div style="display:flex; align-items:center; gap:6px;">
                      <button type="button" onclick="playGoogleTTS('${escapeJsStr(fullSent)}')" title="聞く" style="${SPK_CIRCLE_STYLE}">${SPK_LINE_SVG}</button>
                      <button type="button" onclick="KanjiDrillEngine.undoCheckStroke(${idx})" style="background:#FFFFFF; border:1px solid #DCE2EC; color:#2F4066; border-radius:6px; padding:4px 9px; font-size:0.76rem; font-weight:700; cursor:pointer;">↩ 1画戻る</button>
                      <button type="button" onclick="KanjiDrillEngine.clearCanvasBySelector('.kdrill-check-q-${idx}')" style="background:#FFFFFF; border:1px solid #DCE2EC; color:#647084; border-radius:6px; padding:4px 9px; font-size:0.76rem; font-weight:700; cursor:pointer;">消去</button>
                      <button type="button" id="kdrill-check-btn-${idx}" onclick="KanjiDrillEngine.toggleCheckAnswer(${idx})" style="background:#435E87; color:#FFFFFF; border:none; border-radius:6px; padding:5px 12px; font-size:0.78rem; font-weight:800; cursor:pointer;">
                        ${isOpen ? '答えを隠す' : '答えを見る'}
                      </button>
                    </div>
                  </div>

                  <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                      ${targetKanjiChars.map(() => `
                        <div class="kdrill-sq" style="width:68px; height:68px; border:1.5px solid #CBD3DF; border-radius:2px; overflow:hidden; background:#FFFFFF;">
                          <canvas class="kdrill-draw-canvas kdrill-check-canvas kdrill-check-q-${idx}" style="position:relative; z-index:2; width:68px; height:68px; touch-action:none; cursor:crosshair; display:block;"></canvas>
                        </div>
                      `).join('')}
                    </div>

                    <div id="kdrill-check-ans-${idx}" style="display:${isOpen ? 'flex' : 'none'}; align-items:center; gap:10px; flex-wrap:wrap; background:#FFFFFF; border:1.5px solid #E5E8EE; border-radius:4px; padding:8px 14px;">
                      <span style="font-family:'Klee One',serif; font-weight:400; font-size:1.7rem; color:#1E1F26; line-height:1;">${escapeHtmlText(q.kanji)}</span>
                      <div style="display:flex; flex-direction:column; gap:2px;">
                        <span style="font-size:0.82rem; font-weight:800; color:#435E87;">${escapeHtmlText(q.fullWord || q.kanji)}（${escapeHtmlText(q.reading || '')}）</span>
                        ${q.meaning ? `<span style="font-size:0.76rem; color:#647084;">${escapeHtmlText(q.meaning)}</span>` : ''}
                      </div>
                      ${extractKanjiChars(q.kanji)[0] ? `
                        <button type="button" onclick="KanjiEngine.openStrokeModal('${escapeJsStr(extractKanjiChars(q.kanji)[0])}')" style="background:#FAFBFD; border:1px solid #DCE2EC; color:#2F4066; border-radius:6px; padding:4px 9px; font-size:0.75rem; font-weight:700; cursor:pointer;">筆順</button>
                      ` : ''}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }
  };

  // ============================================================
  // 5. 漢字ドリル プリント (PDF / A4印刷)
  //    スリム縦1列左インデックス・Klee One 400・名前欄なし
  // ============================================================
  function ensureKanjiDrillPdfStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    const existing = document.getElementById('kanji-drill-pdf-styles');
    if (existing) existing.remove();
    const style = document.createElement('style');
    style.id = 'kanji-drill-pdf-styles';
    style.textContent = `
      .kpdf-a4-page {
        width: 100%;
        min-width: 780px;
        max-width: 880px;
        aspect-ratio: 297 / 210;
        margin: 0 auto 18px auto;
        padding: 14px 18px;
        background: #FFFFFF;
        box-shadow: 0 4px 16px rgba(30, 31, 38, 0.06);
        border: 1px solid #D9DFEA;
        border-radius: 10px;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .kpdf-glyph {
        font-family: 'Klee One', 'UD Digi Kyokasho N-R', 'YuKyokasho', cursive, sans-serif !important;
        font-weight: 400 !important;
        line-height: 1;
        user-select: none;
      }
      .kpdf-cell {
        position: relative;
        width: 44px;
        height: 44px;
        border: 1px solid #94A3B8;
        background: #FFFFFF;
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        flex-shrink: 0;
      }
      .kpdf-cell::before {
        content: "";
        position: absolute;
        top: 50%;
        left: 0;
        right: 0;
        border-top: 1px dashed #CBD5E1;
        pointer-events: none;
      }
      .kpdf-cell::after {
        content: "";
        position: absolute;
        left: 50%;
        top: 0;
        bottom: 0;
        border-left: 1px dashed #CBD5E1;
        pointer-events: none;
      }
      .kpdf-page-break {
        page-break-before: always;
        break-before: page;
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
    `;
    document.head.appendChild(style);
  }

  window.KanjiDrillPdfEngine = {
    containerId: 'kanji-drill-pdf-container',
    currentLevel: 'N1',
    currentDay: 1,

    getDays() {
      const lvlData = window.JLPT_DAILY_KANJI_DATA && window.JLPT_DAILY_KANJI_DATA[this.currentLevel];
      return (lvlData && Array.isArray(lvlData.days)) ? lvlData.days : [];
    },

    getCurrentDayQuestions() {
      const days = this.getDays();
      if (!days.length) return [];
      const found = days.find(d => d.day === this.currentDay);
      return (found && found.questions) || (days[0] && days[0].questions) || [];
    },

    init(containerId = 'kanji-drill-pdf-container', level, day, opts) {
      this.containerId = containerId;
      ensureKanjiDrillPdfStyles();
      const savedPdf = (window.WritingResume && window.WritingResume.load().kanjiPdf) || null;
      const savedDrill = (window.WritingResume && window.WritingResume.load().kanjiDrill) || null;
      if ((opts && opts.resume) && savedPdf) {
        this.currentLevel = savedPdf.level || 'N1';
        this.currentDay = savedPdf.day || 1;
      } else if (level && level !== this.currentLevel) {
        this.currentLevel = level;
        this.currentDay = day || 1;
      } else if (day) {
        this.currentDay = day;
      } else if (!level && !day && (savedPdf || savedDrill)) {
        const src = savedPdf || savedDrill;
        if (src.level) this.currentLevel = src.level;
        if (src.day) this.currentDay = src.day;
      }
      this.render();
    },

    setLevel(level) {
      this.currentLevel = level;
      this.currentDay = 1;
      if (typeof window.currentWritingQuizLevel !== 'undefined') {
        window.currentWritingQuizLevel = level;
      }
      if (window.WritingResume) window.WritingResume.saveKanjiPdf(this.currentLevel, this.currentDay);
      this.render();
    },

    setDay(dayNum) {
      const days = this.getDays();
      const maxDay = days.length ? days[days.length - 1].day : 1;
      this.currentDay = Math.max(1, Math.min(maxDay, parseInt(dayNum, 10) || 1));
      if (window.WritingResume) window.WritingResume.saveKanjiPdf(this.currentLevel, this.currentDay);
      this.render();
    },

    render() {
      const container = document.getElementById(this.containerId);
      if (!container) return;

      const days = this.getDays();
      if (!days.length) {
        container.innerHTML = '<div style="padding:36px; text-align:center; color:#52627A; background:#FFFFFF; border:1px solid #D9DFEA; border-radius:14px;">ドリルデータを読み込み中です...</div>';
        registerDailyDataWaiter(() => this.render());
        return;
      }
      const maxDay = days[days.length - 1].day;

      container.innerHTML = `
        <div class="pdf-studio-grid">
          <!-- 左スリム縦1列インデックス (164px) -->
          <div class="pdf-slim-sidebar no-print">
            <div>
              <div class="pdf-slim-sec-title">JLPT レベル</div>
              <div class="pdf-slim-btn-col">
                ${['N1', 'N2', 'N3', 'N4', 'N5'].map(lvl => `
                  <button type="button" class="pdf-slim-btn ${this.currentLevel === lvl ? 'active' : ''}" onclick="KanjiDrillPdfEngine.setLevel('${lvl}')">${lvl}</button>
                `).join('')}
              </div>
            </div>

            <div style="border-top:1px solid #EEF1F6; padding-top:10px;">
              <div class="pdf-slim-sec-title">Day 選択</div>
              <select onchange="KanjiDrillPdfEngine.setDay(this.value)" style="width:100%; padding:7px 8px; border-radius:4px; border:1px solid #DCE2EC; background:#FFFFFF; color:#1E1F26; font-weight:800; font-size:0.8rem; cursor:pointer; margin-bottom:6px;">
                ${days.map(d => `<option value="${d.day}" ${d.day === this.currentDay ? 'selected' : ''}>${d.label} (${d.count || d.questions.length}語)</option>`).join('')}
              </select>
              <div style="display:flex; gap:4px;">
                <button type="button" onclick="KanjiDrillPdfEngine.setDay(${this.currentDay - 1})" ${this.currentDay <= 1 ? 'disabled style="opacity:0.4; cursor:not-allowed; flex:1; padding:5px; border-radius:6px; border:1px solid #E5E8EE; background:#FFFFFF; color:#647084; font-weight:800; font-size:0.75rem;"' : 'style="flex:1; padding:5px; border-radius:6px; border:1px solid #DCE2EC; background:#FFFFFF; color:#2F4066; font-weight:800; font-size:0.75rem; cursor:pointer;"'}>◀ 前</button>
                <button type="button" onclick="KanjiDrillPdfEngine.setDay(${this.currentDay + 1})" ${this.currentDay >= maxDay ? 'disabled style="opacity:0.4; cursor:not-allowed; flex:1; padding:5px; border-radius:6px; border:1px solid #E5E8EE; background:#FFFFFF; color:#647084; font-weight:800; font-size:0.75rem;"' : 'style="flex:1; padding:5px; border-radius:6px; border:1px solid #DCE2EC; background:#FFFFFF; color:#2F4066; font-weight:800; font-size:0.75rem; cursor:pointer;"'}>次 ▶</button>
              </div>
            </div>

            <div style="border-top:1px solid #EEF1F6; padding-top:10px; display:flex; flex-direction:column; gap:6px;">
              <button type="button" id="btn-download-kdrill-pdf" onclick="KanjiDrillPdfEngine.downloadPDF()" style="width:100%; background:#435E87; color:#FFFFFF; border:none; padding:9px 10px; border-radius:6px; font-weight:800; font-size:0.8rem; cursor:pointer;">
                PDF保存 (A4横)
              </button>
              <button type="button" onclick="KanjiDrillPdfEngine.printSheet()" style="width:100%; background:#FFFFFF; color:#2F4066; border:1px solid #DCE2EC; padding:8px 10px; border-radius:6px; font-weight:800; font-size:0.8rem; cursor:pointer;">
                A4印刷
              </button>
              <button type="button" onclick="KanjiDrillPdfEngine.downloadStandaloneHTML()" style="width:100%; background:#FAFBFD; color:#647084; border:1px solid #E5E8EE; padding:7px 10px; border-radius:6px; font-weight:700; font-size:0.76rem; cursor:pointer;">
                HTML保存
              </button>
            </div>
          </div>

          <!-- 右側 A4プレビューエリア -->
          <div style="min-width:0;">
            <div class="no-print kana-pdf-scroll-hint">※ プレビューは左右にスワイプして確認できます</div>
            <div id="kdrill-printable-wrapper" style="width:100%; box-sizing:border-box; background:#F2F4F7; border:1.5px solid #E5E8EE; border-radius:4px; padding:14px 10px; overflow-x:auto; -webkit-overflow-scrolling:touch;">
              <div id="kdrill-printable-area" style="width:100%; min-width:780px; max-width:880px; margin:0 auto;">
                ${this.generateDrillPagesHTML()}
              </div>
            </div>
          </div>
        </div>
      `;
    },

    generateDrillPagesHTML() {
      const questions = this.getCurrentDayQuestions();
      if (!questions.length) return '';

      const pageSize = 5;
      const pages = [];
      for (let i = 0; i < questions.length; i += pageSize) {
        pages.push(questions.slice(i, i + pageSize));
      }

      const circledNums = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];

      return pages.map((chunk, pIdx) => {
        const startOffset = pIdx * pageSize;
        const rowsHtml = chunk.map((q, rIdx) => {
          const globalNum = startOffset + rIdx + 1;
          const wordText = q.fullWord || q.kanji || '';
          const chars = Array.from(wordText).slice(0, 5);
          const charLen = chars.length;

          // Choose how many blank practice repetitions fit cleanly in ~11-12 squares (44px each)
          // Model (1x) + Trace (1x) + Blank (1x or 2x)
          const blankReps = charLen <= 3 ? 2 : 1;
          const sqPx = charLen >= 5 ? 36 : (charLen === 4 ? 40 : 44);
          const glyphPx = Math.round(sqPx * 0.68);

          const renderWordCells = (mode) => {
            return `<div style="display:inline-flex; border:1.5px solid ${mode === 'model' ? '#475569' : '#94A3B8'};">` +
              chars.map(ch => {
                let inner = '';
                if (mode === 'model') {
                  inner = `<span class="kpdf-glyph" style="position:relative; z-index:2; font-size:${glyphPx}px; color:#1E1F26;">${escapeHtmlText(ch)}</span>`;
                } else if (mode === 'trace') {
                  inner = `<span class="kpdf-glyph" style="position:relative; z-index:2; font-size:${glyphPx}px; color:rgba(30,31,38,0.22);">${escapeHtmlText(ch)}</span>`;
                }
                return `<div class="kpdf-cell" style="width:${sqPx}px; height:${sqPx}px; border:0.5px solid #CBD5E1;">${inner}</div>`;
              }).join('') +
            `</div>`;
          };

          const blankBlocks = Array.from({ length: blankReps }).map(() => renderWordCells('blank')).join('');
          const fullSent = (q.fullSentence || '').trim();

          return `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:6px 0; border-bottom:1px solid #E2E8F0;">
              <div style="width:215px; flex-shrink:0; display:flex; flex-direction:column; gap:2px;">
                <div style="display:flex; align-items:baseline; gap:5px; flex-wrap:wrap;">
                  <span style="font-size:0.75rem; font-weight:800; color:#283655;">${globalNum}.</span>
                  <span style="font-size:0.84rem; font-weight:800; color:#1E1F26;">${escapeHtmlText(q.reading || '')}</span>
                  ${q.meaning ? `<span style="font-size:0.68rem; color:#52627A;">${escapeHtmlText(q.meaning)}</span>` : ''}
                </div>
                <div style="font-size:0.7rem; color:#475569; line-height:1.35; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${escapeHtmlText(fullSent)}">
                  ${escapeHtmlText(fullSent)}
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:nowrap;">
                ${renderWordCells('model')}
                ${renderWordCells('trace')}
                ${blankBlocks}
              </div>
            </div>
          `;
        }).join('');

        const testItemsHtml = chunk.map((q, rIdx) => {
          const numMark = circledNums[startOffset + rIdx] || `(${startOffset + rIdx + 1})`;
          const qSent = (q.questionSentence || '').replace(
            `{${q.targetKana}}`,
            `<span style="font-weight:800; text-decoration:underline; text-decoration-color:#E11D48; text-underline-offset:3px;">${escapeHtmlText(q.targetKana)}</span>`
          );
          const kLen = Math.max(1, Array.from(q.kanji || '').length);
          const boxes = Array.from({ length: kLen }).map(() => `<span style="display:inline-block; width:22px; height:22px; border:1px solid #64748B; background:#FFFFFF; vertical-align:middle; margin-left:2px;"></span>`).join('');
          return `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:0.74rem; color:#1E1F26;">
              <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"><strong>${numMark}</strong> ${qSent}</span>
              <span style="flex-shrink:0; display:inline-flex; align-items:center;">${boxes}</span>
            </div>
          `;
        }).join('');

        return `
          <div class="kpdf-a4-page ${pIdx > 0 ? 'kpdf-page-break' : ''}">
            <div>
              <!-- ヘッダー（なまえ欄なし） -->
              <div style="display:flex; align-items:baseline; justify-content:space-between; border-bottom:2px solid #283655; padding-bottom:6px; margin-bottom:6px;">
                <div style="font-size:1.05rem; font-weight:800; color:#1E1F26; letter-spacing:0.04em;">
                  JLPT ${this.currentLevel} 漢字ドリル — Day ${this.currentDay}（${pIdx + 1}/${pages.length}）
                </div>
                <div style="font-size:0.72rem; font-weight:700; color:#52627A;">
                  見本（濃） ➔ なぞる（薄） ➔ じぶんで書く
                </div>
              </div>
              <!-- 熟語ドリル5行 -->
              <div>
                ${rowsHtml}
              </div>
            </div>

            <!-- 下部 かくにんテスト -->
            <div style="margin-top:8px; background:#F8FAFC; border:1.5px solid #CBD5E1; border-radius:8px; padding:8px 12px;">
              <div style="font-size:0.74rem; font-weight:800; color:#283655; margin-bottom:5px;">
                ★ かくにんテスト（カタカナを漢字で書こう）
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px 16px;">
                ${testItemsHtml}
              </div>
            </div>
          </div>
        `;
      }).join('');
    },

    buildStandaloneDoc(includePrintButton = false) {
      const sheetHTML = this.generateDrillPagesHTML();
      return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <title>JLPT ${this.currentLevel} 漢字ドリル Day ${this.currentDay}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Klee+One:wght@400;600&family=Noto+Sans+JP:wght@400;700;900&display=swap" rel="stylesheet">
  <style>
    @page { size: A4 landscape; margin: 8mm 10mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: ${includePrintButton ? '10px' : '0'};
      font-family: 'Noto Sans JP', sans-serif;
      background: #FFFFFF;
      color: #1E1F26;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .kpdf-a4-page {
      width: 277mm;
      height: 190mm;
      margin: 0 auto ${includePrintButton ? '18px' : '0'} auto;
      padding: 4mm 5mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      page-break-after: always;
      break-after: page;
    }
    .kpdf-a4-page:last-child { page-break-after: auto; break-after: auto; }
    .kpdf-page-break { page-break-before: always; break-before: page; }
    .kpdf-glyph {
      font-family: 'Klee One', 'UD Digi Kyokasho N-R', 'YuKyokasho', cursive, sans-serif !important;
      font-weight: 400 !important;
      line-height: 1;
    }
    .kpdf-cell {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #FFFFFF;
      flex-shrink: 0;
    }
    .kpdf-cell::before {
      content: "";
      position: absolute;
      top: 50%;
      left: 0;
      right: 0;
      border-top: 1px dashed #CBD5E1;
    }
    .kpdf-cell::after {
      content: "";
      position: absolute;
      left: 50%;
      top: 0;
      bottom: 0;
      border-left: 1px dashed #CBD5E1;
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
  </div>` : ''}
  ${sheetHTML}
</body>
</html>`;
    },

    printSheet() {
      const fullDoc = this.buildStandaloneDoc(false);
      let frame = document.getElementById('kdrill-print-iframe');
      if (!frame) {
        frame = document.createElement('iframe');
        frame.id = 'kdrill-print-iframe';
        frame.style.position = 'fixed';
        frame.style.right = '0';
        frame.style.bottom = '0';
        frame.style.width = '0';
        frame.style.height = '0';
        frame.style.border = 'none';
        frame.style.visibility = 'hidden';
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
      const filename = `JLPT_${this.currentLevel}_KanjiDrill_Day${this.currentDay}_A4.pdf`;
      const runDownload = () => {
        const element = document.getElementById('kdrill-printable-area');
        if (!element) return;
        const btn = document.getElementById('btn-download-kdrill-pdf');
        const origText = btn ? btn.innerHTML : '';
        if (btn) btn.innerHTML = isWritingUiEn() ? 'Generating PDF...' : 'PDF生成中...';

        const opt = {
          margin: [8, 10, 8, 10],
          filename: filename,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, letterRendering: true, logging: false },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
          pagebreak: { mode: ['css', 'legacy'], before: '.kpdf-page-break' }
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
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
        s.onload = runDownload;
        s.onerror = () => { this.printSheet(); };
        document.head.appendChild(s);
      }
    },

    downloadStandaloneHTML() {
      const filename = `JLPT_${this.currentLevel}_KanjiDrill_Day${this.currentDay}.html`;
      const fullDoc = this.buildStandaloneDoc(true);
      const blob = new Blob([fullDoc], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  // Official R2 Neural2 + Safe Japanese TTS Player (never overwrites google_tts_engine.js / filters macOS creepy voices FIX-276)
  const _KANJI_CREEPY_VOICES = /albert|bad news|bahh|bells|boing|bubbles|cellos|eddy|flo|good news|grandma|grandpa|jester|organ|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox/i;
  let _kanjiActiveAudio = null;

  function _speakSafeJaFallback(cleanText) {
    try {
      if (!('speechSynthesis' in window) || !cleanText) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(cleanText);
      u.lang = 'ja-JP';
      u.rate = 0.9;
      const voices = (typeof window.speechSynthesis.getVoices === 'function') ? window.speechSynthesis.getVoices() : [];
      const jaVoices = voices.filter(v => v && /^ja/i.test(String(v.lang || '')) && !_KANJI_CREEPY_VOICES.test(String(v.name || '')));
      const preferred = jaVoices.find(v => /kyoko|o-ren|google|haruka|ayumi|nanami|keita/i.test(String(v.name || ''))) || jaVoices[0] || null;
      if (preferred) u.voice = preferred;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  window.playGoogleTTS = function(text) {
    if (!text) return;
    const clean = String(text)
      .replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '')
      .replace(/<rp[^>]*>[\s\S]*?<\/rp>/gi, '')
      .replace(/<[^>]+>/g, '')
      .trim();
    if (!clean) return;

    // 1. Prefer unified js/google_tts_engine.js (R2 audio.tabitojapanese.com + Workers /api/tts auto-cache)
    if (_prevKanjiPlayGoogleTTS && window.TabitoAutoTts) {
      try {
        _prevKanjiPlayGoogleTTS(clean);
        return;
      } catch (_) {}
    }

    // 2. Direct R2 Official Neural2 audio first -> fallback translate_tts -> safe Japanese voice (zero creepy voices)
    try {
      if (_kanjiActiveAudio) {
        try { _kanjiActiveAudio.pause(); } catch (_) {}
        _kanjiActiveAudio = null;
      }
      const urls = [];
      if (typeof window.getR2OfficialTtsUrl === 'function') {
        const r2Primary = window.getR2OfficialTtsUrl(clean);
        if (r2Primary) urls.push(r2Primary);
      }
      if (typeof window.getR2OfficialTtsFallbackUrl === 'function') {
        const r2Fb = window.getR2OfficialTtsFallbackUrl(clean);
        if (r2Fb && !urls.includes(r2Fb)) urls.push(r2Fb);
      }
      urls.push(`https://translate.google.com/translate_tts?ie=UTF-8&tl=ja&client=tw-ob&q=${encodeURIComponent(clean)}`);

      let idx = 0;
      const playNext = () => {
        if (idx >= urls.length) {
          _speakSafeJaFallback(clean);
          return;
        }
        const url = urls[idx++];
        let settled = false;
        const audio = new Audio(url);
        _kanjiActiveAudio = audio;
        const timer = setTimeout(() => {
          if (!settled) {
            settled = true;
            try { audio.pause(); } catch (_) {}
            playNext();
          }
        }, 3500);
        audio.onplaying = () => { clearTimeout(timer); };
        audio.onended = () => { settled = true; clearTimeout(timer); };
        audio.onerror = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            playNext();
          }
        };
        const p = audio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              playNext();
            }
          });
        }
      };
      playNext();
    } catch (_) {
      _speakSafeJaFallback(clean);
    }
  };
})();
