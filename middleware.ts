import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Protects the administrator area. Only a signed-in administrator (a user
 * with an admin_profiles row, verified via the is_admin() RPC) may reach any
 * /admin page other than the login screen. Server-side authorization — RLS
 * is the ultimate guard, this just keeps the UX clean.
 */
export async function middleware(request: NextRequest) {
  const { response, supabase, user } = await updateSession(request);
  const path = request.nextUrl.pathname;
  const isLogin = path === "/admin/login";

  const redirectWithCookies = (to: string) => {
    const r = NextResponse.redirect(new URL(to, request.url));
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  if (!isLogin) {
    if (!user) {
      return redirectWithCookies(`/admin/login?next=${encodeURIComponent(path)}`);
    }
    const { data: isAdmin } = await supabase.rpc("is_admin");
    if (!isAdmin) return redirectWithCookies("/admin/login?error=forbidden");
  } else if (user) {
    const { data: isAdmin } = await supabase.rpc("is_admin");
    if (isAdmin) return redirectWithCookies("/admin");
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
