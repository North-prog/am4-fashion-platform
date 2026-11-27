import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { getCurrentUser, isAdmin, isStaff } from "@/server/auth/session";
import { dashboardStats } from "@/server/services/admin";
import { logout } from "@/server/auth-actions";
import { AdminNav } from "@/components/admin/admin-nav";
import { LanguageSwitcher } from "@/components/layout/language-switcher";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) return redirect({ href: { pathname: "/login", query: { next: `/${locale}/admin` } }, locale });
  if (!isStaff(user)) notFound();
  const t = await getTranslations("admin");
  const stats = await dashboardStats();
  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
        <div className="flex h-14 items-center justify-between gap-4 px-4 lg:px-8">
          <Link href="/admin" className="display text-xl">{t("title")}</Link>
          <div className="flex items-center gap-5 text-sm">
            <LanguageSwitcher className="hidden sm:flex" />
            <Link href="/" className="link-underline">{t("viewSite")}</Link>
            <span className="hidden text-muted md:inline">{user.name} · {t(`roles.${user.role}`)}</span>
            <form action={logout}><input type="hidden" name="locale" value={locale} /><button className="link-underline">{t("signOut")}</button></form>
          </div>
        </div>
      </header>
      <div className="grid gap-8 px-4 py-6 lg:grid-cols-[13rem_1fr] lg:px-8">
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <AdminNav isAdmin={isAdmin(user)} badges={{ inbox: stats.newMessages, reviews: stats.pendingReviews, orders: (stats.byStatus.submitted ?? 0) + stats.pendingPayments }} />
        </aside>
        <div className="min-w-0 pb-20">{children}</div>
      </div>
    </div>
  );
}
