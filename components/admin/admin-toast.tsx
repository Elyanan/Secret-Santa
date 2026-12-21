"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useAdminStore } from "./admin-store";
import { cn } from "@/lib/utils";

const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info };

export function AdminToast() {
  const { notice, dismissNotice } = useAdminStore();
  const reduce = useReducedMotion();

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4 sm:bottom-6 sm:justify-end sm:px-6"
      aria-live={notice?.tone === "error" ? "assertive" : "polite"}
      role="status"
    >
      <AnimatePresence>
        {notice && (
          <motion.div
            key={notice.id}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={cn(
              "pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lift",
              notice.tone === "error"
                ? "border-cranberry/30 bg-white text-cranberry"
                : "border-forest/20 bg-white text-forest-deep",
            )}
          >
            {(() => {
              const Icon = ICONS[notice.tone];
              return <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />;
            })()}
            <p className="flex-1 leading-snug">{notice.message}</p>
            <button
              onClick={dismissNotice}
              aria-label="Dismiss notification"
              className="-mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-charcoal/40 hover:text-charcoal"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
