import React, { useState, useEffect, useMemo } from "react";
import { CollegeRadioStation, UserAccount } from "../types";
import {
  Radio,
  Search,
  MapPin,
  Mail,
  Globe,
  Phone,
  Lock,
  Sparkles,
  CheckCircle2,
  LogIn,
  ExternalLink,
  Copy,
  Check,
  Shield,
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  Send,
  FileText,
  RefreshCw,
  AlertCircle
} from "lucide-react";
import PayPalAccessModal from "./PayPalAccessModal";
import UserLoginModal from "./UserLoginModal";
import {
  isUserLoggedIn,
  isPerpetualPassEmail,
  getCollegeRadioAccessStatusDetails,
  getUserCollegeRadioFreeUnlocks,
  getUserUnlockedRadioIds,
  saveStoredCollegeRadioUnlocks,
  normalizeUserUnlockFields
} from "../utils/accessControl";
import {
  fetchCollegeRadioFromSupabase,
  fetchSingleCollegeRadioStation
} from "../lib/supabase";

interface CollegeRadioDirectoryProps {
  currentAccount?: UserAccount | null;
  currentUser?: any | null;
  isAuthLoading?: boolean;
  onUpdateAccount?: (account: UserAccount) => void;
  onTriggerEditAccount?: () => void;
}

function toSafeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "--****") return null;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
    return null;
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function escapeCsvCell(value: unknown): string {
  let str = String(value ?? "").replace(/\r?\n/g, " ").trim();
  // Guard against spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function CollegeRadioDirectory({
  currentAccount,
  currentUser,
  onUpdateAccount,
  onTriggerEditAccount
}: CollegeRadioDirectoryProps) {
  const [stations, setStations] = useState<CollegeRadioStation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>("");

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedState, setSelectedState] = useState("All");
  const [contactFilter, setContactFilter] = useState<"all" | "email" | "portal" | "website" | "phone">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 24;

  const [showPayPalModal, setShowPayPalModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginModalMode, setLoginModalMode] = useState<"login" | "signup">("signup");
  const [unlockingStationId, setUnlockingStationId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [drmWarning, setDrmWarning] = useState("");

  const [localUnlocksOverride, setLocalUnlocksOverride] = useState<{
    email: string;
    free_unlocks: number;
    unlocked_radio_ids: string[];
  } | null>(null);

  // Access calculation mirroring BandDirectory 1:1 with dedicated college radio pass
  const isLoggedIn = isUserLoggedIn(currentAccount) || Boolean(currentUser?.email);
  const isPerpetualUser = Boolean(
    (currentAccount?.contactEmail && isPerpetualPassEmail(currentAccount.contactEmail)) ||
    (currentUser?.email && isPerpetualPassEmail(currentUser.email)) ||
    currentUser?.isVip
  );

  const effectiveAccount: Partial<UserAccount> | null = currentAccount
    ? currentAccount
    : currentUser?.email
    ? {
        id: currentUser.id,
        contactEmail: currentUser.email,
        email: currentUser.email,
        name: currentUser.name,
        role: currentUser.role,
        type: currentUser.role
      }
    : null;

  const accessDetails = getCollegeRadioAccessStatusDetails(effectiveAccount);
  const isSubscriptionActive = Boolean(accessDetails.isActive || isPerpetualUser);
  const activeAccess = isLoggedIn && isSubscriptionActive;
  const isLifetimeOwner = Boolean(accessDetails.isPerpetual || isPerpetualUser);
  const hasActivePass = activeAccess || (isLoggedIn && isLifetimeOwner);

  const userEmailForUnlocks = (effectiveAccount?.contactEmail || effectiveAccount?.email || "").trim().toLowerCase();
  const mergedAccountForUnlocks =
    effectiveAccount && localUnlocksOverride && localUnlocksOverride.email === userEmailForUnlocks
      ? {
          ...effectiveAccount,
          collegeRadioFreeUnlocks: localUnlocksOverride.free_unlocks,
          unlockedRadioIds: localUnlocksOverride.unlocked_radio_ids
        }
      : effectiveAccount;

  const freeUnlocks = !isLoggedIn || hasActivePass ? 0 : getUserCollegeRadioFreeUnlocks(mergedAccountForUnlocks);
  const unlockedRadioIds = isLoggedIn ? getUserUnlockedRadioIds(mergedAccountForUnlocks) : [];
  const unlockedRadioIdsKey = unlockedRadioIds.join(",");

  // Android / mobile back button handling for modals
  useEffect(() => {
    const handleBackButton = (e: Event) => {
      if (showPayPalModal) {
        setShowPayPalModal(false);
        e.preventDefault();
        return;
      }
      if (showLoginModal) {
        setShowLoginModal(false);
        e.preventDefault();
      }
    };
    window.addEventListener("giglizard_back_press", handleBackButton);
    return () => window.removeEventListener("giglizard_back_press", handleBackButton);
  }, [showPayPalModal, showLoginModal]);

  // Anti-scraping keyboard shortcuts while locked
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "c" || e.key === "C")) {
        if (!hasActivePass) {
          e.preventDefault();
          setDrmWarning("🔒 Content Protected: Direct online access & CSV export unlock with the 30-Day College Radio Pass ($9.99 + $0.84 PayPal fee).");
          setTimeout(() => setDrmWarning(""), 4000);
        }
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S" || e.key === "p" || e.key === "P" || e.key === "u" || e.key === "U")) {
        e.preventDefault();
        setDrmWarning("🔒 Content Protection Active: Saving and printing the raw directory are disabled to prevent automated harvesting.");
        setTimeout(() => setDrmWarning(""), 4000);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasActivePass]);

  // Reset pagination on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedState, contactFilter]);

  // Fetch stations from server-side paywall endpoint, falling back seamlessly to direct Supabase
  const fetchStations = async () => {
    setIsLoading(true);
    setLoadError("");
    let loadedFromApi = false;

    try {
      const headers: Record<string, string> = {};
      if (userEmailForUnlocks) {
        headers["x-user-email"] = userEmailForUnlocks;
      }
      if (accessDetails.expiresAt) {
        headers["x-college-radio-expires-at"] = accessDetails.expiresAt;
      }
      if (unlockedRadioIdsKey) {
        headers["x-unlocked-radio-ids"] = unlockedRadioIdsKey;
      }

      const resp = await fetch("/api/college-radio", { headers });
      const contentType = resp.headers.get("content-type") || "";
      if (resp.ok && contentType.includes("application/json")) {
        const data = await resp.json();
        const loaded: CollegeRadioStation[] = Array.isArray(data?.stations) ? data.stations : [];
        if (loaded.length > 0) {
          setStations(loaded);
          loadedFromApi = true;

          // Sync server unlock state if logged in without active pass
          if (
            isLoggedIn &&
            !hasActivePass &&
            userEmailForUnlocks &&
            typeof data?.free_unlocks === "number" &&
            Array.isArray(data?.unlocked_radio_ids)
          ) {
            saveStoredCollegeRadioUnlocks(userEmailForUnlocks, data.free_unlocks, data.unlocked_radio_ids);
          }
        }
      }
    } catch {
      // Fall through to direct Supabase client query
    }

    if (!loadedFromApi) {
      try {
        const directRows = await fetchCollegeRadioFromSupabase();
        const unlockedSet = new Set(unlockedRadioIds);
        const prepared = directRows.map((station) => {
          const isFreeUnlocked = isLoggedIn && unlockedSet.has(station.id);
          if (hasActivePass || isFreeUnlocked) {
            return {
              ...station,
              unlockedByFreeCredit: isFreeUnlocked && !hasActivePass
            };
          }
          return {
            ...station,
            submission_email: station.hasSubmissionEmail ? "--****" : null,
            submission_url: station.hasSubmissionUrl ? "--****" : null,
            website_url: station.hasWebsite ? "--****" : null,
            phone: station.hasPhone ? "--****" : null,
            unlockedByFreeCredit: false
          };
        });
        setStations(prepared);
      } catch (err: any) {
        setLoadError(err?.message || "Could not load college radio directory right now.");
      }
    }

    setIsLoading(false);
  };

  useEffect(() => {
    fetchStations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userEmailForUnlocks, accessDetails.expiresAt, hasActivePass, unlockedRadioIdsKey]);

  const handleOpenPayment = () => {
    if (!isLoggedIn) {
      setLoginModalMode("signup");
      setShowLoginModal(true);
      return;
    }
    setShowPayPalModal(true);
  };

  const handleUnlockWithFreeCredit = async (station: CollegeRadioStation) => {
    if (!isLoggedIn || !userEmailForUnlocks) {
      setLoginModalMode("signup");
      setShowLoginModal(true);
      return;
    }
    if (freeUnlocks <= 0) {
      setShowPayPalModal(true);
      return;
    }

    setUnlockingStationId(station.id);
    try {
      let unlockedStation: CollegeRadioStation | null = null;
      let nextFree = Math.max(0, freeUnlocks - 1);
      let nextIds: string[] = Array.from(new Set([...unlockedRadioIds, station.id]));
      let apiHandled = false;

      try {
        const resp = await fetch("/api/user/unlock-college-radio", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-email": userEmailForUnlocks,
            "x-unlocked-radio-ids": unlockedRadioIdsKey
          },
          body: JSON.stringify({
            email: userEmailForUnlocks,
            stationId: station.id,
            unlockedRadioIds
          })
        });

        const contentType = resp.headers.get("content-type") || "";
        const data = contentType.includes("application/json") ? await resp.json().catch(() => ({})) : {};

        if (resp.status === 402) {
          setLocalUnlocksOverride({
            email: userEmailForUnlocks,
            free_unlocks: 0,
            unlocked_radio_ids: Array.isArray(data?.unlocked_radio_ids) ? data.unlocked_radio_ids : unlockedRadioIds
          });
          setShowPayPalModal(true);
          return;
        }
        if (resp.ok && data?.success) {
          apiHandled = true;
          nextFree = typeof data.free_unlocks === "number" ? data.free_unlocks : nextFree;
          nextIds = Array.isArray(data.unlocked_radio_ids) ? data.unlocked_radio_ids : nextIds;
          unlockedStation = data.station || null;
        }
      } catch {
        // Fall through to direct Supabase single-station unlock fallback
      }

      if (!apiHandled) {
        unlockedStation = await fetchSingleCollegeRadioStation(station.id);
      }

      saveStoredCollegeRadioUnlocks(userEmailForUnlocks, nextFree, nextIds);
      setLocalUnlocksOverride({
        email: userEmailForUnlocks,
        free_unlocks: nextFree,
        unlocked_radio_ids: nextIds
      });

      if (unlockedStation) {
        setStations((prev) =>
          prev.map((item) => (item.id === station.id ? { ...item, ...unlockedStation, unlockedByFreeCredit: true } : item))
        );
      }

      if (currentAccount && onUpdateAccount) {
        onUpdateAccount({
          ...currentAccount,
          collegeRadioFreeUnlocks: nextFree,
          unlockedRadioIds: nextIds
        });
      }

      setSuccessMsg(
        `✅ Unlocked ${station.call_letters} (${station.city}, ${station.state})! ${nextFree} free station ${
          nextFree === 1 ? "unlock" : "unlocks"
        } remaining.`
      );
      setTimeout(() => setSuccessMsg(""), 5000);
    } catch {
      setDrmWarning("Network error while unlocking station. Please try again.");
      setTimeout(() => setDrmWarning(""), 4000);
    } finally {
      setUnlockingStationId(null);
    }
  };

  const handleCopyText = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  // Dynamic sorted list of states with station counts (full state names from Supabase)
  const stateOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of stations) {
      const st = (s.state || "").trim();
      if (!st) continue;
      counts.set(st, (counts.get(st) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [stations]);

  const summaryStats = useMemo(() => {
    let emails = 0;
    let portals = 0;
    let websites = 0;
    let phones = 0;
    for (const s of stations) {
      if (s.hasSubmissionEmail) emails++;
      if (s.hasSubmissionUrl) portals++;
      if (s.hasWebsite) websites++;
      if (s.hasPhone) phones++;
    }
    return { emails, portals, websites, phones, states: stateOptions.length };
  }, [stations, stateOptions.length]);

  const filteredStations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return stations.filter((s) => {
      if (selectedState !== "All" && (s.state || "").trim() !== selectedState) {
        return false;
      }
      if (contactFilter === "email" && !s.hasSubmissionEmail) return false;
      if (contactFilter === "portal" && !s.hasSubmissionUrl) return false;
      if (contactFilter === "website" && !s.hasWebsite) return false;
      if (contactFilter === "phone" && !s.hasPhone) return false;

      if (q) {
        const haystack = [
          s.call_letters,
          s.frequency,
          s.city,
          s.state,
          s.format,
          s.notes
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [stations, selectedState, contactFilter, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredStations.length / itemsPerPage));
  const paginatedStations = filteredStations.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleExportCsv = () => {
    if (!hasActivePass) {
      handleOpenPayment();
      return;
    }
    const headers = [
      "Call Letters",
      "Frequency",
      "City",
      "State",
      "Format",
      "Submission Email",
      "Submission Portal URL",
      "Station Website",
      "Phone",
      "Notes"
    ];
    const rows = filteredStations.map((s) => [
      escapeCsvCell(s.call_letters),
      escapeCsvCell(s.frequency || ""),
      escapeCsvCell(s.city),
      escapeCsvCell(s.state),
      escapeCsvCell(s.format || ""),
      escapeCsvCell(s.submission_email || ""),
      escapeCsvCell(s.submission_url || ""),
      escapeCsvCell(s.website_url || ""),
      escapeCsvCell(s.phone || ""),
      escapeCsvCell(s.notes || "")
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `giglizard-college-radio-${selectedState === "All" ? "usa" : selectedState.toLowerCase().replace(/\s+/g, "-")}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setSearchTerm("");
    setSelectedState("All");
    setContactFilter("all");
    setCurrentPage(1);
  };

  const totalCountLabel = stations.length > 0 ? `${stations.length}` : "522+";

  return (
    <div className="space-y-6 select-none" id="college-radio-directory-viewport">
      {/* Anti-Scraping / Status Toast */}
      {drmWarning && (
        <div
          className="fixed bottom-6 right-6 z-50 bg-slate-950 text-amber-300 border-2 border-amber-500/80 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-fade-in text-xs font-semibold max-w-md"
          id="radio-drm-protection-alert"
        >
          <Shield className="w-5 h-5 text-amber-400 flex-shrink-0 animate-pulse" />
          <span>{drmWarning}</span>
        </div>
      )}

      {/* Top Access Gating Status Banner (Mirrors BandDirectory 1:1) */}
      {!isLoggedIn ? (
        <div
          className="bg-slate-900 border-2 border-indigo-500/60 text-white rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg animate-fade-in"
          id="radio-login-required-top-banner"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
              <Lock className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-indigo-400 animate-pulse"></span>
                <h3 className="text-sm font-black text-indigo-300 tracking-tight">
                  🔒 Sign Up Free for 2 Free Station Unlocks — Music Director Emails &amp; Submission Portals
                </h3>
              </div>
              <p className="text-xs text-slate-300 font-medium mt-0.5">
                Station submission emails, portals, websites, and phone numbers stay masked until unlocked. Sign up free to unlock any 2 stations immediately, or get unlimited 30-day access to all {totalCountLabel} US college radio stations for $9.99 (+ $0.84 PayPal fee = $10.83 total).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto flex-shrink-0">
            <button
              type="button"
              onClick={() => {
                setLoginModalMode("signup");
                setShowLoginModal(true);
              }}
              className="flex-1 sm:flex-initial bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 text-xs font-black py-2.5 px-4 rounded-xl cursor-pointer transition-all shadow-md flex items-center justify-center gap-1.5"
              id="btn-radio-banner-signup"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sign Up (2 Free Unlocks)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginModalMode("login");
                setShowLoginModal(true);
              }}
              className="flex-1 sm:flex-initial bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs font-black py-2.5 px-4 rounded-xl cursor-pointer transition-all shadow-md flex items-center justify-center gap-1.5"
              id="btn-radio-banner-login"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={handleOpenPayment}
              className="flex-1 sm:flex-initial bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 text-xs font-black py-2.5 px-4 rounded-xl cursor-pointer transition-all shadow-md flex items-center justify-center gap-1.5"
              id="btn-radio-banner-get-pass"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Get 30-Day Pass ($9.99)</span>
            </button>
          </div>
        </div>
      ) : hasActivePass ? (
        <div
          className="bg-emerald-50 border-2 border-emerald-500/40 text-emerald-950 rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm animate-fade-in"
          id="radio-active-pass-top-banner"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <h3 className="text-sm font-black text-emerald-900 tracking-tight">
                  {isLifetimeOwner
                    ? "🟢 Lifetime VIP Owner Pass Active (All 522+ College Radio Contacts Unmasked)"
                    : `🟢 30-Day College Radio Pass Active (${accessDetails.renewsMonthly ? "Renews" : "Expires"} in ${accessDetails.remainingDays} ${
                        accessDetails.remainingDays === 1 ? "day" : "days"
                      })`}
                </h3>
              </div>
              <p className="text-xs text-emerald-800 font-medium mt-0.5">
                Logged in as <span className="font-mono font-bold text-emerald-900">{effectiveAccount?.contactEmail}</span>. Direct music director emails, submission portals, station sites, phone lines, and CSV export are unlocked across all {totalCountLabel} stations.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black py-2.5 px-4 rounded-xl cursor-pointer transition-all shadow-sm flex items-center gap-1.5"
              id="btn-radio-export-csv"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Filtered CSV ({filteredStations.length})</span>
            </button>
            {onTriggerEditAccount && (
              <button
                type="button"
                onClick={onTriggerEditAccount}
                className="bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-black py-2.5 px-3.5 rounded-xl cursor-pointer transition-all shadow-2xs"
              >
                Edit Account
              </button>
            )}
          </div>
        </div>
      ) : (
        <div
          className="bg-slate-900 border-2 border-amber-500/60 text-white rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg animate-fade-in"
          id="radio-free-tier-top-banner"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center flex-shrink-0 shadow-sm">
              {freeUnlocks > 0 ? <Sparkles className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-block w-2.5 h-2.5 rounded-full ${
                    freeUnlocks > 0 ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                  }`}
                ></span>
                <h3 className="text-sm font-black text-amber-300 tracking-tight">
                  {freeUnlocks > 0
                    ? `🔓 ${freeUnlocks} of 2 Free Station Unlocks Remaining — Click Any Station to Unmask Contacts`
                    : accessDetails.isExpired
                    ? "🔒 30-Day College Radio Pass Expired — Renew for Unlimited Station Contacts"
                    : "🔒 0 Free Station Unlocks Left — Unlock All 522+ Stations ($9.99 / 30-Day Pass)"}
                </h3>
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full text-[10px] font-black">
                  {freeUnlocks} Free Left • {unlockedRadioIds.length} Unlocked
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium mt-0.5">
                Logged in as <span className="font-mono text-amber-200">{effectiveAccount?.contactEmail}</span>. Flat $9.99 + $0.84 PayPal fee ($10.83 total) unlocks all {totalCountLabel} US college radio contacts &amp; CSV export for 30 days.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {onTriggerEditAccount && (
              <button
                type="button"
                onClick={onTriggerEditAccount}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold py-2.5 px-3.5 rounded-xl cursor-pointer transition-all"
              >
                Edit Account
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenPayment}
              className="bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 text-xs font-black py-2.5 px-5 rounded-xl cursor-pointer transition-all shadow-md flex items-center gap-1.5"
              id="btn-radio-unlock-all-banner"
            >
              <Lock className="w-4 h-4" />
              <span>Unlock All {totalCountLabel} Stations ($9.99)</span>
            </button>
          </div>
        </div>
      )}

      {/* Hero Header Card */}
      <div
        className="bg-slate-900 text-white rounded-2xl p-6 md:p-8 flex flex-col lg:flex-row items-start lg:items-center gap-6 justify-between border border-slate-950 shadow-md animate-fade-in"
        id="college-radio-welcome-card"
      >
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-1.5 bg-indigo-500/25 border border-indigo-400/30 text-indigo-200 text-xs font-bold py-1 px-3 rounded-full">
            <Radio className="w-3.5 h-3.5 text-amber-400" />
            <span>Live Radio Promotion Directory • All {summaryStats.states || 50} US States</span>
          </div>
          <h1 className="text-xl md:text-3xl font-black text-white tracking-tight">
            {totalCountLabel} US College Radio Contacts &amp; Music Director Directory
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Pitch your new single, album, or upcoming college-town tour dates directly to verified US college &amp; non-commercial FM stations. Filter by state and verified contact channel—no $1,500 radio promoter retainer required.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-bold">
            <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-200">
              {summaryStats.emails || 211} Direct Submission Emails
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-200">
              {summaryStats.portals || 325} Online Submission Portals
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-200">
              {summaryStats.phones || 154} Studio &amp; MD Phone Lines
            </span>
          </div>
        </div>

        {!hasActivePass && (
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 w-full lg:w-auto flex-shrink-0">
            <button
              type="button"
              onClick={handleOpenPayment}
              className="bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 font-black text-xs py-3.5 px-5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 shadow-lg whitespace-nowrap"
              id="btn-radio-hero-unlock"
            >
              <Lock className="w-4 h-4" />
              <span>Unlock All Contacts ($9.99 / 30 Days)</span>
            </button>
            <span className="text-[11px] text-slate-400 font-medium text-center lg:text-right">
              $9.99 pass + $0.84 PayPal fee = <strong className="text-amber-300">$10.83 total</strong> • No auto-renewal trap
            </span>
          </div>
        )}
      </div>

      {successMsg && (
        <div
          className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-emerald-900 text-xs font-semibold flex items-center gap-2"
          id="radio-success-banner"
        >
          <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {loadError && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-rose-900 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={fetchStations}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Search & Filter Control Bar */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-3" id="radio-filters-bar">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Keyword search */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search call letters (KEXP, WFMU), city, state, or format..."
              className="w-full pl-10 pr-4 py-2.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
              id="radio-search-input"
            />
          </div>

          {/* State dropdown */}
          <div className="md:col-span-4">
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white cursor-pointer"
              id="radio-state-select"
              aria-label="Filter stations by US state"
            >
              <option value="All">All US States ({stations.length})</option>
              {stateOptions.map((st) => (
                <option key={st.name} value={st.name}>
                  {st.name} ({st.count})
                </option>
              ))}
            </select>
          </div>

          {/* Contact availability filter */}
          <div className="md:col-span-3 flex items-center gap-2">
            <select
              value={contactFilter}
              onChange={(e) => setContactFilter(e.target.value as any)}
              className="w-full px-3.5 py-2.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white cursor-pointer"
              id="radio-contact-filter"
              aria-label="Filter by verified contact type"
            >
              <option value="all">All Contact Types</option>
              <option value="email">Has Submission Email ({summaryStats.emails})</option>
              <option value="portal">Has Submission Portal ({summaryStats.portals})</option>
              <option value="website">Has Station Website ({summaryStats.websites})</option>
              <option value="phone">Has Studio Phone ({summaryStats.phones})</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-xs">
          <div className="text-slate-600 font-medium">
            Showing <span className="font-black text-slate-900">{filteredStations.length}</span> of{" "}
            <span className="font-black text-slate-900">{stations.length}</span> verified college radio stations
            {selectedState !== "All" && (
              <span className="ml-1.5 text-indigo-700 font-bold">in {selectedState}</span>
            )}
          </div>

          {(searchTerm || selectedState !== "All" || contactFilter !== "all") && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Station Cards Grid */}
      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-slate-500">
          <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
          <p className="text-xs font-bold">Loading live college radio station directory from database...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="college-radio-listing-grid">
          {paginatedStations.map((station) => {
            const isFreeUnlockedCard = Boolean(
              station.unlockedByFreeCredit || (isLoggedIn && unlockedRadioIds.includes(station.id))
            );
            const canSeeContacts = hasActivePass || isFreeUnlockedCard;

            const safeSubmissionUrl = canSeeContacts ? toSafeExternalUrl(station.submission_url) : null;
            const safeWebsiteUrl = canSeeContacts ? toSafeExternalUrl(station.website_url) : null;
            const cleanEmail =
              canSeeContacts && station.submission_email && station.submission_email !== "--****"
                ? station.submission_email.trim()
                : null;
            const cleanPhone =
              canSeeContacts && station.phone && station.phone !== "--****" ? station.phone.trim() : null;

            const handleLockedFieldClick = () => {
              if (!isLoggedIn) {
                setLoginModalMode("signup");
                setShowLoginModal(true);
              } else if (freeUnlocks > 0) {
                handleUnlockWithFreeCredit(station);
              } else {
                setDrmWarning(
                  "🔒 0 Free Station Unlocks Left: Unlock all 522+ US college radio contacts with the 30-Day Pass ($9.99 + $0.84 PayPal fee)."
                );
                setTimeout(() => setDrmWarning(""), 4500);
                handleOpenPayment();
              }
            };

            return (
              <div
                key={station.id}
                className="bg-white border border-slate-200/90 hover:border-indigo-300 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-3.5"
                id={`radio-card-${station.id}`}
              >
                {/* Header & Location */}
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-black text-slate-900 tracking-tight truncate">
                          {station.call_letters}
                        </h2>
                        {station.frequency && (
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black font-mono">
                            {station.frequency}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-600 font-semibold mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                        <span className="truncate">
                          {station.city}, {station.state}
                        </span>
                      </div>
                    </div>

                    {isFreeUnlockedCard && !hasActivePass ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-black whitespace-nowrap flex-shrink-0">
                        Free Unlocked
                      </span>
                    ) : hasActivePass ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold whitespace-nowrap flex-shrink-0">
                        Verified
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-bold whitespace-nowrap flex-shrink-0 flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5 text-amber-500" />
                        <span>Locked</span>
                      </span>
                    )}
                  </div>

                  {/* Format & Available Channel Badges */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {station.format && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                        {station.format}
                      </span>
                    )}
                    {station.hasSubmissionEmail && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-bold">
                        Direct Email
                      </span>
                    )}
                    {station.hasSubmissionUrl && (
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-[10px] font-bold">
                        Submit Portal
                      </span>
                    )}
                    {station.hasWebsite && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-50 text-slate-600 border border-slate-200 text-[10px] font-semibold">
                        Website
                      </span>
                    )}
                    {station.hasPhone && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                        Phone
                      </span>
                    )}
                  </div>

                  {station.notes && (
                    <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-2 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-100">
                      {station.notes}
                    </p>
                  )}
                </div>

                {/* Contact Details Block (Unlocked vs Paywalled) */}
                {canSeeContacts ? (
                  <div className="space-y-2 pt-2 border-t border-slate-100 select-text">
                    {cleanEmail && (
                      <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            <span>Music Submission Email</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(cleanEmail, `email-${station.id}`)}
                            className="text-[10px] font-bold text-emerald-800 hover:text-emerald-950 bg-white border border-emerald-200 px-2 py-0.5 rounded-md cursor-pointer inline-flex items-center gap-1"
                          >
                            {copiedKey === `email-${station.id}` ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                        <a
                          href={`mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent(
                            `Music Submission for ${station.call_letters}`
                          )}`}
                          className="block font-mono text-xs font-bold text-emerald-950 hover:text-indigo-700 hover:underline break-all"
                        >
                          {cleanEmail}
                        </a>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {safeSubmissionUrl && (
                        <a
                          href={safeSubmissionUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 min-w-[140px] py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Submission Portal</span>
                          <ExternalLink className="w-3 h-3 opacity-80" />
                        </a>
                      )}
                      {safeWebsiteUrl && (
                        <a
                          href={safeWebsiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 min-w-[120px] py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Globe className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Station Site</span>
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </a>
                      )}
                    </div>

                    {cleanPhone && (
                      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs">
                        <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-amber-600" />
                          <span>Studio / MD Phone</span>
                        </span>
                        <a
                          href={`tel:${cleanPhone.replace(/[^\d+]/g, "")}`}
                          className="font-mono font-bold text-slate-900 hover:text-indigo-600 hover:underline"
                        >
                          {cleanPhone}
                        </a>
                      </div>
                    )}

                    {!cleanEmail && !safeSubmissionUrl && !safeWebsiteUrl && !cleanPhone && (
                      <p className="text-[11px] text-slate-500 italic px-1">
                        Station profile verified; contact info currently updating.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    {/* Dark Slate Masked Contact Box (Exact BandDirectory Paywall Style) */}
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1.5 text-[11px]">
                      {station.hasSubmissionEmail && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-400 font-semibold flex items-center gap-1.5">
                            <Mail className="w-3 h-3 text-emerald-400" />
                            <span>Submit Email:</span>
                          </span>
                          <button
                            type="button"
                            onClick={handleLockedFieldClick}
                            className="font-mono text-slate-300 font-bold bg-slate-950 hover:border-amber-400/60 px-2 py-0.5 rounded border border-slate-800 inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Lock className="w-2.5 h-2.5 text-amber-400" />
                            <span>--****</span>
                          </button>
                        </div>
                      )}

                      {station.hasSubmissionUrl && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-400 font-semibold flex items-center gap-1.5">
                            <FileText className="w-3 h-3 text-indigo-400" />
                            <span>Submit Portal:</span>
                          </span>
                          <button
                            type="button"
                            onClick={handleLockedFieldClick}
                            className="font-mono text-slate-300 font-bold bg-slate-950 hover:border-amber-400/60 px-2 py-0.5 rounded border border-slate-800 inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Lock className="w-2.5 h-2.5 text-amber-400" />
                            <span>--****</span>
                          </button>
                        </div>
                      )}

                      {station.hasWebsite && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-400 font-semibold flex items-center gap-1.5">
                            <Globe className="w-3 h-3 text-sky-400" />
                            <span>Station Site:</span>
                          </span>
                          <button
                            type="button"
                            onClick={handleLockedFieldClick}
                            className="font-mono text-slate-300 font-bold bg-slate-950 hover:border-amber-400/60 px-2 py-0.5 rounded border border-slate-800 inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Lock className="w-2.5 h-2.5 text-amber-400" />
                            <span>--****</span>
                          </button>
                        </div>
                      )}

                      {station.hasPhone && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-400 font-semibold flex items-center gap-1.5">
                            <Phone className="w-3 h-3 text-amber-400" />
                            <span>Studio Phone:</span>
                          </span>
                          <button
                            type="button"
                            onClick={handleLockedFieldClick}
                            className="font-mono text-slate-300 font-bold bg-slate-950 hover:border-amber-400/60 px-2 py-0.5 rounded border border-slate-800 inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Lock className="w-2.5 h-2.5 text-amber-400" />
                            <span>--****</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* 3-State Unlock CTA Button */}
                    {!isLoggedIn ? (
                      <button
                        type="button"
                        onClick={() => {
                          setLoginModalMode("signup");
                          setShowLoginModal(true);
                        }}
                        className="w-full py-2.5 px-3 text-xs font-black rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-98 text-white transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                        id={`btn-unlock-radio-${station.id}`}
                      >
                        <span>🔒 Unlock Station Contacts (2 Free on Signup)</span>
                      </button>
                    ) : freeUnlocks > 0 ? (
                      <button
                        type="button"
                        disabled={unlockingStationId === station.id}
                        onClick={() => handleUnlockWithFreeCredit(station)}
                        className="w-full py-2.5 px-3 text-xs font-black rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-98 disabled:opacity-60 text-slate-950 transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                        id={`btn-unlock-radio-${station.id}`}
                      >
                        <span>
                          {unlockingStationId === station.id
                            ? "Unlocking Station..."
                            : `🔒 Unlock Station Contacts (${freeUnlocks} Free Left)`}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleOpenPayment}
                        className="w-full py-2.5 px-3 text-xs font-black rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-98 text-slate-950 transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                        id={`btn-unlock-radio-${station.id}`}
                      >
                        <span>🔒 Unlock All {totalCountLabel} Stations ($9.99 / 30-Day Pass)</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {filteredStations.length === 0 && (
            <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
              <p className="text-slate-600 text-xs font-bold">
                No college radio stations match your current search and filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                Show All {stations.length} Stations
              </button>
            </div>
          )}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div
          className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200"
          id="radio-directory-pagination"
        >
          <p className="text-xs text-slate-500 font-medium">
            Showing <span className="font-extrabold text-slate-900">{(currentPage - 1) * itemsPerPage + 1}</span> to{" "}
            <span className="font-extrabold text-slate-900">
              {Math.min(currentPage * itemsPerPage, filteredStations.length)}
            </span>{" "}
            of <span className="font-extrabold text-slate-900">{filteredStations.length}</span> college radio stations
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => {
                setCurrentPage((p) => Math.max(p - 1, 1));
                document.getElementById("college-radio-listing-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-all text-slate-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: Math.min(5, totalPages) }, (_, idx) => {
              let pageNum = idx + 1;
              if (totalPages > 5 && currentPage > 3) {
                pageNum = currentPage - 2 + idx;
                if (pageNum + (4 - idx) > totalPages) {
                  pageNum = totalPages - 4 + idx;
                }
              }
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => {
                    setCurrentPage(pageNum);
                    document.getElementById("college-radio-listing-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className={`w-8 h-8 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    currentPage === pageNum
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "border border-slate-200 hover:bg-slate-50 text-slate-700"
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
                document.getElementById("college-radio-listing-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-all text-slate-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* User Login / Signup Modal */}
      <UserLoginModal
        isOpen={showLoginModal}
        initialMode={loginModalMode}
        onClose={() => setShowLoginModal(false)}
        onLoginSuccess={(loggedAccount) => {
          const normalizedAccount = normalizeUserUnlockFields(loggedAccount);
          if (onUpdateAccount) {
            onUpdateAccount(normalizedAccount);
          }
          setSuccessMsg(`✅ Welcome, ${normalizedAccount.name}! You can now use your 2 Free College Radio Unlocks or get the 30-Day Pass.`);
          setTimeout(() => setSuccessMsg(""), 5000);
        }}
        onOpenCheckout={handleOpenPayment}
      />

      {/* PayPal Access Modal (Dedicated College Radio Pass: $9.99 + $0.84 PayPal fee = $10.83) */}
      <PayPalAccessModal
        isOpen={showPayPalModal}
        onClose={() => setShowPayPalModal(false)}
        currentAccount={currentAccount || null}
        passType="college_radio"
        onPaymentSuccess={(updatedAccount) => {
          if (onUpdateAccount) {
            onUpdateAccount(updatedAccount);
          }
          setShowPayPalModal(false);
          setSuccessMsg("✅ College Radio 30-Day Pass Active! All 522+ station contacts & CSV export are now unlocked.");
          setTimeout(() => setSuccessMsg(""), 6000);
        }}
      />
    </div>
  );
}
