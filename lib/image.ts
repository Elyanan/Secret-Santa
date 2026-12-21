/**
 * Product photograph validation and in-browser optimisation.
 *
 * Photos are resized to a sensible maximum and re-encoded (WebP, falling back
 * to JPEG) before upload, which keeps the storefront fast and strips EXIF
 * metadata such as camera GPS location.
 */
export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];
export const ACCEPTED_IMAGE_EXT = ".jpg,.jpeg,.png,.webp,.avif";
/** Largest original we will attempt to process. */
export const MAX_IMAGE_SOURCE_BYTES = 15 * 1024 * 1024;
/** Bucket limit for the optimised upload (mirrors storage policy). */
export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES_PER_PRODUCT = 6;

export function validateProductImage(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return "Please choose a JPG, PNG, WebP or AVIF image.";
  }
  if (file.size > MAX_IMAGE_SOURCE_BYTES) {
    return "That image is too large (maximum 15 MB).";
  }
  return null;
}

export interface OptimizedImage {
  blob: Blob;
  type: string;
  ext: string;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), type, quality),
  );
}

export async function optimizeImage(
  file: File,
  maxDimension = 1600,
  quality = 0.86,
): Promise<OptimizedImage> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no-canvas");
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const webp = await canvasToBlob(canvas, "image/webp", quality);
    if (webp && webp.type === "image/webp") {
      return { blob: webp, type: "image/webp", ext: "webp" };
    }
    const jpeg = await canvasToBlob(canvas, "image/jpeg", quality);
    if (jpeg) return { blob: jpeg, type: "image/jpeg", ext: "jpg" };
    throw new Error("encode-failed");
  } catch {
    // Fall back to the original file when the browser can't decode/encode it.
    const ext = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
    return { blob: file, type: file.type, ext };
  }
}
