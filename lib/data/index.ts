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
import { getSupabaseServerClient } from "@/lib/supabase/server";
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

export const dataProvider = {
  /** Storefront products — published and available only, no internal cost. */
  async getPublishedProducts(): Promise<Product[]> {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase.rpc("storefront_products");
    if (error) {
      console.error("storefront_products failed:", error.code);
      throw new DataUnavailableError();
    }
    return ((data ?? []) as unknown as StorefrontProductJson[]).map(
      mapStorefrontProduct,
    );
  },

  async getProductById(id: string): Promise<Product | undefined> {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase.rpc("get_storefront_product", {
      p_id: id,
    });
    if (error || !data) return undefined;
    return mapStorefrontProduct(data as unknown as StorefrontProductJson);
  },

  /** Public store + payment configuration (destination details only). */
  async getSettings(): Promise<PaymentSettings> {
    const supabase = getSupabaseServerClient();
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

export type DataProvider = typeof dataProvider;
