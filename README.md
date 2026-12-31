# Secret Santa — Yeneta Academy

A Christmas gift boutique for **Yeneta Academy**, built by the **Technology
Club** with the **Humanitarian Club**. Students buy Secret Santa gifts for one
another; all profits support the Humanitarian Club's Christmas fundraising.

Guests order without an account and pay by **manual Telebirr or CBE transfer**,
uploading a receipt. A single administrator verifies each payment, then
prepares and hand-delivers the gift within the school.

> **Status: live at <https://yenetasecretsanta.vercel.app>.**
> Pushing to `main` deploys to production. Whether customers can order is
> controlled by **Admin > Settings > Ordering is open**.

---

## Tech stack

| Concern            | Choice                                                          |
| ------------------ | --------------------------------------------------------------- |
| Framework          | Next.js 16 (App Router), React 19, TypeScript (strict)          |
| Styling / UI       | Tailwind CSS 3, lucide-react; motion is CSS and the Web Animations API              |
| Forms              | React Hook Form + Zod                                           |
| Backend            | **Supabase** — Postgres, Auth, Storage (`@supabase/ssr`, `supabase-js`) |
| Tests              | Vitest (unit, database, live security), Playwright (browser)                       |

Money is always **integer santim** (1 ETB = 100 santim); no floating point on currency.

---

## Supabase project

| Item       | Value                                              |
| ---------- | -------------------------------------------------- |
| Project    | `secret-santa-yeneta` (ref `kjsskpzbmhqhkajcrdjm`) |
| Region     | **eu-west-1** (Ireland)                            |
| Plan       | Free                                               |
| Migrations | `supabase/migrations/0001` … `0014` (all applied)  |
| Seed       | `supabase/seed.sql` (categories, settings, demo data flagged `is_demo`) |

| Migration | Purpose |
| --- | --- |
| 0001 | Extensions, `admin_profiles`, `is_admin()` |
| 0002 | Categories, products, product images, store settings, payment methods |
| 0003 | Orders, items, recipients, payment verifications, status history, audit log |
| 0004 | Default-deny RLS policies |
| 0005 | RPCs: storefront reads, `create_order`, approve/reject, fulfillment, demo purge |
| 0006 | Storage buckets and policies (`product-images` public, `receipts` private) |
| 0007 | Audit triggers on catalog and settings |
| 0008 | Product archiving; duplicate transaction-reference guard |
| 0009 | Checkout hardening (phone/message/item limits, receipt checks, total check); orphan-receipt listing |
| 0010 | Enforced fulfillment transitions; finance settings |
| 0011 | Payment-method guard: cannot be "configured" with empty or demo details |
| 0012 | Storage path rules, no bucket listing, receipt size/type check |
| 0013 | Least-privilege table grants for `anon` / `authenticated` |
| 0014 | Foreign-key indexes, RLS initplan optimization |
| 0015 | Simplified checkout: no recipient, optional transaction reference, `purchaser_section` (required for Grade 9) |
| 0016 | Every gift is anonymous: a trigger forces `reveal_purchaser` to false |
| 0017 | Flat ETB 70 gift wrapping charged by `create_order`; `admin_delete_product` |

To recreate the database in a fresh project, apply the migrations in order and
then run `seed.sql`.

---

## Getting started

```bash
npm install
cp .env.example .env.local      # fill in the two public values
npm run dev                     # http://localhost:3000
```

| Script                  | Purpose                                            |
| ----------------------- | -------------------------------------------------- |
| `npm run lint`          | ESLint                                             |
| `npm run typecheck`     | `tsc --noEmit`                                     |
| `npm test`              | Unit tests (no network)                            |
| `npm run test:security` | **Live** tests against Supabase as an anonymous user (read-only or refused writes) |
| `npm run build`         | Production build                                   |
| `npm run test:e2e`      | Browser tests of the whole shop (see below)        |

### Testing the whole shop locally

`scripts/local` runs the real migrations in an in-memory Postgres behind a
small stand-in for the Supabase API, so orders, uploads and admin actions can
be tried without touching the live project. Its sign-ins work only there.

```bash
npm run local:db                              # terminal 1
npm run local:build && npm run local:start    # terminal 2, http://localhost:3200
npm run test:e2e                              # terminal 3, needs Google Chrome
```

The admin and categories suites change the catalogue, so restart `local:db` before a second run.

### Environment variables

Only two, both public (see `.env.example`):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable key)

There is **no service-role key** anywhere in the app. Every privileged action
is authorized inside the database.

---

## Admin onboarding

Public sign-up is **disabled** in Supabase Auth, so accounts can only be
created by the project owner.

1. Supabase dashboard → **Authentication → Users → Add user → Create new user**.
   Enter the administrator's email and a strong password, then tick **Auto
   Confirm User**. The administrator chooses the password; it is never stored
   in this repository.
2. Dashboard → **SQL Editor** → run [`supabase/snippets/grant-admin.sql`](supabase/snippets/grant-admin.sql),
   replacing the email and display name.
3. Sign in at `/admin/login`.

An Auth user without an `admin_profiles` row is refused by both `proxy.ts`
and every admin RPC. To remove access, run [`revoke-admin.sql`](supabase/snippets/revoke-admin.sql).
Sessions expire normally; an expired session redirects to the login page with
a notice.

---

## How it works

### Storefront
- Products and settings are read through SECURITY DEFINER functions that never
  return internal cost. The homepage's list is cached for up to a minute and
  refreshed when an administrator changes something. The cart, checkout and
  `create_order` always use live data.
- **Surprise Me** picks only *published and available* products and shows every
  gift once before repeating. It never adds anything to the cart by itself.
- The cart lives in `localStorage` and is compared with the live shop when it
  opens and at checkout. Unavailable gifts are removed with a notice, and
  prices are refreshed.
- Products without an uploaded photo show an original illustration labelled
  "Sample" (`scripts/render`).
- Gifts with several photos scroll sideways, on the card and in the details:
  swipe on a phone, arrows or trackpad on a computer.
- Decorative motion pauses off screen and stops for visitors who prefer
  reduced motion.

### Checkout (guest)
Three steps: **your details** (name, grade, phone, plus **section, which is
asked of and required for Grade 9 only**), **gift options** (wrapping, optional
message), and **payment** (method and receipt upload). No gift recipient is
collected and no transaction reference is asked. Every gift is anonymous:
there is no option to reveal the buyer's name, and the database enforces it.

1. The receipt goes to `POST /api/receipts`. The server checks the real file
   type by magic bytes (JPG/PNG/PDF, max 4 MB; the browser shrinks larger
   photos first), applies a per-IP rate limit,
   and stores the file privately under a random path.
2. The order is created **only** by the `create_order` RPC, which:
   - recalculates every price and the flat ETB 70 wrap fee, and rejects a
     mismatched expected total
   - validates the phone number, grade, section (Grade 9), message length
     and item count; any recipient data sent is ignored
   - requires the uploaded receipt to exist and to be unused
   - is idempotent (client key), so a double click cannot create two orders
   - generates an unpredictable reference (`SS-XXXXXX`)
   - starts every order as **Pending Payment Verification**
3. Orders are refused while ordering is closed or when no payment method is
   enabled **and** configured.

Guests cannot read orders. The confirmation page shows what the browser just
submitted (via `sessionStorage`).

### Payments (Telebirr and CBE, manual only)
- In **Settings**, the administrator enters the account holder, number and
  instructions for each method, ticks **Show at checkout**, and confirms they
  are the real details. The database refuses to mark a method configured if
  its details are empty or still look like demo values.
- **Payments** shows pending receipts (via 5-minute signed URLs). The
  administrator checks the receipt against the account, then approves or
  rejects with a reason. The same receipt file can never be attached to two
  orders. Older orders that carry a transaction reference keep
  duplicate-reference detection, and a second approval of the same reference
  is **blocked by the database**.
- Every approval, rejection and status change is written to the status history
  and the audit log.

### Fulfillment
Seven states with enforced transitions (`lib/fulfillment.ts` mirrors the
database rules):

`Pending Payment Verification → Payment Confirmed → Preparing Gift → Ready for Delivery → Delivered`,
plus `Payment Rejected` and `Cancelled`.

Unpaid or rejected orders can never be marked preparing, ready or delivered.
The UI offers only valid next steps, and the database rejects anything else.

### Finance
Revenue counts only **confirmed** payments. Product cost and wrap cost are
private to the administrator. A banner warns when products sold are missing a
cost, so profit is shown as incomplete. Pending amounts and paid-then-cancelled
orders are shown separately.

### Products
Create, edit, publish or hide, mark unavailable, **archive and restore**,
or **delete**. Deleting is decided by the database: a product that appears in
any order is archived instead, so past orders keep their items. Up to 6
photos per product: validated, resized in the browser to at most 1600px
WebP/JPEG, with replace, remove and main-photo selection. Storage objects are
cleaned up on removal or a failed save.

### Categories
Add, rename, reorder or delete. The shop's filters follow this order and show
only categories that have a gift for sale. Renaming keeps the products.
Deleting a category in use first moves its products (archived ones too) to
another one you choose; the database refuses to delete it otherwise.

### Orders
Search (reference, name, section, phone), filters (grade, payment,
fulfillment), a detail view with the receipt and history, and **CSV export**
behind a privacy confirmation. Cells are escaped against spreadsheet formula
injection.

---

## Security model

- **Default-deny RLS on every table.**
  - `anon` can SELECT only categories, store settings and payment methods that
    are enabled and configured. Everything else goes through RPCs.
  - Admins can SELECT orders, but cannot UPDATE or DELETE them directly. Every
    order change goes through audited RPCs that check `is_admin()`.
  - Grants follow least privilege (migration 0013). TRUNCATE, TRIGGER and
    REFERENCES are revoked from the API roles.
- **Storage.**
  - `product-images`: public read by direct URL, no listing, admin-only writes.
  - `receipts`: private. Guests may only *insert* at a server-generated
    `YYYY-MM/uuid.ext` path. Admins read via short-lived signed URLs.
- **Auth.**
  - Public sign-up is disabled.
  - `/admin/*` is guarded by `proxy.ts` (`getUser` plus `is_admin`) and, again,
    by every RPC.
- **Live security tests** (`npm run test:security`) prove an anonymous client
  cannot read or modify private data.
  - 29 checks, covering orders, receipts, costs, the audit log, admin RPCs,
    storage listing, product-image writes and sign-up.
- **Advisors (reviewed).**
  - The remaining *security* warnings say SECURITY DEFINER functions are
    executable by `anon` and `authenticated`. This is intentional:
    - the storefront reads and `create_order` must be callable by guests
    - `is_admin()` must be callable by the app
    - admin RPCs are executable by `authenticated` only (never `anon`), and
      each one checks `is_admin()` internally and raises `not_authorized`
    - internal helpers (`gen_order_reference`, `receipt_object_ok`, trigger
      functions) are not executable by either API role
  - The remaining *performance* notes are "unused index" (a brand-new
    database) and multiple permissive SELECT policies on a few small tables.
    Neither matters at this scale.

---

## Privacy & data retention

Student data collected: purchaser name, grade, phone and (Grade 9 only)
section; an optional gift message; and a payment receipt image. Recipients
are not collected. Orders placed before migration 0015 may also hold a
recipient and a transaction reference.

- It is visible only to the administrator. It is never shown publicly and
  never logged by the app.
- CSV exports contain personal data. Store them securely and delete them once
  no longer needed.
- Receipt uploads that never became an order are removed with **Settings →
  Maintenance → Clean up receipts** (files older than 24 hours with no order).

**End of season (required):** once every gift is delivered and any refunds are
settled, follow [`supabase/snippets/end-of-season-deletion.sql`](supabase/snippets/end-of-season-deletion.sql):

1. Preview, then delete all orders. Items, recipients, verifications and
   history are deleted with them.
2. Trim order entries from the audit log.
3. Run **Clean up receipts** in Settings to delete the now-unreferenced
   receipt files.
4. Confirm the receipts bucket is empty.

Do this within **30 days** of the last delivery.

---

## Going-live checklist

1. Create the real administrator (see [Admin onboarding](#admin-onboarding)).
2. **Settings → Maintenance → Remove demo data** (seeded demo products and
   orders).
3. Add real products, with photos and costs.
4. Enter the real Telebirr and/or CBE details, tick **Show at checkout** and
   the confirmation box, and save.
5. Place one small real test order and verify it end to end. Then turn
   **Ordering is open** on. The dashboard shows a readiness banner until the
   store is ready.

### Deployment

- Vercel builds `main` automatically, with functions in Dublin beside the database.
- Any Node 22+ host that runs `next build && next start` also works.
- Set only the two `NEXT_PUBLIC_SUPABASE_*` variables.
- In Supabase → Authentication → URL configuration, set the Site URL to the
  production domain.
- `/api/receipts` keeps its rate limit in memory, per server instance. On a
  multi-instance or serverless host, consider a shared store (e.g. Upstash)
  if abuse appears. The database checks (receipt must exist and be unused, size
  and type limits) apply regardless.

---

## Project structure

```
app/
  (store)/              Storefront: home, our cause, checkout, confirmation
  admin/                Dashboard: login, overview, products, orders, payments,
                        fulfillment, finance, settings
  api/                  Receipt upload, live catalogue, cache refresh
components/             UI system, storefront, checkout, admin
lib/
  supabase/             Browser / server / middleware clients, generated types
  data/                 Storefront queries, admin API, row mappers
  fulfillment.ts        Transition rules (mirrors the database)
  finance.ts, csv.ts, image.ts, file-signature.ts, rate-limit.ts, …
proxy.ts                /admin route guard
supabase/
  migrations/           0001–0017
  seed.sql              Categories, settings, flagged demo data
  snippets/             grant-admin, revoke-admin, end-of-season-deletion
tests/                  Unit tests; security = live anonymous-access suite,
                        database = migrations in Postgres, e2e = browser
```

---

## Notes

- No shipping fees: gifts are hand-delivered within the school.
- No fabricated fundraising totals, testimonials, contact details or social
  accounts appear anywhere.
"# Secret-Santa" 
