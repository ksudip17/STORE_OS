-- Only transactions can change a customer's balance.
-- Run in the Supabase SQL editor after the earlier migrations. Safe to re-run.

begin;

-- The balance trigger now writes with its owner's permission. It only fires for
-- transactions that already passed row level security.
alter function public.update_customer_balance() security definer set search_path = '';

-- Same function as before, but the new customer takes the default balance of 0.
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
  insert into public.customers (store_id, name, phone, address)
  values (p_store_id, p_name, p_phone, p_address)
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

-- Signed-in users may write contact details, never the balance.
revoke insert, update on public.customers from anon, authenticated;
grant insert (store_id, name, phone, address) on public.customers to authenticated;
grant update (name, phone, address) on public.customers to authenticated;

commit;
