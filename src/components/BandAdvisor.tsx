import React, { useState, useRef, useEffect } from "react";
import { Send, RefreshCw, Trash2, Mic2 } from "lucide-react";

interface BandAdvisorProps {
  bandProfile: {
    name: string;
    genre: string;
    city: string;
    vibe: string;
  };
}

interface Message {
  role: "user" | "model" | "assistant";
  content: string;
}

const PRESET_PROMPTS = [
  "Draft a booking pitch email to an indie stage booker",
  "How do I explain my monitor mixes to tough promoters?",
  "What are some creative ways to market our first DIY show?",
  "How do we structure a 45-minute energetic tour setlist?"
];

export default function BandAdvisor({ bandProfile }: BandAdvisorProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hi there! I'm Elvis, your booking and tour planning consultant. Ask me to draft pitch emails, build promotion schedules, write setlists, or explain technical stage setups. How can I help your band today?"
    }
  ]);
  const [inputVal, setInputVal] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMsg: Message = { role: "user", content: textToSend };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInputVal("");
    setLoading(true);

    try {
      const response = await fetch("/api/band-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({
            role: m.role === "assistant" ? "model" : m.role,
            content: m.content
          })),
          bandProfile
        }),
      });

      if (!response.ok) {
        throw new Error("Advisor backend responded with status " + response.status);
      }

      const data = await response.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.content }]);
    } catch (err: any) {
      console.warn("Advisor offline response:", err);
      const bandName = bandProfile?.name || "your band";
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Hey! Elvis here with road-tested advice for **${bandName}**:\n\n• **3-Paragraph Booking Email**: (1) Who you are & genre, (2) Similar acts you draw with, (3) Link to your single & stage plot.\n• **Sound Check**: Play your loudest 30-second chorus at gig volume, then stay silent so front-of-house can balance monitors.\n• **Van Security**: Back your van up against a well-lit wall with camera coverage. Never leave vintage guitars in the vehicle overnight.`
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        role: "assistant",
        content: `Hey! I've loaded your updated profile settings for **${bandProfile.name || "Unnamed Band"}** (${bandProfile.genre || "Genre unlisted"}). Ask me for booking pitches, publicity drafts, or tour marketing plans!`
      }
    ]);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-4 gap-6" id="band-advisor-panel">
      {/* Sidebar Profile Settings */}
      <div className="lg:col-span-1 bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] rounded-2xl p-5 space-y-5 flex flex-col justify-between" id="advisor-band-profile">
        <div className="space-y-4" id="adv-settings-top">
          <div id="adv-sidebar-label">
            <h4 className="text-xs font-semibold text-[#4ADE80] uppercase tracking-[0.16em] flex items-center gap-1.5">
              <Mic2 className="w-4 h-4" />
              Band Planner Profile
            </h4>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed" id="adv-sidebar-desc">
              Your profile values sync directly with your backstage advice session.
            </p>
          </div>

          <div className="space-y-3" id="advisor-profile-inputs">
            <div id="adv-profile-name">
              <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Band Title</span>
              <div className="font-semibold text-xs text-white bg-[#0B0E11] p-2.5 rounded-xl border border-white/10">
                {bandProfile.name || "Dr Hadit"}
              </div>
            </div>

            <div id="adv-profile-genre">
              <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Genre Vibe</span>
              <div className="font-medium text-xs text-slate-200 bg-[#0B0E11] p-2.5 rounded-xl border border-white/10">
                {bandProfile.genre || "Shoegaze Punk / Rock"}
              </div>
            </div>

            <div id="adv-profile-location">
              <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Hometown City</span>
              <div className="font-medium text-xs text-slate-200 bg-[#0B0E11] p-2.5 rounded-xl border border-white/10">
                {bandProfile.city || "Seattle, WA"}
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          id="btn-advisor-clear-chat"
          onClick={handleClearChat}
          className="w-full text-slate-300 hover:text-white hover:bg-white/[0.06] text-xs py-2.5 px-3 rounded-full border border-white/15 font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer mt-4"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Reset Chat History
        </button>
      </div>

      {/* Main advisor chat area */}
      <div className="lg:col-span-3 flex flex-col h-[560px] bg-[#11161C] border border-white/10 rounded-2xl overflow-hidden" id="advisor-chat-window">
        {/* Chat header */}
        <div className="bg-[#0B0E11] py-3.5 px-5 border-b border-white/[0.08] flex items-center justify-between" id="chat-header">
          <div className="flex items-center gap-2.5" id="chat-header-title">
            <div className="w-2 h-2 rounded-full bg-[#4ADE80]" id="dot-online" />
            <span className="font-display text-sm uppercase tracking-wider font-bold text-white">Backstage Tour Advisor</span>
          </div>
          <span className="text-[11px] font-semibold text-slate-400" id="ai-powered-label">
            Tour &amp; Booking Prep
          </span>
        </div>

        {/* Quick Helper Presets Bar */}
        <div className="bg-[#11161C] border-b border-white/[0.08] p-3 flex flex-wrap gap-2 overflow-x-auto select-none" id="advisor-prep-bar">
          {PRESET_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              id={`btn-adv-preset-${prompt.replace(/\s+/g, "-")}`}
              onClick={() => handleSendMessage(prompt)}
              className="text-xs font-medium text-slate-300 hover:text-white bg-[#0B0E11] hover:border-[#4ADE80]/50 border border-white/10 px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Messaging Logs container */}
        <div className="flex-grow p-5 overflow-y-auto space-y-4" id="chat-logs-area">
          {messages.map((m, i) => {
            const isUser = m.role === "user";
            return (
              <div
                key={i}
                id={`chat-bubble-${m.role}-${i}`}
                className={`flex ${isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? "bg-[#4ADE80] text-[#0B0E11] rounded-br-none font-semibold ml-10"
                      : "bg-[#0B0E11] text-slate-200 rounded-bl-none mr-10 border border-white/10"
                  }`}
                  style={{ whiteSpace: "pre-wrap" }}
                  id={`bubble-text-${m.role}-${i}`}
                >
                  {!isUser && i === 0 ? (
                    <span id="welcome-ad">{m.content}</span>
                  ) : (
                    m.content
                  )}
                </div>
              </div>
            );
          })}
          {loading && (
            <div className="flex justify-start" id="advisor-typing-state">
              <div className="bg-[#0B0E11] border border-white/10 rounded-2xl px-4 py-2.5 text-xs text-slate-300 flex items-center gap-2" id="typing-indicator">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#4ADE80]" />
                Elvis is planning options...
              </div>
            </div>
          )}
          <div ref={scrollRef} id="chat-scroll-anchor" />
        </div>

        {/* Chat input block */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputVal);
          }}
          className="p-3.5 border-t border-white/[0.08] bg-[#0B0E11] flex gap-2.5"
          id="advisor-chat-form"
        >
          <input
            type="text"
            id="chat-advisor-input"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="E.g., Draft a hospitality checklist or booking follow-up..."
            className="flex-grow text-sm px-4 py-3 border border-white/15 bg-[#11161C] text-white placeholder:text-slate-500 rounded-xl focus:outline-hidden focus:border-[#4ADE80]"
          />
          <button
            type="submit"
            id="btn-submit-advisor-chat"
            disabled={!inputVal.trim() || loading}
            className="bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] px-4 py-3 rounded-xl transition-colors font-bold flex-shrink-0 cursor-pointer disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
