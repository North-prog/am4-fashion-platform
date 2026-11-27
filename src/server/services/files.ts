import "server-only";
import { getDb, schema } from "@/server/db";

/**
 * Private uploads stored in D1 (no extra Cloudflare service required). Files are only served through
 * /api/files/[id] after an ownership or staff check. Move to R2 when volumes grow (see docs).
 */
export const MAX_UPLOAD_BYTES = 1_500_000;
export const MAX_FILES_PER_REQUEST = 5;

const SIGNATURES: { type: string; ext: string; test: (b: Uint8Array) => boolean }[] = [
  { type: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: "image/png", ext: "png", test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { type: "image/webp", ext: "webp", test: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 },
  { type: "application/pdf", ext: "pdf", test: (b) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 },
];

export class UploadError extends Error {}

/** Validates by size and by content signature (the browser-provided type is ignored). */
export async function readUpload(file: File) {
  if (file.size === 0) throw new UploadError("file_empty");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("file_too_large");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const sig = SIGNATURES.find((s) => s.test(bytes));
  if (!sig) throw new UploadError("file_type");
  const base = (file.name || "upload").replace(/\.[^.]*$/, "").replace(/[^\p{L}\p{N}_-]+/gu, "-").slice(0, 60) || "upload";
  return { bytes, contentType: sig.type, filename: `${base}.${sig.ext}` };
}

export function filesFrom(formData: FormData, field: string) {
  return formData.getAll(field).filter((f): f is File => typeof f === "object" && f !== null && "arrayBuffer" in f && (f as File).size > 0);
}

export async function storeUploads(files: File[], owner: { ownerId: string; orderId?: string; designId?: string; purpose: "reference" | "sketch" | "payment_proof" | "staff" }) {
  if (files.length > MAX_FILES_PER_REQUEST) throw new UploadError("too_many_files");
  const parsed = await Promise.all(files.map(readUpload));
  const db = await getDb();
  const ids: string[] = [];
  for (const p of parsed) {
    const id = crypto.randomUUID();
    await db.insert(schema.files).values({ id, ownerId: owner.ownerId, orderId: owner.orderId, designId: owner.designId, purpose: owner.purpose,
      filename: p.filename, contentType: p.contentType, size: p.bytes.byteLength, data: Buffer.from(p.bytes) });
    ids.push(id);
  }
  return ids;
}
