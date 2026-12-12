# Full app audit — 12 Dec 2026 (A to Z)

Trigger: AMAN screenshot — Bihar Board SST question page: card scrolls inside itself, option (d) hidden, empty block under the card.

## How it was checked

- Every one of the 72 books (catalog.json), 3 questions each, at phone heights 560 / 620 / 640 / 700 / 720 / 844 px (390 wide): inner scroll, last option hidden, buttons hidden, nav overlap, sideways scroll, page errors.
- Every book: contents page + a solution page (after "हल देखें").
- App: 7 student profiles (Class 10, 10th pass, Class 11 PCM, Diploma, ITI, B.Tech, B.A.) × Hindi/English × all 6 tabs at 360 px: page errors, sideways scroll, "undefined/NaN", Hindi leaking into English mode, tiny tap targets.
- Book opened inside the app (the real way students use it), 392×740.

## Bugs found and fixed

| # | Where | Bug | Root cause | Fix (one shared place) |
|---|---|---|---|---|
| 1 | All 61 question books | Card scrolls inside itself, option d / buttons hidden on 620–700 px phones; empty block under the card | `math-format.js` gave `#pg` a 112 px bottom reserve for a "floating" nav, but `#nav` is in normal flow in every book — the space was empty and squeezed the card | Reserve removed; card height = its content; if a long question doesn't fit, the whole page scrolls once (no trapped inner scroll). Before: 389 of 549 checks had inner scroll; after: 0. At 640 px all 4 options visible in every book |
| 2 | Whole Maths books (11) | After "हल देखें" the answer was squeezed into a one-line scroll box | `.yans{flex:1 1 0}` from layered per-book patches | `.yans` grows with its text |
| 3 | Whole Maths books | Result label cut to "✗ ग…" | `.yfeed` ellipsis | No truncation |
| 4 | Whole Maths books | Bottom bar "10 / 1106" (page) next to header "प्रश्न 1 / 1068" (question) — two numbers, unclear | bar showed page index | Bar shows the same "प्रश्न X / N" as the header, in the current language |
| 5 | BSEB / Science books | Top line "प्रश्न 5 — chapter" while header says "प्रश्न 60 / 202" — one word, two meanings; chapter name printed 3 times | page title data | Top line = "अध्याय 9 — chapter"; repeated chapter banner and duplicate chapter name left out on question pages |
| 6 | BSEB books | Filter row with only "सभी MCQ (202)" + Reset — filters nothing, takes a row | always rendered | Hidden when "सभी" is the only choice (rows with real choices / the student's exam stay) |
| 7 | Question pages | Brand divider "◆ GRADOVIA ACADEMY ◆" ate space below the card | — | Not shown on question pages (still on other pages) |
| 8 | App library | "मेरा कोर्स · सेमेस्टर 3 (6 विषय…)" heading printed at the top with no subjects under it (all locked, listed far below) | heading always printed | Heading only when something is open; locked course subjects get their own "📘 मेरा कोर्स · सेमेस्टर 3" label inside "🔒 जल्द आ रहा है" |
| 9 | App library | Locked subjects looked different (some 🔒 picture, some subject picture with no lock) | two code paths | Every locked subject: its subject picture + 🔒 badge |
| 10 | App library | Big empty block between the book shelf and "जल्द आ रहा है" | 112 px nav reserve on the panel even when it sits mid-page | Reserve applied once at the very end of the library |
| 11 | App library | "आज का लक्ष्य 0/20 सवाल" drawn as a stacked fraction | math formatter treated a counter as a fraction | Counters followed by सवाल/प्रश्न/questions/दिन… are never fractions |
| 12 | App header / library | Showed internal level "सरकारी (तकनीकी)" instead of the student's own course; label was a stored copy | `DB.qlabel` copy | Label built from the saved setup + server names (single source); copy only as fallback → "डिप्लोमा इन इलेक्ट्रिकल इंजीनियरिंग · सेमेस्टर 3" |

## Single source of truth

- **Book sizes**: `book-shelf.js` had a hand-kept SIZES table — stale for 71 of 72 books. Now each book's size lives in `catalog.json` (`bytes`), the one list of books; `tools/sync_catalog_bytes.py` writes it, the practice builder calls it, and `tests/app.test.js` fails if any size is stale.
- **Reader layout**: all fixes above are in the shared `math-format.js`, which every book loads — not patched book by book. (Each book file still carries older layered CSS of its own; the shared file now decides question-page layout. Fully moving every book to one shared stylesheet is a larger rebuild — next step if wanted.)
- `index.html` ≡ `next.html` (test-enforced).

## Verified

- `tests/app.test.js` 103 PASS (new: catalog sizes, question layout in 4 book types at 640 px, whole-Maths answer box and bar number); `math-format` 12 + `control` pass.
- Final sweep: inner scroll 0, last option hidden 0 at 640/844; 7 very long questions need one page scroll to reach the buttons at 640 px; no page errors; solution pages: no trapped scroll, no nav overlap.
- `sw.js` → `db-v46`.

## Not changed

No question, answer, option order, content, localStorage key or DB row.
