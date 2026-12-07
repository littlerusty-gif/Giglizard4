import React from "react";
import {
  Sliders, FileText, Image, Compass, ArrowRight,
  CheckCircle2
} from "lucide-react";
import {
  StagePlotScreenshot,
  TechRiderScreenshot,
  PosterScreenshot,
  TourPlannerScreenshot
} from "./ProductPreviews";
import { Breadcrumbs, RelatedLinks } from "./RelatedLinks";

interface FeaturesPageProps {
  onSelectTab: (tab: any) => void;
}

export default function FeaturesPage({ onSelectTab }: FeaturesPageProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-20 animate-fade-in" id="features-page-root">
      <Breadcrumbs items={[{ label: "Features", path: "/features" }]} />

      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
          Free Production &amp; Routing Suite
        </p>
        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold uppercase text-white tracking-tight leading-[1.05]">
          Book the Gig. Route the Van.<br />
          <span className="text-[#4ADE80]">Show Up Looking Pro.</span>
        </h1>
        <p className="text-[17px] leading-[1.6] text-slate-400 max-w-[650px] mx-auto">
          GigLizard gives touring independent bands a complete free production toolkit: an interactive stage plot designer, channel patch tech rider builder, gig poster studio, gas-calculating Tour Planner, and nationwide venue directory—from finding the stage to advancing soundcheck.
        </p>
      </div>

      {/* Feature 1: Stage Plot Designer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center bg-[#11161C] rounded-3xl border border-white/10 border-t-2 border-t-[#4ADE80] p-6 md:p-10">
        <div className="space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80] inline-flex items-center gap-2">
            <Sliders className="w-3.5 h-3.5" />
            <span>Stage Plot Canvas</span>
          </p>
          <h2 className="font-display text-2xl md:text-3xl font-bold uppercase text-white tracking-tight">
            Interactive Drag-and-Drop Stage Plot Designer
          </h2>
          <p className="text-[15px] leading-[1.6] text-slate-300">
            Never show up with a messy hand-drawn napkin again. Map your band's complete stage arrangement—drum kit pieces, guitar amp stacks, bass direct boxes, keyboard modules, monitor wedges, and vocal boom mics.
          </p>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span>Full mobile &amp; touch-optimized drag positioning</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span>Label stage left/right monitor mixes for house crews</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span>1-Click instant PNG, PDF, or shareable link export</span>
            </li>
          </ul>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onSelectTab("plot")}
              className="px-6 py-3 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm rounded-full cursor-pointer transition-colors inline-flex items-center gap-2"
            >
              <span>Launch Stage Plot Designer</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div>
          <StagePlotScreenshot className="rounded-2xl border border-white/10" />
        </div>
      </div>

      {/* Feature 2: Tech Rider Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center bg-[#11161C] rounded-3xl border border-white/10 p-6 md:p-10">
        <div className="order-2 lg:order-1">
          <TechRiderScreenshot className="rounded-2xl border border-white/10" />
        </div>
        <div className="space-y-5 order-1 lg:order-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80] inline-flex items-center gap-2">
            <FileText className="w-3.5 h-3.5" />
            <span>Stage Audio Specs</span>
          </p>
          <h2 className="font-display text-2xl md:text-3xl font-bold uppercase text-white tracking-tight">
            Beginner-Friendly Tech Rider &amp; Channel Patch List
          </h2>
          <p className="text-[15px] leading-[1.6] text-slate-300">
            Give the venue's front-of-house crew exactly what they need before line check. Formatted input channels, mic choices (SM58, Beta 52, SM57), +48V phantom power switches, DI needs, and monitor mix notes.
          </p>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span>Standardized tables and printable PDF layouts</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span>Pre-populated channel templates for rock, punk, acoustic, synth</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span>Hospitality rider, power needs, and green room requests</span>
            </li>
          </ul>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onSelectTab("rider")}
              className="px-6 py-3 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm rounded-full cursor-pointer transition-colors inline-flex items-center gap-2"
            >
              <span>Build Your Tech Rider</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Feature 3: Smart Tour Planner & Route Optimizer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center bg-[#11161C] rounded-3xl border border-white/10 p-6 md:p-10">
        <div className="space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80] inline-flex items-center gap-2">
            <Compass className="w-3.5 h-3.5" />
            <span>Tour Routing &amp; Logistics</span>
          </p>
          <h2 className="font-display text-2xl md:text-3xl font-bold uppercase text-white tracking-tight">
            Tour Planner with Maps &amp; Van Gas Budget
          </h2>
          <p className="text-[15px] leading-[1.6] text-slate-300">
            Stop guessing if a drive between stops is realistic. Input your tour stops to calculate exact driving miles, highway hours, van fuel costs, corridor lodging, and discover open stages along your driving route.
          </p>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span>Interactive corridor mapping and mileage estimates</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span>Hold / Pencil / Confirm booking tracking statuses</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span>Band-friendly lodging and trailer parking recommendations</span>
            </li>
          </ul>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onSelectTab("tour")}
              className="px-6 py-3 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm rounded-full cursor-pointer transition-colors inline-flex items-center gap-2"
            >
              <span>Open Tour Planner</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div>
          <TourPlannerScreenshot className="rounded-2xl border border-white/10" />
        </div>
      </div>

      {/* Feature 4: Concert Poster Designer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center bg-[#11161C] rounded-3xl border border-white/10 p-6 md:p-10">
        <div className="order-2 lg:order-1">
          <PosterScreenshot className="rounded-2xl border border-white/10" />
        </div>
        <div className="space-y-5 order-1 lg:order-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80] inline-flex items-center gap-2">
            <Image className="w-3.5 h-3.5" />
            <span>Flyer &amp; Social Asset Maker</span>
          </p>
          <h2 className="font-display text-2xl md:text-3xl font-bold uppercase text-white tracking-tight">
            Retro Gig Flyer &amp; Concert Poster Studio
          </h2>
          <p className="text-[15px] leading-[1.6] text-slate-300">
            Create vintage screen-print, halftone, grunge, and neon concert flyers in minutes. Automatically fills in your tour dates, door times, ticket stamps, 21+ notices, and stage addresses.
          </p>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span>High-resolution print export (11x17 and standard flyers)</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span>Optimized Instagram Stories &amp; square feed dimensions</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span>Fast concert tagline and layout presets</span>
            </li>
          </ul>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onSelectTab("poster")}
              className="px-6 py-3 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm rounded-full cursor-pointer transition-colors inline-flex items-center gap-2"
            >
              <span>Design Concert Flyer</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Related links block */}
      <RelatedLinks currentPath="/features" onSelectTab={onSelectTab} />
    </div>
  );
}
