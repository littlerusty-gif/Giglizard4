/**
 * Curated, cluster-aware internal linking map shared by React (<RelatedLinks />)
 * and server-side HTML (server.ts) so every directory, production tool, guide,
 * and hub page links to 4-5 topically related peers (never at random) and zero
 * indexable pages are orphaned.
 */

export type RelatedIconType =
  | "venue"
  | "band"
  | "radio"
  | "plot"
  | "rider"
  | "poster"
  | "tour"
  | "pricing"
  | "compare"
  | "guide"
  | "articles"
  | "blog"
  | "about"
  | "contact";

export interface RelatedLinkItem {
  title: string;
  description: string;
  path: string;
  icon?: RelatedIconType;
}

const CATALOG: Record<string, RelatedLinkItem> = {
  "/venues": {
    title: "Free Music Venue Directory",
    description: "Search 650+ independent stages with direct talent buyer emails across all 48 lower states.",
    path: "/venues",
    icon: "venue"
  },
  "/bands": {
    title: "Active Touring Bands Directory",
    description: "Find local support and co-bill partners across the US to swap shows and share crowds.",
    path: "/bands",
    icon: "band"
  },
  "/college-radio": {
    title: "College Radio Contacts (522+ Stations)",
    description: "Pitch US college and indie radio music directors before your tour hits each market.",
    path: "/college-radio",
    icon: "radio"
  },
  "/tour": {
    title: "Tour Planner & Gas Calculator",
    description: "Calculate driving corridors, van fuel budgets, lodging, and stop timelines between gigs.",
    path: "/tour",
    icon: "tour"
  },
  "/tools/stage-plot": {
    title: "Drag-and-Drop Stage Plot Maker",
    description: "Design drum risers, amp stacks, and monitor sends with instant 300 DPI PDF export.",
    path: "/tools/stage-plot",
    icon: "plot"
  },
  "/rider": {
    title: "Live Sound Tech Rider Builder",
    description: "Generate 24-channel soundboard input lists, mic preferences, and +48V phantom power notes.",
    path: "/rider",
    icon: "rider"
  },
  "/tools/poster-designer": {
    title: "Concert Poster & Flyer Studio",
    description: "Build print-ready 11x17 gig posters and 9:16 social flyers at 300 DPI for free.",
    path: "/tools/poster-designer",
    icon: "poster"
  },
  "/touring-guide": {
    title: "DIY Touring Guide (Lower 48 Playbook)",
    description: "Step-by-step manual for bookending dates, co-billing middle nights, and budgeting van gas.",
    path: "/touring-guide",
    icon: "guide"
  },
  "/articles": {
    title: "Tour Advice Playbooks (20 Guides)",
    description: "Deep-dive blueprints on cold-emailing bookers, soundcheck specs, merch economics, and studio prep.",
    path: "/articles",
    icon: "articles"
  },
  "/blog": {
    title: "GigLizard Blog & Field Notes",
    description: "Road dispatches, scene-building strategies, and independent touring stories.",
    path: "/blog",
    icon: "blog"
  },
  "/features": {
    title: "All Free Touring & Stage Features",
    description: "Explore every directory and production tool included in GigLizard's DIY toolkit.",
    path: "/features",
    icon: "guide"
  },
  "/pricing": {
    title: "Transparent DIY Tour Pricing",
    description: "Free venue search and production tools forever, plus optional $9.99/mo band & radio contacts.",
    path: "/pricing",
    icon: "pricing"
  },
  "/compare": {
    title: "GigLizard vs Sonicbids, Gigwell & Prism",
    description: "Side-by-side comparison of DIY touring platforms, contact access, and free stage tools.",
    path: "/compare",
    icon: "compare"
  },
  "/about": {
    title: "About GigLizard & Little Rusty",
    description: "The Portland origin story behind GigLizard, built by a working touring musician and promoter.",
    path: "/about",
    icon: "about"
  },
  "/customers": {
    title: "Touring Band Case Studies",
    description: "How independent bands route multi-state runs, lock co-bills, and cut soundcheck chaos.",
    path: "/customers",
    icon: "band"
  },
  "/verification": {
    title: "Directory Freshness & Verification Log",
    description: "How human moderators audit venue booking emails, band listings, and bounce reports.",
    path: "/verification",
    icon: "about"
  },
  "/faq": {
    title: "Touring & Platform FAQ",
    description: "Answers on free venue access, stage plot PDFs, contact verification, and our 7-day guarantee.",
    path: "/faq",
    icon: "guide"
  },
  "/contact": {
    title: "Contact GigLizard Support",
    description: "Report a bounced venue contact, submit a stage or band, or reach our Portland team.",
    path: "/contact",
    icon: "contact"
  },
  "/privacy": {
    title: "Privacy Policy & Data Protection",
    description: "How GigLizard protects artist emails, handles moderation, and respects user privacy.",
    path: "/privacy",
    icon: "about"
  },
  "/articles/route-diy-tour-without-bleeding-gas-money": {
    title: "How to Route a DIY Tour Without Bleeding Gas Money",
    description: "Anchor-date math, 4.5-hour drive caps, and realistic van MPG budgeting across highway corridors.",
    path: "/articles/route-diy-tour-without-bleeding-gas-money",
    icon: "articles"
  },
  "/articles/how-to-cold-email-venue-talent-buyers": {
    title: "How to Cold-Email Venue Talent Buyers (Templates)",
    description: "Subject lines, draw honesty, and follow-up cadences that actually earn room holds.",
    path: "/articles/how-to-cold-email-venue-talent-buyers",
    icon: "articles"
  },
  "/articles/anatomy-of-a-flawless-stage-plot-input-list": {
    title: "Anatomy of a Flawless Stage Plot & Input List",
    description: "Standard channel order, monitor mix numbering, and stage placement rules sound techs love.",
    path: "/articles/anatomy-of-a-flawless-stage-plot-input-list",
    icon: "articles"
  },
  "/articles/co-billing-show-swapping-secret-to-drawing-crowds": {
    title: "Co-Billing & Show Swapping: Drawing Out-of-Town Crowds",
    description: "How touring bands pair with local draws to turn Tuesday corridor stops into packed rooms.",
    path: "/articles/co-billing-show-swapping-secret-to-drawing-crowds",
    icon: "articles"
  },
  "/articles/tech-riders-vs-stage-plots-soundcheck-disasters": {
    title: "Tech Riders vs. Stage Plots: Avoiding Soundcheck Disasters",
    description: "How written technical riders and visual stage diagrams work together at 5 PM load-in.",
    path: "/articles/tech-riders-vs-stage-plots-soundcheck-disasters",
    icon: "articles"
  },
  "/articles/how-to-advance-a-show-with-venue-sound-engineers": {
    title: "How to Advance a Show with Venue Sound Engineers",
    description: "The 14-day advance checklist for FOH specs, backline sharing, and monitor mixes.",
    path: "/articles/how-to-advance-a-show-with-venue-sound-engineers",
    icon: "articles"
  },
  "/articles/designing-gig-posters-that-actually-sell-tickets": {
    title: "Designing Gig Posters That Actually Sell Tickets",
    description: "5-foot legibility rules, 11x17 print margins, and local street-postering workflows.",
    path: "/articles/designing-gig-posters-that-actually-sell-tickets",
    icon: "articles"
  },
  "/articles/merch-table-economics-maximizing-per-head-sales": {
    title: "Merch Table Economics: Maximizing Per-Head Sales",
    description: "Pricing psychology, lighting, card readers, and inventory formulas that pay for van gas.",
    path: "/articles/merch-table-economics-maximizing-per-head-sales",
    icon: "articles"
  }
};

/**
 * Hand-curated cluster map guaranteeing every core directory, tool, and hub page
 * links to 4-5 topically adjacent peers and receives multiple inbound links.
 */
const RELATED_PATHS_BY_ROUTE: Record<string, string[]> = {
  "/venues": [
    "/bands",
    "/college-radio",
    "/tour",
    "/touring-guide",
    "/articles/how-to-cold-email-venue-talent-buyers"
  ],
  "/bands": [
    "/venues",
    "/college-radio",
    "/tour",
    "/touring-guide",
    "/articles/co-billing-show-swapping-secret-to-drawing-crowds"
  ],
  "/college-radio": [
    "/bands",
    "/venues",
    "/tools/poster-designer",
    "/touring-guide",
    "/articles/designing-gig-posters-that-actually-sell-tickets"
  ],
  "/tour": [
    "/venues",
    "/bands",
    "/tools/stage-plot",
    "/touring-guide",
    "/articles/route-diy-tour-without-bleeding-gas-money"
  ],
  "/tools/stage-plot": [
    "/rider",
    "/tour",
    "/tools/poster-designer",
    "/articles/anatomy-of-a-flawless-stage-plot-input-list",
    "/articles/tech-riders-vs-stage-plots-soundcheck-disasters"
  ],
  "/rider": [
    "/tools/stage-plot",
    "/tour",
    "/venues",
    "/articles/tech-riders-vs-stage-plots-soundcheck-disasters",
    "/articles/how-to-advance-a-show-with-venue-sound-engineers"
  ],
  "/tools/poster-designer": [
    "/college-radio",
    "/venues",
    "/tools/stage-plot",
    "/articles/designing-gig-posters-that-actually-sell-tickets",
    "/articles/merch-table-economics-maximizing-per-head-sales"
  ],
  "/touring-guide": [
    "/articles",
    "/tour",
    "/venues",
    "/bands",
    "/college-radio"
  ],
  "/articles": [
    "/touring-guide",
    "/blog",
    "/tour",
    "/tools/stage-plot",
    "/rider"
  ],
  "/blog": [
    "/articles",
    "/touring-guide",
    "/venues",
    "/bands",
    "/college-radio"
  ],
  "/features": [
    "/venues",
    "/bands",
    "/tools/stage-plot",
    "/rider",
    "/tools/poster-designer"
  ],
  "/pricing": [
    "/venues",
    "/bands",
    "/college-radio",
    "/compare",
    "/features"
  ],
  "/compare": [
    "/pricing",
    "/venues",
    "/bands",
    "/tools/stage-plot",
    "/touring-guide"
  ],
  "/about": [
    "/touring-guide",
    "/venues",
    "/bands",
    "/verification",
    "/customers"
  ],
  "/customers": [
    "/venues",
    "/bands",
    "/tour",
    "/blog",
    "/compare"
  ],
  "/verification": [
    "/venues",
    "/bands",
    "/college-radio",
    "/privacy",
    "/contact"
  ],
  "/faq": [
    "/touring-guide",
    "/pricing",
    "/compare",
    "/customers",
    "/contact"
  ],
  "/contact": [
    "/faq",
    "/verification",
    "/privacy",
    "/pricing",
    "/about"
  ],
  "/privacy": [
    "/about",
    "/verification",
    "/contact",
    "/faq",
    "/pricing"
  ],
  "/changelog": [
    "/features",
    "/tools/stage-plot",
    "/rider",
    "/tools/poster-designer",
    "/tour"
  ]
};

const FALLBACK_PATHS = [
  "/venues",
  "/bands",
  "/college-radio",
  "/tour",
  "/tools/stage-plot"
];

export function normalizeRelatedRoutePath(path?: string): string {
  if (!path) return "/";
  const clean = path.split("?")[0].split("#")[0].replace(/\/+$/, "") || "/";
  if (clean === "/plot" || clean === "/stage-plot") return "/tools/stage-plot";
  if (clean === "/poster" || clean === "/poster-designer") return "/tools/poster-designer";
  if (clean === "/tech-rider" || clean === "/tools/tech-rider") return "/rider";
  if (clean === "/tour-advice") return "/articles";
  if (clean === "/guide" || clean === "/tour-guide") return "/touring-guide";
  if (clean.startsWith("/vs/")) return "/compare";
  return clean;
}

export function getRelatedLinksForPath(currentPath?: string, limit = 5): RelatedLinkItem[] {
  const normalized = normalizeRelatedRoutePath(currentPath);
  const mappedPaths = RELATED_PATHS_BY_ROUTE[normalized] || FALLBACK_PATHS;
  const resolved: RelatedLinkItem[] = [];

  for (const p of mappedPaths) {
    if (p === normalized) continue;
    const item = CATALOG[p];
    if (item) resolved.push(item);
    if (resolved.length >= limit) break;
  }

  return resolved;
}
