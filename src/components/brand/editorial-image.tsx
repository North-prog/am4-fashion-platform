import type { MediaItem } from "@/lib/types";
import { tr } from "@/lib/i18n-utils";
import { GarmentArt } from "./garment-art";

/**
 * Renders an uploaded photo when `media.src` is set, otherwise the illustrated placeholder.
 * Aspect ratio is controlled by the caller through `className` (e.g. "aspect-[3/4]").
 */
export function EditorialImage({ media, locale, className = "", imgClassName = "", priority = false, sizes }: {
  media?: MediaItem | null;
  locale: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const alt = media ? tr(media.alt, locale) : "";
  return (
    <div className={`relative overflow-hidden bg-surface ${className}`}>
      {media?.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={media.src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          sizes={sizes}
          className={`absolute inset-0 h-full w-full object-cover ${imgClassName}`}
        />
      ) : (
        <GarmentArt art={media?.art} tone={media?.tone} title={alt || undefined} className={`absolute inset-0 h-full w-full ${imgClassName}`} />
      )}
    </div>
  );
}
