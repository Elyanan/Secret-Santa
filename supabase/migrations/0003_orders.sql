-- 0003_orders.sql
-- Orders and all related records. Product name + unit price are snapshotted
-- onto order_items so historical orders are unaffected by later edits.

-- Shared value domains (kept as CHECKs to mirror the frontend string unions).
--   grade:              'Grade 9' | 'Grade 10' | 'Grade 11' | 'Grade 12'
--   payment_method:     'Telebirr' | 'CBE'
--   payment_status:     'Pending' | 'Confirmed' | 'Rejected'
--   fulfillment_status: the seven lifecycle states.

create table if not exists public.orders (
  id                    uuid primary key default gen_random_uuid(),
  -- Unpredictable public reference (e.g. SS-7F3K9Q), generated server-side.
  reference             text not null unique,
  purchaser_name        text not null check (char_length(purchaser_name) between 2 and 120),
  purchaser_grade       text not null check (purchaser_grade in ('Grade 9','Grade 10','Grade 11','Grade 12')),
  purchaser_phone       text not null check (char_length(purchaser_phone) between 5 and 30),
  reveal_purchaser      boolean not null default false,
  gift_wrap             boolean not null default false,
  message               text check (message is null or char_length(message) <= 500),
  same_recipient        boolean not null default true,
  payment_method        text not null check (payment_method in ('Telebirr','CBE')),
  transaction_reference text not null check (char_length(transaction_reference) between 1 and 80),
  receipt_path          text,
  receipt_file_name     text,
  receipt_file_size     integer check (receipt_file_size is null or receipt_file_size >= 0),
  subtotal_minor        integer not null check (subtotal_minor >= 0),
  wrap_fee_minor        integer not null default 0 check (wrap_fee_minor >= 0),
  total_minor           integer not null check (total_minor >= 0),
  payment_status        text not null default 'Pending'
                          check (payment_status in ('Pending','Confirmed','Rejected')),
  fulfillment_status    text not null default 'Pending Payment Verification'
                          check (fulfillment_status in (
                            'Pending Payment Verification','Payment Rejected','Payment Confirmed',
                            'Preparing Gift','Ready for Delivery','Delivered','Cancelled')),
  rejection_reason      text,
  idempotency_key       text unique,
  is_demo               boolean not null default false,
  submitted_at          timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index if not exists orders_payment_status_idx     on public.orders (payment_status);
create index if not exists orders_fulfillment_status_idx on public.orders (fulfillment_status);
create index if not exists orders_submitted_at_idx       on public.orders (submitted_at desc);
create index if not exists orders_purchaser_name_idx     on public.orders (lower(purchaser_name));
create index if not exists orders_payment_txn_idx        on public.orders (payment_method, lower(transaction_reference));

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute procedure extensions.moddatetime (updated_at);

-- --- Order items (price snapshots) ---------------------------------------
create table if not exists public.order_items (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders (id) on delete cascade,
  -- Keep the row if the product is later deleted; the snapshot preserves history.
  product_id       uuid references public.products (id) on delete set null,
  product_name     text not null,
  unit_price_minor integer not null check (unit_price_minor >= 0),
  quantity         integer not null check (quantity > 0 and quantity <= 99),
  created_at       timestamptz not null default now()
);
create index if not exists order_items_order_idx on public.order_items (order_id);

-- --- Gift recipients ------------------------------------------------------
-- A row with order_item_id = NULL is the order's primary recipient.
-- When same_recipient = false, each item also has its own recipient row.
create table if not exists public.order_recipients (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders (id) on delete cascade,
  order_item_id uuid references public.order_items (id) on delete cascade,
  full_name     text not null check (char_length(full_name) between 2 and 120),
  grade         text not null check (grade in ('Grade 9','Grade 10','Grade 11','Grade 12')),
  section       text,
  created_at    timestamptz not null default now()
);
create index if not exists order_recipients_order_idx on public.order_recipients (order_id);

-- --- Payment verification history ----------------------------------------
create table if not exists public.payment_verifications (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders (id) on delete cascade,
  action     text not null check (action in ('Confirmed','Rejected')),
  reason     text,
  acted_by   uuid references auth.users (id),
  acted_at   timestamptz not null default now()
);
create index if not exists payment_verifications_order_idx on public.payment_verifications (order_id, acted_at);

-- --- Order status history -------------------------------------------------
create table if not exists public.order_status_history (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders (id) on delete cascade,
  kind        text not null check (kind in ('payment','fulfillment')),
  from_status text,
  to_status   text not null,
  note        text,
  changed_by  uuid references auth.users (id),
  changed_at  timestamptz not null default now()
);
create index if not exists order_status_history_order_idx on public.order_status_history (order_id, changed_at);

-- --- Administrative audit log --------------------------------------------
create table if not exists public.admin_audit_log (
  id         uuid primary key default gen_random_uuid(),
  actor      uuid references auth.users (id),
  action     text not null,
  entity     text,
  entity_id  text,
  details    jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
