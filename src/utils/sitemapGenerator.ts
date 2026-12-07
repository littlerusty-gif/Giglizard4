/**
 * XML Sitemap Generator for GigLizard.
 * Generates standards-compliant XML (sitemaps.org schema 0.9)
 * containing ONLY 100% indexable, self-canonical URLs:
 * - Core hubs & production tools (/, /venues, /bands, /tour, /tools/stage-plot, /rider, /tools/poster-designer)
 * - Editorial playbooks (/touring-guide, /articles + all 20 /articles/:slug, /blog + all /blog/:slug)
 * - Core info pages (/features, /customers, /faq, /about, /pricing, /compare, /privacy, /contact)
 * - Canonical single venue profile pages (/venues/[city-state]/[slug])
 *
 * Strictly excludes all noindex utility routes, query-param views, legacy /venues/venue/* URLs,
 * and duplicate alias paths so every sitemap entry returns HTTP 200 with a matching self-canonical.
 */

import { TOUR_ARTICLES } from "../data/tourArticles";
import { WEEKLY_BLOG_POSTS } from "../data/weeklyBlogPosts";
import { MUSIC_VENUES } from "../data/venues";
import {
  buildCanonicalVenuePath,
  getVenueStateHubs,
  getIndexableCityHubs
} from "./venueSeoRoutes";
import { fetchAllHeyCatchArticles } from "./heycatchBlog";
import { VS_COMPETITORS } from "../data/vsCompetitors";

export interface SitemapEntry {
  url: string;
  lastmod: string;
  changefreq: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority: string;
}

// In-memory cache for dynamic sitemap with 30-minute TTL
let cachedSitemapXml: string | null = null;
let lastSitemapGeneratedAt = 0;
const SITEMAP_CACHE_TTL_MS = 30 * 60 * 1000;

export function getCoreSitemapEntries(): SitemapEntry[] {
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  const entries: SitemapEntry[] = [];

  // 1. Root & Directory Core Hubs
  entries.push(
    {
      url: "https://www.giglizard.us/",
      lastmod: today,
      changefreq: "daily",
      priority: "1.0"
    },
    {
      url: "https://www.giglizard.us/venues",
      lastmod: today,
      changefreq: "daily",
      priority: "0.95"
    },
    {
      url: "https://www.giglizard.us/bands",
      lastmod: today,
      changefreq: "daily",
      priority: "0.95"
    },
    {
      url: "https://www.giglizard.us/college-radio",
      lastmod: today,
      changefreq: "weekly",
      priority: "0.90"
    }
  );

  // 2. Production & Touring Tools (Single Canonical Tool URLs Only)
  entries.push(
    {
      url: "https://www.giglizard.us/tour",
      lastmod: today,
      changefreq: "weekly",
      priority: "0.90"
    },
    {
      url: "https://www.giglizard.us/tools/stage-plot",
      lastmod: today,
      changefreq: "weekly",
      priority: "0.90"
    },
    {
      url: "https://www.giglizard.us/rider",
      lastmod: today,
      changefreq: "weekly",
      priority: "0.90"
    },
    {
      url: "https://www.giglizard.us/tools/poster-designer",
      lastmod: today,
      changefreq: "weekly",
      priority: "0.90"
    }
  );

  // 3. Touring Guide, All 20 Editorial Playbooks & Weekly Blog
  entries.push(
    {
      url: "https://www.giglizard.us/touring-guide",
      lastmod: today,
      changefreq: "weekly",
      priority: "0.85"
    },
    {
      url: "https://www.giglizard.us/articles",
      lastmod: today,
      changefreq: "weekly",
      priority: "0.90"
    }
  );

  TOUR_ARTICLES.forEach(article => {
    entries.push({
      url: `https://www.giglizard.us/articles/${article.slug}`,
      lastmod: article.updatedDate || today,
      changefreq: "monthly",
      priority: "0.85"
    });
  });

  entries.push({
    url: "https://www.giglizard.us/blog",
    lastmod: today,
    changefreq: "weekly",
    priority: "0.90"
  });

  WEEKLY_BLOG_POSTS.forEach(post => {
    entries.push({
      url: `https://www.giglizard.us/blog/${post.slug}`,
      lastmod: post.updated || post.published || today,
      changefreq: "weekly",
      priority: "0.85"
    });
  });

  // 4. Core Information, Pricing, Features, FAQ & Legal Pages
  entries.push(
    {
      url: "https://www.giglizard.us/features",
      lastmod: today,
      changefreq: "weekly",
      priority: "0.85"
    },
    {
      url: "https://www.giglizard.us/customers",
      lastmod: today,
      changefreq: "monthly",
      priority: "0.80"
    },
    {
      url: "https://www.giglizard.us/faq",
      lastmod: today,
      changefreq: "monthly",
      priority: "0.80"
    },
    {
      url: "https://www.giglizard.us/about",
      lastmod: today,
      changefreq: "monthly",
      priority: "0.80"
    },
    {
      url: "https://www.giglizard.us/pricing",
      lastmod: today,
      changefreq: "weekly",
      priority: "0.90"
    },
    {
      url: "https://www.giglizard.us/compare",
      lastmod: today,
      changefreq: "weekly",
      priority: "0.85"
    },
    ...VS_COMPETITORS.map((rival) => ({
      url: `https://www.giglizard.us${rival.canonicalPath}`,
      lastmod: rival.updatedDate || today,
      changefreq: "monthly" as const,
      priority: "0.85"
    })),
    {
      url: "https://www.giglizard.us/privacy",
      lastmod: today,
      changefreq: "monthly",
      priority: "0.70"
    },
    {
      url: "https://www.giglizard.us/contact",
      lastmod: today,
      changefreq: "monthly",
      priority: "0.75"
    }
  );

  // 5. Indexable State Venue Hubs (/venues/state/[state-slug]) & Major/Mid City Hubs (>=3 venues)
  const stateHubs = getVenueStateHubs(MUSIC_VENUES);
  for (const stateHub of stateHubs) {
    entries.push({
      url: `https://www.giglizard.us${stateHub.path}`,
      lastmod: today,
      changefreq: "weekly",
      priority: "0.85"
    });
  }

  const indexableCities = getIndexableCityHubs(MUSIC_VENUES, 3);
  for (const cityHub of indexableCities) {
    entries.push({
      url: `https://www.giglizard.us${cityHub.path}`,
      lastmod: today,
      changefreq: "weekly",
      priority: "0.80"
    });
  }

  // 6. Canonical Public Venue Profile Pages (/venues/[city-state]/[slug] ONLY)
  const seenVenuePaths = new Set<string>();
  for (const venue of MUSIC_VENUES) {
    if ((venue as any).isPrivate || (venue as any).venueType === "house_show") continue;
    const canonicalPath = buildCanonicalVenuePath(venue);
    // Only include clean /venues/[city-state]/[slug] URLs (never legacy /venues/venue/*)
    if (!canonicalPath.startsWith("/venues/") || canonicalPath.startsWith("/venues/venue/")) {
      continue;
    }
    if (seenVenuePaths.has(canonicalPath)) continue;
    seenVenuePaths.add(canonicalPath);
    entries.push({
      url: `https://www.giglizard.us${canonicalPath}`,
      lastmod: today,
      changefreq: "monthly",
      priority: "0.75"
    });
  }

  return entries;
}

export function getSitemapEntries(): SitemapEntry[] {
  return getCoreSitemapEntries();
}

/**
 * Normalizes a URL for canonical and sitemap standards:
 * - Upgrades any apex (giglizard.us), http, or relative path to strictly https://www.giglizard.us
 * - Removes non-root trailing slash to prevent unnecessary 301 redirects
 */
export function normalizeSitemapUrl(url: string): string {
  if (!url) return "https://www.giglizard.us/";
  let normalized = url.trim();

  // Replace relative paths or any domain with https://www.giglizard.us
  if (normalized.startsWith("/")) {
    normalized = `https://www.giglizard.us${normalized}`;
  } else {
    normalized = normalized.replace(/^https?:\/\/(www\.)?giglizard\.us/i, "https://www.giglizard.us");
    if (!normalized.startsWith("https://www.giglizard.us")) {
      normalized = normalized.replace(/^https?:\/\/[^/]+/i, "https://www.giglizard.us");
    }
  }

  // Remove trailing slash unless it's just the root domain https://www.giglizard.us/
  if (normalized.length > "https://www.giglizard.us/".length && normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }

  return normalized;
}

/**
 * Builds standard XML sitemap from entries array
 */
export function buildSitemapXmlFromEntries(entries: SitemapEntry[]): string {
  // Deduplicate and normalize entries by URL
  const seenUrls = new Set<string>();
  const uniqueEntries: SitemapEntry[] = [];

  for (const entry of entries) {
    const cleanUrl = normalizeSitemapUrl(entry.url);
    if (!seenUrls.has(cleanUrl)) {
      seenUrls.add(cleanUrl);
      uniqueEntries.push({
        ...entry,
        url: cleanUrl
      });
    }
  }

  const xmlNodes = uniqueEntries
    .map(
      (e) => `  <url>
    <loc>${e.url}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlNodes}
</urlset>`;
}

export function generateSitemapXml(): string {
  return buildSitemapXmlFromEntries(getCoreSitemapEntries());
}

/**
 * Consolidated XML Sitemap Generator serving 100% indexable canonical URLs
 * (core hubs, tools, all 20 articles, weekly blog, and canonical venue pages).
 */
export async function generateDynamicSupabaseSitemap(_supabaseClient?: any): Promise<string> {
  const now = Date.now();
  if (cachedSitemapXml && now - lastSitemapGeneratedAt < SITEMAP_CACHE_TTL_MS) {
    return cachedSitemapXml;
  }

  const entries = [...getCoreSitemapEntries()];
  const today = new Date().toISOString().split("T")[0];

  // Include active published HeyCatch blog posts (already filtered against excluded articles)
  try {
    const blogData = await fetchAllHeyCatchArticles();
    if (blogData && Array.isArray(blogData.articles)) {
      for (const art of blogData.articles) {
        if (!art?.slug) continue;
        const lastmod = (art.updated || art.published || art.published_at || today).split("T")[0];
        entries.push({
          url: `https://www.giglizard.us/blog/${art.slug}`,
          lastmod,
          changefreq: "weekly",
          priority: "0.85"
        });
      }
    }
  } catch (err) {
    console.warn("[Sitemap] Could not append HeyCatch blog articles:", err);
  }

  const generatedXml = buildSitemapXmlFromEntries(entries);
  cachedSitemapXml = generatedXml;
  lastSitemapGeneratedAt = now;

  return generatedXml;
}
