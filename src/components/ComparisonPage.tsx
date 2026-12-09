import React, { useState } from "react";
import { useDirectoryCounts } from "../utils/directoryCounts";
import {
  Check, X, ShieldCheck, ArrowRight, Scale, DollarSign,
  FileSpreadsheet, AlertTriangle, Layers, BarChart3, Sliders
} from "lucide-react";
import { Breadcrumbs, RelatedLinks } from "./RelatedLinks";
import { VS_COMPETITORS } from "../data/vsCompetitors";

interface ComparisonPageProps {
  onSelectTab: (tab: any) => void;
  onSelectVsSlug?: (slug: string | null) => void;
  onOpenCheckout: () => void;
  onOpenRegister: () => void;
}

export default function ComparisonPage({
  onSelectTab,
  onSelectVsSlug,
}: ComparisonPageProps) {
  const { venueCountStr, bandCountStr } = useDirectoryCounts();
  const [showStatusQuoSpreadsheet, setShowStatusQuoSpreadsheet] = useState(true);
  const [annualToursPlanned, setAnnualToursPlanned] = useState<number>(2);

  const gigLizardAnnualCost = annualToursPlanned * 9.99;
  const sonicbidsAnnualCost = 240;
  const gigwellAnnualCost = 396;

  const navigateToVs = (e: React.MouseEvent, slug: string) => {
    if (onSelectVsSlug) {
      e.preventDefault();
      onSelectVsSlug(slug);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-16 animate-fade-in" id="comparison-page-root">
      <div>
        <Breadcrumbs items={[{ label: "Compare Alternatives", path: "/compare" }]} />

        {/* Rival /vs Navigation Cluster */}
        <nav
          aria-label="Head-to-head competitor comparisons"
          className="flex flex-wrap items-center gap-2 pb-6 border-b border-white/10"
        >
          <span className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#4ADE80] text-[#0B0E11]">
            All Competitors Overview
          </span>
          {VS_COMPETITORS.map((rival) => (
            <a
              key={rival.slug}
              href={rival.canonicalPath}
              onClick={(e) => navigateToVs(e, rival.slug)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 bg-[#11161C] border border-white/10 text-slate-300 hover:border-[#4ADE80]/50 hover:text-white"
            >
              <span>{rival.shortLabel}</span>
              <span className="text-[11px] font-mono text-slate-400">
                {rival.rivalPriceHeadline}
              </span>
            </a>
          ))}
        </nav>

        {/* Hero Header */}
        <header className="text-center max-w-3xl mx-auto space-y-5 pt-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            2026 Live Music Booking Benchmark
          </p>
          <h1 className="font-display uppercase font-bold text-4xl sm:text-5xl md:text-6xl text-white tracking-tight leading-[1.05]">
            How GigLizard Compares to Every Alternative
          </h1>
          <p className="text-[17px] leading-[1.6] text-slate-300 max-w-[650px] mx-auto">
            Prism.fm serves enterprise venues; Gigwell and Muzeek serve agencies; Sonicbids charges $240+/yr to search gigs; spreadsheets remain the default.{" "}
            <strong className="text-white">
              GigLizard gives DIY bands {venueCountStr} stages and full stage-production tools for $0, plus $9.99/mo band &amp; radio contacts.
            </strong>
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-2 text-sm text-slate-400">
            <a href="#comparison-matrix" className="text-[#4ADE80] hover:underline font-semibold inline-flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4" />
              <span>5-Platform Matrix</span>
            </a>
            <span className="text-slate-700" aria-hidden="true">·</span>
            <a href="#spotlight-pair" className="text-slate-300 hover:text-white transition-colors inline-flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-slate-400" />
              <span>Sonicbids vs Prism.fm</span>
            </a>
            <span className="text-slate-700" aria-hidden="true">·</span>
            <a href="#cost-calculator" className="text-slate-300 hover:text-white transition-colors inline-flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-slate-400" />
              <span>Savings Calculator</span>
            </a>
          </div>
        </header>
      </div>

      {/* Dedicated Head-to-Head Rival Pages Hub */}
      <section className="space-y-6" id="dedicated-vs-pages">
        <div className="text-center space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            Head-to-Head Deep Dives
          </p>
          <h2 className="font-display uppercase font-bold text-3xl sm:text-4xl text-white tracking-tight">
            Dedicated Rival Comparisons
          </h2>
          <p className="text-sm text-slate-400 max-w-[650px] mx-auto">
            Side-by-side pricing tables, free venue discovery vs paywalls, stage tools, and honest fit checks.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {VS_COMPETITORS.map((rival) => (
            <a
              key={rival.slug}
              href={rival.canonicalPath}
              onClick={(e) => navigateToVs(e, rival.slug)}
              className="bg-[#11161C] rounded-2xl border border-white/10 hover:border-[#4ADE80]/50 p-5 space-y-3 transition-colors flex flex-col justify-between group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono uppercase text-[#4ADE80] font-semibold">
                    {rival.shortLabel}
                  </span>
                  <span className="font-mono font-bold text-rose-400">
                    {rival.rivalPriceHeadline}
                  </span>
                </div>
                <h3 className="font-bold text-white text-base group-hover:text-[#4ADE80] transition-colors">
                  GigLizard vs {rival.rivalName}
                </h3>
                <p className="text-slate-400 leading-relaxed">
                  {rival.rivalPriceSubtext} vs $0 stage search, free stage plots &amp; $9.99/mo band pass.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 font-semibold text-[#4ADE80] pt-3 border-t border-white/[0.07]">
                <span>Read full comparison</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* 4 Core Positions */}
      <section className="pt-10 border-t border-white/[0.07] space-y-6">
        <div className="text-center space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            The GigLizard Advantage
          </p>
          <h2 className="font-display uppercase font-bold text-3xl sm:text-4xl text-white tracking-tight">
            Four Positions No Competitor Matches
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              metric: "$9.99/mo",
              title: "Only Sub-$10 Touring Toolkit",
              desc: "Undercuts Prism's enterprise demo barrier and Gigwell's $33/mo ($396/yr) annual-only contracts."
            },
            {
              metric: "$0",
              title: "Free-Forever Stage Discovery",
              desc: `Browse ${venueCountStr} verified stages with direct booking inboxes across the Lower 48 without spending a cent.`
            },
            {
              metric: "4 Tools",
              title: "Built-In Stage & Rider Suite",
              desc: "Interactive drag-and-drop stage plot canvas, 24-channel patch list, Tour Planner, and flyer studio—all $0."
            },
            {
              metric: "7-Day",
              title: "Cancel Anytime · Money-Back",
              desc: "Zero annual lock-in. Toggle renewal at checkout or cancel anytime in Account Settings, backed by a 7-day refund guarantee."
            }
          ].map((pillar) => (
            <div
              key={pillar.title}
              className="bg-[#11161C] rounded-2xl border border-white/10 border-t-2 border-t-[#4ADE80] p-6 space-y-3"
            >
              <div className="font-display text-2xl font-bold text-[#4ADE80] tabular-nums">
                {pillar.metric}
              </div>
              <h3 className="font-bold text-white text-sm">{pillar.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{pillar.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Complete 5-Column Comparison Matrix */}
      <section className="pt-10 border-t border-white/[0.07] space-y-6 scroll-mt-20" id="comparison-matrix">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
              Full Category Benchmark
            </p>
            <h2 className="font-display uppercase font-bold text-3xl text-white tracking-tight">
              Live Music Operations Comparison Matrix
            </h2>
            <p className="text-sm text-slate-400">
              Pricing, free tier, booking features, and stage production tools side by side.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowStatusQuoSpreadsheet(!showStatusQuoSpreadsheet)}
            className="text-xs font-semibold px-4 py-2.5 rounded-xl bg-[#11161C] border border-white/15 hover:border-[#4ADE80]/50 text-slate-200 transition-colors cursor-pointer inline-flex items-center gap-2 self-start sm:self-auto"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#4ADE80]" />
            <span>{showStatusQuoSpreadsheet ? "Hide Spreadsheets" : "Include Spreadsheets"}</span>
          </button>
        </div>

        <div className="bg-[#11161C] rounded-2xl border border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[900px]">
              <thead>
                <tr className="border-b border-white/10 bg-[#0B0E11] text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-4 px-5 w-44 font-semibold">Dimension</th>
                  <th className="py-4 px-5 bg-[#4ADE80]/15 text-[#4ADE80] font-bold w-56">
                    GigLizard
                  </th>
                  <th className="py-4 px-5 text-white font-bold w-48">
                    Prism.fm <span className="block text-[10px] text-slate-400 font-normal normal-case">Enterprise Venues</span>
                  </th>
                  <th className="py-4 px-5 text-white font-bold w-48">
                    Gigwell <span className="block text-[10px] text-slate-400 font-normal normal-case">Agency Workflow</span>
                  </th>
                  <th className="py-4 px-5 text-white font-bold w-48">
                    Muzeek <span className="block text-[10px] text-slate-400 font-normal normal-case">Paperwork &amp; Settlements</span>
                  </th>
                  <th className="py-4 px-5 text-white font-bold w-48">
                    Sonicbids <span className="block text-[10px] text-slate-400 font-normal normal-case">Closest DIY Rival</span>
                  </th>
                  {showStatusQuoSpreadsheet && (
                    <th className="py-4 px-5 text-slate-300 font-bold w-44">
                      Spreadsheets <span className="block text-[10px] text-slate-400 font-normal normal-case">Status Quo</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {[
                  {
                    dim: "Category Positioning",
                    gl: "DIY band booking + full stage touring toolkit",
                    prism: "Venue & promoter live operations platform",
                    gigwell: "End-to-end booking management for agents",
                    muzeek: "Booking confirmations, paperwork & settlements",
                    sonic: "Gig-finding marketplace & pay-to-submit EPK",
                    sheet: "Manual DIY tour tabs & email copy-pasting"
                  },
                  {
                    dim: "Pricing Model",
                    gl: "$0 Core + $9.99/mo Band & Radio Pass (Cancel Anytime)",
                    prism: "Sales-led demo / Enterprise contract",
                    gigwell: "Per-seat tiers, annual billing only",
                    muzeek: "Freemium + paid tier monthly/annual",
                    sonic: "Recurring monthly subscription ($19.99–$34.99/mo)",
                    sheet: "$0 in software, dozens of hours wasted"
                  },
                  {
                    dim: "Entry Price",
                    gl: "$0 venues / $9.99/mo (+$0.84 fee) contacts",
                    prism: "Demo only (no public price)",
                    gigwell: "From $33/mo ($396/yr billed annually)",
                    muzeek: "Lite tier free (paid price gated)",
                    sonic: "$19.99–$34.99/mo ($240+/yr)",
                    sheet: "$0"
                  },
                  {
                    dim: "Free Option",
                    gl: "Stage search, Tour Planner, plots, riders & posters 100% free",
                    prism: "None (Demo gated)",
                    gigwell: "None stated (Paid trial only)",
                    muzeek: "Lite freemium tier",
                    sonic: "Free basic EPK (gig search paywalled)",
                    sheet: "Free (Google Sheets)"
                  },
                  {
                    dim: "Top 3 Features",
                    gl: `1. ${venueCountStr} Stage Directory · 2. Tour Planner & Gas Calc · 3. Stage Plot / Rider / Poster Suite`,
                    prism: "1. Unified Venue Calendar · 2. Settlements · 3. Prism Insights",
                    gigwell: "1. Tour IQ Database · 2. Contracts & Payments · 3. Ticket Analytics",
                    muzeek: "1. Confirmations · 2. Settlements · 3. Ticketing Integrations",
                    sonic: "1. EPK Builder · 2. Festival Listings · 3. Paid Submissions",
                    sheet: "1. Rows & Columns · 2. Broken Formulas · 3. Unsent Drafts"
                  },
                  {
                    dim: "Stage Plot & Rider Canvas",
                    gl: "Built-in drag-and-drop canvas + 24-ch patch list ($0)",
                    prism: "Not included (Upload only)",
                    gigwell: "Not included",
                    muzeek: "Not included (PDF attachment only)",
                    sonic: "Not included",
                    sheet: "None"
                  },
                  {
                    dim: "Target Buyer",
                    gl: `Independent & regional touring bands (${venueCountStr} stages, ${bandCountStr} bands)`,
                    prism: "Major venues & arenas (enterprise sales)",
                    gigwell: "Mid-tier booking agencies",
                    muzeek: "Nightclubs & festival operators",
                    sonic: "Indie artists (legacy marketplace)",
                    sheet: "Manual DIY spreadsheets"
                  }
                ].map((row) => (
                  <tr key={row.dim} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-5 font-semibold text-white">{row.dim}</td>
                    <td className="py-3.5 px-5 bg-[#4ADE80]/[0.04] font-semibold text-[#86EFAC]">
                      {row.gl}
                    </td>
                    <td className="py-3.5 px-5 text-slate-400">{row.prism}</td>
                    <td className="py-3.5 px-5 text-slate-400">{row.gigwell}</td>
                    <td className="py-3.5 px-5 text-slate-400">{row.muzeek}</td>
                    <td className="py-3.5 px-5 text-slate-300">{row.sonic}</td>
                    {showStatusQuoSpreadsheet && (
                      <td className="py-3.5 px-5 text-slate-400 italic">{row.sheet}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Spotlight Pair Deep Dive */}
      <section className="pt-10 border-t border-white/[0.07] space-y-6 scroll-mt-20" id="spotlight-pair">
        <div className="text-center space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            In-Depth Analysis
          </p>
          <h2 className="font-display uppercase font-bold text-3xl text-white tracking-tight">
            Spotlight: Closest DIY Rival vs Category Leader
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Sonicbids */}
          <div className="bg-[#11161C] rounded-2xl border border-white/10 p-6 sm:p-7 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                <div>
                  <span className="text-[11px] uppercase font-mono text-[#4ADE80]">Closest DIY Rival</span>
                  <h3 className="font-display uppercase text-2xl font-bold text-white">Sonicbids</h3>
                </div>
                <span className="text-xs font-mono font-bold text-rose-400">$240–$420/yr</span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                Sells gig-finding and submission opportunities to DIY bands, but locks venue search behind a recurring subscription and extra per-gig submission fees.
              </p>
              <div className="space-y-3 text-xs">
                <div className="p-4 bg-[#0B0E11] border border-white/[0.08] rounded-xl space-y-1.5">
                  <span className="font-bold text-[#4ADE80] uppercase tracking-wider text-[11px] block">What Sonicbids Does Well</span>
                  <ul className="text-slate-300 space-y-1">
                    <li>• Legacy brand recognition for certain festival applications.</li>
                    <li>• Hosted EPK profile links for showcase portals.</li>
                  </ul>
                </div>
                <div className="p-4 bg-[#0B0E11] border border-white/[0.08] rounded-xl space-y-1.5">
                  <span className="font-bold text-rose-400 uppercase tracking-wider text-[11px] block">Why Bands Switch to GigLizard</span>
                  <ul className="text-slate-400 space-y-1">
                    <li>• Paywalls venue search itself, even when promoters never reply.</li>
                    <li>• Zero stage plot, tech rider, poster studio, or Tour Planner tools.</li>
                    <li>• $240+/yr recurring charges vs $0 stages and $9.99/mo optional contacts.</li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="pt-4 border-t border-white/[0.08]">
              <a
                href="/vs/giglizard-vs-sonicbids"
                onClick={(e) => navigateToVs(e, "giglizard-vs-sonicbids")}
                className="text-xs font-semibold text-[#4ADE80] hover:underline inline-flex items-center gap-1"
              >
                Read full GigLizard vs Sonicbids breakdown →
              </a>
            </div>
          </div>

          {/* Prism.fm */}
          <div className="bg-[#11161C] rounded-2xl border border-white/10 p-6 sm:p-7 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                <div>
                  <span className="text-[11px] uppercase font-mono text-slate-400">Enterprise Benchmark</span>
                  <h3 className="font-display uppercase text-2xl font-bold text-white">Prism.fm</h3>
                </div>
                <span className="text-xs font-mono font-semibold text-slate-300">Demo Only</span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                Built for multi-room venues, arena promoters, and box-office settlements behind sales-gated enterprise contracts.
              </p>
              <div className="space-y-3 text-xs">
                <div className="p-4 bg-[#0B0E11] border border-white/[0.08] rounded-xl space-y-1.5">
                  <span className="font-bold text-[#4ADE80] uppercase tracking-wider text-[11px] block">What Prism.fm Does Well</span>
                  <ul className="text-slate-300 space-y-1">
                    <li>• Large multi-seat venue calendar and box-office settlement suite.</li>
                    <li>• Shared ticketing data across major theater operators.</li>
                  </ul>
                </div>
                <div className="p-4 bg-[#0B0E11] border border-white/[0.08] rounded-xl space-y-1.5">
                  <span className="font-bold text-rose-400 uppercase tracking-wider text-[11px] block">Why DIY Bands Choose GigLizard</span>
                  <ul className="text-slate-400 space-y-1">
                    <li>• Sales-led enterprise pricing ($1,000s/yr) with no self-serve band tier.</li>
                    <li>• Built for box-office staff rather than working bands booking road dates.</li>
                    <li>• No stage plot generator, van gas calculator, or co-bill band directory.</li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="pt-4 border-t border-white/[0.08]">
              <a
                href="/vs/giglizard-vs-prism-fm"
                onClick={(e) => navigateToVs(e, "giglizard-vs-prism-fm")}
                className="text-xs font-semibold text-[#4ADE80] hover:underline inline-flex items-center gap-1"
              >
                Read full GigLizard vs Prism.fm breakdown →
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Spreadsheets Status Quo */}
      <section className="bg-[#11161C] rounded-2xl p-7 sm:p-10 border border-white/10 space-y-6">
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80] inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>The Default Competitor: Spreadsheets &amp; Cold Email</span>
          </p>
          <h2 className="font-display uppercase font-bold text-3xl text-white tracking-tight">
            Too Big for Spreadsheets. Too Independent for Enterprise Software.
          </h2>
          <p className="text-sm text-slate-400 leading-[1.6] max-w-[650px]">
            Most bands live in messy spreadsheets, 20 open map tabs, and cold-email black holes. Here is how GigLizard fixes all three for $0.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          {[
            {
              title: "Routing by Gut Feeling",
              pain: "Manually typing cities into maps leads to brutal overnight drives, backtracking, and open middle dates.",
              fix: "Tour Planner calculates realistic corridors, drive times, and van gas budgets automatically."
            },
            {
              title: "Cold-Email Black Holes",
              pain: "Scraping generic info@ addresses off social profiles yields zero replies and bounced pitches.",
              fix: "Connect directly with verified stage talent buyers and local co-bill bands."
            },
            {
              title: "Messy Tech Delivery",
              pain: "Sending promoters disorganized email paragraphs causes soundcheck chaos and missing DIs.",
              fix: "Export crisp 300 DPI PDF stage plots, mic inputs, and +48V phantom patch lists."
            }
          ].map((item) => (
            <div key={item.title} className="bg-[#0B0E11] p-5 rounded-xl border border-white/[0.08] space-y-3">
              <div className="text-rose-400 font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <X className="w-3.5 h-3.5" />
                <span>Spreadsheet Pain</span>
              </div>
              <h3 className="font-bold text-white text-sm">{item.title}</h3>
              <p className="text-slate-400 leading-relaxed">{item.pain}</p>
              <div className="pt-3 text-[#4ADE80] font-medium border-t border-white/[0.07]">
                → {item.fix}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Cost Savings Calculator */}
      <section className="bg-[#11161C] rounded-2xl border border-white/10 p-7 sm:p-10 space-y-6 scroll-mt-20" id="cost-calculator">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-white/[0.08]">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
              Annual Tool Budget Comparison
            </p>
            <h2 className="font-display uppercase font-bold text-3xl text-white tracking-tight">
              What Touring Software Costs Per Year
            </h2>
            <p className="text-sm text-slate-400">
              Select how many active booking months your band needs each year:
            </p>
          </div>

          <div className="flex items-center gap-2 bg-[#0B0E11] p-2 rounded-xl border border-white/10">
            <span className="text-xs font-semibold text-slate-400 px-2">Active Months:</span>
            {[1, 2, 3, 4].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setAnnualToursPlanned(num)}
                className={`w-9 h-9 rounded-lg font-bold text-xs transition-colors cursor-pointer ${
                  annualToursPlanned === num
                    ? "bg-[#4ADE80] text-[#0B0E11]"
                    : "bg-white/[0.05] text-slate-300 hover:bg-white/10"
                }`}
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-center">
          <div className="bg-[#0B0E11] rounded-xl border border-white/10 border-t-2 border-t-[#4ADE80] p-5 space-y-2">
            <span className="text-xs font-semibold text-[#4ADE80]">GigLizard ({annualToursPlanned} mo)</span>
            <p className="font-display text-4xl font-bold text-white tabular-nums">
              ${gigLizardAnnualCost.toFixed(2)}
            </p>
            <p className="text-xs text-slate-400">$9.99/mo only while booking. Cancel anytime.</p>
          </div>

          <div className="bg-[#0B0E11] rounded-xl border border-white/10 p-5 space-y-2">
            <span className="text-xs font-semibold text-slate-400">Sonicbids (12 mo)</span>
            <p className="font-display text-4xl font-bold text-rose-400 tabular-nums">${sonicbidsAnnualCost}</p>
            <p className="text-xs text-slate-400">
              Save <strong className="text-[#4ADE80]">${(sonicbidsAnnualCost - gigLizardAnnualCost).toFixed(0)}/yr</strong>
            </p>
          </div>

          <div className="bg-[#0B0E11] rounded-xl border border-white/10 p-5 space-y-2">
            <span className="text-xs font-semibold text-slate-400">Gigwell (Annual)</span>
            <p className="font-display text-4xl font-bold text-rose-400 tabular-nums">${gigwellAnnualCost}</p>
            <p className="text-xs text-slate-400">
              Save <strong className="text-[#4ADE80]">${(gigwellAnnualCost - gigLizardAnnualCost).toFixed(0)}/yr</strong>
            </p>
          </div>

          <div className="bg-[#0B0E11] rounded-xl border border-white/10 p-5 space-y-2">
            <span className="text-xs font-semibold text-slate-400">Prism.fm (Enterprise)</span>
            <p className="font-display text-4xl font-bold text-slate-300 tabular-nums">$1,000+</p>
            <p className="text-xs text-slate-400">Sales-gated demo for venue staff only.</p>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-[#11161C] rounded-2xl p-8 sm:p-12 border border-white/10 border-t-2 border-t-[#4ADE80] text-center space-y-5">
        <h2 className="font-display uppercase font-bold text-3xl sm:text-4xl text-white tracking-tight">
          Book Live Shows Without Paying Middleman Tolls
        </h2>
        <p className="text-sm sm:text-base text-slate-300 max-w-[650px] mx-auto leading-[1.6]">
          Search {venueCountStr} independent stages across the Lower 48 for $0. Build stage plots, tech riders, and gig posters for free. Unlock {bandCountStr} touring bands and 522+ college radio contacts for $9.99/mo.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => onSelectTab("venues")}
            className="px-7 py-3.5 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm rounded-full cursor-pointer transition-colors inline-flex items-center gap-2"
          >
            <span>Browse {venueCountStr} Venues Free</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("pricing")}
            className="px-6 py-3.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-semibold text-sm rounded-full cursor-pointer transition-colors"
          >
            View $9.99/mo Pass Details
          </button>
        </div>
      </section>

      <RelatedLinks currentPath="/compare" onSelectTab={onSelectTab} />
    </div>
  );
}
