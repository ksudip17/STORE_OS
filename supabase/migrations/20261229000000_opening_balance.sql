-- Opening balances become real transactions, so history adds up to the balance.
-- Run in the Supabase SQL editor BEFORE deploying the matching code. Safe to re-run.

begin;

alter table public.transactions
  add column if not exists is_opening boolean not null default false;

-- Creates the customer and the opening entry together, or neither.
-- Runs as the caller, so row level security still applies.
create or replace function public.create_customer_with_opening_balance(
  p_store_id uuid,
  p_name text,
  p_phone text,
  p_address text,
  p_opening_balance numeric
) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  v_customer_id uuid;
begin
  insert into public.customers (store_id, name, phone, address, balance)
  values (p_store_id, p_name, p_phone, p_address, 0)
  returning id into v_customer_id;

  -- The balance trigger applies the amount. Negative = due, positive = advance.
  if p_opening_balance <> 0 then
    insert into public.transactions (customer_id, type, amount, description, is_opening)
    values (
      v_customer_id,
      case when p_opening_balance < 0 then 'sale' else 'payment' end,
      abs(p_opening_balance),
      'Opening balance',
      true
    );
  end if;
end $$;

revoke execute on function public.create_customer_with_opening_balance(uuid, text, text, text, numeric)
  from public, anon;
grant execute on function public.create_customer_with_opening_balance(uuid, text, text, text, numeric)
  to authenticated;

-- Add the missing entry for existing customers. Their balance must not change,
-- so the balance trigger is off while these rows go in.
alter table public.transactions disable trigger user;

insert into public.transactions (customer_id, type, amount, description, date, is_opening)
select
  c.id,
  case when c.balance - coalesce(h.total, 0) < 0 then 'sale' else 'payment' end,
  abs(c.balance - coalesce(h.total, 0)),
  'Opening balance',
  coalesce(c.created_at, now()),
  true
from public.customers c
left join (
  select customer_id, sum(case when type = 'payment' then amount else -amount end) as total
  from public.transactions
  group by customer_id
) h on h.customer_id = c.id
where c.balance - coalesce(h.total, 0) <> 0;

alter table public.transactions enable trigger user;

commit;
