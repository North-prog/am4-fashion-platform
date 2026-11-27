import { Link } from "@/i18n/navigation";

export function Logo({ name, monogram, logoUrl, className = "" }: { name: string; monogram: string; logoUrl?: string; className?: string }) {
  return (
    <Link href="/" className={`group inline-flex items-center gap-3 ${className}`} aria-label={name}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" className="h-8 w-auto" />
      ) : (
        <span aria-hidden className="grid h-9 min-w-9 place-items-center rounded-full border border-current px-1 font-display text-sm font-semibold leading-none tracking-tight transition-transform duration-700 group-hover:rotate-[360deg]">
          {monogram}
        </span>
      )}
      <span className="font-display text-xl tracking-[0.18em] uppercase rtl:tracking-normal">{name}</span>
    </Link>
  );
}
