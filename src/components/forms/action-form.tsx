"use client";

import { createContext, useActionState, useContext, useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import type { ActionState } from "@/server/action-utils";

type Action = (prev: ActionState<never>, fd: FormData) => Promise<ActionState<unknown>>;
const Ctx = createContext<ActionState<unknown> & { prefix?: string }>({ status: "idle" });
export const useFormState = () => useContext(Ctx);
/** Unique id per form, so the same field name can appear in several forms on one page. */
const useFieldId = (name: string) => `${useContext(Ctx).prefix ?? "f"}-${name}`;

/**
 * Generic form bound to a server action returning ActionState. Field components below read
 * field errors from context, so pages only declare fields.
 */
export function ActionForm({ action, children, successText, className = "flex flex-col gap-6", reset = false, onSuccess }: {
  action: Action; children: ReactNode; successText?: string; className?: string; reset?: boolean; onSuccess?: (data: unknown) => void
}) {
  const locale = useLocale();
  const [state, formAction] = useActionState(action as unknown as (p: ActionState<unknown>, fd: FormData) => Promise<ActionState<unknown>>, { status: "idle" });
  const ref = useRef<HTMLFormElement>(null);
  const prefix = useId().replace(/:/g, "");
  useEffect(() => {
    if (state.status === "success") { if (reset) ref.current?.reset(); onSuccess?.(state.data); }
  }, [state, reset, onSuccess]);
  return (
    <Ctx.Provider value={{ ...state, prefix }}>
      <form ref={ref} action={formAction} noValidate className={className}>
        <input type="hidden" name="locale" value={locale} />
        {children}
        <FormStatusLine successText={successText} />
      </form>
    </Ctx.Provider>
  );
}

function FormStatusLine({ successText }: { successText?: string }) {
  const state = useFormState();
  const t = useTranslations("errors");
  if (state.status === "success" && successText) return <p role="status" className="border-s-2 border-accent bg-surface px-4 py-3 text-sm">{successText}</p>;
  if (state.status === "error") {
    const code = state.message ?? (state.errors && Object.keys(state.errors).length ? "check_fields" : undefined);
    if (code) return <p role="alert" className="border-s-2 border-[#9b2c2c] bg-surface px-4 py-3 text-sm">{t.has(code) ? t(code) : code}</p>;
  }
  return null;
}

export function FieldError({ name }: { name: string }) {
  const t = useTranslations("errors");
  const code = useFormState().errors?.[name];
  const id = useFieldId(name);
  if (!code) return null;
  return <p id={`${id}-error`} role="alert" className="text-sm text-[#9b2c2c]">{t.has(code) ? t(code) : code}</p>;
}

function Wrap({ label, name, hint, children, className = "" }: { label?: ReactNode; name: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  const id = useFieldId(name);
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && <label htmlFor={id} className="eyebrow">{label}</label>}
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
      <FieldError name={name} />
    </div>
  );
}

function useAria(name: string) {
  const { errors } = useFormState();
  const id = useFieldId(name);
  const invalid = Boolean(errors?.[name]);
  return { id, name, "aria-invalid": invalid || undefined, "aria-describedby": invalid ? `${id}-error` : undefined } as const;
}

export function Input({ name, label, hint, wrapClassName, ...rest }: { name: string; label?: ReactNode; hint?: ReactNode; wrapClassName?: string } & Omit<ComponentProps<"input">, "name">) {
  const a = useAria(name);
  return <Wrap label={label} name={name} hint={hint} className={wrapClassName}><input className="field" {...rest} {...a} /></Wrap>;
}

export function TextArea({ name, label, hint, wrapClassName, ...rest }: { name: string; label?: ReactNode; hint?: ReactNode; wrapClassName?: string } & Omit<ComponentProps<"textarea">, "name">) {
  const a = useAria(name);
  return <Wrap label={label} name={name} hint={hint} className={wrapClassName}><textarea className="field resize-y" rows={4} {...rest} {...a} /></Wrap>;
}

export function Select({ name, label, hint, options, wrapClassName, ...rest }: { name: string; label?: ReactNode; hint?: ReactNode; wrapClassName?: string; options: { value: string; label: string }[] } & Omit<ComponentProps<"select">, "name">) {
  const a = useAria(name);
  return (
    <Wrap label={label} name={name} hint={hint} className={wrapClassName}>
      <select className="field" {...rest} {...a}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
    </Wrap>
  );
}

export function Checkbox({ name, label, defaultChecked, value = "on" }: { name: string; label: ReactNode; defaultChecked?: boolean; value?: string }) {
  return (
    <div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name={name} value={value} defaultChecked={defaultChecked} className="mt-1 h-4 w-4 accent-[var(--color-ink)]" />
        <span>{label}</span>
      </label>
      <FieldError name={name} />
    </div>
  );
}

export function Submit({ children, className = "btn btn-solid self-start", pendingText }: { children: ReactNode; className?: string; pendingText?: ReactNode }) {
  const { pending } = useFormStatus();
  const t = useTranslations("common");
  return <button type="submit" disabled={pending} className={className}>{pending ? (pendingText ?? t("saving")) : children}</button>;
}
