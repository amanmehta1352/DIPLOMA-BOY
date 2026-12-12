-- 0179 Security advisor: fixed search_path for two helper functions (applied live 12 Dec 2026). No data change.
alter function mtb._cmd_robot_ok(text) set search_path = mtb, public, pg_temp;
alter function mtb._owner_mark(jsonb,text,text) set search_path = mtb, public, pg_temp;
