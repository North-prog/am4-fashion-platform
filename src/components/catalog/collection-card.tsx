import { Link } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-utils";
import type { Collection } from "@/server/services/content";
import { EditorialImage } from "@/components/brand/editorial-image";

export function CollectionCard({ collection, locale, aspect = "aspect-[4/5]", cta }: { collection: Collection; locale: string; aspect?: string; cta: string }) {
  return (
    <Link href={`/collections/${collection.slug}`} className="group block">
      <EditorialImage media={collection.cover} locale={locale} className={aspect} imgClassName="transition-transform duration-[1600ms] ease-[var(--ease-couture)] group-hover:scale-[1.05]" />
      <div className="mt-5 flex items-end justify-between gap-6">
        <div>
          <p className="eyebrow mb-2">{[collection.season, collection.year].filter(Boolean).join(" ")}</p>
          <h3 className="display text-3xl md:text-4xl">{tr(collection.title, locale)}</h3>
          {collection.subtitle && <p className="mt-2 text-sm text-muted">{tr(collection.subtitle, locale)}</p>}
        </div>
        <span className="eyebrow !text-ink link-underline shrink-0 pb-1">{cta}</span>
      </div>
    </Link>
  );
}
