import re, json, sys
s=open('rrbch/phys-01.html',encoding='utf-8').read()
head=s[:s.find('<style>')]
style=s[s.find('<style>'):s.find('</style>')+8]
body=s[s.find('</style>')+8:s.find('<script>')]
j=s.find('];\nvar QP=')+2
eng=s[j:]
eng=eng[eng.find('function sget'):]
eng=eng[:eng.rfind('})();')]
eng=re.sub(r'var FLT_LABEL=.*?;\n',"var FLT_LABEL=D.vars.FLT_LABEL;\n",eng)
eng=re.sub(r'var FLT_COUNT=.*?;\n',"var FLT_COUNT=D.vars.FLT_COUNT;\n",eng)
eng=re.sub(r'var EXAM_KEYS=.*?;\n',"var EXAM_KEYS=D.vars.EXAM_KEYS;\n",eng)
assert eng.count('D.vars.')==3, eng.count('D.vars.')
head=re.sub(r'<title>.*?</title>','<title>Gradovia — PYQ Book</title>',head)
head=re.sub(r'<meta name="description"[^>]*>','',head)
builder=open('app/rrb-pages.js',encoding='utf-8').read()
loader=r'''
/* Gradovia PYQ reader: content comes from the database (mtb.pyq_*), design and
   engine are the locked Foundation book. Nothing here changes the design. */
var SB='https://wobmtlcpszcntczkebtt.supabase.co/rest/v1/', KEY='sb_publishable_7ZZEUDULfYaMHSeLIxfluQ_fZWSCi8R';
function sbGet(p){return fetch(SB+p,{headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Accept-Profile':'mtb'}}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();});}
function runEngine(D){
var PAGES=D.PAGES, QP=D.QP, SP=D.SP, QPAGE=D.QPAGE, SPAGE=D.SPAGE, GIDMETA=D.GIDMETA;
function qlabel(n){var m=GIDMETA[n];return m?m.ch+' Q'+m.bq:'Q'+n}
var EXAM_LIST=D.vars.EXAM_LIST, DROPPEDMAP=D.vars.DROPPEDMAP;
var KEY_PAGE=D.KEY_PAGE, COMPLETE_PAGE=D.COMPLETE_PAGE, JUMP_PAGE=2, CH_PAGE=1;
var scope=D.scope; var TOTAL=D.TOTAL;
__ENGINE__
}
function soon(msgH,msgE){document.getElementById('pg').innerHTML='<h2><span class="h">'+msgH+'</span><span class="e">'+msgE+'</span></h2><div class="pid"><span class="pidd">◆</span>GRADOVIA ACADEMY<span class="pidd">◆</span></div>';}
(function(){
  var q=new URLSearchParams(location.search), book=q.get('book')||'rrb-science', ch=q.get('ch')||'Phys-01';
  var inline=window.PYQ_INLINE;
  var load=inline?Promise.resolve(inline):Promise.all([
    sbGet('pyq_chapters?book_key=eq.'+encodeURIComponent(book)+'&ch_key=eq.'+encodeURIComponent(ch)+'&select=frame'),
    sbGet('pyq_items?book_key=eq.'+encodeURIComponent(book)+'&ch_key=eq.'+encodeURIComponent(ch)+'&select=gid,data&order=gid.asc&limit=2000')
  ]).then(function(r){return {frame:(r[0][0]||{}).frame,rows:r[1].map(function(x){return x.data;})};});
  load.then(function(X){
    var f=X.frame;
    // the book is shown only when every question of the chapter is cleared and published
    if(!f||!X.rows.length||X.rows.length!==f.vars.FLT_COUNT.ALL){soon('यह अध्याय जल्द आ रहा है','This chapter is coming soon');return;}
    var D=GradoviaRRB.build(f,X.rows); D.vars=f.vars; D.scope='gradovia-app-'+book+'-'+ch;
    runEngine(D);
  }).catch(function(){soon('इंटरनेट जाँचें और फिर खोलें','Check your internet and open again');});
})();
'''
html=head+style+body+'<script>\n'+builder+'\n'+loader.replace('__ENGINE__',eng)+'</script>\n</body>\n</html>\n'
open(sys.argv[1],'w',encoding='utf-8').write(html)
print('reader bytes',len(html.encode()))
