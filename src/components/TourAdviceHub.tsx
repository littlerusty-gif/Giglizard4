import React, { useState, useMemo } from "react";
import { TOUR_ARTICLES } from "../data/tourArticles";
import AdSenseBanner from "./AdSenseBanner";
import { Breadcrumbs, RelatedLinks } from "./RelatedLinks";
import {
  Search,
  Clock,
  ArrowRight,
  Compass,
  Sparkles,
  FileText,
  Palette,
  HelpCircle
} from "lucide-react";

interface TourAdviceHubProps {
  onSelectTab: (tab: any, pushToHistory?: boolean) => void;
  onSelectArticle: (slug: string) => void;
}

export default function TourAdviceHub({
  onSelectTab,
  onSelectArticle
}: TourAdviceHubProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categories = useMemo(() => {
    return ["All", "Routing & Logistics", "Venue Booking", "Live Sound & Tech", "Studio & Recording", "Promotion & Merch", "Tour Finances"];
  }, []);

  const filteredArticles = useMemo(() => {
    return TOUR_ARTICLES.filter((art) => {
      const matchCat = selectedCategory === "All" || art.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      if (!q) return matchCat;
      const matchSearch =
        art.title.toLowerCase().includes(q) ||
        art.excerpt.toLowerCase().includes(q) ||
        art.keywords.some((k) => k.toLowerCase().includes(q)) ||
        art.keyTakeaways.some((t) => t.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [searchQuery, selectedCategory]);

  const featuredArticle = TOUR_ARTICLES[0];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-12 animate-fade-in">
      <Breadcrumbs items={[{ label: "Tour Advice", path: "/articles" }]} onSelectTab={onSelectTab} />

      {/* Hero Header */}
      <div className="space-y-5 border-b border-white/[0.08] pb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
          Independent Band &amp; Tour Advice Library · {TOUR_ARTICLES.length} Playbooks
        </p>

        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold uppercase text-white tracking-tight leading-[1.05] max-w-3xl">
          Real Wisdom for Gigging, Studio, Merch &amp; Tour Life.
        </h1>

        <p className="text-[17px] text-slate-400 max-w-[650px] leading-[1.6]">
          Written by Pacific Northwest touring musician Little Rusty. Actionable blueprints on studio tracking discipline, merch sizing ratios, DIY in-ear monitor racks, van fuel corridors, and booking real stages.
        </p>

        {/* Quiet Direct Tool Links */}
        <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-300">
          <span className="text-slate-400 uppercase tracking-wider text-[11px]">Free Tools:</span>
          <a
            href="/tour"
            onClick={(e) => { e.preventDefault(); onSelectTab("tour"); }}
            className="hover:text-[#4ADE80] transition-colors cursor-pointer"
          >
            Tour Planner &rarr;
          </a>
          <a
            href="/tools/stage-plot"
            onClick={(e) => { e.preventDefault(); onSelectTab("plot"); }}
            className="hover:text-[#4ADE80] transition-colors cursor-pointer"
          >
            Stage Plot Maker &rarr;
          </a>
          <a
            href="/rider"
            onClick={(e) => { e.preventDefault(); onSelectTab("rider"); }}
            className="hover:text-[#4ADE80] transition-colors cursor-pointer"
          >
            Tech Rider Builder &rarr;
          </a>
          <a
            href="/tools/poster-designer"
            onClick={(e) => { e.preventDefault(); onSelectTab("poster"); }}
            className="hover:text-[#4ADE80] transition-colors cursor-pointer"
          >
            Poster Studio &rarr;
          </a>
        </div>
      </div>

      {/* Top AdSense Banner */}
      <AdSenseBanner slotId="advice-hub-top" format="auto" label="Sponsored Partner" />

      {/* Search & Category Filter Controls */}
      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search playbooks by topic, keyword, or instrument..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#11161C] border border-white/15 text-white placeholder-slate-500 text-sm focus:outline-hidden focus:border-[#4ADE80] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? "bg-[#4ADE80] text-[#0B0E11] font-bold"
                  : "bg-[#11161C] text-slate-300 hover:text-white border border-white/10"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Featured Master Article Hero */}
      {selectedCategory === "All" && !searchQuery && featuredArticle && (
        <a
          href={`/articles/${featuredArticle.slug}`}
          onClick={(e) => { e.preventDefault(); onSelectArticle(featuredArticle.slug); }}
          className="block group rounded-3xl border border-white/10 border-t-2 border-t-[#4ADE80] bg-[#11161C] hover:border-white/20 p-6 sm:p-8 transition-colors cursor-pointer"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold uppercase tracking-[0.14em] text-[#4ADE80]">
                  Featured Playbook
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{featuredArticle.readTimeMinutes} min read</span>
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white group-hover:text-[#4ADE80] transition-colors tracking-tight">
                {featuredArticle.title}
              </h2>
              <p className="text-sm text-slate-300 leading-[1.6] line-clamp-3">
                {featuredArticle.excerpt}
              </p>
              <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
                <span>By {featuredArticle.author.name}</span>
                <span className="text-slate-600">·</span>
                <span>{featuredArticle.category}</span>
              </div>
            </div>

            <div className="shrink-0 flex items-center gap-2 text-[#4ADE80] font-semibold text-sm group-hover:translate-x-1 transition-transform">
              <span>Read Playbook</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        </a>
      )}

      {/* Article Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredArticles.map((article) => (
          <a
            key={article.id}
            href={`/articles/${article.slug}`}
            onClick={(e) => { e.preventDefault(); onSelectArticle(article.slug); }}
            className="group rounded-2xl border border-white/10 hover:border-[#4ADE80]/40 bg-[#11161C] p-6 transition-colors cursor-pointer flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold uppercase tracking-wider text-[#4ADE80]">
                  {article.category}
                </span>
                <span className="text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{article.readTimeMinutes} min</span>
                </span>
              </div>

              <h3 className="font-display text-xl font-bold uppercase text-white group-hover:text-[#4ADE80] transition-colors leading-snug tracking-tight">
                {article.title}
              </h3>

              <p className="text-sm text-slate-400 line-clamp-2 leading-[1.6]">
                {article.excerpt}
              </p>

              <div className="pt-3 border-t border-white/[0.07] space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Core Takeaway
                </span>
                <p className="text-xs text-slate-300 line-clamp-1">
                  "{article.keyTakeaways[0]}"
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-3 border-t border-white/[0.07] text-slate-400">
              <span>By {article.author.name}</span>
              <span className="font-semibold text-[#4ADE80] flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                <span>Read Guide</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </a>
        ))}
      </div>

      {filteredArticles.length === 0 && (
        <div className="text-center py-12 rounded-2xl border border-white/10 bg-[#11161C] p-8 space-y-3">
          <HelpCircle className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="font-display text-lg font-bold uppercase text-white">No articles found matching "{searchQuery}"</h3>
          <p className="text-xs text-slate-400">Try adjusting your search terms or selecting 'All' categories.</p>
          <button
            type="button"
            onClick={() => { setSearchQuery(""); setSelectedCategory("All"); }}
            className="px-5 py-2.5 rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-xs font-bold text-[#0B0E11] transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Mid-Page AdSense Banner */}
      <AdSenseBanner slotId="advice-hub-mid" format="horizontal" label="Advertisement" />

      {/* Bottom Production Tools Callout Banner */}
      <div className="rounded-3xl border border-white/10 border-t-2 border-t-[#4ADE80] bg-[#11161C] p-6 sm:p-8 space-y-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            100% Free Production Tools
          </p>
          <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white tracking-tight">
            Every Tool Mentioned in These Playbooks Is Free
          </h3>
          <p className="text-sm text-slate-400 leading-[1.6]">
            Build your stage plots, technical riders, tour fuel budgets, and printable posters for $0—no credit card required.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <a
            href="/tour"
            onClick={(e) => { e.preventDefault(); onSelectTab("tour"); }}
            className="block p-4 rounded-2xl bg-[#0B0E11] hover:border-[#4ADE80]/40 border border-white/10 text-left transition-colors cursor-pointer"
          >
            <Compass className="w-4 h-4 text-[#4ADE80] mb-2" />
            <div className="text-sm font-semibold text-white">Tour Planner</div>
            <div className="text-xs text-slate-400 mt-0.5">Route &amp; van gas</div>
          </a>

          <a
            href="/tools/stage-plot"
            onClick={(e) => { e.preventDefault(); onSelectTab("plot"); }}
            className="block p-4 rounded-2xl bg-[#0B0E11] hover:border-[#4ADE80]/40 border border-white/10 text-left transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#4ADE80] mb-2" />
            <div className="text-sm font-semibold text-white">Stage Plot</div>
            <div className="text-xs text-slate-400 mt-0.5">Vector gear map</div>
          </a>

          <a
            href="/rider"
            onClick={(e) => { e.preventDefault(); onSelectTab("rider"); }}
            className="block p-4 rounded-2xl bg-[#0B0E11] hover:border-[#4ADE80]/40 border border-white/10 text-left transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#4ADE80] mb-2" />
            <div className="text-sm font-semibold text-white">Tech Rider</div>
            <div className="text-xs text-slate-400 mt-0.5">24-ch patch list</div>
          </a>

          <a
            href="/tools/poster-designer"
            onClick={(e) => { e.preventDefault(); onSelectTab("poster"); }}
            className="block p-4 rounded-2xl bg-[#0B0E11] hover:border-[#4ADE80]/40 border border-white/10 text-left transition-colors cursor-pointer"
          >
            <Palette className="w-4 h-4 text-[#4ADE80] mb-2" />
            <div className="text-sm font-semibold text-white">Poster Studio</div>
            <div className="text-xs text-slate-400 mt-0.5">300 DPI flyers</div>
          </a>
        </div>
      </div>

      <RelatedLinks currentPath="/articles" onSelectTab={onSelectTab} onSelectArticle={onSelectArticle} />
    </div>
  );
}
