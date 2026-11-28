-- 0035_credits_billing.sql: prepaid call credits, Razorpay payment orders, plans, and an atomic ledger function.
-- Billing is opt-in per workspace (organization_plans.billing_enabled) so existing workspaces keep calling untouched.

create table if not exists public.organization_plans (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  plan text not null default 'payg' check (plan in ('payg', 'starter', 'pro', 'business')),
  billing_enabled boolean not null default false,
  rate_per_min_paise integer not null default 500 check (rate_per_min_paise >= 0),
  period_end timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_wallets (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  balance_paise bigint not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  kind text not null check (kind in ('topup', 'plan', 'usage', 'bonus', 'refund', 'adjustment')),
  amount_paise bigint not null,
  balance_after_paise bigint not null,
  description text,
  ref text,
  call_id uuid references public.calls(id) on delete set null,
  details jsonb not null default '{}',
  created_by uuid,
  created_at timestamptz not null default now()
);
create unique index if not exists credit_transactions_ref_key on public.credit_transactions (organization_id, ref) where ref is not null;
create index if not exists credit_transactions_org_time_idx on public.credit_transactions (organization_id, created_at desc);

create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  razorpay_order_id text not null unique,
  razorpay_payment_id text,
  purpose text not null check (purpose in ('topup', 'plan')),
  plan text,
  amount_paise bigint not null check (amount_paise >= 100),
  credits_paise bigint not null check (credits_paise >= 0),
  status text not null default 'created' check (status in ('created', 'paid', 'failed')),
  created_by uuid,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists payment_orders_org_time_idx on public.payment_orders (organization_id, created_at desc);

alter table public.organization_plans enable row level security;
alter table public.credit_wallets enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.payment_orders enable row level security;

-- Members read their own workspace's billing data; every write goes through the server (service_role).
drop policy if exists "members read plan" on public.organization_plans;
create policy "members read plan" on public.organization_plans for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists "members read wallet" on public.credit_wallets;
create policy "members read wallet" on public.credit_wallets for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists "admins read credit transactions" on public.credit_transactions;
create policy "admins read credit transactions" on public.credit_transactions for select to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.org_role[]));
drop policy if exists "admins read payment orders" on public.payment_orders;
create policy "admins read payment orders" on public.payment_orders for select to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.org_role[]));

grant select on public.organization_plans, public.credit_wallets, public.credit_transactions, public.payment_orders to authenticated;
grant all on public.organization_plans, public.credit_wallets, public.credit_transactions, public.payment_orders to service_role;

-- Atomic ledger entry. Idempotent per (organization, ref): replaying a webhook or a call sync never double-charges.
create or replace function public.apply_credit(
  _org uuid, _kind text, _amount_paise bigint, _description text, _ref text default null,
  _call_id uuid default null, _details jsonb default '{}', _by uuid default null
) returns table (applied boolean, balance_paise bigint)
language plpgsql security definer set search_path = public as $$
declare
  new_balance bigint;
begin
  insert into public.credit_wallets (organization_id, balance_paise) values (_org, 0) on conflict (organization_id) do nothing;
  perform 1 from public.credit_wallets where organization_id = _org for update;

  if _ref is not null and exists (select 1 from public.credit_transactions where organization_id = _org and ref = _ref) then
    return query select false, w.balance_paise from public.credit_wallets w where w.organization_id = _org;
    return;
  end if;

  update public.credit_wallets set balance_paise = credit_wallets.balance_paise + _amount_paise, updated_at = now()
    where organization_id = _org returning credit_wallets.balance_paise into new_balance;

  insert into public.credit_transactions (organization_id, kind, amount_paise, balance_after_paise, description, ref, call_id, details, created_by)
    values (_org, _kind, _amount_paise, new_balance, _description, _ref, _call_id, coalesce(_details, '{}'), _by);

  return query select true, new_balance;
end $$;
revoke execute on function public.apply_credit(uuid, text, bigint, text, text, uuid, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.apply_credit(uuid, text, bigint, text, text, uuid, jsonb, uuid) to service_role;

do $$
declare t text;
begin
  foreach t in array array['credit_wallets', 'credit_transactions'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
