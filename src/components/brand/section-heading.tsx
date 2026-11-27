import type { ReactNode } from "react";

export function SectionHeading({ eyebrow, title, action, className = "" }: { eyebrow?: string; title: string; action?: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-6 md:flex-row md:items-end md:justify-between ${className}`}>
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
        <h2 className="display text-4xl md:text-6xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}
