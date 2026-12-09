export interface ArticleSection {
  id: string;
  heading: string;
  content: string[];
  proTip?: string;
  bulletList?: string[];
}

export interface ArticleFaq {
  q: string;
  a: string;
}

export interface TourArticle {
  id: string;
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  keywords: string[];
  category: "Routing & Logistics" | "Venue Booking" | "Live Sound & Tech" | "Tour Finances" | "Promotion & Merch" | "Studio & Recording";
  author: {
    name: string;
    role: string;
    bio: string;
  };
  publishDate: string;
  updatedDate: string;
  readTimeMinutes: number;
  excerpt: string;
  keyTakeaways: string[];
  relatedTool: {
    name: string;
    url: string;
    label: string;
    tab: "tour" | "plot" | "rider" | "poster" | "venues" | "bands" | "pricing";
  };
  sections: ArticleSection[];
  faq: ArticleFaq[];
}

import { EXTRA_TOUR_ARTICLES } from "./extraTourArticles";

const BASE_TOUR_ARTICLES: TourArticle[] = [
  {
    id: "art-1",
    slug: "route-diy-tour-without-bleeding-gas-money",
    title: "The 4-Hour Rule: How to Route a DIY Band Tour Without Bleeding Gas Money",
    seoTitle: "The 4-Hour Rule: How to Route a Profitable DIY Band Tour | GigLizard",
    metaDescription: "Master DIY band tour routing: learn the 4-hour highway corridor rule, calculate loaded van fuel budgets at 10-12 MPG, and eliminate costly zig-zag backtrack miles.",
    keywords: ["diy band tour routing", "band van gas calculator", "tour routing corridors", "independent tour planner", "band tour budget"],
    category: "Routing & Logistics",
    author: {
      name: "Little Rusty",
      role: "Touring Musician & Live Sound Engineer (Dr Hadit)",
      bio: "15+ years touring the Lower 48 in 15-passenger vans and box trucks; founder of GigLizard."
    },
    publishDate: "2026-10-12",
    updatedDate: "2026-11-01",
    readTimeMinutes: 8,
    excerpt: "The number one reason independent bands return home broke isn't low guarantees—it's disastrous routing. Learn how anchor dates, highway corridors, and the 4-hour driving cap keep your band sane and profitable.",
    keyTakeaways: [
      "Never book a tour from east-to-west or north-to-south in random zigzag jumps. Lock 2 to 3 anchor dates first, then fill corridor gaps.",
      "Cap driving time at 240 miles (about 4 hours) between weeknight gigs to preserve vocal stamina and prevent highway breakdown fatigue.",
      "A loaded 15-passenger van towing a 5x8 trailer averages 10.5 MPG. Budget fuel at $3.85/gallon baseline plus a 20% elevation/idle buffer.",
      "Use interstate hubs (I-5, I-95, I-80, I-40) rather than cutting diagonally through two-lane county highways at night."
    ],
    relatedTool: {
      name: "Smart Tour Route Planner",
      url: "/tour",
      label: "Map Driving Runs & Calculate Gas with our Free Tour Planner",
      tab: "tour"
    },
    sections: [
      {
        id: "anchor-dates",
        heading: "1. How do you plan a DIY tour route around high-paying anchor dates?",
        content: [
          "Most first-time touring bands make the fatal mistake of emailing 50 random stages across eight states simultaneously. When three stages in opposite corners reply with dates, the band attempts to bridge the gap with 600-mile overnight hauls.",
          "Professional tour booking works backward from 'Anchor Dates.' An anchor date is a high-confidence show with a guaranteed payout or a verified crowd draw—often a weekend festival slot, a hometown co-bill, or a high-paying Saturday night stage in a regional center like Seattle, Chicago, or Austin.",
          "Once your Friday and Saturday anchors are locked down, your sole mission is stringing together Monday through Thursday corridor dates that fall directly on the highway line connecting them. Even if a Tuesday date pays a modest $150 door guarantee, taking it along your direct drive path beats driving empty miles for zero revenue."
        ],
        proTip: "If you cannot secure a Tuesday stage date between two anchors, book a house show, a college radio in-studio performance, or a record store acoustic set rather than burning hotel money on a dark night."
      },
      {
        id: "four-hour-rule",
        heading: "2. How far can a touring band drive between shows without burning out?",
        content: [
          "On paper, driving six hours between Seattle and Spokane or Austin and Dallas looks manageable. In a fully loaded Ford E-350 with four bandmates, luggage, and a drum kit, six hours on Google Maps translates to eight real-world hours.",
          "Factoring in morning load-out from the hotel, gas station bio-breaks, traffic chokepoints, and a 4:30 PM load-in, drives longer than 240 miles force bands into frantic highway rushes. Soundchecks get skipped, vocal cords tire from exhaustion, and driver vigilance plummets.",
          "Adopting a rigid 4-hour driving ceiling preserves the physical and mental health of the group. It leaves a cushion for flat tires, permits a sit-down meal, and ensures you arrive at the venue with the energy to deliver a headline-caliber set."
        ]
      },
      {
        id: "fuel-math",
        heading: "3. How do you calculate van fuel costs before booking a tour?",
        content: [
          "Window stickers on cargo vans claim 14–16 MPG. That estimate is completely detached from the reality of a musical tour. Once you add four adults, two 4x12 guitar cabinets, an 8x10 bass rig, drum hardware bags, and a merch bin, your vehicle weight approaches 8,500 lbs.",
          "Calculate your fuel consumption based on 10.5 MPG for standard passenger vans and 9.0 MPG if towing an enclosed trailer. At $3.80 per gallon, a 2,500-mile two-week run consumes roughly 240 gallons of gas—or $912 in fuel expenses alone.",
          "Always add a mandatory 20% fuel contingency buffer to your route spreadsheet. Mountain passes (like Snoqualmie, the Rockies, or the Grapevine), stop-and-go metro gridlock, and running the vehicle heater or AC while waiting for stage doors eat extra fuel."
        ],
        bulletList: [
          "Base Calculation: Total Route Miles ÷ 10.5 MPG = Base Gallons Required",
          "Expense Formula: Base Gallons × Regional Average Gas Price = Base Fuel Cost",
          "Safety Cushion: Base Fuel Cost × 1.20 = Final Projected Tour Gas Budget"
        ]
      },
      {
        id: "corridors",
        heading: "4. What are the best North American highway corridors for DIY touring?",
        content: [
          "North America features well-established touring corridors with dense live music markets separated by 2 to 4 hours of highway. Stick to these established arteries until your national fan base warrants cross-country desert runs:",
          "• Pacific Northwest (I-5 Corridor): Vancouver BC → Bellingham → Seattle → Tacoma → Olympia → Portland → Eugene. Short 1 to 3 hour drives with vibrant indie, punk, and rock scenes.",
          "• Midwest Belt (I-94 / I-80): Minneapolis → Madison → Milwaukee → Chicago → Grand Rapids → Detroit → Cleveland.",
          "• Texas Triangle (I-35 / I-45 / I-10): Dallas/Fort Worth → Denton → Austin → San Antonio → Houston.",
          "• Mid-Atlantic & Northeast (I-95): Richmond → Washington DC → Baltimore → Philadelphia → New York City → New Haven → Boston."
        ]
      },
      {
        id: "worked-pnw-budget",
        heading: "5. Worked Example: 7-Day Pacific Northwest I-5 Routing & Fuel Breakdown",
        content: [
          "Seeing the 4-Hour Rule applied to real numbers makes the difference between breaking even and losing $600 immediately obvious. Consider a four-piece rock band touring out of Portland, Oregon in a loaded Ford E-350 (10.5 MPG, $4.15/gallon West Coast average) across seven consecutive nights:",
          "• Night 1 (Thu): Portland → Olympia (115 miles, 1 hr 55 min) — $45 fuel, $200 door guarantee, $140 merch.\n• Night 2 (Fri — Anchor): Olympia → Seattle (61 miles, 1 hr 15 min) — $24 fuel, $450 guarantee, $310 merch.\n• Night 3 (Sat — Anchor): Seattle → Bellingham (88 miles, 1 hr 35 min) — $35 fuel, $400 guarantee, $260 merch.\n• Night 4 (Sun): Bellingham → Tacoma (122 miles, 2 hr 10 min) — $48 fuel, $175 door split, $130 merch.\n• Night 5 (Mon): Tacoma → Eugene (255 miles, 4 hr 15 min) — $101 fuel, $150 guarantee, $115 merch.\n• Night 6 (Tue): Eugene → Bend via Hwy 58/97 (129 miles, 2 hr 35 min) — $51 fuel, $225 guarantee, $165 merch.\n• Night 7 (Wed): Bend → Portland home (162 miles, 3 hr 15 min) — $64 fuel, hometown rest.",
          "Total route distance is 932 miles, consuming 89 gallons of base fuel ($369) plus a 20% mountain-pass and metro-idle buffer ($74) for a $443 total gas bill. Against $1,600 in guarantees and $1,120 in merch ($2,720 gross), fuel accounts for just 16.3% of gross revenue. Compare that against adding a single unanchored detour to Boise, Idaho (860 round-trip miles across the Blue Mountains): that one jump adds $390 in gas, two extra hotel nights ($240), and a 7-hour drive that wipes out the entire week's net profit."
        ],
        bulletList: [
          "Hard Mileage Cap: Keep 80% of legs under 240 miles; allow at most one 300-mile bridge drive per 10-day run.",
          "Off-Day Rule: Never schedule two unpaid off-days back to back—hotel and food burn ($180–$260/day for a 4-piece) drains cash faster than a low-paying Tuesday stage.",
          "Time-Zone Trap: Crossing eastward from Pacific to Mountain or Central loses one hour of load-in time; leave 90 minutes earlier on time-zone transition days."
        ]
      },
      {
        id: "towing-and-weather-edge-cases",
        heading: "6. Edge Cases: Trailer Speed Limits, Mountain Passes & Border Crossings",
        content: [
          "Highway routing math breaks down fast if you ignore regional legal and weather constraints. California enforces a strict 55 MPH maximum speed limit for any vehicle towing a trailer—meaning a 380-mile Los Angeles to San Francisco run on I-5 takes nearly 7.5 hours in real driving time instead of Google Maps' 5.5-hour car estimate.",
          "Between October and April, mountain corridors including Snoqualmie Pass (I-90), Siskiyou Pass (I-5), Donner Pass (I-80), and Vail Pass (I-70) regularly enforce mandatory tire-chain laws or sudden closures. Always check state DOT highway cameras the evening before departure and carry properly sized snow chains for your rear drive axle if touring outside summer months.",
          "If your I-5 or Great Lakes corridor crosses into Canada (Vancouver BC, Toronto, Montreal), budget an extra 90 to 120 minutes for border inspection and ensure every member has a valid passport, zero DUI convictions on record, a serialized gear manifest, and an invitation letter from the Canadian promoter."
        ]
      }
    ],
    faq: [
      {
        q: "What is an acceptable nightly gas expense per band member?",
        a: "Aim for fuel costs to represent less than 25% of your nightly gross earnings. If a show pays a $300 guarantee, your fuel expense to reach that show should not exceed $75."
      },
      {
        q: "Should we rent a van or tour in our personal vehicle?",
        a: "For tours under 10 days, a well-maintained personal SUV or minivan with roof cargo is significantly cheaper than commercial rental fleets ($120/day + mileage charges). For tours over two weeks or across mountain ranges, a commercially rented van provides 24/7 roadside replacement guarantees that prevent canceled tours."
      },
      {
        q: "How many consecutive nights should an independent band play before taking a day off?",
        a: "Cap consecutive live sets at 5 to 6 nights in a row before inserting one planned rest day. Playing 10+ straight nights without a recovery day triggers vocal swelling, van friction, and sloppy load-outs that increase gear-theft mistakes."
      },
      {
        q: "What happens if an anchor date cancels three weeks before departure?",
        a: "Immediately contact two backup 100-to-200-capacity rooms in the same city and reach out to local bands you found in the GigLizard Band Directory to jump onto an already-booked weekend bill as direct support. Never cancel an entire 7-day corridor over one lost anchor without exhausting co-bill and DIY house-show backups."
      }
    ]
  },
  {
    id: "art-2",
    slug: "how-to-cold-email-venue-talent-buyers",
    title: "Cold-Emailing Venue Talent Buyers: The 3-Sentence Pitch That Actually Lands Gigs",
    seoTitle: "How to Pitch Venue Talent Buyers & Book Live Gigs | GigLizard",
    metaDescription: "Stop sending 6-paragraph bios that bookers delete. Learn the exact 3-sentence email pitch, high-converting subject line formula, and follow-up rhythm that lands stage dates.",
    keywords: ["how to email talent buyers", "band booking email template", "pitching music venues", "cold email venue bookers", "indie band gig booking"],
    category: "Venue Booking",
    author: {
      name: "Little Rusty",
      role: "Touring Musician & Live Sound Engineer (Dr Hadit)",
      bio: "15+ years touring the Lower 48 in 15-passenger vans and box trucks; founder of GigLizard."
    },
    publishDate: "2026-10-15",
    updatedDate: "2026-11-02",
    readTimeMinutes: 7,
    excerpt: "Venue talent buyers receive between 80 and 200 booking pitches every morning. If your pitch requires scrolling, includes large file attachments, or hides your music, it goes straight to the trash. Here is what actually works.",
    keyTakeaways: [
      "Subject line formula: [Artist Name] ([Genre] / [Key Draw Reference]) Seeking [Day of Week / Exact Date Range].",
      "Keep the email body under 120 words. No life stories, no multi-paragraph origin bios, and zero MP3 or PDF email attachments.",
      "Lead with your strongest live performance video link (YouTube or Vimeo) right in the second sentence. Bookers judge live energy, not studio sheen.",
      "Always suggest a specific pairing: mention 1 or 2 local bands in their market that fit your sonic profile and will pull local patrons."
    ],
    relatedTool: {
      name: "650+ Live Music Venue Directory",
      url: "/venues",
      label: "Find Verified Talent Buyer Inboxes in Our 650+ Free Venue Directory",
      tab: "venues"
    },
    sections: [
      {
        id: "booker-mindset",
        heading: "1. How do venue talent buyers triage cold booking emails?",
        content: [
          "Talent buyers at 150-to-500-capacity stages do not sit around searching the internet for new undiscovered artists. They spend their mornings fielding artist cancellations, arguing with distributors over sound tech invoices, and skimming a wall of unread emails.",
          "A booker has three questions when scanning a cold pitch: (1) Does this act sound professional? (2) Will they bring people or fit an existing bill? (3) Will they be easy to work with on show night?",
          "If your email opens with: 'We are a four-piece formed in a garage in the summer of 2021 when our guitarist met our bassist at a coffee shop,' the booker has already hit archive. Professional bookers respect brevity and clarity above all else."
        ]
      },
      {
        id: "subject-lines",
        heading: "2. What email subject line gets opened by venue bookers?",
        content: [
          "Your subject line must contain the date, the artist name, and a recognizable sonic or geographic anchor. Avoid vague subject lines like 'Booking inquiry' or 'Hey check out our music.'",
          "• Formula: [Band Name] ([Hometown] [Genre] • FFO [2 Known Artists]) - Tour Hold for [Date Range]",
          "• Example: Dr Hadit (Seattle Alt-Rock • FFO Queens of the Stone Age / Spoon) - Show Hold for Thursday Oct 15",
          "When the booker sees this in their inbox, they immediately know the date you want, whether your genre matches their room, and the sonic aesthetic you deliver."
        ],
        proTip: "Never send booking inquiries from personal iCloud or Hotmail addresses. Use your official band domain or a clean Gmail handle (e.g., booking@yourband.com or yourbandbooking@gmail.com)."
      },
      {
        id: "three-sentence-template",
        heading: "3. What is the optimal pitch format for pitching a venue?",
        content: [
          "Copy and adapt this exact format. It respects the booker's time while providing every necessary data point in 10 seconds of reading:",
          "Hi [Buyer Name],",
          "Sentence 1 (Who & When): We are [Band Name], an energetic [Genre] act from [City], routing our fall tour through [Target City] and looking to jump on a bill or support a local act on [Target Date / Day of Week].",
          "Sentence 2 (Proof of Live Sound): You can watch our 3-minute live performance video from [Notable Venue / Festival] here: [Direct YouTube Link] and stream our latest single here: [Spotify/Bandcamp Link].",
          "Sentence 3 (Local Draw / Co-Bill Plan): In our home market we draw [Number] paying heads, and for this show we are already in talks with local support acts [Local Band A] and [Local Band B] to build a cohesive, packed 3-band bill.",
          "Our stage plot and tech rider are ready for your production staff at [Link]. Thanks for your time and keeping live independent music alive!",
          "Best,",
          "[Your Name & Phone Number] | [Band Website]"
        ]
      },
      {
        id: "follow-up-cadence",
        heading: "4. How often should a band follow up on an unanswered booking inquiry?",
        content: [
          "Bookers miss great emails simply because an invoice was due or a soundboard broke that afternoon. A polite, structured follow-up is not annoying; it is expected.",
          "Wait exactly 7 to 10 business days before sending a single-line reply to your original thread: 'Hey [Buyer Name], just bumping this to the top of your inbox as we finalize our route through [City] for [Date]. Happy to provide any additional details if needed!'",
          "If you receive no reply after the second follow-up, accept the silence gracefully and pursue your secondary or tertiary room in that market. Burning bridges with aggressive messages will blacklist your act across regional promoter networks."
        ]
      },
      {
        id: "booking-windows-by-capacity",
        heading: "5. Booking Lead-Time Windows by Venue Capacity & Hold Mechanics",
        content: [
          "Sending the perfect pitch at the wrong point in a stage's booking cycle guarantees a rejection even if the buyer loves your music. Venue booking calendars open on predictable timelines tied directly to room capacity:",
          "• 60 to 150-Cap DIY Rooms & Bar Stages: Book 6 to 12 weeks out. Buyers in smaller rooms rarely commit 6 months early because local schedules shift rapidly.\n• 150 to 350-Cap Independent Stages: Book 3 to 5 months out. Weekend dates (Friday/Saturday) fill first, often 4+ months ahead, while Tuesday–Thursday corridor holds remain open closer to 10 weeks out.\n• 400 to 800-Cap Historic Theaters & Ballrooms: Book 5 to 9 months out, typically through agency routing or established regional support packages.",
          "When a buyer replies offering a 'Second Hold' (2H) on October 15, understand what that means: another act has First Hold (1H) on that date. Do not announce the show or buy plane tickets on a hold. Once your surrounding tour dates are firm, politely ask the buyer to 'challenge the First Hold.' The buyer gives the 1H artist 24 to 48 hours to either confirm with a signed deal memo or release the date to you."
        ],
        bulletList: [
          "First Hold (1H): Priority claim on a calendar date; still unconfirmed until deal terms are mutually accepted in writing.",
          "Second Hold (2H) / Third Hold (3H): Backup position in queue; can trigger a 48-hour challenge once you are ready to confirm.",
          "Confirmed / Locked: Date, deal structure (guarantee or door split), load-in window, and billing order are finalized in writing."
        ]
      },
      {
        id: "instant-delete-mistakes",
        heading: "6. Five Cold-Email Mistakes That Trigger an Instant Archive",
        content: [
          "Even strong touring acts sabotage their reply rates with avoidable outreach blunders. Audit every pitch against these five filters before hitting send:",
          "1. Mass BCC Blasts: Sending one generic email to 12 Portland venues on the same thread is obvious to talent buyers and signals zero research. Always address the specific buyer and venue by name.\n2. Pitching the Wrong Room Size: Asking a 500-cap room for a Saturday headline slot when you have never played the city before destroys credibility. Ask to be considered for a support slot on an existing touring bill or pitch a 100-to-150-cap room first.\n3. Broken or Login-Walled Links: Linking to private SoundCloud tracks without secret tokens, expired WeTransfer zips, or Instagram reels that require login prompts immediately kills momentum.\n4. Zero Mention of Draw or Local Support: Buyers are running a bar business with fixed overhead ($400–$900/night for staff and sound). Always state your realistic draw or name two local bands ready to share the bill.\n5. Sending on Friday Afternoon or Saturday Night: Talent buyers are advancing weekend shows and managing doors from Friday noon through Sunday. Send pitches Tuesday through Thursday between 9:30 AM and 11:30 AM in the venue's local time zone."
        ]
      }
    ],
    faq: [
      {
        q: "How far in advance should independent bands book stage tours?",
        a: "For 100-to-300-capacity venues, 3 to 5 months in advance is the sweet spot. Less than 8 weeks out and calendars are usually full; more than 6 months out and indie stage buyers often haven't opened their calendars for support acts."
      },
      {
        q: "Should I attach our MP3s and high-res press photos to the email?",
        a: "Never attach raw audio files, ZIP folders, or 20MB image files. Many stage servers automatically route large attachments to the spam folder. Use clean streaming hyperlinks (YouTube, Spotify, Bandcamp, Dropbox)."
      },
      {
        q: "What if we have zero previous draw in a city we are pitching?",
        a: "Be completely transparent—never lie about ticket draw because buyers compare notes with other stages. Instead, lead with confirmed local co-bill partners who already draw 40 to 80 heads in that city, and offer a modest weeknight door-split slot to prove your live show."
      },
      {
        q: "Should we pitch multiple venues in the same city at the same time?",
        a: "Pitch your top-choice venue first and wait 7 business days before contacting your second-choice room. Double-booking or canceling a confirmed hold at Stage A because Stage B replied later will quickly damage your reputation with local promoters."
      }
    ]
  },
  {
    id: "art-3",
    slug: "anatomy-of-a-flawless-stage-plot-input-list",
    title: "The Anatomy of a Flawless Stage Plot & Input List: What Promoters Need to See",
    seoTitle: "The Anatomy of a Pro Stage Plot & Soundboard Input List | GigLizard",
    metaDescription: "Learn what front-of-house promoters look for on your stage plot: physical layout, wedge mix counts, power drop locations, and 24-channel input patch matrices.",
    keywords: ["band stage plot template", "soundboard input patch list", "what is a stage plot", "audio tech rider requirements", "foh sound engineer specs"],
    category: "Live Sound & Tech",
    author: {
      name: "Little Rusty",
      role: "Touring Musician & Live Sound Engineer (Dr Hadit)",
      bio: "15+ years touring the Lower 48 in 15-passenger vans and box trucks; founder of GigLizard."
    },
    publishDate: "2026-10-18",
    updatedDate: "2026-11-03",
    readTimeMinutes: 9,
    excerpt: "House promoters can spot a disaster band the second they open an unprofessional stage plot. Discover how clear monitor mix designations, AC drop markers, and concise channel patch lists get your band the best mix in the house.",
    keyTakeaways: [
      "Orient your stage plot from the audience perspective ('Downstage / To Crowd' at the bottom of the diagram).",
      "Sync written monitor specifications dynamically with the physical wedges drawn on stage (e.g. 4 wedges on stage = exactly 4 monitor sends listed).",
      "Always mark AC electrical drops (120V quad-boxes) for pedalboards, guitar amp heads, synthesizers, and drum risers.",
      "Pair your visual illustration with a numbered input patch list detailing channel number, instrument, preferred mic/DI, and boom stand requirements."
    ],
    relatedTool: {
      name: "Interactive Stage Plot Designer",
      url: "/plot",
      label: "Build a Print-Ready Stage Plot & Patch List with our Free Designer",
      tab: "plot"
    },
    sections: [
      {
        id: "visual-hierarchy",
        heading: "1. What orientation and layout should you use on a professional stage plot?",
        content: [
          "Your stage plot is an architectural blueprint for the stage crew. When a venue sound technician walks into the venue at 2:00 PM to patch the snake, your diagram determines where they place sub-snakes, direct input boxes, and power drops.",
          "Always orient the stage plot with the front edge (Downstage) facing the audience at the bottom of the page, labeled 'FRONT OF STAGE / TO CROWD'. Upstage (drums, backline amps, risers) sits at the top.",
          "Keep gear graphics clean, uncluttered, and scaled proportionally. Avoid 3D clip art or cartoon caricatures that obscure labels. Every instrument must clearly show the performer's name and primary role (e.g., 'Guitar / Lead Vocal - Dave')."
        ],
        proTip: "Never design a stage plot with dark black backgrounds for printout. House engineers frequently print plots on black-and-white laser printers; high-contrast black line-work on a crisp white page is the industry standard."
      },
      {
        id: "monitor-wedge-accuracy",
        heading: "2. How should floor monitor wedges and mix sends be mapped on a stage plot?",
        content: [
          "One of the most frequent friction points between touring bands and house engineers is conflicting monitor wedge documentation.",
          "If your visual stage plot shows four monitor wedges, but your written specifications say 'Requires 6 units with 6 independent mix sends,' the engineer doesn't know whether to patch 4 lines or 6 lines from the console.",
          "Clearly label each physical wedge with its assigned auxiliary send (e.g., 'OUT 1 - Lead Vocal', 'OUT 2 - Bass', 'OUT 3 - Guitar', 'OUT 4 - Drum Wedge'). If your drummer uses wired in-ear monitors (IEMs), label the position 'WIRED IEM (XLR DROP)' rather than placing an unnecessary stage wedge."
        ]
      },
      {
        id: "input-patch-matrix",
        heading: "3. The 16-to-24 Channel Input Patch List",
        content: [
          "A visual stage plot without a corresponding input patch list is only half a tech rider. Your input list specifies the standard channel sequence from kick drum to vocal channels.",
          "Standard input list ordering follows live audio conventions: (1) Drums & Percussion, (2) Bass, (3) Guitars & Keyboards, (4) Acoustic / Specialty Instruments, (5) Vocals left-to-right from stage perspective.",
          "For each channel, provide four critical columns: Channel Number, Instrument Description, Preferred Transducer / Mic Type (e.g. Shure B52, Sennheiser e609, Active DI), and Mic Stand Height (Tall Boom, Short Boom, Straight Round Base)."
        ],
        bulletList: [
          "Ch 1: Kick (Shure Beta 52 / Audix D6) - Short Boom",
          "Ch 2: Snare Top (Shure SM57) - Short Boom / Claw",
          "Ch 3: Hi-Hat (Shure SM81 / Condenser) - Short Boom (+48V)",
          "Ch 4: Rack Tom (Sennheiser e604) - Clip-on",
          "Ch 5: Floor Tom (Sennheiser e604) - Clip-on",
          "Ch 6: Overhead Left (Rode NT5 / Shure KSM137) - Tall Boom (+48V)",
          "Ch 7: Overhead Right (Rode NT5 / Shure KSM137) - Tall Boom (+48V)",
          "Ch 8: Bass (Active DI Box / XLR) - Stage Left Drop (+48V)",
          "Ch 9: Electric Guitar (Shure SM57 / Sennheiser e609) - Short Boom",
          "Ch 10: Lead Vocal Center (Shure Beta 58A) - Tall Boom Stand"
        ]
      },
      {
        id: "power-and-contacts",
        heading: "4. Power Drops & Technical Contact Information",
        content: [
          "Modern bands travel with extensive pedalboard power supplies, digital modelers (Helix, Kemper, Quad Cortex), and laptop synths. Detail every AC electrical drop required on stage with bold lightning bolt icons or '120V AC DROP' text.",
          "Finally, include direct contact information in the footer: Production Manager / Band Contact Name, Cell Phone Number, and Email. If the house engineer encounters a stage size conflict before show day, having an immediate phone number prevents last-minute surprises."
        ]
      },
      {
        id: "modern-rig-edge-cases",
        heading: "5. Stage Plot Edge Cases: Stereo Modelers, Backing Tracks & Dual-Kick Kits",
        content: [
          "Standard 10-channel rock templates break down the moment your band runs modern hybrid gear. Failing to document direct-output and playback channels on your input list is the #1 cause of 25-minute soundcheck delays:",
          "• Stereo Amp Modelers (Line 6 Helix, Neural DSP Quad Cortex, Kemper): Do not list 'Guitar Amp' if you bring no speaker cabinet. Explicitly write 'Guitar L (XLR Direct Out, Mic Level, NO +48V)' and 'Guitar R (XLR Direct Out, Mic Level, NO +48V)'—and state whether you need guitar fed heavily back into your stage wedge because there is zero stage amp bleed.\n• Backing Tracks & Click Playback: Never hand an engineer a single consumer 1/8-inch headphone dongle. Route stereo tracks (L/R) through a transformer-isolated stereo DI box (such as a Radial JDI Duplex or ProD2) on dedicated channels (e.g., Ch 13 Track L, Ch 14 Track R), while keeping the drummer's click isolated strictly to their personal monitor send so the click never accidentally leaks into the house PA.\n• Dual-Kick Metal Kits & Electronic Triggers: Specify 'Kick L (Beta 52A)', 'Kick R (Beta 52A)', and 'Kick Trigger (Mono DI, No +48V)' separately so the sound tech patches two separate mic lines plus a DI before you arrive."
        ],
        bulletList: [
          "Small Stage Footprint Limit: Many 100-to-200-cap stage stages measure just 16 ft wide by 12 ft deep—note an 'Alternate Compact Layout' if your band normally spreads across 24 feet.",
          "Sub-Snake Grouping: Group downstage vocals, stage-left bass/keys, and upstage drums logically so the A2 technician can run tidy 8-channel stage boxes without spaghetti cable runs.",
          "Phantom Power Protection: Mark 'NO +48V' in bold next to ribbon mics, passive dynamic wireless outputs, and direct XLR outputs from non-isolated modelers."
        ]
      },
      {
        id: "common-stage-plot-errors",
        heading: "6. Five Stage Plot Errors That Slow Down House Engineers",
        content: [
          "Before exporting your PDF, run a 60-second engineering audit to eliminate the five mistakes house crews complain about most:",
          "1. Missing Band Name & Date Stamp: Engineers print plots for all four bands on the bill. Put your band name and version date (e.g., 'UPDATED NOV 2026') in 18pt bold at the top.\n2. Outdated Band Member Configurations: Sending a 2024 plot that still lists a keyboard player who left the band wastes 10 minutes patching dead DI channels.\n3. Unlabeled Vocal Mic Positions: Writing 'Vox' three times tells the engineer nothing. Label 'Lead Vox (Center — Sarah)', 'BGV 1 (Stage Left — Mike)', and 'BGV 2 (Drums — Tom)'.\n4. Omitting Drum Riser or Left-Handed Kit Notes: A left-handed drummer reverses hi-hat, snare, and floor tom mic placement completely. Flag 'LEFT-HANDED DRUM KIT' in giant red or bold letters.\n5. Forgetting Acoustic or Swapped Instruments: If the rhythm guitarist switches to acoustic guitar for two songs, document a dedicated 'Acoustic Guitar Active DI (Stage Right)' with a mute pedal note."
        ]
      }
    ],
    faq: [
      {
        q: "What is the difference between Stage Left (SL) and House Left (HL)?",
        a: "Stage Left is the performer's left when looking out toward the audience. House Left is the audience's left when looking at the stage. Professional stage plots always use Stage Left and Stage Right terminology."
      },
      {
        q: "Should I include phantom power (+48V) requirements on my input list?",
        a: "Yes. Always flag channels requiring +48V phantom power (such as condenser overheads, active acoustic DI boxes, or wireless microphone receivers). This allows the sound engineer to engage phantom power before unmuting channels."
      },
      {
        q: "How many channels do most independent stage consoles support?",
        a: "Most 100-to-350-cap rooms run 16-to-32-channel digital boards (Behringer X32, Midas M32, Allen & Heath SQ-5/QU-24). Keeping an indie band's input list at 12 to 16 channels guarantees effortless patching even on tight multi-band bills."
      },
      {
        q: "Should I bring physical printed copies of our stage plot to the venue?",
        a: "Always pack 3 to 5 crisp black-and-white printed copies in your gig binder. Even if you emailed the PDF two weeks earlier, the night-of house engineer is frequently a freelance technician who never received the booking manager's email."
      }
    ]
  },
  {
    id: "art-4",
    slug: "co-billing-show-swapping-secret-to-drawing-crowds",
    title: "Co-Billing & Show Swapping: The Secret to Drawing 100+ Paying Fans in New Markets",
    seoTitle: "Co-Billing & Show Swapping: How DIY Bands Draw on Tour | GigLizard",
    metaDescription: "Learn how show swapping and strategic co-bills help touring bands pack 150-cap rooms in unfamiliar cities without spending thousands on social ads.",
    keywords: ["band show swapping", "co-billing indie bands", "how to get local tour support", "diy band networking", "tour show swaps"],
    category: "Venue Booking",
    author: {
      name: "Little Rusty",
      role: "Touring Musician & Live Sound Engineer (Dr Hadit)",
      bio: "15+ years touring the Lower 48 in 15-passenger vans and box trucks; founder of GigLizard."
    },
    publishDate: "2026-10-21",
    updatedDate: "2026-11-02",
    readTimeMinutes: 8,
    excerpt: "You can drive 800 miles and play to three bartenders, or you can team up with a respected local act who pulls 80 people on a Wednesday. Show swapping is the single most cost-effective audience development strategy in live music.",
    keyTakeaways: [
      "A show swap is an agreement between two acts from different markets: Band A hosts Band B in City 1, and Band B hosts Band A in City 2 within 6 months.",
      "Target acts that share your sonic demographic and audience age bracket, but avoid acts with identical instrumentation to keep the bill dynamic.",
      "Agree on financial terms in writing beforehand: equal door splits, shared backline, and reciprocal hospitality expectations.",
      "Treat their home market crowd with intense respect. Use the stage time to win lifelong fans, not to lecture the audience."
    ],
    relatedTool: {
      name: "4,800+ Touring Band Directory",
      url: "/bands",
      label: "Find Co-Bill Partners in 50+ Cities in our Band Directory",
      tab: "bands"
    },
    sections: [
      {
        id: "the-cold-market-trap",
        heading: "1. How do you avoid playing empty rooms in new touring markets?",
        content: [
          "Every touring musician knows the soul-crushing experience of playing an out-of-town gig to a room consisting solely of the sound engineer, the door person, and two friends from college who left after three songs.",
          "Instagram ads and organic Spotify algorithmic plays do not convert into bodies through a stage door in a city 600 miles away. Live music attendance in sub-300-capacity venues is inherently tribal and community-driven.",
          "Partnering with an active local band instantly bridges the trust gap. Their loyal local followers show up for their set, witness your electrifying performance, and buy your t-shirts at the merch booth."
        ]
      },
      {
        id: "how-to-propose-swap",
        heading: "2. How do you pitch a reciprocal show swap to an out-of-town band?",
        content: [
          "Do not cold-message bands asking: 'Hey, can you put us on your show?' That sounds like a request for a free handout.",
          "Instead, offer value first: 'Hey [Band Name], we love your new EP. We have a confirmed Saturday night slot at [Respected Stage] in Seattle on [Date] where we draw 120+ heads. We want to offer you direct support with a guaranteed payout and hospitality. In exchange, we'd love to swap dates and support you at your favorite room in Portland later this fall.'",
          "Offering confirmed value up front makes the proposition irresistible. Bands understand reciprocal equity and will work aggressively to ensure your reciprocal date is equally successful."
        ],
        proTip: "Search our 4,800+ Band Directory filtered by genre and city. Look for acts marked 'Regional Touring' or 'National Act' that tour the same geographic corridor as your band."
      },
      {
        id: "backline-sharing",
        heading: "3. What is standard backline sharing etiquette for co-bill shows?",
        content: [
          "The biggest logistical advantage of co-billing is backline sharing. Instead of four bands loading four full drum kits, four bass amplifiers, and eight guitar cabinets onto a small 18-foot stage, the acts share a unified backline.",
          "Standard etiquette: The direct support or headlining act provides the drum shells, hardware stands, and bass cabinet. Traveling bands bring their own snare drum, cymbals, bass kick pedal, guitar amp heads, and pedalboards.",
          "Agree on backline specifics two weeks before the date. Always thank the gear-providing band by buying them a round of drinks or tipping their drummer for shell wear-and-tear."
        ]
      },
      {
        id: "reciprocal-fairness",
        heading: "4. Financial Settlement on Swapped Bills",
        content: [
          "On co-billed dates, door money should be split transparently. If total ticket sales net $600 after the venue production fee, dividing it equally between the traveling and local acts ($300 / $300) cements an enduring partnership.",
          "Never attempt to shortchange a visiting act with a $40 gas stipend while keeping $500 for your local band. Word travels fast in DIY touring communities, and an unfair settlement will permanently close doors in that region."
        ]
      },
      {
        id: "vetting-local-partners",
        heading: "5. How to Vet Local Co-Bill Bands (Real Draw vs Vanity Followers)",
        content: [
          "An Instagram account with 12,000 followers and 14 likes per post will put exactly zero people through a stage door. Before locking a local co-bill partner, run a five-minute real-world vetting check:",
          "• Check Recent Show Flyers & Frequency: Has the band played your target city four times in the last six weeks? Over-playing a market kills local draw. Ideal partners play their hometown once every 45 to 60 days so each show feels like an event.\n• Inspect Tagged Live Audience Videos: Look at fan-tagged reels and venue recaps from the last 6 months. Do you see 50+ attentive bodies facing the stage, or an empty dance floor?\n• Verify Active Local Promotion Habits: Do they post show announcements 3 weeks out, share ticket links in their bio, and hang physical posters in local record stores?\n• Confirm Genre & Tempo Fit: A slow acoustic folk duo opening for a 105 dB fuzz-punk headliner alienates both crowds. Pair acts with complementary energy so fans stay from doors until the final encore."
        ],
        bulletList: [
          "3-Week Co-Promo Cadence: Announce together 21 days out with unified flyer artwork, post a joint live clip 10 days out, and run a final ticket-countdown story 48 hours before doors.",
          "Ticket Link Tracking: Ask the venue for separate promo tracking codes or simply ask patrons 'Who are you here to see tonight?' at the door so both bands learn honest market numbers.",
          "Billing Order Fairness: On a 3-band swap bill, place the local opener first (8:00 PM), the touring act in the peak middle slot (9:00 PM when the room is fullest), and the hometown host last (10:00 PM)—or swap slots 2 and 3 if the touring act is the stronger regional draw."
        ]
      },
      {
        id: "worked-swap-settlement-and-edge-cases",
        heading: "6. Worked 3-Band Co-Bill Payout Math & Emergency Edge Cases",
        content: [
          "Consider a Thursday night 3-band co-bill at a 180-capacity stage with $12 advance / $15 door tickets and a capped $200 house sound fee. Suppose 95 paid tickets sell (60 advance = $720, 35 door = $525) for $1,245 gross box office. Subtract the $200 house fee to leave $1,045 net, with an 80/20 artist-venue split yielding $836 for the bands.",
          "Under a smart touring-friendly split, the touring act receives $336 (40% to offset gas and lodging), the main local host receives $300 (36%), and the local opener receives $200 (24%). Every band leaves paid, gas is covered, and the touring act walks away with another $280 from the merch table.",
          "What if a local opener drops out 48 hours before doors due to illness or a van breakdown? Never panic or run a silent 45-minute gap. Keep a shortlist of two backup local acts from the GigLizard Band Directory in every tour stop spreadsheet. If no replacement can make soundcheck, extend the remaining two bands' sets from 40 minutes to 50 minutes and shift doors-to-first-band by 15 minutes with the venue manager's approval."
        ]
      }
    ],
    faq: [
      {
        q: "What if the other band fails to deliver on their end of the swap?",
        a: "Set a clear 6-to-9 month window for the reciprocal show. If an act flakes or breaks up before fulfilling the swap, document it and move on. Over a 10-tour career, the 85% of acts who fulfill swaps will form the backbone of your touring network."
      },
      {
        q: "How many bands should be on a stage co-bill?",
        a: "Three bands is the golden standard. Two bands can struggle to generate early room energy; four bands leads to 25-minute truncated sets and frantic 10-minute changeovers. Three bands playing 40-to-45-minute sets creates a relaxed, professional evening."
      },
      {
        q: "Should a touring band play second or headline on a show swap?",
        a: "In a new market where you do not yet have an established fanbase, the middle (direct support) slot is often superior to headlining. You perform right at peak room attendance (9:00 PM to 9:45 PM) before weeknight crowds leave early, and you still have 90 minutes at the merch table afterward."
      },
      {
        q: "Should local hosts let touring bands stay at their house or rehearsal space?",
        a: "Offering a clean floor, couch, or guest room saves a touring band $140 to $200 per night and cements loyalty—just clarify quiet hours, parking safety, and morning departure times in advance so nobody feels imposed upon."
      }
    ]
  },
  {
    id: "art-5",
    slug: "band-van-survival-packing-and-anti-theft-strategy",
    title: "Band Van Survival Guide: Maintenance, Packing & Anti-Theft Strategy",
    seoTitle: "Band Van Security, Maintenance & Packing Guide | GigLizard",
    metaDescription: "Protect your gear on tour: learn puck lock van defense, hotel parking protocols, the master load-out pack order, and emergency breakdown kits.",
    keywords: ["band van security", "tour van packing guide", "prevent gear theft on tour", "band vehicle maintenance", "diy touring checklist"],
    category: "Routing & Logistics",
    author: {
      name: "Little Rusty",
      role: "Touring Musician & Live Sound Engineer (Dr Hadit)",
      bio: "15+ years touring the Lower 48 in 15-passenger vans and box trucks; founder of GigLizard."
    },
    publishDate: "2026-10-24",
    updatedDate: "2026-11-01",
    readTimeMinutes: 9,
    excerpt: "Nothing ends a tour faster than walking out of a budget motel to find your van emptied of guitars or towed with a seized transmission. Implement these non-negotiable security protocols before leaving home.",
    keyTakeaways: [
      "Never leave guitars, vintage tube heads, cymbals, or laptop audio interfaces in the van overnight—regardless of hotel neighborhood.",
      "Install hardened steel puck locks (Master Lock or War-Lok) on van cargo doors; factory latch locks can be defeated with a flathead screwdriver in 8 seconds.",
      "Back your van cargo doors tightly against a brick wall or concrete barrier when parking at hotels to physically block door entry.",
      "Follow the 'First-In, Last-Out' pack order: heavy speaker cabinets and road cases against the front bulkhead, drum bags and gig bags in the center."
    ],
    relatedTool: {
      name: "Van Gas Cost Calculator",
      url: "/tour",
      label: "Calculate Exact Highway Gas Budgets with our Free Tour Tool",
      tab: "tour"
    },
    sections: [
      {
        id: "overnight-security",
        heading: "1. The Iron Rule of Hotel Parking & Gear Security",
        content: [
          "Gear theft hot spots in North America are well known: metro corridors in San Francisco/Oakland, Atlanta, Albuquerque, Chicago, and Memphis report dozens of band van break-ins every year.",
          "Rule Number One: The 'High Value Carry-In'. Guitars, bass guitars, snare drums, pedalboards, cymbals, laptops, and merch cash boxes MUST be loaded into your motel room every single night without exception. Yes, carrying six guitar cases up motel stairs at 2:00 AM is exhausting. It is infinitely less exhausting than canceling three weeks of shows because your vintage instruments vanished.",
          "When parking at motels, back the rear doors of the van within 3 inches of an exterior brick wall, dumpster, or concrete light pole. If thieves cannot swing the cargo doors open, they cannot roll out your 4x12 cabinets or bass rigs."
        ],
        proTip: "Hide two Apple AirTags or Android SmartTags inside hollow speaker cabinets or internal amplifier head cavities. If the vehicle is ever broken into, law enforcement can track the equipment in real time."
      },
      {
        id: "hardware-locks",
        heading: "2. Physical Door Defenses & Window Tinting",
        content: [
          "Factory locks on Ford E-Series, Chevy Express, and Mercedes Sprinter vans can be defeated in seconds by punching the door handle cylinder or prying the rear window seal.",
          "Install hockey-puck style hasp locks (such as Master Lock 770 or Slick Locks) on side and rear cargo doors. These steel shields enclose the shackle completely, rendering bolt cutters useless.",
          "Apply 5% dark limo tint or blackout reflectix panels to all rear passenger windows. If opportunistic thieves cannot see what is inside the vehicle from the parking lot, they move on to easier targets."
        ]
      },
      {
        id: "load-out-order",
        heading: "3. The Master Load-Out Pack Order (Tetris Discipline)",
        content: [
          "Every loaded vehicle needs a permanent, documented pack layout. When every member knows exactly where their piece of gear belongs, load-out takes 20 minutes instead of 60 minutes of chaotic parking lot shifting.",
          "• Layer 1 (Base & Front Bulkhead): Heaviest items go low and as far forward toward the axle as possible. 4x12 guitar cabinets, 8x10 bass cabs, heavy road trunks, and PA subwoofers.",
          "• Layer 2 (Middle Tier): Drum hardware flight cases, combo amplifiers, and drum shell hard cases.",
          "• Layer 3 (Top / Soft Tier): Merch boxes, drum cymbal bags, acoustic guitar cases, and band luggage.",
          "• Strapping: Use heavy-duty ratcheting cargo straps across the interior tie-downs. An unsecured 80-pound amplifier can become a lethal projectile during emergency highway braking."
        ]
      },
      {
        id: "preventive-maintenance",
        heading: "4. The Pre-Tour Van Maintenance Checklist",
        content: [
          "Do not start a 3,000-mile tour hoping your tires will hold up. Conduct these inspections two weeks before departure:",
          "• Brake Pads & Rotors: Heavy van loads shred worn brake pads on downhill mountain grades.",
          "• Tire Tread & Load Rating: Touring vans require 10-ply 'Load Range E' commercial tires inflated to 65–80 PSI. Standard passenger car tires will suffer sidewall blowouts under touring weights.",
          "• Transmission Fluid & Radiator Flush: Towing trailers uphill in hot weather stresses transmissions. Fresh synthetic fluid prevents catastrophic highway overheats."
        ]
      },
      {
        id: "payload-gvwr-and-trailer-limits",
        heading: "5. Vehicle Payload Limits, GVWR & Trailer Tongue-Weight Math",
        content: [
          "Most highway van blowouts happen because bands stack 2,800 pounds of gear and passengers into a half-ton van rated for 1,600 pounds of payload. Before loading up, check the yellow Tire and Loading Information sticker inside the driver's door jamb for your exact maximum payload capacity.",
          "Do the real weight math for a four-piece rock act: 4 musicians (720 lbs) + personal luggage (160 lbs) + 5-piece drum kit and hardware trunk (185 lbs) + two 4x12 guitar cabs and tube heads (290 lbs) + 8x10 bass rig and head (215 lbs) + 4 merch totes (140 lbs) + pedalboards, stands, and cables (160 lbs) = 1,870 lbs before adding a single passenger or cooler. A half-ton E-150 or Ram 1500 is already overloaded; step up to a 1-ton E-350, Express 3500, or Ford Transit 350 (3,100–4,000 lb payload rating).",
          "If pulling a 5x8 or 6x10 enclosed cargo trailer, respect the 10% to 15% tongue-weight rule: if your loaded trailer weighs 2,200 lbs, 220 to 330 lbs must sit forward of the trailer axle over the hitch ball. Loading heavy cabinets behind the rear axle causes violent highway fishtailing above 55 MPH."
        ],
        bulletList: [
          "Trailer Hitch Security: Use BOTH a hardened coupler pin lock and a ball-socket coupler lock—thieves routinely unhook entire trailers in 45 seconds and drive away.",
          "Tire Age Limit: Replace van and trailer tires every 5 to 6 years regardless of remaining tread depth; dry-rotted sidewalls fail catastrophically at 70 MPH in summer heat.",
          "Spare Key Protocol: Tape zero keys under the bumper; instead, keep one spare ignition key with the drummer and one with the driver at all times."
        ]
      },
      {
        id: "motel-audit-and-serial-manifest",
        heading: "6. Motel Selection Protocol & Insurance-Ready Serial Inventory",
        content: [
          "Where you park matters as much as what locks you buy. Avoid budget exterior-corridor motels sitting immediately next to major interstate off-ramps in high-theft metros—thieves cruise those lots nightly looking specifically for vans with out-of-state plates and enclosed trailers. Driving 15 to 20 minutes outside the downtown core to a quiet suburban hotel with brightly lit front-desk parking cuts break-in risk dramatically.",
          "Before leaving home, build a shared cloud spreadsheet listing every instrument, amplifier, cymbal, and pedal with its exact make, model, serial number, replacement value, and two clear timestamped photographs. If gear is ever stolen, police pawn-shop databases (LeadsOnline) and music insurers require exact serial numbers within 24 hours to freeze resale and process payouts.",
          "Finally, hold an untouched $500 to $1,000 emergency vehicle reserve fund on a dedicated band debit or credit card. One blown alternator ($480 installed) or two shredded Load Range E tires ($420) should be a 3-hour inconvenience, not the end of your tour."
        ]
      }
    ],
    faq: [
      {
        q: "What should be in a band's emergency roadside breakdown kit?",
        a: "Full-size matching spare tire (not a donut), 3-ton hydraulic floor jack, 4-way cross wrench, heavy jumper cables, 12V portable tire inflator, roadside reflective triangles, 2 quarts of engine oil, and an active AAA Premier membership (which includes 200 miles of free towing)."
      },
      {
        q: "Should our band purchase dedicated musical equipment insurance?",
        a: "Yes. Homeowner's or renter's insurance explicitly excludes gear used for commercial income or gear stolen from an unattended vehicle. Companies like MusicPro or Front Row Insurance offer comprehensive gear riders ($250-$400/year) covering van theft, stage spills, and transit damage anywhere in North America."
      },
      {
        q: "Should we remove band stickers from our touring van and trailer?",
        a: "Yes—100%. Putting giant band logos, music-shop decals, or 'ON TOUR' bumper stickers on your van or trailer advertises $15,000 of easily pawnable gear to every thief in the parking lot. Keep the exterior completely plain and anonymous."
      },
      {
        q: "How often should we rotate drivers on long tour legs?",
        a: "Rotate drivers every 2.5 to 3 hours and enforce a strict 'copilot stays awake' rule after 10:00 PM. Drowsy driving at 2:00 AM causes more touring band injuries and totaled vans than mechanical failures."
      }
    ]
  },
  {
    id: "art-6",
    slug: "tech-riders-vs-stage-plots-soundcheck-disasters",
    title: "Tech Riders vs Stage Plots: The Difference That Prevents Soundcheck Disasters",
    seoTitle: "Tech Riders vs Stage Plots: Complete Guide for Bands | GigLizard",
    metaDescription: "Understand the key differences between a visual stage plot and an audio tech rider. Learn channel patch sequencing, monitor mix auxiliary sends, and backline power specs.",
    keywords: ["tech rider vs stage plot", "band technical rider", "live sound soundcheck tips", "audio input list", "how to soundcheck"],
    category: "Live Sound & Tech",
    author: {
      name: "Little Rusty",
      role: "Touring Musician & Live Sound Engineer (Dr Hadit)",
      bio: "15+ years touring the Lower 48 in 15-passenger vans and box trucks; founder of GigLizard."
    },
    publishDate: "2026-10-26",
    updatedDate: "2026-11-03",
    readTimeMinutes: 8,
    excerpt: "Conflating a stage plot with a tech rider is the quickest way to create confusion at the soundboard. Learn how pairing a spatial diagram with an exact channel patch matrix ensures your soundcheck takes 15 minutes instead of 45.",
    keyTakeaways: [
      "A Stage Plot is a spatial map showing where musicians stand, where amplifiers sit, and where microphones and AC power drops belong.",
      "A Tech Rider is an engineering document detailing audio channel assignments, mic model preferences, +48V phantom power, and front-of-house PA requirements.",
      "Always include hospitality, parking, and load-in specifications within the tech rider document.",
      "Send your combined Stage Plot and Tech Rider to the venue sound tech 10 to 14 days prior to show night to allow sub-snake pre-patching."
    ],
    relatedTool: {
      name: "Tech Rider & Patch List Builder",
      url: "/rider",
      label: "Build an Industry-Standard Audio Tech Rider for Free",
      tab: "rider"
    },
    sections: [
      {
        id: "distinct-purposes",
        heading: "1. Two Documents with Two Distinct Functions",
        content: [
          "Touring acts often ask: 'Can't I just put my input list on the same drawing as my stage plot?' While a combined single-page overview is useful for quick reference, understanding the distinct operational roles of each document is critical.",
          "The Stage Plot is used by the stage manager, backline technicians, and hands who physically set up the room. They need to know: Does the drum kit need a 8x8 riser? Where are the 120V AC power quad-boxes? Where do the vocal boom stands go?",
          "The Tech Rider is used by the Front-of-House (FOH) and Monitor promoters at the mixing console. They need to know: How many channels does this band take on the digital snake? Which channels need phantom power? What are the monitor mix groupings?"
        ]
      },
      {
        id: "channel-patch-standards",
        heading: "2. The 24-Channel Industry Patch Standard",
        content: [
          "Professional promoters memorize standard console patch orders. When an amateur band submits an input list starting with Lead Vocal on Channel 1 and Kick Drum on Channel 14, the engineer has to mentally translate their console layout.",
          "Always adhere to conventional soundboard sequencing: Drums → Percussion → Bass → Rhythm Instruments → Guitars → Keyboards → Horns/Strings → Vocals.",
          "Specify the exact preferred microphone model, whether your instrument uses a direct box (Active DI vs Passive DI), and whether the channel requires +48V phantom power from the console preamp."
        ],
        proTip: "If your bass player uses an active bass or preamp pedal (like a Darkglass or SansAmp), note 'XLR Output Provided from Bass Rig' so the sound tech doesn't waste time running an extra stage DI box."
      },
      {
        id: "soundcheck-protocol",
        heading: "3. The 15-Minute Professional Line Check Protocol",
        content: [
          "At stage shows with three or four bands, full 45-minute soundchecks are rare. You will almost certainly be conducting a 15-minute 'line check' right before your set.",
          "Line Check Discipline: (1) Do not noodle on your guitar while the engineer is checking drum mics. (2) When the engineer calls for 'Kick Drum,' hit the kick drum with consistent show volume until they say stop. (3) When asked for vocals, sing at full performance intensity—do not mumble into the microphone.",
          "Communicate monitor mix adjustments with clear hand signals and specific terminology: 'Can I get more Lead Vocal in Wedge 1?' is actionable. 'Everything sounds muddy' is useless to an engineer working under a 10-minute clock."
        ]
      },
      {
        id: "hospitality-riders",
        heading: "4. Practical Hospitality Riders for Independent Stages",
        content: [
          "Unless your band sells out 1,000-seat theaters, keep your hospitality rider grounded in reality. Requesting vintage champagne or specific color-coded M&Ms will get your tech rider laughed at by stage owners.",
          "Professional indie hospitality requests: (1) Clean drinking water or refillable gallon jugs backstage. (2) Hot meal buyout ($15 to $20 per band member) or hot meals from the venue kitchen. (3) 12 to 24 cold craft beers or sparkling waters. (4) Clean backstage restroom access.",
          "Keep it respectful, polite, and reasonable. Venues remember considerate acts and welcome them back with open arms."
        ]
      },
      {
        id: "foh-pa-and-stage-volume-limits",
        heading: "5. Exact PA Performance Specs & Stage Volume Limits for Clean Stage Mixes",
        content: [
          "A vague tech rider line like 'Good PA required' gives you zero recourse if a stage tries to run a rock band through two blown 12-inch powered speakers on sticks. Specify realistic, measurable minimums tailored to 150-to-400-capacity rooms:",
          "• Front-of-House PA: Full-range stereo main system plus dual 18-inch subwoofers capable of delivering 98 to 102 dB SPL (C-weighted, slow) cleanly at the FOH mix position without system limiters clamping.\n• Console & Processing: Minimum 16-to-24 input channels with sweepable high-pass filters, 4-band parametric EQ, gates/compressors on drums and vocals, and tap-tempo delay/reverb.\n• Monitor System: Minimum 4 discrete pre-fader auxiliary mixes feeding matching 12-inch or 15-inch floor wedges, each with dedicated 31-band graphic or parametric EQ to notch feedback frequencies.",
          "Just as importantly, control your own stage volume. Pointing a cranked 100-watt Marshall half-stack straight at the front row creates 108 dB of unmixed guitar beam that drowns out vocals in the PA. Elevate combo amps on tilt-back stands aimed toward your own ears—not your ankles—and cap guitar stage volume so the FOH engineer can actually blend your band into the room."
        ],
        bulletList: [
          "Fly-Date Backline Spec: When flying to festivals, list both your primary amp choice AND two widely available rental substitutes (e.g., 'Ampeg SVT-CL + 8x10, acceptable subs: Ampeg SVT-4 Pro or Fender Rumble 800 + 4x10').",
          "Power Isolation Rule: Request dedicated 20-amp clean audio circuits separate from neon beer signs, bar refrigerators, and dimmer packs to prevent 60 Hz hum.",
          "Soundcheck Cutoff: Always agree on a hard soundcheck stop time 15 minutes before doors open so venue security can open the front entrance on schedule."
        ]
      },
      {
        id: "soundcheck-failure-edge-cases",
        heading: "6. Edge Cases: Dealing with Missing Gear, Dead Wedges & Zero-Soundcheck Festivals",
        content: [
          "Even with a flawless rider sent 14 days early, real-world touring throws curveballs: a blown monitor horn, a festival slot with zero soundcheck, or an engineer working on an unfamiliar analog desk. Never lose your temper on stage—yelling at the person holding your vocal fader guarantees a miserable mix.",
          "Carry a compact 'Tech Rider Insurance Bag' in your cable trunk: two Shure SM57s or vocal mics, one passive stereo DI box, two 20-foot XLR cables, a ground-lift adapter, and a 6-outlet surge-protected power strip. Solving a missing DI or short power run in 30 seconds earns instant respect from the house crew.",
          "If a venue has only two monitor mixes instead of four, immediately group mixes by musical priority: Mix 1 (Frontline — Lead Vocal + Acoustic/Lead Guitar) and Mix 2 (Rhythm Section — Kick, Bass, and Lead Vocal). Accepting practical compromises gracefully gets you better sound than demanding gear the room does not own."
        ]
      }
    ],
    faq: [
      {
        q: "What does FOH stand for?",
        a: "FOH stands for 'Front of House'—both the sound mixing console located in the audience area and the engineer responsible for balancing the audio mix that the audience hears."
      },
      {
        q: "Should our band carry our own vocal microphones on tour?",
        a: "Yes. Carrying your own vocal mics (such as Shure Beta 58A, sE V7, or Sennheiser e935) guarantees sanitary hygiene, eliminates feedback surprises from mismatched capsule patterns, and provides consistent frequency response in every venue."
      },
      {
        q: "When should a band update its tech rider?",
        a: "Review and re-export your tech rider and stage plot before every tour leg or whenever your channel count, vocal lineup, wireless IEM rig, or amp setup changes. Stamp the current month and year on the top right corner so engineers know it is current."
      },
      {
        q: "What is the difference between pre-fader and post-fader monitor sends?",
        a: "Pre-fader auxiliary sends feed stage monitors independently of the main Front-of-House faders, meaning the engineer can adjust audience volume without suddenly blasting or muting your stage wedges. Always specify pre-fader sends for live monitors."
      }
    ]
  },
  {
    id: "art-7",
    slug: "merch-table-economics-maximizing-per-head-sales",
    title: "Merch Table Economics: Maximizing Per-Head Sales on the Road",
    seoTitle: "Band Merch Economics: How to Maximize Road Sales | GigLizard",
    metaDescription: "Master band merch economics: calculate per-head sales metrics, size curve distribution (M/L/XL), mobile point-of-sale setups, and display lighting psychology.",
    keywords: ["band merch economics", "how to sell more merch on tour", "band t-shirt size breakdown", "band merch table setup", "tour merch pricing"],
    category: "Tour Finances",
    author: {
      name: "Little Rusty",
      role: "Touring Musician & Live Sound Engineer (Dr Hadit)",
      bio: "15+ years touring the Lower 48 in 15-passenger vans and box trucks; founder of GigLizard."
    },
    publishDate: "2026-10-28",
    updatedDate: "2026-11-02",
    readTimeMinutes: 8,
    excerpt: "On independent tours, your merchandise table frequently out-earns your stage guarantees. Discover how strategic pricing, lighting display psychology, and seamless digital payments double your per-head merch revenue.",
    keyTakeaways: [
      "Per-Head Average (Total Merch Gross ÷ Total Show Attendance) is your true touring metric. Target $4.00 to $8.00 per head in independent stages.",
      "The Golden Size Breakdown for 100 t-shirts: Small: 10, Medium: 25, Large: 35, XL: 20, 2XL: 10.",
      "Light your merchandise display with portable battery-operated LED clip lights. Dark merch tables in dingy stage corners lose 40% of impulse sales.",
      "Accept every payment method: Cash, Venmo QR code, Cash App, Apple Pay, and Square credit card swipe with offline payment processing enabled."
    ],
    relatedTool: {
      name: "Concert Poster Designer",
      url: "/poster",
      label: "Design High-Impact Merch Flyers with our Poster Studio",
      tab: "poster"
    },
    sections: [
      {
        id: "per-head-metric",
        heading: "1. The 'Per-Head' Merch Benchmark",
        content: [
          "Amateur bands judge merch success by gross dollars: 'We made $400 tonight!' Professional touring acts judge success by the 'Per-Head' ratio (Total Merch Gross divided by Total Ticket Holders in the room).",
          "If you made $400 in a room of 50 people, your per-head average is an extraordinary $8.00/head. If you made $400 in a room of 400 people, your per-head average is a lackluster $1.00/head.",
          "Tracking your per-head average by city and day of the week reveals your real touring trajectory. When your per-head metric climbs consistently above $5.00, your audience connection is primed for larger market investments."
        ]
      },
      {
        id: "pricing-psychology",
        heading: "2. Clean Pricing Psychology & Inventory Bundling",
        content: [
          "Never use awkward change pricing like $23 or $28. Every price at your merch table should be rounded to a clean $5 or $10 increment to eliminate fumbling with coins in the dark.",
          "• Standard T-Shirts: $25 or $30",
          "• Long Sleeves / Hoodies: $40 to $55",
          "• Vinyl LPs: $25 or $30",
          "• Enamel Pins & Embroidered Patches: $10",
          "• Die-Cut Stickers: $2 to $5 (or free with any shirt purchase)",
          "The 'Bundle Upsell': Offer a $40 package combining a $30 T-Shirt + $10 Vinyl/CD + Free Sticker. Bundling increases ticket basket size by 30% because concertgoers perceive immediate value."
        ],
        proTip: "Place a bold, printed sign on the front of your table: 'All Shirts Printed on 100% Ringspun Cotton (Comfort Colors / Bella Canvas)'. Fans gladly pay $30 for soft, premium shirts they will actually wear; cheap, scratchy cardboard tees sit in drawers."
      },
      {
        id: "table-lighting-display",
        heading: "3. Merch Table Lighting & Spatial Positioning",
        content: [
          "Stages often tuck the merchandise area into the darkest corner of the venue by the exit doors or coat check. If patrons cannot see your shirt graphics clearly from 15 feet away, they will walk past your table without stopping.",
          "Always travel with two portable, rechargeable warm-white LED clip lights and an adjustable rear banner grid. Illuminate your hanging t-shirts and vinyl records so the artwork pops in the dim room.",
          "Display shirts at eye level using velvet wooden hangers or a folding grid wall. Keep sample sizes laid out neatly on the front edge so customers can touch the fabric and gauge real sizing."
        ]
      },
      {
        id: "payment-technology",
        heading: "4. Conquering Basement Stage Payment Dead-Zones",
        content: [
          "A shocking number of independent rock stages are located in subterranean basements or concrete bunkers where cellular data drops to zero. If your card reader cannot connect, you lose sales immediately.",
          "Configure your Square or Stripe terminal to enable 'Offline Mode' before leaving for tour. Offline processing stores encrypted card swipes locally on your device and submits transactions automatically the moment you reconnect to hotel Wi-Fi.",
          "Display a laminated card featuring high-contrast QR codes for Venmo, Cash App, and PayPal. Include your explicit handle in bold text below the QR code for patrons whose phone cameras struggle in low-light conditions."
        ]
      },
      {
        id: "worked-tour-merch-pnl",
        heading: "5. Worked Example: 10-Show Tour Merch P&L & Margin Breakdown",
        content: [
          "To see how merch economics fund an entire DIY tour, run the actual numbers on a 10-date regional stage run averaging 85 attendees per night (850 total attendees) at a realistic $5.20 per-head average ($4,420 gross merch sales):",
          "• 90 Ringspun T-Shirts @ $30 retail ($2,700 gross) — Cost $8.20/unit ($738 COGS) = $1,962 gross profit (72.7% margin).\n• 22 Pullover Hoodies @ $50 retail ($1,100 gross) — Cost $21.00/unit ($462 COGS) = $638 gross profit (58.0% margin).\n• 16 Vinyl LPs @ $25 retail ($400 gross) — Cost $10.50/unit ($168 COGS) = $232 gross profit (58.0% margin).\n• 22 Tote Bags / Patches / Enamel Pins @ $10 retail ($220 gross) — Cost $2.25/unit ($50 COGS) = $170 gross profit (77.3% margin).",
          "Subtract 2.6% + $0.10 Square card-processing fees across ~75% card volume (~$102) and $0 venue merch cut on self-vended indie stages, and your band clears **$2,900 in pure net merch profit**—more than enough to pay for gas, motels, and a van oil change across all 10 nights."
        ],
        bulletList: [
          "SKU Discipline Limit: Stick to 4 to 6 strong items on the table. Stocking 15 cluttered designs triggers choice paralysis and traps $2,000+ of cash in slow-moving dead stock.",
          "The $10 Impulse Anchor: Always stock one high-margin $10 item (canvas tote, woven patch, koozie, or CD) so fans with a single $10 bill in their pocket never walk away empty-handed.",
          "Card vs Cash Mix: Expect 70% to 80% of stage merch sales to be contactless tap/card or Venmo—never assume fans carry $30 cash."
        ]
      },
      {
        id: "stage-pitch-and-post-set-window",
        heading: "6. The 15-Minute Post-Set Window & Non-Cringey Stage Announcements",
        content: [
          "Over 65% of your nightly merch sales happen during a narrow 15-minute window immediately after your final song while fans are still buzzing from the live set. If your band spends 20 minutes hiding in the green room drinking beers before walking to the table, half your buyers have already gone outside for fresh air or left for the next bar.",
          "Do a quick, natural 10-second stage mention before your second-to-last song—never beg for gas money. Try: 'We've got brand-new tour shirts, vinyl, and free stickers back by the lit table—come say hi right after our set, we'd love to meet you.'",
          "The moment your gear is cleared off the stage deck, send at least two band members directly behind the merch booth to shake hands, sign vinyl sleeves, and capture fan emails on a simple clipboard or QR mailing-list sign-up sheet."
        ]
      }
    ],
    faq: [
      {
        q: "What is a 'Merch Cut' and do independent stages take one?",
        a: "A merch cut is a percentage (typically 15% to 25% of soft goods) that some venues deduct from artist merch sales. In sub-300-capacity DIY stages, merch cuts are rare and should be aggressively resisted during initial contract negotiation. If a venue insists on a merch cut, request that they provide a dedicated, paid seller."
      },
      {
        q: "Who should staff the merchandise table during the show?",
        a: "When possible, travel with a dedicated touring merch manager or tour assistant. If self-staffing, the lead singer and band members MUST be behind the table within 3 minutes of ending your set while audience adrenaline and excitement are at their peak."
      },
      {
        q: "How much cash float should we bring to make change at the merch table?",
        a: "Start every night with $120 in small bills inside a locking cash pouch: twelve $5 bills, four $10 bills, and twenty $1 bills (or sixteen $5s and four $10s if all items are priced in $5 increments). Keep large bills folded separately out of sight."
      },
      {
        q: "What is the best way to protect merch inventory from theft in crowded venues?",
        a: "Never leave an unattended open merch table near the exit door. Cover the table with a dark fitted tablecloth and pull cash boxes and loose small items (pins, stickers, vinyl) backstage whenever nobody is actively staffing the booth."
      }
    ]
  },
  {
    id: "art-8",
    slug: "negotiating-guarantees-door-splits-and-versus-deals",
    title: "How to Negotiate Guarantees, Door Splits, and Versus Deals Without Getting Burned",
    seoTitle: "Band Deal Structures: Guarantees vs Door Splits vs Versus | GigLizard",
    metaDescription: "Master live music deal structures: straight guarantees, door splits after production expense nuts, and versus deals. Learn how to settle cash with stage promoters.",
    keywords: ["band guarantee vs door split", "versus deal concert booking", "how to negotiate live gig pay", "promoter expense nut", "live music settlement etiquette"],
    category: "Tour Finances",
    author: {
      name: "Little Rusty",
      role: "Touring Musician & Live Sound Engineer (Dr Hadit)",
      bio: "15+ years touring the Lower 48 in 15-passenger vans and box trucks; founder of GigLizard."
    },
    publishDate: "2026-10-30",
    updatedDate: "2026-11-02",
    readTimeMinutes: 9,
    excerpt: "Signing a performance contract without understanding the 'house expense nut' is how bands draw 150 people and walk away with $60. Demystify live concert financial agreements and learn how to audit your midnight settlement.",
    keyTakeaways: [
      "Straight Guarantee: A fixed payment ($300, $500, $1,000) paid regardless of ticket sales. The gold standard for touring acts covering highway gas.",
      "Door Split: The artist receives a percentage (e.g. 80%) of ticket sales AFTER the venue deducts its approved 'production nut' (sound engineer, security, door staff).",
      "Versus Deal ($500 vs 80%): The artist receives whichever amount is greater—the guaranteed floor or the percentage share.",
      "Always inspect the venue door count audit sheet before signing the settlement slip at the end of the night."
    ],
    relatedTool: {
      name: "Transparent Pricing Comparison",
      url: "/pricing",
      label: "See How GigLizard Helps Touring Bands Keep 100% of Their Earnings",
      tab: "pricing"
    },
    sections: [
      {
        id: "three-deal-types",
        heading: "1. The Three Primary Concert Deal Structures",
        content: [
          "When a talent buyer replies to your pitch with a deal memo, it will usually fall into one of three categories:",
          "• 1. Flat Guarantee: You are paid an exact dollar sum (e.g., $400) upon completion of your performance. The promoter takes all financial risk on ticket sales. Best for mid-week dates in unfamiliar markets.",
          "• 2. Door Split / Percentage: You receive a portion of box office gross—typically 70% to 85% of door revenue. Crucially, this split can be 'from dollar one' or 'after the house nut'. A 100% door split on a $10 ticket with 80 people pays $800.",
          "• 3. The Versus Deal (The Pro Standard): Written as '$500 vs 80% of net door'. You are guaranteed a minimum of $500. If 150 tickets sell at $10 ($1,500 gross minus $300 expenses = $1,200 net), your 80% cut equals $960. You take the higher $960 payout."
        ]
      },
      {
        id: "the-expense-nut",
        heading: "2. Beware the Inflated 'House Expense Nut'",
        content: [
          "The most common way independent bands get blindsided is an unverified 'production expense nut'. A promoter promises '80% of the door after expenses', but at midnight settlement they produce an invoice for $650 in expenses:",
          "Sound Tech: $200, Door Staff: $100, Security: $150, Hospitality: $100, Advertising: $100. If the door took in $700, the 'net profit' is only $50, leaving the band with a measly $40.",
          "Never agree to an open-ended 'expenses' clause. Cap the expense nut in your email agreement: 'Deal is 80% of door sales after a capped house sound fee not to exceed $150.' If a promoter refuses to cap their expense nut, walk away."
        ],
        proTip: "Have your tour manager or a trusted band member periodically check the clicker count at the front door at 8:30 PM, 9:30 PM, and 10:30 PM. Discrepancies between physical room headcount and the promoter's reported ticket sales are easiest to address in real time."
      },
      {
        id: "settlement-etiquette",
        heading: "3. Midnight Settlement Etiquette with the Bookkeeper",
        content: [
          "Settlement occurs 15 to 30 minutes after the headliner finishes, usually in the venue manager's office or behind the soundboard.",
          "Designate ONE person from your band to handle settlement. Do not bring the entire four-piece group into the office holding beers; it creates an adversarial, chaotic atmosphere.",
          "Politely review the settlement sheet: (1) Total tickets sold at advance price, (2) Total tickets sold at door price, (3) Gross box office receipts, (4) Agreed-upon production deductions, (5) Net artist payout. Count cash quietly and securely before stepping away."
        ]
      },
      {
        id: "w9-and-taxes",
        heading: "4. W-9 Forms, Electronic Payouts & Withholding",
        content: [
          "Venues paying guarantees over $600 will require a completed IRS Form W-9 before handing over a corporate check or initiating an ACH transfer.",
          "Carry a pre-filled, signed W-9 PDF on your phone under your band's legal LLC or designated business entity name. Avoid having large checks written to an individual band member's personal name, which concentrates income tax liabilities on a single individual.",
          "If being paid by check, ensure the venue has a functioning contact phone number and confirm when checks clear with your mobile banking app before driving out of state."
        ]
      },
      {
        id: "worked-settlement-comparison",
        heading: "5. Side-by-Side Worked Math: Comparing Three Deals on a 100-Ticket Show",
        content: [
          "To see how deal structure changes your actual cash in hand, compare the exact same show—100 paid tickets at $15 each ($1,500 gross box office), with $300 in agreed capped venue production expenses and $45 in credit card processing fees (3% of gross)—under all three contract types:",
          "• Scenario A — Flat $500 Guarantee: Gross $1,500 is irrelevant to your check. You collect exactly $500, and the promoter keeps $655 net profit. Great protection if only 25 people show up during a blizzard, but you leave $424 on the table on a strong night.\n• Scenario B — 80% Door Split After $300 Capped Nut: Gross $1,500 − $300 nut − $45 card fees = $1,155 net box office. Your 80% share equals **$924**. If only 25 tickets sell ($375 gross), however, $375 − $300 nut − $11 fees leaves $64 net, paying your band just $51.\n• Scenario C — $500 vs 80% Net Versus Deal: On a slow 25-ticket night you still walk away with your $500 floor; on a strong 100-ticket night your 80% net ($924) beats the guarantee, so you collect **$924**.",
          "Notice the critical fine print in Scenario B and C: verify whether ticketing platform service fees (e.g., Eventbrite, Dice, See Tickets) are passed to the buyer on top of the $15 face value or deducted from the gross, and verify that guest-list comps (typically capped at 10 to 15 per band) are never counted against your net."
        ],
        bulletList: [
          "Credit Card Fee Cap: Confirm door card-processing deductions are capped at actual merchant cost (2.5% to 3.5%), not an arbitrary 10% box-office surcharge.",
          "Ticket Tier Split: When venues sell $12 Early Bird, $15 Advance, and $18 Day-of-Show tiers, request the exact unit count sold per price tier on the settlement sheet.",
          "Split-Point Formula: On a '$500 vs 80% after $300 nut' deal, your backend bonus kicks in once gross hits ($500 ÷ 0.80) + $300 = $925 (~62 tickets at $15)."
        ]
      },
      {
        id: "radius-clauses-and-cancellation-edge-cases",
        heading: "6. Edge Cases: Radius Clauses, Deposits & Weather Cancellations",
        content: [
          "Even independent stage contracts sometimes include a 'Radius Clause' prohibiting your band from playing another show within 60 to 100 miles for 30 to 60 days before and after the concert date. Always check radius clauses before confirming nearby college towns (for example, playing Eugene and Portland or Providence and Boston in the same week) and request written carve-outs for announced tour dates.",
          "For guarantees of $1,000 or more—especially private events, breweries, and regional festivals—request a 50% non-refundable deposit 30 days prior to the date, with the remaining 50% paid in cash or cleared ACH before you take the stage.",
          "Finally, include a clear Force Majeure / severe weather clause: if a blizzard, highway closure, or venue power outage cancels the show after your band has already arrived in town, agree in advance whether the promoter covers a 50% kill fee or reschedules within 90 days."
        ]
      }
    ],
    faq: [
      {
        q: "What should a band do if a venue promoter refuses to pay the agreed guarantee?",
        a: "Stay calm and professional. Pull up your written email agreement on your phone confirming the agreed-upon guarantee. If the manager claims ticket sales were soft, negotiate a compromise (e.g., free food/drinks + partial cash + a confirmed re-booking date). Never resort to physical confrontation or property damage, which creates legal liability and destroys your reputation."
      },
      {
        q: "Is an email confirmation legally binding for band bookings?",
        a: "Yes. In the United States, written email correspondence establishing an offer, acceptance, agreed compensation, and performance date constitutes an enforceable contract under standard commercial law."
      },
      {
        q: "What is a 'walk-out' or 'bar split' deal and should touring bands take it?",
        a: "A bar split pays the band a percentage (usually 10% to 15%) of alcohol sales during their set at free-entry rooms. Only accept a bar split if you can negotiate a minimum $200 to $300 floor—otherwise a quiet weeknight leaves you with $35 and no way to audit the POS register."
      },
      {
        q: "Should support bands be paid out of the headliner's guarantee or the venue's nut?",
        a: "Clarify this before confirming the bill! In a 'package deal,' the headliner receives one lump sum and pays support bands out of it; in a standard stage split, the venue pays support acts directly out of the house nut or splits the net door according to agreed percentages."
      }
    ]
  },
  {
    id: "art-9",
    slug: "designing-gig-posters-that-actually-sell-tickets",
    title: "Designing High-Converting Gig Posters & Street Postering Legally",
    seoTitle: "How to Design Concert Posters That Sell Tickets | GigLizard",
    metaDescription: "Master concert poster design: 5-foot readability rules, 11x17 tabloid formatting, conversion QR codes, and legal street postering regulations.",
    keywords: ["how to design concert posters", "band gig flyer design rules", "street postering laws for bands", "gig flyer typography", "concert promotion poster tips"],
    category: "Promotion & Merch",
    author: {
      name: "Little Rusty",
      role: "Touring Musician & Live Sound Engineer (Dr Hadit)",
      bio: "15+ years touring the Lower 48 in 15-passenger vans and box trucks; founder of GigLizard."
    },
    publishDate: "2026-11-01",
    updatedDate: "2026-11-03",
    readTimeMinutes: 7,
    excerpt: "A concert poster is not fine art meant for quiet museum study—it is an advertising billboard competing with traffic, neon signs, and pedestrian distractions. Learn the typography hierarchy and street postering tactics that put fans in the room.",
    keyTakeaways: [
      "The 5-Foot Readability Test: A pedestrian walking past a telephone pole or record store window must digest the Headliner, Date, and Venue in 3 seconds.",
      "Include the 6 Mandatory Data Points: Headliner, Support Acts, Day of Week, Full Date, Venue Name & City, Door & Show Time, and Age Restriction (21+ / All Ages).",
      "Format print posters in standard 11x17 inch Tabloid at 300 DPI with a 0.125-inch bleed margin for commercial offset print shops.",
      "Embed a high-contrast QR code linked directly to advance ticket sales with Google Analytics UTM tracking parameters."
    ],
    relatedTool: {
      name: "Concert Poster Designer",
      url: "/poster",
      label: "Design Vintage Halftone & Neon Gig Flyers with our Poster Studio",
      tab: "poster"
    },
    sections: [
      {
        id: "typography-hierarchy",
        heading: "1. The 3-Second Typographic Hierarchy",
        content: [
          "Graphic designers often make the mistake of using ornate, illegible gothic or psychedelic scripts that obscure the show's basic facts. If someone has to stop, squint, and decipher your font, your flyer has failed.",
          "Hierarchical Rule of Live Event Postering:",
          "• Tier 1 (Largest Element - 40% of visual weight): Headlining Band Name. High-contrast, bold, readable from across the street.",
          "• Tier 2 (Secondary Element - 25% of weight): Supporting Acts. Clean, complementary typography.",
          "• Tier 3 (Action Data - 20% of weight): Day of Week, Date, Venue Name, and City. (e.g. 'FRIDAY, NOVEMBER 14 • THE SHOWBOX • SEATTLE').",
          "• Tier 4 (Fine Print - 15% of weight): Door time, Show time, Ticket Price ($15 Adv / $18 Door), Age Policy (21+), and Ticket QR Code."
        ],
        proTip: "Always include the DAY OF THE WEEK alongside the numerical date. People plan their social lives around 'Friday' or 'Saturday', not 'November 14'."
      },
      {
        id: "print-vs-social",
        heading: "2. The Print (11x17) vs Social (9:16 & 1:1) Dimension Split",
        content: [
          "Designing one single graphic and cropping it arbitrarily across platforms results in awkward, cut-off social posts.",
          "Every show campaign requires three master aspect ratios:",
          "• 1. 11x17 Inches (Tabloid Print): The standard for coffee shop bulletin boards, record store windows, and telephone poles. Print at 300 DPI CMYK.",
          "• 2. 9:16 Vertical (1080x1920 px): Optimized for Instagram Stories, TikTok, and mobile viewing.",
          "• 3. 1:1 Square (1080x1080 px): Optimized for Instagram feed posts, Facebook event headers, and Bandcamp community updates."
        ]
      },
      {
        id: "qr-code-optimization",
        heading: "3. Designing QR Codes That Actually Convert",
        content: [
          "Placing a raw, tiny QR code in the bottom corner of a poster rarely generates scans. To drive conversions, make the QR code actionable:",
          "Surround the code with a clear call-to-action border: 'SCAN FOR $12 ADVANCE TICKETS (SAVE $5 AT THE DOOR)'. Financial incentives dramatically increase scan rates.",
          "Always test your QR code from 4 feet away under dim indoor lighting before printing 200 copies. Ensure the QR code has a solid white quiet zone around its perimeter so phone cameras can lock focus."
        ]
      },
      {
        id: "street-postering-laws",
        heading: "4. The Rules of Legal Street Postering",
        content: [
          "Most metropolitan cities enforce municipal sign ordinances regarding utility poles and public property. Getting hit with a city code compliance fine can wipe out your entire show profit.",
          "• High-Yield Legal Spots: Independent record stores, vintage clothing boutiques, guitar shops, college campus community bulletin boards, and independent coffee houses.",
          "• Always Ask Permission: Spend 30 seconds asking the shop clerk: 'Hey, we're playing at [Local Venue] next week, would you mind if we hung a flyer on your community board?' Establishing rapport ensures your flyer stays up for weeks rather than being recycled the next morning.",
          "• Never Poster Over Other Acts: Postering etiquette is sacred in DIY scenes. Never tape your poster over another band whose concert date has not passed yet. Find open space or pin alongside."
        ]
      },
      {
        id: "print-production-specs-and-costs",
        heading: "5. Print Production Technical Specs, Paper Stock & Real Cost Math",
        content: [
          "Sending a low-resolution RGB Instagram JPEG to a print shop produces muddy neon colors, jagged lettering, and white unprinted border slivers. Before uploading to a local printer or online run, lock these exact production parameters:",
          "• Color Mode: Convert artwork to CMYK before export so bright electric blues and hot pinks do not unexpectedly shift dull purple on press.\n• Resolution & Bleed: Set document size to 11.25 × 17.25 inches at 300 DPI (3375 × 5175 px) to include a mandatory 0.125-inch full bleed around all four edges, and keep all text inside a 0.25-inch inner safe margin so guillotine trimmers never clip your venue name.\n• Paper Weight: Print street and window flyers on 100 lb gloss text ($0.45 to $0.65 per sheet in quantities of 50–100) for easy taping, and print 25 collector merch-table copies on rigid 110 lb matte cardstock ($0.90 to $1.25 per sheet) that you can sign and sell for $10 at the show.",
          "Run the mobile thumbnail limit test before finalizing typography: shrink your poster down to 1.5 inches wide on your laptop screen (the exact size of an Instagram feed card on a phone). If you cannot read the band name, city, and date effortlessly at 1.5 inches, increase font weight and contrast immediately."
        ],
        bulletList: [
          "Contrast Ratio Minimum: Aim for at least 7:1 luminance contrast between date/venue text and background artwork—avoid placing thin red text over dark black backgrounds.",
          "File Delivery Bundle: Export one print-ready CMYK PDF/X-1a for venues and three sRGB PNGs (1080×1920 Story, 1080×1350 Portrait Feed, 1080×1080 Square) in a shared Google Drive folder for every co-bill band.",
          "Merch Poster Upsell: Selling just six signed 110 lb cardstock tour posters at $10 each ($60) pays for the entire 100-copy promotional print run."
        ]
      },
      {
        id: "four-week-poster-rollout",
        heading: "6. The 4-Week Physical & Digital Poster Rollout Calendar",
        content: [
          "Printing great posters two days before doors wastes 90% of their ticket-selling power. Follow a disciplined four-week cadence for every tour stop:",
          "• Week 4 (28 Days Out): Mail 5 to 10 physical 11×17 posters to the venue and share the digital folder (1:1, 4:5, and 9:16 assets) with every supporting band so everyone launches on the same day.\n• Week 3 (21 Days Out): Coordinate with your local co-bill partner to distribute 25 to 40 posters across record stores, coffee shops, rehearsal studios, and college campuses within a 3-mile radius of the venue.\n• Week 2 (10 Days Out): Post a short 15-second live video clip overlaid with the poster date and ticket link—video plus flyer visuals outperforms static flyer reposts by 3x on Instagram.\n• Week 1 (72 Hours Out): Drop a clean 'THIS FRIDAY — TICKETS MOVING' story with direct advance-ticket link stickers and confirm the venue has your poster in their front window."
        ]
      }
    ],
    faq: [
      {
        q: "How many physical posters should a touring band send ahead to the venue?",
        a: "Mail 5 to 10 11x17 tabloid posters directly to the venue talent buyer or production office 3 to 4 weeks prior to the show date, marked with 'ATTN: GIG POSTERS FOR [DATE]'."
      },
      {
        q: "Is wheatpasting legal in US cities?",
        a: "In most commercial districts, permanent wheatpasting on private buildings or city infrastructure is classified as graffiti vandalism. Stick to designated public message boards or approved postering kiosks."
      },
      {
        q: "Should we use black-and-white photocopies or full-color prints for punk and indie shows?",
        a: "High-contrast black ink printed on brightly colored 11×17 neon paper (canary yellow, hot pink, or acid green) costs just $0.18 to $0.25 per sheet at local copy shops and often stands out louder on crowded café bulletin boards than dark full-color designs."
      },
      {
        q: "Can we list a venue logo on our gig poster without asking?",
        a: "Most venues encourage using their official monochrome vector logo on show posters—just pull it from the venue's press kit or advance email and verify spelling, capitalization, and '21+ / All Ages' accuracy before printing."
      }
    ]
  },
  {
    id: "art-10",
    slug: "day-of-show-timeline-load-in-to-settlement",
    title: "The Day-of-Show Master Timeline: From 3:00 PM Load-In to Midnight Settlement",
    seoTitle: "The Day-of-Show Timeline for Touring Bands | GigLizard",
    metaDescription: "Master day-of-show execution: load-in etiquette, line checks vs full soundchecks, dinner buyouts, stage changeovers, and midnight settlement procedures.",
    keywords: ["day of show timeline bands", "gig load in schedule", "soundcheck etiquette", "stage changeover timeline", "concert settlement process"],
    category: "Live Sound & Tech",
    author: {
      name: "Little Rusty",
      role: "Touring Musician & Live Sound Engineer (Dr Hadit)",
      bio: "15+ years touring the Lower 48 in 15-passenger vans and box trucks; founder of GigLizard."
    },
    publishDate: "2026-11-02",
    updatedDate: "2026-11-03",
    readTimeMinutes: 8,
    excerpt: "Show night runs like clockwork when your band follows an exact timeline. Walk through the standard 9-hour live production sequence—from van arrival and line check to midnight settlement and hotel departure.",
    keyTakeaways: [
      "Arrive at the venue 15 minutes before your scheduled load-in time. Being 30 minutes late disrupts the entire 4-band soundcheck schedule.",
      "Clear your gear off the stage immediately following your set before speaking to fans or packing your personal guitar cases.",
      "Stage changeovers are capped at 15 minutes in stage environments. Practice quick-strike setup and teardown at band rehearsal.",
      "Respect curfew times strictly. A band that plays through a hard 11:00 PM or midnight curfew costs the venue thousands in municipal noise fines."
    ],
    relatedTool: {
      name: "650+ Venue Directory",
      url: "/venues",
      label: "View Stage Specs & Production Contacts Across 650+ Venues",
      tab: "venues"
    },
    sections: [
      {
        id: "the-master-timeline",
        heading: "1. The Standard 9-Hour Stage Show Timeline",
        content: [
          "While every venue has quirks, 90% of independent music venues operate on this exact day-of-show production schedule:",
          "• 3:30 PM: Van arrival & stage door check-in with the house sound engineer.",
          "• 4:00 PM: Load-in & backline staging in the green room or gear storage corridor.",
          "• 5:00 PM: Headliner Soundcheck (45 minutes).",
          "• 5:45 PM: Direct Support Soundcheck (30 minutes).",
          "• 6:15 PM: Local Opener Line Check (15 minutes).",
          "• 6:30 PM: Stage cleared, room swept, hospitality dinner break.",
          "• 7:00 PM: Doors open to the public; background music playlist active.",
          "• 8:00 PM: Opener Set (30–35 min) + 15 min changeover.",
          "• 8:50 PM: Support Set (40–45 min) + 15 min changeover.",
          "• 9:50 PM: Headliner Set (60–75 min) including encore.",
          "• 11:15 PM: Set concludes, immediate stage clearing, merch table rush.",
          "• 11:45 PM: Midnight cash settlement with venue bookkeeper; van loaded & locked."
        ]
      },
      {
        id: "load-in-etiquette",
        heading: "2. Load-In Etiquette: Staging vs Setting Up",
        content: [
          "When you arrive at load-in, DO NOT immediately place your drums or amplifiers on the active stage. The stage belongs to the band currently scheduled for soundcheck.",
          "Place all your cases, pedalboards, and amplifiers in the designated 'dead case' storage area or against the rear green room wall. Consolidate your footprint so walking paths remain clear for staff and sound techs.",
          "Introduce yourself to the house sound engineer immediately with a polite handshake: 'Hey, I'm [Name] with [Band Name]. Here is our fresh printed stage plot and patch list. Let us know when you're ready for our backline.' A respectful introduction sets a positive tone for the entire night."
        ],
        proTip: "Never leave vehicle loading doors unattended on city streets. Always designate one band member to stand watch outside while others carry amplifiers into the venue."
      },
      {
        id: "changeover-discipline",
        heading: "3. The 15-Minute 'Rapid Strike' Stage Changeover",
        content: [
          "The true test of a professional touring band is how quickly they clear the stage when their final chord rings out.",
          "As soon as your set ends: Unplug all instruments, collapse your mic boom stands, and physically carry all guitar heads, pedalboards, and drum hardware off the stage to the storage area FIRST. Only once the stage is 100% clear should you disassemble your pedalboard cables or pack snare drums into cases.",
          "Lingering on stage chatting with friends while the next band stands waiting in the wings with guitars in hand is the ultimate amateur move. Clear first, socialize second."
        ]
      },
      {
        id: "curfews-and-encores",
        heading: "4. Why is honoring venue sound curfews critical for independent bands?",
        content: [
          "Municipalities impose strict noise and sound ordinance curfews—frequently 11:00 PM on weeknights and 12:00 AM on weekends. If a show runs past curfew, the city fines the venue $500 to $2,500.",
          "If your set is scheduled to end at 11:00 PM, your last note must finish by 10:59 PM. Never ask the engineer: 'Hey, can we do two more songs?' They will say no, or cut the front-of-house PA power directly at the console.",
          "Encores are earned, not obligatory. Only perform an encore if the crowd refuses to leave and the house engineer or stage manager gives you an enthusiastic 'thumbs up' indicating time remains on the clock."
        ]
      },
      {
        id: "show-day-crisis-edge-cases",
        heading: "5. Day-of-Show Edge Cases: Late Vans, Throw-and-Go Line Checks & Guest List Caps",
        content: [
          "The textbook 9-hour schedule holds on roughly 70% of stage nights; the other 30% test your composure. Know exactly how to handle the three most common day-of-show disruptions:",
          "• Traffic Delay / Late Arrival: The instant GPS predicts arriving more than 15 minutes past load-in, text the production manager with your exact ETA. Never go silent and roll in 45 minutes late expecting your full soundcheck slot—be ready to forfeit soundcheck and run a clean 10-minute line check before your set.\n• Throw-and-Go Line Check Protocol: When doors open before you can soundcheck, tune silently backstage, pre-plug pedalboard power supplies, and roll onto stage cleanly. Check kick, snare, bass, guitar, and lead vocal in 60 seconds each, then launch straight into song one so the engineer dials in the full blend during the opening verse.\n• Guest List Discipline: Most independent venues cap touring band guest lists at 4 to 8 names (plus 1 photographer) and cut off guest list additions 2 hours before doors. Email your final alphabetical 'First + Last Name' list by 3:00 PM—never text the door person 12 names at 8:15 PM while a ticket line stretches down the block."
        ],
        bulletList: [
          "Dinner Buyout Timing: Collect meal buyouts ($15–$20/head) during load-in or confirm kitchen order cutoff times before 6:30 PM—many stage kitchens close at 9:00 PM.",
          "Soundcheck Volume Rule: Never test distortion pedals or crash cymbals while the engineer is crouched downstage adjusting a microphone inches from your speaker cone.",
          "Setlist Clock Anchor: Tape a 1-inch high clock target next to your second-to-last song (e.g., 'MUST START BY 10:48 PM') so you never accidentally miss curfew."
        ]
      },
      {
        id: "load-out-and-settlement-reconciliation",
        heading: "6. Post-Show Load-Out & Settlement Reconciliation Without Losing Gear",
        content: [
          "The final 45 minutes between your last chord and driving out of the alley is when 80% of missing pedals, forgotten power supplies, and settlement math errors happen. Run a strict four-role closing checklist:",
          "1. Stage Sweep (Lead Guitarist / Drummer): Walk the empty stage with a phone flashlight checking under drum risers, behind monitor wedges, and inside electrical quad-boxes for tuners, capos, IEC power cables, and drum keys.\n2. Van Pull-Up & Watch Guard (Bassist): Pull the van into the loading zone ONLY after all gear is stacked by the exit door, and keep one person physically standing beside the open cargo doors until the final latch locks.\n3. Merch Reconciliation (Merch Lead / Singer): Count cash float separately from net cash sales, verify Square offline queue count, and log nightly per-head revenue before packing the cash pouch.\n4. Settlement Sign-Off (Tour Manager): Photograph the signed venue settlement sheet on your phone so you have exact attendance, gross receipts, and tax records for year-end band bookkeeping."
        ]
      }
    ],
    faq: [
      {
        q: "What should a band do if the schedule falls 30 minutes behind?",
        a: "Be the hero of the night: voluntarily offer the sound tech to trim 5 to 7 minutes off your set. The sound engineer and talent buyer will deeply appreciate your professionalism, and you guarantee yourself an instant re-booking next tour."
      },
      {
        q: "Can we drink our own alcohol in the backstage green room?",
        a: "In almost all US states, bringing outside alcohol into a licensed commercial bar or music venue is a severe liquor license violation. Drink only the hospitality beverages provided by the venue."
      },
      {
        q: "Should touring bands tip the house sound engineer at the end of the night?",
        a: "Tipping is not mandatory at salaried venues, but handing a hardworking stage sound engineer $20 to $40 cash (or buying them a post-show drink/shirt) after a great night builds lifelong goodwill and guarantees VIP treatment every time you return to that city."
      },
      {
        q: "How early should our merch table be set up before doors open?",
        a: "Have your merch table fully lit, priced, and stocked at least 15 minutes before public doors open. Early arrivals waiting 45 minutes before the first band often browse and buy shirts before the room gets packed."
      }
    ]
  }
];

export const TOUR_ARTICLES: TourArticle[] = [
  ...BASE_TOUR_ARTICLES,
  ...EXTRA_TOUR_ARTICLES
];

export function getArticleBySlug(slug: string): TourArticle | undefined {
  const cleanSlug = slug.toLowerCase().trim().replace(/^\/articles\//, "").replace(/^\//, "");
  return TOUR_ARTICLES.find(a => a.slug === cleanSlug);
}

export function getToolHrefFromTab(tab: string): string {
  switch (tab) {
    case "tour":
      return "/tour";
    case "plot":
      return "/tools/stage-plot";
    case "rider":
      return "/rider";
    case "poster":
      return "/tools/poster-designer";
    case "venues":
      return "/venues";
    case "bands":
      return "/bands";
    case "college-radio":
      return "/college-radio";
    case "guide":
      return "/touring-guide";
    case "articles":
      return "/articles";
    case "blog":
      return "/blog";
    default:
      return "/venues";
  }
}

/**
 * Selects related playbooks by shared category cluster, shared keywords,
 * and deterministic cyclic ordering so every article receives multiple
 * contextual inbound links (zero orphan or 1-link tail articles).
 */
export function getRelatedArticles(slugOrId: string, limit: number = 4): TourArticle[] {
  const currentIdx = TOUR_ARTICLES.findIndex(a => a.slug === slugOrId || a.id === slugOrId);
  if (currentIdx === -1) return TOUR_ARTICLES.slice(0, limit);

  const current = TOUR_ARTICLES[currentIdx];
  const total = TOUR_ARTICLES.length;
  const currentKeywords = new Set(
    current.keywords.flatMap(k => k.toLowerCase().split(/\s+/)).filter(w => w.length >= 4)
  );

  // Rank peers by (1) same category cluster, (2) keyword + relatedTool overlap,
  // and (3) forward cyclic distance from currentIdx so links distribute evenly
  // across every article instead of always pointing to indices 0..2.
  const ranked = TOUR_ARTICLES.map((art, idx) => {
    if (idx === currentIdx) return null;
    const sameCategory = art.category === current.category ? 1 : 0;
    const sameTool = art.relatedTool.tab === current.relatedTool.tab ? 1 : 0;
    let kwOverlap = 0;
    for (const kw of art.keywords) {
      for (const word of kw.toLowerCase().split(/\s+/)) {
        if (word.length >= 4 && currentKeywords.has(word)) {
          kwOverlap++;
          break;
        }
      }
    }
    const cyclicDistance = (idx - currentIdx + total) % total;
    return { art, sameCategory, sameTool, kwOverlap, cyclicDistance };
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  // Guarantee bidirectional cyclic connectivity across the 20-article ring
  // while filling the primary slots from the same category cluster & keywords.
  const nextCyclic = TOUR_ARTICLES[(currentIdx + 1) % total];
  const prevCyclic = TOUR_ARTICLES[(currentIdx - 1 + total) % total];
  const sameCluster = ranked
    .filter(r => r.sameCategory === 1)
    .sort((a, b) => {
      if (b.kwOverlap !== a.kwOverlap) return b.kwOverlap - a.kwOverlap;
      return a.cyclicDistance - b.cyclicDistance;
    })
    .map(r => r.art);

  const crossCluster = ranked
    .filter(r => r.sameCategory === 0)
    .sort((a, b) => {
      if (b.sameTool !== a.sameTool) return b.sameTool - a.sameTool;
      if (b.kwOverlap !== a.kwOverlap) return b.kwOverlap - a.kwOverlap;
      return a.cyclicDistance - b.cyclicDistance;
    })
    .map(r => r.art);

  const picked: TourArticle[] = [];
  const seen = new Set<string>([current.slug]);
  const add = (art?: TourArticle) => {
    if (!art || seen.has(art.slug) || picked.length >= limit) return;
    seen.add(art.slug);
    picked.push(art);
  };

  // Fill up to limit - 2 from same category cluster first
  for (const art of sameCluster) {
    if (picked.length >= Math.max(1, limit - 2)) break;
    add(art);
  }
  // Ensure every article receives >=2 inbound peer links regardless of cluster size
  add(nextCyclic);
  add(prevCyclic);
  // Fill any remaining slots from same cluster, then best cross-cluster matches
  for (const art of sameCluster) add(art);
  for (const art of crossCluster) add(art);

  return picked;
}
