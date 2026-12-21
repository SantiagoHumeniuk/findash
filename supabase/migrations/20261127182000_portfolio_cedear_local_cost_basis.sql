alter table public.transactions
  add column if not exists local_purchase_price_ars numeric;

comment on column public.transactions.local_purchase_price_ars is
  'ARS price per equivalent underlying share for a local CEDEAR buy or sale.';
