import React, { useState, useEffect } from "react";
import { TourArticle, TOUR_ARTICLES, getRelatedArticles, getToolHrefFromTab } from "../data/tourArticles";
import { FounderAvatar } from "./ProductPreviews";
import AdSenseBanner from "./AdSenseBanner";
import {
  ArrowLeft,
  Clock,
  Calendar,
  Share2,
  CheckCircle2,
  Lightbulb,
  ChevronDown,
  Sparkles,
  ArrowRight,
  Compass,
  FileText,
  Palette,
  MapPin,
  Check
} from "lucide-react";

interface TourArticlePageProps {
  article: TourArticle;
  onSelectTab: (tab: any, pushToHistory?: boolean) => void;
  onSelectArticle: (slug: string) => void;
}

export default function TourArticlePage({
  article,
  onSelectTab,
  onSelectArticle
}: TourArticlePageProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [article.slug]);

  const handleShare = () => {
    try {
      const url = `https://www.giglizard.us/articles/${article.slug}`;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
      }
    } catch (_) {}
  };

  const currentIndex = TOUR_ARTICLES.findIndex((a) => a.id === article.id);
  const prevArticle = currentIndex > 0 ? TOUR_ARTICLES[currentIndex - 1] : null;
  const nextArticle = currentIndex < TOUR_ARTICLES.length - 1 ? TOUR_ARTICLES[currentIndex + 1] : null;

  const relatedArticles = getRelatedArticles(article.id, 4);
  const relatedToolHref = getToolHrefFromTab(article.relatedTool.tab);

  const getToolIcon = (tab: string) => {
    switch (tab) {
      case "tour":
        return <Compass className="w-4 h-4 text-[#4ADE80]" />;
      case "plot":
        return <Sparkles className="w-4 h-4 text-[#4ADE80]" />;
      case "rider":
        return <FileText className="w-4 h-4 text-[#4ADE80]" />;
      case "poster":
        return <Palette className="w-4 h-4 text-[#4ADE80]" />;
      case "venues":
        return <MapPin className="w-4 h-4 text-[#4ADE80]" />;
      default:
        return <Sparkles className="w-4 h-4 text-[#4ADE80]" />;
    }
  };

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10 animate-fade-in">
      {/* Top Breadcrumb + Share Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-400">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <a
                href="/"
                onClick={(e) => { e.preventDefault(); onSelectTab("home"); }}
                className="hover:text-[#4ADE80] transition-colors"
              >
                Home
              </a>
            </li>
            <li className="text-slate-600">/</li>
            <li>
              <a
                href="/articles"
                onClick={(e) => { e.preventDefault(); onSelectTab("articles"); }}
                className="hover:text-[#4ADE80] transition-colors"
              >
                Tour Advice
              </a>
            </li>
            <li className="text-slate-600">/</li>
            <li className="text-slate-200 font-semibold truncate max-w-[220px] sm:max-w-md" aria-current="page">
              {article.title}
            </li>
          </ol>
        </nav>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 text-xs font-semibold transition-colors cursor-pointer border border-white/15 shrink-0"
        >
          {copiedLink ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
              <span className="text-[#4ADE80]">Link Copied</span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5 text-slate-400" />
              <span>Share</span>
            </>
          )}
        </button>
      </div>

      {/* Hero Header */}
      <header className="space-y-5">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="font-semibold tracking-[0.16em] uppercase text-[#4ADE80]">
            {article.category}
          </span>
          <span className="text-slate-600">·</span>
          <span className="flex items-center gap-1 text-slate-400">
            <Clock className="w-3.5 h-3.5" />
            <span>{article.readTimeMinutes} min read</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="flex items-center gap-1 text-slate-400">
            <Calendar className="w-3.5 h-3.5" />
            <span>Updated {new Date(article.updatedDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase text-white tracking-tight leading-[1.08]">
          {article.title}
        </h1>

        <p className="text-[17px] text-slate-300 leading-[1.6] max-w-[650px]">
          {article.excerpt}
        </p>

        {/* Author Row */}
        <div className="flex items-center gap-3 pt-4 border-t border-white/[0.08]">
          <FounderAvatar size="sm" className="shrink-0" />
          <div>
            <div className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-white">{article.author.name}</span>
              <span className="text-slate-600">·</span>
              <span className="text-xs font-semibold text-[#4ADE80]">GigLizard Founder</span>
            </div>
            <p className="text-xs text-slate-400">{article.author.role}</p>
          </div>
        </div>
      </header>

      {/* Top Google AdSense Placement */}
      <AdSenseBanner slotId="article-top-leaderboard" format="auto" label="Sponsored Partner" />

      {/* Key Takeaways Callout Box */}
      <div className="rounded-2xl border border-white/10 border-t-2 border-t-[#4ADE80] bg-[#11161C] p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#4ADE80] font-semibold text-xs uppercase tracking-[0.16em]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Key Takeaways</span>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-200">
          {article.keyTakeaways.map((takeaway, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] mt-2 shrink-0" />
              <span className="leading-[1.6]">{takeaway}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Action Callout: Related GigLizard Tool */}
      <div className="rounded-2xl border border-white/10 bg-[#11161C] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[#4ADE80] text-xs font-semibold uppercase tracking-[0.16em]">
            {getToolIcon(article.relatedTool.tab)}
            <span>Put This into Practice Free</span>
          </div>
          <h4 className="font-display text-xl font-bold uppercase text-white">
            {article.relatedTool.name}
          </h4>
          <p className="text-sm text-slate-400 max-w-xl">
            GigLizard's production and touring tools are 100% free—no credit card required.
          </p>
        </div>
        <a
          href={relatedToolHref}
          onClick={(e) => { e.preventDefault(); onSelectTab(article.relatedTool.tab); }}
          className="px-6 py-3 rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-xs sm:text-sm transition-colors flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <span>Launch Tool</span>
          <ArrowRight className="w-4 h-4" />
        </a>
      </div>

      {/* Article Body Sections */}
      <div className="space-y-12 pt-2 text-slate-300 leading-[1.7]">
        {article.sections.map((section, sIdx) => (
          <section key={section.id} id={section.id} className="space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white tracking-tight pt-2 border-b border-white/[0.08] pb-3">
              {section.heading}
            </h2>

            <div className="space-y-4 text-[16px] text-slate-300 leading-[1.7] max-w-[650px]">
              {section.content.map((paragraph, pIdx) => (
                <p key={pIdx}>{paragraph}</p>
              ))}
            </div>

            {section.bulletList && section.bulletList.length > 0 && (
              <div className="my-4 rounded-2xl bg-[#11161C] border border-white/10 p-5 space-y-2.5">
                {section.bulletList.map((bullet, bIdx) => (
                  <div key={bIdx} className="flex items-start gap-2.5 text-sm text-slate-200 font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] mt-2 shrink-0" />
                    <span>{bullet}</span>
                  </div>
                ))}
              </div>
            )}

            {section.proTip && (
              <div className="rounded-2xl border border-[#4ADE80]/30 bg-[#11161C] p-5 flex items-start gap-3 my-4">
                <Lightbulb className="w-5 h-5 text-[#4ADE80] shrink-0 mt-0.5" />
                <div className="space-y-1 text-sm">
                  <span className="font-semibold text-[#4ADE80] uppercase tracking-[0.14em] text-xs block">
                    Road Tip from Little Rusty
                  </span>
                  <p className="text-slate-200 leading-[1.6]">
                    {section.proTip}
                  </p>
                </div>
              </div>
            )}

            {sIdx === 1 && (
              <AdSenseBanner slotId="article-mid-content" format="rectangle" label="Advertisement" />
            )}
          </section>
        ))}
      </div>

      {/* Bottom Google AdSense Placement */}
      <AdSenseBanner slotId="article-bottom-leaderboard" format="horizontal" label="Recommended Resources" />

      {/* Frequently Asked Questions Accordion */}
      {article.faq && article.faq.length > 0 && (
        <div className="pt-8 border-t border-white/[0.08] space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">Touring Q&amp;A</p>
          <h3 className="font-display text-2xl font-bold uppercase text-white tracking-tight">
            Practical Road Questions
          </h3>

          <div className="space-y-3">
            {article.faq.map((item, qIdx) => {
              const isOpen = openFaqIndex === qIdx;
              return (
                <div
                  key={qIdx}
                  className="rounded-2xl border border-white/10 bg-[#11161C] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : qIdx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 font-semibold text-sm text-white hover:text-[#4ADE80] transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? "rotate-180 text-[#4ADE80]" : ""}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-2 text-sm text-slate-300 leading-[1.6] border-t border-white/[0.08]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Author Bio Box */}
      <div className="rounded-2xl border border-white/10 bg-[#11161C] p-6 space-y-3">
        <div className="flex items-center gap-3">
          <FounderAvatar size="md" className="shrink-0" />
          <div>
            <h4 className="font-display text-lg font-bold uppercase text-white">Written by {article.author.name}</h4>
            <p className="text-xs text-slate-400">{article.author.role}</p>
          </div>
        </div>
        <p className="text-sm text-slate-300 leading-[1.6]">
          {article.author.bio} Little Rusty built GigLizard to end overpriced subscription gates for independent touring bands. All production tools, stage plots, and venue directories remain 100% free forever.
        </p>
      </div>

      {/* Semantic Related Articles Block */}
      <aside aria-label="Related" className="pt-8 border-t border-white/[0.08] space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">Keep Reading</p>
        <h2 className="font-display text-2xl font-bold uppercase text-white tracking-tight">
          Related Tour &amp; Production Playbooks
        </h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {relatedArticles.map((rel) => (
            <li key={rel.slug} className="bg-[#11161C] border border-white/10 hover:border-[#4ADE80]/40 rounded-2xl p-5 transition-colors flex flex-col justify-between">
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4ADE80] block">
                  {rel.category}
                </span>
                <a
                  href={`/articles/${rel.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectArticle(rel.slug);
                  }}
                  className="text-base font-bold text-white hover:text-[#4ADE80] transition-colors line-clamp-2"
                >
                  {rel.title}
                </a>
                <p className="text-xs text-slate-400 line-clamp-2 mt-1">
                  {rel.excerpt}
                </p>
              </div>
              <div className="pt-3 mt-3 border-t border-white/[0.07] flex items-center justify-between text-xs text-slate-400">
                <span>{rel.readTimeMinutes} min read</span>
                <span className="text-[#4ADE80] font-semibold">Read Playbook →</span>
              </div>
            </li>
          ))}
        </ul>
      </aside>

      {/* Previous & Next Article Navigation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-white/[0.08]">
        {prevArticle ? (
          <a
            href={`/articles/${prevArticle.slug}`}
            onClick={(e) => { e.preventDefault(); onSelectArticle(prevArticle.slug); }}
            className="p-5 rounded-2xl border border-white/10 hover:border-[#4ADE80]/40 bg-[#11161C] text-left transition-colors cursor-pointer group flex flex-col justify-between"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 group-hover:text-[#4ADE80]">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous Playbook</span>
            </div>
            <h5 className="text-sm font-bold text-white mt-1.5 line-clamp-2">
              {prevArticle.title}
            </h5>
          </a>
        ) : <div />}

        {nextArticle ? (
          <a
            href={`/articles/${nextArticle.slug}`}
            onClick={(e) => { e.preventDefault(); onSelectArticle(nextArticle.slug); }}
            className="p-5 rounded-2xl border border-white/10 hover:border-[#4ADE80]/40 bg-[#11161C] text-right transition-colors cursor-pointer group flex flex-col justify-between items-end"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 group-hover:text-[#4ADE80]">
              <span>Next Playbook</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
            <h5 className="text-sm font-bold text-white mt-1.5 line-clamp-2">
              {nextArticle.title}
            </h5>
          </a>
        ) : <div />}
      </div>
    </article>
  );
}
