"use client";

import { useState } from "react";
import type { MediaItem } from "@/lib/types";
import { EditorialImage } from "@/components/brand/editorial-image";

/** Accessible comparison slider: drag, click, or use the range input with the keyboard. */
export function BeforeAfter({ before, after, locale, labels }: { before: MediaItem; after: MediaItem; locale: string; labels: { before: string; after: string; hint: string } }) {
  const [pos, setPos] = useState(50);
  return (
    <figure className="select-none">
      <div className="relative aspect-[4/5] overflow-hidden md:aspect-[16/10]">
        <EditorialImage media={after} locale={locale} className="!absolute inset-0" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <EditorialImage media={before} locale={locale} className="!absolute inset-0" />
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-paper" style={{ left: `${pos}%` }}>
          <span className="absolute top-1/2 left-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-paper text-ink text-xs">↔</span>
        </div>
        <span className="eyebrow absolute top-4 left-4 bg-paper/85 px-3 py-1 !text-ink">{labels.before}</span>
        <span className="eyebrow absolute top-4 right-4 bg-paper/85 px-3 py-1 !text-ink">{labels.after}</span>
        <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))}
          aria-label={labels.hint} dir="ltr"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
      </div>
      <figcaption className="mt-3 text-xs text-muted">{labels.hint}</figcaption>
    </figure>
  );
}
