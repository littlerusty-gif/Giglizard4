import React from "react";
import {
  Building, ShieldCheck, Music, Users,
  Mail, MapPin, CheckCircle2, ArrowRight, ExternalLink
} from "lucide-react";
import { FounderAvatar, FounderGallery } from "./ProductPreviews";
import { useDirectoryCounts } from "../utils/directoryCounts";
import { Breadcrumbs, RelatedLinks } from "./RelatedLinks";

interface AboutPageProps {
  onSelectTab: (tab: any) => void;
  onOpenRegister: () => void;
}

export default function AboutPage({ onSelectTab, onOpenRegister }: AboutPageProps) {
  const { venueCountStr, bandCountStr } = useDirectoryCounts();
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-16 animate-fade-in" id="about-page-root">
      <Breadcrumbs items={[{ label: "About GigLizard", path: "/about" }]} />

      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
          The GigLizard Origin Story
        </p>
        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold uppercase text-white tracking-tight leading-[1.05]">
          Built in the Pacific Northwest by Little Rusty
        </h1>
        <p className="text-[17px] leading-[1.6] text-slate-400 max-w-[650px] mx-auto">
          GigLizard is an independent live music directory and tour planning platform built in Portland, Oregon, connecting touring bands, verified grassroots venues, and promoters across the Lower 48 without corporate paywalls.
        </p>
      </div>

      {/* Founder Spotlight Card */}
      <div className="bg-[#11161C] text-white rounded-3xl p-6 md:p-10 border border-white/10 border-t-2 border-t-[#4ADE80] space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-white/[0.08]">
          <div className="flex items-center gap-4">
            <FounderAvatar size="lg" className="shrink-0" />
            <div>
              <h2 className="font-display text-2xl md:text-3xl font-bold uppercase text-white tracking-tight">
                Little Rusty
              </h2>
              <p className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                <span>Portland, OR</span>
                <span className="text-slate-600">·</span>
                <span>Founder &amp; Touring Musician</span>
                <span className="text-slate-600">·</span>
                <span>Frontman of Dr Hadit, Knucklebone, 7AT</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("open-contact-modal"))}
              className="flex items-center gap-2 text-xs font-semibold bg-white/[0.06] hover:bg-white/[0.12] px-4 py-2.5 rounded-full border border-white/15 text-white transition-colors cursor-pointer"
              title="Contact Little Rusty via Web Form"
            >
              <Mail className="w-3.5 h-3.5 text-[#4ADE80]" />
              <span>Contact via Web Form</span>
            </button>
            <a
              href="https://www.linkedin.com/in/littlerusty"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-[#4ADE80] transition-colors px-2 py-2"
              title="Little Rusty's Profile"
            >
              <span>Musician Profile</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* First Person Founder Letter */}
        <div className="space-y-4 text-[15px] text-slate-300 leading-[1.65] max-w-[650px]">
          <p>
            "I spent over twelve years loading tube amps and drum gear into vans across the Pacific Northwest and the country. Every tour started the same way: messy spreadsheets, dead venue websites, bouncing email addresses, and subscription platforms that charged $25 to $35 a month just to message a stage booker who hadn't checked that portal in three years."
          </p>
          <p>
            "I built GigLizard with a clear, stubborn philosophy: <strong className="text-white">Musicians should never have to pay a toll just to discover live music venues.</strong> That's why our {venueCountStr} venue directory, {bandCountStr} touring bands network, stage plot builder, tech rider generator, and Tour Planner are 100% free forever."
          </p>
          <p>
            "The only element with a small fee is our $9.99/mo band &amp; radio contacts membership. Why? Because band booking emails are sacred. If we made all band inboxes publicly scrapeable, marketing bot farms and spam agencies would flood our peers with junk. A $9.99/mo pass defends musicians against scrapers, keeps inboxes clean, and funds human moderators who verify every room."
          </p>
        </div>

        <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-[#4ADE80] font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>Guaranteed support response within 4 hours</span>
          </div>
          <span className="text-slate-400">GigLizard Independent Touring Network · Lower 48 + DC</span>
        </div>
      </div>

      {/* Founder Photos */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-white/[0.08] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
              Built From Real Road Experience
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-bold uppercase text-white tracking-tight mt-1">
              Little Rusty on the Road, in the Booth &amp; Behind the Console
            </h2>
          </div>
          <span className="text-xs text-slate-400">Portland, OR · Lower 48 Touring</span>
        </div>

        <FounderGallery />
      </section>

      {/* Core Principles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#11161C] rounded-2xl border border-white/10 p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/10 text-[#4ADE80] flex items-center justify-center">
            <Building className="w-5 h-5" />
          </div>
          <h3 className="font-display text-xl font-bold uppercase text-white tracking-tight">100% Free Venue &amp; Band Discovery</h3>
          <p className="text-sm text-slate-400 leading-[1.6]">
            All {venueCountStr} music stages, dive bars, theaters, and listening rooms (along with {bandCountStr} active bands) across all 48 lower states remain 100% free to search. No paywalls to view capacity, sound system specs, or direct booking emails.
          </p>
        </div>

        <div className="bg-[#11161C] rounded-2xl border border-white/10 p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/10 text-[#4ADE80] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="font-display text-xl font-bold uppercase text-white tracking-tight">Anti-Scraping Bot Defense</h3>
          <p className="text-sm text-slate-400 leading-[1.6]">
            Band inboxes are protected with cryptographic proof-of-work and authenticated $9.99/mo memberships so only real touring musicians and genuine venue buyers reach your inbox.
          </p>
        </div>

        <div className="bg-[#11161C] rounded-2xl border border-white/10 p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/10 text-[#4ADE80] flex items-center justify-center">
            <Music className="w-5 h-5" />
          </div>
          <h3 className="font-display text-xl font-bold uppercase text-white tracking-tight">Professional Stage Standards</h3>
          <p className="text-sm text-slate-400 leading-[1.6]">
            House promoters and audio crews love GigLizard bands because our standardized Stage Plot and Tech Rider generators ensure clear line checks, proper monitor mixes, and zero guesswork at soundcheck.
          </p>
        </div>

        <div className="bg-[#11161C] rounded-2xl border border-white/10 p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/10 text-[#4ADE80] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="font-display text-xl font-bold uppercase text-white tracking-tight">Grassroots Co-Bill Community</h3>
          <p className="text-sm text-slate-400 leading-[1.6]">
            Over {bandCountStr} bands swap shows and trade dates. When touring bands pair up with local draws in every corridor city, both acts make more money and pack the room.
          </p>
        </div>
      </div>

      {/* CTA Footer */}
      <div className="text-center p-8 md:p-12 bg-[#11161C] rounded-3xl border border-white/10 border-t-2 border-t-[#4ADE80] space-y-5">
        <h3 className="font-display text-3xl font-bold uppercase text-white tracking-tight">Join the Independent Touring Network</h3>
        <p className="text-[16px] text-slate-400 max-w-md mx-auto leading-[1.6]">
          Create your free band, venue, or promoter profile today and get listed across all 48 lower states.
        </p>
        <button
          type="button"
          onClick={onOpenRegister}
          className="px-7 py-3.5 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm rounded-full cursor-pointer transition-colors inline-flex items-center gap-2"
        >
          <span>Register Free Profile</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Related links block */}
      <RelatedLinks currentPath="/about" onSelectTab={onSelectTab} />
    </div>
  );
}
