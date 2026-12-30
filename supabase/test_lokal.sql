-- HANYA untuk PostgreSQL lokal kosong (meniru auth Supabase). Jangan jalankan di Supabase.
\set ON_ERROR_STOP on
create role anon; create role authenticated;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
\ir schema.sql
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');

create function public.harus_gagal(q text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'OK ditolak: %', sqlerrm; return; end;
  raise exception 'SEHARUSNYA GAGAL: %', q;
end $$;

set role authenticated;
set test.uid = '00000000-0000-0000-0000-00000000000a';
insert into contacts (id, name) values ('10000000-0000-0000-0000-000000000001', 'Budi');
insert into debts (id, contact_id, type, amount, debt_date)
  values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'hutang', 100000, '2026-12-01');
insert into payments (debt_id, amount, paid_at) values ('20000000-0000-0000-0000-000000000001', 40000, '2026-12-02');
select harus_gagal($$insert into payments (debt_id, amount, paid_at) values ('20000000-0000-0000-0000-000000000001', 60001, '2026-12-03')$$);
select harus_gagal($$update debts set amount = 39999$$);
do $$ begin assert (select remaining from debt_summary) = 60000, 'sisa salah'; end $$;

set test.uid = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  assert (select count(*) from debt_summary) = 0 and (select count(*) from payments) = 0
     and (select count(*) from contacts) = 0, 'data bocor';
end $$;
select harus_gagal($$insert into payments (debt_id, amount, paid_at) values ('20000000-0000-0000-0000-000000000001', 1, '2026-12-03')$$);
select harus_gagal($$insert into debts (contact_id, type, amount, debt_date) values ('10000000-0000-0000-0000-000000000001', 'hutang', 1, '2026-12-01')$$);

set test.uid = '00000000-0000-0000-0000-00000000000a';
update debts set deleted_at = now();
do $$ begin assert (select count(*) from debt_summary) = 0, 'soft delete gagal'; end $$;
reset role; set role anon;
select harus_gagal('select * from debts');
\echo SEMUA UJI LULUS
