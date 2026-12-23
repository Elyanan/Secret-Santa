"use client";

import { useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useFocusTrap, useMounted, useScrollLock } from "@/lib/hooks";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Accessible label for the dialog. */
  label: string;
  size?: "md" | "lg" | "xl";
  /** Visually hide the default close button (provide your own). */
  hideClose?: boolean;
  role?: "dialog" | "alertdialog";
}

const sizes = { md: "sm:max-w-md", lg: "sm:max-w-2xl", xl: "sm:max-w-4xl" };

export function Dialog({
  open,
  onClose,
  children,
  label,
  size = "lg",
  hideClose = false,
  role = "dialog",
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { mounted, state } = useMounted(open);
  useScrollLock(open);
  useFocusTrap(open, panelRef, onClose);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div data-state={state} className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="overlay absolute inset-0 bg-forest-deep/70" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cn(
          "panel panel-up relative z-10 max-h-[92dvh] w-full overflow-y-auto overscroll-contain bg-ivory shadow-lift outline-none",
          "rounded-t-3xl sm:rounded-3xl",
          sizes[size],
        )}
      >
        {!hideClose && (
          <div className="sticky top-0 z-20 h-0">
            <button
              onClick={onClose}
              aria-label="Close dialog"
              className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-charcoal shadow-soft transition-transform hover:scale-105 active:scale-95"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}
