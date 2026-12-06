/* Gradovia Academy Control Room (S4 skeleton). Read-only: draws status.json written by the Health Robot.
   Several apps: add an entry to apps.json. No secret in this page. */
'use strict';
const FALLBACK = { apps: [{ id: 'diploma-boy', name: 'Gradovia Academy', icon: '🎓', repo: 'amanmehta1352/DIPLOMA-BOY',
  status_base: 'https://raw.githubusercontent.com/amanmehta1352/DIPLOMA-BOY/status/', site: 'https://amanmehta1352.github.io/DIPLOMA-BOY/', workflows: {} }] };
const S = { apps: [], app: null, status: null, hist: [], route: 'overview', err: '' };
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => (v === null || v === undefined || v === '') ? '—' : (typeof v === 'number' ? v.toLocaleString('en-IN') : esc(v));
const DOT = { ok: '🟢', warn: '🟡', bad: '🔴' };
const HEAD = { ok: ['सब ठीक है', 'कोई लाल निशान नहीं'], warn: ['ध्यान दो', 'कुछ चीज़ें देखनी हैं'], bad: ['गड़बड़ है', 'लाल निशान वाली चीज़ पहले ठीक करो'] };
const RES = { success: ['ok', '✓ ठीक'], failure: ['bad', '✕ fail'], cancelled: ['none', 'रोका'], in_progress: ['warn', '⏳ चल रहा'], queued: ['warn', '⏳ कतार'] };
function ago(iso) { const m = Math.round((Date.now() - new Date(iso)) / 60000); if (isNaN(m)) return '—'; if (m < 1) return 'अभी'; if (m < 60) return m + ' मिनट पहले'; if (m < 1440) return Math.round(m / 60) + ' घंटे पहले'; return Math.round(m / 1440) + ' दिन पहले'; }
const safeUrl = u => /^https:\/\//.test(u || '') ? esc(u) : '#';

async function getJson(url) { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json(); }
async function loadDepts() { try { S.depts = (await getJson('departments.json')).departments; } catch (_) { S.depts = null; } }
async function loadApps() {
  try { S.apps = (await getJson('apps.json')).apps; } catch (_) { S.apps = FALLBACK.apps; }
  const want = (location.hash.match(/app=([\w-]+)/) || [])[1];
  S.app = S.apps.find(a => a.id === want) || S.apps[0];
  const sel = $('appSel'); sel.innerHTML = S.apps.map(a => `<option value="${esc(a.id)}">${esc(a.icon)} ${esc(a.name)}</option>`).join(''); sel.value = S.app.id; sel.hidden = S.apps.length < 2;
  sel.onchange = () => { S.app = S.apps.find(a => a.id === sel.value); load(); };
}
async function load() {
  $('appName').textContent = S.app.name; $('appIcon').textContent = S.app.icon; $('age').textContent = 'लोड हो रहा है…';
  const t = '?t=' + Math.floor(Date.now() / 60000);
  try {
    const [st, h] = await Promise.all([getJson(S.app.status_base + 'status.json' + t), getJson(S.app.status_base + 'history.json' + t).catch(() => [])]);
    S.status = st; S.hist = Array.isArray(h) ? h : []; S.err = '';
  } catch (e) { S.status = null; S.err = String(e.message || e); }
  render();
}
function checkRow(c) {
  const cnt = c.count === null || c.count === undefined ? '' : `<span class="cnt ${esc(c.state)}">${num(c.count)}</span>`;
  const inner = `<div class="row"><span class="dot">${DOT[c.state] || '⚪'}</span><div><b>${esc(c.label_hi)}</b><small>${esc(c.detail)}</small></div>${cnt}</div>`;
  return `<div class="card">${c.link ? `<a href="${safeUrl(c.link)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none;display:block">${inner}</a>` : inner}</div>`;
}
function vOverview(st) {
  const h = HEAD[st.overall] || HEAD.warn;
  const order = { bad: 0, warn: 1, ok: 2 };
  const list = [...st.checks].sort((a, b) => order[a.state] - order[b.state]);
  return `<div class="banner ${esc(st.overall)}"><span class="big">${DOT[st.overall] || '⚪'}</span><div><b>${h[0]}</b><small>${h[1]}</small></div></div>${list.map(checkRow).join('')}`;
}
function spark(vals) {
  if (vals.length < 2) return '<p class="empty">अभी इतिहास कम है</p>';
  const W = 300, H = 60, max = Math.max(...vals), min = Math.min(...vals), r = Math.max(1, max - min);
  const pts = vals.map((v, i) => `${(i * W / (vals.length - 1)).toFixed(1)},${(H - 4 - (v - min) / r * (H - 8)).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="live सवालों का इतिहास"><polyline fill="none" stroke="var(--pri)" stroke-width="2" points="${pts}"/></svg>`;
}
function coverageHtml(c) {
  if (!c || !c.levels) return '<p class="empty">भराव की जाँच अभी नहीं हुई</p>';
  const rows = Object.entries(c.levels).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${num(v.chapters)}</td><td>${num(v.chapters_full)}</td><td>${num(v.pct)}%</td></tr>`).join('');
  return `<div class="card"><div class="row"><div><b>कुल भराव ${num(c.total.pct)}%</b><small>${num(c.total.chapters_full)} / ${num(c.total.chapters)} chapter पूरे</small></div></div></div>
  <div class="card"><table><thead><tr><th>Level</th><th>chapter</th><th>पूरे</th><th>भराव</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function syllabusHtml(sy) {
  if (!sy) return '<p class="empty">सिलेबस की रिपोर्ट अभी नहीं आई</p>';
  const lv = Object.entries(sy.levels || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${num(v.topics)}</td><td>${num(v.covered)}</td><td>${num(v.missing_count)}</td><td>${v.incomplete ? 'अधूरा' : ''}</td></tr>`).join('');
  const med = sy.medical ? `<div class="card"><b>NEET UG (official PDF)</b><small>${num(sy.medical.units)} units · हमारे chapters में ${num(sy.medical.covered)} · missing ${num((sy.medical.missing || []).length)} (पहले 25)</small>${(sy.medical.missing || []).map(t => `<small>• ${esc(t)}</small>`).join('')}</div>` : '';
  const ul = (arr) => (arr || []).map(t => `<small>• ${esc(t)}</small>`).join('');
  return `<div class="stale">${esc(sy.note || 'मसौदा')}</div>${med}
  <div class="card"><table><thead><tr><th>Level</th><th>topics</th><th>मिले</th><th>missing</th><th></th></tr></thead><tbody>${lv}</tbody></table></div>
  ${Object.entries(sy.levels || {}).map(([k, v]) => `<div class="card"><b>${esc(k)} · missing (पहले 25)</b>${ul(v.missing)}</div>`).join('')}
  ${sy.shared ? `<div class="card"><b>साझा topics (एक बार लिखे जाएँगे)</b><small>कुल ${num(sy.shared.topics)} · 2+ levels में ${num(sy.shared.shared_by_2_or_more)}</small>${ul(sy.shared.sample)}</div>` : ''}`;
}
function vQuestions(st) {
  const n = st.numbers || {}, by = n.by_exam || {};
  const rows = Object.keys(by).sort().map(k => `<tr><td>${esc(k)}</td><td>${num(by[k].published)}</td><td>${num(by[k].draft)}</td><td>${num(by[k].hidden)}</td></tr>`).join('');
  return `<div class="card"><div class="row"><div><b>कुल सवाल ${num(n.total)}</b><small>live ${num(n.published)} · draft ${num(n.draft)} · hidden ${num(n.hidden)}</small></div></div></div>
  <h2>Live सवाल (समय के साथ)</h2><div class="card">${spark(S.hist.map(x => x.published).filter(v => typeof v === 'number'))}</div>
  <h2>Exam के हिसाब से</h2><div class="card"><table><thead><tr><th>Exam</th><th>live</th><th>draft</th><th>hidden</th></tr></thead><tbody>${rows}</tbody></table></div>
  <h2>Content योजना (level-wise भराव)</h2>${coverageHtml(st.coverage)}
  <h2>सिलेबस (मसौदा)</h2>${syllabusHtml(st.syllabus)}`;
}
const DEPT_STATE = { built: ['ok', 'बना'], partial: ['warn', 'आधा'], later: ['none', 'बाद में'], skip: ['none', 'अभी नहीं'] };
function deptHtml() {
  if (!S.depts) return '';
  const n = s => S.depts.filter(d => d.state === s).length;
  return `<h2>22 Departments</h2><div class="card"><small>बना ${n('built')} · आधा ${n('partial')} · बाद में ${n('later')} · अभी नहीं ${n('skip')}</small></div>` +
    S.depts.map(d => { const p = DEPT_STATE[d.state] || ['none', d.state];
      return `<div class="card"><div class="row"><div><b>${esc(d.id)} · ${esc(d.name)}</b>${d.robots ? `<small>${esc(d.robots)}</small>` : ''}${d.missing ? `<small>बाकी: ${esc(d.missing)}</small>` : ''}</div><span class="cnt"><span class="pill ${p[0]}">${esc(p[1])}</span></span></div></div>`; }).join('');
}
function vRobots(st) {
  return robotsHtml(st) + deptHtml();
}
function robotsHtml(st) {
  const wf = S.app.workflows || {}, repo = S.app.repo;
  if (!(st.robots || []).length) return '<p class="empty">अभी किसी robot का रिकॉर्ड नहीं</p>';
  return st.robots.map(r => {
    const p = RES[r.result] || ['none', r.result || 'कभी नहीं'];
    const link = wf[r.id] ? `https://github.com/${repo}/actions/workflows/${wf[r.id]}` : `https://github.com/${repo}/actions`;
    return `<div class="card"><div class="row"><div><b>${esc(r.label_hi)}</b><small>${esc(r.what_hi || '')} · ${ago(r.last_run)}</small></div><span class="cnt"><span class="pill ${p[0]}">${esc(p[1])}</span></span></div>
      <div style="margin-top:10px"><a class="btn line" href="${safeUrl(link)}" target="_blank" rel="noopener">खोलो / चलाओ</a></div></div>`;
  }).join('');
}
function vBackup(st) {
  const b = (st.checks || []).find(c => c.id === 'backup'), r = (st.checks || []).find(c => c.id === 'restore'), v = st.backup_verify;
  return `${b ? checkRow(b) : ''}${r ? checkRow(r) : '<p class="empty">Backup की वापसी-जाँच अभी नहीं हुई</p>'}
  ${v ? `<div class="card"><small>जाँच: slot ${num(v.slot)} · backup में ${num(v.backup_rows)} सवाल · live में गायब ${num(v.missing_in_live)} · backup के बाद बदले ${num(v.changed_since)}</small></div>` : ''}`;
}
const VIEWS = { overview: vOverview, questions: vQuestions, robots: vRobots, backup: vBackup };
function render() {
  document.querySelectorAll('#dock button').forEach(b => b.classList.toggle('on', b.dataset.go === S.route));
  const root = $('view');
  if (S.route === 'review' && window.REV) { try { window.REV.render(root); } catch (e) { root.innerHTML = `<div class="card"><b>यह हिस्सा नहीं खुला</b><small>${esc(e.message)}</small></div>`; } return; }
  if (S.route === 'command' && window.CMD) { try { window.CMD.render(root); } catch (e) { root.innerHTML = `<div class="card"><b>यह हिस्सा नहीं खुला</b><small>${esc(e.message)}</small></div>`; } return; }
  if (!S.status) { $('age').textContent = 'रिपोर्ट नहीं मिली'; root.innerHTML = `<div class="card"><b>⚠️ रिपोर्ट नहीं मिली</b><small>${esc(S.err)} — Health Robot एक बार चलना चाहिए (Actions → Health Robot → Run workflow)।</small></div>`; return; }
  const st = S.status, mins = (Date.now() - new Date(st.at)) / 60000;
  $('age').textContent = 'रिपोर्ट ' + ago(st.at);
  const stale = mins > 180 ? `<div class="stale">⏳ यह रिपोर्ट ${ago(st.at)} की है — पुरानी जानकारी को अभी की हालत न समझें।</div>` : '';
  try { root.innerHTML = stale + (VIEWS[S.route] || vOverview)(st); } catch (e) { root.innerHTML = `<div class="card"><b>यह हिस्सा नहीं खुला</b><small>${esc(e.message)}</small></div>`; }
}
document.getElementById('dock').addEventListener('click', e => { const b = e.target.closest('button[data-go]'); if (!b) return; S.route = b.dataset.go; render(); window.scrollTo(0, 0); });
$('reload').addEventListener('click', () => { if (!S.depts) loadDepts(); load(); });
loadApps().then(() => { loadDepts().then(() => { if (S.route === 'robots') render(); }); return load(); });
