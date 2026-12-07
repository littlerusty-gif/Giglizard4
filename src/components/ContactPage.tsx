import React, { useState } from "react";
import { Mail, Clock, MapPin, Send, CheckCircle2, ShieldCheck } from "lucide-react";
import { Breadcrumbs, RelatedLinks } from "./RelatedLinks";
import { FounderAvatar, FOUNDER_PHOTOS } from "./ProductPreviews";

export default function ContactPage({ onSelectTab }: { onSelectTab?: (tab: string) => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("Touring Question");
  const [message, setMessage] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-14 animate-fade-in" id="contact-page-root">
      <Breadcrumbs items={[{ label: "Contact Support", path: "/contact" }]} />

      {/* Header */}
      <div className="space-y-4 text-center max-w-3xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
          Direct Founder &amp; Moderation Support
        </p>
        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold uppercase text-white tracking-tight leading-[1.05]">
          Contact GigLizard &amp; Little Rusty
        </h1>
        <p className="text-[17px] text-slate-400 leading-[1.6] max-w-[650px] mx-auto">
          Built by Portland touring musician Little Rusty to help DIY bands discover verified stages, build pro stage plots, and route tours with zero agency gatekeepers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left Column: Direct Founder Context */}
        <div className="md:col-span-5 space-y-6">
          <div className="bg-[#11161C] text-white rounded-3xl p-6 sm:p-7 border border-white/10 border-t-2 border-t-[#4ADE80] space-y-5">
            <div className="flex items-center gap-3.5">
              <FounderAvatar size="lg" className="shrink-0" />
              <div>
                <h2 className="font-display text-xl font-bold uppercase text-white">Little Rusty</h2>
                <p className="text-xs text-slate-400">Founder &amp; Touring Musician</p>
                <p className="text-xs text-[#4ADE80] font-medium mt-0.5">Frontman of Dr Hadit · Portland, OR</p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-[1.6]">
              "Every message comes directly to my desk. Whether you found a venue contact that changed, need help with your stage plot PDF, or want a 100% refund on your $9.99/mo membership, you get a real answer from a working musician."
            </p>

            <div className="pt-4 border-t border-white/[0.08] space-y-2.5 text-xs text-slate-300">
              <div className="flex items-center gap-2 text-[#4ADE80] font-semibold">
                <Clock className="w-4 h-4 shrink-0" />
                <span>Under 4-hour response time guarantee</span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Mail className="w-4 h-4 text-[#4ADE80] shrink-0" />
                <a href="mailto:giglizard.us@gmail.com" className="hover:text-[#4ADE80] transition-colors">giglizard.us@gmail.com</a>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <MapPin className="w-4 h-4 text-[#4ADE80] shrink-0" />
                <span>Portland, OR · Lower 48 United States</span>
              </div>
            </div>

            {/* Founder Thumbnails */}
            <div className="pt-4 border-t border-white/[0.08] space-y-2.5">
              <span className="text-[11px] uppercase font-semibold tracking-wider text-slate-400 block">
                On the Road &amp; Behind the Console
              </span>
              <div className="grid grid-cols-4 gap-2">
                {FOUNDER_PHOTOS.map((photo) => (
                  <div key={photo.id} className="relative aspect-square rounded-lg overflow-hidden border border-white/10 bg-[#0B0E11] group" title={`${photo.title} (${photo.role})`}>
                    <img
                      src={photo.srcWebp}
                      alt={photo.title}
                      width={100}
                      height={100}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      loading="lazy"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = photo.srcJpg;
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-[#11161C] border border-white/10 rounded-2xl p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#4ADE80]">
              <ShieldCheck className="w-4 h-4" />
              <span>100% 7-Day Money-Back Guarantee</span>
            </div>
            <p className="text-slate-400 leading-[1.6]">
              Subscribed to the $9.99/mo band &amp; radio contacts plan and want a refund? Send a quick note with your registered email and we process a full refund within 24 hours.
            </p>
          </div>
        </div>

        {/* Right Column: Web Contact Form */}
        <div className="md:col-span-7 bg-[#11161C] rounded-3xl border border-white/10 p-6 sm:p-8">
          {isSubmitted ? (
            <div className="py-12 text-center space-y-4">
              <div className="w-14 h-14 bg-[#4ADE80]/15 text-[#4ADE80] rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="font-display text-2xl font-bold uppercase text-white">Message Received</h2>
              <p className="text-sm text-slate-300 max-w-sm mx-auto leading-[1.6]">
                Thanks {name || "there"}! Your message was sent to Little Rusty and the moderation desk. We will respond to <strong className="text-white">{email}</strong> shortly.
              </p>
              <button
                type="button"
                onClick={() => { setIsSubmitted(false); setMessage(""); }}
                className="text-xs font-semibold text-[#4ADE80] hover:underline pt-2 cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5 text-sm">
              <h2 className="font-display text-xl font-bold uppercase text-white tracking-tight">Send a Note to Little Rusty</h2>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Your Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sarah Jenkins (The Midnight Owls)"
                  className="w-full px-4 py-3 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Your Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. sarah@themidnightowls.com"
                  className="w-full px-4 py-3 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Topic</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#0B0E11] border border-white/15 text-white focus:outline-hidden focus:border-[#4ADE80] text-sm"
                >
                  <option value="Touring Question">Touring Question or Advice</option>
                  <option value="Venue Contact Update">Venue Contact Update / Bounced Email Report</option>
                  <option value="Stage Plot Tool">Stage Plot / Tech Rider Builder Feedback</option>
                  <option value="Pass Refund">7-Day Refund Request</option>
                  <option value="Band Profile Claim">Claim or Update Band Directory Listing</option>
                  <option value="General Hello">General Musician Hello</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Message</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us what you're working on or what you need help with..."
                  className="w-full px-4 py-3 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80] text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-6 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold rounded-full transition-colors flex items-center justify-center gap-2 cursor-pointer text-sm"
              >
                <Send className="w-4 h-4" />
                <span>Send Message to Little Rusty</span>
              </button>
            </form>
          )}
        </div>
      </div>

      <RelatedLinks currentPath="/contact" onSelectTab={onSelectTab} />
    </div>
  );
}
