"use client";

import { forwardRef, useId } from "react";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

/** Labelled form field wrapper with hint + error messaging. */
export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-charcoal"
      >
        {label}
        {required && (
          <span className="ml-0.5 text-cranberry" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p className="text-sm text-charcoal/75">{hint}</p>
      )}
      {error && (
        <p className="text-sm font-medium text-cranberry" role="alert" id={htmlFor ? `${htmlFor}-error` : undefined}>
          {error}
        </p>
      )}
    </div>
  );
}

const baseControl =
  "w-full min-h-11 rounded-xl border bg-white px-3.5 py-2.5 text-base text-charcoal sm:text-[0.95rem] placeholder:text-charcoal/60 transition-colors focus:border-forest focus:outline-none focus:ring-2 focus:ring-champagne/60 disabled:opacity-60";

export const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }
>(({ className, invalid, ...props }, ref) => (
  <input
    ref={ref}
    aria-invalid={invalid || undefined}
    aria-describedby={invalid && props.id ? `${props.id}-error` : undefined}
    className={cn(
      baseControl,
      invalid ? "border-cranberry" : "border-charcoal/25",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(({ className, invalid, ...props }, ref) => (
  <textarea
    ref={ref}
    aria-invalid={invalid || undefined}
    aria-describedby={invalid && props.id ? `${props.id}-error` : undefined}
    className={cn(
      baseControl,
      "min-h-[96px] resize-y",
      invalid ? "border-cranberry" : "border-charcoal/25",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }
>(({ className, invalid, children, ...props }, ref) => (
  <select
    ref={ref}
    aria-invalid={invalid || undefined}
    aria-describedby={invalid && props.id ? `${props.id}-error` : undefined}
    className={cn(
      baseControl,
      "appearance-none bg-[length:1.1rem] bg-[right_0.9rem_center] bg-no-repeat pr-10",
      invalid ? "border-cranberry" : "border-charcoal/25",
      className,
    )}
    style={{
      backgroundImage:
        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%23202521' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")",
    }}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";

/** Accessible toggle/checkbox row. */
export function CheckboxRow({
  label,
  description,
  checked,
  onChange,
  id: idProp,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
}) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-start gap-3 rounded-xl border border-charcoal/20 bg-white p-3.5 transition-colors hover:border-forest/40"
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 accent-forest"
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-charcoal">{label}</span>
        {description && (
          <span className="mt-0.5 block text-sm text-charcoal/75">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
