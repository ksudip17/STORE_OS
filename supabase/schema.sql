-- StoreOS database. Run once in the SQL editor of a NEW, empty Supabase project.

begin;

-- Tables ---------------------------------------------------------------------

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text,
  username   text,
  avatar_url text,
  updated_at timestamptz not null default now()
);

create table public.stores (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) between 1 and 50),
  type        text not null check (type in ('Retail', 'Wholesale', 'Online', 'Service')),
  description text check (char_length(description) <= 200),
  created_at  timestamptz not null default now()
);

-- balance: negative = customer owes (due), positive = paid ahead (advance)
create table public.customers (
  id         uuid primary key default gen_random_uuid(),
  store_id   uuid not null references public.stores (id) on delete cascade,
  name       text not null check (char_length(trim(name)) between 1 and 100),
  phone      text check (char_length(phone) <= 20),
  address    text check (char_length(address) <= 200),
  balance    numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create table public.transactions (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  type        text not null check (type in ('sale', 'payment')),
  amount      numeric(12,2) not null check (amount > 0),
  description text check (char_length(description) <= 300),
  product     text check (char_length(product) <= 150),
  quantity    numeric(12,2) check (quantity >= 0),
  rate        numeric(12,2) check (rate >= 0),
  date        timestamptz not null default now(),
  is_opening  boolean not null default false,
  -- set on the entry that cancels an earlier one
  reversal_of uuid,
  constraint transactions_reversal_of_key unique (reversal_of),
  constraint transactions_id_customer_key unique (id, customer_id),
  constraint transactions_reversal_of_fkey
    foreign key (reversal_of, customer_id)
    references public.transactions (id, customer_id) on delete cascade
);

create index on public.stores (user_id);
create index on public.customers (store_id);
create index on public.transactions (customer_id, date desc);

-- Balance: a sale subtracts, a payment adds ----------------------------------

-- Runs with its owner's permission because users cannot write balances themselves.
-- It only fires for transactions that already passed row level security.
create function public.update_customer_balance() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.customers
  set balance = balance + case when new.type = 'payment' then new.amount else -new.amount end
  where id = new.customer_id;
  return new;
end $$;

create trigger transactions_update_balance
  after insert on public.transactions
  for each row execute function public.update_customer_balance();

-- Customer with opening balance ---------------------------------------------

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

revoke execute on function public.create_customer_with_opening_balance(uuid, text, text, text, numeric)
  from public, anon;
grant execute on function public.create_customer_with_opening_balance(uuid, text, text, text, numeric)
  to authenticated;

-- Profile row for every new sign-up ------------------------------------------

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'avatar_url');
  return new;
end $$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row level security: users reach only their own data ------------------------

alter table public.profiles     enable row level security;
alter table public.stores       enable row level security;
alter table public.customers    enable row level security;
alter table public.transactions enable row level security;

-- Profiles: own row only
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Stores: owned by the user
create policy stores_owner on public.stores for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Customers: must belong to one of the user's stores
create policy customers_owner on public.customers for all to authenticated
  using (exists (
    select 1 from public.stores s
    where s.id = customers.store_id and s.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.stores s
    where s.id = customers.store_id and s.user_id = (select auth.uid())
  ));

-- Transactions: read and add only. No update or delete policy, so history cannot be
-- rewritten. Deleting a customer or store still cascades through the foreign keys.
create policy transactions_select on public.transactions for select to authenticated
  using (exists (
    select 1 from public.customers c
    join public.stores s on s.id = c.store_id
    where c.id = transactions.customer_id and s.user_id = (select auth.uid())
  ));
create policy transactions_insert on public.transactions for insert to authenticated
  with check (exists (
    select 1 from public.customers c
    join public.stores s on s.id = c.store_id
    where c.id = transactions.customer_id and s.user_id = (select auth.uid())
  ));

-- Data API access: signed-in users only --------------------------------------

revoke all on public.profiles, public.stores, public.customers, public.transactions
  from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.stores to authenticated;
-- customers: the balance column is written only by the balance trigger
grant select, delete on public.customers to authenticated;
grant insert (store_id, name, phone, address) on public.customers to authenticated;
grant update (name, phone, address) on public.customers to authenticated;
grant select, insert on public.transactions to authenticated;

-- Realtime -------------------------------------------------------------------

alter publication supabase_realtime
  add table public.stores, public.customers, public.transactions;

commit;
