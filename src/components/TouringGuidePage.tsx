import React, { useState } from "react";
import {
  ArrowRight, ChevronDown, ChevronUp
} from "lucide-react";
import { useDirectoryCounts } from "../utils/directoryCounts";
import { Breadcrumbs, RelatedLinks } from "./RelatedLinks";

interface TouringGuidePageProps {
  onSelectTab: (tab: any) => void;
  onOpenRegister?: () => void;
}

export default function TouringGuidePage({ onSelectTab }: TouringGuidePageProps) {
  const { venueCountStr, bandCountStr } = useDirectoryCounts();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const guideFaqs = [
    {
      q: "How far in advance should a DIY band reach out to stages for middle dates?",
      a: "For 100–300 capacity rooms, the sweet spot is 8 to 12 weeks out. Anything past 16 weeks and small stage calendars aren't locked; anything under 4 weeks and you're fighting for last-minute cancellations. If you already have your weekend bookends confirmed (e.g. Friday and Saturday), mention those dates in your pitch subject line to prove routing viability."
    },
    {
      q: "What is a 'co-bill show swap' and why is it essential for out-of-town bands?",
      a: "A show swap means you invite a local band from your corridor city to co-bill and bring their home draw; in exchange, you promise to open for them or headline a co-bill in your hometown when they tour your corridor. Talent buyers love this because it guarantees ticket sales without depending solely on an unknown touring act."
    },
    {
      q: "Why do promoters insist on receiving stage plots before load-in?",
      a: "Promoters and house audio crews often manage 3–4 bands per night with 15-minute changeovers. If they don't have an accurate input list (D.I. boxes, vocal boom mic counts, monitor mixes), line check turns into chaos. Handing them a clean, printed GigLizard stage plot at 5:00 PM load-in immediately earns their respect."
    },
    {
      q: "How do we budget van gas and drive times realistically?",
      a: "Always cap van drives at 4.5 to 5 hours per day between gigs. Factor in 12–14 MPG for an Econoline or passenger van loaded with gear, and add a 20% margin for construction and rush hour traffic around metro corridors like I-95, I-5, or I-35."
    }
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-16 animate-fade-in" id="touring-guide-page">
      <Breadcrumbs items={[{ label: "DIY Touring Guide", path: "/touring-guide" }]} />

      {/* Category Hero */}
      <div className="text-center max-w-3xl mx-auto space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
          Working Musician Playbook · Lower 48
        </p>
        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold uppercase text-white tracking-tight leading-[1.05]">
          How to Book a DIY Tour Across the Lower 48 Without an Agent
        </h1>
        <p className="text-[17px] leading-[1.6] text-slate-400 max-w-[650px] mx-auto">
          The operational manual for 3–6 piece self-managed bands: how to lock anchor dates, fill open middle dates in corridor cities, coordinate local co-bills, and arrive at load-in completely prepared.
        </p>
      </div>

      {/* 4-Step Playbook */}
      <div className="space-y-6">
        {/* Step 1 */}
        <div className="bg-[#11161C] rounded-3xl border border-white/10 border-t-2 border-t-[#4ADE80] p-6 md:p-8 space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-[#4ADE80] text-[#0B0E11] font-display font-bold text-base flex items-center justify-center shrink-0">1</span>
            <h2 className="font-display text-2xl font-bold uppercase text-white tracking-tight">Bookend Your Tour Calendar First</h2>
          </div>
          <p className="text-[15px] text-slate-300 leading-[1.6] max-w-[650px]">
            Most failed DIY tours start by emailing 50 random stages with no anchors. Instead, lock down two solid weekend bookends first (e.g. Seattle on Friday the 15th and Boise or Salt Lake City on the 20th). Once your bookends are confirmed, you have a tangible <em>routing corridor</em>. Stage talent buyers in the middle cities take pitches 3x more seriously when they see a band actively routing between confirmed anchors.
          </p>
          <div className="p-4 bg-[#0B0E11] rounded-2xl border border-white/10 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4ADE80]">Pitch Subject Line Template</p>
            <code className="text-slate-200 font-mono text-xs block">
              Booking Request: [Band Name] ([Genre]) · Routing Through [City] between [Date A] &amp; [Date B]
            </code>
          </div>
        </div>

        {/* Step 2 */}
        <div className="bg-[#11161C] rounded-3xl border border-white/10 p-6 md:p-8 space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-[#4ADE80] text-[#0B0E11] font-display font-bold text-base flex items-center justify-center shrink-0">2</span>
            <h2 className="font-display text-2xl font-bold uppercase text-white tracking-tight">Eliminate Wishy-Washy Middle Dates with Co-Bills</h2>
          </div>
          <p className="text-[15px] text-slate-300 leading-[1.6] max-w-[650px]">
            The biggest anxiety in independent touring is open middle dates. Don't wait for cold-email replies from overloaded bookers. Open GigLizard's <strong className="text-white">Active Band Directory</strong>, filter by your corridor cities (e.g., Spokane, Missoula, Eugene), and reach out directly to 2–3 active acts in your genre. Presenting a complete bill with a local draw turns a booker's hesitation into an instant confirmation.
          </p>
        </div>

        {/* Step 3 */}
        <div className="bg-[#11161C] rounded-3xl border border-white/10 p-6 md:p-8 space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-[#4ADE80] text-[#0B0E11] font-display font-bold text-base flex items-center justify-center shrink-0">3</span>
            <h2 className="font-display text-2xl font-bold uppercase text-white tracking-tight">Show Up Looking Pro (Stage Plots &amp; Tech Riders)</h2>
          </div>
          <p className="text-[15px] text-slate-300 leading-[1.6] max-w-[650px]">
            The difference between an amateur band and a respected touring act happens at 5:00 PM load-in. Use GigLizard's free <strong className="text-white">Stage Plot Designer</strong> and <strong className="text-white">Tech Rider Builder</strong> to map your drum configuration, guitar amp D.I. preferences, and +48V phantom power lines before you arrive.
          </p>
        </div>

        {/* Step 4 */}
        <div className="bg-[#11161C] rounded-3xl border border-white/10 p-6 md:p-8 space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-[#4ADE80] text-[#0B0E11] font-display font-bold text-base flex items-center justify-center shrink-0">4</span>
            <h2 className="font-display text-2xl font-bold uppercase text-white tracking-tight">Calculate Drive Times &amp; Van Fuel Before You Roll</h2>
          </div>
          <p className="text-[15px] text-slate-300 leading-[1.6] max-w-[650px]">
            Tours fail financially when bands underestimate fuel costs or commit to 8-hour overnight drives after 2:00 AM load-outs. Use GigLizard's <strong className="text-white">Tour Planner</strong> to simulate your route, calculate highway fuel burn from regional gas averages, and find band-friendly lodging along the corridor.
          </p>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="space-y-4 pt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">Road-Tested Answers</p>
        <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white tracking-tight">Frequently Asked Touring Questions</h3>
        <div className="space-y-3 pt-2">
          {guideFaqs.map((faq, idx) => (
            <div key={idx} className="bg-[#11161C] rounded-2xl border border-white/10 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full p-5 text-left flex items-center justify-between gap-4 font-semibold text-sm text-white hover:text-[#4ADE80] transition-colors cursor-pointer"
              >
                <span>{faq.q}</span>
                {openFaq === idx ? <ChevronUp className="w-4 h-4 text-[#4ADE80] shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />}
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-5 text-sm text-slate-300 leading-[1.6] border-t border-white/[0.08] pt-4">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* CTA Box */}
      <div className="bg-[#11161C] rounded-3xl p-8 md:p-12 text-center space-y-5 border border-white/10 border-t-2 border-t-[#4ADE80]">
        <h3 className="font-display text-3xl md:text-4xl font-bold uppercase text-white tracking-tight">Ready to Book Your Next Tour?</h3>
        <p className="text-[16px] text-slate-400 max-w-[560px] mx-auto leading-[1.6]">
          Search {venueCountStr} independent stages and {bandCountStr} touring acts, map your route, and build stage plots for $0. No credit card required.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
          <a
            href="/venues"
            onClick={(e) => { e.preventDefault(); onSelectTab("venues"); }}
            className="px-7 py-3.5 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] text-sm font-bold rounded-full cursor-pointer transition-colors inline-flex items-center gap-2"
          >
            <span>Browse {venueCountStr} Stages (Free)</span>
            <ArrowRight className="w-4 h-4" />
          </a>
          <a
            href="/tour"
            onClick={(e) => { e.preventDefault(); onSelectTab("tour"); }}
            className="text-sm font-semibold text-slate-300 hover:text-[#4ADE80] cursor-pointer transition-colors inline-flex items-center gap-1.5"
          >
            <span>Open Tour Planner ($0)</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Related links block */}
      <RelatedLinks currentPath="/touring-guide" onSelectTab={onSelectTab} />
    </div>
  );
}
