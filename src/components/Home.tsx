import React, { useState, useEffect } from "react";
import { analytics } from "@heycatch/sdk";
import { UserAccount, Venue, AvailableBand } from "../types";
import { 
  Sliders, FileText, Image, Shield, Sparkles, Check, 
  Users, MapPin, Building, Mail, CreditCard, Star, DollarSign,
  HelpCircle, UserCheck, LogOut, ArrowRight, Lock, LogIn,
  Compass, Navigation, CheckCircle, X, ShieldCheck, Clock, CheckCircle2,
  KeyRound, Eye, EyeOff, Headphones, ExternalLink, Settings, AlertCircle, RefreshCw,
  RotateCcw, Heart, Award, ThumbsUp, ChevronDown, ChevronUp, Scale, FileSpreadsheet, Layers, BarChart3,
  BookOpen, User, Tag, Radio
} from "lucide-react";
import { TOUR_ARTICLES } from "../data/tourArticles";
import CaptchaChallenge from "./CaptchaChallenge";
import PayPalAccessModal from "./PayPalAccessModal";
import AboutMissionModal from "./AboutMissionModal";
import SatisfactionGuaranteeModal from "./SatisfactionGuaranteeModal";
import { 
  VenueDirectoryScreenshot, 
  StagePlotScreenshot, 
  TechRiderScreenshot, 
  PosterScreenshot, 
  TourPlannerScreenshot,
  FounderAvatar,
  BandVisualBadge
} from "./ProductPreviews";
import { sanitizeInputText } from "../utils/antiScrape";
import { isAccessActive, getAccessStatusDetails, isBandBanned, isPerpetualPassEmail, normalizeUserUnlockFields, DEFAULT_FREE_UNLOCKS } from "../utils/accessControl";
import { recordLiveSignup } from "../utils/analyticsStore";
import { resolveBandMusicLinks, categorizeUserMusicLink } from "../utils/musicLinks";
import { insertProfile, supabase, saveVenueToDatabase, resolveAccountFromDatabase, linkAuthUidToBand } from "../lib/supabase";
import { isEmailAlreadyRegistered, normalizeEmail } from "../utils/directoryStore";
import { useDirectoryCounts } from "../utils/directoryCounts";

interface ToastNotification {
  id: string;
  type: "error" | "success" | "info";
  message: string;
}

interface HomeProps {
  currentAccount: UserAccount | null;
  currentUser?: any | null;
  onSetCurrentUser?: (user: any) => void;
  onSelectTab: (tab: any, pushToHistory?: boolean) => void;
  onSelectArticle?: (slug: string) => void;
  onRegisterAccount: (account: UserAccount) => void;
  onUpdatePricing: (isPremium: boolean) => void;
  onUpdateAccount?: (account: UserAccount) => void;
  onLogOut: () => void;
  onTriggerEditAccount?: () => void;
  onOpenSignIn?: (role?: "Band" | "Venue" | "Sound Engineer" | "Guest") => void;
}

export default function Home({ 
  currentAccount, 
  currentUser,
  onSetCurrentUser,
  onSelectTab, 
  onSelectArticle,
  onRegisterAccount, 
  onUpdatePricing,
  onUpdateAccount,
  onLogOut,
  onTriggerEditAccount,
  onOpenSignIn
}: HomeProps) {
  const { venueCountStr, bandCountStr, combinedCountStr } = useDirectoryCounts();
  const [accountType, setAccountType] = useState<"Band" | "Venue" | "Sound Engineer" | "Guest">("Band");
  const [successMessage, setSuccessMessage] = useState("");
  const [registerError, setRegisterError] = useState("");
  const [registeredSuccessAccount, setRegisteredSuccessAccount] = useState<UserAccount | null>(null);
  const [isSubmittingRegister, setIsSubmittingRegister] = useState(false);
  const [emailConfirmBanner, setEmailConfirmBanner] = useState("");
  const [emailConfirmAddress, setEmailConfirmAddress] = useState("");
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const showToast = (type: "error" | "success" | "info", message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 6000);
  };

  // Common Form Fields - expanded to match directory registration forms exactly
  const [formData, setFormData] = useState({
    name: "",
    city: "",
    contactEmail: "",
    password: "",
    genre: "",
    bio: "",
    capacity: 150,
    address: "",
    contactPhone: "",
    website: "",
    epkOrMusicUrl: "",
    experienceLevel: "Local" as "Local" | "Regional Tour" | "National Act",
    hasPA: true,
    hasLighting: true
  });

  // Modal flow state for PayPal 30-day pass, About, and Guarantee
  const [showPayPalModal, setShowPayPalModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showGuaranteeModal, setShowGuaranteeModal] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const activeAccess = isAccessActive(currentAccount);
  const accessDetails = getAccessStatusDetails(currentAccount);

  // User login states
  const [showUserLoginForm, setShowUserLoginForm] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPasswordText, setShowLoginPasswordText] = useState(false);
  const [loginRole, setLoginRole] = useState<"Band" | "Venue">("Band");
  const [loginError, setLoginError] = useState("");
  const [isLoginCaptchaVerified, setIsLoginCaptchaVerified] = useState(false);
  // Hero section inline auth state
  const [heroRole, setHeroRole] = useState<"Band" | "Venue" | "Sound Engineer" | "Guest">("Band");
  const [heroEmail, setHeroEmail] = useState("");
  const [heroPassword, setHeroPassword] = useState("");
  const [heroShowPassword, setHeroShowPassword] = useState(false);
  const [heroLoginError, setHeroLoginError] = useState("");
  const [heroLoginSuccess, setHeroLoginSuccess] = useState("");
  const [heroLoginLoading, setHeroLoginLoading] = useState(false);
  const [heroShowForgotLink, setHeroShowForgotLink] = useState(false);

  const handleHeroSignIn = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setHeroLoginError("");
    setHeroLoginSuccess("");

    const cleanEmail = sanitizeInputText(heroEmail.trim(), 100);
    const cleanPassword = heroPassword.trim();

    if (!cleanEmail) {
      setHeroLoginError("Please enter your email address.");
      setHeroShowForgotLink(true);
      return;
    }
    if (!cleanPassword) {
      setHeroLoginError("Please enter your password.");
      setHeroShowForgotLink(true);
      return;
    }

    setHeroLoginLoading(true);

    // 1. Platform Owner (littlerusty@gmail.com)
    if (cleanEmail.toLowerCase() === "littlerusty@gmail.com") {
      const customPasswordsMap: Record<string, string> = (() => {
        try { return JSON.parse(localStorage.getItem("user_custom_passwords_v1") || "{}"); } catch { return {}; }
      })();
      const expectedPass = customPasswordsMap[cleanEmail.toLowerCase()] || "L,eilani1228";
      if (cleanPassword === expectedPass) {
        const ownerAccount: UserAccount = {
          id: "41c6fde8-9462-4402-a0f1-79155786fb03",
          email: "littlerusty@gmail.com",
          role: "Band",
          type: "Band",
          name: "Dr Hadit",
          city: "Seattle, WA",
          isPremium: true,
          hasPaidAccess: true,
          autoRenew: true,
          accessExpiresAt: new Date(Date.now() + 36500 * 24 * 60 * 60 * 1000).toISOString(),
          contactEmail: "littlerusty@gmail.com",
          genre: "Alternative Rock / Synthwave",
          bio: "Platform Owner & Artist (Dr Hadit) • Lifetime VIP Owner with full unmasked access for life.",
          experienceLevel: "National Act"
        };
        try {
          localStorage.setItem("current_user_account_v1", JSON.stringify(ownerAccount));
        } catch (_) {}
        analytics.setIdentity(ownerAccount.id, { email: ownerAccount.email, name: ownerAccount.name, plan: "pro" });
        setHeroLoginSuccess("✅ Logged in successfully as Platform Owner!");
        setHeroLoginLoading(false);
        setTimeout(() => {
          onRegisterAccount(ownerAccount);
        }, 400);
        return;
      }
    }

    // 2. Supabase Auth Sign In
    try {
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPassword,
      });

      if (!signInError && signInData?.user) {
        await linkAuthUidToBand(signInData.user.id, signInData.user.email || cleanEmail);
        const resolved = await resolveAccountFromDatabase(signInData.user.id, signInData.user.email || cleanEmail);
        const isVip = cleanEmail === 'giglizard.us@gmail.com' || isPerpetualPassEmail(cleanEmail) || resolved.isOwner;
        const roleType = (resolved.role || heroRole || "Band") as "Band" | "Venue" | "Sound Engineer";
        const finalName = resolved.isOwner || cleanEmail === "littlerusty@gmail.com" ? "Dr Hadit" : resolved.name;

        const payload: UserAccount = normalizeUserUnlockFields({
          id: resolved.bandRecord?.id || resolved.profileRecord?.id || signInData.user.id,
          email: cleanEmail,
          role: roleType,
          type: roleType,
          name: finalName,
          city: resolved.city || "Seattle, WA",
          isPremium: Boolean(resolved.profileRecord?.is_premium || resolved.profileRecord?.is_paid || isVip),
          hasPaidAccess: Boolean(resolved.profileRecord?.is_paid || resolved.profileRecord?.is_premium || isVip),
          autoRenew: Boolean(resolved.profileRecord?.auto_renew ?? true),
          accessExpiresAt: resolved.profileRecord?.access_expires_at || (isVip ? new Date(Date.now() + 36500 * 24 * 60 * 60 * 1000).toISOString() : undefined),
          contactEmail: cleanEmail,
          genre: Array.isArray(resolved.bandRecord?.genres) 
            ? resolved.bandRecord.genres.join(", ") 
            : (resolved.bandRecord?.genres || resolved.profileRecord?.genres || resolved.profileRecord?.genre || undefined),
          bio: resolved.bandRecord?.bio || resolved.profileRecord?.bio || undefined,
          website: resolved.bandRecord?.website || resolved.profileRecord?.website || resolved.profileRecord?.primary_link || undefined,
          musicUrl: resolved.bandRecord?.music_url || resolved.profileRecord?.music_url || undefined,
          epkUrl: resolved.bandRecord?.epk_url || resolved.profileRecord?.epk_url || undefined,
          contactPhone: resolved.profileRecord?.phone || undefined,
          free_unlocks: typeof resolved.profileRecord?.free_unlocks === "number" ? resolved.profileRecord.free_unlocks : DEFAULT_FREE_UNLOCKS,
          unlocked_band_ids: Array.isArray(resolved.profileRecord?.unlocked_band_ids) ? resolved.profileRecord.unlocked_band_ids : [],
          experienceLevel: "Local"
        });

        try {
          localStorage.setItem("current_user_account_v1", JSON.stringify(payload));
        } catch (_) {}
        analytics.setIdentity(payload.id, { email: cleanEmail, name: payload.name, plan: payload.isPremium ? "pro" : "free" });
        setHeroLoginSuccess(`✅ Welcome back, ${payload.name}!`);
        setHeroLoginLoading(false);
        setTimeout(() => {
          onRegisterAccount(payload);
        }, 400);
        return;
      }
    } catch (_) {}

    // 3. Check custom registered bands / venues in localStorage
    try {
      const savedBands = JSON.parse(localStorage.getItem("custom_available_bands_v1") || "[]");
      const matchedBand = Array.isArray(savedBands) ? savedBands.find(b => b.contactEmail?.toLowerCase() === cleanEmail.toLowerCase()) : null;
      if (matchedBand) {
        const customPasswordsMap: Record<string, string> = JSON.parse(localStorage.getItem("user_custom_passwords_v1") || "{}");
        const expectedPass = customPasswordsMap[cleanEmail.toLowerCase()] || matchedBand.password || "password";
        if (cleanPassword === expectedPass) {
          const bandAccount: UserAccount = normalizeUserUnlockFields({
            id: matchedBand.id || "band_" + Math.random().toString(36).substring(2, 9),
            email: cleanEmail,
            role: "Band",
            type: "Band",
            name: matchedBand.name || "Musician",
            city: matchedBand.city || "Seattle, WA",
            isPremium: false,
            hasPaidAccess: false,
            contactEmail: cleanEmail,
            genre: matchedBand.genre,
            bio: matchedBand.bio
          });
          localStorage.setItem("current_user_account_v1", JSON.stringify(bandAccount));
          analytics.setIdentity(bandAccount.id, { email: cleanEmail, name: bandAccount.name, plan: "free" });
          setHeroLoginSuccess(`✅ Welcome back, ${bandAccount.name}!`);
          setHeroLoginLoading(false);
          setTimeout(() => {
            onRegisterAccount(bandAccount);
          }, 400);
          return;
        }
      }
    } catch (_) {}

    setHeroLoginLoading(false);
    setHeroLoginError("Invalid email or password. Please check your credentials or reset your password.");
    setHeroShowForgotLink(true);
  };

  const handleHeroSignUp = () => {
    if (heroEmail.trim()) {
      window.dispatchEvent(new CustomEvent("giglizard_open_login", { 
        detail: { mode: "signup", email: heroEmail.trim(), role: heroRole } 
      }));
    } else {
      const regSection = document.getElementById("register");
      if (regSection) {
        regSection.scrollIntoView({ behavior: "smooth" });
      } else if (onOpenSignIn) {
        onOpenSignIn(heroRole);
      }
    }
  };

  const handleHeroForgotPassword = () => {
    window.dispatchEvent(new CustomEvent("giglizard_open_login", { 
      detail: { mode: "forgot", email: heroEmail.trim() } 
    }));
  };

  const handleHeroGuestSignIn = () => {
    const guestId = "guest_" + Math.random().toString(36).substring(2, 9);
    const guestAccount: UserAccount = normalizeUserUnlockFields({
      id: guestId,
      type: "Guest",
      role: "Guest",
      name: "Guest Explorer",
      city: "Touring USA",
      contactEmail: `guest_${guestId}@giglizard.us`,
      isPremium: false,
      hasPaidAccess: false,
      free_unlocks: DEFAULT_FREE_UNLOCKS,
      unlocked_band_ids: [],
      genre: "Music Fan & Explorer",
      bio: "Guest session exploring GigLizard live music venues and stage tools."
    });
    try {
      localStorage.setItem("current_user_account_v1", JSON.stringify(guestAccount));
    } catch (_) {}
    analytics.setIdentity(guestId, { email: guestAccount.contactEmail, name: guestAccount.name, plan: "free" });
    setHeroLoginSuccess("✅ Welcome! Signed in as Guest Explorer.");
    setTimeout(() => {
      onRegisterAccount(guestAccount);
    }, 400);
  };

  const handleUserLogin = () => {
    setLoginError("");
    
    // Anti-Bot Captcha Verification enforcement
    if (!isLoginCaptchaVerified) {
      setLoginError("Security Check Required: Please complete the Anti-Bot Captcha verification challenge below.");
      return;
    }

    const cleanEmail = sanitizeInputText(loginEmail, 100);
    const cleanPassword = sanitizeInputText(loginPassword, 100);

    if (!cleanEmail) {
      setLoginError("Please enter a valid email address.");
      return;
    }
    if (!cleanPassword) {
      setLoginError("Please enter your password.");
      return;
    }

    const emailSearch = cleanEmail.toLowerCase();

    if (isBandBanned(emailSearch)) {
      setLoginError("Access denied: This account has been removed and is not permitted.");
      return;
    }

    // Check custom updated passwords registry
    const customPasswordsMap: Record<string, string> = (() => {
      try {
        return JSON.parse(localStorage.getItem("user_custom_passwords_v1") || "{}");
      } catch {
        return {};
      }
    })();
    const expectedCustomPass = customPasswordsMap[emailSearch];

    // 1. Check master accounts - strictly littlerusty@gmail.com only
    if (emailSearch === "littlerusty@gmail.com") {
      const validAdminPass = expectedCustomPass || "L,eilani1228";
      if (cleanPassword === validAdminPass) {
        const masterPayload: UserAccount = {
          id: "41c6fde8-9462-4402-a0f1-79155786fb03",
          email: "littlerusty@gmail.com",
          role: "Band",
          type: "Band",
          name: "Dr Hadit",
          city: "Seattle, WA",
          isPremium: true,
          hasPaidAccess: true,
          autoRenew: true,
          accessExpiresAt: new Date(Date.now() + 36500 * 24 * 60 * 60 * 1000).toISOString(),
          contactEmail: "littlerusty@gmail.com",
          genre: "Alternative Rock / Synthwave",
          bio: "Platform Owner & Artist (Dr Hadit) • Lifetime VIP Owner with full unmasked access for life.",
          experienceLevel: "National Act"
        };
        try {
          localStorage.setItem("current_user_account_v1", JSON.stringify(masterPayload));
          localStorage.removeItem("giglizard_active_user");
        } catch (_) {}
        onRegisterAccount(masterPayload);
        setSuccessMessage(`Logged in successfully as Platform Owner (littlerusty@gmail.com)! Lifetime Full Access Enabled.`);
        setTimeout(() => setSuccessMessage(""), 4000);
        return;
      }
    }

    // Check basic length for non-admin password safety
    if (cleanPassword.length < 4) {
      setLoginError("Password must be at least 4 characters.");
      return;
    }

    // 2. Check custom registered bands and custom registered venues in localStorage
    const savedBandsStr = localStorage.getItem("custom_available_bands_v1");
    let customBands: any[] = [];
    if (savedBandsStr) {
      try { customBands = JSON.parse(savedBandsStr); } catch (err) { console.error(err); }
    }

    const savedVenuesStr = localStorage.getItem("custom_venues_v1");
    let customVenues: any[] = [];
    if (savedVenuesStr) {
      try { customVenues = JSON.parse(savedVenuesStr); } catch (err) { console.error(err); }
    }

    const foundCustomBand = customBands.find(b => 
      b.contactEmail?.trim().toLowerCase() === emailSearch ||
      b.name?.trim().toLowerCase() === emailSearch
    );
    if (foundCustomBand) {
      const requiredPass = expectedCustomPass || foundCustomBand.password || "password";
      if (loginPassword !== requiredPass) {
        setLoginError("Access denied: Incorrect password for registered band account.");
        return;
      }
      const payload: UserAccount = normalizeUserUnlockFields({
        type: "Band",
        name: foundCustomBand.name,
        city: foundCustomBand.city,
        isPremium: false,
        contactEmail: foundCustomBand.contactEmail,
        genre: Array.isArray(foundCustomBand.genres) ? foundCustomBand.genres.join(", ") : (foundCustomBand.genre || "Alternative Rock"),
        bio: foundCustomBand.bio,
        experienceLevel: foundCustomBand.experienceLevel,
        website: foundCustomBand.website,
        contactPhone: foundCustomBand.contactPhone,
        password: requiredPass
      });
      onRegisterAccount(payload);
      setSuccessMessage(`Welcome back! Logged in as Band: ${foundCustomBand.name}.`);
      setTimeout(() => setSuccessMessage(""), 4000);
      return;
    }

    const foundCustomVenue = customVenues.find(v => 
      v.contactEmail?.trim().toLowerCase() === emailSearch ||
      v.name?.trim().toLowerCase() === emailSearch
    );
    if (foundCustomVenue) {
      const requiredPass = expectedCustomPass || foundCustomVenue.password || "password";
      if (loginPassword !== requiredPass) {
        setLoginError("Access denied: Incorrect password for registered venue account.");
        return;
      }
      const payload: UserAccount = {
        type: "Venue",
        name: foundCustomVenue.name,
        city: foundCustomVenue.city,
        isPremium: false,
        contactEmail: foundCustomVenue.contactEmail,
        genre: Array.isArray(foundCustomVenue.genres) ? foundCustomVenue.genres.join(", ") : "Live Music",
        bio: foundCustomVenue.description,
        capacity: foundCustomVenue.capacity,
        address: foundCustomVenue.address,
        hasPA: foundCustomVenue.hasPA,
        hasLighting: foundCustomVenue.hasLighting,
        contactPhone: foundCustomVenue.contactPhone,
        website: foundCustomVenue.website,
        password: requiredPass
      };
      onRegisterAccount(payload);
      setSuccessMessage(`Welcome back! Logged in as Venue: ${foundCustomVenue.name}.`);
      setTimeout(() => setSuccessMessage(""), 4000);
      return;
    }

    // 3. Fallback check inside preset registries
    const presetBands = [
      { email: "littlerusty@gmail.com", name: "Dr Hadit", type: "Band" as const, city: "Seattle, WA", isPremium: true, genre: "Alternative Rock", bio: "High-octane Pacific Northwest rock powered by Dr Hadit." },
      { email: "velocitybooking@northwestdiy.org", name: "Silent Velocity", type: "Band" as const, city: "Seattle, WA", isPremium: false, genre: "Punk", bio: "PNW grunge energy." },
      { email: "booking@blackwaterholylight.com", name: "Blackwater Holylight", type: "Band" as const, city: "Portland, OR", isPremium: false, genre: "Psychedelic Rock", bio: "Ethereal fuzz rock." }
    ];

    const presetVenues = [
      { email: "booking@crocodile.com", name: "The Crocodile", type: "Venue" as const, city: "Seattle, WA", isPremium: false, address: "2200 2nd Ave, Seattle, WA 98121", bio: "Legendary live music venue." },
      { email: "shows@sunsettavern.com", name: "Sunset Tavern", type: "Venue" as const, city: "Seattle, WA", isPremium: false, address: "5433 Ballard Ave NW, Seattle, WA 98107", bio: "Intimate historic music room." }
    ];

    const matchedPresetBand = presetBands.find(b => b.email === emailSearch);
    if (matchedPresetBand) {
      const requiredPass = expectedCustomPass || "password";
      if (loginPassword !== requiredPass) {
        setLoginError("Access denied: Incorrect password for preset band account.");
        return;
      }
      const payload: UserAccount = {
        type: "Band",
        name: matchedPresetBand.name,
        city: matchedPresetBand.city,
        isPremium: false,
        contactEmail: matchedPresetBand.email,
        genre: matchedPresetBand.genre,
        bio: matchedPresetBand.bio,
        experienceLevel: "National Act",
        password: requiredPass
      };
      onRegisterAccount(payload);
      setSuccessMessage(`Demo User Connected! Logged in as Band: ${matchedPresetBand.name}.`);
      setTimeout(() => setSuccessMessage(""), 4000);
      return;
    }

    const matchedPresetVenue = presetVenues.find(v => v.email === emailSearch);
    if (matchedPresetVenue) {
      const requiredPass = expectedCustomPass || "password";
      if (loginPassword !== requiredPass) {
        setLoginError("Access denied: Incorrect password for preset venue account.");
        return;
      }
      const payload: UserAccount = {
        type: "Venue",
        name: matchedPresetVenue.name,
        city: matchedPresetVenue.city,
        isPremium: false,
        contactEmail: matchedPresetVenue.email,
        genre: "Live Music",
        bio: matchedPresetVenue.bio,
        address: matchedPresetVenue.address,
        capacity: 350,
        password: requiredPass
      };
      onRegisterAccount(payload);
      setSuccessMessage(`Demo User Connected! Logged in as Venue: ${matchedPresetVenue.name}.`);
      setTimeout(() => setSuccessMessage(""), 4000);
      return;
    }

    // 4. Fallback instantiate a generic brand new account context for typing custom emails to keep it fully functional and protected
    if (loginRole === "Venue") {
      let displayVenueName = emailSearch.includes("@") ? emailSearch.split("@")[0] : emailSearch;
      displayVenueName = displayVenueName.split(/[\s._-]+/).map(s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()).join(" ") + " Room";

      const finalPass = expectedCustomPass || loginPassword;
      if (expectedCustomPass && loginPassword !== expectedCustomPass) {
        setLoginError("Access denied: Incorrect password for this account.");
        return;
      }

      const newVenue: any = {
        id: `venue-reg-${Date.now()}`,
        name: displayVenueName,
        capacity: 150,
        address: "123 Music Ave",
        city: "Seattle, WA",
        genres: ["Live Music"],
        contactEmail: emailSearch.includes("@") ? emailSearch : `${emailSearch.toLowerCase().replace(/\s+/g, "")}@example.com`,
        contactPhone: "Inquire",
        description: `A newly registered live music venue room ready for touring bands.`,
        website: "www.myvenue.com",
        hasPA: true,
        hasLighting: true,
        password: finalPass
      };
      const updatedVenues = [newVenue, ...customVenues.filter(v => v.name.toLowerCase() !== newVenue.name.toLowerCase() && v.contactEmail.toLowerCase() !== newVenue.contactEmail.toLowerCase())];
      localStorage.setItem("custom_venues_v1", JSON.stringify(updatedVenues));
      saveVenueToDatabase({
        id: newVenue.id,
        name: newVenue.name,
        city: newVenue.city,
        address: newVenue.address,
        capacity: newVenue.capacity,
        genres: newVenue.genres,
        contactEmail: newVenue.contactEmail,
        contactPhone: newVenue.contactPhone,
        description: newVenue.description,
        website: newVenue.website,
        hasPA: newVenue.hasPA,
        hasLighting: newVenue.hasLighting
      }).catch(err => console.warn("[Home] saveVenueToDatabase notice:", err));
      window.dispatchEvent(new CustomEvent("giglizard_venues_updated"));

      const fallbackPayload: UserAccount = {
        type: "Venue",
        name: newVenue.name,
        city: newVenue.city,
        isPremium: false,
        contactEmail: newVenue.contactEmail,
        genre: "Live Music",
        bio: newVenue.description,
        capacity: newVenue.capacity,
        address: newVenue.address,
        password: finalPass
      };
      onRegisterAccount(fallbackPayload);
      setSuccessMessage(`Registered and logged in as venue: ${newVenue.name}! Available in directory.`);
    } else {
      let displayName = emailSearch.includes("@") ? emailSearch.split("@")[0] : emailSearch;
      if (
        displayName.toLowerCase().replace(/[\s\-_.]/g, "") === "drhadit" || 
        displayName.toLowerCase() === "littlerusty" || 
        emailSearch === "littlerusty@gmail.com"
      ) {
        displayName = "Dr Hadit";
      } else {
        displayName = displayName.split(/[\s._-]+/).map(s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()).join(" ");
      }

      const finalPass = expectedCustomPass || loginPassword;
      if (expectedCustomPass && loginPassword !== expectedCustomPass) {
        setLoginError("Access denied: Incorrect password for this account.");
        return;
      }

      const newBand: any = {
        id: `band-reg-${Date.now()}`,
        name: displayName,
        genres: ["Alternative Rock"],
        city: "Seattle, WA",
        bio: `Live touring artist ready for regional and national shows.`,
        contactEmail: emailSearch.includes("@") ? emailSearch : `${emailSearch.toLowerCase().replace(/\s+/g, "")}@example.com`,
        contactPhone: "Inquire",
        password: finalPass
      };
      
      // Register with backend server endpoint
      try {
        fetch("/api/bands/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ band: newBand })
        }).catch(() => {});
      } catch (_) {}

      const updatedBands = [newBand, ...customBands.filter(b => b.name.toLowerCase() !== displayName.toLowerCase() && b.contactEmail.toLowerCase() !== newBand.contactEmail.toLowerCase())];
      localStorage.setItem("custom_available_bands_v1", JSON.stringify(updatedBands));

      const fallbackPayload: UserAccount = {
        type: "Band",
        name: newBand.name,
        city: newBand.city,
        isPremium: false,
        contactEmail: newBand.contactEmail,
        genre: "Alternative Rock",
        bio: newBand.bio,
        password: finalPass
      };
      onRegisterAccount(fallbackPayload);
      setSuccessMessage(`Registered and logged in as: ${newBand.name}! Added directly to Band Directory.`);
    }
    setTimeout(() => setSuccessMessage(""), 4000);
  };

  // Handle registration submit
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError("");
    setEmailConfirmBanner("");
    
    const normalizedEmail = normalizeEmail(formData.contactEmail);

    if (accountType === "Venue") {
      if (!formData.name.trim() || !formData.address.trim() || !formData.city.trim() || !normalizedEmail || !formData.password) {
        const msg = "Please fill in all requested fields: Venue Name, Address, City, Booking Email, and Account Password.";
        setRegisterError(msg);
        showToast("error", msg);
        return;
      }
    } else if (accountType === "Sound Engineer") {
      if (!formData.name.trim() || !formData.city.trim() || !normalizedEmail || !formData.password) {
        const msg = "Please fill in the required fields: Audio Tech Name, Base City, Contact Email, and Account Password.";
        setRegisterError(msg);
        showToast("error", msg);
        return;
      }
    } else {
      if (!formData.name.trim() || !formData.city.trim() || !normalizedEmail || !formData.password) {
        const msg = "Please fill in the required fields: Band Name, Hometown, Booking Email, and Account Password.";
        setRegisterError(msg);
        showToast("error", msg);
        return;
      }
    }

    if (!normalizedEmail.includes("@")) {
      const msg = "Please enter a valid email address.";
      setRegisterError(msg);
      showToast("error", msg);
      return;
    }

    if (formData.password.length < 6) {
      const msg = "Account Password must be at least 6 characters long.";
      setRegisterError(msg);
      showToast("error", msg);
      return;
    }

    // Check if email already exists in local registry / directories
    if (isEmailAlreadyRegistered(normalizedEmail)) {
      const msg = `An account with the email "${normalizedEmail}" is already registered. Please sign in or use "Forgot Password" to access your account.`;
      setRegisterError(msg);
      showToast("error", msg);
      return;
    }

    if (isBandBanned(normalizedEmail, formData.name.trim())) {
      const msg = "Account registration is not permitted for this email or name.";
      setRegisterError(msg);
      showToast("error", msg);
      return;
    }

    const { epkUrl, musicUrl } = accountType === "Band" 
      ? categorizeUserMusicLink(formData.epkOrMusicUrl) 
      : { epkUrl: undefined, musicUrl: undefined };

    const form = {
      email: normalizedEmail,
      password: formData.password,
      role: accountType, // 'Band' | 'Venue' | 'Sound Engineer'
      name: formData.name.trim(),
      bandName: accountType === "Band" ? formData.name.trim() : undefined,
      venueName: accountType === "Venue" ? formData.name.trim() : undefined,
      city: formData.city.trim(),
      hometown: accountType === "Band" ? formData.city.trim() : undefined,
      genres: formData.genre.trim(),
      bio: formData.bio.trim(),
      phone: formData.contactPhone.trim(),
      website: formData.website.trim(),
      epkLink: epkUrl || formData.epkOrMusicUrl.trim(),
      musicLink: musicUrl || formData.epkOrMusicUrl.trim(),
      touringStatus: formData.experienceLevel || "Local"
    };

    setIsSubmittingRegister(true);

    try {
      // 1. Create Auth User First
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            role: form.role, // 'Band' | 'Venue' | 'Sound Engineer'
            name: form.bandName || form.venueName || form.name,
          }
        }
      });

      if (authError) {
        const errLower = authError.message.toLowerCase();
        if (
          errLower.includes("already registered") ||
          errLower.includes("already in use") ||
          errLower.includes("unique") ||
          errLower.includes("user already exists")
        ) {
          const msg = `An account with the email "${form.email.trim()}" is already registered. Please sign in or use "Forgot Password" to access your account.`;
          setRegisterError(msg);
          showToast("error", msg);
          return;
        }
        if (errLower.includes("password")) {
          const msg = authError.message || "Password is too short. Please use at least 6 characters.";
          setRegisterError(msg);
          showToast("error", msg);
          return;
        }
        throw authError;
      }

      // Check for user enumeration mitigation where Supabase returns empty identities for duplicate user
      if (authData?.user && authData.user.identities && authData.user.identities.length === 0) {
        const msg = `An account with the email "${form.email.trim()}" is already registered. Please sign in or use "Forgot Password" to access your account.`;
        setRegisterError(msg);
        showToast("error", msg);
        return;
      }

      // 2. Link Profile Record with Auth UID
      if (authData.user) {
        let { error: profileError } = await supabase
          .from('profiles')
          .upsert({
            id: authData.user.id,
            email: form.email.trim(),
            name: form.bandName || form.venueName || form.name,
            role: form.role,
            city: form.city || form.hometown,
            genres: form.genres || '',
            bio: form.bio || '',
            phone: form.phone || '',
            website: form.website || '',
            epk_link: form.epkLink || form.musicLink || '',
            touring_status: form.touringStatus || 'Local',
            free_unlocks: DEFAULT_FREE_UNLOCKS,
            unlocked_band_ids: [],
            created_at: new Date().toISOString()
          });

        // Schema fallback if custom columns (epk_link / touring_status) do not exist in remote table
        if (profileError && (profileError.message?.toLowerCase().includes("column") || profileError.code === "PGRST204")) {
          const fallbackRes = await supabase
            .from('profiles')
            .upsert({
              id: authData.user.id,
              email: form.email.trim(),
              name: form.bandName || form.venueName || form.name,
              role: form.role,
              city: form.city || form.hometown,
              genres: form.genres || '',
              bio: form.bio || '',
              phone: form.phone || '',
              primary_link: form.epkLink || form.musicLink || form.website || '',
              created_at: new Date().toISOString()
            });
          profileError = fallbackRes.error;
        }

        if (profileError) {
          console.warn("[Supabase] Profile upsert notice:", profileError.message);
        }
      }

      // Store in password registry for offline session fallback
      try {
        const passwordsMap = JSON.parse(localStorage.getItem("user_custom_passwords_v1") || "{}");
        passwordsMap[normalizedEmail] = formData.password;
        localStorage.setItem("user_custom_passwords_v1", JSON.stringify(passwordsMap));
      } catch (_) {}

      // ALL newly registered accounts start with isPremium = false (free account)
      const payload: UserAccount = normalizeUserUnlockFields({
        id: authData.user?.id,
        email: normalizedEmail,
        role: form.role,
        type: accountType,
        name: formData.name.trim(),
        city: formData.city.trim(),
        isPremium: false,
        contactEmail: normalizedEmail,
        free_unlocks: DEFAULT_FREE_UNLOCKS,
        unlocked_band_ids: [],
        genre: formData.genre || (accountType === "Band" ? "Alternative Rock" : (accountType === "Venue" ? "Live Music" : "Front of House (FOH) / Audio Tech")),
        bio: formData.bio || (accountType === "Band" ? "Performing live music with enthusiasm." : (accountType === "Venue" ? "A gorgeous live music environment." : "Live promoter ready for tour & stage dates.")),
        capacity: accountType === "Venue" ? Number(formData.capacity) || 150 : undefined,
        address: accountType === "Venue" ? formData.address.trim() : undefined,
        contactPhone: formData.contactPhone || undefined,
        website: formData.website || undefined,
        epkUrl: epkUrl || undefined,
        musicUrl: musicUrl || undefined,
        experienceLevel: (accountType === "Band" || accountType === "Sound Engineer") ? formData.experienceLevel : undefined,
        hasPA: accountType === "Venue" ? formData.hasPA : undefined,
        hasLighting: accountType === "Venue" ? formData.hasLighting : undefined,
        password: formData.password
      });

      // Auto-inject into venues, available bands, or promoters in localStorage & Supabase
      if (accountType === "Venue") {
        const saved = localStorage.getItem("custom_venues_v1");
        let list: Venue[] = [];
        if (saved) {
          try { list = JSON.parse(saved); } catch (err) { console.error(err); }
        }
        
        const processedGenres = formData.genre 
          ? formData.genre.split(",").map(g => g.trim()).filter(g => g.length > 0)
          : ["Live Music"];

        const newVenue: Venue = {
          id: authData.user?.id ? `venue-${authData.user.id}` : `venue-reg-${Date.now()}`,
          name: formData.name.trim(),
          capacity: Number(formData.capacity) || 150,
          address: formData.address.trim(),
          city: formData.city.trim(),
          genres: processedGenres,
          contactEmail: normalizedEmail,
          contactPhone: formData.contactPhone || "Inquire",
          description: `[Capacity: ${formData.capacity} guests] ${formData.bio || "A vibrant live performance room ready to play host to high quality events."}`,
          website: formData.website || "www.customregisteredvenue.com",
          hasPA: formData.hasPA,
          hasLighting: formData.hasLighting,
          password: formData.password
        };
        const updatedVenues = [newVenue, ...list.filter(v => v.name.toLowerCase() !== newVenue.name.toLowerCase() && normalizeEmail(v.contactEmail) !== normalizedEmail)];
        localStorage.setItem("custom_venues_v1", JSON.stringify(updatedVenues));
      } else if (accountType === "Band") {
        const saved = localStorage.getItem("custom_available_bands_v1");
        let list: AvailableBand[] = [];
        if (saved) {
          try { list = JSON.parse(saved); } catch (err) { console.error(err); }
        }
        
        const processedGenres = formData.genre
          ? formData.genre.split(",").map(g => g.trim()).filter(g => g.length > 0)
          : ["Rock"];

        const newBand: AvailableBand = {
          id: authData.user?.id ? `band-${authData.user.id}` : `band-reg-${Date.now()}`,
          name: formData.name.trim(),
          genres: processedGenres,
          city: formData.city.trim(),
          bio: formData.bio || "Indie music makers excited to perform on brand new stages.",
          contactEmail: normalizedEmail,
          contactPhone: formData.contactPhone || "Inquire",
          website: formData.website || undefined,
          epkUrl: epkUrl || undefined,
          musicUrl: musicUrl || undefined,
          experienceLevel: formData.experienceLevel,
          password: formData.password
        };

        // Register with backend server endpoint
        try {
          fetch("/api/bands/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ band: newBand })
          }).catch(() => {});
        } catch (_) {}

        const updatedBands = [newBand, ...list.filter(b => b.name.toLowerCase() !== newBand.name.toLowerCase() && normalizeEmail(b.contactEmail) !== normalizedEmail)];
        localStorage.setItem("custom_available_bands_v1", JSON.stringify(updatedBands));
      }

      // 3. Immediate Active State vs Email Confirmation Required
      const hasActiveSession = Boolean(authData.session);

      if (hasActiveSession) {
        // Immediate active session: update currentUser & currentAccount -> transitions top bar to 'Edit Account'
        const userProfile = {
          id: authData.user?.id,
          email: authData.user?.email || form.email.trim(),
          name: form.bandName || form.venueName || form.name,
          role: form.role,
          city: form.city || form.hometown,
          genres: form.genres || '',
          bio: form.bio || '',
          phone: form.phone || '',
          website: form.website || '',
          epk_link: form.epkLink || form.musicLink || '',
          touring_status: form.touringStatus || 'Local',
          created_at: new Date().toISOString()
        };

        if (onSetCurrentUser) {
          onSetCurrentUser(userProfile);
        }

        onRegisterAccount(payload);
        recordLiveSignup(payload);
        setRegisteredSuccessAccount(payload);
        setSuccessMessage(`Welcome! Your free ${accountType} account for "${payload.name}" was successfully registered and listed.`);
        showToast("success", `Welcome ${payload.name}! You are registered and logged in.`);

        // HeyCatch: Client witness of completed registration
        if (authData.user) {
          analytics.setIdentity(
            authData.user.id,
            { email: form.email.trim(), name: payload.name, plan: "free", role: form.role },
            { signup_date: authData.user.created_at }
          );
          analytics.trackEvent("signup_completed");
        }
      } else {
        // Email confirmation is required by Supabase
        const confirmMsg = "Account created! Please check your email to confirm your account before logging in.";
        setEmailConfirmBanner(confirmMsg);
        setEmailConfirmAddress(form.email.trim());
        setSuccessMessage(confirmMsg);
        showToast("info", confirmMsg);
        
        // Broadcast subscriber addition for stats
        recordLiveSignup(payload);
      }
      
      // Reset form
      setFormData({
        name: "",
        city: "",
        contactEmail: "",
        password: "",
        genre: "",
        bio: "",
        capacity: 150,
        address: "",
        contactPhone: "",
        website: "",
        epkOrMusicUrl: "",
        experienceLevel: "Local",
        hasPA: true,
        hasLighting: true
      });

      setTimeout(() => {
        setSuccessMessage("");
      }, 6000);
    } catch (err: any) {
      console.error("Registration error:", err);
      const msg = err?.message || "Failed to complete registration. Please try again.";
      setRegisterError(msg);
      showToast("error", msg);
    } finally {
      setIsSubmittingRegister(false);
    }
  };

  return (
    <div className="bg-[#0B0E11] text-slate-100 animate-fade-in" id="homepage-dashboard">

      {/* Dynamic Success Alert Banner */}
      {successMessage && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6" id="home-alert-success">
          <div className="bg-[#4ADE80]/10 border border-[#4ADE80]/40 rounded-2xl p-4 text-[#86EFAC] text-sm font-semibold flex items-center gap-3">
            <Check className="w-5 h-5 text-[#4ADE80] shrink-0" />
            <span>{successMessage}</span>
          </div>
        </div>
      )}

      {/* =====================================================================
          SECTION 1: HERO + KPI METRICS STRIP ("One Idea Per Screen")
      ====================================================================== */}
      <section
        className="relative overflow-hidden pt-20 pb-24 md:pt-28 md:pb-28 px-4 sm:px-6 lg:px-8"
        id="home-hero-panel"
      >
        {/* Subtle emerald ambient glow behind hero headline */}
        <div
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[780px] h-[360px] bg-[#4ADE80]/[0.06] blur-[120px] rounded-full"
          aria-hidden="true"
        />

        <div className="relative max-w-5xl mx-auto text-center space-y-8">
          {/* Unboxed uppercase eyebrow */}
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
            Independent Touring &amp; Stage Directory
            <span className="mx-2 text-[#4ADE80]" aria-hidden="true">·</span>
            Lower 48
          </p>

          {/* Single H1 in Bold Condensed Uppercase Oswald */}
          <h1 className="font-display uppercase font-bold text-5xl sm:text-6xl md:text-[72px] leading-[1.03] tracking-tight text-white max-w-4xl mx-auto [text-wrap:balance]">
            The <span className="text-[#4ADE80]">DIY Touring Engine</span> for Independent Bands.
          </h1>

          {/* Capped 60-65 char body paragraph (17px-18px, 1.6 line-height) */}
          <p className="text-[17px] sm:text-lg leading-[1.6] text-slate-300 max-w-[650px] mx-auto font-normal [text-wrap:pretty]">
            Fill your open middle dates across {venueCountStr} verified Lower 48 venues and {bandCountStr} active touring bands. Build pro stage plots, route multi-city runs, and book shows directly with zero subscriptions.
          </p>

          {/* Single Dominant Primary Hero CTA + Quiet Secondary Links (D2.2) */}
          <div className="pt-2 flex flex-col items-center gap-5">
            <button
              type="button"
              onClick={() => onSelectTab("venues")}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-base px-8 py-4 rounded-full transition-all cursor-pointer active:scale-95 shadow-[0_0_32px_rgba(74,222,128,0.22)]"
            >
              <span>Browse {venueCountStr} Venues Free</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-400">
              <a
                href="/bands"
                onClick={(e) => { e.preventDefault(); onSelectTab("bands"); }}
                id="hero-btn-browse-bands"
                className="text-slate-300 hover:text-[#4ADE80] font-medium transition-colors inline-flex items-center gap-1"
              >
                <span>Browse Active Bands</span>
                <span aria-hidden="true">&rarr;</span>
              </a>
              <span className="text-slate-700" aria-hidden="true">·</span>
              <a
                href="/college-radio"
                onClick={(e) => { e.preventDefault(); onSelectTab("college-radio"); }}
                id="hero-btn-browse-college-radio"
                className="text-slate-400 hover:text-[#4ADE80] font-medium transition-colors inline-flex items-center gap-1"
              >
                <span>College Radio Contacts</span>
                <span aria-hidden="true">&rarr;</span>
              </a>
              {!currentAccount && (
                <>
                  <span className="text-slate-700" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenSignIn
                        ? onOpenSignIn("Band")
                        : window.dispatchEvent(new CustomEvent("open-login-modal", { detail: { role: "Band" } }))
                    }
                    className="text-slate-400 hover:text-white font-medium transition-colors cursor-pointer"
                  >
                    Returning Member? Sign In
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Compact Member Status Bar (only when signed in) */}
          {currentAccount && (
            <div className="max-w-2xl mx-auto bg-[#11161C] border border-white/10 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-left text-sm">
              <div className="space-y-0.5">
                <p className="font-bold text-white">
                  {(currentAccount.contactEmail?.trim().toLowerCase() === "littlerusty@gmail.com" || currentAccount.name === "littlerusty")
                    ? "Dr Hadit"
                    : currentAccount.name}{" "}
                  <span className="text-xs font-normal text-slate-400">· {currentAccount.city}</span>
                </p>
                <p className="text-xs text-slate-400">
                  Pass Status:{" "}
                  <span className={activeAccess ? "text-[#4ADE80] font-semibold" : "text-slate-300 font-semibold"}>
                    {activeAccess ? `Active (${accessDetails.remainingDays} days left)` : "Free Account (Venues Unlocked)"}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                {onTriggerEditAccount && (
                  <button
                    type="button"
                    onClick={onTriggerEditAccount}
                    className="px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/10 text-slate-200 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Edit Profile
                  </button>
                )}
                {!activeAccess && (
                  <button
                    type="button"
                    onClick={() => setShowPayPalModal(true)}
                    className="px-3.5 py-2 rounded-lg bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] text-xs font-bold cursor-pointer transition-colors"
                  >
                    Unlock Pass ($9.99/mo)
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 4-Column Green-Top-Accent Proof Metrics Strip (Reconciled Counts) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-8" id="proof-metrics-banner">
            <div className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] rounded-xl px-5 py-6 text-center space-y-1.5">
              <div className="font-display text-3xl sm:text-4xl font-bold text-[#4ADE80] tabular-nums tracking-tight">
                {venueCountStr}
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Verified Stages · Lower 48
              </p>
            </div>

            <div className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] rounded-xl px-5 py-6 text-center space-y-1.5">
              <div className="font-display text-3xl sm:text-4xl font-bold text-[#4ADE80] tabular-nums tracking-tight">
                {bandCountStr}
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Active Touring Acts
              </p>
            </div>

            <div className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] rounded-xl px-5 py-6 text-center space-y-1.5">
              <div className="font-display text-3xl sm:text-4xl font-bold text-[#4ADE80] tabular-nums tracking-tight">
                50,000+
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Tour Miles Routed
              </p>
            </div>

            <div className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] rounded-xl px-5 py-6 text-center space-y-1.5">
              <div className="font-display text-3xl sm:text-4xl font-bold text-[#4ADE80] tabular-nums tracking-tight">
                0%
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Booking Commissions
              </p>
            </div>
          </div>

          {/* Dated Verification & Plain Trustpilot Row (D3.1, D3.5) */}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-400 pt-1">
            <a
              href="/verification"
              onClick={(e) => { e.preventDefault(); onSelectTab("verification"); window.history.pushState(null, "", "/verification"); }}
              className="text-[#4ADE80] hover:underline font-mono font-semibold inline-flex items-center gap-1.5"
              title="Inspect GigLizard's dated directory verification audit log"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Directory Freshness Verified • Oct 2026</span>
            </a>
            <span className="text-slate-700" aria-hidden="true">·</span>
            <span>No credit card required</span>
            <span className="text-slate-700" aria-hidden="true">·</span>
            <a
              href="https://www.trustpilot.com/review/giglizard.us"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-white inline-flex items-center gap-1 transition-colors"
            >
              <span>Review on Trustpilot</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: VENUE DIRECTORY & FREE TOUR TOOLKIT (STATED ONCE)
      ====================================================================== */}
      <section
        className="py-24 md:py-28 px-4 sm:px-6 lg:px-8 border-t border-white/[0.07]"
        id="home-featured-matrix-section"
      >
        <div className="max-w-6xl mx-auto space-y-14">
          <div className="text-center space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
              One Workspace for the Whole Run
            </p>
            <h2 className="font-display uppercase font-bold text-4xl sm:text-5xl tracking-tight text-white">
              Direct Venues &amp; Free Production Tools
            </h2>
            <p className="text-[17px] sm:text-lg leading-[1.6] text-slate-400 max-w-[650px] mx-auto">
              Search stage booking emails, build stage plots, write promoter-ready riders, estimate van fuel, and design gig posters in one place—always $0.
            </p>
          </div>

          {/* 2-Column Dark Bento Showcase matching attached reference aesthetic */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch" id="four-core-elements-row">
            {/* Left Column (7 cols): Live Venue Directory Preview */}
            <div className="lg:col-span-7 bg-[#11161C] border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg uppercase tracking-wider font-bold text-white">
                    Active Venue Directory
                  </h3>
                  <span className="text-xs font-mono text-[#4ADE80]">
                    {venueCountStr} US Stages · Free
                  </span>
                </div>

                {/* Clickable sample rooms showing exact data density */}
                <div className="space-y-3">
                  {[
                    {
                      name: "The Crocodile",
                      city: "Seattle, WA",
                      cap: "550 Cap",
                      genre: "Rock / Indie",
                      spec: "PA + Tech Included · Direct Booker Email",
                      href: "/venues/seattle-wa",
                    },
                    {
                      name: "Mohawk",
                      city: "Austin, TX",
                      cap: "600 Cap",
                      genre: "Indie / Punk",
                      spec: "Indoor + Outdoor Stages · Verified Inbox",
                      href: "/venues/austin-tx",
                    },
                    {
                      name: "Empty Bottle",
                      city: "Chicago, IL",
                      cap: "400 Cap",
                      genre: "Alt / Garage",
                      spec: "Backline Notes · Verified Booking Contact",
                      href: "/venues/chicago-il",
                    },
                  ].map((club) => (
                    <a
                      key={club.name}
                      href={club.href}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectTab("venues");
                        try {
                          window.history.pushState(null, "", club.href);
                        } catch (_) {}
                      }}
                      className="block rounded-xl bg-[#0B0E11] border border-white/[0.08] hover:border-[#4ADE80]/50 p-4 transition-colors group"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="font-display text-lg uppercase tracking-wide font-bold text-white group-hover:text-[#4ADE80] transition-colors">
                            {club.name}
                          </div>
                          <p className="text-sm text-slate-400">
                            {club.city} <span className="mx-1.5 text-slate-600">·</span> {club.cap}{" "}
                            <span className="mx-1.5 text-slate-600">·</span>{" "}
                            <span className="text-slate-300">{club.genre}</span>
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#4ADE80] group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                      </div>
                      <p className="text-xs text-[#4ADE80]/90 font-mono mt-2.5 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{club.spec}</span>
                      </p>
                    </a>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onSelectTab("venues")}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <span>Search All {venueCountStr} Venues Free</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right Column (5 cols): The 4 Free Tour & Stage Tools (Stated Once) */}
            <div className="lg:col-span-5 bg-[#11161C] border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg uppercase tracking-wider font-bold text-white">
                    Tour &amp; Stage Toolkit
                  </h3>
                  <span className="text-xs font-mono text-slate-400">4 Free Tools</span>
                </div>

                <div className="divide-y divide-white/[0.07]">
                  <a
                    href="/tools/stage-plot"
                    onClick={(e) => { e.preventDefault(); onSelectTab("plot"); }}
                    id="element-responsive-stage"
                    className="group py-4 first:pt-0 flex items-start gap-4 no-underline"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/10 border border-[#4ADE80]/25 text-[#4ADE80] flex items-center justify-center shrink-0 mt-0.5">
                      <Sliders className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-base font-bold text-white group-hover:text-[#4ADE80] transition-colors">
                          Stage Plot Maker
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#4ADE80] group-hover:translate-x-0.5 transition-all shrink-0" />
                      </div>
                      <p className="text-sm text-slate-400 leading-relaxed">
                        Drag-and-drop drums, amps, and wedges with 1-click PDF export for venues.
                      </p>
                    </div>
                  </a>

                  <a
                    href="/rider"
                    onClick={(e) => { e.preventDefault(); onSelectTab("rider"); }}
                    id="element-professional-tech"
                    className="group py-4 flex items-start gap-4 no-underline"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/10 border border-[#4ADE80]/25 text-[#4ADE80] flex items-center justify-center shrink-0 mt-0.5">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-base font-bold text-white group-hover:text-[#4ADE80] transition-colors">
                          Tech Rider Builder
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#4ADE80] group-hover:translate-x-0.5 transition-all shrink-0" />
                      </div>
                      <p className="text-sm text-slate-400 leading-relaxed">
                        Formatted input patch lists, monitor mixes, and +48V notes ready for promoters.
                      </p>
                    </div>
                  </a>

                  <a
                    href="/tour"
                    onClick={(e) => { e.preventDefault(); onSelectTab("tour"); }}
                    id="element-ai-tour-scheduler"
                    className="group py-4 flex items-start gap-4 no-underline"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/10 border border-[#4ADE80]/25 text-[#4ADE80] flex items-center justify-center shrink-0 mt-0.5">
                      <Compass className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-base font-bold text-white group-hover:text-[#4ADE80] transition-colors">
                          Tour Planner
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#4ADE80] group-hover:translate-x-0.5 transition-all shrink-0" />
                      </div>
                      <p className="text-sm text-slate-400 leading-relaxed">
                        Map realistic drive times, corridor cities, and van gas budgets between anchor dates.
                      </p>
                    </div>
                  </a>

                  <a
                    href="/tools/poster-designer"
                    onClick={(e) => { e.preventDefault(); onSelectTab("poster"); }}
                    id="element-promo-poster"
                    className="group py-4 last:pb-0 flex items-start gap-4 no-underline"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#4ADE80]/10 border border-[#4ADE80]/25 text-[#4ADE80] flex items-center justify-center shrink-0 mt-0.5">
                      <Image className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-base font-bold text-white group-hover:text-[#4ADE80] transition-colors">
                          Concert Poster Studio
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#4ADE80] group-hover:translate-x-0.5 transition-all shrink-0" />
                      </div>
                      <p className="text-sm text-slate-400 leading-relaxed">
                        Print-ready halftone flyers and social gig posters with zero design subscriptions.
                      </p>
                    </div>
                  </a>
                </div>
              </div>

              <div className="pt-2 border-t border-white/[0.07] flex items-center justify-between text-xs">
                <span className="text-slate-400">Built for 50–1,500 cap stage runs</span>
                <a
                  href="/features"
                  onClick={(e) => { e.preventDefault(); onSelectTab("features"); }}
                  className="text-[#4ADE80] hover:underline font-semibold"
                >
                  All Features &rarr;
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: SIMPLE PRICING (STATED ONCE) + COMPACT FAQ
      ====================================================================== */}
      <section
        className="py-24 md:py-28 px-4 sm:px-6 lg:px-8 border-t border-white/[0.07]"
        id="tiers-comparer-block"
      >
        <div className="max-w-5xl mx-auto space-y-14">
          <div className="text-center space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
              Transparent Pricing · Cancel Anytime
            </p>
            <h2 className="font-display uppercase font-bold text-4xl sm:text-5xl tracking-tight text-white">
              Free for Bands, $9.99 Band &amp; Radio Contacts
            </h2>
            <p className="text-[17px] sm:text-lg leading-[1.6] text-slate-400 max-w-[650px] mx-auto">
              Every venue email and touring tool is free for good. Grab a $9.99/mo pass when you want direct contacts for touring bands and college radio stations—cancel anytime.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="role-tiers-selector">
            {/* Tier 1: Free Forever */}
            <div className="bg-[#11161C] border border-white/10 rounded-2xl p-8 flex flex-col justify-between gap-8">
              <div className="space-y-6">
                <div className="space-y-2 pb-6 border-b border-white/[0.08]">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                    Venues &amp; Stage Suite
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-5xl font-bold text-white">$0</span>
                    <span className="text-sm text-slate-400">/ forever</span>
                  </div>
                  <p className="text-sm text-slate-400">
                    No credit card required. Start booking immediately.
                  </p>
                </div>

                <ul className="space-y-3.5 text-sm text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                    <span>All {venueCountStr} Lower 48 venues &amp; direct booking emails</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                    <span>Stage Plot Maker, Tech Rider, Poster Studio &amp; Tour Planner</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                    <span>Free public profile listing for your band, venue, or promoter roster</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectTab("venues")}
                className="w-full py-3.5 px-6 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/15 text-white font-bold text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <span>Browse Venues Free</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Tier 2: Monthly Band & Radio Pass */}
            <div className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] rounded-2xl p-8 flex flex-col justify-between gap-8">
              <div className="space-y-6">
                <div className="space-y-2 pb-6 border-b border-white/[0.08]">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#4ADE80]">
                    Band &amp; Radio Pass
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-5xl font-bold text-white">$9.99</span>
                    <span className="text-sm text-slate-400">/mo</span>
                  </div>
                  <p className="text-xs font-mono text-slate-400">
                    +$0.84 processor fee = $10.83 total · Cancel anytime
                  </p>
                </div>

                <ul className="space-y-3.5 text-sm text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                    <span>Unmask {bandCountStr} active touring band emails, EPKs &amp; co-bill swaps</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                    <span>Full access to 522+ US college radio station music directors</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                    <span>
                      7-day 100% money-back guarantee · Code{" "}
                      <code className="px-1.5 py-0.5 rounded bg-white/10 text-[#4ADE80] font-mono text-xs">
                        COBILL20
                      </code>{" "}
                      for 20% off
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (currentAccount) {
                    setShowCheckoutModal(true);
                  } else {
                    document.getElementById("registration-block")?.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                className="w-full py-3.5 px-6 rounded-xl bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <CreditCard className="w-4 h-4" />
                <span>Unlock Pass ($9.99/mo)</span>
              </button>
            </div>
          </div>

          {/* Quiet comparison & guarantee links */}
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-400">
            <a
              href="/compare"
              onClick={(e) => { e.preventDefault(); onSelectTab("compare"); window.history.pushState(null, "", "/compare"); }}
              className="text-slate-300 hover:text-[#4ADE80] font-semibold transition-colors"
            >
              Compare vs Sonicbids, Gigwell &amp; Prism.fm &rarr;
            </a>
            <span className="text-slate-700" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setShowGuaranteeModal(true)}
              className="text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              7-Day Money-Back Guarantee Details
            </button>
          </div>

          {/* Concise Verification & Pricing FAQ */}
          <div className="max-w-3xl mx-auto pt-6 space-y-3" id="homepage-freshness-faq">
            <h3 className="font-display text-xl uppercase tracking-wide font-bold text-white text-center pb-2">
              Quick Answers on Verification &amp; Billing
            </h3>
            {[
              {
                q: "How often are venue booking emails verified?",
                a: `Every room in our ${venueCountStr} directory is checked against official venue booking pages and active tour itineraries. Flagged or bounced contacts are reviewed and updated within 24 hours in our public Verification Log.`,
              },
              {
                q: "Can I manage or cancel my $9.99/mo pass renewal?",
                a: "Yes. Auto-renewal is checked by default at checkout so your band and college radio access stays uninterrupted while touring, and you can toggle it off at checkout or cancel anytime from Account Settings in one click.",
              },
              {
                q: "Why are venues free while band contacts require a pass?",
                a: "Bands should never pay a toll just to browse stages. Shielding artist booking emails behind a $9.99/mo pass keeps spam bots and commercial scrapers out of musician inboxes.",
              },
              {
                q: "How does the 7-day money-back guarantee work?",
                a: "If you buy a $9.99/mo pass and don't find bookable bands or venues on your corridor, message us via the contact form within 7 days for a full 100% refund.",
              },
            ].map((faq, idx) => (
              <div
                key={idx}
                className="bg-[#11161C] border border-white/10 rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(openFaqIndex === idx ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 text-sm font-semibold text-white hover:text-[#4ADE80] transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  {openFaqIndex === idx ? (
                    <ChevronUp className="w-4 h-4 text-[#4ADE80] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>
                {openFaqIndex === idx && (
                  <div className="px-5 pb-4 text-sm text-slate-400 leading-[1.6] border-t border-white/[0.06] pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: ROAD STORIES & TOUR ADVICE PLAYBOOKS
      ====================================================================== */}
      <section
        className="py-24 md:py-28 px-4 sm:px-6 lg:px-8 border-t border-white/[0.07]"
        id="stories-from-the-road"
      >
        <div className="max-w-6xl mx-auto space-y-16">
          <div className="text-center space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
              Field-Tested on Lower 48 Corridors
            </p>
            <h2 className="font-display uppercase font-bold text-4xl sm:text-5xl tracking-tight text-white">
              Road Reports &amp; DIY Playbooks
            </h2>
            <p className="text-[17px] sm:text-lg leading-[1.6] text-slate-400 max-w-[650px] mx-auto">
              Real feedback from working touring acts, paired with 20 free playbooks on routing, cold venue outreach, and advancing shows cleanly.
            </p>
          </div>

          {/* 3 Authentic Musician Reports */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                corridor: "Pacific Northwest Corridor",
                quote:
                  "Finding venues that actually reply is usually brutal. We routed our 10-city run and booked 6 stage dates across Texas and Louisiana without cold-email black holes.",
                band: "The Static Tide",
                meta: "Marcus Vance · Portland, OR",
                linkLabel: "Bandcamp",
                href: "https://thestatictide.bandcamp.com",
              },
              {
                corridor: "National Stage Circuit",
                quote:
                  "Having verified venue specs, stage dimensions, and direct talent buyer inboxes before routing a multi-state run cuts out weeks of bounced emails.",
                band: "Albert Castiglia",
                meta: "Blues Rock Artist",
                linkLabel: "Website",
                href: "https://www.albertcastiglia.net",
              },
              {
                corridor: "Midwest Corridor",
                quote:
                  "Getting an organized channel patch list and gear plot into the promoter and house crew's hands before soundcheck ensures our 4-piece show runs smooth every night.",
                band: "The Steepwater Band",
                meta: "Chicago, IL",
                linkLabel: "Website",
                href: "https://www.steepwater.com",
              },
            ].map((item) => (
              <div
                key={item.band}
                className="bg-[#11161C] border border-white/10 rounded-2xl p-6 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#4ADE80]">
                    {item.corridor}
                  </p>
                  <p className="text-[15px] text-slate-300 leading-[1.6]">
                    “{item.quote}”
                  </p>
                </div>
                <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-white">{item.band}</p>
                    <p className="text-xs text-slate-400">{item.meta}</p>
                  </div>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-slate-400 hover:text-[#4ADE80] inline-flex items-center gap-1 transition-colors shrink-0"
                  >
                    <span>{item.linkLabel}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* 3 Featured Tour Advice Playbooks */}
          <div className="space-y-6" id="tour-advice-playbooks">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl uppercase tracking-wide font-bold text-white">
                  Featured Tour Advice Playbooks
                </h3>
                <p className="text-sm text-slate-400 mt-1">
                  20 free guides written by working Pacific Northwest touring musicians.
                </p>
              </div>
              <div className="flex items-center gap-5 text-sm">
                <a
                  href="/articles"
                  onClick={(e) => { e.preventDefault(); onSelectTab("articles"); }}
                  className="text-[#4ADE80] hover:underline font-semibold inline-flex items-center gap-1"
                >
                  <span>All 20 Playbooks</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <a
                  href="/customers"
                  onClick={(e) => {
                    e.preventDefault();
                    window.history.pushState({}, "", "/customers");
                    onSelectTab("customers");
                  }}
                  className="text-slate-400 hover:text-white font-medium transition-colors"
                >
                  Case Studies &rarr;
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TOUR_ARTICLES.slice(0, 3).map((art) => (
                <a
                  key={art.id}
                  href={`/articles/${art.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    if (onSelectArticle) {
                      onSelectArticle(art.slug);
                    } else {
                      onSelectTab("articles");
                    }
                  }}
                  className="group bg-[#11161C] border border-white/10 hover:border-[#4ADE80]/40 rounded-2xl p-6 flex flex-col justify-between gap-5 transition-colors no-underline"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono uppercase tracking-wider text-[#4ADE80]">
                        {art.category}
                      </span>
                      <span>{art.readTimeMinutes} min read</span>
                    </div>
                    <h4 className="text-lg font-bold text-white group-hover:text-[#4ADE80] transition-colors leading-snug">
                      {art.title}
                    </h4>
                    <p className="text-sm text-slate-400 leading-[1.6] line-clamp-2">
                      {art.excerpt}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-xs font-semibold text-slate-300 group-hover:text-[#4ADE80]">
                    <span>By {art.author.name}</span>
                    <span className="inline-flex items-center gap-1">
                      Read Guide <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 5: FOUNDER MISSION + FREE ACCOUNT REGISTRATION
      ====================================================================== */}
      <section
        className="py-24 md:py-28 px-4 sm:px-6 lg:px-8 border-t border-white/[0.07]"
        id="founder-mission-block"
      >
        <div className="max-w-4xl mx-auto space-y-20">
          {/* Concise Founder Note */}
          <div className="text-center space-y-6 max-w-[650px] mx-auto">
            <div className="flex justify-center">
              <FounderAvatar size="lg" className="shrink-0" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
              Built in Portland, OR
            </p>
            <h2 className="font-display uppercase font-bold text-4xl sm:text-5xl tracking-tight text-white">
              Little Rusty Built This for Working Bands
            </h2>
            <p className="text-[17px] sm:text-lg leading-[1.6] text-slate-300">
              “I spent over a decade loading tube amps into vans and getting burned by $35/month directories full of bounced emails. I built GigLizard so independent artists never pay a toll just to find real live rooms.”
            </p>
            <div className="flex flex-wrap items-center justify-center gap-5 pt-2 text-sm">
              <button
                type="button"
                onClick={() => setShowAboutModal(true)}
                className="text-[#4ADE80] hover:underline font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>Read the Origin Story</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-slate-700" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("open-contact-modal"))}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Contact Founder Support
              </button>
            </div>
          </div>

          {/* Free Account Registration Form (dark obsidian theme, all Supabase logic preserved) */}
          {!currentAccount && (
            <div
              className="bg-[#11161C] border border-white/10 rounded-2xl p-6 sm:p-10 space-y-6 scroll-mt-24"
              id="registration-block"
            >
              <div className="text-center space-y-2 max-w-[650px] mx-auto">
                <h2 className="font-display uppercase font-bold text-3xl sm:text-4xl tracking-tight text-white">
                  Create Your Free Profile
                </h2>
                <p className="text-base text-slate-400 leading-[1.6]">
                  List your band, venue, or promoter roster in the Lower 48 directory and sync your stage plot &amp; rider automatically.
                </p>
              </div>

              <div className="grid grid-cols-4 p-1 bg-[#0B0E11] border border-white/10 rounded-xl max-w-lg mx-auto gap-1" id="form-role-selectors">
                <button
                  type="button"
                  className={`py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    accountType === "Band"
                      ? "bg-[#4ADE80] text-[#0B0E11]"
                      : "text-slate-400 hover:text-white"
                  }`}
                  onClick={() => {
                    setAccountType("Band");
                    setRegisterError("");
                  }}
                >
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>Band</span>
                </button>
                <button
                  type="button"
                  className={`py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    accountType === "Venue"
                      ? "bg-[#4ADE80] text-[#0B0E11]"
                      : "text-slate-400 hover:text-white"
                  }`}
                  onClick={() => {
                    setAccountType("Venue");
                    setRegisterError("");
                  }}
                >
                  <Building className="w-3.5 h-3.5 shrink-0" />
                  <span>Venue</span>
                </button>
                <button
                  type="button"
                  className={`py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    accountType === "Sound Engineer"
                      ? "bg-[#4ADE80] text-[#0B0E11]"
                      : "text-slate-400 hover:text-white"
                  }`}
                  onClick={() => {
                    setAccountType("Sound Engineer");
                    setRegisterError("");
                  }}
                >
                  <Headphones className="w-3.5 h-3.5 shrink-0" />
                  <span>Promoter</span>
                </button>
                <button
                  type="button"
                  className={`py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    accountType === "Guest"
                      ? "bg-[#4ADE80] text-[#0B0E11]"
                      : "text-slate-400 hover:text-white"
                  }`}
                  onClick={() => {
                    setAccountType("Guest");
                    setRegisterError("");
                  }}
                >
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span>Guest</span>
                </button>
              </div>

              <div className="text-center text-sm text-slate-400">
                <span>Already registered? </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenSignIn
                      ? onOpenSignIn(accountType)
                      : window.dispatchEvent(new CustomEvent("open-login-modal", { detail: { role: accountType } }))
                  }
                  className="font-semibold text-[#4ADE80] hover:underline cursor-pointer"
                >
                  Sign in here &rarr;
                </button>
              </div>

              {emailConfirmBanner && (
                <div className="p-4 bg-[#4ADE80]/10 border border-[#4ADE80]/40 rounded-xl text-[#86EFAC] text-sm flex items-start gap-3 max-w-2xl mx-auto" id="registration-email-confirm-banner">
                  <Mail className="w-5 h-5 text-[#4ADE80] shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-bold text-white">Confirm Your Email Address</p>
                    <p className="mt-1">{emailConfirmBanner}</p>
                    {emailConfirmAddress && (
                      <p className="text-xs text-slate-300 mt-1">
                        Sent to: <strong className="font-mono text-white">{emailConfirmAddress}</strong>
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setEmailConfirmBanner("")}
                    className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                    title="Dismiss"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {registerError && (
                <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-200 text-sm flex items-start gap-2.5 max-w-2xl mx-auto" id="registration-error-banner">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-bold">Registration Alert</p>
                    <p className="text-rose-300 mt-0.5 text-xs">{registerError}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRegisterError("")}
                    className="text-rose-300 hover:text-white p-0.5 cursor-pointer"
                    title="Dismiss"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <form onSubmit={handleRegister} autoComplete="off" className="max-w-2xl mx-auto space-y-5 text-sm" id="register-raw-form">
                {accountType === "Venue" ? (
                  <div className="space-y-4" id="venue-form-fields-container">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Venue Name <span className="text-rose-400">*</span></label>
                        <input
                          type="text"
                          required
                          placeholder="E.g., Starry Heavens Lounge"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Max Capacity <span className="text-rose-400">*</span></label>
                        <input
                          type="number"
                          required
                          placeholder="E.g., 200"
                          value={formData.capacity}
                          onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) || 0 })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Street Address <span className="text-rose-400">*</span></label>
                        <input
                          type="text"
                          required
                          placeholder="E.g., 555 Velvet Highway"
                          value={formData.address}
                          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">City &amp; State <span className="text-rose-400">*</span></label>
                        <input
                          type="text"
                          required
                          placeholder="E.g., Seattle, WA"
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Genres</label>
                        <input
                          type="text"
                          placeholder="E.g., Alternative Rock, Folk, Indie"
                          value={formData.genre}
                          onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-6 text-xs text-slate-300">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.hasPA}
                            onChange={(e) => setFormData({ ...formData, hasPA: e.target.checked })}
                            className="w-4 h-4 accent-[#4ADE80]"
                          />
                          House PA System
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.hasLighting}
                            onChange={(e) => setFormData({ ...formData, hasLighting: e.target.checked })}
                            className="w-4 h-4 accent-[#4ADE80]"
                          />
                          Stage Lighting
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-semibold text-xs mb-1.5">Stage &amp; Load-In Notes</label>
                      <textarea
                        placeholder="Stage dimensions, load-in instructions, or booking notes..."
                        value={formData.bio}
                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80] min-h-[76px]"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Booking Email <span className="text-rose-400">*</span></label>
                        <input
                          type="email"
                          required
                          autoComplete="off"
                          placeholder="bookings@myvenue.com"
                          value={formData.contactEmail}
                          onChange={(e) => {
                            setFormData({ ...formData, contactEmail: e.target.value });
                            if (registerError) setRegisterError("");
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Account Password <span className="text-rose-400">*</span></label>
                        <input
                          type="password"
                          required
                          autoComplete="new-password"
                          placeholder="Min 4 characters"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                    </div>
                  </div>
                ) : accountType === "Sound Engineer" ? (
                  <div className="space-y-4" id="engineer-form-fields-container">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Promoter / Booker Name <span className="text-rose-400">*</span></label>
                        <input
                          type="text"
                          required
                          placeholder="E.g., Alex Vance Presents"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Base City &amp; State <span className="text-rose-400">*</span></label>
                        <input
                          type="text"
                          required
                          placeholder="E.g., Seattle, WA"
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Specialties &amp; Genres</label>
                        <input
                          type="text"
                          placeholder="E.g., Indie Rock, Stage Promotions, Regional Booking"
                          value={formData.genre}
                          onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Circuit Scope</label>
                        <select
                          value={formData.experienceLevel}
                          onChange={(e) => setFormData({ ...formData, experienceLevel: e.target.value as any })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white focus:outline-hidden focus:border-[#4ADE80]"
                        >
                          <option value="Local">Local Stages &amp; Rooms</option>
                          <option value="Regional Tour">Regional Promoter</option>
                          <option value="National Act">National Touring Circuit</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Contact Email <span className="text-rose-400">*</span></label>
                        <input
                          type="email"
                          required
                          autoComplete="off"
                          placeholder="booking@alexvancepresents.com"
                          value={formData.contactEmail}
                          onChange={(e) => {
                            setFormData({ ...formData, contactEmail: e.target.value });
                            if (registerError) setRegisterError("");
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Account Password <span className="text-rose-400">*</span></label>
                        <input
                          type="password"
                          required
                          autoComplete="new-password"
                          placeholder="Min 4 characters"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                    </div>
                  </div>
                ) : accountType === "Guest" ? (
                  <div className="space-y-4" id="guest-form-fields-container">
                    <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-slate-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span>Explore venues, stage plots, and riders immediately.</span>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenSignIn
                            ? onOpenSignIn("Guest")
                            : window.dispatchEvent(new CustomEvent("open-login-modal", { detail: { role: "Guest" } }))
                        }
                        className="font-bold text-[#4ADE80] hover:underline shrink-0 cursor-pointer"
                      >
                        1-Click Instant Guest Sign In &rarr;
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Your Name <span className="text-rose-400">*</span></label>
                        <input
                          type="text"
                          required
                          placeholder="E.g., Alex Vance"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">City &amp; State <span className="text-rose-400">*</span></label>
                        <input
                          type="text"
                          required
                          placeholder="E.g., Seattle, WA"
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Email Address <span className="text-rose-400">*</span></label>
                        <input
                          type="email"
                          required
                          autoComplete="off"
                          placeholder="alex@example.com"
                          value={formData.contactEmail}
                          onChange={(e) => {
                            setFormData({ ...formData, contactEmail: e.target.value });
                            if (registerError) setRegisterError("");
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Account Password <span className="text-rose-400">*</span></label>
                        <input
                          type="password"
                          required
                          autoComplete="new-password"
                          placeholder="Min 4 characters"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4" id="band-form-fields-container">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Band Name <span className="text-rose-400">*</span></label>
                        <input
                          type="text"
                          required
                          placeholder="E.g., Lunar Reverberator"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Hometown City &amp; State <span className="text-rose-400">*</span></label>
                        <input
                          type="text"
                          required
                          placeholder="E.g., Seattle, WA"
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Genres</label>
                        <input
                          type="text"
                          placeholder="E.g., Grunge, Punk, Alternative Rock"
                          value={formData.genre}
                          onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Touring Status</label>
                        <select
                          value={formData.experienceLevel}
                          onChange={(e) => setFormData({ ...formData, experienceLevel: e.target.value as any })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white focus:outline-hidden focus:border-[#4ADE80]"
                        >
                          <option value="Local">Local (Home city stages)</option>
                          <option value="Regional Tour">Regional Tour (Active co-bills)</option>
                          <option value="National Act">National Touring Act</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Booking Email <span className="text-rose-400">*</span></label>
                        <input
                          type="email"
                          required
                          autoComplete="off"
                          placeholder="contact@lunarband.com"
                          value={formData.contactEmail}
                          onChange={(e) => {
                            setFormData({ ...formData, contactEmail: e.target.value });
                            if (registerError) setRegisterError("");
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-semibold text-xs mb-1.5">Account Password <span className="text-rose-400">*</span></label>
                        <input
                          type="password"
                          required
                          autoComplete="new-password"
                          placeholder="Min 4 characters"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-semibold text-xs mb-1.5">
                        EPK or Music Link <span className="text-slate-500 font-normal">(Bandcamp, Spotify, or EPK)</span>
                      </label>
                      <input
                        type="url"
                        placeholder="https://yourband.bandcamp.com"
                        value={formData.epkOrMusicUrl}
                        onChange={(e) => setFormData({ ...formData, epkOrMusicUrl: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E11] border border-white/15 text-white placeholder-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-2 text-center" id="register-btn-wrap">
                  <button
                    type="submit"
                    disabled={isSubmittingRegister}
                    id="btn-confirm-registration"
                    className="w-full sm:w-auto py-3.5 px-8 rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] disabled:opacity-60 text-[#0B0E11] font-bold text-sm cursor-pointer transition-all inline-flex items-center justify-center gap-2"
                  >
                    {isSubmittingRegister ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Creating Account...</span>
                      </>
                    ) : (
                      <>
                        <span>
                          Register Free {accountType === "Sound Engineer" ? "Promoter" : accountType} Account
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>

      {/* Registration Confirmation Modal */}
      {registeredSuccessAccount && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs" id="registration-success-overlay">
          <div className="bg-[#11161C] border border-white/10 text-slate-100 rounded-2xl max-w-lg w-full p-6 md:p-8 space-y-5 shadow-2xl relative" id="registration-success-dialog">
            <button
              type="button"
              onClick={() => setRegisteredSuccessAccount(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-2">
              <div className="bg-[#4ADE80]/15 text-[#4ADE80] p-3 rounded-full w-14 h-14 flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="font-display uppercase text-2xl font-bold text-white tracking-tight">
                {registeredSuccessAccount.type === "Band"
                  ? "Band Registered"
                  : registeredSuccessAccount.type === "Venue"
                  ? "Venue Registered"
                  : "Profile Registered"}
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed max-w-sm mx-auto">
                Welcome, <strong className="text-white">{registeredSuccessAccount.name}</strong>. Your profile is live in the GigLizard directory.
              </p>
            </div>

            <div className="bg-[#0B0E11] p-4 rounded-xl border border-white/10 space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-slate-300 pb-2 border-b border-white/[0.07]">
                <span className="text-slate-500 font-semibold">Entity</span>
                <span className="font-bold text-white">{registeredSuccessAccount.name} ({registeredSuccessAccount.city})</span>
              </div>
              <div className="flex justify-between items-center text-slate-300 pb-2 border-b border-white/[0.07]">
                <span className="text-slate-500 font-semibold">Account Tier</span>
                <span className="font-bold text-[#4ADE80]">Free Account Active</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span className="text-slate-500 font-semibold">Booking Email</span>
                <span className="font-mono text-white font-semibold">{registeredSuccessAccount.contactEmail}</span>
              </div>
              {registeredSuccessAccount.type === "Band" && (() => {
                const musicInfo = resolveBandMusicLinks(registeredSuccessAccount);
                return (
                  <div className="flex justify-between items-center text-slate-300 pt-2 border-t border-white/[0.07]">
                    <span className="text-slate-500 font-semibold">Music / EPK</span>
                    {musicInfo.hasMusic && musicInfo.listenUrl ? (
                      <a
                        href={musicInfo.listenUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#4ADE80] font-bold hover:underline"
                      >
                        <Headphones className="w-3.5 h-3.5" />
                        <span>Listen ({musicInfo.platformLabel})</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    ) : musicInfo.hasEpk && musicInfo.epkUrl ? (
                      <a
                        href={musicInfo.epkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#4ADE80] font-bold hover:underline"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View EPK</span>
                      </a>
                    ) : (
                      <span className="text-slate-500 italic">Not listed</span>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setRegisteredSuccessAccount(null);
                  onSelectTab("venues");
                }}
                className="py-3 px-4 rounded-xl bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-xs cursor-pointer transition-colors flex items-center justify-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5" />
                Browse Venues Free
              </button>
              <button
                type="button"
                onClick={() => {
                  setRegisteredSuccessAccount(null);
                  onSelectTab("bands");
                }}
                className="py-3 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs cursor-pointer transition-colors flex items-center justify-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                View Band Directory
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Integrated PayPal 30-Day Pass Modal */}
      <PayPalAccessModal
        isOpen={showPayPalModal || showCheckoutModal}
        onClose={() => {
          setShowPayPalModal(false);
          setShowCheckoutModal(false);
        }}
        currentAccount={currentAccount || null}
        onPaymentSuccess={(updatedAccount) => {
          if (onUpdateAccount) {
            onUpdateAccount(updatedAccount);
          } else {
            onUpdatePricing(true);
          }
          setShowPayPalModal(false);
          setShowCheckoutModal(false);
          setSuccessMessage("Payment successful! Your $9.99/mo contact pass is active.");
          setTimeout(() => setSuccessMessage(""), 5000);
        }}
      />

      {/* About & Origin Story Modal */}
      <AboutMissionModal
        isOpen={showAboutModal}
        onClose={() => setShowAboutModal(false)}
        onSelectTab={onSelectTab}
      />

      {/* 100% Artist Satisfaction Guarantee Modal */}
      <SatisfactionGuaranteeModal
        isOpen={showGuaranteeModal}
        onClose={() => setShowGuaranteeModal(false)}
        onOpenCheckout={() => {
          if (currentAccount) {
            setShowCheckoutModal(true);
          } else {
            document.getElementById("registration-block")?.scrollIntoView({ behavior: "smooth" });
          }
        }}
      />

      {/* Floating Toast Notification Container */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-md w-full px-4 pointer-events-none" id="home-toast-container">
          {toasts.map(toast => (
            <div
              key={toast.id}
              className={`pointer-events-auto p-4 rounded-xl shadow-2xl border flex items-start gap-3 text-xs backdrop-blur-md ${
                toast.type === "error"
                  ? "bg-rose-950/95 text-rose-100 border-rose-700"
                  : toast.type === "success"
                  ? "bg-[#11161C]/95 text-[#86EFAC] border-[#4ADE80]/40"
                  : "bg-[#11161C]/95 text-slate-200 border-white/15"
              }`}
            >
              {toast.type === "error" ? (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              ) : toast.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
              ) : (
                <Mail className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
              )}
              <div className="flex-1 font-semibold leading-relaxed">
                {toast.message}
              </div>
              <button
                type="button"
                onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                className="text-white/60 hover:text-white p-0.5 cursor-pointer shrink-0"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
