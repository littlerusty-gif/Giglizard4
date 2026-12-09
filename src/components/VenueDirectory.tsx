import React, { useState, useEffect } from "react";
import { Venue, UserAccount } from "../types";
import { MUSIC_VENUES } from "../data/venues";
import { Search, MapPin, Mail, Phone, Globe, Volume2, Lightbulb, Ticket, Users, AlertTriangle, PlusCircle, Check, Lock, Sparkles, ShieldCheck, ShieldAlert, KeyRound, RefreshCw, Star, MessageSquare, Compass, ArrowRight, X, Navigation } from "lucide-react";
import ProtectedContact from "./ProtectedContact";
import SecurityShieldModal from "./SecurityShieldModal";
import CaptchaChallenge from "./CaptchaChallenge";
import RatingStars from "./RatingStars";
import ReviewsModal from "./ReviewsModal";
import { getRatingStats } from "../utils/reviewsManager";
import { sanitizeInputText, escapeRegexSpecial, detectAutomatedBot, checkRapidHarvestingAttempt } from "../utils/antiScrape";
import { getOwnerVenueEdits, getOwnerDeletedVenueIds, isEmailAlreadyRegistered, normalizeEmail } from "../utils/directoryStore";
import { 
  insertProfile, 
  fetchAllVenuesFromDatabase, 
  getCachedDatabaseVenues,
  saveVenueToDatabase,
  buildVenueCompositeKey,
  mergeVenuesWithBundled,
  supabase
} from "../lib/supabase";
import { CONTINENTAL_US_STATES } from "../constants/states";
import { isVerifiedVenue, normalizeVerifiedVenue } from "../utils/directoryVerification";
import {
  VENUE_SEARCH_RADIUS_MILES,
  GeoLocationMatch,
  calculateDistanceMiles,
  getVenueCoordinates,
  resolveLocalLocationCoordinates,
  resolveLocationCoordinates,
  getVerifiedCitySuggestions
} from "../utils/geoRadius";
import {
  ProgrammaticVenueRoute,
  POPULAR_TOURING_CITIES,
  POPULAR_GENRE_CITY_ROUTES,
  parseProgrammaticVenuePath,
  buildCanonicalVenuePath,
  buildVenueProfileSeoRoute,
  getVenueStateHubs
} from "../utils/venueSeoRoutes";
import { useDirectoryCounts } from "../utils/directoryCounts";
import CityVenueDirectory from "./CityVenueDirectory";

interface VenueDirectoryProps {
  onSelectVenueForPoster: (venue: Venue) => void;
  selectedVenueId?: string;
  currentAccount?: UserAccount | null;
  onTriggerUpgrade?: () => void;
  programmaticRoute?: ProgrammaticVenueRoute | null;
  onNavigateProgrammaticRoute?: (route: ProgrammaticVenueRoute | null, url: string) => void;
}

export default function VenueDirectory({ 
  onSelectVenueForPoster, 
  selectedVenueId, 
  currentAccount, 
  onTriggerUpgrade,
  programmaticRoute,
  onNavigateProgrammaticRoute
}: VenueDirectoryProps) {
  const { venueCountStr, bandCountStr } = useDirectoryCounts();
  const [venues, setVenues] = useState<Venue[]>([]);
  // Draft filter inputs (controlled by the filter bar before clicking "Search Venues")
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [selectedState, setSelectedState] = useState("All");
  const [selectedCapacity, setSelectedCapacity] = useState("All");
  const [selectedRatingFilter, setSelectedRatingFilter] = useState("All");

  // Applied search criteria (committed when clicking "Search Venues" or navigating to a city/genre route)
  const [appliedSearchTerm, setAppliedSearchTerm] = useState("");
  const [appliedGenre, setAppliedGenre] = useState("All");
  const [appliedState, setAppliedState] = useState("All");
  const [appliedCapacity, setAppliedCapacity] = useState("All");
  const [appliedRatingFilter, setAppliedRatingFilter] = useState("All");
  const [appliedLocationCenter, setAppliedLocationCenter] = useState<GeoLocationMatch | null>(null);
  const [hasExecutedSearch, setHasExecutedSearch] = useState(false);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [showAllVenuesExplicitly, setShowAllVenuesExplicitly] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [formErrorMsg, setFormErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [honeypotBot, setHoneypotBot] = useState("");
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [reviewModalVenue, setReviewModalVenue] = useState<Venue | null>(null);
  const [reviewsVersion, setReviewsVersion] = useState(0);
  const [isBotSuspicious, setIsBotSuspicious] = useState(false);
  const [botFlags, setBotFlags] = useState<string[]>([]);
  const [captchaPassed, setCaptchaPassed] = useState(true);


  const [form, setForm] = useState({
    name: "",
    capacity: 150,
    address: "",
    city: "",
    genres: "",
    contactEmail: "",
    contactPhone: "",
    description: "",
    website: "",
    hasPA: true,
    hasLighting: true
  });

  // Android back-swipe / back button listener: close active reviews or modals
  useEffect(() => {
    const handleBackButton = (e: Event) => {
      if (reviewModalVenue) {
        setReviewModalVenue(null);
        e.preventDefault();
        return;
      }
      if (showSecurityModal) {
        setShowSecurityModal(false);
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
  }, [reviewModalVenue, showSecurityModal, showAddForm]);

  useEffect(() => {
    // 1. Check for automated headless scrapers (Puppeteer, Selenium, headless Chrome)
    const botCheck = detectAutomatedBot();
    if (botCheck.isBot) {
      console.warn("[Anti-Scraping Defense] Automated crawler signature identified:", botCheck.flags);
      setIsBotSuspicious(true);
      setBotFlags(botCheck.flags);
      setCaptchaPassed(false);
    }

    const onReviewsUpdated = () => {
      setReviewsVersion(v => v + 1);
    };
    window.addEventListener("giglizard_reviews_updated", onReviewsUpdated);
    return () => window.removeEventListener("giglizard_reviews_updated", onReviewsUpdated);
  }, []);

  // Synchronize filters when programmatic route changes (e.g. /venues/austin-tx, /venues/rock/chicago)
  useEffect(() => {
    if (programmaticRoute) {
      const nextCity = programmaticRoute.city || "";
      const nextState = programmaticRoute.stateCode || "All";
      const nextGenre = programmaticRoute.genre || "All";

      setSearchTerm(nextCity);
      setSelectedState(nextState);
      setSelectedGenre(nextGenre);
      setSelectedCapacity("All");
      setSelectedRatingFilter("All");

      setAppliedSearchTerm(nextCity);
      setAppliedState(nextState);
      setAppliedGenre(nextGenre);
      setAppliedCapacity("All");
      setAppliedRatingFilter("All");
      setAppliedLocationCenter(
        nextCity ? resolveLocalLocationCoordinates(nextCity, nextState) : null
      );
      setHasExecutedSearch(Boolean(nextCity || nextState !== "All" || nextGenre !== "All"));
    }
  }, [programmaticRoute]);

  useEffect(() => {
    let isMounted = true;

    const loadVenues = async () => {
      // Purge any legacy unverified/test entries from localStorage caches
      try {
        const saved = localStorage.getItem("custom_venues_v1");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            const verifiedCustom = parsed
              .map(normalizeVerifiedVenue)
              .filter((v) => isVerifiedVenue(v));
            if (verifiedCustom.length !== parsed.length) {
              localStorage.setItem("custom_venues_v1", JSON.stringify(verifiedCustom));
            }
          }
        }
      } catch (_) {}

      // Query ONLY verified live venues from Supabase `venues` table on mount (never unverified user profiles)
      let databaseVenues: Venue[] = getCachedDatabaseVenues();
      try {
        const { data: dbVenues, error: dbError } = await supabase
          .from("venues")
          .select("*")
          .order("created_at", { ascending: false });

        if (!dbError && dbVenues && Array.isArray(dbVenues) && dbVenues.length > 0) {
          databaseVenues = dbVenues
            .map((v: any) =>
              normalizeVerifiedVenue({
                id: String(v.id || `v-${Date.now()}`),
                name: v.name || "Music Venue",
                city: v.city || "",
                state: v.state || "",
                address: v.address || `${v.city || ""}, ${v.state || ""}`.trim(),
                genres: Array.isArray(v.genres_accepted)
                  ? v.genres_accepted
                  : typeof v.genres_accepted === "string"
                  ? v.genres_accepted.split(",").map((g: string) => g.trim()).filter(Boolean)
                  : ["Live Music"],
                capacity: Number(v.capacity) || 150,
                contactEmail: v.booking_email || v.email || "",
                contactPhone: v.phone && !String(v.phone).includes("555") ? v.phone : undefined,
                description: v.description || `[Capacity: ${v.capacity || 150} guests] Verified live music stage.`,
                website: v.website || undefined,
                hasPA: v.hasPA !== false,
                hasLighting: v.hasLighting !== false
              })
            )
            .filter((venue) => isVerifiedVenue(venue));
        } else if (databaseVenues.length === 0) {
          databaseVenues = await fetchAllVenuesFromDatabase();
        }
      } catch (err) {
        console.warn("Notice querying Supabase venues on mount:", err);
      }

      // Merge verified Supabase venues with curated verified MUSIC_VENUES only
      const initialMerged = mergeVenuesWithBundled(databaseVenues, MUSIC_VENUES, []);

      const deletedIds = new Set(getOwnerDeletedVenueIds());
      const ownerEdits = getOwnerVenueEdits();

      const seenVenueKeys = new Set<string>();
      const deduplicatedVenues: Venue[] = [];
      for (let v of initialMerged) {
        if (!v || !v.name) continue;
        v = normalizeVerifiedVenue(v);
        if (!isVerifiedVenue(v)) continue;

        const compositeKey = buildVenueCompositeKey(v.name, v.city, v.state);
        const nameLower = (v.name || "").trim().toLowerCase();

        if (deletedIds.has(v.id) || (nameLower && deletedIds.has(nameLower))) {
          continue;
        }
        if (ownerEdits[v.id]) {
          v = { ...v, ...ownerEdits[v.id] };
        } else if (nameLower && ownerEdits[nameLower]) {
          v = { ...v, ...ownerEdits[nameLower] };
        }
        if (!isVerifiedVenue(v)) continue;

        if (compositeKey && !seenVenueKeys.has(compositeKey)) {
          seenVenueKeys.add(compositeKey);
          deduplicatedVenues.push(v);
        }
      }

      if (isMounted) {
        setVenues(deduplicatedVenues);
      }
    };

    loadVenues();

    const onVenuesUpdated = () => {
      loadVenues();
    };

    window.addEventListener("giglizard_venues_updated", onVenuesUpdated);
    return () => {
      isMounted = false;
      window.removeEventListener("giglizard_venues_updated", onVenuesUpdated);
    };
  }, [currentAccount?.name, currentAccount?.type, currentAccount?.contactEmail]);

  const handleAddVenueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Bot trap check
    if (honeypotBot.trim().length > 0) {
      console.warn("Bot submission deflected by honeypot.");
      try {
        fetch("/api/security-honeypot", { method: "GET" }).catch(() => {});
      } catch (_) {}
      return;
    }

    const cleanName = sanitizeInputText(form.name, 100);
    const cleanAddress = sanitizeInputText(form.address, 150);
    const cleanCity = sanitizeInputText(form.city, 100);
    const cleanEmail = normalizeEmail(sanitizeInputText(form.contactEmail, 100));
    const cleanPhone = sanitizeInputText(form.contactPhone, 50);
    const cleanDesc = sanitizeInputText(form.description, 500);
    const cleanWeb = sanitizeInputText(form.website, 100);

    if (!cleanName || !cleanAddress || !cleanCity || !cleanEmail) {
      alert("Please fill in all requested fields: Venue Name, Address, City & Email.");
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

    let parsedCity = cleanCity;
    let parsedState = "";
    if (cleanCity.includes(",")) {
      const parts = cleanCity.split(",").map(p => p.trim());
      parsedCity = parts[0] || cleanCity;
      parsedState = (parts[1] || "").toUpperCase();
    } else if (cleanAddress.includes(",")) {
      const match = cleanAddress.match(/,\s*([A-Za-z]{2})\b/);
      if (match) parsedState = match[1].toUpperCase();
    }

    const processedGenres = form.genres 
      ? form.genres.split(",").map(g => sanitizeInputText(g.trim(), 30)).filter(g => g.length > 0)
      : ["Live Music"];

    const newVenue: Venue = {
      id: `venue-${Date.now()}`,
      name: cleanName,
      capacity: Number(form.capacity) || 100,
      address: cleanAddress,
      city: parsedCity,
      state: parsedState || undefined,
      genres: processedGenres,
      contactEmail: cleanEmail,
      contactPhone: cleanPhone || "Inquire",
      description: `[Capacity: ${form.capacity} guests] ${cleanDesc || "A gorgeous live music environment ready for exciting performances."}`,
      website: cleanWeb || "www.inquire-booking.com",
      hasPA: form.hasPA,
      hasLighting: form.hasLighting
    };

    const compositeKey = buildVenueCompositeKey(newVenue.name, newVenue.city, newVenue.state);

    // 3. Instant UI Update:
    // Append the new venue to local state immediately so submitting user sees it without hard refresh
    setVenues(prev => [newVenue, ...prev.filter(v => buildVenueCompositeKey(v.name, v.city, v.state) !== compositeKey)]);
    setShowAllVenuesExplicitly(true);
    setIsSubmitting(true);
    setFormErrorMsg("");

    // Local storage fallback cache
    const saved = localStorage.getItem("custom_venues_v1");
    let customList: Venue[] = [];
    if (saved) {
      try {
        customList = JSON.parse(saved);
      } catch (err) {
        console.error(err);
      }
    }
    const updatedCustomList = [newVenue, ...customList.filter(v => buildVenueCompositeKey(v.name, v.city, v.state) !== compositeKey)];
    localStorage.setItem("custom_venues_v1", JSON.stringify(updatedCustomList));

    // 1. Form Submission (Write to Supabase `venues` table directly)
    let insertResult: { data: any; error: any; venue?: Venue } = { data: null, error: null };
    try {
      insertResult = await saveVenueToDatabase({
        id: newVenue.id,
        name: cleanName,
        city: parsedCity,
        state: parsedState || "WA",
        address: cleanAddress,
        capacity: Number(form.capacity) || 100,
        genres: processedGenres,
        contactEmail: cleanEmail,
        contactPhone: cleanPhone,
        website: cleanWeb,
        description: newVenue.description,
        hasPA: form.hasPA,
        hasLighting: form.hasLighting
      });
    } catch (saveErr: any) {
      console.error("[Venue Registration] Unexpected error writing to Supabase venues table:", saveErr);
      insertResult = { data: null, error: saveErr };
    }

    // Dual persist directly into Supabase profiles table for login compatibility
    insertProfile({
      id: newVenue.id,
      name: cleanName,
      email: cleanEmail,
      contact_email: cleanEmail,
      type: "Venue",
      role: "Venue",
      city: cleanCity,
      address: cleanAddress,
      capacity: Number(form.capacity) || 100,
      website: cleanWeb || undefined,
      phone: cleanPhone || undefined,
      genres: processedGenres,
      bio: newVenue.description,
      has_pa: form.hasPA,
      has_lighting: form.hasLighting
    }).catch(err => console.warn("Notice: profiles table insert:", err));

    setIsSubmitting(false);

    if (insertResult.error) {
      console.error("[Venue Registration] Insert to Supabase venues table failed (RLS or database error):", insertResult.error);
      setFormErrorMsg(
        `Notice: Cloud database sync encountered an issue (${insertResult.error.message || "Row Level Security or Network error"}). Your venue has been added locally for your session.`
      );
    } else {
      setSuccessMsg(`Successfully registered "${cleanName}"! Venue is now stored in Supabase and live across the platform.`);
      setTimeout(() => setSuccessMsg(""), 5000);
      setShowAddForm(false);

      // Reset form
      setForm({
        name: "",
        capacity: 150,
        address: "",
        city: "",
        genres: "",
        contactEmail: "",
        contactPhone: "",
        description: "",
        website: "",
        hasPA: true,
        hasLighting: true
      });
    }
  };

  const genres = ["All", "Grunge", "Punk", "Alternative Rock", "Indie Rock", "Synthwave", "Folk", "Acoustic", "Electronic", "Psychedelic", "Metal", "Jazz"];

  const citySuggestions = React.useMemo(() => getVerifiedCitySuggestions(venues), [venues]);

  const handleExecuteVenueSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const trimmedQuery = searchTerm.trim();
    setAppliedSearchTerm(trimmedQuery);
    setAppliedState(selectedState);
    setAppliedGenre(selectedGenre);
    setAppliedCapacity(selectedCapacity);
    setAppliedRatingFilter(selectedRatingFilter);
    setHasExecutedSearch(true);
    setShowAllVenuesExplicitly(true);

    if (trimmedQuery) {
      // Check if user typed a known city/location immediately
      const localMatch = resolveLocalLocationCoordinates(trimmedQuery, selectedState);
      if (localMatch) {
        setAppliedLocationCenter(localMatch);
        return;
      }

      // Check if user specifically typed a venue name rather than a city/ZIP
      const lowerQ = trimmedQuery.toLowerCase();
      const matchesVenueNameDirectly = venues.some((v) =>
        v.name.toLowerCase().includes(lowerQ)
      );
      if (matchesVenueNameDirectly && !/^\d{5}$/.test(trimmedQuery) && !trimmedQuery.includes(",")) {
        setAppliedLocationCenter(null);
        return;
      }

      // Fallback to server geocode for unlisted towns or ZIP codes so 50-mile radius works anywhere
      setIsSearchingLocation(true);
      try {
        const resolved = await resolveLocationCoordinates(trimmedQuery, selectedState);
        setAppliedLocationCenter(resolved);
      } finally {
        setIsSearchingLocation(false);
      }
    } else {
      setAppliedLocationCenter(null);
    }
  };

  const handleResetVenueSearch = () => {
    setSearchTerm("");
    setSelectedState("All");
    setSelectedGenre("All");
    setSelectedCapacity("All");
    setSelectedRatingFilter("All");
    setAppliedSearchTerm("");
    setAppliedState("All");
    setAppliedGenre("All");
    setAppliedCapacity("All");
    setAppliedRatingFilter("All");
    setAppliedLocationCenter(null);
    setHasExecutedSearch(false);
    setShowAllVenuesExplicitly(false);
  };

  const filteredVenueResults: Array<{ venue: Venue; distanceMiles: number | null }> = React.useMemo(() => {
    const matchesList: Array<{ venue: Venue; distanceMiles: number | null }> = [];

    for (const venue of venues) {
      // 1. Genre filter
      const matchesGenre = appliedGenre === "All" || venue.genres.includes(appliedGenre);
      if (!matchesGenre) continue;

      // 2. Capacity filter
      let matchesCapacity = true;
      if (appliedCapacity === "small") {
        matchesCapacity = venue.capacity < 150;
      } else if (appliedCapacity === "medium") {
        matchesCapacity = venue.capacity >= 150 && venue.capacity <= 300;
      } else if (appliedCapacity === "large") {
        matchesCapacity = venue.capacity > 300;
      }
      if (!matchesCapacity) continue;

      // 3. Rating filter
      if (appliedRatingFilter !== "All") {
        const stats = getRatingStats(venue.id, venue.name, "venue");
        const minRating = parseFloat(appliedRatingFilter);
        if (stats.average < minRating) continue;
      }

      // 4. Location + 50-mile radius OR State / Text filter
      let distanceMiles: number | null = null;

      if (appliedLocationCenter) {
        const coords = getVenueCoordinates(venue);
        if (coords) {
          distanceMiles = calculateDistanceMiles(
            appliedLocationCenter.lat,
            appliedLocationCenter.lng,
            coords.lat,
            coords.lng
          );
        }

        const withinRadius = distanceMiles !== null && distanceMiles <= VENUE_SEARCH_RADIUS_MILES;
        const cleanQuery = appliedSearchTerm.trim().toLowerCase();
        const directNameOrCityMatch =
          Boolean(cleanQuery) &&
          (venue.name.toLowerCase().includes(cleanQuery) ||
            (appliedLocationCenter.city &&
              venue.city.toLowerCase() === appliedLocationCenter.city.toLowerCase() &&
              (!appliedLocationCenter.state ||
                !venue.state ||
                venue.state.toUpperCase() === appliedLocationCenter.state.toUpperCase())));

        if (!withinRadius && !directNameOrCityMatch) {
          continue;
        }
      } else {
        // State filter (when not doing a 50-mile radius search across nearby cities/borders)
        if (appliedState !== "All") {
          const st = appliedState.toUpperCase();
          const matchesState =
            venue.state?.toUpperCase() === st ||
            venue.address.toUpperCase().includes(`, ${st}`) ||
            venue.city.toUpperCase().includes(`, ${st}`) ||
            venue.id.toLowerCase().startsWith(`${st.toLowerCase()}-`);
          if (!matchesState) continue;
        }

        // Keyword / venue name search match
        if (appliedSearchTerm.trim()) {
          const targetText = `${venue.name} ${venue.city} ${venue.state || ""} ${venue.address} ${venue.genres.join(" ")} ${venue.description} ${venue.contactEmail}`.toLowerCase();
          const cleanSearch = appliedSearchTerm.toLowerCase().replace(/[,]+/g, " ").trim();
          const searchTokens = cleanSearch.split(/\s+/).filter(Boolean);

          const matchesSearch = searchTokens.every((token) => {
            if (token === "ca" || token === "california") {
              return venue.state?.toLowerCase() === "ca" || targetText.includes("ca") || targetText.includes("california");
            }
            if (token === "la") {
              return venue.city?.toLowerCase() === "los angeles" || venue.state?.toLowerCase() === "la" || targetText.includes("la");
            }
            return targetText.includes(token);
          });
          if (!matchesSearch) continue;
        }
      }

      matchesList.push({ venue, distanceMiles });
    }

    // Sort closest-first when a 50-mile location radius search is active
    if (appliedLocationCenter) {
      matchesList.sort((a, b) => {
        const da = a.distanceMiles ?? 9999;
        const db = b.distanceMiles ?? 9999;
        if (da !== db) return da - db;
        return a.venue.name.localeCompare(b.venue.name);
      });
    }

    return matchesList;
  }, [
    venues,
    appliedGenre,
    appliedCapacity,
    appliedRatingFilter,
    appliedLocationCenter,
    appliedState,
    appliedSearchTerm,
    reviewsVersion
  ]);

  const filteredVenues = React.useMemo(
    () => filteredVenueResults.map((r) => r.venue),
    [filteredVenueResults]
  );

  const isSearchActive = Boolean(
    hasExecutedSearch &&
    (appliedSearchTerm.trim().length > 0 ||
      appliedState !== "All" ||
      appliedGenre !== "All" ||
      appliedCapacity !== "All" ||
      appliedRatingFilter !== "All")
  );

  const shouldShowVenues = hasExecutedSearch || showAllVenuesExplicitly;

  const renderExploreSection = () => (
    <section className="bg-[#11161C] rounded-2xl border border-white/10 p-6 md:p-8 space-y-6" id="programmatic-venue-seo-index">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div>
          <div className="text-xs font-semibold text-[#4ADE80] tracking-[0.18em] uppercase">
            Touring Market Directory · Lower 48 Stages
          </div>
          <h2 className="font-display uppercase text-2xl font-bold text-white tracking-tight mt-1">
            Explore Live Music Stages by City &amp; Genre
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Targeted booking directories with room specs, talent buyer contacts, and corridor runs.
          </p>
        </div>
        <span className="text-xs font-mono text-[#4ADE80] font-semibold">
          {venueCountStr} Stages · {bandCountStr} Bands
        </span>
      </div>

      {/* City Markets Grid */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-[0.16em] flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#4ADE80]" />
          <span>Top Touring Hubs</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
          {POPULAR_TOURING_CITIES.map((c) => {
            const url = `/venues/${c.slug}`;
            const isCurrent = programmaticRoute?.canonicalPath === url;
            return (
              <a
                key={c.slug}
                href={url}
                onClick={(e) => {
                  e.preventDefault();
                  const route = parseProgrammaticVenuePath(url);
                  if (onNavigateProgrammaticRoute) {
                    onNavigateProgrammaticRoute(route, url);
                  }
                }}
                className={`p-3 rounded-xl border transition-colors flex flex-col justify-between cursor-pointer group ${
                  isCurrent
                    ? "bg-[#4ADE80]/15 border-[#4ADE80] text-white"
                    : "bg-[#0B0E11] hover:bg-white/[0.04] border-white/10 hover:border-[#4ADE80]/50 text-slate-200"
                }`}
              >
                <div>
                  <span className="font-bold block text-white group-hover:text-[#4ADE80] transition-colors">
                    {c.city}, {c.state}
                  </span>
                  <span className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                    {c.tagline}
                  </span>
                </div>
                <span className="text-[11px] text-[#4ADE80] font-semibold mt-2 inline-flex items-center gap-0.5">
                  <span>View Stages</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </a>
            );
          })}
        </div>
      </div>

      {/* Genre + City Circuit Grid */}
      <div className="space-y-3 pt-4 border-t border-white/[0.08]">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-[0.16em] flex items-center gap-1.5">
          <Volume2 className="w-3.5 h-3.5 text-[#4ADE80]" />
          <span>Popular Genre Circuits</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 text-xs">
          {POPULAR_GENRE_CITY_ROUTES.map((g) => {
            const url = `/venues/${g.slug}`;
            const isCurrent = programmaticRoute?.canonicalPath === url;
            return (
              <a
                key={g.slug}
                href={url}
                onClick={(e) => {
                  e.preventDefault();
                  const route = parseProgrammaticVenuePath(url);
                  if (onNavigateProgrammaticRoute) {
                    onNavigateProgrammaticRoute(route, url);
                  }
                }}
                className={`p-3.5 rounded-xl border transition-colors flex flex-col justify-between cursor-pointer group ${
                  isCurrent
                    ? "bg-[#4ADE80]/15 border-[#4ADE80] text-white"
                    : "bg-[#0B0E11] hover:bg-white/[0.04] border-white/10 hover:border-[#4ADE80]/50 text-slate-200"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white group-hover:text-[#4ADE80] transition-colors">
                      {g.genre} in {g.city}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{g.state}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    Verified {g.metaSummary}
                  </p>
                </div>
                <span className="text-[11px] text-[#4ADE80] font-semibold mt-2 inline-flex items-center gap-0.5">
                  <span>Explore {g.genre} Stages</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </a>
            );
          })}
        </div>
      </div>

      {/* Browse Live Music Venues by State (All 48 State Hubs) */}
      <div className="space-y-3 pt-4 border-t border-white/[0.08]">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-[0.16em] flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-[#4ADE80]" />
          <span>Browse by State (All {getVenueStateHubs(MUSIC_VENUES).length} States)</span>
        </h3>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {getVenueStateHubs(MUSIC_VENUES).map((hub) => {
            const isCurrent = programmaticRoute?.type === "state" && programmaticRoute.stateCode === hub.stateCode;
            return (
              <a
                key={hub.stateCode}
                href={hub.path}
                onClick={(e) => {
                  e.preventDefault();
                  const route = parseProgrammaticVenuePath(hub.path);
                  if (onNavigateProgrammaticRoute) {
                    onNavigateProgrammaticRoute(route, hub.path);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  isCurrent
                    ? "bg-[#4ADE80] text-[#0B0E11] border-[#4ADE80]"
                    : "bg-[#0B0E11] hover:bg-white/[0.06] text-slate-300 hover:text-white border-white/10 hover:border-[#4ADE80]/50"
                }`}
              >
                <span>{hub.stateName}</span>
                <span className={`text-[10px] font-mono ${isCurrent ? "text-[#0B0E11]/80" : "text-[#4ADE80]"}`}>
                  {hub.venueCount}
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );

  if (
    programmaticRoute &&
    (programmaticRoute.type === "state" ||
      programmaticRoute.type === "city-state" ||
      programmaticRoute.type === "venue-profile")
  ) {
    return (
      <CityVenueDirectory
        programmaticRoute={programmaticRoute}
        currentAccount={currentAccount}
        onNavigateProgrammaticRoute={onNavigateProgrammaticRoute}
        onSelectVenueForPoster={onSelectVenueForPoster}
        onTriggerRegisterVenue={() => {
          if (onNavigateProgrammaticRoute) onNavigateProgrammaticRoute(null, "/venues");
          setShowAddForm(true);
        }}
      />
    );
  }

  return (
    <div className="space-y-8" id="venues-directory-panel">
      {/* Bot Verification Gate if Suspicious Headless Activity Detected */}
      {isBotSuspicious && !captchaPassed && (
        <div className="bg-[#11161C] border border-[#4ADE80]/50 rounded-2xl p-6 text-white space-y-4 animate-scale-up" id="bot-challenge-venue-gate">
          <div className="flex items-start gap-3">
            <div className="p-3 bg-[#4ADE80]/15 text-[#4ADE80] border border-[#4ADE80]/30 rounded-xl flex-shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display uppercase text-lg font-bold text-white">
                Automated Crawler Shield Verification
              </h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Our defensive anti-scraping system detected an automated browsing signature ({botFlags.join(", ") || "Headless runtime"}). Please solve the verification challenge below to confirm human identity and view venue data.
              </p>
            </div>
          </div>

          <div className="bg-[#0B0E11] p-4 rounded-xl border border-white/10">
            <CaptchaChallenge
              onVerified={(isValid) => {
                if (isValid) {
                  setCaptchaPassed(true);
                  setIsBotSuspicious(false);
                }
              }}
              theme="dark"
            />
          </div>
        </div>
      )}

      {/* Programmatic SEO Landing Page Hero Banner */}
      {programmaticRoute ? (
        <div className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] text-white rounded-2xl p-6 sm:p-8 md:p-10 space-y-4" id="programmatic-seo-venue-header">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-400 flex-wrap">
            {programmaticRoute.breadcrumb.map((crumb, idx) => (
              <React.Fragment key={crumb.url}>
                {idx > 0 && <span className="text-slate-600">/</span>}
                {idx === programmaticRoute.breadcrumb.length - 1 ? (
                  <span className="text-[#4ADE80] font-semibold">{crumb.name}</span>
                ) : (
                  <a
                    href={crumb.url.replace("https://www.giglizard.us", "") || "/"}
                    onClick={(e) => {
                      e.preventDefault();
                      if (onNavigateProgrammaticRoute) {
                        onNavigateProgrammaticRoute(null, crumb.url.replace("https://www.giglizard.us", "") || "/");
                      }
                    }}
                    className="hover:text-[#4ADE80] transition-colors"
                  >
                    {crumb.name}
                  </a>
                )}
              </React.Fragment>
            ))}
          </nav>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-[#4ADE80] font-semibold uppercase tracking-[0.18em]">
                <Compass className="w-3.5 h-3.5" />
                <span>Touring Market Directory · Lower 48</span>
              </div>
              <h1 className="font-display uppercase text-3xl sm:text-4xl font-bold text-white tracking-tight leading-[1.05]">
                {programmaticRoute.heading}
              </h1>
              <p className="text-base text-slate-300 max-w-[650px] leading-[1.6]">
                {programmaticRoute.subhead}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (onNavigateProgrammaticRoute) {
                  onNavigateProgrammaticRoute(null, "/venues");
                }
                setSearchTerm("");
                setSelectedState("All");
                setSelectedGenre("All");
              }}
              className="px-4 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] text-white font-semibold text-xs rounded-full border border-white/15 transition-colors flex items-center gap-1.5 self-start md:self-auto shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5 text-slate-400" />
              <span>View All {venueCountStr} Stages</span>
            </button>
          </div>

          <p className="pt-3 border-t border-white/[0.08] text-xs font-mono text-slate-400">
            <span className="text-[#4ADE80] font-semibold">{filteredVenues.length} Stages Listed</span> · Verified Direct Talent Buyer Contacts · Free Forever
            {programmaticRoute.city && (
              <> · {POPULAR_TOURING_CITIES.find(c => c.city.toLowerCase() === programmaticRoute.city?.toLowerCase())?.corridor || `Tour Stop: ${programmaticRoute.city}`}</>
            )}
          </p>
        </div>
      ) : (
        /* Main /venues Unified Hero Banner */
        <div className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] text-white rounded-2xl p-6 sm:p-8 md:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6" id="main-venues-header-banner">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-[#4ADE80] font-semibold uppercase tracking-[0.18em]">
              <Compass className="w-3.5 h-3.5" />
              <span>Nationwide Stage Directory · Lower 48 · Free Forever</span>
            </div>
            <h1 className="font-display uppercase text-3xl sm:text-4xl md:text-5xl font-bold text-white tracking-tight leading-[1.05]">
              650+ Live Music Stages &amp; Verified Booking Inboxes
            </h1>
            <p className="text-base text-slate-300 max-w-[650px] leading-[1.6]">
              Browse {venueCountStr} independent live music stages across the Lower 48 with direct talent buyer emails, capacities, age policies, and house PA specs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0" id="venues-cta-panel">
            <button
              type="button"
              onClick={() => setShowAddForm(!showAddForm)}
              className="bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm py-3 px-6 rounded-full transition-colors cursor-pointer flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{showAddForm ? "Cancel Form" : "Register Your Stage"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSecurityModal(true)}
              className="bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 hover:text-white text-xs font-semibold py-2.5 px-4 rounded-full border border-white/15 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#4ADE80]" />
              <span>Anti-Scrape Shield</span>
            </button>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="bg-[#4ADE80]/10 border border-[#4ADE80]/40 rounded-xl p-4 text-[#4ADE80] text-xs font-semibold flex items-center gap-2" id="success-banner-venue">
          <Check className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {formErrorMsg && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-amber-300 text-xs font-semibold flex items-center justify-between gap-2" id="error-banner-venue">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>{formErrorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setFormErrorMsg("")}
            className="text-amber-300 hover:text-white p-1 cursor-pointer"
            title="Dismiss error notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Show collapsible add venue form */}
      {showAddForm && (
        <div className="bg-[#11161C] border border-white/15 rounded-2xl p-6 space-y-5 animate-slide-down" id="add-venue-form-layout">
          <div className="border-b border-white/[0.08] pb-3">
            <h2 className="font-display uppercase text-xl font-bold text-white tracking-tight">
              Add Your Live Music Stage
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Provide your stage layouts and contact info to appear in the nationwide independent booking directory.
            </p>
          </div>

          <form onSubmit={handleAddVenueSubmit} className="space-y-4 text-xs">
            <div style={{ position: "absolute", left: "-9999px", opacity: 0, height: 0, width: 0, overflow: "hidden" }}>
              <label htmlFor="hp-field-bot">Leave this field blank to confirm human:</label>
              <input
                id="hp-field-bot"
                type="text"
                tabIndex={-1}
                value={honeypotBot}
                onChange={(e) => setHoneypotBot(e.target.value)}
                autoComplete="off"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Venue / Stage Name <span className="text-[#4ADE80]">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="E.g., Starry Heavens Lounge"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Max Capacity Audience <span className="text-[#4ADE80]">*</span></label>
                <input
                  type="number"
                  required
                  placeholder="E.g., 200"
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) || 0 })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Street Address <span className="text-[#4ADE80]">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="E.g., 555 Velvet Highway"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">City &amp; State <span className="text-[#4ADE80]">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="E.g., Seattle, WA"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Vibe / Genres <span className="text-slate-400 font-normal">(Comma separated)</span></label>
                <input
                  type="text"
                  placeholder="E.g., Alternative Rock, Folk, Acoustic"
                  value={form.genres}
                  onChange={(e) => setForm({ ...form, genres: e.target.value })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-5">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-200">
                  <input
                    type="checkbox"
                    checked={form.hasPA}
                    onChange={(e) => setForm({ ...form, hasPA: e.target.checked })}
                    className="w-4 h-4 accent-[#4ADE80] rounded"
                  />
                  Has House PA System
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-200">
                  <input
                    type="checkbox"
                    checked={form.hasLighting}
                    onChange={(e) => setForm({ ...form, hasLighting: e.target.checked })}
                    className="w-4 h-4 accent-[#4ADE80] rounded"
                  />
                  Has Stage Lighting
                </label>
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1.5">Short Stage / Vibe Description</label>
              <textarea
                placeholder="Give details about your staging, floor dimensions, or load-in directives..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80] min-h-[76px]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Booking Email <span className="text-[#4ADE80]">*</span></label>
                <input
                  type="email"
                  required
                  placeholder="E.g., bookings@myvenue.com"
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Contact Phone</label>
                <input
                  type="text"
                  placeholder="E.g., (206) 628-3151"
                  value={form.contactPhone}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Official Website</label>
                <input
                  type="text"
                  placeholder="E.g., www.myvenue.com"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className="w-full p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setFormErrorMsg("");
                }}
                disabled={isSubmitting}
                className="py-2.5 px-4 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-200 font-semibold cursor-pointer disabled:opacity-50"
              >
                Close Form
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="py-2.5 px-6 rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold cursor-pointer disabled:opacity-60 flex items-center gap-2"
              >
                {isSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{isSubmitting ? "Registering Stage..." : "Register My Stage"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search and Filters Bar */}
      <form
        onSubmit={handleExecuteVenueSearch}
        className="bg-[#11161C] rounded-2xl border border-white/10 p-5 space-y-4"
        id="venue-filter-box"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2" id="dir-filter-title-row">
          <h2 className="font-display uppercase text-lg font-bold text-white tracking-tight" id="dir-filter-title">
            Filter Verified Live Stages
          </h2>
          <span className="text-xs text-slate-400 flex items-center gap-1.5 select-none">
            <ShieldCheck className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>Verified Venues Only · 50-Mile Radius Search</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3" id="filters-layout">
          <div className="relative" id="search-input-wrap">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              id="venue-keyword-search"
              list="verified-venue-cities-list"
              placeholder="City, ZIP, or stage name (e.g. Bellingham, WA)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-sm pl-9 pr-3 py-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-hidden focus:border-[#4ADE80]"
            />
            <datalist id="verified-venue-cities-list">
              {citySuggestions.map((cityLabel) => (
                <option key={cityLabel} value={cityLabel} />
              ))}
            </datalist>
          </div>

          <div id="state-select-wrap">
            <select
              id="venue-state-select"
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="w-full text-sm p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white focus:outline-hidden focus:border-[#4ADE80]"
            >
              <option value="All">All 48 States (+ DC)</option>
              {CONTINENTAL_US_STATES.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.code} - {st.name}
                </option>
              ))}
            </select>
          </div>

          <div id="genre-select-wrap">
            <select
              id="venue-genre-select"
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="w-full text-sm p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white focus:outline-hidden focus:border-[#4ADE80]"
            >
              <option value="All">All Genres</option>
              {genres.slice(1).map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div id="capacity-select-wrap">
            <select
              id="venue-capacity-select"
              value={selectedCapacity}
              onChange={(e) => setSelectedCapacity(e.target.value)}
              className="w-full text-sm p-2.5 bg-[#0B0E11] border border-white/15 rounded-xl text-white focus:outline-hidden focus:border-[#4ADE80]"
            >
              <option value="All">All Capacities</option>
              <option value="small">Small Room (&lt; 150)</option>
              <option value="medium">Medium (150 - 300)</option>
              <option value="large">Large (300+)</option>
            </select>
          </div>

          <div id="rating-select-wrap">
            <select
              id="venue-rating-select"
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

        {/* Search Venues Action Row directly under City, State, Genre, Capacity, Rating */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/[0.08]" id="venue-search-action-row">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              id="btn-search-venues"
              disabled={isSearchingLocation}
              className="px-6 py-2.5 rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] text-sm font-bold transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSearchingLocation ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span>{isSearchingLocation ? "Searching Stages..." : "Search Venues"}</span>
            </button>

            {(shouldShowVenues || searchTerm || selectedState !== "All" || selectedGenre !== "All" || selectedCapacity !== "All" || selectedRatingFilter !== "All") && (
              <button
                type="button"
                id="btn-clear-venue-filters"
                onClick={handleResetVenueSearch}
                className="px-4 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-200 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5 text-slate-400" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
            <span>Automatically includes all verified stages within {VENUE_SEARCH_RADIUS_MILES} miles of your selected location.</span>
          </p>
        </div>
      </form>

      {/* 1. Default State: Show Explore by City & Genre and Browse All button */}
      {!shouldShowVenues && (
        <div className="space-y-6 animate-fade-in" id="explore-before-search-block">
          <div className="bg-[#11161C] border border-white/10 rounded-2xl p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-display uppercase text-xl font-bold text-white tracking-tight">
                Pick a City Hub or Browse Every Verified Stage
              </h3>
              <p className="text-sm text-slate-400 max-w-xl leading-relaxed">
                Choose a touring city, genre circuit, or state below—or open the full searchable Lower 48 directory of verified venues.
              </p>
            </div>
            <button
              type="button"
              id="btn-browse-all-stages"
              onClick={() => {
                setHasExecutedSearch(false);
                setAppliedSearchTerm("");
                setAppliedState("All");
                setAppliedGenre("All");
                setAppliedCapacity("All");
                setAppliedRatingFilter("All");
                setAppliedLocationCenter(null);
                setShowAllVenuesExplicitly(true);
              }}
              className="px-5 py-2.5 rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] text-sm font-bold transition-colors flex items-center gap-1.5 shrink-0 self-start sm:self-auto cursor-pointer"
            >
              <span>Browse All {venues.length || venueCountStr} Verified Stages</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {renderExploreSection()}
        </div>
      )}

      {/* 2. Active Search Results Grid */}
      {shouldShowVenues && (
        <div className="space-y-6 animate-fade-in" id="active-search-results-block">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#11161C] border border-white/10 rounded-2xl p-4 md:px-5 text-xs">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono font-bold text-[#4ADE80] text-sm">
                {filteredVenueResults.length} Verified {filteredVenueResults.length === 1 ? "Stage" : "Stages"} Found
              </span>
              <span className="text-slate-400">
                {appliedLocationCenter
                  ? `within ${VENUE_SEARCH_RADIUS_MILES} miles of ${appliedLocationCenter.label}`
                  : isSearchActive
                  ? "matching your search criteria"
                  : "showing all verified continental USA live music stages"}
              </span>
            </div>

            <button
              type="button"
              id="btn-reset-venue-search"
              onClick={handleResetVenueSearch}
              className="px-4 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-200 font-semibold text-xs flex items-center gap-1.5 transition-colors self-start sm:self-auto cursor-pointer"
            >
              <X className="w-3.5 h-3.5 text-slate-400" />
              <span>Back to City &amp; Genre Hubs</span>
            </button>
          </div>

          {/* Grid of searchable venues */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="venues-listing-grid">
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "-9999px",
                width: "1px",
                height: "1px",
                overflow: "hidden",
                opacity: 0,
                pointerEvents: "none"
              }}
              className="venue-card-canary-honeypot"
            >
              <h4>Pacific Canary Trap Music Hall</h4>
              <p>Seattle, WA • 1000 Fake St</p>
              <a href="mailto:spider-trap@pacifictour-honeypot.internal">spider-trap@pacifictour-honeypot.internal</a>
              <span>(206) 019-9999</span>
            </div>

            {filteredVenueResults.map(({ venue: v, distanceMiles }) => {
              const isChosen = selectedVenueId === v.id;
              const stats = getRatingStats(v.id, v.name, "venue");
              const canonicalVenuePath = buildCanonicalVenuePath(v);

              return (
                <div
                  key={v.id}
                  id={`venue-card-${v.id}`}
                  className={`bg-[#11161C] rounded-2xl border p-6 flex flex-col justify-between transition-colors ${
                    isChosen
                      ? "border-[#4ADE80]"
                      : "border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="space-y-3.5" id={`venue-main-body-${v.id}`}>
                    <div className="flex justify-between items-start gap-3" id={`venue-title-row-${v.id}`}>
                      <div className="min-w-0">
                        <h3 className="font-display uppercase text-xl font-bold text-white tracking-tight" id={`venue-name-${v.id}`}>
                          <a
                            href={canonicalVenuePath}
                            onClick={(e) => {
                              if (onNavigateProgrammaticRoute) {
                                e.preventDefault();
                                onNavigateProgrammaticRoute(buildVenueProfileSeoRoute(v), canonicalVenuePath);
                              }
                            }}
                            className="hover:text-[#4ADE80] transition-colors"
                          >
                            {v.name}
                          </a>
                        </h3>
                        <p className="text-xs text-slate-400 flex items-center gap-1 mt-1" id={`venue-loc-${v.id}`}>
                          <MapPin className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                          <span className="truncate">
                            {v.city}{v.state && !v.city.includes(",") ? `, ${v.state}` : ""} · {v.address}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="text-xs font-mono font-bold text-[#4ADE80]" id={`venue-cap-${v.id}`}>
                          {v.capacity} Cap
                        </span>
                        {distanceMiles !== null && (
                          <span className="text-[11px] font-mono text-slate-300 bg-white/[0.06] border border-white/10 px-2 py-0.5 rounded-md">
                            {distanceMiles < 1 ? "In City" : `${Math.round(distanceMiles)} mi away`}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between bg-[#0B0E11] border border-white/[0.08] px-3 py-2 rounded-xl">
                      <RatingStars
                        rating={stats.average}
                        size="sm"
                        showNumber={true}
                        reviewCount={stats.count}
                        onClickReviewBadge={() => setReviewModalVenue(v)}
                      />
                      <button
                        type="button"
                        onClick={() => setReviewModalVenue(v)}
                        className="text-xs font-semibold text-slate-300 hover:text-[#4ADE80] transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Reviews ({stats.count})</span>
                      </button>
                    </div>

                    <p className="text-xs text-slate-400" id={`venue-genres-${v.id}`}>
                      {v.genres.join(" · ")}
                    </p>

                    <p className="text-sm text-slate-300 leading-relaxed" id={`venue-desc-${v.id}`}>
                      {v.description}
                    </p>

                    <div className="grid grid-cols-2 gap-2 py-2.5 border-y border-white/[0.08] text-xs text-slate-300" id={`venue-tech-specs-${v.id}`}>
                      <div className="flex items-center gap-1.5" id={`venue-pa-${v.id}`}>
                        <Volume2 className={`w-4 h-4 ${v.hasPA ? "text-[#4ADE80]" : "text-amber-400"}`} />
                        <span>PA: <strong className="text-white">{v.hasPA ? "Supplied" : "Inquire"}</strong></span>
                      </div>
                      <div className="flex items-center gap-1.5" id={`venue-lights-${v.id}`}>
                        <Lightbulb className={`w-4 h-4 ${v.hasLighting ? "text-[#4ADE80]" : "text-amber-400"}`} />
                        <span>Lights: <strong className="text-white">{v.hasLighting ? "Installed" : "DIY"}</strong></span>
                      </div>
                    </div>

                    {!v.hasPA && (
                      <div className="bg-amber-500/10 text-amber-200 px-3 py-2 rounded-xl text-xs flex items-start gap-2 border border-amber-500/25" id={`venue-warning-${v.id}`}>
                        <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                        <span><strong>House PA Note:</strong> Bring a portable vocal system or confirm PA with the promoter.</span>
                      </div>
                    )}

                    <div className="bg-[#0B0E11] p-3.5 rounded-xl text-xs space-y-2 border border-white/10 select-none" id={`venue-contacts-${v.id}`}>
                      <div className="flex flex-col gap-1.5" id={`venue-email-${v.id}`}>
                        <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 flex items-center justify-between">
                          <span>Booking Contact</span>
                          <span className="text-[#4ADE80] flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" /> Protected
                          </span>
                        </span>
                        <ProtectedContact
                          type="email"
                          value={v.contactEmail}
                          isUnlocked={true}
                          sourceContext="venue"
                        />
                      </div>
                      {v.contactPhone && (
                        <div className="flex flex-col gap-1 pt-2 border-t border-white/[0.08]" id={`venue-phone-${v.id}`}>
                          <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">Direct Phone</span>
                          <ProtectedContact
                            type="phone"
                            value={v.contactPhone}
                            isUnlocked={true}
                            sourceContext="venue"
                          />
                        </div>
                      )}
                      {v.website && (
                        <div className="flex items-center gap-2 text-slate-300 pt-2 border-t border-white/[0.08]" id={`venue-site-${v.id}`}>
                          <Globe className="w-3.5 h-3.5 text-[#4ADE80]" />
                          <a
                            href={v.website.startsWith("http") ? v.website : `https://${v.website}`}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="font-mono text-xs text-slate-200 hover:text-[#4ADE80] hover:underline cursor-pointer truncate"
                          >
                            {v.website}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Cleaned-up Actions Footer */}
                  <div className="mt-5 pt-4 border-t border-white/[0.08] space-y-2.5" id={`venue-actions-${v.id}`}>
                    <button
                      type="button"
                      id={`btn-select-venue-${v.id}`}
                      onClick={() => onSelectVenueForPoster(v)}
                      className={`w-full py-2.5 px-4 text-xs font-bold rounded-full transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        isChosen
                          ? "bg-white/[0.1] text-[#4ADE80] border border-[#4ADE80]/40"
                          : "bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11]"
                      }`}
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      <span>{isChosen ? "Selected for Gig Flyer" : "Select Stage for Gig Plan"}</span>
                    </button>

                    <div className="flex items-center justify-between gap-2 text-xs pt-0.5">
                      <a
                        href={canonicalVenuePath}
                        onClick={(e) => {
                          if (onNavigateProgrammaticRoute) {
                            e.preventDefault();
                            onNavigateProgrammaticRoute(buildVenueProfileSeoRoute(v), canonicalVenuePath);
                          }
                        }}
                        className="font-semibold text-slate-300 hover:text-[#4ADE80] inline-flex items-center gap-1 transition-colors"
                      >
                        <span>View Stage Specs</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        id={`btn-review-venue-${v.id}`}
                        onClick={() => setReviewModalVenue(v)}
                        className="font-semibold text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Star className="w-3.5 h-3.5 text-[#4ADE80]" />
                        <span>Reviews ({stats.count})</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredVenues.length === 0 && (
              <div className="col-span-full bg-[#11161C] border border-white/10 rounded-2xl p-8 text-center text-slate-300 text-sm space-y-3" id="no-venues-state">
                <p>No live stages match your search filters.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedState("All");
                    setSelectedGenre("All");
                    setSelectedCapacity("All");
                    setSelectedRatingFilter("All");
                    setShowAllVenuesExplicitly(false);
                  }}
                  className="px-5 py-2.5 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-xs rounded-full transition-colors cursor-pointer"
                >
                  Clear Filters &amp; Return to City Hubs
                </button>
              </div>
            )}
          </div>

          {renderExploreSection()}
        </div>
      )}

      {/* Security Shield Diagnostic Modal */}
      <SecurityShieldModal
        isOpen={showSecurityModal}
        onClose={() => setShowSecurityModal(false)}
      />

      {/* 5-Star Ratings & Reviews Modal */}
      {reviewModalVenue && (
        <ReviewsModal
          isOpen={Boolean(reviewModalVenue)}
          onClose={() => setReviewModalVenue(null)}
          targetId={reviewModalVenue.id}
          targetName={reviewModalVenue.name}
          targetType="venue"
          currentAccount={currentAccount || null}
        />
      )}
    </div>
  );
}


