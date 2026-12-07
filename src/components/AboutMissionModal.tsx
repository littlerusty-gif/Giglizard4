import React from "react";
import {
  X, Building, Music, Users, Award, Mail, ShieldCheck
} from "lucide-react";
import { FounderAvatar, FOUNDER_PHOTOS } from "./ProductPreviews";
import { useDirectoryCounts } from "../utils/directoryCounts";

interface AboutMissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab?: (tab: "home" | "venues" | "plot" | "rider" | "poster" | "advisor" | "bands" | "tour" | "admin") => void;
}

export default function AboutMissionModal({ isOpen, onClose, onSelectTab }: AboutMissionModalProps) {
  const { venueCountStr, bandCountStr } = useDirectoryCounts();
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0E11]/85 backdrop-blur-md animate-fade-in overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] text-slate-100 rounded-3xl max-w-2xl w-full p-6 md:p-8 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-full transition-all cursor-pointer"
          title="Close Modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-3 text-center md:text-left pr-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            Built by Little Rusty · Portland, OR
          </p>

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <FounderAvatar size="lg" className="shrink-0" />
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white tracking-tight leading-tight">
                "Touring Shouldn't Be Gatekept"
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Hi, I'm <strong className="text-white">Little Rusty</strong> from Portland, OR. I'm a working Pacific Northwest DIY musician (frontman of Dr Hadit, Knucklebone, 7AT) and live promoter. I created GigLizard to solve the exact headaches I faced loading vans and booking stage dates across the Northwest and nationwide.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-4 md:p-5 space-y-2.5 text-xs text-slate-300 leading-relaxed italic">
          <p>
            "For years, indie bands have been forced to choose between stale, outdated venue spreadsheets or corporate middleman apps that charge $25 to $35 a month just to message a stage promoter. That model bleeds touring bands dry."
          </p>
          <p>
            "My promise with GigLizard: <strong className="text-white not-italic">Venue discovery is 100% free forever.</strong> Anyone can search {venueCountStr} music stages and {bandCountStr} touring acts, see sound specs, and book directly. The only small charge is $9.99/mo for band and college radio contacts — strictly to keep spam bots and scraper farms from harvesting our peers' inboxes."
          </p>
          <div className="pt-2 border-t border-white/10 not-italic flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-semibold text-[#4ADE80]">— Little Rusty, Creator &amp; Musician</span>
            <span>Portland, OR</span>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>On the Road &amp; Behind the Console</span>
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {FOUNDER_PHOTOS.map((photo) => (
              <div
                key={photo.id}
                className="bg-[#0B0E11] border border-white/10 rounded-xl overflow-hidden group"
              >
                <div className="aspect-4/3 w-full overflow-hidden bg-[#11161C]">
                  <img
                    src={photo.srcWebp}
                    alt={photo.title}
                    width={photo.width}
                    height={photo.height}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    loading="lazy"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = photo.srcJpg;
                    }}
                  />
                </div>
                <div className="p-2 text-left">
                  <p className="text-[10px] font-bold text-white line-clamp-1">{photo.title}</p>
                  <p className="text-[9px] text-[#4ADE80] line-clamp-1">{photo.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-[#4ADE80] font-bold">
              <Building className="w-4 h-4" />
              <span>100% Free Venue &amp; Band Discovery</span>
            </div>
            <p className="text-slate-300 leading-relaxed text-[11.5px]">
              We believe independent bands should never have to pay a toll just to find out where to play. All {venueCountStr} music stages and {bandCountStr} active bands across all 48 lower states remain 100% free to search and explore.
            </p>
          </div>

          <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-[#4ADE80] font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>Anti-Scraping Protection</span>
            </div>
            <p className="text-slate-300 leading-relaxed text-[11.5px]">
              Band booking emails are sacred. To prevent commercial scrapers and bot farms from harvesting band inboxes, band and college radio contacts are protected behind human verification and an affordable $9.99/mo subscription.
            </p>
          </div>

          <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-[#4ADE80] font-bold">
              <Music className="w-4 h-4" />
              <span>Full Stage Production Suite</span>
            </div>
            <p className="text-slate-300 leading-relaxed text-[11.5px]">
              Every touring act deserves professional representation. Our interactive Stage Plot Designer, Tech Rider Builder, and Gig Flyer Designer are fully free to generate, export, and deliver to venue promoters and house crew.
            </p>
          </div>

          <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-[#4ADE80] font-bold">
              <Users className="w-4 h-4" />
              <span>Grassroots Co-Bill Network</span>
            </div>
            <p className="text-slate-300 leading-relaxed text-[11.5px]">
              The secret to successful DIY touring is teaming up with local acts who can pack their home room. GigLizard connects over {bandCountStr} bands eager to swap shows, share bills, and build lasting touring corridors.
            </p>
          </div>
        </div>

        <div className="p-4 bg-[#0B0E11] border border-white/10 rounded-2xl space-y-2 text-xs">
          <h4 className="font-bold text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-[#4ADE80]" />
            <span>Direct Founder Contact Guarantee</span>
          </h4>
          <p className="text-slate-400 text-[11.5px] leading-relaxed">
            GigLizard is built and personally run by <strong className="text-white">Little Rusty</strong> in Portland, OR. No call centers, no outsourced support tickets. If you need a venue corrected, an account updated, or tour advice, reach out through our contact web form.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-[11px]">
            <button
              type="button"
              onClick={() => {
                onClose();
                window.dispatchEvent(new CustomEvent("open-contact-modal"));
              }}
              className="flex items-center gap-2 text-[#4ADE80] hover:underline cursor-pointer transition-colors font-semibold"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Contact via Web Form</span>
            </button>
            <span className="text-slate-400">Guaranteed response within 4 hours</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-semibold text-xs rounded-full cursor-pointer transition-all"
          >
            Close Overview
          </button>
          {onSelectTab && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectTab("venues");
              }}
              className="px-5 py-2.5 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-xs rounded-full cursor-pointer transition-all flex items-center gap-1.5"
            >
              <span>Explore Free Venues</span>
              <Building className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
