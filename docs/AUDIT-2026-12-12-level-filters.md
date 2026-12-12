# Audit — 12 Dec 2026: हर level पर सिर्फ़ उसी level का content (strict filter)

नियम (AMAN): छात्र ने जो चुना है — कक्षा / ब्रांच / सेमेस्टर / परीक्षा — उसी का content दिखे। दूसरी परीक्षा या दूसरे level का कुछ नहीं, "अभ्यास के लिए" भी नहीं।

## मिली गड़बड़ियाँ (live data + Playwright से जाँचा)

| # | कहाँ | क्या दिख रहा था | जड़ |
|---|---|---|---|
| 1 | Diploma/B.Tech "मेरा कोर्स" | सेमेस्टर 3 चुनने पर भी सेमेस्टर 1–6 के chips और सारे विषय | `courseBooks()` सारे stages लौटाता था, library में stage chips |
| 2 | हर non-school छात्र (Diploma, B.Tech, GATE…) | किसी भी विषय के नीचे पूरी "रेलवे विज्ञान PYQ" shelf, बिना कोई रेलवे परीक्षा चुने | `scienceDiscoverPanel()` हर non-school level पर चलता था |
| 3 | B.Tech Mechanical + GATE → गणित | RRB JE, RRB ALP, RRB Technician की maths किताबें ("इसी स्तर की दूसरी परीक्षाएँ") | `RailwayMaths.books()` same-level किताबें भी जोड़ता था; GATE का DB level `govt_technical` = JE/ALP वाला |
| 4 | Diploma Electrical + RRB JE → गणित | NTPC Graduate, RPF SI, Section Controller की किताबें (Diploma वाले इनके योग्य ही नहीं) | वही same-level नियम |
| 5 | 10वीं पास + Group D → गणित | RPF Constable की किताब भी | वही |
| 6 | रेलवे विज्ञान किताब (shelf) | chips: सभी / Group D / NTPC / RRB JE / ALP / RPF — 10वीं पास को भी JE/NTPC | `book-shelf.js` में सारे `EXAM_CHIPS` |
| 7 | किताब के अंदर (reader) | ऊपर filter: सभी, Group-D, NTPC, JE, ALP, SSE, RPF, Multiple-tag, अन्य — "सभी" दबाते ही दूसरी परीक्षाओं के सवाल | `reader-exams.js science()` सिर्फ़ एक "आपके स्तर" chip जोड़ता था, बाकी नहीं छुपाता था; Reset भी "सभी" पर ले जाता था |
| 8 | GATE / ESE (भविष्य का खतरा) | content भरते ही Diploma-JE/ITI स्तर के अध्याय GATE को दिखते | families में GATE/ESE का level `govt_technical` |

## Fix (इस branch में)

1. **सेमेस्टर/वर्ष**: `loadBooksSetup` में course books सिर्फ़ छात्र के अपने stage (या `all`) के; दूसरे सेमेस्टर के chips अपने-आप गायब। formulas, "आगे क्या पढ़ें", search भी अब उसी सेमेस्टर से।
2. **Railway Science discovery**: setup वाले छात्र को नहीं — science किताबें सिर्फ़ तब, जब चुनी हुई परीक्षा में General Science हो।
3. **किताबें (`exam-shelves.js`)**: setup वाले छात्र को सिर्फ़ उन्हीं परीक्षाओं की किताबें जो उसने चुनीं (`own`); "इसी स्तर की दूसरी परीक्षाएँ" वाली shelf अब खाली रहती है।
4. **Shelf chips (`book-shelf.js`)**: सिर्फ़ छात्र की अपनी परीक्षा के chip(s) (जैसे सिर्फ़ "Group D"); "सभी"/"आपके स्तर" नहीं। Chapter count भी उसी परीक्षा का।
5. **Reader chips (`reader-exams.js`)**: `?exam=` से खुली किताब में सिर्फ़ एक chip — "<परीक्षा> · आपकी परीक्षा" (NTPC/RPF में level से भी कटा: NTPC UG वाले को Graduate के सवाल नहीं)। बाकी chips CSS से छुपे, `setFilter`/Reset भी उसी chip पर रहते हैं। उस परीक्षा के सवाल न हों तो "आपके स्तर के प्रश्न"।
6. **GATE/ESE**: app में `LEVEL_OF={gate,ese:'tech_higher'}` — इनकी shelves JE/ITI वाले `govt_technical` content से नहीं भरेंगी (अभी "जल्द आ रहा है")। DB में स्थायी हल: इनके लिए अलग level का migration (owner की मंज़ूरी पर)।
7. `sw.js` VERSION `db-v45`; `index.html` ≡ `next.html`।

## Verify

- `node tests/app.test.js` — 92 PASS (पुराने 3 checks नए नियम के हिसाब से बदले: सेमेस्टर-6 chip, RPF same-level किताब, "सभी" chip)।
- Profiles (390×844, live Supabase): 10वीं पास+Group D → गणित में सिर्फ़ Group D किताब, Physics में सिर्फ़ "Group D" chip, reader में सिर्फ़ "Group-D · आपकी परीक्षा (19)"; Diploma Mech सेम 3 → 6 विषय, कोई stage chip या रेलवे विज्ञान नहीं; B.Tech+GATE → सिर्फ़ Year 3 + GATE shelves, कोई RRB किताब नहीं; Diploma Elec+JE → सिर्फ़ RRB JE maths।
- `node tests/control.test.js`, `node tests/math-format.test.js` — pass।

## नहीं बदला

कोई content, प्रश्न, answer key, localStorage key, DB row। Class 10 (Bihar Board) shelf पहले से सही था — उसमें कोई SSC/RRB filter नहीं है।
