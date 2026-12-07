import React from "react";
import { Lock, Cookie, CheckCircle2, ExternalLink } from "lucide-react";
import AdSenseBanner from "./AdSenseBanner";
import { Breadcrumbs, RelatedLinks } from "./RelatedLinks";

interface PrivacyPolicyPageProps {
  onSelectTab: (tab: any, pushToHistory?: boolean) => void;
}

export default function PrivacyPolicyPage({ onSelectTab }: PrivacyPolicyPageProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-10 py-12 md:py-20 px-4 sm:px-6 lg:px-8 animate-fade-in" id="privacy-policy-view">
      <Breadcrumbs items={[{ label: "Privacy Policy", path: "/privacy-policy" }]} />

      {/* Header Banner */}
      <header className="bg-[#11161C] rounded-3xl border border-white/10 border-t-2 border-t-[#4ADE80] p-6 sm:p-10 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
          Legal &amp; Privacy Disclosures
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white tracking-tight">
          GigLizard Privacy Policy
        </h1>
        <p className="text-[16px] text-slate-300 leading-[1.6] max-w-[650px]">
          GigLizard is built by touring musicians for independent artists and venue operators. We are committed to transparency, data protection, and clear cookie disclosures.
        </p>
        <p className="text-xs text-slate-500 font-mono">
          Last updated: November 3, 2026 · Effective Date: January 1, 2026
        </p>
      </header>

      {/* Top AdSense Slot */}
      <AdSenseBanner slotId="privacy-top-banner" format="horizontal" />

      {/* Main Policy Content */}
      <article className="bg-[#11161C] rounded-3xl border border-white/10 p-6 sm:p-10 space-y-10 text-slate-300 text-sm leading-[1.65]">

        {/* Dedicated Section: Google AdSense & Third-Party Advertising */}
        <section className="bg-[#0B0E11] border border-amber-400/30 rounded-2xl p-6 sm:p-7 space-y-4" id="google-adsense-advertising">
          <div className="flex items-center gap-2.5 text-white font-display uppercase font-bold text-xl">
            <Cookie className="w-5 h-5 text-[#4ADE80] shrink-0" />
            <h2>Google AdSense &amp; Third-Party Advertising</h2>
          </div>

          <div className="space-y-3 text-slate-300">
            <p className="font-semibold text-white">
              Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to this website or other websites.
            </p>
            <p>
              Google's use of advertising cookies enables it and its partners to serve ads to users based on their visit to GigLizard and/or other sites on the Internet.
            </p>
          </div>

          <div className="p-4 bg-[#11161C] rounded-xl border border-white/10 space-y-2 text-xs text-slate-300">
            <p className="font-semibold text-white">How to Opt Out of Personalized Advertising:</p>
            <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
              <li>
                Users may opt out of personalized advertising by visiting{" "}
                <a
                  href="https://www.google.com/settings/ads"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline text-[#4ADE80] hover:text-[#5CE68F] inline-flex items-center gap-0.5"
                >
                  Google Ads Settings (https://www.google.com/settings/ads) <ExternalLink className="w-3 h-3" />
                </a>.
              </li>
              <li>
                Alternatively, users can opt out of a third-party vendor's use of cookies for personalized advertising by visiting{" "}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline text-[#4ADE80] hover:text-[#5CE68F] inline-flex items-center gap-0.5"
                >
                  www.aboutads.info <ExternalLink className="w-3 h-3" />
                </a>.
              </li>
            </ul>
          </div>

          <div className="p-4 bg-[#4ADE80]/10 rounded-xl border border-[#4ADE80]/25 text-xs space-y-1">
            <p className="font-semibold flex items-center gap-1.5 text-[#4ADE80]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Strict Protection of Personal &amp; Mobile SMS Data</span>
            </p>
            <p className="text-slate-300 leading-relaxed">
              We strictly reaffirm that no sensitive personal data, mobile phone numbers, or mobile SMS consent records are ever shared with third parties or advertisers for marketing or promotional purposes. All contact details and artist communications remain private and secure within GigLizard.
            </p>
          </div>
        </section>

        {/* 1. Information We Collect */}
        <section className="space-y-3" id="information-collected">
          <h2 className="font-display text-2xl font-bold uppercase text-white flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-lg bg-[#4ADE80] text-[#0B0E11] text-xs flex items-center justify-center font-bold">1</span>
            Information We Collect
          </h2>
          <p>
            When you register an account, claim a band listing, or submit a venue to GigLizard, we collect information you voluntarily provide:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-slate-300">
            <li><strong className="text-white">Account &amp; Contact Details:</strong> Name, band/act name, official contact email, city, state, and optional telephone numbers.</li>
            <li><strong className="text-white">Performance &amp; Production Specs:</strong> Stage plots, channel lists, instrumentation, input patch choices, and equipment rider configurations.</li>
            <li><strong className="text-white">Public Directory Information:</strong> Genres, social media handles, EPK links, and Bandcamp/music streaming links provided for show-swap discovery.</li>
            <li><strong className="text-white">Technical Log Data:</strong> IP addresses, browser user agent strings, and request timestamps used strictly for rate-limiting, bot mitigation, and anti-scraping defense.</li>
          </ul>
        </section>

        {/* 2. How We Protect Artist Data */}
        <section className="space-y-3" id="data-protection">
          <h2 className="font-display text-2xl font-bold uppercase text-white flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-lg bg-[#4ADE80] text-[#0B0E11] text-xs flex items-center justify-center font-bold">2</span>
            Data Privacy Commitment &amp; Anti-Scraping Defense
          </h2>
          <p>
            GigLizard strictly defends independent musician and venue data. We never sell, rent, or lease contact listings, booking emails, or private phone records to third-party data brokers or bulk marketing services.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-xs text-white">
                <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" />
                <span>No Data Brokering</span>
              </div>
              <p className="text-xs text-slate-400">
                We never monetize your personal contact information by selling leads to third parties.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-xs text-white">
                <Lock className="w-4 h-4 text-[#4ADE80]" />
                <span>Anti-Harvesting Shield</span>
              </div>
              <p className="text-xs text-slate-400">
                Touring band inboxes are protected behind authenticated subscriber sessions to block automated scraper bots.
              </p>
            </div>
          </div>
        </section>

        {/* 3. Payment Processing & Security */}
        <section className="space-y-3" id="payment-security">
          <h2 className="font-display text-2xl font-bold uppercase text-white flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-lg bg-[#4ADE80] text-[#0B0E11] text-xs flex items-center justify-center font-bold">3</span>
            Payment Processing &amp; Financial Security
          </h2>
          <p>
            All paid memberships ($9.99/mo band &amp; college radio directory access) are processed securely via standard 256-bit encrypted PayPal checkout pipelines.
          </p>
          <p className="text-xs text-slate-400">
            GigLizard never handles, transmits, or stores credit card numbers, CVV codes, or bank account credentials on our servers. All transactions are covered by our 7-day 100% money-back satisfaction guarantee.
          </p>
        </section>

        {/* 4. Analytics & Tracking */}
        <section className="space-y-3" id="analytics-cookies">
          <h2 className="font-display text-2xl font-bold uppercase text-white flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-lg bg-[#4ADE80] text-[#0B0E11] text-xs flex items-center justify-center font-bold">4</span>
            Analytics &amp; Usage Measurement
          </h2>
          <p>
            We use privacy-friendly analytics services to monitor platform health, active users, tool performance, and error diagnostics. This aggregated telemetry helps us optimize stage plot PDF export rendering and directory search speeds without tracking user activity across external websites.
          </p>
        </section>

        {/* 5. Contact Information & Privacy Officer */}
        <section className="pt-6 border-t border-white/[0.08] space-y-3" id="contact-privacy">
          <h2 className="font-display text-xl font-bold uppercase text-white">Questions or Data Removal Requests</h2>
          <p className="text-xs text-slate-400">
            If you wish to update, modify, or remove your band or venue listing from GigLizard, or if you have any questions regarding this Privacy Policy, please contact our team directly:
          </p>
          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 text-xs space-y-1">
            <p className="font-semibold text-white">GigLizard Data Privacy Team</p>
            <p className="text-slate-300">Email: <a href="mailto:giglizard.us@gmail.com" className="text-[#4ADE80] hover:underline font-semibold">giglizard.us@gmail.com</a></p>
            <p className="text-slate-500">Portland, Oregon · Built by Little Rusty</p>
          </div>
        </section>
      </article>

      {/* Bottom AdSense Slot */}
      <AdSenseBanner slotId="privacy-bottom-banner" format="auto" />

      <RelatedLinks currentPath="/privacy-policy" onSelectTab={onSelectTab} />
    </div>
  );
}
