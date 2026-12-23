"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  PackageOpen,
  RefreshCw,
  Clock,
  Gift,
  PackageCheck,
  ShoppingCart,
  TrendingUp,
  Truck,
} from "lucide-react";
import { useAdminStore } from "@/components/admin/admin-store";
import { AdminPageHeader, DemoNote } from "@/components/admin/page-header";
import {
  FulfillmentBadge,
  PaymentStatusBadge,
} from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { formatETB } from "@/lib/money";
import { usableMethods } from "@/lib/data/mappers";
import { formatDate } from "@/lib/utils";

export default function AdminOverviewPage() {
  const { stats, orders, settings, hasDemoData, refresh, refreshing } = useAdminStore();

  const readiness: string[] = [];
  if (usableMethods(settings).length === 0) {
    readiness.push("No payment method is enabled with real account details.");
  }
  if (!settings.orderingOpen) readiness.push("Ordering is closed to customers.");
  if (hasDemoData) readiness.push("Demonstration products or orders are still present.");

  const cards = [
    { label: "Total orders", value: stats.totalOrders, icon: ShoppingCart, tone: "text-forest" },
    { label: "Pending verification", value: stats.pendingVerification, icon: Clock, tone: "text-amber-600" },
    { label: "Confirmed payments", value: stats.confirmedPayments, icon: CheckCircle2, tone: "text-emerald-600" },
    { label: "Gifts being prepared", value: stats.preparing, icon: Gift, tone: "text-champagne-dark" },
    { label: "Ready for delivery", value: stats.readyForDelivery, icon: PackageOpen, tone: "text-sky-700" },
    { label: "Delivered orders", value: stats.delivered, icon: Truck, tone: "text-forest" },
  ];

  const recent = [...orders]
    .sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    )
    .slice(0, 5);

  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        description="A snapshot of Secret Santa orders and payments."
        action={
          <Button variant="outline" size="sm" onClick={() => void refresh()} loading={refreshing}>
            {!refreshing && <RefreshCw className="h-4 w-4" aria-hidden />}
            Refresh
          </Button>
        }
      />
      <DemoNote />

      {readiness.length > 0 && (
        <div className="mb-6 rounded-2xl border border-amber-300/60 bg-amber-50/70 p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <AlertTriangle className="h-4 w-4" aria-hidden /> Not ready for real orders yet
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-6 text-sm text-amber-900/80">
            {readiness.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <Link
            href="/admin/settings"
            className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-amber-900 underline-offset-2 hover:underline"
          >
            Open settings <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-charcoal/10 bg-white/60 p-5"
          >
            <card.icon className={`h-5 w-5 ${card.tone}`} aria-hidden />
            <p className="mt-3 font-serif text-3xl font-light text-forest-deep">
              {card.value}
            </p>
            <p className="mt-0.5 text-xs text-charcoal/75">{card.label}</p>
          </div>
        ))}

        {/* Confirmed sales — highlighted */}
        <div className="col-span-2 rounded-2xl bg-forest p-5 text-ivory lg:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wideish text-champagne">
                <TrendingUp className="h-3.5 w-3.5" aria-hidden /> Total
                confirmed sales
              </p>
              <p className="mt-2 font-serif text-4xl font-light">
                {formatETB(stats.confirmedSales)}
              </p>
            </div>
            <Link
              href="/admin/finance"
              className="hidden items-center gap-1 text-sm text-ivory/85 hover:text-champagne sm:flex"
            >
              Finance <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent orders */}
      <div className="mt-8 rounded-2xl border border-charcoal/10 bg-white/60 p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl font-light text-forest-deep">
            Recent orders
          </h2>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-sm font-medium text-forest hover:underline"
          >
            View all <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        {recent.length === 0 && (
          <p className="py-6 text-center text-sm text-charcoal/75">No orders yet.</p>
        )}
        <ul className="divide-y hairline">
          {recent.map((o) => (
            <li
              key={o.id}
              className="flex flex-wrap items-center gap-3 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium text-charcoal">
                  {o.reference}
                  <span className="ml-2 font-normal text-charcoal/75">
                    {o.purchaser.fullName}
                  </span>
                </p>
                <p className="text-xs text-charcoal/75">
                  {formatDate(o.submittedAt)} · {o.items.length} item
                  {o.items.length > 1 ? "s" : ""}
                </p>
              </div>
              <PaymentStatusBadge status={o.paymentStatus} />
              <FulfillmentBadge status={o.fulfillmentStatus} />
              <span className="ml-auto shrink-0 font-medium tabular-nums text-forest-deep">
                {formatETB(o.total)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Quick actions */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <QuickLink
          href="/admin/payments"
          icon={PackageCheck}
          title="Verify payments"
          body={`${stats.pendingVerification} awaiting review`}
        />
        <QuickLink
          href="/admin/fulfillment"
          icon={Truck}
          title="Update fulfillment"
          body="Track gift preparation & delivery"
        />
        <QuickLink
          href="/admin/products"
          icon={Gift}
          title="Manage products"
          body="Add, edit and publish gifts"
        />
      </div>
    </div>
  );
}

function QuickLink({
  href,
  icon: Icon,
  title,
  body,
}: {
  href: string;
  icon: typeof Gift;
  title: string;
  body: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-start gap-3 rounded-2xl border border-charcoal/10 bg-white/60 p-5 transition-colors hover:border-forest/40"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest/8 text-forest">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span>
        <span className="block text-sm font-semibold text-charcoal">
          {title}
        </span>
        <span className="mt-0.5 block text-xs text-charcoal/75">{body}</span>
      </span>
      <ArrowRight className="ml-auto h-4 w-4 text-charcoal/75 transition-colors group-hover:text-forest" aria-hidden />
    </Link>
  );
}
