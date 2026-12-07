import {
  CheckCircle2, Clock, RefreshCw,
  Search, Building2, MapPin, Mail,
  History, Calendar, Check
} from "lucide-react";
import { useDirectoryCounts } from "../utils/directoryCounts";
import { Breadcrumbs, RelatedLinks } from "./RelatedLinks";

interface VerificationPageProps {
  onSelectTab: (tab: any) => void;
  onOpenRegister?: () => void;
  onOpenCheckout?: () => void;
}

interface VerificationLogEntry {
  venueName: string;
  city: string;
  capacity: string;
  verifiedDate: string;
  moderator: string;
  changeType: "Talent Buyer Update" | "Sound Spec Corroborated" | "Routine Audit Passed";
  details: string;
  status: "Verified Active";
}

const RECENT_VERIFICATIONS: VerificationLogEntry[] = [
  {
    venueName: "The Subterranean Cellar",
    city: "Seattle, WA · Belltown",
    capacity: "250-Cap",
    verifiedDate: "October 19, 2026",
    moderator: "Little Rusty",
    changeType: "Talent Buyer Update",
    details: "Corroborated new talent buyer address with official venue website. Confirmed 24-channel analog soundboard and monitor wedge inventory.",
    status: "Verified Active"
  },
  {
    venueName: "Mississippi Studios & Bar Bar",
    city: "Portland, OR · North Portland",
    capacity: "300-Cap",
    verifiedDate: "October 14, 2026",
    moderator: "Little Rusty",
    changeType: "Routine Audit Passed",
    details: "Re-verified booking submission guidelines, 3-band maximum bill cap, load-in timing, and direct booker contact channel.",
    status: "Verified Active"
  },
  {
    venueName: "The Sunset Tavern",
    city: "Seattle, WA · Ballard",
    capacity: "150-Cap",
    verifiedDate: "October 8, 2026",
    moderator: "Community Moderator",
    changeType: "Sound Spec Corroborated",
    details: "Updated local co-bill policy, typical 80/20 door split terms, and mic patch list requirements following sound tech transition.",
    status: "Verified Active"
  }
];

export default function VerificationPage({ onSelectTab }: VerificationPageProps) {
  const { venueCountStr, bandCountStr } = useDirectoryCounts();
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-16 animate-fade-in" id="verification-page-root">
      <Breadcrumbs items={[{ label: "Verification Log", path: "/verification" }]} />

      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
          Public Directory Freshness Log
        </p>
        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold uppercase text-white tracking-tight leading-[1.05]">
          How We Verify {venueCountStr} Stages &amp; {bandCountStr} Bands
        </h1>
        <p className="text-[17px] leading-[1.6] text-slate-400 max-w-[650px] mx-auto">
          The biggest complaint touring musicians have about directories is dead data—bounced emails and promoters who left years ago. Here is our human moderation workflow and dated verification history.
        </p>
      </div>

      {/* Verification Metrics Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#11161C] rounded-2xl p-6 border border-white/10 border-t-2 border-t-[#4ADE80] space-y-1.5 text-center">
          <p className="font-display text-3xl md:text-4xl font-bold text-[#4ADE80]">14+</p>
          <p className="text-xs font-semibold uppercase tracking-wider text-white flex items-center justify-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>Re-Verified Weekly</span>
          </p>
          <p className="text-xs text-slate-500">Rolling human audit cadence</p>
        </div>

        <div className="bg-[#11161C] rounded-2xl p-6 border border-white/10 border-t-2 border-t-[#4ADE80] space-y-1.5 text-center">
          <p className="font-display text-3xl md:text-4xl font-bold text-[#4ADE80]">&lt;24h</p>
          <p className="text-xs font-semibold uppercase tracking-wider text-white flex items-center justify-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>Moderation Queue</span>
          </p>
          <p className="text-xs text-slate-500">Bounced email turnaround</p>
        </div>

        <div className="bg-[#11161C] rounded-2xl p-6 border border-white/10 border-t-2 border-t-[#4ADE80] space-y-1.5 text-center">
          <p className="font-display text-3xl md:text-4xl font-bold text-[#4ADE80]">100%</p>
          <p className="text-xs font-semibold uppercase tracking-wider text-white flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>Human Checked</span>
          </p>
          <p className="text-xs text-slate-500">Zero blind bot scraping</p>
        </div>

        <div className="bg-[#11161C] rounded-2xl p-6 border border-white/10 border-t-2 border-t-[#4ADE80] space-y-1.5 text-center">
          <p className="font-display text-3xl md:text-4xl font-bold text-[#4ADE80]">{venueCountStr}</p>
          <p className="text-xs font-semibold uppercase tracking-wider text-white flex items-center justify-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>Stages Verified</span>
          </p>
          <p className="text-xs text-slate-500">Plus {bandCountStr} active bands</p>
        </div>
      </div>

      {/* 3-Step Standard */}
      <div className="bg-[#11161C] rounded-3xl p-6 md:p-10 border border-white/10 space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            3-Step Verification Standard
          </p>
          <h2 className="font-display text-2xl md:text-3xl font-bold uppercase text-white tracking-tight">
            How Every Venue Listing Is Audited
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#0B0E11] p-6 rounded-2xl border border-white/10 space-y-3">
            <div className="w-8 h-8 rounded-lg bg-[#4ADE80] text-[#0B0E11] flex items-center justify-center font-display font-bold text-base">
              1
            </div>
            <h3 className="font-display text-lg font-bold uppercase text-white">Official Domain &amp; Buyer Channels</h3>
            <p className="text-sm text-slate-400 leading-[1.6]">
              We cross-check booker email addresses with official stage websites, social accounts, and recent show bills rather than pulling from stale scraped lists.
            </p>
          </div>

          <div className="bg-[#0B0E11] p-6 rounded-2xl border border-white/10 space-y-3">
            <div className="w-8 h-8 rounded-lg bg-[#4ADE80] text-[#0B0E11] flex items-center justify-center font-display font-bold text-base">
              2
            </div>
            <h3 className="font-display text-lg font-bold uppercase text-white">Direct Bounce Verification</h3>
            <p className="text-sm text-slate-400 leading-[1.6]">
              We validate recipient mail servers so pitches aren't hitting NDR/550 dead addresses or unmonitored general inboxes.
            </p>
          </div>

          <div className="bg-[#0B0E11] p-6 rounded-2xl border border-white/10 space-y-3">
            <div className="w-8 h-8 rounded-lg bg-[#4ADE80] text-[#0B0E11] flex items-center justify-center font-display font-bold text-base">
              3
            </div>
            <h3 className="font-display text-lg font-bold uppercase text-white">Active Musician Moderation</h3>
            <p className="text-sm text-slate-400 leading-[1.6]">
              When a touring band flags an email bounce or staff change, human moderators in the Pacific Northwest audit and update the record within 24 hours.
            </p>
          </div>
        </div>
      </div>

      {/* Sample Verification Log Entries */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-white/[0.08] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">Audit Trail</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white tracking-tight mt-1">
              Sample Verification Log Entries
            </h2>
          </div>
          <span className="text-xs font-mono text-[#4ADE80] font-semibold">
            Audited October 2026
          </span>
        </div>

        <div className="space-y-4">
          {RECENT_VERIFICATIONS.map((item, idx) => (
            <div
              key={idx}
              className="bg-[#11161C] rounded-2xl border border-white/10 p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-300">{item.changeType}</span>
                    <span className="text-slate-600">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#4ADE80]">
                      <Check className="w-3.5 h-3.5" />
                      {item.status}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold uppercase text-white tracking-tight">
                    {item.venueName}
                  </h3>
                  <p className="text-xs text-slate-400 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#4ADE80]" />
                    <span>{item.city}</span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-200 font-semibold">{item.capacity}</span>
                  </p>
                </div>

                <div className="text-left sm:text-right space-y-0.5 text-xs text-slate-400">
                  <p className="flex items-center sm:justify-end gap-1.5 font-mono text-white font-semibold">
                    <Calendar className="w-3.5 h-3.5 text-[#4ADE80]" />
                    <span>{item.verifiedDate}</span>
                  </p>
                  <p className="text-slate-500">Audited by {item.moderator}</p>
                </div>
              </div>

              <div className="bg-[#0B0E11] rounded-xl p-4 border border-white/[0.08] text-sm text-slate-300 leading-[1.6] flex items-start gap-2.5">
                <History className="w-4 h-4 text-[#4ADE80] shrink-0 mt-1" />
                <div>
                  <strong className="text-white">Verification Notes: </strong>
                  {item.details}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Community Report CTA */}
      <div className="bg-[#11161C] rounded-3xl p-8 md:p-10 border border-white/10 border-t-2 border-t-[#4ADE80] space-y-5">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            Musician Community Queue
          </p>
          <h2 className="font-display text-2xl md:text-3xl font-bold uppercase text-white tracking-tight">
            Encountered a Stage Closure or Promoter Change?
          </h2>
          <p className="text-sm text-slate-400 leading-[1.6]">
            Submit a direct update through our support form. We audit and resolve contact reports within 24 hours.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <button
            type="button"
            onClick={() => onSelectTab("venues")}
            className="px-6 py-3 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm rounded-full transition-colors cursor-pointer inline-flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            <span>Browse {venueCountStr} Stages</span>
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-contact-modal"))}
            className="px-5 py-3 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-semibold text-sm rounded-full transition-colors cursor-pointer inline-flex items-center gap-2"
          >
            <Mail className="w-4 h-4 text-[#4ADE80]" />
            <span>Submit Directory Correction</span>
          </button>
        </div>
      </div>

      <RelatedLinks currentPath="/verification" onSelectTab={onSelectTab} />
    </div>
  );
}
