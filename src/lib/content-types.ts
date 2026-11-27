import type { Localized, MediaItem } from "./types";

/** Shapes of editable content blocks (content_blocks.data). */
export type HomeContent = {
  hero: { eyebrow: Localized; title: Localized; subtitle: Localized; image: MediaItem; secondaryImage?: MediaItem };
  intro: { eyebrow: Localized; statement: Localized; body: Localized };
  designer: { eyebrow: Localized; title: Localized; body: Localized; image: MediaItem };
  process: { eyebrow: Localized; title: Localized; steps: { title: Localized; body: Localized }[] };
  cta: { title: Localized; body: Localized; image?: MediaItem };
};

export type AboutContent = {
  hero: { eyebrow: Localized; title: Localized; intro: Localized; image: MediaItem };
  story: { title: Localized; body: Localized[] };
  philosophy: { quote: Localized; principles: { title: Localized; body: Localized }[] };
  experience: { year: string; title: Localized; body?: Localized }[];
  workshop: { title: Localized; body: Localized; images: MediaItem[] };
};
