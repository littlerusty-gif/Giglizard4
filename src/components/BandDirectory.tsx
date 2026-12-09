import React, { useState, useEffect } from "react";
import { AvailableBand, UserAccount } from "../types";
import { INITIAL_AVAILABLE_BANDS, sanitizeBandPhoneNumber } from "../data/availableBands";
import { 
  Search, MapPin, Mail, Globe, Shield, Users, PlusCircle, 
  Check, HelpCircle, BadgeCheck, Star, Lock, ChevronLeft, 
  ChevronRight, ShieldCheck, Sparkles, AlertCircle, CheckCircle2, Clock, Zap,
  MessageSquare, Headphones, FileText, ExternalLink, Music, LogIn, UserCheck, Video,
  Building, Phone
} from "lucide-react";
import ProtectedContact from "./ProtectedContact";
import PayPalAccessModal from "./PayPalAccessModal";
import UserLoginModal from "./UserLoginModal";
import RatingStars from "./RatingStars";
import ReviewsModal from "./ReviewsModal";
import { getRatingStats } from "../utils/reviewsManager";
import { sanitizeInputText } from "../utils/antiScrape";
import { resolveMostRelevantBandLink, categorizeUserMusicLink } from "../utils/musicLinks";
import { resolveBandAgency } from "../utils/bookingAgencies";
import { 
  isAccessActive, 
  isUserLoggedIn,
  canViewBandContacts,
  getAccessStatusDetails, 
  maskContactEmail,
  maskListenLink,
  isBandBanned,
  isPerpetualPassEmail,
  getUserFreeUnlocks,
  getUserUnlockedBandIds,
  saveStoredUserUnlocks,
  normalizeUserUnlockFields
} from "../utils/accessControl";
import { getOwnerBandEdits, getOwnerDeletedBandIds, isEmailAlreadyRegistered, normalizeEmail } from "../utils/directoryStore";
import { fetchProfiles, profileToAvailableBand, insertProfile, fetchBandsFromDatabase, saveBandToDatabase, persistUserUnlocksToSupabase } from "../lib/supabase";
import { updateAndAlphabetizeGenreDropdown, MASTER_GENRES, matchesMasterGenre } from "../utils/genreDropdown";
import { CONTINENTAL_US_STATES, parseFreeformCityState, POPULAR_NATIONWIDE_HUBS } from "../constants/states";
import { isTestOrFakeBand } from "../utils/directoryVerification";

interface BandDirectoryProps {
  onUpdateAvailableBands?: (bands: AvailableBand[]) => void;
  currentAccount?: UserAccount | null;
  currentUser?: any | null;
  isAuthLoading?: boolean;
  initialFilter?: string | null;
  onTriggerUpgrade?: () => void;
  onTriggerLogin?: () => void;
  onUpdateAccount?: (account: UserAccount) => void;
  onTriggerEditAccount?: () => void;
}

export default function BandDirectory({ 
  onUpdateAvailableBands,
  currentAccount,
  currentUser,
  isAuthLoading,
  initialFilter,
  onTriggerUpgrade,
  onTriggerLogin,
  onUpdateAccount,
  onTriggerEditAccount
}: BandDirectoryProps) {
  const [bands, setBands] = useState<AvailableBand[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [selectedState, setSelectedState] = useState("All");
  const [selectedLevel, setSelectedLevel] = useState("All");
  const [selectedRatingFilter, setSelectedRatingFilter] = useState("All");
  const [selectedAgencyFilter, setSelectedAgencyFilter] = useState<"All" | "Agency" | "Direct">("All");

  // Apply URL filter slug when navigating to /bands/:filter
  useEffect(() => {
    if (!initialFilter) return;
    const clean = initialFilter.trim().toLowerCase();
    const matchedGenre = MASTER_GENRES.find(
      (g) =>
        g.value.toLowerCase().replace(/[^a-z0-9]+/g, "-") === clean ||
        g.value.toLowerCase() === clean ||
        g.keywords.some((kw) => kw.toLowerCase().replace(/[^a-z0-9]+/g, "-") === clean || kw.toLowerCase() === clean)
    );
    if (matchedGenre) {
      setSelectedGenre(matchedGenre.value);
      setSelectedState("All");
      setSearchTerm("");
      return;
    }
    const matchedState = CONTINENTAL_US_STATES.find(
      (s) => s.code.toLowerCase() === clean || s.name.toLowerCase().replace(/\s+/g, "-") === clean
    );
    if (matchedState) {
      setSelectedState(matchedState.code);
      setSelectedGenre("All");
      setSearchTerm("");
      return;
    }
    setSearchTerm(initialFilter.replace(/-/g, " "));
  }, [initialFilter]);

  const [showAddForm, setShowAddForm] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [honeypotValue, setHoneypotValue] = useState("");
  const [showPayPalModal, setShowPayPalModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginModalMode, setLoginModalMode] = useState<"login" | "signup">("login");
  const [unlockingBandId, setUnlockingBandId] = useState<string | null>(null);
  const [localUnlocksOverride, setLocalUnlocksOverride] = useState<{
    email: string;
    free_unlocks: number;
    unlocked_band_ids: string[];
  } | null>(null);
  const [reviewModalBand, setReviewModalBand] = useState<AvailableBand | null>(null);
  const [reviewsVersion, setReviewsVersion] = useState(0);

  // Android back-swipe / back button listener: close active reviews or modals
  useEffect(() => {
    const handleBackButton = (e: Event) => {
      if (reviewModalBand) {
        setReviewModalBand(null);
        e.preventDefault();
        return;
      }
      if (showPayPalModal) {
        setShowPayPalModal(false);
        e.preventDefault();
        return;
      }
      if (showLoginModal) {
        setShowLoginModal(false);
        e.preventDefault();
        return;
      }
      if (showAddForm) {
        setShowAddForm(false);
        e.preventDefault();
      }
    };
    window.addEventListener("giglizard_back_press", handleBackButton);
    return () => {
      window.removeEventListener("giglizard_back_press", handleBackButton);
    };
  }, [reviewModalBand, showPayPalModal, showLoginModal, showAddForm]);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Access-check helper: Only logged-in paid subscribers with unexpired access can see contacts
  const isLoggedIn = isUserLoggedIn(currentAccount) || Boolean(currentUser?.email);
  const isPerpetualUser = Boolean(
    (currentAccount?.contactEmail && isPerpetualPassEmail(currentAccount.contactEmail)) ||
    (currentUser?.email && isPerpetualPassEmail(currentUser.email)) ||
    currentUser?.isVip
  );
  const accessDetails = getAccessStatusDetails(
    currentAccount || (currentUser ? {
      contactEmail: currentUser.email,
      isPremium: isPerpetualUser || currentUser.is_premium,
      hasPaidAccess: isPerpetualUser || currentUser.is_paid,
      accessExpiresAt: isPerpetualUser ? new Date(Date.now() + 36500 * 24 * 60 * 60 * 1000).toISOString() : currentUser.access_expires_at
    } : null)
  );
  const isSubscriptionActive = Boolean(accessDetails.isActive || isPerpetualUser);
  const activeAccess = isLoggedIn && isSubscriptionActive;

  const isLifetimeOwner = Boolean(accessDetails.isPerpetual || isPerpetualUser);
  const hasActivePass = activeAccess || (isLoggedIn && isLifetimeOwner);

  const effectiveAccount: Partial<UserAccount> | null = currentAccount
    ? currentAccount
    : currentUser?.email
    ? {
        id: currentUser.id,
        contactEmail: currentUser.email,
        email: currentUser.email,
        name: currentUser.name,
        role: currentUser.role,
        type: currentUser.role,
        isPremium: Boolean(isPerpetualUser || currentUser.is_premium),
        hasPaidAccess: Boolean(isPerpetualUser || currentUser.is_paid),
        accessExpiresAt: isPerpetualUser
          ? new Date(Date.now() + 36500 * 24 * 60 * 60 * 1000).toISOString()
          : currentUser.access_expires_at,
        free_unlocks: currentUser.free_unlocks,
        unlocked_band_ids: currentUser.unlocked_band_ids
      }
    : null;

  const userEmailForUnlocks = (effectiveAccount?.contactEmail || effectiveAccount?.email || "").trim().toLowerCase();
  const mergedAccountForUnlocks =
    effectiveAccount && localUnlocksOverride && localUnlocksOverride.email === userEmailForUnlocks
      ? {
          ...effectiveAccount,
          free_unlocks: localUnlocksOverride.free_unlocks,
          freeUnlocks: localUnlocksOverride.free_unlocks,
          unlocked_band_ids: localUnlocksOverride.unlocked_band_ids,
          unlockedBandIds: localUnlocksOverride.unlocked_band_ids
        }
      : effectiveAccount;

  const freeUnlocks = !isLoggedIn || hasActivePass ? 0 : getUserFreeUnlocks(mergedAccountForUnlocks);
  const unlockedBandIds = isLoggedIn ? getUserUnlockedBandIds(mergedAccountForUnlocks) : [];
  const unlockedBandIdsKey = unlockedBandIds.join(",");

  // Check if currently logged-in user already has a band profile registered
  const userContactEmail = (currentAccount?.contactEmail || currentUser?.email || currentUser?.contact_email)?.trim().toLowerCase();
  const userAccountName = (currentAccount?.name || currentUser?.name)?.trim().toLowerCase();
  const userAccountRole = currentAccount?.type || currentUser?.role || currentUser?.type;
  const hasRegisteredBandProfile = Boolean(
    isLoggedIn && (
      (userAccountRole === "Band" && Boolean(userAccountName)) ||
      (userContactEmail && bands.some(b => b.contactEmail && b.contactEmail.trim().toLowerCase() === userContactEmail)) ||
      (userAccountName && userAccountRole === "Band" && bands.some(b => b.name && b.name.trim().toLowerCase() === userAccountName))
    )
  );

  const [drmWarning, setDrmWarning] = useState("");

  // Keyboard shortcut listener to prevent scraping, printing, source inspection, and copying
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent Ctrl+C / Cmd+C on directory
      if ((e.ctrlKey || e.metaKey) && (e.key === "c" || e.key === "C")) {
        if (!activeAccess) {
          e.preventDefault();
          setDrmWarning("Content Protected: Copying is restricted. Direct online view is enabled with an active $9.99/mo subscription.");
          setTimeout(() => setDrmWarning(""), 4000);
        }
      }
      // Prevent Ctrl+S / Cmd+S (saving web page), Ctrl+P / Cmd+P (printing to scrape), Ctrl+U / Cmd+U (view source)
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S" || e.key === "p" || e.key === "P" || e.key === "u" || e.key === "U")) {
        e.preventDefault();
        setDrmWarning("🔒 Content Protection Active: Downloading, saving, and printing the directory are disabled to prevent unauthorized data harvesting.");
        setTimeout(() => setDrmWarning(""), 4000);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeAccess]);

  // Listen to reviews updates
  useEffect(() => {
    const onReviewsUpdated = () => {
      setReviewsVersion(v => v + 1);
    };
    window.addEventListener("giglizard_reviews_updated", onReviewsUpdated);
    return () => window.removeEventListener("giglizard_reviews_updated", onReviewsUpdated);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedGenre, selectedState, selectedLevel, selectedRatingFilter, selectedAgencyFilter]);


  // New band form fields state
  const [formData, setFormData] = useState({
    name: "",
    genres: "",
    city: "",
    bio: "",
    contactEmail: "",
    contactPhone: "",
    website: "",
    epkOrMusicUrl: "",
    experienceLevel: "Local" as "Local" | "Regional Tour" | "National Act"
  });

  // Fetch bands securely from backend /api/bands endpoint (with server-side redaction fallback)
  useEffect(() => {
    let isMounted = true;
    const fetchBands = async () => {
      let rawApiBands: AvailableBand[] = [];
      let serverUnlockedIds: string[] = [];
      try {
        const expiresHeader = currentAccount?.accessExpiresAt || currentUser?.access_expires_at || "";
        const emailHeader = currentAccount?.contactEmail || currentUser?.email || "";
        const response = await fetch("/api/bands", {
          headers: {
            "x-access-expires-at": expiresHeader,
            "x-user-email": emailHeader,
            "x-unlocked-band-ids": unlockedBandIdsKey
          }
        });
        if (response.ok) {
          const data = await response.json();
          if (data.bands && Array.isArray(data.bands)) {
            rawApiBands = data.bands;
          }
          if (Array.isArray(data.unlocked_band_ids)) {
            serverUnlockedIds = data.unlocked_band_ids.map((id: any) => String(id).trim()).filter(Boolean);
          }
        }
      } catch (err) {
        console.warn("API bands fetch fallback to static dataset:", err);
      }

      if (!rawApiBands.length) {
        rawApiBands = INITIAL_AVAILABLE_BANDS;
      }

      if (isMounted) {
        const saved = localStorage.getItem("custom_available_bands_v1");
        let customList: AvailableBand[] = [];
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) {
              // Filter out banned and test/fake bands
              customList = parsed.filter(b => !isBandBanned(b?.contactEmail, b?.name) && !isTestOrFakeBand(b));
              localStorage.setItem("custom_available_bands_v1", JSON.stringify(customList));
            }
          } catch (e) {
            console.error(e);
          }
        }

        // Include current logged-in Band account if not already in directory and not banned/test
        let userBandList: AvailableBand[] = [];
        if (currentAccount && currentAccount.type === "Band" && currentAccount.name && !isBandBanned(currentAccount.contactEmail, currentAccount.name)) {
          const userBandObj: AvailableBand = {
            id: `band-user-${currentAccount.name.toLowerCase().replace(/\s+/g, "-")}`,
            name: currentAccount.name,
            genres: currentAccount.genre 
              ? currentAccount.genre.split(",").map(g => g.trim()).filter(Boolean) 
              : ["Alternative Rock"],
            city: currentAccount.city || "Seattle, WA",
            bio: currentAccount.bio || "Live music artist registered on BandGig.",
            contactEmail: currentAccount.contactEmail || "",
            website: currentAccount.website,
            experienceLevel: currentAccount.experienceLevel || "Local",
            epkUrl: currentAccount.epkUrl,
            musicUrl: currentAccount.musicUrl
          };
          if (!isTestOrFakeBand(userBandObj)) {
            userBandList = [userBandObj];
          }
        }

        // Query live registered bands directly from public.bands table
        let dbBands: AvailableBand[] = [];
        try {
          const directBands = await fetchBandsFromDatabase();
          dbBands = directBands.filter(b => !isBandBanned(b.contactEmail, b.name) && !isTestOrFakeBand(b));
        } catch (err) {
          console.warn("Could not load direct public.bands:", err);
        }

        // Query live registered profiles from Supabase profiles table
        let supabaseBands: AvailableBand[] = [];
        try {
          const profiles = await fetchProfiles();
          supabaseBands = profiles
            .filter(p => (p.type || p.role) === "Band" && !isBandBanned(p.contact_email || p.email, p.name))
            .map(profileToAvailableBand)
            .filter(b => !isTestOrFakeBand(b));
        } catch (err) {
          console.warn("Could not load Supabase band profiles:", err);
        }

        // Deduplicate prioritizing newly registered/user bands, public.bands, and Supabase records at the top and filtering out banned/test bands
        const rawMerged = [...userBandList, ...dbBands, ...supabaseBands, ...customList, ...rawApiBands].filter(
          b => !isBandBanned(b?.contactEmail, b?.name) && !isTestOrFakeBand(b)
        );
        const deletedIds = new Set(getOwnerDeletedBandIds());
        const ownerEdits = getOwnerBandEdits();

        const seenNames = new Set<string>();
        const seenEmails = new Set<string>();
        const deduplicatedBands: AvailableBand[] = [];
        for (let b of rawMerged) {
          const key = b.name?.trim().toLowerCase();
          const emailKey = b.contactEmail?.trim().toLowerCase();
          if (deletedIds.has(b.id) || (key && deletedIds.has(key))) {
            continue;
          }
          if (ownerEdits[b.id]) {
            b = { ...b, ...ownerEdits[b.id] };
          } else if (key && ownerEdits[key]) {
            b = { ...b, ...ownerEdits[key] };
          }
          if ((key && seenNames.has(key)) || (emailKey && emailKey.includes("@") && seenEmails.has(emailKey))) {
            continue;
          }
          if (key) seenNames.add(key);
          if (emailKey && emailKey.includes("@")) seenEmails.add(emailKey);
          deduplicatedBands.push(b);
        }

        const isUserAuthorized = canViewBandContacts(currentAccount) || Boolean(isLoggedIn && accessDetails.isActive);
        const mergedUnlockedSet = new Set<string>([
          ...unlockedBandIds,
          ...serverUnlockedIds
        ]);

        const maskOrEnrichBand = (b: AvailableBand, authorized: boolean, freeUnlocked: boolean): AvailableBand => {
          const sanitizedPhone = sanitizeBandPhoneNumber(b.contactPhone);
          const agency = resolveBandAgency(b);
          const effectiveEmail = agency ? agency.email : b.contactEmail;
          const effectivePhone = agency?.phone || sanitizedPhone;

          if (!authorized) {
            const {
              audioPreviewUrl: _a,
              spotifyUrl: _s,
              bandcampUrl: _bc,
              listenUrl: _lu,
              primaryLink: _pl,
              ...safeBand
            } = b as any;
            return {
              ...safeBand,
              isFreeUnlocked: false,
              hasBookingAgency: Boolean(agency),
              bookingAgency: agency?.agencyName || b.bookingAgency,
              bookingAgentName: agency?.agentName || b.bookingAgentName,
              bookingAgencyEmail: agency ? maskContactEmail() : undefined,
              bookingAgencyPhone: undefined,
              bookingAgencyWebsite: undefined,
              contactPhone: "",
              contactEmail: maskContactEmail(),
              website: undefined,
              epkUrl: undefined,
              musicUrl: undefined
            } as AvailableBand;
          }

          return {
            ...b,
            isFreeUnlocked: freeUnlocked,
            hasBookingAgency: Boolean(agency),
            bookingAgency: agency?.agencyName || b.bookingAgency,
            bookingAgentName: agency?.agentName || b.bookingAgentName,
            bookingAgencyEmail: agency?.email || b.bookingAgencyEmail,
            bookingAgencyPhone: agency?.phone || b.bookingAgencyPhone,
            bookingAgencyWebsite: agency?.website || b.bookingAgencyWebsite,
            contactEmail: effectiveEmail,
            contactPhone: effectivePhone
          } as AvailableBand;
        };

        const processedBands = deduplicatedBands.map((b) => {
          const isSingleBandUnlocked = isLoggedIn && mergedUnlockedSet.has(String(b.id));
          return maskOrEnrichBand(
            b,
            isUserAuthorized || isSingleBandUnlocked,
            !isUserAuthorized && isSingleBandUnlocked
          );
        });

        setBands(processedBands);
        if (onUpdateAvailableBands) {
          onUpdateAvailableBands(processedBands);
        }
      }
    };

    fetchBands();

    const onBandsUpdated = (e?: any) => {
      if (e?.detail) {
        const rawEntry = e.detail as AvailableBand;
        const isSingleBandUnlocked = isLoggedIn && unlockedBandIds.includes(String(rawEntry.id));
        const authorizedNow = canViewBandContacts(currentAccount) || Boolean(isLoggedIn && accessDetails.isActive) || isSingleBandUnlocked;
        const agency = resolveBandAgency(rawEntry);
        const updatedEntry: AvailableBand = authorizedNow
          ? {
              ...rawEntry,
              isFreeUnlocked: !(canViewBandContacts(currentAccount) || Boolean(isLoggedIn && accessDetails.isActive)) && isSingleBandUnlocked
            }
          : {
              ...(rawEntry as any),
              isFreeUnlocked: false,
              hasBookingAgency: Boolean(agency),
              bookingAgency: agency?.agencyName || rawEntry.bookingAgency,
              bookingAgentName: agency?.agentName || rawEntry.bookingAgentName,
              bookingAgencyEmail: agency ? maskContactEmail() : undefined,
              bookingAgencyPhone: undefined,
              bookingAgencyWebsite: undefined,
              contactPhone: "",
              contactEmail: maskContactEmail(),
              website: undefined,
              epkUrl: undefined,
              musicUrl: undefined,
              audioPreviewUrl: undefined,
              spotifyUrl: undefined,
              bandcampUrl: undefined
            };
        setBands((prev) => {
          const key = updatedEntry.name?.trim().toLowerCase();
          const emailKey = updatedEntry.contactEmail?.trim().toLowerCase();
          const filtered = prev.filter((b) => 
            b.name?.trim().toLowerCase() !== key && 
            (!emailKey || emailKey === "--****" || !b.contactEmail || b.contactEmail.trim().toLowerCase() !== emailKey) &&
            b.id !== updatedEntry.id
          );
          return [updatedEntry, ...filtered];
        });
      }
      fetchBands();
    };
    window.addEventListener("giglizard_bands_updated", onBandsUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener("giglizard_bands_updated", onBandsUpdated);
    };
  }, [
    currentAccount?.accessExpiresAt, 
    currentAccount?.contactEmail, 
    currentAccount?.name, 
    currentAccount?.type, 
    currentAccount?.hasPaidAccess, 
    currentAccount?.isPremium,
    currentAccount?.epkUrl,
    currentAccount?.musicUrl,
    currentAccount?.bio,
    currentAccount?.genre,
    currentAccount?.city,
    currentUser?.email,
    currentUser?.access_expires_at,
    currentUser?.isVip,
    unlockedBandIdsKey,
    freeUnlocks
  ]);

  const handleOpenPayment = () => {
    if (onTriggerUpgrade) {
      onTriggerUpgrade();
    } else {
      setShowPayPalModal(true);
    }
  };

  const handleUnlockBandWithFreeCredit = async (band: AvailableBand) => {
    if (!isLoggedIn) {
      setLoginModalMode("signup");
      setShowLoginModal(true);
      return;
    }

    if (hasActivePass || unlockedBandIds.includes(String(band.id))) {
      return;
    }

    if (freeUnlocks <= 0) {
      handleOpenPayment();
      return;
    }

    if (unlockingBandId === band.id) return;
    setUnlockingBandId(band.id);

    const cleanEmail = (effectiveAccount?.contactEmail || effectiveAccount?.email || "").trim().toLowerCase();
    let nextFree = Math.max(0, freeUnlocks - 1);
    let nextUnlockedIds = Array.from(new Set([...unlockedBandIds, String(band.id)]));
    let serverBand: AvailableBand | null = null;

    try {
      const response = await fetch("/api/user/unlock-band", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          userId: effectiveAccount?.id || currentUser?.id,
          bandId: band.id,
          unlockedBandIds
        })
      });

      if (response.status === 402) {
        const errPayload = await response.json().catch(() => ({}));
        const syncedIds = Array.isArray(errPayload.unlocked_band_ids)
          ? errPayload.unlocked_band_ids.map((id: any) => String(id).trim()).filter(Boolean)
          : unlockedBandIds;
        saveStoredUserUnlocks(cleanEmail, 0, syncedIds);
        setLocalUnlocksOverride({
          email: cleanEmail,
          free_unlocks: 0,
          unlocked_band_ids: syncedIds
        });
        if (currentAccount && onUpdateAccount) {
          onUpdateAccount({
            ...currentAccount,
            free_unlocks: 0,
            freeUnlocks: 0,
            unlocked_band_ids: syncedIds,
            unlockedBandIds: syncedIds
          });
        }
        setUnlockingBandId(null);
        handleOpenPayment();
        return;
      }

      if (response.ok) {
        const data = await response.json();
        if (typeof data.free_unlocks === "number") {
          nextFree = Math.max(0, Math.floor(data.free_unlocks));
        }
        if (Array.isArray(data.unlocked_band_ids)) {
          nextUnlockedIds = Array.from(
            new Set(data.unlocked_band_ids.map((id: any) => String(id).trim()).filter(Boolean))
          );
        }
        if (data.band) {
          serverBand = data.band;
        }
      }
    } catch (err) {
      console.warn("[BandDirectory] /api/user/unlock-band fallback:", err);
    }

    try {
      saveStoredUserUnlocks(cleanEmail, nextFree, nextUnlockedIds);
      setLocalUnlocksOverride({
        email: cleanEmail,
        free_unlocks: nextFree,
        unlocked_band_ids: nextUnlockedIds
      });

      persistUserUnlocksToSupabase({
        email: cleanEmail,
        freeUnlocks: nextFree,
        unlockedBandIds: nextUnlockedIds,
        userId: effectiveAccount?.id || currentUser?.id
      }).catch(() => {});

      if (onUpdateAccount) {
        const baseAcc: UserAccount = currentAccount || {
          id: effectiveAccount?.id,
          type: (effectiveAccount?.type as any) || "Band",
          role: effectiveAccount?.role,
          name: effectiveAccount?.name || "Musician",
          city: effectiveAccount?.city || "Touring USA",
          contactEmail: cleanEmail,
          email: cleanEmail,
          isPremium: false,
          hasPaidAccess: false
        };
        onUpdateAccount({
          ...baseAcc,
          free_unlocks: nextFree,
          freeUnlocks: nextFree,
          unlocked_band_ids: nextUnlockedIds,
          unlockedBandIds: nextUnlockedIds
        });
      }

      const fallbackStatic = INITIAL_AVAILABLE_BANDS.find((item) => String(item.id) === String(band.id));
      const resolvedSource = serverBand || fallbackStatic || band;
      const agency = resolveBandAgency(resolvedSource);
      const unmaskedBand: AvailableBand = {
        ...resolvedSource,
        isFreeUnlocked: true,
        hasBookingAgency: Boolean(agency),
        bookingAgency: agency?.agencyName || resolvedSource.bookingAgency,
        bookingAgentName: agency?.agentName || resolvedSource.bookingAgentName,
        bookingAgencyEmail: agency?.email || resolvedSource.bookingAgencyEmail,
        bookingAgencyPhone: agency?.phone || resolvedSource.bookingAgencyPhone,
        bookingAgencyWebsite: agency?.website || resolvedSource.bookingAgencyWebsite,
        contactEmail: agency ? agency.email : resolvedSource.contactEmail,
        contactPhone: agency?.phone || sanitizeBandPhoneNumber(resolvedSource.contactPhone)
      };

      setBands((prev) => prev.map((item) => (String(item.id) === String(band.id) ? unmaskedBand : item)));
      setSuccessMsg(
        `🔓 Unlocked "${band.name}"! Booking Email and Listen / EPK Link are now unmasked (${nextFree} Free ${
          nextFree === 1 ? "Unlock" : "Unlocks"
        } Left).`
      );
      setTimeout(() => setSuccessMsg(""), 5000);
    } finally {
      setUnlockingBandId(null);
    }
  };

  const handleRegisterBandSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Bot trap check
    if (honeypotValue.trim().length > 0) {
      console.warn("Bot submission deflected by honeypot.");
      return;
    }

    const cleanName = sanitizeInputText(formData.name, 100);
    const cleanCity = sanitizeInputText(formData.city, 100);
    const cleanEmail = normalizeEmail(sanitizeInputText(formData.contactEmail, 100));
    const cleanPhone = sanitizeInputText(formData.contactPhone, 50);
    const cleanBio = sanitizeInputText(formData.bio, 500);
    const cleanWeb = sanitizeInputText(formData.website, 100);

    if (!cleanName || !cleanCity || !cleanEmail) {
      alert("Please fill in the required fields: Band Name, Hometown, and Booking Email.");
      return;
    }

    if (!cleanEmail.includes("@")) {
      alert("Please enter a valid email address.");
      return;
    }

    if (isEmailAlreadyRegistered(cleanEmail)) {
      alert(`An account with the email "${cleanEmail}" already exists. Please log in or use a different email.`);
      return;
    }

    if (isBandBanned(cleanEmail, cleanName)) {
      alert("Registration for this band account is not permitted.");
      return;
    }

    const processedGenres = formData.genres
      ? formData.genres.split(",").map((g) => sanitizeInputText(g.trim(), 30)).filter((g) => g.length > 0)
      : ["Rock"];

    const { epkUrl, musicUrl } = categorizeUserMusicLink(formData.epkOrMusicUrl);

    const newBand: AvailableBand = {
      id: `band-${Date.now()}`,
      name: cleanName,
      genres: processedGenres,
      city: cleanCity,
      bio: cleanBio || "No description provided yet.",
      contactEmail: cleanEmail,
      contactPhone: cleanPhone || "Inquire",
      website: cleanWeb || undefined,
      epkUrl: epkUrl || undefined,
      musicUrl: musicUrl || undefined,
      experienceLevel: formData.experienceLevel
    };

    // Register on backend server endpoint as well
    try {
      fetch("/api/bands/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ band: newBand })
      }).catch(err => console.warn("Backend band registration notice:", err));
    } catch (_) {}

    // Persist directly into Supabase profiles table
    insertProfile({
      id: newBand.id,
      name: cleanName,
      email: cleanEmail,
      contact_email: cleanEmail,
      type: "Band",
      role: "Band",
      city: cleanCity,
      genres: processedGenres,
      bio: cleanBio,
      website: cleanWeb || undefined,
      primary_link: epkUrl || musicUrl || cleanWeb || undefined,
      phone: cleanPhone || undefined,
      experience_level: formData.experienceLevel
    }).catch(err => console.warn("Supabase profile insert error:", err));

    // Also persist directly into public.bands table
    saveBandToDatabase({
      name: cleanName,
      city_state: cleanCity,
      official_email: cleanEmail,
      website: cleanWeb || null,
      music_url: musicUrl || null,
      epk_url: epkUrl || null,
      genres: processedGenres,
      touring_tier: formData.experienceLevel || "Local Support (Opening & Regional support)",
      bio: cleanBio,
      user_id: currentAccount?.id && !currentAccount.id.startsWith("band-") ? currentAccount.id : null
    }).catch(err => console.warn("Supabase bands table save error:", err));

    const saved = localStorage.getItem("custom_available_bands_v1");
    let customList: AvailableBand[] = [];
    if (saved) {
      try {
        customList = JSON.parse(saved);
      } catch (err) {
        console.error(err);
      }
    }
    // Remove if already exists with same name/email
    const updatedCustom = [newBand, ...customList.filter(b => b.name.toLowerCase() !== cleanName.toLowerCase() && b.contactEmail.toLowerCase() !== cleanEmail.toLowerCase())];
    localStorage.setItem("custom_available_bands_v1", JSON.stringify(updatedCustom));

    const combined = [newBand, ...bands.filter(b => b.name.toLowerCase() !== cleanName.toLowerCase())];
    setBands(combined);
    if (onUpdateAvailableBands) {
      onUpdateAvailableBands(combined);
    }

    setFormData({
      name: "",
      genres: "",
      city: "",
      bio: "",
      contactEmail: "",
      contactPhone: "",
      website: "",
      epkOrMusicUrl: "",
      experienceLevel: "Local"
    });
    setSuccessMsg(`Successfully registered "${cleanName}" to Available Bands Directory!`);
    setShowAddForm(false);
    setTimeout(() => {
      setSuccessMsg("");
    }, 4000);
  };

  // Standard Master Genres list
  const genreOptions = React.useMemo(() => {
    return MASTER_GENRES;
  }, []);

  const filteredBands = bands.filter((band) => {
    const matchesGenre = matchesMasterGenre(selectedGenre, band);
    const matchesLevel = selectedLevel === "All" || band.experienceLevel === selectedLevel;
    
    // State filter (All 48 continental states + DC)
    let matchesState = true;
    if (selectedState !== "All") {
      const st = selectedState.toUpperCase();
      matchesState = 
        band.city.toUpperCase().includes(`, ${st}`) ||
        band.city.toUpperCase().endsWith(` ${st}`) ||
        band.id.toLowerCase().startsWith(`${st.toLowerCase()}-`);
    }

    const text = `${band.name} ${band.city} ${band.genres.join(" ")} ${band.bio}`.toLowerCase();
    const matchesSearch = text.includes(searchTerm.toLowerCase());
    
    if (!matchesGenre || !matchesLevel || !matchesState || !matchesSearch) return false;

    if (selectedRatingFilter !== "All") {
      const stats = getRatingStats(band.id, band.name, "band");
      const minRating = parseFloat(selectedRatingFilter);
      if (stats.average < minRating) return false;
    }

    if (selectedAgencyFilter === "Agency") {
      const isAgency = Boolean(resolveBandAgency(band));
      if (!isAgency) return false;
    } else if (selectedAgencyFilter === "Direct") {
      const isAgency = Boolean(resolveBandAgency(band));
      if (isAgency) return false;
    }

    return true;
  });


  const totalPages = Math.ceil(filteredBands.length / itemsPerPage);
  const paginatedBands = filteredBands.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Dynamic regional counts based on authentic + live registered bands
  const orCount = bands.filter(b => b.city.includes(", OR") || b.id.startsWith("or-")).length;
  const waCount = bands.filter(b => b.city.includes(", WA") || b.id.startsWith("wa-")).length;
  const coCount = bands.filter(b => b.city.includes(", CO") || b.id.startsWith("co-")).length;
  const azCount = bands.filter(b => b.city.includes(", AZ") || b.id.startsWith("az-")).length;
  const caCount = bands.filter(b => b.city.includes(", CA") || b.id.startsWith("ca-")).length;
  const otherCount = Math.max(0, bands.length - (orCount + waCount + coCount + azCount + caCount));

  return (
    <div className="space-y-8 select-none" id="bands-directory-viewport">
      {/* Anti-Scraping / DRM Security Notification */}
      {drmWarning && (
        <div
          className="fixed bottom-6 right-6 z-50 bg-[#11161C] text-slate-100 border border-[#4ADE80]/60 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-fade-in text-xs font-semibold max-w-md"
          id="drm-protection-alert"
        >
          <Shield className="w-5 h-5 text-[#4ADE80] flex-shrink-0" />
          <span>{drmWarning}</span>
        </div>
      )}

      {/* Hero Welcome Banner */}
      <div className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] text-white rounded-2xl p-6 sm:p-8 md:p-10 flex flex-col lg:flex-row items-start lg:items-center gap-6 justify-between animate-fade-in" id="bands-welcome-card">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Live Artist Co-Bill Exchange · Lower 48</span>
          </div>
          <h1 className="font-display uppercase text-3xl sm:text-4xl md:text-5xl font-bold text-white tracking-tight leading-[1.05]">
            4,800+ Active Touring Bands
          </h1>
          <p className="text-base text-slate-300 max-w-[650px] leading-[1.6]">
            Connect directly with verified touring acts across the Lower 48 to build co-bills, fill middle dates, share backline gear, and split guarantees.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!hasActivePass && (
            <button
              type="button"
              onClick={handleOpenPayment}
              className="bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm py-3 px-6 rounded-full transition-colors cursor-pointer flex items-center gap-2"
              id="btn-all-access-contacts"
              title="Unlock full unmasked booking emails, press kits, and music links ($9.99/mo)"
            >
              <Lock className="w-4 h-4" />
              <span>Unlock Contacts ($9.99/mo)</span>
            </button>
          )}

          {hasRegisteredBandProfile ? (
            <button
              type="button"
              onClick={() => {
                if (onTriggerEditAccount) {
                  onTriggerEditAccount();
                } else {
                  window.dispatchEvent(new CustomEvent("giglizard_open_edit_account"));
                }
              }}
              className="bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-semibold text-xs py-2.5 px-4 rounded-full transition-colors cursor-pointer"
              id="btn-trigger-edit-my-page"
            >
              <span>Edit My Account / Page</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowAddForm(!showAddForm)}
              className="bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-semibold text-sm py-3 px-5 rounded-full transition-colors cursor-pointer flex items-center gap-2"
              id="btn-trigger-add-band"
            >
              <PlusCircle className="w-4 h-4 text-[#4ADE80]" />
              <span>{showAddForm ? "Cancel Registration" : "List Your Band Free"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact Access Status Strip */}
      {!isLoggedIn ? (
        <div
          className="bg-[#11161C] border border-white/10 text-white rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          id="login-required-top-banner"
        >
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-white">
              Sign up free for 2 band unlocks — booking emails &amp; listen links
            </h2>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Booking emails and listen/EPK links stay masked until unlocked. Sign up free to unlock any 2 bands immediately, or unlock all {bands.length.toLocaleString()} bands for $9.99/mo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setLoginModalMode("signup");
                setShowLoginModal(true);
              }}
              className="bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] text-xs font-bold py-2.5 px-4 rounded-full cursor-pointer transition-colors"
              id="btn-banner-signup-free"
            >
              Sign Up (2 Free Unlocks)
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginModalMode("login");
                setShowLoginModal(true);
              }}
              className="bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white text-xs font-semibold py-2.5 px-4 rounded-full cursor-pointer transition-colors"
              id="btn-banner-login"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={handleOpenPayment}
              className="bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#4ADE80] text-xs font-semibold py-2.5 px-4 rounded-full cursor-pointer transition-colors"
              id="btn-banner-get-pass"
            >
              Get Pass ($9.99/mo)
            </button>
          </div>
        </div>
      ) : activeAccess ? (
        <div
          className="bg-[#11161C] border border-[#4ADE80]/40 text-white rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          id="active-pass-top-banner"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#4ADE80] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-[#4ADE80]">
                {accessDetails.isPerpetual
                  ? "Lifetime VIP Owner Pass Active — Full Unmasked Access"
                  : `Monthly Pass Active (${currentAccount?.autoRenew ? "Renews" : "Expires"} in ${accessDetails.remainingDays} ${accessDetails.remainingDays === 1 ? "day" : "days"})`}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Signed in as <span className="font-mono text-white">{currentAccount?.contactEmail}</span>. Full unmasked booking emails, EPKs, and listen links are unlocked across all {bands.length.toLocaleString()} acts.
                {currentAccount?.autoRenew && " Automatic monthly renewal is enabled."}
              </p>
            </div>
          </div>

          {onTriggerEditAccount && (
            <button
              type="button"
              onClick={onTriggerEditAccount}
              className="bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/15 text-xs font-semibold py-2.5 px-4 rounded-full cursor-pointer transition-colors shrink-0"
              id="btn-banner-edit-account"
            >
              Edit Account
            </button>
          )}
        </div>
      ) : (
        <div
          className="bg-[#11161C] border border-white/10 text-white rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          id="expired-pass-top-banner"
        >
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-white">
              {freeUnlocks > 0
                ? `${freeUnlocks} of 2 Free Band Unlocks Remaining · ${unlockedBandIds.length} Unlocked`
                : accessDetails.isExpired
                ? "Monthly Pass Expired — Renew for $9.99/mo"
                : "0 Free Unlocks Remaining — Unlock All Access ($9.99/mo)"}
            </h2>
            <p className="text-xs text-slate-400">
              Signed in as <span className="font-mono text-slate-200">{effectiveAccount?.contactEmail}</span>.{" "}
              {unlockedBandIds.length > 0
                ? `${unlockedBandIds.length} unlocked ${unlockedBandIds.length === 1 ? "band stays" : "bands stay"} visible on your account even without a $9.99/mo pass.`
                : "Use your 2 Free Unlocks to immediately unmask booking email and listen links on any 2 bands."}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onTriggerEditAccount && (
              <button
                type="button"
                onClick={onTriggerEditAccount}
                className="bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/15 text-xs font-semibold py-2.5 px-4 rounded-full cursor-pointer transition-colors"
                id="btn-banner-edit-account-expired"
              >
                Edit Account
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenPayment}
              className="bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] text-xs font-bold py-2.5 px-5 rounded-full cursor-pointer transition-colors inline-flex items-center gap-1.5"
              id="btn-renew-30-day-pass"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Unlock All ($9.99/mo)</span>
            </button>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="bg-[#4ADE80]/10 border border-[#4ADE80]/40 rounded-xl p-4 text-[#4ADE80] text-xs font-semibold flex items-center gap-2" id="success-banner-band">
          <Check className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Slide down form for registration */}
      {showAddForm && !hasRegisteredBandProfile && (
        <div className="bg-[#11161C] border border-white/15 rounded-2xl p-6 space-y-5 animate-slide-down" id="add-band-form-block">
          <div className="border-b border-white/[0.08] pb-3">
            <h2 className="font-display uppercase text-xl font-bold text-white tracking-tight">
              Register Your Band Profile
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              List your band free so stages, promoters, and touring acts can reach out for co-bills.
            </p>
          </div>

          <form onSubmit={handleRegisterBandSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Band Name <span className="text-[#4ADE80]">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="E.g., Lunar Reverberator"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Hometown City &amp; State <span className="text-[#4ADE80]">*</span></label>
                <input
                  type="text"
                  required
                  list="band-hubs-list"
                  placeholder="E.g., Seattle, WA or Austin, TX"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
                <datalist id="band-hubs-list">
                  {POPULAR_NATIONWIDE_HUBS.map(h => (
                    <option key={h} value={h} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Genres <span className="text-slate-400 font-normal">(Comma separated)</span></label>
                <input
                  type="text"
                  placeholder="E.g., Grunge, Punk, Alternative Rock"
                  value={formData.genres}
                  onChange={(e) => setFormData({ ...formData, genres: e.target.value })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Touring Status / Experience Level</label>
                <select
                  value={formData.experienceLevel}
                  onChange={(e) => setFormData({ ...formData, experienceLevel: e.target.value as any })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white focus:outline-hidden focus:border-[#4ADE80]"
                >
                  <option value="Local">Local (Mainly home city stages)</option>
                  <option value="Regional Tour">Regional Tour (Active regional tours / co-bills)</option>
                  <option value="National Act">National Act (Fully established national tour circuit)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Band Bio <span className="text-slate-400 font-normal">(Vibe, instrumentation, and draw)</span></label>
              <textarea
                placeholder="Describe your instrumentation, general crowd vibe, and performance specifications..."
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80] min-h-[80px]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Booking Email <span className="text-[#4ADE80]">*</span></label>
                <input
                  type="email"
                  required
                  placeholder="E.g., contact@lunarband.com"
                  value={formData.contactEmail}
                  onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Official Website</label>
                <input
                  type="text"
                  placeholder="E.g., www.lunarband.com"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">EPK or Music Link</label>
                <input
                  type="url"
                  placeholder="E.g., Bandcamp, Spotify, or EPK link"
                  value={formData.epkOrMusicUrl}
                  onChange={(e) => setFormData({ ...formData, epkOrMusicUrl: e.target.value })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="py-2.5 px-4 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-200 font-semibold cursor-pointer"
              >
                Close Form
              </button>
              <button
                type="submit"
                className="py-2.5 px-6 rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold cursor-pointer"
              >
                Register My Band
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Directory Searching and Filters Bar */}
      <div className="bg-[#11161C] rounded-2xl border border-white/10 p-5 space-y-4" id="bands-filter-box">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="font-display uppercase text-lg font-bold text-white tracking-tight">Filter Available Bands</h2>
            <span className="text-xs font-mono text-[#4ADE80] font-semibold" id="total-bands-dynamic-counter">
              4,800+ Verified Touring Bands
            </span>
          </div>
          <span className="text-xs text-slate-400">
            Showing <strong className="text-white">{filteredBands.length.toLocaleString()}</strong> of <strong className="text-white">{bands.length.toLocaleString()}</strong> acts
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search band name, genre, bio..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-sm pl-9 pr-3 py-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
            />
          </div>

          <div>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="w-full text-sm p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white focus:outline-hidden focus:border-[#4ADE80]"
            >
              <option value="All">All 48 States (+ DC) - {bands.length}</option>
              {CONTINENTAL_US_STATES.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.code} - {st.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              id="genre-filter-select"
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="w-full text-sm p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white focus:outline-hidden focus:border-[#4ADE80]"
            >
              <option value="All">All Genres</option>
              {genreOptions.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.text}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="w-full text-sm p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white focus:outline-hidden focus:border-[#4ADE80]"
            >
              <option value="All">All Experience Levels</option>
              <option value="Local">Local Acts</option>
              <option value="Regional Tour">Regional Touring</option>
              <option value="National Act">National Touring Acts</option>
            </select>
          </div>

          <div>
            <select
              value={selectedRatingFilter}
              onChange={(e) => setSelectedRatingFilter(e.target.value)}
              className="w-full text-sm p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white focus:outline-hidden focus:border-[#4ADE80]"
            >
              <option value="All">All Ratings</option>
              <option value="4.8">4.8+ Stars</option>
              <option value="4.5">4.5+ Stars</option>
              <option value="4.0">4.0+ Stars</option>
            </select>
          </div>
        </div>

        {/* Quick Filter: Booking Representation */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/[0.08]">
          <span className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider">Representation:</span>
          <button
            type="button"
            onClick={() => setSelectedAgencyFilter("All")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              selectedAgencyFilter === "All"
                ? "bg-[#4ADE80] text-[#0B0E11] font-bold"
                : "bg-[#0B0E11] text-slate-300 border border-white/15 hover:text-white"
            }`}
          >
            All Acts ({bands.length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedAgencyFilter("Agency")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              selectedAgencyFilter === "Agency"
                ? "bg-[#4ADE80] text-[#0B0E11] font-bold"
                : "bg-[#0B0E11] text-slate-300 border border-white/15 hover:text-white"
            }`}
          >
            <Building className="w-3.5 h-3.5" />
            <span>Agency Managed</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedAgencyFilter("Direct")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              selectedAgencyFilter === "Direct"
                ? "bg-[#4ADE80] text-[#0B0E11] font-bold"
                : "bg-[#0B0E11] text-slate-300 border border-white/15 hover:text-white"
            }`}
          >
            Direct DIY / Self-Represented
          </button>
        </div>
      </div>

      {/* Core Band grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5" id="bands-listing-grid">
        {paginatedBands.map((band) => {
          const stats = getRatingStats(band.id, band.name, "band");
          const agencyInfo = resolveBandAgency(band);
          const isBandFreeUnlocked = isLoggedIn && (unlockedBandIds.includes(String(band.id)) || Boolean(band.isFreeUnlocked));
          const isBandUnlocked = hasActivePass || isBandFreeUnlocked;

          return (
          <div
            key={band.id}
            id={`band-card-${band.id}`}
            className="bg-[#11161C] rounded-2xl border border-white/10 hover:border-white/20 p-5 sm:p-6 flex flex-col justify-between transition-all"
          >
            <div className="space-y-4">
              <div className="flex justify-between items-start gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {band.imageUrl && (
                    <img
                      src={band.imageUrl}
                      alt={band.name}
                      width={48}
                      height={48}
                      className="w-12 h-12 rounded-xl object-cover border border-white/10 shrink-0"
                      loading="lazy"
                    />
                  )}
                  <div className="min-w-0">
                    <h4 className="font-display text-lg font-bold uppercase tracking-tight text-white flex items-center gap-1.5">
                      <span className="truncate">{band.name}</span>
                      {band.experienceLevel === "National Act" && (
                        <span className="text-[#4ADE80] shrink-0" title="National Act">
                          <Star className="w-3.5 h-3.5 fill-[#4ADE80]" />
                        </span>
                      )}
                    </h4>
                    <p className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                      <span className="truncate">{band.city}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-300 font-semibold">{band.experienceLevel}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Agency Representation Banner */}
              {agencyInfo && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/25 text-amber-200 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Building className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="text-amber-300/80 font-semibold shrink-0">Agency:</span>
                    <span className="font-bold text-white truncate">{agencyInfo.agencyName}</span>
                  </div>
                  <span className="text-[10px] uppercase font-mono font-bold text-amber-300 shrink-0">
                    Agency Routed
                  </span>
                </div>
              )}

              {/* Genres & Rating Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
                <p className="text-xs text-slate-400 font-medium">
                  {band.genres.join(" · ")}
                </p>
                <div className="flex items-center gap-2">
                  <RatingStars
                    rating={stats.average}
                    size="sm"
                    showNumber={true}
                    reviewCount={stats.count}
                    onClickReviewBadge={() => setReviewModalBand(band)}
                  />
                  <button
                    type="button"
                    onClick={() => setReviewModalBand(band)}
                    className="text-xs font-semibold text-slate-400 hover:text-[#4ADE80] transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>({stats.count})</span>
                  </button>
                </div>
              </div>

              {/* Bio/description */}
              <p className="text-sm text-slate-300 leading-relaxed border-l-2 border-white/15 pl-3.5">
                "{band.bio}"
              </p>

              {/* Band Contact, Listen Links & Booking Agency Paywall Gating */}
              {isBandUnlocked ? (
                /* Active Access or Free-Unlocked State: Clear unmasked listen links & contact details */
                <div
                  className="space-y-3 pt-1 select-none"
                  onCopy={(e) => {
                    e.preventDefault();
                    setDrmWarning("Content Protected: Copying is restricted. Direct online view is enabled with your account.");
                    setTimeout(() => setDrmWarning(""), 4000);
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  {!hasActivePass && isBandFreeUnlocked && (
                    <div
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#4ADE80]/10 border border-[#4ADE80]/25 text-[#4ADE80] text-xs font-semibold"
                      id={`badge-free-unlocked-${band.id}`}
                    >
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Unlocked with Free Credit</span>
                      </span>
                      <span className="text-[10px] font-mono uppercase">Active</span>
                    </div>
                  )}

                  {/* Unlocked Primary Band Listen / EPK / Website Link */}
                  {(() => {
                    const primaryLink = resolveMostRelevantBandLink(band, { isUnlocked: true });
                    return (
                      <div className="p-3 bg-[#0B0E11] rounded-xl border border-white/10">
                        {agencyInfo ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <a
                              href={agencyInfo.website || "https://intrepidartists.com"}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-bold bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] transition-colors cursor-pointer"
                              title={`Visit official agency booking desk at ${agencyInfo.agencyName}`}
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                <Building className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">Agency Booking Desk</span>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            </a>
                            <a
                              href={primaryLink.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/15 transition-colors cursor-pointer"
                              title={`Listen to ${band.name} on ${primaryLink.badge}`}
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                <Headphones className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                                <span className="truncate">{primaryLink.actionText}</span>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                            </a>
                          </div>
                        ) : (
                          <a
                            href={primaryLink.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold text-white bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 transition-colors cursor-pointer"
                            title={`Open ${band.name}'s verified ${primaryLink.badge}`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {primaryLink.type === "epk" && <FileText className="w-4 h-4 text-[#4ADE80] shrink-0" />}
                              {primaryLink.type === "website" && <Globe className="w-4 h-4 text-[#4ADE80] shrink-0" />}
                              {primaryLink.type === "bandcamp" && <Headphones className="w-4 h-4 text-[#4ADE80] shrink-0" />}
                              {primaryLink.type === "youtube" && <Video className="w-4 h-4 text-[#4ADE80] shrink-0" />}
                              {primaryLink.type === "spotify" && <Music className="w-4 h-4 text-[#4ADE80] shrink-0" />}
                              {primaryLink.type === "facebook" && <Users className="w-4 h-4 text-[#4ADE80] shrink-0" />}
                              {primaryLink.type === "other" && <ExternalLink className="w-4 h-4 text-[#4ADE80] shrink-0" />}
                              <span className="truncate">{primaryLink.actionText}</span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 text-[#4ADE80]">
                              <span className="text-[11px] font-semibold">{primaryLink.badge}</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </div>
                          </a>
                        )}
                      </div>
                    );
                  })()}

                  {agencyInfo ? (
                    /* CASE A: Band is represented by a Booking Agency */
                    <div className="bg-[#0B0E11] p-4 rounded-xl text-xs space-y-3 border border-amber-400/25">
                      <div className="flex items-center justify-between pb-2 border-b border-white/[0.08] text-[11px] uppercase tracking-wider font-semibold text-amber-300">
                        <span className="flex items-center gap-1.5">
                          <Building className="w-3.5 h-3.5 text-amber-400" />
                          Official Booking Agency Contact
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">
                        <strong className="text-white">{band.name}</strong> is managed exclusively through <strong className="text-white">{agencyInfo.agencyName}</strong>. Direct all live offers and co-bill inquiries to the agent below.
                      </p>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">Booking Agency</span>
                          <span className="font-semibold text-white">{agencyInfo.agencyName}</span>
                        </div>

                        {agencyInfo.agentName && (
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400">Assigned Agent</span>
                            <span className="font-semibold text-white">{agencyInfo.agentName}</span>
                          </div>
                        )}

                        <div className="flex flex-col gap-1 pt-1">
                          <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">Agency Booking Email</span>
                          <ProtectedContact
                            type="email"
                            value={agencyInfo.email}
                            isUnlocked={true}
                          />
                        </div>

                        {agencyInfo.phone && (
                          <div className="flex items-center justify-between text-xs pt-1">
                            <span className="text-slate-400">Agency Phone</span>
                            <a href={`tel:${agencyInfo.phone.replace(/[^0-9]/g, "")}`} className="font-mono text-[#4ADE80] hover:underline font-semibold flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {agencyInfo.phone}
                            </a>
                          </div>
                        )}

                        {agencyInfo.website && (
                          <div className="flex items-center justify-between text-xs pt-1">
                            <span className="text-slate-400">Agency Web</span>
                            <a href={agencyInfo.website} target="_blank" rel="noopener noreferrer" className="text-[#4ADE80] hover:underline flex items-center gap-1 font-semibold">
                              <span>{agencyInfo.website.replace(/^https?:\/\/(www\.)?/, "")}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-white/[0.08]">
                        <a
                          href={`mailto:${agencyInfo.email}?subject=${encodeURIComponent(`[GigLizard Booking Inquiry] - ${band.name}`)}&body=${encodeURIComponent(`Hello ${agencyInfo.agentName || agencyInfo.agencyName},\n\nWe are submitting a show booking inquiry for ${band.name}.\n\nDate Requested:\nVenue / Event:\nCity, State:\nVenue Capacity:\nProposed Deal / Budget:\n\nContact Name:\nPhone / Email:\n\nSent via GigLizard Touring Directory`)}`}
                          className="w-full py-2.5 px-4 rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Email {agencyInfo.agencyName} to Book {band.name}</span>
                        </a>
                      </div>
                    </div>
                  ) : (
                    /* CASE B: Self-Represented / DIY Artist */
                    <div className="bg-[#0B0E11] p-3.5 rounded-xl text-xs space-y-1.5 border border-white/10">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 block">Direct Artist Booking Email</span>
                      <ProtectedContact
                        type="email"
                        value={band.contactEmail}
                        isUnlocked={true}
                      />
                    </div>
                  )}

                  <div className="pt-2 border-t border-white/[0.07]">
                    <button
                      type="button"
                      onClick={() => setReviewModalBand(band)}
                      className="text-xs font-semibold text-slate-400 hover:text-[#4ADE80] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5 text-[#4ADE80]" />
                      Rate &amp; View Reviews ({stats.count})
                    </button>
                  </div>
                </div>
              ) : (
                /* Locked/Masked Contact & Listen Link State */
                <div
                  className="space-y-3 pt-1 select-none"
                  onCopy={(e) => {
                    e.preventDefault();
                    setDrmWarning("Content Protected: Contact info and listen links are masked until an active $9.99/mo subscription.");
                    setTimeout(() => setDrmWarning(""), 4000);
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  <div className="bg-[#0B0E11] p-4 rounded-xl text-xs space-y-3 border border-white/10">
                    <div className="flex items-center justify-between pb-2 border-b border-white/[0.08] text-[11px] uppercase tracking-wider font-semibold text-[#4ADE80]">
                      <span className="flex items-center gap-1.5">
                        <Lock className="w-3 h-3" />
                        {agencyInfo
                          ? `Agency: ${agencyInfo.agencyName}`
                          : (!isLoggedIn ? "Sign In or Subscribe to Unlock" : "Active $9.99/mo Membership Required")}
                      </span>
                      <span className="text-slate-400 font-mono text-[10px]">
                        {!isLoggedIn ? "Locked" : (accessDetails.isExpired ? "Expired" : "Free Tier")}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-400 flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {agencyInfo ? "Agency Email" : "Booking Email"}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isLoggedIn) {
                              setLoginModalMode("signup");
                              setShowLoginModal(true);
                            } else if (freeUnlocks > 0) {
                              handleUnlockBandWithFreeCredit(band);
                            } else {
                              setDrmWarning(
                                "0 Free Unlocks Remaining: Unlock all 4,800+ band emails & listen links for $9.99/mo."
                              );
                              handleOpenPayment();
                            }
                          }}
                          className="font-mono text-slate-300 font-semibold bg-[#11161C] hover:border-[#4ADE80]/60 px-2.5 py-1 rounded-lg border border-white/10 text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                          title={
                            !isLoggedIn
                              ? "Sign up free to get 2 Free Unlocks"
                              : freeUnlocks > 0
                              ? `Use 1 Free Unlock (${freeUnlocks} left)`
                              : "Unlock all access ($9.99/mo)"
                          }
                        >
                          <Lock className="w-2.5 h-2.5 text-[#4ADE80]" />
                          <span>{maskContactEmail()}</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-400 flex items-center gap-1.5">
                          <Headphones className="w-3.5 h-3.5 text-slate-400" />
                          Listen / EPK
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isLoggedIn) {
                              setLoginModalMode("signup");
                              setShowLoginModal(true);
                            } else if (freeUnlocks > 0) {
                              handleUnlockBandWithFreeCredit(band);
                            } else {
                              setDrmWarning(
                                "0 Free Unlocks Remaining: Unlock all 4,800+ band listen links & EPKs for $9.99/mo."
                              );
                              handleOpenPayment();
                            }
                          }}
                          className="font-mono text-slate-300 font-semibold bg-[#11161C] hover:border-[#4ADE80]/60 px-2.5 py-1 rounded-lg border border-white/10 text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                          title={
                            !isLoggedIn
                              ? "Sign up free to get 2 Free Unlocks"
                              : freeUnlocks > 0
                              ? `Use 1 Free Unlock (${freeUnlocks} left)`
                              : "Unlock all access ($9.99/mo)"
                          }
                        >
                          <Lock className="w-2.5 h-2.5 text-[#4ADE80]" />
                          <span>{maskListenLink()}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Single dominant CTA + quiet review link */}
                  <div className="flex flex-col gap-2.5">
                    {!isLoggedIn ? (
                      <button
                        type="button"
                        onClick={() => {
                          setLoginModalMode("signup");
                          setShowLoginModal(true);
                        }}
                        className="w-full py-2.5 px-4 text-xs font-bold rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                        id={`btn-unlock-band-${band.id}`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Unlock Contacts &amp; Links (2 Free on Signup)</span>
                      </button>
                    ) : freeUnlocks > 0 ? (
                      <button
                        type="button"
                        disabled={unlockingBandId === band.id}
                        onClick={() => handleUnlockBandWithFreeCredit(band)}
                        className="w-full py-2.5 px-4 text-xs font-bold rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] disabled:opacity-60 text-[#0B0E11] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                        id={`btn-unlock-band-${band.id}`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>
                          {unlockingBandId === band.id
                            ? "Unlocking..."
                            : `Unlock Contacts & Links (${freeUnlocks} Free Left)`}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleOpenPayment}
                        className="w-full py-2.5 px-4 text-xs font-bold rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                        id={`btn-unlock-band-${band.id}`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Unlock All Access ($9.99/mo)</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setReviewModalBand(band)}
                      className="text-xs font-semibold text-slate-400 hover:text-white transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer py-1"
                    >
                      <Star className="w-3.5 h-3.5 text-[#4ADE80]" />
                      <span>Rate &amp; Review This Band</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
        })}

        {filteredBands.length === 0 && (
          <div className="col-span-full bg-[#11161C] border border-white/10 rounded-2xl p-10 text-center text-slate-400 text-sm">
            No live bands match your current search and filters. (Showing 0 of {bands.length} total bands)
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-white/[0.08]" id="directory-pagination">
          <p className="text-xs text-slate-400">
            Showing <span className="font-bold text-white">{(currentPage - 1) * itemsPerPage + 1}</span> to{" "}
            <span className="font-bold text-white">
              {Math.min(currentPage * itemsPerPage, filteredBands.length)}
            </span>{" "}
            of <span className="font-bold text-white">{filteredBands.length}</span> bands{" "}
            <span className="text-slate-400">({bands.length} total registered)</span>
          </p>

          <div className="flex items-center gap-1.5" id="pagination-buttons">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => {
                setCurrentPage((p) => Math.max(p - 1, 1));
                const gridEl = document.getElementById("bands-listing-grid");
                if (gridEl) gridEl.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="p-2 border border-white/15 rounded-lg hover:bg-white/[0.06] transition-colors text-slate-300 disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: Math.min(5, totalPages) }, (_, idx) => {
              let pageNum = idx + 1;
              if (totalPages > 5) {
                if (currentPage > 3) {
                  pageNum = currentPage - 2 + idx;
                  if (pageNum + (4 - idx) > totalPages) {
                    pageNum = totalPages - 4 + idx;
                  }
                }
              }

              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => {
                    setCurrentPage(pageNum);
                    const gridEl = document.getElementById("bands-listing-grid");
                    if (gridEl) gridEl.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className={`w-8 h-8 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    currentPage === pageNum
                      ? "bg-[#4ADE80] text-[#0B0E11]"
                      : "border border-white/15 hover:bg-white/[0.06] text-slate-300"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => {
                setCurrentPage((p) => Math.min(p + 1, totalPages));
                const gridEl = document.getElementById("bands-listing-grid");
                if (gridEl) gridEl.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="p-2 border border-white/15 rounded-lg hover:bg-white/[0.06] transition-colors text-slate-300 disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* User Login Modal */}
      <UserLoginModal
        isOpen={showLoginModal}
        initialMode={loginModalMode}
        onClose={() => setShowLoginModal(false)}
        onLoginSuccess={(loggedAccount) => {
          const normalizedAccount = normalizeUserUnlockFields(loggedAccount);
          if (onUpdateAccount) {
            onUpdateAccount(normalizedAccount);
          }
          setSuccessMsg(`Welcome back, ${normalizedAccount.name}! Account connected.`);
          setTimeout(() => setSuccessMsg(""), 4000);
        }}
        onOpenCheckout={handleOpenPayment}
      />

      {/* Integrated PayPal Access Modal */}
      <PayPalAccessModal
        isOpen={showPayPalModal}
        onClose={() => setShowPayPalModal(false)}
        currentAccount={currentAccount || null}
        onPaymentSuccess={(updatedAccount) => {
          if (onUpdateAccount) {
            onUpdateAccount(updatedAccount);
          }
          setShowPayPalModal(false);
          setSuccessMsg("Payment Successful! Your $9.99/mo membership is now active.");
          setTimeout(() => setSuccessMsg(""), 5000);
        }}
      />

      {/* 5-Star Ratings & Reviews Modal */}
      {reviewModalBand && (
        <ReviewsModal
          isOpen={Boolean(reviewModalBand)}
          onClose={() => setReviewModalBand(null)}
          targetId={reviewModalBand.id}
          targetName={reviewModalBand.name}
          targetType="band"
          currentAccount={currentAccount || null}
        />
      )}
    </div>
  );
}

