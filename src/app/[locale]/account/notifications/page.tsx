import { getTranslations } from "next-intl/server";
import { requireUser } from "@/server/auth/session";
import { listNotifications } from "@/server/services/account";
import { markNotificationsRead } from "@/server/account-actions";
import { formatDate, SectionTitle } from "@/components/account/ui";

export default async function NotificationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const user = await requireUser();
  const t = await getTranslations("account.notifications");
  const items = await listNotifications(user.id, 100);
  const unread = items.some((n) => !n.readAt);
  return (
    <div>
      <SectionTitle action={unread ? <form action={markNotificationsRead}><button className="btn btn-outline min-h-10 px-5">{t("markRead")}</button></form> : undefined}>{t("title")}</SectionTitle>
      {items.length === 0 ? <p className="text-muted">{t("empty")}</p> : (
        <ul className="divide-y divide-line border-y border-line">
          {items.map((n) => {
            const body = (
              <div className="flex flex-col gap-1 py-5 sm:flex-row sm:justify-between sm:gap-6">
                <div>
                  <p className={n.readAt ? "" : "font-semibold"}>{!n.readAt && <span aria-hidden className="me-2 inline-block h-2 w-2 rounded-full bg-accent" />}{n.title}</p>
                  {n.body && <p className="mt-1 text-sm text-muted">{n.body}</p>}
                </div>
                <time className="shrink-0 text-sm text-muted">{formatDate(n.createdAt, locale, true)}</time>
              </div>
            );
            // Notification links are stored with their locale prefix; only same-site paths are rendered as links.
            return <li key={n.id}>{n.href?.startsWith("/") && !n.href.startsWith("//") ? <a href={n.href} className="block hover:text-accent">{body}</a> : body}</li>;
          })}
        </ul>
      )}
    </div>
  );
}
