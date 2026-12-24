/**
 * JLPT N1-N5 Vocab Flashcards — 2-Step Focus 4-Choice Quiz Engine (FIX-126 / FIX-204 Unified)
 * Unified with index.html (FIX-125 / FIX-198 / FIX-204):
 *   - Step 1: Soft-navy Selected Scope bar (Plan A) + 2-dropdown Category/MyList picker (zero emojis/★),
 *             1. Quiz Type / 2. Scope / 3. Question Count + Unified 3-Row Support Toggles Card
 *             (Show Hints / Auto-Play Answer Audio Word→Example / Furigana)
 *   - Step 2: Distraction-free Focus Quiz (Y1 Vanilla Gold blank underline slot without ?,
 *             Plan A+B 2-tier adaptive question typography, pastel mint #EDF8F4 / soft sakura #FDF5F7,
 *             white-bg navy Next button, ruby above kanji + 1-tap ON/OFF, all-4 meanings & audio,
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

  function stripRubyToPlainJa(str) {
    return String(str || '')
      .replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '')
      .replace(/<rp[^>]*>[\s\S]*?<\/rp>/gi, '')
      .replace(/<br\s*\/?>/gi, '。')
      .replace(/<[^>]+>/g, '')
      .replace(/[。]+/g, '。')
      .replace(/\s+/g, ' ')
      .trim();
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

  // --- Ruby-Aware Japanese Target Matcher for Fill-in-the-blank & Example Highlight (FIX-208) ---
  function jfqKataToHira(s) {
    return String(s || '').replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
  }

  function jfqToHalfWidthAlnum(s) {
    return String(s || '').replace(/[０-９Ａ-Ｚａ-ｚ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0));
  }

  function tokenizeJfqRubyHtml(html) {
    const tokens = [];
    const re = /(<ruby\b[^>]*>[\s\S]*?<\/ruby>)|(<[^>]+>)/gi;
    let lastIdx = 0;
    let m;
    while ((m = re.exec(html)) !== null) {
      if (m.index > lastIdx) {
        const txt = html.slice(lastIdx, m.index);
        for (const ch of txt) {
          tokens.push({ type: 'text', raw: ch, surface: ch, reading: jfqKataToHira(ch) });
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
        tokens.push({ type: 'ruby', raw, surface: base, reading: jfqKataToHira(read) });
      } else if (m[2]) {
        tokens.push({ type: 'tag', raw: m[2], surface: '', reading: '' });
      }
      lastIdx = re.lastIndex;
    }
    if (lastIdx < html.length) {
      const txt = html.slice(lastIdx);
      for (const ch of txt) {
        tokens.push({ type: 'text', raw: ch, surface: ch, reading: jfqKataToHira(ch) });
      }
    }
    return tokens;
  }

  function buildJfqTokenCharMaps(tokens) {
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

  function renderJfqTokenSpans(tokens, spans, replacer) {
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
          out += escHtml(startTok.surface.slice(0, sp.startCharOffset));
        }
        if (typeof replacer === 'function') {
          let seg = '';
          if (sp.startTok === sp.endTok) {
            if (sp.startCharOffset === 0 && sp.endCharOffset === startTok.surface.length) {
              seg = startTok.raw;
            } else {
              seg = escHtml(startTok.surface.slice(sp.startCharOffset, sp.endCharOffset));
            }
          } else {
            seg += (sp.startCharOffset === 0) ? startTok.raw : escHtml(startTok.surface.slice(sp.startCharOffset));
            for (let k = sp.startTok + 1; k < sp.endTok; k++) seg += tokens[k].raw;
            seg += (sp.endCharOffset === endTok.surface.length) ? endTok.raw : escHtml(endTok.surface.slice(0, sp.endCharOffset));
          }
          out += replacer(seg);
        } else {
          out += replacer;
        }

        if (endTok.surface && sp.endCharOffset < endTok.surface.length) {
          const nextSp = nonOverlap[spIdx + 1];
          if (nextSp && nextSp.startTok === sp.endTok) {
            out += escHtml(endTok.surface.slice(sp.endCharOffset, nextSp.startCharOffset));
            spIdx++;
            continue;
          } else {
            out += escHtml(endTok.surface.slice(sp.endCharOffset));
          }
        }
        ti = sp.endTok + 1;
        spIdx++;
      }
    }
    return out;
  }

  function collectJfqAllSpans(plain, charMap, needles, requireTokenBoundary) {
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

  function generateJfqTargetConjugations(form) {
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

  function expandJfqTargetVariants(rawWord) {
    const clean = String(rawWord || '').replace(/<rt[^>]*>[\s\S]*?<\/rt>/gi, '').replace(/<\/?ruby>/gi, '').trim();
    if (!clean) return { exact: [], splitTilde: [] };

    const kanjiNumMap = { '一': '1', '二': '2', '三': '3', '四': '4', '五': '5', '六': '6', '七': '7', '八': '8', '九': '9', '十': '10', '零': '0' };
    const rawForms = new Set();
    const addForm = s => {
      const t = String(s || '').trim();
      if (t) {
        rawForms.add(t);
        const hw = jfqToHalfWidthAlnum(t);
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

  function findJfqTargetSpansInTokens(tokens, rawWord, rawReading) {
    const { plainSurface, surfMap, plainReading, readMap } = buildJfqTokenCharMaps(tokens);
    const { exact, splitTilde } = expandJfqTargetVariants(rawWord);
    const hasEdgeTilde = /[〜~～]/.test(String(rawWord || ''));

    for (const segs of splitTilde) {
      if (segs.length === 2) {
        const [a, b] = segs;
        const aVariants = [a, ...generateJfqTargetConjugations(a).strong];
        const bVariants = [b, ...generateJfqTargetConjugations(b).strong];
        const splitSpans = [];
        for (const av of aVariants) {
          for (const bv of bVariants) {
            const re = new RegExp(`(${escRegex(av)})([^。！？!?\\n]{1,14}?)(${escRegex(bv)})`, 'g');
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

    const strongSet = [];
    const weakSet = [];
    const pushU = (arr, s) => { if (s && !arr.includes(s)) arr.push(s); };
    for (const cand of exact) {
      if (cand.length === 1 && /^[ぁ-ん]$/.test(cand) && hasEdgeTilde) continue;
      pushU(strongSet, cand);
      if (cand.length >= 2) {
        const { strong, weak } = generateJfqTargetConjugations(cand);
        for (const s of strong) if (s.length >= 2) pushU(strongSet, s);
        for (const w of weak) if (w.length >= 2) pushU(weakSet, w);
      }
    }
    let spans = collectJfqAllSpans(plainSurface, surfMap, strongSet, false);
    if (spans.length > 0) return spans;

    if (weakSet.length > 0) {
      spans = collectJfqAllSpans(plainSurface, surfMap, weakSet, false);
      if (spans.length > 0) return spans;
    }

    const readingBase = [];
    if (rawReading) {
      const { exact: rExact } = expandJfqTargetVariants(rawReading);
      for (const rc of rExact) {
        const h = jfqKataToHira(rc);
        if (h.length >= 2 && !readingBase.includes(h)) readingBase.push(h);
      }
    }
    for (const cand of exact) {
      const h = jfqKataToHira(cand);
      if (h.length >= 2 && !/[\u4e00-\u9fff]/.test(h) && !readingBase.includes(h)) readingBase.push(h);
    }
    if (readingBase.length > 0) {
      const readStrong = [];
      const readWeak = [];
      for (const rb of readingBase) {
        pushU(readStrong, rb);
        const { strong, weak } = generateJfqTargetConjugations(rb);
        for (const s of strong) if (s.length >= 2) pushU(readStrong, s);
        for (const w of weak) if (w.length >= 2) pushU(readWeak, w);
      }
      spans = collectJfqAllSpans(plainSurface, surfMap, readStrong, true);
      if (spans.length > 0) return spans;
      spans = collectJfqAllSpans(plainReading, readMap, readStrong, true);
      if (spans.length > 0) return spans;
      if (readWeak.length > 0) {
        spans = collectJfqAllSpans(plainSurface, surfMap, readWeak, true);
        if (spans.length > 0) return spans;
        spans = collectJfqAllSpans(plainReading, readMap, readWeak, true);
        if (spans.length > 0) return spans;
      }
    }

    return [];
  }

  function highlightTargetInExample(exHtml, rawWord, rawReading = '') {
    if (!exHtml) return '';
    const safeHtml = sanitizeRubyHtml(exHtml);
    if (!rawWord) return safeHtml;
    const tokens = tokenizeJfqRubyHtml(safeHtml);
    const spans = findJfqTargetSpansInTokens(tokens, rawWord, rawReading);
    if (spans.length === 0) return safeHtml;
    return renderJfqTokenSpans(tokens, spans, seg => `<span class="jfq-target-underline">${seg}</span>`);
  }

  function maskTargetInExample(exHtml, rawWord, rawReading = '') {
    if (!exHtml) return '';
    const safeHtml = sanitizeRubyHtml(exHtml);
    if (!rawWord) return safeHtml;
    const slot = '<span class="jfq-blank-slot" aria-label="blank">&nbsp;&nbsp;&nbsp;&nbsp;</span>';
    const tokens = tokenizeJfqRubyHtml(safeHtml);
    const spans = findJfqTargetSpansInTokens(tokens, rawWord, rawReading);
    if (spans.length === 0) return safeHtml;

    let out = renderJfqTokenSpans(tokens, spans, slot);
    // Safety net: ensure no <ruby>/<rt> wraps or trails the blank slot
    out = out.replace(/<ruby>\s*(<span class="jfq-blank-slot"[^>]*>[^<]*<\/span>)\s*<rt>[^<]*<\/rt><\/ruby>/g, '$1');
    out = out.replace(/(<span class="jfq-blank-slot"[^>]*>[^<]*<\/span>)\s*<rt>[^<]*<\/rt>/g, '$1');
    out = out.replace(/<ruby>\s*([^<]*?<span class="jfq-blank-slot"[^>]*>[^<]*<\/span>[^<]*?)\s*<rt>[^<]*<\/rt><\/ruby>/g, '$1');
    return out;
  }

  // Adaptive 2-tier question renderer (Plan A+B): splits trailing (English) or secondary English meaning & scales size
  function renderAdaptiveJfqQuestionText(textEl, primaryRaw, secondaryEnRaw) {
    if (!textEl) return;
    const primary = String(primaryRaw || '').trim();
    const secEn = String(secondaryEnRaw || '').trim();

    let mainPart = primary;
    let subPart = '';

    const splitMatch = primary.match(/^(.+?)\s*[\(（]([A-Za-z0-9][^()（）]*[A-Za-z][^()（）]*)[\)）]\s*$/);
    if (splitMatch && splitMatch[1].trim().length >= 1) {
      mainPart = splitMatch[1].trim();
      subPart = splitMatch[2].trim();
    } else if (secEn && mainPart && secEn.toLowerCase() !== mainPart.toLowerCase() && !mainPart.toLowerCase().includes(secEn.toLowerCase())) {
      subPart = secEn;
    }

    if (subPart) {
      const mainLen = mainPart.length;
      const sizeTier = mainLen <= 14 ? 'jfq-q-size-lg' : (mainLen <= 28 ? 'jfq-q-size-md' : 'jfq-q-size-sm');
      textEl.className = 'my-0.5 text-center select-text font-jp';
      textEl.innerHTML = `<div class="jfq-q-split"><div class="jfq-q-main ${sizeTier}">${escHtml(mainPart)}</div><div class="jfq-q-sub font-sans">${escHtml(subPart)}</div></div>`;
      return;
    }

    const totalLen = mainPart.length;
    const sizeTier = totalLen <= 18 ? 'jfq-q-size-lg' : (totalLen <= 40 ? 'jfq-q-size-md' : 'jfq-q-size-sm');
    textEl.className = `jfq-q-single ${sizeTier} select-text font-jp`;
    textEl.textContent = mainPart;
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

  // Dedicated sequence audio controller (R2 Neural2 first -> Google TTS -> bridge.speak fallback)
  let jfqAudioInstance = null;
  let jfqSeqTimer = null;
  let jfqAudioToken = 0;

  function stopJfqAudio() {
    jfqAudioToken++;
    if (jfqSeqTimer) {
      clearTimeout(jfqSeqTimer);
      jfqSeqTimer = null;
    }
    if (jfqAudioInstance) {
      try {
        jfqAudioInstance.onended = null;
        jfqAudioInstance.onerror = null;
        jfqAudioInstance.pause();
        jfqAudioInstance.currentTime = 0;
      } catch (e) {}
      jfqAudioInstance = null;
    }
  }

  function lookupR2AudioUrl(cleanText) {
    try {
      if (!window.R2_TTS_SET || window.R2_TTS_SET.size === 0) return null;
      const norm = String(cleanText || '').replace(/[「」『』"'（）\(\)【】［］\[\]\s]+/g, '').trim();
      if (!norm) return null;
      const bytes = new TextEncoder().encode(norm);
      let h = 0xcbf29ce484222325n;
      const prime = 0x100000001b3n;
      const mask = 0xffffffffffffffffn;
      for (let i = 0; i < bytes.length; i++) {
        h ^= BigInt(bytes[i]);
        h = (h * prime) & mask;
      }
      const key = h.toString(16).padStart(16, '0') + '_' + bytes.length.toString(16);
      if (window.R2_TTS_SET.has(key)) {
        const base = String(window.R2_AUDIO_BASE_URL || 'https://pub-95dd142a51f242c2916c8214162da494.r2.dev').replace(/\/+$/, '');
        return `${base}/tts/${key}.mp3`;
      }
    } catch (e) {}
    return null;
  }

  function playJfqClip(rawText, token, b, onDone) {
    const clean = stripRubyToPlainJa(rawText);
    if (!clean || token !== jfqAudioToken) return;
    const r2Url = lookupR2AudioUrl(clean);
    const clipUrl = r2Url || `https://translate.google.com/translate_tts?ie=UTF-8&tl=ja&client=tw-ob&q=${encodeURIComponent(clean.slice(0, 160))}`;
    try {
      const audio = new Audio(clipUrl);
      jfqAudioInstance = audio;
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (token === jfqAudioToken && typeof onDone === 'function') onDone();
      };
      audio.onended = finish;
      audio.onerror = () => {
        if (token !== jfqAudioToken) return;
        if (b && b.speak) b.speak(clean);
      };
      const pr = audio.play();
      if (pr !== undefined) {
        pr.catch(() => {
          if (token !== jfqAudioToken) return;
          if (b && b.speak) b.speak(clean);
        });
      }
    } catch (e) {
      if (token === jfqAudioToken && b && b.speak) b.speak(clean);
    }
  }

  function speakJfqAnswerSequence(wordText, exJaHtml, b) {
    stopJfqAudio();
    const token = jfqAudioToken;
    const cleanWord = stripRubyToPlainJa(wordText);
    const cleanEx = stripRubyToPlainJa(exJaHtml);
    if (!cleanWord && !cleanEx) return;
    if (!cleanEx) {
      playJfqClip(cleanWord, token, b, null);
      return;
    }
    playJfqClip(cleanWord, token, b, () => {
      if (token !== jfqAudioToken) return;
      jfqSeqTimer = setTimeout(() => {
        jfqSeqTimer = null;
        if (token !== jfqAudioToken) return;
        playJfqClip(cleanEx, token, b, null);
      }, 360);
    });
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
        min-width: 58px;
        padding: 1px 10px 2px;
        margin: 0 4px;
        vertical-align: 0.02em;
        background-color: #FEF9E3;
        border: none;
        border-bottom: 2px solid #C59B27;
        border-radius: 6px 6px 2px 2px;
        color: #7C621C;
        font-weight: 700;
        font-size: 0.82em;
        line-height: 1.25;
        letter-spacing: 0.04em;
      }
      #jlptFocusQuizHost #jfqScopeSummaryBadge {
        background-color: #F8FAFC;
        border: 1px solid #E2E8F0;
        border-radius: 12px;
        padding: 10px 14px;
      }
      #jlptFocusQuizHost #jfqScopePrefixLabel {
        font-size: 12px;
        font-weight: 500;
        color: #64748B;
      }
      #jlptFocusQuizHost #jfqSetupScopeBadge {
        font-size: 13px;
        font-weight: 600;
        color: #283655;
      }
      #jlptFocusQuizHost #jfqScopeCountPill {
        font-size: 12px;
        font-weight: 600;
        color: #4D648D;
        background-color: #EEF2F8;
        padding: 2px 8px;
        border-radius: 9999px;
      }
      #jlptFocusQuizHost #jfqFillSentenceBox {
        line-height: 2.2;
      }
      #jlptFocusQuizHost .jfq-q-main,
      #jlptFocusQuizHost .jfq-q-single {
        font-weight: 600;
        color: #1E1F26;
        line-height: 1.45;
      }
      #jlptFocusQuizHost .jfq-q-size-lg { font-size: 19px; }
      #jlptFocusQuizHost .jfq-q-size-md { font-size: 17px; }
      #jlptFocusQuizHost .jfq-q-size-sm { font-size: 15px; }
      #jlptFocusQuizHost .jfq-q-sub {
        font-size: 12px;
        font-weight: 500;
        color: #4D648D;
        line-height: 1.5;
        margin-top: 4px;
      }
      @media (min-width: 640px) {
        #jlptFocusQuizHost .jfq-q-size-lg { font-size: 22px; }
        #jlptFocusQuizHost .jfq-q-size-md { font-size: 19px; }
        #jlptFocusQuizHost .jfq-q-size-sm { font-size: 17px; }
        #jlptFocusQuizHost .jfq-q-sub { font-size: 13px; }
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
      bulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/>',
      chevDown: '<polyline points="6 9 12 15 18 9"/>'
    };
    return `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${map[name] || ''}</svg>`;
  }

  const qState = {
    open: false,
    step: 'setup', // 'setup' | 'session' | 'finished'
    quizType: 'vocab', // 'vocab' | 'fillblank'
    scope: 'all', // 'all' | 'category' | 'mylist'
    selectedCatId: null,
    mylistFilter: null, // { type: 'status'|'folder'|'date', value: '...' }
    count: 10,
    showHint: localStorage.getItem('jlpt_focus_quiz_hint') !== '0',
    autoPlayAudio: localStorage.getItem('jlpt_focus_quiz_autoplay') !== '0',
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

  function isJaUi() {
    try {
      const ui = localStorage.getItem('haku_ui_lang');
      if (ui === 'ja') return true;
      if (ui === 'en') return false;
    } catch (e) {}
    const b = getBridge();
    if (b && typeof b.getCurrentLang === 'function') {
      return b.getCurrentLang() === 'ja';
    }
    return true;
  }

  function getUnifiedMylistItems() {
    if (typeof window.UserProgress !== 'undefined' && typeof window.UserProgress.getUnifiedMylist === 'function') {
      try {
        const list = window.UserProgress.getUnifiedMylist();
        if (Array.isArray(list)) return list;
      } catch (e) {}
    }
    const b = getBridge();
    const cards = (b && b.getStarredCards) ? (b.getStarredCards() || []) : [];
    return cards.map(c => ({
      id: c.word,
      word: c.word,
      reading: c.reading || '',
      meaning: c.meaning || c.word,
      exampleJa: c.ex_ja || '',
      exampleNative: c.ex_en || '',
      level: c.cat_name || 'マイリスト',
      status: 'review',
      folderId: 'folder_class_words',
      askTeacher: false,
      isWrong: false,
      addedAt: ''
    }));
  }

  function getSavedDateKey(item) {
    if (!item) return '';
    if (item.savedDate && /^\d{4}-\d{2}-\d{2}$/.test(item.savedDate)) return item.savedDate;
    if (typeof window.UserProgress !== 'undefined' && typeof window.UserProgress.toLocalDateKey === 'function') {
      const k = window.UserProgress.toLocalDateKey(item.addedAt);
      if (k) return k;
      if (typeof window.UserProgress.extractDateKeyFromId === 'function') {
        const ki = window.UserProgress.extractDateKeyFromId(item.id) || window.UserProgress.extractDateKeyFromId(item.cardId);
        if (ki) return ki;
      }
    }
    return '';
  }

  function resolveMylistItemsToJlptCards(items) {
    const b = getBridge();
    const all = (b && b.getAllWords) ? (b.getAllWords() || []) : [];
    const byWord = new Map();
    all.forEach(w => { if (w && w.word && !byWord.has(w.word)) byWord.set(w.word, w); });
    return items.map(u => {
      const matched = byWord.get(u.word);
      if (matched) return matched;
      return {
        word: u.word,
        reading: u.reading || '',
        meaning: u.meaning || u.word,
        ex_ja: u.exampleJa || '',
        ex_en: u.exampleNative || '',
        cat_name: u.folderName || u.level || 'マイリスト',
        cat_short: u.folderName || u.level || 'マイリスト',
        ruby: u.reading && u.reading !== u.word && /[\u4e00-\u9fff々]/.test(u.word) ? `<ruby>${u.word}<rt>${u.reading}</rt></ruby>` : u.word
      };
    });
  }

  function applyJfqToggleRow(isOn, iconId, badgeId, trackId, descId, descOn, descOff) {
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
      <!-- STEP 1: SETUP PANEL (Unified with index.html FIX-198 / FIX-204) -->
      <div id="jlptQuizSetupPanel" class="bg-white rounded-2xl border border-[#D9DFEA] shadow-[0_6px_24px_rgba(40,54,85,0.05)] p-4 sm:p-7 space-y-3.5 sm:space-y-5">
        <div class="pb-3 sm:pb-4 border-b border-[#EDF1F7] flex flex-col gap-2.5">
          <!-- Plan A: Soft-navy compact scope bar + 2-dropdown picker -->
          <div id="jfqScopeSummaryBadge" class="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-[#283655]">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5 min-w-0">
                <span id="jfqScopePrefixLabel" class="text-xs font-medium text-[#64748B] shrink-0">現在選択中の範囲 →</span>
                <span id="jfqSetupScopeBadge" class="text-[13px] font-semibold text-[#283655] truncate">JLPT 単語</span>
              </div>
              <span id="jfqScopeCountPill" class="text-xs font-semibold text-[#4D648D] bg-[#EEF2F8] px-2 py-0.5 rounded-full shrink-0 tabular-nums">—</span>
            </div>
            <div id="jfqPickerSelectGrid" class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select id="jfqPickerGroupSelect" aria-label="Select category group or list" class="w-full px-3 py-2 rounded-lg border border-[#D9DFEA] bg-white text-[#334155] text-xs font-medium outline-none focus:border-[#283655] cursor-pointer"></select>
              <select id="jfqPickerSubSelect" aria-label="Select category or saved list" class="w-full px-3 py-2 rounded-lg border border-[#D9DFEA] bg-white text-[#334155] text-xs font-medium outline-none focus:border-[#283655] cursor-pointer"></select>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2">
            <h2 id="jfqSetupTitle" class="text-sm sm:text-base font-bold text-[#4D648D]">テスト設定</h2>
            <button id="jfqBtnBackToCards" type="button" class="px-3 py-1.5 rounded-xl bg-white hover:bg-[#EEF2F8] border border-[#D9DFEA] text-[#283655] text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition cursor-pointer">
              ${svgIcon('arrowL', 'w-3.5 h-3.5')}
              <span id="jfqBtnBackToCardsLabel">カードに戻る</span>
            </button>
          </div>
        </div>

        <!-- 1. テストの種類 -->
        <div class="space-y-1.5 sm:space-y-2">
          <div class="flex items-center gap-2">
            <span class="w-5 h-5 rounded-full bg-[#283655] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">1</span>
            <span id="jfqStep1Label" class="text-xs font-semibold text-[#1E1F26]">テストの種類</span>
          </div>
          <div class="grid grid-cols-2 gap-2 sm:gap-2.5">
            <button id="jfqModeVocab" type="button" class="p-2.5 sm:p-3 rounded-xl border text-left transition cursor-pointer">
              <div id="jfqModeVocabTitle" class="text-xs sm:text-sm font-semibold text-[#1E1F26]">単語クイズ</div>
              <div id="jfqModeVocabDesc" class="text-[11px] text-[#64748B] mt-0.5">4択で意味を確認</div>
            </button>
            <button id="jfqModeFill" type="button" class="p-2.5 sm:p-3 rounded-xl border text-left transition cursor-pointer">
              <div id="jfqModeFillTitle" class="text-xs sm:text-sm font-semibold text-[#1E1F26]">例文穴埋め</div>
              <div id="jfqModeFillDesc" class="text-[11px] text-[#64748B] mt-0.5">文脈から言葉を選ぶ</div>
            </button>
          </div>
        </div>

        <!-- 2. 出題範囲 -->
        <div class="space-y-1.5 sm:space-y-2">
          <div class="flex items-center gap-2">
            <span class="w-5 h-5 rounded-full bg-[#283655] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">2</span>
            <span id="jfqStep2Label" class="text-xs font-semibold text-[#1E1F26]">出題範囲</span>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <button id="jfqScopeCat" type="button" class="py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-xl border text-center transition cursor-pointer">
              <div id="jfqScopeCatTitle" class="text-xs font-semibold text-[#1E1F26] truncate">このカテゴリ</div>
              <div id="jfqScopeCatCount" class="text-[11px] text-[#64748B] mt-0.5 tabular-nums">—</div>
            </button>
            <button id="jfqScopeMylist" type="button" class="py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-xl border text-center transition cursor-pointer">
              <div id="jfqScopeMylistTitle" class="text-xs font-semibold text-[#1E1F26] truncate">マイリスト</div>
              <div id="jfqScopeMylistCount" class="text-[11px] text-[#64748B] mt-0.5 tabular-nums">—</div>
            </button>
            <button id="jfqScopeAll" type="button" class="py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-xl border text-center transition cursor-pointer">
              <div id="jfqScopeAllTitle" class="text-xs font-semibold text-[#1E1F26] truncate">全単語</div>
              <div id="jfqScopeAllCount" class="text-[11px] text-[#64748B] mt-0.5 tabular-nums">—</div>
            </button>
          </div>
        </div>

        <!-- 3. 問題数 -->
        <div class="space-y-1.5 sm:space-y-2">
          <div class="flex items-center gap-2">
            <span class="w-5 h-5 rounded-full bg-[#283655] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">3</span>
            <span id="jfqStep3Label" class="text-xs font-semibold text-[#1E1F26]">問題数</span>
          </div>
          <div class="grid grid-cols-4 gap-2" id="jfqCountGroup">
            <button type="button" data-jfq-count="10" class="jfq-count-btn py-2 sm:py-2.5 px-1.5 rounded-xl border text-xs sm:text-sm font-semibold text-center transition cursor-pointer">10問</button>
            <button type="button" data-jfq-count="20" class="jfq-count-btn py-2 sm:py-2.5 px-1.5 rounded-xl border text-xs sm:text-sm font-semibold text-center transition cursor-pointer">20問</button>
            <button type="button" data-jfq-count="30" class="jfq-count-btn py-2 sm:py-2.5 px-1.5 rounded-xl border text-xs sm:text-sm font-semibold text-center transition cursor-pointer">30問</button>
            <button type="button" data-jfq-count="50" class="jfq-count-btn py-2 sm:py-2.5 px-1.5 rounded-xl border text-xs sm:text-sm font-semibold text-center transition cursor-pointer">50問</button>
          </div>
        </div>

        <!-- Unified 3-Row Support Toggles Card: Show Hints / Auto-Play Answer Audio / Furigana -->
        <div id="jfqSupportTogglesCard" class="rounded-xl bg-white border border-[#E5EAF2] overflow-hidden divide-y divide-[#E5EAF2]">
          <!-- Row 1: Show Hints -->
          <button id="jfqBtnHintToggle" type="button" class="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAFBFD] transition cursor-pointer" title="ヒント表示 ON / OFF">
            <div class="flex items-start gap-2.5 min-w-0 flex-1">
              <span id="jfqHintsIconBox" class="w-7 h-7 rounded-lg bg-[#EDF7F9] text-[#0F6B7D] flex items-center justify-center shrink-0 mt-0.5">
                ${svgIcon('bulb', 'w-[15px] h-[15px]')}
              </span>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span id="jfqHintsLabel" class="text-xs font-bold text-[#1E1F26]">ヒント表示</span>
                  <span id="jfqHintState" class="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-[#EDF7F9] text-[#0F6B7D]">ON</span>
                </div>
                <div id="jfqHintsDesc" class="text-[11px] text-[#64748B] mt-0.5">例文訳・意味・カテゴリなどのヒントを表示します</div>
              </div>
            </div>
            <span id="jfqHintTrack" class="toggle-pill-track is-on shrink-0" style="width:36px;height:20px;">
              <span class="toggle-pill-thumb" style="top:2px;width:16px;height:16px;"></span>
            </span>
          </button>

          <!-- Row 2: Auto-Play Answer Audio (Word & Example) -->
          <button id="jfqBtnAutoPlayToggle" type="button" class="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAFBFD] transition cursor-pointer" title="答えの単語・例文を自動再生 ON / OFF">
            <div class="flex items-start gap-2.5 min-w-0 flex-1">
              <span id="jfqAutoPlayIconBox" class="w-7 h-7 rounded-lg bg-[#EDF7F9] text-[#0F6B7D] flex items-center justify-center shrink-0 mt-0.5">
                ${svgIcon('vol', 'w-[15px] h-[15px]')}
              </span>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span id="jfqAutoPlayLabel" class="text-xs font-bold text-[#1E1F26]">答えの単語・例文を自動再生</span>
                  <span id="jfqAutoPlayBadge" class="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-[#EDF7F9] text-[#0F6B7D]">ON</span>
                </div>
                <div id="jfqAutoPlayDesc" class="text-[11px] text-[#64748B] mt-0.5">答えを見た瞬間に「単語 → 例文」を自動で再生します</div>
              </div>
            </div>
            <span id="jfqAutoPlayTrack" class="toggle-pill-track is-on shrink-0" style="width:36px;height:20px;">
              <span class="toggle-pill-thumb" style="top:2px;width:16px;height:16px;"></span>
            </span>
          </button>

          <!-- Row 3: Furigana -->
          <button id="jfqSetupFuriBtn" type="button" class="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAFBFD] transition cursor-pointer" title="ふりがな ON / OFF">
            <div class="flex items-start gap-2.5 min-w-0 flex-1">
              <span id="jfqFuriIconBox" class="w-7 h-7 rounded-lg bg-[#EDF7F9] text-[#0F6B7D] flex items-center justify-center shrink-0 mt-0.5 text-xs font-extrabold">あ</span>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span id="jfqSetupFuriLabel" class="text-xs font-bold text-[#1E1F26]">ふりがな</span>
                  <span id="jfqSetupFuriBadge" class="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-[#EDF7F9] text-[#0F6B7D]">ON</span>
                </div>
                <div id="jfqSetupFuriDesc" class="text-[11px] text-[#64748B] mt-0.5">漢字の上にひらがなの読みを表示します</div>
              </div>
            </div>
            <span id="jfqSetupFuriTrack" class="toggle-pill-track is-on shrink-0" style="width:36px;height:20px;">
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
            <span id="jfqSessionFuriLabel" class="text-[11px] font-semibold text-[#1E1F26]">ふりがな</span>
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
            <div id="jfqFillSentenceBox" class="hidden my-2 p-3 sm:p-3.5 bg-[#F8FAFC] border border-[#D9DFEA] rounded-xl text-left font-jp text-sm sm:text-base leading-[2.2] text-[#1E1F26]">
              <p id="jfqFillSentenceText" class="font-medium select-text"></p>
              <p id="jfqFillSentenceTrans" class="hidden text-xs text-[#4D648D] mt-2 pt-2 border-t border-[#E5EAF2] font-sans select-text leading-normal"></p>
            </div>
            <div id="jfqQuestionText" class="text-lg sm:text-xl font-semibold text-[#1E1F26] leading-snug select-text font-jp">Question</div>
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
              <span id="jfqBtnNextLabel">次の問題へ</span>
              ${svgIcon('arrowR', 'w-3.5 h-3.5')}
            </button>
          </div>

          <div id="jfqExampleCard" class="hidden bg-white rounded-2xl border border-[#D9DFEA] px-3 py-2.5 sm:px-4 sm:py-3">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0 flex-1">
                <span id="jfqExampleBadge" class="px-2 py-0.5 rounded-md bg-[#EEF2F8] text-[#283655] text-[11px] font-semibold shrink-0">例文</span>
                <p id="jfqExampleJa" class="text-[13px] sm:text-[15px] leading-[1.75] sm:leading-[1.95] font-medium text-[#1E1F26] min-w-0"></p>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button id="jfqBtnExSpeak" type="button" class="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F4F6FA] hover:bg-[#EEF2F8] border border-[#DCE3EE] text-[#283655] flex items-center justify-center transition cursor-pointer" title="例文を聞く">
                  ${svgIcon('vol', 'w-3.5 h-3.5 sm:w-4 sm:h-4')}
                </button>
                <button id="jfqBtnExTrans" type="button" class="h-8 px-2.5 sm:h-9 sm:px-3 rounded-xl bg-white hover:bg-[#F5F7FA] border border-[#D9DFEA] text-[#283655] text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer" aria-expanded="false">
                  <span id="jfqBtnExTransLabel">訳</span>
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
    const ja = isJaUi();
    applyJfqToggleRow(
      isOn,
      'jfqFuriIconBox',
      'jfqSetupFuriBadge',
      'jfqSetupFuriTrack',
      'jfqSetupFuriDesc',
      ja ? '漢字の上にひらがなの読みを表示します' : 'Shows hiragana readings above kanji',
      ja ? 'ふりがなを非表示にして漢字だけで挑戦します' : 'Kanji only — hides hiragana readings'
    );
    const sessEl = document.getElementById('jfqSessionFuriTrack');
    if (sessEl) {
      sessEl.classList.toggle('is-on', isOn);
      sessEl.classList.toggle('is-off', !isOn);
    }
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
      const catId = qState.selectedCatId || b.getCurrentCatId();
      const filtered = all.filter(w => w.cat_id === catId);
      return filtered.length ? filtered : all;
    }
    if (scope === 'mylist') {
      const mlf = qState.mylistFilter;
      if (mlf && mlf.type) {
        let items = getUnifiedMylistItems();
        if (mlf.type === 'status') {
          if (mlf.value === 'review') items = items.filter(i => i.status !== 'known');
          else if (mlf.value === 'known') items = items.filter(i => i.status === 'known');
          else if (mlf.value === 'ask') items = items.filter(i => i.askTeacher);
          else if (mlf.value === 'wrong') items = items.filter(i => i.isWrong);
        } else if (mlf.type === 'folder' && mlf.value !== 'all') {
          items = items.filter(i => i.folderId === mlf.value);
        } else if (mlf.type === 'date' && mlf.value) {
          items = items.filter(i => getSavedDateKey(i) === mlf.value);
        }
        return resolveMylistItemsToJlptCards(items);
      }
      return b.getStarredCards ? (b.getStarredCards() || []) : [];
    }
    return all;
  }

  function getScopeLabel(scope) {
    const b = getBridge();
    const lv = b && b.levelKey ? b.levelKey.toUpperCase() : 'JLPT';
    const ja = isJaUi();
    if (scope === 'category' && b) {
      const cats = b.getCategories() || [];
      const catId = qState.selectedCatId || b.getCurrentCatId();
      const c = cats.find(x => x.id === catId);
      return c ? `${lv} · ${c.short || c.name}` : `${lv} · ${ja ? 'このカテゴリ' : 'Current Category'}`;
    }
    if (scope === 'mylist') {
      const mlf = qState.mylistFilter;
      if (mlf && mlf.label) return mlf.label;
      return ja ? 'マイリストすべて' : 'All My List';
    }
    return ja ? `${lv} · 全単語` : `${lv} · All Words`;
  }

  function populateJfqPickers() {
    const grpSel = document.getElementById('jfqPickerGroupSelect');
    const subSel = document.getElementById('jfqPickerSubSelect');
    const b = getBridge();
    if (!grpSel || !subSel || !b) return;

    const ja = isJaUi();
    const lv = b.levelKey ? b.levelKey.toUpperCase() : 'JLPT';
    const all = b.getAllWords() || [];
    const cats = b.getCategories() || [];
    const unified = getUnifiedMylistItems();

    const activeGrp = (qState.scope === 'mylist') ? 'mylist_group' : 'jlpt_cats';
    grpSel.innerHTML = [
      `<option value="jlpt_cats">${escHtml(ja ? `${lv} 全単語・カテゴリ` : `${lv} All Words / Categories`)} (${all.length})</option>`,
      `<option value="mylist_group">${escHtml(ja ? 'マイリスト・状態・保存日' : 'My List / Status / Saved Dates')} (${unified.length})</option>`
    ].join('');
    grpSel.value = activeGrp;

    if (activeGrp === 'mylist_group') {
      const mlOpts = [];
      const cntRev = unified.filter(i => i.status !== 'known').length;
      const cntKno = unified.filter(i => i.status === 'known').length;
      const cntAsk = unified.filter(i => i.askTeacher).length;
      const cntWrg = unified.filter(i => i.isWrong).length;
      mlOpts.push(`<option value="ml_status:all">${ja ? 'マイリストすべて' : 'All My List'} (${unified.length})</option>`);
      mlOpts.push(`<option value="ml_status:review">${ja ? 'あとで復習' : 'Review later'} (${cntRev})</option>`);
      mlOpts.push(`<option value="ml_status:known">${ja ? '覚えた' : 'Learned'} (${cntKno})</option>`);
      if (cntAsk > 0) mlOpts.push(`<option value="ml_status:ask">${ja ? '先生に聞く' : 'Ask Teacher'} (${cntAsk})</option>`);
      if (cntWrg > 0) mlOpts.push(`<option value="ml_status:wrong">${ja ? '不正解' : 'Missed'} (${cntWrg})</option>`);

      const folders = (typeof window.UserProgress !== 'undefined' && typeof window.UserProgress.getMylistFolders === 'function')
        ? window.UserProgress.getMylistFolders()
        : [];
      folders.forEach(f => {
        const fCnt = unified.filter(i => i.folderId === f.id).length;
        const fLbl = (!ja && f.name === '授業で習った言葉') ? 'Class Vocabulary' : f.name;
        mlOpts.push(`<option value="ml_folder:${escHtml(f.id)}">${ja ? 'フォルダ：' : 'Folder: '}${escHtml(fLbl)} (${fCnt})</option>`);
      });

      const dateCounts = {};
      unified.forEach(i => {
        const dk = getSavedDateKey(i);
        if (dk) dateCounts[dk] = (dateCounts[dk] || 0) + 1;
      });
      const mNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      Object.keys(dateCounts).sort().reverse().slice(0, 20).forEach(dk => {
        const parts = dk.split('-').map(Number);
        const mm = parts[1] || 1;
        const dd = parts[2] || 1;
        const dLbl = ja ? `保存日：${mm}月${dd}日` : `Saved Date: ${mNames[mm - 1]} ${dd}`;
        mlOpts.push(`<option value="ml_date:${dk}">${escHtml(dLbl)} (${dateCounts[dk]})</option>`);
      });

      subSel.innerHTML = mlOpts.join('');
      const mlf = qState.mylistFilter;
      let targetVal = 'ml_status:all';
      if (mlf && mlf.type === 'status') targetVal = `ml_status:${mlf.value}`;
      else if (mlf && mlf.type === 'folder') targetVal = `ml_folder:${mlf.value}`;
      else if (mlf && mlf.type === 'date') targetVal = `ml_date:${mlf.value}`;
      if (Array.from(subSel.options).some(o => o.value === targetVal)) {
        subSel.value = targetVal;
      }
    } else {
      const catOpts = [
        `<option value="cat:all">${escHtml(ja ? `${lv} 全単語` : `${lv} All Words`)} (${all.length})</option>`
      ];
      cats.forEach(c => {
        const cnt = all.filter(w => w.cat_id === c.id).length;
        catOpts.push(`<option value="cat:${escHtml(c.id)}">${escHtml(c.short || c.name)} (${cnt})</option>`);
      });
      subSel.innerHTML = catOpts.join('');
      if (qState.scope === 'category') {
        const cid = qState.selectedCatId || b.getCurrentCatId();
        const cv = `cat:${cid}`;
        if (Array.from(subSel.options).some(o => o.value === cv)) {
          subSel.value = cv;
        }
      } else {
        subSel.value = 'cat:all';
      }
    }
  }

  function updateSetupUI() {
    const b = getBridge();
    const ja = isJaUi();
    populateJfqPickers();

    const catPool = getPoolForScope('category');
    const myPool = getPoolForScope('mylist');
    const allPool = getPoolForScope('all');
    const activePool = getPoolForScope(qState.scope);

    // Sync i18n labels
    const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    setTxt('jfqScopePrefixLabel', ja
      ? (qState.scope === 'category' ? '現在選択中のカテゴリ →' : '現在選択中の範囲 →')
      : (qState.scope === 'category' ? 'Selected Category →' : 'Selected Scope →'));
    setTxt('jfqSetupScopeBadge', getScopeLabel(qState.scope));
    setTxt('jfqScopeCountPill', ja ? `${activePool.length}語` : `${activePool.length}`);
    setTxt('jfqSetupTitle', ja ? 'テスト設定' : 'Test Setup');
    setTxt('jfqBtnBackToCardsLabel', ja ? 'カードに戻る' : 'Back to Cards');
    setTxt('jfqStep1Label', ja ? 'テストの種類' : 'Test Type');
    setTxt('jfqModeVocabTitle', ja ? '単語クイズ' : 'Vocabulary Quiz');
    setTxt('jfqModeVocabDesc', ja ? '4択で意味を確認' : '4-choice meaning check');
    setTxt('jfqModeFillTitle', ja ? '例文穴埋め' : 'Fill-in-the-blank');
    setTxt('jfqModeFillDesc', ja ? '文脈から言葉を選ぶ' : 'Choose the word in context');
    setTxt('jfqStep2Label', ja ? '出題範囲' : 'Scope');
    setTxt('jfqScopeCatTitle', ja ? 'このカテゴリ' : 'This Category');
    setTxt('jfqScopeMylistTitle', ja ? 'マイリスト' : 'My List');
    setTxt('jfqScopeAllTitle', ja ? '全単語' : 'All Words');
    setTxt('jfqStep3Label', ja ? '問題数' : 'Questions');
    setTxt('jfqHintsLabel', ja ? 'ヒント表示' : 'Show Hints');
    setTxt('jfqAutoPlayLabel', ja ? '答えの単語・例文を自動再生' : 'Auto-Play Answer Audio (Word & Example)');
    setTxt('jfqSetupFuriLabel', ja ? 'ふりがな' : 'Furigana');
    setTxt('jfqSessionFuriLabel', ja ? 'ふりがな' : 'Furigana');
    setTxt('jfqBtnSkip', ja ? 'スキップ →' : 'Skip →');
    setTxt('jfqBtnNextLabel', ja ? '次の問題へ' : 'Next');
    setTxt('jfqExampleBadge', ja ? '例文' : 'Example');
    setTxt('jfqBtnExTransLabel', ja ? '訳' : 'Trans');

    setTxt('jfqScopeCatCount', ja ? `${catPool.length}語` : `${catPool.length}`);
    setTxt('jfqScopeMylistCount', ja ? `${myPool.length}語` : `${myPool.length}`);
    setTxt('jfqScopeAllCount', ja ? `${allPool.length}語` : `${allPool.length}`);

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
      btn.textContent = ja ? `${val}問` : `${val} Qs`;
      btn.className = (val === qState.count)
        ? 'jfq-count-btn py-2 sm:py-2.5 px-1.5 rounded-xl border border-[#283655] bg-[#283655] text-white text-xs sm:text-sm font-semibold text-center transition cursor-pointer'
        : 'jfq-count-btn py-2 sm:py-2.5 px-1.5 rounded-xl border border-[#D9DFEA] bg-white text-[#1E1F26] hover:border-[#94A3B8] text-xs sm:text-sm font-semibold text-center transition cursor-pointer';
    });

    applyJfqToggleRow(
      qState.showHint,
      'jfqHintsIconBox',
      'jfqHintState',
      'jfqHintTrack',
      'jfqHintsDesc',
      ja ? '例文訳・意味・カテゴリなどのヒントを表示します' : 'Shows translation, meaning & category hints',
      ja ? 'ヒントを非表示にして実力チェックします' : 'Hidden — challenge yourself without hints'
    );

    applyJfqToggleRow(
      qState.autoPlayAudio,
      'jfqAutoPlayIconBox',
      'jfqAutoPlayBadge',
      'jfqAutoPlayTrack',
      'jfqAutoPlayDesc',
      ja ? '答えを見た瞬間に「単語 → 例文」を自動で再生します' : 'Plays answer word & example automatically when answer appears',
      ja ? '自動再生なし（音声ボタンを押したときだけ再生します）' : 'Manual only — plays only when you tap the speaker button'
    );

    const actual = Math.min(activePool.length, qState.count);
    setTxt('jfqBtnStartLabel', ja ? `スタート（${actual}問）` : `Start (${actual})`);

    syncFuriganaSwitches();
    if (b && b.setTestScope && (qState.scope === 'all' || qState.scope === 'category')) {
      b.setTestScope(qState.scope);
    }
  }

  function showSetupStep() {
    stopJfqAudio();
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
    stopJfqAudio();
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
    stopJfqAudio();
    const host = ensureHostMounted();
    const b = getBridge();
    if (!host || !b) return;

    if (typeof countOverride === 'number' && countOverride > 0) {
      qState.count = countOverride;
    }

    let source = (customDeck && customDeck.length > 0) ? customDeck.slice() : getPoolForScope(qState.scope);
    if (qState.quizType === 'fillblank') {
      const fillable = source.filter(w => w && w.ex_ja && maskTargetInExample(w.ex_ja, w.word, w.reading || '').includes('jfq-blank-slot'));
      if (fillable.length >= 2) {
        source = fillable;
      } else {
        const withEx = source.filter(w => w && w.ex_ja);
        if (withEx.length >= 2) source = withEx;
      }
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

    const ja = isJaUi();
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
            <p class="font-semibold text-[#1E1F26] text-sm">${ja ? 'テストを始めるには2語以上必要です' : 'At least 2 words are required to start a test.'}</p>
            <button type="button" id="jfqNotEnoughBack" class="px-4 py-2 rounded-xl bg-white hover:bg-[#EEF2F8] border border-[#C0CCE0] text-[#283655] font-semibold text-xs transition cursor-pointer">${ja ? '設定に戻る' : 'Back to Setup'}</button>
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
    stopJfqAudio();
    const b = getBridge();
    if (!b) return;
    if (qState.idx >= qState.pool.length) {
      renderFinished();
      return;
    }

    const item = qState.pool[qState.idx];
    qState.currentItem = item;
    qState.answered = false;
    const ja = isJaUi();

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
    const fillText = document.getElementById('jfqFillSentenceText');
    const fillTrans = document.getElementById('jfqFillSentenceTrans');
    const textEl = document.getElementById('jfqQuestionText');
    const hintEl = document.getElementById('jfqQuestionHint');

    const meaningStr = b.getDisplayMeaning(item);
    const curLang = (typeof b.getCurrentLang === 'function') ? b.getCurrentLang() : 'en';
    const secondaryEn = (curLang !== 'en' && curLang !== 'ja' && item && item.meaning) ? String(item.meaning).trim() : '';

    const maskedJfqHtml = (qState.quizType === 'fillblank' && item.ex_ja)
      ? maskTargetInExample(item.ex_ja, item.word, item.reading || '')
      : '';
    if (qState.quizType === 'fillblank' && maskedJfqHtml.includes('jfq-blank-slot')) {
      if (promptEl) promptEl.textContent = ja ? '空欄に入る言葉を選んでください' : 'Select the word/form that fits the blank';
      if (fillBox) {
        fillBox.classList.remove('hidden');
        if (fillText) fillText.innerHTML = maskedJfqHtml;
        if (fillTrans) {
          const exTr = b.getExampleTrans(item);
          if (qState.showHint && exTr) {
            fillTrans.textContent = exTr;
            fillTrans.classList.remove('hidden');
          } else {
            fillTrans.classList.add('hidden');
          }
        }
      }
      if (textEl) {
        textEl.textContent = '';
        textEl.className = 'hidden';
      }
      if (hintEl) {
        if (qState.showHint && meaningStr) {
          const hintLabel = secondaryEn && secondaryEn.toLowerCase() !== meaningStr.toLowerCase()
            ? `${meaningStr} (${secondaryEn})`
            : meaningStr;
          hintEl.textContent = ja ? `ヒント：${hintLabel}` : `Hint: ${hintLabel}`;
        } else {
          hintEl.textContent = '';
        }
      }
    } else {
      if (promptEl) promptEl.textContent = ja ? '一致する日本語を選んでください' : 'Select the matching Japanese word';
      if (fillBox) fillBox.classList.add('hidden');
      if (textEl) {
        renderAdaptiveJfqQuestionText(textEl, meaningStr || item.word, secondaryEn);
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
          stopJfqAudio();
          b.speak(ch.word);
        });
      }

      card.addEventListener('click', () => {
        if (!qState.answered) {
          qState.answered = true;
          handleAnswer(ch, card, grid);
        } else {
          stopJfqAudio();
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
    const ja = isJaUi();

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
        msg.textContent = ja ? '正解です' : 'Correct';
      }
    } else {
      qState.wrongItems.push(target);
      if (row) row.className = 'rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 border-[1.5px] flex items-center justify-between gap-2.5 bg-[#FDF5F7] border-[#EFC2CB]';
      if (icon) {
        icon.className = 'w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shrink-0 bg-[#D98899] text-white';
        icon.innerHTML = svgIcon('x', 'w-3.5 h-3.5');
      }
      if (msg) {
        msg.className = 'text-xs sm:text-sm font-semibold truncate text-[#9E495C]';
        msg.innerHTML = `${ja ? '正解：' : 'Answer: '}${targetRuby}`;
      }
    }

    // Example Bar ([例文] Sentence... [🔊] [訳 ∨])
    const exCard = document.getElementById('jfqExampleCard');
    const exJa = document.getElementById('jfqExampleJa');
    const exTransBox = document.getElementById('jfqExampleTransBox');
    const exBtn = document.getElementById('jfqBtnExTrans');
    const exChev = document.getElementById('jfqExChev');

    if (exCard && exJa && target.ex_ja) {
      exJa.innerHTML = highlightTargetInExample(target.ex_ja, target.word, target.reading || '');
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

    // Auto-Play Answer Audio ON/OFF (ON: Word -> Example sequence / OFF: manual button only)
    if (qState.autoPlayAudio) {
      speakJfqAnswerSequence(target.word, target.ex_ja || '', b);
    }
  }

  function renderFinished() {
    stopJfqAudio();
    qState.step = 'finished';
    const ja = isJaUi();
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
          <h4 class="text-lg font-bold text-[#1E1F26]">${ja ? 'お疲れさまでした' : 'Well Done!'}</h4>
          <p class="text-sm text-[#4D648D] mt-1 tabular-nums">${ja ? `正答数：${qState.score} / ${total} 問` : `Score: ${qState.score} / ${total}`}</p>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          ${qState.wrongItems.length > 0 ? `
            <button type="button" id="jfqBtnRetryWrong" class="px-5 py-2.5 rounded-xl bg-[#FDF5F7] hover:bg-[#FAF1F3] border border-[#E8AEB9] text-[#8F4355] font-semibold text-sm transition cursor-pointer">
              ${ja ? `間違えた問題だけ復習（${qState.wrongItems.length}問）` : `Review Missed (${qState.wrongItems.length})`}
            </button>
          ` : ''}
          <button type="button" id="jfqBtnFinishSetup" class="px-5 py-2.5 rounded-xl bg-white hover:bg-[#EEF2F8] border border-[#C0CCE0] hover:border-[#283655] text-[#283655] font-semibold text-sm transition cursor-pointer">
            ${ja ? '設定に戻る' : 'Back to Setup'}
          </button>
          <button type="button" id="jfqBtnFinishRetry" class="px-6 py-2.5 rounded-xl bg-[#283655] hover:bg-[#1E1F26] text-white font-semibold text-sm transition cursor-pointer">
            ${ja ? 'もう一度挑戦' : 'Try Again'}
          </button>
          <button type="button" id="jfqBtnFinishCards" class="px-4 py-2.5 rounded-xl text-[#4D648D] hover:text-[#283655] font-semibold text-xs transition cursor-pointer">
            ${ja ? 'カードに戻る' : 'Back to Cards'}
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
    on('jfqScopeCat', () => {
      const b = getBridge();
      qState.scope = 'category';
      qState.selectedCatId = qState.selectedCatId || (b && b.getCurrentCatId ? b.getCurrentCatId() : null);
      qState.mylistFilter = null;
      updateSetupUI();
    });
    on('jfqScopeMylist', () => {
      qState.scope = 'mylist';
      if (!qState.mylistFilter) qState.mylistFilter = { type: 'status', value: 'all', label: isJaUi() ? 'マイリストすべて' : 'All My List' };
      updateSetupUI();
    });
    on('jfqScopeAll', () => {
      qState.scope = 'all';
      qState.selectedCatId = null;
      qState.mylistFilter = null;
      updateSetupUI();
    });

    const grpSel = document.getElementById('jfqPickerGroupSelect');
    const subSel = document.getElementById('jfqPickerSubSelect');
    if (grpSel) {
      grpSel.addEventListener('change', () => {
        if (grpSel.value === 'mylist_group') {
          qState.scope = 'mylist';
          qState.mylistFilter = { type: 'status', value: 'all', label: isJaUi() ? 'マイリストすべて' : 'All My List' };
        } else {
          qState.scope = 'all';
          qState.selectedCatId = null;
          qState.mylistFilter = null;
        }
        updateSetupUI();
      });
    }
    if (subSel) {
      subSel.addEventListener('change', () => {
        const val = subSel.value || '';
        const selectedText = (subSel.options[subSel.selectedIndex]?.textContent || '').replace(/\s*\(\d+\)\s*$/, '').trim();
        if (val === 'cat:all') {
          qState.scope = 'all';
          qState.selectedCatId = null;
          qState.mylistFilter = null;
        } else if (val.startsWith('cat:')) {
          qState.scope = 'category';
          qState.selectedCatId = val.slice(4);
          qState.mylistFilter = null;
        } else if (val.startsWith('ml_status:')) {
          qState.scope = 'mylist';
          qState.mylistFilter = { type: 'status', value: val.slice(10), label: selectedText };
        } else if (val.startsWith('ml_folder:')) {
          qState.scope = 'mylist';
          qState.mylistFilter = { type: 'folder', value: val.slice(10), label: selectedText };
        } else if (val.startsWith('ml_date:')) {
          qState.scope = 'mylist';
          qState.mylistFilter = { type: 'date', value: val.slice(8), label: selectedText };
        }
        updateSetupUI();
      });
    }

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

    on('jfqBtnAutoPlayToggle', () => {
      qState.autoPlayAudio = !qState.autoPlayAudio;
      try { localStorage.setItem('jlpt_focus_quiz_autoplay', qState.autoPlayAudio ? '1' : '0'); } catch (e) {}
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
        stopJfqAudio();
        const plain = stripRubyToPlainJa(qState.currentItem.ex_ja);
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
        if (curScope === 'category' || curScope === 'all') {
          qState.scope = curScope;
          qState.selectedCatId = (curScope === 'category' && b.getCurrentCatId) ? b.getCurrentCatId() : null;
        }
      }
      showSetupStep();
    };

    // Upgrade startRandomTest(count, customDeck) to launch our 2-Step Focus 4-Choice Quiz directly!
    window.startRandomTest = function (count, customDeck) {
      const b = getBridge();
      if (b && b.getTestScope) {
        const curScope = b.getTestScope();
        if (curScope === 'category' || curScope === 'all') {
          qState.scope = curScope;
          qState.selectedCatId = (curScope === 'category' && b.getCurrentCatId) ? b.getCurrentCatId() : null;
        }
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
