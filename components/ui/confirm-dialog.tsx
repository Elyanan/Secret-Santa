"use client";

import { useRef } from "react";
import { Dialog } from "./dialog";
import { Button } from "./button";

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  loading = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<unknown>;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  children?: React.ReactNode;
}) {
  // A second click can land before `loading` has rendered, so state alone
  // cannot stop it from running the action twice.
  const running = useRef(false);
  const confirm = async () => {
    if (running.current) return;
    running.current = true;
    try {
      await onConfirm();
    } finally {
      running.current = false;
    }
  };

  return (
    <Dialog open={open} onClose={onClose} label={title} size="md" hideClose role="alertdialog">
      <div className="p-6">
        <h2 className="font-serif text-2xl text-forest-deep">
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-sm text-charcoal/75">{description}</p>
        )}
        {children && <div className="mt-4">{children}</div>}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            onClick={() => void confirm()}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
