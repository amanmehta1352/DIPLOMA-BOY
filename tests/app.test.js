// Gradovia Academy v4: Dashboard file is the app; the student picks a level and sees only that level's content. Run: node tests/app.test.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), SHOTS = path.join(__dirname, 'shots');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const sstFile = '/library/railway-maths/bseb10-l1-sst-v1.0.html';
let sstUnavailable = false;
const srv = http.createServer((q, r) => {
  const requestPath = decodeURIComponent(q.url.split('?')[0]);
  if (sstUnavailable && requestPath === sstFile) {
    r.writeHead(503);
    return r.end();
  }
  let f = path.join(ROOT, requestPath); if (f.endsWith('/') || f.endsWith(path.sep)) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
const ok = [];
const check = (name, passed) => {
  if (!passed) throw new Error(name);
  ok.push(name);
};
let browser;
let stage = 'launch';
function checkpoint(name) {
  stage = name;
  console.log(`App flow: ${name}`);
}
function within(operation, ms, name) {
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${name} timed out after ${ms} ms`)), ms);
  });
  return Promise.race([operation, deadline]).finally(() => clearTimeout(timer));
}
function closeServer() {
  srv.close();
  srv.closeAllConnections();
}
const watchdog = setTimeout(() => {
  console.error(`App flow timed out after 5 minutes (${stage})`);
  closeServer();
  process.exit(1);
}, 5 * 60_000);
(async () => {
  await new Promise((resolve, reject) => srv.once('error', reject).listen(0, '127.0.0.1', resolve)); const URL = 'http://127.0.0.1:' + srv.address().port + '/';
  fs.mkdirSync(SHOTS, { recursive: true });
  check('index and next ship the same application', fs.readFileSync(path.join(ROOT, 'index.html')).equals(fs.readFileSync(path.join(ROOT, 'next.html'))));
  { // single source of truth: book sizes live in catalog.json and must match the files (run tools/sync_catalog_bytes.py)
    const lib = path.join(ROOT, 'library', 'railway-maths');
    const stale = JSON.parse(fs.readFileSync(path.join(lib, 'catalog.json'), 'utf8')).filter(e => e.bytes !== fs.statSync(path.join(lib, e.file)).size).map(e => e.file);
    check('catalog.json sizes match every book file' + (stale.length ? ': ' + stale.slice(0, 3).join(', ') : ''), !stale.length);
  }
  const b = browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [], reqs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('request', q => reqs.push(q.url()));
  checkpoint('first-run setup and library');
  await p.goto(URL);
  await p.waitForSelector('#suNext');

  // First run: the level picker opens; nothing level-specific is shown before a choice
  // First run: the student setup opens (one course, many exams); the old level picker is still reachable
  check('first run opens the student setup', await p.isVisible('#setupModal.active'));
  check('setup knows the full course names', await p.evaluate(() => !!setupQual('diploma-mechanical') && setupQual('diploma-mechanical').hi.includes('मैकेनिकल') && SETUP_CFG.quals.length >= 40));
  // Content now on the server: Class XI (PCM/PCB) chapter books + Railway Maths PYQ books. Older content was removed on purpose.
  // Setup: Class 11-12 PCM, class 11, my course only
  const nx1 = async () => { await p.click('#suNext'); await p.waitForTimeout(400); };
  await nx1(); await nx1(); await p.click('[data-cat=school]'); await nx1(); await p.click('[data-qual="class-11-12-pcm"]'); await nx1();
  await p.click('[data-stage="11"]'); await nx1(); await nx1(); await nx1(); await p.waitForTimeout(5000);
  check('Class 11 PCM setup maps to class_11_12_sci', await p.evaluate(() => DB.level === 'class_11_12_sci' || (DB.setup || {}).qual === 'class-11-12-pcm'));

  check('setup opens the library', await p.isVisible('#library-view'));
  await p.click('.nav-item[data-view=dashboard]');

  // Dashboard: no invented numbers, no buddies / peers / toppers
  const dash = await p.textContent('#dashboard-view');
  check('dashboard renders (Hindi by default)', /मिशन कंट्रोल/.test(dash));
  const dashboardBrand = await p.innerText('#dashboard-view .gradovia-brand');
  check('dashboard displays the approved brand name', dashboardBrand === 'Gradovia Academy');
  const localizedDashboard = (await p.innerText('#dashboard-view')).replace(dashboardBrand, '').replace('(PCM)', '');   // PCM is part of the course's official name
  check('Hindi mode: no English dashboard copy outside the brand name', !/[A-Za-z]{3,}/.test(localizedDashboard));
  check('mission card comes before the time card', dash.indexOf('आज का मिशन') > -1 && dash.indexOf('आज का मिशन') < dash.indexOf('आईना →'));
  check('no dummy name', !/Rahul|Aman|Priya|Topper|buddy|Buddies|rank #/i.test(dash));
  check('real status bar', !/9:41/.test(await p.content()));
  check('fresh user starts at zero XP', /⭐ 0/.test(dash));
  await p.screenshot({ path: path.join(SHOTS, 'v4-1-dashboard.png') });

  // Library: Class XI subject -> shelf of 5 books (covers) -> chapter list -> reader with the 5-book strip
  await p.click('.nav-item[data-view=library]'); await p.waitForTimeout(1500);
  const books = await p.$$eval('#appGrid .app-icon:not(.soon)', e => e.map(x => x.textContent.trim()));
  check('Class 11 PCM library: Physics, Chemistry, Maths open', books.length === 3 && /भौतिकी/.test(books[0]) && books.some(x => /रसायन/.test(x)) && books.some(x => /गणित/.test(x)));
  check('subject opens as a shelf of 5 book covers', (await p.$$eval('#chapterList .xi-bk', e => e.length)) === 5);
  await p.screenshot({ path: path.join(SHOTS, 'v4-2-library.png') });
  await p.click('#chapterList .xi-bk >> nth=1'); await p.waitForTimeout(600);
  const nCh = await p.$$eval('#chapterList [data-ch]', e => e.length);
  check('book opens its chapter list', nCh >= 10);
  await p.screenshot({ path: path.join(SHOTS, 'v4-2b-chapters.png') });
  await p.click('#chapterList [data-ch] >> nth=0'); await p.waitForTimeout(7000);
  const fr = p.frame({ url: /school-reader\.html/ });
  check('chapter opens in the Class XI reader', !!fr);
  if (fr) {
    await fr.waitForSelector('#tabs button', { timeout: 20000 }).catch(() => {});
    check('reader shows the 5 books as a horizontal strip', (await fr.$$eval('#tabs button', e => e.length)) === 5);
    check('reader opens the book chosen on the shelf', (await fr.getAttribute('#tabs button.on', 'data-i')) === '1');
    await fr.click('#tabs button >> nth=2'); await p.waitForTimeout(800);
    check('strip switches the book and the app remembers it', (await fr.getAttribute('#tabs button.on', 'data-i')) === '2' && await p.evaluate(() => DB.xiTab === 2));
  }
  await p.screenshot({ path: path.join(SHOTS, 'v4-3-xi-reader.png') });
  await p.click('#backToLib'); await p.waitForTimeout(800);
  check('back returns to library', await p.isVisible('#library-view.active'));

  // Study time from the day log (book + focus)
  await p.evaluate(() => { DB.chapters['test:1'] = { secs: 300, first: Date.now() - 864e6, last: Date.now() - 864e6, read: true, lastRev: Date.now() - 864e6 };
    DB.days[ymd()] = { t: { book: 1500, focus: 600, idle: 300, dashboard: 120 }, fs: 1, qc: 0, qt: 0 }; saveState(); });

  // Mirror + dashboard with real numbers
  await p.click('.nav-item[data-view=mirror]'); await p.waitForTimeout(500);
  check('mirror study = book + focus', (await p.textContent('#mirrorStudy')).trim() === '35 मि.');
  await p.screenshot({ path: path.join(SHOTS, 'v4-8-mirror.png') });
  await p.click('.nav-item[data-view=dashboard]'); await p.waitForTimeout(800);
  check('dashboard XP real (35 study minutes)', /⭐ 35/.test(await p.textContent('#dashboard-view')));
  await p.evaluate(() => document.querySelectorAll('.reveal').forEach(e => e.classList.add('visible'))); await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(SHOTS, 'v4-9-dashboard-used.png'), fullPage: true });

  // Settings profile
  await p.click('#settingsBtn'); await p.waitForTimeout(400);
  await p.fill('#profName', 'Aman'); await p.dispatchEvent('#profName', 'change');
  await p.fill('#profExam', '2027-03-01'); await p.dispatchEvent('#profExam', 'change');
  await p.screenshot({ path: path.join(SHOTS, 'v4-10-settings.png') });
  await p.click('#settingsClose'); await p.waitForTimeout(400);
  check('name + exam date used', /Aman/.test(await p.textContent('#dashboard-view .dash-header')) && /परीक्षा में \d+ दिन|days to exam/.test(await p.textContent('#dashboard-view .dash-header')));

  // English mode: whole interface English; the book keeps its own language buttons
  await p.evaluate(() => { Settings.lang = 'en'; Settings.save(); applySettings(); rerenderAll(); }); await p.waitForTimeout(500);
  const enText = await p.innerText('#dashboard-view');
  check('English mode: no Hindi on dashboard', !/[\u0900-\u097F]/.test(enText) && /MISSION CONTROL/.test(enText));
  check('English mode: nav in English', /Library/.test(await p.innerText('#bottomNav')));
  check('only two interface languages', (await p.$$eval('.lang-opt', e => e.map(x => x.dataset.lang).join())) === 'hi,en');
  await p.screenshot({ path: path.join(SHOTS, 'v4-11-dashboard-english.png') });

  checkpoint('cloud backup and reader features');
  // Cloud backup (server mocked: nothing is written to the real database during tests)
  const store = {}; let saved = null;
  await p.route('**/rest/v1/rpc/progress_save', async r => { const b = JSON.parse(r.request().postData()); saved = b; store[b.p_code.replace(/[^A-Z0-9]/gi, '').toUpperCase()] = b.p_data;
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(new Date().toISOString()) }); });
  await p.route('**/rest/v1/rpc/progress_load', async r => { const b = JSON.parse(r.request().postData()); const d = store[b.p_code];
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d ? { data: d, updated_at: new Date().toISOString() } : null) }); });
  await p.click('#settingsBtn'); await p.waitForTimeout(400);
  check('backup off by default', await p.isVisible('[data-bk=on]'));
  await p.click('[data-bk=on]'); await p.waitForTimeout(800);
  const code = (await p.textContent('#bkCode')).trim();
  check('backup code shown (20 chars)', /^[A-Z2-9]{4}(-[A-Z2-9]{4}){4}$/.test(code));
  check('backup sent without the name', !!saved && !('name' in saved.p_data) && !!saved.p_data.chapters['test:1']);
  await p.evaluate(() => document.getElementById('backupBox').scrollIntoView()); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(SHOTS, 'v4-12-backup.png') });
  await p.click('[data-bk=erase]'); await p.click('[data-bk=erase2]'); await p.waitForTimeout(600);
  check('erase clears this phone', await p.evaluate(() => Object.keys(DB.chapters).length === 0 && DB.name === ''));
  await p.click('[data-bk=restore]'); await p.fill('#bkInput', code.toLowerCase()); await p.click('[data-bk=find]'); await p.waitForTimeout(500);
  await p.click('[data-bk=apply]'); await p.waitForTimeout(1200);
  check('restore brings progress back', await p.evaluate(() => !!(DB.chapters['test:1'] || {}).read && DB.days[ymd()].t.book === 1500));
  await p.click('#settingsClose'); await p.waitForTimeout(300);


  // Old question bank never requested
  check('no question-bank requests', !reqs.some(u => /\/rest\/v1\/(atoms|questions|pyq|practice|mock|papers)/.test(u)));
  check('no horizontal overflow', !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)));
  check('no page errors', errs.length === 0);

  // Robot drafts: a wrong review code shows nothing (drafts are only for the owner)
  const pr = await ctx.newPage(); await pr.goto(URL + 'level-book.html?l=govt_technical&s=maths&ch=1&review=WRONGCODEWRONGCODEWRONG'); await pr.waitForTimeout(4000);
  check('wrong review code shows no draft', (await pr.$$eval('.lb-review', e => e.length)) === 0 && (await pr.$$eval('.lb-mcq', e => e.length)) === 0);
  await pr.close();
  // Step-by-step solutions page (owner's masterclass format) from server data; unsafe html is removed
  const B2 = (e, h) => ({en: e, hi: h}), stp = h => ({en: 'Step.', hi: 'कदम।', html: h});
  const sol = {topic: {key: 'e', ...B2('Election', 'चुनाव')}, type: {key: 't', ...B2('Two', 'दो')}, q: B2('Q 60%', 'सवाल 60%'),
    methods: [{key: 'a', primary: true, name: B2('Base-100', 'Base-100'), steps: [stp('<div class="arr">➔</div> 20% <img src=x onerror="window.HACK=1">'), stp('<span class="rough-circle">6000</span>')], answer: {...B2('6000', '6000'), value: 6000}},
              {key: 'b', primary: true, name: B2('Fraction', 'भिन्न'), steps: [stp('1/5'), stp('<span class="rough-circle">6000</span>')], answer: {...B2('6000', '6000'), value: 6000}}],
    quiz: {q: B2('q', 'q'), options: [B2('a', 'क'), B2('b', 'ख'), B2('c', 'ग')], answer: 1}};
  const ps = await ctx.newPage(); const serr = []; ps.on('pageerror', e => serr.push(e.message));
  await ps.route('**/rest/v1/rpc/get_chapter_solutions', r => r.fulfill({json: [{slot: 1, data: sol}]}));
  await ps.goto(URL + 'solve.html?l=govt_technical&ch=1'); await ps.waitForTimeout(1500);
  check('solutions page: 2 method tabs', (await ps.$$eval('.m-tab', e => e.length)) === 2);
  await ps.click('#next-btn'); await ps.click('#next-btn'); await ps.waitForTimeout(400);
  check('solutions page: steps reveal one by one, answer shown', (await ps.$$eval('.math-step.visible', e => e.length)) === 2 && await ps.isVisible('#ans-box'));
  check('solutions page: unsafe html removed', (await ps.$$eval('.math-step img', e => e.length)) === 0 && !(await ps.evaluate(() => window.HACK)) && serr.length === 0);
  await ps.goto(URL + 'solve.html?l=govt_technical&ch=1&cn=Percentage'); await ps.waitForTimeout(1500);
  check('Percentage: the masterclass questions stay (slider + 5 methods) and server topics are added', (await ps.$$eval('.topic-tab', e => e.map(x => x.textContent).join('|'))) === 'Income & Exp|Election|Price/Cons|चुनाव' && (await ps.$$eval('.m-tab', e => e.length)) === 5 && await ps.isVisible('#slider-box'));
  await ps.close();
  // ---- Robot-written chapter book (auto-approved): students get the full book, not the 4 atoms ----
  { const pb = await ctx.newPage(); const berr = []; pb.on('pageerror', e => berr.push(e.message));
    const book = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'chapter_book.json'), 'utf8'));
    await pb.route('**/rest/v1/rpc/get_level_book_ids*', r => r.fulfill({ json: [1] }));
    await pb.route('**/rest/v1/rpc/get_chapter_book*', r => r.fulfill({ json: book }));
    // the old Class 9-10 catalog was removed from the server, so the catalog is mocked too
    await pb.route('**/rest/v1/rpc/get_level_catalog*', r => r.fulfill({ json: [{ slug: 'maths', hi: 'गणित', en: 'Maths', chapters: [{ id: 1, n: 1, hi: 'प्रतिशत', en: 'Percentage' }] }] }));
    const firstNote = (book.data.notes[0] || {}).title || '';
    await pb.goto(URL + 'level-book.html?l=class_9_10&s=maths&ch=1&tab=reader&ui=hi');
    await pb.waitForFunction(t => (document.querySelector('#readerContent') || {}).innerText?.includes(t), firstNote, { timeout: 20000 }).catch(() => {});
    const txt = await pb.innerText('#readerContent').catch(() => '');
    check('approved robot book opens for students (notes from the book)', firstNote.length > 0 && txt.includes(firstNote));
    check('approved robot book: no page errors', berr.length === 0);
    await pb.close(); }
  checkpoint('diploma setup and desktop library');
  // ---- Student setup: Diploma in Mechanical + SSC JE + RRB Group D -> grouped, filtered library ----
  { const c2 = await b.newContext({ viewport: { width: 390, height: 844 } }); const ps2 = await c2.newPage(); const serr2 = []; ps2.on('pageerror', e => serr2.push(e.message));
    await ps2.goto(URL); await ps2.waitForSelector('#suNext');
    const nx = async () => { await ps2.click('#suNext'); await ps2.waitForTimeout(300); };
    await nx(); await nx(); await ps2.click('[data-cat=diploma]'); await nx(); await ps2.click('[data-qual=diploma-mechanical]'); await nx();
    await ps2.click('[data-stage="3"]'); await nx();
    check('setup lists technical and non-technical exams', (await ps2.innerText('#setupBody')).includes('तकनीकी परीक्षाएँ') && await ps2.isVisible('[data-exam="ssc-je"]') && await ps2.isVisible('[data-exam="rrb-group-d"]'));
    check('setup does not offer exams a mechanical diploma cannot take', !(await ps2.$('[data-exam="neet-ug"]')) && !(await ps2.$('[data-exam="ibps-po"]')));
    await ps2.click('[data-exam="ssc-je"]'); await ps2.click('[data-exam="rrb-group-d"]'); await nx(); await nx(); await ps2.waitForTimeout(5000);
    await ps2.click('.nav-item[data-view=library]'); await ps2.waitForTimeout(1500);
    const lib = await ps2.innerText('#appGrid');
    check('library grouped technical / non-technical', lib.includes('तकनीकी (आपकी ब्रांच') && lib.includes('गैर-तकनीकी'));
    // the course syllabus itself has a basic-electrical lab, so check the exam shelves' subjects, not the text
    const shelfSubj = await ps2.evaluate(() => BOOKS.filter(b => !b.course && b.subject).map(b => b.subject.slug));
    check('mechanical shown subject-wise, no civil / electrical', /थर्मल इंजीनियरिंग/.test(lib) && !shelfSubj.some(x => x === 'civil-engineering' || x === 'electrical-engineering'));
    // strict level rule (12 Dec 2026): a semester-3 student sees only semester 3 — no chips/books for other semesters
    check('my course: only semester 3 subjects shown, locked ones marked', lib.includes('मेरा कोर्स') && /सेमेस्टर 3/.test(lib) && !(await ps2.$('[data-stg]')) &&
      await ps2.evaluate(() => BOOKS.filter(b => b.course).every(b => b.stage === '3' || b.stage === 'all')));
    check('strict level: Diploma student gets no Railway Science discovery shelf or other-exam books', await ps2.evaluate(() =>
      scienceDiscoverPanel(BOOKS.find(b => !b.course)) === '' && BOOKS.every(b => RailwayMaths.books(b, DB.setup, DB.exam).every(x => x.own))));
    await ps2.click('[data-exf="RRB Group D"]'); await ps2.waitForTimeout(600);
    check('exam filter shows only that exam\'s subjects', !(await ps2.innerText('#appGrid')).includes('थर्मल इंजीनियरिंग'));
    await ps2.click('[data-exf=""]'); await ps2.waitForTimeout(400); await ps2.locator('.app-icon', { hasText: 'थर्मल' }).first().click(); await ps2.waitForTimeout(600);
    // content for this subject was removed (2026-12 cleanup): it shows as locked, with no study modes
    check('subject without content is locked, no study modes', (await ps2.$$eval('.lib-mode', e => e.length)) === 0 && /तैयार हो रहे हैं/.test(await ps2.innerText('#chapterList')));
    await ps2.screenshot({ path: path.join(SHOTS, 'v5-setup-library.png') });
    check('setup flow: no page errors', serr2.length === 0);
    // reopening the app after setup used to crash at the first paint (SETUP_CFG read before it was declared)
    await ps2.reload(); await ps2.waitForTimeout(5000);
    check('reopen after setup: no page errors, books load', serr2.length === 0 && await ps2.evaluate(() => BOOKS.length > 0 && !!SETUP_CFG));
    // editions: a subject can hold several books (app book + owner-made books in a style); students never see the "+" or drafts
    await ps2.click('.nav-item[data-view=library]'); await ps2.waitForTimeout(800);
    const edUi = await ps2.evaluate(() => { const shown = [...document.querySelectorAll('#appGrid .app-icon')].map(e => e.dataset.book);   // a book on screen, else renderLibrary picks another
      const bk = BOOKS.find(b => shown.includes(b.id) && /thermal/.test(b.id));   // a subject with no app book yet: its first edition opens LIB.sel = bk.id;
      EDS = { [bk.id]: [{ id: 901, key: bk.id, style: 'exam', hi: 'परीक्षा शैली · 1', en: 'Exam focus · 1', chapters: [{ n: 1, hi: 'MCQ सेट', en: 'MCQ set' }] }] };
      EDS_STAMP = BOOKS.filter(b => b.owned).map(b => b.id).slice(0, 300).join('|'); const ic = document.querySelector('#appGrid .app-icon[data-book="' + bk.id + '"]'); if (ic) ic.click(); else renderLibrary();
      const cards = document.querySelectorAll('#chapterList .ed-card').length, add = !!document.querySelector('[data-edadd]');
      const c901 = document.querySelector('[data-edsel="901"]'); if (!c901) return { cards, add, rows: -1, dbg: (bk && bk.id) + ' | ' + document.getElementById('chapterList').innerText.slice(0, 200) }; c901.click();
      return { cards, add, rows: document.querySelectorAll('#chapterList [data-edch]').length }; });
    if (edUi.dbg) console.log('editions debug:', edUi.dbg);
    check('editions: subject shows its books, student gets no add button', edUi.cards >= 1 && !edUi.add && edUi.rows === 1);
    // desktop: sidebar navigation and the library in two panes
    await ps2.setViewportSize({ width: 1366, height: 800 }); await ps2.waitForTimeout(500);
    const desk = await ps2.evaluate(() => { const nav = document.getElementById('bottomNav').getBoundingClientRect(), cl = document.getElementById('chapterList').getBoundingClientRect(), g = document.getElementById('appGrid').getBoundingClientRect();
      return { navLeft: nav.left < 40 && nav.height > 500, twoPane: cl.left > g.right - 1, noHScroll: document.documentElement.scrollWidth <= innerWidth }; });
    check('desktop: sidebar nav, library in two panes, no sideways scroll', desk.navLeft && desk.twoPane && desk.noHScroll);
    await ps2.screenshot({ path: path.join(SHOTS, 'v6-desktop-library.png') });
    await ps2.setViewportSize({ width: 390, height: 844 }); await ps2.waitForTimeout(300);
    // broad subjects are one book with sections, not several books; every chapter of a course sits in one semester only
    check('general awareness / general science: one book each', await ps2.evaluate(() => ['general-awareness', 'general-science'].every(s => BOOKS.filter(b => !b.course && b.subject && b.subject.slug === s).length <= 1)));
    check('my course: no chapter in two semesters', await ps2.evaluate(() => { const seen = {}; return BOOKS.filter(b => b.course && b.kind === 'atoms').every(b => b.chapters.every(c => { const k = c.n; if (seen[k] && seen[k] !== b.stage) return false; seen[k] = b.stage; return true; })); }));
    await c2.close(); }
  checkpoint('post and state eligibility');
  // The setup configuration must keep genuine recruitment families and apply Bihar's rule in both the picker and restored profiles.
  const targets = await p.evaluate(() => {
    const get = (q, state) => RailwayMaths.eligibleTargets(setupQual(q), 'passed', state).map(e => e.target);
    const restored = state => setupPlan({ qual: 'class-10', status: 'passed', course: false, state,
      exams: ['police-constable', 'rrb-ntpc', 'rrb-group-d'] }).flatMap(shelf => shelf.tags.map(tag => tag.target));
    return {
      class10: get('class-10'), class10Pass: get('class-10-pass'), class12Bihar: get('class-12-pass', 'BR'),
      bihar: get('class-10-pass', 'BR'), tamilNadu: get('class-10-pass', 'TN'),
      iti: get('iti-mechanical'), copa: get('iti-copa'), mechanical: get('diploma-mechanical'),
      civil: get('diploma-civil'), deled: get('diploma-deled'), dsssb: targetName(setupQual('diploma-deled'), 'dsssb').en,
      dsssbFamily: SETUP_CFG.families.dsssb.en,
      restoredBihar: restored('BR'), restoredTamilNadu: restored('TN'),
    };
  });
  const matric = ['rrb-group-d', 'rpf-constable', 'ssc-gd', 'ssc-mts', 'agniveer-army'];
  check('Class 10 keeps matriculation exams and the state police family, without higher railway variants',
    [targets.class10, targets.class10Pass].every(goals => [...matric, 'police-constable'].every(t => goals.includes(t)) &&
      ['rrb-alp', 'rrb-ntpc-undergraduate', 'rrb-ministerial-isolated'].every(t => !goals.includes(t))));
  check('Bihar blocks Class 10-only constable goals, Tamil Nadu keeps them, and Bihar Class 12 stays eligible',
    !targets.bihar.includes('police-constable') && targets.tamilNadu.includes('police-constable') &&
    ['police-constable', 'rrb-ntpc-undergraduate'].every(t => targets.class12Bihar.includes(t)) &&
    !targets.class12Bihar.includes('rrb-ntpc-graduate'));
  check('restored Class 10 profiles apply their own state and keep Group D',
    targets.restoredBihar.includes('rrb-group-d') && !targets.restoredBihar.includes('police-constable') &&
    ['rrb-group-d', 'police-constable'].every(t => targets.restoredTamilNadu.includes(t)) &&
    ![...targets.restoredBihar, ...targets.restoredTamilNadu].includes('rrb-ntpc-undergraduate'));
  const postDependent = ['fci', 'state-ssc', 'state-uniformed', 'state-patwari', 'court-clerk',
    'lic-assistant', 'deled-entrance', 'nchm-jee', 'rrb-ministerial-isolated'];
  check('engineering diplomas offer the existing post-dependent goals again',
    [targets.mechanical, targets.civil].every(goals => [...postDependent, 'aai-je'].every(t => goals.includes(t))));
  check('Class 12 and D.El.Ed. keep the original DSSSB family and post-dependent goals',
    [targets.class12Bihar, targets.deled].every(goals => [...postDependent, 'dsssb'].every(t => goals.includes(t))) &&
    targets.dsssb === targets.dsssbFamily);
  check('Class 10 pass retains the configured state SSC, FCI and state uniformed recruitment families',
    ['state-ssc', 'fci', 'state-uniformed'].every(t => targets.class10Pass.includes(t)));
  check('ALP goals stay available for matching ITI trades and engineering diploma branches',
    [targets.iti, targets.mechanical].every(goals => goals.includes('rrb-alp')) &&
    [targets.copa, targets.civil].every(goals => !goals.includes('rrb-alp')));

  const statePicker = await b.newPage();
  await statePicker.goto(URL);
  await statePicker.click('#suNext');
  await statePicker.click('#suNext');
  await statePicker.click('[data-cat=school]');
  await statePicker.click('#suNext');
  await statePicker.click('[data-qual=class-10-pass]');
  await statePicker.click('#suNext');
  const constable = statePicker.locator('[data-exam=police-constable]');
  await constable.click();
  await statePicker.selectOption('#suState', 'BR');
  check('choosing Bihar hides and clears the Class 10-pass police goal', await constable.count() === 0 &&
    await statePicker.evaluate(() => !W.exams.has('police-constable')));
  await statePicker.selectOption('#suState', 'TN');
  check('choosing Tamil Nadu offers the police goal again with the recruitment notice guidance',
    /तमिलनाडु/.test(await constable.innerText()) && /पात्रता पद और राज्य पर निर्भर है/.test(await statePicker.innerText('#setupBody')));
  await statePicker.close();

  checkpoint('Class 9 and Class 10 libraries');
  // Both school courses use the same RPC level but only Class 10 has Bihar Board books.
  for (const [entry, grade] of [['index.html', 9], ['index.html', 10], ['next.html', 9], ['next.html', 10]]) {
    const school = await b.newPage({ viewport: { width: 393, height: 844 } });
    await school.goto(URL + entry);
    const next = () => school.click('#suNext');
    await next(); await next(); await school.click('[data-cat=school]'); await next();
    await school.click(`[data-qual=class-${grade}]`); await next();
    if (grade === 10) await next();
    await next(); await next();
    await school.click('.nav-item[data-view=library]');
    await school.waitForSelector('#appGrid [data-book]');
    if (grade === 9) {
      check(`${entry}: no locked subject is automatically selected`, await school.locator('#appGrid .app-icon.sel.soon').count() === 0);
      await school.locator('#appGrid [data-book]').first().click();
      check(`${entry}: Class 9 subjects show a coming-soon state`, /जल्द आ रहा है/.test(await school.innerText('#chapterList')));
      check(`${entry}: Class 9 library excludes Class 10`, !/कक्षा 10|class 10/i.test(await school.innerText('#library-view')) &&
        await school.evaluate(() => BOOKS.every(book => RailwayMaths.books(book, DB.setup).every(item => !item.classes?.includes(10)))));
    } else {
      const subject = school.locator('#appGrid [data-book]').filter({ hasText: 'गणित' }).first();
      await subject.click();
      if (entry === 'index.html') {
        const toggle = school.locator('[data-c10-toggle]');
        check('Class 10 starts with ready cards; coming-soon views are collapsed',
          await school.locator('.c10-card:not(.c10-compact) .book-cover').count() > 0 &&
          await school.locator('.c10-compact').count() === 0 && await toggle.getAttribute('aria-expanded') === 'false' &&
          await school.evaluate(() => GradoviaClass10._views(RailwayMaths.catalog()).length === 140));
        await toggle.click();
        check('Class 10 toggle reveals the smaller coming-soon covers after the ready shelf',
          await school.locator('.c10-compact .book-cover').count() > 0 &&
          await school.evaluate(() => document.querySelector('.c10-grid').nextElementSibling.matches('[data-c10-toggle]')));
        await toggle.click();
        for (const width of [360, 393]) {
          await school.setViewportSize({ width, height: 844 });
          check(`Class 10 at ${width}px: shelf is under the subject row, subject chips horizontal, 2 filter icons in one row`, await school.evaluate(() => {
            const btns = [...document.querySelectorAll('.c10-fbtn')];
            const cards = [...document.querySelectorAll('.c10-card:not(.c10-compact) .book-cover')];
            return document.querySelector('.app-icon.sel').closest('.lib-subjects').nextElementSibling.id === 'chapterList' &&
              btns.length === 2 && new Set(btns.map(b => b.offsetTop)).size === 1 &&
              btns.every(b => b.getBoundingClientRect().right <= innerWidth) &&
              document.querySelectorAll('.c10-subchip').length === 7 && new Set([...document.querySelectorAll('.c10-subchip')].map(c => c.offsetTop)).size === 1 &&
              new Set(cards.map(card => card.offsetWidth + 'x' + card.offsetHeight)).size === 1 &&
              document.getElementById('library-view').scrollWidth <= innerWidth;
          }));
        }
        // Filter sheet: Series icon opens options with counts, picking one
        // filters the shelf and shows on the button; Reset restores all.
        await school.click('[data-c10-filter=series]');
        check('Class 10 series filter sheet lists all series with counts',
          await school.locator('.c10-sheetopt').count() === 5 &&
          /Champion Series/.test(await school.innerText('.c10-sheet')));
        await school.click('[data-c10-series=rank]');
        check('Class 10 series filter applies and shows on the icon button',
          await school.evaluate(() => [...document.querySelectorAll('[data-c10-open]')]
            .every(el => el.dataset.c10Open.includes('-rank-'))) &&
          /Rank Booster/.test(await school.innerText('[data-c10-filter=series]')));
        await school.click('[data-c10-reset]');
        check('Class 10 filter reset restores every series',
          await school.evaluate(() => new Set([...document.querySelectorAll('[data-c10-open]')]
            .map(el => el.dataset.c10Open.split('-')[1])).size > 1));
      }
      await school.locator('[data-c10-open=maths-champion-guide]').click();
      check(`${entry}: Class 10 opens its Bihar Board book`, await school.waitForSelector('iframe[src*="bseb10-l1-maths"]', { state: 'attached' }).then(Boolean));
    }
    await school.close();
  }
  checkpoint('Group D books and reader filters');
  // Open actual Group D material from the library, including the mixed-exam science reader.
  {
    const gd = await b.newContext({ viewport: { width: 393, height: 844 } });
    const page = await gd.newPage();
    await page.addInitScript(() => {
      if (!localStorage.getItem('diploma_boy_v4')) localStorage.setItem('diploma_boy_v4', JSON.stringify({
        level: 'class_9_10', setup: { qual: 'class-10', status: 'passed', course: false, exams: ['rrb-group-d'] },
      }));
    });
    await page.goto(URL);
    await page.waitForFunction(() => SERVER_OK && BOOKS.some(book => book.subject?.slug === 'maths'));
    await page.click('.nav-item[data-view=library]');
    await page.locator('#appGrid [data-book]').filter({ hasText: 'गणित' }).first().click();
    const maths = await page.locator('[data-gb-book^="whole:"]').evaluateAll(cards => cards.map(card => card.dataset.gbBook));
    // strict level rule (12 Dec 2026): only the picked exam's own book, no "same level" books of other exams
    check('Group D maths shelf offers only its own exam\'s book',
      maths.some(key => key.includes('group-d')) && maths.every(key => /group-d/.test(key)));
    const mathsBook = page.locator('[data-gb-book*="rrb-group-d-maths"]').first();
    check('Maths cards have covers and expose book details', await mathsBook.locator('.book-cover').isVisible() &&
      await page.locator('[data-gb-detail*="rrb-group-d-maths"]').isVisible());
    await mathsBook.click();
    check('whole Maths book opens directly from its cover', await page.waitForSelector('iframe[src*="rrb-group-d-maths"][src*="exam=rrb-group-d"]').then(Boolean));
    await page.click('#backToLib');
    await page.locator('#appGrid [data-book]').filter({ hasText: 'सामान्य विज्ञान' }).first().click();
    const physics = page.locator('[data-gb-book=phys]').first();
    const count = await page.evaluate(() => RailwayMaths.catalog().filter(book => book.file.startsWith('rrb-science-phys-'))
      .reduce((sum, book) => sum + book.examCounts.matric, 0));
    check('science cover shows the profile count', (await physics.innerText()).includes(`${count.toLocaleString('en-IN')} प्रश्न`));
    await physics.click();
    const file = 'rrb-science-phys-01-unit-measurement.html';
    const entry = await page.evaluate(f => RailwayMaths.catalog().find(book => book.file === f), file);
    const chapter = page.locator(`.gb-chrow[data-gb-open="${file}"]`).first();
    check('science book shows only the student\'s own exam chip', JSON.stringify(await page.locator('.gb-chips .lib-chip').allTextContents()) === '["Group D"]');
    check('science chapter row shows the own-exam count', (await chapter.innerText()).includes(`${entry.examCounts.GROUPD} प्रश्न`));
    await chapter.click();
    const frameEl = await page.waitForSelector('iframe[src*="exam=rrb-group-d"]');
    const reader = await frameEl.contentFrame();
    await reader.waitForSelector('[data-f=MINE].on');
    const first = await reader.evaluate(() => {
      window.gotoQ(1);
      return Array.from({ length: 50 }, () => {
        const q = document.querySelector('.yqblk');
        const result = [q.id, q.querySelector('.ysrc').innerText];
        document.getElementById('bnext').click();
        return result;
      });
    });
    check('first 50 Group D reader questions are distinct and at the right level', new Set(first.map(x => x[0])).size === 50 &&
      first.every(([, tag]) => /group[ –-]*d|rpf constable/i.test(tag) && !/(?:JE|SSE|NTPC)/i.test(tag)));
    check('reader hides "सभी" and other exams\' chips for a Group D student', await reader.evaluate(() =>
      [...document.querySelectorAll('.yflt[data-f]')].filter(x => getComputedStyle(x).display !== 'none').map(x => x.dataset.f).join() === 'MINE'));
    await page.reload();
    await page.waitForFunction(() => SERVER_OK && BOOKS.length);
    await page.click('.nav-item[data-view=library]');
    check('the selected subject and chapter list survive a reload',
      /सामान्य विज्ञान/.test(await page.locator('#appGrid .app-icon.sel').innerText()) && await chapter.isVisible());
    checkpoint('register offline service worker');
    await within(page.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); }),
      15_000, 'Registering the service worker');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15_000 });
    const swVersion = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
    check(`service worker installs the ${swVersion} app shell with reader assets`, await within(page.evaluate(async v =>
      (await caches.keys()).includes('shell-' + v + '-gradovia-link') && !!await caches.match('library/railway-maths/reader-exams.js'), swVersion),
    15_000, 'Reading the offline app shell'));
    checkpoint('download and cache a science chapter');
    await within(page.evaluate(async f => {
      const book = 'library/railway-maths/' + f;
      const response = await fetch(book, { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) throw new Error(`Chapter download returned HTTP ${response.status}`);
      await response.arrayBuffer();
      while (!(await caches.match(book))) await new Promise(resolve => setTimeout(resolve, 100));
    }, file), 15_000, 'Caching the science chapter');
    await gd.setOffline(true);
    await page.goto(URL + 'library/railway-maths/' + file + '?exam=rrb-group-d', { waitUntil: 'domcontentloaded' });
    check('downloaded science book opens with the same filter offline', await page.waitForSelector('[data-f=MINE].on').then(Boolean));
    await gd.close();
  }
  checkpoint('Social Science reader retry and offline reopen');
  {
    sstUnavailable = true;
    const sst = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    try {
      const page = await sst.newPage();
      let downloads = 0;
      page.on('download', () => downloads++);
      await page.addInitScript(() => localStorage.setItem('diploma_boy_v4', JSON.stringify({
        level: 'class_9_10', setup: { qual: 'class-10', status: 'studying', course: true, exams: [] },
      })));
      await page.goto(URL);
      await page.evaluate(() => navigator.serviceWorker.register('sw.js'));
      await page.waitForFunction(() => !!navigator.serviceWorker.controller && SERVER_OK && BOOKS.length);
      await page.click('.nav-item[data-view=library]');
      await page.locator('#appGrid [data-book]').filter({ hasText: 'सामाजिक विज्ञान' }).first().click();
      const card = page.locator('[data-c10-open]').filter({ hasText: 'Social Science' }).first();
      await card.click();
      await page.locator('#readerLoadText').filter({ hasText: /नहीं खुल सकी|could not open/ }).waitFor();
      check('an unavailable book explains the failure without a retry button', await page.isVisible('#readerLoad') && await page.locator('#readerLoad button').count() === 0);
      sstUnavailable = false;
      await page.click('#backToLib');
      await card.click();
      const content = page.frameLocator('#foundationContent iframe').locator('#pg');
      check('reopening Social Science after recovery works in the reader', await content.waitFor().then(() => true));
      await page.click('#backToLib');
      await sst.setOffline(true);
      await card.click();
      check('Social Science reopens offline and never starts a file download', await content.waitFor().then(() => downloads === 0));
    } finally {
      sstUnavailable = false;
      await sst.close();
    }
  }
  checkpoint('question page layout');
  // 12 Dec 2026 (AMAN screenshot): on a short phone screen the question card scrolled inside itself and hid option d,
  // with an empty block under it. Every book: the card fits its content, all 4 options and the buttons are on screen.
  {
    const reader = await b.newPage({ viewport: { width: 390, height: 640 } });
    for (const f of ['bseb10-l1-sst-v1.0.html', 'bseb10-practice-science-v1.0.html', 'rrb-science-phys-05-heat.html', 'bseb10-pyq-science-ch01-v1.1.html']) {
      await reader.goto(URL + 'library/railway-maths/' + f);
      await reader.waitForFunction(() => typeof window.gotoQ === 'function');
      await reader.evaluate(() => window.gotoQ(5)); await reader.waitForTimeout(300);
      const m = await reader.evaluate(() => { const pg = document.querySelector('#pg'), blk = document.querySelector('.yqblk'), opts = [...blk.querySelectorAll('.yopt')];
        const lim = Math.min(pg.getBoundingClientRect().bottom, document.getElementById('nav').getBoundingClientRect().top);
        return { inner: blk.scrollHeight > blk.clientHeight + 2, optsOn: opts.length === 4 && opts.every(o => o.getBoundingClientRect().bottom <= lim),
          act: blk.querySelector('.yact').getBoundingClientRect().bottom <= lim, label: document.getElementById('pind').innerText,
          head: document.querySelector('#pg .yqcount').innerText.split('•')[0].trim() }; });
      check(`${f}: question card has no inner scroll, 4 options and buttons on a 640px screen`, !m.inner && m.optsOn && m.act);
      check(`${f}: bottom bar shows the same question number as the header`, m.label === m.head);
    }
    await reader.goto(URL + 'library/railway-maths/rrb-group-d-maths-cbt-complete-book.html');
    for (let i = 0; i < 30 && !(await reader.$('#pg .yopt')); i++) { await reader.click('#bnext'); await reader.waitForTimeout(60); }
    await reader.click('#pg .yopt >> nth=1'); await reader.click('#pg .ysolbtn'); await reader.waitForTimeout(300);
    check('whole Maths book: the inline answer is not squeezed into a one-line box', await reader.evaluate(() => { const a = document.querySelector('#pg .yans'); return !!a && a.scrollHeight <= a.clientHeight + 2 && a.clientHeight > 40; }));
    check('whole Maths book: bar shows the question number, not the page number', /प्रश्न 1 \/ \d+/.test(await reader.locator('#pind').innerText()));
    await reader.close();
  }
  checkpoint('answer record and Reset');
  { // every book: answers survive reopening, one named Reset that keeps the attempt in history
    const r = await b.newPage({ viewport: { width: 390, height: 700 } });
    await r.goto(URL + 'library/railway-maths/rrb-group-d-maths-cbt-complete-book.html');
    for (let i = 0; i < 30 && !(await r.$('#pg .yopt')); i++) { await r.click('#bnext'); await r.waitForTimeout(60); }
    await r.click('#pg .yopt >> nth=0'); await r.waitForTimeout(150); await r.reload(); await r.waitForTimeout(900);
    check('whole Maths book keeps answers after reopening', (await r.evaluate(() => GradoviaRecord.record().done)) === 1);
    check('Reset button sits in the top bar', !!(await r.$('#top #nfreset')));
    await r.click('#nfreset'); await r.click('#gaResetSheet [data-r]'); await r.click('#gaResetSheet [data-r]'); await r.waitForTimeout(1200);
    check('Reset clears answers and keeps the attempt in history', await r.evaluate(() => GradoviaRecord.record().done === 0 &&
      JSON.parse(localStorage.getItem('gradovia-history-' + GradoviaRecord.scope) || '[]').length === 1));
    await r.close();
  }
  checkpoint('Class XI progress is kept');
  { // the sandboxed Class XI chapter used to lose every save (chapters done, page, language) on close
    const xi = await b.newPage({ viewport: { width: 392, height: 780 } });
    await xi.goto(URL + 'library/school-reader.html?asset=xi-phy-03-v3&book=1&ui=hi');
    const ok = await xi.waitForFunction(() => document.getElementById('book').srcdoc.length > 1000, null, { timeout: 30000 }).then(() => true).catch(() => false);
    if (ok) {
      await xi.waitForTimeout(800);
      const inner = xi.frames().find(f => f.parentFrame() === xi.mainFrame());
      await inner.evaluate(() => localStorage.setItem('probe', '42'));
      await xi.waitForTimeout(200); await xi.reload(); await xi.waitForTimeout(2500);
      const again = xi.frames().find(f => f.parentFrame() === xi.mainFrame());
      check('Class XI chapter keeps its own saves after reopening', await again.evaluate(() => localStorage.getItem('probe')) === '42');
    } else check('Class XI chapter opens (network)', false);
    await xi.close();
  }
  checkpoint('standalone Quick Jump');
  // Check the real Quick Jump contents in the standalone reader, including a repeated-source question.
  {
    const reader = await b.newPage({ viewport: { width: 393, height: 844 } });
    await reader.goto(URL + 'library/railway-maths/rrb-science-chem-03-radioactivity-and-nuclear-energy.html');
    await reader.evaluate(() => window.jumpTo(1));
    check('student contents omit the internal research note', !/शोध चल रहा|Research on/.test(await reader.locator('#pg').innerText()));
    await reader.evaluate(() => window.jumpTo(2));
    const labels = await reader.locator('#jumpch option').allTextContents();
    check('Quick Jump uses one actual chapter count with complete punctuation',
      labels.length === 1 && labels[0] === 'Chem-03 — Radioactivity and Nuclear Energy (15)');
    await reader.locator('#jumpnum').fill('14');
    await reader.evaluate(() => window.jumpGo());
    const message = await reader.locator('#jumpmsg').innerText();
    check('a repeated-source question points to the existing chapter and number in simple Hindi',
      message.includes('Chem-02 अध्याय में है (प्रश्न 1946)') && !/v1\.3|removed|verified/i.test(message));
    await reader.close();
  }
  checkpoint('close browser and server');
})().finally(async () => {
  closeServer();
  try {
    if (browser) await within(browser.close(), 5_000, 'Closing the browser');
  } finally {
    clearTimeout(watchdog);
  }
}).then(() => console.log('PASS', ok.length, ok.join(' | ')))
  .catch(error => { console.error(`App flow failed (${stage})`, error); process.exit(1); });
