"use client";

import { usePathname } from "next/navigation";
import { AdminStoreProvider } from "@/components/admin/admin-store";
import { AdminShell } from "@/components/admin/admin-shell";

/**
 * Access to /admin is enforced server-side by middleware.ts (session +
 * is_admin()) and by Row Level Security in the database. The login screen
 * is rendered outside the data store, so nothing private loads before
 * authentication.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin/login") return <>{children}</>;

  return (
    <AdminStoreProvider>
      <AdminShell>{children}</AdminShell>
    </AdminStoreProvider>
  );
}
