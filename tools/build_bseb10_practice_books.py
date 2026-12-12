#!/usr/bin/env python3
"""Build student-facing BSEB Class 10 practice books from master-DB JSON.

Source of truth: content/master-db/bseb10/BSEB10-<SUBJECT>-CHNN.json
Output: five whole-subject HTML books in library/railway-maths/, plus their
catalog entries, shelf scope/size metadata, and a service-worker version bump
when the generated output changes.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "content" / "master-db" / "bseb10"
LIBRARY = ROOT / "library" / "railway-maths"
TEMPLATE = LIBRARY / "bseb10-l1-science-v1.1.html"

SUBJECTS = {
    "SST": {
        "file": "bseb10-practice-sst-v1.0.html",
        "hi": "सामाजिक विज्ञान",
        "en": "Social Science",
        "subject": "social-science-history-geography-political-science-economics",
        "subjects": [
            "social-science-history-geography-political-science-economics",
            "social-science",
        ],
        "scope": "gradovia-bseb10-practice-sst-v1.0",
        "mark": "🌍",
    },
    "HIN": {
        "file": "bseb10-practice-hindi-v1.0.html",
        "hi": "हिंदी",
        "en": "Hindi",
        "subject": "hindi",
        "subjects": ["hindi"],
        "scope": "gradovia-bseb10-practice-hindi-v1.0",
        "mark": "📚",
    },
    "ENG": {
        "file": "bseb10-practice-english-v1.0.html",
        "hi": "अंग्रेज़ी",
        "en": "English",
        "subject": "english",
        "subjects": ["english"],
        "scope": "gradovia-bseb10-practice-english-v1.0",
        "mark": "🔤",
    },
    "MAT": {
        "file": "bseb10-practice-maths-v1.0.html",
        "hi": "गणित",
        "en": "Mathematics",
        "subject": "mathematics",
        "subjects": ["mathematics"],
        "scope": "gradovia-bseb10-practice-maths-v1.0",
        "mark": "∑",
    },
    "SCI": {
        "file": "bseb10-practice-science-v1.0.html",
        "hi": "विज्ञान",
        "en": "Science",
        "subject": "science",
        "subjects": ["science"],
        "scope": "gradovia-bseb10-practice-science-v1.0",
        "mark": "🔬",
    },
}

EXTRA_CSS = """
.psearch{width:100%;box-sizing:border-box;border:1.5px solid var(--line);border-radius:12px;background:var(--soft);color:var(--ink);padding:12px 14px;font:inherit;margin:12px 0}
.pchapter{display:block;width:100%;text-align:left;border:1px solid var(--line);background:var(--soft);border-radius:14px;padding:13px 15px;margin:9px 0}
.pchapter b{display:block}.pchapter small{color:var(--mut)}
.plistbtn{display:block;width:100%;text-align:left;border:1px solid var(--line);background:var(--soft);border-radius:12px;padding:12px 14px;margin:8px 0}
.pkey{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:8px;margin:14px 0}
.pkey button{border:1px solid var(--line);background:var(--soft);border-radius:10px;padding:9px 4px;font-family:Arial,sans-serif}
.pkey button.done-ok{background:var(--okb);color:var(--ok)}.pkey button.done-bad{background:var(--nob);color:var(--no)}
.phint{border-left:4px solid #f59e0b;background:var(--soft);border-radius:8px;padding:10px 13px;margin:12px 0}
.yopt .h,.yopt .e,.yq .h,.yq .e{display:block}body.hi .yopt .e,body.en .yopt .h,body.hi .yq .e,body.en .yq .h{display:none}
body.both .yopt .e,body.both .yq .e{color:var(--mut);font-size:.92em;font-style:italic}
/* Detail (solution) page: complete scrollable page — the one-screen question
   fit (#pg:has(.yqblk) overflow:hidden) must not clip the solution. */
#pg:has(.ysol){overflow-y:auto!important;display:block!important;padding:14px 14px calc(112px + env(safe-area-inset-bottom))!important}
#pg:has(.ysol) .yrecap{margin-bottom:14px}
.sline{display:block;margin:6px 0;line-height:1.65}
.sstep{display:block;margin:14px 0 4px;font-weight:700;color:var(--h)}
.seq{display:block;margin:4px 0 4px 14px;font-weight:600;line-height:1.8;overflow-wrap:break-word}
.shead{display:block;margin:12px 0 4px;font-weight:700}
.sremember{display:block;margin:12px 0;padding:10px 12px;border-left:4px solid #f59e0b;background:var(--soft);border-radius:0 10px 10px 0;line-height:1.6}
.sfinal{display:block;margin:12px 0;padding:11px 14px;border:2px solid #16a34a;background:var(--okb);color:var(--ok);border-radius:12px;font-weight:700}
.sbox{display:inline-block;border:1.5px solid currentColor;border-radius:6px;padding:0 8px;margin:0 2px;font-weight:700}
table.scheck{border-collapse:collapse;width:100%;margin:10px 0;font-size:.95em}
table.scheck td,table.scheck th{border:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
table.scheck th{background:var(--soft)}
table.scheck tr.ok td{color:var(--ok);font-weight:700}
"""

READER_JS = r"""
(function(){
'use strict';
var META=__META__, DATA=__DATA__;
var TOTAL=DATA.reduce(function(a,c){return a+c[1].length},0);
var scope=META.scope;
function sget(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}}
function sset(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var S={pg:sget('gradovia-resume-'+scope,0)||0,lang:sget('gradovia-lang-'+scope,'hi'),
  fs:sget('gradovia-fs-'+scope,16.5),dark:!!sget('gradovia-dark-'+scope,false),
  att:sget('gradovia-att-'+scope,{}),stars:sget('gradovia-bookmarks-'+scope,{})};
/* Virtual pages: 0 cover, 1 contents, 2 quick jump, then for every chapter
   one header page followed by question/solution pairs, then key + complete. */
var CHAPTER_PAGE=[],Q_PAGE={},SOL_PAGE={},PAGE_Q={},PAGE_SOL={},g=0,page=3;
DATA.forEach(function(ch,ci){CHAPTER_PAGE[ci]=page++;
  ch[1].forEach(function(q,qi){g++;Q_PAGE[g]=page;PAGE_Q[page]=g;page++;SOL_PAGE[g]=page;PAGE_SOL[page]=g;page++;});});
var KEY_PAGE=page++,COMPLETE_PAGE=page++,PAGES=page;
if(S.pg<0||S.pg>=PAGES)S.pg=0;
function esc(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function bi(o){return '<span class="h">'+esc(o.hi)+'</span><span class="e">'+esc(o.en)+'</span>'}
/* Structured detail solution from plain text (master-DB solution.hi/.en):
   one equation/step per line — newline lines stay lines (never collapsed
   into one stuffed paragraph), semicolon equation chains split into lines,
   'चरण N — …' / 'Step N — …' are step headings, 'याद रखो:'/'Remember:' a
   remember box, 'अंतिम उत्तर:'/'Final answer:' the final-answer box,
   consecutive 'a | b | c' lines an option-check table, 【…】 a boxed result.
   Display only: every word/number of the source text is kept. */
function solInline(s){return esc(s).replace(/【([^】]+)】/g,'<span class="sbox">$1</span>')}
function solLines(text){
 var raw=String(text==null?'':text).split('\n'),lines=[];
 raw.forEach(function(line){
  line=line.trim();if(!line)return;
  if(line.indexOf('|')>-1){lines.push(line);return}
  var parts=line.split(';').map(function(p){return p.trim()}).filter(Boolean);
  if(parts.length>1&&parts.every(function(p){return /[=0-9]/.test(p)})){parts.forEach(function(p){lines.push(p)});return}
  lines.push(line)});
 return lines}
function solBodyOne(text){
 var lines=solLines(text),html='',i=0;
 while(i<lines.length){
  var line=lines[i];
  if(line.indexOf('|')>-1){
   var rows=[];while(i<lines.length&&lines[i].indexOf('|')>-1){rows.push(lines[i]);i++}
   html+='<table class="scheck">';
   rows.forEach(function(row,ri){
    var cells=row.split('|').map(function(c){return c.trim()});
    var tag=(ri===0&&/विकल्प|option/i.test(row))?'th':'td';
    html+='<tr'+(/✓/.test(row)?' class="ok"':'')+'>'+cells.map(function(c){return '<'+tag+'>'+solInline(c)+'</'+tag+'>'}).join('')+'</tr>'});
   html+='</table>';continue}
  i++;
  if(/^(चरण|Step)\s*\d+\s*[—–-]/.test(line))html+='<span class="sstep">'+solInline(line)+'</span>';
  else if(/^(याद रखो|Remember)\s*[:：]/.test(line))html+='<span class="sremember">'+solInline(line)+'</span>';
  else if(/^(अंतिम उत्तर|Final answer)\s*[:：]/.test(line))html+='<span class="sfinal">'+solInline(line)+'</span>';
  else{
   var m=line.match(/^(दिया है|Given|विधि(?: \/ सूत्र)?|Method(?: \/ formula)?|सत्यापन|Verification|सभी विकल्पों की जाँच|Checking all options|(?:चरण|Step)\s*\d+)\s*[:：]\s*(.*)$/);
   if(m&&!m[2])html+='<span class="shead">'+solInline(line)+'</span>';
   else if(m)html+='<span class="'+(/[=⇒]/.test(m[2])?'seq':'sline')+'"><b>'+esc(m[1])+':</b> '+solInline(m[2])+'</span>';
   else if(/[=⇒]/.test(line)&&!/^[^\dA-Za-z]*[ऀ-ॿ]{12,}/.test(line))html+='<span class="seq">'+solInline(line)+'</span>';
   else html+='<span class="sline">'+solInline(line)+'</span>'}}
 return html}
function solBody(o){return '<span class="h">'+solBodyOne(o.hi)+'</span><span class="e">'+solBodyOne(o.en)+'</span>'}
function L(hi,en){return S.lang==='en'?en:hi}
function loc(global){var n=global;for(var ci=0;ci<DATA.length;ci++){if(n<=DATA[ci][1].length)return{ci:ci,qi:n-1,q:DATA[ci][1][n-1]};n-=DATA[ci][1].length}return null}
function chapterOfPage(p){var found=0;CHAPTER_PAGE.forEach(function(cp,ci){if(p>=cp)found=ci});return found}
function score(){var a=Object.keys(S.att),good=a.filter(function(k){return S.att[k].good}).length;return{att:a.length,good:good}}
function footer(){return '<div class="pid"><span class="pidd">◆</span>GRADOVIA ACADEMY<span class="pidd">◆</span></div>'}
function typebar(ci){var ch=DATA[ci];return '<div class="ytypebar"><span class="h">अध्याय '+(ci+1)+' — '+esc(ch[0].hi)+'</span><span class="e">Chapter '+(ci+1)+' — '+esc(ch[0].en)+'</span></div>'}
function coverHtml(){var sc=score();return '<div class="gcv"><div class="gcv-logo">'+esc(META.mark)+'</div><div class="gcv-name">GRADOVIA ACADEMY</div>'+
 '<div class="gcv-series">BSEB MATRIC • PRACTICE MCQ</div><div class="gcv-title"><span class="h">बिहार बोर्ड मैट्रिक कक्षा 10 — '+esc(META.hi)+' अभ्यास</span><span class="e">Bihar Board Matric Class 10 — '+esc(META.en)+' Practice</span></div>'+
 '<div class="gcv-sub"><span class="h">★ अध्यायवार प्रश्न • हल • Answer Key ★</span><span class="e">★ Chapterwise questions • Solutions • Answer Key ★</span></div>'+
 '<div class="gcv-chips"><span class="gcv-chip">'+DATA.length+' <span class="h">अध्याय</span><span class="e">chapters</span></span><span class="gcv-chip">'+TOTAL+' MCQ</span><span class="gcv-chip">v1.0</span></div>'+
 '<p class="yscore"><span class="h">कोशिश किए '+sc.att+' · सही '+sc.good+'</span><span class="e">Attempted '+sc.att+' · Correct '+sc.good+'</span></p>'+
 '<div class="gquick"><button type="button" class="ib on" onclick="jumpTo(1)"><span class="h">अध्याय सूची</span><span class="e">Chapters</span></button>'+
 '<button type="button" class="ib" onclick="jumpTo(2)"><span class="h">जल्दी पहुँचो</span><span class="e">Quick Jump</span></button>'+
 '<button type="button" class="ib" onclick="jumpTo('+KEY_PAGE+')">Answer Key</button></div>'+
 '<div class="gscope"><p><b><span class="h">यह किताब क्या है?</span><span class="e">What is this book?</span></b></p><p><span class="h">हर अध्याय में 30 Gradovia अभ्यास MCQ हैं। ये बोर्ड के PYQ नहीं हैं। प्रश्न चुनते ही सही/गलत पता चलेगा और हल भी मिलेगा।</span><span class="e">Every chapter has 30 Gradovia practice MCQs. These are not board PYQs. Pick an option for instant feedback and open the solution when needed.</span></p></div>'+footer()+'</div>'}
function contentsHtml(){var h='<h2><span class="h">अध्याय सूची</span><span class="e">Chapters</span></h2><p><span class="h">अध्याय चुनो — सीधे उसके प्रश्न खुलेंगे।</span><span class="e">Choose a chapter to open its questions.</span></p>'+
 '<input class="psearch" id="chapterSearch" type="search" placeholder="'+esc(L('अध्याय खोजो','Search chapter'))+'" aria-label="'+esc(L('अध्याय खोजो','Search chapter'))+'"><div id="chapterRows">';
 DATA.forEach(function(ch,ci){var done=0;for(var i=1;i<=ch[1].length;i++){var global=DATA.slice(0,ci).reduce(function(a,c){return a+c[1].length},0)+i;if(S.att['q'+global])done++}
  h+='<button type="button" class="pchapter" data-search="'+esc((ch[0].hi+' '+ch[0].en+' '+(ci+1)).toLowerCase())+'" onclick="jumpTo('+CHAPTER_PAGE[ci]+')"><b>'+(ci+1)+'. '+bi(ch[0])+'</b><small>'+ch[1].length+' MCQ'+(done?' · '+done+' '+esc(L('कोशिश किए','attempted')):'')+'</small></button>';});
 return h+'</div>'+footer()}
function quickHtml(){var opts=DATA.map(function(ch,ci){return '<option value="'+ci+'">'+(ci+1)+'. '+esc(L(ch[0].hi,ch[0].en))+'</option>'}).join('');
 return '<h2><span class="h">जल्दी पहुँचो</span><span class="e">Quick Jump</span></h2><p><span class="h">अध्याय और प्रश्न संख्या चुनो।</span><span class="e">Choose a chapter and question number.</span></p>'+
 '<label><span class="h">अध्याय</span><span class="e">Chapter</span><br><select class="psearch" id="jumpChapter">'+opts+'</select></label>'+
 '<label><span class="h">प्रश्न संख्या (1–30)</span><span class="e">Question number (1–30)</span><br><input class="psearch" id="jumpQuestion" type="number" min="1" max="30" value="1"></label>'+
 '<button type="button" class="ib on" onclick="quickGo()"><span class="h">प्रश्न खोलो</span><span class="e">Open question</span></button><p class="jmsg" id="jumpMsg"></p>'+footer()}
function chapterHtml(ci){var ch=DATA[ci],first=DATA.slice(0,ci).reduce(function(a,c){return a+c[1].length},0)+1,sc=score();
 return typebar(ci)+'<h2><span class="h">अध्याय '+(ci+1)+' — '+esc(ch[0].hi)+'</span><span class="e">Chapter '+(ci+1)+' — '+esc(ch[0].en)+'</span></h2>'+
 '<p class="kbd-note">'+esc(ch[0].en)+' · कक्षा 10 · '+ch[1].length+' MCQ</p>'+
 '<p><span class="h">इस अध्याय में '+ch[1].length+' अभ्यास प्रश्न हैं।</span><span class="e">This chapter has '+ch[1].length+' practice questions.</span></p>'+
 '<p class="yscore"><span class="h">पूरी किताब: कोशिश किए '+sc.att+' · सही '+sc.good+'</span><span class="e">Whole book: attempted '+sc.att+' · correct '+sc.good+'</span></p>'+
 '<div class="gquick"><button type="button" class="ib on" onclick="gotoQ('+first+')"><span class="h">MCQ शुरू करो</span><span class="e">Start MCQs</span> ('+ch[1].length+')</button>'+
 '<button type="button" class="ib" onclick="jumpTo(1)"><span class="h">अध्याय सूची</span><span class="e">Chapters</span></button></div>'+footer()}
function questionHtml(global){var x=loc(global),q=x.q,ans=q[2].toLowerCase(),saved=S.att['q'+global];
 var opts=q[1].map(function(o,i){var letter='abcd'[i],cls='yopt';
   if(saved){if(letter===ans)cls+=' ok';else if(letter===saved.pick)cls+=' bad'}
   return '<button type="button" class="'+cls+'" data-l="'+letter+'" '+(saved?'disabled ':'')+'onclick="pick(this,\'q'+global+'\',\''+letter+'\')"><span class="yoptl">'+letter+'</span>'+bi(o)+(saved&&letter===ans?' ✓':'')+(saved&&letter===saved.pick&&letter!==ans?' ✗':'')+'</button>'}).join('');
 return typebar(x.ci)+'<div class="yqhead"><span class="ycycle">'+bi(DATA[x.ci][0])+'</span><span class="yqcount"><span class="h">प्रश्न '+(x.qi+1)+' / '+DATA[x.ci][1].length+'</span><span class="e">Question '+(x.qi+1)+' / '+DATA[x.ci][1].length+'</span></span></div>'+
 '<div class="yqblk" id="q'+global+'" data-ans="'+ans+'"'+(saved?' data-done="1"':'')+'><p class="yq">'+bi(q[0])+'</p><div class="yopts">'+opts+'</div>'+
 '<p class="ysrc">'+esc(META.hi)+' • अध्याय '+(x.ci+1)+' • MCQ '+(x.qi+1)+' — Gradovia अभ्यास प्रश्न</p>'+
 '<div class="phint" hidden><b><span class="h">संकेत:</span><span class="e">Hint:</span></b> '+esc(q[5]||'')+'</div>'+
 '<div class="yact"><button type="button" class="ysolbtn" onclick="gotoSol('+global+')"><span class="h">हल देखें</span><span class="e">See Solution</span></button>'+
 '<button type="button" class="nfhintbtn" onclick="toggleHint(this)"><span class="h">संकेत</span><span class="e">Hint</span></button>'+
 '<button type="button" class="yreset" onclick="resetQ(this)"><span class="h">फिर से कोशिश</span><span class="e">Try Again</span></button><span class="nftimer">⏱ '+(saved?fmtT(saved.t||0):'0:00')+'</span></div>'+
 '<div class="yfeed'+(saved?(saved.good?' ok':' bad'):'')+'">'+(saved?(saved.good?'✓ सही!':'✗ गलत — सही उत्तर ('+ans+') है।'):'')+'</div></div>'+footer()}
function solutionHtml(global){var x=loc(global),q=x.q,ans=q[2].toLowerCase(),ai='abcd'.indexOf(ans);
 var opts=q[1].map(function(o,i){return '<div'+(i===ai?' class="ok"':'')+'>('+'abcd'[i]+') '+bi(o)+(i===ai?' ✓':'')+'</div>'}).join('');
 return typebar(x.ci)+'<div class="yqhead"><span class="ycycle">'+bi(DATA[x.ci][0])+'</span><span class="yqcount ysolqhead"><span class="h">प्रश्न '+(x.qi+1)+' का हल</span><span class="e">Solution of Question '+(x.qi+1)+'</span></span></div>'+
 '<div class="yqblk yrecap"><p class="yq">'+bi(q[0])+'</p><div class="ysolopts">'+opts+'</div></div>'+
 '<div class="ysol"><h3><span class="h">हल / व्याख्या</span><span class="e">Solution / Explanation</span></h3><div class="gcontent"><b>'+esc(q[2])+'. '+bi(q[1][ai])+'</b>'+solBody(q[3])+'</div>'+
 '<div class="yansbox"><span class="h">उत्तर</span><span class="e">Answer</span>: ('+ans+') '+bi(q[1][ai])+'</div>'+
 '<div class="yqnav"><button type="button" class="yqprev" onclick="gotoQ('+global+')"><span class="h">‹ प्रश्न पर वापस</span><span class="e">‹ Back to Question</span></button>'+
 '<button type="button" class="yqnext" onclick="go(1)"><span class="h">आगे ›</span><span class="e">Next ›</span></button></div></div>'+footer()}
function keyHtml(){var h='<h2>Answer Key — '+TOTAL+' MCQ</h2><p><span class="h">किसी संख्या पर tap करो — उस प्रश्न का हल खुलेगा।</span><span class="e">Tap a number to open that solution.</span></p>';
 DATA.forEach(function(ch,ci){h+='<h3>'+(ci+1)+'. '+bi(ch[0])+'</h3><div class="pkey">';
  ch[1].forEach(function(q,qi){var global=DATA.slice(0,ci).reduce(function(a,c){return a+c[1].length},0)+qi+1,saved=S.att['q'+global];
   h+='<button type="button" class="'+(saved?(saved.good?'done-ok':'done-bad'):'')+'" onclick="gotoSol('+global+')">'+(qi+1)+' · '+esc(q[2])+'</button>';});
  h+='</div>';});
 return h+footer()}
function completeHtml(){var sc=score(),pct=sc.att?Math.round(sc.good/sc.att*100):0;
 return '<h2><span class="h">किताब पूरी हुई — परिणाम</span><span class="e">Book Complete — Result</span></h2><div class="yfinal"><p><span class="h">कोशिश किए</span><span class="e">Attempted</span>: <b>'+sc.att+' / '+TOTAL+'</b></p><p><span class="h">सही</span><span class="e">Correct</span>: <b>'+sc.good+'</b> ('+pct+'%)</p></div>'+
 '<p><button type="button" class="ib on" onclick="retryWrong()"><span class="h">गलत प्रश्न फिर करो</span><span class="e">Retry wrong questions</span></button> '+
 '<button type="button" class="ib" onclick="jumpTo(1)"><span class="h">अध्याय सूची</span><span class="e">Chapters</span></button></p>'+footer()}
function pageHtml(p){if(p===0)return coverHtml();if(p===1)return contentsHtml();if(p===2)return quickHtml();
 if(PAGE_Q[p])return questionHtml(PAGE_Q[p]);if(PAGE_SOL[p])return solutionHtml(PAGE_SOL[p]);
 var ci=CHAPTER_PAGE.indexOf(p);if(ci>=0)return chapterHtml(ci);if(p===KEY_PAGE)return keyHtml();return completeHtml()}
var timerInt=null,t0=0;
function fmtT(s){var m=Math.floor(s/60),ss=s%60;return m+':'+(ss<10?'0':'')+ss}
function stopTimer(){if(timerInt){clearInterval(timerInt);timerInt=null}}
function startTimer(){stopTimer();var el=document.querySelector('.nftimer'),global=PAGE_Q[S.pg];if(!el||!global)return;
 if(S.att['q'+global]){el.textContent='⏱ '+fmtT(S.att['q'+global].t||0);return}
 t0=Date.now();el.textContent='⏱ 0:00';timerInt=setInterval(function(){var e=document.querySelector('.nftimer');if(!e){stopTimer();return}e.textContent='⏱ '+fmtT(Math.floor((Date.now()-t0)/1000))},1000)}
function draw(){stopTimer();var pg=document.getElementById('pg');pg.innerHTML=pageHtml(S.pg);pg.scrollTop=0;
 pg.classList.remove('flip');void pg.offsetWidth;pg.classList.add('flip');
 document.getElementById('pind').textContent=(S.pg+1)+' / '+PAGES;
 document.querySelector('#bar i').style.width=((S.pg+1)/PAGES*100)+'%';
 document.getElementById('bprev').disabled=S.pg===0;document.getElementById('bnext').disabled=S.pg===PAGES-1;
 var global=PAGE_Q[S.pg]||PAGE_SOL[S.pg];
 document.getElementById('crumb').textContent=global?('अध्याय '+(loc(global).ci+1)+' · प्रश्न '+(loc(global).qi+1)):('GRADOVIA ACADEMY · '+META.hi);
 document.getElementById('nfst').classList.toggle('on',!!(global&&S.stars['q'+global]));
 var search=document.getElementById('chapterSearch');
 if(search)search.addEventListener('input',function(){var q=search.value.trim().toLowerCase();
   document.querySelectorAll('.pchapter').forEach(function(row){row.style.display=!q||row.dataset.search.indexOf(q)>=0?'':'none'})});
 sset('gradovia-resume-'+scope,S.pg);startTimer()}
window.jumpTo=function(p){S.pg=Math.max(0,Math.min(PAGES-1,+p||0));draw()};
window.go=function(d){jumpTo(S.pg+d)};
window.gotoQ=function(global){if(Q_PAGE[global]!=null)jumpTo(Q_PAGE[global])};
window.gotoSol=function(global){if(SOL_PAGE[global]!=null)jumpTo(SOL_PAGE[global])};
window.quickGo=function(){var ci=+document.getElementById('jumpChapter').value,qi=+document.getElementById('jumpQuestion').value;
 if(!(qi>=1&&qi<=DATA[ci][1].length)){document.getElementById('jumpMsg').textContent=L('प्रश्न संख्या 1 से 30 के बीच डालो।','Enter a question number from 1 to 30.');return}
 gotoQ(DATA.slice(0,ci).reduce(function(a,c){return a+c[1].length},0)+qi)};
window.pick=function(btn,id,letter){var blk=document.getElementById(id);if(!blk||blk.dataset.done)return;
 var ans=blk.dataset.ans,good=letter===ans,elapsed=t0?Math.floor((Date.now()-t0)/1000):0,el=blk.querySelector('.nftimer');
 if(el){var m=el.textContent.match(/(\d+):(\d+)/);if(m)elapsed=(+m[1])*60+(+m[2])}
 stopTimer();S.att[id]={good:good,pick:letter,ans:ans,t:elapsed};sset('gradovia-att-'+scope,S.att);blk.dataset.done='1';
 blk.querySelectorAll('.yopt').forEach(function(o){o.disabled=true;
  if(o.dataset.l===ans){o.classList.add('ok');o.innerHTML+=' ✓ सही'}else if(o===btn){o.classList.add('bad');o.innerHTML+=' ✗ गलत'}});
 var feed=blk.querySelector('.yfeed');if(feed){feed.textContent=good?'✓ सही!':'✗ गलत — सही उत्तर ('+ans+') है।';feed.className='yfeed '+(good?'ok':'bad')}
 if(el)el.textContent='⏱ '+fmtT(elapsed)};
window.resetQ=function(btn){var blk=btn.closest('.yqblk');if(!blk)return;delete S.att[blk.id];sset('gradovia-att-'+scope,S.att);draw()};
window.toggleHint=function(btn){var h=btn.closest('.yqblk').querySelector('.phint');if(h)h.hidden=!h.hidden};
window.retryWrong=function(){var wrong=Object.keys(S.att).filter(function(k){return !S.att[k].good}).sort(function(a,b){return (+a.slice(1))-(+b.slice(1))});
 if(!wrong.length){jumpTo(1);return}delete S.att[wrong[0]];sset('gradovia-att-'+scope,S.att);gotoQ(+wrong[0].slice(1))};
function sheet(html){var sh=document.getElementById('sheet');document.getElementById('sheetc').innerHTML='<button type="button" class="sheetclose" onclick="closeS()">✕</button>'+html;sh.classList.add('open')}
window.closeS=function(){document.getElementById('sheet').classList.remove('open')};
document.getElementById('sheet').addEventListener('click',function(e){if(e.target===this)closeS()});
function openChapterSheet(){sheet('<h3>'+esc(L('अध्याय चुनो','Choose chapter'))+'</h3><div class="sheetrow">'+DATA.map(function(ch,ci){
 return '<button type="button" class="ib" onclick="closeS();jumpTo('+CHAPTER_PAGE[ci]+')">'+(ci+1)+'. '+esc(L(ch[0].hi,ch[0].en))+' · '+ch[1].length+' MCQ</button>'}).join('')+'</div>')}
function listSheet(kind){var keys=Object.keys(kind==='wrong'?S.att:S.stars).filter(function(k){return kind!=='wrong'||!S.att[k].good})
 .sort(function(a,b){return (+a.slice(1))-(+b.slice(1))});
 var rows=keys.map(function(k){var global=+k.slice(1),x=loc(global);return '<button type="button" class="plistbtn" onclick="closeS();gotoQ('+global+')"><b>'+esc(L('अध्याय','Chapter'))+' '+(x.ci+1)+' · '+esc(L('प्रश्न','Question'))+' '+(x.qi+1)+'</b><br>'+bi(x.q[0])+'</button>'}).join('');
 sheet('<h3>'+esc(kind==='wrong'?L('मेरे गलत सवाल','My wrong questions'):L('Star किए सवाल','Starred questions'))+'</h3>'+
 (rows||'<p>'+esc(L('अभी कोई सवाल नहीं है।','Nothing here yet.'))+'</p>'))}
function openTypeSheet(){sheet('<h3>'+esc(L('कहाँ जाना है?','Where to?'))+'</h3><div class="sheetrow">'+
 [[0,L('कवर','Cover')],[1,L('अध्याय सूची','Chapters')],[2,L('जल्दी पहुँचो','Quick Jump')],[KEY_PAGE,'Answer Key'],[COMPLETE_PAGE,L('परिणाम','Result')]]
 .map(function(x){return '<button type="button" class="ib" onclick="closeS();jumpTo('+x[0]+')">'+esc(x[1])+'</button>'}).join('')+
 '<button type="button" class="ib" onclick="listSheet(\'wrong\')">'+esc(L('मेरे गलत सवाल','My wrong questions'))+'</button>'+
 '<button type="button" class="ib" onclick="listSheet(\'star\')">'+esc(L('Star किए सवाल','Starred questions'))+'</button></div>')}
function applyLang(){document.body.classList.remove('hi','en','both');document.body.classList.add(S.lang);
 document.querySelector('#nflg .ic').textContent=S.lang==='hi'?'हिं':S.lang==='en'?'EN':'हिं+EN';
 document.querySelector('#nflg .lb').textContent=S.lang==='hi'?'हिं':S.lang==='en'?'EN':'दोनों';sset('gradovia-lang-'+scope,S.lang)}
function openLangSheet(){sheet('<h3>भाषा / Language</h3><div class="sheetrow">'+
 [['hi','हिंदी'],['en','English'],['both','हिंदी + English']].map(function(x){
 return '<button type="button" class="ib'+(S.lang===x[0]?' on':'')+'" onclick="setLang(\''+x[0]+'\')">'+x[1]+'</button>'}).join('')+'</div>')}
window.setLang=function(lang){S.lang=lang;applyLang();closeS();draw()};
function applyFs(){document.documentElement.style.setProperty('--fs',S.fs+'px');sset('gradovia-fs-'+scope,S.fs)}
function applyDark(){document.body.classList.toggle('dark',S.dark);sset('gradovia-dark-'+scope,S.dark)}
function openSettings(){sheet('<h3>Aa · '+esc(L('अक्षर और रंग','Text and theme'))+'</h3><div class="sheetrow">'+
 '<button type="button" class="ib" onclick="changeFs(-1)">A−</button><button type="button" class="ib" onclick="changeFs(1)">A+</button>'+
 '<button type="button" class="ib'+(S.dark?' on':'')+'" onclick="toggleDark()">'+esc(L('Dark mode','Dark mode'))+'</button></div>')}
window.changeFs=function(d){S.fs=Math.max(14,Math.min(21,S.fs+d));applyFs()};
window.toggleDark=function(){S.dark=!S.dark;applyDark();openSettings()};
function toggleStar(){var global=PAGE_Q[S.pg]||PAGE_SOL[S.pg];if(!global)return;var k='q'+global;
 if(S.stars[k])delete S.stars[k];else S.stars[k]=1;sset('gradovia-bookmarks-'+scope,S.stars);draw()}
/* Rough page */
var rctx=null,rundo=[],rmode='pen';
window.openRough=function(){document.getElementById('rough').classList.add('open');var cv=document.getElementById('rcanvas');
 if(!rctx){rctx=cv.getContext('2d');sizeCanvas()}
 var saved=sget('gradovia-rough-'+scope,null);if(saved){var img=new Image();img.onload=function(){rctx.clearRect(0,0,cv.width,cv.height);rctx.drawImage(img,0,0)};img.src=saved}};
function sizeCanvas(){var cv=document.getElementById('rcanvas');cv.width=cv.clientWidth*2;cv.height=cv.clientHeight*2;
 if(rctx){rctx.lineWidth=3;rctx.lineCap='round';rctx.strokeStyle='#16233a'}}
window.closeRough=function(){document.getElementById('rough').classList.remove('open')};
function saveRough(){try{sset('gradovia-rough-'+scope,document.getElementById('rcanvas').toDataURL())}catch(e){}}
function rpos(e){var cv=document.getElementById('rcanvas'),r=cv.getBoundingClientRect();return[(e.clientX-r.left)*2,(e.clientY-r.top)*2]}
document.getElementById('rcanvas').addEventListener('pointerdown',function(e){if(!rctx)return;
 rundo.push(this.toDataURL());if(rundo.length>20)rundo.shift();this.setPointerCapture(e.pointerId);
 var p=rpos(e);rctx.beginPath();rctx.moveTo(p[0],p[1]);rctx.strokeStyle=rmode==='erase'?'#ffffff':'#16233a';
 rctx.globalCompositeOperation=rmode==='erase'?'destination-out':'source-over';
 var move=function(ev){var q=rpos(ev);rctx.lineTo(q[0],q[1]);rctx.stroke()};
 var up=function(){this.removeEventListener('pointermove',move);this.removeEventListener('pointerup',up);saveRough()};
 this.addEventListener('pointermove',move);this.addEventListener('pointerup',up)});
window.rTool=function(mode,btn){rmode=mode;document.querySelectorAll('.rbar button').forEach(function(b){b.classList.remove('on')});if(btn)btn.classList.add('on')};
window.rUndo=function(){if(!rundo.length)return;var cv=document.getElementById('rcanvas'),img=new Image();
 img.onload=function(){rctx.clearRect(0,0,cv.width,cv.height);rctx.drawImage(img,0,0);saveRough()};img.src=rundo.pop()};
window.rClear=function(){var cv=document.getElementById('rcanvas');if(rctx){rctx.clearRect(0,0,cv.width,cv.height);saveRough()}};
window.rNew=function(){rClear();document.getElementById('rnote').textContent='नया rough page — पुराना साफ़ हो गया। लिखते ही अपने-आप save हो जाता है।'};
document.getElementById('bprev').addEventListener('click',function(){go(-1)});
document.getElementById('bnext').addEventListener('click',function(){go(1)});
document.getElementById('btoc').addEventListener('click',function(){jumpTo(1)});
document.getElementById('nfch').addEventListener('click',openChapterSheet);
document.getElementById('nfty').addEventListener('click',openTypeSheet);
document.getElementById('nflg').addEventListener('click',openLangSheet);
document.getElementById('bset').addEventListener('click',openSettings);
document.getElementById('nfrf').addEventListener('click',openRough);
document.getElementById('nfst').addEventListener('click',toggleStar);
document.addEventListener('keydown',function(e){var tag=e.target&&e.target.tagName;
 if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA')return;
 if(e.key==='ArrowRight')go(1);else if(e.key==='ArrowLeft')go(-1);else if(e.key==='Escape'){closeS();closeRough()}});
applyFs();applyDark();applyLang();draw();
})();
"""


def load_subject(code: str) -> list:
    chapters = []
    for path in sorted(SOURCE.glob(f"BSEB10-{code}-CH*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        questions = []
        for q in data["questions"]:
            questions.append(
                [
                    q["q"],
                    q["options"],
                    q["answer"],
                    q["solution"],
                    q["id"],
                    q["topic"].rsplit(".", 1)[-1].replace("-", " "),
                ]
            )
        chapters.append([data["title"], questions])
    if not chapters:
        raise SystemExit(f"No source chapters found for {code}")
    return chapters


def template_parts() -> tuple[str, str]:
    template = TEMPLATE.read_text(encoding="utf-8")
    css = template[template.index("<style>") + len("<style>") : template.index("</style>")]
    shell = template[template.index("</style>") + len("</style>") : template.index("var PAGES=")]
    # shell currently ends with the opening <script> and IIFE; our reader has its own.
    shell = shell[: shell.rindex("<script>")]
    return css, shell


def build_book(code: str, meta: dict, chapters: list, css: str, shell: str) -> str:
    total = sum(len(ch[1]) for ch in chapters)
    title = (
        f"Bihar Board Matric Class 10 — {meta['en']} Practice MCQ — "
        "Gradovia Academy"
    )
    description = (
        f"Gradovia Academy Bihar Board Matric Class 10 {meta['en']} practice book: "
        f"{len(chapters)} chapters, {total} MCQs with Hindi and English solutions."
    )
    reader = READER_JS.replace(
        "__META__",
        json.dumps(
            {"hi": meta["hi"], "en": meta["en"], "scope": meta["scope"], "mark": meta["mark"]},
            ensure_ascii=False,
            separators=(",", ":"),
        ),
    ).replace(
        "__DATA__",
        json.dumps(chapters, ensure_ascii=False, separators=(",", ":")),
    )
    return (
        "<!doctype html>\n<html lang=\"hi\">\n<head>\n"
        "<meta charset=\"utf-8\">\n"
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n"
        "<meta name=\"color-scheme\" content=\"light dark\">\n"
        "<link rel=\"icon\" href=\"data:,\">\n"
        f"<title>{title}</title>\n"
        f"<meta name=\"description\" content=\"{description}\">\n"
        f"<style>{css}{EXTRA_CSS}</style>"
        # Shared math formatter + detail-page behaviour (all books carry it;
        # a rebuild must never drop it).
        f'{shell}<script>{reader}</script>\n<script src="math-format.js"></script>\n</body>\n</html>\n'
    )


def update_catalog(built: dict[str, dict]) -> bool:
    path = LIBRARY / "catalog.json"
    catalog = json.loads(path.read_text(encoding="utf-8"))
    files = {meta["file"] for meta in SUBJECTS.values()}
    catalog = [entry for entry in catalog if entry.get("file") not in files]
    entries = []
    for code, meta in SUBJECTS.items():
        entries.append(
            {
                "title": (
                    f"बिहार बोर्ड कक्षा 10 — {meta['hi']} अभ्यास MCQ / "
                    f"{meta['en']} Practice MCQ"
                ),
                "questions": built[code]["questions"],
                "chapters": built[code]["chapters"],
                "file": meta["file"],
                "classes": [10],
                "school": True,
                "kind": "practice",
                "levels": ["class_9_10"],
                "subject": meta["subject"],
                "subjects": meta["subjects"],
            }
        )
    # Keep practice books with the other Class 10 books, before Science PYQ chapters.
    insert_at = next(
        (i for i, entry in enumerate(catalog) if entry.get("kind") == "pyq"),
        len(catalog),
    )
    catalog[insert_at:insert_at] = entries
    # Data unchanged -> leave the file byte-identical (no reformat churn,
    # no metadata such as "classes" silently dropped by a rebuild).
    if json.loads(path.read_text(encoding="utf-8")) == catalog:
        return False
    text = json.dumps(catalog, ensure_ascii=False, indent=2) + "\n"
    path.write_text(text, encoding="utf-8")
    return True


def update_shelf(built: dict[str, dict]) -> bool:
    path = LIBRARY / "book-shelf.js"
    text = path.read_text(encoding="utf-8")
    original = text

    sizes_match = re.search(r"const SIZES = (\{.*?\});", text, flags=re.S)
    if not sizes_match:
        raise SystemExit("SIZES map not found in book-shelf.js")
    sizes = json.loads(sizes_match.group(1))
    for code, meta in SUBJECTS.items():
        sizes[meta["file"]] = built[code]["bytes"]
    text = (
        text[: sizes_match.start(1)]
        + json.dumps(sizes, ensure_ascii=False, separators=(", ", ": "))
        + text[sizes_match.end(1) :]
    )

    for meta in SUBJECTS.values():
        line = f"    '{meta['file']}': '{meta['scope']}',\n"
        if line not in text:
            marker = "  };\n  const MATHS_PREFIX"
            if marker not in text:
                raise SystemExit("WHOLE_SCOPE closing marker not found")
            text = text.replace(marker, line + marker, 1)

    if text == original:
        return False
    path.write_text(text, encoding="utf-8")
    return True


def bump_service_worker(changed: bool) -> bool:
    if not changed:
        return False
    path = ROOT / "sw.js"
    text = path.read_text(encoding="utf-8")
    match = re.search(r"const VERSION = 'db-v(\d+)';", text)
    if not match:
        raise SystemExit("Service worker VERSION not found")
    version = int(match.group(1)) + 1
    text = text[: match.start()] + f"const VERSION = 'db-v{version}';" + text[match.end() :]
    text = re.sub(r"service worker — db-v\d+", f"service worker — db-v{version}", text, count=1)
    path.write_text(text, encoding="utf-8")
    return True


def main() -> None:
    css, shell = template_parts()
    built = {}
    changed = False
    for code, meta in SUBJECTS.items():
        chapters = load_subject(code)
        html = build_book(code, meta, chapters, css, shell)
        path = LIBRARY / meta["file"]
        if not path.exists() or path.read_text(encoding="utf-8") != html:
            path.write_text(html, encoding="utf-8")
            changed = True
        built[code] = {
            "chapters": len(chapters),
            "questions": sum(len(ch[1]) for ch in chapters),
            "bytes": len(html.encode("utf-8")),
        }
        print(code, built[code])
    changed = update_catalog(built) or changed
    changed = update_shelf(built) or changed
    bumped = bump_service_worker(changed)
    print("changed", changed, "service_worker_bumped", bumped)


if __name__ == "__main__":
    main()
