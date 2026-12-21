import { describe, expect, it } from "vitest";
import type { Order, Product } from "@/lib/types";
import { computeFinance } from "@/lib/finance";
import { csvCell, ordersToCsv } from "@/lib/csv";
import { allowedStatuses, canTransition } from "@/lib/fulfillment";
import { detectReceiptType, sanitizeFileName } from "@/lib/file-signature";
import { reconcileCart } from "@/lib/cart-reconcile";
import { parseCheckoutError } from "@/lib/checkout-errors";
import { mapOrder, mapStorefrontProduct, usableMethods, mapSettings } from "@/lib/data/mappers";

const product = (id: string, price: number, cost?: number, extra: Partial<Product> = {}): Product => ({
  id,
  name: `Product ${id}`,
  price,
  cost,
  description: "desc",
  category: "Watches",
  available: true,
  published: true,
  createdAt: "2026-12-01T00:00:00Z",
  ...extra,
});

const order = (o: Partial<Order>): Order => ({
  id: Math.random().toString(36),
  reference: "SS-AAAAAA",
  purchaser: { fullName: "Hana", grade: "Grade 10", phone: "0911223344" },
  recipient: { fullName: "Abel", grade: "Grade 11" },
  items: [{ productId: "a", name: "Product a", unitPrice: 1000, quantity: 2 }],
  customization: { giftWrap: false, revealPurchaser: false, sameRecipient: true },
  payment: { method: "Telebirr", transactionReference: "TX1" },
  total: 2000,
  wrapFee: 0,
  paymentStatus: "Confirmed",
  fulfillmentStatus: "Payment Confirmed",
  submittedAt: "2026-12-10T00:00:00Z",
  ...o,
});

describe("finance", () => {
  const products = [product("a", 1000, 400), product("b", 3000)];

  it("counts only confirmed, non-cancelled orders as revenue", () => {
    const f = computeFinance(
      [
        order({ total: 2000 }),
        order({ paymentStatus: "Pending", fulfillmentStatus: "Pending Payment Verification", total: 5000 }),
        order({ paymentStatus: "Rejected", fulfillmentStatus: "Payment Rejected", total: 7000 }),
        order({ fulfillmentStatus: "Cancelled", total: 9000 }),
      ],
      products,
    );
    expect(f.revenue).toBe(2000);
    expect(f.pendingAmount).toBe(5000);
    expect(f.cancelledPaidAmount).toBe(9000);
    expect(f.productCost).toBe(800);
    expect(f.profit).toBe(1200);
    expect(f.incomplete).toBe(false);
  });

  it("flags profit as incomplete when a sold product has no cost", () => {
    const f = computeFinance(
      [order({ items: [{ productId: "b", name: "Product b", unitPrice: 3000, quantity: 1 }], total: 3000 })],
      products,
    );
    expect(f.incomplete).toBe(true);
    expect(f.unitsMissingCost).toBe(1);
    expect(f.productsMissingCost).toEqual(["Product b"]);
  });

  it("deducts wrapping cost per wrapped confirmed order", () => {
    const f = computeFinance(
      [order({ customization: { giftWrap: true, revealPurchaser: false, sameRecipient: true }, wrapFee: 500, total: 2500 })],
      products,
      300,
    );
    expect(f.wrapRevenue).toBe(500);
    expect(f.wrapCost).toBe(300);
    expect(f.profit).toBe(2500 - 800 - 300);
  });
});

describe("fulfillment transitions", () => {
  it("never allows unpaid orders to be prepared, readied or delivered", () => {
    const unpaid = { paymentStatus: "Pending" as const, fulfillmentStatus: "Pending Payment Verification" as const };
    expect(canTransition(unpaid, "Preparing Gift")).toBe(false);
    expect(canTransition(unpaid, "Ready for Delivery")).toBe(false);
    expect(canTransition(unpaid, "Delivered")).toBe(false);
    expect(canTransition(unpaid, "Cancelled")).toBe(true);
  });

  it("follows the confirmed pipeline", () => {
    const paid = { paymentStatus: "Confirmed" as const, fulfillmentStatus: "Payment Confirmed" as const };
    expect(allowedStatuses(paid)).toEqual([
      "Payment Confirmed",
      "Preparing Gift",
      "Ready for Delivery",
      "Cancelled",
    ]);
    expect(canTransition(paid, "Delivered")).toBe(false);
    expect(
      canTransition({ paymentStatus: "Confirmed", fulfillmentStatus: "Ready for Delivery" }, "Delivered"),
    ).toBe(true);
  });

  it("treats cancelled as terminal", () => {
    expect(allowedStatuses({ paymentStatus: "Confirmed", fulfillmentStatus: "Cancelled" })).toEqual(["Cancelled"]);
  });
});

describe("CSV export", () => {
  it("neutralises spreadsheet formulas and quotes special characters", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell("+251911")).toBe("'+251911");
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell("plain")).toBe("plain");
  });

  it("produces a header and one row per order", () => {
    const csv = ordersToCsv([order({ customization: { giftWrap: false, revealPurchaser: false, sameRecipient: true, message: "=1+1" } })]);
    const lines = csv.replace(/^\uFEFF/, "").split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("Reference");
    expect(lines[1]).toContain("'=1+1");
  });
});

describe("receipt file signatures", () => {
  it("detects JPEG, PNG and PDF by content", () => {
    expect(detectReceiptType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(detectReceiptType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(detectReceiptType(new TextEncoder().encode("%PDF-1.7"))).toBe("application/pdf");
  });

  it("rejects disguised files", () => {
    expect(detectReceiptType(new TextEncoder().encode("<html><script>"))).toBeNull();
    expect(detectReceiptType(new TextEncoder().encode("MZ\x90\x00"))).toBeNull();
    expect(detectReceiptType(new Uint8Array([]))).toBeNull();
  });

  it("sanitises file names", () => {
    expect(sanitizeFileName("../../etc/passwd")).toBe("....etcpasswd");
    expect(sanitizeFileName("<img onerror=x>.png")).toBe("img onerrorx.png");
    expect(sanitizeFileName("")).toBe("receipt");
  });
});

describe("cart reconciliation", () => {
  it("updates changed prices and removes unavailable products", () => {
    const old = [
      { product: product("a", 1000), quantity: 1 },
      { product: product("b", 2000), quantity: 2 },
      { product: product("c", 500), quantity: 1 },
    ];
    const live = [product("a", 1200), product("b", 2000, undefined, { available: false })];
    const r = reconcileCart(old, live);
    expect(r.items.map((i) => i.product.id)).toEqual(["a"]);
    expect(r.items[0].product.price).toBe(1200);
    expect(r.repriced).toEqual(["Product a"]);
    expect(r.removed.sort()).toEqual(["Product b", "Product c"]);
    expect(r.changed).toBe(true);
  });
});

describe("checkout error mapping", () => {
  it("maps server codes to friendly messages and extracts details", () => {
    expect(parseCheckoutError("rate_limited").message).toMatch(/wait a few minutes/);
    const unavailable = parseCheckoutError("product_unavailable:abc-123");
    expect(unavailable.code).toBe("product_unavailable");
    expect(unavailable.productId).toBe("abc-123");
    expect(parseCheckoutError("total_mismatch:45000").serverTotal).toBe(45000);
    expect(parseCheckoutError("something odd").message).toMatch(/try again/i);
  });
});

describe("mappers", () => {
  it("never carries cost on storefront products", () => {
    const p = mapStorefrontProduct({
      id: "1",
      name: "Watch",
      slug: "watch",
      description: "d",
      category: "Watches",
      price_minor: 100,
      available: true,
      created_at: "2026-01-01",
      // @ts-expect-error — a cost field must be ignored even if present
      cost_minor: 50,
    });
    expect(p.cost).toBeUndefined();
    expect(p.published).toBe(true);
  });

  it("only exposes payment methods that are enabled and configured", () => {
    const s = mapSettings(null, [
      { method: "Telebirr", account_holder: "A", account_number: "1", instructions: "i", enabled: true, configured: false, updated_at: "" },
      { method: "CBE", account_holder: "B", account_number: "2", instructions: "i", enabled: true, configured: true, updated_at: "" },
    ]);
    expect(usableMethods(s).map((m) => m.method)).toEqual(["CBE"]);
    expect(s.orderingOpen).toBe(false);
  });

  it("maps per-item recipients when gifts go to different people", () => {
    const o = mapOrder({
      id: "o1", reference: "SS-ABCDEF", purchaser_name: "Hana", purchaser_grade: "Grade 9",
      purchaser_phone: "0911", reveal_purchaser: false, gift_wrap: false, message: null,
      same_recipient: false, payment_method: "CBE", transaction_reference: "T",
      receipt_path: null, receipt_file_name: null, receipt_file_size: null,
      subtotal_minor: 100, wrap_fee_minor: 0, total_minor: 100, payment_status: "Pending",
      fulfillment_status: "Pending Payment Verification", rejection_reason: null,
      idempotency_key: null, is_demo: false, submitted_at: "2026-12-01", updated_at: "2026-12-01",
      order_items: [{ id: "i1", order_id: "o1", product_id: "p1", product_name: "Pen", unit_price_minor: 100, quantity: 1, created_at: "2026-12-01" }],
      order_recipients: [
        { id: "r0", order_id: "o1", order_item_id: null, full_name: "Abel", grade: "Grade 10", section: null, created_at: "" },
        { id: "r1", order_id: "o1", order_item_id: "i1", full_name: "Sara", grade: "Grade 12", section: "B", created_at: "" },
      ],
    } as never);
    expect(o.items[0].recipient).toEqual({ fullName: "Sara", grade: "Grade 12", section: "B" });
    expect(o.recipient?.fullName).toBe("Abel");
  });

  it("maps new orders without recipient or transaction reference", () => {
    const o = mapOrder({
      id: "o2", reference: "SS-GHJKLM", purchaser_name: "Hana", purchaser_grade: "Grade 9",
      purchaser_section: "9B", purchaser_phone: "0911", reveal_purchaser: false, gift_wrap: false,
      message: null, same_recipient: true, payment_method: "Telebirr", transaction_reference: null,
      receipt_path: "2026-12/x.png", receipt_file_name: "r.png", receipt_file_size: 10,
      subtotal_minor: 100, wrap_fee_minor: 0, total_minor: 100, payment_status: "Pending",
      fulfillment_status: "Pending Payment Verification", rejection_reason: null,
      idempotency_key: null, is_demo: false, submitted_at: "2026-12-01", updated_at: "2026-12-01",
      order_items: [], order_recipients: [],
    });
    expect(o.recipient).toBeUndefined();
    expect(o.payment.transactionReference).toBeUndefined();
    expect(o.purchaser.section).toBe("9B");
  });
});
