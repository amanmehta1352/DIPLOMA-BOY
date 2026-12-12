function readLibrarySetting(key) {
  try { return JSON.parse(localStorage.getItem('gradovia-library:' + key)); } catch (e) { return null; }
}
function writeLibrarySetting(key, value) {
  try { localStorage.setItem('gradovia-library:' + key, JSON.stringify(value)); } catch (e) {}
}
function bookCard(cover, title, count, language, locked = false) {
  return `${cover}<span class="book-card-title">${title}</span>` +
    `<span class="book-card-count${locked ? ' soon' : ''}">${count}</span>` +
    (language ? `<span class="book-card-language">${language}</span>` : '');
}

/* Gradovia book shelf — one generic mechanism for every catalog group (AMAN, 11 Dec 2026).
   Chapter-files of one subject/exam group become ONE book: approved navy+gold cover
   (Drive cover-rrb-je-v4-final design), chapter list in original sequence inside,
   and a chapter opens straight on its chapter-header page (reader resume page 3,
   skipping the per-chapter cover/index/quick-jump) without touching chapter files.
   A book that is already a whole book stays a whole book.
   Future catalog entries may carry {group, chapter, groupTitle:{hi,en}} and are
   grouped by that automatically; otherwise the file-name patterns below apply.
   Progress / wrong / star data is read from the reader's own localStorage keys;
   nothing is invented — no data means 0% / empty. */
const GradoviaBooks = (() => {
  const ROOT = 'library/railway-maths/';
  const LOGO = 'icons/icon-192.png'; // Gradovia Academy app logo, already in the repo
  /* Real file sizes on 11 Dec 2026, for the offline-download label only. */
  const SIZES = {"rrb-je-maths-complete-book.html": 6107388, "rrb-ntpc-graduate-maths-cbt1-complete-book.html": 3225481, "rrb-ntpc-undergraduate-maths-cbt1-complete-book.html": 2097544, "rrb-group-d-maths-cbt-complete-book.html": 3328744, "rrb-alp-maths-cbt1-complete-book.html": 1204491, "rrb-technician-maths-cbt-complete-book.html": 1207122, "rpf-si-maths-cbt-complete-book.html": 1060351, "rpf-constable-maths-cbt-complete-book.html": 1037496, "section-controller-maths-cbt-complete-book.html": 1682925, "paramedical-maths-cbt-complete-book.html": 558884, "ministerial-isolated-maths-cbt-complete-book.html": 587125, "rrb-science-phys-01-unit-measurement.html": 848008, "rrb-science-comp-06-data-representation-number-system.html": 247226, "rrb-science-comp-10-ms-office.html": 400694, "rrb-science-phys-02-mechanics.html": 2969161, "rrb-science-phys-03-gravitation.html": 810248, "rrb-science-phys-04-properties-of-matter.html": 470628, "rrb-science-phys-05-heat.html": 555113, "rrb-science-phys-06-wave.html": 400078, "rrb-science-phys-08-light.html": 1217877, "rrb-science-phys-09-electricity.html": 1545145, "rrb-science-phys-10-magnetism.html": 176970, "rrb-science-phys-11-electronics.html": 156339, "rrb-science-phys-12-modern-physics.html": 94614, "rrb-science-phys-13-nuclear-physics.html": 351778, "rrb-science-phys-14-invention.html": 258752, "rrb-science-phys-15-miscellaneous.html": 390013, "rrb-science-chem-01-chemistry-an-introduction.html": 1265619, "rrb-science-chem-02-atomic-structure.html": 859053, "rrb-science-chem-03-radioactivity-and-nuclear-energy.html": 149027, "rrb-science-chem-04-valency-chemical-bonding.html": 280748, "rrb-science-chem-05-oxidation-and-reduction.html": 153925, "rrb-science-chem-06-electrolysis-electro-chemical-series.html": 130841, "rrb-science-chem-07-acid-base-and-salt.html": 759970, "rrb-science-chem-11-fuel.html": 259888, "rrb-science-chem-12-alloy.html": 211304, "rrb-science-chem-13-ores-and-metallurgy.html": 188702, "rrb-science-bio-11-human-disease-symptoms-and-treatment.html": 948544, "rrb-science-bio-12-plant-kingdom.html": 617296, "rrb-science-bio-13-plant-morphology.html": 258608, "rrb-science-bio-14-plant-physiology.html": 460538, "rrb-science-bio-15-reproduction-in-plants.html": 221318, "rrb-science-bio-16-economical-importance-of-animals-and-plants.html": 217099, "rrb-science-bio-17-genetic-engineering-and-biotechnology.html": 146552, "rrb-science-bio-18-major-biologist-inventions.html": 178985, "rrb-science-bio-19-miscellaneous.html": 434163, "rrb-science-comp-01-computer-introduction.html": 375528, "rrb-science-comp-03-input-output-devices.html": 519567, "rrb-science-comp-05-design-tools-and-programming-languages.html": 261192, "rrb-science-comp-08-data-transmission.html": 382768, "rrb-science-comp-12-abbreviation.html": 272271, "rrb-science-env-03-environmental-conservation-global-efforts.html": 311712, "rrb-science-env-06-ozone-layer.html": 229292, "rrb-science-env-10-environment-miscellaneous.html": 267636, "bseb10-l1-science-v1.1.html": 2691491, "bseb10-l1-maths-v1.0.html": 2372096, "bseb10-l1-sst-v1.0.html": 1419011, "bseb10-l1-hindi-v1.0.html": 1362284, "bseb10-l1-english-v1.0.html": 915940, "bseb10-l1-sanskrit-v1.0.html": 1173533, "bseb10-pyq-science-ch01-v1.1.html": 448527, "bseb10-pyq-science-ch03-v1.1.html": 561525, "bseb10-pyq-science-ch09-v1.1.html": 996129, "bseb10-pyq-science-ch10-v1.1.html": 527220, "bseb10-pyq-science-ch11-v1.1.html": 685818, "bseb10-pyq-science-ch12-v1.1.html": 425282, "bseb10-pyq-science-ch13-v1.1.html": 380794, "bseb10-practice-sst-v1.0.html": 1007745, "bseb10-practice-hindi-v1.0.html": 1009679, "bseb10-practice-english-v1.0.html": 712698, "bseb10-practice-maths-v1.0.html": 585557, "bseb10-practice-science-v1.0.html": 400155};
  const GROUPS = {
    phys: { hi: 'भौतिकी', en: 'Physics', series: 'Railway Science PYQ', c1: '#1d4ed8', c2: '#0f2060', mark: '⚛️', examFilter: true },
    chem: { hi: 'रसायन विज्ञान', en: 'Chemistry', series: 'Railway Science PYQ', c1: '#6d28d9', c2: '#2e1065', mark: '🧪', examFilter: true },
    bio: { hi: 'जीव विज्ञान', en: 'Biology', series: 'Railway Science PYQ', c1: '#15803d', c2: '#052e16', mark: '🧬', examFilter: true },
    comp: { hi: 'कंप्यूटर', en: 'Computer', series: 'Railway Science PYQ', c1: '#b45309', c2: '#451a03', mark: '💻', examFilter: true },
    env: { hi: 'पर्यावरण', en: 'Environment', series: 'Railway Science PYQ', c1: '#0f766e', c2: '#042f2e', mark: '🌿', examFilter: true },
    'bseb-pyq-science': { hi: 'विज्ञान PYQ', en: 'Science PYQ', series: 'BSEB कक्षा 10', c1: '#1d4ed8', c2: '#0f2060', mark: '🔬' },
  };
  const WHOLE_COLORS = [['#1d3a8f', '#0f2060'], ['#0b6e4f', '#06402e'], ['#b45309', '#7c2d12'], ['#6d28d9', '#3b1470'], ['#b91c1c', '#5f0d0d'], ['#0f766e', '#042f2e']];
  /* Reader localStorage scopes for whole books whose file name does not carry them. */
  const WHOLE_SCOPE = {
    'bseb10-l1-science-v1.1.html': 'gradovia-bseb10-l1-science-v1.1',
    'bseb10-l1-maths-v1.0.html': 'gradovia-bseb10-l1-mathematics-v1.0',
    'bseb10-l1-sst-v1.0.html': 'gradovia-bseb10-l1-social-science-v1.0',
    'bseb10-l1-hindi-v1.0.html': 'gradovia-bseb10-l1-hindi-v1.0',
    'bseb10-l1-english-v1.0.html': 'gradovia-bseb10-l1-english-v1.0',
    'bseb10-l1-sanskrit-v1.0.html': 'gradovia-bseb10-l1-sanskrit-v1.0',
    'bseb10-practice-sst-v1.0.html': 'gradovia-bseb10-practice-sst-v1.0',
    'bseb10-practice-hindi-v1.0.html': 'gradovia-bseb10-practice-hindi-v1.0',
    'bseb10-practice-english-v1.0.html': 'gradovia-bseb10-practice-english-v1.0',
    'bseb10-practice-maths-v1.0.html': 'gradovia-bseb10-practice-maths-v1.0',
    'bseb10-practice-science-v1.0.html': 'gradovia-bseb10-practice-science-v1.0',
  };
  const MATHS_PREFIX = {
    'rrb-je-maths-complete-book.html': 'gradovia-je-', 'rrb-ntpc-graduate-maths-cbt1-complete-book.html': 'gradovia-ng-',
    'rrb-ntpc-undergraduate-maths-cbt1-complete-book.html': 'gradovia-nu-', 'rrb-group-d-maths-cbt-complete-book.html': 'gradovia-gd-',
    'rrb-alp-maths-cbt1-complete-book.html': 'gradovia-alp-', 'rrb-technician-maths-cbt-complete-book.html': 'gradovia-tech-',
    'rpf-si-maths-cbt-complete-book.html': 'gradovia-rsi-', 'rpf-constable-maths-cbt-complete-book.html': 'gradovia-rco-',
    'section-controller-maths-cbt-complete-book.html': 'gradovia-sc-', 'paramedical-maths-cbt-complete-book.html': 'gradovia-pm-',
    'ministerial-isolated-maths-cbt-complete-book.html': 'gradovia-mi-',
  };
  const EXAM_CHIPS = [['ALL', 'सभी', 'All'], ['GROUPD', 'Group D', 'Group D'], ['NTPC', 'NTPC', 'NTPC'],
    ['JE', 'RRB JE', 'RRB JE'], ['ALP', 'ALP', 'ALP'], ['RPF', 'RPF', 'RPF']];
  let CTX = null;
  const ROOTS = new WeakMap(), PENDING = {}; // root element -> {sections, state} so two shelves can live on one page

  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  function classify(e) {
    if (e.group) return { key: e.group, no: e.chapter != null ? String(e.chapter) : '', whole: false };
    let m = e.file.match(/^rrb-science-(phys|chem|bio|comp|env)-(\d+)-/);
    if (m) return { key: m[1], no: m[2], whole: false };
    m = e.file.match(/^bseb10-pyq-science-ch(\d+)-/);
    if (m) return { key: 'bseb-pyq-science', no: m[1], whole: false };
    m = e.file.match(/(?:^|[-_])ch(?:apter)?[-_]?(\d+)/i);
    if (m && e.kind === 'pyq') return { key: (e.subject || 'book') + '-pyq', no: m[1], whole: false };
    return { key: 'whole:' + e.file, no: '', whole: true };
  }
  function scopeOf(e, cl) {
    if (WHOLE_SCOPE[e.file]) return WHOLE_SCOPE[e.file];
    let m = e.file.match(/^rrb-science-((?:phys|chem|bio|comp|env)-\d+)-/);
    if (m) return 'gradovia-railway-science-' + m[1] + '-v1-3';
    m = e.file.match(/^bseb10-pyq-science-ch(\d+)-/);
    if (m) return 'gradovia-bseb10-sci-' + m[1] + '-v1-1';
    return null;
  }
  function chapterTitle(e, cl) {
    if (cl.whole) return e.title;
    const t = e.title.includes(':') ? e.title.slice(e.title.indexOf(':') + 1).trim() : e.title;
    return t;
  }
  function stats(e, cl) {
    const scope = scopeOf(e, cl);
    let att = {}, stars = {};
    if (scope) { att = ls('gradovia-att-' + scope, {}) || {}; stars = ls('gradovia-bookmarks-' + scope, {}) || {}; }
    else if (MATHS_PREFIX[e.file]) { // whole Maths books keep bookmarks only, no attempts
      const p = MATHS_PREFIX[e.file];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(p + 'bookmarks-')) { const v = ls(k, {}); if (v && typeof v === 'object') Object.assign(stars, v); }
      }
    }
    const vals = Object.entries(att);
    const attempted = vals.length, good = vals.filter(([, v]) => v && v.good).length;
    const wrongQs = vals.filter(([, v]) => v && !v.good).map(([k]) => +k.slice(1)).filter(Boolean).sort((a, b) => a - b);
    const starQs = Object.keys(stars).map(k => +String(k).slice(1)).filter(Boolean).sort((a, b) => a - b);
    return { scope, attempted, good, wrongQs, starQs,
      pct: e.questions ? Math.min(100, Math.round(attempted / e.questions * 100)) : 0,
      acc: attempted ? Math.round(good / attempted * 100) : null };
  }
  const questionCount = (entry, filter) => entry.examCounts?.[filter || RailwayExamFilter.level(entry.exam)] ?? entry.questions;
  const groupCount = (group, filter) => group.chapters.reduce((sum, chapter) => sum + questionCount(chapter.e, filter), 0);
  function buildGroups(entries) {
    const seen = new Set(), groups = new Map();
    entries.forEach(e => {
      if (seen.has(e.file)) return; seen.add(e.file);
      const cl = classify(e);
      if (!groups.has(cl.key)) {
        const meta = GROUPS[cl.key] || (e.groupTitle ? { hi: e.groupTitle.hi, en: e.groupTitle.en, series: e.series || '', mark: '📘' } : null);
        const col = WHOLE_COLORS[groups.size % WHOLE_COLORS.length];
        groups.set(cl.key, { key: cl.key, whole: cl.whole, meta, c1: (meta && meta.c1) || col[0], c2: (meta && meta.c2) || col[1], chapters: [] });
      }
      groups.get(cl.key).chapters.push({ e, cl, st: stats(e, cl) });
    });
    groups.forEach(g => {
      g.chapters.sort((a, b) => (+a.cl.no || 0) - (+b.cl.no || 0));
      g.questions = groupCount(g);
      const allQuestions = g.chapters.reduce((a, c) => a + c.e.questions, 0);
      g.attempted = g.chapters.reduce((a, c) => a + c.st.attempted, 0);
      g.pct = allQuestions ? Math.min(100, Math.round(g.attempted / allQuestions * 100)) : 0;
      g.bytes = g.chapters.reduce((a, c) => a + (SIZES[c.e.file] || 0), 0);
      g.title = g.whole ? g.chapters[0].e.title : (g.meta ? CTX.L(g.meta.hi, g.meta.en) : g.key);
      g.series = g.whole ? '' : (g.meta && g.meta.series) || '';
    });
    const ORDER = ['phys', 'chem', 'bio', 'comp', 'env', 'bseb-pyq-science'];
    return [...groups.values()].sort((a, b) => {
      const ia = ORDER.indexOf(a.key), ib = ORDER.indexOf(b.key);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
  }
  const mb = b => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  const bar = (p, col) => `<span class="gb-bar"><i style="width:${p}%;background:${col}"></i></span>`;

  function cover(g) {
    const L = CTX.L, esc = CTX.esc;
    const sub = g.whole ? (g.chapters[0].e.chapters ? g.chapters[0].e.chapters + ' ' + L('अध्याय', 'chapters') : L('पूरी किताब', 'Complete book'))
      : g.chapters.length + ' ' + L('अध्याय', 'chapters');
    // long whole-book titles ("exam — subject") put the exam on the small line so the title never runs into the footer
    const cut = g.whole ? g.title.indexOf(' — ') : -1;
    const series = cut > 0 ? g.title.slice(0, cut) : g.series;
    const title = cut > 0 ? g.title.slice(cut + 3) : g.title;
    // Level-1 school books exist in one language only; say exactly which
    const langs = L('हिंदी + अंग्रेज़ी', 'Hindi + English');
    return `<span class="xi-cv gb-cv book-cover" style="background:linear-gradient(160deg,${g.c1},${g.c2})"><span class="fr"></span>
      <span class="in"><img class="gb-logo" src="${LOGO}" alt="" loading="lazy">
      <span class="br">GRADOVIA ACADEMY</span><span class="ru"></span>
      ${series ? `<span class="sj">${esc(series)}</span>` : ''}
      <span class="tt"${title.length > 28 ? ' style="font-size:13.5px;line-height:1.18"' : ''}>${esc(title)}</span>
      <span class="ch">${sub} · ${g.questions.toLocaleString('en-IN')} ${L('प्रश्न', 'Q')}</span>
      <span class="ft">${g.meta && g.meta.mark ? g.meta.mark + ' ' : ''}${langs}</span></span></span>`;
  }
  function allChapters(SECTIONS) { return SECTIONS.flatMap(s => s.groups.flatMap(g => g.chapters.map(c => ({ ...c, g })))); }
  function todayCount(totalAttempted) {
    const key = 'gradovia-shelf-days', days = ls(key, {}) || {};
    const today = new Date(); const k = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    if (days[k] == null) { // first sight today: baseline is the previous day's total, else today's total (0 done today, honestly)
      const prev = Object.keys(days).filter(x => x < k).sort().pop();
      days[k] = prev ? days[prev] : totalAttempted; lsSet(key, days);
    }
    return Math.max(0, totalAttempted - days[k]);
  }
  function shelfHtml(SECTIONS, state) {
    const L = CTX.L, esc = CTX.esc, chs = allChapters(SECTIONS);
    const totalAtt = chs.reduce((a, c) => a + c.st.attempted, 0);
    const wrong = chs.reduce((a, c) => a + c.st.wrongQs.length, 0);
    const star = chs.reduce((a, c) => a + c.st.starQs.length, 0);
    const last = ls('gradovia-shelf-last', null);
    const cont = (last && chs.find(c => c.e.file === last.file)) ||
      chs.filter(c => c.st.attempted > 0 && c.st.pct < 100).sort((a, b) => b.st.pct - a.st.pct)[0];
    const today = todayCount(totalAtt), streak = CTX.streak ? CTX.streak() : 0;
    let h = '';
    if (cont) h += `<button class="gb-continue" data-gb-open="${esc(cont.e.file)}">
      <span class="gb-cont-tag">▶ ${L('जारी रखो', 'Continue')}</span>
      <b>${esc(cont.g.title)}${cont.cl.whole ? '' : ' · ' + L('अध्याय', 'Ch') + ' ' + esc(cont.cl.no) + ' — ' + esc(chapterTitle(cont.e, cont.cl))}</b>
      <small>${cont.st.pct}% ${L('पूरा', 'done')} · ${questionCount(cont.e).toLocaleString('en-IN')} ${L('प्रश्न', 'questions')}</small>${bar(cont.st.pct, cont.g.c1)}</button>`;
    h += `<div class="gb-actions">
      <div class="gb-act"><b>${L('आज का लक्ष्य', "Today's goal")}</b><small>${today}/20 ${L('सवाल', 'questions')}${streak ? ' · ' + streak + ' ' + L('दिन की streak', 'day streak') : ''}</small>${bar(Math.min(100, today / 20 * 100), '#e8c766')}</div>
      <button class="gb-act" data-gb-list="wrong"><b>${L('मेरे गलत सवाल', 'My wrong questions')}</b><small>${wrong} ${L('सवाल — revision', 'questions — revision')}</small></button>
      <button class="gb-act" data-gb-list="star"><b>${L('Star किए सवाल', 'Starred questions')}</b><small>${star} ${L('सवाल एक जगह', 'questions in one place')}</small></button>
    </div>`;
    if (state.list) {
      const rows = chs.filter(c => (state.list === 'wrong' ? c.st.wrongQs : c.st.starQs).length);
      h += `<div class="gb-listhead"><b>${state.list === 'wrong' ? L('मेरे गलत सवाल', 'My wrong questions') : L('Star किए सवाल', 'Starred questions')}</b>
        <button data-gb-list="">✕</button></div>` +
        (rows.length ? rows.map(c => { const qs = state.list === 'wrong' ? c.st.wrongQs : c.st.starQs;
          return `<button class="gb-chrow" data-gb-open="${esc(c.e.file)}" data-gb-q="${qs[0]}">
            <span><b>${esc(c.g.title)}${c.cl.whole ? '' : ' · ' + L('अध्याय', 'Ch') + ' ' + esc(c.cl.no)}</b><small>${esc(chapterTitle(c.e, c.cl))}</small></span>
            <span class="gb-qn">${qs.length} ${L('सवाल', 'Q')} ›</span></button>`; }).join('')
        : `<div class="gb-empty">${L('अभी कोई सवाल नहीं है। पढ़ना शुरू करो, यहाँ अपने आप जुड़ेंगे।', 'Nothing here yet. Start reading and they will collect here.')}</div>`);
    }
    if (SECTIONS.length) {
      h += `<div class="lib-group gb-group-heading">${esc(SECTIONS[0].head)}</div>
        <div class="gb-shelf">${SECTIONS.flatMap((section, index) => section.groups.map(g => {
          const count = (g.whole ? '' : g.chapters.length + ' ' + L('अध्याय', 'chapters') + ' · ') +
            g.questions.toLocaleString('en-IN') + ' ' + L('प्रश्न', 'Q') + (g.attempted ? ' · ' + g.pct + '% ' + L('पूरा', 'done') : '');
          const practice = index > 0 ? `<small class="book-card-count" title="${esc(section.head)}">${L('अभ्यास', 'Practice')}</small>` : '';
          return `<div class="gb-card"><button class="gb-bk book-card" data-gb-book="${esc(g.key)}" aria-label="${esc(g.title)}">
            ${bookCard(cover(g), esc(g.title), count, L('हिंदी + अंग्रेज़ी', 'Hindi + English'))}${practice}
            ${g.attempted ? bar(g.pct, g.c1) : ''}</button>${g.whole ?
              `<button class="gb-info" data-gb-detail="${esc(g.key)}">${L('जानकारी और डाउनलोड', 'Details and download')}</button>` : ''}</div>`;
        })).join('')}</div>`;
    }
    return h;
  }
  function bookHtml(g, state) {
    const L = CTX.L, esc = CTX.esc;
    const q = state.q.trim().toLowerCase();
    const count = groupCount(g, state.exam);
    const profile = RailwayExamFilter.level(g.chapters[0].e.exam);
    const rows = g.chapters.filter(c => !q || chapterTitle(c.e, c.cl).toLowerCase().includes(q) || String(c.cl.no).includes(q));
    let h = `<button class="xi-back" data-gb-book=""><span class="dot" style="background:linear-gradient(160deg,${g.c1},${g.c2})"></span>
      <span>‹ ${esc(g.title)}<small>${L('सारी किताबें देखें', 'See all books')}</small></span></button>
      <div class="gb-bookhead" style="background:linear-gradient(160deg,${g.c1},${g.c2})">
        <img class="gb-logo" src="${LOGO}" alt=""><div class="br">GRADOVIA ACADEMY${g.series ? ' · ' + esc(g.series) : ''}</div>
        <div class="gb-booktitle">${esc(g.title)}</div>
        <small>${g.whole ? '' : g.chapters.length + ' ' + L('अध्याय', 'chapters') + ' · '}${g.questions.toLocaleString('en-IN')} ${L('प्रश्न', 'questions')}${g.attempted ? ' · ' + g.pct + '% ' + L('पूरा', 'done') : ''}</small>
        ${g.attempted ? bar(g.pct, '#e8c766') : ''}</div>
      <div class="gb-tools">
        <button data-gb-offline="${esc(g.key)}">⬇ ${L('Offline download', 'Offline download')} · ~${mb(g.bytes)}</button>
        <span class="gb-offmsg" data-gb-offmsg></span>
      </div>`;
    if (!g.whole) {
      h += `<div class="gb-search"><input data-gb-search value="${esc(state.q)}" placeholder="${L('Chapter खोजो — जैसे Light, रोग, 08', 'Search chapter — e.g. Light, 08')}"></div>`;
      // strict level rule: a student with chosen exams sees only their own exams' chips (no "सभी", no other exams)
      const mine = (CTX.examKeys || []).filter(k => EXAM_CHIPS.some(([key]) => key === k));
      if (g.meta && g.meta.examFilter && mine.length) {
        if (!mine.includes(state.exam)) state.exam = mine[0];
        h += `<div class="gb-chips">${EXAM_CHIPS.filter(([k]) => mine.includes(k)).map(([k, hi, en]) =>
          `<button class="lib-chip${state.exam === k ? ' on' : ''}" data-gb-exam="${k}">${esc(L(hi, en))}</button>`).join('')}</div>`;
      } else if (g.meta && g.meta.examFilter) h += `<div class="gb-chips">${(profile ? [['', 'आपके स्तर के प्रश्न', 'Your level'], ...EXAM_CHIPS] : EXAM_CHIPS).map(([k, hi, en]) =>
        `<button class="lib-chip${(state.exam ?? (profile ? '' : 'ALL')) === k ? ' on' : ''}" data-gb-exam="${k}">${esc(L(hi, en))}</button>`).join('')}</div>`;
      h += `<div class="gb-listhead"><b>${L('अध्याय सूची', 'Chapters')}</b><span>${rows.length}/${g.chapters.length}</span></div>` +
        (rows.length ? rows.map(c => `<button class="gb-chrow" data-gb-open="${esc(c.e.file)}">
          <span><b>${esc(c.cl.no)}. ${esc(chapterTitle(c.e, c.cl))}</b>
          ${c.st.pct >= 100 ? `<small class="gb-done">✓ ${L('पूरा', 'Done')}</small>`
            : c.st.attempted && c.st.acc != null && c.st.attempted >= 5 && c.st.acc < 65 ? `<small class="gb-weak">${L('कमज़ोर', 'Weak')} · ${c.st.acc}% ${L('सही', 'correct')}</small>`
            : c.st.attempted ? `<small>${c.st.pct}% ${L('पूरा', 'done')}${c.st.acc != null ? ' · ' + c.st.acc + '% ' + L('सही', 'correct') : ''}</small>` : ''}</span>
          <span class="gb-qn">${questionCount(c.e, state.exam).toLocaleString('en-IN')} ${L('प्रश्न', 'Q')} ›</span>
          ${c.st.attempted && c.st.pct < 100 ? bar(c.st.pct, g.c1) : ''}</button>`).join('')
        : `<div class="gb-empty">${L('इस नाम का chapter नहीं मिला।', 'No chapter by that name.')}</div>`);
    } else {
      const c = g.chapters[0];
      h += `<button class="gb-openwhole" data-gb-open="${esc(c.e.file)}">📖 ${L('किताब खोलें', 'Open book')} · ${c.e.questions.toLocaleString('en-IN')} ${L('प्रश्न', 'questions')}</button>
        ${c.st.starQs.length ? `<div class="gb-empty">⭐ ${c.st.starQs.length} ${L('star किए सवाल इस किताब में हैं', 'starred questions in this book')}</div>` : ''}`;
    }
    return h;
  }
  function render(root) {
    const { sections, state } = ROOTS.get(root);
    const g = sections.flatMap(s => s.groups).find(x => x.key === state.sel);
    root.innerHTML = g ? bookHtml(g, state) : shelfHtml(sections, state);
    wire(root);
  }
  function openChapter(root, file, gotoQ) {
    const { sections, state } = ROOTS.get(root);
    const c = allChapters(sections).find(x => x.e.file === file); if (!c) return;
    if (!c.cl.whole && c.st.scope) { // skip per-chapter cover/index/quick-jump; never move a further resume back
      const k = 'gradovia-resume-' + c.st.scope, cur = ls(k, 0);
      if (!(typeof cur === 'number' && cur >= 3)) lsSet(k, 3);
    }
    lsSet('gradovia-shelf-last', { file, ts: Date.now() });
    const exam = c.e.exam;
    // Restarting a saved question is an explicit request to open that exact item.
    const filter = c.e.examCounts ? (gotoQ ? 'ALL' : state.exam) : null;
    CTX.open(file, c.e.title, exam, filter);
    if (gotoQ) {
      const frame = document.querySelector('#foundationContent iframe');
      const go = () => frame?.contentWindow?.gotoQ?.(gotoQ);
      if (frame?.contentWindow?.gotoQ) go();
      else frame?.addEventListener('load', go, { once: true });
    }
  }
  async function downloadBook(g, msg) {
    let done = 0;
    for (const c of g.chapters) {
      msg.textContent = L0('Download हो रहा है', 'Downloading') + ' ' + (done + 1) + '/' + g.chapters.length + '…';
      try { const r = await fetch(ROOT + encodeURIComponent(c.e.file)); if (r.ok) await r.blob(); } catch (e) { /* offline already: keep going */ }
      done++;
    }
    msg.textContent = '✓ ' + L0('Offline तैयार है', 'Ready offline') + ' (~' + mb(g.bytes) + ')';
  }
  const L0 = (hi, en) => CTX.L(hi, en);
  function wire(root) {
    const { sections, state } = ROOTS.get(root);
    const select = key => {
      state.sel = key; state.q = ''; state.list = null; state.exam = readLibrarySetting(state.key + ':filter:' + key);
      writeLibrarySetting(state.key, key);
      render(root);
      root.scrollIntoView?.({ block: 'nearest' });
    };
    root.querySelectorAll('[data-gb-book]').forEach(el => el.addEventListener('click', () => {
      const key = el.dataset.gbBook;
      const group = sections.flatMap(section => section.groups).find(g => g.key === key);
      if (group?.whole) openChapter(root, group.chapters[0].e.file);
      else select(key || null);
    }));
    root.querySelectorAll('[data-gb-detail]').forEach(el => el.addEventListener('click', () => select(el.dataset.gbDetail)));
    root.querySelectorAll('[data-gb-list]').forEach(el => el.addEventListener('click', () => {
      state.list = el.dataset.gbList || null; render(root);
    }));
    root.querySelectorAll('[data-gb-open]').forEach(el => el.addEventListener('click', () =>
      openChapter(root, el.dataset.gbOpen, el.dataset.gbQ ? +el.dataset.gbQ : null)));
    root.querySelectorAll('[data-gb-exam]').forEach(el => el.addEventListener('click', () => {
      state.exam = el.dataset.gbExam || null; render(root);
    }));
    const inp = root.querySelector('[data-gb-search]');
    if (inp) inp.addEventListener('input', () => {
      state.q = inp.value; const pos = inp.selectionStart; render(root);
      const n = root.querySelector('[data-gb-search]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} }
    });
    root.querySelectorAll('[data-gb-offline]').forEach(el => el.addEventListener('click', () => {
      const g = sections.flatMap(s => s.groups).find(x => x.key === el.dataset.gbOffline);
      const msg = root.querySelector('[data-gb-offmsg]');
      if (g && msg) downloadBook(g, msg);
    }));
  }
  return {
    /* sections: [{head, entries}] — entries are catalog books for this shelf. */
    panel(sections, ctx) {
      CTX = ctx;
      const built = sections.map(s => ({ head: s.head, groups: buildGroups(s.entries) })).filter(s => s.groups.length);
      const id = 'gb' + Math.random().toString(36).slice(2, 9);
      const groups = built.flatMap(section => section.groups);
      const key = 'books:' + ctx.profile + ':' + groups.map(g => g.key).join(',');
      const saved = readLibrarySetting(key);
      const sel = groups.some(g => g.key === saved) ? saved : null;
      PENDING[id] = { sections: built, state: { key, sel, exam: readLibrarySetting(key + ':filter:' + sel), q: '', list: null } };
      return '<div data-gb-root="' + id + '"></div>';
    },
    mount(scopeEl) {
      if (!scopeEl) return;
      scopeEl.querySelectorAll('[data-gb-root]').forEach(root => {
        const data = PENDING[root.dataset.gbRoot];
        if (data) { ROOTS.set(root, data); delete PENDING[root.dataset.gbRoot]; render(root); }
      });
    },
    _groups: buildGroups, _classify: classify,
  };
})();

/* Gradovia Class 10 series shelf (AMAN approved prototype, 11 Dec 2026).
   7 subjects x 4 own series x 5 categories = 140 cover views over ONE content
   database: ready views link the existing book files (same file from all 4
   series), unfinished views honestly show Coming Soon. No publisher names. */
const GradoviaClass10 = (() => {
  const SERIES = [
    { id: 'champion', name: 'Champion Series', short: 'CHAMPION', bg: 'linear-gradient(150deg,#071d3d,#1450a0 58%,#d99a00)' },
    { id: 'rank', name: 'Rank Booster Series', short: 'RANK BOOSTER', bg: 'linear-gradient(150deg,#6d0000,#d90429 55%,#ff8500)' },
    { id: 'concept', name: 'Concept Pro Series', short: 'CONCEPT PRO', bg: 'linear-gradient(150deg,#003b46,#008f7a 58%,#70d000)' },
    { id: 'practice', name: 'Practice Master Series', short: 'PRACTICE MASTER', bg: 'linear-gradient(150deg,#2b0754,#7b2cbf 58%,#ff5d8f)' },
  ];
  const CATS = [
    { id: 'guide', name: 'Complete Guide', tag: 'THEORY + SUBJECTIVE', motif: '▤' },
    { id: 'qb', name: 'Question Bank', tag: 'PYQ · CHAPTERWISE', motif: '?' },
    { id: 'obj', name: 'Objective Master', tag: 'MCQ + OMR PRACTICE', motif: 'omr' },
    { id: 'model', name: 'Model Papers', tag: 'EXAM PATTERN SETS', motif: 'paper' },
    { id: 'guess', name: 'Exam Guess Master', tag: 'IMPORTANT QUESTIONS', motif: '★' },
  ];
  const SUBJECTS = [
    { id: 'maths', en: 'MATHS', hi: 'गणित', label: 'Maths', slugs: ['mathematics', 'maths'] },
    { id: 'science', en: 'SCIENCE', hi: 'विज्ञान', label: 'Science', slugs: ['science', 'general-science'] },
    { id: 'sst', en: 'SOCIAL SCIENCE', hi: 'सामाजिक विज्ञान', label: 'Social Science', slugs: ['social-science', 'social-science-history-geography-political-science-economics'] },
    { id: 'hindi', en: 'HINDI', hi: 'हिंदी', label: 'Hindi', slugs: ['hindi'] },
    { id: 'english', en: 'ENGLISH', hi: 'अंग्रेज़ी', label: 'English', slugs: ['english'] },
    { id: 'sanskrit', en: 'SANSKRIT', hi: 'संस्कृत', label: 'Sanskrit', slugs: ['sanskrit'] },
    { id: 'urdu', en: 'URDU', hi: 'उर्दू', label: 'Urdu', slugs: ['urdu'] },
  ];
  let CTX = null;
  let LAST = null; // filters chosen on this shelf, kept when the library is drawn again (Back from a book)
  const ROOTS = new WeakMap(), PENDING = {};
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  function contentFor(catalog, subj, catId) {
    const mine = catalog.filter(b => b.school && b.classes?.includes(10) && (b.subjects || [b.subject]).some(s => subj.slugs.includes(s)));
    if (catId === 'guide') { const b = mine.find(x => x.kind === 'book'); return b ? { state: 'ready', file: b.file, title: b.title, chapters: b.chapters, questions: b.questions } : null; }
    if (catId === 'obj') { const b = mine.find(x => x.kind === 'practice'); return b ? { state: 'ready', file: b.file, title: b.title, chapters: b.chapters, questions: b.questions } : null; }
    if (catId === 'qb' && subj.id === 'science') {
      const chs = mine.filter(x => x.kind === 'pyq').sort((a, b) => a.file.localeCompare(b.file));
      if (chs.length) return { state: 'partial', chaptersList: chs, chapters: chs.length, questions: chs.reduce((a, c) => a + (c.questions || 0), 0) };
    }
    return null;
  }
  function buildViews(catalog) {
    const views = [];
    SUBJECTS.forEach(subj => SERIES.forEach(ser => CATS.forEach(cat => {
      const content = contentFor(catalog, subj, cat.id);
      views.push({ id: subj.id + '-' + ser.id + '-' + cat.id, subj, ser, cat, content,
        name: 'Gradovia ' + ser.name + ' ' + subj.label + ' ' + cat.name });
    })));
    return views;
  }
  function motif(cat) {
    if (cat.motif === 'omr') return '<span class="c10-omr">' + Array.from({ length: 12 }, (_, i) => '<i class="' + (i === 1 || i === 6 ? 'on' : '') + '"></i>').join('') + '</span>';
    if (cat.motif === 'paper') return '<span class="c10-paper"><i></i><i></i><i></i><i></i><i></i></span>';
    return '<span class="c10-motif">' + cat.motif + '</span>';
  }
  function cover(v) {
    const esc = CTX.esc;
    return `<span class="c10-cover book-cover" style="background:${v.ser.bg}">
      <span class="c10-shine s1"></span><span class="c10-shine s2"></span>
      ${v.cat.id === 'qb' ? '<span class="c10-qbstrip"></span>' : ''}
      <span class="c10-covtop"><span class="c10-logo">◆ GRADOVIA<br>ACADEMY</span><span class="c10-class">CLASS 10</span></span>
      <span class="c10-series">${esc(v.ser.short)}</span>
      <span class="c10-subject"${v.subj.en.length > 8 ? ' style="font-size:20px;line-height:1.05"' : ''}>${esc(v.subj.en)}</span>
      <span class="c10-category">${esc(v.cat.name)}</span>
      <span class="c10-tag">${esc(v.cat.tag)}</span>${motif(v.cat)}
      <span class="c10-covfoot"><span>BIHAR BOARD</span><span class="c10-year">2027</span></span></span>`;
  }
  function statusText(v) {
    const L = CTX.L;
    if (!v.content) return L('जल्द आ रहा है', 'Coming Soon');
    const base = (v.content.chapters ? v.content.chapters + ' ' + L('अध्याय', 'chapters') + ' · ' : '') +
      (v.content.questions || 0).toLocaleString('en-IN') + ' ' + L('प्रश्न', 'Q');
    return base + (v.content.state === 'partial' ? ' · ' + L('अभी इतना तैयार है', 'ready so far') : '');
  }
  function language(v, L) {
    if (!v.content) return '';
    const file = v.content.file || '';
    return /^bseb10-l1-english/.test(file) ? L('अंग्रेज़ी', 'English') :
      /^bseb10-l1-/.test(file) ? L('हिंदी', 'Hindi') : L('हिंदी + अंग्रेज़ी', 'Hindi + English');
  }
  function render(root) {
    const { views, state } = ROOTS.get(root), L = CTX.L, esc = CTX.esc;
    const followed = ls('gradovia-c10-followed', []) || [];
    const list = views.filter(v => v.subj.id === state.subject &&
      (state.cat === 'all' || v.cat.id === state.cat) && (state.series === 'all' || v.ser.id === state.series));
    const sel = views.find(v => v.id === state.selected);
    // 12 Dec 2026 (AMAN correction): Subject stays a horizontal chips row
    // (Maths / Science / Social Science / Hindi ...). Only the other two
    // filters are icon buttons: Series (Champion / Rank Booster ...) and
    // Category (Guide / Question Bank ...). Icon click opens a bottom
    // sheet; picking an option closes it. Selected value shows on button.
    const ICONS = {
      subject: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>',
      series: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></svg>',
      cat: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    };
    const countFor = (group, id) => views.filter(v =>
      (group === 'subject' ? v.subj.id === id : v.subj.id === state.subject) &&
      (group === 'series' ? (id === 'all' || v.ser.id === id) : (state.series === 'all' || v.ser.id === state.series)) &&
      (group === 'cat' ? (id === 'all' || v.cat.id === id) : (state.cat === 'all' || v.cat.id === state.cat))).length;
    const subjSel = SUBJECTS.find(x => x.id === state.subject) || SUBJECTS[0];
    const serSel = SERIES.find(x => x.id === state.series);
    const catSel = CATS.find(x => x.id === state.cat);
    const FILTERS = [
      { id: 'series', label: L('सीरीज़', 'Series'), value: serSel ? serSel.name : L('सभी सीरीज़', 'All Series'),
        options: [{ id: 'all', label: L('सभी सीरीज़', 'All Series'), count: countFor('series', 'all') },
          ...SERIES.map(x => ({ id: x.id, label: x.name, count: countFor('series', x.id) }))] },
      { id: 'cat', label: L('प्रकार', 'Category'), value: catSel ? catSel.name : L('सभी तरह', 'All Categories'),
        options: [{ id: 'all', label: L('सभी तरह', 'All Categories'), count: countFor('cat', 'all') },
          ...CATS.map(x => ({ id: x.id, label: x.name, count: countFor('cat', x.id) }))] },
    ];
    const openFilter = FILTERS.find(f => f.id === state.openFilter);
    const ready = list.filter(v => v.content), soon = list.filter(v => !v.content);
    const cards = items => items.map(v => `<div class="c10-card${v.content ? '' : ' c10-compact'}">
      <button class="c10-open book-card" data-c10-open="${v.id}" aria-label="${esc(v.name)}">
        ${bookCard(cover(v), esc(v.name), esc(statusText(v)), language(v, L), !v.content)}</button>
      <button class="c10-follow${followed.includes(v.id) ? ' done' : ''}" data-c10-follow="${v.id}">${followed.includes(v.id) ? L('पसंद में है ✓', 'Following ✓') : L('पसंद में जोड़ें', 'Follow')}</button>
    </div>`).join('');
    let h = `<div class="c10-head"><b>📚 ${L('बिहार बोर्ड कक्षा 10 की किताबें', 'Bihar Board Class 10 books')}</b>
      <small class="c10-mine">⭐ ${L('मेरी पसंद', 'Following')} · ${followed.length}</small></div>
      <div class="c10-subjects" role="group" aria-label="${L('विषय', 'Subject')}">
        ${SUBJECTS.map(x => `<button class="lib-chip c10-subchip${state.subject === x.id ? ' on' : ''}" data-c10-subject="${x.id}" aria-pressed="${state.subject === x.id}">${esc(L(x.hi, x.label))}</button>`).join('')}
      </div>
      <div class="c10-filters" role="group" aria-label="${L('सीरीज़ और किताब का प्रकार', 'Series and book category')}">
        ${FILTERS.map(f => `<button class="c10-fbtn${state.openFilter === f.id || state[f.id] !== 'all' ? ' on' : ''}" data-c10-filter="${f.id}" aria-haspopup="dialog" aria-expanded="${state.openFilter === f.id}">
          <span class="c10-fbtn-top">${ICONS[f.id]}<span>${esc(f.label)}</span></span>
          <span class="c10-fbtn-value">${esc(f.value)}</span></button>`).join('')}
      </div>
      <div class="c10-fsummary"><span>${esc(L(subjSel.hi, subjSel.label))} · ${esc(FILTERS[0].value)} · ${esc(FILTERS[1].value)} · ${list.length} ${L('किताबें', 'books')}</span>
        <button class="c10-reset" data-c10-reset>${L('रीसेट', 'Reset')}</button></div>`;
    if (sel) {
      h += `<div class="c10-detail" data-c10-detail><b>${esc(sel.name)}</b><small>${esc(statusText(sel))}</small>`;
      if (!sel.content) h += `<p>${L('यह किताब जल्द आएगी।', 'This book is coming soon.')}</p>`;
      else if (sel.content.state === 'partial') h += sel.content.chaptersList.map(c =>
        `<button class="gb-chrow" data-c10-chapter="${esc(c.file)}" data-c10-title="${esc(c.title)}"><span><b>${esc(c.title)}</b></span><span class="gb-qn">${(c.questions || 0).toLocaleString('en-IN')} ${L('प्रश्न', 'Q')} ›</span></button>`).join('');
      h += `</div>`;
    }
    if (ready.length) h += `<div class="c10-note">ℹ️ ${L('अभी सभी series में एक जैसी सामग्री है — चारों series वही किताब खोलती हैं।', 'All series have the same content for now — all four open the same book.')}</div><div class="c10-grid">${cards(ready)}</div>`;
    if (soon.length) h += `<button class="c10-toggle" data-c10-toggle aria-expanded="${state.showSoon}">
      ${L('जल्द आने वाली किताबें', 'Coming soon')} (${soon.length})</button>${state.showSoon ? `<div class="c10-grid">${cards(soon)}</div>` : ''}`;
    if (openFilter) h += `<div class="c10-sheetwrap" data-c10-sheetwrap>
      <div class="c10-sheet" role="dialog" aria-modal="true" aria-label="${esc(openFilter.label)}">
        <div class="c10-sheethead"><b>${esc(openFilter.label)}</b>
          <button class="c10-sheetclose" data-c10-close aria-label="${L('बंद करें', 'Close')}">✕</button></div>
        <div class="c10-sheetopts">${openFilter.options.map(o =>
          `<button class="c10-sheetopt${state[openFilter.id] === o.id ? ' on' : ''}" data-c10-${openFilter.id}="${o.id}" aria-pressed="${state[openFilter.id] === o.id}">
            <span>${esc(o.label)}</span><span class="c10-count">${o.count}</span>${state[openFilter.id] === o.id ? '<span class="c10-check">✓</span>' : ''}</button>`).join('')}
        </div></div></div>`;
    root.innerHTML = h;
    wire(root);
  }
  function wire(root) {
    const { views, state } = ROOTS.get(root);
    ['subject', 'cat', 'series'].forEach(group => root.querySelectorAll('[data-c10-' + group + ']').forEach(el =>
      el.addEventListener('click', () => { state[group] = el.dataset['c10' + group[0].toUpperCase() + group.slice(1)]; state.selected = null; state.showSoon = false; state.openFilter = null; render(root); })));
    root.querySelectorAll('[data-c10-filter]').forEach(el => el.addEventListener('click', () => {
      state.openFilter = state.openFilter === el.dataset.c10Filter ? null : el.dataset.c10Filter; render(root);
    }));
    root.querySelector('[data-c10-close]')?.addEventListener('click', () => { state.openFilter = null; render(root); });
    root.querySelector('[data-c10-sheetwrap]')?.addEventListener('click', e => {
      if (e.target === e.currentTarget) { state.openFilter = null; render(root); }
    });
    root.querySelector('[data-c10-reset]')?.addEventListener('click', () => {
      state.cat = 'all'; state.series = 'all'; state.selected = null; state.showSoon = false; state.openFilter = null; render(root);
    });
    if (!root.dataset.c10Keys) {
      root.dataset.c10Keys = '1';
      root.addEventListener('keydown', e => {
        const st = ROOTS.get(root)?.state;
        if (e.key === 'Escape' && st && st.openFilter) { st.openFilter = null; render(root); }
      });
    }
    root.querySelector('[data-c10-toggle]')?.addEventListener('click', () => { state.showSoon = !state.showSoon; state.selected = null; render(root); });
    root.querySelectorAll('[data-c10-follow]').forEach(el => el.addEventListener('click', () => {
      const id = el.dataset.c10Follow, cur = ls('gradovia-c10-followed', []) || [];
      lsSet('gradovia-c10-followed', cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]);
      render(root);
    }));
    root.querySelectorAll('[data-c10-open]').forEach(el => el.addEventListener('click', () => {
      const v = views.find(x => x.id === el.dataset.c10Open); if (!v) return;
      if (v.content && v.content.state === 'ready') { lsSet('gradovia-shelf-last', { file: v.content.file, ts: Date.now() }); CTX.open(v.content.file, v.name); return; }
      state.selected = v.id; render(root);
      const d = root.querySelector('[data-c10-detail]'); if (d && d.scrollIntoView) d.scrollIntoView({ block: 'nearest' });
    }));
    root.querySelectorAll('[data-c10-chapter]').forEach(el => el.addEventListener('click', () => {
      const file = el.dataset.c10Chapter, m = file.match(/ch(\d+)/);
      if (m) { const k = 'gradovia-resume-gradovia-bseb10-sci-' + m[1] + '-v1-1', cur = ls(k, 0);
        if (!(typeof cur === 'number' && cur >= 3)) lsSet(k, 3); }
      lsSet('gradovia-shelf-last', { file, ts: Date.now() });
      CTX.open(file, el.dataset.c10Title);
    }));
  }
  return {
    panel(catalog, ctx, initialSlug, qual) {
      if (qual !== 'class-10') return '';
      CTX = ctx;
      const subj = SUBJECTS.find(s => s.slugs.includes(initialSlug)) || SUBJECTS[0];
      const id = 'c10' + Math.random().toString(36).slice(2, 9);
      if (!LAST || LAST.slug !== initialSlug) LAST = { slug: initialSlug, state: { subject: subj.id, cat: 'all', series: 'all', selected: null, showSoon: false, openFilter: null } };
      PENDING[id] = { views: buildViews(catalog || []), state: LAST.state };
      return '<div data-c10-root="' + id + '"></div>';
    },
    mount(scopeEl) {
      if (!scopeEl) return;
      scopeEl.querySelectorAll('[data-c10-root]').forEach(root => {
        const data = PENDING[root.dataset.c10Root];
        if (data) { ROOTS.set(root, data); delete PENDING[root.dataset.c10Root]; render(root); }
      });
    },
    _views: buildViews,
  };
})();
