const fs=require('fs'); require('./app/rrb-pages.js'); const {execSync}=require('child_process');
let bad=0, tot=0;
for(const f of fs.readdirSync('rrbch').filter(x=>x.endsWith('.html'))){
  const s=fs.readFileSync('rrbch/'+f,'utf8');
  const i=s.indexOf('var PAGES=')+10; let depth=0,j=i; // find end of array
  const PAGES=JSON.parse(s.slice(i, s.indexOf('];\nvar QP=',i)+1));
  execSync(`python3 extract_rrb_raw.py rrbch/${f} rrbch/${f}.json`);
  const rows=JSON.parse(fs.readFileSync('rrbch/'+f+'.json','utf8'));
  const firstQ=PAGES.findIndex(p=>/^Question \d+ \//.test(p.e));
  const keyI=PAGES.findIndex(p=>/^Answer Key/.test(p.e));
  const frame={pre:PAGES.slice(0,firstQ),post:PAGES.slice(keyI)};
  const B=GradoviaRRB.build(frame,rows);
  let diff=0;
  PAGES.forEach((p,k)=>{ const b=B.PAGES[k]; if(!b||b.html!==p.html||b.h!==p.h||b.e!==p.e){ if(diff<1){console.log(f,'page',k,'DIFF'); const a=p.html,c=b?b.html:''; let x=0; while(a[x]===c[x])x++; console.log(' orig:',a.slice(x-60,x+120)); console.log(' mine:',c.slice(x-60,x+120)); if(b&&b.h!==p.h)console.log(' h',p.h,'|',b.h);} diff++; } });
  const QP=JSON.parse(s.match(/var QP=(\{[^}]*\})/)[1]);
  const qpok=JSON.stringify(QP)===JSON.stringify(B.QP);
  console.log(f, 'pages',PAGES.length,'rebuilt',B.PAGES.length,'diff pages',diff,'QP same',qpok); bad+=diff; tot+=PAGES.length;
}
console.log('TOTAL pages',tot,'mismatched',bad);
