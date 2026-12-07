import React, { useEffect } from "react";
import {
  X, Shield, Scale, FileText, Lock, CheckCircle2, Sparkles, Ban
} from "lucide-react";

interface TermsOfServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function TermsOfServiceModal({ isOpen, onClose }: TermsOfServiceModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0E11]/85 backdrop-blur-sm animate-fade-in"
      id="terms-of-service-modal-overlay"
      onClick={onClose}
    >
      <div
        className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] text-slate-100 rounded-2xl md:rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden"
        id="terms-of-service-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-modal-title"
      >
        <div className="flex items-center justify-between p-5 md:p-6 border-b border-white/10 bg-[#0B0E11] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/10 border border-[#4ADE80]/30 text-[#4ADE80] flex items-center justify-center flex-shrink-0">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl md:text-2xl font-bold uppercase text-white tracking-tight" id="terms-modal-title">
                GigLizard Terms of Service
              </h2>
              <p className="text-xs text-slate-400">
                Effective 2026 · Legal Agreement &amp; Platform Usage Guidelines
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-full transition-all cursor-pointer"
            aria-label="Close Terms of Service"
            id="btn-close-terms-modal-top"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 md:p-6 overflow-y-auto space-y-6 text-xs text-slate-300 leading-relaxed">
          <div className="bg-[#0B0E11] border border-white/10 rounded-xl p-4 text-slate-300">
            <p className="font-semibold text-white mb-1">Welcome to GigLizard.</p>
            <p>
              By accessing or using the GigLizard platform, mobile web services, or booking exchange utilities, you agree to be bound by the following Terms of Service. If you do not agree to these terms, please do not use the platform.
            </p>
          </div>

          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-display font-bold text-[#4ADE80] uppercase tracking-wide">
              <Sparkles className="w-4 h-4 flex-shrink-0" />
              <h3>1. Proprietary Platform &amp; Intellectual Property</h3>
            </div>
            <p>
              All software, source algorithms, design interfaces, stage plotting mechanics, export templates, and digital toolsets accessible through GigLizard—including, without limitation, the <strong className="text-white">Interactive Stage Plot Designer</strong>, the <strong className="text-white">Dynamic Tech Rider Builder</strong>, the <strong className="text-white">High-Resolution Concert Poster Designer</strong>, and the <strong className="text-white">Smart Tour Planner &amp; Routing Engine</strong>—are the exclusive intellectual property of GigLizard and protected under international copyright, trademark, and intellectual property statutes.
            </p>
            <p>
              Our compiled database structures, curated venue specifications, technical specifications, and proprietary rating algorithms are strictly trade dress and assets of GigLizard. Users are granted a revocable, non-exclusive, non-transferable license to generate and export stage documents solely for their own legitimate touring and performance coordination. Reverse engineering, decompiling, framing, white-labeling, or distributing the software architecture is expressly prohibited.
            </p>
          </section>

          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-display font-bold text-rose-400 uppercase tracking-wide">
              <Ban className="w-4 h-4 flex-shrink-0" />
              <h3>2. Anti-Scraping &amp; Data Protection Safeguards</h3>
            </div>
            <p>
              GigLizard maintains active anti-scraping defenses and strict data protection barriers to protect independent bands, booking agents, promoters, and live music stages from mass solicitation, spam bots, and malicious automated harvesting.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
              <li>
                <strong className="text-white">Automated Scraping Prohibition:</strong> The use of automated scripts, crawlers, web scrapers, headless browsers, cURL bots, AI model scrapers, or third-party extraction tools to systematically harvest band profiles, email addresses, phone numbers, venue contacts, or technical riders is strictly forbidden.
              </li>
              <li>
                <strong className="text-white">Commercial Resale &amp; Bulk Mining:</strong> You may not harvest, aggregate, sell, license, or publish any contact directories, booking addresses, or proprietary listings obtained from GigLizard.
              </li>
              <li>
                <strong className="text-white">Violation &amp; Termination:</strong> Any detected automated harvesting or unauthorized scraping attempts will trigger immediate IP bans, instant revocation of any subscription access without refund, and potential legal remedies under the Computer Fraud and Abuse Act (CFAA) and applicable civil laws.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-display font-bold text-[#4ADE80] uppercase tracking-wide">
              <Lock className="w-4 h-4 flex-shrink-0" />
              <h3>3. User Accounts, Security &amp; $9.99/mo Contact Access</h3>
            </div>
            <p>
              When creating an account on GigLizard as an Artist, Venue Operator, or Promoter, you are responsible for maintaining the confidentiality of your login credentials and password. You agree to notify us immediately of any unauthorized use of your account.
            </p>
            <p>
              <strong className="text-white">Monthly Contact Access ($9.99/mo):</strong> Access to unmasked band booking emails, electronic press kits, and college radio music director contacts requires an active $9.99/mo subscription. This access is personal to the registered subscriber. Sharing account credentials, distributing unmasked databases, or reselling contact access to third parties is grounds for immediate, permanent account termination.
            </p>
            <p>
              <strong className="text-white">Verification &amp; Community Standards:</strong> GigLizard reserves the right to review, sanitize, or suspend accounts that provide fraudulent booking information, misrepresent band affiliations, or engage in unsolicited email marketing or abusive communications.
            </p>
          </section>

          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-display font-bold text-[#4ADE80] uppercase tracking-wide">
              <Shield className="w-4 h-4 flex-shrink-0" />
              <h3>4. Limitation of Liability &amp; Independent Booking Disclaimer</h3>
            </div>
            <p>
              GigLizard provides an independent planning workspace and communications directory designed to facilitate DIY show booking, technical communication, and tour routing. GigLizard is <strong className="text-white">not</strong> a talent agency, booking promoter, venue owner, or employer:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
              <li>
                <strong className="text-white">Independent Transactions:</strong> All gig bookings, door splits, guarantees, contract agreements, hospitality arrangements, and performance agreements are entered into solely and independently between performers and venues.
              </li>
              <li>
                <strong className="text-white">No Guarantee of Gigs or Revenue:</strong> We make no representations or guarantees that using the directory or software tools will result in confirmed gigs, ticket sales, or performance compensation.
              </li>
              <li>
                <strong className="text-white">Disputes &amp; Damages:</strong> GigLizard disclaims all liability for gig cancellations, weather interruptions, payment disputes, non-payment by venues or performers, equipment loss or damage, personal injury, or breach of performance contracts occurring at any venue.
              </li>
              <li>
                <strong className="text-white">Venue Specifications:</strong> While we strive for accuracy, venue capacities, sound system specs (PAs, lighting), and age restrictions are subject to change by venue management. Artists must confirm critical technical rider needs directly with venue promoters.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-display font-bold text-slate-200 uppercase tracking-wide">
              <FileText className="w-4 h-4 flex-shrink-0" />
              <h3>5. Amendments &amp; Governing Law</h3>
            </div>
            <p>
              GigLizard reserves the right to update or modify these Terms of Service at any time. Material changes will be noted with an updated effective date. Continued use of the platform after modifications constitutes binding acceptance of the updated terms. These terms are governed by the laws of the United States and the State of Washington.
            </p>
          </section>

          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 text-slate-400 text-[11px]">
            For legal inquiries, copyright concerns, or permissions, contact our administration team via our support web form.
          </div>
        </div>

        <div className="p-4 md:p-5 border-t border-white/10 bg-[#0B0E11] flex flex-col sm:flex-row items-center justify-between gap-3 flex-shrink-0">
          <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#4ADE80] flex-shrink-0" />
            <span>© 2026 GigLizard. All rights reserved.</span>
          </span>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-6 py-2.5 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-xs rounded-full transition-all cursor-pointer flex items-center justify-center gap-2"
              id="btn-agree-terms-modal"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>I Understand &amp; Agree</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
