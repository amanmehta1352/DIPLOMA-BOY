/* Rebuilds RRB question + solution pages from compact JSON rows with the
   exact markup of the Gradovia Foundation book (design untouched). */
(function(root){
var PID='<div class="pid"><span class="pidd">◆</span>GRADOVIA ACADEMY<span class="pidd">◆</span></div>';
var L='abcd';
function he(x){return '<span class="h">'+x.h+'</span><span class="e">'+x.e+'</span>';}
function head(q,n,T,sol){
  return '<div class="ytypebar">'+he(q.chapter)+'</div><div class="yqhead"><span class="ycycle">'+q.cycle+'</span><span class="yqcount'+(sol?' ysolqhead':'')+'">'+
    (sol?'<span class="h">प्रश्न '+n+' / '+T+' का हल • '+q.ch+' Q'+q.qn+'</span><span class="e">Solution of Question '+n+' / '+T+' • '+q.ch+' Q'+q.qn+'</span>'
        :'<span class="h">प्रश्न '+n+' / '+T+' • '+q.ch+' Q'+q.qn+'</span><span class="e">Question '+n+' / '+T+' • '+q.ch+' Q'+q.qn+'</span>')+'</span></div>';
}
function qPage(q,n,T){
  var opts=q.opts.map(function(o,i){var l=L[i];return '<button type="button" class="yopt" data-l="'+l+'" onclick="pick(this,\'q'+n+'\',\''+l+'\')"><span class="yoptl">'+l+'</span>'+he(o)+'</button>';}).join('');
  return {h:'प्रश्न '+n+' / '+T+' — '+q.ch+' Q'+q.qn, e:'Question '+n+' / '+T+' — '+q.ch+' Q'+q.qn,
   html: head(q,n,T,false)+'<div class="yqblk" id="q'+n+'" data-ans="'+L[q.ans]+'"><p class="yq">'+he(q.stem)+'</p><div class="yopts">'+opts+'</div><p class="ysrc">'+q.src+'</p>'+
   '<div class="yact"><button type="button" class="ysolbtn" onclick="gotoSol('+n+')"><span class="h">हल देखें</span><span class="e">See Solution</span></button><button type="button" class="yreset" onclick="resetQ(this)"><span class="h">फिर से कोशिश</span><span class="e">Try Again</span></button><button type="button" class="nfhintbtn" onclick="toggleHint(this)">💡 <span class="h">हिंट</span><span class="e">Hint</span></button><span class="nftimer">⏱ 0:00</span></div>'+
   '<div class="nfhint" hidden>'+he(q.hint)+'</div><div class="yfeed"></div></div>'+PID};
}
function sPage(q,n,T){
  var opts=q.opts.map(function(o,i){return i===q.ans?'<div class="ok">('+L[i]+') '+he(o)+' ✓</div>':'<div>('+L[i]+') '+he(o)+'</div>';}).join('');
  return {h:'प्रश्न '+n+' का हल — '+q.ch+' Q'+q.qn, e:'Solution of Question '+n+' — '+q.ch+' Q'+q.qn,
   html: head(q,n,T,true)+'<div class="yqblk yrecap"><p class="yq">'+he(q.stem)+'</p><div class="ysolopts">'+opts+'</div><p class="ysrc">'+q.src+'</p></div>'+
   '<div class="ysol">'+q.sol+'<div class="yqnav"><button type="button" class="yqprev" onclick="gotoQ('+n+')"><span class="h">‹ प्रश्न पर वापस</span><span class="e">‹ Back to Question</span></button><button type="button" class="yqnext" onclick="nextQ('+n+')"><span class="h">अगला प्रश्न ›</span><span class="e">Next Question ›</span></button></div></div>'+PID};
}
/* frame = {pre:[pages], post:[pages], vars:{...}}; rows in book order */
function build(frame, rows){
  var P=frame.pre.slice(), T=rows.length, QP={},SP={},QPAGE={},SPAGE={},GID={};
  rows.forEach(function(q,i){var n=i+1;
    QP[P.length]=n;QPAGE[n]=P.length;P.push(qPage(q,n,T));
    SP[P.length]=n;SPAGE[n]=P.length;P.push(sPage(q,n,T));
    GID[n]={ch:q.ch,bq:q.qn};});
  var KEY=P.length; P=P.concat(frame.post);
  return {PAGES:P,QP:QP,SP:SP,QPAGE:QPAGE,SPAGE:SPAGE,GIDMETA:GID,TOTAL:T,KEY_PAGE:KEY,COMPLETE_PAGE:KEY+frame.post.length-1};
}
root.GradoviaRRB={build:build,qPage:qPage,sPage:sPage};
})(typeof window!=='undefined'?window:globalThis);
