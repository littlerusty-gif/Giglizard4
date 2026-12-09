import React, { useState, useEffect, useRef } from "react";
import {
  Send,
  Minus,
  RotateCcw,
  Compass,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  MapPin,
  Sliders,
  FileText,
  Palette,
  Users,
  Radio,
  LogIn,
  UserPlus,
} from "lucide-react";
import elvisAvatar from "../assets/images/elvis_avatar_1796841946022.jpg";

export type ElvisNavTab =
  | "home"
  | "venues"
  | "bands"
  | "college-radio"
  | "tour"
  | "plot"
  | "rider"
  | "poster"
  | "blog"
  | "pricing"
  | "about"
  | "contact"
  | "guide"
  | "features";

export type ElvisModalTarget = "login" | "register" | "account";

export interface ElvisAction {
  type: "navigate" | "open_modal" | "prompt";
  label: string;
  target: string;
}

export interface ElvisBandProfile {
  name: string;
  genre: string;
  city: string;
  vibe: string;
}

interface ElvisMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  actions?: ElvisAction[];
  profileUpdatedNote?: string;
  navigatedNote?: string;
  isError?: boolean;
}

interface ElvisChatWidgetProps {
  activeTab: string;
  bandProfile: ElvisBandProfile;
  isLoggedIn: boolean;
  onNavigateTab: (tab: ElvisNavTab) => void;
  onOpenModal: (modal: ElvisModalTarget) => void;
  onUpdateBandProfile: (updates: Partial<ElvisBandProfile>) => void;
}

const SESSION_STORAGE_KEY = "giglizard_elvis_chat_v1";

const TOUR_STEPS: { step: number; title: string; tab?: ElvisNavTab }[] = [
  { step: 1, title: "Band Profile & Sound" },
  { step: 2, title: "Route Your Corridor", tab: "tour" },
  { step: 3, title: "Pick Verified Venues", tab: "venues" },
  { step: 4, title: "Co-Bills & College Radio", tab: "bands" },
  { step: 5, title: "Stage Plot & Tech Rider", tab: "plot" },
  { step: 6, title: "Posters, Pitch & Advance", tab: "poster" },
];

const TAB_DISPLAY_NAMES: Record<string, string> = {
  home: "Home",
  venues: "Venues Directory",
  bands: "Band Co-Bills",
  "college-radio": "College Radio",
  tour: "Tour Planner",
  plot: "Stage Plot Maker",
  rider: "Tech Rider Builder",
  poster: "Poster Studio",
  blog: "Blog",
  pricing: "Pricing",
  about: "About",
  contact: "Contact",
  guide: "DIY Tour Guide",
  features: "Features",
};

const QUICK_STARTERS = [
  {
    label: "Walk me through setting up a tour",
    prompt: "Walk me through setting up my entire tour step by step from the beginning.",
  },
  {
    label: "Find verified venues",
    prompt: "Help me find verified venues and talent buyer emails for my band.",
  },
  {
    label: "Build a stage plot & rider",
    prompt: "Show me how to set up a pro stage plot and tech rider on GigLizard.",
  },
  {
    label: "Draft a booking pitch email",
    prompt: "Help me write a tight 3-line booking pitch email that talent buyers actually reply to.",
  },
];

function createWelcomeMessage(bandName?: string): ElvisMessage {
  const greeting =
    bandName && bandName !== "Dr Hadit"
      ? `Well hey there, friend. I'm Elvis, your backstage road manager for ${bandName}. Whether you need to find verified venues, set up your stage plot, or map out an entire tour step by step, I'll help you take care of business.`
      : "Well hey there, friend. I'm Elvis, your backstage road manager here on GigLizard. I can show you around the site, help set up your tools, or walk you through planning your entire tour step by step.";
  return {
    id: "elvis-welcome",
    role: "assistant",
    content: greeting,
  };
}

function getActionIcon(action: ElvisAction) {
  if (action.type === "open_modal") {
    if (action.target === "login") return <LogIn className="w-3.5 h-3.5 shrink-0" />;
    return <UserPlus className="w-3.5 h-3.5 shrink-0" />;
  }
  if (action.type === "prompt") {
    return <Sparkles className="w-3.5 h-3.5 shrink-0" />;
  }
  switch (action.target) {
    case "venues":
      return <MapPin className="w-3.5 h-3.5 shrink-0" />;
    case "tour":
      return <Compass className="w-3.5 h-3.5 shrink-0" />;
    case "plot":
      return <Sliders className="w-3.5 h-3.5 shrink-0" />;
    case "rider":
      return <FileText className="w-3.5 h-3.5 shrink-0" />;
    case "poster":
      return <Palette className="w-3.5 h-3.5 shrink-0" />;
    case "bands":
      return <Users className="w-3.5 h-3.5 shrink-0" />;
    case "college-radio":
      return <Radio className="w-3.5 h-3.5 shrink-0" />;
    default:
      return <ArrowRight className="w-3.5 h-3.5 shrink-0" />;
  }
}

/**
 * Safely renders Elvis's plain-text reply with clean paragraph breaks and bullet lists.
 * Uses pure React elements (no raw HTML injection).
 */
function renderMessageText(text: string) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return null;
        const isBullet = line.startsWith("- ") || line.startsWith("• ") || /^\d+\.\s/.test(line);
        const cleanLine = line.replace(/^[-•]\s+/, "");
        if (isBullet && (line.startsWith("- ") || line.startsWith("• "))) {
          return (
            <div key={idx} className="flex items-start gap-2 leading-relaxed">
              <span className="text-[#4ADE80] mt-0.5 shrink-0">•</span>
              <span>{cleanLine}</span>
            </div>
          );
        }
        return (
          <p key={idx} className="leading-relaxed">
            {line}
          </p>
        );
      })}
    </div>
  );
}

export default function ElvisChatWidget({
  activeTab,
  bandProfile,
  isLoggedIn,
  onNavigateTab,
  onOpenModal,
  onUpdateBandProfile,
}: ElvisChatWidgetProps) {
  // Always starts minimized unless the user clicks Elvis
  const [isOpen, setIsOpen] = useState<boolean>(false);

  const [messages, setMessages] = useState<ElvisMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed?.messages) && parsed.messages.length > 0) {
          return parsed.messages;
        }
      }
    } catch {
      // ignore storage issues
    }
    return [createWelcomeMessage(bandProfile?.name)];
  });

  const [tourStep, setTourStep] = useState<number>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.tourStep === "number" && parsed.tourStep >= 0 && parsed.tourStep <= 6) {
          return parsed.tourStep;
        }
      }
    } catch {
      // ignore
    }
    return 0;
  });

  const [inputVal, setInputVal] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ messages: messages.slice(-24), tourStep })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [messages, tourStep]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, messages, isLoading]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const userMessage: ElvisMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInputVal("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/elvis/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages
            .filter((m) => !m.isError)
            .slice(-16)
            .map((m) => ({
              role: m.role === "assistant" ? "model" : "user",
              content: m.content,
            })),
          bandProfile,
          currentPage: activeTab,
          tourStep,
          isLoggedIn,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data?.error || `Server responded with status ${response.status}`);
      }

      let profileUpdatedNote: string | undefined;
      if (data.profileUpdate && typeof data.profileUpdate === "object") {
        const updates: Partial<ElvisBandProfile> = {};
        const labels: string[] = [];
        if (data.profileUpdate.name) {
          updates.name = data.profileUpdate.name;
          labels.push(data.profileUpdate.name);
        }
        if (data.profileUpdate.genre) {
          updates.genre = data.profileUpdate.genre;
          labels.push(data.profileUpdate.genre);
        }
        if (data.profileUpdate.city) {
          updates.city = data.profileUpdate.city;
          labels.push(data.profileUpdate.city);
        }
        if (data.profileUpdate.vibe) {
          updates.vibe = data.profileUpdate.vibe;
        }
        if (Object.keys(updates).length > 0) {
          onUpdateBandProfile(updates);
          profileUpdatedNote = `Band profile updated: ${labels.join(" · ") || "saved"}`;
        }
      }

      let navigatedNote: string | undefined;
      if (data.autoNavigateTab && typeof data.autoNavigateTab === "string") {
        onNavigateTab(data.autoNavigateTab as ElvisNavTab);
        navigatedNote = `Opened ${TAB_DISPLAY_NAMES[data.autoNavigateTab] || data.autoNavigateTab}`;
      }

      if (typeof data.tourStep === "number" && data.tourStep >= 0 && data.tourStep <= 6) {
        setTourStep(data.tourStep);
      }

      const elvisReply: ElvisMessage = {
        id: `elvis-${Date.now()}`,
        role: "assistant",
        content:
          typeof data.reply === "string" && data.reply.trim()
            ? data.reply.trim()
            : "Alright now, friend — tell me what we're setting up next.",
        actions: Array.isArray(data.actions) ? data.actions : [],
        profileUpdatedNote,
        navigatedNote,
      };

      setMessages((prev) => [...prev, elvisReply]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `elvis-err-${Date.now()}`,
          role: "assistant",
          content:
            err?.message ||
            "Hit a little static backstage, friend. Give that another try in a moment.",
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleActionClick = (action: ElvisAction) => {
    if (action.type === "navigate") {
      onNavigateTab(action.target as ElvisNavTab);
      return;
    }
    if (action.type === "open_modal") {
      onOpenModal(action.target as ElvisModalTarget);
      return;
    }
    if (action.type === "prompt") {
      sendMessage(action.target);
    }
  };

  const handleResetChat = () => {
    setMessages([createWelcomeMessage(bandProfile?.name)]);
    setTourStep(0);
    setInputVal("");
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const activeTourMeta = tourStep > 0 ? TOUR_STEPS[tourStep - 1] : null;
  const hasUserSpoken = messages.some((m) => m.role === "user");

  return (
    <div
      id="elvis-virtual-chat-root"
      className="fixed bottom-[76px] md:bottom-6 right-3 sm:right-6 z-[96] flex flex-col items-end"
    >
      {/* Expanded Chat Drawer (only visible after user clicks Elvis) */}
      {isOpen && (
        <section
          id="elvis-chat-drawer"
          aria-label="Chat with Elvis, GigLizard Virtual Tour Guide"
          className="w-[calc(100vw-1.5rem)] sm:w-[400px] h-[min(74vh,600px)] bg-[#0E1319] border border-white/15 rounded-2xl shadow-2xl shadow-black/80 flex flex-col overflow-hidden animate-fade-in"
        >
          {/* Header */}
          <header className="px-4 py-3 bg-[#121922] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-[#4ADE80]/80 bg-[#0B0E11] shrink-0">
                <img
                  src={elvisAvatar}
                  alt="Elvis, GigLizard Virtual Tour Guide"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-white leading-tight flex items-center gap-1.5">
                  <span>Elvis</span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4ADE80]">
                    Tour Guide
                  </span>
                </h2>
                <p className="text-xs text-slate-300 truncate">
                  Site navigation &amp; step-by-step tour setup
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                title="Start a fresh chat"
                aria-label="Start a fresh chat with Elvis"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Minimize Elvis"
                aria-label="Minimize Elvis chat"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Guided 6-Step Tour Setup Progress Strip (shows when walkthrough is active) */}
          {activeTourMeta && (
            <div className="px-4 py-2.5 bg-[#11211A] border-b border-[#4ADE80]/25 space-y-2 shrink-0">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#4ADE80] flex items-center gap-1.5 truncate">
                  <Compass className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Tour Setup · Step {activeTourMeta.step}/6: {activeTourMeta.title}
                  </span>
                </span>
                {activeTourMeta.step < 6 && (
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() =>
                      sendMessage(
                        `Ready for Step ${activeTourMeta.step + 1}: ${TOUR_STEPS[activeTourMeta.step].title}`
                      )
                    }
                    className="text-[11px] font-bold text-[#0B0E11] bg-[#4ADE80] hover:bg-[#5CE68F] px-2.5 py-1 rounded-md shrink-0 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Next Step →
                  </button>
                )}
              </div>
              <div className="grid grid-cols-6 gap-1" aria-hidden="true">
                {TOUR_STEPS.map((s) => (
                  <div
                    key={s.step}
                    className={`h-1 rounded-full transition-colors ${
                      s.step <= tourStep ? "bg-[#4ADE80]" : "bg-white/15"
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Scrollable Message Thread */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-[#0B0E11]">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"} gap-1.5`}
                >
                  <div
                    className={`flex items-end gap-2 max-w-[90%] ${
                      isUser ? "flex-row-reverse" : "flex-row"
                    }`}
                  >
                    {!isUser && (
                      <img
                        src={elvisAvatar}
                        alt=""
                        aria-hidden="true"
                        className="w-7 h-7 rounded-full object-cover border border-white/15 shrink-0 mb-0.5"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <div
                      className={`px-3.5 py-2.5 rounded-2xl text-[13.5px] ${
                        isUser
                          ? "bg-[#4ADE80] text-[#070A0D] font-medium rounded-br-sm"
                          : msg.isError
                          ? "bg-[#2A1418] border border-red-400/35 text-red-100 rounded-bl-sm"
                          : "bg-[#151C24] border border-white/10 text-slate-100 rounded-bl-sm"
                      }`}
                    >
                      {renderMessageText(msg.content)}

                      {msg.profileUpdatedNote && (
                        <div className="mt-2 pt-2 border-t border-white/10 flex items-center gap-1.5 text-[11px] font-semibold text-[#4ADE80]">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{msg.profileUpdatedNote}</span>
                        </div>
                      )}

                      {msg.navigatedNote && (
                        <div className="mt-2 pt-2 border-t border-white/10 flex items-center gap-1.5 text-[11px] font-semibold text-[#F59E0B]">
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                          <span>{msg.navigatedNote}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Interactive One-Tap Action Buttons from Elvis */}
                  {!isUser && msg.actions && msg.actions.length > 0 && (
                    <div className="pl-9 flex flex-wrap gap-1.5 max-w-[92%]">
                      {msg.actions.map((action, idx) => (
                        <button
                          key={`${msg.id}-act-${idx}`}
                          type="button"
                          onClick={() => handleActionClick(action)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#162820] hover:bg-[#1E3B2E] border border-[#4ADE80]/40 text-xs font-semibold text-[#4ADE80] hover:text-white transition-colors cursor-pointer"
                        >
                          {getActionIcon(action)}
                          <span>{action.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Starter Quick Prompts (shown before user's first message) */}
            {!hasUserSpoken && !isLoading && (
              <div className="pl-9 space-y-2 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Quick Ways Elvis Can Help
                </p>
                <div className="flex flex-col gap-1.5">
                  {QUICK_STARTERS.map((starter) => (
                    <button
                      key={starter.label}
                      type="button"
                      onClick={() => sendMessage(starter.prompt)}
                      className="text-left px-3 py-2 rounded-xl bg-[#121922] hover:bg-[#182430] border border-white/10 hover:border-[#4ADE80]/45 text-xs font-medium text-slate-100 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span>{starter.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Loading Indicator */}
            {isLoading && (
              <div className="flex items-end gap-2">
                <img
                  src={elvisAvatar}
                  alt=""
                  aria-hidden="true"
                  className="w-7 h-7 rounded-full object-cover border border-white/15 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-[#151C24] border border-white/10 text-xs text-slate-300 flex items-center gap-2">
                  <span className="inline-flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] animate-bounce [animation-delay:300ms]" />
                  </span>
                  <span>Elvis is slipping on his blue suede shoes to walk you through it.</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(inputVal);
            }}
            className="p-3 bg-[#121922] border-t border-white/10 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Ask Elvis to plan a tour or open a tool..."
              maxLength={600}
              disabled={isLoading}
              aria-label="Message Elvis"
              className="flex-1 bg-[#0B0E11] border border-white/15 focus:border-[#4ADE80] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 outline-none transition-colors disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!inputVal.trim() || isLoading}
              aria-label="Send message to Elvis"
              className="w-10 h-10 rounded-xl bg-[#4ADE80] hover:bg-[#5CE68F] disabled:bg-white/10 disabled:text-slate-500 text-[#070A0D] flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Minimized Floating Launcher Button (default state until clicked) */}
      {!isOpen && (
        <button
          id="elvis-chat-launcher"
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Elvis virtual tour guide chat"
          className="group flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-full bg-[#11161C]/95 hover:bg-[#172029] border border-[#4ADE80]/50 hover:border-[#4ADE80] shadow-xl shadow-black/75 backdrop-blur-md transition-all duration-200 cursor-pointer"
        >
          <span className="relative w-11 h-11 rounded-full overflow-hidden border-2 border-[#4ADE80] bg-[#0B0E11] shrink-0">
            <img
              src={elvisAvatar}
              alt="Elvis"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              referrerPolicy="no-referrer"
            />
          </span>
          <span className="text-left leading-tight">
            <span className="block text-sm font-bold text-white group-hover:text-[#4ADE80] transition-colors">
              Ask Elvis
            </span>
            <span className="block text-[11px] font-medium text-slate-300">
              Tour Guide
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
