import { Link } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-utils";
import type { GarmentModel } from "@/server/services/content";
import { EditorialImage } from "@/components/brand/editorial-image";
import { Price } from "./price";

export function ModelCard({ model, locale, categoryName }: { model: GarmentModel; locale: string; categoryName?: string }) {
  const [first, second] = model.images ?? [];
  return (
    <Link href={`/designs/${model.slug}`} className="group block">
      <div className="relative">
        <EditorialImage media={first} locale={locale} className="aspect-[3/4]" imgClassName="transition-transform duration-[1400ms] ease-[var(--ease-couture)] group-hover:scale-[1.04]" />
        {second && (
          <EditorialImage media={second} locale={locale} className="!absolute inset-0 aspect-[3/4] opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
        )}
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          {categoryName && <p className="eyebrow mb-1">{categoryName}</p>}
          <h3 className="display text-2xl">{tr(model.name, locale)}</h3>
        </div>
        <Price priceType={model.priceType} basePrice={model.basePrice} currency={model.currency} locale={locale} className="shrink-0 pt-1 text-sm text-muted" />
      </div>
    </Link>
  );
}
