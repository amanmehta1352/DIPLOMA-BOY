# Pre-plan — 12 Dec 2026 screenshot audit (भाग A: math rendering + layout/overlap + shelf filter icons)

Base: `main` d74afb7 (PR #402 closed/unmerged; उसकी बातें #403 से main में हैं)।
Branch: `fix/math-fraction-detail-filter-20261212` — सिर्फ़ local commits, merge/push/PR coordinator करेगा।

## 1. Screenshot-wise issue table

| # | जगह (screenshot) | समस्या | जड़ (source में) |
|---|---|---|---|
| 1 | Ch15 Q27 options | `1/2, 3/4, 1/4` oblique (तिरछा slash) दिखते हैं; option box बड़े खाली | fraction का कोई stacked rendering नहीं; option button की fixed/min ऊँचाई content से नहीं जुड़ी |
| 2 | Ch13 L3 formula table | `V=πr²h/3` oblique; `अर्धगोला`/`छिन्नक` शब्द column में टूटता है; सूत्र `;` से एक ही line में ठूँसे हैं | table column width/word-break; `.formula` cell में semicolon-separated सूत्र |
| 3 | Ch5 L3 table | `Sₙ=n/2[2a+(n-1)d]` oblique; नीचे वाली row कटी हुई (source में `Sₙ=n(a+l)/2` मौजूद है) | fraction rendering नहीं; page scroll/bottom padding कम |
| 4 | Ch5 L1 example | `S₂₀=20(2+59)/2=610` — fraction format चाहिए | numerator `20(2+59)` पूरा ऊपर आना चाहिए |
| 5 | Ch4 Q3 | `3*x²+3*x-36=0` जैसा कच्चा notation; उत्तर box bottom nav के नीचे छिपा | `*` गुणा-चिह्न और hyphen-minus साफ़ नहीं; fixed bottom nav के लिए bottom padding नहीं |
| 6 | Ch3 Q4 | हल एक line में ठूँसा; buttons nav के नीचे; detail नहीं दिखता | solution page scrollable नहीं/नीचे safe padding नहीं (detail content भाग B का काम, यहाँ सिर्फ़ layout) |
| 7 | Ch3 Q2 options | option label (a/b/c/d) ऊपर, equation नीचे, बीच में खाली box | label और option text एक line/vertical-center नहीं; box height content अनुसार नहीं |
| 8 | Class 10 shelf | subject/category/series के horizontal chips की लंबी scroll row | `book-shelf.js` GradoviaClass10 में एक ही `.gb-chips.c10-chips` row (subject 7 → category All+5 → series All+4) |

## 2. Counts (audit से, इस branch में फिर से नहीं गिने)

- Oblique fraction rendered spots: सभी 72 books में **19,167**; BSEB10 में **3,663**; Class 10 Maths में **2,444**।
- `*x` notation: Class 10 Maths में **204**; `x^2` caret: Class 10 Maths में **54**, सभी books में **135**।
- छोटे solutions (भाग B के लिए संदर्भ, इस भाग में content नहीं बदलेगा): master-db Maths 450 में 1-line **230 (51%)**; सभी विषय 4,020 में 1-line **3,800 (95%)**; L1 Maths 495 solution pages में 2-step **357**।

## 3. Structure (जैसा मिला)

- `index.html` ≡ `next.html` byte-identical — हर बदलाव दोनों में, अंत में `cmp` से जाँच।
- Shelf: `library/railway-maths/book-shelf.js`, GradoviaClass10 (lines ~343–504); filters एक horizontal row `.gb-chips.c10-chips`।
- 72 self-contained book HTML `library/railway-maths/` में (73वाँ `index.html` book नहीं है); 67 में `PAGES=[{h,e,html}]` + `draw()` → `pg.innerHTML`, 5 practice `META+DATA` + `bi()`। सभी में `#pg`, `#nav`, `.yopt/.yoptl` markup एक जैसा मिला।
- `sw.js` VERSION `db-v41`।
- Tests: `node tests/app.test.js`, `node tests/control.test.js` (Playwright)।
- Overlap कारण: `index.html` में `.bottom-nav-wrap` fixed है; mobile पर `#appGrid #chapterList{padding:0 0 8px!important}` bottom padding हटा देता है, इसलिए आख़िरी content floating nav के नीचे छिपता है।

## 4. Fix plan (भाग A)

1. **Shared formatter** `library/railway-maths/math-format.js` (नया, UMD):
   - Pure string function `formatMathText(text)` → HTML string (node unit tests के लिए export), और DOM text-node transformer जो उसी function का उपयोग करे।
   - Fraction stacked: inline-flex column, numerator ऊपर, border से fraction bar, denominator नीचे। Numerator में पूरा पद (`πr²h`, `20(2+59)`, `n(a+l)`, `4πr³`)।
   - Fraction **नहीं** बनेगा: प्रश्न/page counter (`492/495`, `837/1070`, `129/920`, `प्रश्न 2/30`), तारीख़ `12/12/2026`, `MM/YYYY`, URL/path, शब्द-slash (`हल / व्याख्या`, `सूत्र / शर्त`), units (`km/h`, `m/s`), स्पष्ट ratio लिखा हो वहाँ।
   - Notation: `3*x²→3x²`, `3*x→3x`, `x^2→x²`, `a^3→a³`, `√(r²+h²)` radicand पर overline, संख्या×संख्या में `×` रहे, footnote/bullet `*` न टूटे, math hyphen-minus → `−`।
   - DOM transformer idempotent (`data-mf` mark से दोबारा नहीं चलता), MutationObserver से हर page render पर लागू; attributes, script/style, input, header/progress-pill/source-tag counters पर transform नहीं।
   - सभी 72 book HTML में script tag script द्वारा inject (relative path `math-format.js`, वही folder); JE book के extra override blocks नहीं छुएँगे। `index.html`/`next.html` में reader text sites पर scope सीमित करके (`data-mf-scope`)।
   - Unit tests: `tests/math-format.test.js` (node, browser नहीं चाहिए)।
2. **Option layout CSS** (formatter JS से style inject): label + option text एक line, vertical-center, box height content अनुसार, खाली ऊँचाई खत्म, tap target ≥48px, लंबे option wrap indent सहित। Option के non-label children एक wrapper में ताकि Hindi/English दोनों mode में label center रहे।
3. **Formula table**: शब्द न टूटें (पहले column की min-width + `word-break:normal`), `.formula`/`.eq` में `;` से ठूँसे सूत्र अलग-अलग line, आख़िरी row न कटे (bottom padding)।
4. **Overlap**: `index/next` में `#chapterList` bottom padding floating nav जितना + safe-area; book reader `#pg` में नीचे safe padding ताकि उत्तर box/buttons nav के नीचे न छिपें; solution/detail page scrollable रहे।
5. **Shelf filter icons**: chips row हटाकर 3 parallel icon buttons (Subject विषय / Series / Category) एक row में, 390px पर बिना horizontal scroll; icon click → bottom sheet में उस filter के options (count सहित); चुनने पर filter लागू; selected मान icon पर label/value में; summary line + Reset; My course icons वैसे ही; Coming Soon/same-content banner/Follow वैसे ही। CSS `index/next` दोनों में समान।
6. **sw.js**: VERSION `db-v42` + `math-format.js` precache में।
7. **Verify**: नए unit tests + `app.test.js` + `control.test.js` (fail हों तो main से तुलना करके कारण); local server से 390×844 screenshots — shelf filter icons, Ch3 Q2 options, Ch4 Q3, Ch5 L3, Ch13 L3, Ch15 Q27 — `~/workspace/diploma-boy-audit-20261212/shots-a/` में।
8. **Commits** साफ़ अलग-अलग: pre-plan / formatter+inject / shelf filter+overlap+sw जैसा संभव हो।

## 5. क्या नहीं बदलेगा

- Answer key, option क्रम, प्रश्नों की संख्या, कोई content/संख्या — formatter सिर्फ़ दिखावट बदलता है, text का अर्थ नहीं।
- Existing features: अध्याय/टाइप/भाषा/Aa/रफ/तारा/सूची/timer/संकेत/Reset/Follow; localStorage keys बिल्कुल नहीं बदलेंगे।
- Solution detail/content की गहराई (छोटे solutions के counts ऊपर) — वह भाग B है; यहाँ सिर्फ़ layout/scroll।
- Catalog, book files का content data (`PAGES`/`DATA`), JE override blocks — book HTML में सिर्फ़ एक script tag जुड़ेगा।
- Merge/push/PR नहीं — सिर्फ़ local branch commits।

## 6. भाग B — detail solutions (12 Dec 2026, इसी branch पर)

### Detail page व्यवहार (verify + fix)
- जड़ मिली: solution page पर भी `.yqblk.yrecap` होने से `#pg:has(.yqblk){overflow:hidden}` लागू होता था — लंबा हल one-screen fit में कटा रहता था, scroll संभव नहीं था (practice + L1 दोनों में)। भाग A की bottom padding अकेले काफी नहीं थी।
- Fix shared स्तर पर: `math-format.js` CSS में `#pg:has(.ysol){overflow-y:auto;display:block}` + practice builder के `EXTRA_CSS` में वही नियम। Question page (`.ysol` नहीं) का one-screen fit अपरिवर्तित। सभी 72 books को shared formatter से यही व्यवहार मिलता है।
- Practice renderer (`tools/build_bseb10_practice_books.py`): plain-text solution अब structured render होता है — हर line/step अलग line (पहले `\n` collapse होकर एक paragraph बनता था), semicolon equation chain अलग-अलग lines, `चरण N — …` step heading, `याद रखो:` remember box, `अंतिम उत्तर:` final box, `a | b | c` lines से विकल्प-जाँच table, `【…】` boxed परिणाम। L1/other books में `.ysol .gcontent li` के semicolon equation chain भी formatter अलग lines में तोड़ता है।
- Builder अब rebuild पर `math-format.js` script tag भी लिखता है (पहले rebuild भाग A का tag गिरा देता) और catalog में `classes:[10]` बनाए रखता है; catalog data न बदले तो file byte-identical रहती है।
- Features verify (390×844, Playwright): हल देखें → scrollable detail (ऊपर+नीचे), bottom nav overlap नहीं, प्रश्न पर वापस, आगे, सूची/अध्याय/टाइप/Aa/रफ/तारा, संकेत, timer, Reset, option pick — सब काम करते हैं।

### Ch3 Q4 (BSEB10-MAT-CH03-P004)
- Hand-written full detail master-DB में (hi + en एक ही structure): दिया है → चरण 1 अज्ञात (₹x/₹y) → चरण 2 समीकरण …(1)(2) → चरण 3 गुणांक बराबर …(3)(4) → चरण 4 विलोपन 5x=50, x=50/5, 【x=10】 → चरण 5 【y=5】 → चरण 6 सत्यापन (दोनों शर्तें) → सभी विकल्पों की जाँच table (a ₹5/₹12.50/₹47.50 ✗, b ₹10/₹5/₹35 ✓, c ₹11/₹3.50/₹32.50 ✗, d ₹9/₹6.50/₹37.50 ✗) → अंतिम उत्तर box (b) पेंसिल ₹10 पेन ₹5 → याद रखो (विलोपन नियम)। Numbers पुनर्गणना से verify।

### Class 10 Maths detail framework — counts
Script: `tools/detail_solutions_bseb10_maths.py` (deterministic, idempotent, assertions सहित)। कोई number/answer invent नहीं: हर मूल solution segment शब्दशः बना रहता है (assert), answer key/प्रश्न/options/count अपरिवर्तित (assert + baseline hash तुलना)।
- Practice master-DB 450: hand detail 1 (Ch3 Q4) + auto detail सत्यापन सहित 329 + structured बिना सत्यापन 120 = 450 structured। सत्यापन सिर्फ़ तब जब अंतिम गणना-मान सही विकल्प से deterministic मिले (single-numeric विकल्प/घात/विकल्प-पाठ अंतिम चरण में)। बिना सत्यापन के कारण: 98 में सही विकल्प single-numeric नहीं और अंतिम चरण में शब्दशः नहीं, 22 में अंतिम संख्या विकल्प से नहीं मिलती (जैसे दो मूलों वाला हल) — वहाँ छोटा structured हल (विधि/चरण/अंतिम उत्तर/याद रखो) है, सत्यापन invent नहीं किया।
- हर प्रश्न में: विधि (मौजूदा विधि-वाक्य, जहाँ था) → चरण (equation-per-line) → सत्यापन (जहाँ ऊपर अनुसार बना) → अंतिम उत्तर (answer key का विकल्प) → याद रखो (अध्याय का generic नियम, 15 अध्याय)।
- L1 book 495 solution pages (1070 pages): पहले से सही विकल्प + ol steps + पुनर्गणना + yansbox था; script से 36 pages पर semicolon equation chain अलग steps में, सभी 495 पर अध्याय याद-रखो note जोड़ा। PAGES count 1070, प्रश्न 495, data-ans sequence अपरिवर्तित (assert + baseline तुलना)। L1 में नया सत्यापन/चरण-content invent नहीं किया — सीमा यही है: structure/line-break + याद रखो।
- दूसरे subjects: practice Science/Hindi/English/SST books rebuild में सिर्फ़ renderer/CSS बदला; DATA के solution/answer/प्रश्न master-DB से byte-बराबर verify। Science + Hindi solution page खोलकर screenshot verify।
- Practice books rebuild: 5 books + shelf sizes + sw `db-v43`; catalog अपरिवर्तित।
