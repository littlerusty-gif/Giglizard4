import React, { useState, useEffect } from "react";
import { ShieldCheck, Lock, X, ExternalLink } from "lucide-react";
import ContactModal from "./ContactModal";
import BrandMark from "./BrandMark";

interface FooterProps {
  onOpenTerms: () => void;
  onOpenSecurity?: () => void;
  onOpenContact?: () => void;
  onOpenAbout?: () => void;
  onOpenGuarantee?: () => void;
  onOpenPricing?: () => void;
  onOpenCompare?: () => void;
  onOpenFeatures?: () => void;
  onOpenGuide?: () => void;
  onOpenChangelog?: () => void;
  onOpenCustomers?: () => void;
  onOpenFaq?: () => void;
  onOpenVerification?: () => void;
  onOpenPrivacy?: () => void;
  onOpenContactPage?: () => void;
  onOpenBlog?: () => void;
  onOpenCollegeRadio?: () => void;
  onOpenVenues?: () => void;
  onOpenBands?: () => void;
  onOpenPlot?: () => void;
  onOpenRider?: () => void;
  onOpenPoster?: () => void;
  onOpenTour?: () => void;
  onOpenArticles?: () => void;
  onOpenVsSlug?: (slug: string) => void;
  onOpenVenuePath?: (path: string) => void;
  onOpenSignIn?: (role?: "Band" | "Venue" | "Sound Engineer" | "Guest") => void;
  userEmail?: string;
  userName?: string;
}

const POPULAR_CIRCUITS = [
  { label: "Austin", href: "/venues/austin-tx" },
  { label: "Seattle", href: "/venues/seattle-wa" },
  { label: "Portland", href: "/venues/portland-or" },
  { label: "Chicago", href: "/venues/chicago-il" },
  { label: "Nashville", href: "/venues/nashville-tn" },
  { label: "Los Angeles", href: "/venues/los-angeles-ca" },
  { label: "New York", href: "/venues/new-york-ny" },
  { label: "Brooklyn", href: "/venues/brooklyn-ny" },
  { label: "Philadelphia", href: "/venues/philadelphia-pa" },
  { label: "Boston", href: "/venues/boston-ma" },
  { label: "Atlanta", href: "/venues/atlanta-ga" },
  { label: "Denver", href: "/venues/denver-co" },
  { label: "Rock Stages", href: "/venues/rock" },
  { label: "Punk Basements", href: "/venues/punk" },
  { label: "Indie Rooms", href: "/venues/indie" },
];

const VS_COMPARISONS = [
  { label: "GigLizard vs Sonicbids", slug: "giglizard-vs-sonicbids" },
  { label: "GigLizard vs Gigwell", slug: "giglizard-vs-gigwell" },
  { label: "GigLizard vs Prism.fm", slug: "giglizard-vs-prism-fm" },
  { label: "GigLizard vs MRC Gig Map", slug: "giglizard-vs-mrc-gig-map" },
];

export default function Footer({
  onOpenTerms,
  onOpenSecurity,
  onOpenContact,
  onOpenAbout,
  onOpenGuarantee,
  onOpenPricing,
  onOpenCompare,
  onOpenFeatures,
  onOpenGuide,
  onOpenChangelog,
  onOpenCustomers,
  onOpenFaq,
  onOpenVerification,
  onOpenPrivacy,
  onOpenContactPage,
  onOpenBlog,
  onOpenCollegeRadio,
  onOpenVenues,
  onOpenBands,
  onOpenPlot,
  onOpenRider,
  onOpenPoster,
  onOpenTour,
  onOpenArticles,
  onOpenVsSlug,
  onOpenVenuePath,
  onOpenSignIn,
  userEmail,
  userName
}: FooterProps) {
  const [showPrivacyNotice, setShowPrivacyNotice] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);

  useEffect(() => {
    const handleOpen = () => setShowContactModal(true);
    window.addEventListener("open-contact-modal", handleOpen);
    return () => window.removeEventListener("open-contact-modal", handleOpen);
  }, []);

  const handleOpenContact = () => {
    if (onOpenContactPage) {
      onOpenContactPage();
    } else if (onOpenContact) {
      onOpenContact();
    } else {
      setShowContactModal(true);
    }
  };

  const handleCircuitClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (onOpenVenuePath) {
      e.preventDefault();
      onOpenVenuePath(href);
    }
  };

  return (
    <>
      <footer
        className="border-t border-white/10 bg-[#0B0E11] text-slate-400 pt-16 pb-24 md:pb-12 px-4 sm:px-6 lg:px-8"
        id="main-footer"
      >
        <div className="max-w-7xl mx-auto space-y-12">
          {/* Top Brand & Verification Row */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-10 border-b border-white/[0.08]">
            <div className="space-y-2 max-w-md">
              <div className="flex items-center">
                <BrandMark size="sm" />
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                Nationwide DIY touring &amp; stage directory across the Lower 48. Built by Little Rusty in Portland, OR.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
              <a
                href="/verification"
                onClick={(e) => {
                  if (onOpenVerification) {
                    e.preventDefault();
                    onOpenVerification();
                  }
                }}
                className="inline-flex items-center gap-1.5 text-[#4ADE80] hover:text-[#6EE7B7] font-mono font-semibold transition-colors"
                title="Inspect GigLizard's dated directory verification audit log"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Directory Freshness Verified • Oct 2026</span>
              </a>
              <span className="text-slate-700" aria-hidden="true">·</span>
              <a
                href="https://www.trustpilot.com/review/giglizard.us"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-slate-300 hover:text-white transition-colors"
                title="Leave or view reviews on GigLizard's Trustpilot profile"
              >
                <span>Review us on Trustpilot</span>
                <ExternalLink className="w-3 h-3 text-slate-500" />
              </a>
            </div>
          </div>

          {/* Clean 3-Column Footer Directory */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-14" id="footer-legal-links">
            {/* Column 1: Directories & Tour Circuits */}
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-white mb-4">
                  Directories
                </h3>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <a
                      href="/venues"
                      onClick={(e) => {
                        if (onOpenVenues) {
                          e.preventDefault();
                          onOpenVenues();
                        }
                      }}
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      Venues Directory (Free)
                    </a>
                  </li>
                  <li>
                    <a
                      href="/bands"
                      onClick={(e) => {
                        if (onOpenBands) {
                          e.preventDefault();
                          onOpenBands();
                        }
                      }}
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      Active Touring Bands
                    </a>
                  </li>
                  <li>
                    <a
                      href="/college-radio"
                      onClick={(e) => {
                        if (onOpenCollegeRadio) {
                          e.preventDefault();
                          onOpenCollegeRadio();
                        }
                      }}
                      id="footer-btn-college-radio"
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      College Radio Contacts
                    </a>
                  </li>
                  {onOpenSignIn && (
                    <li>
                      <button
                        type="button"
                        onClick={() => onOpenSignIn()}
                        id="footer-btn-sign-in"
                        title="Sign in as Band, Venue, Promoter, or Guest"
                        className="text-slate-300 hover:text-[#4ADE80] transition-colors cursor-pointer"
                      >
                        Member Sign In
                      </button>
                    </li>
                  )}
                </ul>
              </div>

              {/* Popular Tour Cities & Genres (SEO Internal Crawl Discovery) */}
              <div className="pt-4 border-t border-white/[0.06]">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Popular Tour Circuits
                </h4>
                <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-slate-400">
                  {POPULAR_CIRCUITS.map((circuit) => (
                    <a
                      key={circuit.href}
                      href={circuit.href}
                      onClick={(e) => handleCircuitClick(e, circuit.href)}
                      className="hover:text-[#4ADE80] transition-colors"
                    >
                      {circuit.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Column 2: Free Tour Tools & Competitor Comparisons */}
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-white mb-4">
                  Tour Tools &amp; Pricing
                </h3>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <a
                      href="/tools/stage-plot"
                      onClick={(e) => {
                        if (onOpenPlot) {
                          e.preventDefault();
                          onOpenPlot();
                        }
                      }}
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      Stage Plot Maker
                    </a>
                  </li>
                  <li>
                    <a
                      href="/rider"
                      onClick={(e) => {
                        if (onOpenRider) {
                          e.preventDefault();
                          onOpenRider();
                        }
                      }}
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      Tech Rider Builder
                    </a>
                  </li>
                  <li>
                    <a
                      href="/tools/poster-designer"
                      onClick={(e) => {
                        if (onOpenPoster) {
                          e.preventDefault();
                          onOpenPoster();
                        }
                      }}
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      Concert Poster Studio
                    </a>
                  </li>
                  <li>
                    <a
                      href="/tour"
                      onClick={(e) => {
                        if (onOpenTour) {
                          e.preventDefault();
                          onOpenTour();
                        }
                      }}
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      Tour Planner
                    </a>
                  </li>
                  <li>
                    <a
                      href="/features"
                      onClick={(e) => {
                        if (onOpenFeatures) {
                          e.preventDefault();
                          onOpenFeatures();
                        }
                      }}
                      id="footer-btn-features"
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      All Platform Features
                    </a>
                  </li>
                  <li>
                    <a
                      href="/pricing"
                      onClick={(e) => {
                        if (onOpenPricing) {
                          e.preventDefault();
                          onOpenPricing();
                        }
                      }}
                      id="footer-btn-pricing"
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      Pricing ($0 / $9.99/mo)
                    </a>
                  </li>
                </ul>
              </div>

              <div className="pt-4 border-t border-white/[0.06]">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Platform Comparisons
                </h4>
                <ul className="space-y-2 text-xs">
                  <li>
                    <a
                      href="/compare"
                      onClick={(e) => {
                        if (onOpenCompare) {
                          e.preventDefault();
                          onOpenCompare();
                        }
                      }}
                      id="footer-btn-compare"
                      className="text-slate-300 hover:text-[#4ADE80] font-semibold transition-colors"
                    >
                      Full Comparison Hub
                    </a>
                  </li>
                  {VS_COMPARISONS.map((rival) => (
                    <li key={rival.slug}>
                      <a
                        href={`/vs/${rival.slug}`}
                        onClick={(e) => {
                          if (onOpenVsSlug) {
                            e.preventDefault();
                            onOpenVsSlug(rival.slug);
                          }
                        }}
                        className="text-slate-400 hover:text-[#4ADE80] transition-colors"
                      >
                        {rival.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Column 3: Guides, Trust & Legal */}
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-white mb-4">
                  Guides &amp; Company
                </h3>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <a
                      href="/touring-guide"
                      onClick={(e) => {
                        if (onOpenGuide) {
                          e.preventDefault();
                          onOpenGuide();
                        }
                      }}
                      id="footer-btn-guide"
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      DIY Touring Guide
                    </a>
                  </li>
                  <li>
                    <a
                      href="/articles"
                      onClick={(e) => {
                        if (onOpenArticles) {
                          e.preventDefault();
                          onOpenArticles();
                        }
                      }}
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      Tour Advice (20 Playbooks)
                    </a>
                  </li>
                  <li>
                    <a
                      href="/blog"
                      onClick={(e) => {
                        if (onOpenBlog) {
                          e.preventDefault();
                          onOpenBlog();
                        }
                      }}
                      id="footer-btn-blog"
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      Blog &amp; Field Notes
                    </a>
                  </li>
                  <li>
                    <a
                      href="/customers"
                      onClick={(e) => {
                        e.preventDefault();
                        if (onOpenCustomers) onOpenCustomers();
                        else if (onOpenAbout) onOpenAbout();
                      }}
                      id="footer-btn-case-studies"
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      Touring Case Studies
                    </a>
                  </li>
                  <li>
                    <a
                      href="/faq"
                      onClick={(e) => {
                        if (onOpenFaq) {
                          e.preventDefault();
                          onOpenFaq();
                        }
                      }}
                      id="footer-btn-faq"
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      Touring FAQ
                    </a>
                  </li>
                  <li>
                    <a
                      href="/about"
                      onClick={(e) => {
                        if (onOpenAbout) {
                          e.preventDefault();
                          onOpenAbout();
                        }
                      }}
                      id="footer-link-about-direct"
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      About &amp; Origin Story
                    </a>
                  </li>
                  <li>
                    <a
                      href="/contact"
                      onClick={(e) => {
                        e.preventDefault();
                        handleOpenContact();
                      }}
                      id="footer-link-contact-direct"
                      className="text-slate-300 hover:text-[#4ADE80] transition-colors"
                    >
                      Contact Support
                    </a>
                  </li>
                </ul>
              </div>

              <div className="pt-4 border-t border-white/[0.06]">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Trust &amp; Legal
                </h4>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-400">
                  <a
                    href="/verification"
                    onClick={(e) => {
                      if (onOpenVerification) {
                        e.preventDefault();
                        onOpenVerification();
                      }
                    }}
                    id="footer-btn-verification"
                    className="hover:text-[#4ADE80] transition-colors"
                  >
                    Verification Log
                  </a>
                  {onOpenChangelog && (
                    <a
                      href="/changelog"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenChangelog();
                      }}
                      id="footer-btn-changelog"
                      className="hover:text-[#4ADE80] transition-colors"
                    >
                      Changelog
                    </a>
                  )}
                  {onOpenGuarantee && (
                    <button
                      type="button"
                      onClick={onOpenGuarantee}
                      id="footer-btn-satisfaction-guarantee"
                      className="hover:text-[#4ADE80] transition-colors cursor-pointer"
                    >
                      7-Day Guarantee
                    </button>
                  )}
                  <a
                    href="/privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      if (onOpenPrivacy) onOpenPrivacy();
                      else setShowPrivacyNotice(true);
                    }}
                    id="footer-btn-privacy-policy"
                    className="hover:text-[#4ADE80] transition-colors"
                  >
                    Privacy Policy
                  </a>
                  <button
                    type="button"
                    onClick={onOpenTerms}
                    id="footer-btn-terms-of-service"
                    className="hover:text-[#4ADE80] transition-colors cursor-pointer"
                  >
                    Terms of Service
                  </button>
                  {onOpenSecurity && (
                    <button
                      type="button"
                      onClick={onOpenSecurity}
                      id="footer-btn-security-shield"
                      className="hover:text-[#4ADE80] transition-colors cursor-pointer"
                    >
                      Security &amp; Anti-Scraping
                    </button>
                  )}
                  <a
                    href="mailto:giglizard.us@gmail.com"
                    id="footer-link-email-direct"
                    className="hover:text-white transition-colors"
                  >
                    giglizard.us@gmail.com
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Copyright & Crawler Files Bar */}
          <div className="pt-8 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <p id="footer-copyright">
              © 2026 GigLizard. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                id="footer-link-sitemap"
                className="hover:text-slate-300 transition-colors"
              >
                Sitemap.xml
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/robots.txt"
                target="_blank"
                rel="noopener noreferrer"
                id="footer-link-robots"
                className="hover:text-slate-300 transition-colors"
              >
                Robots.txt
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/ads.txt"
                target="_blank"
                rel="noopener noreferrer"
                id="footer-link-adstxt"
                className="hover:text-slate-300 transition-colors"
              >
                ads.txt
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Contact Us Support Modal */}
      <ContactModal
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
        defaultEmail={userEmail}
        defaultName={userName}
      />

      {/* Lightweight Privacy Policy Modal Placeholder */}
      {showPrivacyNotice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowPrivacyNotice(false)}
        >
          <div
            className="bg-[#11161C] border border-white/10 text-slate-100 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#4ADE80]/10 border border-[#4ADE80]/30 text-[#4ADE80] flex items-center justify-center">
                  <Lock className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-white tracking-tight">GigLizard Privacy Policy</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPrivacyNotice(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-300 space-y-2.5 leading-relaxed">
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1.5 text-amber-200">
                <p className="font-bold text-amber-300">Google AdSense &amp; Third-Party Advertising:</p>
                <p>Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to this website or other websites.</p>
                <p className="text-[11px] text-amber-200/90 pt-1">
                  Users may opt out of personalized advertising by visiting{" "}
                  <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" className="underline font-bold text-white hover:text-[#4ADE80]">
                    Google Ads Settings
                  </a>{" "}
                  or{" "}
                  <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" className="underline font-bold text-white hover:text-[#4ADE80]">
                    www.aboutads.info
                  </a>.
                </p>
                <p className="text-[11px] text-[#4ADE80] font-medium pt-0.5">
                  No sensitive personal data or mobile SMS information is shared with third parties or advertisers for marketing purposes.
                </p>
              </div>

              <p>
                <strong>Data Privacy Commitment:</strong> GigLizard strictly protects artist and venue data. We never sell, rent, or lease contact listings, booking emails, or private phone records to third-party data brokers or marketing services.
              </p>
              <p>
                <strong>Contact Information:</strong> Booking emails provided by artists are strictly used for verified show routing, talent inquiry, and venue co-billing within the GigLizard exchange. Contact info is protected behind $9.99/mo authenticated subscriber access to defend against unsolicited bot harvesting.
              </p>
              <p>
                <strong>Payment Security:</strong> All pass transactions are securely processed via standard 256-bit encrypted PayPal checkout pipelines. GigLizard never stores credit card or raw banking credentials on its servers.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-white/10">
              <a
                href="/privacy"
                onClick={(e) => {
                  setShowPrivacyNotice(false);
                  if (onOpenPrivacy) {
                    e.preventDefault();
                    onOpenPrivacy();
                  }
                }}
                className="text-xs font-bold text-[#4ADE80] hover:underline"
              >
                View Full Privacy Policy Page &rarr;
              </a>
              <button
                type="button"
                onClick={() => setShowPrivacyNotice(false)}
                className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white font-bold text-xs rounded-xl cursor-pointer transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
