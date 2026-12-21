/**
 * File content sniffing by magic bytes. A file's name and declared MIME type
 * are chosen by the uploader, so receipts are also checked by their actual
 * leading bytes before being stored.
 */
export type ReceiptKind = "image/jpeg" | "image/png" | "application/pdf";

export const RECEIPT_EXTENSIONS: Record<ReceiptKind, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/pdf": "pdf",
};

export function detectReceiptType(bytes: Uint8Array): ReceiptKind | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && png.every((b, i) => bytes[i] === b)) {
    return "image/png";
  }
  // "%PDF-"
  const pdf = [0x25, 0x50, 0x44, 0x46, 0x2d];
  if (bytes.length >= 5 && pdf.every((b, i) => bytes[i] === b)) {
    return "application/pdf";
  }
  return null;
}

/** Strip anything unsafe from a user-supplied file name (display only). */
export function sanitizeFileName(name: string): string {
  const cleaned = name
    .normalize("NFKC")
    .replace(/[^\w.\- ]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  return cleaned || "receipt";
}
