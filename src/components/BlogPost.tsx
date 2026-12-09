import React, { useState, useEffect } from "react";
import {
  HeyCatchArticleDetail,
  HeyCatchArticleListItem,
  fetchAllHeyCatchArticles,
  fetchHeyCatchArticleBySlug,
  getRelatedBlogArticles,
  sanitizeArticleHtml,
  extractTocFromHtml,
  injectTocIntoArticle,
  HEYCATCH_API_KEY
} from "../utils/heycatchBlog";
import { Calendar, Clock, ArrowLeft, RefreshCw, List, ChevronRight, Share2, Check, User } from "lucide-react";

interface BlogPostProps {
  slug: string;
  onNavigateBlogIndex: () => void;
  onNavigateHome: () => void;
  onSelectArticle?: (slug: string) => void;
}

export default function BlogPost({ slug, onNavigateBlogIndex, onNavigateHome, onSelectArticle }: BlogPostProps) {
  const [article, setArticle] = useState<HeyCatchArticleDetail | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<HeyCatchArticleListItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isNotFound, setIsNotFound] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setIsNotFound(false);

    fetchHeyCatchArticleBySlug(slug, HEYCATCH_API_KEY)
      .then((art) => {
        if (!isMounted) return;
        if (!art) {
          setIsNotFound(true);
        } else {
          setArticle(art);

          fetchAllHeyCatchArticles(HEYCATCH_API_KEY)
            .then((listData) => {
              if (!isMounted) return;
              setRelatedArticles(getRelatedBlogArticles(art, listData.articles || [], 4));
            })
            .catch(() => {});

          const articleUrl = `https://www.giglizard.us/blog/${art.slug}`;
          const articleTitle = art.title ? `${art.title} | GigLizard` : "GigLizard Blog";
          const articleDesc = art.meta_description || "Actionable DIY touring guides, venue booking strategies, and road wisdom from GigLizard.";

          document.title = articleTitle;
          const metaDesc = document.querySelector('meta[name="description"]');
          if (metaDesc) metaDesc.setAttribute("content", articleDesc);

          let canonical = document.querySelector('link[rel="canonical"]');
          if (!canonical) {
            canonical = document.createElement("link");
            canonical.setAttribute("rel", "canonical");
            document.head.appendChild(canonical);
          }
          canonical.setAttribute("href", articleUrl);

          const rawHero = art.hero_image_url || art.featured_image || "";
          const absoluteHeroImage = rawHero
            ? (rawHero.startsWith("http") ? rawHero : `https://www.giglizard.us${rawHero.startsWith("/") ? "" : "/"}${rawHero}`)
            : "https://www.giglizard.us/giglizard_logo.png";

          const ogTitle = document.querySelector('meta[property="og:title"]');
          if (ogTitle) ogTitle.setAttribute("content", articleTitle);
          const ogDesc = document.querySelector('meta[property="og:description"]');
          if (ogDesc) ogDesc.setAttribute("content", articleDesc);
          const ogUrl = document.querySelector('meta[property="og:url"]');
          if (ogUrl) ogUrl.setAttribute("content", articleUrl);
          const ogType = document.querySelector('meta[property="og:type"]');
          if (ogType) ogType.setAttribute("content", "article");
          const ogImage = document.querySelector('meta[property="og:image"]');
          if (ogImage) ogImage.setAttribute("content", absoluteHeroImage);
          const ogImageWidth = document.querySelector('meta[property="og:image:width"]');
          if (ogImageWidth) ogImageWidth.setAttribute("content", "1200");
          const ogImageHeight = document.querySelector('meta[property="og:image:height"]');
          if (ogImageHeight) ogImageHeight.setAttribute("content", "630");
          const ogImageAlt = document.querySelector('meta[property="og:image:alt"]');
          if (ogImageAlt) ogImageAlt.setAttribute("content", art.hero_image_alt || art.title);

          const twCard = document.querySelector('meta[name="twitter:card"]');
          if (twCard) twCard.setAttribute("content", "summary_large_image");
          const twTitle = document.querySelector('meta[name="twitter:title"]');
          if (twTitle) twTitle.setAttribute("content", articleTitle);
          const twDesc = document.querySelector('meta[name="twitter:description"]');
          if (twDesc) twDesc.setAttribute("content", articleDesc);
          const twImage = document.querySelector('meta[name="twitter:image"]');
          if (twImage) twImage.setAttribute("content", absoluteHeroImage);
          const twImageAlt = document.querySelector('meta[name="twitter:image:alt"]');
          if (twImageAlt) twImageAlt.setAttribute("content", art.hero_image_alt || art.title);

          const scriptId = "heycatch-article-jsonld";
          let scriptTag = document.getElementById(scriptId) as HTMLScriptElement | null;
          if (!scriptTag) {
            scriptTag = document.createElement("script");
            scriptTag.id = scriptId;
            scriptTag.type = "application/ld+json";
            document.head.appendChild(scriptTag);
          }
          const structuredData: Record<string, any> =
            art.jsonLd && Object.keys(art.jsonLd).length > 0
              ? { ...art.jsonLd }
              : {
                  "@context": "https://schema.org",
                  "@type": "BlogPosting",
                  headline: art.title,
                  description: articleDesc,
                  image: [absoluteHeroImage],
                  datePublished: art.published_at || art.published,
                  dateModified: art.updated_at || art.updated || art.published,
                  author: { "@type": "Person", name: art.author_name || "Little Rusty" },
                  publisher: {
                    "@type": "Organization",
                    name: "GigLizard",
                    url: "https://www.giglizard.us",
                    logo: { "@type": "ImageObject", url: "https://www.giglizard.us/giglizard_logo.png" },
                  },
                };
          if (!Array.isArray(structuredData["@graph"])) {
            structuredData.url = articleUrl;
            structuredData.mainEntityOfPage = articleUrl;
            if (!structuredData.image) {
              structuredData.image = [absoluteHeroImage];
            }
            if (structuredData.publisher && typeof structuredData.publisher === "object") {
              structuredData.publisher.url = "https://www.giglizard.us";
            }
          }
          scriptTag.textContent = JSON.stringify(structuredData).replace(/</g, "\\u003c");
        }
        setIsLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.warn("[BlogPost] Fetch error:", err);
        setIsNotFound(true);
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
      const scriptTag = document.getElementById("heycatch-article-jsonld");
      if (scriptTag) scriptTag.remove();
    };
  }, [slug]);

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto py-24 text-center space-y-3 animate-fade-in">
        <RefreshCw className="w-8 h-8 animate-spin text-[#4ADE80] mx-auto" />
        <p className="text-sm text-slate-400 font-medium">Loading article...</p>
      </div>
    );
  }

  if (isNotFound || !article) {
    return (
      <div className="max-w-md mx-auto py-24 px-4 text-center space-y-4 animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-[#11161C] border border-white/10 flex items-center justify-center mx-auto text-[#4ADE80]">
          <span className="font-display text-2xl font-bold">404</span>
        </div>
        <h1 className="font-display text-3xl font-bold uppercase text-white tracking-tight">Article Not Found</h1>
        <p className="text-sm text-slate-400">
          The touring guide or dispatch you're looking for doesn't exist or may have been updated.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={onNavigateBlogIndex}
            className="px-5 py-2.5 rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Blog</span>
          </button>
        </div>
      </div>
    );
  }

  const sanitizedHtml = sanitizeArticleHtml(article.content_html || "");
  const toc = extractTocFromHtml(sanitizedHtml);
  const { beforeTocHtml, afterTocHtml } = injectTocIntoArticle(sanitizedHtml, toc);

  const dateStr = article.published || (article.published_at ? article.published_at.split("T")[0] : "");
  const isRtl = ["ar", "he", "fa", "ur"].includes(article.language || "");

  const shareUrl = `https://www.giglizard.us/blog/${article.slug}`;
  const encodedShareUrl = encodeURIComponent(shareUrl);
  const encodedShareTitle = encodeURIComponent(article.title);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <article
      className="max-w-3xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-8 animate-fade-in text-left"
      id="blog-post-view"
      lang={article.language || "en"}
      dir={isRtl ? "rtl" : undefined}
    >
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
        <a
          href="/blog"
          onClick={(e) => { e.preventDefault(); onNavigateBlogIndex(); }}
          className="hover:text-[#4ADE80] transition-colors"
        >
          Blog
        </a>
        <span aria-hidden="true" className="text-slate-600">/</span>
        <span className="text-slate-200 font-semibold truncate max-w-xs">{article.title}</span>
      </nav>

      {/* Article Title & Metadata */}
      <header className="space-y-4 border-b border-white/[0.08] pb-6">
        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold uppercase text-white tracking-tight leading-[1.08] [text-wrap:balance]">
          {article.title}
        </h1>

        {article.meta_description && (
          <p className="text-[17px] text-slate-300 leading-[1.6] max-w-[650px]">
            {article.meta_description}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-medium">
            {article.author_name && (
              <>
                <span className="flex items-center gap-1 text-slate-200 font-semibold">
                  <User className="w-3.5 h-3.5 text-[#4ADE80]" />
                  <span>By {article.author_name}</span>
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
              </>
            )}
            {dateStr && (
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#4ADE80]" />
                <time dateTime={dateStr}>{dateStr}</time>
              </span>
            )}
            {dateStr && article.read_time > 0 && <span aria-hidden="true" className="text-slate-600">·</span>}
            {article.read_time > 0 && (
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#4ADE80]" />
                <span>{article.read_time} min read</span>
              </span>
            )}
          </div>

          {/* Quick Social Share Bar */}
          <div className="flex items-center gap-2" aria-label="Share this article">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-[#4ADE80]" /> : <Share2 className="w-3.5 h-3.5 text-[#4ADE80]" />}
              <span>{copiedLink ? "Link Copied" : "Copy Link"}</span>
            </button>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodedShareTitle}&url=${encodedShareUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-slate-200 transition-colors"
            >
              X
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodedShareUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-slate-200 transition-colors"
            >
              Facebook
            </a>
            <a
              href={`https://www.reddit.com/submit?url=${encodedShareUrl}&title=${encodedShareTitle}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-slate-200 transition-colors"
            >
              Reddit
            </a>
          </div>
        </div>
      </header>

      {/* Hero Image */}
      {(article.hero_image_url || article.featured_image) && (
        <figure className="space-y-3">
          <div
            className={`rounded-2xl overflow-hidden border border-white/10 bg-[#0A0F14] ${
              article.hero_image_position === "50% 38%"
                ? "aspect-[4/3] sm:aspect-[16/10]"
                : "aspect-[1200/630]"
            }`}
          >
            <img
              src={article.hero_image_url || article.featured_image}
              alt={article.hero_image_alt || article.title}
              className="w-full h-full object-cover"
              style={{ objectPosition: article.hero_image_position || "50% 50%" }}
              loading="eager"
              referrerPolicy="no-referrer"
            />
          </div>
          {(article.hero_image_caption || article.tool_cta_href) && (
            <figcaption className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-slate-300 leading-relaxed">
              {article.hero_image_caption && <span>{article.hero_image_caption}</span>}
              {article.tool_cta_href && article.tool_cta_label && (
                <a
                  href={article.tool_cta_href}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4ADE80] hover:underline shrink-0"
                >
                  <span>{article.tool_cta_label}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </a>
              )}
            </figcaption>
          )}
        </figure>
      )}

      {/* Article Content Container */}
      <div className="blog-prose space-y-6">
        {beforeTocHtml && (
          <div
            className="prose-takeaways p-6 sm:p-7 rounded-2xl bg-[#11161C] border border-white/10"
            dangerouslySetInnerHTML={{ __html: beforeTocHtml }}
          />
        )}

        {/* Table of Contents */}
        {toc.length > 0 && (
          <nav
            aria-label="Table of contents"
            className="my-8 p-5 sm:p-6 bg-[#11161C] border border-white/10 rounded-2xl space-y-3"
            id="table-of-contents"
          >
            <h2 className="!font-sans !text-xs font-semibold uppercase tracking-[0.16em] !text-[#4ADE80] flex items-center gap-2 !m-0 !border-none !p-0">
              <List className="w-4 h-4" />
              <span>Table of contents</span>
            </h2>
            <ol className="space-y-2 list-decimal list-inside text-sm text-slate-200 !m-0 !p-0">
              {toc.map((item) => (
                <li key={item.id} className="leading-snug !mb-0">
                  <a
                    href={`#${item.id}`}
                    className="!text-slate-100 hover:!text-[#4ADE80] hover:underline font-medium transition-colors !no-underline"
                  >
                    {item.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div
          className="prose-body space-y-2"
          dangerouslySetInnerHTML={{ __html: afterTocHtml }}
        />
      </div>

      {/* Related Blog Articles */}
      {relatedArticles.length > 0 && (
        <aside
          aria-label="Related"
          className="mt-10 p-6 bg-[#11161C] border border-white/10 rounded-2xl space-y-4"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4ADE80]">Keep Reading</p>
          <h2 className="font-display text-xl font-bold uppercase text-white tracking-tight">
            Related Touring &amp; Booking Articles
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 list-none p-0 m-0">
            {relatedArticles.map((rel) => {
              const relImg = rel.hero_image_url || rel.featured_image;
              return (
                <li key={rel.slug} className="m-0 p-0">
                  <a
                    href={`/blog/${rel.slug}`}
                    onClick={(e) => {
                      if (onSelectArticle) {
                        e.preventDefault();
                        onSelectArticle(rel.slug);
                        window.scrollTo({ top: 0, behavior: "instant" });
                      }
                    }}
                    className="group h-full bg-[#0B0E11] hover:border-[#4ADE80]/40 rounded-xl border border-white/10 overflow-hidden transition-colors flex flex-col justify-between"
                  >
                    {relImg && (
                      <div className="w-full aspect-[1200/630] bg-[#0A0F14] overflow-hidden border-b border-white/[0.08]">
                        <img
                          src={relImg}
                          alt={rel.hero_image_alt || rel.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          style={{ objectPosition: rel.hero_image_position || "50% 50%" }}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}
                    <div className="p-4 flex flex-col justify-between gap-2 flex-1">
                      <span className="text-sm font-semibold text-white group-hover:text-[#4ADE80] leading-snug">
                        {rel.title}
                      </span>
                      <span className="text-xs text-slate-400 flex items-center justify-between">
                        <span>{rel.read_time || 3} min read</span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#4ADE80] group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        </aside>
      )}

      {/* Back to Blog Action */}
      <footer className="pt-8 border-t border-white/[0.08] flex items-center justify-between">
        <a
          href="/blog"
          onClick={(e) => { e.preventDefault(); onNavigateBlogIndex(); }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4ADE80] hover:underline transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to all articles</span>
        </a>

        <a
          href="/venues"
          onClick={(e) => { e.preventDefault(); onNavigateHome(); }}
          className="text-xs text-slate-400 hover:text-white transition-colors"
        >
          GigLizard Home
        </a>
      </footer>
    </article>
  );
}
