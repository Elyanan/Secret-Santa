import * as z from "zod/mini";
import { GRADES, requiresSection } from "@/lib/types";
import { isValidEthiopianPhone } from "@/lib/utils";

// The site's Content-Security-Policy forbids eval, which zod otherwise tries.
z.config({ jitless: true });

const gradeSchema = z.enum(GRADES as [string, ...string[]], {
  error: "Please select a grade",
});

/**
 * Checkout form schema. Gift recipients are not collected (the recipient
 * stays anonymous) and no transaction reference is asked — the administrator
 * verifies payment from the uploaded receipt. Section is required only for
 * Grade 9 purchasers (mirrors create_order in the database).
 */
export const checkoutSchema = z.object({
  purchaser: z
    .object({
      fullName: z
        .string()
        .check(
          z.trim(),
          z.minLength(2, "Please enter your full name"),
          z.maxLength(80, "That name is too long"),
        ),
      grade: gradeSchema,
      section: z.optional(
        z.string().check(z.trim(), z.maxLength(40, "That section is too long")),
      ),
      phone: z
        .string()
        .check(
          z.trim(),
          z.minLength(1, "Please enter your phone number"),
          z.refine(isValidEthiopianPhone, "Enter a valid Ethiopian phone number"),
        ),
    })
    .check(
      z.superRefine((p, ctx) => {
        if (requiresSection(p.grade) && !p.section?.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["section"],
            message: "Please enter your section",
          });
        }
      }),
    ),
  message: z.optional(
    z.string().check(z.trim(), z.maxLength(280, "Message is too long")),
  ),
  paymentMethod: z.enum(["Telebirr", "CBE"], {
    error: "Please choose a payment method",
  }),
});

export type CheckoutFormValues = z.infer<typeof checkoutSchema>;

// Accepted receipt file types and max size. Checked in the browser for fast
// feedback, and again on the server (/api/receipts) by file signature.
export const ACCEPTED_RECEIPT_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "application/pdf",
];
export const ACCEPTED_RECEIPT_EXT = ".jpg,.jpeg,.png,.pdf";
/** Largest file sent to the server (the host rejects requests over 4.5 MB). */
export const MAX_RECEIPT_BYTES = 4 * 1024 * 1024;
/** Largest photo accepted for resizing in the browser before upload. */
export const MAX_RECEIPT_PHOTO_BYTES = 20 * 1024 * 1024;

export function validateReceiptFile(file: File): string | null {
  const nameOk = /\.(jpe?g|png|pdf)$/i.test(file.name);
  const typeOk =
    ACCEPTED_RECEIPT_TYPES.includes(file.type) || (file.type === "" && nameOk);
  if (!typeOk || !nameOk) {
    return "Please upload a JPG, JPEG, PNG or PDF file.";
  }
  if (file.size === 0) return "That file is empty. Please choose another one.";
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (isPdf && file.size > MAX_RECEIPT_BYTES) {
    return "That PDF is too large (maximum 4 MB). A screenshot of the receipt works too.";
  }
  if (file.size > MAX_RECEIPT_PHOTO_BYTES) {
    return "That picture is too large (maximum 20 MB).";
  }
  return null;
}

// --- Admin: product form -------------------------------------------------
export const productFormSchema = z.object({
  name: z
    .string()
    .check(
      z.trim(),
      z.minLength(2, "Enter a product name"),
      z.maxLength(80, "That name is too long"),
    ),
  category: z.string().check(z.minLength(1, "Choose a category")),
  price: z
    .number({ error: "Enter a price" })
    .check(
      z.positive("Price must be greater than 0"),
      z.maximum(1_000_000, "That price looks too high"),
    ),
  cost: z.optional(
    z
      .number({ error: "Enter a valid cost" })
      .check(
        z.nonnegative("Cost cannot be negative"),
        z.maximum(1_000_000, "That cost looks too high"),
      ),
  ),
  description: z
    .string()
    .check(
      z.trim(),
      z.minLength(10, "Add a short description (at least 10 characters)"),
      z.maxLength(600, "That description is too long"),
    ),
  image: z.optional(z.string().check(z.trim())),
  available: z.boolean(),
  published: z.boolean(),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

// --- Admin: category form ------------------------------------------------
export const MAX_CATEGORY_NAME = 30;
export const categoryNameSchema = z
  .string()
  .check(
    z.trim(),
    z.minLength(2, "Enter a category name"),
    z.maxLength(MAX_CATEGORY_NAME, "That name is too long"),
  );

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
