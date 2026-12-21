"use client";

import { useAdminStore } from "./admin-store";

export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-serif text-2xl font-light text-forest-deep sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 text-sm text-charcoal/55">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * Shown only while seeded demonstration records exist. Disappears
 * automatically once the administrator removes demo data in Settings.
 */
export function DemoNote({ children }: { children?: React.ReactNode }) {
  const { hasDemoData } = useAdminStore();
  if (!hasDemoData) return null;
  return (
    <p className="mb-6 rounded-lg border border-champagne/40 bg-champagne/10 px-4 py-2.5 text-xs text-champagne-dark">
      {children ??
        "Some records here are demonstration data (marked “Demo”). Remove them in Settings before launch."}
    </p>
  );
}
