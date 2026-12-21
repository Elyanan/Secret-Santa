import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-charcoal/15 bg-white/40 px-6 py-16 text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-forest/8 text-forest">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <h3 className="font-serif text-xl font-light text-charcoal">{title}</h3>
      {description && (
        <p className="mt-2 max-w-sm text-sm text-charcoal/60">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
