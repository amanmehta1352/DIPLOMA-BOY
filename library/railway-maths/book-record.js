/* Gradovia book record — one shared place for every question book (loaded by math-format.js).
   AMAN, 12 Dec 2026:
   - What a student answered stays on the phone: reopening a book shows the earlier answers.
     (Whole Maths books kept answers only in memory; they are now saved like the other books.)
   - One clearly named Reset in the same place in every book (top bar, after ★ तारा):
     it shows this book's record and past attempts, "गलत प्रश्न फिर से", and a confirmed
     "सब मिटाकर दोबारा शुरू". A reset first stores the attempt in the history, so the record is never lost.
   - The filter row's "Reset" only cleared filters; it is now called "फ़िल्टर हटाएँ". */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__gaRecord) return;
  window.__gaRecord = true;

  function scopeOf() {
    var html = '';
    var scripts = document.getElementsByTagName('script');
    for (var i = 0; i < scripts.length && !html; i++) {
      var t = scripts[i].textContent || '';
      var m = t.match(/var scope\s*=\s*"([^"]+)"/) || t.match(/"scope"\s*:\s*"([^"]+)"/);
      if (m) html = m[1];
    }
    return html || (location.pathname.split('/').pop() || 'book');
  }
  var SCOPE = scopeOf(), ATT = 'gradovia-att-' + SCOPE, HIST = 'gradovia-history-' + SCOPE;
  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* Books whose answer store is reachable (window.S.att) but not saved: restore + save it here. */
  var openS = null;
  try { openS = (0, eval)('typeof S !== "undefined" && S && typeof S === "object" && S.att && typeof S.att === "object" ? S : null'); } catch (e) { openS = null; }
  var callGlobal = function (name) { try { var f = (0, eval)('typeof ' + name + ' === "function" ? ' + name + ' : null'); if (f) { f(); return true; } } catch (e) {} return false; };
  if (openS) {
    var saved = get(ATT, null);
    if (saved && !Object.keys(openS.att).length && Object.keys(saved).length) {
      for (var k in saved) openS.att[k] = saved[k];
      if (!callGlobal('draw')) { try { window.jumpTo && window.jumpTo(openS.pg || 0); } catch (e) {} }
    }
    var last = JSON.stringify(openS.att);
    var keep = function () { setTimeout(function () { var now = JSON.stringify(openS.att); if (now !== last) { last = now; put(ATT, openS.att); } }, 30); };
    document.addEventListener('click', keep, true);
    document.addEventListener('keyup', keep, true);
  }

  function record() {
    var att = openS ? openS.att : get(ATT, {}) || {};
    var ids = Object.keys(att), good = ids.filter(function (k) { return att[k] && att[k].good; }).length;
    return { done: ids.length, good: good, wrong: ids.length - good };
  }
  function lang() { var l = get('gradovia-lang-' + SCOPE, null); if (openS && openS.lang) l = openS.lang; return l === 'en' ? 'en' : 'hi'; }
  function T(hi, en) { return lang() === 'en' ? en : hi; }

  function sheet() {
    var old = document.getElementById('gaResetSheet'); if (old) { old.remove(); return; }
    var r = record(), hist = get(HIST, []) || [];
    var wrap = document.createElement('div');
    wrap.id = 'gaResetSheet';
    wrap.setAttribute('role', 'dialog');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center';
    var row = function (h) { return '<div style="padding:8px 0;border-top:1px solid #e2e8f0">' + h + '</div>'; };
    var btn = 'display:block;width:100%;margin:8px 0 0;padding:12px 14px;border-radius:12px;font:inherit;font-weight:800;cursor:pointer;';
    wrap.innerHTML = '<div style="background:#fff;color:#0f172a;width:100%;max-width:520px;border-radius:18px 18px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));font-family:inherit;max-height:85vh;overflow:auto">'
      + '<div style="display:flex;align-items:center;justify-content:space-between"><b style="font-size:17px">↺ ' + T('रीसेट और रिकॉर्ड', 'Reset & record') + '</b>'
      + '<button type="button" data-x style="border:0;background:#f1f5f9;border-radius:50%;width:34px;height:34px;font-size:18px;cursor:pointer" aria-label="close">×</button></div>'
      + '<p style="margin:10px 0 4px;font-size:14px">' + T('इस किताब में आपका अभी का रिकॉर्ड:', 'Your current record in this book:') + '</p>'
      + '<p style="margin:0 0 6px;font-size:15px"><b>' + T('किए', 'Done') + ' ' + r.done + '</b> · <span style="color:#15803d">✓ ' + T('सही', 'Correct') + ' ' + r.good + '</span> · <span style="color:#b91c1c">✗ ' + T('गलत', 'Wrong') + ' ' + r.wrong + '</span></p>'
      + (hist.length ? '<p style="margin:12px 0 2px;font-size:13px;color:#475569"><b>' + T('पिछले प्रयास', 'Past attempts') + '</b></p>'
        + hist.slice(-5).reverse().map(function (h) { return row('<span style="font-size:13px">' + new Date(h.at).toLocaleDateString(lang() === 'en' ? 'en-IN' : 'hi-IN') + ' — ' + T('किए', 'done') + ' ' + h.done + ' · ✓ ' + h.good + ' · ✗ ' + h.wrong + '</span>'); }).join('') : '')
      + (r.wrong && typeof window.retryWrong === 'function' ? '<button type="button" data-w style="' + btn + 'border:1.5px solid #1d4ed8;background:#eff6ff;color:#1d4ed8">' + T('गलत प्रश्न फिर से करें', 'Retry wrong questions') + ' (' + r.wrong + ')</button>' : '')
      + '<button type="button" data-r style="' + btn + 'border:1.5px solid #b91c1c;background:#fef2f2;color:#b91c1c">' + T('सब मिटाकर दोबारा शुरू करें', 'Clear all and start again') + '</button>'
      + '<p data-hint style="margin:8px 2px 0;font-size:12px;color:#64748b">' + T('रिकॉर्ड "पिछले प्रयास" में बचा रहेगा। किताब, तारे और नोट्स नहीं मिटेंगे।', 'The record stays in "Past attempts". Book, stars and notes are kept.') + '</p></div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap || e.target.closest('[data-x]')) { wrap.remove(); return; }
      if (e.target.closest('[data-w]')) { wrap.remove(); window.retryWrong(); return; }
      var rb = e.target.closest('[data-r]');
      if (rb) {
        if (!rb.dataset.sure) { rb.dataset.sure = '1'; rb.style.background = '#b91c1c'; rb.style.color = '#fff'; rb.textContent = T('पक्का? दोबारा दबाएँ — सब उत्तर मिट जाएँगे', 'Sure? Tap again — all answers will be cleared'); return; }
        var now = record();
        if (now.done) { hist.push({ at: Date.now(), done: now.done, good: now.good, wrong: now.wrong }); put(HIST, hist.slice(-20)); }
        try { localStorage.removeItem(ATT); } catch (x) {}
        if (openS) { openS.att = {}; }
        try { if (typeof window.restartChapter === 'function') window.restartChapter(); } catch (x) {}
        try { localStorage.removeItem(ATT); } catch (x) {}
        wrap.remove();
        location.reload();
      }
    });
  }

  function addButton() {
    if (document.getElementById('nfreset')) return;
    var star = document.getElementById('nfst');
    if (!star || !document.querySelector('#pg') ) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = star.className; b.id = 'nfreset';
    b.setAttribute('aria-label', 'रीसेट / Reset');
    b.innerHTML = '<span class="ic">↺</span><span class="lb">' + T('रीसेट', 'Reset') + '</span>';
    b.addEventListener('click', sheet);
    star.parentNode.insertBefore(b, star.nextSibling);
  }
  function renameFilterReset() {
    var strip = document.getElementById('yfilter'); if (!strip) return;
    var bs = strip.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i];
      if (!b.dataset.f && /^\s*(Reset|रीसेट)\s*$/i.test(b.textContent)) b.textContent = T('फ़िल्टर हटाएँ', 'Clear filter');
    }
  }
  function tick() { addButton(); renameFilterReset(); }
  tick();
  if (typeof MutationObserver !== 'undefined') {
    var t = null;
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(tick, 60); }).observe(document.body, { childList: true, subtree: true });
  }
  window.GradoviaRecord = { scope: SCOPE, record: record, open: sheet };
})();
