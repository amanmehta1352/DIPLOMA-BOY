"""Byte-exact extraction helpers: cut fragments out of the original page HTML
string instead of re-serialising a parsed tree (a parser would lowercase SVG
attributes like viewBox and change escaping)."""
import re

def between(s, a, b, start=0):
    i = s.find(a, start)
    if i < 0:
        return None, -1
    i += len(a)
    j = s.find(b, i)
    return (s[i:j], j) if j >= 0 else (None, -1)

def split_he(x):
    """'<span class="h">H</span><span class="e">E</span>' -> {'h':H,'e':E} (span-depth aware)"""
    if x is None:
        return {'h': '', 'e': ''}
    oh = '<span class="h">'
    if not x.startswith(oh):
        return {'h': x, 'e': x, 'raw': True}
    depth, i = 1, len(oh)
    for m in re.finditer(r'<span\b|</span>', x[i:]):
        depth += 1 if m.group(0) == '<span' else -1
        if depth == 0:
            hend = i + m.start()
            h = x[i:hend]
            rest = x[hend + len('</span>'):]
            oe = '<span class="e">'
            if rest.startswith(oe) and rest.endswith('</span>'):
                return {'h': h, 'e': rest[len(oe):-len('</span>')]}
            break
    return {'h': x, 'e': x, 'raw': True}
