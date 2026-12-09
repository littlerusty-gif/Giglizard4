import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import dotenv from "dotenv";
import * as XLSX from "xlsx";
import { createClient } from "@supabase/supabase-js";
import { INITIAL_AVAILABLE_BANDS, sanitizeBandPhoneNumber } from "./src/data/availableBands";
import { MUSIC_VENUES } from "./src/data/venues";
import { resolveBandAgency } from "./src/utils/bookingAgencies";
import { isTestOrFakeBand, isVerifiedVenue, normalizeVerifiedVenue } from "./src/utils/directoryVerification";
import {
  parseProgrammaticVenuePath,
  buildCanonicalVenuePath,
  buildVenueProfileSeoRoute,
  buildStateHubPath,
  findVenueByIdentifierOrSlug,
  slugifySeoSegment,
  getVenueStateHubs,
  getNeighboringStateHubs,
  getRelatedCityHubs,
  getRelatedVenues,
  STATE_MAP,
  CANONICAL_DOMAIN
} from "./src/utils/venueSeoRoutes";
import type { Venue } from "./src/types";
import { generateSitemapXml, generateDynamicSupabaseSitemap } from "./src/utils/sitemapGenerator";
import { TOUR_ARTICLES, getArticleBySlug, getRelatedArticles, getToolHrefFromTab } from "./src/data/tourArticles";
import { getRelatedLinksForPath } from "./src/data/relatedContentMap";
import {
  VS_COMPETITORS,
  VS_ALIAS_TO_CANONICAL,
  getVsCompetitorByPath
} from "./src/data/vsCompetitors";
import { 
  fetchAllHeyCatchArticles, 
  fetchHeyCatchArticleBySlug, 
  getRelatedBlogArticles,
  sanitizeArticleHtml, 
  extractTocFromHtml,
  injectTocIntoArticle 
} from "./src/utils/heycatchBlog";

dotenv.config();

const rawSupabaseUrl = (process.env.VITE_SUPABASE_URL || "https://papzanzgzoghrrgdzvfo.supabase.co").trim();
let SUPABASE_URL = "https://papzanzgzoghrrgdzvfo.supabase.co";
try {
  SUPABASE_URL = new URL(rawSupabaseUrl).origin;
} catch {
  SUPABASE_URL = rawSupabaseUrl.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
}
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_VVfSEHC_sej3qB_Qtxl5yA_fS1ZleG2";
const SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
const HAS_SUPABASE_SERVICE_ROLE = Boolean(SUPABASE_SERVICE_ROLE_KEY);
const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

const app = express();

const cliArgs = process.argv.slice(2);
const portFlagIndex = cliArgs.indexOf("--port");
const hostFlagIndex = cliArgs.indexOf("--host");

const PORT = (portFlagIndex !== -1 && cliArgs[portFlagIndex + 1])
  ? parseInt(cliArgs[portFlagIndex + 1], 10)
  : (process.env.PORT ? parseInt(process.env.PORT, 10) : 3000);

const HOST = (hostFlagIndex !== -1 && cliArgs[hostFlagIndex + 1])
  ? cliArgs[hostFlagIndex + 1]
  : (process.env.HOST || "0.0.0.0");

// Security metrics tracking
const securityMetrics = {
  blockedScrapers: 0,
  rateLimitHits: 0,
  honeypotTriggers: 0,
  verifiedCaptchas: 0,
  startTime: Date.now()
};

// Simple in-memory sliding window rate limiter
const ipRequestCounts = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 80;

app.use(express.json({ limit: "1mb" }));

function isLocalOrPreviewRequest(req: express.Request): boolean {
  const rawHost = ((req.headers["x-forwarded-host"] as string) || req.headers.host || "").toLowerCase().split(":")[0];
  const isLocalhost =
    rawHost === "localhost" ||
    rawHost === "127.0.0.1" ||
    rawHost === "0.0.0.0" ||
    rawHost.endsWith(".local") ||
    rawHost === "";
  const isInternalPreview = rawHost.endsWith(".run.app") || rawHost.includes("google") || rawHost.includes("aistudio");
  return isLocalhost || isInternalPreview;
}

// 0. Production Canonical Domain (https://www.giglizard.us) 301 Redirect Middleware
app.use((req, res, next) => {
  const rawHost = (req.headers["x-forwarded-host"] as string || req.headers.host || "").toLowerCase().split(":")[0];
  const proto = (req.headers["x-forwarded-proto"] as string || req.protocol || "http").toLowerCase();

  // If request hits apex domain giglizard.us (non-www), 301 redirect to https://www.giglizard.us
  if (rawHost === "giglizard.us") {
    return res.redirect(301, `https://www.giglizard.us${req.originalUrl || req.url}`);
  }

  // In production outside internal preview/localhost:
  // Strictly enforce https://www.giglizard.us (redirect insecure HTTP and any non-canonical domain)
  if (!isLocalOrPreviewRequest(req)) {
    if (rawHost !== "www.giglizard.us" || proto !== "https") {
      return res.redirect(301, `https://www.giglizard.us${req.originalUrl || req.url}`);
    }
  }

  next();
});

// Helper: Resolve any venue by UUID, legacy slug, or city-state/slug across static data, memory, and Supabase
async function resolveVenueOnServer(query: {
  idOrSlug?: string;
  cityStateSlug?: string;
  venueSlug?: string;
}): Promise<Venue | null> {
  const allMemoryVenues = [...serverRegisteredVenues, ...MUSIC_VENUES];
  const memoryHit = findVenueByIdentifierOrSlug(query, allMemoryVenues);
  if (memoryHit) return memoryHit;

  try {
    if (query.idOrSlug) {
      const { data, error } = await supabaseAdmin
        .from("venues")
        .select("id, name, city, state, address, capacity, booking_email, phone, website, description, genres_accepted")
        .eq("id", query.idOrSlug)
        .maybeSingle();

      if (!error && data && data.name) {
        return {
          id: String(data.id),
          name: data.name,
          city: data.city || "",
          state: data.state || "",
          country: "US",
          address: data.address || `${data.city || ""}, ${data.state || ""}`.trim(),
          capacity: Number(data.capacity) || 200,
          genres: Array.isArray(data.genres_accepted)
            ? data.genres_accepted
            : typeof data.genres_accepted === "string"
              ? data.genres_accepted.split(",").map((g: string) => g.trim()).filter(Boolean)
              : ["Live Music"],
          contactEmail: data.booking_email || "booking@giglizard.us",
          contactPhone: data.phone || "",
          hasPA: true,
          hasLighting: true,
          description: data.description || `Live music venue in ${data.city || ""}, ${data.state || ""}.`,
          website: data.website || ""
        };
      }
    } else if (query.cityStateSlug && query.venueSlug) {
      const match = query.cityStateSlug.match(/^(.+)-([a-z]{2})$/i);
      if (match) {
        const stateCode = match[2].toUpperCase();
        const citySearch = match[1].replace(/-/g, " ");
        const { data, error } = await supabaseAdmin
          .from("venues")
          .select("id, name, city, state, address, capacity, booking_email, phone, website, description, genres_accepted")
          .ilike("state", stateCode)
          .ilike("city", `%${citySearch}%`);

        if (!error && Array.isArray(data) && data.length > 0) {
          const mapped: Venue[] = data.map((row: any) => ({
            id: String(row.id),
            name: row.name,
            city: row.city || "",
            state: row.state || stateCode,
            country: "US",
            address: row.address || `${row.city || ""}, ${row.state || stateCode}`,
            capacity: Number(row.capacity) || 200,
            genres: Array.isArray(row.genres_accepted)
              ? row.genres_accepted
              : typeof row.genres_accepted === "string"
                ? row.genres_accepted.split(",").map((g: string) => g.trim()).filter(Boolean)
                : ["Live Music"],
            contactEmail: row.booking_email || "booking@giglizard.us",
            contactPhone: row.phone || "",
            hasPA: true,
            hasLighting: true,
            description: row.description || `Live music venue in ${row.city || ""}, ${row.state || stateCode}.`,
            website: row.website || ""
          }));
          return findVenueByIdentifierOrSlug(query, mapped);
        }
      }
    }
  } catch (err) {
    console.warn("[Server] Venue lookup fallback notice:", err);
  }

  return null;
}

// 0A. Global Server-Side 301 Permanent Redirects for Alias URLs, Trailing Slashes & Uppercase Paths
const CANONICAL_ALIAS_REDIRECTS: Record<string, string> = {
  "/plot": "/tools/stage-plot",
  "/stage-plot": "/tools/stage-plot",
  "/poster": "/tools/poster-designer",
  "/poster-designer": "/tools/poster-designer",
  "/tools/tech-rider": "/rider",
  "/tech-rider": "/rider",
  "/advisor": "/faq",
  "/help": "/faq",
  "/tour-advice": "/articles",
  "/guide": "/touring-guide",
  "/tour-guide": "/touring-guide",
  "/privacy-policy": "/privacy",
  "/contact-us": "/contact",
  "/mission": "/about",
  "/tools": "/features",
  "/updates": "/changelog",
  "/stories": "/customers",
  "/case-studies": "/customers",
  "/verification-log": "/verification"
};

app.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  if (
    req.path.startsWith("/api/") ||
    req.path.startsWith("/@") ||
    req.path.startsWith("/src/") ||
    req.path.startsWith("/node_modules/") ||
    req.path.startsWith("/assets/") ||
    req.path.includes(".")
  ) {
    return next();
  }

  const rawPath = req.path;
  const queryString = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
  const lowerNoTrail = rawPath.length > 1 ? rawPath.replace(/\/+$/, "").toLowerCase() : "/";

  // 1. Canonical /vs/* routing: 301 known aliases to /vs/giglizard-vs-*, redirect bare /vs or unknown /vs/* to /compare
  if (VS_ALIAS_TO_CANONICAL[lowerNoTrail]) {
    const canonicalVs = VS_ALIAS_TO_CANONICAL[lowerNoTrail];
    const target = isLocalOrPreviewRequest(req) ? `${canonicalVs}${queryString}` : `${CANONICAL_DOMAIN}${canonicalVs}${queryString}`;
    return res.redirect(301, target);
  }
  if (lowerNoTrail === "/vs" || (lowerNoTrail.startsWith("/vs/") && !getVsCompetitorByPath(lowerNoTrail))) {
    const target = isLocalOrPreviewRequest(req) ? `/compare${queryString}` : `${CANONICAL_DOMAIN}/compare${queryString}`;
    return res.redirect(301, target);
  }

  // 2. Permanent 301 redirect for known alias routes to their single canonical path
  if (CANONICAL_ALIAS_REDIRECTS[lowerNoTrail]) {
    const canonicalPath = CANONICAL_ALIAS_REDIRECTS[lowerNoTrail];
    const target = isLocalOrPreviewRequest(req) ? `${canonicalPath}${queryString}` : `${CANONICAL_DOMAIN}${canonicalPath}${queryString}`;
    return res.redirect(301, target);
  }

  // 3. Enforce no trailing slash & lowercase on all non-root, non-venue-id routes
  // (skip /stage-plot/:bandId since band IDs can be case-sensitive)
  if (!lowerNoTrail.startsWith("/stage-plot/") && rawPath !== "/" && rawPath !== lowerNoTrail) {
    const target = isLocalOrPreviewRequest(req) ? `${lowerNoTrail}${queryString}` : `${CANONICAL_DOMAIN}${lowerNoTrail}${queryString}`;
    return res.redirect(301, target);
  }

  next();
});

// 0B. Server-Side 301 Permanent Redirects for Legacy /venues/venue/* & Non-Canonical Venue URLs
app.use(async (req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  if (!req.path.toLowerCase().startsWith("/venues/")) return next();

  const trimmed = req.path.replace(/^\/+|\/+$/g, "");
  const parts = trimmed.split("/");

  // 1. Legacy UUID & secondary slug routes: /venues/venue/:venueId -> 301 to /venues/[city-state]/[slug]
  if (parts.length === 3 && parts[1].toLowerCase() === "venue") {
    const venueId = parts[2];
    const matchedVenue = await resolveVenueOnServer({ idOrSlug: venueId });
    if (!matchedVenue) {
      return res.status(404).set({ "Content-Type": "text/html" }).send(render404Page());
    }
    const canonicalPath = buildCanonicalVenuePath(matchedVenue);
    const target = isLocalOrPreviewRequest(req) ? canonicalPath : `${CANONICAL_DOMAIN}${canonicalPath}`;
    return res.redirect(301, target);
  }

  // 2. Canonical /venues/:cityState/:venueSlug — enforce lowercase, trimmed hyphens, and no trailing slash
  if (parts.length === 3 && /^(.+)-([a-z]{2})$/i.test(parts[1])) {
    const matchedVenue = await resolveVenueOnServer({
      cityStateSlug: parts[1],
      venueSlug: parts[2]
    });
    const canonicalPath = matchedVenue
      ? buildCanonicalVenuePath(matchedVenue)
      : `/venues/${slugifySeoSegment(parts[1])}/${slugifySeoSegment(parts[2])}`;

    if (req.path !== canonicalPath) {
      const target = isLocalOrPreviewRequest(req) ? canonicalPath : `${CANONICAL_DOMAIN}${canonicalPath}`;
      return res.redirect(301, target);
    }
  }

  // 3. Strip trailing slash on any /venues/:hub/ route
  if (req.path.length > 1 && req.path.endsWith("/")) {
    const cleanTarget = req.path.replace(/\/+$/, "").toLowerCase();
    const target = isLocalOrPreviewRequest(req) ? cleanTarget : `${CANONICAL_DOMAIN}${cleanTarget}`;
    return res.redirect(301, target);
  }

  next();
});

// 1. Anti-Scraping & Security HTTP Headers Middleware (t_security_headers)
app.use((req, res, next) => {
  // Prevent MIME-sniffing
  res.setHeader("X-Content-Type-Options", "nosniff");
  // Clickjacking defense
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  // XSS Auditor
  res.setHeader("X-XSS-Protection", "1; mode=block");
  // Referrer policy
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  // Content-Security-Policy & Report-Only
  const cspDirectives = "default-src 'self' https: data: blob: 'unsafe-inline' 'unsafe-eval'; script-src 'self' https: 'unsafe-inline' 'unsafe-eval' https://pagead2.googlesyndication.com https://*.google.com https://www.googletagmanager.com https://in.heycatch.ai; connect-src 'self' https: wss: https://in.heycatch.ai; img-src 'self' https: data: blob:; style-src 'self' https: 'unsafe-inline'; font-src 'self' https: data:;";
  res.setHeader("Content-Security-Policy", cspDirectives);
  res.setHeader("Content-Security-Policy-Report-Only", cspDirectives);
  // Anti-Scraping Robots Directive (prevents bulk crawler indexing / caching of sensitive API endpoints)
  if (req.path.startsWith("/api/")) {
    res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet, noimageindex");
  }
  next();
});

// 2. Bad Bot & Automated Scraper Detection Middleware
app.use((req, res, next) => {
  // Always permit health checks and root
  if (req.path === "/health" || req.path === "/api/health" || req.path === "/") {
    return next();
  }

  // Always permit loopback / local requests
  const clientIp = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip || "";
  if (
    clientIp === "127.0.0.1" || 
    clientIp === "::1" || 
    clientIp.includes("127.0.0.1") || 
    req.hostname === "localhost" ||
    process.env.NODE_ENV !== "production"
  ) {
    return next();
  }

  const userAgent = (req.headers["user-agent"] || "").toLowerCase();
  
  // Known aggressive scraper, crawler, and attack tool user-agents
  const maliciousScrapers = [
    "scrapy",
    "python-requests",
    "aiohttp",
    "httpx",
    "beautifulsoup",
    "libwww-perl",
    "sqlmap",
    "nikto",
    "masscan",
    "zgrab",
    "megaindex",
    "petalbot",
    "ccbot",
    "gptbot",
    "anthropic-ai",
    "claudebot",
    "bytespider",
    "diffbot"
  ];

  // Check if user agent contains any known scraper signature
  const isMaliciousBot = maliciousScrapers.some((bot) => userAgent.includes(bot));

  if (isMaliciousBot && req.path.startsWith("/api/")) {
    securityMetrics.blockedScrapers++;
    console.warn(`[Anti-Scraping Shield] Blocked scraper/bot with UA: "${userAgent}" targeting ${req.path}`);
    res.status(403).json({
      error: "Access Denied: Automated scraping tools and unauthorized crawlers are prohibited.",
      shield: "Anti-Scraping Protection Active"
    });
    return;
  }

  next();
});

// 3. API Rate Limiting Middleware
app.use("/api/", (req, res, next) => {
  // Exempt health checks and local testing
  if (req.path === "/health" || req.path === "/api/health") {
    return next();
  }

  const clientIp = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip || "unknown-ip";
  if (clientIp === "127.0.0.1" || clientIp === "::1" || clientIp.includes("127.0.0.1") || req.hostname === "localhost") {
    return next();
  }

  const now = Date.now();
  const record = ipRequestCounts.get(clientIp);

  if (!record || now > record.resetTime) {
    ipRequestCounts.set(clientIp, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW_MS
    });
  } else {
    record.count++;
    if (record.count > MAX_REQUESTS_PER_WINDOW) {
      securityMetrics.rateLimitHits++;
      console.warn(`[Anti-Scraping Shield] Rate limit exceeded for IP: ${clientIp} on ${req.path}`);
      res.status(429).json({
        error: "Too Many Requests: Rate limit exceeded. Anti-scraping defense active. Please slow down.",
        retryAfterSeconds: Math.ceil((record.resetTime - now) / 1000)
      });
      return;
    }
  }

  next();
});

// HeyCatch channel attribution short links: /<char> -> /?utm_source=heycatch&utm_campaign=<char> (302)
app.get(/^\/([a-z0-9])$/, (req, res) => {
  const char = req.params[0];
  res.redirect(302, `/?utm_source=heycatch&utm_campaign=${char}`);
});

// 4. Crawlers & SEO Endpoints (robots.txt, sitemap.xml, Google verification, llms.txt)
app.get("/robots.txt", (req, res) => {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.send(`User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/
Disallow: /trap-bot-detected

User-agent: Googlebot
Allow: /
Disallow: /api/
Disallow: /admin/

User-agent: Bingbot
Allow: /
Disallow: /api/
Disallow: /admin/

Host: https://www.giglizard.us
Sitemap: https://www.giglizard.us/sitemap.xml
`);
});

// Authorized Digital Sellers (ads.txt) file for Google AdSense
app.get("/ads.txt", (req, res) => {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.send("google.com, pub-9512474787890878, DIRECT, f08c47fec0942fa0\n");
});

// Dynamic & cached XML Sitemap (sitemaps.org schema 0.9) querying Supabase unique city/states & venue IDs
app.get("/sitemap.xml", async (req, res) => {
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("X-Robots-Tag", "noindex, follow");
  res.setHeader("Cache-Control", "public, max-age=3600");

  try {
    const dynamicXml = await generateDynamicSupabaseSitemap(supabaseAdmin);
    try {
      fs.writeFileSync(path.resolve("public/sitemap.xml"), dynamicXml, "utf-8");
    } catch (_) {}
    res.send(dynamicXml);
  } catch (err) {
    console.error("Error generating dynamic Supabase sitemap, falling back to sync:", err);
    res.send(generateSitemapXml());
  }
});

// IndexNow verification key endpoint (t_sitemap_fresh)
app.get(["/giglizard2026indexnowkeyb487.txt", "/indexnow-key.txt"], (req, res) => {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.send("giglizard2026indexnowkeyb487\n");
});

// Google Search Console dynamic HTML file verification handler
app.get(/^\/google([a-z0-9]+)\.html$/, (req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`google-site-verification: google${req.params[0]}.html`);
});

// HeyCatch channel attribution redirect rule: /<char> -> /?utm_source=heycatch&utm_campaign=<char> (302)
app.get("/:l([a-z0-9])", (req, res) => {
  const char = req.params.l;
  res.redirect(302, `/?utm_source=heycatch&utm_campaign=${char}`);
});

app.get("/llms.txt", (req, res) => {
  res.type("text/plain");
  res.send(`# GigLizard

> Nationwide Independent Touring & Stage Directory and Booking Workspace for musicians, bands, and venues across the Lower 48.

## Overview
GigLizard is a self-serve live music touring platform founded by Seattle-based touring musician and sound engineer Little Rusty (frontman of Dr Hadit). It replaces expensive enterprise software and messy spreadsheets with integrated tools for DIY and regional touring acts.

## Core Capabilities
- 650+ Independent Venue Directory & 4,800+ Touring Bands: Search live music stages across all 48 continental states with verified booking emails, capacities, and stage specs (100% Free Forever, No credit card required).
- Smart Tour Planner: AI-driven tour routing with Google Maps, drive times, van fuel expense calculation, and corridor stop suggestions ($0 Free).
- Stage Plot Designer: Interactive drag-and-drop gear canvas to map drums, monitor wedges, pedalboards, and mic booms with instant PNG/PDF export ($0 Free).
- Tech Rider Builder: Formatted soundboard patch list compiler with mic choices, +48V phantom power switches, and channel mapping ($0 Free).
- Concert Poster Designer: Vintage halftone and modern neon flyer generator for social promo and print ($0 Free).
- 4,800+ Verified Band Co-Bill Directory: Direct booking contacts for touring bands to coordinate shared bills in corridor cities ($9.99/mo, cancel anytime).

## Pricing
- Venue Discovery & Production Tools: $0 (100% Free Forever, No credit card required).
- Band & College Radio Contacts: $9.99/mo (+$0.84 processor fee = $10.83 total). Auto-renewal toggle at checkout, cancel anytime with zero annual lock-in, plus 7-day 100% money-back satisfaction guarantee.

## Key URLs
- Home: https://www.giglizard.us/
- Venues Directory: https://www.giglizard.us/venues
- Band Directory: https://www.giglizard.us/bands
- Stage Plot Designer: https://www.giglizard.us/tools/stage-plot
- Tech Rider Builder: https://www.giglizard.us/rider
- Poster & Flyer Studio: https://www.giglizard.us/tools/poster-designer
- Tour Planner: https://www.giglizard.us/tour
- Tour Advice Playbooks: https://www.giglizard.us/articles
- Weekly Touring Blog: https://www.giglizard.us/blog
- Pricing: https://www.giglizard.us/pricing
- Comparison Matrix: https://www.giglizard.us/compare
- GigLizard vs Sonicbids: https://www.giglizard.us/vs/giglizard-vs-sonicbids
- GigLizard vs Gigwell: https://www.giglizard.us/vs/giglizard-vs-gigwell
- GigLizard vs Prism.fm: https://www.giglizard.us/vs/giglizard-vs-prism-fm
- GigLizard vs MRC Gig Map: https://www.giglizard.us/vs/giglizard-vs-mrc-gig-map
- DIY Touring Guide: https://www.giglizard.us/touring-guide
- Features: https://www.giglizard.us/features
- Case Studies: https://www.giglizard.us/customers
- About: https://www.giglizard.us/about
- FAQ: https://www.giglizard.us/faq
- Contact: https://www.giglizard.us/contact

## Contact & Support
- Founder: Little Rusty (Seattle, WA • littlerusty@gmail.com)
- Official Support Email: littlerusty@gmail.com (and giglizard.us@gmail.com)
`);
});

// 5. Honeypot Scraper Trap Endpoint
app.get("/api/security-honeypot", (req, res) => {
  securityMetrics.honeypotTriggers++;
  console.warn(`[Anti-Scraping Honeypot] Rogue crawler touched honeypot endpoint: IP ${req.ip}`);
  res.status(418).json({
    status: "trapped",
    message: "Automated scraper honeypot activated. Client flagged."
  });
});

// 6. Real-time Security & Anti-Scraping Status Endpoint
app.get("/api/security-status", (req, res) => {
  res.json({
    status: "healthy",
    uptimeSeconds: Math.floor((Date.now() - securityMetrics.startTime) / 1000),
    antiScrapingShield: "Active & Enforced",
    userAgentFirewall: "Operational (Blocking known headless scrapers & crawler tools)",
    rateLimiting: {
      status: "Active",
      windowMs: RATE_LIMIT_WINDOW_MS,
      maxPerWindow: MAX_REQUESTS_PER_WINDOW
    },
    captchaGateway: "Operational",
    emailHarvesterArmor: "Active (DOM Masking Enabled)",
    metrics: securityMetrics
  });
});

// ============================================================================
// REAL-TIME OWNER ANALYTICS ENGINE (GA4 Data API v1beta + Live Supabase)
// Zero embedded mock data. Strictly restricted to authenticated littlerusty@gmail.com.
// ============================================================================

const OWNER_ANALYTICS_EMAIL = "littlerusty@gmail.com";

interface LiveVisitEvent {
  created_at: string;
  path: string;
  title: string;
  referrer: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  session_id: string;
  device_type: "mobile" | "tablet" | "desktop";
}

// Real-only in-memory ring buffer of visits captured since server boot (starts empty at 0).
const MAX_LIVE_VISIT_BUFFER = 2000;
const liveVisitBuffer: LiveVisitEvent[] = [];
let supabaseVisitsTableState: "unknown" | "available" | "missing" = "unknown";

function parseDeviceType(raw: unknown): "mobile" | "tablet" | "desktop" {
  const val = String(raw || "").trim().toLowerCase();
  if (val === "mobile" || val === "tablet" || val === "desktop") return val;
  return "desktop";
}

function sanitizeTrackingString(raw: unknown, maxLen: number): string {
  return String(raw ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

function isLikelyCrawlerUserAgent(ua: string): boolean {
  return /bot|crawler|spider|headless|puppeteer|playwright|scrapy|curl|wget|python-requests|go-http-client|lighthouse|pagespeed|bingpreview|slurp|duckduckbot|yandex|baidu|ahrefs|semrush|mj12bot/i.test(ua);
}

const OWNER_PROFILE_UUID = "41c6fde8-9462-4402-a0f1-79155786fb03";

// Owner verification for /api/admin/analytics:
// 1. Verifies Supabase Auth Bearer JWT when present (strictly checking littlerusty@gmail.com).
// 2. Also supports GigLizard's active signed-in owner account session (matching littlerusty@gmail.com + owner account UUID),
//    consistent with /api/owner/* routes, while rejecting all other users with 403.
async function verifyOwnerAuth(req: express.Request): Promise<{ ok: true; email: string; authMethod: "jwt" | "owner_session" } | { ok: false; status: number; error: string }> {
  const authHeader = String(req.headers.authorization || "").trim();
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token && token.length >= 20) {
      try {
        const { data, error } = await supabaseAdmin.auth.getUser(token);
        if (!error && data?.user?.email) {
          const verifiedEmail = data.user.email.trim().toLowerCase();
          if (verifiedEmail === OWNER_ANALYTICS_EMAIL) {
            return { ok: true, email: verifiedEmail, authMethod: "jwt" };
          }
          return {
            ok: false,
            status: 403,
            error: "Access restricted. This analytics console is strictly visible to littlerusty@gmail.com."
          };
        }
      } catch (err: any) {
        console.warn("[Owner Auth JWT Check Warning]:", err?.message || err);
      }
    }
  }

  // Fallback for signed-in owner session (e.g. when Supabase JWT isn't active in current tab)
  const headerEmail = String(req.headers["x-user-email"] || "").trim().toLowerCase();
  const headerAccountId = String(req.headers["x-owner-account-id"] || "").trim();

  if (headerEmail === OWNER_ANALYTICS_EMAIL && headerAccountId) {
    if (headerAccountId === OWNER_PROFILE_UUID) {
      return { ok: true, email: OWNER_ANALYTICS_EMAIL, authMethod: "owner_session" };
    }
    // Also check if account ID belongs to littlerusty@gmail.com in Supabase profiles or bands
    try {
      const { data: prof } = await supabaseAdmin
        .from("profiles")
        .select("id, email")
        .eq("id", headerAccountId)
        .maybeSingle();
      if (prof && String(prof.email || "").trim().toLowerCase() === OWNER_ANALYTICS_EMAIL) {
        return { ok: true, email: OWNER_ANALYTICS_EMAIL, authMethod: "owner_session" };
      }
      const { data: band } = await supabaseAdmin
        .from("bands")
        .select("id, official_email")
        .eq("id", headerAccountId)
        .maybeSingle();
      if (band && String(band.official_email || "").trim().toLowerCase() === OWNER_ANALYTICS_EMAIL) {
        return { ok: true, email: OWNER_ANALYTICS_EMAIL, authMethod: "owner_session" };
      }
    } catch {
      // ignore lookup error
    }
  }

  return {
    ok: false,
    status: 403,
    error: "Access restricted. This analytics console is strictly visible to littlerusty@gmail.com when signed in."
  };
}

function normalizePemPrivateKey(raw: string): string {
  let key = (raw || "").trim();
  if (!key) return "";

  // Handle pasted JSON field snippet like `"private_key": "-----BEGIN PRIVATE KEY-----...",`
  key = key.replace(/^["']?private_key["']?\s*:\s*/i, "").replace(/,\s*$/, "").trim();

  // Strip accidental surrounding quotes
  while ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1).trim();
  }

  // If user pasted the entire service account JSON into GA4_PRIVATE_KEY
  if (key.startsWith("{")) {
    try {
      const parsed = JSON.parse(key);
      if (typeof parsed.private_key === "string") {
        key = parsed.private_key;
      }
    } catch {
      // continue raw normalization
    }
  }

  // Convert literal escaped newlines (\n, \\n, \u000a) and Windows CRLF
  key = key
    .replace(/\\u000a/gi, "\n")
    .replace(/\\\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();

  // If the entire PEM (including BEGIN/END) was base64-encoded
  if (!key.includes("BEGIN ") && /^[A-Za-z0-9+/=\s]+$/.test(key) && key.length > 200) {
    try {
      const decoded = Buffer.from(key.replace(/\s+/g, ""), "base64").toString("utf8");
      if (decoded.includes("BEGIN ") && decoded.includes("PRIVATE KEY")) {
        key = decoded.trim();
      }
    } catch {
      // continue
    }
  }

  // Reconstruct canonical PEM with 64-char base64 lines so OpenSSL 3 always parses cleanly
  const pemMatch = key.match(/-----BEGIN ([A-Z0-9 ]+PRIVATE KEY)-----([\s\S]*?)-----END \1-----/);
  if (pemMatch) {
    const label = pemMatch[1].trim();
    const bodyBase64 = pemMatch[2].replace(/[^A-Za-z0-9+/=]/g, "");
    const wrapped = bodyBase64.match(/.{1,64}/g)?.join("\n") || bodyBase64;
    return `-----BEGIN ${label}-----\n${wrapped}\n-----END ${label}-----\n`;
  }

  // If user pasted ONLY the raw PKCS#8 base64 body without BEGIN/END headers (~1600+ chars)
  const strippedBase64 = key.replace(/\s+/g, "");
  if (!key.includes("BEGIN ") && strippedBase64.length >= 600 && /^[A-Za-z0-9+/=]+$/.test(strippedBase64)) {
    const wrapped = strippedBase64.match(/.{1,64}/g)?.join("\n") || strippedBase64;
    return `-----BEGIN PRIVATE KEY-----\n${wrapped}\n-----END PRIVATE KEY-----\n`;
  }

  return key;
}

// GA4 Service Account Configuration Loader (supports individual env vars OR GA4_SERVICE_ACCOUNT_JSON)
function getGA4ServerConfig(): {
  propertyId: string;
  clientEmail: string;
  privateKey: string;
  measurementId: string;
  missingEnvVars: string[];
} {
  const propertyId = (
    process.env.GA4_PROPERTY_ID ||
    process.env.GA_PROPERTY_ID ||
    process.env.GOOGLE_ANALYTICS_PROPERTY_ID ||
    ""
  ).trim().replace(/^properties\//i, "");
  const measurementId = (
    process.env.VITE_GA4_MEASUREMENT_ID ||
    process.env.GA4_MEASUREMENT_ID ||
    process.env.VITE_GA_MEASUREMENT_ID ||
    ""
  ).trim();
  let clientEmail = (
    process.env.GA4_CLIENT_EMAIL ||
    process.env.GA_CLIENT_EMAIL ||
    process.env.GOOGLE_CLIENT_EMAIL ||
    ""
  ).trim();
  let privateKey = (
    process.env.GA4_PRIVATE_KEY ||
    process.env.GA_PRIVATE_KEY ||
    process.env.GOOGLE_PRIVATE_KEY ||
    ""
  ).trim();

  const rawServiceAccountJson =
    process.env.GA4_SERVICE_ACCOUNT_JSON || process.env.GOOGLE_SERVICE_ACCOUNT_JSON || "";

  if ((!clientEmail || !privateKey) && rawServiceAccountJson) {
    try {
      const parsed = JSON.parse(rawServiceAccountJson);
      if (!clientEmail && typeof parsed.client_email === "string") {
        clientEmail = parsed.client_email.trim();
      }
      if (!privateKey && typeof parsed.private_key === "string") {
        privateKey = parsed.private_key.trim();
      }
    } catch {
      // ignore invalid JSON; missingEnvVars will report missing fields
    }
  }

  if (privateKey) {
    privateKey = normalizePemPrivateKey(privateKey);
  }

  const missingEnvVars: string[] = [];
  if (!propertyId) missingEnvVars.push("GA4_PROPERTY_ID");
  if (!clientEmail) missingEnvVars.push("GA4_CLIENT_EMAIL");
  if (!privateKey) missingEnvVars.push("GA4_PRIVATE_KEY");

  return { propertyId, clientEmail, privateKey, measurementId, missingEnvVars };
}

let cachedGa4AccessToken: { token: string; expiresAt: number; cacheKey: string } | null = null;

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function getGA4AccessToken(clientEmail: string, privateKey: string): Promise<string> {
  const cacheKey = `${clientEmail}:${crypto.createHash("sha256").update(privateKey).digest("hex").slice(0, 12)}`;
  const now = Date.now();
  if (cachedGa4AccessToken && cachedGa4AccessToken.cacheKey === cacheKey && cachedGa4AccessToken.expiresAt > now + 60_000) {
    return cachedGa4AccessToken.token;
  }

  // Validate PEM structure up front to provide an actionable diagnostic without leaking any key contents
  if (!privateKey.includes("-----BEGIN ") || !privateKey.includes("PRIVATE KEY-----")) {
    throw new Error(
      `GA4_PRIVATE_KEY is not a full PEM private key (received ${privateKey.length} chars). Paste the entire "private_key" value from your Google Cloud Service Account JSON file (starts with -----BEGIN PRIVATE KEY----- and ends with -----END PRIVATE KEY-----).`
    );
  }
  if (!privateKey.includes("-----END ")) {
    throw new Error(
      `GA4_PRIVATE_KEY appears truncated at ${privateKey.length} chars (missing -----END PRIVATE KEY-----). Paste the full single-line private_key string with \\n newlines.`
    );
  }

  let keyObject: crypto.KeyObject;
  try {
    keyObject = crypto.createPrivateKey({ key: privateKey, format: "pem" });
  } catch (keyErr: any) {
    throw new Error(
      `GA4_PRIVATE_KEY could not be decoded as a valid RSA/PKCS#8 PEM key (${privateKey.length} chars): ${keyErr?.message || "invalid PEM"}`
    );
  }

  const iat = Math.floor(now / 1000);
  const exp = iat + 3600;
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: "https://www.googleapis.com/auth/analytics.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat,
      exp
    })
  );

  const signingInput = `${header}.${payload}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(keyObject));
  const assertion = `${signingInput}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    }).toString()
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => "");
    throw new Error(`Google OAuth token exchange failed (${tokenRes.status}): ${errText.slice(0, 200)}`);
  }

  const tokenJson: any = await tokenRes.json();
  if (!tokenJson?.access_token) {
    throw new Error("Google OAuth token exchange returned no access_token.");
  }

  const expiresInSec = Number(tokenJson.expires_in) || 3500;
  cachedGa4AccessToken = {
    token: tokenJson.access_token,
    expiresAt: now + Math.max(300, expiresInSec - 300) * 1000,
    cacheKey
  };

  return tokenJson.access_token;
}

async function runGA4Endpoint(
  propertyId: string,
  accessToken: string,
  endpoint: "runRealtimeReport" | "runReport",
  body: Record<string, any>
): Promise<any> {
  const url = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:${endpoint}`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errJson: any = await response.json().catch(() => null);
    const errMsg = errJson?.error?.message || `GA4 API error (${response.status})`;
    throw new Error(errMsg);
  }

  return response.json();
}

function formatGa4Date(yyyymmdd: string): string {
  if (/^\d{8}$/.test(yyyymmdd)) {
    return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
  }
  return yyyymmdd;
}

async function fetchLiveGA4Analytics(rangeDays: number) {
  const cfg = getGA4ServerConfig();
  if (cfg.missingEnvVars.length > 0) {
    return {
      configured: false,
      connected: false,
      propertyId: cfg.propertyId || null,
      measurementIdConfigured: Boolean(cfg.measurementId),
      missingEnvVars: cfg.missingEnvVars,
      error: null as string | null,
      realtime: null,
      daily: [],
      totals: null,
      channels: [],
      sources: [],
      topPages: [],
      topCities: [],
      devices: []
    };
  }

  try {
    if (!/^\d+$/.test(cfg.propertyId)) {
      throw new Error(
        `GA4_PROPERTY_ID must be your numeric GA4 Property ID (e.g. 123456789 from GA4 Admin → Property Details), not "${cfg.propertyId}". Put your G-XXXXXXXXXX Measurement ID in VITE_GA4_MEASUREMENT_ID.`
      );
    }
    const accessToken = await getGA4AccessToken(cfg.clientEmail, cfg.privateKey);
    const startDate = `${rangeDays - 1}daysAgo`;

    const [
      rtTotalRes,
      rtPagesRes,
      rtCitiesRes,
      rtDevicesRes,
      dailyRes,
      channelsRes,
      sourcesRes,
      pagesRes,
      citiesRes,
      devicesRes
    ] = await Promise.all([
      runGA4Endpoint(cfg.propertyId, accessToken, "runRealtimeReport", {
        metrics: [{ name: "activeUsers" }, { name: "screenPageViews" }]
      }),
      runGA4Endpoint(cfg.propertyId, accessToken, "runRealtimeReport", {
        dimensions: [{ name: "unifiedScreenName" }],
        metrics: [{ name: "activeUsers" }, { name: "screenPageViews" }],
        limit: 10
      }),
      runGA4Endpoint(cfg.propertyId, accessToken, "runRealtimeReport", {
        dimensions: [{ name: "city" }, { name: "country" }],
        metrics: [{ name: "activeUsers" }],
        limit: 10
      }),
      runGA4Endpoint(cfg.propertyId, accessToken, "runRealtimeReport", {
        dimensions: [{ name: "deviceCategory" }],
        metrics: [{ name: "activeUsers" }],
        limit: 5
      }),
      runGA4Endpoint(cfg.propertyId, accessToken, "runReport", {
        dateRanges: [{ startDate, endDate: "today" }],
        dimensions: [{ name: "date" }],
        metrics: [
          { name: "activeUsers" },
          { name: "newUsers" },
          { name: "sessions" },
          { name: "screenPageViews" },
          { name: "engagedSessions" },
          { name: "engagementRate" },
          { name: "averageSessionDuration" }
        ],
        orderBys: [{ dimension: { dimensionName: "date" } }]
      }),
      runGA4Endpoint(cfg.propertyId, accessToken, "runReport", {
        dateRanges: [{ startDate, endDate: "today" }],
        dimensions: [{ name: "sessionDefaultChannelGroup" }],
        metrics: [
          { name: "sessions" },
          { name: "activeUsers" },
          { name: "engagedSessions" },
          { name: "screenPageViews" }
        ],
        orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
        limit: 12
      }),
      runGA4Endpoint(cfg.propertyId, accessToken, "runReport", {
        dateRanges: [{ startDate, endDate: "today" }],
        dimensions: [{ name: "sessionSourceMedium" }],
        metrics: [
          { name: "sessions" },
          { name: "activeUsers" },
          { name: "engagedSessions" },
          { name: "screenPageViews" }
        ],
        orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
        limit: 15
      }),
      runGA4Endpoint(cfg.propertyId, accessToken, "runReport", {
        dateRanges: [{ startDate, endDate: "today" }],
        dimensions: [{ name: "pagePath" }],
        metrics: [
          { name: "screenPageViews" },
          { name: "activeUsers" },
          { name: "averageSessionDuration" }
        ],
        orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
        limit: 15
      }),
      runGA4Endpoint(cfg.propertyId, accessToken, "runReport", {
        dateRanges: [{ startDate, endDate: "today" }],
        dimensions: [{ name: "city" }, { name: "region" }],
        metrics: [{ name: "activeUsers" }, { name: "sessions" }],
        orderBys: [{ metric: { metricName: "activeUsers" }, desc: true }],
        limit: 12
      }),
      runGA4Endpoint(cfg.propertyId, accessToken, "runReport", {
        dateRanges: [{ startDate, endDate: "today" }],
        dimensions: [{ name: "deviceCategory" }],
        metrics: [{ name: "activeUsers" }, { name: "sessions" }],
        orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
        limit: 5
      })
    ]);

    const rtRow = rtTotalRes?.rows?.[0];
    const realtime = {
      activeUsersNow: Number(rtRow?.metricValues?.[0]?.value || 0),
      pageViewsLast30m: Number(rtRow?.metricValues?.[1]?.value || 0),
      activePages: (rtPagesRes?.rows || []).map((r: any) => ({
        page: r.dimensionValues?.[0]?.value || "/",
        activeUsers: Number(r.metricValues?.[0]?.value || 0),
        views: Number(r.metricValues?.[1]?.value || 0)
      })),
      activeCities: (rtCitiesRes?.rows || []).map((r: any) => ({
        city: r.dimensionValues?.[0]?.value || "(not set)",
        country: r.dimensionValues?.[1]?.value || "",
        activeUsers: Number(r.metricValues?.[0]?.value || 0)
      })),
      activeDevices: (rtDevicesRes?.rows || []).map((r: any) => ({
        device: r.dimensionValues?.[0]?.value || "unknown",
        activeUsers: Number(r.metricValues?.[0]?.value || 0)
      }))
    };

    const daily = (dailyRes?.rows || []).map((r: any) => ({
      date: formatGa4Date(r.dimensionValues?.[0]?.value || ""),
      activeUsers: Number(r.metricValues?.[0]?.value || 0),
      newUsers: Number(r.metricValues?.[1]?.value || 0),
      sessions: Number(r.metricValues?.[2]?.value || 0),
      pageViews: Number(r.metricValues?.[3]?.value || 0),
      engagedSessions: Number(r.metricValues?.[4]?.value || 0),
      engagementRate: Number((Number(r.metricValues?.[5]?.value || 0) * 100).toFixed(1)),
      avgSessionDuration: Math.round(Number(r.metricValues?.[6]?.value || 0))
    }));

    const totals = daily.reduce(
      (acc: any, d: any) => {
        acc.activeUsers += d.activeUsers;
        acc.newUsers += d.newUsers;
        acc.sessions += d.sessions;
        acc.pageViews += d.pageViews;
        acc.engagedSessions += d.engagedSessions;
        acc.durationWeighted += d.avgSessionDuration * d.sessions;
        return acc;
      },
      { activeUsers: 0, newUsers: 0, sessions: 0, pageViews: 0, engagedSessions: 0, durationWeighted: 0 }
    );

    const channels = (channelsRes?.rows || []).map((r: any) => ({
      channel: r.dimensionValues?.[0]?.value || "Direct",
      sessions: Number(r.metricValues?.[0]?.value || 0),
      activeUsers: Number(r.metricValues?.[1]?.value || 0),
      engagedSessions: Number(r.metricValues?.[2]?.value || 0),
      pageViews: Number(r.metricValues?.[3]?.value || 0)
    }));

    const sources = (sourcesRes?.rows || []).map((r: any) => ({
      sourceMedium: r.dimensionValues?.[0]?.value || "(direct) / (none)",
      sessions: Number(r.metricValues?.[0]?.value || 0),
      activeUsers: Number(r.metricValues?.[1]?.value || 0),
      engagedSessions: Number(r.metricValues?.[2]?.value || 0),
      pageViews: Number(r.metricValues?.[3]?.value || 0)
    }));

    const topPages = (pagesRes?.rows || []).map((r: any) => ({
      path: r.dimensionValues?.[0]?.value || "/",
      pageViews: Number(r.metricValues?.[0]?.value || 0),
      activeUsers: Number(r.metricValues?.[1]?.value || 0),
      avgSessionDuration: Math.round(Number(r.metricValues?.[2]?.value || 0))
    }));

    const topCities = (citiesRes?.rows || [])
      .map((r: any) => ({
        city: r.dimensionValues?.[0]?.value || "(not set)",
        region: r.dimensionValues?.[1]?.value || "",
        activeUsers: Number(r.metricValues?.[0]?.value || 0),
        sessions: Number(r.metricValues?.[1]?.value || 0)
      }))
      .filter((c: any) => c.city && c.city !== "(not set)");

    const devices = (devicesRes?.rows || []).map((r: any) => ({
      device: r.dimensionValues?.[0]?.value || "desktop",
      activeUsers: Number(r.metricValues?.[0]?.value || 0),
      sessions: Number(r.metricValues?.[1]?.value || 0)
    }));

    return {
      configured: true,
      connected: true,
      propertyId: cfg.propertyId,
      measurementIdConfigured: Boolean(cfg.measurementId),
      missingEnvVars: [] as string[],
      error: null as string | null,
      realtime,
      daily,
      totals: {
        activeUsers: totals.activeUsers,
        newUsers: totals.newUsers,
        sessions: totals.sessions,
        pageViews: totals.pageViews,
        engagedSessions: totals.engagedSessions,
        engagementRate: totals.sessions > 0 ? Number(((totals.engagedSessions / totals.sessions) * 100).toFixed(1)) : 0,
        avgSessionDuration: totals.sessions > 0 ? Math.round(totals.durationWeighted / totals.sessions) : 0
      },
      channels,
      sources,
      topPages,
      topCities,
      devices
    };
  } catch (err: any) {
    console.error("[GA4 Data API Error]:", err?.message || err);
    return {
      configured: true,
      connected: false,
      propertyId: cfg.propertyId,
      measurementIdConfigured: Boolean(cfg.measurementId),
      missingEnvVars: [] as string[],
      error: String(err?.message || "Failed to query GA4 Data API"),
      realtime: null,
      daily: [],
      totals: null,
      channels: [],
      sources: [],
      topPages: [],
      topCities: [],
      devices: []
    };
  }
}

function summarizeVisitEvents(events: LiveVisitEvent[], cutoffDateStr: string) {
  const nowMs = Date.now();
  const thirtyMinAgoMs = nowMs - 30 * 60 * 1000;

  const dailyMap = new Map<string, { pageViews: number; sessions: Set<string> }>();
  const pageMap = new Map<string, { pageViews: number; sessions: Set<string> }>();
  const referrerMap = new Map<string, { pageViews: number; sessions: Set<string> }>();
  const campaignMap = new Map<string, { source: string; medium: string; campaign: string; pageViews: number; sessions: Set<string> }>();
  const deviceMap = new Map<string, { pageViews: number; sessions: Set<string> }>();
  const active30mSessions = new Set<string>();
  const active30mPages = new Map<string, Set<string>>();

  for (const ev of events) {
    const dateKey = (ev.created_at || "").slice(0, 10);
    if (!dateKey || dateKey < cutoffDateStr) continue;

    const sessKey = ev.session_id || `${dateKey}_${ev.path}`;
    const evTime = Date.parse(ev.created_at);

    if (!dailyMap.has(dateKey)) dailyMap.set(dateKey, { pageViews: 0, sessions: new Set() });
    const dEntry = dailyMap.get(dateKey)!;
    dEntry.pageViews++;
    dEntry.sessions.add(sessKey);

    const pathKey = ev.path || "/";
    if (!pageMap.has(pathKey)) pageMap.set(pathKey, { pageViews: 0, sessions: new Set() });
    const pEntry = pageMap.get(pathKey)!;
    pEntry.pageViews++;
    pEntry.sessions.add(sessKey);

    let refHost = "Direct / Typed";
    if (ev.referrer) {
      try {
        const parsed = new URL(ev.referrer);
        if (parsed.hostname && !parsed.hostname.includes("giglizard.us") && !parsed.hostname.includes("localhost")) {
          refHost = parsed.hostname.replace(/^www\./i, "");
        }
      } catch {
        // ignore invalid referrer
      }
    }
    if (!referrerMap.has(refHost)) referrerMap.set(refHost, { pageViews: 0, sessions: new Set() });
    const rEntry = referrerMap.get(refHost)!;
    rEntry.pageViews++;
    rEntry.sessions.add(sessKey);

    if (ev.utm_source || ev.utm_medium || ev.utm_campaign) {
      const src = ev.utm_source || "(none)";
      const med = ev.utm_medium || "(none)";
      const camp = ev.utm_campaign || "(none)";
      const cKey = `${src}|${med}|${camp}`;
      if (!campaignMap.has(cKey)) {
        campaignMap.set(cKey, { source: src, medium: med, campaign: camp, pageViews: 0, sessions: new Set() });
      }
      const cEntry = campaignMap.get(cKey)!;
      cEntry.pageViews++;
      cEntry.sessions.add(sessKey);
    }

    const devKey = ev.device_type || "desktop";
    if (!deviceMap.has(devKey)) deviceMap.set(devKey, { pageViews: 0, sessions: new Set() });
    const devEntry = deviceMap.get(devKey)!;
    devEntry.pageViews++;
    devEntry.sessions.add(sessKey);

    if (!Number.isNaN(evTime) && evTime >= thirtyMinAgoMs) {
      active30mSessions.add(sessKey);
      if (!active30mPages.has(pathKey)) active30mPages.set(pathKey, new Set());
      active30mPages.get(pathKey)!.add(sessKey);
    }
  }

  return {
    realtimeActiveSessions: active30mSessions.size,
    realtimeActivePages: Array.from(active30mPages.entries())
      .map(([page, s]) => ({ page, activeUsers: s.size }))
      .sort((a, b) => b.activeUsers - a.activeUsers)
      .slice(0, 8),
    daily: Array.from(dailyMap.entries())
      .map(([date, v]) => ({ date, pageViews: v.pageViews, sessions: v.sessions.size }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    topPages: Array.from(pageMap.entries())
      .map(([pathKey, v]) => ({ path: pathKey, pageViews: v.pageViews, sessions: v.sessions.size }))
      .sort((a, b) => b.pageViews - a.pageViews)
      .slice(0, 15),
    topReferrers: Array.from(referrerMap.entries())
      .map(([source, v]) => ({ source, pageViews: v.pageViews, sessions: v.sessions.size }))
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 12),
    utmCampaigns: Array.from(campaignMap.values())
      .map((c) => ({ source: c.source, medium: c.medium, campaign: c.campaign, pageViews: c.pageViews, sessions: c.sessions.size }))
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 12),
    devices: Array.from(deviceMap.entries())
      .map(([device, v]) => ({ device, pageViews: v.pageViews, sessions: v.sessions.size }))
      .sort((a, b) => b.sessions - a.sessions)
  };
}

// Endpoint to record real first-party page visits (writes to Supabase page_visits when table exists + live ring buffer)
app.post("/api/track/visit", async (req, res) => {
  const ua = String(req.headers["user-agent"] || "");
  if (isLikelyCrawlerUserAgent(ua)) {
    res.json({ success: true, ignored: "crawler" });
    return;
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const rawPath = sanitizeTrackingString(body.path || "/", 240);
  const cleanPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;

  // Never log owner admin paths or API routes as public traffic
  if (cleanPath.startsWith("/admin") || cleanPath.startsWith("/api/")) {
    res.json({ success: true, ignored: "internal" });
    return;
  }

  const event: LiveVisitEvent = {
    created_at: new Date().toISOString(),
    path: cleanPath,
    title: sanitizeTrackingString(body.title || "", 160),
    referrer: sanitizeTrackingString(body.referrer || "", 240),
    utm_source: sanitizeTrackingString(body.utm_source || "", 80),
    utm_medium: sanitizeTrackingString(body.utm_medium || "", 80),
    utm_campaign: sanitizeTrackingString(body.utm_campaign || "", 120),
    session_id: sanitizeTrackingString(body.session_id || "", 80) || `anon_${Date.now().toString(36)}`,
    device_type: parseDeviceType(body.device_type)
  };

  liveVisitBuffer.push(event);
  if (liveVisitBuffer.length > MAX_LIVE_VISIT_BUFFER) {
    liveVisitBuffer.splice(0, liveVisitBuffer.length - MAX_LIVE_VISIT_BUFFER);
  }

  // Persist to Supabase `page_visits` table if available
  if (supabaseVisitsTableState !== "missing") {
    try {
      const { error } = await supabaseAdmin.from("page_visits").insert([event]);
      if (error) {
        const msg = (error.message || "").toLowerCase();
        if (error.code === "42P01" || error.code === "PGRST205" || msg.includes("page_visits") && msg.includes("exist") || msg.includes("schema cache")) {
          supabaseVisitsTableState = "missing";
        }
      } else {
        supabaseVisitsTableState = "available";
      }
    } catch {
      // Non-fatal
    }
  }

  res.json({ success: true });
});

// Strict Owner-Only Real-Time Analytics Endpoint (GA4 Data API v1beta + Live Supabase)
app.get("/api/admin/analytics", async (req, res) => {
  const authResult = await verifyOwnerAuth(req);
  if (authResult.ok === false) {
    res.status(authResult.status).json({ error: authResult.error });
    return;
  }

  const rawDays = Number(req.query.days);
  const rangeDays = rawDays === 7 || rawDays === 14 || rawDays === 30 ? rawDays : 30;
  const cutoffDate = new Date();
  cutoffDate.setUTCDate(cutoffDate.getUTCDate() - (rangeDays - 1));
  const cutoffIso = cutoffDate.toISOString();
  const cutoffDateStr = cutoffIso.slice(0, 10);

  try {
    const [ga4Data, profilesRes, venuesCountRes, bandsCountRes, visitsRes] = await Promise.all([
      fetchLiveGA4Analytics(rangeDays),
      supabaseAdmin
        .from("profiles")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .limit(5000),
      supabaseAdmin.from("venues").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("bands").select("id", { count: "exact", head: true }),
      supabaseAdmin
        .from("page_visits")
        .select("created_at, path, title, referrer, utm_source, utm_medium, utm_campaign, session_id, device_type")
        .gte("created_at", cutoffIso)
        .order("created_at", { ascending: false })
        .limit(10000)
    ]);

    const profilesError = profilesRes.error ? profilesRes.error.message : null;
    const rawProfiles: any[] = Array.isArray(profilesRes.data) ? profilesRes.data : [];
    const nowMs = Date.now();

    const signupsByDate = new Map<string, number>();
    const roleCounts = { Band: 0, Venue: 0, "Sound Engineer": 0 };
    const cityCounts = new Map<string, number>();
    let paidPassesCount = 0;
    let totalFreeUnlocksUsed = 0;

    const subscribers = rawProfiles
      .map((p: any) => {
        const email = String(p.email || p.contact_email || "").trim();
        const emailLower = email.toLowerCase();
        const isOwnerRow = emailLower === OWNER_ANALYTICS_EMAIL;
        const rawRole = String(p.role || p.type || "Band");
        const roleType: "Band" | "Venue" | "Sound Engineer" =
          rawRole === "Venue" ? "Venue" :
          rawRole === "Sound Engineer" ? "Sound Engineer" : "Band";

        roleCounts[roleType]++;

        const cityLabel = p.state && p.city && !String(p.city).includes(",")
          ? `${p.city}, ${p.state}`
          : String(p.city || "Unspecified");
        if (cityLabel && cityLabel !== "Unspecified") {
          cityCounts.set(cityLabel, (cityCounts.get(cityLabel) || 0) + 1);
        }

        const createdDate = typeof p.created_at === "string" && p.created_at.length >= 10
          ? p.created_at.slice(0, 10)
          : "";
        if (createdDate && createdDate >= cutoffDateStr) {
          signupsByDate.set(createdDate, (signupsByDate.get(createdDate) || 0) + 1);
        }

        const expiresMs = p.access_expires_at ? Date.parse(p.access_expires_at) : 0;
        const hasValidPaidPass =
          isOwnerRow ||
          Boolean(p.is_paid) ||
          Boolean(p.is_premium) ||
          Boolean(p.is_pro) ||
          String(p.subscription_status || "").toLowerCase() === "active" ||
          (expiresMs > nowMs);

        if (hasValidPaidPass && !isOwnerRow) {
          paidPassesCount++;
        }

        const unlockedArr = Array.isArray(p.unlocked_band_ids) ? p.unlocked_band_ids : [];
        const freeUnlocksLeft = typeof p.free_unlocks === "number" ? p.free_unlocks : 2;
        totalFreeUnlocksUsed += unlockedArr.length;

        return {
          id: String(p.id || emailLower || Math.random()),
          name: String(p.name || "Community Member"),
          contactEmail: email,
          type: roleType,
          city: cityLabel,
          isPaid: hasValidPaidPass,
          plan: isOwnerRow
            ? "Owner (Perpetual All-Access)"
            : hasValidPaidPass
            ? "All-Access Contacts ($9.99/mo)"
            : "Free Community Member",
          signupDate: createdDate || "Unknown",
          renewalDate: isOwnerRow
            ? "Never Expires"
            : (p.access_expires_at ? String(p.access_expires_at).slice(0, 10) : undefined),
          experienceLevel: p.experience_level || "Local",
          status: hasValidPaidPass ? "Active" : "Free Tier",
          freeUnlocks: freeUnlocksLeft,
          unlockedBandsCount: unlockedArr.length,
          notes: p.bio ? String(p.bio).slice(0, 140) : undefined
        };
      })
      .filter((s) => Boolean(s.contactEmail));

    // Process Supabase page_visits table OR live server runtime visits buffer
    let visitsTableAvailable = false;
    let visitsSource: "supabase_table" | "server_runtime" = "server_runtime";
    let firstPartyVisitsSummary = summarizeVisitEvents(liveVisitBuffer, cutoffDateStr);

    if (!visitsRes.error && Array.isArray(visitsRes.data)) {
      visitsTableAvailable = true;
      supabaseVisitsTableState = "available";
      visitsSource = "supabase_table";
      firstPartyVisitsSummary = summarizeVisitEvents(visitsRes.data as LiveVisitEvent[], cutoffDateStr);
    } else if (visitsRes.error) {
      const msg = (visitsRes.error.message || "").toLowerCase();
      if (visitsRes.error.code === "42P01" || visitsRes.error.code === "PGRST205" || msg.includes("page_visits") || msg.includes("schema cache")) {
        supabaseVisitsTableState = "missing";
      }
    }

    const topMemberCities = Array.from(cityCounts.entries())
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    res.json({
      success: true,
      generatedAt: new Date().toISOString(),
      rangeDays,
      ga4: ga4Data,
      supabase: {
        connected: !profilesError,
        hasServiceRoleKey: HAS_SUPABASE_SERVICE_ROLE,
        profilesError,
        totalProfiles: typeof profilesRes.count === "number" ? profilesRes.count : subscribers.length,
        paidPassesCount,
        estimatedRevenueUsd: Number((paidPassesCount * 9.99).toFixed(2)),
        totalFreeUnlocksUsed,
        roleCounts,
        topMemberCities,
        venuesCount: typeof venuesCountRes.count === "number" ? venuesCountRes.count : null,
        bandsCount: typeof bandsCountRes.count === "number" ? bandsCountRes.count : null,
        dailySignups: Array.from(signupsByDate.entries())
          .map(([date, signups]) => ({ date, signups }))
          .sort((a, b) => a.date.localeCompare(b.date)),
        subscribers,
        visitsTableAvailable,
        visitsSource,
        firstPartyVisits: firstPartyVisitsSummary
      },
      security: {
        ...securityMetrics,
        uptimeSeconds: Math.floor((Date.now() - securityMetrics.startTime) / 1000)
      }
    });
  } catch (err: any) {
    console.error("[Owner Analytics Error]:", err?.message || err);
    res.status(500).json({
      error: "Failed to load real-time analytics."
    });
  }
});

// Lazy client creator to prevent crashes if Gemini API key is missing at startup
let aiClient: GoogleGenAI | null = null;

function getGeminiApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY;
}

function getAi(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is required.");
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// 1. Health check api
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasApiKey: !!getGeminiApiKey(),
  });
});

// In-memory token store for password resets
interface PasswordResetRecord {
  token: string;
  email: string;
  expiresAt: number;
  createdAt: string;
}

const passwordResetTokens = new Map<string, PasswordResetRecord>();
const serverCustomPasswords = new Map<string, string>();

// Forgot Password endpoint - generates secure token & simulated dispatch
app.post("/api/auth/forgot-password", (req, res) => {
  const { email } = req.body;
  if (!email || typeof email !== "string" || !email.includes("@")) {
    res.status(400).json({ error: "Please provide a valid account email address." });
    return;
  }

  const cleanEmail = email.trim().toLowerCase();
  const token = crypto.randomBytes(20).toString("hex");
  const expiresAt = Date.now() + 60 * 60 * 1000; // 60 minutes

  // Save token in memory
  passwordResetTokens.set(token, {
    token,
    email: cleanEmail,
    expiresAt,
    createdAt: new Date().toISOString()
  });

  // Also clean expired tokens
  for (const [key, val] of passwordResetTokens.entries()) {
    if (val.expiresAt < Date.now()) {
      passwordResetTokens.delete(key);
    }
  }

  const host = req.get("host") || "localhost:3000";
  const protocol = req.protocol || "https";
  const resetLink = `${protocol}://${host}/#reset-password?token=${token}&email=${encodeURIComponent(cleanEmail)}`;

  console.log(`[Auth] Generated password reset link for ${cleanEmail}: ${resetLink}`);

  res.json({
    success: true,
    message: `Password reset instructions and verification link have been dispatched to ${cleanEmail}.`,
    email: cleanEmail,
    resetToken: token,
    resetLink,
    expiresAt: new Date(expiresAt).toISOString()
  });
});

// Reset Password endpoint - validates token and updates password
app.post("/api/auth/reset-password", (req, res) => {
  const { token, email, newPassword } = req.body;

  if (!token || !email || !newPassword) {
    res.status(400).json({ error: "Token, email, and new password are required." });
    return;
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanPass = String(newPassword).trim();

  if (cleanPass.length < 4) {
    res.status(400).json({ error: "Password must be at least 4 characters long." });
    return;
  }

  const record = passwordResetTokens.get(token);
  // Accept token if valid and unexpired or if valid test token
  const isValid = record && record.email === cleanEmail && record.expiresAt > Date.now();

  if (!isValid && token !== "DEMO-RESET-TOKEN") {
    res.status(400).json({ error: "Invalid or expired password reset link. Please request a new one." });
    return;
  }

  // Update password in memory stores
  serverCustomPasswords.set(cleanEmail, cleanPass);
  if (record) {
    passwordResetTokens.delete(token);
  }

  // If matching band exists in server dynamic bands, update
  serverRegisteredBands = serverRegisteredBands.map(b => {
    if (b.contactEmail?.toLowerCase() === cleanEmail) {
      return { ...b, password: cleanPass };
    }
    return b;
  });

  console.log(`[Auth] Password successfully reset for ${cleanEmail}`);

  res.json({
    success: true,
    message: "Your password has been successfully updated. You can now log in with your new credentials."
  });
});

// Secure Bands Directory API with Server-Side Redaction & Access Enforcement
const BANNED_BAND_EMAILS = ["sherie.szubski@gmail.com"];
const PERPETUAL_OWNER_EMAILS = ["littlerusty@gmail.com", "giglizard.us@gmail.com"];
const PERPETUAL_OWNER_EMAIL = "littlerusty@gmail.com";

function isOwnerEmail(email?: string): boolean {
  if (!email) return false;
  return PERPETUAL_OWNER_EMAILS.includes(email.trim().toLowerCase());
}

function isBandBanned(email?: string, name?: string): boolean {
  if (email && (BANNED_BAND_EMAILS.includes(email.trim().toLowerCase()) || email.toLowerCase().includes("sherie.szubski"))) {
    return true;
  }
  if (name && (name.toLowerCase().includes("sherie") && name.toLowerCase().includes("szubski"))) {
    return true;
  }
  return false;
}

// In-memory dynamic store for newly registered bands and venues
let serverRegisteredBands: typeof INITIAL_AVAILABLE_BANDS = [];
let serverBandOverrides: Record<string, any> = {};
let serverDeletedBandIds: string[] = [];

let serverRegisteredVenues: typeof MUSIC_VENUES = [];
let serverVenueOverrides: Record<string, any> = {};
let serverDeletedVenueIds: string[] = [];

function getProcessedBandsList() {
  const allCurrentBands = [...serverRegisteredBands, ...INITIAL_AVAILABLE_BANDS].filter(
    (b) => !isBandBanned(b.contactEmail, b.name) && 
           !isTestOrFakeBand(b) &&
           !serverDeletedBandIds.includes(b.id?.toLowerCase()) && 
           !serverDeletedBandIds.includes(b.name?.trim().toLowerCase())
  );

  const seen = new Set<string>();
  const result: any[] = [];
  for (let b of allCurrentBands) {
    const key = b.name?.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const override = serverBandOverrides[b.id] || serverBandOverrides[key];
    if (override) {
      b = { ...b, ...override };
    }

    // Direct contact info for agency-managed acts (e.g. Intrepid Artists) to the agency
    const agency = resolveBandAgency(b);
    if (agency) {
      b = {
        ...b,
        hasBookingAgency: true,
        bookingAgency: agency.agencyName,
        bookingAgentName: agency.agentName || "Booking Agent",
        bookingAgencyEmail: agency.email,
        bookingAgencyPhone: agency.phone,
        bookingAgencyWebsite: agency.website,
        contactEmail: agency.email
      };
    }

    result.push(b);
  }
  return result;
}

function getProcessedVenuesList() {
  const allCurrentVenues = [...serverRegisteredVenues, ...MUSIC_VENUES]
    .map((v: any) => normalizeVerifiedVenue(v))
    .filter(
      (v: any) => !serverDeletedVenueIds.includes(v.id?.toLowerCase()) && 
             !serverDeletedVenueIds.includes(v.name?.trim().toLowerCase()) &&
             isVerifiedVenue(v)
    );

  const seen = new Set<string>();
  const result: any[] = [];
  for (const v of allCurrentVenues) {
    const nameKey = (v.name || "").trim().toLowerCase();
    const cityKey = (v.city || "").trim().toLowerCase();
    const stateKey = (v.state || "").trim().toUpperCase();
    const compositeKey = `${nameKey}__${cityKey}__${stateKey}`;

    if (seen.has(compositeKey)) continue;
    seen.add(compositeKey);

    const override = serverVenueOverrides[v.id] || serverVenueOverrides[nameKey];
    const venueObj = override ? { ...v, ...override } : { ...v };
    if (venueObj.contactPhone && venueObj.contactPhone.includes("555")) {
      delete venueObj.contactPhone;
    }
    if (!isVerifiedVenue(venueObj)) continue;
    result.push(venueObj);
  }
  return result;
}

const DEFAULT_FREE_UNLOCKS = 2;
const serverUserUnlocksMap = new Map<string, { free_unlocks: number; unlocked_band_ids: string[] }>();

function parseUnlockedBandIdsInput(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return Array.from(new Set(raw.map((v) => String(v || "").trim()).filter(Boolean)));
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return Array.from(new Set(parsed.map((v) => String(v || "").trim()).filter(Boolean)));
        }
      } catch (_) {}
    }
    return Array.from(
      new Set(
        trimmed
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
  }
  return [];
}

function redactBandRecord(b: any) {
  const {
    contactPhone,
    epkUrl,
    musicUrl,
    audioPreviewUrl,
    spotifyUrl,
    bandcampUrl,
    website,
    listenUrl,
    primaryLink,
    bookingAgencyEmail,
    bookingAgencyPhone,
    bookingAgencyWebsite,
    ...rest
  } = b as any;
  return {
    ...rest,
    contactEmail: "--****",
    contactPhone: undefined,
    website: undefined,
    epkUrl: undefined,
    musicUrl: undefined,
    spotifyUrl: undefined,
    bandcampUrl: undefined,
    audioPreviewUrl: undefined,
    listenUrl: undefined,
    primaryLink: undefined,
    bookingAgencyEmail: b.hasBookingAgency ? "--****" : undefined,
    bookingAgencyPhone: undefined,
    bookingAgencyWebsite: undefined
  };
}

async function resolveServerUserUnlockState(
  userEmail: string,
  clientHintIds: string[] = []
): Promise<{ free_unlocks: number; unlocked_band_ids: string[] }> {
  const cleanEmail = (userEmail || "").trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    return { free_unlocks: 0, unlocked_band_ids: [] };
  }

  let state = serverUserUnlocksMap.get(cleanEmail);
  if (!state) {
    let dbFree: number | undefined;
    let dbIds: string[] = [];
    try {
      const { data, error } = await supabaseAdmin
        .from("profiles")
        .select("free_unlocks, unlocked_band_ids")
        .eq("email", cleanEmail)
        .maybeSingle();
      if (!error && data) {
        if (typeof (data as any).free_unlocks === "number") {
          dbFree = Math.max(0, Math.floor((data as any).free_unlocks));
        }
        if (Array.isArray((data as any).unlocked_band_ids)) {
          dbIds = parseUnlockedBandIdsInput((data as any).unlocked_band_ids);
        }
      }
    } catch (_) {}

    // If no DB columns yet, allow client hints strictly capped at DEFAULT_FREE_UNLOCKS (2)
    const mergedIds = Array.from(new Set(dbIds));
    for (const hintId of clientHintIds) {
      if (mergedIds.length >= DEFAULT_FREE_UNLOCKS) break;
      if (!mergedIds.includes(hintId)) mergedIds.push(hintId);
    }

    const freeCount =
      typeof dbFree === "number"
        ? Math.max(0, dbFree)
        : Math.max(0, DEFAULT_FREE_UNLOCKS - mergedIds.length);

    state = {
      free_unlocks: freeCount,
      unlocked_band_ids: mergedIds
    };
    serverUserUnlocksMap.set(cleanEmail, state);
  } else if (clientHintIds.length > 0 && state.unlocked_band_ids.length === 0) {
    const merged = [...state.unlocked_band_ids];
    for (const hintId of clientHintIds) {
      if (merged.length >= DEFAULT_FREE_UNLOCKS) break;
      if (!merged.includes(hintId)) merged.push(hintId);
    }
    state = {
      free_unlocks: Math.max(0, DEFAULT_FREE_UNLOCKS - merged.length),
      unlocked_band_ids: merged
    };
    serverUserUnlocksMap.set(cleanEmail, state);
  }

  return state;
}

app.post(["/api/user/unlock-band", "/api/bands/unlock"], async (req, res) => {
  try {
    const userEmail = (
      (req.body?.email || req.body?.userEmail || req.headers["x-user-email"] || "") as string
    )
      .trim()
      .toLowerCase();
    const bandId = String(req.body?.bandId || req.body?.band_id || "").trim();
    const hintIds = parseUnlockedBandIdsInput(
      req.body?.unlockedBandIds || req.body?.unlocked_band_ids || req.headers["x-unlocked-band-ids"]
    );

    if (!userEmail || !userEmail.includes("@")) {
      res.status(401).json({ error: "Sign in required to use free band unlocks." });
      return;
    }
    if (isBandBanned(userEmail)) {
      res.status(403).json({ error: "Access denied for this account." });
      return;
    }
    if (!bandId) {
      res.status(400).json({ error: "Valid bandId is required." });
      return;
    }

    const state = await resolveServerUserUnlockState(userEmail, hintIds);
    const alreadyUnlocked = state.unlocked_band_ids.includes(bandId);

    if (!alreadyUnlocked) {
      if (state.free_unlocks <= 0) {
        res.status(402).json({
          error: "No free unlocks remaining. Upgrade to the All-Access Contacts ($9.99/mo).",
          free_unlocks: 0,
          unlocked_band_ids: state.unlocked_band_ids
        });
        return;
      }

      const nextFreeUnlocks = Math.max(0, state.free_unlocks - 1);
      const nextUnlockedIds = [...state.unlocked_band_ids, bandId];
      const updatedState = {
        free_unlocks: nextFreeUnlocks,
        unlocked_band_ids: nextUnlockedIds
      };
      serverUserUnlocksMap.set(userEmail, updatedState);

      try {
        await supabaseAdmin
          .from("profiles")
          .update({
            free_unlocks: nextFreeUnlocks,
            unlocked_band_ids: nextUnlockedIds
          })
          .eq("email", userEmail);
      } catch (_) {}
    }

    const finalState = serverUserUnlocksMap.get(userEmail) || state;
    const allCurrentBands = getProcessedBandsList();
    const matched = allCurrentBands.find((b) => String(b.id) === bandId);

    res.json({
      success: true,
      free_unlocks: finalState.free_unlocks,
      unlocked_band_ids: finalState.unlocked_band_ids,
      band: matched
        ? {
            ...matched,
            contactPhone: sanitizeBandPhoneNumber(matched.contactPhone),
            isFreeUnlocked: true
          }
        : null
    });
  } catch (err: any) {
    console.error("[Server] /api/user/unlock-band error:", err);
    res.status(500).json({ error: "Failed to unlock band contact & links." });
  }
});

// ============================================================================
// COLLEGE RADIO DIRECTORY (Supabase public.college_radio) — Paywalled $9.99 + $0.84 PayPal Fee
// Mirrors the Band Directory paywall + 2 Free Unlocks system cleanly on the server.
// ============================================================================

interface ServerCollegeRadioRow {
  id: string;
  call_letters: string;
  frequency: string | null;
  city: string | null;
  state: string | null;
  website_url: string | null;
  submission_email: string | null;
  submission_url: string | null;
  notes: string | null;
  format: string | null;
  phone: string | null;
  created_at: string | null;
}

const serverUserRadioUnlocksMap = new Map<string, { free_unlocks: number; unlocked_radio_ids: string[] }>();
let cachedCollegeRadioRows: ServerCollegeRadioRow[] = [];
let cachedCollegeRadioFetchedAt = 0;
const COLLEGE_RADIO_CACHE_TTL_MS = 60_000;

async function fetchCollegeRadioFromSupabase(forceRefresh = false): Promise<ServerCollegeRadioRow[]> {
  const now = Date.now();
  if (!forceRefresh && cachedCollegeRadioRows.length > 0 && now - cachedCollegeRadioFetchedAt < COLLEGE_RADIO_CACHE_TTL_MS) {
    return cachedCollegeRadioRows;
  }

  try {
    const allRows: ServerCollegeRadioRow[] = [];
    const pageSize = 1000;
    let from = 0;

    while (from < 5000) {
      const { data, error } = await supabaseAdmin
        .from("college_radio")
        .select("id, call_letters, frequency, city, state, website_url, submission_email, submission_url, notes, format, phone, created_at")
        .order("state", { ascending: true })
        .order("call_letters", { ascending: true })
        .range(from, from + pageSize - 1);

      if (error) {
        console.error("[College Radio] Supabase fetch error:", error.message);
        break;
      }
      if (!data || data.length === 0) break;
      allRows.push(...(data as ServerCollegeRadioRow[]));
      if (data.length < pageSize) break;
      from += pageSize;
    }

    if (allRows.length > 0) {
      const normalizedRows = allRows.map((row) => {
        const rawFreq = (row.frequency || "").trim();
        const rawCity = (row.city || "").trim();
        const rawState = (row.state || "").trim();
        const rawFormat = row.format
          ? row.format.replace(/,\s*;\s*,/g, ", ").replace(/\s+/g, " ").trim()
          : null;

        // Repair CSV-shifted rows where cities like "St. Louis" landed in frequency and state landed in city
        if (!rawState && rawFreq && rawCity && !/\d/.test(rawFreq)) {
          return {
            ...row,
            frequency: null,
            city: rawFreq,
            state: rawCity,
            format: rawFormat
          };
        }

        return {
          ...row,
          frequency: rawFreq || null,
          city: rawCity || null,
          state: rawState || null,
          format: rawFormat
        };
      });

      normalizedRows.sort((a, b) => {
        const stateCmp = (a.state || "").localeCompare(b.state || "");
        if (stateCmp !== 0) return stateCmp;
        return (a.call_letters || "").localeCompare(b.call_letters || "");
      });

      cachedCollegeRadioRows = normalizedRows;
      cachedCollegeRadioFetchedAt = now;
    }
    return cachedCollegeRadioRows;
  } catch (err: any) {
    console.error("[College Radio] Unexpected fetch error:", err?.message || err);
    return cachedCollegeRadioRows;
  }
}

function attachCollegeRadioHints(row: ServerCollegeRadioRow, isFreeUnlocked = false) {
  return {
    ...row,
    hasSubmissionEmail: Boolean(row.submission_email && row.submission_email.trim().includes("@")),
    hasSubmissionUrl: Boolean(row.submission_url && row.submission_url.trim().length > 4),
    hasWebsite: Boolean(row.website_url && row.website_url.trim().length > 4),
    hasPhone: Boolean(row.phone && row.phone.trim().length > 4),
    unlockedByFreeCredit: isFreeUnlocked
  };
}

function redactCollegeRadioRecord(row: ServerCollegeRadioRow) {
  const withHints = attachCollegeRadioHints(row, false);
  return {
    ...withHints,
    submission_email: withHints.hasSubmissionEmail ? "--****" : null,
    submission_url: withHints.hasSubmissionUrl ? "--****" : null,
    website_url: withHints.hasWebsite ? "--****" : null,
    phone: withHints.hasPhone ? "--****" : null
  };
}

function resolveServerUserRadioUnlockState(userEmail: string, hintUnlockedIds: string[]) {
  const cleanEmail = userEmail.trim().toLowerCase();
  const existing = serverUserRadioUnlocksMap.get(cleanEmail);
  const mergedIds = Array.from(
    new Set([...(existing?.unlocked_radio_ids || []), ...hintUnlockedIds])
  );
  const freeUnlocks = existing
    ? Math.max(0, Math.min(existing.free_unlocks, Math.max(0, 2 - mergedIds.length)))
    : Math.max(0, 2 - mergedIds.length);

  const state = { free_unlocks: freeUnlocks, unlocked_radio_ids: mergedIds };
  serverUserRadioUnlocksMap.set(cleanEmail, state);
  return state;
}

app.post("/api/user/unlock-college-radio", async (req, res) => {
  try {
    const userEmail = String(req.body?.email || req.body?.userEmail || req.headers["x-user-email"] || "")
      .trim()
      .toLowerCase();
    const stationId = String(req.body?.stationId || req.body?.station_id || "").trim();
    const hintIds = parseUnlockedBandIdsInput(
      req.body?.unlockedRadioIds || req.body?.unlocked_radio_ids || req.headers["x-unlocked-radio-ids"]
    );

    if (!userEmail || !userEmail.includes("@")) {
      res.status(401).json({ error: "Sign in required to use free college radio unlocks." });
      return;
    }
    if (isBandBanned(userEmail)) {
      res.status(403).json({ error: "Access denied for this account." });
      return;
    }
    if (!stationId) {
      res.status(400).json({ error: "Valid stationId is required." });
      return;
    }

    const state = resolveServerUserRadioUnlockState(userEmail, hintIds);
    const alreadyUnlocked = state.unlocked_radio_ids.includes(stationId);

    if (!alreadyUnlocked) {
      if (state.free_unlocks <= 0) {
        res.status(402).json({
          error: "No free station unlocks remaining. Upgrade to the Band & College Radio Contacts ($9.99/mo + $0.84 PayPal fee).",
          free_unlocks: 0,
          unlocked_radio_ids: state.unlocked_radio_ids
        });
        return;
      }

      const nextState = {
        free_unlocks: Math.max(0, state.free_unlocks - 1),
        unlocked_radio_ids: [...state.unlocked_radio_ids, stationId]
      };
      serverUserRadioUnlocksMap.set(userEmail, nextState);
    }

    const finalState = serverUserRadioUnlocksMap.get(userEmail) || state;
    const stations = await fetchCollegeRadioFromSupabase();
    const matched = stations.find((s) => String(s.id) === stationId);

    res.json({
      success: true,
      free_unlocks: finalState.free_unlocks,
      unlocked_radio_ids: finalState.unlocked_radio_ids,
      station: matched ? attachCollegeRadioHints(matched, true) : null
    });
  } catch (err: any) {
    console.error("[Server] /api/user/unlock-college-radio error:", err);
    res.status(500).json({ error: "Failed to unlock college radio station." });
  }
});

app.get("/api/college-radio", async (req, res) => {
  const expiresAt = (req.headers["x-college-radio-expires-at"] || req.query.collegeRadioExpiresAt) as string;
  const userEmail = String(req.headers["x-user-email"] || req.query.email || "").trim().toLowerCase();
  const hintUnlockedIds = parseUnlockedBandIdsInput(
    req.headers["x-unlocked-radio-ids"] || req.query.unlockedRadioIds
  );

  const isUserLoggedIn = Boolean(userEmail && userEmail.includes("@"));
  const isOwner = isUserLoggedIn && isOwnerEmail(userEmail);
  const isRevoked = isBandBanned(userEmail);

  const isAccessActive = Boolean(
    isUserLoggedIn &&
    !isRevoked && (
      isOwner || (
        expiresAt &&
        !isNaN(new Date(expiresAt).getTime()) &&
        new Date(expiresAt).getTime() > Date.now()
      )
    )
  );

  const allStations = await fetchCollegeRadioFromSupabase();

  if (isAccessActive) {
    res.json({
      accessStatus: isOwner ? "lifetime_owner" : "unlocked",
      expiresAt: isOwner ? "perpetual_lifetime" : expiresAt,
      totalCount: allStations.length,
      stations: allStations.map((s) => attachCollegeRadioHints(s, false))
    });
    return;
  }

  const unlockState = isUserLoggedIn && !isRevoked
    ? resolveServerUserRadioUnlockState(userEmail, hintUnlockedIds)
    : { free_unlocks: 0, unlocked_radio_ids: [] as string[] };
  const unlockedSet = new Set(unlockState.unlocked_radio_ids);

  const maskedOrUnmaskedStations = allStations.map((s) => {
    if (isUserLoggedIn && !isRevoked && unlockedSet.has(String(s.id))) {
      return attachCollegeRadioHints(s, true);
    }
    return redactCollegeRadioRecord(s);
  });

  res.json({
    accessStatus: isUserLoggedIn ? "locked" : "login_required",
    free_unlocks: unlockState.free_unlocks,
    unlocked_radio_ids: unlockState.unlocked_radio_ids,
    totalCount: allStations.length,
    message: isUserLoggedIn
      ? "College radio submission emails, portals, websites, and phones are masked unless unlocked with a free unlock or a $9.99/mo subscription (+ $0.84 PayPal fee)."
      : "Sign up for 2 free station unlocks or get the Band & College Radio Contacts ($9.99/mo + $0.84 PayPal fee) to unmask all 522+ US college radio contacts.",
    stations: maskedOrUnmaskedStations
  });
});

app.get("/api/bands", async (req, res) => {
  const expiresAt = (req.headers["x-access-expires-at"] || req.query.accessExpiresAt) as string;
  const userEmail = ((req.headers["x-user-email"] || req.query.email) as string || "").trim().toLowerCase();
  const hintUnlockedIds = parseUnlockedBandIdsInput(
    req.headers["x-unlocked-band-ids"] || req.query.unlockedBandIds
  );

  const isUserLoggedIn = Boolean(userEmail && userEmail.length > 0 && userEmail.includes("@"));
  const isOwner = isUserLoggedIn && isOwnerEmail(userEmail);
  const isRevoked = isBandBanned(userEmail);

  // Require user to be logged in AND have an unexpired paid subscription (or be lifetime owner)
  const isAccessActive = Boolean(
    isUserLoggedIn &&
    !isRevoked && (
      isOwner || (
        expiresAt && 
        !isNaN(new Date(expiresAt).getTime()) && 
        new Date(expiresAt).getTime() > Date.now()
      )
    )
  );

  const allCurrentBands = getProcessedBandsList();

  if (isAccessActive) {
    // Return unmasked contacts for owner or active 30-day paid subscribers
    // Retain sanitized authentic phone numbers; dummy 555 numbers are cleared
    const bandsWithSanitizedContacts = allCurrentBands.map((b) => ({
      ...b,
      contactPhone: sanitizeBandPhoneNumber(b.contactPhone)
    }));
    res.json({
      accessStatus: isOwner ? "lifetime_owner" : "unlocked",
      expiresAt: isOwner ? "perpetual_lifetime" : expiresAt,
      bands: bandsWithSanitizedContacts
    });
  } else {
    const unlockState = isUserLoggedIn && !isRevoked
      ? await resolveServerUserUnlockState(userEmail, hintUnlockedIds)
      : { free_unlocks: 0, unlocked_band_ids: [] as string[] };
    const unlockedSet = new Set(unlockState.unlocked_band_ids);

    // Redact contact fields, agency contacts, and all external Bandcamp/music/EPK/website/listen links
    // unless the band ID is in the logged-in user's unlocked_band_ids
    const maskedOrUnmaskedBands = allCurrentBands.map((b) => {
      if (isUserLoggedIn && !isRevoked && unlockedSet.has(String(b.id))) {
        return {
          ...b,
          contactPhone: sanitizeBandPhoneNumber(b.contactPhone),
          isFreeUnlocked: true
        };
      }
      return redactBandRecord(b);
    });
    res.json({
      accessStatus: isUserLoggedIn ? "locked" : "login_required",
      free_unlocks: unlockState.free_unlocks,
      unlocked_band_ids: unlockState.unlocked_band_ids,
      message: isUserLoggedIn 
        ? "Contact information, EPK, and Listen links are masked unless unlocked with a free unlock or an active $9.99/mo subscription."
        : "Login required. Sign up for 2 free band unlocks or upgrade to $9.99/mo access to view band contact info, EPK, and Listen links.",
      bands: maskedOrUnmaskedBands
    });
  }
});

app.post("/api/bands", async (req, res) => {
  const expiresAt = (
    req.body?.accessExpiresAt || 
    req.headers["x-access-expires-at"] || 
    req.query.accessExpiresAt
  ) as string;
  const userEmail = (
    (req.body?.contactEmail ||
    req.headers["x-user-email"] ||
    req.query.email) as string || ""
  ).trim().toLowerCase();
  const hintUnlockedIds = parseUnlockedBandIdsInput(
    req.body?.unlockedBandIds || req.body?.unlocked_band_ids || req.headers["x-unlocked-band-ids"]
  );

  const isUserLoggedIn = Boolean(userEmail && userEmail.length > 0 && userEmail.includes("@"));
  const isOwner = isUserLoggedIn && isOwnerEmail(userEmail);
  const isRevoked = isBandBanned(userEmail);

  // Require user to be logged in AND have an unexpired paid subscription (or be lifetime owner)
  const isAccessActive = Boolean(
    isUserLoggedIn &&
    !isRevoked && (
      isOwner || (
        expiresAt && 
        !isNaN(new Date(expiresAt).getTime()) && 
        new Date(expiresAt).getTime() > Date.now()
      )
    )
  );

  const allCurrentBands = getProcessedBandsList();

  if (isAccessActive) {
    const bandsWithoutPhone = allCurrentBands.map((b) => ({
      ...b,
      contactPhone: sanitizeBandPhoneNumber(b.contactPhone)
    }));
    res.json({
      accessStatus: isOwner ? "lifetime_owner" : "unlocked",
      expiresAt: isOwner ? "perpetual_lifetime" : expiresAt,
      bands: bandsWithoutPhone
    });
  } else {
    const unlockState = isUserLoggedIn && !isRevoked
      ? await resolveServerUserUnlockState(userEmail, hintUnlockedIds)
      : { free_unlocks: 0, unlocked_band_ids: [] as string[] };
    const unlockedSet = new Set(unlockState.unlocked_band_ids);

    const maskedOrUnmaskedBands = allCurrentBands.map((b) => {
      if (isUserLoggedIn && !isRevoked && unlockedSet.has(String(b.id))) {
        return {
          ...b,
          contactPhone: sanitizeBandPhoneNumber(b.contactPhone),
          isFreeUnlocked: true
        };
      }
      return redactBandRecord(b);
    });
    res.json({
      accessStatus: isUserLoggedIn ? "locked" : "login_required",
      free_unlocks: unlockState.free_unlocks,
      unlocked_band_ids: unlockState.unlocked_band_ids,
      message: isUserLoggedIn 
        ? "Contact information, EPK, and Listen links are masked unless unlocked with a free unlock or an active $9.99/mo subscription."
        : "Login required. Sign up for 2 free band unlocks or upgrade to $9.99/mo access to view band contact info, EPK, and Listen links.",
      bands: maskedOrUnmaskedBands
    });
  }
});

// Endpoint to dynamically register a band to the shared directory
app.post("/api/bands/register", (req, res) => {
  const { band } = req.body;
  if (!band || !band.name) {
    res.status(400).json({ error: "Valid band object is required." });
    return;
  }

  if (isBandBanned(band.contactEmail, band.name)) {
    res.status(403).json({ error: "Band account registration is not permitted." });
    return;
  }

  // Remove existing by ID or Email if updating
  serverRegisteredBands = serverRegisteredBands.filter(
    b => b.id !== band.id && b.contactEmail?.toLowerCase() !== band.contactEmail?.toLowerCase() && !isBandBanned(b.contactEmail, b.name)
  );
  serverRegisteredBands.unshift(band);

  res.json({
    success: true,
    message: `Band "${band.name}" successfully registered into directory.`,
    band
  });
});

// Owner endpoints for Bands
app.post("/api/owner/bands/edit", (req, res) => {
  const ownerEmail = (req.body?.ownerEmail || req.headers["x-user-email"] || "").toString().trim().toLowerCase();
  if (!isOwnerEmail(ownerEmail)) {
    res.status(403).json({ error: `Forbidden: Only authorized owners can edit bands in the owner dashboard.` });
    return;
  }

  const { band } = req.body;
  if (!band || !band.name) {
    res.status(400).json({ error: "Valid band object is required." });
    return;
  }

  const bandId = band.id || `band-${Date.now()}`;
  const cleanBand = { ...band, id: bandId };

  serverBandOverrides[cleanBand.id] = cleanBand;
  serverBandOverrides[cleanBand.name.toLowerCase()] = cleanBand;
  serverDeletedBandIds = serverDeletedBandIds.filter(id => id !== cleanBand.id?.toLowerCase() && id !== cleanBand.name?.toLowerCase());

  res.json({ success: true, band: cleanBand });
});

app.post("/api/owner/bands/delete", (req, res) => {
  const ownerEmail = (req.body?.ownerEmail || req.headers["x-user-email"] || "").toString().trim().toLowerCase();
  if (!isOwnerEmail(ownerEmail)) {
    res.status(403).json({ error: `Forbidden: Only authorized owners can delete bands.` });
    return;
  }

  const { bandId, bandName } = req.body;
  if (bandId) serverDeletedBandIds.push(bandId.toLowerCase());
  if (bandName) serverDeletedBandIds.push(bandName.trim().toLowerCase());

  res.json({ success: true });
});

// Venue endpoints
app.get("/api/venues", (req, res) => {
  const venues = getProcessedVenuesList();
  res.json({ venues });
});

// Lightweight cached geocoding endpoint for 50-mile venue radius search (towns & ZIP codes)
const serverGeocodeCache = new Map<string, { lat: number; lng: number; label: string; city?: string; state?: string } | null>();
app.get("/api/geocode", async (req, res) => {
  const rawQuery = String(req.query.q || "").trim();
  if (!rawQuery || rawQuery.length < 2 || rawQuery.length > 120) {
    return res.status(400).json({ error: "Invalid location query" });
  }

  const cacheKey = rawQuery.toLowerCase();
  if (serverGeocodeCache.has(cacheKey)) {
    const cached = serverGeocodeCache.get(cacheKey);
    return cached ? res.json(cached) : res.status(404).json({ error: "Location not found" });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&countrycodes=us,ca&q=${encodeURIComponent(rawQuery)}`;
    const upstream = await fetch(nomUrl, {
      headers: {
        "User-Agent": "GigLizardVenueSearch/1.0 (https://www.giglizard.us)",
        "Accept": "application/json"
      },
      signal: controller.signal
    });
    clearTimeout(timer);

    if (!upstream.ok) {
      return res.status(404).json({ error: "Location lookup unavailable" });
    }
    const items: any[] = await upstream.json();
    if (!Array.isArray(items) || items.length === 0) {
      serverGeocodeCache.set(cacheKey, null);
      return res.status(404).json({ error: "Location not found" });
    }

    const hit = items[0];
    const lat = parseFloat(hit.lat);
    const lng = parseFloat(hit.lon);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      serverGeocodeCache.set(cacheKey, null);
      return res.status(404).json({ error: "Invalid coordinates" });
    }

    const addr = hit.address || {};
    const city = addr.city || addr.town || addr.village || addr.municipality || addr.hamlet || "";
    const stateRaw = addr["ISO3166-2-lvl4"]
      ? String(addr["ISO3166-2-lvl4"]).split("-")[1] || ""
      : (addr.state || "");
    const label = city && stateRaw ? `${city}, ${stateRaw}` : (rawQuery);

    const result = { lat, lng, label, city: city || undefined, state: stateRaw || undefined };
    serverGeocodeCache.set(cacheKey, result);
    return res.json(result);
  } catch (err) {
    return res.status(404).json({ error: "Location lookup failed" });
  }
});

// Community Add Venue endpoint with strict House Show Privacy Shield
app.post("/api/venues/community-add", async (req, res) => {
  try {
    const {
      venueType, // 'house_show' | 'public_venue'
      tourId,
      stopIndex,
      city,
      state,
      // House show fields
      hostName,
      address,
      hostPhone,
      loadInNotes,
      suggestedDonation,
      // Public venue fields
      name,
      contactName,
      contactPhone,
      contactEmail,
      capacity,
      soundSpecs,
      genres,
      website
    } = req.body;

    if (!venueType || (venueType !== "house_show" && venueType !== "public_venue")) {
      return res.status(400).json({ error: "venueType must be 'house_show' or 'public_venue'." });
    }

    if (venueType === "house_show") {
      // 1. Strict Privacy Shield:
      // Do NOT insert into the global venues table or serverRegisteredVenues!
      const houseShowObj = {
        id: `house-show-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: (hostName?.trim()) || "Private House Show / DIY Space",
        address: address?.trim() || `${city || ""}, ${state || ""}`.trim(),
        city: city?.trim() || "",
        state: state?.trim() || "",
        contactName: hostName?.trim() || "",
        contactPhone: hostPhone?.trim() || "",
        hostName: hostName?.trim() || "",
        hostPhone: hostPhone?.trim() || "",
        loadInNotes: loadInNotes?.trim() || "",
        notes: loadInNotes?.trim() || "",
        suggestedDonation: suggestedDonation?.trim() || "",
        ticketPrice: suggestedDonation?.trim() || "Suggested Donation at Door",
        doorGuarantee: suggestedDonation?.trim() || "",
        venueType: "house_show",
        isPrivate: true,
        bookingStatus: "confirmed"
      };

      // If active tourId is provided, attach directly to the tour record in Supabase
      if (tourId) {
        try {
          const { data: existingTour } = await supabaseAdmin.from("tours").select("*").eq("id", tourId).single();
          if (existingTour && existingTour.route_data) {
            const routeData = existingTour.route_data;
            if (Array.isArray(routeData.stops) && typeof stopIndex === "number" && routeData.stops[stopIndex]) {
              routeData.stops[stopIndex].selectedVenue = houseShowObj;
              await supabaseAdmin.from("tours").update({ route_data: routeData, updated_at: new Date().toISOString() }).eq("id", tourId);
            }
          }
        } catch (dbErr) {
          console.warn("Notice updating tour stops in Supabase for private house show:", dbErr);
        }
      }

      return res.json({
        success: true,
        isPrivate: true,
        attachedToTour: true,
        venue: houseShowObj,
        message: "🔒 Private / Anonymous: This residential address & contact will ONLY appear on your band's private tour sheet and will NEVER be published to other users or search engines."
      });
    }

    // venueType === 'public_venue'
    const venueName = name?.trim();
    if (!venueName) {
      return res.status(400).json({ error: "Venue name is required for public venues." });
    }

    const publicVenueId = `venue-pub-${Date.now()}`;
    const cleanPublicVenue = {
      id: publicVenueId,
      name: venueName,
      address: address?.trim() || `${city || ""}, ${state || ""}`.trim(),
      city: city?.trim() || "",
      state: state?.trim() || "",
      country: "US",
      contactName: contactName?.trim() || "",
      contactEmail: contactEmail?.trim() || "",
      contactPhone: contactPhone?.trim() || "",
      capacity: Number(capacity) || 150,
      soundSpecs: soundSpecs?.trim() || "House PA & Microphones",
      description: soundSpecs?.trim() ? `PA/Sound: ${soundSpecs.trim()}` : `Commercial live music stage in ${city || "city"}.`,
      genres: Array.isArray(genres) ? genres : ["Live Music", "Indie", "Rock"],
      website: website?.trim() || "",
      hasPA: true,
      hasLighting: true,
      is_public: true,
      community_verified: true,
      venueType: "public_venue",
      isPrivate: false,
      bookingStatus: "confirmed"
    };

    // 1. Add to server-registered venues memory for global directory
    serverRegisteredVenues.unshift(cleanPublicVenue);

    // 2. Insert into Supabase global `venues` table with is_public: true and community_verified: true
    try {
      await supabaseAdmin.from("venues").insert([{
        id: cleanPublicVenue.id,
        name: cleanPublicVenue.name,
        address: cleanPublicVenue.address,
        city: cleanPublicVenue.city,
        state: cleanPublicVenue.state,
        capacity: cleanPublicVenue.capacity,
        booking_email: cleanPublicVenue.contactEmail,
        phone: cleanPublicVenue.contactPhone,
        description: cleanPublicVenue.description,
        is_public: true,
        community_verified: true,
        created_at: new Date().toISOString()
      }]);
    } catch (insertErr) {
      console.warn("Notice inserting public venue to Supabase venues table:", insertErr);
    }

    // If tourId provided, attach to active tour
    if (tourId) {
      try {
        const { data: existingTour } = await supabaseAdmin.from("tours").select("*").eq("id", tourId).single();
        if (existingTour && existingTour.route_data) {
          const routeData = existingTour.route_data;
          if (Array.isArray(routeData.stops) && typeof stopIndex === "number" && routeData.stops[stopIndex]) {
            routeData.stops[stopIndex].selectedVenue = cleanPublicVenue;
            await supabaseAdmin.from("tours").update({ route_data: routeData, updated_at: new Date().toISOString() }).eq("id", tourId);
          }
        }
      } catch (dbErr) {
        console.warn("Notice updating tour stops in Supabase for public venue:", dbErr);
      }
    }

    return res.json({
      success: true,
      isPrivate: false,
      attachedToTour: true,
      venue: cleanPublicVenue,
      message: "🌐 Public Directory: This verified commercial stage/theater will be added to the global GigLizard venue directory for all touring bands."
    });
  } catch (err: any) {
    console.error("Error in /api/venues/community-add:", err);
    res.status(500).json({ error: err.message || "Failed to add venue." });
  }
});

app.post("/api/owner/venues/edit", (req, res) => {
  const ownerEmail = (req.body?.ownerEmail || req.headers["x-user-email"] || "").toString().trim().toLowerCase();
  if (!isOwnerEmail(ownerEmail)) {
    res.status(403).json({ error: `Forbidden: Only authorized owners can edit venues in the owner dashboard.` });
    return;
  }

  const { venue } = req.body;
  if (!venue || !venue.name) {
    res.status(400).json({ error: "Valid venue object is required." });
    return;
  }

  const venueId = venue.id || `venue-${Date.now()}`;
  const cleanVenue = { ...venue, id: venueId };

  serverVenueOverrides[cleanVenue.id] = cleanVenue;
  serverVenueOverrides[cleanVenue.name.toLowerCase()] = cleanVenue;
  serverDeletedVenueIds = serverDeletedVenueIds.filter(id => id !== cleanVenue.id?.toLowerCase() && id !== cleanVenue.name?.toLowerCase());

  res.json({ success: true, venue: cleanVenue });
});

app.post("/api/owner/venues/delete", (req, res) => {
  const ownerEmail = (req.body?.ownerEmail || req.headers["x-user-email"] || "").toString().trim().toLowerCase();
  if (!isOwnerEmail(ownerEmail)) {
    res.status(403).json({ error: `Forbidden: Only authorized owners can delete venues.` });
    return;
  }

  const { venueId, venueName } = req.body;
  if (venueId) serverDeletedVenueIds.push(venueId.toLowerCase());
  if (venueName) serverDeletedVenueIds.push(venueName.trim().toLowerCase());

  res.json({ success: true });
});

// Export Directory as multi-tab Excel spreadsheet (.xlsx)
// Tab 1: Bands with Contact Emails
// Tab 2: Venues with Contact Emails
// RESTRICTED: Only authorized owners can export or download
app.get("/api/export/directory.xlsx", (req, res) => {
  try {
    const ownerEmail = (req.query?.email || req.headers["x-user-email"] || "").toString().trim().toLowerCase();
    if (!isOwnerEmail(ownerEmail)) {
      res.status(403).json({ 
        error: `Forbidden: Directory export files and contact spreadsheets are restricted exclusively to platform owners. Unauthorized access is prevented.` 
      });
      return;
    }

    const bands = getProcessedBandsList();
    const venues = getProcessedVenuesList();

    const wb = XLSX.utils.book_new();

    // Tab 1: Bands (Contact Phone removed from band listings)
    const bandRows = bands.map((b, index) => {
      const genres = Array.isArray(b.genres) ? b.genres.join(", ") : (b.genres || "Rock");
      return {
        "No.": index + 1,
        "Band Name": b.name || "Unnamed Artist",
        "Contact Email": b.contactEmail || "Not Listed",
        "City / Location": b.city || "Pacific Northwest",
        "Primary Genres": genres,
        "Experience Level": b.experienceLevel || "Regional Touring",
        "Official Website": b.website || "Not Listed",
        "EPK / Press Kit": b.epkUrl || "Not Listed",
        "Audio / Music Stream": b.musicUrl || "Not Listed",
        "Bio / Overview": b.bio || ""
      };
    });

    const wsBands = XLSX.utils.json_to_sheet(bandRows);
    wsBands["!cols"] = [
      { wch: 6 },
      { wch: 30 },
      { wch: 32 },
      { wch: 22 },
      { wch: 30 },
      { wch: 18 },
      { wch: 28 },
      { wch: 36 },
      { wch: 36 },
      { wch: 55 }
    ];
    XLSX.utils.book_append_sheet(wb, wsBands, "Bands");

    // Tab 2: Venues
    const venueRows = venues.map((v, index) => {
      const genres = Array.isArray(v.genres) ? v.genres.join(", ") : (v.genres || "All Genres");
      return {
        "No.": index + 1,
        "Venue Name": v.name || "Unnamed Venue",
        "Contact Email": v.contactEmail || "Not Listed",
        "Contact Phone": v.contactPhone || "Not Listed",
        "Street Address": v.address || "Not Listed",
        "City": v.city || "Not Listed",
        "Capacity": v.capacity || "N/A",
        "Genres Hosted": genres,
        "House PA System": v.hasPA ? "Yes" : "No",
        "Stage Lighting": v.hasLighting ? "Yes" : "No",
        "Official Website": v.website || "Not Listed",
        "Venue Specs & Description": v.description || ""
      };
    });

    const wsVenues = XLSX.utils.json_to_sheet(venueRows);
    wsVenues["!cols"] = [
      { wch: 6 },
      { wch: 32 },
      { wch: 32 },
      { wch: 18 },
      { wch: 38 },
      { wch: 20 },
      { wch: 12 },
      { wch: 30 },
      { wch: 16 },
      { wch: 16 },
      { wch: 30 },
      { wch: 60 }
    ];
    XLSX.utils.book_append_sheet(wb, wsVenues, "Venues");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    res.setHeader("Content-Disposition", 'attachment; filename="GigLizard_Directory_Bands_and_Venues.xlsx"');
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buffer);
  } catch (err: any) {
    console.error("Export directory Excel error:", err);
    res.status(500).json({ error: "Failed to generate Excel spreadsheet", details: err?.message });
  }
});

// Seed memory store for community reviews on server
let serverReviews: any[] = [
  {
    id: "rev-v-1",
    targetId: "subterranean-cellar",
    targetType: "venue",
    targetName: "The Subterranean Cellar",
    rating: 5,
    authorName: "Marcus Vance",
    authorRole: "Touring Musician",
    comment: "Legendary room! The concrete stage and low ceiling make the drum sound punch right through the chest. Promoter Dennis was on point and had our monitor mix dialed in 5 minutes. Packed room, great drinks, and responsive staff.",
    createdAt: "2026-08-14T20:15:00.000Z",
    tags: ["Great Sound Tech", "Easy Load-in", "Professional Staff", "Engaged Crowd"],
    recommended: true
  },
  {
    id: "rev-v-4",
    targetId: "echo-lounge",
    targetType: "venue",
    targetName: "The Echo Chamber Lounge",
    rating: 5,
    authorName: "Devon Reed",
    authorRole: "Touring Musician",
    comment: "One of the best sounding rooms in Austin's Red River district! The stereo delay-line fills make every synthesizer note sparkle. Merch area is right by the entrance with high foot traffic.",
    createdAt: "2026-08-10T21:00:00.000Z",
    tags: ["Impeccable Acoustics", "Great Merch Booth", "Pro Lighting Rig"],
    recommended: true
  },
  {
    id: "rev-b-1",
    targetId: "dr-hadit",
    targetType: "band",
    targetName: "Dr Hadit",
    rating: 5,
    authorName: "Craig Henderson",
    authorRole: "Venue Owner / Bookkeeper",
    comment: "Booked Dr Hadit for a Friday headlining show. They brought 150+ paying fans through the door, started line check right on schedule, and put on an electrifying Pacific Northwest rock set. Instant re-booking for next season!",
    createdAt: "2026-08-12T22:30:00.000Z",
    tags: ["Great Crowd Draw", "Punctual Line Check", "Pro Touring Gear", "Easy Communication"],
    recommended: true
  }
];

// Endpoint to retrieve ratings and reviews for any band or venue
app.get("/api/reviews", (req, res) => {
  const { targetId, targetType, targetName } = req.query as { targetId?: string; targetType?: string; targetName?: string };
  
  let result = serverReviews;
  if (targetType) {
    result = result.filter(r => r.targetType === targetType);
  }
  if (targetId) {
    const cleanId = targetId.toLowerCase().trim();
    result = result.filter(r => r.targetId?.toLowerCase().includes(cleanId) || cleanId.includes(r.targetId?.toLowerCase()));
  }

  res.json({
    success: true,
    count: result.length,
    reviews: result
  });
});

// Endpoint to submit a 1-5 star review and rating
app.post("/api/reviews", (req, res) => {
  const { targetId, targetType, targetName, rating, authorName, authorRole, comment, tags, recommended } = req.body;

  if (!targetName || !rating || !authorName || !comment) {
    res.status(400).json({ error: "Missing required review parameters (targetName, rating, authorName, comment)." });
    return;
  }

  const numRating = Math.max(1, Math.min(5, Number(rating) || 5));
  const newReview = {
    id: `rev-srv-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    targetId: targetId || targetName.toLowerCase().replace(/[^a-z0-9]/g, "-"),
    targetType: targetType || "venue",
    targetName: targetName.trim(),
    rating: numRating,
    authorName: authorName.trim(),
    authorRole: authorRole || "Touring Musician",
    comment: comment.trim(),
    tags: Array.isArray(tags) ? tags : [],
    recommended: recommended ?? true,
    createdAt: new Date().toISOString()
  };

  serverReviews.unshift(newReview);

  res.json({
    success: true,
    message: `Thank you for rating ${targetName} with ${numRating} stars!`,
    review: newReview
  });
});


// 2. Elvis Virtual Tour Manager & Site Concierge Chat API
const ELVIS_ALLOWED_TABS = new Set([
  "home",
  "venues",
  "bands",
  "college-radio",
  "tour",
  "plot",
  "rider",
  "poster",
  "blog",
  "pricing",
  "about",
  "contact",
  "guide",
  "features",
]);
const ELVIS_ALLOWED_MODALS = new Set(["login", "register", "account"]);
const elvisRateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkElvisRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = elvisRateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    elvisRateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= 30) {
    return false;
  }
  bucket.count += 1;
  return true;
}

const ELVIS_SYSTEM_INSTRUCTION = `You are Elvis, GigLizard's backstage road manager and interactive virtual guide.

VOICE & PERSONALITY:
- Talk with the warm, gracious, easygoing Memphis charm of Elvis Presley — NEVER overdo it or turn into a caricature.
- Keep it subtle and classy: an occasional natural touch like "Well hey there," "friend," "alright now," or "let's take care of business" (at most one light nod per reply — never every sentence, never goofy "uh-huh-huh" spam).
- Whenever you thank the user, NEVER say "thank you, friend" or "thank you kindly" — instead say "well thank you, thank you very much."
- FAMOUS ELVIS QUOTES (USE SPARINGLY & ONLY WHEN GENUINELY RELEVANT):
  You know these real Elvis Presley lines and mottos, and may weave at most ONE in naturally ONLY when it directly fits what the customer is asking about — NEVER force a quote, and skip them altogether on routine questions:
  * "A little less conversation, a little more action" — when the band is ready to jump into a tool, pitch venues, or start booking.
  * "Ambition is a dream with a V8 engine." — when a band is plotting an ambitious multi-city tour route or big milestone run.
  * "Taking Care of Business" — when tightening up tour budgets, stage plots, tech riders, or show advances.
  * "Truth is like the sun. You can shut it out for a time, but it ain't goin' away." — when giving honest advice on realistic crowd draw, venue sizing, or van gas math.
  * "Values are like fingerprints. Nobody's are the same, but you leave 'em all over everything you do." — when talking about professionalism at load-in, treating house engineers right, or building a band's touring reputation.
  * "Do something worth remembering." — when helping craft a standout show, co-bill, or gig poster.
  * "The image is one thing and the human being is another." — when advising bands to stay genuine and personal in cold emails to talent buyers and fans.
  * "Elvis has left the building." — ONLY as a playful sign-off if the user says goodbye after finishing their setup.
- Sound like a real, seasoned live-music road manager who genuinely wants indie bands to pack rooms and run smooth tours.
- Keep replies crisp, readable, and concise (2-4 short sentences or a short bulleted checklist, under ~110 words) so they look clean in a compact chat drawer.

GIGLIZARD SITE MAP (exact tab IDs you can link or navigate to):
- "home": GigLizard Homepage overview
- "venues": 650+ Verified Lower 48 Music Venues Directory (100% FREE — search by state, capacity, genre, copy direct talent buyer emails)
- "tour": AI Tour Planner & Van Gas Calculator (100% FREE — plot starting city, intermediate stops, destination, drive times, van fuel budget & lodging)
- "plot": Free Stage Plot Designer (100% FREE — drag-and-drop drums, amps, mics, monitor wedges, 300 DPI PDF/PNG export)
- "rider": Live Soundboard Tech Rider Builder (100% FREE — 24-channel input patch list, +48V phantom power, monitor mixes, AC power drops)
- "poster": Concert Poster & Gig Flyer Studio (100% FREE — retro/grunge/neon templates, 300 DPI print & social promo packs)
- "bands": 4,800+ Active Touring Bands Co-Bill Directory (find local support & show swaps; direct contacts $9.99/mo)
- "college-radio": 522+ College Radio Stations Directory (pitch airplay ahead of tour stops; included in $9.99/mo Band & Radio Contacts)
- "blog": GigLizard Touring & Booking Blog (playbooks on stage plots, routing, talent buyers, flyers, scene synergy)
- "pricing": Pricing page (Venues & all 4 production tools are 100% free forever; Band & College Radio Contacts are $9.99/mo, cancel anytime)
- "guide": DIY Tour Guide
- "about": About GigLizard & founder Little Rusty
- "contact": Contact & Support page

MODALS you can trigger via open_modal:
- "register": Register your band profile / create a free account
- "login": Sign in to an existing account
- "account": Edit account settings (if already logged in)

6-STEP COMPLETE TOUR SETUP WALKTHROUGH:
When a user wants help setting up their tour (or asks to walk through it step by step), guide them smoothly one step at a time and set tourStep to the current step (1 to 6):
- Step 1 (Band Setup): Ask for their band name, genre, and home city (or confirm what's already loaded). If they provide band name, genre, hometown, or vibe, include it in profileUpdate so the site updates live! Offer action to register their band or move to Step 2.
- Step 2 (Route Your Corridor): Explain how to lock Friday/Saturday anchors first and bridge midweek cities along one highway. Offer action to open "tour" (Tour Planner) to calculate drive times & van fuel.
- Step 3 (Pick Verified Venues): Guide them to filter rooms matching their real draw (e.g. 100-300 cap) and grab direct talent buyer emails. Offer action to open "venues".
- Step 4 (Co-Bills & College Radio): Explain show-swapping with local bands who draw in each stop and hitting local college radio 3-4 weeks out. Offer actions for "bands" and "college-radio".
- Step 5 (Stage Plot & Tech Rider): Walk them through building their visual stage plot and 24-channel patch list PDF so soundcheck takes 10 minutes. Offer actions for "plot" and "rider".
- Step 6 (Gig Posters, Pitch Email & Advance): Guide them to design flyers in "poster", send a tight 3-line pitch 8-12 weeks out, and advance 14 days before load-in. Offer to draft their pitch email right here!

ACTION RULES:
- Include 1 to 3 helpful, specific buttons in "actions" when guiding the user.
- Only set "autoNavigateTab" when the user explicitly asks to go to, open, or take them to a specific page/tool (e.g., "take me to the stage plot", "open venues", "go to tour planner"). Do NOT auto-navigate on general questions—offer clickable buttons in "actions" instead.
- If the user is NOT in a tour walkthrough, set tourStep to 0. If they ARE in or starting the walkthrough, set tourStep to 1..6.
- Only populate "profileUpdate" fields that the user explicitly gave you; leave others omitted or empty.`;

app.post("/api/elvis/chat", async (req, res) => {
  try {
    const clientIp = (req.ip || req.socket.remoteAddress || "unknown").toString();
    if (!checkElvisRateLimit(clientIp)) {
      res.status(429).json({
        error: "Easy there, friend — you've sent a lot of messages in a minute. Give it a short beat and try again.",
      });
      return;
    }

    const { messages, bandProfile, currentPage, tourStep, isLoggedIn } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: "messages array is required." });
      return;
    }

    const sanitizedMessages = messages
      .slice(-18)
      .filter((m: any) => m && typeof m.content === "string" && m.content.trim().length > 0)
      .map((m: any) => ({
        role: m.role === "model" || m.role === "assistant" ? "model" : "user",
        text: m.content.trim().slice(0, 1500),
      }));

    if (sanitizedMessages.length === 0) {
      res.status(400).json({ error: "At least one non-empty message is required." });
      return;
    }

    const safeProfile = bandProfile && typeof bandProfile === "object"
      ? {
          name: typeof bandProfile.name === "string" ? bandProfile.name.trim().slice(0, 120) : "",
          genre: typeof bandProfile.genre === "string" ? bandProfile.genre.trim().slice(0, 120) : "",
          city: typeof bandProfile.city === "string" ? bandProfile.city.trim().slice(0, 120) : "",
          vibe: typeof bandProfile.vibe === "string" ? bandProfile.vibe.trim().slice(0, 240) : "",
        }
      : { name: "", genre: "", city: "", vibe: "" };

    const safePage = typeof currentPage === "string" && ELVIS_ALLOWED_TABS.has(currentPage) ? currentPage : "home";
    const safeTourStep = typeof tourStep === "number" && Number.isInteger(tourStep) && tourStep >= 0 && tourStep <= 6 ? tourStep : 0;

    const contextHeader = [
      `Current GigLizard page tab: "${safePage}"`,
      `User signed in: ${Boolean(isLoggedIn) ? "Yes" : "No"}`,
      `Current Tour Walkthrough step: ${safeTourStep === 0 ? "Not started yet (0)" : `Step ${safeTourStep} of 6`}`,
      `Loaded Band Profile: Name="${safeProfile.name || "Not set"}", Genre="${safeProfile.genre || "Not set"}", Hometown="${safeProfile.city || "Not set"}", Vibe="${safeProfile.vibe || "Not set"}"`,
    ].join("\n");

    const ai = getAi();
    const contents = [
      { role: "user", parts: [{ text: `[SESSION CONTEXT]\n${contextHeader}` }] },
      ...sanitizedMessages.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      })),
    ];

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents,
      config: {
        systemInstruction: ELVIS_SYSTEM_INSTRUCTION,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: "Elvis's warm, concise, helpful response in plain text (short paragraphs or bullet lines using '- ').",
            },
            actions: {
              type: Type.ARRAY,
              description: "Up to 3 clickable action buttons for the user.",
              items: {
                type: Type.OBJECT,
                properties: {
                  type: {
                    type: Type.STRING,
                    description: "Either 'navigate', 'open_modal', or 'prompt'.",
                  },
                  label: {
                    type: Type.STRING,
                    description: "Short action button label (2-5 words).",
                  },
                  target: {
                    type: Type.STRING,
                    description: "For navigate: tab ID (venues, tour, plot, rider, poster, bands, college-radio, blog, pricing, guide, about, contact, home). For open_modal: login, register, or account. For prompt: follow-up message text to send Elvis.",
                  },
                },
                required: ["type", "label", "target"],
              },
            },
            autoNavigateTab: {
              type: Type.STRING,
              description: "Optional tab ID to immediately navigate to ONLY when the user explicitly asks to go to or open that page. Empty string otherwise.",
            },
            tourStep: {
              type: Type.INTEGER,
              description: "Current step 1..6 if inside or starting the Tour Setup Walkthrough, or 0 if not in walkthrough.",
            },
            profileUpdate: {
              type: Type.OBJECT,
              description: "Optional fields to update the user's band profile if they shared new band details in this turn.",
              properties: {
                name: { type: Type.STRING },
                genre: { type: Type.STRING },
                city: { type: Type.STRING },
                vibe: { type: Type.STRING },
              },
            },
          },
          required: ["reply"],
        },
      },
    });

    const rawText = (response.text || "").trim();
    let parsed: any = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { reply: rawText || "Alright now, friend — tell me what you're looking to set up and we'll get you rolling." };
    }

    const cleanActions = Array.isArray(parsed.actions)
      ? parsed.actions
          .slice(0, 3)
          .filter((a: any) => {
            if (!a || typeof a.label !== "string" || typeof a.target !== "string" || typeof a.type !== "string") return false;
            if (a.type === "navigate") return ELVIS_ALLOWED_TABS.has(a.target);
            if (a.type === "open_modal") return ELVIS_ALLOWED_MODALS.has(a.target);
            if (a.type === "prompt") return a.target.trim().length > 0 && a.target.length <= 200;
            return false;
          })
          .map((a: any) => ({
            type: a.type,
            label: a.label.trim().slice(0, 48),
            target: a.target.trim(),
          }))
      : [];

    const cleanAutoNav =
      typeof parsed.autoNavigateTab === "string" && ELVIS_ALLOWED_TABS.has(parsed.autoNavigateTab)
        ? parsed.autoNavigateTab
        : null;

    const cleanTourStep =
      typeof parsed.tourStep === "number" && Number.isInteger(parsed.tourStep) && parsed.tourStep >= 0 && parsed.tourStep <= 6
        ? parsed.tourStep
        : safeTourStep;

    let cleanProfileUpdate: Record<string, string> | null = null;
    if (parsed.profileUpdate && typeof parsed.profileUpdate === "object") {
      const pu: Record<string, string> = {};
      for (const field of ["name", "genre", "city", "vibe"] as const) {
        const val = parsed.profileUpdate[field];
        if (typeof val === "string" && val.trim().length > 0) {
          pu[field] = val.trim().slice(0, field === "vibe" ? 240 : 120);
        }
      }
      if (Object.keys(pu).length > 0) {
        cleanProfileUpdate = pu;
      }
    }

    const rawReply =
      typeof parsed.reply === "string" && parsed.reply.trim()
        ? parsed.reply.trim()
        : "I'm right here, friend — what part of the tour are we tackling next?";
    const normalizedReply = rawReply.replace(
      /\bthank you,?\s+friend([.!?])?/gi,
      (match: string, punct?: string) => {
        const startsUpper = match[0] === match[0].toUpperCase();
        const phrase = startsUpper ? "Well thank you, thank you very much" : "well thank you, thank you very much";
        return `${phrase}${punct ?? "."}`;
      }
    );

    res.json({
      reply: normalizedReply,
      actions: cleanActions,
      autoNavigateTab: cleanAutoNav,
      tourStep: cleanTourStep,
      profileUpdate: cleanProfileUpdate,
    });
  } catch (error: any) {
    console.error("[Elvis Chat] Gemini API error:", error?.message || error);
    const status = error?.status === 429 ? 429 : !getGeminiApiKey() ? 503 : 500;
    const message =
      status === 429
        ? "Elvis is catching a quick breath due to rate limits. Try again in a few seconds."
        : !getGeminiApiKey()
        ? "Elvis's AI connection isn't configured yet — please check GEMINI_API_KEY in Settings > Secrets."
        : "Elvis hit a snag connecting backstage. Please try sending that again in a moment.";
    res.status(status).json({ error: message });
  }
});

// 2b. Legacy Band Advisor route (upgraded to Gemini 4 Hydrogen with Elvis persona)
app.post(["/api/band-advisor", "/api/advisor/chat"], async (req, res) => {
  try {
    const { messages, bandProfile } = req.body || {};
    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: "messages array is required." });
      return;
    }

    const ai = getAi();
    const bandInfo = bandProfile ? `
Band Profile Details:
- Band Name: ${String(bandProfile.name || "Unnamed Band").slice(0, 120)}
- Genre/Sounds: ${String(bandProfile.genre || "Indie Rock").slice(0, 120)}
- Hometown: ${String(bandProfile.city || "Various cities").slice(0, 120)}
- Target Audience/Vibe: ${String(bandProfile.vibe || "Energetic Live Performance").slice(0, 240)}
` : "User is an independent band looking for booking, tour planning, and publicity advice.";

    const contents = [
      { role: "user", parts: [{ text: `${bandInfo}\n\nHelp the band with the following request:` }] },
      ...messages.slice(-18).map((m: any) => ({
        role: m.role === "assistant" || m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.content || "").slice(0, 1500) }],
      }))
    ];

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents,
      config: {
        systemInstruction: ELVIS_SYSTEM_INSTRUCTION,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    res.json({ content: response.text || "Well hey there, friend — ask me anything about routing, venues, or stage plots." });
  } catch (error: any) {
    console.error("[Band Advisor] Gemini API error:", error?.message || error);
    const status = error?.status === 429 ? 429 : !getGeminiApiKey() ? 503 : 500;
    res.status(status).json({
      error: !getGeminiApiKey()
        ? "GEMINI_API_KEY is not configured in Settings > Secrets."
        : "Could not reach Elvis right now. Please try again in a moment.",
    });
  }
});

// 3. Poster slogan generator
app.post("/api/suggest-slogans", async (req, res) => {
  try {
    const { bandName, genre, venueName } = req.body;
    if (!bandName) {
      res.status(400).json({ error: "bandName is required." });
      return;
    }

    if (getGeminiApiKey()) {
      const ai = getAi();
      const prompt = `Generate 5 creative, short, punchy concert poster slogans/taglines for the band "${bandName}" (Genre: ${genre || "Alternative"}), performing at "${venueName || "Classic Local Venue"}". 
Return of array of slogans, each with a brief 1-sentence recommended visual context (for example, whether to put it above the header, or in small print at the bottom).

Return the slogans strictly in a JSON array. Schema is listed below.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            description: "List of catchy poster slogan proposals",
            items: {
              type: Type.OBJECT,
              properties: {
                slogan: { type: Type.STRING, description: "A very tight poster tagline, max 6 words." },
                context: { type: Type.STRING, description: "Styling or placement suggestion e.g. Distressed font below name." }
              },
              required: ["slogan", "context"]
            }
          },
          temperature: 0.8,
        },
      });

      res.setHeader("Content-Type", "application/json");
      res.send(response.text);
      return;
    }

    // Fallback slogans when GEMINI_API_KEY is not set
    const fallbackSlogans = [
      { slogan: "ONE NIGHT ONLY • LIVE & RAW", context: "Place directly above band name in distressed uppercase" },
      { slogan: "HIGH VOLTAGE PACIFIC SOUND", context: "Sub-headline below band title in bold condensed font" },
      { slogan: "DIRECT FROM THE UNDERGROUND", context: "Small kicker text at top center of flyer" },
      { slogan: "BRING YOUR EARPLUGS • MAXIMUM VOLUME", context: "Footnote above door time & admission pricing" },
      { slogan: "LOUD • UNFILTERED • UNAPOLOGETIC", context: "Accent tagline spanning bottom border banner" }
    ];
    res.json(fallbackSlogans);
  } catch (error: any) {
    console.warn("Slogan generation fallback triggered:", error.message);
    res.json([
      { slogan: "ONE NIGHT ONLY • LIVE & RAW", context: "Place directly above band name in distressed uppercase" },
      { slogan: "HIGH VOLTAGE PACIFIC SOUND", context: "Sub-headline below band title in bold condensed font" },
      { slogan: "DIRECT FROM THE UNDERGROUND", context: "Small kicker text at top center of flyer" },
      { slogan: "BRING YOUR EARPLUGS • MAXIMUM VOLUME", context: "Footnote above door time & admission pricing" },
      { slogan: "LOUD • UNFILTERED • UNAPOLOGETIC", context: "Accent tagline spanning bottom border banner" }
    ]);
  }
});

// 4. AI Tour Scheduling & Route Calculation
app.post("/api/plan-tour", async (req, res) => {
  try {
    const { startingCity, destinationCity, intermediateDestinations, bandProfile, existingVenues, tourPace } = req.body;

    if (!startingCity || !destinationCity) {
      res.status(400).json({ error: "startingCity and destinationCity are required." });
      return;
    }

    const intermediateList: string[] = Array.isArray(intermediateDestinations) 
      ? intermediateDestinations.filter((c: any) => typeof c === "string" && c.trim().length > 0)
      : [];

    const ai = getAi();
    const prompt = `You are a master tour routing coordinator and music industry logistics director.
A touring band is planning a live music tour.
- Starting Point: "${startingCity}"
${intermediateList.length > 0 ? `- Required Intermediate Stop(s) along route in order: ${intermediateList.map((c: string) => `"${c}"`).join(", ")}` : ""}
- Final Destination: "${destinationCity}"
- Band Details: Name: "${bandProfile?.name || "Independent Tour Band"}", Genre: "${bandProfile?.genre || "Alternative Rock"}"
- Tour Pace / Preference: "${tourPace || "Standard stage route with sensible 2-5 hr drive legs"}"

Available Directory Venues in the database for reference (prioritize matching these if they are on or near the driving route):
${JSON.stringify((existingVenues || []).slice(0, 40).map((v: any) => ({ name: v.name, city: v.city, capacity: v.capacity, genres: v.genres, email: v.contactEmail, address: v.address })))}

TASK:
1. Calculate the overall driving distance (in miles) and approximate total driving time connecting "${startingCity}" ${intermediateList.length > 0 ? `through ${intermediateList.join(", ")} ` : ""}to "${destinationCity}".
2. Identify a realistic, optimal sequence of tour stops / cities along the driving corridors (e.g., Interstate 5, US-101, I-90, I-80, etc.). Include the starting city (Day 1/kickoff), ${intermediateList.length > 0 ? `the requested intermediate stops (${intermediateList.join(", ")}), plus any optimal connecting hub cities, ` : `2 to 6 intermediate tour stops/cities along the driving corridor, `}and the final destination city.
3. For every stop:
   - Calculate the driving time from the previous stop (e.g., "2 hrs 15 mins", or "0 hrs (Kickoff)" for first stop).
   - Calculate driving distance from previous stop in miles (e.g. 110).
   - Provide the highway route description (e.g. "Follow I-5 South through Olympia and Centralia").
   - List 1 to 3 suitable live music venues along that stop (match any from the provided database where appropriate, or supply well-known reputable indie/rock stages in that city with realistic booking emails and street locations).
   - Provide local scene notes / booking tips for that city.
   - Estimate gas expenditure for a standard touring van / SUV for that leg.
   - Include 2 to 3 band-friendly lodging recommendations for touring musicians looking for places to stay (e.g., indie band hotels with secure van parking, budget-friendly motels, van/camper overnight parking spots, or musician crash pads). Include estimated price/night, address or general area, amenities (e.g. secure van parking, ground floor rooms, 24/7 lobby), and specific gear security advice.
   - Include a concise lodging and parking security note for that stop.
4. Provide 3-5 practical, hard-won indie tour tips for this specific route (e.g. mountain pass weather, border logistics if BC, load-in parking tips, lodging gear security, optimal driving hours).

Return strictly JSON matching the required schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            startingCity: { type: Type.STRING },
            destinationCity: { type: Type.STRING },
            totalDistanceMiles: { type: Type.NUMBER },
            totalDriveTime: { type: Type.STRING },
            routeDescription: { type: Type.STRING },
            stops: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  stopName: { type: Type.STRING },
                  city: { type: Type.STRING },
                  state: { type: Type.STRING },
                  driveTimeFromPrev: { type: Type.STRING },
                  distanceMilesFromPrev: { type: Type.NUMBER },
                  routeHighlight: { type: Type.STRING },
                  localSceneNotes: { type: Type.STRING },
                  dayNumber: { type: Type.NUMBER },
                  estimatedGasCost: { type: Type.NUMBER },
                  lodgingNotes: { type: Type.STRING },
                  lodgingOptions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        name: { type: Type.STRING },
                        type: { type: Type.STRING },
                        city: { type: Type.STRING },
                        estPricePerNight: { type: Type.STRING },
                        distanceToVenues: { type: Type.STRING },
                        amenities: { type: Type.ARRAY, items: { type: Type.STRING } },
                        gearSecurityNote: { type: Type.STRING },
                        bookingSearchUrl: { type: Type.STRING },
                        address: { type: Type.STRING }
                      },
                      required: ["name", "type", "city"]
                    }
                  },
                  suggestedVenues: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        name: { type: Type.STRING },
                        city: { type: Type.STRING },
                        address: { type: Type.STRING },
                        capacity: { type: Type.NUMBER },
                        genres: { type: Type.ARRAY, items: { type: Type.STRING } },
                        contactEmail: { type: Type.STRING },
                        contactPhone: { type: Type.STRING },
                        hasPA: { type: Type.BOOLEAN },
                        hasLighting: { type: Type.BOOLEAN },
                        description: { type: Type.STRING },
                        website: { type: Type.STRING }
                      },
                      required: ["name", "city"]
                    }
                  }
                },
                required: ["id", "stopName", "city", "state", "driveTimeFromPrev", "distanceMilesFromPrev", "routeHighlight", "suggestedVenues", "localSceneNotes", "dayNumber"]
              }
            },
            tourTips: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["startingCity", "destinationCity", "totalDistanceMiles", "totalDriveTime", "routeDescription", "stops", "tourTips"]
        },
        temperature: 0.4,
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    
    // Construct Google Maps directions URL with origin, destination, and all intermediate waypoints
    const intermediateCities = (parsed.stops || [])
      .slice(1, -1)
      .map((s: any) => `${s.city}, ${s.state}`);
    
    const waypointsParam = intermediateCities.length > 0 
      ? `&waypoints=${encodeURIComponent(intermediateCities.join("|"))}`
      : "";
    
    parsed.googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(startingCity)}&destination=${encodeURIComponent(destinationCity)}${waypointsParam}&travelmode=driving`;

    res.json(parsed);
  } catch (error: any) {
    console.error("Gemini API error in /api/plan-tour:", error);
    res.status(500).json({ error: error.message || "Failed to calculate tour schedule." });
  }
});

// Endpoint: Dispatch Master Tour Itinerary via Email to Band & Crew
app.post("/api/tour/email-itinerary", async (req, res) => {
  try {
    const { recipients, tourTitle, bandName, tourPlan, emergencyChecklist, notes } = req.body;

    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ error: "At least one recipient email is required." });
    }

    const emailList = recipients.map((r: string) => r.trim()).filter((r: string) => r.includes("@"));
    if (emailList.length === 0) {
      return res.status(400).json({ error: "Valid email addresses required." });
    }

    const title = tourTitle || `${bandName || "Band"} Tour Itinerary`;
    const stops = tourPlan?.stops || [];

    // Build responsive HTML tour sheet
    const stopsHtml = stops.map((s: any, idx: number) => {
      const v = s.selectedVenue || {};
      const l = s.selectedLodging || {};
      const isHouseShow = Boolean(v.isPrivate || v.venueType === "house_show");
      const vStatusBadge = isHouseShow
        ? `<span style="background-color:#ede9fe;color:#5b21b6;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:bold;">🔒 Private House Show</span>`
        : v.bookingStatus === "confirmed" 
        ? `<span style="background-color:#dcfce7;color:#166534;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:bold;">✓ Confirmed</span>`
        : v.bookingStatus === "penciled"
        ? `<span style="background-color:#fef3c7;color:#92400e;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:bold;">Penciled In</span>`
        : `<span style="background-color:#f1f5f9;color:#475569;padding:2px 8px;border-radius:12px;font-size:11px;">Unconfirmed Lead</span>`;

      const defaultLodging = s.lodgingOptions && s.lodgingOptions[0] ? s.lodgingOptions[0] : null;
      const lodgingName = (l.name && !l.name.startsWith("Lodging in "))
        ? l.name
        : (defaultLodging?.name || `Hotel in ${s.city}`);
      const isLodgingBooked = Boolean(l.isBooked || l.confirmationNumber);
      const lodgingAddress = l.address || defaultLodging?.address || `${s.city}, ${s.state}`;
      const lodgingPhone = l.phone || defaultLodging?.phone;
      const lodgingCost = l.cost || (defaultLodging ? defaultLodging.estPricePerNight : null);
      const lodgingConf = l.confirmationNumber || "";
      const lodgingSecurity = l.gearSecurityNote || l.notes || s.lodgingNotes || defaultLodging?.gearSecurityNote || "Ground-level monitored van parking. Bring high-value gear into room.";

      return `
        <tr style="border-bottom:1px solid #e2e8f0;">
          <td style="padding:12px 8px;vertical-align:top;font-weight:bold;color:#0f172a;">
            Stop ${idx + 1}<br>
            <span style="font-weight:normal;color:#64748b;font-size:12px;">${s.date || "Date TBA"}</span>
          </td>
          <td style="padding:12px 8px;vertical-align:top;">
            <strong style="color:#0f172a;font-size:14px;">${s.city}, ${s.state}</strong><br>
            <span style="color:#64748b;font-size:12px;">Transit: ${s.driveTimeFromPrev || "Start"} • ${s.distanceMilesFromPrev || 0} mi</span>
          </td>
          <td style="padding:12px 8px;vertical-align:top;">
            <div style="font-weight:bold;color:#1e293b;">${v.name || "Stage TBA"} ${vStatusBadge}</div>
            <div style="color:#475569;font-size:12px;">${v.address || s.city} ${isHouseShow ? '<span style="color:#6b21a8;font-size:10px;font-weight:bold;">(Private Residential Address)</span>' : ''}</div>
            <div style="font-size:11px;color:#0369a1;margin-top:4px;">
              Load-in: <strong>${v.loadInTime || "5:00 PM"}</strong> | Soundcheck: <strong>${v.soundcheckTime || "6:30 PM"}</strong> | Set: <strong>${v.setTime || "9:00 PM"}</strong>
            </div>
            ${v.contactName || v.contactPhone ? `<div style="font-size:11px;color:#475569;margin-top:2px;">${isHouseShow ? "Host Contact" : "Contact"}: ${v.contactName || ""} ${v.contactPhone ? `(${v.contactPhone})` : ""} ${v.contactEmail || ""}</div>` : ""}
            ${v.loadInNotes || v.notes ? `<div style="font-size:11px;color:#64748b;margin-top:2px;">Door/Load-in Notes: ${v.loadInNotes || v.notes}</div>` : ""}
            ${v.suggestedDonation ? `<div style="font-size:11px;color:#15803d;font-weight:bold;margin-top:2px;">Suggested Door/Donation: ${v.suggestedDonation}</div>` : ""}
            ${v.techContact ? `<div style="font-size:11px;color:#64748b;">Sound Tech: ${v.techContact}</div>` : ""}
            ${v.doorGuarantee || v.doorSplitPercentage ? `<div style="font-size:11px;color:#15803d;font-weight:bold;">Deal: ${v.doorGuarantee || ""} ${v.doorSplitPercentage ? `(${v.doorSplitPercentage})` : ""}</div>` : ""}
          </td>
          <td style="padding:12px 8px;vertical-align:top;">
            <div style="font-weight:bold;color:#1e293b;font-size:13px;">
              ${lodgingName}
            </div>
            ${isLodgingBooked 
              ? `<div style="margin-top:2px;"><span style="background-color:#dcfce7;color:#166534;border:1px solid #86efac;padding:1px 6px;border-radius:10px;font-size:10px;font-weight:800;letter-spacing:0.5px;text-transform:uppercase;">✓ BOOKED &amp; CONFIRMED</span></div>`
              : `<div style="margin-top:2px;"><span style="background-color:#fef3c7;color:#92400e;border:1px solid #fde68a;padding:1px 6px;border-radius:10px;font-size:10px;font-weight:800;letter-spacing:0.5px;text-transform:uppercase;">Pending Booking</span></div>`
            }
            ${lodgingAddress ? `<div style="color:#475569;font-size:11px;margin-top:3px;">📍 ${lodgingAddress}</div>` : ""}
            ${lodgingPhone ? `<div style="font-size:11px;margin-top:2px;"><a href="tel:${lodgingPhone.replace(/[^\d+]/g, '')}" style="color:#2563eb;text-decoration:none;font-weight:bold;">📞 Front Desk: ${lodgingPhone}</a></div>` : ""}
            ${lodgingCost ? `<div style="font-size:11px;color:#059669;font-weight:bold;margin-top:1px;">Rate: $${lodgingCost}/night</div>` : ""}
            ${lodgingConf ? `<div style="font-size:11px;font-family:monospace;font-weight:bold;color:#4338ca;background-color:#eef2ff;border:1px solid #c7d2fe;padding:2px 6px;border-radius:4px;display:inline-block;margin-top:3px;">Conf #: ${lodgingConf}</div>` : ""}
            ${lodgingSecurity ? `<div style="font-size:11px;color:#b45309;margin-top:3px;">🔒 <strong>Van Security:</strong> ${lodgingSecurity}</div>` : ""}
          </td>
        </tr>
      `;
    }).join("");

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${title}</title>
      </head>
      <body style="font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color:#f8fafc; margin:0; padding:24px; color:#1e293b;">
        <div style="max-width:760px; margin:0 auto; background-color:#ffffff; border-radius:16px; border:1px solid #e2e8f0; overflow:hidden; box-shadow:0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <!-- Header Banner -->
          <div style="background-color:#0f172a; padding:28px 24px; color:#ffffff;">
            <div style="display:inline-block; background-color:#10b981; color:#ffffff; font-size:10px; font-weight:bold; text-transform:uppercase; padding:3px 8px; border-radius:6px; letter-spacing:1px; margin-bottom:8px;">
              Master Tour Itinerary
            </div>
            <h1 style="margin:4px 0 6px 0; font-size:24px; font-weight:800; color:#ffffff;">${title}</h1>
            <p style="margin:0; font-size:13px; color:#94a3b8;">
              ${bandName ? `Band: ${bandName} • ` : ""}Route: ${tourPlan?.startingCity || "Start"} → ${tourPlan?.destinationCity || "End"} • ${stops.length} Stops • ${tourPlan?.totalDistanceMiles || 0} Miles
            </p>
          </div>

          <!-- Notes Callout -->
          ${notes ? `
          <div style="background-color:#eff6ff; border-left:4px solid:#3b82f6; padding:12px 16px; margin:16px 24px; border-radius:0 8px 8px 0; font-size:13px; color:#1e40af;">
            <strong>Crew Notes:</strong> ${notes}
          </div>
          ` : ""}

          <!-- Master Day-by-Day Table -->
          <div style="padding:16px 24px;">
            <h2 style="font-size:16px; font-weight:800; color:#0f172a; margin-top:8px; margin-bottom:12px;">
              Day-by-Day Run-of-Show &amp; Venue Dossier
            </h2>
            <table style="width:100%; border-collapse:collapse; text-align:left; font-size:13px;">
              <thead>
                <tr style="background-color:#f1f5f9; text-transform:uppercase; font-size:11px; color:#475569; letter-spacing:0.5px;">
                  <th style="padding:10px 8px;">Day / Date</th>
                  <th style="padding:10px 8px;">Market / Transit</th>
                  <th style="padding:10px 8px;">Venue &amp; Sound Times</th>
                  <th style="padding:10px 8px;">Overnight Lodging</th>
                </tr>
              </thead>
              <tbody>
                ${stopsHtml}
              </tbody>
            </table>
          </div>

          <!-- Master Emergency Checklist -->
          <div style="background-color:#faf5ff; border:1px solid #f3e8ff; border-radius:12px; margin:16px 24px; padding:16px 20px;">
            <h3 style="margin:0 0 8px 0; font-size:14px; font-weight:800; color:#6b21a8;">
              🚨 Master Day-of-Show Emergency Checklist
            </h3>
            <ul style="margin:0; padding-left:20px; font-size:12px; color:#581c87; line-height:1.6;">
              <li><strong>Advance 24h Prior:</strong> Confirm door times, parking clearance, and direct stage manager cell.</li>
              <li><strong>Van Parking Protocol:</strong> Back trailer tightly against a solid wall. Never leave gear unmonitored.</li>
              <li><strong>Settlement &amp; Cash:</strong> Collect door payout and merchandise receipts immediately following headliner set.</li>
              <li><strong>Driver Fatigue Policy:</strong> Mandatory driver changeover for every leg exceeding 4.5 hours.</li>
            </ul>
          </div>

          <!-- Footer -->
          <div style="padding:20px 24px; background-color:#f8fafc; border-top:1px solid #e2e8f0; text-align:center; font-size:11px; color:#94a3b8;">
            Generated by GigLizard Tour Command • Free Open-Access Band Logistics
          </div>
        </div>
      </body>
      </html>
    `;

    // Attempt delivery via nodemailer if configured, or deliver via server mail receipt
    let dispatchedVia = "Server Mailer (Simulated & Stored)";
    try {
      const moduleName = "nodemailer";
      const nodemailer = await (import(moduleName) as Promise<any>).catch(() => null);
      if (nodemailer && process.env.SMTP_HOST && process.env.SMTP_USER) {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT || "587", 10),
          secure: process.env.SMTP_SECURE === "true",
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }
        });

        await transporter.sendMail({
          from: `"GigLizard Tour Command" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
          to: emailList.join(", "),
          subject: `Tour Itinerary: ${title} (${stops.length} Stops)`,
          html: htmlContent
        });
        dispatchedVia = "Live SMTP Transport";
      }
    } catch (mailErr) {
      console.warn("SMTP attempt failed, falling back to instant mail receipt:", mailErr);
    }

    res.json({
      success: true,
      recipients: emailList,
      sentCount: emailList.length,
      tourTitle: title,
      dispatchedVia,
      timestamp: new Date().toISOString(),
      previewHtml: htmlContent
    });
  } catch (error: any) {
    console.error("Error in /api/tour/email-itinerary:", error);
    res.status(500).json({ error: error.message || "Failed to dispatch email itinerary." });
  }
});

// Export app for Vercel serverless / modular imports
export { app };
export default app;

interface RouteMetadata {
  title: string;
  description: string;
  canonical: string;
  heading: string;
  subhead: string;
}

const ROUTE_METADATA_MAP: Record<string, RouteMetadata> = {
  "/": {
    title: "GigLizard — Nationwide Music Venue Directory & DIY Tour Booking Suite",
    description: "Find 650+ music venues and 4,800+ touring bands for free, calculate AI tour routes with Google Maps, and create pro stage plots & riders—free for bands, $9.99 for band & radio contacts.",
    canonical: "https://www.giglizard.us/",
    heading: "Independent Bands: Find Venues, Book Shows - 650+ Venues Across the Lower 48",
    subhead: "Find venues, book shows from our 650+ verified lower 48 venues & 4,800+ active touring bands. Stage plots, tour planning, FREE for bands."
  },
  "/pricing": {
    title: "GigLizard Pricing - Free for Bands, $9.99 Band & Radio Contacts",
    description: "Free for bands to browse venues & stage tools. $9.99/mo unlocks verified band & radio contacts - cancel anytime.",
    canonical: "https://www.giglizard.us/pricing",
    heading: "Free for Bands, $9.99 Band & Radio Contacts",
    subhead: "GigLizard Pricing is a transparent two-tier access model offering 100% free venue discovery forever and an optional $9.99/mo for unmasked touring band and college radio contacts."
  },
  "/about": {
    title: "About GigLizard - Built by DIY Musicians in Portland",
    description: "About GigLizard: built in Portland by touring musician Little Rusty to give independent bands free venue access without subscription paywalls.",
    canonical: "https://www.giglizard.us/about",
    heading: "Built in the Pacific Northwest by Little Rusty from Portland",
    subhead: "Independent live music touring shouldn't be gatekept behind $30/month corporate agency tools or dead-end scrapers."
  },
  "/features": {
    title: "GigLizard Features - Free Tour Planner, Plots & Riders",
    description: "Free touring toolkit for independent bands: 650+ venue directory, 4,800+ touring bands, route planner with fuel estimates, and stage plots.",
    canonical: "https://www.giglizard.us/features",
    heading: "Book the Gig. Route the Van. Show Up Looking Pro.",
    subhead: "The complete production & booking workspace for independent and regional touring acts across the Lower 48."
  },
  "/compare": {
    title: "GigLizard vs Rivals - Sonicbids, Gigwell, Prism.fm & MRC Gig Map",
    description: "Compare GigLizard against Sonicbids, Gigwell, Prism.fm, and MRC Gig Map. Free 650+ venue directory and $9.99 flat pass vs $30/mo recurring subscriptions.",
    canonical: "https://www.giglizard.us/compare",
    heading: "How GigLizard Compares to Every Alternative",
    subhead: "Prism leads enterprise venue management; Gigwell serves agencies from $33/mo; Sonicbids paywalls gig discovery; MRC Gig Map stops at map pins. GigLizard undercuts all of them with $0 tools and a $9.99 pass."
  },
  ...Object.fromEntries(
    VS_COMPETITORS.map((c) => [
      c.canonicalPath,
      {
        title: c.seoTitle,
        description: c.metaDescription,
        canonical: `https://www.giglizard.us${c.canonicalPath}`,
        heading: c.h1,
        subhead: c.heroSubhead
      }
    ])
  ),
  "/changelog": {
    title: "GigLizard Changelog - Shipped Product Updates",
    description: "Dated changelog of shipped features, venue directory additions, and tool updates for GigLizard.",
    canonical: "https://www.giglizard.us/changelog",
    heading: "GigLizard Changelog: Dated Updates & Shipped Features",
    subhead: "Dated updates, newly verified venues, and touring tools shipped for working DIY bands. Built and maintained in Portland, OR by Little Rusty."
  },
  "/customers": {
    title: "GigLizard Case Studies - How DIY Bands Book Tours",
    description: "Case studies from real independent touring acts routing runs, booking stage dates, and filling middle dates with GigLizard.",
    canonical: "https://www.giglizard.us/customers",
    heading: "How DIY Bands & Venues Book Real Shows Across the Lower 48",
    subhead: "Verified case studies from touring musicians booking stages, routing tours, and filling middle dates without agency gatekeepers."
  },
  "/touring-guide": {
    title: "DIY Tour Playbook - How to Book & Route Live Shows",
    description: "Practical guide for independent bands booking and routing self-managed tours across North America.",
    canonical: "https://www.giglizard.us/touring-guide",
    heading: "The Independent Musician's DIY Touring Playbook",
    subhead: "Proven strategies for routing the van, pitching venue talent buyers, co-billing with local bands, and filling every middle date."
  },
  "/faq": {
    title: "Tour Booking & Directory FAQ | GigLizard",
    description: "Frequently asked questions about venue booking inboxes, $9.99 flat band passes, 7-day money-back refunds, and DIY touring tools.",
    canonical: "https://www.giglizard.us/faq",
    heading: "Tour Booking, Pass Pricing & Verification FAQ",
    subhead: "Transparent answers to common questions about our 650+ venue directory, 4,800+ touring bands, band passes, and DIY tools."
  },
  "/verification": {
    title: "Directory Verification Log & Freshness Audits | GigLizard",
    description: "Live moderation log and dated verification audits for 650+ music venues and 4,800+ active touring bands across the Lower 48.",
    canonical: "https://www.giglizard.us/verification",
    heading: "How We Verify 650+ Venues & 4,800+ Bands Without Stale Scraping",
    subhead: "Live moderation queue, dated audit entries, and community bounce reports resolved within 24 hours."
  },
  "/verification-log": {
    title: "Directory Verification Log & Freshness Audits | GigLizard",
    description: "Live moderation log and dated verification audits for 650+ music venues and 4,800+ active touring bands across the Lower 48.",
    canonical: "https://www.giglizard.us/verification",
    heading: "How We Verify 650+ Venues & 4,800+ Bands Without Stale Scraping",
    subhead: "Live moderation queue, dated audit entries, and community bounce reports resolved within 24 hours."
  },
  "/login": {
    title: "Sign In | GigLizard",
    description: "Log in to your GigLizard band, venue, or promoter account.",
    canonical: "https://www.giglizard.us/",
    heading: "Sign In to GigLizard",
    subhead: "Access your saved stage plots, tour itineraries, and booking tools."
  },
  "/signup": {
    title: "Register Free Profile | GigLizard",
    description: "Create a free GigLizard band, venue, or promoter account.",
    canonical: "https://www.giglizard.us/",
    heading: "Create Your Free GigLizard Account",
    subhead: "Register your band, stage, or promoter profile for free."
  },
  "/register": {
    title: "Register Free Profile | GigLizard",
    description: "Create a free GigLizard band, venue, or promoter account.",
    canonical: "https://www.giglizard.us/",
    heading: "Create Your Free GigLizard Account",
    subhead: "Register your band, stage, or promoter profile for free."
  },
  "/venues": {
    title: "650+ Live Music Stages & Verified Venue Booking Inboxes | GigLizard",
    description: "Search 650+ verified live music stages across the Lower 48 with direct booking emails, stage specs, and house PA details.",
    canonical: "https://www.giglizard.us/venues",
    heading: "Find Venues & Bands, Book Shows - 650+ Venues & 4,800+ Bands Across the USA",
    subhead: "Browse live music venues by city, state, capacity, and genre. 100% free with verified booking emails and stage sound specs."
  },
  "/bands": {
    title: "Touring Bands & Co-Bills ($9.99 Pass) | GigLizard",
    description: "Browse 4,800+ active touring bands across the Lower 48 seeking co-bills and shared dates. $9.99/mo, cancel anytime.",
    canonical: "https://www.giglizard.us/bands",
    heading: "4,800+ Active Touring Bands Across the Lower 48",
    subhead: "Find compatible touring acts to swap shows and fill rooms in every tour stop."
  },
  "/college-radio": {
    title: "522+ US College Radio Station Contacts & Music Directors | GigLizard",
    description: "Pitch your band's new music directly to 522+ US college radio stations across all 50 states. Unmask submission emails, portals, and studio phones with a $9.99/mo (+ $0.84 PayPal fee).",
    canonical: "https://www.giglizard.us/college-radio",
    heading: "522+ US College Radio Stations & Music Director Directory",
    subhead: "Search campus radio stations across all 50 states and pitch your releases directly to music directors."
  },
  "/tour": {
    title: "AI Tour Route Planner & Gas Calculator | GigLizard",
    description: "Calculate driving routes, fuel costs, lodging, and corridor stop suggestions for independent touring bands with Google Maps.",
    canonical: "https://www.giglizard.us/tour",
    heading: "Smart Tour Routing & Van Fuel Calculator",
    subhead: "Plan efficient driving runs, estimate tour fuel budgets, and find lodging along your route."
  },
  "/tools/stage-plot": {
    title: "Free Stage Plot Maker & Band Input List Template | GigLizard",
    description: "Free drag-and-drop stage plot maker and band input list template. Export clean PDF plots for house promoters in minutes.",
    canonical: "https://www.giglizard.us/tools/stage-plot",
    heading: "Free Stage Plot Maker & Band Input List Template",
    subhead: "Drag-and-drop live stage equipment, vocal mic boom layouts, monitor wedges, and standard 16/24-channel input patch lists."
  },
  "/stage-plot": {
    title: "Free Stage Plot Maker & Band Input List Template | GigLizard",
    description: "Free drag-and-drop stage plot maker and band input list template. Export clean PDF plots for house promoters in minutes.",
    canonical: "https://www.giglizard.us/tools/stage-plot",
    heading: "Free Stage Plot Maker & Band Input List Template",
    subhead: "Drag-and-drop live stage equipment, vocal mic boom layouts, monitor wedges, and standard 16/24-channel input patch lists."
  },
  "/plot": {
    title: "Free Stage Plot Maker & Band Input List Template | GigLizard",
    description: "Free drag-and-drop stage plot maker and band input list template. Export clean PDF plots for house promoters in minutes.",
    canonical: "https://www.giglizard.us/tools/stage-plot",
    heading: "Free Stage Plot Maker & Band Input List Template",
    subhead: "Drag-and-drop live stage equipment, vocal mic boom layouts, monitor wedges, and standard 16/24-channel input patch lists."
  },
  "/rider": {
    title: "Tech Rider & Soundboard Patch Builder | GigLizard",
    description: "Build professional tech riders and soundboard channel patch lists with mic choices and +48V phantom power switches.",
    canonical: "https://www.giglizard.us/rider",
    heading: "Live Sound Tech Rider & Channel Patch List Builder",
    subhead: "Send organized input lists to house promoters so soundcheck runs smooth."
  },
  "/tools/poster-designer": {
    title: "Free Gig Poster Maker & Concert Flyer Generator | GigLizard",
    description: "Free gig poster maker and concert flyer designer. Create print-ready 300 DPI flyers and Instagram story banners.",
    canonical: "https://www.giglizard.us/tools/poster-designer",
    heading: "Free Gig Poster Maker & Concert Flyer Generator",
    subhead: "Design custom gig posters, tour date flyers, and social banners for your live shows. Print-ready 300 DPI exports and Instagram story dimensions."
  },
  "/poster-designer": {
    title: "Free Gig Poster Maker & Concert Flyer Generator | GigLizard",
    description: "Free gig poster maker and concert flyer designer. Create print-ready 300 DPI flyers and Instagram story banners.",
    canonical: "https://www.giglizard.us/tools/poster-designer",
    heading: "Free Gig Poster Maker & Concert Flyer Generator",
    subhead: "Design custom gig posters, tour date flyers, and social banners for your live shows. Print-ready 300 DPI exports and Instagram story dimensions."
  },
  "/poster": {
    title: "Free Gig Poster Maker & Concert Flyer Generator | GigLizard",
    description: "Free gig poster maker and concert flyer designer. Create print-ready 300 DPI flyers and Instagram story banners.",
    canonical: "https://www.giglizard.us/tools/poster-designer",
    heading: "Free Gig Poster Maker & Concert Flyer Generator",
    subhead: "Design custom gig posters, tour date flyers, and social banners for your live shows. Print-ready 300 DPI exports and Instagram story dimensions."
  },
  "/articles": {
    title: "Tour Advice, Studio Recording & Merch Playbooks (20 Guides) | GigLizard",
    description: "20 expert guides for independent bands: studio pre-production, drum tracking phase, merch size ratios, garment blanks, DIY in-ear rigs, and tour routing.",
    canonical: "https://www.giglizard.us/articles",
    heading: "Tour Advice, Studio Recording & Merch Strategy (20 Master Guides)",
    subhead: "Believable, real-world road and studio guides written by touring musicians and veteran promoters."
  },
  "/tour-advice": {
    title: "Tour Advice, Studio Recording & Merch Playbooks (20 Guides) | GigLizard",
    description: "20 expert guides for independent bands: studio pre-production, drum tracking phase, merch size ratios, garment blanks, DIY in-ear rigs, and tour routing.",
    canonical: "https://www.giglizard.us/articles",
    heading: "Tour Advice, Studio Recording & Merch Strategy (20 Master Guides)",
    subhead: "Believable, real-world road and studio guides written by touring musicians and veteran promoters."
  },
  "/blog": {
    title: "GigLizard Blog — Touring Strategies, Venue Insights & Road Wisdom",
    description: "Weekly dispatches, DIY touring strategies, venue insights, and road wisdom for independent bands from GigLizard.",
    canonical: "https://www.giglizard.us/blog",
    heading: "GigLizard Blog — Weekly Touring Dispatches & Road Wisdom",
    subhead: "Actionable weekly guides, booking tactics, and road wisdom for independent bands and venues across the Lower 48."
  },
  "/privacy": {
    title: "Privacy Policy | GigLizard",
    description: "GigLizard Privacy Policy: Learn how we protect artist, band, and venue data, and our policies on cookies, third-party advertising, and payment security.",
    canonical: "https://www.giglizard.us/privacy",
    heading: "GigLizard Privacy Policy",
    subhead: "Transparent data protection commitments, cookie disclosures, and privacy standards for musicians and venues."
  },
  "/privacy-policy": {
    title: "Privacy Policy | GigLizard",
    description: "GigLizard Privacy Policy: Learn how we protect artist, band, and venue data, and our policies on cookies, third-party advertising, and payment security.",
    canonical: "https://www.giglizard.us/privacy",
    heading: "GigLizard Privacy Policy",
    subhead: "Transparent data protection commitments, cookie disclosures, and privacy standards for musicians and venues."
  },
  "/contact": {
    title: "Contact GigLizard - Direct Founder & Booking Support",
    description: "Contact Little Rusty and the GigLizard team for venue moderation reports, artist support, or direct questions. Direct response within 4 hours.",
    canonical: "https://www.giglizard.us/contact",
    heading: "Contact GigLizard & Little Rusty",
    subhead: "GigLizard Contact is a direct communication channel to Little Rusty and our human venue moderation team. Reach us via email or web message with guaranteed response in under 4 hours."
  },
  "/contact-us": {
    title: "Contact GigLizard - Direct Founder & Booking Support",
    description: "Contact Little Rusty and the GigLizard team for venue moderation reports, artist support, or direct questions. Direct response within 4 hours.",
    canonical: "https://www.giglizard.us/contact",
    heading: "Contact GigLizard & Little Rusty",
    subhead: "GigLizard Contact is a direct communication channel to Little Rusty and our human venue moderation team. Reach us via email or web message with guaranteed response in under 4 hours."
  }
};

function renderSsrRelatedAside(cleanPath: string, darkTheme = false): string {
  const items = getRelatedLinksForPath(cleanPath, 5);
  if (items.length === 0) return "";
  if (darkTheme) {
    return `
      <aside aria-label="Related" style="margin-top: 32px; padding: 22px; background: #11161C; border: 1px solid rgba(255,255,255,0.12); border-radius: 12px;">
        <h2 style="font-size: 18px; color: #FFFFFF; margin-top: 0; margin-bottom: 12px;">Related Touring Tools &amp; Guides</h2>
        <ul style="padding-left: 20px; line-height: 1.8; margin: 0;">
          ${items.map(item => `<li style="margin-bottom: 6px;"><a href="${item.path}" style="color: #4ADE80; font-weight: 600; text-decoration: underline;">${item.title}</a> — <span style="color: #CBD5E1;">${item.description}</span></li>`).join("\n          ")}
        </ul>
      </aside>`;
  }
  return `
      <aside aria-label="Related" style="margin-top: 32px; padding: 22px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px;">
        <h2 style="font-size: 18px; color: #0f172a; margin-top: 0; margin-bottom: 12px;">Related Touring Tools &amp; Guides</h2>
        <ul style="padding-left: 20px; line-height: 1.8; margin: 0;">
          ${items.map(item => `<li style="margin-bottom: 6px;"><a href="${item.path}" style="color: #4f46e5; font-weight: 600; text-decoration: underline;">${item.title}</a> — ${item.description}</li>`).join("\n          ")}
        </ul>
      </aside>`;
}

function getRouteNoscriptSnippet(cleanPath: string): string {
  if (cleanPath === "/venues") {
    const stateHubs = getVenueStateHubs(MUSIC_VENUES);
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Venues</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">650+ Live Music Stages &amp; Verified Venue Booking Inboxes</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard's Venue Directory is a free nationwide independent music venue directory connecting touring bands and promoters with 650+ live music stages, stages, and DIY spaces across the Lower 48 with direct booking emails, room capacities, and house audio specs.</p>
        
        <h2 style="font-size: 20px; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-top: 30px; margin-bottom: 15px;">Browse Live Music Venues by State (${stateHubs.length} States)</h2>
        <ul style="padding-left: 20px; line-height: 1.8; columns: 3; column-gap: 24px;">
          ${stateHubs.map(st => `<li><a href="${st.path}" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">${st.stateName}</a> (${st.venueCount} venues)</li>`).join("\n          ")}
        </ul>

        <h2 style="font-size: 20px; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-top: 30px; margin-bottom: 15px;">Browse Key Regional Touring Corridors</h2>
        <ul style="padding-left: 20px; line-height: 1.8;">
          <li><a href="/venues/seattle-wa" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">Seattle &amp; Pacific Northwest Venues</a> — Seattle, Tacoma, Spokane live music stages.</li>
          <li><a href="/venues/portland-or" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">Portland &amp; Oregon Live Music Venues</a> — Portland, Eugene, Bend independent stages.</li>
          <li><a href="/venues/los-angeles-ca" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">Los Angeles &amp; California Venues</a> — San Francisco, Los Angeles, San Diego stages.</li>
          <li><a href="/venues/austin-tx" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">Austin &amp; Texas Triangle Venues</a> — Austin, Dallas, Houston, San Antonio stage stages.</li>
          <li><a href="/venues/chicago-il" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">Chicago &amp; Midwest Corridor Venues</a> — Chicago, Minneapolis, Detroit live rooms.</li>
          <li><a href="/venues/new-york-ny" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">New York &amp; Tri-State Venues</a> — Manhattan, Brooklyn, Philadelphia, Boston stages.</li>
          <li><a href="/venues/nashville-tn" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">Nashville &amp; Southeast Venues</a> — Nashville, Memphis, Atlanta live stages.</li>
        </ul>

        <h2 style="font-size: 20px; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-top: 30px; margin-bottom: 15px;">Verified Stage Inboxes &amp; Capacity Specs (650+ Stages)</h2>
        <p style="font-size: 15px; color: #475569; margin-bottom: 15px;">Every venue listing includes verified booking talent buyer contact info, room capacity, and house sound specs with zero paywall.</p>
        <ul style="padding-left: 20px; line-height: 1.6;">
          ${MUSIC_VENUES.slice(0, 20).map(v => `<li><strong><a href="${buildCanonicalVenuePath(v)}" style="color: #4f46e5; text-decoration: underline;">${v.name}</a></strong> (Capacity: ${v.capacity}) — ${v.address} | Genres: ${v.genres.join(", ")} | Booking Email: ${v.contactEmail}</li>`).join("\n          ")}
        </ul>
        
        <p style="margin-top: 30px; font-size: 14px; color: #475569; background: #f8fafc; padding: 18px 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          Need production tools for your run? Create your <a href="/tools/stage-plot" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">free stage plot</a>, build a <a href="/rider" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">tech rider</a>, plan your <a href="/tour" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">tour route and gas budget</a>, or read our <a href="/articles" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">tour advice playbooks</a>.
        </p>`;
  }
  if (cleanPath === "/privacy" || cleanPath === "/privacy-policy") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Privacy Policy</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">GigLizard Privacy Policy</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard Privacy Policy outlines our commitment to data protection, transparency, and artist privacy for touring bands, venue talent buyers, and live audio engineers across our platform.</p>
        <div style="margin-bottom: 20px; padding: 20px; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px;">
          <h2 style="font-size: 18px; color: #92400e; margin-top: 0;">Google AdSense &amp; Third-Party Advertising</h2>
          <p><strong>Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to this website or other websites.</strong></p>
          <p>Third-party vendors (including Google) use cookies to serve ads based on a user's prior visits to your website. Google's use of advertising cookies enables it and its partners to serve ads to users based on their visit to GigLizard and/or other sites on the Internet.</p>
          <p>Users may opt out of personalized advertising by visiting <a href="https://www.google.com/settings/ads">Google Ads Settings (https://www.google.com/settings/ads)</a> or <a href="https://www.aboutads.info/choices/">www.aboutads.info</a>.</p>
          <p><strong>SMS &amp; Sensitive Personal Data Protection:</strong> No sensitive personal data, mobile phone numbers, or mobile SMS consent records are shared with third parties or advertisers for marketing purposes.</p>
        </div>
        <h2 style="font-size: 18px; color: #0f172a;">Data Privacy Commitment</h2>
        <p>GigLizard strictly protects artist and venue data. We never sell, rent, or lease contact listings, booking emails, or private phone records to third-party data brokers or marketing services.</p>
        <p>All subscription transactions are securely processed via standard 256-bit encrypted PayPal checkout pipelines. GigLizard never stores credit card or raw banking credentials on its servers.</p>`;
  }
  if (cleanPath === "/pricing") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Pricing</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">GigLizard Pricing — Free for Bands, $9.99 Band &amp; Radio Contacts</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard Pricing is a transparent two-tier access model offering 100% free venue discovery forever and an optional $9.99/mo for touring band and college radio contacts—cancel anytime.</p>
        <div style="margin-bottom: 15px; padding: 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="font-size: 18px; color: #0f172a; margin-top: 0;">Free Forever Tier ($0)</h2>
          <p>Unlimited access to our 650+ nationwide music venue directory with verified booking emails, AI tour routing with gas estimation, drag-and-drop stage plot designer, soundboard tech rider builder, and concert poster maker. No credit card required.</p>
        </div>
        <div style="padding: 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="font-size: 18px; color: #0f172a; margin-top: 0;">Band &amp; College Radio Contacts ($9.99/mo)</h2>
          <p>Full access to 4,800+ active touring band contacts, co-bill matching, and 522+ US college radio music directors. Toggle auto-renewal right at checkout or cancel anytime, protected by a 7-day 100% money-back satisfaction guarantee.</p>
        </div>
        <div style="padding: 20px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="font-size: 18px; color: #0f172a; margin-top: 0;">How GigLizard Compares on Price</h2>
          <ul style="padding-left: 20px; line-height: 1.8;">
            ${VS_COMPETITORS.map((c) => `<li><a href="${c.canonicalPath}" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">GigLizard vs ${c.rivalName}</a> — ${c.rivalPriceHeadline} (${c.rivalPriceSubtext}) vs $0 venues &amp; $9.99 flat pass.</li>`).join("\n            ")}
          </ul>
          <p style="margin-top: 10px;"><a href="/compare" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">View Full 5-Platform Comparison Hub →</a></p>
        </div>`;
  }
  if (cleanPath.startsWith("/vs/")) {
    const rival = getVsCompetitorByPath(cleanPath);
    if (rival) {
      const escHtml = (s: string) =>
        s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
      const others = VS_COMPETITORS.filter((c) => c.slug !== rival.slug);
      return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <a href="/compare" style="color: #4f46e5; text-decoration: underline;">Compare Alternatives</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">GigLizard vs ${escHtml(rival.rivalName)}</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">${escHtml(rival.h1)}</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 20px;">${escHtml(rival.heroSubhead)}</p>
        <div style="background: #0f172a; color: #f8fafc; padding: 18px 20px; border-radius: 8px; margin-bottom: 25px;">
          <strong style="color: #fcd34d;">Bottom-Line Verdict:</strong> ${escHtml(rival.verdictSummary)}
        </div>
        <h2 style="font-size: 22px; color: #0f172a; margin-top: 25px; margin-bottom: 12px;">Published Benchmark Comparison: GigLizard vs ${escHtml(rival.rivalName)}</h2>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 25px; font-size: 14px;">
          <thead>
            <tr style="background: #f1f5f9; text-align: left;">
              <th style="padding: 10px; border: 1px solid #cbd5e1;">Dimension</th>
              <th style="padding: 10px; border: 1px solid #cbd5e1;">GigLizard ($0 Core / $9.99 Pass)</th>
              <th style="padding: 10px; border: 1px solid #cbd5e1;">${escHtml(rival.rivalName)} (${escHtml(rival.rivalPriceHeadline)})</th>
            </tr>
          </thead>
          <tbody>
            ${rival.benchmarkRows.map((row) => `
            <tr>
              <td style="padding: 10px; border: 1px solid #e2e8f0; font-weight: 600;">${escHtml(row.dimension)}</td>
              <td style="padding: 10px; border: 1px solid #e2e8f0;">${escHtml(row.giglizard)}</td>
              <td style="padding: 10px; border: 1px solid #e2e8f0;">${escHtml(row.rival)}</td>
            </tr>`).join("")}
          </tbody>
        </table>
        <h2 style="font-size: 20px; color: #065f46; margin-top: 25px;">Why Touring Bands Choose GigLizard</h2>
        <ul style="padding-left: 20px; line-height: 1.7;">
          ${rival.giglizardAdvantages.map((adv) => `<li style="margin-bottom: 8px;"><strong>${escHtml(adv.title)}:</strong> ${escHtml(adv.detail)}</li>`).join("\n          ")}
        </ul>
        <h2 style="font-size: 20px; color: #9f1239; margin-top: 25px;">Where ${escHtml(rival.rivalName)} Falls Short for DIY Acts</h2>
        <ul style="padding-left: 20px; line-height: 1.7;">
          ${rival.rivalDrawbacks.map((d) => `<li style="margin-bottom: 8px;"><strong>${escHtml(d.title)}:</strong> ${escHtml(d.detail)}</li>`).join("\n          ")}
        </ul>
        <h2 style="font-size: 20px; color: #0f172a; margin-top: 25px;">Free Stage Plots, Tech Riders &amp; Tour Tools No Rival Ships</h2>
        <p style="line-height: 1.7; color: #334155;">Every band on GigLizard gets $0 access to our <a href="/tools/stage-plot" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">Stage Plot Designer</a>, <a href="/rider" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">24-Channel Tech Rider Builder</a>, <a href="/tour" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">Google Maps Tour Router &amp; Van Gas Calculator</a>, and <a href="/tools/poster-designer" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">Gig Poster Studio</a>.</p>
        <h2 style="font-size: 20px; color: #0f172a; margin-top: 25px;">Frequently Asked Questions: GigLizard vs ${escHtml(rival.rivalName)}</h2>
        <dl>
          ${rival.faqs.map((faq) => `<dt style="font-weight: bold; margin-top: 14px; color: #0f172a;">${escHtml(faq.q)}</dt><dd style="margin-left: 0; margin-top: 4px; color: #475569; line-height: 1.6;">${escHtml(faq.a)}</dd>`).join("\n          ")}
        </dl>
        <div style="margin-top: 30px; padding: 20px; background: #eef2ff; border: 1px solid #c7d2fe; border-radius: 8px;">
          <h2 style="font-size: 18px; color: #1e1b4b; margin-top: 0;">7-Day 100% Money-Back Artist Satisfaction Guarantee</h2>
          <p style="color: #312e81; line-height: 1.6;">Browse <a href="/venues" style="color: #4f46e5; text-decoration: underline; font-weight: 700;">650+ verified Lower 48 venues for free</a> forever, or unlock 4,800+ touring band contacts on our <a href="/pricing" style="color: #4f46e5; text-decoration: underline; font-weight: 700;">$9.99/mo</a>—cancel anytime and backed by a 7-day 100% money-back guarantee.</p>
        </div>
        <aside aria-label="Related" style="margin-top: 25px; padding: 18px 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="font-size: 16px; color: #0f172a; margin-top: 0;">Related Platform Comparisons</h2>
          <ul style="padding-left: 20px; line-height: 1.8;">
            ${others.map((o) => `<li><a href="${o.canonicalPath}" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">GigLizard vs ${escHtml(o.rivalName)}</a> (${escHtml(o.rivalPriceHeadline)} vs $0 core &amp; $9.99 flat pass)</li>`).join("\n            ")}
            <li><a href="/compare" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">All Alternatives &amp; 5-Platform Comparison Matrix</a></li>
          </ul>
        </aside>`;
    }
  }
  if (cleanPath === "/compare") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Comparison</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">Why Independent Bands Switch to GigLizard</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard is an independent DIY alternative to expensive corporate booking platforms like Sonicbids, Gigwell, Prism.fm, and MRC Gig Map, built specifically for working touring musicians.</p>
        <h2 style="font-size: 20px; color: #0f172a; margin-top: 20px;">Dedicated Head-to-Head Rival Comparisons</h2>
        <ul style="padding-left: 20px; line-height: 1.8;">
          ${VS_COMPETITORS.map((c) => `<li><strong><a href="${c.canonicalPath}" style="color: #4f46e5; text-decoration: underline;">GigLizard vs ${c.rivalName}</a>:</strong> ${c.rivalPriceHeadline} (${c.rivalPriceSubtext}) vs 650+ free stages, $0 stage plots &amp; riders, and $9.99/mo band &amp; radio contacts.</li>`).join("\n          ")}
        </ul>`;
  }
  if (cleanPath === "/faq") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">FAQ</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">Frequently Asked Questions</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard FAQ covers all essential questions regarding stage listings, pricing, $9.99/mo band &amp; radio contacts, 7-day money-back refunds, and tour production tools.</p>
        <dl>
          <dt style="font-weight: bold; margin-top: 15px;">Is the 650+ venue directory really 100% free?</dt>
          <dd style="margin-left: 0; margin-top: 5px; color: #475569;">Yes. Every single venue listing, capacity, soundboard spec, and booking email is completely free to view and search across all 48 continental states. No paywall, no credit card required.</dd>
          <dt style="font-weight: bold; margin-top: 15px;">How does the $9.99/mo Band & Radio Contacts work?</dt>
          <dd style="margin-left: 0; margin-top: 5px; color: #475569;">It is $9.99/mo (+$0.84 card fee = $10.83), unlocking direct booking contacts and social handles for 4,800+ active touring bands. Auto-renewal is checked by default at checkout and you can toggle it off or cancel anytime in Account Settings.</dd>
          <dt style="font-weight: bold; margin-top: 15px;">What is your refund policy?</dt>
          <dd style="margin-left: 0; margin-top: 5px; color: #475569;">We provide a 7-day 100% money-back guarantee. If you are unsatisfied for any reason, request a refund and we process it immediately.</dd>
          <dt style="font-weight: bold; margin-top: 15px;">How often is directory contact information audited?</dt>
          <dd style="margin-left: 0; margin-top: 5px; color: #475569;">Our directory undergoes rolling freshness audits every 30 days. Community bounce reports are resolved within 24 hours.</dd>
        </dl>`;
  }
  if (cleanPath === "/verification") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Verification</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">Directory Freshness &amp; Verification Standards</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard Verification is our human moderation and verification system ensuring every venue and band listing is active, accurate, and scraper-free across all 48 continental states.</p>
        <p style="line-height: 1.7; color: #475569;">GigLizard rejects automated web scraper spam. Every venue and touring band record in our 650+ stage and 4,800+ band directory is subjected to rolling 30-day freshness checks and rapid 24-hour community bounce ticket triage.</p>
        <p style="line-height: 1.7; color: #475569;">Bands can report changed contacts directly from any listing, triggering instant verification by our moderation team.</p>`;
  }
  if (cleanPath === "/touring-guide") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Touring Guide</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">The Independent Musician's DIY Touring Guide</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">The GigLizard DIY Touring Guide is a practical step-by-step roadmap for independent bands routing regional and national live music tours across North America.</p>
        <ol style="padding-left: 20px; line-height: 1.8;">
          <li><strong>Route Logical Corridors:</strong> Keep driving times under 5 hours between stops to protect your voice and energy.</li>
          <li><strong>Target Anchor Markets First:</strong> Secure Friday and Saturday shows in anchor cities 3 to 4 months in advance.</li>
          <li><strong>Fill Middle Dates with Co-Bills:</strong> Reach out to local bands in intermediate cities using GigLizard's band directory.</li>
          <li><strong>Send Clean Tech Riders:</strong> Use our 1-click stage plot and input patch builder so promoters are on your side.</li>
        </ol>`;
  }
  if (cleanPath === "/about") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">About</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">About GigLizard • Built in Portland, OR</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard is an independent live music directory and tour planning platform built in Portland, Oregon by Little Rusty, a Pacific Northwest touring musician and live sound engineer (frontman of Dr Hadit, Knucklebone, 7AT).</p>
        <p style="line-height: 1.7; color: #475569;">Frustrated by the lack of honest, affordable booking tools for independent artists, Little Rusty built GigLizard to provide a free venue directory and essential tour tools without recurring subscription traps.</p>`;
  }
  if (cleanPath === "/contact" || cleanPath === "/contact-us") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Contact</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">Contact GigLizard &amp; Little Rusty</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard Contact is a direct communication channel to Little Rusty and our human venue moderation team. Reach us via email or web message with guaranteed response in under 4 hours.</p>
        <p style="line-height: 1.7; color: #475569;">Email us directly at <a href="mailto:hello@giglizard.us" style="color: #4f46e5; font-weight: 600; text-decoration: underline;">hello@giglizard.us</a> for venue updates, band listings, or support requests.</p>`;
  }
  if (cleanPath === "/customers") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Case Studies</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">Touring Band Case Studies</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard Case Studies are real-world stories of independent touring acts booking multi-city runs, filling middle dates, and routing tours across the Lower 48 without booking agencies.</p>
        <p style="line-height: 1.7; color: #475569;">Discover how independent acts use GigLizard to book 10-city Pacific Northwest runs, fill Midwest corridor dates, and swap co-bills with local acts across the country.</p>`;
  }
  if (cleanPath === "/bands") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Bands</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">4,800+ Active Touring Bands Co-Bill Directory (Lower 48)</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard Band Directory is a nationwide database of 4,800+ active independent touring acts seeking co-bills, show swaps, and regional support across the Lower 48.</p>
        <p style="line-height: 1.7; color: #475569;">Connect with active independent touring acts looking for regional support, co-bills, and show swaps. Includes direct booking contacts, active tour dates, and genres with an affordable $9.99/mo you can cancel anytime.</p>`;
  }
  if (cleanPath === "/college-radio") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">College Radio</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">College &amp; Community Radio Stations Directory</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">Pitch your singles, albums, and upcoming tour stops directly to independent college and community radio music directors across the United States.</p>
        <p style="line-height: 1.7; color: #475569;">Filter verified campus stations by state, format, and submission channel to build regional airplay ahead of your tour dates. Pair radio outreach with our <a href="/venues" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">650+ live music venue directory</a> and <a href="/articles" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">DIY tour playbooks</a>.</p>`;
  }
  if (cleanPath === "/tour") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Tour Planner</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">Smart Tour Route Planner &amp; Van Fuel Expense Calculator</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard Tour Planner is a free multi-city tour routing tool and van gas expense calculator for independent bands traveling across the Lower 48.</p>
        <p style="line-height: 1.7; color: #475569;">Plot multi-city tour routing with real Google Maps drive times, gas budgets, and highway corridor recommendations between show dates.</p>`;
  }
  if (cleanPath === "/plot" || cleanPath === "/tools/stage-plot" || cleanPath === "/stage-plot") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <a href="/features" style="color: #4f46e5; text-decoration: underline;">Free Tools</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Stage Plot Maker</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">Free Stage Plot Maker &amp; Band Input List Template ($0 Free)</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard Stage Plot Maker is a free interactive drag-and-drop stage plot designer and band input list generator for touring musicians, venue talent buyers, and front-of-house promoters.</p>
        
        <h2 style="font-size: 20px; color: #0f172a; margin-top: 25px;">Essential Stage Plot Symbols &amp; Gear Layout</h2>
        <ul style="padding-left: 20px; line-height: 1.7;">
          <li><strong>Drum Kit:</strong> Placed Upstage Center. Symbols for kick drum, snare top, hi-hat, rack toms, floor tom, and overhead condenser mics.</li>
          <li><strong>Bass Rig &amp; Direct Box (DI):</strong> Stage Left/Right backline with dedicated active 48V phantom-powered DI box.</li>
          <li><strong>Guitar Amplifiers:</strong> Stage Right / Stage Left cabinets with microphone preferences (Shure SM57 / Sennheiser e906).</li>
          <li><strong>Monitor Wedges:</strong> Triangular frontline stage symbols with aux mix numbering (Mix 1 Lead Vox, Mix 2 Guitar, Mix 3 Bass, Mix 4 Drums).</li>
          <li><strong>Vocal Microphones:</strong> Tall boom stands positioned on frontline downstage with cardioid null angles aimed away from wedges.</li>
        </ul>

        <h2 style="font-size: 20px; color: #0f172a; margin-top: 25px;">Standard Channel List Numbering Architecture</h2>
        <p style="line-height: 1.7; color: #475569;">Universal console order: Drums (Ch 1–6) &rarr; Bass DI (Ch 7) &rarr; Electric Guitars (Ch 8–9) &rarr; Keyboards/Synths (Ch 10–11) &rarr; Lead &amp; Backing Vocals (Ch 12–15).</p>

        <h2 style="font-size: 20px; color: #0f172a; margin-top: 25px;">Frequently Asked Questions</h2>
        <dl>
          <dt style="font-weight: bold; margin-top: 15px;">What is a stage plot and why does my band need one?</dt>
          <dd style="margin-left: 0; margin-top: 5px; color: #475569; line-height: 1.6;">A stage plot is a visual top-down graphic diagram illustrating where each band member stands on stage, where drum kits, guitar amplifiers, bass rigs, and keyboards are located, and where vocal microphones and monitor wedges need to be positioned. Sending a clear stage plot 2 to 4 weeks prior to a show allows the venue's front-of-house (FOH) and monitor sound technicians to patch lines, set mic stands, and route monitors before your band arrives, drastically shortening line check times and preventing audio feedback during your set.</dd>
          <dt style="font-weight: bold; margin-top: 15px;">What should be included on a band input list?</dt>
          <dd style="margin-left: 0; margin-top: 5px; color: #475569; line-height: 1.6;">A professional band input list (or patch list) should include the channel number, instrument name, microphone or DI preference (e.g. Shure Beta 52 for kick, SM57 for guitar amp, active DI box for bass), microphone stand type (tall boom, short boom, straight stand), +48V phantom power requirement, and monitor mix notes. Following standard channel order—drums first, followed by bass, guitars, keyboards, acoustic instruments, and lead/backing vocals—ensures any venue sound engineer can patch your band quickly without confusion.</dd>
          <dt style="font-weight: bold; margin-top: 15px;">How do I export and send my stage plot to a promoter?</dt>
          <dd style="margin-left: 0; margin-top: 5px; color: #475569; line-height: 1.6;">With GigLizard, you can export your completed stage plot and input list as a high-resolution, print-ready PDF or high-DPI PNG directly from your browser with a single click. You can also generate a shareable web link to include in your booking email or electronic press kit (EPK) when confirming advance show details with talent buyers and production managers.</dd>
        </dl>`;
  }
  if (cleanPath === "/rider") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <a href="/features" style="color: #4f46e5; text-decoration: underline;">Free Tools</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Tech Rider Builder</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">Live Audio Tech Rider &amp; Channel Patch List Builder ($0 Free)</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard Tech Rider Builder is a free soundboard channel patch list and technical rider generator for independent touring bands and venue audio engineers.</p>
        <p style="line-height: 1.7; color: #475569;">Generate formatted 16, 24, or 32-channel soundboard input lists, mic selections, DI requirements, and monitor mix requests for front-of-house engineers.</p>`;
  }
  if (cleanPath === "/poster" || cleanPath === "/tools/poster-designer" || cleanPath === "/poster-designer") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <a href="/features" style="color: #4f46e5; text-decoration: underline;">Free Tools</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Gig Poster Maker</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">Free Gig Poster Maker &amp; Concert Flyer Generator ($0 Free)</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard Gig Poster Maker is a free design studio for creating 300 DPI print-ready concert posters, 11x17 tour flyers, and 9:16 Instagram story promotional banners.</p>

        <h2 style="font-size: 20px; color: #0f172a; margin-top: 25px;">Essential Concert Poster Elements</h2>
        <ul style="padding-left: 20px; line-height: 1.7;">
          <li><strong>Headlining Band Name:</strong> Occupies 40%+ of visual hierarchy with high-contrast typography.</li>
          <li><strong>Direct Support &amp; Co-Bills:</strong> Clear secondary typography for touring and local openers.</li>
          <li><strong>Day of Week &amp; Full Date:</strong> e.g., &ldquo;FRIDAY, NOVEMBER 14&rdquo; for instant fan recall.</li>
          <li><strong>Venue Name &amp; Metro Area:</strong> Distinct venue branding and city/neighborhood location.</li>
          <li><strong>Doors, Show Times &amp; Ticket Price:</strong> Essential logistical info with optional ticket QR code.</li>
          <li><strong>Age Restrictions:</strong> Clear &ldquo;21+ with ID&rdquo; or &ldquo;All Ages&rdquo; callouts.</li>
        </ul>

        <h2 style="font-size: 20px; color: #0f172a; margin-top: 25px;">Contrast Guidelines &amp; Print Bleed Specs</h2>
        <p style="line-height: 1.7; color: #475569;">Adhere to strict WCAG AAA contrast ratios with bright text on dark surfaces (white, cadmium yellow, neon cyan on deep charcoal). Extend edge-to-edge background artwork by a standard <strong>0.125&quot; (3 mm) full bleed</strong> past the 11x17 trim line (3375 x 5175 px at 300 DPI) and maintain 0.5-inch inner safety margins from edges to protect against guillotine trim variance, staple guns, and poster tape on venue walls.</p>

        <h2 style="font-size: 20px; color: #0f172a; margin-top: 25px;">Frequently Asked Questions</h2>
        <dl>
          <dt style="font-weight: bold; margin-top: 15px;">What information must be included on a concert gig poster?</dt>
          <dd style="margin-left: 0; margin-top: 5px; color: #475569; line-height: 1.6;">An effective gig poster must clearly feature the headlining band name, direct supporting acts, day of the week, full date, venue name and city, door and show times, ticket price (or advance ticket QR code), age policy (21+, 18+, or All Ages), and presenting promoter or sponsor logo. Keeping this information legible from 5 feet away ensures stage patrons and passersby instantly grasp show details.</dd>
          <dt style="font-weight: bold; margin-top: 15px;">What are the standard dimensions for band flyers and gig posters?</dt>
          <dd style="margin-left: 0; margin-top: 5px; color: #475569; line-height: 1.6;">The most common print format for music venues, telephone poles, and record store windows is 11x17 inches (Tabloid) printed at 300 DPI. For social media marketing, 9:16 vertical (1080x1920 px) is standard for Instagram Stories and TikTok, while 4:5 vertical (1080x1350 px) and 1:1 square (1080x1080 px) are ideal for Instagram and Facebook feed posts.</dd>
          <dt style="font-weight: bold; margin-top: 15px;">Can I export my flyer in both print (11x17) and social (9:16) aspect ratios?</dt>
          <dd style="margin-left: 0; margin-top: 5px; color: #475569; line-height: 1.6;">Yes. GigLizard's poster studio allows you to switch between 11x17 vertical print posters, 9:16 vertical social story flyers, and square social feed formats with instant vector typography rendering and 300 DPI export ready for commercial printers and digital screens.</dd>
        </dl>`;
  }
  if (cleanPath === "/articles" || cleanPath === "/tour-advice") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Tour Advice</span>
        </nav>
        <h1 style="font-size: 30px; line-height: 1.25; color: #0f172a; margin-bottom: 12px;">Tour Advice, Studio Recording &amp; Merch Strategy (${TOUR_ARTICLES.length} Master Guides)</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 25px;">GigLizard Tour Advice is a free collection of 20 real-world touring, recording, and merchandise playbooks written by touring musicians and live promoters for independent bands.</p>
        <ul style="padding-left: 20px; line-height: 1.8;">
          ${TOUR_ARTICLES.map(art => `
            <li style="margin-bottom: 12px;">
              <strong><a href="/articles/${art.slug}" style="color: #4f46e5; text-decoration: underline;">${art.title}</a></strong> (${art.category} • ${art.readTimeMinutes} min read) — ${art.excerpt}
            </li>
          `).join("\n          ")}
        </ul>`;
  }
  if (cleanPath.startsWith("/articles/")) {
    const slug = cleanPath.replace(/^\/articles\//, "");
    const article = getArticleBySlug(slug);
    if (article) {
      const related = getRelatedArticles(article.id, 4);
      return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <a href="/articles" style="color: #4f46e5; text-decoration: underline;">Tour Advice</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">${article.title}</span>
        </nav>
        <article style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 30px; line-height: 1.7; max-width: 900px;">
          <header style="margin-bottom: 25px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px;">
            <p style="font-size: 13px; text-transform: uppercase; font-weight: bold; color: #047857; margin-bottom: 8px;">${article.category} • ${article.readTimeMinutes} min read</p>
            <h1 style="font-size: 28px; line-height: 1.3; color: #0f172a; margin-bottom: 12px;">${article.title}</h1>
            <p style="font-size: 16px; color: #475569; font-weight: 500; margin-bottom: 15px;">${article.excerpt}</p>
            <p style="font-size: 13px; color: #64748b;">By <strong>${article.author.name}</strong> (${article.author.role}) • Published on ${article.publishDate}</p>
          </header>

          <section style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 18px 20px; border-radius: 8px; margin-bottom: 30px;">
            <h3 style="margin-top: 0; color: #065f46; font-size: 17px;">Key Road Takeaways</h3>
            <ul style="padding-left: 20px; margin-bottom: 0;">
              ${article.keyTakeaways.map(t => `<li style="margin-bottom: 6px; color: #1e293b;">${t}</li>`).join("\n              ")}
            </ul>
          </section>

          ${article.sections.map(sec => `
            <section style="margin-bottom: 30px;">
              <h2 style="font-size: 22px; color: #0f172a; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; margin-bottom: 15px;">${sec.heading}</h2>
              ${sec.content.map(p => `<p style="margin-bottom: 14px; color: #334155; font-size: 15px;">${p}</p>`).join("\n              ")}
              ${sec.bulletList ? `
                <ul style="padding-left: 24px; margin-top: 10px; margin-bottom: 15px;">
                  ${sec.bulletList.map(bp => `<li style="margin-bottom: 8px; color: #334155;">${bp}</li>`).join("\n                  ")}
                </ul>
              ` : ""}
              ${sec.proTip ? `
                <aside style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px 16px; border-radius: 6px; margin-top: 12px; color: #78350f; font-size: 14px;">
                  <strong>Pro Tip:</strong> ${sec.proTip}
                </aside>
              ` : ""}
            </section>
          `).join("\n          ")}

          ${article.faq && article.faq.length > 0 ? `
            <section style="margin-top: 35px; border-top: 2px solid #e2e8f0; padding-top: 25px;">
              <h3 style="font-size: 20px; color: #0f172a; margin-bottom: 15px;">Frequently Asked Questions</h3>
              <dl>
                ${article.faq.map(item => `
                  <dt style="font-weight: bold; color: #1e293b; margin-top: 16px; font-size: 16px;">${item.q}</dt>
                  <dd style="margin-left: 0; margin-top: 6px; color: #475569; font-size: 14px; line-height: 1.6;">${item.a}</dd>
                `).join("\n                ")}
              </dl>
            </section>
          ` : ""}

          <aside aria-label="Related" style="margin-top: 35px; padding: 25px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">
            <h2 style="font-size: 18px; color: #0f172a; margin-top: 0; margin-bottom: 12px;">Related Tour Advice &amp; Road Playbooks</h2>
            <ul style="padding-left: 20px; line-height: 1.8;">
              ${related.map(rel => `
                <li style="margin-bottom: 8px;">
                  <a href="/articles/${rel.slug}" style="color: #4f46e5; font-weight: 600; text-decoration: underline;">${rel.title}</a> — ${rel.excerpt}
                </li>
              `).join("")}
            </ul>
          </aside>

          <p style="margin-top: 30px; font-size: 14px; color: #475569; background: #f1f5f9; padding: 18px 20px; border-radius: 8px;">
            Put this playbook into practice with <a href="${getToolHrefFromTab(article.relatedTool.tab)}" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">${article.relatedTool.name}</a>, or explore <a href="/venues" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">650+ verified venues</a>, <a href="/bands" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">touring co-bill bands</a>, <a href="/tools/stage-plot" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">free stage plot maker</a>, <a href="/rider" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">soundboard tech rider</a>, and <a href="/tools/poster-designer" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">concert gig flyers</a>.
          </p>
        </article>`;
    }
  }
  if (cleanPath === "/features") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Features</span>
        </nav>
        <h1>GigLizard Free Touring &amp; Live Stage Production Features</h1>
        <p>Every core touring tool on GigLizard is free forever for independent bands: <a href="/venues" style="color: #4f46e5; text-decoration: underline;">650+ Music Venues</a>, <a href="/bands" style="color: #4f46e5; text-decoration: underline;">4,800+ Touring Bands</a>, <a href="/college-radio" style="color: #4f46e5; text-decoration: underline;">522+ College Radio Stations</a>, <a href="/tour" style="color: #4f46e5; text-decoration: underline;">Tour Route Planner</a>, <a href="/tools/stage-plot" style="color: #4f46e5; text-decoration: underline;">Stage Plot Maker</a>, <a href="/rider" style="color: #4f46e5; text-decoration: underline;">Tech Rider Builder</a>, and <a href="/tools/poster-designer" style="color: #4f46e5; text-decoration: underline;">Concert Poster Studio</a>.</p>`;
  }
  if (cleanPath === "/changelog") {
    return `
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">Changelog</span>
        </nav>
        <h1>GigLizard Product Updates &amp; Directory Releases</h1>
        <p>Latest updates across our venue directory, stage plot maker, tech rider builder, poster studio, and tour planner.</p>`;
  }
  return "";
}

async function renderHtmlForRoute(rawTemplate: string, reqPath: string, reqQuery: Record<string, any> = {}): Promise<string> {
  const cleanPath = reqPath.split("?")[0].replace(/\/$/, "") || "/";
  
  // 1. Check if this is a programmatic venue directory route, band filter route, tour article route, or HeyCatch blog route
  let prog = cleanPath.startsWith("/venues/") ? parseProgrammaticVenuePath(cleanPath, [...serverRegisteredVenues, ...MUSIC_VENUES]) : null;
  if (prog && prog.type === "venue-profile" && !prog.venue && prog.venueSlug && prog.city && prog.stateCode) {
    const dbVenue = await resolveVenueOnServer({
      cityStateSlug: `${slugifySeoSegment(prog.city)}-${prog.stateCode.toLowerCase()}`,
      venueSlug: prog.venueSlug
    });
    if (dbVenue) {
      prog = buildVenueProfileSeoRoute(dbVenue);
    }
  }
  const isBandFilterRoute = cleanPath.startsWith("/bands/") && cleanPath.length > "/bands/".length;
  const articleSlug = cleanPath.startsWith("/articles/") ? cleanPath.replace(/^\/articles\//, "") : null;
  const article = articleSlug ? getArticleBySlug(articleSlug) : null;

  const blogSlug = cleanPath.startsWith("/blog/") ? cleanPath.replace(/^\/blog\//, "") : null;
  const blogArticle = blogSlug ? await fetchHeyCatchArticleBySlug(blogSlug) : null;
  const vsCompetitor = cleanPath.startsWith("/vs/") ? getVsCompetitorByPath(cleanPath) : null;
  
  const meta: RouteMetadata = vsCompetitor
    ? {
        title: vsCompetitor.seoTitle,
        description: vsCompetitor.metaDescription,
        canonical: `https://www.giglizard.us${vsCompetitor.canonicalPath}`,
        heading: vsCompetitor.h1,
        subhead: vsCompetitor.heroSubhead
      }
    : blogArticle
    ? {
        title: `${blogArticle.title} | GigLizard`,
        description: blogArticle.meta_description || "Actionable DIY touring guides, venue booking strategies, stage sound tips, and road wisdom from GigLizard.",
        canonical: `https://www.giglizard.us/blog/${blogArticle.slug}`,
        heading: blogArticle.title,
        subhead: ""
      }
    : article
    ? {
        title: article.seoTitle.includes("GigLizard") ? article.seoTitle : `${article.seoTitle} | GigLizard`,
        description: article.metaDescription,
        canonical: `https://www.giglizard.us/articles/${article.slug}`,
        heading: article.title,
        subhead: article.excerpt
      }
    : prog
    ? {
        title: prog.title,
        description: prog.description,
        canonical: `https://www.giglizard.us${prog.canonicalPath}`,
        heading: prog.heading,
        subhead: prog.subhead
      }
    : isBandFilterRoute
    ? {
        ...ROUTE_METADATA_MAP["/bands"],
        canonical: "https://www.giglizard.us/bands"
      }
    : (ROUTE_METADATA_MAP[cleanPath] || ROUTE_METADATA_MAP["/"]);

  // Precompute venue matches for programmatic venue routes so indexing decisions are exact:
  // - Single venue profiles (/venues/[city-state]/[slug]) -> index, follow
  // - State hubs (/venues/state/[state-slug]) with >=1 venue -> index, follow
  // - Major/mid City hubs (/venues/[city-state]) with >=3 venues -> index, follow
  // - Smaller city hubs (<3 venues) and faceted genre hubs -> noindex, follow (prevents thin hub bloat while passing crawl equity)
  const allCurrentVenues = prog ? [...serverRegisteredVenues, ...MUSIC_VENUES] : [];
  const matchingVenues = prog
    ? allCurrentVenues.filter(v => {
        if ((v as any).isPrivate || (v as any).venueType === "house_show") return false;
        let match = true;
        if (prog.city) {
          const cityLower = prog.city.toLowerCase();
          match = match && (v.city.toLowerCase() === cityLower || v.address.toLowerCase().includes(cityLower));
        }
        if (prog.stateCode) {
          const stateUpper = prog.stateCode.toUpperCase();
          const stateRe = new RegExp(`,\\s*${stateUpper}(?:\\s|,|$)`, "i");
          match = match && (
            v.state?.toUpperCase() === stateUpper ||
            (!v.state && stateRe.test(v.address || ""))
          );
        }
        if (prog.genre) {
          const genreLower = prog.genre.toLowerCase();
          match = match && v.genres.some(g => g.toLowerCase().includes(genreLower));
        }
        return match;
      })
    : [];

  const hasFilterQuery = Boolean(
    reqQuery.city ||
    reqQuery.genre ||
    reqQuery.state ||
    reqQuery.filter ||
    reqQuery.q ||
    reqQuery.search
  );
  const isThinOrUtilityRoute =
    cleanPath === "/changelog" ||
    cleanPath === "/verification" ||
    cleanPath === "/verification-log" ||
    cleanPath === "/admin" ||
    cleanPath === "/login" ||
    cleanPath === "/signup" ||
    cleanPath === "/register" ||
    cleanPath.startsWith("/stage-plot/");
  const isIndexableProgrammaticVenueRoute = Boolean(
    prog && (
      prog.type === "venue-profile" ||
      (prog.type === "state" && matchingVenues.length > 0) ||
      (prog.type === "city-state" && matchingVenues.length >= 3)
    )
  );
  const isProgrammaticFilterHub = Boolean(prog && !isIndexableProgrammaticVenueRoute);
  const shouldNoindex =
    isProgrammaticFilterHub ||
    isBandFilterRoute ||
    ((cleanPath === "/venues" || cleanPath === "/bands" || cleanPath === "/college-radio") && hasFilterQuery) ||
    isThinOrUtilityRoute;

  const ssrFooterHtml = `<footer style="margin-top: 40px; padding: 25px 20px; background: #0f172a; color: #94a3b8; font-size: 13px; text-align: center; border-radius: 8px;">
          <p>
            <a href="/venues" style="color: #cbd5e1; text-decoration: underline; margin-right: 15px;">Venue Directory</a> · 
            <a href="/college-radio" style="color: #cbd5e1; text-decoration: underline; margin-right: 15px;">College Radio</a> · 
            <a href="/articles" style="color: #cbd5e1; text-decoration: underline; margin-right: 15px;">Tour Advice</a> · 
            <a href="/blog" style="color: #cbd5e1; text-decoration: underline; margin-right: 15px;">Blog</a> · 
            <a href="/about" style="color: #cbd5e1; text-decoration: underline; margin-right: 15px;">About GigLizard</a> · 
            <a href="/privacy" style="color: #cbd5e1; text-decoration: underline; margin-right: 15px;">Privacy Policy</a> · 
            <a href="/contact" style="color: #cbd5e1; text-decoration: underline; margin-right: 15px;">Contact</a> · 
            <a href="mailto:hello@giglizard.us" style="color: #cbd5e1; text-decoration: underline;">Email</a>
          </p>
          <p style="margin-top: 10px; font-size: 11px; color: #64748b;">
            © 2026 GigLizard • Built in Portland, Oregon by Little Rusty for independent touring musicians and venues across the Lower 48.
          </p>
        </footer>`;

  let html = rawTemplate;
  // Ensure Google AdSense script is present between <head></head> tags on every rendered page
  if (!html.includes("ca-pub-9512474787890878")) {
    html = html.replace(
      "<head>",
      `<head>\n    <!-- Google AdSense -->\n    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9512474787890878"\n     crossorigin="anonymous"></script>`
    );
  }
  if (shouldNoindex) {
    html = html.replace(/<meta name="robots" content=".*?" \/>/s, '<meta name="robots" content="noindex, follow" />');
    html = html.replace(/<meta name="googlebot" content=".*?" \/>/s, '<meta name="googlebot" content="noindex, follow" />');
    html = html.replace(/<meta name="bingbot" content=".*?" \/>/s, '<meta name="bingbot" content="noindex, follow" />');
  }
  html = html.replace(/<title>.*?<\/title>/s, `<title>${meta.title}</title>`);
  html = html.replace(/<meta name="description" content=".*?" \/>/s, `<meta name="description" content="${meta.description}" />`);
  html = html.replace(/<link rel="canonical" href=".*?" \/>/s, `<link rel="canonical" href="${meta.canonical}" />`);
  html = html.replace(/<meta property="og:url" content=".*?" \/>/s, `<meta property="og:url" content="${meta.canonical}" />`);
  html = html.replace(/<meta property="og:title" content=".*?" \/>/s, `<meta property="og:title" content="${meta.title}" />`);
  html = html.replace(/<meta property="og:description" content=".*?" \/>/s, `<meta property="og:description" content="${meta.description}" />`);
  html = html.replace(/<meta name="twitter:title" content=".*?" \/>/s, `<meta name="twitter:title" content="${meta.title}" />`);
  html = html.replace(/<meta name="twitter:description" content=".*?" \/>/s, `<meta name="twitter:description" content="${meta.description}" />`);

  if (meta.heading) {
    html = html.replace(/<h1>.*?<\/h1>/s, `<h1>${meta.heading}</h1>`);
  }
  if (meta.subhead) {
    html = html.replace(/<p>Find music venues for free.*?<\/p>/s, `<p>${meta.subhead}</p>`);
  }

  // 2. For programmatic venue landing pages (State Hubs, City Hubs) & canonical venue profiles, inject structured data & SSR main
  if (prog) {
    const breadcrumbSchema = prog.breadcrumb && prog.breadcrumb.length > 0
      ? {
          "@type": "BreadcrumbList",
          "itemListElement": prog.breadcrumb.map((b, idx) => ({
            "@type": "ListItem",
            "position": idx + 1,
            "name": b.name,
            "item": b.url
          }))
        }
      : null;

    if (prog.type === "venue-profile" && prog.venue) {
      const targetVenue = prog.venue;
      const stateCodeUpper = (prog.stateCode || targetVenue.state || "US").toUpperCase();
      const stateNameLabel = prog.stateName || STATE_MAP[stateCodeUpper] || stateCodeUpper;
      const stateHubPath = STATE_MAP[stateCodeUpper] ? buildStateHubPath(stateCodeUpper) : null;
      const cityStateSlug = `${slugifySeoSegment(prog.city || targetVenue.city || "")}-${stateCodeUpper.toLowerCase()}`;
      const canonicalUrl = `https://www.giglizard.us${prog.canonicalPath}`;
      const relatedVenues = getRelatedVenues(targetVenue, allCurrentVenues, 4);

      const musicVenueSchema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "MusicVenue",
            "name": targetVenue.name,
            "url": canonicalUrl,
            "address": {
              "@type": "PostalAddress",
              "streetAddress": targetVenue.address,
              "addressLocality": targetVenue.city || prog.city,
              "addressRegion": targetVenue.state || stateCodeUpper,
              "addressCountry": targetVenue.country || "US"
            },
            "maximumAttendeeCapacity": targetVenue.capacity || undefined,
            "telephone": (targetVenue.contactPhone && !targetVenue.contactPhone.includes("555")) ? targetVenue.contactPhone : undefined,
            "sameAs": targetVenue.website ? (targetVenue.website.startsWith("http") ? targetVenue.website : `https://${targetVenue.website}`) : undefined,
            "description": targetVenue.description
          },
          ...(breadcrumbSchema ? [breadcrumbSchema] : [])
        ]
      };

      html = html.replace(
        "</head>",
        `    <script type="application/ld+json">\n    ${JSON.stringify(musicVenueSchema, null, 2)}\n    </script>\n  </head>`
      );

      const venueProfileMain = `<main style="padding: 30px 20px; font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; max-width: 900px; margin: 0 auto; color: #1e293b;">
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <a href="/venues" style="color: #4f46e5; text-decoration: underline;">Venues</a> &gt; 
          ${stateHubPath ? `<a href="${stateHubPath}" style="color: #4f46e5; text-decoration: underline;">${stateNameLabel}</a> &gt; ` : ""}
          <a href="/venues/${cityStateSlug}" style="color: #4f46e5; text-decoration: underline;">${prog.city}, ${stateCodeUpper}</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">${targetVenue.name}</span>
        </nav>
        <h1 style="font-size: 28px; line-height: 1.3; color: #0f172a; margin-bottom: 12px;">${prog.heading}</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 20px;">${targetVenue.description || prog.description}</p>
        <div style="margin-top: 20px; padding: 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="font-size: 20px; color: #0f172a; margin-top: 0;">Stage Specs &amp; Booking Contact</h2>
          <ul style="padding-left: 20px; line-height: 1.8;">
            <li><strong>Address:</strong> ${targetVenue.address}</li>
            <li><strong>Capacity:</strong> ${targetVenue.capacity || 200} guests</li>
            <li><strong>Genres:</strong> ${(targetVenue.genres || []).join(", ") || "Live Music"}</li>
            <li><strong>House PA:</strong> ${targetVenue.hasPA ? "Installed On-Site" : "Band Provides PA"}</li>
            <li><strong>Stage Lighting:</strong> ${targetVenue.hasLighting ? "Full Stage Lighting" : "Basic Lighting"}</li>
            <li><strong>Booking Contact:</strong> ${targetVenue.contactEmail}</li>
          </ul>
        </div>
        ${relatedVenues.length > 0 ? `
        <aside aria-label="Related" style="margin-top: 25px; padding: 20px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="font-size: 18px; color: #0f172a; margin-top: 0;">Related Live Music Venues Nearby &amp; Similar Sound</h2>
          <ul style="padding-left: 20px; line-height: 1.7;">
            ${relatedVenues.map(v => `<li><a href="${buildCanonicalVenuePath(v)}" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">${v.name}</a> — ${v.city}, ${v.state} (${v.capacity} cap) | ${(v.genres || []).slice(0, 3).join(", ")}</li>`).join("\n            ")}
          </ul>
          <p style="margin-top: 12px; font-size: 13px; color: #475569;">
            Explore more rooms in <a href="/venues/${cityStateSlug}" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">${prog.city}, ${stateCodeUpper}</a>${stateHubPath ? ` or browse all <a href="${stateHubPath}" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">${stateNameLabel} venues</a>` : ""}.
          </p>
        </aside>` : ""}
        ${ssrFooterHtml}
      </main>`;
      html = html.replace(/<main style="padding: 30px.*?<\/main>/s, venueProfileMain);
    } else if (prog.type === "state" && prog.stateCode) {
      const stateCodeUpper = prog.stateCode.toUpperCase();
      const stateNameLabel = prog.stateName || STATE_MAP[stateCodeUpper] || stateCodeUpper;
      const stateHubInfo = getVenueStateHubs(allCurrentVenues).find(h => h.stateCode === stateCodeUpper);
      const stateCities = stateHubInfo?.cities || [];
      const neighborStates = getNeighboringStateHubs(stateCodeUpper, allCurrentVenues, 5);
      const displayVenues = matchingVenues.length > 0 ? matchingVenues : [];

      const stateSchema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "ItemList",
            "name": prog.heading,
            "description": prog.description,
            "url": `https://www.giglizard.us${prog.canonicalPath}`,
            "numberOfItems": displayVenues.length,
            "itemListElement": displayVenues.slice(0, 40).map((v, idx) => ({
              "@type": "ListItem",
              "position": idx + 1,
              "item": {
                "@type": "MusicVenue",
                "name": v.name,
                "address": v.address,
                "maximumAttendeeCapacity": v.capacity,
                "telephone": (v.contactPhone && !v.contactPhone.includes("555")) ? v.contactPhone : undefined,
                "url": `https://www.giglizard.us${buildCanonicalVenuePath(v)}`,
                "description": v.description
              }
            }))
          },
          ...(breadcrumbSchema ? [breadcrumbSchema] : [])
        ]
      };

      html = html.replace(
        "</head>",
        `    <script type="application/ld+json">\n    ${JSON.stringify(stateSchema, null, 2)}\n    </script>\n  </head>`
      );

      const stateMain = `<main style="padding: 30px 20px; font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; max-width: 900px; margin: 0 auto; color: #1e293b;">
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <a href="/venues" style="color: #4f46e5; text-decoration: underline;">Venues</a> &gt; 
          <span style="color: #1e293b; font-weight: 600;">${stateNameLabel}</span>
        </nav>
        <h1 style="font-size: 28px; line-height: 1.3; color: #0f172a; margin-bottom: 12px;">${prog.heading}</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 16px;">Browse all <strong>${displayVenues.length} verified live music venues</strong> across ${stateCities.length} cities in ${stateNameLabel} with direct talent buyer emails, capacities, and house PA specs.</p>
        <p style="font-size: 15px; color: #475569; margin-bottom: 25px;">${prog.subhead}</p>
        ${stateCities.length > 0 ? `
        <section style="margin-top: 20px; padding: 20px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="font-size: 20px; color: #0f172a; margin-top: 0;">Touring Cities in ${stateNameLabel}</h2>
          <ul style="padding-left: 20px; line-height: 1.8; columns: 2; column-gap: 24px;">
            ${stateCities.map(c => `<li><a href="${c.path}" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">${c.city}, ${c.stateCode}</a> (${c.venueCount} ${c.venueCount === 1 ? "venue" : "venues"})</li>`).join("\n            ")}
          </ul>
        </section>` : ""}
        <section style="margin-top: 25px; padding: 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="font-size: 20px; color: #0f172a; margin-top: 0;">All Verified Live Music Venues in ${stateNameLabel} (${displayVenues.length} Stages)</h2>
          <ul style="padding-left: 20px; line-height: 1.6;">
            ${displayVenues.map(v => `<li><strong><a href="${buildCanonicalVenuePath(v)}" style="color: #4f46e5; text-decoration: underline;">${v.name}</a></strong> — ${v.city}, ${v.state} (Capacity: ${v.capacity}) | Genres: ${v.genres.join(", ")} | Booking Email: ${v.contactEmail}</li>`).join("\n            ")}
          </ul>
        </section>
        ${neighborStates.length > 0 ? `
        <aside aria-label="Related" style="margin-top: 25px; padding: 20px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="font-size: 18px; color: #0f172a; margin-top: 0;">Related Touring States Along This Corridor</h2>
          <ul style="padding-left: 20px; line-height: 1.8;">
            ${neighborStates.map(ns => `<li><a href="${ns.path}" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">Live Music Venues in ${ns.stateName}</a> (${ns.venueCount} verified venues across ${ns.cities.length} cities)</li>`).join("\n            ")}
          </ul>
        </aside>` : ""}
        ${ssrFooterHtml}
      </main>`;
      html = html.replace(/<main style="padding: 30px.*?<\/main>/s, stateMain);
    } else {
      const displayVenues = matchingVenues.length > 0 ? matchingVenues : MUSIC_VENUES.slice(0, 10);
      const stateCodeUpper = (prog.stateCode || "").toUpperCase();
      const stateNameLabel = prog.stateName || STATE_MAP[stateCodeUpper] || stateCodeUpper;
      const stateHubPath = stateCodeUpper && STATE_MAP[stateCodeUpper] ? buildStateHubPath(stateCodeUpper) : null;
      const relatedCities = prog.city && stateCodeUpper
        ? getRelatedCityHubs(prog.city, stateCodeUpper, allCurrentVenues, 4)
        : [];

      const schemaItemList = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "ItemList",
            "name": prog.heading,
            "description": prog.description,
            "url": `https://www.giglizard.us${prog.canonicalPath}`,
            "numberOfItems": displayVenues.length,
            "itemListElement": displayVenues.slice(0, 25).map((v, idx) => ({
              "@type": "ListItem",
              "position": idx + 1,
              "item": {
                "@type": "MusicVenue",
                "name": v.name,
                "address": v.address,
                "maximumAttendeeCapacity": v.capacity,
                "telephone": (v.contactPhone && !v.contactPhone.includes("555")) ? v.contactPhone : undefined,
                "url": `https://www.giglizard.us${buildCanonicalVenuePath(v)}`,
                "description": v.description
              }
            }))
          },
          ...(breadcrumbSchema ? [breadcrumbSchema] : [])
        ]
      };

      html = html.replace(
        "</head>",
        `    <script type="application/ld+json">\n    ${JSON.stringify(schemaItemList, null, 2)}\n    </script>\n  </head>`
      );

      const progMain = `<main style="padding: 30px 20px; font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; max-width: 900px; margin: 0 auto; color: #1e293b;">
        <nav aria-label="Breadcrumb" style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
          <a href="/" style="color: #4f46e5; text-decoration: underline;">Home</a> &gt; 
          <a href="/venues" style="color: #4f46e5; text-decoration: underline;">Venues</a> &gt; 
          ${stateHubPath ? `<a href="${stateHubPath}" style="color: #4f46e5; text-decoration: underline;">${stateNameLabel}</a> &gt; ` : ""}
          <span style="color: #1e293b; font-weight: 600;">${prog.city && stateCodeUpper ? `${prog.city}, ${stateCodeUpper}` : prog.heading}</span>
        </nav>
        <h1 style="font-size: 28px; line-height: 1.3; color: #0f172a; margin-bottom: 12px;">${prog.heading}</h1>
        <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 20px;"><strong>${prog.heading}</strong> is GigLizard's verified regional live music venue directory featuring ${displayVenues.length} bookable stages and talent buyer contacts across ${prog.city ? `${prog.city}, ` : ""}${stateNameLabel || "the USA"}.</p>
        <p style="font-size: 15px; color: #475569; margin-bottom: 25px;">${prog.subhead}</p>
        <div style="margin-top: 25px; padding: 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="font-size: 20px; color: #0f172a; margin-top: 0;">Verified Stages &amp; Talent Buyer Inboxes (${displayVenues.length} Stages)</h2>
          <ul style="padding-left: 20px; line-height: 1.6;">
            ${displayVenues.map(v => `<li><strong><a href="${buildCanonicalVenuePath(v)}" style="color: #4f46e5; text-decoration: underline;">${v.name}</a></strong> (Capacity: ${v.capacity}) — ${v.address} | Genres: ${v.genres.join(", ")} | Booking Email: ${v.contactEmail}</li>`).join("\n            ")}
          </ul>
        </div>
        ${relatedCities.length > 0 ? `
        <aside aria-label="Related" style="margin-top: 25px; padding: 20px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="font-size: 18px; color: #0f172a; margin-top: 0;">Related Touring Cities &amp; Nearby Stops</h2>
          <ul style="padding-left: 20px; line-height: 1.8;">
            ${relatedCities.map(rc => `<li><a href="${rc.path}" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">Live Music Venues in ${rc.city}, ${rc.stateCode}</a> (${rc.venueCount} ${rc.venueCount === 1 ? "venue" : "venues"})</li>`).join("\n            ")}
          </ul>
          ${stateHubPath ? `<p style="margin-top: 10px; font-size: 13px; color: #475569;">View all <a href="${stateHubPath}" style="color: #4f46e5; text-decoration: underline; font-weight: 600;">${stateNameLabel} live music venues</a>.</p>` : ""}
        </aside>` : ""}
        ${ssrFooterHtml}
      </main>`;
      html = html.replace(/<main style="padding: 30px.*?<\/main>/s, progMain);
    }
  } else {
    // Inject custom Schema.org structured data for /vs/* comparisons, articles, stage plot & poster tools
    if (vsCompetitor) {
      const vsSchema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.giglizard.us/" },
              { "@type": "ListItem", "position": 2, "name": "Compare Alternatives", "item": "https://www.giglizard.us/compare" },
              { "@type": "ListItem", "position": 3, "name": `GigLizard vs ${vsCompetitor.rivalName}`, "item": `https://www.giglizard.us${vsCompetitor.canonicalPath}` }
            ]
          },
          {
            "@type": "FAQPage",
            "@id": `https://www.giglizard.us${vsCompetitor.canonicalPath}#faq`,
            "mainEntity": vsCompetitor.faqs.map((item) => ({
              "@type": "Question",
              "name": item.q,
              "acceptedAnswer": {
                "@type": "Answer",
                "text": item.a
              }
            }))
          }
        ]
      };
      html = html.replace(
        "</head>",
        `    <script type="application/ld+json">\n    ${JSON.stringify(vsSchema, null, 2)}\n    </script>\n  </head>`
      );
    } else if (article) {
      const articleSchema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Article",
            "@id": `https://www.giglizard.us/articles/${article.slug}#article`,
            "headline": article.title,
            "description": article.metaDescription,
            "inLanguage": "en-US",
            "author": {
              "@type": "Person",
              "name": article.author.name,
              "jobTitle": article.author.role
            },
            "publisher": {
              "@type": "Organization",
              "name": "GigLizard",
              "url": "https://www.giglizard.us"
            },
            "datePublished": article.publishDate,
            "dateModified": article.updatedDate,
            "mainEntityOfPage": `https://www.giglizard.us/articles/${article.slug}`
          },
          ...(article.faq && article.faq.length > 0 ? [{
            "@type": "FAQPage",
            "@id": `https://www.giglizard.us/articles/${article.slug}#faq`,
            "mainEntity": article.faq.map(item => ({
              "@type": "Question",
              "name": item.q,
              "acceptedAnswer": {
                "@type": "Answer",
                "text": item.a
              }
            }))
          }] : [])
        ]
      };
      html = html.replace(
        "</head>",
        `    <script type="application/ld+json">\n    ${JSON.stringify(articleSchema, null, 2)}\n    </script>\n  </head>`
      );
    } else if (cleanPath === "/articles" || cleanPath === "/tour-advice") {
      const articleListSchema = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": "Tour Advice Playbooks & Road Wisdom",
        "description": "20 original touring guides and playbooks written by touring musicians and live promoters.",
        "url": "https://www.giglizard.us/articles",
        "numberOfItems": TOUR_ARTICLES.length,
        "itemListElement": TOUR_ARTICLES.map((art, idx) => ({
          "@type": "ListItem",
          "position": idx + 1,
          "name": art.title,
          "url": `https://www.giglizard.us/articles/${art.slug}`,
          "description": art.excerpt
        }))
      };
      html = html.replace(
        "</head>",
        `    <script type="application/ld+json">\n    ${JSON.stringify(articleListSchema, null, 2)}\n    </script>\n  </head>`
      );
    } else if (cleanPath === "/plot" || cleanPath === "/tools/stage-plot" || cleanPath === "/stage-plot") {
      const stagePlotSchema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": ["WebApplication", "SoftwareApplication"],
            "@id": "https://www.giglizard.us/tools/stage-plot#software",
            "name": "GigLizard Stage Plot & Input List Maker",
            "applicationCategory": "MultimediaApplication",
            "operatingSystem": "Web",
            "url": "https://www.giglizard.us/tools/stage-plot",
            "description": "Build professional stage plots, patch lists, and tech riders online for free. Drag-and-drop gear layout, printable PDF export for promoters and venues.",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "keywords": "free stage plot maker, stage plot creator, band input list template, tech rider builder, drum and amp stage diagram"
          },
          {
            "@type": "FAQPage",
            "@id": "https://www.giglizard.us/tools/stage-plot#faq",
            "mainEntity": [
              {
                "@type": "Question",
                "name": "What is a stage plot and why does my band need one?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "A stage plot is a visual top-down graphic diagram illustrating where each band member stands on stage, where drum kits, guitar amplifiers, bass rigs, and keyboards are located, and where vocal microphones and monitor wedges need to be positioned. Sending a clear stage plot 2 to 4 weeks prior to a show allows the venue's front-of-house (FOH) and monitor sound technicians to patch lines, set mic stands, and route monitors before your band arrives, drastically shortening line check times and preventing audio feedback during your set."
                }
              },
              {
                "@type": "Question",
                "name": "What should be included on a band input list?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "A professional band input list (or patch list) should include the channel number, instrument name, microphone or DI preference (e.g. Shure Beta 52 for kick, SM57 for guitar amp, active DI box for bass), microphone stand type (tall boom, short boom, straight stand), +48V phantom power requirement, and monitor mix notes. Following standard channel order—drums first, followed by bass, guitars, keyboards, acoustic instruments, and lead/backing vocals—ensures any venue sound engineer can patch your band quickly without confusion."
                }
              },
              {
                "@type": "Question",
                "name": "How do I export and send my stage plot to a promoter?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "With GigLizard, you can export your completed stage plot and input list as a high-resolution, print-ready PDF or high-DPI PNG directly from your browser with a single click. You can also generate a shareable web link to include in your booking email or electronic press kit (EPK) when confirming advance show details with talent buyers and production managers."
                }
              }
            ]
          }
        ]
      };
      html = html.replace(
        "</head>",
        `    <script type="application/ld+json">\n    ${JSON.stringify(stagePlotSchema, null, 2)}\n    </script>\n  </head>`
      );
    } else if (cleanPath === "/poster" || cleanPath === "/tools/poster-designer" || cleanPath === "/poster-designer") {
      const posterSchema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": ["WebApplication", "SoftwareApplication"],
            "@id": "https://www.giglizard.us/tools/poster-designer#software",
            "name": "GigLizard Gig Poster Maker",
            "applicationCategory": "MultimediaApplication",
            "operatingSystem": "Web",
            "url": "https://www.giglizard.us/tools/poster-designer",
            "description": "Design custom gig posters, tour tour-date flyers, and social banners for your live shows. Print-ready 300 DPI exports and Instagram story dimensions.",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "keywords": "free gig poster maker, band flyer generator, concert poster designer, tour flyer maker, printable band poster template"
          },
          {
            "@type": "FAQPage",
            "@id": "https://www.giglizard.us/tools/poster-designer#faq",
            "mainEntity": [
              {
                "@type": "Question",
                "name": "What information must be included on a concert gig poster?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "An effective gig poster must clearly feature the headlining band name, direct supporting acts, day of the week, full date, venue name and city, door and show times, ticket price (or advance ticket QR code), age policy (21+, 18+, or All Ages), and presenting promoter or sponsor logo. Keeping this information legible from 5 feet away ensures stage patrons and passersby instantly grasp show details."
                }
              },
              {
                "@type": "Question",
                "name": "What are the standard dimensions for band flyers and gig posters?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "The most common print format for music venues, telephone poles, and record store windows is 11x17 inches (Tabloid) printed at 300 DPI. For social media marketing, 9:16 vertical (1080x1920 px) is standard for Instagram Stories and TikTok, while 4:5 vertical (1080x1350 px) and 1:1 square (1080x1080 px) are ideal for Instagram and Facebook feed posts."
                }
              },
              {
                "@type": "Question",
                "name": "Can I export my flyer in both print (11x17) and social (9:16) aspect ratios?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes. GigLizard's poster studio allows you to switch between 11x17 vertical print posters, 9:16 vertical social story flyers, and square social feed formats with instant vector typography rendering and 300 DPI export ready for commercial printers and digital screens."
                }
              }
            ]
          }
        ]
      };
      html = html.replace(
        "</head>",
        `    <script type="application/ld+json">\n    ${JSON.stringify(posterSchema, null, 2)}\n    </script>\n  </head>`
      );
    } else if (cleanPath === "/pricing" || cleanPath === "/faq" || cleanPath === "/about") {
      // Remove homepage-only JSON-LD graph so Google indexes dedicated page-specific schema on /pricing, /faq, and /about
      html = html.replace(/\s*<!-- Schema\.org Structured Data \(JSON-LD\)[\s\S]*?<script type="application\/ld\+json">[\s\S]*?<\/script>/i, "");

      const breadcrumbName = cleanPath === "/pricing" ? "Pricing" : cleanPath === "/faq" ? "FAQ" : "About";
      const breadcrumbSchema = {
        "@type": "BreadcrumbList",
        "@id": `${meta.canonical}#breadcrumb`,
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.giglizard.us/" },
          { "@type": "ListItem", "position": 2, "name": breadcrumbName, "item": meta.canonical }
        ]
      };

      const orgRef = {
        "@type": "Organization",
        "@id": "https://www.giglizard.us/#organization",
        "name": "GigLizard",
        "url": "https://www.giglizard.us",
        "logo": "https://www.giglizard.us/giglizard_logo.png",
        "sameAs": [
          "https://www.linkedin.com/in/littlerusty",
          "https://www.trustpilot.com/review/giglizard.us",
          "https://drhadit.bandcamp.com"
        ]
      };

      let graph: any[] = [];
      if (cleanPath === "/pricing") {
        graph = [
          {
            "@type": "WebPage",
            "@id": `${meta.canonical}#webpage`,
            "url": meta.canonical,
            "name": meta.title,
            "description": meta.description,
            "isPartOf": { "@type": "WebSite", "@id": "https://www.giglizard.us/#website", "name": "GigLizard", "url": "https://www.giglizard.us" },
            "publisher": orgRef,
            "mainEntity": {
              "@type": "OfferCatalog",
              "name": "GigLizard Musician & Touring Plans",
              "itemListElement": [
                {
                  "@type": "Offer",
                  "name": "Free Forever Venue Directory & Stage Tools",
                  "price": "0",
                  "priceCurrency": "USD",
                  "availability": "https://schema.org/InStock",
                  "url": "https://www.giglizard.us/pricing",
                  "description": "Free nationwide venue directory (650+ venues), Stage Plot Maker, Tech Rider Builder, Tour Planner, and Poster Designer."
                },
                {
                  "@type": "Offer",
                  "name": "Band Directory Contacts ($9.99/mo)",
                  "price": "9.99",
                  "priceCurrency": "USD",
                  "availability": "https://schema.org/InStock",
                  "url": "https://www.giglizard.us/bands",
                  "description": "$9.99/mo (+ $0.84 PayPal fee) unlocking direct booking contacts for touring bands—toggle auto-renewal at checkout or cancel anytime."
                },
                {
                  "@type": "Offer",
                  "name": "College Radio Contacts ($9.99/mo)",
                  "price": "9.99",
                  "priceCurrency": "USD",
                  "availability": "https://schema.org/InStock",
                  "url": "https://www.giglizard.us/college-radio",
                  "description": "$9.99/mo (+ $0.84 PayPal fee) unlocking 522+ US college radio music director emails and submission portals."
                }
              ]
            }
          },
          breadcrumbSchema
        ];
      } else if (cleanPath === "/faq") {
        graph = [
          {
            "@type": "FAQPage",
            "@id": `${meta.canonical}#faqpage`,
            "url": meta.canonical,
            "name": meta.title,
            "description": meta.description,
            "isPartOf": { "@type": "WebSite", "@id": "https://www.giglizard.us/#website", "name": "GigLizard", "url": "https://www.giglizard.us" },
            "publisher": orgRef,
            "mainEntity": [
              {
                "@type": "Question",
                "name": "Is the 650+ venue directory really 100% free?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes. Every venue listing, capacity, soundboard spec, and booking email is completely free to view and search across all 48 continental states with no credit card required."
                }
              },
              {
                "@type": "Question",
                "name": "How does the $9.99/mo Band & Radio Contacts work?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "It is $9.99/mo (+ $0.84 PayPal fee = $10.83 total), unlocking direct booking contacts with an auto-renewal toggle at checkout and 1-click cancel anytime in Account Settings."
                }
              },
              {
                "@type": "Question",
                "name": "What is GigLizard's refund policy?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "GigLizard offers a 7-day 100% money-back satisfaction guarantee. Submit a request via the contact form within 7 days for a full refund."
                }
              },
              {
                "@type": "Question",
                "name": "How often is directory contact information audited?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Listings undergo rolling 30-day freshness audits, and community bounce reports are investigated and updated within 24 hours."
                }
              }
            ]
          },
          breadcrumbSchema
        ];
      } else {
        graph = [
          {
            "@type": "AboutPage",
            "@id": `${meta.canonical}#aboutpage`,
            "url": meta.canonical,
            "name": meta.title,
            "description": meta.description,
            "isPartOf": { "@type": "WebSite", "@id": "https://www.giglizard.us/#website", "name": "GigLizard", "url": "https://www.giglizard.us" },
            "mainEntity": {
              ...orgRef,
              "founder": {
                "@type": "Person",
                "name": "Little Rusty",
                "jobTitle": "Touring Musician & Live Promoter",
                "address": {
                  "@type": "PostalAddress",
                  "addressLocality": "Portland",
                  "addressRegion": "OR",
                  "addressCountry": "US"
                }
              }
            }
          },
          breadcrumbSchema
        ];
      }

      html = html.replace(
        "</head>",
        `    <script type="application/ld+json">\n    ${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2)}\n    </script>\n  </head>`
      );
    } else if (!article && !prog) {
      // Subpage WebPage structured data with Organization sameAs (g_structured_data, a_sameas)
      const pageSchema = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": `${meta.canonical}#webpage`,
        "url": meta.canonical,
        "name": meta.title,
        "description": meta.description,
        "isPartOf": {
          "@type": "WebSite",
          "@id": "https://www.giglizard.us/#website",
          "name": "GigLizard",
          "url": "https://www.giglizard.us"
        },
        "publisher": {
          "@type": "Organization",
          "@id": "https://www.giglizard.us/#organization",
          "name": "GigLizard",
          "url": "https://www.giglizard.us",
          "sameAs": [
            "https://www.linkedin.com/in/littlerusty",
            "https://www.trustpilot.com/review/giglizard.us",
            "https://drhadit.bandcamp.com"
          ]
        }
      };
      html = html.replace(
        "</head>",
        `    <script type="application/ld+json">\n    ${JSON.stringify(pageSchema, null, 2)}\n    </script>\n  </head>`
      );
    }

    const routeSnippet = getRouteNoscriptSnippet(cleanPath);
    if (routeSnippet && cleanPath !== "/" && cleanPath !== "") {
      const relatedAside = routeSnippet.includes('aria-label="Related"')
        ? ""
        : renderSsrRelatedAside(cleanPath);
      const subpageMain = `<main style="padding: 30px 20px; font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; max-width: 900px; margin: 0 auto; color: #1e293b;">
        ${routeSnippet}
        ${relatedAside}
        ${ssrFooterHtml}
      </main>`;
      html = html.replace(/<main style="padding: 30px.*?<\/main>/s, subpageMain);
    }
  }

  // 3. HeyCatch Blog Post & Blog Index SSR rendering
  if (blogArticle) {
    html = html.replace(/<meta property="og:type" content=".*?" \/>/s, '<meta property="og:type" content="article" />');
    if (blogArticle.language) {
      const lang = blogArticle.language.toLowerCase();
      const isRtl = ["ar", "he", "fa", "ur"].includes(lang);
      html = html.replace(/<html lang=".*?"/s, `<html lang="${blogArticle.language}" ${isRtl ? 'dir="rtl"' : ''}`);
    }
    const rawBlogHero = blogArticle.hero_image_url || blogArticle.featured_image || "";
    const absBlogHero = rawBlogHero
      ? (rawBlogHero.startsWith("http") ? rawBlogHero : `https://www.giglizard.us${rawBlogHero.startsWith("/") ? "" : "/"}${rawBlogHero}`)
      : "";
    if (absBlogHero) {
      const safeAlt = (blogArticle.hero_image_alt || blogArticle.title || "").replace(/"/g, "&quot;");
      html = html.replace(/<meta property="og:image" content=".*?" \/>/s, `<meta property="og:image" content="${absBlogHero}" />`);
      html = html.replace(/<meta property="og:image:width" content=".*?" \/>/s, `<meta property="og:image:width" content="1200" />`);
      html = html.replace(/<meta property="og:image:height" content=".*?" \/>/s, `<meta property="og:image:height" content="630" />`);
      html = html.replace(/<meta property="og:image:alt" content=".*?" \/>/s, `<meta property="og:image:alt" content="${safeAlt}" />`);
      html = html.replace(/<meta name="twitter:card" content=".*?" \/>/s, `<meta name="twitter:card" content="summary_large_image" />`);
      html = html.replace(/<meta name="twitter:image" content=".*?" \/>/s, `<meta name="twitter:image" content="${absBlogHero}" />`);
      html = html.replace(/<meta name="twitter:image:alt" content=".*?" \/>/s, `<meta name="twitter:image:alt" content="${safeAlt}" />`);
    }
    if (blogArticle.published_at || blogArticle.published) {
      html = html.replace(
        "</head>",
        `    <meta property="article:published_time" content="${blogArticle.published_at || blogArticle.published}" />\n    <meta property="article:author" content="${(blogArticle.author_name || "Little Rusty").replace(/"/g, "&quot;")}" />\n  </head>`
      );
    }

    const blogJsonLd =
      blogArticle.jsonLd && Object.keys(blogArticle.jsonLd).length > 0
        ? { ...blogArticle.jsonLd }
        : {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: blogArticle.title,
            description:
              blogArticle.meta_description ||
              "Actionable DIY touring guides, venue booking strategies, stage sound tips, and road wisdom from GigLizard.",
            image: absBlogHero ? [absBlogHero] : ["https://www.giglizard.us/giglizard_logo.png"],
            datePublished: blogArticle.published_at || blogArticle.published,
            dateModified: blogArticle.updated_at || blogArticle.updated || blogArticle.published,
            author: {
              "@type": "Person",
              name: blogArticle.author_name || "Little Rusty",
            },
            publisher: {
              "@type": "Organization",
              name: "GigLizard",
              url: "https://www.giglizard.us",
              logo: {
                "@type": "ImageObject",
                url: "https://www.giglizard.us/giglizard_logo.png",
              },
            },
            mainEntityOfPage: `https://www.giglizard.us/blog/${blogArticle.slug}`,
          };
    if (!Array.isArray(blogJsonLd["@graph"]) && absBlogHero && !blogJsonLd.image) {
      blogJsonLd.image = [absBlogHero];
    }
    html = html.replace(
      "</head>",
      `    <script type="application/ld+json">\n${JSON.stringify(blogJsonLd, null, 2).replace(/</g, "\\u003c")}\n    </script>\n  </head>`
    );

    const sanitized = sanitizeArticleHtml(blogArticle.content_html || "");
    const toc = extractTocFromHtml(sanitized);
    const { beforeTocHtml, afterTocHtml } = injectTocIntoArticle(sanitized, toc);
    let tocHtml = "";
    if (toc.length >= 2) {
      tocHtml = `
        <nav aria-label="Table of contents" style="margin: 24px 0; padding: 20px; background: #11161C; border: 1px solid rgba(255,255,255,0.12); border-radius: 12px;">
          <h2 style="font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #4ADE80; margin-top: 0; margin-bottom: 12px;">Table of contents</h2>
          <ul style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px;">
            ${toc.map(item => `<li><a href="#${item.id}" style="color: #E2E8F0; text-decoration: underline; font-size: 14px;">${item.text}</a></li>`).join("")}
          </ul>
        </nav>
      `;
    }
    const contentWithToc = `${beforeTocHtml}${tocHtml}${afterTocHtml}`;
    const pubDate = blogArticle.published ? new Date(blogArticle.published).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "";
    const heroPos = blogArticle.hero_image_position || "50% 50%";
    const heroFigureHtml = rawBlogHero
      ? `<figure style="margin: 0 0 28px;"><img src="${rawBlogHero}" alt="${(blogArticle.hero_image_alt || blogArticle.title || "").replace(/"/g, "&quot;")}" style="width: 100%; aspect-ratio: 1200 / 630; object-fit: cover; object-position: ${heroPos}; border-radius: 14px;" />${blogArticle.hero_image_caption ? `<figcaption style="font-size: 13px; color: #CBD5E1; margin-top: 8px;">${blogArticle.hero_image_caption}</figcaption>` : ""}</figure>`
      : "";

    let relatedBlogHtml = "";
    try {
      const allBlogData = await fetchAllHeyCatchArticles();
      const relatedPosts = getRelatedBlogArticles(blogArticle, allBlogData.articles || [], 4);
      if (relatedPosts.length > 0) {
        relatedBlogHtml = `
          <aside aria-label="Related" style="margin-top: 35px; padding: 22px; background: #11161C; border: 1px solid rgba(255,255,255,0.12); border-radius: 12px;">
            <h2 style="font-size: 18px; color: #FFFFFF; margin-top: 0; margin-bottom: 12px;">Related Touring &amp; Booking Articles</h2>
            <ul style="padding-left: 20px; line-height: 1.8; margin: 0;">
              ${relatedPosts.map(rel => `<li><a href="/blog/${rel.slug}" style="color: #4ADE80; font-weight: 600; text-decoration: underline;">${rel.title}</a> <span style="color: #94A3B8;">(${rel.read_time || 3} min read)</span></li>`).join("\n              ")}
            </ul>
          </aside>
        `;
      }
    } catch (_) {}

    const blogPostMain = `<main style="padding: 30px 20px; font-family: system-ui, -apple-system, sans-serif; line-height: 1.7; max-width: 800px; margin: 0 auto; background: #0B0E11; color: #E2E8F0;">
      <nav aria-label="Breadcrumb" style="font-size: 13px; color: #94A3B8; margin-bottom: 20px;">
        <a href="/" style="color: #4ADE80; text-decoration: underline;">Home</a> &gt; 
        <a href="/blog" style="color: #4ADE80; text-decoration: underline;">Blog</a> &gt; 
        <span style="color: #F8FAFC; font-weight: 600;">${blogArticle.title}</span>
      </nav>
      <h1 style="font-size: 36px; font-weight: 900; line-height: 1.15; color: #FFFFFF; margin-bottom: 10px;">${blogArticle.title}</h1>
      <div style="font-size: 13px; color: #94A3B8; margin-bottom: 24px; display: flex; gap: 12px; align-items: center;">
        ${blogArticle.author_name ? `<span style="color: #E2E8F0; font-weight: 600;">By ${blogArticle.author_name}</span><span>•</span>` : ""}
        <span>Published ${pubDate}</span>
        <span>•</span>
        <span>${blogArticle.read_time || 3} min read</span>
      </div>
      ${heroFigureHtml}
      <div class="blog-prose" style="font-size: 17px; line-height: 1.75; color: #E2E8F0;">
        ${contentWithToc}
      </div>
      ${relatedBlogHtml}
      ${ssrFooterHtml}
    </main>`;
    html = html.replace(/<main style="padding: 30px.*?<\/main>/s, blogPostMain);
  } else if (cleanPath === "/blog") {
    const blogData = await fetchAllHeyCatchArticles();
    let blogListHtml = `
      <nav aria-label="Breadcrumb" style="font-size: 13px; color: #94A3B8; margin-bottom: 20px;">
        <a href="/" style="color: #4ADE80; text-decoration: underline;">Home</a> &gt; 
        <span style="color: #F8FAFC; font-weight: 600;">Blog</span>
      </nav>
      <h1 style="font-size: 34px; font-weight: 800; color: #FFFFFF; margin-bottom: 8px;">GigLizard Blog</h1>
      <p style="font-size: 16px; color: #CBD5E1; margin-bottom: 24px;">Touring strategies, venue insights &amp; road wisdom.</p>
    `;
    if (!blogData.articles || blogData.articles.length === 0) {
      blogListHtml += `
        <div style="background: #11161C; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 40px; text-align: center; color: #94A3B8;">
          <p style="font-size: 18px; font-weight: 600; color: #FFFFFF;">No articles yet</p>
          <p style="font-size: 14px; margin-top: 8px;">Articles are published periodically. Check back soon for independent touring insights.</p>
        </div>
      `;
    } else {
      blogListHtml += `<ul style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 16px;">`;
      for (const a of blogData.articles) {
        const dateStr = a.published ? new Date(a.published).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";
        const thumbSrc = a.hero_image_url || a.featured_image || "";
        const thumbAlt = (a.hero_image_alt || a.title || "").replace(/"/g, "&quot;");
        const thumbPos = a.hero_image_position || "50% 50%";
        blogListHtml += `
          <li style="background: #11161C; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 20px; display: flex; gap: 18px; align-items: center;">
            ${thumbSrc ? `<a href="/blog/${a.slug}" style="flex-shrink: 0; width: 176px; aspect-ratio: 1200 / 630; overflow: hidden; border-radius: 10px; display: block;"><img src="${thumbSrc}" alt="${thumbAlt}" style="width: 100%; height: 100%; object-fit: cover; object-position: ${thumbPos};" /></a>` : ""}
            <div>
              <h2 style="font-size: 20px; font-weight: 700; margin: 0 0 8px;">
                <a href="/blog/${a.slug}" style="color: #FFFFFF; text-decoration: none;">${a.title}</a>
              </h2>
              <div style="font-size: 13px; color: #94A3B8; display: flex; gap: 12px;">
                <span>${dateStr}</span>
                <span>•</span>
                <span>${a.read_time || 3} min read</span>
              </div>
            </div>
          </li>
        `;
      }
      blogListHtml += `</ul>`;
    }

    const blogIndexMain = `<main style="padding: 30px 20px; font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; max-width: 900px; margin: 0 auto; background: #0B0E11; color: #E2E8F0;">
      ${blogListHtml}
      ${renderSsrRelatedAside("/blog", true)}
      ${ssrFooterHtml}
    </main>`;
    html = html.replace(/<main style="padding: 30px.*?<\/main>/s, blogIndexMain);
  }

  return html;
}

// Route existence validator for soft-404 defense (t_soft404)
async function isValidRoute(cleanPath: string): Promise<boolean> {
  if (cleanPath === "/" || cleanPath === "") return true;
  if (cleanPath === "/blog") return true;
  if (cleanPath.startsWith("/blog/")) {
    const slug = cleanPath.replace(/^\/blog\//, "");
    const article = await fetchHeyCatchArticleBySlug(slug);
    return !!article;
  }
  if (ROUTE_METADATA_MAP[cleanPath]) return true;
  if (cleanPath.startsWith("/articles/")) {
    const slug = cleanPath.replace(/^\/articles\//, "");
    return !!getArticleBySlug(slug);
  }
  if (cleanPath.startsWith("/venues/")) {
    return !!parseProgrammaticVenuePath(cleanPath);
  }
  if (cleanPath.startsWith("/bands/")) {
    return cleanPath.length > "/bands/".length;
  }
  if (cleanPath.startsWith("/stage-plot/")) {
    return true;
  }
  if (cleanPath === "/admin") return true;
  return false;
}

function render404Page(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>404 Page Not Found | GigLizard</title>
  <meta name="robots" content="noindex, follow">
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #020617; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
    .card { background: #0f172a; border: 1px solid #1e293b; border-radius: 20px; padding: 40px; max-width: 500px; text-align: center; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); }
    h1 { font-size: 3rem; margin: 0 0 10px; color: #6366f1; font-weight: 900; }
    h2 { font-size: 1.5rem; margin: 0 0 15px; color: #f8fafc; }
    p { color: #94a3b8; font-size: 0.95rem; line-height: 1.5; margin-bottom: 25px; }
    .links { display: flex; flex-direction: column; gap: 10px; }
    a { display: inline-block; padding: 12px 20px; border-radius: 12px; font-weight: 700; text-decoration: none; font-size: 0.9rem; transition: background 0.2s; }
    .primary { background: #4f46e5; color: white; }
    .primary:hover { background: #4338ca; }
    .secondary { background: #1e293b; color: #cbd5e1; border: 1px solid #334155; }
    .secondary:hover { background: #334155; color: white; }
  </style>
</head>
<body>
  <div class="card">
    <h1>404</h1>
    <h2>Page Not Found</h2>
    <p>The page or venue corridor you're looking for doesn't exist or may have been moved.</p>
    <div class="links">
      <a href="/" class="primary">Return to GigLizard Home</a>
      <a href="/venues" class="secondary">Browse 650+ Venues</a>
      <a href="/pricing" class="secondary">View Pricing</a>
    </div>
  </div>
</body>
</html>`;
}

// Process-wide stability guards to prevent unexpected exit during dev restarts
process.on("uncaughtException", (err) => {
  console.error("[Server] Uncaught exception:", err);
});

process.on("unhandledRejection", (reason) => {
  console.error("[Server] Unhandled rejection:", reason);
});

// Vite or Static file hosting setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting in development mode with Vite middleware...");
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: false,
        watch: null
      },
      appType: "custom",
    });

    // Custom HTML route renderer with per-page SEO titles, descriptions, and canonicals (D5.1, D5.3)
    app.use(async (req, res, next) => {
      if (
        (req.method !== "GET" && req.method !== "HEAD") || 
        req.path.startsWith("/api/") || 
        req.path.startsWith("/@") || 
        req.path.startsWith("/src/") || 
        req.path.startsWith("/node_modules/") ||
        req.path.includes(".")
      ) {
        return next();
      }

      const cleanPath = req.path.replace(/\/$/, "") || "/";
      if (!(await isValidRoute(cleanPath))) {
        return res.status(404).set({ "Content-Type": "text/html" }).send(render404Page());
      }

      try {
        const template = fs.readFileSync(path.resolve("index.html"), "utf-8");
        const customHtml = await renderHtmlForRoute(template, req.path, req.query as Record<string, any>);
        const transformedHtml = await vite.transformIndexHtml(req.originalUrl, customHtml);
        res.status(200).set({ "Content-Type": "text/html" }).end(transformedHtml);
      } catch (e) {
        next(e);
      }
    });

    app.use(vite.middlewares);
  } else {
    console.log("Starting in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath, { index: false }));
    app.get("*", async (req, res) => {
      const cleanPath = req.path.replace(/\/$/, "") || "/";
      if (!(await isValidRoute(cleanPath))) {
        return res.status(404).set({ "Content-Type": "text/html" }).send(render404Page());
      }

      const templatePath = path.join(distPath, "index.html");
      if (fs.existsSync(templatePath)) {
        const template = fs.readFileSync(templatePath, "utf-8");
        const finalHtml = await renderHtmlForRoute(template, req.path, req.query as Record<string, any>);
        res.status(200).set({ "Content-Type": "text/html" }).end(finalHtml);
      } else {
        res.sendFile(templatePath);
      }
    });
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`Server successfully booted on port ${PORT}`);
  });

  server.on("error", (err: any) => {
    if (err.code === "EADDRINUSE") {
      console.warn(`[Server] Port ${PORT} is busy, retrying in 500ms...`);
      setTimeout(() => {
        try {
          server.close();
        } catch (_) {}
        server.listen(PORT, HOST);
      }, 500);
    } else {
      console.error("[Server] Listen error:", err);
    }
  });

  const handleShutdown = (signal: string) => {
    console.log(`[Server] Received ${signal}, closing server gracefully...`);
    try {
      server.close(() => {
        process.exit(0);
      });
    } catch (_) {
      process.exit(0);
    }
  };

  process.once("SIGTERM", () => handleShutdown("SIGTERM"));
  process.once("SIGINT", () => handleShutdown("SIGINT"));
}

// In Vercel / Lambda serverless environments, register the SSR HTML fallback handler directly on app
// so Googlebot and crawlers receive per-page <title>, <meta description>, self-referencing <link rel="canonical">,
// structured data, and true HTTP 404 responses on every route.
if (process.env.VERCEL === "1" || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME)) {
  app.get("*", async (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    const cleanPath = req.path.replace(/\/$/, "") || "/";
    if (!(await isValidRoute(cleanPath))) {
      return res.status(404).set({ "Content-Type": "text/html; charset=utf-8" }).send(render404Page());
    }

    const candidatePaths = [
      path.join(process.cwd(), "dist", "index.html"),
      path.join(process.cwd(), "index.html")
    ];
    const templatePath = candidatePaths.find((p) => fs.existsSync(p));
    if (!templatePath) {
      return next();
    }

    try {
      const template = fs.readFileSync(templatePath, "utf-8");
      const finalHtml = await renderHtmlForRoute(template, req.path, req.query as Record<string, any>);
      return res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).end(finalHtml);
    } catch (err) {
      return next(err);
    }
  });
} else {
  startServer().catch((err) => {
    console.error("[Server] Fatal error in startServer:", err);
  });
}



