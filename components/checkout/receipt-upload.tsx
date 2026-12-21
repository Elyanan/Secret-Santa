"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, ImageIcon, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import {
  ACCEPTED_RECEIPT_EXT,
  formatFileSize,
  validateReceiptFile,
} from "@/lib/validation";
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
  const [localError, setLocalError] = useState<string | null>(null);

  // Clean up object URLs.
  useEffect(() => {
    return () => {
      if (value?.previewUrl) URL.revokeObjectURL(value.previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.previewUrl]);

  const handleFiles = (files: FileList | null) => {
    setLocalError(null);
    const file = files?.[0];
    if (!file) return;
    const validationError = validateReceiptFile(file);
    if (validationError) {
      setLocalError(validationError);
      return;
    }
    const isImage = file.type.startsWith("image/");
    if (value?.previewUrl) URL.revokeObjectURL(value.previewUrl);
    onChange({
      file,
      previewUrl: isImage ? URL.createObjectURL(file) : null,
    });
  };

  const remove = () => {
    if (value?.previewUrl) URL.revokeObjectURL(value.previewUrl);
    onChange(null);
    setLocalError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const shownError = localError ?? error;

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_RECEIPT_EXT}
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
        aria-label="Upload payment receipt"
      />

      {!value ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
            dragging
              ? "border-forest bg-forest/5"
              : shownError
                ? "border-cranberry/50 bg-cranberry/5"
                : "border-charcoal/20 bg-white/50 hover:border-forest/50",
          )}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-forest/8 text-forest">
            <UploadCloud className="h-6 w-6" aria-hidden />
          </span>
          <span className="mt-1 text-sm font-medium text-charcoal">
            <span className="text-forest underline underline-offset-2">
              Choose a file
            </span>{" "}
            <span className="hidden sm:inline">or drag it here</span>
          </span>
          <span className="text-xs text-charcoal/50">
            JPG, JPEG, PNG or PDF · up to 8&nbsp;MB
          </span>
        </button>
      ) : (
        <div className="rounded-xl border border-charcoal/15 bg-white/60 p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-ivory-warm">
              {value.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={value.previewUrl}
                  alt="Receipt preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <FileText className="h-7 w-7 text-forest" aria-hidden />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate text-sm font-medium text-charcoal">
                {value.file.type.startsWith("image/") ? (
                  <ImageIcon className="h-3.5 w-3.5 shrink-0 text-charcoal/50" aria-hidden />
                ) : (
                  <FileText className="h-3.5 w-3.5 shrink-0 text-charcoal/50" aria-hidden />
                )}
                <span className="truncate">{value.file.name}</span>
              </p>
              <p className="mt-0.5 text-xs text-charcoal/50">
                {formatFileSize(value.file.size)} · ready to submit
              </p>
              <div className="mt-2 flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Replace
                </button>
                <button
                  type="button"
                  onClick={remove}
                  className="inline-flex items-center gap-1 text-xs font-medium text-cranberry hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {shownError && (
        <p className="mt-2 text-xs font-medium text-cranberry" role="alert">
          {shownError}
        </p>
      )}
    </div>
  );
}
