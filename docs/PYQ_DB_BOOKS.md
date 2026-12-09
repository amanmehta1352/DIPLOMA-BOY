# PYQ books from the database (SSC Maths, RRB Science)

- Content lives in Supabase `mtb.pyq_books`, `mtb.pyq_chapters`, `mtb.pyq_items` (migrations 0177–0179).
- Each question is compact JSON (stem, options, answer, source tag, hint, solution) cut byte-exactly
  from the approved HTML books. The app rebuilds the pages with `library/pyq/reader.html`, which uses the
  locked Foundation CSS and engine unchanged. Proof: `tools/pyq/verify_rrb.js` rebuilds all 3,409 pages of
  RRB Physics 01–15 and they match the original books byte for byte.
- Students can read a question only when `status='published'` AND `cr_status='cleared'` (row-level security).
  Everything else stays a hidden draft. The import RPC can never publish.
- A chapter appears on the library shelf only when every one of its questions is published and cleared.
- GitHub keeps JSON only for cleared content (`content/pyq/`). This repo is public, so uncleared content is never committed.

Status (10 Dec 2026): RRB Science 5,857 Q and SSC Maths 4,475 Q loaded as drafts. RRB Phys-01 (136 Q,
copyright Batch-1 rewrite) is `cleared` + `review`, waiting for owner approval to publish. Nothing is published.
