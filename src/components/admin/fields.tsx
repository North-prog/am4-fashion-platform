"use client";

import type { ReactNode } from "react";
import { Input, TextArea } from "@/components/forms/action-form";
import type { Localized } from "@/lib/types";

/** English + Persian inputs side by side: `<name>_en` / `<name>_fa`. */
export function LocalizedInput({ name, label, value, multiline = false, rows = 3, required = false }: { name: string; label: ReactNode; value?: Localized | null; multiline?: boolean; rows?: number; required?: boolean }) {
  const F = multiline ? TextArea : Input;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <F name={`${name}_en`} label={<>{label} · EN{required ? " *" : ""}</>} defaultValue={value?.en ?? ""} dir="ltr" rows={multiline ? rows : undefined} />
      <F name={`${name}_fa`} label={<>{label} · FA</>} defaultValue={value?.fa ?? ""} dir="rtl" lang="fa" rows={multiline ? rows : undefined} />
    </div>
  );
}

export function CheckboxGroup({ name, label, options, selected }: { name: string; label: ReactNode; options: { value: string; label: string }[]; selected: string[] }) {
  return (
    <fieldset>
      <legend className="eyebrow mb-2">{label}</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {options.map((o) => (
          <label key={o.value} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name={name} value={o.value} defaultChecked={selected.includes(o.value)} className="h-4 w-4 accent-[var(--color-ink)]" />{o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
