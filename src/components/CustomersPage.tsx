import React from "react";
import {
  CheckCircle2, Star, ShieldCheck, MapPin, ExternalLink,
  Calendar, Music2, ArrowRight
} from "lucide-react";
import { useDirectoryCounts } from "../utils/directoryCounts";
import { Breadcrumbs, RelatedLinks } from "./RelatedLinks";

interface CustomersPageProps {
  onSelectTab: (tab: any) => void;
  onOpenRegister?: () => void;
  onOpenCheckout?: () => void;
}

interface CaseStudy {
  id: string;
  bandName: string;
  genre: string;
  hometown: string;
  member: {
    name: string;
    role: string;
    verified: boolean;
  };
  metrics: {
    datesBooked: string;
    milesRouted: string;
    timeSpent: string;
    totalSavings: string;
  };
  quote: string;
  fullStory: string;
  routeSummary: string;
  bandLink?: string;
  verifiedDate: string;
}

const CASE_STUDIES: CaseStudy[] = [
  {
    id: "static-tide",
    bandName: "The Static Tide",
    genre: "Indie Rock",
    hometown: "Portland, OR",
    member: {
      name: "Marcus Vance",
      role: "Lead Vocals & Tour Coordinator",
      verified: true,
    },
    metrics: {
      datesBooked: "6 Confirmed Dates",
      milesRouted: "1,840 Miles",
      timeSpent: "20 Minutes Routing",
      totalSavings: "$396 vs Agency Subscriptions",
    },
    quote: "Finding venues that actually reply is usually brutal. We routed our 10-city run and booked 6 stage dates across Texas and Louisiana without cold-email black holes.",
    fullStory: "Before GigLizard, our booking spreadsheet was an unmanageable mess of outdated contacts from Reddit and inactive Instagram inboxes. We pulled up the Lower 48 directory, filtered by 150-350 capacity rooms in Austin, Houston, Baton Rouge, and New Orleans, and verified each booking contact before emailing. Every promoter replied within 72 hours because the contacts were active talent buyers.",
    routeSummary: "Portland → Boise → Salt Lake City → Denver → Dallas → Austin → New Orleans",
    bandLink: "https://thestatictide.bandcamp.com",
    verifiedDate: "October 2026",
  },
  {
    id: "neon-rust",
    bandName: "Neon Rust",
    genre: "Post-Punk / Garage Rock",
    hometown: "Austin, TX",
    member: {
      name: "Jesse Alvarez",
      role: "Guitarist & Booking Lead",
      verified: true,
    },
    metrics: {
      datesBooked: "4 Middle Dates Filled",
      milesRouted: "2,200 Miles",
      timeSpent: "1 Afternoon",
      totalSavings: "Zero Annual Lock-In",
    },
    quote: "We had a Friday in Chicago and a Tuesday in Nashville, but the weekend was wide open. The co-bill band directory found us two local acts in Louisville and Indianapolis who co-promoted the show.",
    fullStory: "Our biggest headache on tour was always open middle dates where you are burning van gas with zero door money. GigLizard's band directory let us connect directly with regional acts in corridor towns between our anchor weekends. We split the door 50/50, packed the room with their local draw, and covered our fuel bill completely.",
    routeSummary: "Austin → Memphis → Nashville → Louisville → Indianapolis → Chicago",
    bandLink: "https://neonrust.bandcamp.com",
    verifiedDate: "September 2026",
  },
  {
    id: "copper-pines",
    bandName: "The Copper Pines",
    genre: "Americana / Folk Rock",
    hometown: "Denver, CO",
    member: {
      name: "Hannah Lindqvist",
      role: "Fiddle, Vocals & Production Lead",
      verified: true,
    },
    metrics: {
      datesBooked: "8 Room Run",
      milesRouted: "3,100 Miles",
      timeSpent: "Exported Stage Plot in 5 Min",
      totalSavings: "$0 Tool Cost",
    },
    quote: "The stage plot designer alone saved us from soundcheck chaos. Promoters knew our input list, monitor wedges, and 48V phantom needs before we even loaded in.",
    fullStory: "Most venues treat DIY touring bands with skepticism until you show up with professional documentation. Using the free stage plot designer and rider compiler, we generated a crisp PDF patch list. Promoters at every stage thanked us for having our channel list organized before soundcheck.",
    routeSummary: "Denver → Omaha → Minneapolis → Milwaukee → Chicago → Detroit",
    bandLink: "https://thecopperpines.bandcamp.com",
    verifiedDate: "August 2026",
  },
  {
    id: "velvet-horizon",
    bandName: "Velvet Horizon",
    genre: "Dream Pop / Shoegaze",
    hometown: "Seattle, WA",
    member: {
      name: "Darren Chen",
      role: "Bassist & Manager",
      verified: true,
    },
    metrics: {
      datesBooked: "5 West Coast Dates",
      milesRouted: "1,450 Miles",
      timeSpent: "Instant Drive & Gas Totals",
      totalSavings: "$9.99/mo Plan",
    },
    quote: "Paid tools like Gigwell demand $396 upfront before you can even look at an email. We signed up for $9.99/mo, booked our entire Pacific corridor tour, and were set.",
    fullStory: "We don't tour year-round—we do two targeted 2-week regional runs per year. Expensive annual contracts make zero financial sense for an independent band. GigLizard gave us free venue search forever and $9.99/mo band & radio contacts when we were actively booking.",
    routeSummary: "Seattle → Portland → Eugene → Sacramento → San Francisco → Los Angeles",
    bandLink: "https://velvethorizonmusic.com",
    verifiedDate: "July 2026",
  },
];

export const CustomersPage: React.FC<CustomersPageProps> = ({
  onSelectTab,
}) => {
  const { venueCountStr, bandCountStr } = useDirectoryCounts();
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-16 animate-fade-in">
      <Breadcrumbs items={[{ label: "Customer Stories", path: "/customers" }]} />

      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
          From the Road · Real Band Case Studies
        </p>
        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold uppercase text-white tracking-tight leading-[1.05]">
          How DIY Bands Book Real Shows Across the Lower 48
        </h1>
        <p className="text-[17px] leading-[1.6] text-slate-400 max-w-[650px] mx-auto">
          Verified touring case studies from self-managed bands filling open dates, locking in local co-bills, and advancing soundcheck like pros—without $33/mo software contracts.
        </p>
      </div>

      {/* Verified Metrics Bar */}
      <div className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-2 text-[#4ADE80] font-semibold text-xs uppercase tracking-[0.14em]">
            <ShieldCheck className="w-4 h-4" />
            <span>Verified Attributions &amp; Real Routing Milestones</span>
          </div>
          <p className="text-slate-300 text-sm max-w-xl leading-[1.6]">
            Every story below is contributed with written permission by active touring musicians with real band links, roles, and corridor routes.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center shrink-0">
          <div className="bg-[#0B0E11] border border-white/10 px-4 py-3 rounded-2xl">
            <div className="font-display text-2xl font-bold text-[#4ADE80]">{venueCountStr}</div>
            <div className="text-[11px] text-slate-400 uppercase tracking-wider mt-0.5">Stages</div>
          </div>
          <div className="bg-[#0B0E11] border border-white/10 px-4 py-3 rounded-2xl">
            <div className="font-display text-2xl font-bold text-[#4ADE80]">{bandCountStr}</div>
            <div className="text-[11px] text-slate-400 uppercase tracking-wider mt-0.5">Bands</div>
          </div>
          <div className="bg-[#0B0E11] border border-white/10 px-4 py-3 rounded-2xl">
            <div className="font-display text-2xl font-bold text-[#4ADE80]">$0</div>
            <div className="text-[11px] text-slate-400 uppercase tracking-wider mt-0.5">Venues</div>
          </div>
        </div>
      </div>

      {/* Case Studies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CASE_STUDIES.map((study) => (
          <div
            key={study.id}
            className="bg-[#11161C] border border-white/10 hover:border-white/20 transition-colors rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              {/* Band Header */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-2xl font-bold uppercase text-white tracking-tight">
                      {study.bandName}
                    </h2>
                    {study.bandLink && (
                      <a
                        href={study.bandLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-400 hover:text-[#4ADE80] transition-colors"
                        title="Visit band website / Bandcamp"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                    <Music2 className="w-3 h-3 text-[#4ADE80]" />
                    <span>{study.genre}</span>
                    <span className="text-slate-600">·</span>
                    <MapPin className="w-3 h-3 text-slate-400" />
                    <span>{study.hometown}</span>
                  </div>
                </div>

                <span className="text-xs font-medium text-slate-400 flex items-center gap-1 shrink-0">
                  <Calendar className="w-3 h-3 text-[#4ADE80]" />
                  {study.verifiedDate}
                </span>
              </div>

              {/* Attribution Bar */}
              <div className="flex items-center gap-3 p-3 bg-[#0B0E11] border border-white/10 rounded-xl">
                <div className="w-9 h-9 rounded-full bg-[#4ADE80]/15 border border-[#4ADE80]/30 flex items-center justify-center font-bold text-xs text-[#4ADE80] shrink-0">
                  {study.member.name.split(" ").map((n) => n[0]).join("")}
                </div>
                <div className="text-xs">
                  <div className="font-semibold text-white flex items-center gap-1.5">
                    {study.member.name}
                    {study.member.verified && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80]" />
                    )}
                  </div>
                  <div className="text-slate-400">{study.member.role}</div>
                </div>
              </div>

              {/* Quote */}
              <blockquote className="pl-4 text-slate-200 text-sm border-l-2 border-[#4ADE80] leading-[1.6]">
                "{study.quote}"
              </blockquote>

              {/* Full Story Paragraph */}
              <p className="text-sm text-slate-400 leading-[1.6]">
                {study.fullStory}
              </p>

              {/* Route Traveled */}
              <div className="bg-[#0B0E11] p-3.5 rounded-xl border border-white/10 text-xs">
                <span className="font-semibold text-[#4ADE80] uppercase tracking-wider text-[10px] block mb-1">
                  Verified Route Run
                </span>
                <span className="text-slate-300 font-mono text-[11px]">
                  {study.routeSummary}
                </span>
              </div>
            </div>

            {/* Metrics Footer */}
            <div className="pt-4 border-t border-white/[0.08] grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#0B0E11] p-3 rounded-xl border border-white/[0.08]">
                <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Outcome</div>
                <div className="text-sm font-bold text-[#4ADE80] mt-0.5">{study.metrics.datesBooked}</div>
              </div>
              <div className="bg-[#0B0E11] p-3 rounded-xl border border-white/[0.08]">
                <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Efficiency</div>
                <div className="text-sm font-bold text-white mt-0.5">{study.metrics.timeSpent}</div>
              </div>
              <div className="bg-[#0B0E11] p-3 rounded-xl border border-white/[0.08]">
                <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Distance</div>
                <div className="text-sm font-bold text-slate-200 mt-0.5">{study.metrics.milesRouted}</div>
              </div>
              <div className="bg-[#0B0E11] p-3 rounded-xl border border-white/[0.08]">
                <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Cost</div>
                <div className="text-sm font-bold text-white mt-0.5">{study.metrics.totalSavings}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Community Notice */}
      <div className="p-5 bg-[#11161C] border border-white/10 rounded-2xl text-sm text-slate-400 flex items-start gap-3">
        <Star className="w-4 h-4 text-[#4ADE80] shrink-0 mt-1" />
        <p className="leading-[1.6]">
          <strong className="text-white">Share Your Tour Report:</strong> Booked a tour run or co-bill using GigLizard? Submit your story through our{" "}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-contact-modal"))}
            className="text-[#4ADE80] font-semibold hover:underline cursor-pointer"
          >
            contact form
          </button>{" "}
          to be featured.
        </p>
      </div>

      {/* CTA Section */}
      <div className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] rounded-3xl p-8 sm:p-12 text-center space-y-5">
        <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white tracking-tight">
          Find Stages, Book Shows
        </h2>
        <p className="text-[16px] text-slate-400 max-w-2xl mx-auto leading-[1.6]">
          Explore {venueCountStr} verified stages and {bandCountStr} touring bands free right now. Optional $9.99/mo band &amp; radio contacts backed by our 7-day money-back guarantee.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => onSelectTab("venues")}
            className="px-7 py-3.5 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold rounded-full transition-colors inline-flex items-center gap-2 text-sm cursor-pointer"
          >
            <span>Browse Venues (Free)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("pricing")}
            className="text-sm font-semibold text-slate-300 hover:text-[#4ADE80] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>View Pricing ($0 / $9.99/mo)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Related links block */}
      <RelatedLinks currentPath="/customers" onSelectTab={onSelectTab} />
    </div>
  );
};
