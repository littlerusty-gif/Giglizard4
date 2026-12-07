import React, { useEffect } from "react";
import { Sliders, HelpCircle, CheckCircle, Layers, FileText } from "lucide-react";

export default function StagePlotSeoGuide() {
  useEffect(() => {
    const pageTitle = "Free Stage Plot Maker & Band Input List Template | GigLizard";
    const pageDescription = "Build professional stage plots, patch lists, and tech riders online for free. Drag-and-drop gear layout, printable PDF export for promoters and venues.";
    const canonicalUrl = "https://www.giglizard.us/tools/stage-plot";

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
          "@id": "https://www.giglizard.us/tools/stage-plot#software",
          "name": "GigLizard Stage Plot & Input List Maker",
          "applicationCategory": "MultimediaApplication",
          "operatingSystem": "Web",
          "url": "https://www.giglizard.us/tools/stage-plot",
          "description": pageDescription,
          "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
          },
          "keywords": "free stage plot maker, stage plot creator, band input list template, tech rider builder, drum and amp stage diagram"
        },
        {
          "@type": "FAQPage",
          "@id": "https://www.giglizard.us/tools/stage-plot#faq",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "What is a stage plot and why does my band need one?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "A stage plot is a visual top-down graphic diagram illustrating where each band member stands on stage, where drum kits, guitar amplifiers, bass rigs, and keyboards are located, and where vocal microphones and monitor wedges need to be positioned. Sending a clear stage plot 2 to 4 weeks prior to a show allows the venue's front-of-house (FOH) and monitor crew to patch lines, set mic stands, and route monitors before your band arrives, drastically shortening line check times and preventing audio feedback during your set."
              }
            },
            {
              "@type": "Question",
              "name": "What should be included on a band input list?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "A professional band input list (or patch list) should include the channel number, instrument name, microphone or DI preference (e.g. Shure Beta 52 for kick, SM57 for guitar amp, active DI box for bass), microphone stand type (tall boom, short boom, straight stand), +48V phantom power requirement, and monitor mix notes. Following standard channel order—drums first, followed by bass, guitars, keyboards, acoustic instruments, and lead/backing vocals—ensures any house tech can patch your band quickly without confusion."
              }
            },
            {
              "@type": "Question",
              "name": "How do I export and send my stage plot to a venue promoter?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "With GigLizard, you can export your completed stage plot and input list as a high-resolution, print-ready PDF or high-DPI PNG directly from your browser with a single click. You can also generate a shareable web link to include in your booking email or electronic press kit (EPK) when confirming advance show details with talent buyers and production managers."
              }
            }
          ]
        }
      ]
    };

    let scriptTag = document.getElementById("stage-plot-seo-jsonld") as HTMLScriptElement | null;
    if (!scriptTag) {
      scriptTag = document.createElement("script");
      scriptTag.id = "stage-plot-seo-jsonld";
      scriptTag.type = "application/ld+json";
      document.head.appendChild(scriptTag);
    }
    scriptTag.text = JSON.stringify(structuredData, null, 2);

    return () => {
      const existing = document.getElementById("stage-plot-seo-jsonld");
      if (existing) existing.remove();
    };
  }, []);

  return (
    <section
      id="stage-plot-comprehensive-guide"
      aria-label="Musician Guide to Stage Plots and Band Input Lists"
      className="mt-12 bg-[#11161C] rounded-3xl border border-white/10 p-6 sm:p-8 md:p-10 space-y-12 text-slate-300"
    >
      {/* Header */}
      <div className="space-y-4 max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
          Free Stage Plot Maker &amp; Band Input List Template
        </p>
        <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold uppercase text-white tracking-tight leading-[1.1]">
          The Musician&apos;s Guide to Professional Stage Plots &amp; Audio Input Lists
        </h2>
        <p className="text-slate-400 text-[16px] leading-[1.6] max-w-[650px]">
          Whether you&apos;re touring regional stages or preparing for festival showcases, an accurate <strong className="text-white">stage plot creator</strong> and organized <strong className="text-white">tech rider builder</strong> are your band&apos;s secret weapon. Promoters handle dozens of acts every weekend; having your gear layout and input patch ready guarantees a fast soundcheck and clean front-of-house mix.
        </p>
      </div>

      {/* Grid: Stage Plot Symbols & Equipment Layout */}
      <div className="space-y-5">
        <div className="border-b border-white/[0.08] pb-4">
          <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#4ADE80]" />
            <span>Essential Stage Plot Symbols &amp; Physical Gear Diagrams</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Clear visual symbols allow stagehands and monitor crews to drop cables and mic stands before your gear leaves the van.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {[
            {
              title: "Drum Kit & Risers",
              body: "Positioned Upstage Center. Indicate kick, snare, toms, hi-hat, and overheads. Specify if your drummer uses a click track, electronic sampling pads, or requires an on-stage 120V AC quad-box drop."
            },
            {
              title: "Bass Amp & Direct Box (DI)",
              body: "Standard placement is Stage Left (audience right) or Stage Right next to the hi-hat. Mark whether your bass rig provides an XLR direct out or if an active 48V phantom-powered DI box is required."
            },
            {
              title: "Guitar Cabinets & Combos",
              body: "Clearly designate Stage Right and Stage Left amplifiers. Indicate preferred microphones (e.g. Shure SM57 or Sennheiser e906) and note whether amps can be tilted back to reduce stage bleed."
            },
            {
              title: "Monitor Wedges & In-Ear Monitors",
              body: "Draw triangular wedge symbols along the downstage frontline and beside the drum throne. Number each monitor mix (Mix 1 = Lead Vox, Mix 2 = Guitar, Mix 3 = Bass, Mix 4 = Drummer)."
            },
            {
              title: "Vocal Mics & Boom Stands",
              body: "Indicate each vocal position across the frontline. Specify tall telescoping boom stands for singing guitarists/bassists and straight round-base stands for lead vocalists."
            },
            {
              title: "Keyboards, Synths & DIs",
              body: "Note mono or stereo line requirements (Channels L/R). Indicate power outlet drops for keyboard power supplies, pedalboards, and laptop audio interfaces."
            }
          ].map((item) => (
            <div key={item.title} className="bg-[#0B0E11] border border-white/10 rounded-2xl p-5 space-y-2">
              <h4 className="font-display text-base font-bold uppercase text-white tracking-tight">{item.title}</h4>
              <p className="text-slate-400 leading-[1.6]">{item.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Standard Channel List Numbering Architecture */}
      <div className="space-y-5">
        <div className="border-b border-white/[0.08] pb-4">
          <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#4ADE80]" />
            <span>Universal Front-of-House (FOH) Channel List Numbering Standard</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Organizing your <strong className="text-white">band input list template</strong> in standard sequential order lets stage crews patch instantly without repatching snake boxes.
          </p>
        </div>

        <div className="overflow-x-auto border border-white/10 rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0E11] text-slate-300 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-4">Channel Group</th>
                <th className="py-3.5 px-4">Standard Instrument Order</th>
                <th className="py-3.5 px-4">Typical Microphone / Transducer</th>
                <th className="py-3.5 px-4">Patch Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07] bg-[#11161C]">
              <tr>
                <td className="py-3 px-4 font-semibold text-[#4ADE80]">Channels 1–6</td>
                <td className="py-3 px-4 font-semibold text-white">Drums (Kick, Snare, Toms, Overheads)</td>
                <td className="py-3 px-4 text-slate-300">Beta 52, SM57, e604, Small Condensers</td>
                <td className="py-3 px-4 text-slate-400">Drives rhythmic low-end and high-pass gain staging first.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#4ADE80]">Channel 7</td>
                <td className="py-3 px-4 font-semibold text-white">Bass Guitar (Direct Box)</td>
                <td className="py-3 px-4 text-slate-300">Active DI Box (Radial J48, BSS AR-133)</td>
                <td className="py-3 px-4 text-slate-400">Locks with Kick Drum fundamental frequency (40–100 Hz).</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#4ADE80]">Channels 8–9</td>
                <td className="py-3 px-4 font-semibold text-white">Electric Guitars (Stage Right / Left)</td>
                <td className="py-3 px-4 text-slate-300">Shure SM57, Sennheiser e906 / e609</td>
                <td className="py-3 px-4 text-slate-400">Mirrors physical stage positions for stereo FOH panning.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#4ADE80]">Channels 10–11</td>
                <td className="py-3 px-4 font-semibold text-white">Keyboards &amp; Synths (Stereo L/R)</td>
                <td className="py-3 px-4 text-slate-300">Stereo Passive/Active Direct Box</td>
                <td className="py-3 px-4 text-slate-400">Eliminates ground hum and matches line-level outputs.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#4ADE80]">Channels 12–15</td>
                <td className="py-3 px-4 font-semibold text-white">Lead &amp; Backing Vocals</td>
                <td className="py-3 px-4 text-slate-300">Shure SM58, Beta 58A, sE V7</td>
                <td className="py-3 px-4 text-slate-400">Highest priority foldback channels; isolated from instrument bleed.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Step-by-Step Best Practices */}
      <div className="space-y-5">
        <div className="border-b border-white/[0.08] pb-4">
          <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#4ADE80]" />
            <span>How to Build a Stage Plot &amp; Input List Best Practices</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Follow this four-step advance workflow so house crews can wire your stage in under 15 minutes during multi-band stage changeovers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-5 space-y-2">
            <h4 className="font-semibold text-white text-sm">1. Orient From Audience Perspective (FOH View)</h4>
            <p className="text-slate-400 leading-[1.6]">
              Always label <strong className="text-white">Stage Left</strong> and <strong className="text-white">Stage Right</strong> from the performer&apos;s perspective facing the crowd, while placing the audience at the bottom edge of the diagram. Upstage sits at the top of the sheet where your drum riser and backline cabinets live.
            </p>
          </div>

          <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-5 space-y-2">
            <h4 className="font-semibold text-white text-sm">2. Mark AC Power Drops &amp; Backline Details</h4>
            <p className="text-slate-400 leading-[1.6]">
              Specify every 120V AC power quad-box location (downstage pedalboards, keyboard stand, bass rig, drum sampler). Indicate if you are bringing your own drum shells or amplifier cabinets so festival and stage production managers can coordinate shared backline swaps cleanly.
            </p>
          </div>

          <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-5 space-y-2">
            <h4 className="font-semibold text-white text-sm">3. Input List Best Practices (+48V &amp; Stand Types)</h4>
            <p className="text-slate-400 leading-[1.6]">
              Never send an input list without mic stand heights and phantom power notes. Flag every channel that needs <strong className="text-white">+48V phantom power</strong> (active DI boxes, drum overheads, condenser mics) and distinguish tall boom stands from short cabinet stands.
            </p>
          </div>

          <div className="bg-[#0B0E11] border border-white/10 rounded-2xl p-5 space-y-2">
            <h4 className="font-semibold text-white text-sm">4. Separate Monitor Mix Requests &amp; Date Stamp</h4>
            <p className="text-slate-400 leading-[1.6]">
              List exactly what each band member wants in their floor wedge (Mix 1–4) or wireless IEM pack, keeping mixes focused. Include your band name, tour manager phone number, and a <strong className="text-white">&ldquo;Last Updated&rdquo;</strong> date in the header.
            </p>
          </div>
        </div>
      </div>

      {/* Frequently Asked Questions Section */}
      <div className="space-y-5">
        <div className="border-b border-white/[0.08] pb-4">
          <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#4ADE80]" />
            <span>Frequently Asked Questions About Stage Plots</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Common questions answered by touring promoters and venue production managers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              q: "What is a stage plot and why does my band need one?",
              a: "A stage plot is a top-down diagram showing where each band member stands, where amps and drums sit, and where mics and monitor wedges go. Sending it 2–4 weeks prior lets the house crew pre-patch lines and cuts soundcheck time in half.",
              tag: "Standard Touring Requirement"
            },
            {
              q: "What should be included on a band input list?",
              a: "Include the channel number, instrument name, mic or DI preference, mic stand type, +48V phantom power needs, and monitor mix notes—ordered drums first, then bass, guitars, keys, and vocals.",
              tag: "Standard Patch Protocol"
            },
            {
              q: "How do I export and send my stage plot to a venue promoter?",
              a: "With GigLizard, export your finished stage plot and input list as a print-ready PDF or high-DPI PNG in one click, or generate a shareable link for your advance emails and EPK.",
              tag: "1-Click PDF / PNG Export"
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
