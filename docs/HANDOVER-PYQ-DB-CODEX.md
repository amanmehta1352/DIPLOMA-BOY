# HANDOVER — PYQ books from database (SSC Maths + RRB Science) → for Codex

Owner: AMAN (Gradovia Academy). Written 9 Dec 2026, 22:55 IST, by Claude.
Hindi summary for Aman: SSC Maths (4,475 Q) + RRB Science (5,857 Q) Supabase me draft ban kar pade hain. App me abhi kuch publish nahi hua. Sirf RRB Phys-01 (136 Q) copyright-cleared hai aur Aman ki approval ka wait kar raha hai. Codex is file ko upar se neeche follow kare.

## 0. Rules Codex must follow (owner's standing orders)
1. Design is LOCKED. Never edit the Foundation CSS/engine. The reader copies them verbatim from the book HTML.
2. No copyrighted content in the app. A question is visible to students only if `status='published'` AND `cr_status='cleared'` (enforced by RLS). Never publish anything not cleared.
3. Never publish / merge to `main` without Aman's explicit "publish karo" / approval. Show a demo first.
4. Database changes = new numbered file in `db/migrations/` (additive only; no DROP/DELETE of others' data). Backup before changing data.
5. Never edit HTML by hand — data lives in DB; the reader rebuilds pages.
6. Repo is PUBLIC: never commit uncleared content, tokens or service keys.
7. If something is unclear, ask Aman; don't guess. Don't drift into other tasks.
8. Follow Drive rulebook: `Gradovia — MASTER RULEBOOK — Book Material Pipeline v1.0` (Drive folder 1aHPR7f0_uquhOhev52OjEM6FC0v_jQ_E).

## 1. Where things are
| What | Where |
|---|---|
| App repo | github.com/amanmehta1352/DIPLOMA-BOY — branch **`pyq-db-books-review`** (NOT merged) |
| Supabase project | "Diploma Boy", ref `wobmtlcpszcntczkebtt`, schema `mtb` |
| Source books (Drive) | SSC: folder `1JQDe9nx_wrFdeYzrJT_PscxX-iuovjvA` (MERGED v1.1, 24 chapter HTMLs). RRB: folder `16YW5h-Ip6_dFsBjYFCCo-K-iI-AZ-Hxf` (v1.4, 77 chapter + 5 subject + 8 exam HTMLs) |
| Source of truth for counts | Drive `SOURCE-OF-TRUTH-SSC-Maths-RRB-Science-2026-12-10-v3.md` (id 1JuNo70r-r5OysJzr7s2durJtcUfvsL3r) |
| Copyright status | Drive `COPYRIGHT-REWRITE-TIMELINE-2026-12-10.md` (id 1sH_nj6YXJKrb-clRtGRp_KfznBM6iCXu) |
| Demo for Aman | claude.ai artifact "RRB Science Phys-01 — App Reader Demo" (inline Phys-01 data, same reader) |

## 2. What was built (branch `pyq-db-books-review`)
- `db/migrations/0177_pyq_book_store.sql` — tables `mtb.pyq_books`, `mtb.pyq_chapters`, `mtb.pyq_items`, view `mtb.pyq_chapter_counts`, RLS. Students cannot read column `internal`.
- `0178` / `0179` — `pyq_chapters.frame` (original cover/contents/jump/chapter/concept/answer-key/result pages + engine vars) and RPC `mtb.import_pyq_rows(tok, book, chapters, items)`; token from `mtb.import_tokens`; RPC can never publish (forces draft/review). All three are ALREADY APPLIED in Supabase.
- `library/pyq/reader.html` — generic reader: Foundation head/CSS/body + engine copied verbatim from the RRB book; loads `?book=&ch=` from Supabase; shows the chapter only if every question of the chapter is visible (rows == frame.vars.FLT_COUNT.ALL), else "जल्द आ रहा है".
- `library/pyq/shelves.js` + small additive hooks in `index.html` (`pyqPanel`, `openPyqBook`, `PyqBooks.load()` in `loadBooks`) — shelf cards in the app's own style; opens in the app's reader layer (same as railway books). Mapping: `rrb-science` → subject `general-science`, targets `rrb-*`/`rpf-*`; `ssc-maths` → `maths`, targets `ssc-*` except `ssc-je`.
- `sw.js` VERSION db-v32 + reader/shelves in shell cache.
- `content/pyq/rrb-science/Phys-01.json` — GitHub backup of CLEARED content only.
- `tools/pyq/` — `rawx.py`, `extract_rrb_raw.py` (byte-exact), `rrb-pages.js` (page builder), `build_reader.py`, `verify_rrb.js`, `load_common.py`, `load_rrb.py`.
- `docs/PYQ_DB_BOOKS.md`.

## 3. Database state (verified 9 Dec 2026)
| Book | Items | Chapters | cleared | status |
|---|---|---|---|---|
| `rrb-science` (v1.4) | 5,857 (Phys 1,652 · Chem 1,542 · Bio 1,527 · Comp 697 · Env 439) | 77 (15 Physics chapters have `frame`) | 136 (Phys-01) | Phys-01 = `review`, rest `draft` |
| `ssc-maths` (MERGED v1.1) | 4,475 (per-chapter counts = Source of Truth) | 24 (no `frame` yet) | 0 | all `draft` |
- RRB gid scheme: Phys-01 = 1..136; others = (subjectPrefix + chapterNo)*10000 + position (Phys 100, Chem 200, Bio 300, Comp 400, Env 500). SSC gid = original book global id (1..).
- Anonymous (student) read test: 0 items visible, `internal` denied. Correct.

## 4. Proof that design is untouched
`node tools/pyq/verify_rrb.js` (with the 15 RRB physics chapter HTMLs in `rrbch/`) rebuilds 3,409 pages → **0 mismatches** byte-for-byte vs original books. Browser check (Playwright 390×844): original vs reader identical on 13 sampled pages, option pick works, 0 JS errors.

## 5. Next tasks — in this order
1. **WAIT for Aman's approval of the demo.** On approval:
   `update mtb.pyq_items set status='published', updated_at=now() where book_key='rrb-science' and ch_key='Phys-01' and cr_status='cleared';` (via a migration file, e.g. `0180_publish_rrb_phys01.sql`, after taking a backup row-copy), then open a PR `pyq-db-books-review` → `main`, run tests (`node tests/app.test.js`, phone 360/390 + 820, light/dark), merge only with Aman's OK.
2. **Security (needs Aman's yes):** 84 backup tables have RLS off (schemas `backup*`, `cleanup_backup_20261208`, table `mtb.bk_0172_qualification_exams`). Fix = enable RLS on them (SQL in the chat message of 9 Dec; a DO-loop over pg_tables). App never reads them.
3. **SSC re-extraction (required before any SSC reader):** SSC rows were extracted with BeautifulSoup (`tools/pyq/extract_ssc_bs4_DO_NOT_REUSE.py`), which lowercases SVG attributes (`viewBox`→`viewbox`) → diagrams break. Write `extract_ssc_raw.py` with `rawx.py` (cut raw substrings), an SSC page builder like `rrb-pages.js`, and a verifier like `verify_rrb.js` → must reach 0 mismatches on all 24 chapter files, then reload (upsert by gid) + store SSC frames. Also remove the solution note in SSC Ch18 Q227 that names "Testbook/UnlockIAS".
4. **RRB frames for Chem/Bio/Comp/Env (62 chapters):** download each chapter HTML from the RRB v1.4 Drive folder, store `frame` (see `frame_of()` in `load_rrb.py`). Without a frame a chapter cannot show.
5. **Copyright Batch 2+** (Aman decides order): rewrite stems in own words (numbers/options/answer identical, re-verify), update `data` + set `cr_status='cleared'` only after a check. SSC: the 81 Batch-1 rewritten stems have **no per-question list in Drive** → find it or redo; until then 0 SSC cleared.
6. Full Hindi: SSC 1,163 stems + 1,101 solutions pending; RRB 5,721 old garbled Hindi glosses (e.g. Phys-02 Q392). Fix in DB rows, never in HTML.

## 6. How to load data again
- Make a one-time token: insert into `mtb.import_tokens(token, expires_at, used)` (expires ≤12h). Export as `PYQ_IMPORT_TOKEN`. Never commit it. (Claude's token expires 10 Dec 2026 ~10:50 IST.)
- `python3 tools/pyq/load_rrb.py` (needs `rrbx/*.json` from `extract_rrb_raw.py` and `rrbch/phys-*.html` for frames). Upserts never overwrite a `published` row.
- Publishable key in shelves/reader is the public one (safe). No service key is used anywhere.

## 7. Open decisions for Aman
- Approve Phys-01 demo → publish + merge.
- Run the RLS fix SQL.
- Which chapter/subject is Copyright Batch 2.
- Note: Phys-01 stems are rewritten; options and exam tags are original (from Youth Competition Times compilation via Scribd). Lower risk, not zero.
