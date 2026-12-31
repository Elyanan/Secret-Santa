import { describe, expect, it } from "vitest";
import { isValidEthiopianPhone } from "@/lib/utils";
import {
  categoryNameSchema,
  checkoutSchema,
  productFormSchema,
  validateReceiptFile,
  MAX_RECEIPT_BYTES,
  MAX_RECEIPT_PHOTO_BYTES,
} from "@/lib/validation";

describe("Ethiopian phone validation", () => {
  it.each([
    "0912345678",
    "0712345678",
    "+251912345678",
    "251712345678",
    "091 234 5678",
    "0912-345-678",
  ])("accepts valid number %s", (value) => {
    expect(isValidEthiopianPhone(value)).toBe(true);
  });

  it.each(["123", "0812345678", "0912", "abcdefg", "+1 555 123 4567"])(
    "rejects invalid number %s",
    (value) => {
      expect(isValidEthiopianPhone(value)).toBe(false);
    },
  );
});

describe("checkout schema", () => {
  const valid = {
    purchaser: { fullName: "Hana T", grade: "Grade 11", phone: "0912345678" },
    giftWrap: false,
    message: "",
    paymentMethod: "Telebirr",
  };

  it("accepts a valid payload without recipient or transaction reference", () => {
    expect(checkoutSchema.safeParse(valid).success).toBe(true);
  });

  it("requires a section for Grade 9 only", () => {
    const g9 = { ...valid, purchaser: { ...valid.purchaser, grade: "Grade 9" } };
    expect(checkoutSchema.safeParse(g9).success).toBe(false);
    expect(
      checkoutSchema.safeParse({ ...g9, purchaser: { ...g9.purchaser, section: "   " } }).success,
    ).toBe(false);
    expect(
      checkoutSchema.safeParse({ ...g9, purchaser: { ...g9.purchaser, section: "9B" } }).success,
    ).toBe(true);
    // Other grades are never asked.
    expect(checkoutSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects an invalid phone", () => {
    const result = checkoutSchema.safeParse({
      ...valid,
      purchaser: { ...valid.purchaser, phone: "123" },
    });
    expect(result.success).toBe(false);
  });

  it("rejects a missing payment method", () => {
    const result = checkoutSchema.safeParse({
      ...valid,
      paymentMethod: undefined,
    });
    expect(result.success).toBe(false);
  });
});

describe("product form schema", () => {
  it("requires a positive price and a category", () => {
    expect(
      productFormSchema.safeParse({
        name: "Test Gift",
        category: "Watches",
        price: 500,
        description: "A lovely test gift for everyone.",
        available: true,
        published: true,
      }).success,
    ).toBe(true);

    expect(
      productFormSchema.safeParse({
        name: "Test Gift",
        category: "Watches",
        price: 0,
        description: "A lovely test gift for everyone.",
        available: true,
        published: true,
      }).success,
    ).toBe(false);
  });
});

describe("category name schema", () => {
  it("trims names and refuses empty or very long ones", () => {
    expect(categoryNameSchema.parse("  Toys ")).toBe("Toys");
    expect(categoryNameSchema.safeParse("   ").success).toBe(false);
    expect(categoryNameSchema.safeParse("x".repeat(31)).success).toBe(false);
  });
});

describe("receipt file validation", () => {
  it("accepts large phone photos, which are resized before upload", () => {
    expect(validateReceiptFile(makeFile("r.jpg", "image/jpeg", MAX_RECEIPT_BYTES + 1))).toBeNull();
  });

  it("rejects empty files", () => {
    expect(validateReceiptFile(makeFile("r.jpg", "image/jpeg", 0))).not.toBeNull();
  });

  const makeFile = (name: string, type: string, size: number) =>
    ({ name, type, size }) as File;

  it("accepts jpg/png/pdf within size", () => {
    expect(validateReceiptFile(makeFile("r.jpg", "image/jpeg", 1000))).toBeNull();
    expect(validateReceiptFile(makeFile("r.png", "image/png", 1000))).toBeNull();
    expect(validateReceiptFile(makeFile("r.pdf", "application/pdf", 1000))).toBeNull();
  });

  it("rejects unsupported types", () => {
    expect(
      validateReceiptFile(makeFile("r.txt", "text/plain", 1000)),
    ).not.toBeNull();
  });

  it("rejects oversized files", () => {
    expect(
      validateReceiptFile(makeFile("r.pdf", "application/pdf", MAX_RECEIPT_BYTES + 1)),
    ).not.toBeNull();
    expect(
      validateReceiptFile(makeFile("r.jpg", "image/jpeg", MAX_RECEIPT_PHOTO_BYTES + 1)),
    ).not.toBeNull();
  });
});

describe("messages shown to people", () => {
  const messages = (r: { success: boolean; error?: { issues: { message: string }[] } }) =>
    r.success ? [] : r.error!.issues.map((i) => i.message);

  it("explains every empty checkout field in plain words", () => {
    const empty = { purchaser: { fullName: " ", grade: "", section: "", phone: "" }, message: "" };
    expect(messages(checkoutSchema.safeParse(empty))).toEqual(
      expect.arrayContaining([
        "Please enter your full name",
        "Please select a grade",
        "Please enter your phone number",
        "Please choose a payment method",
      ]),
    );
  });

  it("never falls back to a generic message in the product form", () => {
    const bad = {
      name: "x".repeat(81), category: "", price: Number.NaN, cost: 2_000_000,
      description: "x".repeat(601), available: true, published: true,
    };
    const shown = messages(productFormSchema.safeParse(bad));
    expect(shown).toHaveLength(5);
    expect(shown.join(" ")).not.toMatch(/invalid input/i);
  });
});
