-- Jalankan sekali di Supabase > SQL Editor. Pengguna memakai auth.users bawaan Supabase.
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  phone text,
  note text,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  contact_id uuid not null,
  type text not null check (type in ('hutang', 'piutang')),
  amount bigint not null check (amount > 0 and amount <= 999999999999999),
  debt_date date not null,
  due_date date,
  description text,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  -- kontak harus milik pengguna yang sama
  foreign key (contact_id, user_id) references public.contacts (id, user_id) on delete cascade
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  debt_id uuid not null references public.debts(id) on delete cascade,
  amount bigint not null check (amount > 0),
  paid_at date not null,
  note text,
  created_at timestamptz not null default now()
);

create index on public.contacts (user_id);
create index on public.debts (user_id, debt_date desc);
create index on public.payments (debt_id);

-- Pembayaran tidak boleh melebihi sisa. Baris hutang dikunci agar dua input bersamaan tetap aman.
create function public.check_payment() returns trigger language plpgsql set search_path = '' as $$
declare total bigint; paid bigint;
begin
  select amount into total from public.debts
    where id = new.debt_id and deleted_at is null for update;
  if not found then raise exception 'Catatan tidak ditemukan'; end if;
  select coalesce(sum(amount), 0) into paid from public.payments
    where debt_id = new.debt_id and id <> new.id;
  if paid + new.amount > total then raise exception 'Pembayaran melebihi sisa'; end if;
  return new;
end $$;
create trigger payments_check before insert or update on public.payments
  for each row execute function public.check_payment();

-- Nominal tidak boleh lebih kecil dari yang sudah dibayar.
create function public.check_debt_amount() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.amount < (select coalesce(sum(amount), 0) from public.payments where debt_id = new.id) then
    raise exception 'Nominal lebih kecil dari yang sudah dibayar';
  end if;
  return new;
end $$;
create trigger debts_check before update of amount on public.debts
  for each row execute function public.check_debt_amount();

alter table public.contacts enable row level security;
alter table public.debts enable row level security;
alter table public.payments enable row level security;

create policy own_contacts on public.contacts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_debts on public.debts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_payments on public.payments for all to authenticated
  using (exists (select 1 from public.debts d where d.id = debt_id and d.user_id = (select auth.uid())))
  with check (exists (select 1 from public.debts d where d.id = debt_id and d.user_id = (select auth.uid())));

-- Sisa dihitung dari pembayaran. security_invoker membuat RLS tetap berlaku.
create view public.debt_summary with (security_invoker = true) as
select d.id, d.contact_id, c.name as contact_name, d.type, d.amount, d.debt_date, d.due_date,
       d.description,
       coalesce(p.paid, 0)::bigint as paid,
       (d.amount - coalesce(p.paid, 0))::bigint as remaining
from public.debts d
join public.contacts c on c.id = d.contact_id
left join (select debt_id, sum(amount) as paid from public.payments group by debt_id) p on p.debt_id = d.id
where d.deleted_at is null;

grant select, insert, update on public.contacts to authenticated;
grant select, insert, update on public.debts to authenticated;
grant select, insert, delete on public.payments to authenticated;
grant select on public.debt_summary to authenticated;
revoke all on public.contacts, public.debts, public.payments, public.debt_summary from anon;
