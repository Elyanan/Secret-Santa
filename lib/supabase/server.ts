import "server-only";

/**
 * Server Supabase client (publishable/anon key + the request's cookies).
 *
 * Used by server components and route handlers. When an administrator is
 * signed in, their session rides along in cookies and RLS grants admin
 * access; otherwise it behaves as the anonymous role. No service-role key.
 */
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";

export async function getSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component — cookie writes are handled by
            // proxy.ts. Safe to ignore here.
          }
        },
      },
    },
  );
}
