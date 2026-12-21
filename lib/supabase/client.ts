"use client";

/**
 * Browser Supabase client (publishable/anon key).
 *
 * Safe for the browser: it can only do what Row Level Security permits for
 * the anonymous role, plus whatever an authenticated administrator's own
 * session allows. A single instance is reused so auth state is shared.
 */
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

let client: ReturnType<typeof createBrowserClient<Database>> | undefined;

export function getSupabaseBrowserClient() {
  if (!client) {
    client = createBrowserClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
  }
  return client;
}
