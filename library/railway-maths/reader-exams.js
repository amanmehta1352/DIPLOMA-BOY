/* Levels used to group PYQs in the reader. Recruitment qualifications are handled in exam-shelves.js. */
const RailwayExamFilter = (() => {
  const profiles = {
    matric: ['rrb-group-d', 'rpf-constable'],
    intermediate: ['rrb-ntpc-undergraduate', 'rrb-alp'],
    higher: ['rrb-ntpc-graduate', 'rrb-je', 'rrb-sse', 'rrb-section-controller', 'rpf-si'],
  };
  const level = target => Object.keys(profiles).find(key => profiles[key].includes(target));
  /* the in-book filter chip that belongs to one exam (EXAM_LIST keys of the science books) */
  const chipKeys = { 'rrb-group-d': 'GROUPD', 'rrb-ntpc': 'NTPC', 'rrb-ntpc-graduate': 'NTPC', 'rrb-ntpc-undergraduate': 'NTPC',
    'rrb-je': 'JE', 'rrb-sse': 'SSE', 'rrb-alp': 'ALP', 'rrb-technician': 'ALP', 'rpf-constable': 'RPF', 'rpf-si': 'RPF' };
  const chipKey = target => chipKeys[target];
  const sourcePatterns = {
    matric: /\b(?:group[\s\-–—]*d|rpf\s+constable)\b/i,
    intermediate: /\b(?:ntpc[\s\-–—]+(?:undergraduate|ug)|alp)\b/i,
    higher: /\b(?:ntpc[\s\-–—]+(?:graduate|pg)|j\.?e|s\.?s\.?e|section controller|rpf\s+si)\b/i,
  };
  function sourceLevel(html) {
    const sources = [...html.matchAll(/class="ysrc">([\s\S]*?)<\/p>/g)]
      .flatMap(match => match[1].replace(/<[^>]+>/g, '').replace(/^Multiple tags printed:\s*/i, '').split(/;(?=\s*(?:R\.?R\.?B|RPF|ALP))/i));
    if (!sources.length) return;
    const levels = sources.map(source => {
      const matching = Object.keys(sourcePatterns).filter(key => sourcePatterns[key].test(source));
      return matching.length === 1 ? matching[0] : undefined;
    });
    if (levels.every(key => key === levels[0])) return levels[0];
  }
  function questionLevels(pages, questionPages) {
    return Object.fromEntries(Object.entries(questionPages).map(([number, page]) => [number, sourceLevel(pages[page].html)]));
  }
  function selection(file, exam, filter) {
    const query = new URLSearchParams();
    if (level(exam)) query.set('exam', exam);
    if (filter) query.set('filter', filter);
    return encodeURIComponent(file) + (query.size ? '?' + query : '');
  }
  function labelJumpOptions(container, chapters) {
    container.querySelectorAll('#jumpch option').forEach(option => {
      const chapter = chapters.find(ch => ch.code === option.value);
      if (chapter) option.textContent = `${chapter.code} — ${chapter.title} (${chapter.n})`;
    });
  }
  function cleanChapterNavigation(pages, contents, chapters) {
    const template = document.createElement('template');
    const jumpPage = pages.find(page => page.html.includes('id="jumpch"'));
    if (jumpPage) {
      template.innerHTML = jumpPage.html;
      labelJumpOptions(template.content, chapters);
      jumpPage.html = template.innerHTML;
    }
    template.innerHTML = pages[contents].html;
    template.content.querySelectorAll('.kbd-note').forEach(note => {
      if (note.textContent.includes('शोध चल रहा है')) note.remove();
    });
    pages[contents].html = template.innerHTML;
  }
  function science({ pages, questionPages, questionsAt, solutionsAt, meta, lists, labels, chapters, state, strip, contents, draw }) {
    cleanChapterNavigation(pages, contents, chapters);
    const params = new URLSearchParams(location.search);
    const profile = level(params.get('exam'));
    const explicit = params.get('filter');
    if (!profile && (!explicit || !Object.hasOwn(lists, explicit))) return draw;
    const total = lists.ALL.length;
    const originalChapterCounts = chapters.map(chapter => chapter.n);
    let only = null;   // strict level rule: the one filter a student of this exam may use
    if (profile) {
      const levels = questionLevels(pages, questionPages);
      lists.PROFILE = lists.ALL.filter(number => levels[number] === profile);
      labels.PROFILE = 'आपके स्तर के प्रश्न';
      // the student's own exam: its own chip, cut to their level where one chip covers two levels (NTPC UG/Graduate, RPF Constable/SI)
      const key = chipKey(params.get('exam'));
      if (key && Object.hasOwn(lists, key)) {
        lists.MINE = lists[key].filter(number => !levels[number] || levels[number] === profile);
        labels.MINE = (labels[key] || key) + ' · आपकी परीक्षा';
      }
      only = lists.MINE && lists.MINE.length ? 'MINE' : 'PROFILE';
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'yflt';
      chip.dataset.f = only;
      chip.textContent = `${labels[only]} (${lists[only].length})`;
      chip.addEventListener('click', () => window.setFilter(only));
      strip.prepend(chip);
      // other exams' chips (and "सभी") are not this student's level: hide them
      const css = document.createElement('style');
      css.textContent = `.yflt[data-f]:not([data-f="${only}"]){display:none!important}`;
      document.head.appendChild(css);
    }
    state.flt = only || (explicit && Object.hasOwn(lists, explicit) ? explicit : 'ALL');
    const jump = window.jumpTo;
    window.jumpTo = page => {
      const number = questionsAt[page] ?? solutionsAt[page];
      const allowed = lists[state.flt];
      if (number == null || allowed.includes(number)) return jump(page);
      const next = allowed.find(candidate => candidate >= number) ?? allowed.at(-1);
      return jump(next == null ? contents : questionPages[next]);
    };
    const select = window.setFilter;
    window.setFilter = key => {
      if (!Object.hasOwn(lists, key)) return;
      if (only && key !== only) key = only;
      if (lists[key].length) return select(key);
      state.flt = key;
      window.jumpTo(contents);
    };
    if (only && typeof window.resetFilters === 'function') {
      const reset = window.resetFilters;
      window.resetFilters = () => { reset(); window.setFilter(only); };
    }
    return () => {
      const allowed = lists[state.flt];
      const current = questionsAt[state.pg] ?? solutionsAt[state.pg];
      if (current != null && !allowed.includes(current)) {
        state.pg = allowed.length ? questionPages[allowed[0]] : contents;
      }
      const allowedSet = new Set(allowed);
      chapters.forEach((chapter, i) => {
        chapter.n = state.flt === 'ALL' ? originalChapterCounts[i] : allowed.filter(n => meta[n]?.ch === chapter.code).length;
      });
      draw();
      strip.style.display = 'flex';
      if (state.flt === 'ALL') return;
      const pg = document.getElementById('pg');
      pg.querySelectorAll('.gcv-chip, p > .h, p > .e, h2 > .h, h2 > .e').forEach(el => {
        if (el.children.length) return;
        const updated = el.textContent.replace(new RegExp('\\b' + total + '(?=\\s+(?:PYQ|questions?\\b|(?:वस्तुनिष्ठ )?प्रश्न))', 'gi'), allowed.length);
        if (updated !== el.textContent) el.textContent = updated;
      });
      pg.querySelectorAll('.yidx tr').forEach(row => {
        const action = row.getAttribute('onclick') || '';
        const chapter = chapters.find(ch => action === `jumpTo(${ch.pg})`);
        const exam = action.match(/^setFilter\('([^']+)'\)$/)?.[1];
        const cell = row.lastElementChild;
        if (chapter) cell.textContent = chapter.n;
        else if (exam && lists[exam]) cell.textContent = lists[exam].filter(n => allowedSet.has(n)).length;
        else if (cell?.textContent.trim() === String(total) && /कुल|\bTotal\b/.test(row.textContent)) cell.textContent = allowed.length;
      });
      pg.querySelectorAll('#ykeygrid [data-q]').forEach(el => { el.hidden = !allowedSet.has(+el.dataset.q); });
      labelJumpOptions(pg, chapters);
      if (!allowed.length) {
        const note = document.createElement('p');
        note.textContent = state.lang === 'en' ? 'No questions for this filter. Select All to see the full chapter.' : 'इस स्तर के सवाल नहीं हैं। पूरे अध्याय के लिए सभी चुनें।';
        pg.prepend(note);
      }
    };
  }
  function maths(target) {
    const profile = level(new URLSearchParams(location.search).get('exam'));
    if (!profile || profile === level(target)) return;
    const panel = document.createElement('main');
    panel.style.cssText = 'padding:20px;font:inherit';
    const note = document.createElement('p');
    note.textContent = 'इस स्तर के सवाल नहीं हैं। / No questions at this level.';
    const all = document.createElement('button');
    all.className = 'ib';
    all.textContent = 'सभी / All';
    const reader = [...document.body.children].filter(el => !['SCRIPT', 'STYLE'].includes(el.tagName));
    const displays = reader.map(el => [el.style.getPropertyValue('display'), el.style.getPropertyPriority('display')]);
    reader.forEach(el => el.style.setProperty('display', 'none', 'important'));
    all.addEventListener('click', () => {
      reader.forEach((el, i) => el.style.setProperty('display', ...displays[i]));
      panel.remove();
    });
    panel.append(note, all);
    document.body.prepend(panel);
  }
  return { level, chipKey, questionLevels, selection, science, maths };
})();

if (typeof module === 'object') module.exports = RailwayExamFilter;

/* Load the shared math formatter in books that include this file but have no
   direct math-format.js tag (e.g. the 6 MB JE book). Guarded: no double load. */
if (typeof document === 'object' && !document.querySelector('script[src*="math-format.js"]')) {
  // NB: never `var self` here — a top-level var named self overwrites
  // window.self (null when the selector misses) and crashes math-format.js.
  var mfTag = document.querySelector('script[src*="reader-exams.js"]');
  if (mfTag) {
    var mfScript = document.createElement('script');
    mfScript.src = mfTag.getAttribute('src').replace(/reader-exams\.js.*$/, 'math-format.js');
    document.head.appendChild(mfScript);
  }
}
