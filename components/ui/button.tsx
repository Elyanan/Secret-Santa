import { forwardRef } from "react";
import Link from "next/link";
import { StarLoader } from "@/components/festive/decor";
import { cn } from "@/lib/utils";

type Variant = "festive" | "primary" | "secondary" | "outline" | "ghost" | "danger" | "outline-light";
type Size = "sm" | "md" | "lg";

const variantClasses: Record<Variant, string> = {
  /** The shop's main call to action. */
  festive:
    "bg-cranberry text-white shadow-[inset_0_-3px_0_rgba(0,0,0,0.22),0_12px_22px_-12px_rgba(165,18,31,0.75)] hover:bg-cranberry-light",
  primary: "bg-forest text-white shadow-[inset_0_-3px_0_rgba(0,0,0,0.2)] hover:bg-forest-light",
  secondary: "bg-champagne text-forest-deep shadow-[inset_0_-3px_0_rgba(0,0,0,0.14)] hover:bg-champagne-light",
  outline: "border border-forest/35 bg-white text-forest hover:border-forest hover:bg-forest/5",
  "outline-light": "border border-champagne-light/60 text-ivory hover:border-champagne-light hover:bg-white/10",
  ghost: "text-charcoal hover:bg-charcoal/5",
  danger: "bg-cranberry text-white shadow-[inset_0_-3px_0_rgba(0,0,0,0.22)] hover:bg-cranberry-light",
};

const sizeClasses: Record<Size, string> = {
  sm: "min-h-10 px-4 text-sm",
  md: "min-h-11 px-6 text-[0.95rem]",
  lg: "min-h-[3.25rem] px-8 text-base",
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-full py-2 text-center font-semibold transition duration-200 ease-settle hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60";

export function buttonClasses(opts?: {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  className?: string;
}): string {
  const { variant = "primary", size = "md", fullWidth, className } = opts ?? {};
  return cn(base, variantClasses[variant], sizeClasses[size], fullWidth && "w-full", className);
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { variant = "primary", size = "md", loading = false, fullWidth = false, className, children, disabled, type = "button", ...props },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...props}
    >
      {loading && <StarLoader />}
      {children}
    </button>
  ),
);
Button.displayName = "Button";

/** A link styled as a button (for navigation CTAs). */
export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  children,
  ...props
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  className?: string;
  children: React.ReactNode;
} & Omit<React.ComponentProps<typeof Link>, "href" | "className">) {
  return (
    <Link href={href} className={buttonClasses({ variant, size, fullWidth, className })} {...props}>
      {children}
    </Link>
  );
}
