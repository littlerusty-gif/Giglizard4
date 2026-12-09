import React, { useState, useEffect } from "react";
import {
  HeyCatchArticleListItem,
  fetchAllHeyCatchArticles,
  HEYCATCH_API_KEY
} from "../utils/heycatchBlog";
import { Clock, Calendar, ArrowRight, BookOpen, RefreshCw } from "lucide-react";
import { RelatedLinks } from "./RelatedLinks";

interface BlogIndexProps {
  onSelectArticle: (slug: string) => void;
  onNavigateHome: () => void;
  onSelectTab?: (tab: any, pushToHistory?: boolean) => void;
}

export default function BlogIndex({ onSelectArticle, onNavigateHome, onSelectTab }: BlogIndexProps) {
  const [articles, setArticles] = useState<HeyCatchArticleListItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState<number>(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const p = parseInt(urlParams.get("page") || "1", 10);
      return isNaN(p) || p < 1 ? 1 : p;
    } catch {
      return 1;
    }
  });

  const pageSize = 12;

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    fetchAllHeyCatchArticles(HEYCATCH_API_KEY)
      .then((res) => {
        if (!isMounted) return;
        setArticles(res.articles || []);
        setTotal(res.total || 0);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.warn("[Blog] Fetch error:", err);
        setError("Could not load articles at this time.");
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const totalPages = Math.ceil(articles.length / pageSize) || 1;
  const currentArticles = articles.slice((page - 1) * pageSize, page * pageSize);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    try {
      const url = newPage > 1 ? `/blog?page=${newPage}` : "/blog";
      window.history.pushState({ page: newPage }, "", url);
    } catch (_) {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-10 animate-fade-in" id="blog-index-page">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="text-xs text-slate-400 flex items-center gap-2 font-medium">
        <a
          href="/"
          onClick={(e) => { e.preventDefault(); onNavigateHome(); }}
          className="hover:text-[#4ADE80] transition-colors"
        >
          Home
        </a>
        <span aria-hidden="true" className="text-slate-600">/</span>
        <span className="text-slate-200 font-semibold">Blog</span>
      </nav>

      {/* Header Block */}
      <div className="space-y-4 border-b border-white/[0.08] pb-8 text-left">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80] flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Touring &amp; Live Music Playbooks</span>
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white tracking-tight [text-wrap:balance]">
          GigLizard Touring &amp; Production Blog
        </h1>
        <p className="text-[17px] text-slate-400 max-w-[650px] leading-[1.6]">
          In-depth guides on routing DIY tours, pitching stage bookers, optimizing soundboard riders, and filling live music rooms across the Lower 48.
        </p>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="py-20 text-center space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin text-[#4ADE80] mx-auto" />
          <p className="text-xs text-slate-400 font-medium">Loading articles...</p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && articles.length === 0 && (
        <div className="py-16 text-center space-y-3 bg-[#11161C] rounded-2xl border border-white/10 p-8">
          <div className="w-12 h-12 rounded-full bg-white/[0.06] flex items-center justify-center mx-auto text-[#4ADE80]">
            <BookOpen className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-white">No articles yet</p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {error || "Our touring guides and venue dispatches will be published here soon. Check back shortly!"}
          </p>
        </div>
      )}

      {/* Articles List */}
      {!isLoading && articles.length > 0 && (
        <div className="divide-y divide-white/[0.08] bg-[#11161C] rounded-2xl border border-white/10 overflow-hidden" id="blog-article-list">
          {currentArticles.map((article) => {
            const dateStr = article.published || (article.published_at ? article.published_at.split("T")[0] : "");
            const thumbSrc = article.hero_image_url || article.featured_image;
            return (
              <article
                key={article.id || article.slug}
                className="p-5 sm:p-6 hover:bg-white/[0.03] transition-colors group flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left"
              >
                {thumbSrc && (
                  <a
                    href={`/blog/${article.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectArticle(article.slug);
                      try {
                        window.history.pushState({ slug: article.slug }, "", `/blog/${article.slug}`);
                      } catch (_) {}
                    }}
                    className="w-full sm:w-44 aspect-[1200/630] rounded-xl overflow-hidden border border-white/10 shrink-0 bg-[#0B0E11] block"
                  >
                    <img
                      src={thumbSrc}
                      alt={article.hero_image_alt || article.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      style={{ objectPosition: article.hero_image_position || "50% 50%" }}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  </a>
                )}

                <div className="space-y-1.5 flex-1 pr-2">
                  <a
                    href={`/blog/${article.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectArticle(article.slug);
                      try {
                        window.history.pushState({ slug: article.slug }, "", `/blog/${article.slug}`);
                      } catch (_) {}
                    }}
                    className="text-base sm:text-lg font-bold text-white group-hover:text-[#4ADE80] transition-colors cursor-pointer block leading-snug"
                  >
                    {article.title}
                  </a>

                  {article.meta_description && (
                    <p className="text-xs sm:text-sm text-slate-300 line-clamp-2 leading-relaxed">
                      {article.meta_description}
                    </p>
                  )}

                  <div className="flex items-center gap-2 text-xs text-slate-400 font-medium pt-0.5">
                    {dateStr && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <time dateTime={dateStr}>{dateStr}</time>
                      </span>
                    )}
                    {dateStr && article.read_time > 0 && <span aria-hidden="true" className="text-slate-600">·</span>}
                    {article.read_time > 0 && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{article.read_time} min read</span>
                      </span>
                    )}
                  </div>
                </div>

                <a
                  href={`/blog/${article.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectArticle(article.slug);
                    try {
                      window.history.pushState({ slug: article.slug }, "", `/blog/${article.slug}`);
                    } catch (_) {}
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4ADE80] shrink-0 self-start sm:self-center"
                >
                  <span>Read article</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </a>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => handlePageChange(page - 1)}
            className="px-4 py-2 rounded-full border border-white/15 text-xs font-semibold text-slate-200 hover:bg-white/[0.06] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Previous
          </button>
          <span className="text-xs font-medium text-slate-400 px-2">
            Page {page} of {totalPages} ({total || articles.length} total)
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => handlePageChange(page + 1)}
            className="px-4 py-2 rounded-full border border-white/15 text-xs font-semibold text-slate-200 hover:bg-white/[0.06] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
      <RelatedLinks currentPath="/blog" onSelectTab={onSelectTab} />
    </div>
  );
}
