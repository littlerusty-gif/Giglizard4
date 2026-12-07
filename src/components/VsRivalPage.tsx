import React, { useState } from "react";
import {
  Check,
  X,
  ArrowRight,
  ShieldCheck,
  Scale,
  Sliders,
  FileText,
  Compass,
  Image,
  CreditCard,
  CheckCircle2,
  HelpCircle,
  Building
} from "lucide-react";
import { VsCompetitorProfile, VS_COMPETITORS } from "../data/vsCompetitors";
import { useDirectoryCounts } from "../utils/directoryCounts";
import { Breadcrumbs, RelatedLinks } from "./RelatedLinks";
import SatisfactionGuaranteeModal from "./SatisfactionGuaranteeModal";

interface VsRivalPageProps {
  competitor: VsCompetitorProfile;
  currentAccount?: any | null;
  onSelectTab: (tab: any) => void;
  onSelectVsSlug: (slug: string | null) => void;
  onOpenCheckout: () => void;
  onOpenRegister: () => void;
}

export default function VsRivalPage({
  competitor,
  currentAccount,
  onSelectTab,
  onSelectVsSlug,
  onOpenCheckout,
  onOpenRegister
}: VsRivalPageProps) {
  const { venueCountStr, bandCountStr } = useDirectoryCounts();
  const [showGuaranteeModal, setShowGuaranteeModal] = useState(false);

  const otherRivals = VS_COMPETITORS.filter((c) => c.slug !== competitor.slug);

  const handlePassCta = () => {
    if (currentAccount) {
      onOpenCheckout();
    } else {
      onOpenRegister();
    }
  };

  return (
    <div
      className="max-w-5xl mx-auto space-y-14 animate-fade-in"
      id={`vs-page-${competitor.slug}`}
    >
      <div>
        <Breadcrumbs
          items={[
            { label: "Compare Alternatives", path: "/compare" },
            { label: `GigLizard vs ${competitor.rivalName}`, path: competitor.canonicalPath }
          ]}
        />

        {/* Top Comparison Cluster Bar */}
        <nav
          aria-label="Competitor comparisons"
          className="flex flex-wrap items-center gap-2 pb-6 border-b border-white/10"
        >
          <a
            href="/compare"
            onClick={(e) => {
              e.preventDefault();
              onSelectVsSlug(null);
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#11161C] border border-white/10 text-slate-300 hover:border-[#4ADE80]/40 hover:text-white transition-colors"
          >
            ← All Alternatives Hub
          </a>
          {VS_COMPETITORS.map((item) => {
            const isActive = item.slug === competitor.slug;
            return (
              <a
                key={item.slug}
                href={item.canonicalPath}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectVsSlug(item.slug);
                }}
                aria-current={isActive ? "page" : undefined}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  isActive
                    ? "bg-[#4ADE80] text-[#0B0E11]"
                    : "bg-[#11161C] border border-white/10 text-slate-300 hover:border-[#4ADE80]/40 hover:text-white"
                }`}
              >
                {item.shortLabel}
              </a>
            );
          })}
        </nav>
      </div>

      {/* Hero Section */}
      <header className="bg-[#11161C] rounded-2xl border border-white/10 p-6 sm:p-10 space-y-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold uppercase tracking-[0.16em]">
          <span className="text-[#4ADE80] inline-flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5" />
            <span>{competitor.categoryBadge}</span>
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-slate-300">{competitor.annualSavingsLabel}</span>
        </div>

        <div className="space-y-4">
          <h1 className="font-display uppercase font-bold text-3xl sm:text-5xl text-white tracking-tight leading-[1.06]">
            {competitor.h1}
          </h1>
          <p className="text-[16px] sm:text-[17px] text-slate-300 leading-[1.6] max-w-[680px]">
            {competitor.heroSubhead}
          </p>
        </div>

        {/* Upfront Price Snapshot Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-5 rounded-xl bg-[#0B0E11] border border-white/10 border-t-2 border-t-[#4ADE80] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-[#4ADE80]">GigLizard</span>
              <span className="font-mono text-slate-400">Cancel Anytime</span>
            </div>
            <p className="font-display text-3xl font-bold text-white tabular-nums">
              $0 Core{" "}
              <span className="text-base font-sans font-semibold text-[#4ADE80]">
                / $9.99/mo band pass
              </span>
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              {venueCountStr} free Lower 48 stages, {bandCountStr} active touring bands, stage plots, tech riders &amp; tour planner.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#0B0E11] border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-300">
                {competitor.rivalName}
              </span>
              <span className="font-mono text-slate-500">Rival Benchmark</span>
            </div>
            <p className="font-display text-3xl font-bold text-rose-400 tabular-nums">
              {competitor.rivalPriceHeadline}
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">{competitor.rivalPriceSubtext}</p>
          </div>
        </div>

        {/* Verdict Summary */}
        <div className="p-5 rounded-xl bg-[#0B0E11] border border-white/[0.08] text-sm text-slate-300 leading-[1.6]">
          <strong className="text-[#4ADE80] uppercase tracking-wider text-xs block mb-1.5">
            Bottom-Line Verdict
          </strong>
          {competitor.verdictSummary}
        </div>
      </header>

      {/* Published Head-to-Head Benchmark Table */}
      <section className="space-y-5" id="vs-benchmark-table">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            Published Benchmark Comparison
          </p>
          <h2 className="font-display uppercase font-bold text-3xl text-white tracking-tight">
            GigLizard vs {competitor.rivalName}: Feature &amp; Pricing Breakdown
          </h2>
          <p className="text-sm text-slate-400">
            Side-by-side comparison across pricing, venue discovery, co-bill contacts, and live stage tooling.
          </p>
        </div>

        <div className="bg-[#11161C] rounded-2xl border border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-white/10 bg-[#0B0E11] text-[11px] uppercase tracking-wider">
                  <th className="py-4 px-5 font-semibold text-slate-400 w-52">Dimension</th>
                  <th className="py-4 px-5 bg-[#4ADE80]/15 text-[#4ADE80] font-bold">
                    GigLizard ($0 Core / $9.99/mo)
                  </th>
                  <th className="py-4 px-5 font-bold text-slate-300">
                    {competitor.rivalName} ({competitor.rivalPriceHeadline})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {competitor.benchmarkRows.map((row) => (
                  <tr key={row.dimension} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-white">
                      {row.dimension}
                    </td>
                    <td className="py-3.5 px-5 bg-[#4ADE80]/[0.04] text-slate-200 font-medium">
                      <div className="flex items-start gap-2">
                        {row.winner === "giglizard" ? (
                          <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                        ) : (
                          <span className="w-4 h-4 text-slate-500 shrink-0 mt-0.5 text-center font-bold">·</span>
                        )}
                        <span>{row.giglizard}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-slate-400">
                      <div className="flex items-start gap-2">
                        {row.winner === "rival" ? (
                          <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                        ) : row.winner === "giglizard" ? (
                          <X className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        ) : (
                          <span className="w-4 h-4 text-slate-500 shrink-0 mt-0.5 text-center font-bold">·</span>
                        )}
                        <span>{row.rival}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Side-by-Side Strengths & Drawbacks */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
            <h2 className="font-display uppercase text-xl font-bold text-white">Why Touring Bands Pick GigLizard</h2>
            <span className="text-xs font-mono font-bold text-[#4ADE80]">$0 / $9.99/mo</span>
          </div>
          <ul className="space-y-4 text-sm text-slate-300">
            {competitor.giglizardAdvantages.map((adv) => (
              <li key={adv.title} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0 mt-1" />
                <div>
                  <strong className="block text-white font-semibold">{adv.title}</strong>
                  <span className="text-slate-400 leading-relaxed text-xs sm:text-sm">{adv.detail}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-[#11161C] border border-white/10 rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
            <h2 className="font-display uppercase text-xl font-bold text-white">Where {competitor.rivalName} Falls Short</h2>
            <span className="text-xs font-mono font-semibold text-rose-400">{competitor.rivalPriceHeadline}</span>
          </div>
          <ul className="space-y-4 text-sm text-slate-300">
            {competitor.rivalDrawbacks.map((item) => (
              <li key={item.title} className="flex items-start gap-2.5">
                <X className="w-4 h-4 text-rose-400 shrink-0 mt-1" />
                <div>
                  <strong className="block text-white font-semibold">{item.title}</strong>
                  <span className="text-slate-400 leading-relaxed text-xs sm:text-sm">{item.detail}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Free Stage-Plot, Tech Rider & Tour Tools No Rival Ships */}
      <section className="pt-8 border-t border-white/[0.07] space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            Included for $0 · Not Shipped by {competitor.rivalName}
          </p>
          <h2 className="font-display uppercase font-bold text-3xl text-white tracking-tight">
            Stage Plots, Tech Riders &amp; Tour Planner Built Right In
          </h2>
          <p className="text-sm text-slate-400 max-w-[650px]">
            Booking the room is half the job. GigLizard includes the day-of-show production toolkit every promoter asks for—100% free with zero watermarks.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {[
            {
              href: "/tools/stage-plot",
              tab: "plot",
              icon: Sliders,
              title: "Stage Plot Maker",
              desc: "Drag-and-drop drums, amp stacks, wedges & mics with instant 300 DPI PDF export."
            },
            {
              href: "/rider",
              tab: "rider",
              icon: FileText,
              title: "Tech Rider Builder",
              desc: "24-channel soundboard input patch lists with +48V phantom power and monitor mix notes."
            },
            {
              href: "/tour",
              tab: "tour",
              icon: Compass,
              title: "Tour Planner",
              desc: "Route corridors, realistic drive times, and van MPG fuel budgets."
            },
            {
              href: "/tools/poster-designer",
              tab: "poster",
              icon: Image,
              title: "Poster Studio",
              desc: "Vintage halftone and neon concert flyers sized for 11x17 print and social promos."
            }
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <a
                key={tool.tab}
                href={tool.href}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectTab(tool.tab);
                }}
                className="p-5 rounded-2xl bg-[#11161C] border border-white/10 hover:border-[#4ADE80]/50 transition-colors space-y-2.5 group"
              >
                <Icon className="w-5 h-5 text-[#4ADE80]" />
                <h3 className="font-bold text-sm text-white group-hover:text-[#4ADE80] transition-colors">
                  {tool.title} →
                </h3>
                <p className="text-slate-400 leading-relaxed">{tool.desc}</p>
              </a>
            );
          })}
        </div>
      </section>

      {/* Honest Scope Fit */}
      <section className="pt-8 border-t border-white/[0.07] space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            Honest Fit Check
          </p>
          <h2 className="font-display uppercase font-bold text-2xl sm:text-3xl text-white tracking-tight">
            Which One Should Your Band Choose?
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="bg-[#11161C] rounded-2xl border border-white/10 border-t-2 border-t-[#4ADE80] p-6 space-y-3">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Check className="w-4 h-4 text-[#4ADE80]" />
              <span>Choose GigLizard If:</span>
            </h3>
            <ul className="space-y-2 text-slate-300">
              {competitor.whenGigLizardWins.map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <span className="text-[#4ADE80] font-bold">•</span>
                  <span className="leading-relaxed">{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#11161C] rounded-2xl border border-white/10 p-6 space-y-3">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Building className="w-4 h-4 text-slate-400" />
              <span>Choose {competitor.rivalName} If:</span>
            </h3>
            <ul className="space-y-2 text-slate-400">
              {competitor.whenRivalMakesSense.map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <span className="text-slate-600 font-bold">•</span>
                  <span className="leading-relaxed">{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="space-y-5">
        <div className="flex items-center gap-2.5">
          <HelpCircle className="w-5 h-5 text-[#4ADE80]" />
          <h2 className="font-display uppercase font-bold text-2xl sm:text-3xl text-white tracking-tight">
            FAQ: GigLizard vs {competitor.rivalName}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          {competitor.faqs.map((faq) => (
            <div key={faq.q} className="p-5 bg-[#11161C] rounded-2xl border border-white/10 space-y-2">
              <h3 className="font-bold text-white">{faq.q}</h3>
              <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 7-Day Guarantee CTA Block */}
      <section className="bg-[#11161C] rounded-2xl p-8 sm:p-12 border border-white/10 border-t-2 border-t-[#4ADE80] text-center space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80] inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4" />
          <span>7-Day 100% Money-Back Artist Satisfaction Guarantee</span>
        </p>

        <h2 className="font-display uppercase font-bold text-3xl sm:text-4xl text-white tracking-tight max-w-2xl mx-auto">
          Switch from {competitor.rivalName} &amp; Fill Your Open Middle Dates
        </h2>

        <p className="text-sm sm:text-base text-slate-300 max-w-[650px] mx-auto leading-[1.6]">
          Start searching {venueCountStr} verified Lower 48 stages and exporting stage plots for $0 forever. When you need local support or show-swap partners, unlock {bandCountStr} active touring bands for $9.99/mo (+$0.84 fee) — cancel anytime, backed by our 7-day 100% money-back guarantee.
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
            onClick={handlePassCta}
            className="px-6 py-3.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-semibold text-sm rounded-full cursor-pointer transition-colors inline-flex items-center gap-2"
          >
            <CreditCard className="w-4 h-4 text-[#4ADE80]" />
            <span>Unlock Pass ($9.99/mo)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-xs text-slate-400">
          <button
            type="button"
            onClick={() => setShowGuaranteeModal(true)}
            className="text-[#4ADE80] hover:underline font-medium cursor-pointer"
          >
            Read 7-Day Money-Back Guarantee Terms →
          </button>
          <span className="text-slate-700" aria-hidden="true">·</span>
          <a
            href="/pricing"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab("pricing");
            }}
            className="text-slate-300 hover:text-white underline font-medium"
          >
            View Full Pricing Breakdown →
          </a>
        </div>
      </section>

      {/* Other Competitor Comparisons */}
      <section className="space-y-4">
        <h2 className="font-display uppercase text-xl font-bold text-white">
          Compare Other Touring Platforms
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          {otherRivals.map((other) => (
            <a
              key={other.slug}
              href={other.canonicalPath}
              onClick={(e) => {
                e.preventDefault();
                onSelectVsSlug(other.slug);
              }}
              className="p-5 bg-[#11161C] rounded-2xl border border-white/10 hover:border-[#4ADE80]/50 transition-colors space-y-2 group"
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4ADE80]">
                Head-to-Head
              </span>
              <h3 className="font-bold text-sm text-white group-hover:text-[#4ADE80] flex items-center justify-between transition-colors">
                <span>GigLizard vs {other.rivalName}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </h3>
              <p className="text-slate-400 leading-relaxed">
                {other.rivalPriceHeadline} vs $0 stages &amp; $9.99/mo band pass.
              </p>
            </a>
          ))}
        </div>
      </section>

      <RelatedLinks currentPath={competitor.canonicalPath} onSelectTab={onSelectTab} />

      <SatisfactionGuaranteeModal
        isOpen={showGuaranteeModal}
        onClose={() => setShowGuaranteeModal(false)}
      />
    </div>
  );
}
