import React, { useEffect } from "react";
import { HelpCircle, CheckCircle, Printer, ShieldCheck, Eye, Layers } from "lucide-react";

export default function PosterDesignerSeoGuide() {
  useEffect(() => {
    const pageTitle = "Free Gig Poster Maker & Concert Flyer Generator | GigLizard";
    const pageDescription = "Design custom gig posters, tour-date flyers, and social banners for your live shows. Print-ready 300 DPI exports and Instagram story dimensions.";
    const canonicalUrl = "https://www.giglizard.us/tools/poster-designer";

    document.title = pageTitle;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", pageDescription);

    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement("link");
      canonicalLink.setAttribute("rel", "canonical");
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute("href", canonicalUrl);

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", pageTitle);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute("content", pageDescription);
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute("content", canonicalUrl);

    const twTitle = document.querySelector('meta[name="twitter:title"]');
    if (twTitle) twTitle.setAttribute("content", pageTitle);
    const twDesc = document.querySelector('meta[name="twitter:description"]');
    if (twDesc) twDesc.setAttribute("content", pageDescription);

    const structuredData = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": ["WebApplication", "SoftwareApplication"],
          "@id": "https://www.giglizard.us/tools/poster-designer#software",
          "name": "GigLizard Gig Poster Maker",
          "applicationCategory": "MultimediaApplication",
          "operatingSystem": "Web",
          "url": "https://www.giglizard.us/tools/poster-designer",
          "description": pageDescription,
          "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
          },
          "keywords": "free gig poster maker, band flyer generator, concert poster designer, tour flyer maker, printable band poster template"
        },
        {
          "@type": "FAQPage",
          "@id": "https://www.giglizard.us/tools/poster-designer#faq",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "What information must be included on a concert gig poster?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "An effective gig poster must clearly feature the headlining band name, direct supporting acts, day of the week, full date, venue name and city, door and show times, ticket price (or advance ticket QR code), age policy (21+, 18+, or All Ages), and presenting promoter or sponsor logo. Keeping this information legible from 5 feet away ensures stage patrons and passersby instantly grasp show details."
              }
            },
            {
              "@type": "Question",
              "name": "What are the standard dimensions for band flyers and gig posters?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "The most common print format for music venues, telephone poles, and record store windows is 11x17 inches (Tabloid) printed at 300 DPI. For social media marketing, 9:16 vertical (1080x1920 px) is standard for Instagram Stories and TikTok, while 4:5 vertical (1080x1350 px) and 1:1 square (1080x1080 px) are ideal for Instagram and Facebook feed posts."
              }
            },
            {
              "@type": "Question",
              "name": "Can I export my flyer in both print (11x17) and social (9:16) aspect ratios?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. GigLizard's poster studio allows you to switch between 11x17 vertical print posters, 9:16 vertical social story flyers, and square social feed formats with instant vector typography rendering and 300 DPI export ready for commercial printers and digital screens."
              }
            }
          ]
        }
      ]
    };

    let scriptTag = document.getElementById("poster-designer-seo-jsonld") as HTMLScriptElement | null;
    if (!scriptTag) {
      scriptTag = document.createElement("script");
      scriptTag.id = "poster-designer-seo-jsonld";
      scriptTag.type = "application/ld+json";
      document.head.appendChild(scriptTag);
    }
    scriptTag.text = JSON.stringify(structuredData, null, 2);

    return () => {
      const existing = document.getElementById("poster-designer-seo-jsonld");
      if (existing) existing.remove();
    };
  }, []);

  return (
    <section
      id="gig-poster-comprehensive-guide"
      aria-label="Musician Guide to Gig Posters and Concert Flyers"
      className="mt-12 bg-[#11161C] rounded-3xl border border-white/10 p-6 sm:p-8 md:p-10 space-y-12 text-slate-300"
    >
      {/* Header */}
      <div className="space-y-4 max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
          Free Gig Poster Maker &amp; Concert Flyer Generator
        </p>
        <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold uppercase text-white tracking-tight leading-[1.1]">
          The Musician&apos;s Blueprint for Eye-Catching Concert Posters &amp; Tour Flyers
        </h2>
        <p className="text-slate-400 text-[16px] leading-[1.6] max-w-[650px]">
          A high-impact <strong className="text-white">concert poster designer</strong> and printable <strong className="text-white">band flyer generator</strong> turn casual passersby into ticket buyers across street corners, record stores, and Instagram Stories.
        </p>
      </div>

      {/* Essential Information Hierarchy */}
      <div className="space-y-5">
        <div className="border-b border-white/[0.08] pb-4">
          <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#4ADE80]" />
            <span>Essential Information Hierarchy for High-Converting Gig Flyers</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Follow the 5-second readability rule: passersby should absorb headline acts, date, and venue in a single glance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {[
            { num: "1", title: "Headlining Band Dominance", body: "Allocate at least 40% of the visual typography weight to your headliner. Use bold, heavy condensed typefaces with sharp silhouettes that pop from across a crowded bar or street corner." },
            { num: "2", title: "Supporting Acts & Co-Bills", body: "List touring support and local openers with clean secondary hierarchy (approx 50% headliner size). Never crowd names with illegible decorative scripts that frustrate fans." },
            { num: "3", title: "Day of Week & Date Callout", body: "Always include the day of the week (e.g., FRIDAY, NOVEMBER 14). People plan weekends around days, not just calendar numbers." },
            { num: "4", title: "Venue Name, City & Neighborhood", body: "State the exact stage name and city/neighborhood clearly so fans in multi-market metro areas know immediately where the gig is." },
            { num: "5", title: "Doors, Show Times & Ticket Price", body: "Specify Doors 8 PM / Show 9 PM and pricing (e.g., $12 ADV / $15 DOS). Embed a clean scannable QR code for advance tickets." },
            { num: "6", title: "Age Restrictions (21+ vs All Ages)", body: "Clearly mark 21+ with Valid ID or All-Ages Welcome near the venue name so fans aren't turned away at the door." }
          ].map((item) => (
            <div key={item.num} className="bg-[#0B0E11] border border-white/10 rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-md bg-[#4ADE80] text-[#0B0E11] flex items-center justify-center text-xs font-bold shrink-0">{item.num}</span>
                <h4 className="font-display text-base font-bold uppercase text-white tracking-tight">{item.title}</h4>
              </div>
              <p className="text-slate-400 leading-[1.6]">{item.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* High-Contrast Design Guidelines */}
      <div className="space-y-5">
        <div className="border-b border-white/[0.08] pb-4">
          <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white flex items-center gap-2">
            <Eye className="w-5 h-5 text-[#4ADE80]" />
            <span>High-Contrast Design Guidelines for Dim Bar Lighting &amp; Dark Walls</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Music stages, green rooms, and venue entryways are notorious for dim amber or blue lighting. Keep your poster legible.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-[#0B0E11] rounded-2xl p-5 border border-white/10 space-y-2">
            <p className="text-[#4ADE80] font-semibold uppercase tracking-[0.14em] text-[11px]">Rule 1 · Contrast</p>
            <h4 className="font-semibold text-sm text-white">Avoid Dark-on-Dark Muddy Tones</h4>
            <p className="text-slate-400 leading-[1.6]">
              Never put dark red, deep purple, or navy text on a charcoal background. Under 15-watt stage lighting, dark colors blur together. Use pure white, yellow, cyan, or high-contrast accents.
            </p>
          </div>

          <div className="bg-[#0B0E11] rounded-2xl p-5 border border-white/10 space-y-2">
            <p className="text-[#4ADE80] font-semibold uppercase tracking-[0.14em] text-[11px]">Rule 2 · Safe Zone</p>
            <h4 className="font-semibold text-sm text-white">Keep Critical Text 0.5&quot; In From Edges</h4>
            <p className="text-slate-400 leading-[1.6]">
              When street-teaming telephone poles and venue boards, staple guns and painter&apos;s tape clip poster corners. Keep band names and dates at least 0.5 inches inside the border.
            </p>
          </div>

          <div className="bg-[#0B0E11] rounded-2xl p-5 border border-white/10 space-y-2">
            <p className="text-[#4ADE80] font-semibold uppercase tracking-[0.14em] text-[11px]">Rule 3 · Print Ink</p>
            <h4 className="font-semibold text-sm text-white">Heavy Ink Density &amp; Halftone Grain</h4>
            <p className="text-slate-400 leading-[1.6]">
              Vintage halftone screen patterns, duotone distress, and bold vector linework print far better on budget laser copiers than delicate photorealistic gradients.
            </p>
          </div>
        </div>
      </div>

      {/* Print Dimensions Table */}
      <div className="space-y-5">
        <div className="border-b border-white/[0.08] pb-4">
          <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white flex items-center gap-2">
            <Printer className="w-5 h-5 text-[#4ADE80]" />
            <span>Standard Print Dimensions vs Social Media Story Formats</span>
          </h3>
        </div>

        <div className="overflow-x-auto border border-white/10 rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0E11] text-slate-300 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-4">Format / Medium</th>
                <th className="py-3.5 px-4">Aspect Ratio</th>
                <th className="py-3.5 px-4">Resolution (300 DPI)</th>
                <th className="py-3.5 px-4">Best Used For</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07] bg-[#11161C]">
              <tr>
                <td className="py-3 px-4 font-semibold text-[#4ADE80]">11 x 17 Tabloid (Standard Print)</td>
                <td className="py-3 px-4 font-semibold text-white">11:17 Vertical</td>
                <td className="py-3 px-4 text-slate-300 font-mono">3300 x 5100 px</td>
                <td className="py-3 px-4 text-slate-400">Music stage walls, venue windows, telephone poles, merch tables.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#4ADE80]">Instagram / TikTok Stories</td>
                <td className="py-3 px-4 font-semibold text-white">9:16 Vertical</td>
                <td className="py-3 px-4 text-slate-300 font-mono">1080 x 1920 px</td>
                <td className="py-3 px-4 text-slate-400">Instagram Stories, TikTok show announcements, mobile link stickers.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#4ADE80]">Instagram Portrait Feed</td>
                <td className="py-3 px-4 font-semibold text-white">4:5 Vertical</td>
                <td className="py-3 px-4 text-slate-300 font-mono">1080 x 1350 px</td>
                <td className="py-3 px-4 text-slate-400">Optimal feed display occupying maximum mobile screen real estate.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#4ADE80]">Square Feed &amp; Vinyl Cover</td>
                <td className="py-3 px-4 font-semibold text-white">1:1 Square</td>
                <td className="py-3 px-4 text-slate-300 font-mono">1080 x 1080 px</td>
                <td className="py-3 px-4 text-slate-400">Facebook posts, Bandcamp gig teasers, Spotify canvas banners.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Print Bleed Specs */}
      <div className="space-y-5">
        <div className="border-b border-white/[0.08] pb-4">
          <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#4ADE80]" />
            <span>Print Bleed Specs &amp; Prepress Checklist</span>
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-5 space-y-2">
            <h4 className="font-semibold text-white text-sm">Standard 0.125&quot; (1/8 Inch) Full Print Bleed</h4>
            <p className="text-slate-400 leading-[1.6]">
              When printing edge-to-edge backgrounds on <strong className="text-white">11&times;17 Tabloid</strong> or <strong className="text-white">12&times;18</strong> stock, extend dark backgrounds and artwork <strong className="text-white">0.125 inches (3 mm)</strong> past the trim line to prevent white hairline edges.
            </p>
          </div>

          <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-5 space-y-2">
            <h4 className="font-semibold text-white text-sm">Safety Margins &amp; 300 DPI Raster Sharpness</h4>
            <p className="text-slate-400 leading-[1.6]">
              Keep all band names, show dates, venue addresses, and ticket QR codes at least <strong className="text-white">0.25&quot; to 0.5&quot; inside the trim edge</strong>, and export at <strong className="text-white">300 DPI</strong> so fine textures stay sharp on matte or gloss stock.
            </p>
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="space-y-5">
        <div className="border-b border-white/[0.08] pb-4">
          <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#4ADE80]" />
            <span>Frequently Asked Questions About Gig Posters</span>
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              q: "What information must be included on a concert gig poster?",
              a: "Feature the headlining band, supporting acts, day of week, full date, venue name and city, door and show times, ticket price or QR code, age policy (21+ / All Ages), and promoter name—legible from 5 feet away.",
              tag: "Core Gig Poster Checklist"
            },
            {
              q: "What are the standard dimensions for band flyers and gig posters?",
              a: "11x17 inches (Tabloid) at 300 DPI is standard for venue walls and telephone poles. 9:16 vertical (1080x1920 px) is standard for Stories, and 4:5 or 1:1 works best for social feeds.",
              tag: "Print & Screen Specs"
            },
            {
              q: "Can I export my flyer in both print (11x17) and social (9:16) ratios?",
              a: "Yes. GigLizard's Poster Studio lets you switch between 11x17 print posters, 9:16 vertical story flyers, and square social feed formats with instant 300 DPI export.",
              tag: "Instant Multi-Format Export"
            }
          ].map((faq) => (
            <div key={faq.q} className="bg-[#0B0E11] border border-white/10 rounded-2xl p-5 space-y-3 flex flex-col justify-between">
              <div>
                <h4 className="font-semibold text-white text-sm leading-snug">{faq.q}</h4>
                <p className="text-xs text-slate-400 mt-2 leading-[1.6]">{faq.a}</p>
              </div>
              <div className="text-[11px] font-semibold text-[#4ADE80] flex items-center gap-1.5 pt-2">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>{faq.tag}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
