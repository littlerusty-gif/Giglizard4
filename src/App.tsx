import React, { useState, useEffect, useRef } from "react";
import { analytics } from "@heycatch/sdk";
import { App as CapacitorApp } from "@capacitor/app";
import { Venue, StageElement, TechRider, PosterConfig, UserAccount } from "./types";
import Home from "./components/Home";
import VenueDirectory from "./components/VenueDirectory";
import StagePlotDesigner, { PRESET_ROCK_4PIECE, PRESET_PROFESSIONAL_LIVE_BAND } from "./components/StagePlotDesigner";
import TechRiderBuilder from "./components/TechRiderBuilder";
import PosterDesigner from "./components/PosterDesigner";
import BandAdvisor from "./components/BandAdvisor";
import ElvisChatWidget from "./components/ElvisChatWidget";
import BandDirectory from "./components/BandDirectory";
import CollegeRadioDirectory from "./components/CollegeRadioDirectory";
import TourScheduler from "./components/TourScheduler";
import AdminDashboard from "./components/AdminDashboard";
import SecurityShieldModal from "./components/SecurityShieldModal";
import EditAccountModal from "./components/EditAccountModal";
import PayPalAccessModal from "./components/PayPalAccessModal";
import ResetPasswordModal from "./components/ResetPasswordModal";
import UserLoginModal from "./components/UserLoginModal";
import TermsOfServiceModal from "./components/TermsOfServiceModal";
import ArtistRegistrationModal from "./components/ArtistRegistrationModal";
import AboutMissionModal from "./components/AboutMissionModal";
import SatisfactionGuaranteeModal from "./components/SatisfactionGuaranteeModal";
import PricingPage from "./components/PricingPage";
import ComparisonPage from "./components/ComparisonPage";
import VsRivalPage from "./components/VsRivalPage";
import { getVsCompetitorBySlug, VS_ALIAS_TO_CANONICAL } from "./data/vsCompetitors";
import AboutPage from "./components/AboutPage";
import FeaturesPage from "./components/FeaturesPage";
import TouringGuidePage from "./components/TouringGuidePage";
import ChangelogPage from "./components/ChangelogPage";
import { CustomersPage } from "./components/CustomersPage";
import VerificationPage from "./components/VerificationPage";
import TourAdviceHub from "./components/TourAdviceHub";
import TourArticlePage from "./components/TourArticlePage";
import BlogIndex from "./components/BlogIndex";
import BlogPost from "./components/BlogPost";
import PrivacyPolicyPage from "./components/PrivacyPolicyPage";
import ContactPage from "./components/ContactPage";
import { TOUR_ARTICLES, getArticleBySlug } from "./data/tourArticles";
import { fetchAllHeyCatchArticles, HEYCATCH_API_KEY } from "./utils/heycatchBlog";
import { WEEKLY_BLOG_POSTS } from "./data/weeklyBlogPosts";
import Footer from "./components/Footer";
import { Breadcrumbs, RelatedLinks } from "./components/RelatedLinks";
import gigLizardLogo from "./assets/images/giglizard_logo_hd.png";
import BrandMark from "./components/BrandMark";
import { initGA4, recordLiveVisit } from "./utils/analyticsStore";
import { isBandBanned, isPerpetualPassEmail, normalizeUserUnlockFields, DEFAULT_FREE_UNLOCKS } from "./utils/accessControl";
import { insertProfile, supabase, resolveAccountFromDatabase, linkAuthUidToBand } from "./lib/supabase";
import {
  ACCOUNT_STORAGE_KEY,
  SESSION_EXPIRES_AT_KEY,
  clearAuthSessionStorage,
  ensureAuthSessionStarted,
  getRemainingSessionMs,
  isAuthSessionActive,
  isAuthSessionExpired,
  loadPersistedAccount,
  savePersistedAccount,
  startAuthSession
} from "./utils/sessionManager";
import { 
  syncLocalBandsAndVenuesToSupabase, 
  downloadEmbeddedBandsAndVenuesCSV, 
  MigrationSyncResult 
} from "./utils/adminMigration";
import {
  ProgrammaticVenueRoute,
  parseProgrammaticVenuePath,
  resolveVenueCanonicalRedirect,
  getIndexableCityHubs
} from "./utils/venueSeoRoutes";
import { useDirectoryCounts } from "./utils/directoryCounts";
import { updatePageSeo } from "./utils/seoManager";
import { 
  Music, MapPin, Sliders, FileText, Image, MessageSquare, 
  Settings, Sparkles, CheckCircle, Info, Calendar, Users,
  Compass, Navigation, ShieldCheck, BarChart3, Crown, LogIn, HelpCircle,
  RefreshCw, Download, CheckCircle2, AlertTriangle, X, Menu, DollarSign, Scale,
  UserCheck, Building, Clock, BookOpen, Palette, ChevronDown, ChevronRight, Radio
} from "lucide-react";

// Default preset values for first-load
const INITIAL_BAND_PROFILE = {
  name: "Dr Hadit",
  genre: "Alternative Rock / Pacific NW",
  city: "Seattle, WA",
  vibe: "High-octane Pacific Northwest rock with heavy overdrive riffs and soaring anthems"
};

const INITIAL_RIDER_INPUTS = [
  { channel: 1, instrument: "Kick Drum", micOrDi: "Beta 52", stand: "Short Boom", phantomPower: false, notes: "Compress heavily in FOH" },
  { channel: 2, instrument: "Snare Drum", micOrDi: "SM57", stand: "Short Boom", phantomPower: false, notes: "High snare pop requested" },
  { channel: 3, instrument: "Bass Amp DI", micOrDi: "Active DI Box", stand: "None", phantomPower: true, notes: "Direct post-EQ balanced lines" },
  { channel: 4, instrument: "Guitar Amp Left", micOrDi: "SM57", stand: "Short Boom", phantomPower: false, notes: "Pan left 25%" },
  { channel: 5, instrument: "Lead Vocals", micOrDi: "SM58", stand: "Tall Boom", phantomPower: false, notes: "Reverb & Delay requested" },
  { channel: 6, instrument: "Backing Vocals (Drums)", micOrDi: "SM58", stand: "Tall Boom", phantomPower: false, notes: "Noise gate needed" }
];

export default function GigLizardApp() {
  const { venueCountStr, bandCountStr } = useDirectoryCounts();
  type TabType = "home" | "venues" | "plot" | "rider" | "poster" | "advisor" | "bands" | "college-radio" | "tour" | "pricing" | "admin" | "compare" | "about" | "features" | "guide" | "changelog" | "customers" | "verification" | "articles" | "blog" | "privacy" | "contact";
  const validTabs: TabType[] = ["home", "venues", "plot", "rider", "poster", "advisor", "bands", "college-radio", "tour", "pricing", "admin", "compare", "about", "features", "guide", "changelog", "customers", "verification", "articles", "blog", "privacy", "contact"];

  // Mobile navigation drawer & mobile bottom-sheet states
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileDirectoriesOpen, setIsMobileDirectoriesOpen] = useState(false);
  const [isMobileToolsOpen, setIsMobileToolsOpen] = useState(false);
  // Desktop Directories & Free Tools dropdown states
  const [isDirectoriesDropdownOpen, setIsDirectoriesDropdownOpen] = useState(false);
  const directoriesDropdownRef = useRef<HTMLDivElement>(null);
  const [isToolsDropdownOpen, setIsToolsDropdownOpen] = useState(false);
  const toolsDropdownRef = useRef<HTMLDivElement>(null);

  // Close desktop dropdowns when clicking outside or pressing Escape
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (directoriesDropdownRef.current && !directoriesDropdownRef.current.contains(event.target as Node)) {
        setIsDirectoriesDropdownOpen(false);
      }
      if (toolsDropdownRef.current && !toolsDropdownRef.current.contains(event.target as Node)) {
        setIsToolsDropdownOpen(false);
      }
    }
    function handleDropdownEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsDirectoriesDropdownOpen(false);
        setIsToolsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleDropdownEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleDropdownEscape);
    };
  }, []);

  // Lock body scroll & close any open mobile menu/sheet on Escape key
  useEffect(() => {
    const anyMobileOverlayOpen = isMobileMenuOpen || isMobileDirectoriesOpen || isMobileToolsOpen;
    if (!anyMobileOverlayOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
        setIsMobileDirectoriesOpen(false);
        setIsMobileToolsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileMenuOpen, isMobileDirectoriesOpen, isMobileToolsOpen]);

  // Android back-swipe / double-tap exit state
  const [showExitToast, setShowExitToast] = useState(false);
  const lastBackPressTimeRef = useRef<number>(0);

  const getInitialArticleSlug = (): string | null => {
    try {
      const cleanPath = window.location.pathname.toLowerCase().replace(/\/$/, "");
      if (cleanPath.startsWith("/articles/")) {
        return cleanPath.replace(/^\/articles\//, "");
      }
      const rawHash = window.location.hash.replace("#", "").toLowerCase();
      if (rawHash.startsWith("articles/")) {
        return rawHash.replace(/^articles\//, "");
      }
    } catch (_) {}
    return null;
  };

  const getInitialBlogSlug = (): string | null => {
    try {
      const cleanPath = window.location.pathname.toLowerCase().replace(/\/$/, "");
      if (cleanPath.startsWith("/blog/")) {
        return cleanPath.replace(/^\/blog\//, "");
      }
      const rawHash = window.location.hash.replace("#", "").toLowerCase();
      if (rawHash.startsWith("blog/")) {
        return rawHash.replace(/^blog\//, "");
      }
    } catch (_) {}
    return null;
  };

  const getInitialBandFilterSlug = (): string | null => {
    try {
      const cleanPath = window.location.pathname.toLowerCase().replace(/\/$/, "");
      if (cleanPath.startsWith("/bands/") && cleanPath.length > "/bands/".length) {
        return decodeURIComponent(cleanPath.replace(/^\/bands\//, ""));
      }
    } catch (_) {}
    return null;
  };

  const [selectedArticleSlug, setSelectedArticleSlug] = useState<string | null>(getInitialArticleSlug);
  const [selectedBlogSlug, setSelectedBlogSlug] = useState<string | null>(getInitialBlogSlug);
  const [bandFilterSlug, setBandFilterSlug] = useState<string | null>(getInitialBandFilterSlug);

  // Blog article count (Guide: Hide "Blog" nav link when total is 0)
  const [hasBlogArticles, setHasBlogArticles] = useState<boolean>(() => WEEKLY_BLOG_POSTS.length > 0);
  useEffect(() => {
    fetchAllHeyCatchArticles(HEYCATCH_API_KEY).then(res => {
      setHasBlogArticles((res.total || 0) > 0 || (res.articles && res.articles.length > 0));
    }).catch(() => {});
  }, []);

  const isStoredAccountOwner = (): boolean => {
    try {
      const acc = loadPersistedAccount();
      if (!acc) return false;
      return (acc.contactEmail || acc.email || "").trim().toLowerCase() === "littlerusty@gmail.com";
    } catch {
      return false;
    }
  };

  const getInitialStagePlotBandId = (): string | null => {
    try {
      // 1. Check path: /stage-plot/:bandId
      const path = window.location.pathname;
      const pathMatch = path.match(/^\/stage-plot\/([a-zA-Z0-9_-]+)/i);
      if (pathMatch && pathMatch[1]) return decodeURIComponent(pathMatch[1]);

      // 2. Check hash: #stage-plot/:bandId or #stage-plot=:bandId
      const rawHash = window.location.hash.replace("#", "");
      const hashMatch = rawHash.match(/^stage-plot[\/=:]([a-zA-Z0-9_-]+)/i);
      if (hashMatch && hashMatch[1]) return decodeURIComponent(hashMatch[1]);

      // 3. Check query param: ?stage-plot=:bandId or ?stagePlot=:bandId
      const urlParams = new URLSearchParams(window.location.search);
      const qParam = urlParams.get("stage-plot") || urlParams.get("stagePlot");
      if (qParam) return decodeURIComponent(qParam);
    } catch (e) {
      console.error(e);
    }
    return null;
  };

  const getInitialTab = (): TabType => {
    try {
      // Check if arriving via direct shareable stage-plot link
      if (getInitialStagePlotBandId()) return "plot";

      const isOwner = isStoredAccountOwner();

      // Check path first
      const cleanPath = window.location.pathname.toLowerCase().replace(/\/$/, "");
      if (cleanPath === "/pricing") return "pricing";
      if (cleanPath === "/compare" || cleanPath.startsWith("/vs")) return "compare";
      if (cleanPath === "/about" || cleanPath === "/mission") return "about";
      if (cleanPath === "/features" || cleanPath === "/tools") return "features";
      if (cleanPath === "/changelog" || cleanPath === "/updates") return "changelog";
      if (cleanPath === "/customers" || cleanPath === "/stories" || cleanPath === "/case-studies") return "customers";
      if (cleanPath === "/guide" || cleanPath.includes("touring-guide") || cleanPath.includes("tour-guide") || cleanPath.includes("playbook")) return "guide";
      if (cleanPath === "/venues" || cleanPath.startsWith("/venues/")) return "venues";
      if (cleanPath === "/bands" || cleanPath.startsWith("/bands/")) return "bands";
      if (cleanPath === "/college-radio" || cleanPath === "/radio") return "college-radio";
      if (cleanPath === "/tour") return "tour";
      if (cleanPath === "/plot" || cleanPath === "/stage-plot" || cleanPath === "/tools/stage-plot") return "plot";
      if (cleanPath === "/rider" || cleanPath === "/tech-rider") return "rider";
      if (cleanPath === "/poster" || cleanPath === "/poster-designer" || cleanPath === "/tools/poster-designer") return "poster";
      if (cleanPath === "/advisor" || cleanPath === "/help" || cleanPath === "/faq") return "advisor";
      if (cleanPath === "/verification" || cleanPath === "/verification-log" || cleanPath === "/audit" || cleanPath === "/freshness") return "verification";
      if (cleanPath === "/articles" || cleanPath === "/tour-advice" || cleanPath.startsWith("/articles/")) return "articles";
      if (cleanPath === "/blog" || cleanPath.startsWith("/blog/")) return "blog";
      if (cleanPath === "/privacy" || cleanPath === "/privacy-policy") return "privacy";
      if (cleanPath === "/contact" || cleanPath === "/contact-us") return "contact";

      const rawHash = window.location.hash.replace("#", "").toLowerCase();
      if (rawHash === "venues" || rawHash.startsWith("venues/")) return "venues";
      if (rawHash === "college-radio" || rawHash === "radio") return "college-radio";
      if (rawHash === "verification") return "verification";
      if (rawHash === "dashboard" || rawHash === "admin") return isOwner ? "admin" : "home";
      if (rawHash.startsWith("stage-plot")) return "plot";
      if (rawHash === "compare" || rawHash === "vs" || rawHash === "comparison") return "compare";
      if (rawHash === "about" || rawHash === "mission") return "about";
      if (rawHash === "features" || rawHash === "tools") return "features";
      if (rawHash === "changelog" || rawHash === "updates") return "changelog";
      if (rawHash === "customers" || rawHash === "stories" || rawHash === "case-studies") return "customers";
      if (rawHash === "contact" || rawHash === "contact-us") return "contact";
      if (rawHash === "guide" || rawHash.includes("touring-guide")) return "guide";
      if (validTabs.includes(rawHash as TabType)) {
        if (rawHash === "admin" && !isOwner) return "home";
        return rawHash as TabType;
      }

      const urlParams = new URLSearchParams(window.location.search);
      const rawParam = urlParams.get("tab")?.toLowerCase() || "";
      if (rawParam === "dashboard" || rawParam === "admin") return isOwner ? "admin" : "home";
      if (rawParam === "compare" || rawParam === "vs" || rawParam === "comparison") return "compare";
      if (rawParam === "about") return "about";
      if (rawParam === "features") return "features";
      if (rawParam === "changelog") return "changelog";
      if (rawParam === "customers") return "customers";
      if (rawParam === "guide" || rawParam.includes("touring-guide")) return "guide";
      if (validTabs.includes(rawParam as TabType)) {
        if (rawParam === "admin" && !isOwner) return "home";
        return rawParam as TabType;
      }
    } catch (e) {
      console.error(e);
    }
    return "home";
  };

  const [publicStagePlotBandId, setPublicStagePlotBandId] = useState<string | null>(getInitialStagePlotBandId);

  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showEditAccountModal, setShowEditAccountModal] = useState(false);
  const [showPayPalModal, setShowPayPalModal] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [showUserLoginModal, setShowUserLoginModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showArtistRegistrationModal, setShowArtistRegistrationModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showGuaranteeModal, setShowGuaranteeModal] = useState(false);
  const [loginModalMode, setLoginModalMode] = useState<"login" | "signup" | "forgot">("login");
  const [loginModalEmail, setLoginModalEmail] = useState("");
  const [loginModalRole, setLoginModalRole] = useState<"Band" | "Venue" | "Sound Engineer" | "Guest">("Band");

  const handleOpenSignIn = (role: "Band" | "Venue" | "Sound Engineer" | "Guest" = "Band") => {
    setLoginModalRole(role);
    setLoginModalMode("login");
    setShowUserLoginModal(true);
  };

  // User Accounts State (restored from storage only if within the 30-minute session window)
  const [currentAccount, setCurrentAccount] = useState<UserAccount | null>(() => {
    // Clear any stale legacy localStorage keys
    try {
      localStorage.removeItem("giglizard_active_user");
    } catch (_) {}

    // Purge any banned bands from custom storage on initialization
    try {
      const savedBands = localStorage.getItem("custom_available_bands_v1");
      if (savedBands) {
        const parsedBands = JSON.parse(savedBands);
        if (Array.isArray(parsedBands)) {
          const cleanedBands = parsedBands.filter(b => !isBandBanned(b?.contactEmail, b?.name));
          localStorage.setItem("custom_available_bands_v1", JSON.stringify(cleanedBands));
        }
      }
    } catch (_) {}

    const parsed = loadPersistedAccount();
    if (parsed) {
      try {
        if ((!parsed.contactEmail && !parsed.email) || isBandBanned(parsed?.contactEmail, parsed?.name)) {
          clearAuthSessionStorage();
          return null;
        }

        const isOwner = parsed.contactEmail?.trim().toLowerCase() === "littlerusty@gmail.com" ||
                        isPerpetualPassEmail(parsed?.contactEmail) ||
                        parsed.name?.trim().toLowerCase() === "littlerusty";

        if (isOwner) {
          const ownerAccount: UserAccount = {
            ...parsed,
            id: parsed.id || "41c6fde8-9462-4402-a0f1-79155786fb03",
            email: "littlerusty@gmail.com",
            contactEmail: "littlerusty@gmail.com",
            role: parsed.role || "Band",
            type: "Band",
            name: "Dr Hadit", // Explicitly ensure Dr Hadit, never email prefix or stale cache
            hasPaidAccess: true,
            isPremium: true,
            autoRenew: true,
            accessExpiresAt: new Date(Date.now() + 36500 * 24 * 60 * 60 * 1000).toISOString()
          };
          savePersistedAccount(ownerAccount);
          return ownerAccount;
        }

        // If stale name was email prefix 'littlerusty', fix it
        if (parsed.name === "littlerusty") {
          parsed.name = "Dr Hadit";
        }
        const normalizedParsed = normalizeUserUnlockFields(parsed);
        savePersistedAccount(normalizedParsed);

        return normalizedParsed;
      } catch (e) { console.error(e); }
    }
    return null;
  });

  // 1. Initial user mirrors any valid unexpired persisted account (never mock data)
  const [currentUser, setCurrentUser] = useState<any | null>(() => {
    const restored = loadPersistedAccount();
    if (!restored || isBandBanned(restored?.contactEmail, restored?.name)) return null;
    const email = restored.email || restored.contactEmail || "";
    const isOwner = email.trim().toLowerCase() === "littlerusty@gmail.com" || isPerpetualPassEmail(email);
    return {
      id: restored.id || "local-user",
      email,
      name: isOwner ? "Dr Hadit" : restored.name,
      city: restored.city,
      role: restored.role || restored.type || "Band",
      free_unlocks: restored.free_unlocks ?? DEFAULT_FREE_UNLOCKS,
      unlocked_band_ids: restored.unlocked_band_ids ?? [],
      isVip: Boolean(isOwner || restored.isPremium || restored.hasPaidAccess)
    };
  });
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(() => {
    try {
      if (isAuthSessionExpired()) return false;
      return Object.keys(localStorage).some(k => k.startsWith("sb-") && k.endsWith("-auth-token"));
    } catch {
      return false;
    }
  });

  // Admin Data Migration / Seed Tool State
  const [isSyncingSupabase, setIsSyncingSupabase] = useState(false);
  const [syncStatusProgress, setSyncStatusProgress] = useState<string | null>(null);
  const [syncToastMessage, setSyncToastMessage] = useState<{ text: string; type: "success" | "error" | "info" } | null>(null);

  // 2. Resolve the real session on load with database priority & 30-minute session enforcement
  useEffect(() => {
    // Clear any stale legacy keys immediately
    try {
      localStorage.removeItem("giglizard_active_user");
    } catch (_) {}

    const expireSessionNow = async (notifyUser = false) => {
      clearAuthSessionStorage();
      setCurrentUser(null);
      setCurrentAccount(null);
      analytics.resetIdentity();
      try {
        await supabase.auth.signOut();
      } catch (_) {}
      if (notifyUser) {
        setSyncToastMessage({
          text: "Your 30-minute session expired. Please sign in again.",
          type: "info"
        });
      }
    };

    const hydrateFromSupabaseSession = async (session: any, isFreshSignIn: boolean) => {
      // If a recorded 30-minute session already expired before reload, sign out cleanly
      if (!isFreshSignIn && isAuthSessionExpired()) {
        await expireSessionNow(false);
        return;
      }

      if (isFreshSignIn && !isAuthSessionActive()) {
        startAuthSession();
      } else {
        ensureAuthSessionStarted();
      }

      // Explicitly link auth.uid() to user_id in public.bands matching official_email
      await linkAuthUidToBand(session.user.id, session.user.email || "");

      // Check database prioritizing public.bands then public.profiles
      const resolved = await resolveAccountFromDatabase(session.user.id, session.user.email);
      const isVip = session.user.email === 'giglizard.us@gmail.com' || isPerpetualPassEmail(session.user.email) || resolved.isOwner;

      const roleType = (resolved.role || "Band") as any;
      const finalName = resolved.isOwner || session.user.email?.trim().toLowerCase() === "littlerusty@gmail.com"
        ? "Dr Hadit"
        : resolved.name;

      const mappedAccount: UserAccount = normalizeUserUnlockFields({
        id: resolved.bandRecord?.id || resolved.profileRecord?.id || session.user.id,
        email: session.user.email || "",
        role: roleType,
        type: roleType,
        name: finalName,
        city: resolved.city,
        isPremium: Boolean(resolved.profileRecord?.is_premium || resolved.profileRecord?.is_paid || isVip),
        hasPaidAccess: Boolean(resolved.profileRecord?.is_paid || resolved.profileRecord?.is_premium || isVip),
        autoRenew: Boolean(resolved.profileRecord?.auto_renew ?? true),
        accessExpiresAt: resolved.profileRecord?.access_expires_at || (isVip ? new Date(Date.now() + 36500 * 24 * 60 * 60 * 1000).toISOString() : undefined),
        contactEmail: resolved.bandRecord?.official_email || resolved.profileRecord?.contact_email || resolved.profileRecord?.email || session.user.email || "",
        genre: Array.isArray(resolved.bandRecord?.genres)
          ? resolved.bandRecord.genres.join(", ")
          : (resolved.bandRecord?.genres || resolved.profileRecord?.genres || resolved.profileRecord?.genre || undefined),
        bio: resolved.bandRecord?.bio || resolved.profileRecord?.bio || undefined,
        website: resolved.bandRecord?.website || resolved.profileRecord?.website || resolved.profileRecord?.primary_link || undefined,
        epkUrl: resolved.bandRecord?.epk_url || resolved.profileRecord?.epk_url || undefined,
        musicUrl: resolved.bandRecord?.music_url || resolved.profileRecord?.music_url || undefined,
        free_unlocks: typeof resolved.profileRecord?.free_unlocks === "number" ? resolved.profileRecord.free_unlocks : DEFAULT_FREE_UNLOCKS,
        unlocked_band_ids: Array.isArray(resolved.profileRecord?.unlocked_band_ids) ? resolved.profileRecord.unlocked_band_ids : [],
        experienceLevel: resolved.bandRecord?.touring_tier
          ? (resolved.bandRecord.touring_tier.includes("National") ? "National Act" : resolved.bandRecord.touring_tier.includes("Regional") ? "Regional Tour" : "Local")
          : ((resolved.profileRecord?.experience_level as any) || "Local")
      });

      const userObj = {
        ...(resolved.profileRecord || {}),
        id: session.user.id,
        email: session.user.email,
        name: finalName,
        free_unlocks: mappedAccount.free_unlocks,
        unlocked_band_ids: mappedAccount.unlocked_band_ids,
        isVip
      };

      setCurrentUser(userObj);
      setCurrentAccount(mappedAccount);
      savePersistedAccount(mappedAccount);

      // HeyCatch identity: stable user id, email/name/plan in properties
      analytics.setIdentity(
        session.user.id,
        {
          email: session.user.email || "",
          name: finalName || session.user.email?.split("@")[0] || "Musician",
          plan: mappedAccount.hasPaidAccess ? "pro" : "free"
        },
        { signup_date: session.user.created_at }
      );
    };

    const initAuth = async () => {
      try {
        // Enforce 30-minute session expiry immediately on page load
        if (isAuthSessionExpired()) {
          await expireSessionNow(false);
          return;
        }

        // Get current active session from Supabase
        const { data: { session } } = await supabase.auth.getSession();

        if (session?.user) {
          await hydrateFromSupabaseSession(session, false);
        } else {
          // Preserve a valid unexpired 30-minute local/fallback account session across refreshes
          const restored = loadPersistedAccount();
          if (!restored) {
            setCurrentUser(null);
            setCurrentAccount(null);
          }
        }
      } catch (err) {
        console.error("Auth initialization error:", err);
        if (!loadPersistedAccount()) {
          setCurrentUser(null);
        }
      } finally {
        setIsAuthLoading(false);
      }
    };

    initAuth();

    // Listen for Supabase login / logout events
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_OUT") {
        // Explicit sign-out always clears auth state & session timer
        setCurrentUser(null);
        setCurrentAccount(null);
        clearAuthSessionStorage();
        analytics.resetIdentity();
        return;
      }

      if (session?.user) {
        await hydrateFromSupabaseSession(session, event === "SIGNED_IN");
      } else {
        // On INITIAL_SESSION with no Supabase session, do NOT wipe an active 30-minute session
        if (isAuthSessionExpired() || !loadPersistedAccount()) {
          setCurrentUser(null);
          setCurrentAccount(null);
          clearAuthSessionStorage();
          analytics.resetIdentity();
        }
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // 3. Enforce automatic sign-out once the 30-minute session window elapses (including across tab sleep/multi-tab)
  useEffect(() => {
    const isLoggedIn = Boolean(currentAccount?.contactEmail || currentAccount?.email || currentUser?.email);
    if (!isLoggedIn) return;

    const runExpiryCheck = async (notifyUser = true) => {
      if (isAuthSessionExpired() || !isAuthSessionActive()) {
        clearAuthSessionStorage();
        setCurrentUser(null);
        setCurrentAccount(null);
        analytics.resetIdentity();
        try {
          await supabase.auth.signOut();
        } catch (_) {}
        if (notifyUser) {
          setSyncToastMessage({
            text: "Your 30-minute session expired. Please sign in again.",
            type: "info"
          });
        }
      }
    };

    // Ensure a 30-minute window is anchored if somehow missing
    ensureAuthSessionStarted();
    const remainingMs = getRemainingSessionMs();

    if (remainingMs <= 0) {
      runExpiryCheck(false);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      runExpiryCheck(true);
    }, remainingMs + 250);

    const intervalId = window.setInterval(() => {
      if (isAuthSessionExpired()) {
        runExpiryCheck(true);
      }
    }, 30_000);

    const handleResumeCheck = () => {
      if (document.visibilityState === "visible" && isAuthSessionExpired()) {
        runExpiryCheck(true);
      }
    };

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === SESSION_EXPIRES_AT_KEY || e.key === ACCOUNT_STORAGE_KEY) {
        if (!e.newValue) {
          setCurrentUser(null);
          setCurrentAccount(null);
          analytics.resetIdentity();
        }
      }
    };

    document.addEventListener("visibilitychange", handleResumeCheck);
    window.addEventListener("focus", handleResumeCheck);
    window.addEventListener("storage", handleStorageSync);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleResumeCheck);
      window.removeEventListener("focus", handleResumeCheck);
      window.removeEventListener("storage", handleStorageSync);
    };
  }, [currentAccount?.contactEmail, currentAccount?.email, currentUser?.email]);

  const [activeTab, setActiveTabState] = useState<TabType>(getInitialTab);
  const [selectedVsSlug, setSelectedVsSlug] = useState<string | null>(() => {
    try {
      const cleanPath = window.location.pathname.toLowerCase().replace(/\/+$/, "");
      const resolvedPath = VS_ALIAS_TO_CANONICAL[cleanPath] || cleanPath;
      if (resolvedPath.startsWith("/vs/")) {
        const comp = getVsCompetitorBySlug(resolvedPath.slice("/vs/".length));
        return comp ? comp.slug : null;
      }
    } catch (_) {}
    return null;
  });
  const [programmaticVenueRoute, setProgrammaticVenueRoute] = useState<ProgrammaticVenueRoute | null>(() => {
    try {
      const cleanPath = window.location.pathname.replace(/\/$/, "");
      const cleanHash = window.location.hash.replace("#", "").replace(/\/$/, "");
      const candidatePath = cleanPath.startsWith("/venues/")
        ? cleanPath
        : cleanHash.startsWith("venues/")
        ? `/${cleanHash}`
        : "";
      if (candidatePath) {
        const redirectTarget = resolveVenueCanonicalRedirect(candidatePath);
        if (redirectTarget) {
          try {
            window.history.replaceState(null, "", redirectTarget);
          } catch (_) {}
          return parseProgrammaticVenuePath(redirectTarget);
        }
      }
      return parseProgrammaticVenuePath(cleanPath) || parseProgrammaticVenuePath(cleanHash);
    } catch (_) {
      return null;
    }
  });

  // Automatic Scroll-to-Top on View / Tab Mount / Change:
  // When activeTab changes (e.g., navigating to Poster Builder), instantly scroll to the top
  useEffect(() => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    } catch (_) {
      try {
        window.scrollTo(0, 0);
      } catch (__) {}
    }
  }, [activeTab]);

  // Track whether navigation state change originated from a browser popstate event
  const isNavigatingViaPopstateRef = useRef<boolean>(false);

  const TAB_PATH_MAP: Record<TabType, string> = {
    home: "/",
    venues: "/venues",
    bands: "/bands",
    "college-radio": "/college-radio",
    plot: "/tools/stage-plot",
    rider: "/rider",
    poster: "/tools/poster-designer",
    tour: "/tour",
    pricing: "/pricing",
    compare: "/compare",
    about: "/about",
    features: "/features",
    guide: "/touring-guide",
    changelog: "/changelog",
    customers: "/customers",
    verification: "/verification",
    advisor: "/faq",
    articles: "/articles",
    blog: "/blog",
    privacy: "/privacy",
    contact: "/contact",
    admin: "/admin"
  };

  const setActiveTab = (tab: TabType, pushToHistory = true) => {
    if (tab !== "venues") {
      setProgrammaticVenueRoute(null);
    }
    if (tab !== "bands") {
      setBandFilterSlug(null);
    }
    if (tab !== "articles") {
      setSelectedArticleSlug(null);
    }
    if (tab !== "blog") {
      setSelectedBlogSlug(null);
    }
    if (tab !== "compare") {
      setSelectedVsSlug(null);
    }
    if (tab === "admin" && currentAccount?.contactEmail?.trim().toLowerCase() !== "littlerusty@gmail.com") {
      setActiveTabState("home");
      try {
        window.history.replaceState({ tab: "home" }, "", "/");
      } catch (e) {}
      return;
    }
    setActiveTabState(tab);
    setIsDirectoriesDropdownOpen(false);
    setIsToolsDropdownOpen(false);
    setIsMobileDirectoriesOpen(false);
    try {
      const targetPath = (tab === "articles" && selectedArticleSlug)
        ? `/articles/${selectedArticleSlug}`
        : (tab === "blog" && selectedBlogSlug)
        ? `/blog/${selectedBlogSlug}`
        : (TAB_PATH_MAP[tab] || `/${tab}`);

      if (pushToHistory && !isNavigatingViaPopstateRef.current) {
        window.history.pushState({ tab, slug: selectedArticleSlug, blogSlug: selectedBlogSlug }, "", targetPath);
      } else {
        window.history.replaceState({ tab, slug: selectedArticleSlug, blogSlug: selectedBlogSlug }, "", targetPath);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectBlogArticle = (slug: string) => {
    setSelectedBlogSlug(slug);
    setActiveTabState("blog");
    try {
      window.history.pushState({ tab: "blog", blogSlug: slug }, "", `/blog/${slug}`);
    } catch (_) {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleNavigateBlogIndex = () => {
    setSelectedBlogSlug(null);
    setActiveTabState("blog");
    try {
      window.history.pushState({ tab: "blog" }, "", "/blog");
    } catch (_) {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectVsSlug = (slug: string | null) => {
    const matched = slug ? getVsCompetitorBySlug(slug) : null;
    if (matched) {
      setSelectedVsSlug(matched.slug);
      setActiveTabState("compare");
      try {
        window.history.pushState({ tab: "compare", vsSlug: matched.slug }, "", matched.canonicalPath);
      } catch (_) {}
    } else {
      setSelectedVsSlug(null);
      setActiveTabState("compare");
      try {
        window.history.pushState({ tab: "compare" }, "", "/compare");
      } catch (_) {}
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Normalize any alias route or trailing slash in the browser bar to its single canonical path on initial mount
  useEffect(() => {
    try {
      const rawPath = window.location.pathname;
      const lowerNoTrail = rawPath.length > 1 ? rawPath.replace(/\/+$/, "").toLowerCase() : "/";
      const aliasMap: Record<string, string> = {
        "/plot": "/tools/stage-plot",
        "/stage-plot": "/tools/stage-plot",
        "/poster": "/tools/poster-designer",
        "/poster-designer": "/tools/poster-designer",
        "/tools/tech-rider": "/rider",
        "/tech-rider": "/rider",
        "/advisor": "/faq",
        "/help": "/faq",
        "/tour-advice": "/articles",
        "/guide": "/touring-guide",
        "/tour-guide": "/touring-guide",
        "/privacy-policy": "/privacy",
        "/contact-us": "/contact",
        "/mission": "/about",
        "/tools": "/features",
        "/updates": "/changelog",
        "/stories": "/customers",
        "/case-studies": "/customers",
        "/verification-log": "/verification"
      };
      let targetPath: string | null = null;
      if (VS_ALIAS_TO_CANONICAL[lowerNoTrail]) {
        targetPath = VS_ALIAS_TO_CANONICAL[lowerNoTrail];
      } else if (lowerNoTrail === "/vs" || (lowerNoTrail.startsWith("/vs/") && !getVsCompetitorBySlug(lowerNoTrail.slice("/vs/".length)))) {
        targetPath = "/compare";
      } else if (aliasMap[lowerNoTrail]) {
        targetPath = aliasMap[lowerNoTrail];
      } else if (!lowerNoTrail.startsWith("/stage-plot/") && rawPath !== "/" && rawPath !== lowerNoTrail) {
        targetPath = lowerNoTrail;
      }
      if (targetPath) {
        window.history.replaceState(null, "", `${targetPath}${window.location.search}`);
      }
    } catch (_) {}
  }, []);

  // Ensure non-owner accounts cannot remain on admin tab
  useEffect(() => {
    if (activeTab === "admin" && currentAccount?.contactEmail?.trim().toLowerCase() !== "littlerusty@gmail.com") {
      setActiveTabState("home");
      try {
        window.history.replaceState(null, "", "/");
      } catch (e) {}
    }
  }, [currentAccount, activeTab]);

  // Set keyword-rich document title & self-canonical dynamically per active view/tab (D5.1)
  useEffect(() => {
    const titles: Record<string, string> = {
      home: "GigLizard — Nationwide Music Venue Directory & DIY Tour Booking Suite",
      venues: `650+ Live Music Stages & Verified Venue Booking Inboxes | GigLizard`,
      bands: "Touring Bands & Co-Bills ($9.99/mo) | GigLizard",
      "college-radio": "522+ US College Radio Contacts & Music Director Directory ($9.99/mo) | GigLizard",
      plot: "Free Stage Plot Maker & Band Input List Template | GigLizard",
      rider: "Tech Rider & Soundboard Patch Builder | GigLizard",
      poster: "Free Gig Poster Maker & Concert Flyer Generator | GigLizard",
      tour: "Tour Planner & Van Gas Calculator | GigLizard",
      pricing: "GigLizard Pricing - Free Venues, $9.99/mo Band & Radio Contacts",
      compare: "GigLizard vs Rivals - Sonicbids, Prism & Spreadsheets",
      about: "About GigLizard - Built by DIY Musicians in Portland",
      features: "GigLizard Features - Free Tour Planner, Plots & Riders",
      changelog: "GigLizard Changelog - Shipped Product Updates",
      customers: "GigLizard Case Studies - How DIY Bands Book Tours",
      advisor: "Tour Booking & Directory FAQ | GigLizard",
      faq: "Tour Booking & Directory FAQ | GigLizard",
      guide: "DIY Tour Playbook - How to Book & Route Live Shows",
      verification: "Directory Verification Log & Freshness Audits | GigLizard",
      articles: "Tour Advice Playbooks & Road Wisdom (20 Articles) | GigLizard",
      blog: "GigLizard Blog — Touring Strategies, Venue Insights & Road Wisdom",
      privacy: "GigLizard Privacy Policy - Data Protection & Cookie Disclosures",
      contact: "Contact GigLizard - Direct Founder & Booking Support",
      admin: "Owner Management Dashboard | GigLizard"
    };

    const descriptions: Record<string, string> = {
      home: `Find ${venueCountStr} music venues & ${bandCountStr} bands for free, plan tour routes with Google Maps, and create pro stage plots & riders—free for bands, $9.99/mo for band & radio contacts.`,
      venues: `Search ${venueCountStr} verified live music stages across the Lower 48 with direct booking emails, stage specs, and house PA details.`,
      bands: `Browse ${bandCountStr} active touring bands across the Lower 48 seeking co-bills and shared dates. $9.99/mo, cancel anytime.`,
      "college-radio": "Browse 522+ verified US college radio stations across all 50 states with music director submission emails, portals, websites, and phone lines. $9.99/mo (+ $0.84 PayPal fee).",
      plot: "Free drag-and-drop stage plot maker and band input list template. Export clean PDF plots for house promoters in minutes.",
      rider: "Build professional tech riders and soundboard channel patch lists with mic choices and +48V phantom power switches.",
      poster: "Free gig poster maker and concert flyer designer. Create print-ready 300 DPI flyers and Instagram story banners.",
      tour: "Calculate driving routes, fuel costs, lodging, and corridor stop suggestions for independent touring bands with Google Maps.",
      pricing: "Free for bands to browse venues & stage tools. $9.99/mo unlocks verified band & radio contacts - cancel anytime.",
      compare: "Compare GigLizard against Sonicbids, Prism.fm, and Gigwell. Free venue directory and $9.99/mo pass vs $30+/mo subscriptions.",
      about: "About GigLizard: built in Portland by touring musician Little Rusty to give independent bands free venue access without subscription paywalls.",
      features: `Free touring toolkit for independent bands: ${venueCountStr} venue directory, ${bandCountStr} touring bands, Tour Planner with fuel estimates, and stage plots.`,
      changelog: "Explore the dated product changelog for GigLizard: verified music venue directory expansions, interactive stage plots, and DIY tour features.",
      customers: "Case studies from real independent touring acts routing runs, booking stage dates, and filling middle dates with GigLizard.",
      guide: "Practical DIY tour playbook for independent musicians: find bookable stages, pitch talent buyers, coordinate co-bills, and budget van fuel.",
      verification: `Live moderation log and dated verification audits for ${venueCountStr} music venues and ${bandCountStr} active touring bands across the Lower 48.`,
      articles: "20 master tour advice articles for DIY bands: route corridors, van gas budgets, cold-emailing bookers, stage plots, and midnight settlements.",
      blog: "Weekly dispatches, DIY touring strategies, venue insights, and road wisdom for independent bands from GigLizard.",
      privacy: "GigLizard Privacy Policy: Learn how we protect artist and venue data, and our policies on cookies, third-party advertising, and payment security.",
      contact: "Contact Little Rusty and the GigLizard team for venue moderation reports, artist support, or direct questions. Direct response within 4 hours.",
      advisor: "Frequently asked questions about venue booking inboxes, $9.99/mo band passes, 7-day money-back refunds, and DIY touring tools.",
      faq: "Frequently asked questions about venue booking inboxes, $9.99/mo band passes, 7-day money-back refunds, and DIY touring tools."
    };

    const canonicals: Record<string, string> = {
      home: "https://www.giglizard.us/",
      venues: "https://www.giglizard.us/venues",
      bands: "https://www.giglizard.us/bands",
      "college-radio": "https://www.giglizard.us/college-radio",
      plot: "https://www.giglizard.us/tools/stage-plot",
      rider: "https://www.giglizard.us/rider",
      poster: "https://www.giglizard.us/tools/poster-designer",
      tour: "https://www.giglizard.us/tour",
      pricing: "https://www.giglizard.us/pricing",
      compare: "https://www.giglizard.us/compare",
      about: "https://www.giglizard.us/about",
      features: "https://www.giglizard.us/features",
      changelog: "https://www.giglizard.us/changelog",
      customers: "https://www.giglizard.us/customers",
      guide: "https://www.giglizard.us/touring-guide",
      advisor: "https://www.giglizard.us/faq",
      verification: "https://www.giglizard.us/verification",
      articles: "https://www.giglizard.us/articles",
      blog: "https://www.giglizard.us/blog",
      privacy: "https://www.giglizard.us/privacy",
      contact: "https://www.giglizard.us/contact",
      admin: "https://www.giglizard.us/admin"
    };

    let pageTitle = titles[activeTab] || "GigLizard - Free Venue Directory & DIY Tour Tools";
    let pageDesc = descriptions[activeTab] || descriptions.home;
    let canonicalHref = canonicals[activeTab] || "https://www.giglizard.us/";

    if (activeTab === "articles") {
      if (selectedArticleSlug) {
        const found = getArticleBySlug(selectedArticleSlug);
        if (found) {
          pageTitle = found.seoTitle.includes("GigLizard") ? found.seoTitle : `${found.title} | GigLizard`;
          pageDesc = found.metaDescription;
          canonicalHref = `https://www.giglizard.us/articles/${found.slug}`;
        }
      } else {
        pageTitle = "Tour Advice Playbooks & Road Wisdom (20 Articles) | GigLizard";
        pageDesc = "20 master tour advice articles for DIY bands: route corridors, van gas budgets, cold-emailing bookers, stage plots, and midnight settlements.";
        canonicalHref = "https://www.giglizard.us/articles";
      }
    } else if (activeTab === "compare" && selectedVsSlug) {
      const vsComp = getVsCompetitorBySlug(selectedVsSlug);
      if (vsComp) {
        pageTitle = vsComp.seoTitle;
        pageDesc = vsComp.metaDescription;
        canonicalHref = `https://www.giglizard.us${vsComp.canonicalPath}`;
      }
    } else if (activeTab === "blog") {
      if (selectedBlogSlug) {
        canonicalHref = `https://www.giglizard.us/blog/${selectedBlogSlug}`;
      } else {
        canonicalHref = "https://www.giglizard.us/blog";
      }
    } else if (activeTab === "venues" && programmaticVenueRoute) {
      pageTitle = programmaticVenueRoute.title;
      pageDesc = programmaticVenueRoute.description;
      canonicalHref = `https://www.giglizard.us${programmaticVenueRoute.canonicalPath}`;
    } else if (activeTab === "bands" && bandFilterSlug) {
      canonicalHref = "https://www.giglizard.us/bands";
    }

    // Determine whether Googlebot/crawlers should noindex this view
    let hasFilterQuery = false;
    try {
      const searchParams = new URLSearchParams(window.location.search);
      hasFilterQuery = Boolean(
        searchParams.get("city") ||
        searchParams.get("genre") ||
        searchParams.get("state") ||
        searchParams.get("filter") ||
        searchParams.get("q") ||
        searchParams.get("search")
      );
    } catch (_) {}

    const isIndexableCityHub =
      programmaticVenueRoute?.type === "city-state" &&
      getIndexableCityHubs().some(c => c.path === programmaticVenueRoute.canonicalPath);

    const isIndexableVenueRoute =
      programmaticVenueRoute?.type === "venue-profile" ||
      programmaticVenueRoute?.type === "state" ||
      isIndexableCityHub;

    const isProgrammaticRoute =
      (activeTab === "venues" &&
        ((Boolean(programmaticVenueRoute) && !isIndexableVenueRoute) || hasFilterQuery)) ||
      (activeTab === "bands" && (Boolean(bandFilterSlug) || hasFilterQuery)) ||
      (activeTab === "college-radio" && hasFilterQuery) ||
      Boolean(publicStagePlotBandId);

    const isThinUtilityRoute =
      activeTab === "changelog" ||
      activeTab === "verification" ||
      activeTab === "admin";

    const isAuthModalOpen =
      showUserLoginModal ||
      showArtistRegistrationModal ||
      showResetPasswordModal;

    const shouldNoindex = isProgrammaticRoute || isThinUtilityRoute || isAuthModalOpen;
    const robotsDirective = shouldNoindex
      ? "noindex, follow"
      : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

    document.title = pageTitle;

    try {
      // 0. Sync robots directives dynamically
      const setMetaTag = (attr: "name" | "property", key: string, val: string) => {
        let el = document.querySelector(`meta[${attr}="${key}"]`);
        if (!el) {
          el = document.createElement("meta");
          el.setAttribute(attr, key);
          document.head.appendChild(el);
        }
        el.setAttribute("content", val);
      };

      setMetaTag("name", "robots", robotsDirective);
      setMetaTag("name", "googlebot", robotsDirective);
      setMetaTag("name", "bingbot", robotsDirective);

      // 1. Update or create canonical
      let linkCanonical = document.querySelector('link[rel="canonical"]');
      if (!linkCanonical) {
        linkCanonical = document.createElement("link");
        linkCanonical.setAttribute("rel", "canonical");
        document.head.appendChild(linkCanonical);
      }
      linkCanonical.setAttribute("href", canonicalHref);

      // 2. Update meta description
      setMetaTag("name", "description", pageDesc);

      // 3. Update Open Graph tags
      setMetaTag("property", "og:title", pageTitle);
      setMetaTag("property", "og:description", pageDesc);
      setMetaTag("property", "og:url", canonicalHref);
      setMetaTag("property", "og:image", "https://www.giglizard.us/giglizard_logo.png");

      // 4. Update Twitter Card tags
      setMetaTag("name", "twitter:title", pageTitle);
      setMetaTag("name", "twitter:description", pageDesc);
      setMetaTag("name", "twitter:image", "https://www.giglizard.us/giglizard_logo.png");
    } catch (_) {}
  }, [
    activeTab,
    programmaticVenueRoute,
    bandFilterSlug,
    selectedArticleSlug,
    selectedBlogSlug,
    publicStagePlotBandId,
    showUserLoginModal,
    showArtistRegistrationModal,
    showResetPasswordModal
  ]);

  // Initialize GA4 once on mount when VITE_GA4_MEASUREMENT_ID is configured
  useEffect(() => {
    initGA4();
  }, []);

  // Track real page visit on mount and SPA route changes (excluding owner admin console)
  useEffect(() => {
    if (activeTab === "admin") return;
    const timer = window.setTimeout(() => {
      recordLiveVisit(window.location.pathname || "/", document.title);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [activeTab, programmaticVenueRoute, bandFilterSlug, selectedArticleSlug, selectedBlogSlug, selectedVsSlug]);

  // Check direct URL routes (e.g. /about, /features, /pricing, /compare, /guide, /guarantee, /security)
  const resolveTargetRoute = (targetStr: string): boolean => {
    const clean = targetStr.replace(/^[/#]+/, "").toLowerCase();
    if (!clean) return false;

    if (clean.startsWith("venues/")) {
      const rawCandidate = `/${clean}`;
      const redirectTarget = resolveVenueCanonicalRedirect(rawCandidate);
      const effectivePath = redirectTarget || rawCandidate;
      if (redirectTarget) {
        try {
          window.history.replaceState(null, "", redirectTarget);
        } catch (_) {}
      }
      const prog = parseProgrammaticVenuePath(effectivePath);
      if (prog) {
        setProgrammaticVenueRoute(prog);
        setActiveTabState("venues");
        return true;
      }
    }
    if (clean === "venues" || clean === "clubs") {
      setProgrammaticVenueRoute(null);
      setActiveTabState("venues");
      return true;
    }
    if (clean === "about" || clean === "mission") {
      setActiveTabState("about");
      return true;
    }
    if (clean === "features" || clean === "tools") {
      setActiveTabState("features");
      return true;
    }
    if (clean === "pricing" || clean === "tiers" || clean === "rates") {
      setActiveTabState("pricing");
      return true;
    }
    if (clean.startsWith("vs/")) {
      const candidatePath = `/${clean.replace(/\/+$/, "")}`;
      const canonicalVsPath = VS_ALIAS_TO_CANONICAL[candidatePath] || candidatePath;
      const comp = getVsCompetitorBySlug(canonicalVsPath.slice("/vs/".length));
      if (comp) {
        setSelectedVsSlug(comp.slug);
        setActiveTabState("compare");
        return true;
      }
      setSelectedVsSlug(null);
      setActiveTabState("compare");
      return true;
    }
    if (clean === "compare" || clean === "vs" || clean === "comparison") {
      setSelectedVsSlug(null);
      setActiveTabState("compare");
      return true;
    }
    if (clean === "guide" || clean.includes("touring-guide") || clean.includes("tour-guide") || clean.includes("playbook")) {
      setActiveTabState("guide");
      return true;
    }
    if (clean === "guarantee" || clean === "refund") {
      setShowGuaranteeModal(true);
      return true;
    }
    if (clean === "security" || clean === "anti-scraping") {
      setShowSecurityModal(true);
      return true;
    }
    if (clean === "verification" || clean === "verification-log" || clean === "audit" || clean === "freshness") {
      setActiveTabState("verification");
      return true;
    }
    if (clean === "customers" || clean === "stories" || clean === "case-studies") {
      setActiveTabState("customers");
      return true;
    }
    if (clean === "plot" || clean === "stage-plot" || clean === "tools/stage-plot") {
      setActiveTabState("plot");
      return true;
    }
    if (clean === "poster" || clean === "poster-designer" || clean === "tools/poster-designer") {
      setActiveTabState("poster");
      return true;
    }
    if (clean === "rider" || clean === "tech-rider") {
      setActiveTabState("rider");
      return true;
    }
    if (clean.startsWith("blog/")) {
      const slug = clean.replace(/^blog\//, "");
      setSelectedBlogSlug(slug);
      setActiveTabState("blog");
      return true;
    }
    if (clean === "blog") {
      setSelectedBlogSlug(null);
      setActiveTabState("blog");
      return true;
    }
    if (clean.startsWith("articles/")) {
      const slug = clean.replace(/^articles\//, "");
      setSelectedArticleSlug(slug);
      setActiveTabState("articles");
      return true;
    }
    if (clean === "articles" || clean === "tour-advice") {
      setSelectedArticleSlug(null);
      setActiveTabState("articles");
      return true;
    }
    if (clean === "tour" || clean === "planner") {
      setActiveTabState("tour");
      return true;
    }
    if (clean.startsWith("bands/")) {
      const filter = clean.replace(/^bands\//, "");
      setBandFilterSlug(filter || null);
      setActiveTabState("bands");
      return true;
    }
    if (clean === "bands") {
      setBandFilterSlug(null);
      setActiveTabState("bands");
      return true;
    }
    if (clean === "college-radio" || clean === "radio") {
      setActiveTabState("college-radio");
      return true;
    }
    if (clean === "login") {
      setLoginModalMode("login");
      setShowUserLoginModal(true);
      return true;
    }
    if (clean === "signup" || clean === "register") {
      setShowArtistRegistrationModal(true);
      return true;
    }
    if (clean === "changelog" || clean === "updates") {
      setActiveTabState("changelog");
      return true;
    }
    if (clean === "privacy" || clean === "privacy-policy") {
      setActiveTabState("privacy");
      return true;
    }
    if (clean === "contact" || clean === "contact-us") {
      setActiveTabState("contact");
      return true;
    }
    return false;
  };

  // Check URL path/hash on initial mount
  useEffect(() => {
    const rawPath = window.location.pathname;
    const rawHash = window.location.hash;
    resolveTargetRoute(rawHash) || resolveTargetRoute(rawPath);
  }, []);

  // Listen to browser hash and popstate changes (e.g. back/forward or direct URL clicks)
  useEffect(() => {
    const handleHashChange = () => {
      const stageBandId = getInitialStagePlotBandId();
      if (stageBandId) {
        setPublicStagePlotBandId(stageBandId);
        setActiveTabState("plot");
        return;
      }

      const rawHash = window.location.hash.replace("#", "").toLowerCase();
      const rawPath = window.location.pathname.replace(/^\//, "").toLowerCase();
      if (resolveTargetRoute(rawHash) || resolveTargetRoute(rawPath)) {
        return;
      }

      const isOwner = currentAccount?.contactEmail?.trim().toLowerCase() === "littlerusty@gmail.com";
      if (rawHash === "dashboard" || rawHash === "admin") {
        if (isOwner) {
          setActiveTabState("admin");
        } else {
          setActiveTabState("home");
          window.history.replaceState(null, "", "/");
        }
      } else if (validTabs.includes(rawHash as TabType)) {
        if (rawHash === "admin" && !isOwner) {
          setActiveTabState("home");
          window.history.replaceState(null, "", "/");
        } else {
          setActiveTabState(rawHash as TabType);
        }
      }
    };
    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("popstate", handleHashChange);
    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener("popstate", handleHashChange);
    };
  }, [currentAccount]);

  // Listen for Supabase Auth PASSWORD_RECOVERY event or recovery hash URLs
  useEffect(() => {
    const checkRecoveryHash = () => {
      const hash = window.location.hash;
      if (
        hash.includes("reset-password") || 
        hash.includes("type=recovery") || 
        (hash.includes("access_token") && hash.includes("recovery"))
      ) {
        setShowResetPasswordModal(true);
      }
    };

    checkRecoveryHash();
    window.addEventListener("hashchange", checkRecoveryHash);
    window.addEventListener("popstate", checkRecoveryHash);

    // Official Supabase Auth state listener for recovery events from default redirect
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setShowUserLoginModal(false);
        setShowResetPasswordModal(true);
      }
    });

    // Global listener for opening user login / forgot password modal from any component
    const handleGlobalOpenLogin = (e: any) => {
      const mode = e?.detail?.mode || "login";
      const email = e?.detail?.email || "";
      setLoginModalMode(mode);
      if (email) setLoginModalEmail(email);
      setShowUserLoginModal(true);
    };
    window.addEventListener("giglizard_open_login", handleGlobalOpenLogin);

    return () => {
      window.removeEventListener("hashchange", checkRecoveryHash);
      window.removeEventListener("popstate", checkRecoveryHash);
      window.removeEventListener("giglizard_open_login", handleGlobalOpenLogin);
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  // Ref to hold current navigation and modal states for back button listeners
  const modalStatesRef = useRef({
    showEditAccountModal,
    showUserLoginModal,
    showPayPalModal,
    showResetPasswordModal,
    showSecurityModal,
    showTermsModal,
    publicStagePlotBandId,
    activeTab
  });

  useEffect(() => {
    modalStatesRef.current = {
      showEditAccountModal,
      showUserLoginModal,
      showPayPalModal,
      showResetPasswordModal,
      showSecurityModal,
      showTermsModal,
      publicStagePlotBandId,
      activeTab
    };
  }, [
    showEditAccountModal,
    showUserLoginModal,
    showPayPalModal,
    showResetPasswordModal,
    showSecurityModal,
    showTermsModal,
    publicStagePlotBandId,
    activeTab
  ]);

  // Push history state whenever any modal opens so back gestures capture it cleanly
  useEffect(() => {
    if (
      showEditAccountModal || 
      showUserLoginModal || 
      showPayPalModal || 
      showResetPasswordModal || 
      showSecurityModal || 
      showTermsModal
    ) {
      try {
        window.history.pushState({ tab: activeTab, giglizardModal: true }, "", window.location.href);
      } catch (_) {}
    }
  }, [
    showEditAccountModal,
    showUserLoginModal,
    showPayPalModal,
    showResetPasswordModal,
    showSecurityModal,
    showTermsModal,
    activeTab
  ]);

  // Core back navigation handler for Capacitor hardware button and Web popstate
  const handleBackNavigation = (canGoBackFromPlugin?: boolean) => {
    // 1. Check child overlays first (e.g. TourLodgingModal, TourPrintModal, StagePlot export sheet, TechRider dialogs)
    const childBackEvent = new CustomEvent("giglizard_back_press", { cancelable: true });
    window.dispatchEvent(childBackEvent);
    if (childBackEvent.defaultPrevented) {
      try {
        window.history.pushState({ tab: modalStatesRef.current.activeTab, giglizard: "active" }, "", window.location.href);
      } catch (_) {}
      return;
    }

    const state = modalStatesRef.current;

    // 2. If any modal is open (TourLodgingModal, PrintModal, TechRider, EditAccountModal, UserLoginModal, etc.), close the active modal first
    if (state.showEditAccountModal) {
      setShowEditAccountModal(false);
      try { window.history.pushState({ tab: state.activeTab, giglizard: "active" }, "", window.location.href); } catch (_) {}
      return;
    }
    if (state.showUserLoginModal) {
      setShowUserLoginModal(false);
      try { window.history.pushState({ tab: state.activeTab, giglizard: "active" }, "", window.location.href); } catch (_) {}
      return;
    }
    if (state.showPayPalModal) {
      setShowPayPalModal(false);
      try { window.history.pushState({ tab: state.activeTab, giglizard: "active" }, "", window.location.href); } catch (_) {}
      return;
    }
    if (state.showResetPasswordModal) {
      setShowResetPasswordModal(false);
      try { window.history.pushState({ tab: state.activeTab, giglizard: "active" }, "", window.location.href); } catch (_) {}
      return;
    }
    if (state.showSecurityModal) {
      setShowSecurityModal(false);
      try { window.history.pushState({ tab: state.activeTab, giglizard: "active" }, "", window.location.href); } catch (_) {}
      return;
    }
    if (state.showTermsModal) {
      setShowTermsModal(false);
      try { window.history.pushState({ tab: state.activeTab, giglizard: "active" }, "", window.location.href); } catch (_) {}
      return;
    }

    // Check public stage plot review mode (/stage-plot/:bandId)
    if (state.publicStagePlotBandId) {
      setPublicStagePlotBandId(null);
      try {
        window.history.pushState({ tab: "home", giglizard: "root" }, "", "/");
      } catch (_) {}
      setActiveTabState("home");
      return;
    }

    // 3. If canGoBack and window.history.length > 1 on a sub-route, execute window.history.back()
    const isSubRoute = window.location.pathname !== "/" && window.location.pathname !== "";
    if (isSubRoute && (canGoBackFromPlugin || window.history.length > 1)) {
      window.history.back();
      return;
    }

    // 4. If the user is on an inner view or secondary tab (e.g., activeTab !== 'home'), navigate back to the home view instead of exiting
    if (state.activeTab !== "home") {
      setActiveTab("home", false);
      try { window.history.pushState({ tab: "home", giglizard: "root" }, "", "/"); } catch (_) {}
      return;
    }

    // 5. Only call CapacitorApp.exitApp() if the user is already on the root home screen with no modals open and double-taps back within 2 seconds
    const now = Date.now();
    if (now - lastBackPressTimeRef.current < 2000) {
      try {
        CapacitorApp.exitApp();
      } catch (err) {
        console.debug("Capacitor exitApp note:", err);
      }
    } else {
      lastBackPressTimeRef.current = now;
      setShowExitToast(true);
      setTimeout(() => {
        setShowExitToast(false);
      }, 2000);
      try {
        window.history.pushState({ tab: "home", giglizard: "root" }, "", window.location.href);
      } catch (_) {}
    }
  };

  // 1. Handle Hardware & Gesture Back Button (Capacitor/Native Wrapper)
  useEffect(() => {
    let removePluginListener: (() => void) | null = null;

    const setupCapacitor = async () => {
      try {
        const handle = await CapacitorApp.addListener("backButton", ({ canGoBack }) => {
          handleBackNavigation(canGoBack);
        });
        removePluginListener = () => {
          handle.remove();
        };
      } catch (err) {
        console.debug("Capacitor App plugin listener note:", err);
      }
    };

    setupCapacitor();

    return () => {
      if (removePluginListener) removePluginListener();
    };
  }, []);

  // 2. Sync In-App Navigation State with Browser History (PWA / Mobile Browser):
  // Whenever user swipes from the edge to trigger a back gesture, capture popstate event, prevent app exit, and step backward cleanly
  useEffect(() => {
    try {
      if (!window.history.state || !window.history.state.tab) {
        window.history.replaceState({ tab: activeTab, giglizard: "root" }, "", window.location.href);
      }
    } catch (_) {}

    const handleWebPopState = (e: PopStateEvent) => {
      isNavigatingViaPopstateRef.current = true;
      try {
        // If an in-app modal or child overlay was open, close it first
        const state = modalStatesRef.current;
        const hasOpenModal = 
          state.showEditAccountModal || 
          state.showUserLoginModal || 
          state.showPayPalModal || 
          state.showResetPasswordModal || 
          state.showSecurityModal || 
          state.showTermsModal || 
          Boolean(state.publicStagePlotBandId);

        if (hasOpenModal) {
          handleBackNavigation(false);
          return;
        }

        // If history state specifies a tab, transition cleanly
        if (e.state && e.state.tab && validTabs.includes(e.state.tab as TabType)) {
          const targetTab = e.state.tab as TabType;
          if (targetTab === "admin" && currentAccount?.contactEmail?.trim().toLowerCase() !== "littlerusty@gmail.com") {
            setActiveTabState("home");
          } else {
            setActiveTabState(targetTab);
            if (e.state.slug) {
              setSelectedArticleSlug(e.state.slug);
            } else if (targetTab !== "articles") {
              setSelectedArticleSlug(null);
            }
          }
          return;
        }

        const currentPath = window.location.pathname.toLowerCase().replace(/\/$/, "");
        if (currentPath.startsWith("/blog/")) {
          const slug = currentPath.replace(/^\/blog\//, "");
          setSelectedBlogSlug(slug);
          setActiveTabState("blog");
          return;
        }
        if (currentPath === "/blog") {
          setSelectedBlogSlug(null);
          setActiveTabState("blog");
          return;
        }
        if (currentPath.startsWith("/articles/")) {
          const slug = currentPath.replace(/^\/articles\//, "");
          setSelectedArticleSlug(slug);
          setActiveTabState("articles");
          return;
        }
        if (currentPath === "/articles" || currentPath === "/tour-advice") {
          setSelectedArticleSlug(null);
          setActiveTabState("articles");
          return;
        }
        if (currentPath === "/plot" || currentPath === "/stage-plot" || currentPath === "/tools/stage-plot") {
          setActiveTabState("plot");
          return;
        }
        if (currentPath === "/rider" || currentPath === "/tech-rider") {
          setActiveTabState("rider");
          return;
        }
        if (currentPath === "/poster" || currentPath === "/poster-designer" || currentPath === "/tools/poster-designer") {
          setActiveTabState("poster");
          return;
        }
        if (currentPath === "/tour") {
          setActiveTabState("tour");
          return;
        }
        if (currentPath.startsWith("/bands/")) {
          const filter = currentPath.replace(/^\/bands\//, "");
          setBandFilterSlug(filter || null);
          setActiveTabState("bands");
          return;
        }
        if (currentPath === "/bands") {
          setBandFilterSlug(null);
          setActiveTabState("bands");
          return;
        }
        if (currentPath === "/verification" || currentPath === "/verification-log") {
          setActiveTabState("verification");
          return;
        }
        if (currentPath === "/changelog") {
          setActiveTabState("changelog");
          return;
        }

        // Otherwise handle general back navigation (sub-tab to home, or double-tap exit check)
        handleBackNavigation(false);
      } finally {
        setTimeout(() => {
          isNavigatingViaPopstateRef.current = false;
        }, 50);
      }
    };

    window.addEventListener("popstate", handleWebPopState);
    return () => {
      window.removeEventListener("popstate", handleWebPopState);
    };
  }, [currentAccount]);

  const handleRegisterAccount = (account: UserAccount) => {
    if (isBandBanned(account?.contactEmail, account?.name)) {
      alert("Registration for this account is not permitted.");
      return;
    }

    if (isPerpetualPassEmail(account?.contactEmail)) {
      account = {
        ...account,
        name: (!account.name || account.name === "The Midnight Echoes") ? "Dr Hadit" : account.name,
        hasPaidAccess: true,
        isPremium: true,
        autoRenew: true,
        accessExpiresAt: new Date(Date.now() + 36500 * 24 * 60 * 60 * 1000).toISOString()
      };
    }

    account = normalizeUserUnlockFields({
      ...account,
      free_unlocks: typeof account.free_unlocks === "number" ? account.free_unlocks : (typeof account.freeUnlocks === "number" ? account.freeUnlocks : DEFAULT_FREE_UNLOCKS),
      unlocked_band_ids: Array.isArray(account.unlocked_band_ids) ? account.unlocked_band_ids : (Array.isArray(account.unlockedBandIds) ? account.unlockedBandIds : [])
    });

    setCurrentAccount(account);
    setCurrentUser(prev => prev ? {
      ...prev,
      name: account.name,
      city: account.city,
      genre: account.genre,
      genres: account.genre,
      bio: account.bio,
      website: account.website,
      epk_link: account.epkUrl,
      music_link: account.musicUrl,
      free_unlocks: account.free_unlocks,
      unlocked_band_ids: account.unlocked_band_ids
    } : {
      id: account.id || "local-user",
      email: account.contactEmail,
      name: account.name,
      city: account.city,
      role: account.type,
      free_unlocks: account.free_unlocks,
      unlocked_band_ids: account.unlocked_band_ids
    });
    startAuthSession();
    savePersistedAccount(account);
    
    // Automatically apply Band Profile values if user is a Band
    if (account.type === "Band") {
      setBandProfile({
        name: account.name,
        genre: account.genre || "Alternative Rock",
        city: account.city,
        vibe: account.bio || "Performing live music with enthusiasm."
      });
      setTechRider(prev => ({
        ...prev,
        bandName: account.name,
        genre: account.genre || "Alternative Rock",
        contactEmail: account.contactEmail
      }));
      setPosterConfig(prev => ({
        ...prev,
        bandName: account.name.toUpperCase()
      }));

      // Ensure custom band directory entry exists in localStorage if not banned
      try {
        const savedBands = localStorage.getItem("custom_available_bands_v1");
        let list: any[] = [];
        if (savedBands) {
          try { 
            const parsed = JSON.parse(savedBands); 
            if (Array.isArray(parsed)) list = parsed.filter(b => !isBandBanned(b?.contactEmail, b?.name));
          } catch (_) {}
        }
        const bandEntry = {
          id: `band-reg-${Date.now()}`,
          name: account.name,
          genres: account.genre ? account.genre.split(",").map(g => g.trim()).filter(Boolean) : ["Alternative Rock"],
          city: account.city || "Seattle, WA",
          bio: account.bio || "Live music artist registered on BandGig.",
          contactEmail: account.contactEmail || "",
          contactPhone: account.contactPhone || "Inquire",
          website: account.website,
          experienceLevel: account.experienceLevel || "Local"
        };
        const updated = [bandEntry, ...list.filter(b => b.name.toLowerCase() !== account.name.toLowerCase() && !isBandBanned(b?.contactEmail, b?.name))];
        localStorage.setItem("custom_available_bands_v1", JSON.stringify(updated));

        // Push to server-side endpoint
        fetch("/api/bands/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ band: bandEntry })
        }).catch(() => {});
      } catch (err) {
        console.warn("Could not sync band registration to directory:", err);
      }
    } else if (account.type === "Venue") {
      // Ensure custom venue directory entry exists in localStorage
      try {
        const savedVenues = localStorage.getItem("custom_venues_v1");
        let list: any[] = [];
        if (savedVenues) {
          try { list = JSON.parse(savedVenues); } catch (_) {}
        }
        const venueEntry = {
          id: `venue-reg-${Date.now()}`,
          name: account.name,
          capacity: account.capacity || 150,
          address: account.address || "123 Music Ave",
          city: account.city || "Seattle, WA",
          genres: account.genre ? account.genre.split(",").map(g => g.trim()).filter(Boolean) : ["Live Music"],
          contactEmail: account.contactEmail || "",
          contactPhone: account.contactPhone || "Inquire",
          description: account.bio || "Live music performance space.",
          website: account.website || "www.inquire-booking.com",
          hasPA: account.hasPA ?? true,
          hasLighting: account.hasLighting ?? true
        };
        const updated = [venueEntry, ...list.filter(v => v.name.toLowerCase() !== account.name.toLowerCase())];
        localStorage.setItem("custom_venues_v1", JSON.stringify(updated));
      } catch (err) {
        console.warn("Could not sync venue registration to directory:", err);
      }
    }

    // Always ensure profile record is written into Supabase profiles table
    insertProfile({
      name: account.name,
      contact_email: account.contactEmail,
      email: account.contactEmail,
      type: account.type,
      role: account.type,
      city: account.city,
      genre: account.genre,
      bio: account.bio,
      capacity: account.capacity,
      address: account.address,
      contact_phone: account.contactPhone,
      website: account.website,
      epk_url: account.epkUrl,
      music_url: account.musicUrl,
      experience_level: account.experienceLevel,
      has_pa: account.hasPA,
      has_lighting: account.hasLighting,
      is_premium: account.isPremium,
      free_unlocks: account.free_unlocks ?? DEFAULT_FREE_UNLOCKS,
      unlocked_band_ids: account.unlocked_band_ids ?? [],
      password: account.password
    }).catch(err => console.warn("Supabase profile sync error in App.tsx:", err));
  };

  const handleUpdatePricing = (isPremium: boolean) => {
    if (currentAccount) {
      const now = Date.now();
      const updated: UserAccount = { 
        ...currentAccount, 
        isPremium,
        hasPaidAccess: isPremium,
        lastPaymentDate: isPremium ? new Date(now).toISOString() : undefined,
        accessExpiresAt: isPremium ? new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString() : undefined
      };
      setCurrentAccount(updated);
      savePersistedAccount(updated);
    }
  };

  const handleUpdateAccount = (account: UserAccount) => {
    const normalized = normalizeUserUnlockFields(account);
    setCurrentAccount(normalized);
    setCurrentUser((prev: any) =>
      prev
        ? {
            ...prev,
            free_unlocks: normalized.free_unlocks,
            unlocked_band_ids: normalized.unlocked_band_ids
          }
        : prev
    );
    savePersistedAccount(normalized);
    const identId = normalized.id || (normalized.contactEmail ? "usr_" + btoa(normalized.contactEmail.toLowerCase()).replace(/=+$/, "") : "usr_anon");
    if (identId) {
      analytics.setIdentity(
        identId,
        {
          email: normalized.email || normalized.contactEmail || "",
          name: normalized.name || "Musician",
          plan: normalized.hasPaidAccess ? "pro" : "free",
        }
      );
    }
  };

  const handleLogOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (_) {}
    analytics.resetIdentity();
    setCurrentUser(null);
    setCurrentAccount(null);
    clearAuthSessionStorage();
  };

  // Band profile general settings
  const [bandProfile, setBandProfile] = useState(INITIAL_BAND_PROFILE);
  const [selectedVenueId, setSelectedVenueId] = useState<string>("showbox-seattle");

  // Stage items configuration
  const [stageElements, setStageElements] = useState<StageElement[]>(PRESET_ROCK_4PIECE);

  // Tech rider inputs
  const [techRider, setTechRider] = useState<TechRider>({
    bandName: INITIAL_BAND_PROFILE.name,
    genre: INITIAL_BAND_PROFILE.genre,
    contactName: "Tour Representative",
    contactEmail: "littlerusty@gmail.com",
    contactPhone: "",
    inputs: INITIAL_RIDER_INPUTS,
    audioNotes: "We require 3 independent monitor mixes. Center vocalist needs high power monitors with plenty of low-mids. Drummer prefers a stereo headphone mix if available. Soundcheck duration of 30 minutes is optimized.",
    hospitalityNotes: "Catering: Please provide 4 bottles of still water on stage. A simple box lunch or vegetarian-friendly snack tray is requested in the dressing room. Towels: 4 clean stage towels.",
    bandState: "Washington",
    governingState: "Washington"
  });

  // Concert poster config (defaults to clean empty strings so users don't have to backspace placeholder text)
  const [posterConfig, setPosterConfig] = useState<PosterConfig>(() => {
    try {
      const saved = localStorage.getItem("user_saved_poster_v1");
      if (saved) return JSON.parse(saved);
    } catch (_) {}

    // Check if user is already authenticated with a band profile
    let defaultBand = "";
    try {
      const savedAccount = localStorage.getItem("current_user_account_v1");
      if (savedAccount) {
        const acc = JSON.parse(savedAccount);
        if (acc?.name && acc?.name !== "littlerusty") {
          defaultBand = acc.name;
        }
      }
    } catch (_) {}

    return {
      bandName: defaultBand,
      supportingActs: "",
      secondaryText: "",
      venueName: "",
      venueAddress: "",
      dateStr: "",
      timeStr: "",
      priceStr: "",
      allAges: "All Ages",
      amenities: {
        servesFood: false,
        servesAlcohol: false,
        merchArea: false
      },
      extraDetails: "",
      themeId: "heavy-grunge",
      colorId: "default",
      fontStyle: "impact"
    };
  });

  // Cascade Band Profile edits to related modules
  const handleUpdateBandProfile = (field: keyof typeof INITIAL_BAND_PROFILE, value: string) => {
    const updated = { ...bandProfile, [field]: value };
    setBandProfile(updated);

    // Sync to tech rider name
    if (field === "name") {
      setTechRider(prev => ({ ...prev, bandName: value }));
      setPosterConfig(prev => ({ ...prev, bandName: value.toUpperCase() }));
    } else if (field === "genre") {
      setTechRider(prev => ({ ...prev, genre: value }));
    }
  };

  // Sync selected venue to both Poster and State
  const handleSelectVenueForGig = (venue: Venue) => {
    setSelectedVenueId(venue.id);
    
    // Auto-update values inside the poster configuration
    setPosterConfig(prev => ({
      ...prev,
      venueName: venue.name,
      venueAddress: venue.address
    }));

    // Alert visually
    setActiveTab("poster");
  };

  const isAuthenticated = Boolean(currentAccount?.contactEmail || currentUser?.email);
  const isOwnerUser = (currentAccount?.contactEmail || currentUser?.email || "").trim().toLowerCase() === "littlerusty@gmail.com";

  // Admin Data Migration Handlers
  const handleSyncToSupabase = async () => {
    if (isSyncingSupabase) return;
    setIsSyncingSupabase(true);
    setSyncStatusProgress("Initializing migration batches...");
    setSyncToastMessage({ text: "Beginning data sync of local bands & venues to Supabase...", type: "info" });

    try {
      const result: MigrationSyncResult = await syncLocalBandsAndVenuesToSupabase((progress) => {
        setSyncStatusProgress(progress);
      });

      const successToast = `${result.bandsCount} bands, ${result.venuesCount} venues, and ${result.profilesCount} relative profiles successfully pushed to Supabase!`;
      setSyncToastMessage({ text: successToast, type: "success" });
    } catch (err: any) {
      console.error("Data sync to Supabase encountered error:", err);
      const errMsg = `Sync completed with warning: ${err?.message || "Please check Supabase connection."}`;
      setSyncToastMessage({ text: errMsg, type: "error" });
    } finally {
      setIsSyncingSupabase(false);
      setSyncStatusProgress(null);
      setTimeout(() => {
        setSyncToastMessage(null);
      }, 6000);
    }
  };

  const handleExportOfflineCSVs = () => {
    try {
      downloadEmbeddedBandsAndVenuesCSV();
      setSyncToastMessage({ 
        text: "Downloaded offline backups: 'giglizard_bands.csv' & 'giglizard_venues.csv'!", 
        type: "success" 
      });
      setTimeout(() => {
        setSyncToastMessage(null);
      }, 5000);
    } catch (err: any) {
      console.error("Failed to download offline CSVs:", err);
      alert(err?.message || "Failed to export CSVs.");
    }
  };

  return (
    <div
      className="min-h-screen max-w-full overflow-x-hidden flex flex-col font-sans relative bg-[#0B0E11] text-slate-100"
      id="applet-viewport"
    >
      {/* In-app loading splash screen overlay (fades out as soon as initial auth check finishes) */}
      {isAuthLoading && (
        <div 
          id="app-auth-loading-splash" 
          className="fixed inset-0 bg-[#121212] z-[99999] flex flex-col items-center justify-center p-6 sm:p-8 transition-opacity duration-300"
          role="status"
          aria-live="polite"
        >
          {/* Centered circular glowing emerald emblem badge */}
          <div className="relative flex items-center justify-center">
            {/* Subtle emerald pulsing glow perimeter halo */}
            <div 
              className="absolute -inset-3 md:-inset-4 rounded-full bg-radial from-emerald-500/45 via-emerald-600/20 to-transparent blur-xl md:blur-2xl animate-pulse" 
              aria-hidden="true" 
            />
            
            {/* Inner circle container (mobile: w-[85vw] max-w-[360px] aspect-square; desktop: md:w-[500px] md:max-w-[500px] md:h-[500px] aspect-square) */}
            <div className="relative w-[85vw] max-w-[360px] md:w-[500px] md:max-w-[500px] md:h-[500px] aspect-square rounded-full overflow-hidden shadow-[0_0_45px_rgba(16,185,129,0.5),0_0_90px_rgba(5,150,105,0.25)] border-2 border-emerald-500/70 bg-white flex items-center justify-center p-4">
              <img 
                src="/icon-512.webp" 
                alt="GigLizard: The Ultimate Live Music Stage Director" 
                width={512}
                height={512}
                className="w-full h-full object-contain block"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "/icon-512.png";
                }}
              />
            </div>
          </div>

          {/* Animated emerald loading dots cleanly below the circular badge */}
          <div className="mt-7 flex flex-col items-center gap-2.5">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:-0.3s]" />
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:-0.15s]" />
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-bounce" />
            </div>
            <span className="text-slate-400 font-sans text-[11px] font-extrabold tracking-widest uppercase">
              Loading GigLizard...
            </span>
          </div>
        </div>
      )}

      {/* Clean 3-Zone Dark Obsidian Top Navigation Header (5 Core Links + 1 Primary CTA) */}
      <header className="bg-[#0B0E11]/95 backdrop-blur-md border-b border-white/10 sticky top-0 z-50 h-16 px-3 sm:px-6 lg:px-8 w-full flex items-center" id="main-header">
        <div className="max-w-7xl mx-auto flex flex-row items-center justify-between gap-2 sm:gap-4 w-full" id="header-inner">

          {/* Zone 1 (Left): Brand Lockup */}
          <div className="flex items-center shrink-0 min-w-0" id="logo-row">
            <button
              type="button"
              onClick={() => {
                setActiveTab("home");
                setIsMobileMenuOpen(false);
                setIsMobileDirectoriesOpen(false);
                setIsMobileToolsOpen(false);
              }}
              className="flex items-center cursor-pointer text-left focus:outline-hidden group touch-manipulation py-1"
              id="header-brand-link"
              title="GigLizard Home"
            >
              <BrandMark />
            </button>
          </div>

          {/* Mobile Right Controls (< md) */}
          <div className="flex md:hidden items-center gap-2 shrink-0" id="header-mobile-controls">
            {!isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsMobileDirectoriesOpen(false);
                  setIsMobileToolsOpen(false);
                  handleOpenSignIn("Band");
                }}
                className="flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] transition-colors shrink-0 min-h-[42px] cursor-pointer whitespace-nowrap touch-manipulation"
                id="header-mobile-signin-btn"
                title="Sign in as Band, Venue, Promoter, or Guest"
              >
                <span>Sign In</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsMobileDirectoriesOpen(false);
                  setIsMobileToolsOpen(false);
                  setShowEditAccountModal(true);
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-full bg-white/10 hover:bg-white/15 text-white border border-white/15 transition-colors shrink-0 min-h-[42px] cursor-pointer whitespace-nowrap touch-manipulation"
                title="Account Settings"
              >
                <Settings className="w-3.5 h-3.5 text-[#4ADE80]" />
                <span>Account</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setIsMobileDirectoriesOpen(false);
                setIsMobileToolsOpen(false);
                setIsMobileMenuOpen(prev => !prev);
              }}
              aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-nav-dropdown"
              className={`p-2 rounded-xl border cursor-pointer transition-colors shrink-0 min-h-[42px] min-w-[42px] flex items-center justify-center touch-manipulation ${
                isMobileMenuOpen
                  ? "bg-[#4ADE80] text-[#0B0E11] border-[#4ADE80]"
                  : "bg-white/5 hover:bg-white/10 text-slate-200 border-white/15"
              }`}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Zone 2 (Center): Exactly 5 Core Navigation Links (md+) */}
          <nav className="hidden md:flex items-center gap-0.5 lg:gap-2" id="main-nav" aria-label="Primary Navigation">
            <a
              href="/venues"
              onClick={(e) => { e.preventDefault(); setActiveTab("venues"); }}
              id="tab-btn-venues"
              className={`px-2 lg:px-3 py-2 text-[11px] lg:text-xs font-semibold uppercase tracking-[0.07em] rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === "venues"
                  ? "text-[#4ADE80] bg-white/[0.06]"
                  : "text-slate-300 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              Venues
            </a>

            <a
              href="/bands"
              onClick={(e) => { e.preventDefault(); setActiveTab("bands"); }}
              id="tab-btn-bands"
              className={`px-2 lg:px-3 py-2 text-[11px] lg:text-xs font-semibold uppercase tracking-[0.07em] rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === "bands"
                  ? "text-[#4ADE80] bg-white/[0.06]"
                  : "text-slate-300 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              Bands
            </a>

            {/* Tour Tools Dropdown (Stage Plot, Tech Rider, Poster Studio, Tour Planner) */}
            <div
              ref={toolsDropdownRef}
              className="relative z-50"
              onPointerEnter={(e) => { if (e.pointerType === "mouse") setIsToolsDropdownOpen(true); }}
              onPointerLeave={(e) => { if (e.pointerType === "mouse") setIsToolsDropdownOpen(false); }}
            >
              <button
                type="button"
                onClick={() => {
                  setIsDirectoriesDropdownOpen(false);
                  setIsToolsDropdownOpen(prev => !prev);
                }}
                id="tab-btn-free-tools"
                aria-expanded={isToolsDropdownOpen}
                aria-haspopup="true"
                className={`flex items-center gap-1 px-2 lg:px-3 py-2 text-[11px] lg:text-xs font-semibold uppercase tracking-[0.07em] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  ["plot", "rider", "poster", "tour", "college-radio"].includes(activeTab)
                    ? "text-[#4ADE80] bg-white/[0.06]"
                    : "text-slate-300 hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                <span>Tour Tools</span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${isToolsDropdownOpen ? "rotate-180 text-[#4ADE80]" : ""}`} />
              </button>

              <div
                className={`absolute left-0 top-full pt-2 z-[100] transition-all duration-150 ${
                  isToolsDropdownOpen
                    ? "opacity-100 visible translate-y-0 pointer-events-auto"
                    : "opacity-0 invisible -translate-y-1 pointer-events-none"
                }`}
              >
                <div className="w-80 rounded-2xl bg-[#11161C] p-2 shadow-2xl border border-white/10 text-left space-y-1 relative z-[101]">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 border-b border-white/[0.07] mb-1 flex items-center justify-between">
                    <span>Free Touring Suite</span>
                    <span className="text-[#4ADE80]">100% Free</span>
                  </div>

                  <a
                    href="/tools/stage-plot"
                    onClick={(e) => { e.preventDefault(); setActiveTab("plot"); setIsToolsDropdownOpen(false); }}
                    id="dropdown-link-plot"
                    className={`flex items-start gap-3 p-2.5 rounded-xl text-xs transition-colors ${
                      activeTab === "plot" ? "bg-[#4ADE80]/10 text-white" : "hover:bg-white/[0.05] text-slate-300 hover:text-white"
                    }`}
                  >
                    <div className="p-1.5 rounded-lg bg-[#4ADE80]/10 text-[#4ADE80] shrink-0 mt-0.5">
                      <Sliders className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-white">Stage Plot Maker</div>
                      <p className="text-[11px] text-slate-400 leading-snug mt-0.5">Drag-and-drop stage layout &amp; 1-click PDF</p>
                    </div>
                  </a>

                  <a
                    href="/rider"
                    onClick={(e) => { e.preventDefault(); setActiveTab("rider"); setIsToolsDropdownOpen(false); }}
                    id="dropdown-link-rider"
                    className={`flex items-start gap-3 p-2.5 rounded-xl text-xs transition-colors ${
                      activeTab === "rider" ? "bg-[#4ADE80]/10 text-white" : "hover:bg-white/[0.05] text-slate-300 hover:text-white"
                    }`}
                  >
                    <div className="p-1.5 rounded-lg bg-[#4ADE80]/10 text-[#4ADE80] shrink-0 mt-0.5">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-white">Tech Rider Builder</div>
                      <p className="text-[11px] text-slate-400 leading-snug mt-0.5">Input patch list, monitors &amp; promoter specs</p>
                    </div>
                  </a>

                  <a
                    href="/tools/poster-designer"
                    onClick={(e) => { e.preventDefault(); setActiveTab("poster"); setIsToolsDropdownOpen(false); }}
                    id="dropdown-link-poster"
                    className={`flex items-start gap-3 p-2.5 rounded-xl text-xs transition-colors ${
                      activeTab === "poster" ? "bg-[#4ADE80]/10 text-white" : "hover:bg-white/[0.05] text-slate-300 hover:text-white"
                    }`}
                  >
                    <div className="p-1.5 rounded-lg bg-[#4ADE80]/10 text-[#4ADE80] shrink-0 mt-0.5">
                      <Palette className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-white">Poster Studio</div>
                      <p className="text-[11px] text-slate-400 leading-snug mt-0.5">Print-ready gig flyers &amp; tour posters</p>
                    </div>
                  </a>

                  <a
                    href="/tour"
                    onClick={(e) => { e.preventDefault(); setActiveTab("tour"); setIsToolsDropdownOpen(false); }}
                    id="dropdown-link-tour"
                    className={`flex items-start gap-3 p-2.5 rounded-xl text-xs transition-colors ${
                      activeTab === "tour" ? "bg-[#4ADE80]/10 text-white" : "hover:bg-white/[0.05] text-slate-300 hover:text-white"
                    }`}
                  >
                    <div className="p-1.5 rounded-lg bg-[#4ADE80]/10 text-[#4ADE80] shrink-0 mt-0.5">
                      <Compass className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-white">Tour Planner</div>
                      <p className="text-[11px] text-slate-400 leading-snug mt-0.5">Route corridors, drive times &amp; gas budgets</p>
                    </div>
                  </a>

                  <div className="pt-1.5 mt-1 border-t border-white/[0.07] px-1">
                    <a
                      href="/college-radio"
                      onClick={(e) => { e.preventDefault(); setActiveTab("college-radio"); setIsToolsDropdownOpen(false); }}
                      id="tab-btn-college-radio"
                      className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-[#4ADE80] hover:bg-white/[0.04] transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Radio className="w-3.5 h-3.5 text-[#4ADE80]" />
                        <span>College Radio Contacts (522+)</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <a
              href="/articles"
              onClick={(e) => {
                e.preventDefault();
                setSelectedArticleSlug(null);
                setActiveTab("articles");
              }}
              id="tab-btn-articles"
              className={`px-2 lg:px-3 py-2 text-[11px] lg:text-xs font-semibold uppercase tracking-[0.07em] rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === "articles"
                  ? "text-[#4ADE80] bg-white/[0.06]"
                  : "text-slate-300 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              Playbooks
            </a>

            <a
              href="/blog"
              onClick={(e) => { e.preventDefault(); handleNavigateBlogIndex(); }}
              id="tab-btn-blog"
              className={`px-2 lg:px-3 py-2 text-[11px] lg:text-xs font-semibold uppercase tracking-[0.07em] rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === "blog"
                  ? "text-[#4ADE80] bg-white/[0.06]"
                  : "text-slate-300 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              Blog
            </a>

            <a
              href="/touring-guide"
              onClick={(e) => { e.preventDefault(); setActiveTab("guide"); }}
              id="tab-btn-guide"
              className={`px-2 lg:px-3 py-2 text-[11px] lg:text-xs font-semibold uppercase tracking-[0.07em] rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === "guide"
                  ? "text-[#4ADE80] bg-white/[0.06]"
                  : "text-slate-300 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              Guide
            </a>

            <a
              href="/pricing"
              onClick={(e) => { e.preventDefault(); setActiveTab("pricing"); }}
              id="tab-btn-pricing"
              className={`px-2 lg:px-3 py-2 text-[11px] lg:text-xs font-semibold uppercase tracking-[0.07em] rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === "pricing"
                  ? "text-[#4ADE80] bg-white/[0.06]"
                  : "text-slate-300 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              Pricing
            </a>
          </nav>

          {/* Zone 3 (Right): Quiet Sign In + 1 Primary Lime-Green CTA Button (md+) */}
          <div className="hidden md:flex items-center gap-2 lg:gap-3 shrink-0">
            {currentAccount?.contactEmail?.trim().toLowerCase() === "littlerusty@gmail.com" && (
              <button
                type="button"
                onClick={() => setActiveTab("admin")}
                id="tab-btn-admin"
                className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === "admin"
                    ? "bg-amber-400 text-[#0B0E11]"
                    : "text-amber-300 hover:bg-white/10"
                }`}
                title="Private Owner Analytics"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Owner</span>
              </button>
            )}

            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => setShowEditAccountModal(true)}
                id="tab-btn-edit-account"
                className="text-xs font-semibold text-slate-300 hover:text-white px-2 py-2 transition-colors cursor-pointer whitespace-nowrap"
                title="View Account Status"
              >
                Account
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleOpenSignIn("Band")}
                id="tab-btn-sign-in"
                className="text-xs font-semibold text-slate-300 hover:text-white px-2 py-2 transition-colors cursor-pointer whitespace-nowrap"
                title="Sign in as Band, Venue, Promoter, or Guest"
              >
                Sign In
              </button>
            )}

            <a
              href="/venues"
              onClick={(e) => { e.preventDefault(); setActiveTab("venues"); }}
              id="header-browse-venues-cta"
              className="inline-flex items-center gap-1.5 px-3.5 lg:px-5 py-2.5 text-[11px] lg:text-xs font-bold uppercase tracking-wider rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
              title="Browse 650+ independent music venues for free"
            >
              <span>Browse Venues</span>
            </a>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Slide-Over Drawer (< md) */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-[100] md:hidden flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation menu"
          id="mobile-nav-dropdown"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <aside className="relative z-10 w-[88vw] max-w-[360px] h-full max-h-[100dvh] bg-[#0B0E11] text-slate-100 shadow-2xl flex flex-col border-l border-white/10">
            <div className="shrink-0 flex items-center justify-between px-4 py-3.5 border-b border-white/10">
              <button
                type="button"
                onClick={() => { setActiveTab("home"); setIsMobileMenuOpen(false); }}
                className="flex items-center cursor-pointer focus:outline-hidden touch-manipulation"
                aria-label="GigLizard Home"
              >
                <BrandMark size="sm" />
              </button>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0 touch-manipulation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-8 space-y-6">
              {/* Primary Directories & Plans */}
              <section aria-label="Core Navigation">
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 px-1.5 mb-2.5">
                  Explore
                </p>
                <div className="space-y-2">
                  <a
                    href="/venues"
                    id="mobile-browse-venues-cta"
                    onClick={(e) => { e.preventDefault(); setActiveTab("venues"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center justify-between gap-3 px-3.5 min-h-[48px] py-2.5 rounded-xl border transition-colors touch-manipulation ${
                      activeTab === "venues"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-white active:bg-white/[0.06]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 text-sm font-bold">
                      <MapPin className="w-4 h-4 text-[#4ADE80] shrink-0" />
                      <span>Venues Directory (Free)</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                  </a>

                  <a
                    href="/bands"
                    onClick={(e) => { e.preventDefault(); setActiveTab("bands"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center justify-between gap-3 px-3.5 min-h-[48px] py-2.5 rounded-xl border transition-colors touch-manipulation ${
                      activeTab === "bands"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-white active:bg-white/[0.06]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 text-sm font-bold">
                      <Users className="w-4 h-4 text-[#4ADE80] shrink-0" />
                      <span>Active Bands ({bandCountStr})</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                  </a>

                  <a
                    href="/college-radio"
                    id="mobile-browse-college-radio-cta"
                    onClick={(e) => { e.preventDefault(); setActiveTab("college-radio"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center justify-between gap-3 px-3.5 min-h-[48px] py-2.5 rounded-xl border transition-colors touch-manipulation ${
                      activeTab === "college-radio"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-white active:bg-white/[0.06]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 text-sm font-bold">
                      <Radio className="w-4 h-4 text-[#4ADE80] shrink-0" />
                      <span>College Radio Contacts</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                  </a>

                  <a
                    href="/pricing"
                    onClick={(e) => { e.preventDefault(); setActiveTab("pricing"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center justify-between gap-3 px-3.5 min-h-[48px] py-2.5 rounded-xl border transition-colors touch-manipulation ${
                      activeTab === "pricing"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-white active:bg-white/[0.06]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 text-sm font-bold">
                      <DollarSign className="w-4 h-4 text-[#4ADE80] shrink-0" />
                      <span>Pricing ($0 / $9.99/mo)</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                  </a>

                  <a
                    href="/touring-guide"
                    onClick={(e) => { e.preventDefault(); setActiveTab("guide"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center justify-between gap-3 px-3.5 min-h-[48px] py-2.5 rounded-xl border transition-colors touch-manipulation ${
                      activeTab === "guide"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-white active:bg-white/[0.06]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 text-sm font-bold">
                      <BookOpen className="w-4 h-4 text-[#4ADE80] shrink-0" />
                      <span>DIY Touring Guide</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                  </a>
                </div>
              </section>

              {/* Free Tour Tools */}
              <section aria-label="Tour Tools">
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 px-1.5 mb-2.5">
                  Free Tour Tools
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href="/tools/stage-plot"
                    onClick={(e) => { e.preventDefault(); setActiveTab("plot"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center gap-2 px-3 min-h-[46px] py-2.5 rounded-xl border text-xs font-semibold transition-colors touch-manipulation ${
                      activeTab === "plot"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-slate-200 hover:text-[#4ADE80]"
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                    <span>Stage Plot</span>
                  </a>
                  <a
                    href="/rider"
                    onClick={(e) => { e.preventDefault(); setActiveTab("rider"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center gap-2 px-3 min-h-[46px] py-2.5 rounded-xl border text-xs font-semibold transition-colors touch-manipulation ${
                      activeTab === "rider"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-slate-200 hover:text-[#4ADE80]"
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                    <span>Tech Rider</span>
                  </a>
                  <a
                    href="/tools/poster-designer"
                    onClick={(e) => { e.preventDefault(); setActiveTab("poster"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center gap-2 px-3 min-h-[46px] py-2.5 rounded-xl border text-xs font-semibold transition-colors touch-manipulation ${
                      activeTab === "poster"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-slate-200 hover:text-[#4ADE80]"
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                    <span>Poster Studio</span>
                  </a>
                  <a
                    href="/tour"
                    onClick={(e) => { e.preventDefault(); setActiveTab("tour"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center gap-2 px-3 min-h-[46px] py-2.5 rounded-xl border text-xs font-semibold transition-colors touch-manipulation ${
                      activeTab === "tour"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-slate-200 hover:text-[#4ADE80]"
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                    <span>Tour Planner</span>
                  </a>
                </div>
              </section>

              {/* Resources */}
              <section aria-label="More Resources">
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 px-1.5 mb-2.5">
                  Resources
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href="/articles"
                    onClick={(e) => { e.preventDefault(); setSelectedArticleSlug(null); setActiveTab("articles"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center px-3 min-h-[44px] py-2.5 rounded-xl border text-xs font-semibold transition-colors touch-manipulation ${
                      activeTab === "articles"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-slate-300 hover:text-white"
                    }`}
                  >
                    Tour Advice
                  </a>
                  {hasBlogArticles && (
                    <a
                      href="/blog"
                      onClick={(e) => { e.preventDefault(); setSelectedBlogSlug(null); setActiveTab("blog"); setIsMobileMenuOpen(false); }}
                      className={`flex items-center px-3 min-h-[44px] py-2.5 rounded-xl border text-xs font-semibold transition-colors touch-manipulation ${
                        activeTab === "blog"
                          ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                          : "bg-[#11161C] border-white/[0.08] text-slate-300 hover:text-white"
                      }`}
                    >
                      Blog
                    </a>
                  )}
                  <a
                    href="/compare"
                    onClick={(e) => { e.preventDefault(); setActiveTab("compare"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center px-3 min-h-[44px] py-2.5 rounded-xl border text-xs font-semibold transition-colors touch-manipulation ${
                      activeTab === "compare"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-slate-300 hover:text-white"
                    }`}
                  >
                    Compare Apps
                  </a>
                  <a
                    href="/about"
                    onClick={(e) => { e.preventDefault(); setActiveTab("about"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center px-3 min-h-[44px] py-2.5 rounded-xl border text-xs font-semibold transition-colors touch-manipulation ${
                      activeTab === "about"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-slate-300 hover:text-white"
                    }`}
                  >
                    About
                  </a>
                  <a
                    href="/faq"
                    onClick={(e) => { e.preventDefault(); setActiveTab("advisor"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center px-3 min-h-[44px] py-2.5 rounded-xl border text-xs font-semibold transition-colors touch-manipulation ${
                      activeTab === "advisor"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-slate-300 hover:text-white"
                    }`}
                  >
                    FAQ
                  </a>
                  <a
                    href="/contact"
                    onClick={(e) => { e.preventDefault(); setActiveTab("contact"); setIsMobileMenuOpen(false); }}
                    className={`flex items-center px-3 min-h-[44px] py-2.5 rounded-xl border text-xs font-semibold transition-colors touch-manipulation ${
                      activeTab === "contact"
                        ? "bg-[#4ADE80]/12 border-[#4ADE80]/45 text-[#4ADE80]"
                        : "bg-[#11161C] border-white/[0.08] text-slate-300 hover:text-white"
                    }`}
                  >
                    Contact
                  </a>
                </div>
              </section>

              {currentAccount?.contactEmail?.trim().toLowerCase() === "littlerusty@gmail.com" && (
                <button
                  type="button"
                  onClick={() => { setActiveTab("admin"); setIsMobileMenuOpen(false); }}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
                >
                  <Crown className="w-4 h-4" />
                  <span>Owner Analytics Dashboard</span>
                </button>
              )}
            </div>

            <div className="shrink-0 border-t border-white/10 bg-[#11161C] px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] space-y-2">
              <button
                type="button"
                onClick={() => { setShowArtistRegistrationModal(true); setIsMobileMenuOpen(false); }}
                className="w-full min-h-[46px] px-4 rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors touch-manipulation"
              >
                <span>List Your Band Free</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Core Tab Workspace Grid */}
      <main
        className={
          activeTab === "home"
            ? "flex-grow w-full pb-24 md:pb-0 overflow-x-hidden"
            : "flex-grow px-4 sm:px-6 lg:px-8 pt-8 pb-28 md:py-12 max-w-7xl w-full mx-auto space-y-8 overflow-x-hidden"
        }
        id="main-content-layout"
      >

        {/* Real-time Toast Feedback Banner */}
        {syncToastMessage && (
          <div 
            id="global-migration-toast-banner"
            className={`p-4 rounded-2xl flex items-center justify-between gap-3 shadow-lg border transition-all animate-in fade-in slide-in-from-top-4 ${
              syncToastMessage.type === "success"
                ? "bg-emerald-950 text-emerald-100 border-emerald-500/50 shadow-emerald-950/20"
                : syncToastMessage.type === "error"
                ? "bg-rose-950 text-rose-100 border-rose-500/50 shadow-rose-950/20"
                : "bg-indigo-950 text-indigo-100 border-indigo-500/50 shadow-indigo-950/20"
            }`}
          >
            <div className="flex items-center gap-3">
              {syncToastMessage.type === "success" ? (
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              ) : syncToastMessage.type === "error" ? (
                <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                  <RefreshCw className="w-5 h-5 animate-spin" />
                </div>
              )}
              <div>
                <p className="text-xs sm:text-sm font-black">{syncToastMessage.text}</p>
                {syncStatusProgress && (
                  <p className="text-[11px] text-slate-300 font-mono mt-0.5">{syncStatusProgress}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSyncToastMessage(null)}
              className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded-lg hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Temporary Admin / Owner Migration Banner across the app (visible to owner or on admin hash) */}
        {isOwnerUser && (
          <div 
            id="admin-migration-seed-banner"
            className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-amber-400/30 rounded-2xl p-4 sm:p-5 shadow-md text-white flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0 border border-amber-400/30">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full">
                    Admin Tool
                  </span>
                  <span className="text-xs font-bold text-slate-300">
                    Embedded Static Datasets (1,016 Bands & 220 Venues)
                  </span>
                </div>
                <p className="text-xs text-slate-200">
                  Sync static datasets directly into Supabase tables or export offline CSV backups.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleSyncToSupabase}
                disabled={isSyncingSupabase}
                id="btn-banner-sync-supabase"
                className={`px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl transition-all shadow-sm flex items-center gap-2 cursor-pointer ${
                  isSyncingSupabase ? "opacity-75 cursor-not-allowed animate-pulse" : ""
                }`}
                title="Batch upsert all static venues and bands into Supabase matching columns"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingSupabase ? "animate-spin" : ""}`} />
                <span>{isSyncingSupabase ? "Syncing..." : "Sync Local Bands & Venues to Supabase"}</span>
              </button>

              <button
                type="button"
                onClick={handleExportOfflineCSVs}
                id="btn-banner-export-csv"
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl transition-all shadow-sm flex items-center gap-2 cursor-pointer"
                title="Download offline backup CSVs: giglizard_bands.csv and giglizard_venues.csv"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                <span>Export Embedded Bands & Venues as CSV</span>
              </button>
            </div>
          </div>
        )}
        
        {activeTab === "home" && (
          <div className="space-y-6" id="view-home-wrapper">
            <Home 
              currentAccount={currentAccount}
              currentUser={currentUser}
              onSetCurrentUser={setCurrentUser}
              onSelectTab={setActiveTab}
              onSelectArticle={(slug) => {
                setSelectedArticleSlug(slug);
                setActiveTab("articles", true);
              }}
              onRegisterAccount={handleRegisterAccount}
              onUpdatePricing={handleUpdatePricing}
              onUpdateAccount={handleUpdateAccount}
              onLogOut={handleLogOut}
              onTriggerEditAccount={() => setShowEditAccountModal(true)}
              onOpenSignIn={handleOpenSignIn}
            />
          </div>
        )}

        {activeTab === "venues" && (
          <div className="space-y-6" id="view-venues-wrapper">
            {!programmaticVenueRoute && (
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 -mb-4">
                <Breadcrumbs items={[{ label: "Venues Directory", path: "/venues" }]} onSelectTab={setActiveTab} />
              </div>
            )}
            <VenueDirectory 
              onSelectVenueForPoster={handleSelectVenueForGig}
              selectedVenueId={selectedVenueId}
              currentAccount={currentAccount}
              programmaticRoute={programmaticVenueRoute}
              onNavigateProgrammaticRoute={(route, url) => {
                if (url === "/") {
                  setActiveTab("home");
                  return;
                }
                setProgrammaticVenueRoute(route);
                if (url) {
                  try {
                    window.history.pushState({ programmaticRoute: route }, "", url);
                  } catch (_) {}
                }
              }}
              onTriggerUpgrade={() => {
                setActiveTab("home");
                setTimeout(() => {
                  document.getElementById("quick-status-widget")?.scrollIntoView({ behavior: "smooth" });
                }, 100);
              }}
            />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
              <RelatedLinks
                currentPath="/venues"
                onSelectTab={setActiveTab}
                onSelectArticle={(slug) => {
                  setSelectedArticleSlug(slug);
                  setActiveTab("articles", true);
                }}
              />
            </div>
          </div>
        )}

        {activeTab === "plot" && (
          <div className="space-y-6" id="view-plot-wrapper">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 -mb-4">
              <Breadcrumbs
                items={[
                  { label: "Free Tools", path: "/features" },
                  { label: "Stage Plot Maker", path: "/tools/stage-plot" }
                ]}
                onSelectTab={setActiveTab}
              />
            </div>
            <StagePlotDesigner 
              elements={stageElements}
              onUpdateElements={setStageElements}
              bandProfile={bandProfile}
              currentAccount={currentAccount}
              currentUser={currentUser}
              onTriggerLogin={() => {
                setLoginModalMode("login");
                setShowUserLoginModal(true);
              }}
              publicBandId={publicStagePlotBandId}
              onClearPublicView={() => {
                setPublicStagePlotBandId(null);
                try {
                  window.history.pushState(null, "", "/tools/stage-plot");
                } catch (_) {}
              }}
            />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
              <RelatedLinks
                currentPath="/tools/stage-plot"
                onSelectTab={setActiveTab}
                onSelectArticle={(slug) => {
                  setSelectedArticleSlug(slug);
                  setActiveTab("articles", true);
                }}
              />
            </div>
          </div>
        )}

        {activeTab === "rider" && (
          <div className="space-y-6" id="view-rider-wrapper">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 -mb-4">
              <Breadcrumbs
                items={[
                  { label: "Free Tools", path: "/features" },
                  { label: "Tech Rider Builder", path: "/rider" }
                ]}
                onSelectTab={setActiveTab}
              />
            </div>
            <TechRiderBuilder 
              rider={techRider}
              onUpdateRider={setTechRider}
            />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
              <RelatedLinks
                currentPath="/rider"
                onSelectTab={setActiveTab}
                onSelectArticle={(slug) => {
                  setSelectedArticleSlug(slug);
                  setActiveTab("articles", true);
                }}
              />
            </div>
          </div>
        )}

        {activeTab === "poster" && (
          <div className="space-y-6" id="view-poster-wrapper">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 -mb-4">
              <Breadcrumbs
                items={[
                  { label: "Free Tools", path: "/features" },
                  { label: "Concert Poster Studio", path: "/tools/poster-designer" }
                ]}
                onSelectTab={setActiveTab}
              />
            </div>
            <PosterDesigner 
              config={posterConfig}
              onChangeConfig={setPosterConfig}
              currentUser={currentUser}
              currentAccount={currentAccount}
            />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
              <RelatedLinks
                currentPath="/tools/poster-designer"
                onSelectTab={setActiveTab}
                onSelectArticle={(slug) => {
                  setSelectedArticleSlug(slug);
                  setActiveTab("articles", true);
                }}
              />
            </div>
          </div>
        )}

        {activeTab === "advisor" && (
          <div className="space-y-6" id="view-advisor-wrapper">
            <BandAdvisor 
              bandProfile={bandProfile}
            />
          </div>
        )}

        {activeTab === "bands" && (
          <div className="space-y-6" id="view-bands-wrapper">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 -mb-4">
              <Breadcrumbs items={[{ label: "Touring Bands Directory", path: "/bands" }]} onSelectTab={setActiveTab} />
            </div>
            <BandDirectory 
              currentAccount={currentAccount}
              currentUser={currentUser}
              isAuthLoading={isAuthLoading}
              initialFilter={bandFilterSlug}
              onUpdateAccount={handleUpdateAccount}
              onTriggerEditAccount={() => setShowEditAccountModal(true)}
              onTriggerUpgrade={() => {
                setShowPayPalModal(true);
              }}
              onTriggerLogin={() => {
                setLoginModalMode("login");
                setShowUserLoginModal(true);
              }}
            />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
              <RelatedLinks
                currentPath="/bands"
                onSelectTab={setActiveTab}
                onSelectArticle={(slug) => {
                  setSelectedArticleSlug(slug);
                  setActiveTab("articles", true);
                }}
              />
            </div>
          </div>
        )}

        {activeTab === "college-radio" && (
          <div className="space-y-6" id="view-college-radio-wrapper">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 -mb-4">
              <Breadcrumbs items={[{ label: "College Radio Contacts", path: "/college-radio" }]} onSelectTab={setActiveTab} />
            </div>
            <CollegeRadioDirectory
              currentAccount={currentAccount}
              currentUser={currentUser}
              isAuthLoading={isAuthLoading}
              onUpdateAccount={handleUpdateAccount}
              onTriggerEditAccount={() => setShowEditAccountModal(true)}
            />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
              <RelatedLinks
                currentPath="/college-radio"
                onSelectTab={setActiveTab}
                onSelectArticle={(slug) => {
                  setSelectedArticleSlug(slug);
                  setActiveTab("articles", true);
                }}
              />
            </div>
          </div>
        )}

        {activeTab === "tour" && (
          <div className="space-y-6" id="view-tour-wrapper">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 -mb-4">
              <Breadcrumbs
                items={[
                  { label: "Free Tools", path: "/features" },
                  { label: "Tour Planner", path: "/tour" }
                ]}
                onSelectTab={setActiveTab}
              />
            </div>
            <TourScheduler 
              bandProfile={bandProfile}
              onSelectVenueForPoster={handleSelectVenueForGig}
              currentUser={currentUser}
              currentAccount={currentAccount}
              onTriggerLogin={() => {
                setLoginModalMode("login");
                setShowUserLoginModal(true);
              }}
            />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
              <RelatedLinks
                currentPath="/tour"
                onSelectTab={setActiveTab}
                onSelectArticle={(slug) => {
                  setSelectedArticleSlug(slug);
                  setActiveTab("articles", true);
                }}
              />
            </div>
          </div>
        )}

        {activeTab === "pricing" && (
          <div className="space-y-6" id="view-pricing-wrapper">
            <PricingPage 
              currentAccount={currentAccount}
              onSelectTab={setActiveTab}
              onSelectVsSlug={handleSelectVsSlug}
              onOpenCheckout={() => setShowPayPalModal(true)}
              onOpenRegister={() => setShowArtistRegistrationModal(true)}
            />
          </div>
        )}

        {activeTab === "compare" && (
          <div className="space-y-6" id="view-compare-wrapper">
            {selectedVsSlug && getVsCompetitorBySlug(selectedVsSlug) ? (
              <VsRivalPage
                competitor={getVsCompetitorBySlug(selectedVsSlug)!}
                currentAccount={currentAccount}
                onSelectTab={setActiveTab}
                onSelectVsSlug={handleSelectVsSlug}
                onOpenCheckout={() => setShowPayPalModal(true)}
                onOpenRegister={() => setShowArtistRegistrationModal(true)}
              />
            ) : (
              <ComparisonPage 
                onSelectTab={setActiveTab}
                onSelectVsSlug={handleSelectVsSlug}
                onOpenCheckout={() => setShowPayPalModal(true)}
                onOpenRegister={() => setShowArtistRegistrationModal(true)}
              />
            )}
          </div>
        )}

        {activeTab === "about" && (
          <div className="space-y-6" id="view-about-wrapper">
            <AboutPage 
              onSelectTab={setActiveTab} 
              onOpenRegister={() => setShowArtistRegistrationModal(true)} 
            />
          </div>
        )}

        {activeTab === "features" && (
          <div className="space-y-6" id="view-features-wrapper">
            <FeaturesPage onSelectTab={setActiveTab} />
          </div>
        )}

        {activeTab === "guide" && (
          <div className="space-y-6" id="view-guide-wrapper">
            <TouringGuidePage 
              onSelectTab={setActiveTab} 
              onOpenRegister={() => setShowArtistRegistrationModal(true)} 
            />
          </div>
        )}

        {activeTab === "changelog" && (
          <div className="space-y-6" id="view-changelog-wrapper">
            <ChangelogPage 
              onSelectTab={setActiveTab} 
              onOpenRegister={() => setShowArtistRegistrationModal(true)} 
            />
          </div>
        )}

        {activeTab === "customers" && (
          <div className="space-y-6" id="view-customers-wrapper">
            <CustomersPage 
              onSelectTab={setActiveTab} 
              onOpenRegister={() => setShowArtistRegistrationModal(true)} 
              onOpenCheckout={() => setShowPayPalModal(true)}
            />
          </div>
        )}

        {activeTab === "verification" && (
          <div className="space-y-6" id="view-verification-wrapper">
            <VerificationPage 
              onSelectTab={setActiveTab} 
              onOpenRegister={() => setShowArtistRegistrationModal(true)} 
              onOpenCheckout={() => setShowPayPalModal(true)}
            />
          </div>
        )}

        {activeTab === "articles" && (
          <div className="space-y-6" id="view-articles-wrapper">
            {selectedArticleSlug && getArticleBySlug(selectedArticleSlug) ? (
              <TourArticlePage 
                article={getArticleBySlug(selectedArticleSlug)!}
                onSelectTab={setActiveTab}
                onSelectArticle={(slug) => {
                  setSelectedArticleSlug(slug);
                  setActiveTab("articles", true);
                }}
              />
            ) : (
              <TourAdviceHub 
                onSelectTab={setActiveTab}
                onSelectArticle={(slug) => {
                  setSelectedArticleSlug(slug);
                  setActiveTab("articles", true);
                }}
              />
            )}
          </div>
        )}

        {activeTab === "blog" && (
          <div className="space-y-6" id="view-blog-wrapper">
            {selectedBlogSlug ? (
              <BlogPost
                slug={selectedBlogSlug}
                onNavigateBlogIndex={handleNavigateBlogIndex}
                onNavigateHome={() => setActiveTab("home")}
                onSelectArticle={handleSelectBlogArticle}
              />
            ) : (
              <BlogIndex
                onSelectArticle={handleSelectBlogArticle}
                onNavigateHome={() => setActiveTab("home")}
                onSelectTab={setActiveTab}
              />
            )}
          </div>
        )}

        {activeTab === "privacy" && (
          <div className="space-y-6" id="view-privacy-wrapper">
            <PrivacyPolicyPage onSelectTab={setActiveTab} />
          </div>
        )}

        {activeTab === "contact" && (
          <div className="space-y-6" id="view-contact-wrapper">
            <ContactPage onSelectTab={setActiveTab} />
          </div>
        )}

        {activeTab === "admin" && (
          currentAccount?.contactEmail?.trim().toLowerCase() === "littlerusty@gmail.com" ? (
            <div className="space-y-6" id="view-admin-wrapper">
              <AdminDashboard 
                currentAccount={currentAccount}
                onSwitchAccount={handleUpdateAccount}
                onOpenLoginModal={() => setShowUserLoginModal(true)}
              />
            </div>
          ) : (
            <div className="max-w-xl mx-auto my-12 p-8 bg-[#11161C] border border-white/10 rounded-2xl text-center space-y-4" id="admin-access-denied-gate">
              <div className="w-14 h-14 bg-rose-500/15 border border-rose-500/30 text-rose-400 rounded-2xl flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <h2 className="font-display uppercase text-2xl font-bold text-white tracking-tight">Owner Dashboard Restricted</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                The Owner Dashboard is strictly confidential and restricted to <strong className="text-white font-mono bg-white/10 px-2 py-0.5 rounded">littlerusty@gmail.com</strong> only. No other users or accounts are permitted.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("home")}
                  className="px-6 py-3 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] rounded-full text-xs font-bold transition-all cursor-pointer"
                >
                  Return to GigLizard
                </button>
              </div>
            </div>
          )
        )}

      </main>

      {/* Clean 3-column dark obsidian footer with SEO tour hubs, tools, /vs comparisons & legal */}
      <Footer
        onOpenTerms={() => setShowTermsModal(true)}
        onOpenSecurity={() => setShowSecurityModal(true)}
        onOpenAbout={() => setActiveTab("about")}
        onOpenGuarantee={() => setShowGuaranteeModal(true)}
        onOpenPricing={() => setActiveTab("pricing")}
        onOpenCompare={() => {
          setSelectedVsSlug(null);
          setActiveTab("compare");
        }}
        onOpenFeatures={() => setActiveTab("features")}
        onOpenGuide={() => setActiveTab("guide")}
        onOpenChangelog={() => setActiveTab("changelog")}
        onOpenCustomers={() => setActiveTab("customers")}
        onOpenFaq={() => setActiveTab("advisor")}
        onOpenVerification={() => setActiveTab("verification")}
        onOpenPrivacy={() => setActiveTab("privacy")}
        onOpenContactPage={() => setActiveTab("contact")}
        onOpenBlog={handleNavigateBlogIndex}
        onOpenCollegeRadio={() => setActiveTab("college-radio")}
        onOpenVenues={() => {
          setProgrammaticVenueRoute(null);
          setActiveTab("venues");
        }}
        onOpenBands={() => setActiveTab("bands")}
        onOpenPlot={() => setActiveTab("plot")}
        onOpenRider={() => setActiveTab("rider")}
        onOpenPoster={() => setActiveTab("poster")}
        onOpenTour={() => setActiveTab("tour")}
        onOpenArticles={() => {
          setSelectedArticleSlug(null);
          setActiveTab("articles");
        }}
        onOpenVsSlug={(slug) => {
          setSelectedVsSlug(slug);
          setActiveTab("compare", false);
          try {
            window.history.pushState(null, "", `/vs/${slug}`);
          } catch (_) {}
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onOpenVenuePath={(path) => {
          const parsed = parseProgrammaticVenuePath(path);
          if (parsed) {
            setProgrammaticVenueRoute(parsed);
          }
          setActiveTab("venues", false);
          try {
            window.history.pushState(null, "", path);
          } catch (_) {}
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onOpenSignIn={handleOpenSignIn}
        userEmail={currentAccount?.contactEmail || currentUser?.email || ""}
        userName={currentAccount?.name || ""}
      />

      {/* About & Origin Story Modal */}
      <AboutMissionModal
        isOpen={showAboutModal}
        onClose={() => setShowAboutModal(false)}
        onSelectTab={setActiveTab}
      />

      {/* 100% Artist Satisfaction Guarantee Modal */}
      <SatisfactionGuaranteeModal
        isOpen={showGuaranteeModal}
        onClose={() => setShowGuaranteeModal(false)}
        onOpenCheckout={() => {
          if (currentAccount) {
            setShowPayPalModal(true);
          } else {
            setActiveTab("home");
            setTimeout(() => {
              document.getElementById("registration-block")?.scrollIntoView({ behavior: "smooth" });
            }, 100);
          }
        }}
      />

      {/* Security & Anti-Scraping Diagnostics Modal */}
      <SecurityShieldModal 
        isOpen={showSecurityModal} 
        onClose={() => setShowSecurityModal(false)} 
      />

      {/* Edit Account Modal */}
      {showEditAccountModal && currentAccount && (
        <EditAccountModal
          isOpen={showEditAccountModal}
          onClose={() => setShowEditAccountModal(false)}
          currentAccount={currentAccount}
          onUpdateAccount={(updated) => {
            handleUpdateAccount(updated);
            if (updated.type === "Band") {
              setBandProfile(prev => ({
                ...prev,
                name: updated.name,
                genre: updated.genre || prev.genre,
                city: updated.city,
                vibe: updated.bio || prev.vibe
              }));
              setTechRider(prev => ({
                ...prev,
                bandName: updated.name,
                genre: updated.genre || prev.genre,
                contactEmail: updated.contactEmail
              }));
              setPosterConfig(prev => ({
                ...prev,
                bandName: updated.name.toUpperCase()
              }));
            }
          }}
          onOpenCheckout={() => setShowPayPalModal(true)}
        />
      )}

      {/* Direct PayPal Access Modal */}
      <PayPalAccessModal
        isOpen={showPayPalModal}
        onClose={() => setShowPayPalModal(false)}
        currentAccount={currentAccount}
        onPaymentSuccess={() => {
          if (currentAccount) {
            handleUpdatePricing(true);
          }
        }}
      />

      {/* Dedicated Reset Password Recovery Modal */}
      <ResetPasswordModal
        isOpen={showResetPasswordModal}
        onClose={() => {
          setShowResetPasswordModal(false);
          if (
            window.location.hash.includes("reset-password") || 
            window.location.hash.includes("type=recovery") || 
            window.location.hash.includes("access_token")
          ) {
            window.location.hash = "";
            try {
              window.history.replaceState(null, "", window.location.pathname + window.location.search);
            } catch (_) {}
          }
        }}
        onSuccessLoginRedirect={() => {
          setShowResetPasswordModal(false);
          setLoginModalMode("login");
          setShowUserLoginModal(true);
        }}
      />

      {/* Global User Login, Registration, and Forgot Password Modal */}
      <UserLoginModal
        isOpen={showUserLoginModal}
        onClose={() => setShowUserLoginModal(false)}
        initialMode={loginModalMode}
        initialEmail={loginModalEmail}
        initialRole={loginModalRole}
        onLoginSuccess={(account) => {
          handleUpdateAccount(account);
          setShowUserLoginModal(false);
        }}
        onOpenCheckout={() => setShowPayPalModal(true)}
      />

      {/* Formal Terms of Service Modal */}
      <TermsOfServiceModal
        isOpen={showTermsModal}
        onClose={() => setShowTermsModal(false)}
      />

      {/* Artist Directory Registration Modal */}
      <ArtistRegistrationModal
        isOpen={showArtistRegistrationModal}
        onClose={() => setShowArtistRegistrationModal(false)}
        onNavigateToBands={() => {
          setShowArtistRegistrationModal(false);
          setActiveTab("bands");
        }}
        onBandRegistered={() => {
          setActiveTab("bands");
        }}
      />

      {/* Mobile Directories Quick-Sheet (Dark Obsidian Theme) */}
      {isMobileDirectoriesOpen && (
        <div
          className="md:hidden fixed inset-0 z-[90] flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Choose a directory"
          id="mobile-directories-sheet"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setIsMobileDirectoriesOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 bg-[#11161C] rounded-t-3xl border-t border-white/10 shadow-2xl px-4 pt-3 pb-24 space-y-3 text-slate-100 max-h-[82dvh] overflow-y-auto overscroll-contain">
            <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-1" aria-hidden="true" />
            <div className="flex items-center justify-between px-1">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Directories</p>
                <p className="text-sm font-bold text-white">Choose a Booking &amp; Promo Directory</p>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileDirectoriesOpen(false)}
                aria-label="Close directories menu"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 text-slate-300 flex items-center justify-center cursor-pointer touch-manipulation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <a
                href="/venues"
                onClick={(e) => { e.preventDefault(); setActiveTab("venues"); setIsMobileDirectoriesOpen(false); }}
                className={`flex items-center gap-3.5 px-3.5 py-3 rounded-2xl border transition-colors touch-manipulation ${
                  activeTab === "venues"
                    ? "bg-[#4ADE80]/10 border-[#4ADE80]/40 text-white"
                    : "bg-[#0B0E11] border-white/10 text-slate-200"
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/15 text-[#4ADE80] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-bold text-white flex items-center gap-2">
                    <span>Venues Directory</span>
                    <span className="text-[10px] font-bold text-[#4ADE80]">Free</span>
                  </div>
                  <div className="text-xs text-slate-400 truncate">{venueCountStr} US booking rooms &amp; talent buyer emails</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              </a>

              <a
                href="/bands"
                onClick={(e) => { e.preventDefault(); setActiveTab("bands"); setIsMobileDirectoriesOpen(false); }}
                className={`flex items-center gap-3.5 px-3.5 py-3 rounded-2xl border transition-colors touch-manipulation ${
                  activeTab === "bands"
                    ? "bg-[#4ADE80]/10 border-[#4ADE80]/40 text-white"
                    : "bg-[#0B0E11] border-white/10 text-slate-200"
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/15 text-[#4ADE80] flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-bold text-white flex items-center gap-2">
                    <span>Active Bands Directory</span>
                    <span className="text-[10px] font-bold text-slate-400">$9.99 Pass</span>
                  </div>
                  <div className="text-xs text-slate-400 truncate">{bandCountStr} touring acts &amp; co-bill contacts</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              </a>

              <a
                href="/college-radio"
                id="mobile-sheet-college-radio-cta"
                onClick={(e) => { e.preventDefault(); setActiveTab("college-radio"); setIsMobileDirectoriesOpen(false); }}
                className={`flex items-center gap-3.5 px-3.5 py-3 rounded-2xl border transition-colors touch-manipulation ${
                  activeTab === "college-radio"
                    ? "bg-[#4ADE80]/10 border-[#4ADE80]/40 text-white"
                    : "bg-[#0B0E11] border-white/10 text-slate-200"
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/15 text-[#4ADE80] flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-bold text-white flex items-center gap-2">
                    <span>College Radio Contacts</span>
                    <span className="text-[10px] font-bold text-slate-400">$9.99 Pass</span>
                  </div>
                  <div className="text-xs text-slate-400 truncate">522+ US stations &amp; music director emails</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Tour Tools Quick-Sheet (Dark Obsidian Theme) */}
      {isMobileToolsOpen && (
        <div
          className="md:hidden fixed inset-0 z-[90] flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Choose a free tour tool"
          id="mobile-tools-sheet"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setIsMobileToolsOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 bg-[#11161C] rounded-t-3xl border-t border-white/10 shadow-2xl px-4 pt-3 pb-24 space-y-3 text-slate-100 max-h-[82dvh] overflow-y-auto overscroll-contain">
            <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-1" aria-hidden="true" />
            <div className="flex items-center justify-between px-1">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#4ADE80]">100% Free Suite</p>
                <p className="text-sm font-bold text-white">Choose a Tour Tool</p>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileToolsOpen(false)}
                aria-label="Close tour tools menu"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 text-slate-300 flex items-center justify-center cursor-pointer touch-manipulation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <a
                href="/tools/stage-plot"
                onClick={(e) => { e.preventDefault(); setActiveTab("plot"); setIsMobileToolsOpen(false); }}
                className={`flex items-center gap-3.5 px-3.5 py-3 rounded-2xl border transition-colors touch-manipulation ${
                  activeTab === "plot"
                    ? "bg-[#4ADE80]/10 border-[#4ADE80]/40 text-white"
                    : "bg-[#0B0E11] border-white/10 text-slate-200"
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/15 text-[#4ADE80] flex items-center justify-center shrink-0">
                  <Sliders className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-bold text-white">Stage Plot Maker</div>
                  <div className="text-xs text-slate-400 truncate">Drag-and-drop stage layout &amp; 1-click PDF</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              </a>

              <a
                href="/rider"
                onClick={(e) => { e.preventDefault(); setActiveTab("rider"); setIsMobileToolsOpen(false); }}
                className={`flex items-center gap-3.5 px-3.5 py-3 rounded-2xl border transition-colors touch-manipulation ${
                  activeTab === "rider"
                    ? "bg-[#4ADE80]/10 border-[#4ADE80]/40 text-white"
                    : "bg-[#0B0E11] border-white/10 text-slate-200"
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/15 text-[#4ADE80] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-bold text-white">Tech Rider Builder</div>
                  <div className="text-xs text-slate-400 truncate">Input patch list, monitors &amp; promoter specs</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              </a>

              <a
                href="/tools/poster-designer"
                onClick={(e) => { e.preventDefault(); setActiveTab("poster"); setIsMobileToolsOpen(false); }}
                className={`flex items-center gap-3.5 px-3.5 py-3 rounded-2xl border transition-colors touch-manipulation ${
                  activeTab === "poster"
                    ? "bg-[#4ADE80]/10 border-[#4ADE80]/40 text-white"
                    : "bg-[#0B0E11] border-white/10 text-slate-200"
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/15 text-[#4ADE80] flex items-center justify-center shrink-0">
                  <Palette className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-bold text-white">Poster Studio</div>
                  <div className="text-xs text-slate-400 truncate">Print-ready gig flyers &amp; tour posters</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              </a>

              <a
                href="/tour"
                onClick={(e) => { e.preventDefault(); setActiveTab("tour"); setIsMobileToolsOpen(false); }}
                className={`flex items-center gap-3.5 px-3.5 py-3 rounded-2xl border transition-colors touch-manipulation ${
                  activeTab === "tour"
                    ? "bg-[#4ADE80]/10 border-[#4ADE80]/40 text-white"
                    : "bg-[#0B0E11] border-white/10 text-slate-200"
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/15 text-[#4ADE80] flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-bold text-white">Tour Planner</div>
                  <div className="text-xs text-slate-400 truncate">Route corridors, drive times &amp; gas budgets</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Ergonomic Mobile Fixed Bottom Tab Bar (Dark Obsidian Theme) */}
      <nav
        id="mobile-bottom-tab-bar"
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-[95] bg-[#0B0E11]/95 backdrop-blur-md border-t border-white/10 px-1.5 pt-1.5 flex items-center justify-around pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <button
          type="button"
          onClick={() => {
            setActiveTab("home");
            setIsMobileMenuOpen(false);
            setIsMobileDirectoriesOpen(false);
            setIsMobileToolsOpen(false);
          }}
          className={`flex flex-col items-center justify-center flex-1 min-h-[48px] min-w-[44px] py-1 px-1 rounded-xl transition-colors cursor-pointer touch-manipulation ${
            activeTab === "home" && !isMobileDirectoriesOpen && !isMobileToolsOpen && !isMobileMenuOpen
              ? "text-[#4ADE80] font-bold"
              : "text-slate-400 hover:text-white"
          }`}
          title="Home"
        >
          <Music className={`w-5 h-5 ${activeTab === "home" && !isMobileDirectoriesOpen && !isMobileToolsOpen && !isMobileMenuOpen ? "stroke-[2.25]" : "stroke-[1.75]"}`} />
          <span className="text-[10px] tracking-tight mt-0.5">Home</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsMobileMenuOpen(false);
            setIsMobileToolsOpen(false);
            setIsMobileDirectoriesOpen(prev => !prev);
          }}
          aria-expanded={isMobileDirectoriesOpen}
          className={`flex flex-col items-center justify-center flex-1 min-h-[48px] min-w-[44px] py-1 px-1 rounded-xl transition-colors cursor-pointer touch-manipulation ${
            isMobileDirectoriesOpen || (["venues", "bands", "college-radio"].includes(activeTab) && !isMobileToolsOpen && !isMobileMenuOpen)
              ? "text-[#4ADE80] font-bold"
              : "text-slate-400 hover:text-white"
          }`}
          title="Directories: Venues, Active Bands & College Radio"
          id="mobile-bottom-directories-btn"
        >
          <MapPin className={`w-5 h-5 ${isMobileDirectoriesOpen || ["venues", "bands", "college-radio"].includes(activeTab) ? "stroke-[2.25]" : "stroke-[1.75]"}`} />
          <span className="text-[10px] tracking-tight mt-0.5">Explore</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsMobileMenuOpen(false);
            setIsMobileDirectoriesOpen(false);
            setIsMobileToolsOpen(prev => !prev);
          }}
          aria-expanded={isMobileToolsOpen}
          id="mobile-bottom-tools-btn"
          className={`flex flex-col items-center justify-center flex-1 min-h-[48px] min-w-[44px] py-1 px-1 rounded-xl transition-colors cursor-pointer touch-manipulation ${
            isMobileToolsOpen || (["plot", "rider", "poster", "tour"].includes(activeTab) && !isMobileDirectoriesOpen && !isMobileMenuOpen)
              ? "text-[#4ADE80] font-bold"
              : "text-slate-400 hover:text-white"
          }`}
          title="Free Tour & Stage Tools"
        >
          <Sliders className={`w-5 h-5 ${isMobileToolsOpen || ["plot", "rider", "poster", "tour"].includes(activeTab) ? "stroke-[2.25]" : "stroke-[1.75]"}`} />
          <span className="text-[10px] tracking-tight mt-0.5">Tools</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("pricing");
            setIsMobileMenuOpen(false);
            setIsMobileDirectoriesOpen(false);
            setIsMobileToolsOpen(false);
          }}
          className={`flex flex-col items-center justify-center flex-1 min-h-[48px] min-w-[44px] py-1 px-1 rounded-xl transition-colors cursor-pointer touch-manipulation ${
            activeTab === "pricing" && !isMobileDirectoriesOpen && !isMobileToolsOpen && !isMobileMenuOpen
              ? "text-[#4ADE80] font-bold"
              : "text-slate-400 hover:text-white"
          }`}
          title="Pricing"
        >
          <DollarSign className={`w-5 h-5 ${activeTab === "pricing" ? "stroke-[2.25]" : "stroke-[1.75]"}`} />
          <span className="text-[10px] tracking-tight mt-0.5">Pricing</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsMobileDirectoriesOpen(false);
            setIsMobileToolsOpen(false);
            setIsMobileMenuOpen(prev => !prev);
          }}
          aria-expanded={isMobileMenuOpen}
          className={`flex flex-col items-center justify-center flex-1 min-h-[48px] min-w-[44px] py-1 px-1 rounded-xl transition-colors cursor-pointer touch-manipulation ${
            isMobileMenuOpen ? "text-[#4ADE80] font-bold" : "text-slate-400 hover:text-white"
          }`}
          title="Full Menu"
        >
          {isMobileMenuOpen ? (
            <X className="w-5 h-5 stroke-[2.25]" />
          ) : (
            <Menu className="w-5 h-5 stroke-[1.75]" />
          )}
          <span className="text-[10px] tracking-tight mt-0.5">Menu</span>
        </button>
      </nav>

      {/* Elvis Virtual Tour Guide & Site Concierge (Minimized in lower right until clicked) */}
      <ElvisChatWidget
        activeTab={activeTab}
        bandProfile={bandProfile}
        isLoggedIn={Boolean(currentAccount || currentUser)}
        onNavigateTab={(tab) => {
          setActiveTab(tab);
          setIsMobileMenuOpen(false);
          setIsMobileDirectoriesOpen(false);
          setIsMobileToolsOpen(false);
        }}
        onOpenModal={(modal) => {
          if (modal === "login") setShowUserLoginModal(true);
          else if (modal === "register") setShowArtistRegistrationModal(true);
          else if (modal === "account") {
            if (currentAccount) setShowEditAccountModal(true);
            else setShowUserLoginModal(true);
          }
        }}
        onUpdateBandProfile={(updates) => {
          setBandProfile((prev) => ({
            ...prev,
            ...updates,
          }));
        }}
      />

      {/* Android Back Button Double-Tap Exit Toast */}
      {showExitToast && (
        <div 
          id="android-back-exit-toast"
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-10 left-1/2 -translate-x-1/2 z-[10000] px-4 py-2.5 bg-slate-900/95 text-slate-100 text-xs font-semibold rounded-full shadow-2xl border border-slate-700/80 backdrop-blur-md flex items-center gap-2 pointer-events-none transition-all"
        >
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Press back again to exit GigLizard</span>
        </div>
      )}
    </div>
  );
}

export { GigLizardApp as App };
