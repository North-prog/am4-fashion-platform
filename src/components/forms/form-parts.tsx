"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

export function Field({ label, name, error, children, hint }: { label: string; name: string; error?: string; children: ReactNode; hint?: string }) {
  const t = useTranslations("errors");
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="eyebrow">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-muted">{hint}</p>}
      {error && <p id={`${name}-error`} role="alert" className="text-sm text-[#9b2c2c]">{t.has(error) ? t(error) : error}</p>}
    </div>
  );
}

export function fieldProps(name: string, errors?: Record<string, string>) {
  const invalid = Boolean(errors?.[name]);
  return { id: name, name, "aria-invalid": invalid || undefined, "aria-describedby": invalid ? `${name}-error` : undefined } as const;
}

/** Hidden from people and assistive tech; bots that fill it are dropped server-side. */
export function Honeypot() {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
    </div>
  );
}

export function FormMessage({ state, successText }: { state: { status: string; message?: string }; successText: string }) {
  const t = useTranslations("errors");
  if (state.status === "success") {
    return <p role="status" className="border-s-2 border-accent bg-surface px-4 py-3 text-sm">{successText}</p>;
  }
  if (state.status === "error" && state.message) {
    return <p role="alert" className="border-s-2 border-[#9b2c2c] bg-surface px-4 py-3 text-sm">{t.has(state.message) ? t(state.message) : state.message}</p>;
  }
  return null;
}
