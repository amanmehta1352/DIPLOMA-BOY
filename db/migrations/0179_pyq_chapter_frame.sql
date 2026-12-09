-- 0179: chapter frame (original cover/contents/jump/chapter/concept/answer-key/result pages + engine vars)
-- and the import RPC. Import never publishes: rows land as draft/review only.
alter table mtb.pyq_chapters add column if not exists frame jsonb;
comment on column mtb.pyq_chapters.frame is 'Original book frame pages (cover, contents, jump, chapter, concept, answer key, result) + engine vars. Shown only when every question of the chapter is published and cleared.';
create or replace function mtb.import_pyq_rows(tok text, book jsonb, chapters jsonb, items jsonb)
returns jsonb language plpgsql security definer set search_path = mtb, public as $$
declare n int := 0;
begin
  if not exists (select 1 from mtb.import_tokens t where t.token = tok and t.expires_at > now() and not t.used) then
    raise exception 'bad token';
  end if;
  if book is not null then
    insert into mtb.pyq_books(book_key,title_hi,title_en,family,version,source_note,sort)
    values (book->>'book_key',book->>'title_hi',book->>'title_en',book->>'family',book->>'version',book->>'source_note',coalesce((book->>'sort')::int,0))
    on conflict (book_key) do update set title_hi=excluded.title_hi,title_en=excluded.title_en,version=excluded.version,source_note=excluded.source_note,updated_at=now();
  end if;
  insert into mtb.pyq_chapters(book_key,ch_key,sort,title_hi,title_en,frame)
  select c->>'book_key',c->>'ch_key',(c->>'sort')::int,c->>'title_hi',c->>'title_en',c->'frame' from jsonb_array_elements(coalesce(chapters,'[]')) c
  on conflict (book_key,ch_key) do update set sort=excluded.sort,title_hi=excluded.title_hi,title_en=excluded.title_en,
     frame=coalesce(excluded.frame, mtb.pyq_chapters.frame);
  insert into mtb.pyq_items(book_key,gid,ch_key,qn,exam,data,internal,cr_status,cr_note,status,content_sha)
  select i->>'book_key',(i->>'gid')::int,i->>'ch_key',i->>'qn',i->>'exam',i->'data',coalesce(i->'internal','{}'),
         i->>'cr_status',i->>'cr_note',
         case when i->>'status' = 'review' then 'review' else 'draft' end,
         i->>'content_sha'
  from jsonb_array_elements(coalesce(items,'[]')) i
  on conflict (book_key,gid) do update set ch_key=excluded.ch_key,qn=excluded.qn,exam=excluded.exam,data=excluded.data,
     internal=excluded.internal,cr_status=excluded.cr_status,cr_note=excluded.cr_note,content_sha=excluded.content_sha,updated_at=now()
     where mtb.pyq_items.status <> 'published';
  get diagnostics n = row_count;
  return jsonb_build_object('items_written', n);
end $$;
revoke all on function mtb.import_pyq_rows(text,jsonb,jsonb,jsonb) from public;
grant execute on function mtb.import_pyq_rows(text,jsonb,jsonb,jsonb) to anon;
