"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const ITEMS = [
  { href: "/account", key: "overview" },
  { href: "/account/orders", key: "orders" },
  { href: "/account/designs", key: "designs" },
  { href: "/account/measurements", key: "measurements" },
  { href: "/account/favorites", key: "favorites" },
  { href: "/account/notifications", key: "notifications" },
  { href: "/account/profile", key: "profile" },
] as const;

export function AccountNav({ unread }: { unread: number }) {
  const t = useTranslations("account.nav");
  const pathname = usePathname();
  const active = (href: string) => (href === "/account" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
  return (
    <nav aria-label={t("label")} className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
      <ul className="flex gap-2 lg:flex-col lg:gap-0">
        {ITEMS.map((i) => (
          <li key={i.href}>
            <Link href={i.href} aria-current={active(i.href) ? "page" : undefined}
              className={`flex items-center justify-between gap-3 whitespace-nowrap border px-4 py-2 text-sm transition-colors lg:border-0 lg:border-s-2 lg:px-4 lg:py-3 ${active(i.href) ? "border-ink bg-ink text-paper lg:bg-transparent lg:text-ink" : "border-line text-muted hover:text-ink lg:border-transparent"}`}>
              {t(i.key)}
              {i.key === "notifications" && unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[0.65rem] text-[var(--color-accent-ink)]">{unread}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
