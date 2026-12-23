// @vitest-environment node
/**
 * Runs the real SQL migrations in an in-memory Postgres and checks the rules
 * that protect money, order history and administrator-only actions.
 */
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ADMIN_ID, OUTSIDER_ID, asCaller, createDatabase } from "../../scripts/local/database.mjs";

type Db = Awaited<ReturnType<typeof createDatabase>>;
let db: Db;
let ids: Record<string, string>;
let n = 0;

const one = async (sql: string, args: unknown[] = []) =>
  (await db.query<Record<string, any>>(sql, args)).rows[0];

async function receipt() {
  const path = `2026-12/00000000-0000-4000-8000-${String(++n).padStart(12, "0")}.jpg`;
  await db.query(
    `insert into storage.objects (bucket_id, name, metadata) values ('receipts', $1, '{"size": 1000, "mimetype": "image/jpeg"}')`,
    [path],
  );
  return path;
}

async function payload(over: Record<string, unknown> = {}) {
  return {
    idempotency_key: `key-${++n}`,
    purchaser: { fullName: "Test Student", grade: "Grade 11", phone: "0911000111" },
    giftWrap: false,
    paymentMethod: "Telebirr",
    items: [{ productId: ids["leather-card-holder"], quantity: 2 }],
    receipt: { path: await receipt(), fileName: "r.jpg", fileSize: 1000 },
    ...over,
  };
}

const order = (p: unknown, user: string | null = null) =>
  asCaller(db, user, async (tx) => {
    const r = await tx.query<{ r: any }>("select create_order($1::jsonb) r", [JSON.stringify(p)]);
    return r.rows[0].r;
  });
const del = (id: string, user: string | null) =>
  asCaller(db, user, async (tx) => {
    const r = await tx.query<{ r: any }>("select admin_delete_product($1) r", [id]);
    return r.rows[0].r;
  });

let base: Db;
beforeAll(async () => {
  base = await createDatabase();
}, 60_000);

beforeEach(async () => {
  db = (await base.clone()) as Db;
  const rows = (await db.query<{ id: string; slug: string }>("select id, slug from products")).rows;
  ids = Object.fromEntries(rows.map((r) => [r.slug, r.id]));
}, 30_000);

describe("gift wrapping", () => {
  it("adds exactly 70 ETB once per order, whatever the quantity", async () => {
    const r = await order(await payload({ giftWrap: true }));
    expect(r).toMatchObject({ subtotal_minor: 70000, wrap_fee_minor: 7000, total_minor: 77000 });
    expect(await one("select gift_wrap, wrap_fee_minor, total_minor from orders")).toEqual({
      gift_wrap: true, wrap_fee_minor: 7000, total_minor: 77000,
    });
  });

  it("charges nothing when it is not chosen", async () => {
    expect(await order(await payload())).toMatchObject({ wrap_fee_minor: 0, total_minor: 70000 });
  });

  it("ignores prices and fees sent by the browser and rejects a wrong total", async () => {
    const cheap = await payload({ giftWrap: true, wrapFee: 0, wrap_fee_minor: 0, total: 1 });
    expect((await order(cheap)).total_minor).toBe(77000);
    await expect(order(await payload({ giftWrap: true, expectedTotal: 70000 }))).rejects.toThrow("total_mismatch:77000");
  });

  it("refuses rather than silently drops wrapping when it is switched off", async () => {
    await db.exec("update store_settings set wrap_enabled = false");
    await expect(order(await payload({ giftWrap: true }))).rejects.toThrow("gift_wrap_unavailable");
  });
});

describe("order creation", () => {
  it("returns the first order when the same checkout is submitted again", async () => {
    const p = await payload();
    const a = await order(p);
    const b = await order(p);
    expect(b).toMatchObject({ id: a.id, reference: a.reference, idempotent: true });
    expect((await one("select count(*)::int c from orders")).c).toBe(1);
  });

  it("leaves nothing behind when an item is unavailable", async () => {
    const items = [
      { productId: ids["leather-card-holder"], quantity: 1 },
      { productId: ids["sport-silicone-watch"], quantity: 1 },
    ];
    await expect(order(await payload({ items }))).rejects.toThrow("product_unavailable");
    await expect(order(await payload({ items: [{ productId: "nonsense", quantity: 1 }] }))).rejects.toThrow(
      "product_unavailable:nonsense",
    );
    expect((await one("select count(*)::int c from orders")).c).toBe(0);
  });

  it("starts as pending, never as verified", async () => {
    await order(await payload({ payment_status: "Confirmed" }));
    expect((await one("select payment_status from orders")).payment_status).toBe("Pending");
  });
});

describe("product deletion", () => {
  it("is refused for visitors and for signed-in non-administrators", async () => {
    const id = ids["leather-card-holder"];
    await expect(del(id, null)).rejects.toThrow("permission denied");
    await expect(del(id, OUTSIDER_ID)).rejects.toThrow("not_authorized");
    for (const user of [null, OUTSIDER_ID, ADMIN_ID]) {
      await expect(asCaller(db, user, (tx) => tx.query("delete from products where id = $1", [id]))).rejects.toThrow(
        "permission denied",
      );
    }
    expect(await one("select id from products where id = $1", [id])).toBeTruthy();
  });

  it("permanently removes a product nobody ordered and returns its image files", async () => {
    const id = ids["silk-blend-scarf"];
    await db.query("insert into product_images (product_id, storage_path) values ($1, 'x/a.webp')", [id]);
    expect(await del(id, ADMIN_ID)).toEqual({ outcome: "deleted", image_paths: ["x/a.webp"] });
    expect(await one("select id from products where id = $1", [id])).toBeUndefined();
    await expect(del(id, ADMIN_ID)).rejects.toThrow("product_not_found");
  });

  it("archives an ordered product, keeps its order history and blocks new orders", async () => {
    const id = ids["leather-card-holder"];
    await order(await payload());
    expect(await del(id, ADMIN_ID)).toEqual({ outcome: "archived", image_paths: [] });
    expect(await one("select published, available, archived_at is not null archived from products where id = $1", [id])).toEqual(
      { published: false, available: false, archived: true },
    );
    expect(await one("select product_id, product_name, quantity from order_items")).toEqual({
      product_id: id, product_name: "Leather Card Holder", quantity: 2,
    });
    const shop = await asCaller(db, null, (tx) => tx.query<{ s: any[] }>("select storefront_products() s"));
    expect(shop.rows[0].s.some((p) => p.id === id)).toBe(false);
    await expect(order(await payload())).rejects.toThrow("product_unavailable");
    await expect(db.query("delete from products where id = $1", [id])).rejects.toThrow(/violates.*foreign key/);
  });

  it("clears demo data without breaking real orders", async () => {
    await order(await payload());
    const r = await asCaller(db, ADMIN_ID, (tx) => tx.query<{ r: any }>("select purge_demo_data() r"));
    expect(r.rows[0].r).toMatchObject({ products_archived: 1, products_deleted: 21 });
    expect((await one("select product_id from order_items")).product_id).toBe(ids["leather-card-holder"]);
  });
});
