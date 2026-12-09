import React, { useState } from "react";
import {
  Building, Users, Check, CreditCard, ShieldCheck, CheckCircle2,
  ChevronDown, ChevronUp, ArrowRight, Scale, BarChart3, X, Tag, ExternalLink
} from "lucide-react";
import { UserAccount } from "../types";
import SatisfactionGuaranteeModal from "./SatisfactionGuaranteeModal";
import { useDirectoryCounts } from "../utils/directoryCounts";
import { Breadcrumbs, RelatedLinks } from "./RelatedLinks";

interface PricingPageProps {
  currentAccount: UserAccount | null;
  onSelectTab: (tab: any) => void;
  onSelectVsSlug?: (slug: string) => void;
  onOpenCheckout: () => void;
  onOpenRegister: () => void;
}

interface FaqItem {
  q: string;
  a: (onSelectTab: (tab: any) => void) => React.ReactNode;
}

const getPricingFaqs = (venueCountStr: string, bandCountStr: string): FaqItem[] => [
  {
    q: "How often are venue booking emails and contacts verified?",
    a: (onSelectTab) => (
      <span>
        Every venue listing in our {venueCountStr} directory (alongside {bandCountStr} touring acts) is curated and verified by human moderators who corroborate live booking addresses with official venue websites, talent buyer submission channels, and past touring itineraries. When a stage changes management or emails bounce, our audit flags it immediately for verification. You can inspect recent updates and turnaround times in our{" "}
        <button
          type="button"
          onClick={() => onSelectTab("verification")}
          className="text-[#4ADE80] font-semibold underline hover:text-[#6EE7B7] cursor-pointer"
        >
          live Verification Log (/verification)
        </button>.
      </span>
    )
  },
  {
    q: "How are bands added to the co-bill directory?",
    a: () => (
      <span>
        Active bands register directly or claim their profile with their official booking contact, hometown, genres, and EPK/music links. Each profile is scanned for spam to ensure genuine touring artists seeking co-bills and shared shows across the Lower 48.
      </span>
    )
  },
  {
    q: "What happens if a booking contact bounces or changes?",
    a: (onSelectTab) => (
      <span>
        We maintain an active moderation queue. If you ever encounter an invalid email, click &lsquo;Report Contact&rsquo; on the listing or submit a report through our contact form. We investigate within 24 hours, update the verified booker address, and notify you directly. Check our{" "}
        <button
          type="button"
          onClick={() => onSelectTab("verification")}
          className="text-[#4ADE80] font-semibold underline hover:text-[#6EE7B7] cursor-pointer"
        >
          Verification turnaround metrics
        </button>{" "}
        to see recently updated stages.
      </span>
    )
  },
  {
    q: "How does billing and renewal work for the $9.99/mo pass?",
    a: () => (
      <span>
        Your $9.99/mo pass unlocks direct band and college radio contacts. Auto-renewal is checked by default at checkout for uninterrupted tour outreach, and you can toggle it off before paying or cancel anytime in Account Settings with zero annual lock-in.
      </span>
    )
  },
  {
    q: "What is the 100% Artist Satisfaction Guarantee?",
    a: () => (
      <span>
        We offer a 7-day hassle-free money-back refund. If you purchase a $9.99/mo pass and cannot find active bands or bookable venues along your route, simply submit a request through our contact web form within 7 days for an immediate 100% refund.
      </span>
    )
  },
  {
    q: "Why are venue listings 100% free while band contacts require a $9.99/mo pass?",
    a: () => (
      <span>
        We believe independent artists should never pay a toll to discover live music stages. Band booking emails, however, are shielded behind human authentication and an affordable $9.99/mo pass to protect musician inboxes from commercial web scrapers and automated marketing bots.
      </span>
    )
  }
];

export default function PricingPage({
  currentAccount,
  onSelectTab,
  onSelectVsSlug,
  onOpenCheckout,
  onOpenRegister
}: PricingPageProps) {
  const { venueCountStr, bandCountStr } = useDirectoryCounts();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [showGuaranteeModal, setShowGuaranteeModal] = useState(false);
  const faqs = getPricingFaqs(venueCountStr, bandCountStr);

  return (
    <div className="max-w-5xl mx-auto space-y-16 animate-fade-in" id="pricing-page-root">
      <div>
        <Breadcrumbs items={[{ label: "Pricing & Tiers", path: "/pricing" }]} />

        {/* Header */}
        <header className="text-center max-w-3xl mx-auto space-y-5 pt-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            Transparent Pricing · Cancel Anytime
          </p>
          <h1 className="font-display uppercase font-bold text-4xl sm:text-5xl md:text-6xl tracking-tight text-white leading-[1.05]">
            Free for Bands,{" "}
            <span className="text-[#4ADE80]">$9.99/mo</span> Band &amp; Radio Contacts
          </h1>
          <p className="text-[17px] leading-[1.6] text-slate-300 max-w-[650px] mx-auto">
            Every venue email and touring tool is 100% free forever. Add an optional $9.99/mo pass when you want direct touring band and college radio contacts—toggle auto-renewal at checkout or cancel anytime.
          </p>

          {/* Clean Verification & Trust Row */}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-2 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => onSelectTab("verification")}
              className="font-mono font-semibold text-[#4ADE80] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
              title="Inspect GigLizard's dated directory verification audit log"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Directory Freshness Verified • Oct 2026</span>
            </button>
            <span className="text-slate-700" aria-hidden="true">·</span>
            <a
              href="https://www.trustpilot.com/review/giglizard.us"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-white inline-flex items-center gap-1 transition-colors"
              title="View or leave a review on GigLizard's Trustpilot profile"
            >
              <span>Trustpilot Profile</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-700" aria-hidden="true">·</span>
            <span className="text-slate-300 font-medium">
              Save 70%+ vs $33/mo Competitors
            </span>
          </div>
        </header>
      </div>

      {/* Two-Tier Comparison Matrix */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Tier 1: Free Forever */}
        <div className="bg-[#11161C] border border-white/10 rounded-2xl p-8 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div className="space-y-2 pb-6 border-b border-white/[0.08]">
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 flex items-center gap-2">
                <Building className="w-4 h-4 text-[#4ADE80]" />
                <span>Free Core Tier</span>
              </p>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-5xl font-bold text-white tabular-nums">$0</span>
                <span className="text-sm text-slate-400">/ forever</span>
              </div>
              <p className="text-sm text-slate-400">
                No credit card required. Start booking immediately.
              </p>
            </div>

            <ul className="space-y-3.5 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                <span><strong className="text-white">{venueCountStr} Independent Venues:</strong> Browse Lower 48 live stages with addresses and direct booking emails for free.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                <span><strong className="text-white">Tour Planner:</strong> Route calculation, drive times, corridor cities, and van gas budgets.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                <span><strong className="text-white">Stage Plot Maker:</strong> Drag-and-drop gear layout canvas with instant PNG/PDF export.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                <span><strong className="text-white">Tech Rider Builder:</strong> Formatted soundboard patch list, mic choices, and +48V notes.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                <span><strong className="text-white">Concert Poster Studio:</strong> Print-ready halftone flyers and social gig graphics.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                <span><strong className="text-white">Public Directory Listing:</strong> Register your band, venue, or promoter roster for free.</span>
              </li>
            </ul>
          </div>

          <div className="pt-4 border-t border-white/[0.08] space-y-3">
            <button
              type="button"
              onClick={() => onSelectTab("venues")}
              className="w-full py-3.5 px-6 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/15 text-white font-bold text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <span>Browse Venues Free</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <p className="text-xs text-slate-400 text-center">
              Free forever · No credit card needed
            </p>
          </div>
        </div>

        {/* Tier 2: $9.99/mo Band & Radio Pass */}
        <div className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] rounded-2xl p-8 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div className="space-y-2 pb-6 border-b border-white/[0.08]">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#4ADE80] flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>Band &amp; Radio Contacts Pass</span>
              </p>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-5xl font-bold text-white tabular-nums">$9.99</span>
                <span className="text-sm text-slate-400">/mo</span>
              </div>
              <p className="text-xs font-mono text-slate-400">
                +$0.84 processor fee = $10.83 total · Cancel anytime
              </p>
            </div>

            <ul className="space-y-3.5 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                <span><strong className="text-white">{bandCountStr} Verified Touring Bands:</strong> Unmask direct booking emails, manager contacts, EPKs, and listen links.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                <span><strong className="text-white">522+ College Radio Stations:</strong> Direct music director emails, submission portals, and phone lines.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                <span><strong className="text-white">Co-Bill &amp; Show Swaps:</strong> Find compatible local acts across all 48 lower states + DC.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                <span><strong className="text-white">Flexible Monthly Control:</strong> Toggle auto-renewal at checkout or cancel in one click in Account Settings.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                <span><strong className="text-white">Instant Activation:</strong> Contacts unlock immediately upon checkout with zero delay.</span>
              </li>
            </ul>
          </div>

          <div className="space-y-4 pt-4 border-t border-white/[0.08]">
            <div className="p-3.5 bg-[#0B0E11] rounded-xl border border-white/10 text-xs text-slate-300 flex items-start gap-2.5">
              <Tag className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Use code{" "}
                <code className="px-1.5 py-0.5 rounded bg-white/10 font-mono font-bold text-[#4ADE80]">
                  COBILL20
                </code>{" "}
                at checkout for 20% off ($7.99/mo).
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (currentAccount) {
                  onOpenCheckout();
                } else {
                  onOpenRegister();
                }
              }}
              className="w-full py-3.5 px-6 rounded-xl bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <CreditCard className="w-4 h-4" />
              <span>Unlock Pass ($9.99/mo)</span>
            </button>

            <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
              <span className="inline-flex items-center gap-1.5 text-[#4ADE80] font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>7-Day Money-Back Guarantee</span>
              </span>
              <button
                type="button"
                onClick={() => setShowGuaranteeModal(true)}
                className="text-slate-300 hover:text-white underline font-medium cursor-pointer"
              >
                Guarantee Details →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Competitive Price Benchmark */}
      <section className="pt-10 border-t border-white/[0.07] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80] flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" />
              <span>Competitive Price Benchmark</span>
            </p>
            <h2 className="font-display uppercase font-bold text-3xl sm:text-4xl tracking-tight text-white">
              How GigLizard Compares on Price
            </h2>
            <p className="text-sm text-slate-400">
              The only sub-$10 self-serve touring toolkit for independent bands.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab("compare")}
            className="px-4 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] text-white font-semibold text-xs rounded-xl border border-white/15 transition-colors inline-flex items-center gap-2 shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>Full 5-Platform Matrix</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          <div className="p-5 bg-[#11161C] rounded-2xl border border-white/10 border-t-2 border-t-[#4ADE80] space-y-2 flex flex-col justify-between">
            <div className="space-y-2">
              <span className="font-bold text-[#4ADE80] uppercase tracking-wider text-[11px] block">GigLizard</span>
              <p className="font-display text-2xl font-bold text-white tabular-nums">
                $9.99 <span className="text-xs font-sans font-normal text-slate-400">/mo</span>
              </p>
              <p className="text-slate-400 leading-relaxed">
                Free venue discovery &amp; stage tools forever. Cancel-anytime monthly pass.
              </p>
            </div>
            <span className="text-[11px] font-semibold text-[#4ADE80] pt-2">7-day money-back guarantee</span>
          </div>

          {[
            {
              name: "Sonicbids",
              slug: "giglizard-vs-sonicbids",
              price: "$19.99–$34.99",
              unit: "/mo",
              note: "Paywalls gig search itself. $240+/yr recurring. No stage plot canvas."
            },
            {
              name: "Gigwell",
              slug: "giglizard-vs-gigwell",
              price: "From $33",
              unit: "/mo ($396/yr)",
              note: "Billed strictly annually. Built for agency contracts, not DIY bands."
            },
            {
              name: "Prism.fm",
              slug: "giglizard-vs-prism-fm",
              price: "Demo Only",
              unit: "($1,000s/yr)",
              note: "Enterprise sales-led for venue box offices. No free band tools."
            },
            {
              name: "MRC Gig Map",
              slug: "giglizard-vs-mrc-gig-map",
              price: "Paid Map",
              unit: "membership",
              note: "Map-only directory. No free tier, co-bill bands, or stage plot suite."
            }
          ].map((rival) => (
            <a
              key={rival.slug}
              href={`/vs/${rival.slug}`}
              onClick={(e) => {
                if (onSelectVsSlug) {
                  e.preventDefault();
                  onSelectVsSlug(rival.slug);
                }
              }}
              className="p-5 bg-[#11161C] hover:border-[#4ADE80]/40 rounded-2xl border border-white/10 space-y-2 flex flex-col justify-between transition-colors group"
            >
              <div className="space-y-2">
                <span className="font-semibold text-slate-300 uppercase tracking-wider text-[11px] block">
                  {rival.name}
                </span>
                <p className="font-display text-2xl font-bold text-rose-400 tabular-nums">
                  {rival.price} <span className="text-[11px] font-sans font-normal text-slate-400">{rival.unit}</span>
                </p>
                <p className="text-slate-400 leading-relaxed">{rival.note}</p>
              </div>
              <span className="text-[11px] font-semibold text-slate-300 group-hover:text-[#4ADE80] pt-2 inline-flex items-center gap-1 transition-colors">
                GigLizard vs {rival.name} →
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* Honest Scope Fit */}
      <section className="pt-10 border-t border-white/[0.07] space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            Scope Honesty
          </p>
          <h2 className="font-display uppercase font-bold text-3xl tracking-tight text-white">
            Who GigLizard Is (and Is Not) For
          </h2>
          <p className="text-sm text-slate-400 max-w-[650px]">
            We built this toolkit for a specific audience. Being clear on who we serve saves everyone time.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="p-6 bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] rounded-2xl space-y-3">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Check className="w-4 h-4 text-[#4ADE80]" />
              <span>Built Exactly For</span>
            </h3>
            <ul className="space-y-2 text-slate-300 leading-relaxed">
              <li>• Independent touring bands routing regional stage &amp; hall runs (50–1,500 cap).</li>
              <li>• Self-managed DIY original acts looking to co-bill and trade shows in new cities.</li>
              <li>• Indie musicians who refuse to pay $240+/year subscriptions just to browse stages.</li>
              <li>• Working bands who need fast, zero-fuss PDF stage plots and input lists.</li>
            </ul>
          </div>

          <div className="p-6 bg-[#11161C] border border-white/10 rounded-2xl space-y-3">
            <h3 className="font-bold text-white flex items-center gap-2">
              <X className="w-4 h-4 text-rose-400" />
              <span>Not Built For</span>
            </h3>
            <ul className="space-y-2 text-slate-400 leading-relaxed">
              <li>• Arena/stadium acts with full agency representation (CAA, WME, Wasserman).</li>
              <li>• Wedding or corporate cover bands seeking banquet agency rosters.</li>
              <li>• Automated spammers seeking high-volume bulk email export lists.</li>
              <li>• Multi-agent enterprise agencies needing contract accounting software.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Checkout Security Strip */}
      <section className="bg-[#11161C] border border-white/10 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-5">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/10 border border-[#4ADE80]/25 text-[#4ADE80] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-white">Bank-Grade 256-Bit SSL Checkout</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Encrypted merchant pipeline via PayPal &amp; Stripe. Zero card credentials stored on our servers.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
          <span>Visa</span>
          <span className="text-slate-700">·</span>
          <span>Mastercard</span>
          <span className="text-slate-700">·</span>
          <span>Amex</span>
          <span className="text-slate-700">·</span>
          <span>PayPal</span>
          <span className="text-slate-700">·</span>
          <span>Apple Pay</span>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="max-w-3xl mx-auto space-y-6 pt-6" id="pricing-faq">
        <div className="text-center space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            Verification &amp; Billing FAQ
          </p>
          <h2 className="font-display uppercase font-bold text-3xl sm:text-4xl tracking-tight text-white">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-slate-400 max-w-lg mx-auto">
            Everything you need to know about directory verification, monthly billing, and our 7-day refund guarantee.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="bg-[#11161C] rounded-xl border border-white/10 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm text-white hover:text-[#4ADE80] cursor-pointer transition-colors"
                >
                  <span>{faq.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#4ADE80] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-slate-400 leading-[1.6] border-t border-white/[0.06] pt-3">
                    {faq.a(onSelectTab)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <RelatedLinks currentPath="/pricing" onSelectTab={onSelectTab} />

      <SatisfactionGuaranteeModal
        isOpen={showGuaranteeModal}
        onClose={() => setShowGuaranteeModal(false)}
        onOpenCheckout={onOpenCheckout}
      />
    </div>
  );
}
