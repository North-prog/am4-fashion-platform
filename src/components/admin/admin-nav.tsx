"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export const ADMIN_NAV = [
  { href: "/admin", key: "dashboard", admin: false },
  { href: "/admin/orders", key: "orders", admin: false },
  { href: "/admin/customers", key: "customers", admin: false },
  { href: "/admin/inbox", key: "inbox", admin: false },
  { href: "/admin/reviews", key: "reviews", admin: false },
  { href: "/admin/catalog", key: "catalog", admin: true },
  { href: "/admin/fabrics", key: "fabrics", admin: true },
  { href: "/admin/options", key: "options", admin: true },
  { href: "/admin/pricing", key: "pricing", admin: true },
  { href: "/admin/workflow", key: "workflow", admin: true },
  { href: "/admin/reports", key: "reports", admin: false },
  { href: "/admin/settings", key: "settings", admin: true },
] as const;

export function AdminNav({ isAdmin, badges }: { isAdmin: boolean; badges: Partial<Record<string, number>> }) {
  const t = useTranslations("admin.nav");
  const pathname = usePathname();
  const active = (href: string) => (href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
  return (
    <nav aria-label={t("label")} className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
      <ul className="flex gap-1 lg:flex-col">
        {ADMIN_NAV.filter((i) => isAdmin || !i.admin).map((i) => (
          <li key={i.href}>
            <Link href={i.href} aria-current={active(i.href) ? "page" : undefined}
              className={`flex items-center justify-between gap-3 whitespace-nowrap px-3 py-2 text-sm ${active(i.href) ? "bg-ink text-paper" : "text-muted hover:bg-surface hover:text-ink"}`}>
              {t(i.key)}
              {!!badges[i.key] && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[0.65rem] text-[var(--color-accent-ink)]">{badges[i.key]}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
