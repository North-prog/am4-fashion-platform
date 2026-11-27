import "server-only";
import { headers } from "next/headers";
import { ZodError } from "zod";
import { getDb, getEnv } from "@/server/db";
import { hashIp, rateLimit } from "@/server/rate-limit";
import { AuthError } from "@/server/auth/session";
import { DesignError } from "@/server/services/studio";
import { UploadError } from "@/server/services/files";
import { toFieldErrors, type FieldErrors } from "@/server/validation/forms";

export type ActionState<T = unknown> = { status: "idle" | "success" | "error"; errors?: FieldErrors; message?: string; data?: T };

export class ActionError extends Error {}

/** Runs an action body and maps known failures to a form state the client can translate. */
export async function guarded<T>(fn: () => Promise<ActionState<T>>): Promise<ActionState<T>> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof ZodError) return { status: "error", errors: toFieldErrors(err) };
    if (err instanceof AuthError) return { status: "error", message: err.code };
    if (err instanceof ActionError && typeof (err as ActionError & { field?: unknown }).field === "string") {
      return { status: "error", errors: { [(err as ActionError & { field: string }).field]: err.message } };
    }
    if (err instanceof DesignError || err instanceof UploadError || err instanceof ActionError) return { status: "error", message: err.message };
    // Let Next.js redirects and notFound() propagate.
    if (err && typeof err === "object" && "digest" in err && typeof (err as { digest: unknown }).digest === "string" && String((err as { digest: string }).digest).startsWith("NEXT_")) throw err;
    console.error("[action] failed:", err);
    return { status: "error", message: "server_error" };
  }
}

export async function clientKey() {
  const h = await headers();
  const ip = h.get("cf-connecting-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const env = await getEnv();
  return hashIp(ip, env.RATE_LIMIT_SALT || "am4");
}

/** Throws a translated "rate_limited" error when the bucket is exhausted. */
export async function limit(bucket: string, max: number, windowSeconds: number) {
  const db = await getDb();
  if (!(await rateLimit(db, `${bucket}:${await clientKey()}`, max, windowSeconds))) throw new ActionError("rate_limited");
}

export const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : undefined;
};
export const obj = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
