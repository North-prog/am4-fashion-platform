import { Link } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-utils";
import type { PortfolioProject } from "@/server/services/content";
import { EditorialImage } from "@/components/brand/editorial-image";

export function ProjectCard({ project, locale, categoryName, aspect = "aspect-[4/5]" }: { project: PortfolioProject; locale: string; categoryName?: string; aspect?: string }) {
  return (
    <Link href={`/portfolio/${project.slug}`} className="group block">
      <EditorialImage media={project.cover} locale={locale} className={aspect} imgClassName="transition-transform duration-[1600ms] ease-[var(--ease-couture)] group-hover:scale-[1.05]" />
      <div className="mt-4">
        <p className="eyebrow mb-1">{[categoryName, project.year].filter(Boolean).join(" · ")}</p>
        <h3 className="display text-2xl md:text-3xl">{tr(project.title, locale)}</h3>
        {project.summary && <p className="mt-2 line-clamp-2 text-sm text-muted">{tr(project.summary, locale)}</p>}
      </div>
    </Link>
  );
}
