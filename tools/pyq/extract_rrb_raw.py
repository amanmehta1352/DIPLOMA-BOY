import json, re, sys
from rawx import between, split_he
def pages(path):
    s=open(path,encoding='utf-8').read()
    return json.JSONDecoder().raw_decode(s[s.find('var PAGES=')+10:])[0]
def rrb(path):
    qs, sols = [], {}
    for p in pages(path):
        h = p['html']
        m = re.match(r'Question \d+ / \d+ — (\S+) Q(\S+)$', p['e'])
        if m:
            b = re.search(r'<div class="yqblk" id="q\d+" data-ans="(\w)">', h)
            opts_raw = between(h, '<div class="yopts">', '</div><p class="ysrc">')[0]
            opts = [split_he(o) for o in re.findall(r'<span class="yoptl">\w</span>(.*?)</button>', opts_raw)]
            qs.append({'ch': m.group(1), 'qn': m.group(2),
                'chapter': split_he(between(h, '<div class="ytypebar">', '</div>')[0]),
                'cycle': between(h, '<span class="ycycle">', '</span><span class="yqcount')[0],
                'stem': split_he(between(h, '<p class="yq">', '</p><div class="yopts">')[0]),
                'opts': opts, 'ans': 'abcd'.index(b.group(1)),
                'src': between(h, '<p class="ysrc">', '</p><div class="yact">')[0],
                'hint': split_he(between(h, '<div class="nfhint" hidden>', '</div><div class="yfeed">')[0])})
            continue
        m = re.match(r'Solution of Question \d+ — (\S+) Q(\S+)$', p['e'])
        if m:
            sols[(m.group(1), m.group(2))] = between(h, '<div class="ysol">', '<div class="yqnav">')[0]
    for q in qs:
        q['sol'] = sols.get((q['ch'], q['qn']))
    return qs
if __name__ == '__main__':
    d = rrb(sys.argv[1]); json.dump(d, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(d), 'q; no sol', sum(q['sol'] is None for q in d), '; raw-he', sum(1 for q in d for x in [q['stem'], q['hint']] + q['opts'] if x.get('raw')), '; opts!=4', sum(len(q['opts']) != 4 for q in d))
