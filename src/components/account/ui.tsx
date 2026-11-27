import type { ReactNode } from "react";

export function formatDate(d: Date | number | string | null | undefined, locale: string, withTime = false) {
  if (!d) return "";
  const date = d instanceof Date ? d : new Date(typeof d === "number" && d < 1e12 ? d * 1000 : d);
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-GB", withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }).format(date);
}

const PHASE_TONE: Record<string, string> = {
  intake: "border-line bg-surface", quote: "border-accent/50 bg-surface", payment: "border-accent bg-accent/10",
  production: "border-ink/40 bg-surface", delivery: "border-ink bg-ink text-paper", closed: "border-line text-muted",
};

export function StatusBadge({ label, phase }: { label: string; phase?: string }) {
  return <span className={`inline-flex items-center border px-3 py-1 text-[0.7rem] uppercase tracking-[0.14em] rtl:tracking-normal ${PHASE_TONE[phase ?? "intake"] ?? PHASE_TONE.intake}`}>{label}</span>;
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <h1 className="display text-3xl md:text-4xl">{children}</h1>
      {action}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`border border-line p-6 ${className}`}>
      {title && <h2 className="eyebrow mb-4">{title}</h2>}
      {children}
    </section>
  );
}

export function Notice({ children, tone = "accent" }: { children: ReactNode; tone?: "accent" | "error" }) {
  return <p role="note" className={`border-s-2 bg-surface px-4 py-3 text-sm ${tone === "error" ? "border-[#9b2c2c]" : "border-accent"}`}>{children}</p>;
}
