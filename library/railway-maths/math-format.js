/* Gradovia Academy — shared math formatter (12 Dec 2026 screenshot audit).
   One formatter for every book + the app reader: real mathematical fractions
   render stacked (numerator over a bar over denominator), raw notation
   (3*x², x^2, √(…)) renders clean, and things that only look like fractions
   — question/page counters, dates, URLs/paths, word-slashes, units, stated
   ratios — are left exactly as written. Display only: answer keys, option
   order and every number stay untouched (text nodes only, never attributes).

   UMD: in the browser it auto-applies to the book page (#pg) or to the
   scopes named in the script tag's data-mf-scope, and re-applies on every
   page render via MutationObserver. In node it exports the pure string
   function for tests/math-format.test.js. Idempotent: transformed nodes are
   marked data-mf and never re-processed. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathFormat = factory();
})(typeof window !== 'undefined' ? window : (typeof self !== 'undefined' && self ? self : this), function () {
  'use strict';

  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
    '+': '⁺', '-': '⁻', '−': '⁻', 'a': 'ᵃ', 'b': 'ᵇ', 'c': 'ᶜ', 'd': 'ᵈ', 'e': 'ᵉ', 'f': 'ᶠ', 'g': 'ᵍ', 'h': 'ʰ',
    'i': 'ⁱ', 'j': 'ʲ', 'k': 'ᵏ', 'l': 'ˡ', 'm': 'ᵐ', 'n': 'ⁿ', 'o': 'ᵒ', 'p': 'ᵖ', 'r': 'ʳ', 's': 'ˢ', 't': 'ᵗ',
    'u': 'ᵘ', 'v': 'ᵛ', 'w': 'ʷ', 'x': 'ˣ', 'y': 'ʸ', 'z': 'ᶻ' };
  var SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
    '+': '₊', '-': '₋', 'a': 'ₐ', 'e': 'ₑ', 'h': 'ₕ', 'i': 'ᵢ', 'j': 'ⱼ', 'k': 'ₖ', 'l': 'ₗ', 'm': 'ₘ', 'n': 'ₙ',
    'o': 'ₒ', 'p': 'ₚ', 'r': 'ᵣ', 's': 'ₛ', 't': 'ₜ', 'u': 'ᵤ', 'v': 'ᵥ', 'x': 'ₓ' };
  var UNITS = { km: 1, m: 1, cm: 1, mm: 1, h: 1, hr: 1, hrs: 1, s: 1, sec: 1, min: 1, kg: 1, g: 1, mg: 1,
    l: 1, ml: 1, litre: 1, liter: 1, newton: 1, joule: 1, watt: 1, volt: 1, ampere: 1, ohm: 1, hz: 1, pa: 1 };
  var ATOM = /[0-9A-Za-zπθφωαβγλμΔΩ°%!²³⁴⁵⁶⁷⁸⁹⁰¹ₙₐₑₕᵢⱼₖₗₘₒₚᵣₛₜᵤᵥₓ₀₁₂₃₄₅₆₇₈₉√.]/;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toSup(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) { if (!SUP[s[i]]) return null; out += SUP[s[i]]; }
    return out;
  }
  function toSub(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) { if (!SUB[s[i]]) return null; out += SUB[s[i]]; }
    return out;
  }

  /* Notation cleanup on a plain (non-fraction) chunk. Returns escaped HTML. */
  function notation(raw) {
    var s = String(raw);
    // √(…) / √[…] with an overline over the radicand; inner fractions stack too.
    var sqrtAt = s.search(/√\s*[([]/);
    if (sqrtAt > -1) {
      var open = sqrtAt + 1;
      while (s[open] === ' ') open++;
      var closeCh = s[open] === '(' ? ')' : ']';
      var depth = 0, end = -1;
      for (var i = open; i < s.length; i++) {
        if (s[i] === s[open]) depth++;
        else if (s[i] === closeCh && --depth === 0) { end = i; break; }
      }
      if (end > -1) {
        return notation(s.slice(0, sqrtAt)) +
          '<span class="mf-sqrt" data-mf="1">√<span class="mf-radicand">' +
          formatMathText(s.slice(open + 1, end)) + '</span></span>' +
          notation(s.slice(end + 1));
      }
    }
    s = s.replace(/√\s*([0-9A-Za-zπθ]+)/g, function (_, t) { return '\u0001' + t + '\u0002'; });
    // x^(1/2) style stays readable as a superscript only when fully mappable.
    s = s.replace(/\^\(([^()]*)\)/g, function (whole, inner) {
      var sup = /^[+\-−0-9a-z]+$/.test(inner) ? toSup(inner) : null;
      return sup || whole;
    });
    s = s.replace(/\^(-?\d+|[a-zA-Z])/g, function (whole, inner) { return toSup(inner) || whole; });
    s = s.replace(/([A-Za-z])_(\d+|[a-zA-Z])/g, function (whole, base, inner) {
      var sub = toSub(inner); return sub ? base + sub : whole;
    });
    // Multiplication star: 3*4 keeps ×, 3*x / a*b / 2*(x+1) drop the star,
    // x*3 keeps ×. Footnote/bullet stars (space or end after) never match.
    s = s.replace(/(\d)\s*\*\s*(\d)/g, '$1×$2');
    s = s.replace(/([\dA-Za-z)\]])\s*\*\s*(?=[A-Za-zπθ([])/g, '$1');
    s = s.replace(/([A-Za-z)\]])\s*\*\s*(?=\d)/g, '$1×');
    s = s.replace(/([0-9A-Za-z)\]])\s*<=\s*(?=[0-9A-Za-z([])/g, '$1≤')
         .replace(/([0-9A-Za-z)\]])\s*>=\s*(?=[0-9A-Za-z([])/g, '$1≥')
         .replace(/([0-9A-Za-z)\]])\s*!=\s*(?=[0-9A-Za-z([])/g, '$1≠');
    // Math hyphen-minus → − (3x²+3x-36=0, x² - 3x). Long words (Type - 1),
    // Hindi hyphens and year sessions (2026-27) are left alone.
    s = s.replace(/([\dA-Za-z)\]²³⁴⁵⁶⁷⁸⁹⁰°%])(\s*)-(\s*)(?=[\dA-Za-zπθ([])/g,
      function (whole, left, sp1, sp2, offset, full) {
        var before = full.slice(0, offset + 1);
        var word = before.match(/[A-Za-z]+$/);
        if (word && word[0].length >= 2 && !/\d/.test(before.slice(-word[0].length - 1))) return whole;
        var leftNum = before.match(/(\d+)$/);
        var rightNum = full.slice(offset + whole.length).match(/^\d+/);
        if (leftNum && /^(19|20)\d\d$/.test(leftNum[1]) && rightNum && rightNum[0].length <= 2) return whole;
        return left + (sp1 || sp2 ? ' − ' : '−');
      });
    return esc(s).replace(/\u0001([^\u0002]*)\u0002/g,
      '<span class="mf-sqrt" data-mf="1">√<span class="mf-radicand">$1</span></span>');
  }

  function stripOuterParens(s) {
    s = s.trim();
    while (s.length > 2 && ((s[0] === '(' && s[s.length - 1] === ')') || (s[0] === '[' && s[s.length - 1] === ']'))) {
      var depth = 0, wraps = true;
      for (var i = 0; i < s.length; i++) {
        if (s[i] === s[0]) depth++;
        else if (s[i] === s[s.length - 1]) { depth--; if (depth === 0 && i < s.length - 1) { wraps = false; break; } }
      }
      if (!wraps || depth !== 0) break;
      s = s.slice(1, -1).trim();
    }
    return s;
  }

  /* Find real mathematical fractions in a text string. Returns
     [{start, end, num, den}] with num/den display-ready (outer parens off). */
  function findFractions(text) {
    var out = [];
    for (var idx = 0; idx < text.length; idx++) {
      if (text[idx] !== '/') continue;
      if (text[idx - 1] === '/' || text[idx + 1] === '/') continue; // URL //
      var spaced = /\s/.test(text[idx - 1] || '') || /\s/.test(text[idx + 1] || '');

      // Numerator: expand left over the whole term (πr²h, 20(2+59), n(a+l)).
      var j = idx - 1;
      while (j >= 0 && /\s/.test(text[j])) j--;
      var depth = 0, start = j + 1;
      while (j >= 0) {
        var c = text[j];
        if (c === ')' || c === ']') { depth++; j--; continue; }
        if (c === '(' || c === '[') { if (depth === 0) break; depth--; j--; continue; }
        if (depth > 0) {
          if (/[0-9A-Za-zπθφωαβγλμΔΩ°%²³⁴⁵⁶⁷⁸⁹⁰¹₀₁₂₃₄₅₆₇₈₉ₙₐ.+\-−×*÷,/ ]/.test(c)) { j--; continue; }
          break;
        }
        if (ATOM.test(c)) { j--; continue; }
        break;
      }
      if (depth !== 0) continue;
      start = j + 1;
      var numRaw = text.slice(start, idx).trim();
      // A leading √ belongs to the numerator only with its radicand.
      if (numRaw[0] === '√' && !/[([]/.test(numRaw)) { /* √2/2 keeps √2 */ }

      // Denominator: parenthesised group, √ group, or one math term.
      var k = idx + 1;
      while (k < text.length && /\s/.test(text[k])) k++;
      var end = k;
      if (text[k] === '(' || text[k] === '[' || (text[k] === '√' && /[([]/.test(text[k + 1] || ''))) {
        var openAt = text[k] === '√' ? k + 1 : k;
        var d = 0; end = -1;
        for (var q = openAt; q < text.length; q++) {
          if (text[q] === text[openAt]) d++;
          else if (text[q] === (text[openAt] === '(' ? ')' : ']') && --d === 0) { end = q + 1; break; }
        }
        if (end === -1) continue;
      } else {
        while (end < text.length && ATOM.test(text[end])) end++;
      }
      var denRaw = text.slice(k, end).trim();
      if (denRaw.endsWith('.') && !/\d\.\d$/.test(denRaw)) { denRaw = denRaw.slice(0, -1); end--; }
      if (!numRaw || !denRaw) continue;
      if (!/[0-9A-Za-zπθφωαβγλμΔΩ]/.test(numRaw) || !/[0-9A-Za-zπθφωαβγλμΔΩ]/.test(denRaw)) continue;
      if (/[+\-−×÷*]$/.test(numRaw) || /^[+\-−×÷*]/.test(denRaw)) continue;

      var before = text.slice(Math.max(0, start - 32), start);
      var after = text.slice(end, end + 8);
      // Date / path chains: 12/12/2026, a/b/c — never a fraction.
      if (text[start - 1] === '/' || /^\s*\/\s*\d/.test(after)) continue;
      // MM/YYYY and year sessions 2026/27.
      if (/^(19|20)\d\d$/.test(denRaw)) continue;
      if (/^(19|20)\d\d$/.test(numRaw) && /^\d{1,2}$/.test(denRaw)) continue;
      // Question / page / chapter / class counters.
      if (/(प्रश्न|पृष्ठ|अध्याय|कक्षा|question|page|chapter|class|q\.?)\s*$/i.test(before)) continue;
      // Counters followed by their unit: 0/20 सवाल, 12/30 प्रश्न, 5/10 questions, 3/7 दिन.
      if (/^\d+$/.test(numRaw) && /^\d+$/.test(denRaw) &&
          /^\s*(सवाल|प्रश्न|अध्याय|पन्ने|पृष्ठ|दिन|questions?|chapters?|pages?|days?|done|पूरा)/i.test(text.slice(end, end + 14))) continue;
      // Stated ratio stays as written.
      if (/(अनुपात|ratio)[^0-9A-Za-zπθ]{0,12}$/i.test(before)) continue;
      // Units: km/h, m/s, cm/s …
      var numUnit = numRaw.toLowerCase().replace(/[²³]/g, ''), denUnit = denRaw.toLowerCase().replace(/[²³]/g, '');
      if (UNITS[numUnit] && UNITS[denUnit]) continue;
      // Word-slash: हल / व्याख्या (Devanagari never reaches here), Solution/Explanation, CSA/TSA.
      var numWord = /^[A-Za-z]+$/.test(numRaw), denWord = /^[A-Za-z]+$/.test(denRaw);
      if (numWord && denWord && numRaw.length >= 2 && denRaw.length >= 2) continue;
      if (numWord && numRaw.length >= 3 && /^\d+$/.test(denRaw)) continue; // Chapter/5 style
      if (spaced && ((numWord && numRaw.length >= 2) || (denWord && denRaw.length >= 2))) continue;
      // URL / file path pieces: example.com/path, book.html, v1.0/…
      if (/^[A-Za-z0-9-]+\.[A-Za-z]{2,}$/.test(numRaw)) continue;
      if (/^[A-Za-z0-9-]+\.[A-Za-z]{2,}$/.test(denRaw)) continue;
      if (/^\.[A-Za-z]{2,}\b/.test(after)) continue;
      if (/:\s*$/.test(before) && numWord) continue;
      // Ordinals: 3/4th is not a fraction.
      if (/^\d+(st|nd|rd|th)$/i.test(denRaw)) continue;
      // Big counters standing alone: 492/495, 837/1070, 129/920.
      if (/^\d+$/.test(numRaw) && /^\d+$/.test(denRaw)) {
        var n = +numRaw, dn = +denRaw;
        var mathAround = /[=×÷+\-−([]\s*$/.test(before) || /^\s*[=×÷+\-−)\]]/.test(after);
        if (n > 99 && dn > 99 && n < dn && dn % 5 === 0 && !mathAround) continue;
      }

      var frac = { start: start, end: end, num: stripOuterParens(numRaw), den: stripOuterParens(denRaw) };
      var prev = out[out.length - 1];
      if (prev && frac.start < prev.end) {
        // (1/2)/3: the outer fraction wins; 1/(2/3): inner is inside prev.
        if (frac.start <= prev.start && frac.end > prev.end) out[out.length - 1] = frac;
        continue;
      }
      out.push(frac);
    }
    return out;
  }

  /* Pure: text -> HTML string with stacked fractions + clean notation. */
  function formatMathText(text) {
    text = String(text == null ? '' : text);
    var fracs = findFractions(text);
    if (!fracs.length) return notation(text);
    var html = '', pos = 0;
    fracs.forEach(function (f) {
      html += notation(text.slice(pos, f.start));
      html += '<span class="mf-frac" data-mf="1" role="math" aria-label="' + esc(f.num + '/' + f.den) + '">' +
        '<span class="mf-num">' + formatMathText(f.num) + '</span>' +
        '<span class="mf-den">' + formatMathText(f.den) + '</span></span>';
      pos = f.end;
    });
    html += notation(text.slice(pos));
    return html;
  }

  /* ---------------- Browser side: CSS + DOM transformer ---------------- */
  var CSS = [
    '.mf-frac{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;margin:0 .14em;line-height:1.18;font-size:.94em;white-space:nowrap}',
    '.mf-num{border-bottom:.09em solid currentColor;padding:0 .18em .03em}',
    '.mf-den{padding:.03em .18em 0}',
    '.mf-sqrt{white-space:nowrap}.mf-radicand{border-top:.09em solid currentColor;padding:0 .1em}',
    /* Option layout: label + text one line, vertical centre, height follows
       content (no empty box), tap target at least 48px. */
    '.yopt{display:flex!important;align-items:center;gap:10px;min-height:48px!important;height:auto!important;text-align:left}',
    '.yopts{align-items:start}',
    '.yoptl{flex:0 0 auto;margin-right:0!important;display:inline-flex;align-items:center;justify-content:center}',
    '.mf-opttext{flex:1 1 auto;min-width:0;overflow-wrap:break-word;line-height:1.45}',
    'body.both .yopt .mf-opttext .e{display:block}',
    'body.both .yopt .mf-opttext .e::before{content:none!important}',
    '.ysolopts>div{display:flex;align-items:center;gap:8px;min-height:44px;height:auto}',
    '.quiz-opt{min-height:48px;height:auto}',
    /* Formula tables: Hindi words never split, each ;-separated formula on
       its own line, last row reachable above the nav. */
    'table{max-width:100%}',
    'td,th{word-break:normal;overflow-wrap:break-word;hyphens:none}',
    'table:has(.formula) td:first-child,table:has(.formula) th:first-child{min-width:5.4em}',
    '.formula{line-height:1.95}',
    '.mf-fline{display:block}',
    /* Reader scroll safety: answer box / buttons never hide under the nav. */
    /* #nav sits in normal flow below #pg in every book (never fixed), so #pg
       needs only a small bottom padding. The old big bottom reserve was empty space
       that squeezed the question card and forced an inner scroll (AMAN 12 Dec). */
    '#pg{padding-bottom:calc(14px + env(safe-area-inset-bottom))!important;scroll-padding-bottom:16px}',
    '.yansbox,.yqnav,.yact,.ysol{scroll-margin-bottom:16px}',
    /* Question page: the card is exactly as tall as its content (no blank box,
       no scroll trapped inside the card). If a long question does not fit, the
       whole page scrolls once. The brand divider is left out on question pages. */
    '#pg:has(.yqblk){overflow-y:auto!important;justify-content:flex-start}',
    '#pg:has(.yqblk) .yqblk{flex:0 0 auto!important;overflow:visible!important;min-height:auto!important}',
    '#pg:has(.yqblk) .yq{max-height:none!important;overflow:visible!important}',
    '#pg:has(.yqblk) .nfhint{max-height:none!important;overflow:visible!important}',
    '#pg:has(.yqblk) .pid{display:none!important}',
    /* Inline answer (whole Maths books) and the chapter line grow with their
       text instead of being squeezed into a one-line scroll box; the result
       ("✓ सही" / "✗ गलत") is never cut to "✗ ग…". */
    '#pg:has(.yqblk) .yans{flex:none!important;max-height:none!important;min-height:auto!important;overflow:visible!important}',
    '#pg:has(.yqblk) .ytypebar{max-height:none!important;overflow:visible!important}',
    '#pg:has(.yqblk) .yfeed{white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important;flex:none!important;max-width:none!important}',
    /* One meaning per element: the chapter name is already in the top line and
       in the question header, so the repeated chapter banner is left out on
       question pages; a filter row whose only choice is "सभी" filters nothing,
       so it is not shown (rows with real choices or the student's exam stay). */
    '#pg:has(.yqblk) .ytypebar{display:none!important}',
    '#yfilter:not(:has(.yflt[data-f]:not([data-f="ALL"]))){display:none!important}',
    /* Detail (solution) page: complete scrollable page, never clipped by the
       one-screen question fit (#pg:has(.yqblk) is overflow:hidden, which also
       matched the recap block on solution pages and cut the solution off).
       Question pages have no .ysol, so their one-screen fit is unchanged. */
    '#pg:has(.ysol){overflow-y:auto!important;display:block!important;padding:14px 14px calc(18px + env(safe-area-inset-bottom))!important}',
    '#pg:has(.ysol) .yrecap{margin-bottom:14px}',
    '#pg:has(.ysol) .ysol{padding-bottom:8px}',
    /* Structured detail solution lines (practice renderer + any book):
       one equation/step per line, boxed result, option-check table. */
    '.sline{display:block;margin:6px 0;line-height:1.65}',
    '.sstep{display:block;margin:14px 0 4px;font-weight:700;color:var(--h,#1d4ed8)}',
    '.seq{display:block;margin:4px 0 4px 14px;font-weight:600;line-height:1.8;overflow-wrap:break-word}',
    '.shead{display:block;margin:12px 0 4px;font-weight:700}',
    '.sremember{display:block;margin:12px 0;padding:10px 12px;border-left:4px solid #f59e0b;background:var(--soft,#f8fafc);border-radius:0 10px 10px 0;line-height:1.6}',
    '.sfinal{display:block;margin:12px 0;padding:11px 14px;border:2px solid #16a34a;background:var(--okb,#dcfce7);color:var(--ok,#166534);border-radius:12px;font-weight:700}',
    '.sbox{display:inline-block;border:1.5px solid currentColor;border-radius:6px;padding:0 8px;margin:0 2px;font-weight:700}',
    'table.scheck{border-collapse:collapse;width:100%;margin:10px 0;font-size:.95em}',
    'table.scheck td,table.scheck th{border:1px solid var(--line,#cbd5e1);padding:6px 8px;text-align:left;vertical-align:top}',
    'table.scheck th{background:var(--soft,#f8fafc)}',
    'table.scheck tr.ok td{color:var(--ok,#166534);font-weight:700}'
  ].join('\n');

  var SKIP = 'script,style,textarea,input,select,option,svg,math,code,pre,a,[data-mf],[data-mf-skip],' +
    '.yqcount,.ysrc,.pid,.tag,.ycycle,.ytypebar,.yoptl,#top,#nav,.bottom-nav-wrap,header,nav';

  function applyTo(rootEl) {
    if (!rootEl || typeof document === 'undefined') return;
    // Wrap option text so the a/b/c/d label stays centred on the same line
    // even when Hindi+English both show (label above / equation below bug).
    rootEl.querySelectorAll('.yopt:not([data-mf-opt])').forEach(function (opt) {
      opt.setAttribute('data-mf-opt', '1');
      var label = opt.querySelector(':scope > .yoptl');
      var wrap = document.createElement('span');
      wrap.className = 'mf-opttext';
      Array.prototype.slice.call(opt.childNodes).forEach(function (node) {
        if (node !== label) wrap.appendChild(node);
      });
      opt.appendChild(wrap);
    });
    // Semicolon-stuffed formula cells / equation boxes / solution steps:
    // one equation per line, never a semicolon chain stuffed in one line.
    rootEl.querySelectorAll('.formula:not([data-mf-split]),.eq:not([data-mf-split]),' +
      '.ysol .gcontent li:not([data-mf-split])').forEach(function (el) {
      el.setAttribute('data-mf-split', '1');
      if (el.childNodes.length !== 1 || el.firstChild.nodeType !== 3) return;
      var text = el.firstChild.nodeValue;
      if (text.indexOf(';') === -1 || !/[=0-9]/.test(text)) return;
      var parts = text.split(';').map(function (p) { return p.trim(); }).filter(Boolean);
      if (parts.length < 2) return;
      // In a solution step, split only an equation chain (every part carries
      // '=' or a digit); a prose semicolon stays in its sentence.
      if (el.tagName === 'LI' && !parts.every(function (p) { return /[=0-9]/.test(p); })) return;
      el.textContent = '';
      parts.forEach(function (p) {
        var line = document.createElement('span');
        line.className = 'mf-fline';
        line.textContent = p;
        el.appendChild(line);
      });
    });
    // Text nodes only — attributes (data-ans, href, …) are never touched.
    var walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var text = node.nodeValue;
      if (!text || !/[\/*^√_]/.test(text) && !/\s-\s|<=|>=|!=/.test(text)) return;
      var parent = node.parentElement;
      if (!parent || parent.closest(SKIP)) return;
      var html = formatMathText(text);
      if (html === esc(text)) return;
      var tpl = document.createElement('template');
      tpl.innerHTML = html;
      node.replaceWith(tpl.content);
    });
  }

  function init() {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('mf-style')) {
      var style = document.createElement('style');
      style.id = 'mf-style';
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    var script = document.currentScript ||
      document.querySelector('script[src*="math-format.js"]');
    var scopeSel = script && script.getAttribute('data-mf-scope');
    function scopes() {
      if (scopeSel) return Array.prototype.slice.call(document.querySelectorAll(scopeSel));
      var pg = document.getElementById('pg');
      return pg ? [pg] : [document.body];
    }
    var applying = false, timer = null;
    /* One number, one meaning: on a question page the bottom bar shows the same
       "प्रश्न X / N" as the question header (whole Maths books showed the page
       number there, e.g. "10 / 1106", next to "प्रश्न 1 / 1068"). */
    function syncPageLabel() {
      if (scopeSel) return;
      var count = document.querySelector('#pg .yqcount'), ind = document.getElementById('pind');
      if (!count || !ind) return;
      var label = (count.innerText || count.textContent || '').split('•')[0].replace(/\s+/g, ' ').trim();
      if (/\d+\s*\/\s*\d+/.test(label) && ind.textContent !== label) ind.textContent = label;
      /* The top line said "प्रश्न 5 — <chapter>" (number inside the chapter) while
         the header and the bar said "प्रश्न 60 / 202": two meanings of one word.
         The top line now names the chapter ("अध्याय 9 — <chapter>"), and the
         chapter name is not printed a third time in the question header. */
      var crumb = document.getElementById('crumb');
      var m = crumb && (crumb.textContent || '').match(/^\s*(?:प्रश्न|Question|Q\.?)\s*\d+\s*[—–-]\s*(.+)$/);
      if (m) {
        var parts = (count.innerText || count.textContent || '').split('•');
        var chap = (parts[1] || '').replace(/\s*Q\s*\d+\s*$/i, '').trim();
        crumb.textContent = (chap ? chap + ' — ' : '') + m[1].trim();
        var cyc = document.querySelector('#pg .yqhead .ycycle');
        if (cyc && (cyc.innerText || '').replace(/\s+/g, ' ').trim() === m[1].replace(/\s+/g, ' ').trim()) {
          cyc.style.display = 'none';
          cyc.parentElement.style.justifyContent = 'flex-end';
        }
      }
    }
    function applyAll() {
      if (applying) return;
      applying = true;
      try { scopes().forEach(applyTo); syncPageLabel(); } finally { applying = false; }
    }
    applyAll();
    // every question book also gets the shared answer record + Reset (book-record.js, next to this file)
    if (!scopeSel && document.getElementById('pg') && !window.__gaRecord && script && script.src) {
      var rec = document.createElement('script');
      rec.src = script.src.replace(/math-format\.js(\?.*)?$/, 'book-record.js');
      document.head.appendChild(rec);
    }
    if (typeof MutationObserver !== 'undefined' && document.body) {
      var observer = new MutationObserver(function () {
        if (applying) return;
        clearTimeout(timer);
        timer = setTimeout(applyAll, 40);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  return { formatMathText: formatMathText, findFractions: findFractions, applyTo: applyTo, _css: CSS };
});
