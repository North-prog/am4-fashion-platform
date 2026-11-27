import "server-only";
import { ActionError } from "@/server/action-utils";
import type { Localized } from "@/lib/types";

/** Small, strict readers for admin forms. Each throws ActionError with a field-safe code. */
export const text = (fd: FormData, k: string, max = 500) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
};
export const required = (fd: FormData, k: string, max = 500) => {
  const v = text(fd, k, max);
  if (!v) throw new FieldError(k, "required");
  return v;
};
export const optional = (fd: FormData, k: string, max = 500) => text(fd, k, max) || null;
export const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
export const int = (fd: FormData, k: string, { min = -1e12, max = 1e12, fallback }: { min?: number; max?: number; fallback?: number } = {}) => {
  const raw = text(fd, k, 40).replace(",", ".");
  if (!raw) {
    if (fallback !== undefined) return fallback;
    throw new FieldError(k, "required");
  }
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n) || n < min || n > max) throw new FieldError(k, "invalid_number");
  return n;
};
export const intOrNull = (fd: FormData, k: string, opts: { min?: number; max?: number } = {}) => (text(fd, k, 40) ? int(fd, k, opts) : null);
export const num = (fd: FormData, k: string, { min = -1e12, max = 1e12, fallback }: { min?: number; max?: number; fallback?: number } = {}) => {
  const raw = text(fd, k, 40).replace(",", ".");
  if (!raw) {
    if (fallback !== undefined) return fallback;
    throw new FieldError(k, "required");
  }
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) throw new FieldError(k, "invalid_number");
  return n;
};
/** Money typed in major units (e.g. 120.50) stored as minor units. */
export const money = (fd: FormData, k: string, opts: { fallback?: number } = {}) => Math.round(num(fd, k, { min: 0, max: 1e9, fallback: opts.fallback === undefined ? undefined : opts.fallback / 100 }) * 100);
export const moneyOrNull = (fd: FormData, k: string) => (text(fd, k, 40) ? money(fd, k) : null);
export const localized = (fd: FormData, k: string, { requireEn = false, max = 4000 } = {}): Localized => {
  const en = text(fd, `${k}_en`, max);
  const fa = text(fd, `${k}_fa`, max);
  if (requireEn && !en) throw new FieldError(`${k}_en`, "required");
  return fa ? { en, fa } : { en };
};
export const localizedOrNull = (fd: FormData, k: string, max = 4000): Localized | null => {
  const v = localized(fd, k, { max });
  return v.en || v.fa ? v : null;
};
export const list = (fd: FormData, k: string) => fd.getAll(k).filter((v): v is string => typeof v === "string" && !!v).map((v) => v.slice(0, 64));
export const slug = (fd: FormData, k: string) => {
  const v = required(fd, k, 120).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  if (!v) throw new FieldError(k, "required");
  return v;
};
export function oneOf<T extends string>(fd: FormData, k: string, values: readonly T[], fallback?: T): T {
  const v = text(fd, k, 64) as T;
  if (values.includes(v)) return v;
  if (fallback !== undefined) return fallback;
  throw new FieldError(k, "required");
}

/** A validation failure tied to one field; mapped to `errors[field]` by adminGuarded. */
export class FieldError extends ActionError {
  constructor(public field: string, code: string) { super(code); }
}
