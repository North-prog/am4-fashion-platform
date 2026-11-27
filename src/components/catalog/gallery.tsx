"use client";

import { useState } from "react";
import type { MediaItem } from "@/lib/types";
import { EditorialImage } from "@/components/brand/editorial-image";

export function Gallery({ images, locale, labels }: { images: MediaItem[]; locale: string; labels: { previous: string; next: string } }) {
  const [index, setIndex] = useState(0);
  if (images.length === 0) return null;
  const go = (d: number) => setIndex((i) => (i + d + images.length) % images.length);
  return (
    <div className="flex flex-col gap-4">
      <div className="relative" onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
        {images.map((m, i) => (
          <div key={i} className={`transition-opacity duration-700 ${i === index ? "relative opacity-100" : "pointer-events-none absolute inset-0 opacity-0"}`} aria-hidden={i !== index}>
            <EditorialImage media={m} locale={locale} className="aspect-[4/5]" priority={i === 0} />
          </div>
        ))}
        {images.length > 1 && (
          <div className="absolute inset-x-0 bottom-0 flex justify-between p-4">
            <button type="button" onClick={() => go(-1)} aria-label={labels.previous} className="grid h-11 w-11 place-items-center bg-paper/85 backdrop-blur rtl:rotate-180">←</button>
            <button type="button" onClick={() => go(1)} aria-label={labels.next} className="grid h-11 w-11 place-items-center bg-paper/85 backdrop-blur rtl:rotate-180">→</button>
          </div>
        )}
      </div>
      {images.length > 1 && (
        <ul className="grid grid-cols-5 gap-2">
          {images.map((m, i) => (
            <li key={i}>
              <button type="button" onClick={() => setIndex(i)} aria-label={`${i + 1} / ${images.length}`} aria-current={i === index ? "true" : undefined}
                className={`block w-full transition-opacity ${i === index ? "opacity-100 ring-1 ring-ink" : "opacity-60 hover:opacity-100"}`}>
                <EditorialImage media={m} locale={locale} className="aspect-square" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
