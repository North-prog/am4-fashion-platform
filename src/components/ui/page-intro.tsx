import type { ReactNode } from "react";

export function PageIntro({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: string; children?: ReactNode }) {
  return (
    <header className="container-x pt-36 pb-14 md:pt-48 md:pb-20">
      {eyebrow && <p className="eyebrow animate-rise mb-6">{eyebrow}</p>}
      <h1 className="display animate-rise text-6xl md:text-8xl" style={{ animationDelay: "100ms" }}>{title}</h1>
      {intro && <p className="animate-rise mt-8 max-w-2xl text-lg text-muted" style={{ animationDelay: "200ms" }}>{intro}</p>}
      {children}
    </header>
  );
}
