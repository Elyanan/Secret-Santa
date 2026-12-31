"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  LayoutDashboard,
  Loader2,
  LogOut,
  type LucideIcon,
  Menu,
  Package,
  Receipt,
  Settings,
  ShoppingCart,
  Tags,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import { Wordmark } from "@/components/layout/wordmark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAdminStore } from "./admin-store";
import { AdminToast } from "./admin-toast";

const NAV: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Categories", href: "/admin/categories", icon: Tags },
  { label: "Orders", href: "/admin/orders", icon: ShoppingCart },
  { label: "Payments", href: "/admin/payments", icon: Receipt },
  { label: "Fulfillment", href: "/admin/fulfillment", icon: Truck },
  { label: "Finance", href: "/admin/finance", icon: Wallet },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { status, loadError, identity, signOut, refresh } = useAdminStore();

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
  };

  const accountBlock = (
    <div className="space-y-3">
      {identity && (
        <p className="truncate text-xs text-ivory/85" title={identity.email}>
          Signed in as <span className="text-ivory/85">{identity.email}</span>
        </p>
      )}
      <button
        onClick={handleSignOut}
        disabled={signingOut}
        className="flex items-center gap-2 text-xs font-medium text-ivory/85 transition-colors hover:text-champagne disabled:opacity-50"
      >
        {signingOut ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
        ) : (
          <LogOut className="h-3.5 w-3.5" aria-hidden />
        )}
        Sign out
      </button>
      <Link href="/" className="block text-xs text-ivory/85 transition-colors hover:text-champagne">
        ← Back to storefront
      </Link>
    </div>
  );

  let content: React.ReactNode = children;
  if (status === "loading") {
    content = (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-charcoal/75" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-forest" aria-hidden />
        <p className="text-sm">Loading dashboard…</p>
      </div>
    );
  } else if (status === "error") {
    content = (
      <div className="mx-auto mt-16 max-w-md rounded-2xl border border-cranberry/20 bg-white p-8 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-cranberry" aria-hidden />
        <h1 className="mt-4 font-serif text-xl text-forest-deep">We couldn&rsquo;t load the dashboard</h1>
        <p className="mt-2 text-sm text-charcoal/75">{loadError}</p>
        <Button className="mt-6" onClick={() => void refresh()}>Try again</Button>
      </div>
    );
  }

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const navList = (
    <nav className="flex flex-col gap-1" aria-label="Admin">
      {NAV.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMenuOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-forest text-ivory"
                : "text-ivory/85 hover:bg-ivory/10 hover:text-ivory",
            )}
          >
            <item.icon className="h-4 w-4" aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-ivory-warm lg:grid lg:grid-cols-[260px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col bg-forest-deep p-5 lg:flex">
        <div className="mb-8">
          <Wordmark tone="light" />
          <p className="mt-3 inline-flex rounded-full bg-champagne/20 px-2.5 py-0.5 text-[0.62rem] font-medium uppercase tracking-wideish text-champagne">
            Admin
          </p>
        </div>
        {navList}
        <div className="mt-auto border-t border-ivory/10 pt-4">{accountBlock}</div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-charcoal/10 bg-forest-deep px-4 py-3 lg:hidden">
        <Wordmark tone="light" />
        <button
          onClick={() => setMenuOpen(true)}
          aria-label="Open admin menu"
          className="flex h-10 w-10 items-center justify-center rounded-full text-ivory hover:bg-ivory/10"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-charcoal/50"
            onClick={() => setMenuOpen(false)}
            aria-hidden
          />
          <div className="absolute left-0 top-0 h-full w-72 bg-forest-deep p-5">
            <div className="mb-8 flex items-center justify-between">
              <Wordmark tone="light" />
              <button
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center rounded-full text-ivory hover:bg-ivory/10"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            {navList}
            <div className="mt-6 border-t border-ivory/10 pt-4">{accountBlock}</div>
          </div>
        </div>
      )}

      {/* Content */}
      <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-10">
        <div className="mx-auto max-w-5xl">{content}</div>
      </main>
      <AdminToast />
    </div>
  );
}
