"""Reload RRB with byte-exact data + chapter frames."""
import json, glob, re, hashlib, os
from load_common import post, BOOKS, TOK, NOTE
bk='rrb-science'; book=BOOKS['rrb']
PRE={'Phys':100,'Chem':200,'Bio':300,'Comp':400,'Env':500}
def frame_of(path):
    s=open(path,encoding='utf-8').read()
    P=json.JSONDecoder().raw_decode(s[s.find('var PAGES=')+10:])[0]
    fq=next(i for i,p in enumerate(P) if re.match(r'Question \d+ /',p['e']))
    k=next(i for i,p in enumerate(P) if p['e'].startswith('Answer Key'))
    v={}
    for name in ('EXAM_LIST','DROPPEDMAP','FLT_LABEL','FLT_COUNT','EXAM_KEYS'):
        i=s.find('var '+name+'=')+len(name)+5
        v[name]=json.JSONDecoder().raw_decode(s[i:])[0]
    return {'pre':P[:fq],'post':P[k:],'vars':v}
frames={}
for f in glob.glob('rrbch/phys-*.html'):
    ch='Phys-%02d'%int(re.search(r'phys-(\d+)',f).group(1)); frames[ch]=frame_of(f)
qs=[]
for f in sorted(glob.glob('rrbx/*.json')):
    for q in json.load(open(f)): qs.append(q)
seen=set(); rows=[]; pos={}; chs={}
for q in qs:
    key=(q['ch'],q['qn'])
    if key in seen: continue
    seen.add(key)
    pre=PRE[q['ch'].split('-')[0]]; srt=pre+int(q['ch'].split('-')[1])
    pos[q['ch']]=pos.get(q['ch'],0)+1
    gid=pos[q['ch']] if q['ch']=='Phys-01' else srt*10000+pos[q['ch']]
    strip=lambda x: re.sub(r'^(अध्याय|Chapter)\s*\d+\s*—\s*','',x or '')
    chs.setdefault(q['ch'],dict(book_key=bk,ch_key=q['ch'],sort=srt,title_hi=strip(q['chapter']['h']),title_en=strip(q['chapter']['e']),frame=frames.get(q['ch'])))
    data={k:q[k] for k in ('chapter','cycle','stem','opts','ans','src','hint','sol')}
    data['ch']=q['ch']; data['qn']=q['qn']
    cl=q['ch']=='Phys-01'
    rows.append(dict(book_key=bk,gid=gid,ch_key=q['ch'],qn=q['qn'],exam=None,data=data,internal={},
        cr_status='cleared' if cl else 'pending',cr_note=NOTE if cl else 'stem not yet rewritten',
        status='review' if cl else 'draft',
        content_sha=hashlib.sha256(json.dumps(data,ensure_ascii=False,sort_keys=True).encode()).hexdigest()[:16]))
# order check: positions per chapter must follow original order
first=True; batch=[]; size=0; tot=0
def flush():
    global first,batch,size,tot
    r=post(dict(tok=TOK,book=book if first else None,chapters=list(chs.values()) if first else [],items=batch))
    tot+=r['items_written']; first=False; batch=[]; size=0
for it in rows:
    n=len(json.dumps(it,ensure_ascii=False).encode())
    if size+n>600_000 and batch: flush()
    batch.append(it); size+=n
flush()
print('rows',len(rows),'written',tot,'chapters',len(chs),'with frame',sum(1 for c in chs.values() if c['frame']),'cleared',sum(r['cr_status']=='cleared' for r in rows))
json.dump({'chapters':list(chs.values())},open('rrb_chapters_meta.json','w'),ensure_ascii=False)
