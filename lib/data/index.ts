import "server-only";

/**
 * Public data access (server-side).
 *
 * Storefront reads go through SECURITY DEFINER RPCs that return only safe
 * columns for published products — internal costs, unpublished products and
 * all order data are never reachable from here. Administrator data is loaded
 * separately through the signed-in admin session (lib/data/admin-api.ts),
 * where Row Level Security enforces access.
 */
import type { PaymentSettings, Product } from "@/lib/types";
import { getPublicSupabase } from "@/lib/supabase/public";
import {
  mapSettings,
  mapStorefrontProduct,
  type StorefrontProductJson,
} from "./mappers";

export class DataUnavailableError extends Error {
  constructor(message = "The store is temporarily unavailable.") {
    super(message);
    this.name = "DataUnavailableError";
  }
}

/** Cache tag cleared by /api/admin/revalidate after an administrator's change. */
export const CATALOG_TAG = "catalog";

async function loadProducts(
  supabase: ReturnType<typeof getPublicSupabase>,
): Promise<Product[]> {
  const { data, error } = await supabase.rpc("storefront_products");
  if (error) {
    console.error("storefront_products failed:", error.code);
    throw new DataUnavailableError();
  }
  return ((data ?? []) as unknown as StorefrontProductJson[]).map(
    mapStorefrontProduct,
  );
}

export const dataProvider = {
  /** Live storefront products: published and available only, no internal cost. */
  getPublishedProducts: () => loadProducts(getPublicSupabase()),

  /** Public store + payment configuration (destination details only). */
  async getSettings(): Promise<PaymentSettings> {
    const supabase = getPublicSupabase();
    const [store, methods] = await Promise.all([
      supabase.from("store_settings").select("*").maybeSingle(),
      supabase.from("payment_methods").select("*"),
    ]);
    if (store.error || methods.error) {
      console.error("settings load failed");
      throw new DataUnavailableError();
    }
    return mapSettings(store.data, methods.data ?? []);
  },
};

/**
 * The homepage's copy of the catalogue, at most a minute old. The cart,
 * checkout and create_order always check live data, so a stale card can never
 * lead to a wrong price or an unavailable gift being ordered.
 */
export const getCachedProducts = () =>
  loadProducts(getPublicSupabase({ revalidate: 60, tags: [CATALOG_TAG] }));

/**
 * Category names in the administrator's order. Only the order of the filters
 * depends on this, so a failure must not take the homepage down.
 */
export async function getCachedCategoryNames(): Promise<string[]> {
  const { data, error } = await getPublicSupabase({ revalidate: 60, tags: [CATALOG_TAG] })
    .from("categories")
    .select("name")
    .order("display_order")
    .order("name");
  if (error) console.error("categories load failed:", error.code);
  return (data ?? []).map((c) => c.name);
}
