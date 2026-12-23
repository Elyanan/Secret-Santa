import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Anonymous, cookie-free client for public storefront reads. Because it never
 * touches the request, pages that use it can be cached. No service-role key.
 *
 * Reads are live unless the caller passes caching options. This is explicit
 * because Next.js can otherwise reuse an earlier response, and checkout must
 * never see an old price.
 */
export function getPublicSupabase(cache?: { revalidate: number; tags: string[] }) {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) =>
          fetch(input, cache ? { ...init, next: cache } : { ...init, cache: "no-store" }),
      },
    },
  );
}
