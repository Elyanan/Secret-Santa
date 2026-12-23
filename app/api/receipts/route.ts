/**
 * POST /api/receipts — guest receipt upload (server-mediated).
 *
 * The server, not the browser, decides what is stored:
 *  - size limit (4 MB; the browser shrinks larger photos first) and non-empty file
 *  - real file type from the file's leading bytes (JPEG / PNG / PDF), not
 *    the uploader-supplied name or MIME type
 *  - an unguessable storage path (YYYY-MM/<uuid>.<ext>) generated here
 *  - basic per-IP rate limiting
 *
 * The object is written to the PRIVATE "receipts" bucket with the anonymous
 * role, which may insert (at this path shape only) but never read, list,
 * overwrite or delete. Only the path is returned; it is then passed to the
 * create_order RPC, which verifies the object exists and is unused.
 */
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import type { Database } from "@/lib/supabase/database.types";
import { RECEIPT_BUCKET } from "@/lib/supabase/storage";
import { detectReceiptType, RECEIPT_EXTENSIONS, sanitizeFileName } from "@/lib/file-signature";
import { MAX_RECEIPT_BYTES } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(code: string, status: number) {
  return NextResponse.json({ error: code }, { status });
}

function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(req: NextRequest) {
  // 10 uploads per IP per 10 minutes.
  if (!rateLimit(`receipt:${clientIp(req)}`, 10, 10 * 60_000)) {
    return fail("upload_rate_limited", 429);
  }

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_RECEIPT_BYTES + 64 * 1024) return fail("upload_too_large", 413);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("upload_failed", 400);
  }
  const file = form.get("file");
  if (!(file instanceof Blob) || file.size === 0) return fail("upload_failed", 400);
  if (file.size > MAX_RECEIPT_BYTES) return fail("upload_too_large", 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = detectReceiptType(bytes.subarray(0, 16));
  if (!kind) return fail("upload_invalid_type", 415);

  const now = new Date();
  const folder = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const path = `${folder}/${randomUUID()}.${RECEIPT_EXTENSIONS[kind]}`;

  // Stateless anonymous client: no cookies, no session, no service role.
  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { error } = await supabase.storage.from(RECEIPT_BUCKET).upload(path, bytes, {
    contentType: kind,
    upsert: false,
    cacheControl: "no-store",
  });
  if (error) {
    // Do not log file contents or student data — just the failure class.
    console.error("receipt upload failed");
    return fail("upload_failed", 502);
  }

  const originalName = file instanceof File ? file.name : "receipt";
  return NextResponse.json({
    path,
    fileName: sanitizeFileName(originalName),
    fileSize: file.size,
    contentType: kind,
  });
}
