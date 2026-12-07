import React from "react";
import {
  Calendar, CheckCircle2, ArrowRight
} from "lucide-react";
import { useDirectoryCounts } from "../utils/directoryCounts";
import { Breadcrumbs, RelatedLinks } from "./RelatedLinks";

interface ChangelogPageProps {
  onSelectTab: (tab: any) => void;
  onOpenRegister: () => void;
}

export default function ChangelogPage({ onSelectTab }: ChangelogPageProps) {
  const { venueCountStr, bandCountStr } = useDirectoryCounts();
  const changelogEntries = [
    {
      version: "v2.6.0",
      date: "October 17, 2026",
      title: "Venue Contact Freshness Audit, /vs Comparison Matrix & Pricing Transparency",
      tag: "Major Release",
      highlights: [
        `Human re-verification of ${venueCountStr} independent music venues and ${bandCountStr} touring acts across all 48 Lower States and DC.`,
        "Launched comprehensive competitor comparison suite against Sonicbids, Prism.fm, Gigwell, MRC Gig Map, Indie on the Move, and Bandzoogle.",
        "Standardized paid tier to $9.99/mo Band & Radio Contacts with explicit value-anchoring ('Less than the door split on a single gig').",
        "Added instant 7-day money-back satisfaction guarantee under all primary action flows.",
        "Upgraded Stage Plot Designer with printable PDF export and drag-and-drop monitor wedge layout."
      ]
    },
    {
      version: "v2.5.2",
      date: "September 28, 2026",
      title: "Interactive Tour Planner & Van Fuel Budget Calculator",
      tag: "Feature Update",
      highlights: [
        "Smart distance and driving hour estimation between tour corridor cities.",
        "Automatic van fuel expenditure estimates based on average MPG and regional gas prices.",
        "Band-friendly lodging suggestions along major interstate touring corridors (I-5, I-90, I-80, I-10, I-95).",
        "Direct export of tour itineraries to crew email dispatch."
      ]
    },
    {
      version: "v2.4.0",
      date: "August 14, 2026",
      title: "Soundboard Patch List & Tech Rider Builder",
      tag: "New Tool",
      highlights: [
        "Standardized channel-by-channel patch list generator with mic preferences and DI box requirements.",
        "+48V phantom power toggles for condenser mics and active acoustic preamps.",
        "Stage hospitality guidelines and advance promoter notes compiler.",
        "Instant one-click shareable public link for stage audio crews."
      ]
    },
    {
      version: "v2.2.0",
      date: "July 2, 2026",
      title: `${bandCountStr} Band Co-Bill Directory & Anti-Scraping Protection`,
      tag: "Directory Milestone",
      highlights: [
        `Reached ${bandCountStr} verified touring and regional bands available for shared show bills and co-promotions.`,
        "Activated DOM email obfuscation and anti-scraping shield to protect musician inboxes from marketing spam.",
        "Introduced $9.99/mo band & radio contacts membership with cancel-anytime control and zero annual lock-in."
      ]
    }
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-14 animate-fade-in" id="changelog-page-root">
      <Breadcrumbs items={[{ label: "Changelog", path: "/changelog" }]} />

      {/* Header */}
      <div className="text-center space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
          Product Updates &amp; Release Log
        </p>
        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold uppercase text-white tracking-tight">
          GigLizard Changelog
        </h1>
        <p className="text-[17px] text-slate-400 max-w-[650px] mx-auto leading-[1.6]">
          Chronological release log of platform features, venue verification audits, and touring tools shipped for independent bands. Maintained in Portland, OR.
        </p>
      </div>

      {/* Changelog Timeline */}
      <div className="space-y-6">
        {changelogEntries.map((entry, idx) => (
          <article
            key={idx}
            className={`bg-[#11161C] rounded-3xl border border-white/10 p-6 md:p-8 space-y-4 ${idx === 0 ? "border-t-2 border-t-[#4ADE80]" : ""}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-3 text-xs">
                <span className="font-mono font-bold text-[#4ADE80]">
                  {entry.version}
                </span>
                <span className="text-slate-600">·</span>
                <span className="font-semibold uppercase tracking-wider text-slate-300">
                  {entry.tag}
                </span>
              </div>
              <time className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                {entry.date}
              </time>
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-bold uppercase text-white tracking-tight">
              {entry.title}
            </h2>

            <ul className="space-y-2.5 pt-1 text-sm text-slate-300">
              {entry.highlights.map((item, itemIdx) => (
                <li key={itemIdx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                  <span className="leading-[1.6]">{item}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      {/* Call to Action Box */}
      <div className="bg-[#11161C] rounded-3xl p-8 md:p-10 border border-white/10 border-t-2 border-t-[#4ADE80] text-center space-y-5">
        <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white tracking-tight">
          Have an Idea or Venue Contact Update?
        </h3>
        <p className="text-sm text-slate-400 max-w-md mx-auto leading-[1.6]">
          Submit updates directly via our{" "}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-contact-modal"))}
            className="text-[#4ADE80] font-semibold hover:underline cursor-pointer"
          >
            support web form
          </button>
          . Every listing report is investigated and resolved within 24 hours.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => onSelectTab("venues")}
            className="px-6 py-3 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm rounded-full transition-colors cursor-pointer inline-flex items-center gap-2"
          >
            <span>Browse {venueCountStr} Stages (Free)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("pricing")}
            className="text-sm font-semibold text-slate-300 hover:text-[#4ADE80] cursor-pointer transition-colors inline-flex items-center gap-1.5"
          >
            <span>View $9.99/mo Plan Details</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Related links block */}
      <RelatedLinks currentPath="/changelog" onSelectTab={onSelectTab} />
    </div>
  );
}
