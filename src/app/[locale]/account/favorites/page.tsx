import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/server/auth/session";
import { listFavoriteModels } from "@/server/services/account";
import { listCategories } from "@/server/services/content";
import { tr } from "@/lib/i18n-utils";
import { ModelCard } from "@/components/catalog/model-card";
import { SectionTitle } from "@/components/account/ui";

export default async function FavoritesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const user = await requireUser();
  const t = await getTranslations("account.favorites");
  const [models, categories] = await Promise.all([listFavoriteModels(user.id), listCategories()]);
  return (
    <div>
      <SectionTitle>{t("title")}</SectionTitle>
      {models.length === 0 ? (
        <div className="border border-line p-8"><p className="mb-4 text-muted">{t("empty")}</p><Link href="/collections" className="btn btn-outline">{t("browse")}</Link></div>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3">
          {models.map((m) => <li key={m.id}><ModelCard model={m} locale={locale} categoryName={tr(categories.find((c) => c.id === m.categoryId)?.name, locale)} /></li>)}
        </ul>
      )}
    </div>
  );
}
