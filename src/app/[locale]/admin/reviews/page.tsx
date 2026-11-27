import { getTranslations } from "next-intl/server";
import { staffPage } from "@/server/admin/guard";
import { listReviewsAdmin } from "@/server/services/admin";
import { moderateReview } from "@/server/admin/config-actions";
import { tr } from "@/lib/i18n-utils";
import { ActionForm, Submit } from "@/components/forms/action-form";
import { formatDate } from "@/components/account/ui";

export default async function AdminReviews({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await staffPage();
  const t = await getTranslations("admin.reviews");
  const rows = await listReviewsAdmin();
  return (
    <div className="space-y-6">
      <h1 className="display text-4xl">{t("title")}</h1>
      <p className="text-sm text-muted">{t("intro")}</p>
      {rows.length === 0 ? <p className="text-muted">{t("empty")}</p> : (
        <ul className="space-y-4">
          {rows.map(({ review: r, author, email, model }) => (
            <li key={r.id} className={`border p-5 ${r.status === "pending" ? "border-ink" : "border-line"}`}>
              <div className="flex flex-wrap justify-between gap-3">
                <p><span className="text-accent">{"★".repeat(r.rating)}</span> {r.title && <span className="font-medium" dir="auto">{r.title}</span>}</p>
                <span className="text-xs text-muted">{t(`status_${r.status}`)} · {formatDate(r.createdAt, locale)}</span>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm" dir="auto">{r.body}</p>
              <p className="mt-2 text-xs text-muted">{author} · <span dir="ltr">{email}</span>{model ? ` · ${tr(model, locale)}` : ""}</p>
              <div className="mt-3 flex gap-2">
                {(["approved", "rejected"] as const).filter((s) => s !== r.status).map((s) => (
                  <ActionForm key={s} action={moderateReview} className="contents"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value={s} /><Submit className="btn btn-outline min-h-8 px-3 text-xs">{t(`action_${s}`)}</Submit></ActionForm>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
