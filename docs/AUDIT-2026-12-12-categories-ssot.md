# Audit (round 3) — 12 Dec 2026: categories, single source of truth, offline, record & reset

Owner asks (AMAN): every content once, filtered by level ("DNA"); 11th/12th material shows "loading" and opens like a separate world; whatever a student opens must work later without internet; test history kept; one clear Reset everywhere; setup list "सर्वर से सूची नहीं आ सकी" on his phone.

## Audit categories used

| # | Category | What was checked | Result |
|---|---|---|---|
| A | Level filtering | profile × shelves × chips (round 1) | fixed earlier (#407, #408) |
| B | Layout / screens | 72 books × 6 heights, app 7 profiles × 2 langs (round 2) | fixed earlier (#409) |
| C | **Offline & caching** | service worker caches, release behaviour, Class XI, POST data | **4 bugs fixed (below)** |
| D | **Single source of truth** | where every content lives, copies, hand-kept lists | **map + fixes + plan (below)** |
| E | **Record & reset** | what each book family saves, reset buttons | **3 bugs fixed** |
| F | Network resilience | setup list, every server read | **fixed** |
| G | Data integrity (DB) | qualification→exam, exam→level, course→qualification, asset→level, published-without-clearance, duplicate slugs | all 0 — clean |
| H | Security (Supabase advisor) | RLS, functions, extensions | 2 functions without fixed search_path → fixed (0179). RLS-without-policy (38 tables) is by design: students read only through security-definer RPCs. `pg_net` in public: left (moving it can break cron). |
| I | Files & links | catalog files exist, manifest, orphans | all present; `library/manifest.json` is empty (feature unused) |

## C — Offline & caching (fixed)

1. **Every release wiped everything the student had downloaded.** Data and books lived in caches named after the app version (`data-db-v46`…), and a release deleted them → after each update every book/Class XI chapter downloaded again ("लोड हो रहा है") and, on a weak net, nothing opened (likely the setup screen on the owner's phone today). Now only the small app shell is versioned; `data-v1` and `books-v1` survive releases, and old content is moved over once, not re-downloaded.
2. **Class XI chapter re-downloaded (0.5–3.4 MB) in the background on every open.** Its key carries the version (`xi-phy-03-v3`), so the saved copy is now served as is (cache-first).
3. **Pages with a query (`school-reader.html?asset=…`) did not open offline** unless that exact query had been saved. One saved copy now serves every query.
4. **Approved robot chapters (POST answers) were never saved** → did not open offline. `level-book.html` now keeps them in the phone cache.

**Auto-save (no download button):** opening any chapter of a Railway Science book saves the whole book in the background; opening one Class XI chapter saves the whole subject (all chapters + new theory books). The shelf shows "✓ फ़ोन में सेव — बिना इंटरनेट भी खुलेगी" instead of a button. Verified: after opening Physics ch 3 online, Physics ch 7 (never opened) opened with the network off.

## D — Single source of truth

### Where content lives today (measured)

| Content | Store | Size | Reader |
|---|---|---|---|
| Railway Maths PYQ (11 exams) | static HTML files, one per exam | 22 MB | book engine A |
| Railway Science PYQ (43 chapters) | static HTML files **and** `mtb.pyq_items` (`rrb-science`, 5,857 rows) | 21.6 MB + DB | engine B |
| SSC Maths | `mtb.pyq_items` (`ssc-maths`, 4,475 rows, all pending clearance) | DB | — (hidden) |
| BSEB Class 10 (books, PYQ, practice) | static HTML files | 17.6 MB | engine B/C |
| Class XI (Phy/Che/Bio/Maths, Geo arts) | `mtb.school_content_assets` — one full HTML document per chapter, 5 books inside | 50 MB raw (gzip in DB) | school-reader |
| Class XI Physics theory | **second copy**: `library/theory/xi-phy-02…15.html` overrides the theory inside the DB asset | — | school-reader |
| Other levels (atoms, questions, topics) | normalized tables `atoms`, `questions`, `question_attributes` — **empty (0 rows)** | — | level-book |

So the same subject can exist in 2–3 places and 4 different reader engines; each level is a separate file/blob. That is why it feels like "अलग से खोल रहा है".

### Fixed now
- Hand-kept list `NEW_THEORY` in `school-reader.html` removed: a theory file is used when it exists (the file is the source).
- Class XI chapters saved their progress inside a sandbox that cannot store anything → every close lost "done", page and language. A storage bridge keeps it per chapter (survives new content versions). Verified.
- Header label is built from the setup (round 2); book sizes from catalog (round 2).

### The "DNA" design (owner's target) — next build
One master record per **concept** (e.g. "प्रकाश का परावर्तन"), holding every item once — theory blocks, figures, formulas, questions, solutions — each item tagged:
`levels[]` (class_10, class_11_12_sci, govt_basic …), `exams[]` (bseb-10, jee-main, rrb-group-d …), `depth` (1–5), `language`, `source + copyright`.
A level/exam book = **a filter over that one record** (Class 10 gets depth ≤ 2 + tags class_10; Class 12 gets everything), so 8 MB is stored once and Class 10 sees its 5 MB slice. Updating one item updates every level.
The DB already has the empty skeleton for this (`topics` 271 rows, `questions` + `question_attributes`, `atoms`). Migration order proposed: (1) Railway Science — move the static HTML questions into `questions` with exam tags (DB copy already exists: make it the source, generate the book from it); (2) Class 10 Science/Maths into the same concepts with `class_10` tags; (3) Class XI split from whole-HTML blobs into items; (4) one reader engine reading the filtered list. Each step keeps the current books live until its replacement is verified.

## E — Record & reset (fixed)

- **Whole Maths books (11, ~11,000 questions) kept answers only in memory** — closing the book erased the student's record. Now saved and restored like the other books.
- **"फिर से शुरू करो" (restart) cleared answers in memory only** — reopening brought the old answers back. A reset now really clears.
- Reset existed only on the last page of a book; the top "Reset" only cleared filters (two meanings). Now: **one "↺ रीसेट" in the top bar of all 72 books**, showing the current record, past attempts, "गलत प्रश्न फिर से करें (n)" and "सब मिटाकर दोबारा शुरू करें" (tap twice). A reset first saves the attempt to history. The filter button is now "फ़िल्टर हटाएँ".
- Shared file `library/railway-maths/book-record.js` (loaded by `math-format.js`, so no book file was edited).

## F — Network resilience (fixed)
- Setup list: 3 tries (0 / 1.5 s / 4 s) and a "↻ फिर कोशिश करें" button instead of a dead end.
- Every server read (`sbGet`): one quiet retry on a dropped connection or a server 5xx.

## Verified
- `tests/app.test.js` 107 PASS (new: Class XI saves survive reopening; Maths book keeps answers; Reset in top bar clears and keeps history), math-format 12, control pass.
- Offline test with service worker: unopened Class XI chapter opens offline after one chapter was opened online; old caches migrate on update.
- `sw.js` → `db-v47`.
