"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import { ACCEPTED_RECEIPT_EXT, MAX_RECEIPT_BYTES, formatFileSize, validateReceiptFile } from "@/lib/validation";
import { prepareReceipt } from "@/lib/image";
import { StarLoader } from "@/components/festive/decor";
import { cn } from "@/lib/utils";

export interface ReceiptState {
  file: File;
  previewUrl: string | null; // object URL for images
}

export function ReceiptUpload({
  value,
  onChange,
  error,
}: {
  value: ReceiptState | null;
  onChange: (next: ReceiptState | null) => void;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Release each preview once it is replaced or the page closes.
  const previewUrl = value?.previewUrl;
  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const handleFiles = async (files: FileList | null) => {
    const chosen = files?.[0];
    if (!chosen || busy) return;
    setLocalError(null);
    const problem = validateReceiptFile(chosen);
    if (problem) {
      setLocalError(problem);
      return;
    }
    setBusy(true);
    const file = await prepareReceipt(chosen);
    setBusy(false);
    if (file.size > MAX_RECEIPT_BYTES) {
      setLocalError("We couldn't shrink that picture enough. Please upload a screenshot of the receipt.");
      return;
    }
    onChange({ file, previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null });
  };

  const choose = () => {
    // Allows picking the same file again after an error.
    if (inputRef.current) inputRef.current.value = "";
    inputRef.current?.click();
  };

  const shownError = localError ?? error;

  return (
    <div data-invalid={shownError ? "true" : undefined}>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_RECEIPT_EXT}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => void handleFiles(e.target.files)}
        aria-label="Payment receipt file"
      />

      {!value ? (
        <button
          type="button"
          onClick={choose}
          disabled={busy}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            "flex w-full flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-colors",
            dragging
              ? "border-forest bg-forest/8"
              : shownError
                ? "border-cranberry bg-cranberry/5"
                : "border-forest/40 bg-white hover:border-forest hover:bg-forest/5",
          )}
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-forest text-champagne-light">
            {busy ? <StarLoader className="h-6 w-6" /> : <UploadCloud className="h-6 w-6" aria-hidden />}
          </span>
          <span className="mt-1 text-base font-semibold text-forest">
            {busy ? "Preparing your picture" : "Upload your payment receipt"}
          </span>
          <span className="text-sm text-charcoal/75">
            A screenshot or photo (JPG or PNG), or a PDF up to 4&nbsp;MB
          </span>
        </button>
      ) : (
        <div className="flex items-center gap-4 rounded-2xl border-2 border-forest/40 bg-white p-3">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ivory-warm">
            {value.previewUrl ? (
              <img src={value.previewUrl} alt="Your receipt" className="h-full w-full object-cover" />
            ) : (
              <FileText className="h-8 w-8 text-forest" aria-hidden />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{value.file.name}</p>
            <p className="text-sm text-charcoal/75">{formatFileSize(value.file.size)}, ready to send</p>
            <div className="-ml-2 flex flex-wrap">
              <button type="button" onClick={choose} className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-forest hover:underline">
                <RefreshCw className="h-4 w-4" aria-hidden /> Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setLocalError(null);
                }}
                className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-cranberry hover:underline"
              >
                <Trash2 className="h-4 w-4" aria-hidden /> Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {shownError && (
        <p className="mt-2 text-sm font-medium text-cranberry" role="alert">
          {shownError}
        </p>
      )}
    </div>
  );
}
