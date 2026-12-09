"""Load extracted chapter JSON into Supabase mtb.pyq_* via the import RPC.
Usage: python3 load.py <book: rrb|ssc> <chapter.json> <source html>"""
import json, sys, hashlib, re, urllib.request

URL = 'https://wobmtlcpszcntczkebtt.supabase.co/rest/v1/rpc/import_pyq_rows'
KEY = 'sb_publishable_7ZZEUDULfYaMHSeLIxfluQ_fZWSCi8R'
TOK = __import__('os').environ['PYQ_IMPORT_TOKEN']  # one-time token from mtb.import_tokens

BOOKS = {
  'rrb': dict(book_key='rrb-science', title_hi='Gradovia रेलवे विज्ञान PYQ मास्टर', title_en='Gradovia Railway Science PYQ Master',
              family='rrb', version='v1.4', sort=1, source_note='Drive folder 16YW5h-Ip6_dFsBjYFCCo-K-iI-AZ-Hxf (v1.4)'),
  'ssc': dict(book_key='ssc-maths', title_hi='Gradovia SSC गणित PYQ', title_en='Gradovia SSC Maths PYQ',
              family='ssc', version='MERGED v1.1', sort=2, source_note='Drive folder 1JQDe9nx_wrFdeYzrJT_PscxX-iuovjvA (MERGED v1.1)'),
}
# Copyright: only questions whose stems were rewritten and recorded in
# COPYRIGHT-REWRITE-TIMELINE-2026-12-10.md are 'cleared'. SSC's 81 rewritten
# stems have no per-question list in Drive, so none of SSC is cleared yet.
CLEARED = {('rrb-science', 'Phys-01')}
NOTE = 'Batch-1 stem rewrite (COPYRIGHT-REWRITE-TIMELINE 10 Dec 2026); solutions Gradovia-own; options/exam tags factual'

def post(payload):
    req = urllib.request.Request(URL, data=json.dumps(payload, ensure_ascii=False).encode(), method='POST',
        headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json',
                 'Content-Profile': 'mtb'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read())

def main(kind, jpath, hpath):
    book = BOOKS[kind]; bk = book['book_key']
    qs = []
    for jp in jpath.split(','):
        qs += json.load(open(jp, encoding='utf-8'))
    if kind == 'rrb':   # chapter files number locally -> stable global id = chapter sort*10000 + position
        pos = {}
        for q in qs:
            pre = {'Phys': 100, 'Chem': 200, 'Bio': 300, 'Comp': 400, 'Env': 500}[q['ch'].split('-')[0]]
            srt = pre + int(q['ch'].split('-')[1])
            pos[q['ch']] = pos.get(q['ch'], 0) + 1
            # Phys-01 keeps 1..136 (already stored under those ids in the pilot load)
            q['gid'] = pos[q['ch']] if q['ch'] == 'Phys-01' else srt * 10000 + pos[q['ch']]
    chs, items = {}, []
    if kind == 'ssc':
        s = open(hpath, encoding='utf-8').read()
        meta = json.JSONDecoder().raw_decode(s[s.find('var BOOKMETA=') + 13:])[0]
        for m in meta:
            chs['Ch%02d' % m['ch']] = dict(book_key=bk, ch_key='Ch%02d' % m['ch'], sort=m['ch'], title_hi=m['hi'], title_en=m['en'])
    for q in qs:
        ch = q['ch']
        if ch not in chs:
            t = q.get('chapter', {})
            num = int(re.search(r'(\d+)$', ch).group(1))
            prefix = {'Phys': 100, 'Chem': 200, 'Bio': 300, 'Comp': 400, 'Env': 500}.get(ch.split('-')[0], 900)
            strip = lambda x: re.sub(r'^(अध्याय|Chapter)\s*\d+\s*—\s*', '', x or '')
            chs[ch] = dict(book_key=bk, ch_key=ch, sort=prefix + num, title_hi=strip(t.get('h')), title_en=strip(t.get('e')))
        internal = {k[1:]: q.pop(k) for k in list(q) if k.startswith('_')}
        data = {k: q[k] for k in ('stem', 'opts', 'ans', 'src', 'hint', 'sol', 'cycle') if k in q}
        cleared = (bk, ch) in CLEARED
        items.append(dict(book_key=bk, gid=q['gid'], ch_key=ch, qn=str(q['qn']), exam=q.get('exam'),
            data=data, internal=internal,
            cr_status='cleared' if cleared else 'pending', cr_note=NOTE if cleared else 'stem not yet rewritten',
            status='review' if cleared else 'draft',
            content_sha=hashlib.sha256(json.dumps(data, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:16]))
    # chunks of ~600 KB
    first, batch, size, total = True, [], 0, 0
    def flush():
        nonlocal first, batch, size, total
        if not batch and not first: return
        r = post(dict(tok=TOK, book=book if first else None, chapters=list(chs.values()) if first else [], items=batch))
        total += r['items_written']; first, batch, size = False, [], 0
    for it in items:
        n = len(json.dumps(it, ensure_ascii=False).encode())
        if size + n > 600_000 and batch: flush()
        batch.append(it); size += n
    flush()
    print(bk, 'chapters', len(chs), 'items', len(items), 'written', total,
          'cleared', sum(i['cr_status'] == 'cleared' for i in items))

if __name__ == '__main__':
    main(*sys.argv[1:4])
