import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { staffPage } from "@/server/admin/guard";
import { listInbox } from "@/server/services/admin";
import { setInboxStatus } from "@/server/admin/config-actions";
import { ActionForm, Submit } from "@/components/forms/action-form";
import { formatDate } from "@/components/account/ui";

const STATUSES = ["new", "read", "replied", "archived"] as const;

export default async function AdminInbox({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ status?: string }> }) {
  const { locale } = await params;
  await staffPage();
  const { status } = await searchParams;
  const t = await getTranslations("admin.inbox");
  const items = await listInbox(STATUSES.includes(status as never) ? status : undefined);
  return (
    <div className="space-y-6">
      <h1 className="display text-4xl">{t("title")}</h1>
      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/admin/inbox" className={`border px-3 py-1 ${!status ? "border-ink" : "border-line"}`}>{t("open")}</Link>
        {STATUSES.map((s) => <Link key={s} href={{ pathname: "/admin/inbox", query: { status: s } }} className={`border px-3 py-1 ${status === s ? "border-ink" : "border-line"}`}>{t(`status_${s}`)}</Link>)}
      </div>
      {items.length === 0 ? <p className="text-muted">{t("empty")}</p> : (
        <ul className="space-y-4">
          {items.map((m) => {
            const meta = (m.meta ?? {}) as { appointmentType?: string; mode?: string; preferredDates?: string[]; timeOfDay?: string };
            return (
              <li key={m.id} className={`border p-5 ${m.status === "new" ? "border-ink" : "border-line"}`}>
                <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{m.subject || t(`kind_${m.kind}`)}</p>
                    <p className="text-sm text-muted">{m.name} · <a href={`mailto:${m.email}`} className="link-underline" dir="ltr">{m.email}</a>{m.phone ? <> · <span dir="ltr">{m.phone}</span></> : null}{m.country ? ` · ${m.country}` : ""}</p>
                  </div>
                  <span className="text-xs text-muted">{t(`kind_${m.kind}`)} · {formatDate(m.createdAt, locale, true)}</span>
                </div>
                {m.kind === "consultation" && (
                  <p className="mb-2 text-sm">{[meta.appointmentType, meta.mode, ...(meta.preferredDates ?? []), meta.timeOfDay].filter(Boolean).join(" · ")}</p>
                )}
                <p className="whitespace-pre-line text-sm" dir="auto">{m.message}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {STATUSES.filter((s) => s !== m.status).map((s) => (
                    <ActionForm key={s} action={setInboxStatus} className="contents"><input type="hidden" name="id" value={m.id} /><input type="hidden" name="status" value={s} /><Submit className="btn btn-outline min-h-8 px-3 text-xs">{t(`mark_${s}`)}</Submit></ActionForm>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
