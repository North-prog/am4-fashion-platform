import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser, isStaff } from "@/server/auth/session";
import { unreadCount } from "@/server/services/account";
import { logout } from "@/server/auth-actions";
import { Link } from "@/i18n/navigation";
import { AccountNav } from "@/components/account/account-nav";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AccountLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) return redirect({ href: { pathname: "/login", query: { next: `/${locale}/account` } }, locale });
  const t = await getTranslations("account");
  const unread = await unreadCount(user.id);
  return (
    <div className="container-x pt-28 pb-24 md:pt-36">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
        <div>
          <p className="eyebrow mb-3">{t("eyebrow")}</p>
          <p className="display text-4xl md:text-5xl">{t("greeting", { name: user.name.split(" ")[0] })}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isStaff(user) && <Link href="/admin" className="btn btn-outline min-h-10 px-5">{t("adminLink")}</Link>}
          <Link href="/studio" className="btn btn-solid min-h-10 px-5">{t("newDesign")}</Link>
          <form action={logout}><input type="hidden" name="locale" value={locale} /><button className="link-underline text-sm">{t("signOut")}</button></form>
        </div>
      </div>
      <div className="grid gap-10 lg:grid-cols-12">
        <aside className="lg:col-span-3"><AccountNav unread={unread} /></aside>
        <div className="min-w-0 lg:col-span-9">{children}</div>
      </div>
    </div>
  );
}
