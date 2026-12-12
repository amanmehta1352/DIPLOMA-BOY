// Math formatter unit tests — pure string function, no browser needed.
// Run: node tests/math-format.test.js
const assert = require('assert');
const mf = require('../library/railway-maths/math-format.js');
const fmt = mf.formatMathText;
let n = 0;
const check = (name, fn) => { fn(); n++; console.log('ok -', name); };
const frac = (num, den) =>
  `<span class="mf-frac" data-mf="1" role="math" aria-label="${num}/${den}">` +
  `<span class="mf-num">${num}</span><span class="mf-den">${den}</span></span>`;

check('simple fractions stack (Ch15 Q27 options)', () => {
  assert.strictEqual(fmt('1/2'), frac('1', '2'));
  assert.strictEqual(fmt('3/4'), frac('3', '4'));
  assert.strictEqual(fmt('1/4'), frac('1', '4'));
});
check('whole term is the numerator (Ch13 L3, Ch5 L1/L3)', () => {
  assert.strictEqual(fmt('V=πr²h/3'), 'V=' + frac('πr²h', '3'));
  assert.strictEqual(fmt('V=4πr³/3'), 'V=' + frac('4πr³', '3'));
  assert.strictEqual(fmt('S₂₀=20(2+59)/2=610'), 'S₂₀=' + frac('20(2+59)', '2') + '=610');
  assert.strictEqual(fmt('Sₙ=n(a+l)/2'), 'Sₙ=' + frac('n(a+l)', '2'));
  assert.strictEqual(fmt('Sₙ=n/2[2a+(n-1)d]'),
    'Sₙ=' + frac('n', '2') + '[2a+(n−1)d]');
  assert.strictEqual(fmt('V=πh(R²+Rr+r²)/3'), 'V=' + frac('πh(R²+Rr+r²)', '3'));
});
check('algebraic fractions', () => {
  assert.strictEqual(fmt('x=50/5'), 'x=' + frac('50', '5'));
  assert.strictEqual(fmt('b/a'), frac('b', 'a'));
  assert.strictEqual(fmt('π=22/7'), 'π=' + frac('22', '7'));
  assert.strictEqual(fmt('512/8=64'), frac('512', '8') + '=64');
  assert.strictEqual(fmt('16.1×360/100'), '16.1×' + frac('360', '100'));
  assert.ok(fmt('22/7×7²×3/3').includes(frac('22', '7')));
  assert.ok(fmt('22/7×7²×3/3').includes(frac('3', '3')));
  assert.ok(fmt('(a+b)/(c+d)').includes('>a+b</span>'));
  assert.ok(fmt('(a+b)/(c+d)').includes('>c+d</span>'));
});
check('counters are not fractions', () => {
  for (const s of ['492/495', '837/1070', '129/920', 'प्रश्न 2/30', 'Question 1962 / 2035',
    'पृष्ठ 12/20', 'कक्षा 10/12']) assert.strictEqual(fmt(s), s, s);
});
check('dates are not fractions', () => {
  for (const s of ['12/12/2026', '12/2026', '1/2/26', '2026/27']) assert.strictEqual(fmt(s), s, s);
});
check('word-slash, units, stated ratio, URL/path are not fractions', () => {
  for (const s of ['हल / व्याख्या', 'सूत्र / शर्त', 'Solution/Explanation', 'CSA/TSA',
    'km/h', 'm/s', 'cm/s', 'अनुपात 3/4 है', 'ratio 3/4',
    'https://example.com/a/b', 'library/railway-maths/book.html'])
    assert.strictEqual(fmt(s), s, s);
});
check('notation cleanup (Ch4 Q3)', () => {
  assert.strictEqual(fmt('3*x²+3*x-36=0'), '3x²+3x−36=0');
  assert.strictEqual(fmt('x² - 3*x - 10'), 'x² − 3x − 10');
  assert.strictEqual(fmt('x^2+a^3'), 'x²+a³');
  assert.strictEqual(fmt('(a+b)^2'), '(a+b)²');
  assert.strictEqual(fmt('10^-3'), '10⁻³');
  assert.strictEqual(fmt('a_n'), 'aₙ');
  assert.strictEqual(fmt('3*4'), '3×4'); // number × number keeps ×
  assert.strictEqual(fmt('5*5=25'), '5×5=25');
});
check('footnote/bullet stars and word hyphens survive', () => {
  assert.strictEqual(fmt('* नोट'), '* नोट');
  assert.strictEqual(fmt('शब्द*'), 'शब्द*');
  assert.strictEqual(fmt('Type - 1'), 'Type - 1');
  assert.strictEqual(fmt('2026-27'), '2026-27');
});
check('square root gets an overline', () => {
  assert.strictEqual(fmt('√(r²+h²)'),
    '<span class="mf-sqrt" data-mf="1">√<span class="mf-radicand">r²+h²</span></span>');
  assert.ok(fmt('l=√[h²+(R−r)²]').includes('mf-radicand'));
  assert.ok(fmt('√2/2').includes('mf-frac'));
});
check('HTML in text is escaped, numbers unchanged', () => {
  assert.strictEqual(fmt('<b>1/2</b> & "x"'),
    '&lt;b&gt;' + frac('1', '2') + '&lt;/b&gt; &amp; &quot;x&quot;');
  assert.strictEqual(fmt('उत्तर 610 है'), 'उत्तर 610 है');
});
check('idempotent at string level for notation output', () => {
  assert.strictEqual(fmt(fmt('3*x²-36=0').replace(/<[^>]+>/g, '')), '3x²−36=0');
});

check('detail (solution) page is scrollable, not clipped by one-screen fit', () => {
  const css = require('../library/railway-maths/math-format.js')._css;
  assert.ok(css.includes('#pg:has(.ysol){overflow-y:auto!important;display:block!important'),
    'solution page must scroll as a complete page');
  assert.ok(css.includes('.seq{display:block'), 'one equation per line');
  assert.ok(css.includes('table.scheck'), 'option-check table styled');
});

console.log(`\nmath-format: ${n} checks passed`);
