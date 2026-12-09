"""HTML book (PAGES data) -> compact per-question JSON. Design markup inside
content (fractions, svg, steps) is kept as-is; page chrome (buttons, bars,
footers, nav) is dropped because the app renderer recreates it with the same
Foundation class names."""
import json, re, sys, hashlib
from bs4 import BeautifulSoup

def load_pages(path):
    s = open(path, encoding='utf-8').read()
    i = s.find('var PAGES=')
    P, _ = json.JSONDecoder().raw_decode(s[i + 10:])
    return P

VOID = re.compile(r'<(br|hr|img|input|wbr)((?:\s[^<>]*?)?)\s*/>')
def inner(tag):
    return VOID.sub(r'<\1\2>', tag.decode_contents(formatter='minimal')) if tag else ''

def he(tag):
    """split a bilingual container into hindi/english html"""
    if tag is None:
        return {'h': '', 'e': ''}
    h = tag.find('span', class_='h', recursive=False)
    e = tag.find('span', class_='e', recursive=False)
    return {'h': inner(h), 'e': inner(e)}

def compact(html):
    html = re.sub(r'\s+', ' ', html)
    return html.replace('> <', '><').strip()

def strip_chrome(node):
    for sel in ['.yqnav', 'button.yqprev', 'button.yqnext', '.pid']:
        for t in node.select(sel):
            t.decompose()
    return node

LET = 'abcd'

def rrb(path, book):
    P = load_pages(path)
    qs, sols = {}, {}
    for p in P:
        soup = BeautifulSoup(p['html'], 'lxml')
        blk = soup.select_one('.yqblk[id^=q]')
        if blk and 'yrecap' not in blk.get('class', []):
            gid = int(blk['id'][1:])
            stem = blk.select_one('p.yq')
            opts = [he(b) for b in blk.select('button.yopt')]
            src = blk.select_one('p.ysrc')
            hint = blk.select_one('.nfhint')
            bar = soup.select_one('.ytypebar')
            cnt = soup.select_one('.yqcount .e')
            m = re.search(r'([A-Za-z]+-\d+) Q(\S+)', cnt.get_text() if cnt else '')
            qs[gid] = {
                'gid': gid, 'ch': m.group(1) if m else None, 'qn': m.group(2) if m else None,
                'chapter': he(bar), 'cycle': inner(soup.select_one('.ycycle')),
                'stem': he(stem), 'opts': opts,
                'ans': LET.index(blk['data-ans']) if blk.get('data-ans') in LET else None,
                'src': inner(src) if src else '',
                'hint': he(hint),
            }
        sol = soup.select_one('.ysol')
        if sol:
            m = re.search(r'([A-Za-z]+-\d+) Q(\S+)\s*$', p['e'])
            strip_chrome(sol)
            sols[(m.group(1), m.group(2))] = inner(sol)
    out = []
    for k, (gid, q) in enumerate(sorted(qs.items())):
        q['sol'] = sols.get((q['ch'], q['qn']), '')
        out.append(q)
    return out

def ssc(path, book):
    global CHNO
    src = open(path, encoding='utf-8').read()
    CHNO = int(re.search(r'var BOOKMETA=\[\{"ch":(\d+)', src).group(1))
    P = load_pages(path)
    qs, sols = {}, {}
    for p in P:
        soup = BeautifulSoup(p['html'], 'lxml')
        blk = soup.select_one('.yqblk.bookq')
        if blk:
            gid = int(blk['id'][1:])
            bq = blk.select_one('p.bq')
            for b in bq.select('button.bqno'):
                b.decompose()
            src = blk.select_one('p.bsrc')
            srct = src.get_text(' ', strip=True) if src else ''
            parts = [x.strip() for x in srct.split('•')]
            ver = re.search(r'Status: ([^•]+?)(?:$| स्थिति)', srct)
            pg = re.search(r'Source page (\d+)', srct)
            opts = []
            for b in blk.select('button.yopt'):
                for l in b.select('.yoptl'):
                    l.decompose()
                opts.append(he(b))
            hint = blk.select_one('.nfhint')
            if hint:
                for bb in hint.find_all('b'):
                    bb.decompose()
            chn = blk.get('data-ch') or CHNO
            qn = blk.get('data-qn') or str(len(qs) + 1)
            qs[gid] = {
                'gid': gid, 'ch': 'Ch%02d' % int(chn), 'qn': qn,
                'exam': blk.get('data-exam'), 'stem': he(bq), 'opts': opts,
                'ans': int(blk['data-ans']) if blk.get('data-ans', '').isdigit() else None,
                'src': parts[0] if parts else '',
                '_src_page': pg.group(1) if pg else None,
                '_verification': ver.group(1).strip() if ver else None,
                'hint': he(hint),
            }
        sp = soup.select_one('.ysolpage')
        if sp:
            gid = int(sp['data-qn'])
            q = sp.select_one('.ysolq')
            if q:
                q.decompose()
            strip_chrome(sp)
            sols[gid] = compact(inner(sp))
    out = []
    for gid, q in sorted(qs.items()):
        q['sol'] = sols.get(gid, '')
        out.append(q)
    return out

if __name__ == '__main__':
    kind, path, outp = sys.argv[1:4]
    data = (rrb if kind == 'rrb' else ssc)(path, kind)
    json.dump(data, open(outp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(kind, len(data), 'questions', 'missing sol:', sum(1 for d in data if not d['sol']),
          'missing ans:', sum(1 for d in data if d['ans'] is None))
