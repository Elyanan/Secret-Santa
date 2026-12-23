// @vitest-environment node
import { expect, it } from "vitest";
import { applyMigrations, asCaller, createDatabase } from "../../scripts/local/database.mjs";

it("0017 keeps every existing order unchanged and sets the 70 ETB fee", async () => {
  const db = await createDatabase({ upTo: "0016" });
  await db.exec(`
    update store_settings set wrap_fee_minor = 0;
    insert into storage.objects (bucket_id, name, metadata) values
      ('receipts', '2026-12/00000000-0000-4000-8000-000000000001.jpg', '{"size": 1000, "mimetype": "image/jpeg"}');
  `);
  const product = (await db.query<{ id: string }>("select id from products where slug = 'leather-card-holder'")).rows[0];
  const payload = {
    idempotency_key: "before-0017",
    purchaser: { fullName: "Test Student", grade: "Grade 11", phone: "0911000111" },
    giftWrap: true,
    paymentMethod: "Telebirr",
    items: [{ productId: product.id, quantity: 2 }],
    receipt: { path: "2026-12/00000000-0000-4000-8000-000000000001.jpg", fileName: "r.jpg", fileSize: 1000 },
  };
  await asCaller(db, null, (tx) => tx.query("select create_order($1::jsonb)", [JSON.stringify(payload)]));

  const snapshot = async () =>
    (await db.query("select jsonb_agg(o) o, (select jsonb_agg(i) from order_items i) i from orders o")).rows[0];
  const before = await snapshot();
  await applyMigrations(db, (f) => f.startsWith("0017"));

  expect(await snapshot()).toEqual(before);
  const settings = await db.query<{ wrap_fee_minor: number }>("select wrap_fee_minor from store_settings");
  expect(settings.rows[0].wrap_fee_minor).toBe(7000);
}, 90_000);
