-- Preserve a private recovery copy while removing the superseded CBT-1 bank.
lock table mtb.questions in share row exclusive mode;

create table backup.railway_maths_pyq_replacement_20261207 (
  question_id bigint primary key,
  question_row jsonb not null,
  attributes jsonb not null,
  set_links jsonb not null
);
alter table backup.railway_maths_pyq_replacement_20261207 enable row level security;
revoke all on backup.railway_maths_pyq_replacement_20261207 from public, anon, authenticated;

insert into backup.railway_maths_pyq_replacement_20261207
select q.id, to_jsonb(q),
       coalesce((select jsonb_agg(to_jsonb(a)) from mtb.question_attributes a where a.question_id = q.id), '[]'::jsonb),
       coalesce((select jsonb_agg(to_jsonb(sq)) from mtb.question_sets sq where sq.question_id = q.id), '[]'::jsonb)
from mtb.questions q
join mtb.sources s on s.id = q.source_id
join mtb.exams e on e.id = s.exam_id
join mtb.topics t on t.id = q.topic_id
join mtb.subjects su on su.id = t.subject_id
where q.kind = 'pyq' and su.slug = 'maths'
  and e.slug in ('rrb-je-cbt1', 'rrb-ntpc-graduate-cbt-1', 'rrb-ntpc-ug-cbt-1');

do $$
declare
  removed integer;
begin
  if (select count(*) from backup.railway_maths_pyq_replacement_20261207) <> 4099 then
    raise exception 'Railway Maths PYQ inventory changed. Review the deletion scope.';
  end if;

  if exists (
    select 1 from mtb.question_reports r
    join backup.railway_maths_pyq_replacement_20261207 b on b.question_id = r.question_id
  ) then
    raise exception 'Railway Maths PYQ inventory now includes student reports.';
  end if;

  delete from mtb.questions q using backup.railway_maths_pyq_replacement_20261207 b
  where q.id = b.question_id;
  get diagnostics removed = row_count;
  if removed <> 4099 then
    raise exception 'Expected to remove 4099 Railway Maths PYQs, removed %.', removed;
  end if;
end $$;
