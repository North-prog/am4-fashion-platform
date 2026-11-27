"use client";

import type { SelectHTMLAttributes } from "react";

/** A select that submits its form on change; the form still works with JS disabled via its submit button. */
export function AutoSubmitSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
