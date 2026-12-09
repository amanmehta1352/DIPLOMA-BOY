-- 0177: PYQ book store (SSC Maths, RRB Science, future books). Additive only.
-- Content kept as compact JSON per question; app renders it with the locked
-- Foundation design. Students can read ONLY rows that are published AND
-- copyright-cleared. Everything else stays a hidden draft.

create table if not exists mtb.pyq_books (
  book_key    text primary key,
  title_hi    text not null,
  title_en    text not null,
  family      text not null,              -- 'ssc' | 'rrb' | ...
  version     text not null,              -- e.g. 'v1.4'
  design      text not null default 'foundation-v1',
  source_note text,                       -- internal: which Drive file it came from
  sort        integer not null default 0,
  updated_at  timestamptz not null default now()
);

create table if not exists mtb.pyq_chapters (
  book_key  text not null references mtb.pyq_books(book_key),
  ch_key    text not null,                -- 'Phys-01', 'Ch16'
  sort      integer not null default 0,
  title_hi  text not null,
  title_en  text not null,
  primary key (book_key, ch_key)
);

create table if not exists mtb.pyq_items (
  book_key     text not null references mtb.pyq_books(book_key),
  gid          integer not null,          -- global question number inside the book
  ch_key       text not null,
  qn           text not null,             -- chapter question number as printed
  exam         text,
  data         jsonb not null,            -- {stem,opts,ans,src,hint,sol,...}
  internal     jsonb not null default '{}'::jsonb,  -- never sent to students
  cr_status    text not null default 'pending'
               check (cr_status in ('pending','review','cleared','blocked')),
  cr_note      text,
  status       text not null default 'draft'
               check (status in ('draft','review','published','retired')),
  content_sha  text not null,
  updated_at   timestamptz not null default now(),
  primary key (book_key, gid),
  foreign key (book_key, ch_key) references mtb.pyq_chapters(book_key, ch_key)
);
create index if not exists pyq_items_ch on mtb.pyq_items(book_key, ch_key, gid);

alter table mtb.pyq_books    enable row level security;
alter table mtb.pyq_chapters enable row level security;
alter table mtb.pyq_items    enable row level security;

-- titles are public; questions only when published AND cleared
create policy pyq_books_read    on mtb.pyq_books    for select using (true);
create policy pyq_chapters_read on mtb.pyq_chapters for select using (true);
create policy pyq_items_read    on mtb.pyq_items    for select
  using (status = 'published' and cr_status = 'cleared');

-- students never see the internal column
revoke select on mtb.pyq_items from anon, authenticated;
grant select (book_key, gid, ch_key, qn, exam, data, updated_at) on mtb.pyq_items to anon, authenticated;
grant select on mtb.pyq_books, mtb.pyq_chapters to anon, authenticated;

-- visible counts per chapter (counts come from data, never typed)
create or replace view mtb.pyq_chapter_counts with (security_invoker = true) as
  select c.book_key, c.ch_key, c.sort, c.title_hi, c.title_en,
         count(i.gid) as q_visible
  from mtb.pyq_chapters c
  left join mtb.pyq_items i on i.book_key = c.book_key and i.ch_key = c.ch_key
  group by c.book_key, c.ch_key, c.sort, c.title_hi, c.title_en;
grant select on mtb.pyq_chapter_counts to anon, authenticated;
