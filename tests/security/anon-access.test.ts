/**
 * Live security tests — run against the real Supabase project as the
 * ANONYMOUS role (the public publishable key, exactly what any visitor has).
 *
 *   npm run test:security
 *
 * Every test here is either read-only or an attempted write that must be
 * refused, so running it never changes data. Requires NEXT_PUBLIC_SUPABASE_URL
 * and NEXT_PUBLIC_SUPABASE_ANON_KEY (from .env.local); skipped otherwise.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const run = URL && KEY ? describe : describe.skip;

let anon: SupabaseClient;
const FAKE_ID = "00000000-0000-0000-0000-000000000000";

run("anonymous visitors (RLS / grants)", () => {
  beforeAll(() => {
    anon = createClient(URL!, KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  });

  describe("cannot read private data", () => {
    const privateTables = [
      "orders",
      "order_items",
      "order_recipients",
      "payment_verifications",
      "order_status_history",
      "admin_audit_log",
      "admin_profiles",
      "finance_settings",
      "products", // raw table carries internal cost — public uses an RPC
      "product_images",
    ];
    for (const table of privateTables) {
      it(`returns no rows from ${table}`, async () => {
        const { data, error } = await anon.from(table).select("*").limit(5);
        // Either refused outright or filtered to nothing by RLS.
        expect(error ? [] : data).toEqual([]);
      });
    }

    it("cannot see product costs through the storefront RPC", async () => {
      const { data, error } = await anon.rpc("storefront_products");
      expect(error).toBeNull();
      const list = data as Record<string, unknown>[];
      expect(Array.isArray(list)).toBe(true);
      for (const p of list) {
        expect(p).not.toHaveProperty("cost_minor");
        expect(p).not.toHaveProperty("published");
        expect(p.available).toBe(true);
      }
    });

    it("only sees payment methods that are enabled and confirmed", async () => {
      const { data, error } = await anon.from("payment_methods").select("*");
      expect(error).toBeNull();
      for (const m of data ?? []) {
        expect(m.enabled).toBe(true);
        expect(m.configured).toBe(true);
      }
    });

    it("cannot list receipts", async () => {
      const list = await anon.storage.from("receipts").list("", { limit: 10 });
      expect(list.data ?? []).toEqual([]);
    });

    it("cannot download a receipt by path", async () => {
      const dl = await anon.storage.from("receipts").download("2026-12/" + FAKE_ID + ".png");
      expect(dl.data).toBeNull();
    });

    it("cannot mint signed receipt URLs", async () => {
      const signed = await anon.storage.from("receipts").createSignedUrl("anything.png", 60);
      expect(signed.data).toBeNull();
    });

    it("cannot enumerate the product image bucket", async () => {
      const list = await anon.storage.from("product-images").list("", { limit: 10 });
      expect(list.data ?? []).toEqual([]);
    });

    it("cannot call the orphan-receipt finder", async () => {
      const { error } = await anon.rpc("list_orphan_receipts", { p_older_than_hours: 1 });
      expect(error).not.toBeNull();
    });
  });

  describe("cannot modify anything", () => {
    it("cannot change product prices", async () => {
      const { data, error } = await anon
        .from("products")
        .update({ price_minor: 1 })
        .neq("id", FAKE_ID)
        .select("id");
      expect(error ? [] : data).toEqual([]);
    });

    it("cannot insert products", async () => {
      const { error } = await anon.from("products").insert({
        name: "Hack",
        slug: "hack",
        description: "x",
        category_id: FAKE_ID,
        price_minor: 1,
      });
      expect(error).not.toBeNull();
    });

    it("cannot delete products, directly or through the admin function", async () => {
      // FAKE_ID matches no product, so nothing could be lost even if this
      // protection were ever broken.
      const direct = await anon.from("products").delete().eq("id", FAKE_ID).select("id");
      expect(direct.error).not.toBeNull();
      const rpc = await anon.rpc("admin_delete_product", { p_product_id: FAKE_ID });
      expect(rpc.error?.code).toBe("42501");
    });

    it("cannot insert orders directly (must go through create_order)", async () => {
      const { error } = await anon.from("orders").insert({
        reference: "SS-HACKED",
        purchaser_name: "x",
        purchaser_grade: "Grade 9",
        purchaser_phone: "0911111111",
        payment_method: "CBE",
        transaction_reference: "x",
        payment_status: "Confirmed",
      } as never);
      expect(error).not.toBeNull();
    });

    it("cannot approve or reject payments", async () => {
      const approve = await anon.rpc("admin_approve_payment", { p_order_id: FAKE_ID });
      expect(approve.error).not.toBeNull();
      const reject = await anon.rpc("admin_reject_payment", { p_order_id: FAKE_ID, p_reason: "x" });
      expect(reject.error).not.toBeNull();
    });

    it("cannot change fulfillment or purge data", async () => {
      const f = await anon.rpc("admin_set_fulfillment", { p_order_id: FAKE_ID, p_status: "Delivered" });
      expect(f.error).not.toBeNull();
      const purge = await anon.rpc("purge_demo_data");
      expect(purge.error).not.toBeNull();
    });

    it("cannot change payment accounts or store settings", async () => {
      const pm = await anon
        .from("payment_methods")
        .update({ account_number: "0999999999" })
        .eq("method", "Telebirr")
        .select("method");
      expect(pm.error ? [] : pm.data).toEqual([]);
      const ss = await anon
        .from("store_settings")
        .update({ ordering_open: true })
        .eq("id", true)
        .select("id");
      expect(ss.error ? [] : ss.data).toEqual([]);
    });

    it("cannot grant itself administrator rights", async () => {
      const { error } = await anon
        .from("admin_profiles")
        .insert({ user_id: FAKE_ID, email: "x@example.com" });
      expect(error).not.toBeNull();
    });

    it("cannot write receipts outside the server-generated path shape", async () => {
      const { error } = await anon.storage
        .from("receipts")
        .upload(`evil-${Date.now()}.png`, new Blob([new Uint8Array([0x89, 0x50])], { type: "image/png" }));
      expect(error).not.toBeNull();
    });

    it("cannot upload product photos", async () => {
      const { error } = await anon.storage
        .from("product-images")
        .upload(`x/${Date.now()}.png`, new Blob([new Uint8Array([1])], { type: "image/png" }));
      expect(error).not.toBeNull();
    });
  });

  describe("authentication", () => {
    it("public registration is disabled", async () => {
      const { data, error } = await anon.auth.signUp({
        email: `signup-probe-${Date.now()}@example.com`,
        password: `Probe-${Math.random().toString(36).slice(2)}-${Date.now()}`,
      });
      expect(data.user).toBeNull();
      expect(error?.message ?? "").toMatch(/signups? not allowed|disabled/i);
    });
  });

  describe("checkout safeguards", () => {
    it("is_admin() is false for visitors", async () => {
      const { data } = await anon.rpc("is_admin");
      expect(data).toBe(false);
    });

    it("refuses orders whose receipt does not exist", async () => {
      const { error } = await anon.rpc("create_order", {
        payload: {
          idempotency_key: `test-${Date.now()}`,
          purchaser: { fullName: "Test Student", grade: "Grade 10", phone: "0911223344" },
          paymentMethod: "CBE",
          transactionReference: "TEST-REF",
          receipt: { path: `2026-12/${FAKE_ID}.png` },
          primaryRecipient: { fullName: "Someone", grade: "Grade 11" },
          items: [{ productId: FAKE_ID, quantity: 1 }],
        },
      });
      // Refused before anything is written (closed, method, or receipt check).
      expect(error).not.toBeNull();
      expect(error!.message).toMatch(
        /ordering_closed|payment_method_unavailable|receipt_not_found/,
      );
    });
  });
});
