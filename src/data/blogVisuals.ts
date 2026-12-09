/**
 * Visual asset registry for all GigLizard blog posts.
 * Maps every article slug to either an annotated GigLizard tool screenshot (1200x630)
 * or relevant editorial / founder photography (1200x630), plus keyword-based fallback
 * for any newly published HeyCatch articles.
 */

export interface BlogVisualAsset {
  hero_image_url: string;
  featured_image: string;
  hero_image_alt: string;
  hero_image_caption: string;
  hero_image_position?: string;
  tool_cta_label?: string;
  tool_cta_href?: string;
}

const STAGE_PLOT_4PIECE: BlogVisualAsset = {
  hero_image_url: "/assets/blog/giglizard-stage-plot-4piece.jpg",
  featured_image: "/assets/blog/giglizard-stage-plot-4piece.jpg",
  hero_image_alt:
    "GigLizard Free Stage Plot Designer showing a 4-piece band layout with drag-and-drop gear palette, drum riser, amps, monitors, and 300 DPI PDF export",
  hero_image_caption:
    "Build and export a print-ready 300 DPI band stage plot in minutes with GigLizard's free Stage Plot Designer.",
  hero_image_position: "50% 50%",
  tool_cta_label: "Open Free Stage Plot Designer",
  tool_cta_href: "/tools/stage-plot",
};

const STAGE_PLOT_ICONS_LIGHTING: BlogVisualAsset = {
  hero_image_url: "/assets/blog/giglizard-stage-plot-icons-lighting.jpg",
  featured_image: "/assets/blog/giglizard-stage-plot-icons-lighting.jpg",
  hero_image_alt:
    "GigLizard Stage Plot Designer showing standardized stage plot icon legend and lighting cue overlay for DIY touring bands",
  hero_image_caption:
    "Standardized stage plot icons and lighting cues inside GigLizard help house sound and lighting techs dial in your set fast.",
  hero_image_position: "50% 50%",
  tool_cta_label: "Try Stage Plot Icons & Presets",
  tool_cta_href: "/tools/stage-plot",
};

const STAGE_PLOT_ORCHESTRA: BlogVisualAsset = {
  hero_image_url: "/assets/blog/giglizard-stage-plot-orchestra.jpg",
  featured_image: "/assets/blog/giglizard-stage-plot-orchestra.jpg",
  hero_image_alt:
    "GigLizard Stage Plot Designer showing a large orchestra and ensemble layout with strings, brass, woodwinds, percussion, and FOH mic sightlines",
  hero_image_caption:
    "Map multi-section ensembles, area mics, and conductor sightlines cleanly using GigLizard's Stage Plot Designer.",
  hero_image_position: "50% 50%",
  tool_cta_label: "Build an Ensemble Stage Plot",
  tool_cta_href: "/tools/stage-plot",
};

const TECH_RIDER_BUILDER: BlogVisualAsset = {
  hero_image_url: "/assets/blog/giglizard-tech-rider-builder.jpg",
  featured_image: "/assets/blog/giglizard-tech-rider-builder.jpg",
  hero_image_alt:
    "GigLizard Live Soundboard Tech Rider Builder showing a 24-channel input patch list, +48V phantom power toggles, monitor mixes, and PDF export",
  hero_image_caption:
    "Format a clean 24-channel input list, monitor mix plan, and stage power sheet inside GigLizard's free Tech Rider Builder.",
  hero_image_position: "50% 50%",
  tool_cta_label: "Open Free Tech Rider Builder",
  tool_cta_href: "/rider",
};

const TOUR_PLANNER_ROUTING: BlogVisualAsset = {
  hero_image_url: "/assets/blog/giglizard-tour-planner-routing.jpg",
  featured_image: "/assets/blog/giglizard-tour-planner-routing.jpg",
  hero_image_alt:
    "GigLizard DIY Tour Planner showing a Western corridor route from Seattle to Austin with interstate arrows, van gas calculator, and tour profit forecast",
  hero_image_caption:
    "Map multi-city interstate corridors, calculate van fuel costs, and track advance checklists inside GigLizard's free Tour Planner.",
  hero_image_position: "50% 50%",
  tool_cta_label: "Launch Free Tour Planner",
  tool_cta_href: "/tour",
};

const POSTER_STUDIO: BlogVisualAsset = {
  hero_image_url: "/assets/blog/giglizard-poster-studio.jpg",
  featured_image: "/assets/blog/giglizard-poster-studio.jpg",
  hero_image_alt:
    "GigLizard Concert Poster Studio showing 90s grunge photocopier preset, live gig poster preview, and 300 DPI print and social media export formats",
  hero_image_caption:
    "Design high-contrast street posters, 4-up handbills, and social promo packs in minutes with GigLizard's free Poster Studio.",
  hero_image_position: "50% 50%",
  tool_cta_label: "Open Free Poster Studio",
  tool_cta_href: "/tools/poster-designer",
};

const VENUES_DIRECTORY: BlogVisualAsset = {
  hero_image_url: "/assets/blog/giglizard-venues-directory.jpg",
  featured_image: "/assets/blog/giglizard-venues-directory.jpg",
  hero_image_alt:
    "GigLizard 650+ Lower 48 Music Venues Directory with state, capacity, and genre filters plus one-click verified talent buyer booking emails",
  hero_image_caption:
    "Search 650+ verified Lower 48 music rooms by state, room capacity, and genre—and copy direct talent buyer emails for free.",
  hero_image_position: "50% 50%",
  tool_cta_label: "Search 650+ Free Venues",
  tool_cta_href: "/venues",
};

const TALENT_BUYER_WORKFLOW: BlogVisualAsset = {
  hero_image_url: "/assets/blog/giglizard-talent-buyer-booking.jpg",
  featured_image: "/assets/blog/giglizard-talent-buyer-booking.jpg",
  hero_image_alt:
    "GigLizard 3-step talent buyer pitch and booking confirmation workflow from verified venue email to concise 3-line pitch and confirmed hold",
  hero_image_caption:
    "Pair verified talent buyer contacts from GigLizard with a tight 3-line pitch and instant stage plot link to turn cold emails into confirmed holds.",
  hero_image_position: "50% 50%",
  tool_cta_label: "Browse Verified Talent Buyers",
  tool_cta_href: "/venues",
};

const BANDS_EPK_DIRECTORY: BlogVisualAsset = {
  hero_image_url: "/assets/blog/giglizard-bands-epk-directory.jpg",
  featured_image: "/assets/blog/giglizard-bands-epk-directory.jpg",
  hero_image_alt:
    "GigLizard 4,800+ Active Touring Bands and EPK Directory highlighting concise press bios, Bandcamp links, stage plot access, and co-bill swap buttons",
  hero_image_caption:
    "See how working bands structure concise press bios, one-click audio links, and co-bill offers inside GigLizard's 4,800+ Band Directory.",
  hero_image_position: "50% 50%",
  tool_cta_label: "Explore 4,800+ Touring Bands",
  tool_cta_href: "/bands",
};

const FESTIVAL_STAGE_PHOTO: BlogVisualAsset = {
  hero_image_url: "/assets/blog/blog-festival-stage.jpg",
  featured_image: "/assets/blog/blog-festival-stage.jpg",
  hero_image_alt:
    "Outdoor indie music festival stage illuminated with warm golden lights at dusk in front of an energetic packed crowd",
  hero_image_caption:
    "Festival slots reward bands that submit early with a crisp live video, clear local draw, and a complete press kit.",
  hero_image_position: "50% 50%",
};

const DIY_TOUR_CASE_PHOTO: BlogVisualAsset = {
  hero_image_url: "/assets/blog/blog-diy-tour-case.jpg",
  featured_image: "/assets/blog/blog-diy-tour-case.jpg",
  hero_image_alt:
    "Open custom plywood and aluminum DIY road case holding a guitar amp, pedalboard, coiled XLR cables, and gaff tape in a workshop",
  hero_image_caption:
    "A well-built birch plywood road case protects amps and pedalboards from van bumps and speeds up every 15-minute club changeover.",
  hero_image_position: "50% 50%",
};

const TOUR_VAN_LOADIN_PHOTO: BlogVisualAsset = {
  hero_image_url: "/assets/blog/blog-tour-van-loadin.jpg",
  featured_image: "/assets/blog/blog-tour-van-loadin.jpg",
  hero_image_alt:
    "Independent touring musicians loading guitar amplifiers and road cases into a white tour van outside a brick live music club at dusk",
  hero_image_caption:
    "Choosing the right van, mileage cap, and load-in pack list keeps midweek interstate runs profitable and stress-free.",
  hero_image_position: "50% 50%",
  tool_cta_label: "Estimate Van Fuel in Tour Planner",
  tool_cta_href: "/tour",
};

const PRACTICE_SPACE_PHOTO: BlogVisualAsset = {
  hero_image_url: "/assets/blog/blog-practice-space.jpg",
  featured_image: "/assets/blog/blog-practice-space.jpg",
  hero_image_alt:
    "Gritty independent band rehearsal room with drum kit, guitar amplifiers, vocal mics, acoustic foam panels, and warm amber lighting",
  hero_image_caption:
    "Locking down a reliable rehearsal room with fair monthly splits and solid gear security turns rough demos into tour-tight sets.",
  hero_image_position: "50% 50%",
};

const MERCH_TABLE_PHOTO: BlogVisualAsset = {
  hero_image_url: "/assets/blog/blog-merch-table.jpg",
  featured_image: "/assets/blog/blog-merch-table.jpg",
  hero_image_alt:
    "Live music club merchandise table displaying folded screen-printed band t-shirts, vinyl records, cassettes, canvas totes, and hand-lettered prices",
  hero_image_caption:
    "Smart shirt size ratios, high-margin bundles, and clean table lighting turn the merch booth into a band's biggest road lifeline.",
  hero_image_position: "50% 50%",
};

const DJ_BAR_GIG_PHOTO: BlogVisualAsset = {
  hero_image_url: "/assets/blog/blog-dj-bar-gig.jpg",
  featured_image: "/assets/blog/blog-dj-bar-gig.jpg",
  hero_image_alt:
    "Club DJ performing on turntables and mixer in a warm neighborhood bar with glowing amber and green mood lights",
  hero_image_caption:
    "Landing recurring bar residencies comes down to reading the room's crowd, pitching off-peak nights first, and keeping patrons at the bar.",
  hero_image_position: "50% 50%",
  tool_cta_label: "Browse 650+ Venues & Lounges",
  tool_cta_href: "/venues",
};

const FOUNDER_SOUNDBOARD_PHOTO: BlogVisualAsset = {
  hero_image_url: "/assets/founder/little_rusty_soundboard.jpg",
  featured_image: "/assets/founder/little_rusty_soundboard.jpg",
  hero_image_alt:
    "GigLizard founder Little Rusty working a live venue mixing console before a show in the Pacific Northwest",
  hero_image_caption:
    "Behind the soundboard before doors open — the small operational habits that separate reliable touring acts from weekend bands.",
  hero_image_position: "50% 42%",
};

const SYNNERGY_FESTIVAL_PHOTO: BlogVisualAsset = {
  hero_image_url: "/assets/aistudio/854568820_29171213485815790_337932406144647603_n_4c476a6e.jpg",
  featured_image: "/assets/aistudio/854568820_29171213485815790_337932406144647603_n_4c476a6e.jpg",
  hero_image_alt:
    "Little Rusty on stage at golden hour in front of a massive packed outdoor music festival crowd",
  hero_image_caption:
    "Standing in front of a packed festival crowd — proof of what happens when street flyers, shared bills, and real scene synergy compound over time.",
  hero_image_position: "50% 38%",
};

const ELVIS_TOUR_GUIDE_PHOTO: BlogVisualAsset = {
  hero_image_url: "/assets/blog/giglizard-elvis-tour-guide.jpg",
  featured_image: "/assets/blog/giglizard-elvis-tour-guide.jpg",
  hero_image_alt:
    "Elvis, GigLizard's virtual backstage tour guide, smiling over a glowing USA highway tour map and stage plot laptop backstage at a live music club",
  hero_image_caption:
    "Meet Elvis — GigLizard's built-in backstage tour guide sitting quietly in the lower-right corner whenever your band is ready to route a run, find rooms, or prep soundcheck.",
  hero_image_position: "50% 25%",
  tool_cta_label: "Open Free Tour Planner",
  tool_cta_href: "/tour",
};

/**
 * Exact slug -> visual mapping covering all active GigLizard blog posts.
 */
export const BLOG_VISUALS_BY_SLUG: Record<string, BlogVisualAsset> = {
  // Local Founder Dispatches
  "meet-elvis-giglizard-virtual-tour-guide": ELVIS_TOUR_GUIDE_PHOTO,
  "growing-your-following-with-synnergy": SYNNERGY_FESTIVAL_PHOTO,
  "going-pro-on-the-road-best-practices-for-touring-and-up-and-coming-acts": FOUNDER_SOUNDBOARD_PHOTO,

  // Stage Plot 4-Piece Designer (4 posts)
  "how-to-build-a-stage-plot-diagram": STAGE_PLOT_4PIECE,
  "how-to-build-a-basic-stage-plot": STAGE_PLOT_4PIECE,
  "stage-plot-designer-free": STAGE_PLOT_4PIECE,
  "4-piece-band-stage-plot": STAGE_PLOT_4PIECE,

  // Stage Plot Icons & Lighting (3 posts)
  "stage-plot-icons-guide": STAGE_PLOT_ICONS_LIGHTING,
  "lighting-stage-plot-diy-bands": STAGE_PLOT_ICONS_LIGHTING,
  "stage-plot-generator-sections": STAGE_PLOT_ICONS_LIGHTING,

  // Orchestra Stage Plot (1 post)
  "orchestra-stage-plot-guide": STAGE_PLOT_ORCHESTRA,

  // Tech Rider Builder (2 posts)
  "how-to-build-a-tech-rider": TECH_RIDER_BUILDER,
  "tech-rider-stage-plot": TECH_RIDER_BUILDER,

  // Tour Planner & Routing (3 posts)
  "music-tour-planning-checklist-deadlines": TOUR_PLANNER_ROUTING,
  "tour-planning-template-diy-band": TOUR_PLANNER_ROUTING,
  "tour-routing-workflow-diy-bands": TOUR_PLANNER_ROUTING,

  // Concert Poster Studio (2 posts)
  "how-to-design-a-gig-poster": POSTER_STUDIO,
  "buy-original-band-tour-poster": POSTER_STUDIO,

  // Venues Directory (4 posts)
  "how-to-get-gigs-for-your-band": VENUES_DIRECTORY,
  "how-to-find-gigs-for-a-band": VENUES_DIRECTORY,
  "how-to-book-your-band-a-gig": VENUES_DIRECTORY,
  "how-to-get-gigs-as-a-solo-musician": VENUES_DIRECTORY,

  // Talent Buyer & Booking Email Workflow (4 posts)
  "what-is-a-talent-buyer": TALENT_BUYER_WORKFLOW,
  "confirmation-of-booking-email-templates": TALENT_BUYER_WORKFLOW,
  "artist-booking-email-example": TALENT_BUYER_WORKFLOW,
  "how-to-make-a-booking-email": TALENT_BUYER_WORKFLOW,

  // Bands & EPK Directory (2 posts)
  "epk-free-template": BANDS_EPK_DIRECTORY,
  "examples-of-epk-for-bands": BANDS_EPK_DIRECTORY,

  // Editorial Road Photography (8 posts)
  "treefort-music-festival-submission-checklist-timeline": FESTIVAL_STAGE_PHOTO,
  "diy-tour-case-build-walkthrough": DIY_TOUR_CASE_PHOTO,
  "renting-a-van-for-tour": TOUR_VAN_LOADIN_PHOTO,
  "band-practice-space-rental-guide": PRACTICE_SPACE_PHOTO,
  "band-merchandise-ideas-cost-margin-framework": MERCH_TABLE_PHOTO,
  "train-the-band-merchandise-where-to-buy": MERCH_TABLE_PHOTO,
  "waterparks-band-merchandise-buyers-guide": MERCH_TABLE_PHOTO,
  "how-to-get-dj-gigs-at-bars": DJ_BAR_GIG_PHOTO,
};

/**
 * Resolves the best visual asset for any blog post by exact slug first,
 * then by smart keyword matching so newly published HeyCatch articles
 * automatically receive a matching GigLizard UI screenshot or photo.
 */
export function resolveBlogVisual(article: {
  slug?: string;
  title?: string;
}): BlogVisualAsset {
  const slug = (article.slug || "").trim().toLowerCase();
  if (slug && BLOG_VISUALS_BY_SLUG[slug]) {
    return BLOG_VISUALS_BY_SLUG[slug];
  }

  const text = `${slug} ${(article.title || "").toLowerCase()}`;

  if (text.includes("orchestra") || text.includes("symphony") || text.includes("ensemble")) {
    return STAGE_PLOT_ORCHESTRA;
  }
  if (text.includes("lighting") || text.includes("stage-plot-icon") || text.includes("stage plot icon")) {
    return STAGE_PLOT_ICONS_LIGHTING;
  }
  if (text.includes("tech rider") || text.includes("tech-rider") || text.includes("input list") || text.includes("soundboard")) {
    return TECH_RIDER_BUILDER;
  }
  if (text.includes("stage plot") || text.includes("stage-plot")) {
    return STAGE_PLOT_4PIECE;
  }
  if (text.includes("poster") || text.includes("flyer")) {
    return POSTER_STUDIO;
  }
  if (text.includes("epk") || text.includes("press kit") || text.includes("co-bill")) {
    return BANDS_EPK_DIRECTORY;
  }
  if (text.includes("talent buyer") || text.includes("talent-buyer") || text.includes("booking email") || text.includes("booking-email")) {
    return TALENT_BUYER_WORKFLOW;
  }
  if (text.includes("tour routing") || text.includes("tour-routing") || text.includes("tour planning") || text.includes("tour-planning")) {
    return TOUR_PLANNER_ROUTING;
  }
  if (text.includes("van") || text.includes("bus") || text.includes("driving")) {
    return TOUR_VAN_LOADIN_PHOTO;
  }
  if (text.includes("merch") || text.includes("t-shirt") || text.includes("vinyl")) {
    return MERCH_TABLE_PHOTO;
  }
  if (text.includes("festival")) {
    return FESTIVAL_STAGE_PHOTO;
  }
  if (text.includes("practice") || text.includes("rehearsal")) {
    return PRACTICE_SPACE_PHOTO;
  }
  if (text.includes("case") || text.includes("gear") || text.includes("pedalboard")) {
    return DIY_TOUR_CASE_PHOTO;
  }
  if (text.includes("dj") || text.includes("bar gig")) {
    return DJ_BAR_GIG_PHOTO;
  }
  if (text.includes("gig") || text.includes("venue") || text.includes("book")) {
    return VENUES_DIRECTORY;
  }

  return FOUNDER_SOUNDBOARD_PHOTO;
}
