-- 0178 GATE / ESE get their own content level (additive; no DROP/DELETE). 12 Dec 2026.
-- Why: GATE and UPSC ESE were on 'govt_technical', the level of Diploma JE / ITI / RRB JE content.
-- A B.Tech GATE student would have been shown Diploma-level chapters as soon as that level is filled.
insert into mtb.content_levels (id, name_en, name_hi, depth, covers, sort)
values ('tech_higher', 'Technical (degree level)', 'तकनीकी (डिग्री स्तर)', 5, 'GATE, UPSC ESE (IES)', 19)
on conflict (id) do nothing;

update mtb.exams set content_level = 'tech_higher'
 where family_slug in ('gate', 'ese') and content_level is distinct from 'tech_higher';
