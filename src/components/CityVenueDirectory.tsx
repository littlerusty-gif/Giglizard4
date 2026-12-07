import React, { useState, useEffect, useMemo } from "react";
import { Venue, UserAccount } from "../types";
import { MUSIC_VENUES } from "../data/venues";
import { supabase, buildVenueCompositeKey, getCachedDatabaseVenues } from "../lib/supabase";
import {
  ProgrammaticVenueRoute,
  buildCanonicalVenuePath,
  buildCanonicalVenueUrl,
  buildVenueProfileSeoRoute,
  buildStateHubPath,
  parseProgrammaticVenuePath,
  slugifySeoSegment,
  getVenueStateHubs,
  getNeighboringStateHubs,
  getRelatedCityHubs,
  getRelatedVenues,
  STATE_MAP
} from "../utils/venueSeoRoutes";
import { DEFAULT_INDEX_ROBOTS, NOINDEX_FOLLOW_ROBOTS } from "../utils/seoManager";
import {
  MapPin,
  Mail,
  Phone,
  Globe,
  Volume2,
  Lightbulb,
  Users,
  Check,
  Compass,
  ArrowRight,
  ExternalLink,
  Copy,
  PlusCircle,
  Building,
  Sparkles,
  ShieldCheck,
  Calendar,
  Sliders,
  FileText,
  Image as ImageIcon
} from "lucide-react";

interface CityVenueDirectoryProps {
  programmaticRoute: ProgrammaticVenueRoute;
  currentAccount?: UserAccount | null;
  onNavigateProgrammaticRoute?: (route: ProgrammaticVenueRoute | null, url: string) => void;
  onSelectVenueForPoster?: (venue: Venue) => void;
  onTriggerRegisterVenue?: () => void;
}

interface VenueRecord {
  id: string;
  name: string;
  city: string;
  state: string;
  address: string;
  booking_email: string;
  website?: string | null;
  capacity?: number | null;
  genres_accepted?: string[] | null;
  age_limit?: string | null;
  hasPA?: boolean;
  hasLighting?: boolean;
  description?: string | null;
  phone?: string | null;
}

export default function CityVenueDirectory({
  programmaticRoute,
  currentAccount,
  onNavigateProgrammaticRoute,
  onSelectVenueForPoster,
  onTriggerRegisterVenue
}: CityVenueDirectoryProps) {
  const isStateHub = programmaticRoute.type === "state";
  const city = isStateHub ? "" : (programmaticRoute.city || "Nashville");
  const stateCode = (programmaticRoute.stateCode || "TN").toUpperCase();
  const stateName = programmaticRoute.stateName || STATE_MAP[stateCode] || stateCode;
  const stateHubPath = STATE_MAP[stateCode] ? buildStateHubPath(stateCode) : null;
  const cityHubPath = !isStateHub && city ? `/venues/${slugifySeoSegment(city)}-${stateCode.toLowerCase()}` : null;

  // Synchronously compute initial curated venue matches from MUSIC_VENUES
  const initialLocalMatches = useMemo(() => {
    const stateRe = new RegExp(`,\\s*${stateCode}(?:\\s|,|$)`, "i");
    return MUSIC_VENUES.filter(v => {
      if ((v as any).isPrivate || (v as any).venueType === "house_show") return false;
      const matchState = v.state?.toUpperCase() === stateCode || (!v.state && stateRe.test(v.address || ""));
      if (isStateHub) return matchState;
      const matchCity = v.city?.toLowerCase() === city.toLowerCase() || v.address?.toLowerCase().includes(city.toLowerCase());
      return matchCity && matchState;
    }).map(lv => ({
      id: lv.id,
      name: lv.name,
      city: lv.city || city,
      state: lv.state || stateCode,
      address: lv.address,
      booking_email: lv.contactEmail,
      website: lv.website,
      capacity: lv.capacity || 200,
      genres_accepted: lv.genres,
      age_limit: "21+",
      hasPA: lv.hasPA !== false,
      hasLighting: lv.hasLighting !== false,
      description: lv.description,
      phone: lv.contactPhone
    }));
  }, [city, stateCode, isStateHub]);

  const [loading, setLoading] = useState(() => initialLocalMatches.length === 0);
  const [venues, setVenues] = useState<VenueRecord[]>(() => initialLocalMatches);
  const [copiedEmailId, setCopiedEmailId] = useState<string | null>(null);
  const [selectedVenue, setSelectedVenue] = useState<VenueRecord | null>(null);

  // Keep venues in sync if city / stateCode route changes
  useEffect(() => {
    if (initialLocalMatches.length > 0) {
      setVenues(initialLocalMatches);
      setLoading(false);
    }
  }, [initialLocalMatches]);

  // Fetch venues for this specific city and state from Supabase
  useEffect(() => {
    let isMounted = true;

    async function loadCityVenues() {
      if (initialLocalMatches.length === 0) {
        setLoading(true);
      }
      try {
        // 1. Query Supabase public.venues table
        let supaVenues: any[] = [];
        try {
          const { data, error } = await supabase
            .from("venues")
            .select("*")
            .order("created_at", { ascending: false });

          if (!error && data && Array.isArray(data)) {
            supaVenues = data;
          }
        } catch (e) {
          console.warn("[CityVenueDirectory] Notice fetching Supabase venues:", e);
        }

        // Also check cached database venues
        const cachedDbVenues = getCachedDatabaseVenues();

        // Check local custom venues submitted by users
        let customList: Venue[] = [];
        try {
          const savedCustom = localStorage.getItem("custom_venues_v1");
          if (savedCustom) customList = JSON.parse(savedCustom);
        } catch (_) {}

        // Helper to check if a venue matches current state (or city+state)
        const stateRe = new RegExp(`,\\s*${stateCode.toUpperCase()}(?:\\s|,|$)`, "i");
        const matchesCurrentCity = (vCity?: string, vState?: string, vAddr?: string) => {
          const c = (vCity || "").toLowerCase();
          const s = (vState || "").toUpperCase();
          const a = (vAddr || "").toLowerCase();
          const targetState = stateCode.toUpperCase();

          const stateMatches = !targetState || s === targetState || (!s && stateRe.test(vAddr || ""));
          if (isStateHub) return stateMatches;

          const targetCity = city.toLowerCase();
          const cityMatches = c === targetCity || c.includes(targetCity) || a.includes(targetCity);
          return cityMatches && stateMatches;
        };

        // 2. Query matching local curated venues
        const localMatches = MUSIC_VENUES.filter(v => {
          if ((v as any).isPrivate || (v as any).venueType === "house_show") return false;
          return matchesCurrentCity(v.city, v.state, v.address);
        });

        // 3. Collect matching database and custom venues (prioritized at top)
        const dbAndCustomMatches: VenueRecord[] = [];

        // Add custom venues first
        for (const cv of customList) {
          if (matchesCurrentCity(cv.city, cv.state, cv.address)) {
            dbAndCustomMatches.push({
              id: cv.id,
              name: cv.name,
              city: cv.city || city,
              state: cv.state || stateCode,
              address: cv.address || `${city}, ${stateCode}`,
              booking_email: cv.contactEmail || "booking@giglizard.us",
              website: cv.website || null,
              capacity: cv.capacity || 200,
              genres_accepted: Array.isArray(cv.genres) ? cv.genres : ["Live Music"],
              age_limit: "21+",
              hasPA: cv.hasPA !== false,
              hasLighting: cv.hasLighting !== false,
              description: cv.description || `Independent live music stage in ${city}, ${stateCode}.`,
              phone: cv.contactPhone || null
            });
          }
        }

        // Add Supabase database venues
        const allDbRows = [...supaVenues, ...cachedDbVenues.map(cv => ({
          id: cv.id,
          name: cv.name,
          city: cv.city,
          state: cv.state,
          address: cv.address,
          booking_email: cv.contactEmail,
          website: cv.website,
          capacity: cv.capacity,
          genres_accepted: cv.genres,
          age_limit: "21+",
          hasPA: cv.hasPA,
          hasLighting: cv.hasLighting,
          description: cv.description,
          phone: cv.contactPhone
        }))];

        for (const sv of allDbRows) {
          if (!sv || !sv.name) continue;
          if (matchesCurrentCity(sv.city, sv.state, sv.address)) {
            let genresList: string[] = ["Rock", "Indie", "Alternative"];
            if (Array.isArray(sv.genres_accepted) && sv.genres_accepted.length > 0) {
              genresList = sv.genres_accepted;
            } else if (typeof sv.genres_accepted === "string") {
              genresList = sv.genres_accepted.split(",").map((g: string) => g.trim()).filter(Boolean);
            }

            dbAndCustomMatches.push({
              id: sv.id || `v-${Math.random()}`,
              name: sv.name,
              city: sv.city || city,
              state: sv.state || stateCode,
              address: sv.address || `${city}, ${stateCode}`,
              booking_email: sv.booking_email || sv.email || "booking@giglizard.us",
              website: sv.website || null,
              capacity: Number(sv.capacity) || 250,
              genres_accepted: genresList,
              age_limit: sv.age_limit || "21+",
              hasPA: sv.hasPA !== false,
              hasLighting: sv.hasLighting !== false,
              description: sv.description || `Independent live music stage in ${city}, ${stateCode}. Host to touring acts, regional showcases, and DIY concerts.`,
              phone: sv.phone || null
            });
          }
        }

        // Build curated local venue records
        const localVenueRecords: VenueRecord[] = localMatches.map(lv => ({
          id: lv.id,
          name: lv.name,
          city: lv.city || city,
          state: lv.state || stateCode,
          address: lv.address,
          booking_email: lv.contactEmail,
          website: lv.website,
          capacity: lv.capacity || 200,
          genres_accepted: lv.genres,
          age_limit: "21+",
          hasPA: lv.hasPA !== false,
          hasLighting: lv.hasLighting !== false,
          description: lv.description,
          phone: lv.contactPhone
        }));

        // Deduplicate using composite key `${name}-${city}-${state}`
        // Prioritize newly submitted and database venues at the top
        const seenKeys = new Set<string>();
        const finalList: VenueRecord[] = [];

        for (const v of [...dbAndCustomMatches, ...localVenueRecords]) {
          const compKey = buildVenueCompositeKey(v.name, v.city, v.state);
          if (!seenKeys.has(compKey)) {
            seenKeys.add(compKey);
            finalList.push(v);
          }
        }

        if (isMounted) {
          setVenues(finalList);
          // If the route specified an individual venue, highlight it
          if (programmaticRoute.venueSlug || programmaticRoute.venueName || programmaticRoute.venueId) {
            const targetSlug = slugifySeoSegment(programmaticRoute.venueSlug || programmaticRoute.venueName || "");
            const targetId = (programmaticRoute.venueId || "").toLowerCase();
            const target = finalList.find(v =>
              (targetId && v.id.toLowerCase() === targetId) ||
              (targetSlug && slugifySeoSegment(v.name) === targetSlug) ||
              (targetSlug && slugifySeoSegment(v.id) === targetSlug)
            );
            setSelectedVenue(target || null);
          } else {
            setSelectedVenue(null);
          }
          setLoading(false);
        }
      } catch (err) {
        console.error("Error loading venues for city:", err);
        if (isMounted) setLoading(false);
      }
    }

    loadCityVenues();

    const onVenuesUpdated = () => {
      loadCityVenues();
    };
    window.addEventListener("giglizard_venues_updated", onVenuesUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener("giglizard_venues_updated", onVenuesUpdated);
    };
  }, [city, stateCode, isStateHub, programmaticRoute.venueSlug, programmaticRoute.venueName, programmaticRoute.venueId]);

  // Precompute State Cities, Neighboring States, Related Cities, and Related Venues for internal linking
  const stateHubInfo = useMemo(() => {
    return getVenueStateHubs(MUSIC_VENUES).find(h => h.stateCode === stateCode) || null;
  }, [stateCode]);

  const neighborStates = useMemo(() => {
    return isStateHub ? getNeighboringStateHubs(stateCode, MUSIC_VENUES, 5) : [];
  }, [isStateHub, stateCode]);

  const relatedCities = useMemo(() => {
    return !isStateHub && city ? getRelatedCityHubs(city, stateCode, MUSIC_VENUES, 4) : [];
  }, [isStateHub, city, stateCode]);

  const relatedVenues = useMemo(() => {
    if (programmaticRoute.type !== "venue-profile" && !selectedVenue) return [];
    const targetObj: Venue | null = selectedVenue
      ? {
          id: selectedVenue.id,
          name: selectedVenue.name,
          city: selectedVenue.city,
          state: selectedVenue.state,
          country: "US",
          address: selectedVenue.address,
          capacity: selectedVenue.capacity || 200,
          genres: selectedVenue.genres_accepted || ["Live Music"],
          contactEmail: selectedVenue.booking_email,
          contactPhone: selectedVenue.phone || "",
          hasPA: Boolean(selectedVenue.hasPA),
          hasLighting: Boolean(selectedVenue.hasLighting),
          description: selectedVenue.description || "",
          website: selectedVenue.website || ""
        }
      : (programmaticRoute.venue || null);
    return targetObj ? getRelatedVenues(targetObj, MUSIC_VENUES, 4) : [];
  }, [programmaticRoute.type, programmaticRoute.venue, selectedVenue]);

  // Compute City Summary Bar Metrics
  const summaryMetrics = useMemo(() => {
    const totalRooms = venues.length;
    const totalCapacity = venues.reduce((acc, v) => acc + (v.capacity || 0), 0);
    const avgCapacity = totalRooms > 0 ? Math.round(totalCapacity / totalRooms) : 250;

    // Aggregate genre frequencies
    const genreCounts: Record<string, number> = {};
    venues.forEach(v => {
      if (Array.isArray(v.genres_accepted)) {
        v.genres_accepted.forEach(g => {
          const clean = g.trim();
          if (clean) {
            genreCounts[clean] = (genreCounts[clean] || 0) + 1;
          }
        });
      }
    });

    const commonGenres = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([genre]) => genre);

    if (commonGenres.length === 0) {
      commonGenres.push("Indie Rock", "Punk", "Americana", "Alternative");
    }

    return {
      totalRooms,
      avgCapacity,
      commonGenres
    };
  }, [venues]);

  // Dynamic Metadata & JSON-LD Schema Injection (strictly aligned with canonical URL)
  useEffect(() => {
    const cityStateSlug = city ? `${slugifySeoSegment(city)}-${stateCode.toLowerCase()}` : "";
    const isVenueProfile = programmaticRoute.type === "venue-profile" || Boolean(selectedVenue);

    const activeVenueName = selectedVenue?.name || programmaticRoute.venueName || "";
    const pageTitle = isVenueProfile && activeVenueName
      ? `${activeVenueName} in ${city}, ${stateCode} — Venue Specs & Booking Contact | GigLizard`
      : isStateHub
      ? `Live Music Venues in ${stateName} (${stateCode}) | Booking & Stage Specs - GigLizard`
      : `Music Venues in ${city}, ${stateCode} | Booking & Production Specs - GigLizard`;

    const pageDescription = isVenueProfile && activeVenueName
      ? (selectedVenue?.description ||
          `View verified booking contact email, stage specs, capacity, and production guidelines for ${activeVenueName} in ${city}, ${stateCode}.`)
      : isStateHub
      ? `Browse verified independent music venues, live rooms, and DIY stages across ${stateName} with direct talent buyer emails, capacities, and house sound specs.`
      : `Find and contact verified music venues in ${city}, ${stateCode}. View stage specs, capacities, and DIY booking guidelines for touring bands.`;

    const canonicalUrl = isVenueProfile
      ? (selectedVenue
          ? buildCanonicalVenueUrl(selectedVenue)
          : `https://www.giglizard.us${programmaticRoute.canonicalPath}`)
      : isStateHub && stateHubPath
      ? `https://www.giglizard.us${stateHubPath}`
      : `https://www.giglizard.us/venues/${cityStateSlug}`;

    const isIndexableHub = isVenueProfile || (isStateHub && venues.length > 0) || (!isStateHub && venues.length >= 3);
    const robotsValue = isIndexableHub ? DEFAULT_INDEX_ROBOTS : NOINDEX_FOLLOW_ROBOTS;

    // Update document title, description, robots, OpenGraph, and canonical link
    document.title = pageTitle;

    const setMetaTag = (attr: "name" | "property", key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    setMetaTag("name", "description", pageDescription);
    setMetaTag("name", "robots", robotsValue);
    setMetaTag("name", "googlebot", robotsValue);
    setMetaTag("name", "bingbot", robotsValue);
    setMetaTag("property", "og:title", pageTitle);
    setMetaTag("property", "og:description", pageDescription);
    setMetaTag("property", "og:url", canonicalUrl);

    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement("link");
      canonicalLink.setAttribute("rel", "canonical");
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute("href", canonicalUrl);

    // Inject Schema.org MusicVenue (single venue) or ItemList (city hub)
    const schemaPayload = isVenueProfile && selectedVenue
      ? {
          "@context": "https://schema.org",
          "@type": "MusicVenue",
          "name": selectedVenue.name,
          "url": canonicalUrl,
          "address": {
            "@type": "PostalAddress",
            "streetAddress": selectedVenue.address,
            "addressLocality": selectedVenue.city,
            "addressRegion": selectedVenue.state,
            "addressCountry": "US"
          },
          "maximumAttendeeCapacity": selectedVenue.capacity || undefined,
          "telephone": selectedVenue.phone || undefined,
          "sameAs": selectedVenue.website
            ? (selectedVenue.website.startsWith("http") ? selectedVenue.website : `https://${selectedVenue.website}`)
            : undefined,
          "description": selectedVenue.description || undefined
        }
      : {
          "@context": "https://schema.org",
          "@type": "ItemList",
          "name": `Live Music Venues & Booking Specs in ${city}, ${stateCode}`,
          "description": pageDescription,
          "url": canonicalUrl,
          "numberOfItems": venues.length,
          "itemListElement": venues.slice(0, 30).map((v, idx) => ({
            "@type": "ListItem",
            "position": idx + 1,
            "item": {
              "@type": "MusicVenue",
              "name": v.name,
              "url": buildCanonicalVenueUrl(v),
              "address": {
                "@type": "PostalAddress",
                "streetAddress": v.address,
                "addressLocality": v.city,
                "addressRegion": v.state,
                "addressCountry": "US"
              },
              "maximumAttendeeCapacity": v.capacity || undefined,
              "telephone": v.phone || undefined,
              "sameAs": v.website ? (v.website.startsWith("http") ? v.website : `https://${v.website}`) : undefined,
              "description": v.description || undefined
            }
          }))
        };

    let scriptTag = document.getElementById("programmatic-city-jsonld") as HTMLScriptElement | null;
    if (!scriptTag) {
      scriptTag = document.createElement("script");
      scriptTag.id = "programmatic-city-jsonld";
      scriptTag.type = "application/ld+json";
      document.head.appendChild(scriptTag);
    }
    scriptTag.text = JSON.stringify(schemaPayload, null, 2);

    return () => {
      const existing = document.getElementById("programmatic-city-jsonld");
      if (existing) existing.remove();
    };
  }, [city, stateCode, stateName, stateHubPath, isStateHub, venues, selectedVenue, programmaticRoute.type, programmaticRoute.canonicalPath, programmaticRoute.venueName]);

  const handleOpenVenueProfile = (venue: VenueRecord) => {
    setSelectedVenue(venue);
    const canonicalPath = buildCanonicalVenuePath(venue);
    if (onNavigateProgrammaticRoute) {
      const venueObj: Venue = {
        id: venue.id,
        name: venue.name,
        city: venue.city,
        state: venue.state,
        country: "US",
        address: venue.address,
        capacity: venue.capacity || 200,
        genres: venue.genres_accepted || ["Live Music"],
        contactEmail: venue.booking_email,
        contactPhone: venue.phone || "",
        hasPA: Boolean(venue.hasPA),
        hasLighting: Boolean(venue.hasLighting),
        description: venue.description || "",
        website: venue.website || ""
      };
      onNavigateProgrammaticRoute(buildVenueProfileSeoRoute(venueObj), canonicalPath);
    }
  };

  const handleCloseVenueProfile = () => {
    setSelectedVenue(null);
    if (programmaticRoute.type === "venue-profile" && onNavigateProgrammaticRoute) {
      const cityHubPath = `/venues/${slugifySeoSegment(city)}-${stateCode.toLowerCase()}`;
      onNavigateProgrammaticRoute(parseProgrammaticVenuePath(cityHubPath), cityHubPath);
    }
  };

  const handleCopyEmail = (email: string, id: string) => {
    navigator.clipboard.writeText(email);
    setCopiedEmailId(id);
    setTimeout(() => setCopiedEmailId(null), 2500);
  };

  const handleNavigateToGeneral = () => {
    if (onNavigateProgrammaticRoute) {
      onNavigateProgrammaticRoute(null, "/venues");
    }
  };

  return (
    <div className="space-y-8" id="city-venue-directory-root">
      {/* 1. Breadcrumbs Linking back to GigLizard Home, General Venue Directory, and State Hub */}
      <nav
        aria-label="Breadcrumbs"
        className="flex items-center gap-2 text-xs font-medium text-slate-400 flex-wrap"
      >
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            if (onNavigateProgrammaticRoute) onNavigateProgrammaticRoute(null, "/");
          }}
          className="hover:text-[#4ADE80] transition-colors"
        >
          Home
        </a>
        <span className="text-slate-600">/</span>
        <a
          href="/venues"
          onClick={(e) => {
            e.preventDefault();
            handleNavigateToGeneral();
          }}
          className="hover:text-[#4ADE80] transition-colors"
        >
          Venue Directory
        </a>
        <span className="text-slate-600">/</span>
        {isStateHub ? (
          <span className="text-white font-semibold">{stateName}</span>
        ) : (
          <>
            {stateHubPath && (
              <>
                <a
                  href={stateHubPath}
                  onClick={(e) => {
                    e.preventDefault();
                    if (onNavigateProgrammaticRoute) {
                      onNavigateProgrammaticRoute(parseProgrammaticVenuePath(stateHubPath), stateHubPath);
                    }
                  }}
                  className="hover:text-[#4ADE80] transition-colors"
                >
                  {stateName}
                </a>
                <span className="text-slate-600">/</span>
              </>
            )}
            {selectedVenue && cityHubPath ? (
              <a
                href={cityHubPath}
                onClick={(e) => {
                  e.preventDefault();
                  handleCloseVenueProfile();
                }}
                className="hover:text-[#4ADE80] transition-colors"
              >
                {city}, {stateCode}
              </a>
            ) : (
              <span className="text-white font-semibold">
                {city}, {stateCode}
              </span>
            )}
            {selectedVenue && (
              <>
                <span className="text-slate-600">/</span>
                <span className="text-[#4ADE80] font-semibold truncate max-w-[200px]">
                  {selectedVenue.name}
                </span>
              </>
            )}
          </>
        )}
      </nav>

      {/* 2. SEO Hero Header with H1 */}
      <div className="bg-[#11161C] border border-white/10 border-t-2 border-t-[#4ADE80] text-white rounded-2xl p-6 sm:p-8 md:p-10 space-y-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#4ADE80]">
            <Compass className="w-3.5 h-3.5" />
            <span>{isStateHub ? `State Touring Hub · ${stateCode}` : `Touring Corridor Directory · ${stateName}`}</span>
          </div>

          <h1 className="font-display uppercase text-3xl sm:text-4xl md:text-5xl font-bold text-white tracking-tight leading-[1.05]">
            {selectedVenue
              ? `${selectedVenue.name} — Live Music Venue in ${selectedVenue.city}, ${selectedVenue.state}`
              : isStateHub
              ? `Live Music Venues & Booking Contacts in ${stateName}`
              : `Live Music Venues & Booking Specs in ${city}, ${stateCode}`}
          </h1>

          <p className="text-slate-300 text-base max-w-[650px] leading-[1.6]">
            {isStateHub
              ? `Direct talent buyer booking emails, stage capacities, house PA specs, and city directories across ${stateName}. Free venue discovery with zero booking commissions.`
              : `Direct talent buyer booking emails, stage capacities, house PA specs, and DIY stage dimensions across ${city}, ${stateName}. Free venue discovery with zero booking commissions.`}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                if (onTriggerRegisterVenue) {
                  onTriggerRegisterVenue();
                } else {
                  handleNavigateToGeneral();
                }
              }}
              className="px-5 py-2.5 rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Claim or Add Stage</span>
            </button>
            <button
              type="button"
              onClick={handleNavigateToGeneral}
              className="px-4 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-white font-semibold text-sm border border-white/15 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>All 48 States</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3. City Summary Bar */}
        <div className="pt-6 border-t border-white/[0.08] grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-[#0B0E11] border border-white/10 rounded-xl p-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-[#4ADE80]" />
              <span>Verified Rooms</span>
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              {loading ? "..." : summaryMetrics.totalRooms}
            </div>
            <div className="text-xs text-[#4ADE80] mt-0.5">Active live stages</div>
          </div>

          <div className="bg-[#0B0E11] border border-white/10 rounded-xl p-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#4ADE80]" />
              <span>Avg Capacity</span>
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              {loading ? "..." : `${summaryMetrics.avgCapacity} cap`}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Mid-sized stage average</div>
          </div>

          <div className="col-span-2 bg-[#0B0E11] border border-white/10 rounded-xl p-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-[#4ADE80]" />
              <span>Common Genres</span>
            </div>
            <p className="text-sm text-slate-200 font-medium mt-2 leading-relaxed">
              {summaryMetrics.commonGenres.join(" · ")}
            </p>
          </div>
        </div>
      </div>

      {/* 4.5 Touring Cities Index on State Hubs */}
      {isStateHub && stateHubInfo && stateHubInfo.cities.length > 0 && (
        <section className="bg-[#11161C] rounded-2xl border border-white/10 p-6 space-y-4">
          <h2 className="font-display uppercase text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#4ADE80]" />
            <span>Touring Cities in {stateName} ({stateHubInfo.cities.length})</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {stateHubInfo.cities.map((c) => (
              <a
                key={c.cityStateSlug}
                href={c.path}
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigateProgrammaticRoute) {
                    onNavigateProgrammaticRoute(parseProgrammaticVenuePath(c.path), c.path);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-[#0B0E11] hover:bg-white/[0.08] border border-white/10 hover:border-[#4ADE80]/50 text-xs font-semibold text-slate-200 hover:text-white transition-colors inline-flex items-center gap-1.5"
              >
                <span>{c.city}, {c.stateCode}</span>
                <span className="text-[11px] font-mono text-[#4ADE80]">{c.venueCount}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* 5. Venue List / Cards */}
      <div className="space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="font-display uppercase text-2xl font-bold text-white tracking-tight">
            Verified Live Stages in {isStateHub ? stateName : city}{" "}
            <span className="text-[#4ADE80] text-lg ml-1">({venues.length})</span>
          </h2>

          <button
            type="button"
            onClick={handleNavigateToGeneral}
            className="text-sm font-semibold text-slate-300 hover:text-[#4ADE80] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Back to National Directory</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center bg-[#11161C] rounded-2xl border border-white/10">
            <div className="w-8 h-8 border-2 border-[#4ADE80] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-300">
              Querying verified {city}, {stateCode} venue database...
            </p>
          </div>
        ) : venues.length === 0 ? (
          <div className="p-10 text-center bg-[#11161C] rounded-2xl border border-white/10 space-y-4">
            <Building className="w-10 h-10 text-slate-500 mx-auto" />
            <h3 className="font-display uppercase text-xl font-bold text-white">
              No live stages listed in {city}, {stateCode} yet
            </h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
              Be the first to add a live music stage or DIY room in {city} to help touring bands discover your space.
            </p>
            <button
              type="button"
              onClick={() => {
                if (onTriggerRegisterVenue) onTriggerRegisterVenue();
                else handleNavigateToGeneral();
              }}
              className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-sm transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add {city} Stage</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {venues.map((venue) => {
              const isSelected = selectedVenue?.id === venue.id;
              const canonicalVenuePath = buildCanonicalVenuePath(venue);

              return (
                <div
                  key={venue.id}
                  id={`venue-card-${venue.id}`}
                  className={`bg-[#11161C] rounded-2xl border transition-colors p-6 flex flex-col justify-between space-y-4 ${
                    isSelected
                      ? "border-[#4ADE80]"
                      : "border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-display uppercase text-xl font-bold text-white tracking-tight leading-snug">
                          <a
                            href={canonicalVenuePath}
                            onClick={(e) => {
                              e.preventDefault();
                              handleOpenVenueProfile(venue);
                            }}
                            className="hover:text-[#4ADE80] transition-colors"
                          >
                            {venue.name}
                          </a>
                        </h3>
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                          <span className="truncate">{venue.address}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xs font-mono font-bold text-[#4ADE80]">
                          {venue.capacity ? `${venue.capacity} cap` : "150 cap"}
                        </div>
                        {venue.age_limit && (
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {venue.age_limit}
                          </div>
                        )}
                      </div>
                    </div>

                    {venue.genres_accepted && venue.genres_accepted.length > 0 && (
                      <p className="text-xs text-slate-400 font-medium">
                        {venue.genres_accepted.slice(0, 4).join(" · ")}
                      </p>
                    )}

                    <div className="bg-[#0B0E11] rounded-xl p-3 border border-white/[0.08] grid grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-300">
                        <Volume2 className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                        <span>PA:</span>
                        <span className="text-white font-semibold truncate">
                          {venue.hasPA ? "House PA" : "Band Provides"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-300">
                        <Lightbulb className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                        <span>Lights:</span>
                        <span className="text-white font-semibold truncate">
                          {venue.hasLighting ? "Stage Rig" : "Basic"}
                        </span>
                      </div>
                    </div>

                    {venue.description && (
                      <p className="text-sm text-slate-300 line-clamp-2 leading-relaxed">
                        {venue.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-white/[0.08] space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                      <div className="flex items-center gap-1.5 text-slate-200 font-mono text-[11px] bg-[#0B0E11] px-3 py-1.5 rounded-lg border border-white/10 truncate max-w-[230px]">
                        <Mail className="w-3 h-3 text-[#4ADE80] shrink-0" />
                        <span className="truncate">{venue.booking_email}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyEmail(venue.booking_email, venue.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#4ADE80]/15 hover:bg-[#4ADE80]/25 text-[#4ADE80] text-xs font-semibold border border-[#4ADE80]/30 inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          {copiedEmailId === venue.id ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy Email</span>
                            </>
                          )}
                        </button>

                        {venue.website && (
                          <a
                            href={venue.website.startsWith("http") ? venue.website : `https://${venue.website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 hover:text-white border border-white/10 transition-colors"
                            title="Visit Official Website"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          if (onSelectVenueForPoster) {
                            onSelectVenueForPoster({
                              id: venue.id,
                              name: venue.name,
                              city: venue.city,
                              state: venue.state,
                              capacity: venue.capacity || 200,
                              address: venue.address,
                              genres: venue.genres_accepted || ["Rock"],
                              contactEmail: venue.booking_email,
                              contactPhone: venue.phone || "",
                              hasPA: Boolean(venue.hasPA),
                              hasLighting: Boolean(venue.hasLighting),
                              description: venue.description || "",
                              website: venue.website || ""
                            });
                          }
                        }}
                        className="font-semibold text-slate-300 hover:text-[#4ADE80] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Design Gig Flyer</span>
                      </button>

                      <a
                        href={canonicalVenuePath}
                        onClick={(e) => {
                          e.preventDefault();
                          handleOpenVenueProfile(venue);
                        }}
                        className="font-semibold text-slate-300 hover:text-[#4ADE80] inline-flex items-center gap-1 transition-colors"
                      >
                        <span>View Specs</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5.5 Related Internal Links Block */}
      {relatedVenues.length > 0 && (
        <aside
          aria-label="Related venues"
          className="bg-[#11161C] rounded-2xl border border-white/10 p-6 space-y-4"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-display uppercase text-xl font-bold text-white tracking-tight">
              Related Stages Nearby &amp; Similar Sound
            </h2>
            {stateHubPath && (
              <a
                href={stateHubPath}
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigateProgrammaticRoute) {
                    onNavigateProgrammaticRoute(parseProgrammaticVenuePath(stateHubPath), stateHubPath);
                  }
                }}
                className="text-xs font-semibold text-[#4ADE80] hover:underline inline-flex items-center gap-1"
              >
                <span>All {stateName} Stages</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {relatedVenues.map((rv) => {
              const rvPath = buildCanonicalVenuePath(rv);
              return (
                <a
                  key={rv.id}
                  href={rvPath}
                  onClick={(e) => {
                    e.preventDefault();
                    if (onNavigateProgrammaticRoute) {
                      onNavigateProgrammaticRoute(buildVenueProfileSeoRoute(rv), rvPath);
                    }
                  }}
                  className="p-4 rounded-xl bg-[#0B0E11] hover:bg-white/[0.04] border border-white/10 hover:border-[#4ADE80]/50 transition-colors flex flex-col justify-between gap-1.5 group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-white group-hover:text-[#4ADE80] transition-colors">
                      {rv.name}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 shrink-0">
                      {rv.capacity} cap
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {rv.city}, {rv.state} · {(rv.genres || []).slice(0, 3).join(", ")}
                  </span>
                </a>
              );
            })}
          </div>
        </aside>
      )}

      {isStateHub && neighborStates.length > 0 && (
        <aside
          aria-label="Related touring states"
          className="bg-[#11161C] rounded-2xl border border-white/10 p-6 space-y-4"
        >
          <h2 className="font-display uppercase text-xl font-bold text-white tracking-tight">
            Related Touring States Along This Corridor
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {neighborStates.map((ns) => (
              <a
                key={ns.stateCode}
                href={ns.path}
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigateProgrammaticRoute) {
                    onNavigateProgrammaticRoute(parseProgrammaticVenuePath(ns.path), ns.path);
                  }
                }}
                className="p-4 rounded-xl bg-[#0B0E11] hover:bg-white/[0.04] border border-white/10 hover:border-[#4ADE80]/50 transition-colors flex items-center justify-between group"
              >
                <div>
                  <div className="font-semibold text-sm text-white group-hover:text-[#4ADE80] transition-colors">
                    {ns.stateName}
                  </div>
                  <div className="text-xs text-slate-400">
                    {ns.venueCount} stages · {ns.cities.length} cities
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#4ADE80] transition-colors" />
              </a>
            ))}
          </div>
        </aside>
      )}

      {!isStateHub && relatedVenues.length === 0 && relatedCities.length > 0 && (
        <aside
          aria-label="Related touring cities"
          className="bg-[#11161C] rounded-2xl border border-white/10 p-6 space-y-4"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-display uppercase text-xl font-bold text-white tracking-tight">
              Related Touring Cities &amp; Nearby Stops
            </h2>
            {stateHubPath && (
              <a
                href={stateHubPath}
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigateProgrammaticRoute) {
                    onNavigateProgrammaticRoute(parseProgrammaticVenuePath(stateHubPath), stateHubPath);
                  }
                }}
                className="text-xs font-semibold text-[#4ADE80] hover:underline inline-flex items-center gap-1"
              >
                <span>All {stateName} Stages</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {relatedCities.map((rc) => (
              <a
                key={rc.cityStateSlug}
                href={rc.path}
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigateProgrammaticRoute) {
                    onNavigateProgrammaticRoute(parseProgrammaticVenuePath(rc.path), rc.path);
                  }
                }}
                className="p-4 rounded-xl bg-[#0B0E11] hover:bg-white/[0.04] border border-white/10 hover:border-[#4ADE80]/50 transition-colors flex items-center justify-between group"
              >
                <div>
                  <div className="font-semibold text-sm text-white group-hover:text-[#4ADE80] transition-colors">
                    {rc.city}, {rc.stateCode}
                  </div>
                  <div className="text-xs text-slate-400">
                    {rc.venueCount} {rc.venueCount === 1 ? "verified stage" : "verified stages"}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#4ADE80] transition-colors" />
              </a>
            ))}
          </div>
        </aside>
      )}

      {/* 6. Venue Profile Specs Modal when selected */}
      {selectedVenue && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
          onClick={handleCloseVenueProfile}
        >
          <div
            className="bg-[#11161C] text-slate-100 rounded-2xl max-w-xl w-full p-6 sm:p-8 space-y-5 border border-white/15 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4ADE80]">
                  {selectedVenue.city}, {selectedVenue.state} Live Stage Profile
                </span>
                <h3 className="font-display uppercase text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                  {selectedVenue.name}
                </h3>
                <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                  <span>{selectedVenue.address}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={handleCloseVenueProfile}
                className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-slate-300 hover:text-white flex items-center justify-center font-bold text-sm cursor-pointer transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="bg-[#0B0E11] p-3.5 rounded-xl border border-white/10">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Capacity</span>
                <div className="font-display text-xl font-bold text-white mt-0.5">{selectedVenue.capacity || 200} guests</div>
              </div>
              <div className="bg-[#0B0E11] p-3.5 rounded-xl border border-white/10">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Age Policy</span>
                <div className="font-display text-xl font-bold text-white mt-0.5">{selectedVenue.age_limit || "21+"}</div>
              </div>
              <div className="bg-[#0B0E11] p-3.5 rounded-xl border border-white/10 col-span-2 sm:col-span-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Audio Rig</span>
                <div className="font-display text-xl font-bold text-[#4ADE80] mt-0.5">
                  {selectedVenue.hasPA ? "House PA" : "Band PA"}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                Production &amp; Booking Guidelines
              </h4>
              <p className="text-sm text-slate-300 leading-relaxed bg-[#0B0E11] p-4 rounded-xl border border-white/10">
                {selectedVenue.description || `Active live music room in ${city}, ${stateCode}. Load-in starts 2 hours prior to doors. Bring digital stage plots and tech riders.`}
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleCopyEmail(selectedVenue.booking_email, "modal")}
                className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                {copiedEmailId === "modal" ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Copied Booking Email</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy {selectedVenue.booking_email}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCloseVenueProfile}
                className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-200 font-semibold text-xs cursor-pointer transition-colors"
              >
                Close Specs
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
