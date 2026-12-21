/**
 * Storage bucket names and helpers shared across client and server.
 */
export const PRODUCT_IMAGE_BUCKET = "product-images";
export const RECEIPT_BUCKET = "receipts";

/** Build the public CDN URL for a product image object path. */
export function productImageUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path; // already a full URL
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return `${base}/storage/v1/object/public/${PRODUCT_IMAGE_BUCKET}/${path}`;
}
