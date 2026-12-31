"use client";

/**
 * Administrator data access (browser, signed-in admin session).
 *
 * Every call runs with the administrator's own JWT, so Row Level Security
 * (is_admin()) decides what is allowed — there is no service-role key in the
 * browser. Sensitive transitions (payment approval/rejection, fulfillment)
 * go through SECURITY DEFINER RPCs that validate, record history and audit.
 */
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { PRODUCT_IMAGE_BUCKET, RECEIPT_BUCKET } from "@/lib/supabase/storage";
import {
  mapAdminProduct,
  mapOrder,
  mapSettings,
  mapStatusEvent,
  type AdminProductRow,
  type CategoryRow,
  type OrderRowFull,
} from "./mappers";
import type {
  FulfillmentStatus,
  Order,
  OrderStatusEvent,
  PaymentSettings,
  Product,
  ProductImage,
} from "@/lib/types";
import { optimizeImage, validateProductImage, MAX_IMAGE_UPLOAD_BYTES } from "@/lib/image";

const PRODUCT_SELECT = "*, categories(name), product_images(*)";
const ORDER_SELECT = "*, order_items(*), order_recipients(*)";

export class AdminApiError extends Error {
  constructor(
    message: string,
    public readonly sessionExpired = false,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

const FRIENDLY: Record<string, string> = {
  not_authorized: "You are not authorised to do that. Please sign in again.",
  already_confirmed: "This payment has already been approved.",
  already_rejected: "This payment has already been rejected.",
  duplicate_transaction_reference:
    "Another confirmed order already uses this transaction reference for the same payment method. Check the funds independently before approving.",
  order_cancelled: "Cancelled orders cannot be approved.",
  order_closed: "Payments on delivered or cancelled orders can no longer be changed.",
  payment_not_confirmed: "Confirm the payment before preparing or delivering this gift.",
  invalid_transition: "That status change isn't allowed from the order's current stage.",
  order_not_found: "Order not found — it may have been removed.",
  product_not_found: "That product has already been deleted. Refresh to update the list.",
  products_archived_unpublished: "Restore the product before publishing it.",
  payment_details_incomplete:
    "Fill in the account holder, number and instructions before marking a method as configured.",
  payment_details_are_demo:
    "These still look like demonstration details. Enter the real account details before marking the method as configured.",
  payment_number_invalid: "Please check the account number — it looks too short.",
  store_settings_note_len: "The site note is too long (maximum 400 characters).",
  payment_methods_instr_len: "Payment instructions are too long (maximum 600 characters).",
  categories_name_key: "There is already a category with that name.",
  products_category_id_fkey:
    "Some products still use this category. Refresh, then choose where to move them.",
  products_slug_key: "A product with a similar name already exists. Please try again.",
};

type PgError = { message?: string; code?: string; details?: string } | null;

function fail(error: PgError, fallback: string): never {
  const msg = error?.message ?? "";
  if (
    error?.code === "PGRST301" ||
    /jwt|token|refresh/i.test(msg) ||
    error?.code === "401"
  ) {
    throw new AdminApiError("Your session has expired. Please sign in again.", true);
  }
  const key = Object.keys(FRIENDLY).find((k) => msg.includes(k));
  throw new AdminApiError(key ? FRIENDLY[key] : fallback);
}

const sb = () => getSupabaseBrowserClient();

// --- Session -----------------------------------------------------------------

export async function getAdminIdentity(): Promise<{ email: string; displayName: string } | null> {
  const { data } = await sb().auth.getUser();
  const user = data.user;
  if (!user) return null;
  const { data: profile } = await sb()
    .from("admin_profiles")
    .select("email, display_name")
    .eq("user_id", user.id)
    .maybeSingle();
  return {
    email: profile?.email ?? user.email ?? "",
    displayName: profile?.display_name ?? "Administrator",
  };
}

export async function signOut() {
  await sb().auth.signOut();
}

// --- Loads -------------------------------------------------------------------

export async function fetchCategories(): Promise<CategoryRow[]> {
  const { data, error } = await sb().from("categories").select("*").order("display_order").order("name");
  if (error) fail(error, "Could not load categories.");
  return data ?? [];
}

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await sb()
    .from("products")
    .select(PRODUCT_SELECT)
    .order("display_order")
    .order("created_at");
  if (error) fail(error, "Could not load products.");
  return ((data ?? []) as unknown as AdminProductRow[]).map(mapAdminProduct);
}

export async function fetchOrders(): Promise<Order[]> {
  const { data, error } = await sb()
    .from("orders")
    .select(ORDER_SELECT)
    .order("submitted_at", { ascending: false });
  if (error) fail(error, "Could not load orders.");
  return ((data ?? []) as unknown as OrderRowFull[]).map(mapOrder);
}

export async function fetchSettings(): Promise<PaymentSettings> {
  const [store, methods] = await Promise.all([
    sb().from("store_settings").select("*").maybeSingle(),
    sb().from("payment_methods").select("*"),
  ]);
  if (store.error) fail(store.error, "Could not load settings.");
  if (methods.error) fail(methods.error, "Could not load payment methods.");
  return mapSettings(store.data, methods.data ?? []);
}

export async function fetchWrapUnitCost(): Promise<number> {
  const { data, error } = await sb()
    .from("finance_settings")
    .select("wrap_unit_cost_minor")
    .maybeSingle();
  if (error) fail(error, "Could not load finance settings.");
  return data?.wrap_unit_cost_minor ?? 0;
}

export async function fetchOrderHistory(orderId: string): Promise<OrderStatusEvent[]> {
  const { data, error } = await sb()
    .from("order_status_history")
    .select("*")
    .eq("order_id", orderId)
    .order("changed_at");
  if (error) fail(error, "Could not load order history.");
  return (data ?? []).map(mapStatusEvent);
}

// --- Categories --------------------------------------------------------------

export async function createCategory(name: string, displayOrder: number): Promise<void> {
  const { error } = await sb()
    .from("categories")
    .insert({ name, slug: slugify(name), display_order: displayOrder });
  if (error) fail(error, "Could not add the category.");
}

/** Products point at the category's id, so they follow a new name by themselves. */
export async function renameCategory(id: string, name: string): Promise<void> {
  const { error } = await sb().from("categories").update({ name }).eq("id", id).select("id").single();
  if (error) fail(error, "Could not rename the category.");
}

/** Save the order given, writing only the rows whose position changed. */
export async function reorderCategories(ordered: CategoryRow[]): Promise<void> {
  for (const [i, c] of ordered.entries()) {
    if (c.display_order === i + 1) continue;
    const { error } = await sb().from("categories").update({ display_order: i + 1 }).eq("id", c.id);
    if (error) fail(error, "Could not save the new order.");
  }
}

/**
 * Delete a category, first moving its products (archived ones too) elsewhere.
 * The database refuses to delete a category that still has products.
 */
export async function deleteCategory(id: string, moveTo?: string): Promise<void> {
  if (moveTo) {
    const moved = await sb().from("products").update({ category_id: moveTo }).eq("category_id", id);
    if (moved.error) fail(moved.error, "Could not move the products.");
  }
  const { error } = await sb().from("categories").delete().eq("id", id);
  if (error) fail(error, "Could not delete the category.");
}

// --- Products ----------------------------------------------------------------

export interface ProductInput {
  name: string;
  /** Category name. */
  category: string;
  /** minor units */
  price: number;
  /** minor units, optional */
  cost?: number;
  description: string;
  available: boolean;
  published: boolean;
}

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "gift"}-${suffix}`;
}

function categoryId(categories: CategoryRow[], name: string): string {
  const c = categories.find((x) => x.name === name);
  if (!c) throw new AdminApiError(`Unknown category "${name}".`);
  return c.id;
}

export async function createProduct(
  input: ProductInput,
  categories: CategoryRow[],
  displayOrder: number,
): Promise<Product> {
  const { data, error } = await sb()
    .from("products")
    .insert({
      name: input.name,
      slug: slugify(input.name),
      description: input.description,
      category_id: categoryId(categories, input.category),
      price_minor: input.price,
      cost_minor: input.cost ?? null,
      available: input.available,
      published: input.published,
      display_order: displayOrder,
    })
    .select(PRODUCT_SELECT)
    .single();
  if (error) fail(error, "Could not create the product.");
  return mapAdminProduct(data as unknown as AdminProductRow);
}

export async function updateProduct(
  id: string,
  input: ProductInput,
  categories: CategoryRow[],
): Promise<Product> {
  const { data, error } = await sb()
    .from("products")
    .update({
      name: input.name,
      description: input.description,
      category_id: categoryId(categories, input.category),
      price_minor: input.price,
      cost_minor: input.cost ?? null,
      available: input.available,
      published: input.published,
    })
    .eq("id", id)
    .select(PRODUCT_SELECT)
    .single();
  if (error) fail(error, "Could not save the product.");
  return mapAdminProduct(data as unknown as AdminProductRow);
}

export async function setProductCost(id: string, cost: number | null): Promise<void> {
  const { error } = await sb().from("products").update({ cost_minor: cost }).eq("id", id);
  if (error) fail(error, "Could not save the cost.");
}

/** Soft-archive: hidden everywhere, history preserved, restorable. */
export async function archiveProduct(id: string): Promise<Product> {
  const { data, error } = await sb()
    .from("products")
    .update({ archived_at: new Date().toISOString(), published: false, available: false })
    .eq("id", id)
    .select(PRODUCT_SELECT)
    .single();
  if (error) fail(error, "Could not archive the product.");
  return mapAdminProduct(data as unknown as AdminProductRow);
}

export interface DeleteResult {
  /** "archived" when past orders contain the product, so their records stay. */
  outcome: "deleted" | "archived";
}

/**
 * Delete a product. The database decides (admin_delete_product): a product
 * nobody has ordered is removed for good, an ordered one is archived.
 */
export async function deleteProduct(id: string): Promise<DeleteResult> {
  const { data, error } = await sb().rpc("admin_delete_product", { p_product_id: id });
  if (error) fail(error, "Could not delete the product.");
  const d = data as unknown as { outcome: DeleteResult["outcome"]; image_paths: string[] };
  if (d.image_paths.length > 0) {
    // The product is already gone; a leftover file is harmless.
    await sb()
      .storage.from(PRODUCT_IMAGE_BUCKET)
      .remove(d.image_paths)
      .catch(() => undefined);
  }
  return { outcome: d.outcome };
}

/** Ask the shop to show catalogue or settings changes straight away. */
export function refreshStorefront(): void {
  void fetch("/api/admin/revalidate", { method: "POST" }).catch(() => undefined);
}

export async function restoreProduct(id: string): Promise<Product> {
  const { data, error } = await sb()
    .from("products")
    .update({ archived_at: null })
    .eq("id", id)
    .select(PRODUCT_SELECT)
    .single();
  if (error) fail(error, "Could not restore the product.");
  return mapAdminProduct(data as unknown as AdminProductRow);
}

// --- Product images ----------------------------------------------------------

function randomId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}

/**
 * Optimise, upload and register one photograph. The storage object is
 * removed again if the database row cannot be created, so no orphan files.
 */
export async function uploadProductImage(
  productId: string,
  file: File,
  existing: ProductImage[],
): Promise<void> {
  const invalid = validateProductImage(file);
  if (invalid) throw new AdminApiError(invalid);

  const optimized = await optimizeImage(file);
  if (optimized.blob.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new AdminApiError("Even after optimisation this image is over 5 MB. Please use a smaller photo.");
  }

  const path = `${productId}/${randomId()}.${optimized.ext}`;
  const up = await sb()
    .storage.from(PRODUCT_IMAGE_BUCKET)
    .upload(path, optimized.blob, {
      contentType: optimized.type,
      cacheControl: "31536000",
      upsert: false,
    });
  if (up.error) fail({ message: up.error.message }, "Could not upload the photo.");

  const { error } = await sb()
    .from("product_images")
    .insert({
      product_id: productId,
      storage_path: path,
      is_primary: existing.length === 0,
      display_order: existing.length,
    });
  if (error) {
    await sb().storage.from(PRODUCT_IMAGE_BUCKET).remove([path]);
    fail(error, "Could not save the photo.");
  }
}

/** Delete a photograph's row and its file; promote another to primary. */
export async function removeProductImage(
  productId: string,
  image: ProductImage,
  remaining: ProductImage[],
): Promise<void> {
  if (!image.id) return;
  const { error } = await sb().from("product_images").delete().eq("id", image.id);
  if (error) fail(error, "Could not remove the photo.");
  await sb().storage.from(PRODUCT_IMAGE_BUCKET).remove([image.path]);

  if (image.isPrimary) {
    const next = remaining.find((i) => i.id && i.id !== image.id);
    if (next?.id) await setPrimaryImage(productId, next.id);
  }
}

export async function setPrimaryImage(productId: string, imageId: string): Promise<void> {
  const clear = await sb()
    .from("product_images")
    .update({ is_primary: false })
    .eq("product_id", productId);
  if (clear.error) fail(clear.error, "Could not update the main photo.");
  const set = await sb()
    .from("product_images")
    .update({ is_primary: true })
    .eq("id", imageId);
  if (set.error) fail(set.error, "Could not update the main photo.");
}

export async function fetchProduct(id: string): Promise<Product> {
  const { data, error } = await sb()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("id", id)
    .single();
  if (error) fail(error, "Could not reload the product.");
  return mapAdminProduct(data as unknown as AdminProductRow);
}

// --- Payments & fulfillment ----------------------------------------------------

export async function approvePayment(orderId: string): Promise<void> {
  const { error } = await sb().rpc("admin_approve_payment", { p_order_id: orderId });
  if (error) fail(error, "Could not approve the payment.");
}

export async function rejectPayment(orderId: string, reason?: string): Promise<void> {
  const { error } = await sb().rpc("admin_reject_payment", {
    p_order_id: orderId,
    p_reason: reason?.trim() || undefined,
  });
  if (error) fail(error, "Could not reject the payment.");
}

export async function setFulfillment(orderId: string, status: FulfillmentStatus): Promise<void> {
  const { error } = await sb().rpc("admin_set_fulfillment", {
    p_order_id: orderId,
    p_status: status,
  });
  if (error) fail(error, "Could not update the order status.");
}

export async function fetchOrder(orderId: string): Promise<Order> {
  const { data, error } = await sb()
    .from("orders")
    .select(ORDER_SELECT)
    .eq("id", orderId)
    .single();
  if (error) fail(error, "Could not reload the order.");
  return mapOrder(data as unknown as OrderRowFull);
}

/** Short-lived signed URL for a private receipt (admin RLS required). */
export async function getReceiptUrl(path: string, download = false): Promise<string> {
  const { data, error } = await sb()
    .storage.from(RECEIPT_BUCKET)
    .createSignedUrl(path, 300, download ? { download: true } : undefined);
  if (error || !data) fail({ message: error?.message }, "Could not open the receipt.");
  return data.signedUrl;
}

// --- Settings ----------------------------------------------------------------

export async function saveSettings(s: PaymentSettings): Promise<void> {
  const store = await sb()
    .from("store_settings")
    .update({
      wrap_enabled: s.wrapEnabled,
      wrap_fee_minor: Math.max(0, Math.round(s.wrapFee)),
      ordering_open: s.orderingOpen,
      site_note: s.siteNote.trim(),
    })
    .eq("id", true);
  if (store.error) fail(store.error, "Could not save store settings.");

  const methods = await sb()
    .from("payment_methods")
    .upsert(
      [s.telebirr, s.cbe].map((a) => ({
        method: a.method,
        account_holder: a.accountHolder.trim(),
        account_number: a.accountNumber.trim(),
        instructions: a.instructions.trim(),
        enabled: a.enabled,
        configured: a.configured,
      })),
      { onConflict: "method" },
    );
  if (methods.error) fail(methods.error, "Could not save payment accounts.");
}

export async function saveWrapUnitCost(minor: number): Promise<void> {
  const { error } = await sb()
    .from("finance_settings")
    .update({ wrap_unit_cost_minor: Math.max(0, Math.round(minor)) })
    .eq("id", true);
  if (error) fail(error, "Could not save the wrapping cost.");
}

// --- Maintenance ---------------------------------------------------------------

export async function purgeDemoData(): Promise<{ orders: number; products: number; archived: number }> {
  const { data, error } = await sb().rpc("purge_demo_data");
  if (error) fail(error, "Could not remove demonstration data.");
  const d = (data ?? {}) as { orders_deleted?: number; products_deleted?: number; products_archived?: number };
  return { orders: d.orders_deleted ?? 0, products: d.products_deleted ?? 0, archived: d.products_archived ?? 0 };
}

/** Delete receipt files older than 24h that never became an order. */
export async function cleanupOrphanReceipts(): Promise<number> {
  const { data, error } = await sb().rpc("list_orphan_receipts", { p_older_than_hours: 24 });
  if (error) fail(error, "Could not check for abandoned receipts.");
  const names = (data ?? []) as string[];
  if (names.length === 0) return 0;
  const { error: rmError } = await sb().storage.from(RECEIPT_BUCKET).remove(names);
  if (rmError) fail({ message: rmError.message }, "Could not delete abandoned receipts.");
  return names.length;
}
