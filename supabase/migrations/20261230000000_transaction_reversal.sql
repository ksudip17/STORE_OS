-- A wrong entry is corrected by an opposite entry that points back to it.
-- Run in the Supabase SQL editor BEFORE deploying the matching code. Run once.

begin;

alter table public.transactions
  add column reversal_of uuid,
  -- an entry can be reversed only once
  add constraint transactions_reversal_of_key unique (reversal_of),
  -- needed so the foreign key can also require the same customer
  add constraint transactions_id_customer_key unique (id, customer_id),
  add constraint transactions_reversal_of_fkey
    foreign key (reversal_of, customer_id)
    references public.transactions (id, customer_id) on delete cascade;

commit;
