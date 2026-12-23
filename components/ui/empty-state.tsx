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
    <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-champagne/50 bg-white/70 px-6 py-14 text-center">
      <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-cranberry/8 text-cranberry">
        <Icon className="h-7 w-7" aria-hidden />
      </span>
      <h2 className="font-serif text-2xl text-forest-deep">{title}</h2>
      {description && <p className="mt-2 max-w-sm text-[0.95rem] text-charcoal/75">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
