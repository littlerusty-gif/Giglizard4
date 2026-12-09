import React from "react";
import {
  ChevronRight,
  ArrowRight,
  MapPin,
  Users,
  Radio,
  Sliders,
  FileText,
  Palette,
  Compass,
  DollarSign,
  Scale,
  BookOpen,
  Newspaper,
  Heart,
  Mail
} from "lucide-react";
import { getRelatedLinksForPath, RelatedLinkItem } from "../data/relatedContentMap";

export type { RelatedLinkItem };

export interface BreadcrumbItem {
  label: string;
  path: string;
}

function resolveTabFromPath(path: string): string {
  const raw = path.split("?")[0].split("#")[0].replace(/^\/+/, "").replace(/\/+$/, "");
  if (!raw) return "home";
  if (raw === "tools/stage-plot") return "plot";
  if (raw === "tools/poster-designer") return "poster";
  if (raw === "touring-guide") return "guide";
  return raw;
}

export function Breadcrumbs({
  items,
  onSelectTab
}: {
  items: BreadcrumbItem[];
  onSelectTab?: (tab: any, pushToHistory?: boolean) => void;
}) {
  const handleBreadcrumbClick = (e: React.MouseEvent, path: string) => {
    if (!onSelectTab) return;
    if (path.startsWith("/venues/") && path !== "/venues") return;
    e.preventDefault();
    const tab = resolveTabFromPath(path);
    onSelectTab(tab);
    try {
      window.history.pushState(null, "", path);
    } catch (_) {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-xs text-slate-400">
      <ol className="flex flex-wrap items-center gap-1.5 list-none p-0 m-0">
        <li>
          <a
            href="/"
            onClick={(e) => handleBreadcrumbClick(e, "/")}
            className="hover:text-[#4ADE80] transition-colors font-medium"
          >
            Home
          </a>
        </li>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <React.Fragment key={item.path}>
              <li aria-hidden="true" className="text-slate-600">
                <ChevronRight className="w-3.5 h-3.5 inline" />
              </li>
              <li>
                {isLast ? (
                  <span className="font-semibold text-white" aria-current="page">
                    {item.label}
                  </span>
                ) : (
                  <a
                    href={item.path}
                    onClick={(e) => handleBreadcrumbClick(e, item.path)}
                    className="hover:text-[#4ADE80] transition-colors font-medium"
                  >
                    {item.label}
                  </a>
                )}
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

export function RelatedLinks({
  currentPath,
  customLinks,
  heading = "Related Touring Tools & Guides",
  onSelectTab,
  onSelectArticle,
  limit = 5
}: {
  currentPath?: string;
  customLinks?: RelatedLinkItem[];
  heading?: string;
  onSelectTab?: (tab: any, pushToHistory?: boolean) => void;
  onSelectArticle?: (slug: string) => void;
  limit?: number;
}) {
  const filtered = (customLinks || getRelatedLinksForPath(currentPath, limit))
    .filter((l) => l.path !== currentPath)
    .slice(0, limit);

  if (filtered.length === 0) return null;

  const getIcon = (type?: string) => {
    switch (type) {
      case "venue":
        return <MapPin className="w-4 h-4 text-[#4ADE80]" />;
      case "band":
        return <Users className="w-4 h-4 text-[#4ADE80]" />;
      case "radio":
        return <Radio className="w-4 h-4 text-[#4ADE80]" />;
      case "plot":
        return <Sliders className="w-4 h-4 text-[#4ADE80]" />;
      case "rider":
        return <FileText className="w-4 h-4 text-[#4ADE80]" />;
      case "poster":
        return <Palette className="w-4 h-4 text-[#4ADE80]" />;
      case "tour":
        return <Compass className="w-4 h-4 text-[#4ADE80]" />;
      case "pricing":
        return <DollarSign className="w-4 h-4 text-[#4ADE80]" />;
      case "compare":
        return <Scale className="w-4 h-4 text-[#4ADE80]" />;
      case "guide":
      case "articles":
        return <BookOpen className="w-4 h-4 text-[#4ADE80]" />;
      case "blog":
        return <Newspaper className="w-4 h-4 text-[#4ADE80]" />;
      case "about":
        return <Heart className="w-4 h-4 text-[#4ADE80]" />;
      case "contact":
        return <Mail className="w-4 h-4 text-[#4ADE80]" />;
      default:
        return <ArrowRight className="w-4 h-4 text-[#4ADE80]" />;
    }
  };

  const handleClick = (e: React.MouseEvent, path: string) => {
    if (path.startsWith("/articles/")) {
      const slug = path.replace(/^\/articles\//, "").replace(/\/+$/, "");
      if (onSelectArticle) {
        e.preventDefault();
        onSelectArticle(slug);
        try {
          window.history.pushState(null, "", path);
        } catch (_) {}
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      // Allow standard link navigation when no article callback is wired
      return;
    }

    if (onSelectTab) {
      e.preventDefault();
      const tab = resolveTabFromPath(path);
      onSelectTab(tab);
      try {
        window.history.pushState(null, "", path);
      } catch (_) {}
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <aside aria-label="Related" className="mt-14 pt-10 border-t border-white/10 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg uppercase tracking-wide font-bold text-white">
          {heading}
        </h2>
        <span className="text-xs text-slate-400">Independent live music workspace</span>
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 list-none p-0 m-0">
        {filtered.map((item) => (
          <li key={item.path} className="m-0 p-0">
            <a
              href={item.path}
              onClick={(e) => handleClick(e, item.path)}
              className="group block h-full p-5 bg-[#11161C] rounded-2xl border border-white/10 hover:border-[#4ADE80]/50 transition-all text-left"
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div className="p-1.5 rounded-lg bg-[#4ADE80]/10 border border-[#4ADE80]/20 shrink-0">
                  {getIcon(item.icon)}
                </div>
                <span className="font-bold text-xs text-white group-hover:text-[#4ADE80] transition-colors line-clamp-2">
                  {item.title}
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                {item.description}
              </p>
              <div className="mt-3 text-[11px] font-semibold text-[#4ADE80] flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                Explore &rarr;
              </div>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
