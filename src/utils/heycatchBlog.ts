/**
 * HeyCatch Blog API Client & Sanitizer
 * Fetches articles from https://api.heycatch.ai/v1/articles
 * Supports caching for 2-3 minutes, full pagination (offset += 50), and HTML sanitization.
 */

import sanitizeHtml from "sanitize-html";
import { WEEKLY_BLOG_POSTS } from "../data/weeklyBlogPosts";
import { resolveBlogVisual } from "../data/blogVisuals";

export interface HeyCatchArticleListItem {
  id: string;
  slug: string;
  title: string;
  meta_description?: string;
  read_time: number; // in minutes
  language?: string;
  published: string; // ISO 8601 date (e.g. 2026-10-14)
  updated: string;
  published_at?: string;
  updated_at?: string;
  hero_image_url?: string;
  featured_image?: string;
  hero_image_alt?: string;
  hero_image_caption?: string;
  hero_image_position?: string;
  tool_cta_label?: string;
  tool_cta_href?: string;
  author_name?: string;
}

export interface HeyCatchArticleDetail extends HeyCatchArticleListItem {
  content_html: string;
  jsonLd?: Record<string, any>;
  content_markdown?: string;
}

export interface HeyCatchListResponse {
  articles: HeyCatchArticleListItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface TocItem {
  id: string;
  text: string;
}

export const HEYCATCH_API_BASE = "https://api.heycatch.ai/v1";
export const HEYCATCH_API_KEY = 
  (typeof process !== "undefined" && process.env?.HEYCATCH_API_KEY) || 
  "hck_lv_754e205cf75df8999688cd7f";

// Cache in memory for 120 seconds (2 minutes) to prevent 429 and meet guide step 5
let cachedArticleList: { articles: HeyCatchArticleListItem[]; total: number; timestamp: number } | null = null;
const articleCache = new Map<string, { article: HeyCatchArticleDetail; timestamp: number }>();
const CACHE_TTL_MS = 120 * 1000;

// Removed / unpublished HeyCatch articles excluded from listings, SSR, and direct routes (returns 404)
const EXCLUDED_HEYCATCH_SLUGS = new Set<string>([
  "how-to-get-gigs-from-rogue-cyberpunk-2077",
]);
const EXCLUDED_HEYCATCH_IDS = new Set<string>([
  "86565f2f-0548-4744-951a-5d04b88bf34f",
]);
const EXCLUDED_HEYCATCH_TITLES = new Set<string>([
  "how to get gigs from rogue in cyberpunk 2077",
]);

function isExcludedHeyCatchArticle(article?: Partial<HeyCatchArticleListItem> | null): boolean {
  if (!article) return false;
  const slug = (article.slug || "").trim().toLowerCase();
  const id = (article.id || "").trim().toLowerCase();
  const title = (article.title || "").trim().toLowerCase();
  return (
    (slug !== "" && EXCLUDED_HEYCATCH_SLUGS.has(slug)) ||
    (id !== "" && EXCLUDED_HEYCATCH_IDS.has(id)) ||
    (title !== "" && EXCLUDED_HEYCATCH_TITLES.has(title))
  );
}

export function enrichArticleWithVisual<T extends HeyCatchArticleListItem>(article: T): T {
  const visual = resolveBlogVisual(article);
  const existingImg = article.hero_image_url || article.featured_image;
  const heroUrl = existingImg || visual.hero_image_url;
  const featuredUrl = article.featured_image || existingImg || visual.featured_image;

  const enriched: T = {
    ...article,
    hero_image_url: heroUrl,
    featured_image: featuredUrl,
    hero_image_alt: article.hero_image_alt || visual.hero_image_alt,
    hero_image_caption: article.hero_image_caption || visual.hero_image_caption,
    hero_image_position: article.hero_image_position || visual.hero_image_position || "50% 50%",
    tool_cta_label: article.tool_cta_label || visual.tool_cta_label,
    tool_cta_href: article.tool_cta_href || visual.tool_cta_href,
  };

  if ("jsonLd" in enriched && enriched.jsonLd && typeof enriched.jsonLd === "object") {
    const absHero = heroUrl.startsWith("http")
      ? heroUrl
      : `https://www.giglizard.us${heroUrl.startsWith("/") ? "" : "/"}${heroUrl}`;
    const ld: Record<string, any> = { ...(enriched.jsonLd as Record<string, any>) };
    if (!Array.isArray(ld["@graph"]) && !ld.image) {
      ld.image = [absHero];
    }
    (enriched as any).jsonLd = ld;
  }

  return enriched;
}

function mergeWeeklyAndRemoteArticles(remoteArticles: HeyCatchArticleListItem[]): HeyCatchArticleListItem[] {
  const seenSlugs = new Set<string>();
  const combined: HeyCatchArticleListItem[] = [];

  for (const post of WEEKLY_BLOG_POSTS) {
    if (!seenSlugs.has(post.slug) && !isExcludedHeyCatchArticle(post)) {
      seenSlugs.add(post.slug);
      const { content_html: _html, jsonLd: _jsonLd, content_markdown: _md, ...listItem } = post;
      combined.push(enrichArticleWithVisual(listItem));
    }
  }

  for (const art of remoteArticles) {
    if (art?.slug && !seenSlugs.has(art.slug) && !isExcludedHeyCatchArticle(art)) {
      seenSlugs.add(art.slug);
      combined.push(enrichArticleWithVisual(art));
    }
  }

  return combined.sort((a, b) => {
    const da = Date.parse(a.published || a.published_at || "1970-01-01");
    const db = Date.parse(b.published || b.published_at || "1970-01-01");
    return db - da;
  });
}

/**
 * Fetch ALL published articles from HeyCatch with pagination (offset += 50) + GigLizard weekly blog posts
 */
export async function fetchAllHeyCatchArticles(apiKey: string = HEYCATCH_API_KEY): Promise<{ articles: HeyCatchArticleListItem[]; total: number }> {
  const now = Date.now();
  if (cachedArticleList && (now - cachedArticleList.timestamp < CACHE_TTL_MS)) {
    return { articles: cachedArticleList.articles, total: cachedArticleList.total };
  }

  const remoteArticles: HeyCatchArticleListItem[] = [];
  let offset = 0;
  const limit = 50;
  let remoteTotal = 0;

  try {
    while (true) {
      const url = `${HEYCATCH_API_BASE}/articles?key=${encodeURIComponent(apiKey)}&limit=${limit}&offset=${offset}`;
      const res = await fetch(url, {
        headers: { "Accept": "application/json" }
      });

      if (!res.ok) {
        if (res.status === 404 || res.status === 403 || res.status === 401) {
          console.warn(`[HeyCatch] List API answered ${res.status}`);
          break;
        }
        break;
      }

      const data: HeyCatchListResponse = await res.json();
      const batch = data.articles || [];
      remoteTotal = data.total || 0;
      remoteArticles.push(...batch);

      if (remoteArticles.length >= remoteTotal || batch.length === 0) {
        break;
      }
      offset += limit;
    }

    const merged = mergeWeeklyAndRemoteArticles(remoteArticles);
    cachedArticleList = {
      articles: merged,
      total: merged.length,
      timestamp: now
    };

    return { articles: merged, total: merged.length };
  } catch (err) {
    console.warn("[HeyCatch] Error fetching articles list:", err);
    if (cachedArticleList) {
      return { articles: cachedArticleList.articles, total: cachedArticleList.total };
    }
    const localOnly = mergeWeeklyAndRemoteArticles([]);
    return { articles: localOnly, total: localOnly.length };
  }
}

/**
 * Fetch a single article by slug or id (checks local weekly dispatches first, then HeyCatch API)
 */
export async function fetchHeyCatchArticleBySlug(slug: string, apiKey: string = HEYCATCH_API_KEY): Promise<HeyCatchArticleDetail | null> {
  const cleanSlug = (slug || "").trim();
  const normalizedSlug = cleanSlug.toLowerCase();
  if (EXCLUDED_HEYCATCH_SLUGS.has(normalizedSlug) || EXCLUDED_HEYCATCH_IDS.has(normalizedSlug)) {
    return null;
  }

  const localMatch = WEEKLY_BLOG_POSTS.find(p => p.slug === cleanSlug || p.id === cleanSlug);
  if (localMatch) {
    return isExcludedHeyCatchArticle(localMatch) ? null : enrichArticleWithVisual(localMatch);
  }

  const now = Date.now();
  const cached = articleCache.get(cleanSlug);
  if (cached && (now - cached.timestamp < CACHE_TTL_MS)) {
    return isExcludedHeyCatchArticle(cached.article) ? null : cached.article;
  }

  try {
    const url = `${HEYCATCH_API_BASE}/articles/${encodeURIComponent(cleanSlug)}?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      headers: { "Accept": "application/json" }
    });

    if (res.status === 404) {
      return null;
    }
    if (!res.ok) {
      console.warn(`[HeyCatch] Article ${cleanSlug} answered ${res.status}`);
      return cached ? cached.article : null;
    }

    const data = await res.json();
    const rawArticle: HeyCatchArticleDetail = data.article;
    if (!rawArticle || isExcludedHeyCatchArticle(rawArticle)) return null;

    const article = enrichArticleWithVisual(rawArticle);
    articleCache.set(cleanSlug, { article, timestamp: now });
    return article;
  } catch (err) {
    console.warn(`[HeyCatch] Error fetching article ${cleanSlug}:`, err);
    return cached ? cached.article : null;
  }
}

/**
 * Sanitizes article HTML content adhering to HeyCatch Guide:
 * - Keeps headings, paragraphs, lists, tables, links, blockquotes, strong, em, code
 * - Keeps the id on h2 (table of contents links to it)
 * - Drops script, style, iframe, on* attributes and javascript: URLs
 */
export function sanitizeArticleHtml(rawHtml: string): string {
  if (!rawHtml) return "";
  return sanitizeHtml(rawHtml, {
    allowedTags: [
      "h2", "h3", "h4", "h5", "h6", "p", "a", "ul", "ol", "li",
      "b", "i", "strong", "em", "strike", "code", "pre", "hr", "br",
      "div", "table", "thead", "tbody", "tr", "th", "td", "blockquote",
      "span", "img"
    ],
    allowedAttributes: {
      "h2": ["id", "class"],
      "h3": ["id", "class"],
      "h4": ["id", "class"],
      "a": ["href", "name", "target", "rel", "id", "class"],
      "img": ["src", "alt", "title", "width", "height", "loading", "class"],
      "table": ["class"],
      "th": ["scope", "class"],
      "td": ["class"],
      "span": ["class"],
      "div": ["class", "id"],
      "li": ["class"],
      "ul": ["class"],
      "ol": ["class"],
      "blockquote": ["class"]
    },
    allowedSchemes: ["http", "https", "mailto"],
    disallowedTagsMode: "discard"
  });
}

/**
 * Extracts Table of Contents items from sanitised HTML
 * Rule from Guide:
 * "One link per <h2> in content_html that has an id, except id="faq", in order:
 *  the heading's text, linking to #<id>. The Key takeaways heading has no id, so it is never listed."
 */
export function extractTocFromHtml(sanitizedHtml: string): TocItem[] {
  const toc: TocItem[] = [];
  const h2Regex = /<h2\s+[^>]*id=["']([^"']+)["'][^>]*>(.*?)<\/h2>/gi;
  let match;
  while ((match = h2Regex.exec(sanitizedHtml)) !== null) {
    const id = match[1];
    if (id === "faq") continue;
    // Strip inner HTML tags from the title text
    const text = match[2].replace(/<[^>]+>/g, "").trim();
    if (id && text) {
      toc.push({ id, text });
    }
  }
  return toc;
}

/**
 * Splits content_html to place Table of Contents immediately following Key takeaways list
 * Rule from Guide:
 * "Put it under a 'Table of contents' heading, right after the Key takeaways list
 *  (the list that follows <h2>Key takeaways</h2>) and before the rest of content_html;
 *  with no takeaways, above content_html."
 */
export function injectTocIntoArticle(sanitizedHtml: string, toc: TocItem[]): { beforeTocHtml: string; afterTocHtml: string; hasTakeaways: boolean } {
  if (toc.length === 0) {
    return { beforeTocHtml: "", afterTocHtml: sanitizedHtml, hasTakeaways: false };
  }

  // Look for <h2>Key takeaways</h2> followed by its list
  const takeawaysMatch = sanitizedHtml.match(/(<h2>Key takeaways<\/h2>\s*<ul[\s\S]*?<\/ul>)/i);
  if (takeawaysMatch && takeawaysMatch.index !== undefined) {
    const splitIndex = takeawaysMatch.index + takeawaysMatch[0].length;
    const before = sanitizedHtml.substring(0, splitIndex);
    const after = sanitizedHtml.substring(splitIndex);
    return { beforeTocHtml: before, afterTocHtml: after, hasTakeaways: true };
  }

  return { beforeTocHtml: "", afterTocHtml: sanitizedHtml, hasTakeaways: false };
}

const BLOG_STOP_WORDS = new Set([
  "how", "to", "the", "for", "and", "your", "with", "from", "that", "this",
  "what", "you", "are", "all", "into", "guide", "bands", "band", "music",
  "giglizard", "tips", "best", "ways", "get", "make", "one", "out", "can"
]);

/**
 * Selects 3-5 related blog articles chosen by shared topic keywords (cluster matching),
 * ensuring every /blog/:slug page carries contextual internal links.
 */
export function getRelatedBlogArticles(
  current: Pick<HeyCatchArticleListItem, "slug" | "title">,
  allArticles: HeyCatchArticleListItem[],
  count = 4
): HeyCatchArticleListItem[] {
  const tokenize = (text: string) =>
    new Set(
      (text || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/[\s-]+/)
        .filter(w => w.length >= 3 && !BLOG_STOP_WORDS.has(w))
    );

  const validArticles = allArticles.filter(a => !isExcludedHeyCatchArticle(a));
  const currentIdx = validArticles.findIndex(a => a.slug === current.slug);
  const total = validArticles.length;
  const targetTokens = tokenize(`${current.title} ${current.slug}`);

  const scored = validArticles
    .map((art, idx) => {
      if (art.slug === current.slug) return null;
      const tokens = tokenize(`${art.title} ${art.slug}`);
      let overlap = 0;
      tokens.forEach(t => {
        if (targetTokens.has(t)) overlap++;
      });
      const cyclicDistance =
        currentIdx >= 0 && total > 0 ? (idx - currentIdx + total) % total : idx + 1;
      return { art, overlap, cyclicDistance };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => {
      if (b.overlap !== a.overlap) return b.overlap - a.overlap;
      return a.cyclicDistance - b.cyclicDistance;
    });

  const picked: HeyCatchArticleListItem[] = [];
  const seen = new Set<string>([current.slug]);
  const add = (art?: HeyCatchArticleListItem) => {
    if (!art || seen.has(art.slug) || picked.length >= count) return;
    seen.add(art.slug);
    picked.push(art);
  };

  // Pick top topic matches first, leaving 1 slot for immediate cyclic neighbor
  // so every published blog post is guaranteed inbound links from peer posts.
  for (const item of scored) {
    if (picked.length >= Math.max(1, count - 1)) break;
    add(item.art);
  }
  if (currentIdx >= 0 && total > 1) {
    add(validArticles[(currentIdx + 1) % total]);
  }
  for (const item of scored) {
    add(item.art);
  }

  return picked;
}
