-- 0002_catalog_and_settings.sql
-- Product categories, products, product images, payment methods and store
-- settings. Prices are integer minor units (santim).

-- --- Categories -----------------------------------------------------------
create table if not exists public.categories (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique,
  slug          text not null unique,
  display_order int  not null default 0,
  created_at    timestamptz not null default now()
);

comment on table public.categories is 'Product categories shown in storefront filters.';

-- --- Products -------------------------------------------------------------
create table if not exists public.products (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 2 and 120),
  slug          text not null unique,
  description   text not null check (char_length(description) between 1 and 1000),
  category_id   uuid not null references public.categories (id) on delete restrict,
  price_minor   integer not null check (price_minor >= 0),
  -- Internal cost (santim). NEVER exposed to the public; used only for the
  -- administrator's private profit calculations.
  cost_minor    integer check (cost_minor is null or cost_minor >= 0),
  published     boolean not null default false,
  available     boolean not null default true,
  display_order int     not null default 0,
  is_demo       boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists products_published_available_idx
  on public.products (published, available);
create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_display_order_idx on public.products (display_order, created_at);
create index if not exists products_is_demo_idx on public.products (is_demo);

create trigger products_set_updated_at
  before update on public.products
  for each row execute procedure extensions.moddatetime (updated_at);

comment on column public.products.cost_minor is
  'Internal cost in santim. Private to administrators — never returned to public clients.';

-- --- Product images -------------------------------------------------------
create table if not exists public.product_images (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  storage_path  text not null,
  alt           text,
  display_order int  not null default 0,
  is_primary    boolean not null default false,
  created_at    timestamptz not null default now()
);

create index if not exists product_images_product_idx
  on public.product_images (product_id, display_order);

comment on table public.product_images is
  'Image object paths in the public "product-images" storage bucket.';

-- --- Payment methods ------------------------------------------------------
create table if not exists public.payment_methods (
  method         text primary key check (method in ('Telebirr', 'CBE')),
  account_holder text not null default '',
  account_number text not null default '',
  instructions   text not null default '',
  enabled        boolean not null default false,
  -- Marks whether this method still holds placeholder/demo account details.
  -- Real orders are blocked while any enabled method is unconfigured.
  configured     boolean not null default false,
  updated_at     timestamptz not null default now()
);

create trigger payment_methods_set_updated_at
  before update on public.payment_methods
  for each row execute procedure extensions.moddatetime (updated_at);

-- --- Store settings (single row) -----------------------------------------
create table if not exists public.store_settings (
  id             boolean primary key default true check (id),
  wrap_enabled   boolean not null default true,
  wrap_fee_minor integer not null default 0 check (wrap_fee_minor >= 0),
  -- Ordering is CLOSED until real product + payment data has been configured.
  ordering_open  boolean not null default false,
  site_note      text not null default '',
  updated_at     timestamptz not null default now()
);

create trigger store_settings_set_updated_at
  before update on public.store_settings
  for each row execute procedure extensions.moddatetime (updated_at);

comment on table public.store_settings is
  'Singleton store configuration (wrapping, ordering switch, site note).';
