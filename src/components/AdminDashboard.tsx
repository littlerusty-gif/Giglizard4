import React, { useState, useEffect, useMemo } from "react";
import { UserAccount } from "../types";
import {
  generateEmptyRecentMetrics,
  generateSubscribersCSV,
  SubscriberMember,
  DailyMetric
} from "../utils/analyticsStore";
import { getAccessStatusDetails } from "../utils/accessControl";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ComposedChart, 
  Line 
} from "recharts";
import { 
  Users, TrendingUp, Mail, Download, Copy, Check, ShieldCheck, 
  DollarSign, Sparkles, MapPin, Building, Music, Sliders, 
  Calendar, Star, Filter, Search, ArrowUpRight, ChevronRight, 
  Send, Lock, KeyRound, AlertTriangle, RefreshCw, BarChart3, 
  Activity, Award, CheckCircle2, FileText, Compass, ExternalLink,
  Shield, CheckCircle, ShieldAlert, FileSpreadsheet, Zap, Clock, CalendarCheck
} from "lucide-react";
import { sanitizeInputText } from "../utils/antiScrape";
import AdminBandManager from "./AdminBandManager";
import AdminVenueManager from "./AdminVenueManager";
import ExportDirectoryModal from "./ExportDirectoryModal";
import CalendarIngestModal from "./CalendarIngestModal";
import { getMergedBandsList, getMergedVenuesList } from "../utils/directoryStore";
import { downloadSubscribersExcel, downloadMasterContactsCSV } from "../utils/exportSpreadsheet";
import { supabase } from "../lib/supabase";
import { 
  syncLocalBandsAndVenuesToSupabase, 
  downloadEmbeddedBandsAndVenuesCSV,
  MigrationSyncResult 
} from "../utils/adminMigration";
import {
  executeCalendarIngestion,
  getCalendarSyncStatus,
  CalendarIngestSummary
} from "../utils/calendarCrawler";

interface AdminDashboardProps {
  currentAccount: UserAccount | null;
  onSwitchAccount?: (account: UserAccount) => void;
}

const AUTHORIZED_OWNER_EMAIL = "littlerusty@gmail.com";

interface AdminMetricsResponse {
  success: boolean;
  generatedAt: string;
  timeZone: string;
  kpis: {
    visitsToday: number;
    visitsYesterday: number;
    visits30d: number;
    pageViewsToday: number;
    pageViewsYesterday: number;
    pageViews30d: number;
    signupsToday: number;
    signupsYesterday: number;
    signups30d: number;
    conversionRateToday: number;
    conversionRate30d: number;
    totalUsers: number;
    paidSubscribersCount: number;
    mrr: number;
    peakTrafficDay: {
      date: string;
      label: string;
      visits: number;
      pageViews: number;
      signups: number;
    } | null;
  };
  dailySeries: DailyMetric[];
  subscribers: SubscriberMember[];
  features: {
    tourPlans: number;
    posters: number;
    stagePlots: number;
    reviewsCount: number;
    reviewsAvgRating: number | null;
  };
  directory: {
    bandsCount: number;
    venuesCount: number;
    topMusicHubs: Array<{
      rank: number;
      name: string;
      count: number;
      percent: number;
    }>;
  };
  security: {
    blockedScrapers: number;
    rateLimitHits: number;
    honeypotTriggers: number;
    verifiedCaptchas: number;
    startTime: number;
  };
  sources: {
    ga4: {
      status: "connected" | "not_configured" | "error";
      message: string;
      propertyIdConfigured: boolean;
    };
    supabase: {
      status: "connected" | "anon_fallback";
      serviceRoleConfigured: boolean;
      authUsersCount: number;
      profilesCount: number;
    };
  };
}

export default function AdminDashboard({ currentAccount, onSwitchAccount }: AdminDashboardProps) {
  // Authentication & Access state
  const isOwnerLoggedIn = currentAccount?.contactEmail?.trim().toLowerCase() === AUTHORIZED_OWNER_EMAIL;
  const [adminUnlockPassword, setAdminUnlockPassword] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const [unlockSuccess, setUnlockSuccess] = useState(false);
  const [isAuthenticatingOwner, setIsAuthenticatingOwner] = useState(false);

  // Time Range selector: 7, 14, 30 days
  const [timeRangeDays, setTimeRangeDays] = useState<number>(30);
  const [chartViewMode, setChartViewMode] = useState<"combined" | "visits" | "signups" | "conversion">("combined");
  const [dashboardTab, setDashboardTab] = useState<"analytics" | "bands" | "venues">("analytics");

  // Live metrics & subscribers state (100% live from /api/admin/metrics)
  const [liveData, setLiveData] = useState<AdminMetricsResponse | null>(null);
  const [isLoadingMetrics, setIsLoadingMetrics] = useState<boolean>(false);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [needsSupabaseSession, setNeedsSupabaseSession] = useState<boolean>(false);

  const [subscribers, setSubscribers] = useState<SubscriberMember[]>([]);
  const [subscriberFilter, setSubscriberFilter] = useState<"all" | "paid" | "bands" | "venues" | "free">("all");
  const [searchSubscriber, setSearchSubscriber] = useState("");
  const [copiedEmails, setCopiedEmails] = useState(false);
  const [copiedSingleEmail, setCopiedSingleEmail] = useState<string | null>(null);

  // Email Broadcast Composer state
  const [broadcastSubject, setBroadcastSubject] = useState("GigLizard Tour Updates & Venue Booking Opportunities");
  const [broadcastBody, setBroadcastBody] = useState(
    `Hey GigLizard Artist / Venue Partner,\n\nWe have just deployed brand new tools to GigLizard including the AI Tour Routing Planner and 5-Star Community Ratings!\n\nCheck out the updated directory and submit your dates for the upcoming tour season:\nhttps://www.giglizard.us\n\nRock on,\nRusty & The GigLizard Team`
  );
  const [broadcastRecipientTarget, setBroadcastRecipientTarget] = useState<"all" | "paid" | "bands" | "venues">("all");

  // Raw metrics state (initialized to real empty 30-day calendar dates, never fake Aug 2026 numbers)
  const [metrics, setMetrics] = useState<DailyMetric[]>(() => generateEmptyRecentMetrics(30));
  const [refreshKey, setRefreshKey] = useState(0);
  const [showExportModal, setShowExportModal] = useState(false);

  // Migration & Sync Tool state
  const [isSyncingSupabase, setIsSyncingSupabase] = useState(false);
  const [syncStatusProgress, setSyncStatusProgress] = useState<string | null>(null);
  const [syncToastMessage, setSyncToastMessage] = useState<{ text: string; type: "success" | "error" | "info" } | null>(null);

  // 30-Day Regional Calendar Ingestion State
  const [isIngestingCalendar, setIsIngestingCalendar] = useState(false);
  const [calendarIngestProgress, setCalendarIngestProgress] = useState<string | null>(null);
  const [calendarSummary, setCalendarSummary] = useState<CalendarIngestSummary | null>(null);
  const [showCalendarSummaryModal, setShowCalendarSummaryModal] = useState(false);
  const [calendarSyncStatus, setCalendarSyncStatus] = useState(() => getCalendarSyncStatus());

  const allBands = useMemo(() => getMergedBandsList(), [refreshKey]);
  const allVenues = useMemo(() => getMergedVenuesList(), [refreshKey]);

  // Load 100% live GA4 + Supabase metrics strictly when authorized as owner
  useEffect(() => {
    if (!isOwnerLoggedIn && !unlockSuccess) {
      setMetrics(generateEmptyRecentMetrics(30));
      setSubscribers([]);
      setLiveData(null);
      return;
    }

    let isMounted = true;

    const loadLiveAdminMetrics = async () => {
      if (isMounted) {
        setIsLoadingMetrics(true);
        setMetricsError(null);
      }

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData?.session?.access_token;
        const sessionEmail = sessionData?.session?.user?.email?.trim().toLowerCase();

        if (!accessToken || sessionEmail !== AUTHORIZED_OWNER_EMAIL) {
          if (isMounted) {
            setNeedsSupabaseSession(true);
            setIsLoadingMetrics(false);
          }
          return;
        }

        if (isMounted) setNeedsSupabaseSession(false);

        const response = await fetch("/api/admin/metrics", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: "application/json"
          },
          cache: "no-store"
        });

        const payload = await response.json().catch(() => null);

        if (response.status === 401 || response.status === 403) {
          if (isMounted) {
            setNeedsSupabaseSession(true);
            setMetricsError(payload?.error || "Please sign in with your owner Supabase account to load live metrics.");
            setIsLoadingMetrics(false);
          }
          return;
        }

        if (!response.ok || !payload?.success) {
          throw new Error(payload?.error || `Failed to load metrics (HTTP ${response.status})`);
        }

        if (isMounted) {
          setLiveData(payload as AdminMetricsResponse);
          setMetrics(Array.isArray(payload.dailySeries) && payload.dailySeries.length > 0
            ? payload.dailySeries
            : generateEmptyRecentMetrics(30));
          setSubscribers(Array.isArray(payload.subscribers) ? payload.subscribers : []);
          setMetricsError(null);
        }
      } catch (err: any) {
        if (isMounted) {
          setMetricsError(err?.message || "Could not load live metrics from /api/admin/metrics.");
          setMetrics(generateEmptyRecentMetrics(30));
          setSubscribers([]);
        }
      } finally {
        if (isMounted) setIsLoadingMetrics(false);
      }
    };

    loadLiveAdminMetrics();

    const onSubsUpdate = () => {
      loadLiveAdminMetrics();
    };
    window.addEventListener("giglizard_subscribers_updated", onSubsUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener("giglizard_subscribers_updated", onSubsUpdate);
    };
  }, [refreshKey, isOwnerLoggedIn, unlockSuccess]);

  // Live database counts (prefer live Supabase counts from /api/admin/metrics)
  const actualBandsCount = useMemo(() => {
    if (liveData && liveData.directory.bandsCount > 0) return liveData.directory.bandsCount;
    return allBands.length;
  }, [liveData, allBands]);

  const actualVenuesCount = useMemo(() => {
    if (liveData && liveData.directory.venuesCount > 0) return liveData.directory.venuesCount;
    return allVenues.length;
  }, [liveData, allVenues]);

  // Live reviews stats from Supabase public.reviews (never mock reviews or default 4.9)
  const actualReviewsStats = useMemo(() => {
    const count = liveData?.features?.reviewsCount ?? 0;
    const avg = liveData?.features?.reviewsAvgRating !== null && liveData?.features?.reviewsAvgRating !== undefined
      ? liveData.features.reviewsAvgRating.toFixed(1)
      : "—";
    return { count, avg };
  }, [liveData]);

  // Live feature counts from Supabase (zero fake baselines)
  const actualFeatureStats = useMemo(() => {
    return {
      tourPlans: liveData?.features?.tourPlans ?? 0,
      posters: liveData?.features?.posters ?? 0,
      plots: liveData?.features?.stagePlots ?? 0
    };
  }, [liveData]);

  // Live regional directory distribution (fixed WA bug: uses real v.state, never blindly appends ", WA")
  const actualTopMusicHubs = useMemo(() => {
    if (liveData?.directory?.topMusicHubs && liveData.directory.topMusicHubs.length > 0) {
      return liveData.directory.topMusicHubs;
    }

    const cityCounts: Record<string, number> = {};
    let totalEntities = 0;

    allBands.forEach((b) => {
      if (b.city) {
        const cityClean = b.city.trim();
        cityCounts[cityClean] = (cityCounts[cityClean] || 0) + 1;
        totalEntities++;
      }
    });

    allVenues.forEach((v) => {
      const city = (v.city || "").trim();
      const state = (v.state || "").trim();
      const loc = city && state && !city.includes(",") ? `${city}, ${state}` : (city || state);
      if (loc) {
        cityCounts[loc] = (cityCounts[loc] || 0) + 1;
        totalEntities++;
      }
    });

    const sorted = Object.entries(cityCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return sorted.map(([city, count], index) => ({
      rank: index + 1,
      name: city,
      count,
      percent: totalEntities > 0 ? Math.round((count / totalEntities) * 100) : 0
    }));
  }, [liveData, allBands, allVenues]);

  // Sliced metrics based on timeRangeDays
  const displayedMetrics = useMemo(() => {
    return metrics.slice(-timeRangeDays);
  }, [metrics, timeRangeDays]);

  // Aggregate KPI summary calculations (100% live, 0 cleanly if no traffic yet)
  const totalVisitsPeriod = useMemo(() => {
    return displayedMetrics.reduce((acc, m) => acc + (m.visits || 0), 0);
  }, [displayedMetrics]);

  const totalPageViewsPeriod = useMemo(() => {
    return displayedMetrics.reduce((acc, m) => acc + (m.pageViews || 0), 0);
  }, [displayedMetrics]);

  const totalSignupsPeriod = useMemo(() => {
    return displayedMetrics.reduce((acc, m) => acc + (m.signups || 0), 0);
  }, [displayedMetrics]);

  const avgConversionRate = useMemo(() => {
    if (totalVisitsPeriod === 0) return 0;
    return parseFloat(((totalSignupsPeriod / totalVisitsPeriod) * 100).toFixed(1));
  }, [totalVisitsPeriod, totalSignupsPeriod]);

  const todayMetric = useMemo(() => {
    return metrics[metrics.length - 1] || {
      date: new Date().toISOString().split("T")[0],
      label: "Today",
      visits: 0,
      pageViews: 0,
      signups: 0,
      conversionRate: 0,
      tourPlansCreated: 0
    };
  }, [metrics]);

  const yesterdayMetric = useMemo(() => {
    return metrics[metrics.length - 2] || {
      date: "",
      label: "Yesterday",
      visits: 0,
      pageViews: 0,
      signups: 0,
      conversionRate: 0,
      tourPlansCreated: 0
    };
  }, [metrics]);

  const visitsGrowthPercent = useMemo(() => {
    if (!yesterdayMetric.visits) return null;
    const diff = todayMetric.visits - yesterdayMetric.visits;
    return parseFloat(((diff / yesterdayMetric.visits) * 100).toFixed(1));
  }, [todayMetric, yesterdayMetric]);

  const peakTrafficInPeriod = useMemo(() => {
    let best: DailyMetric | null = null;
    for (const day of displayedMetrics) {
      if (day.visits > 0 && (!best || day.visits > best.visits)) {
        best = day;
      }
    }
    return best;
  }, [displayedMetrics]);

  const paidSubscribersCount = useMemo(() => {
    if (liveData) return liveData.kpis.paidSubscribersCount;
    return subscribers.filter((s) => s.isPaid && !s.isOwner).length;
  }, [liveData, subscribers]);

  const estimatedMRR = useMemo(() => {
    if (liveData) return liveData.kpis.mrr;
    return parseFloat((paidSubscribersCount * 9.99).toFixed(2));
  }, [liveData, paidSubscribersCount]);

  // Filtered subscribers list (only real registered Supabase users)
  const filteredSubscribers = useMemo(() => {
    return subscribers.filter((s) => {
      if (subscriberFilter === "paid" && (!s.isPaid || s.isOwner)) return false;
      if (subscriberFilter === "free" && s.isPaid) return false;
      if (subscriberFilter === "bands" && s.type !== "Band") return false;
      if (subscriberFilter === "venues" && s.type !== "Venue") return false;

      if (searchSubscriber.trim()) {
        const query = searchSubscriber.toLowerCase();
        const matchesName = s.name.toLowerCase().includes(query);
        const matchesEmail = s.contactEmail.toLowerCase().includes(query);
        const matchesCity = s.city.toLowerCase().includes(query);
        if (!matchesName && !matchesEmail && !matchesCity) return false;
      }
      return true;
    });
  }, [subscribers, subscriberFilter, searchSubscriber]);

  // Export CSV handler using live Supabase registered users only
  const handleExportCSV = () => {
    const csvContent = generateSubscribersCSV(filteredSubscribers);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `giglizard_subscribers_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Copy all emails
  const handleCopyEmails = () => {
    const emails = filteredSubscribers
      .map(s => s.contactEmail.trim())
      .filter(e => e && e.includes("@") && !e.startsWith("--"))
      .join(", ");

    navigator.clipboard.writeText(emails);
    setCopiedEmails(true);
    setTimeout(() => setCopiedEmails(false), 3000);
  };

  // Open Gmail compose in a new browser tab with filtered subscriber emails in BCC
  const handleLaunchGmail = () => {
    const validEmails = filteredSubscribers
      .map(s => s.contactEmail.trim())
      .filter(e => e && e.includes("@") && !e.startsWith("--"));
    const bccList = validEmails.join(",");
    const url = `https://mail.google.com/mail/?view=cm&fs=1&authuser=giglizard.us@gmail.com&bcc=${encodeURIComponent(bccList)}&su=${encodeURIComponent(broadcastSubject)}&body=${encodeURIComponent(broadcastBody)}`;
    window.open(url, '_blank');
  };

  // Export All Subscribers as downloadable Excel spreadsheet (.xlsx) - strictly for littlerusty@gmail.com
  const handleExportSubscribersExcel = async () => {
    if (!isOwnerLoggedIn && !unlockSuccess) {
      setSyncToastMessage({
        text: `Unauthorized: Subscribers export is restricted strictly to ${AUTHORIZED_OWNER_EMAIL}.`,
        type: "error"
      });
      return;
    }
    try {
      downloadSubscribersExcel(
        subscribers, 
        `GigLizard_All_Subscribers_${new Date().toISOString().split("T")[0]}.xlsx`,
        currentAccount?.contactEmail || AUTHORIZED_OWNER_EMAIL
      );
    } catch (err: any) {
      alert(err?.message || "Failed to export subscribers spreadsheet.");
    }
  };

  // Export All 2,557 Master Contacts (Bands & Venues with valid emails) as CSV
  const handleExportMasterContacts = () => {
    try {
      // Re-fetch the latest bands and venues from the directory store to ensure an updated list any time
      const latestBands = getMergedBandsList();
      const latestVenues = getMergedVenuesList();
      downloadMasterContactsCSV(
        latestBands, 
        latestVenues, 
        "giglizard_all_bands_and_venues_contacts.csv"
      );
    } catch (err: any) {
      console.error("Failed to export master contacts CSV:", err);
      alert(err?.message || "Failed to export master contacts CSV.");
    }
  };

  // Sync Local Bands & Venues to Supabase with real-time feedback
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
      setRefreshKey(k => k + 1);
    } catch (err: any) {
      console.error("Data sync to Supabase encountered error:", err);
      const errMsg = `Sync completed with warning: ${err?.message || "Please check Supabase connection."}`;
      setSyncToastMessage({ text: errMsg, type: "error" });
    } finally {
      setIsSyncingSupabase(false);
      setSyncStatusProgress(null);
      // Auto-dismiss toast after 6 seconds
      setTimeout(() => {
        setSyncToastMessage(null);
      }, 6000);
    }
  };

  // Export Embedded Bands & Venues as CSV for offline backups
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

  // Manual 30-Day Regional Calendar Ingestion
  const handleRunCalendarIngest = async () => {
    if (isIngestingCalendar) return;
    setIsIngestingCalendar(true);
    setCalendarIngestProgress("Crawling Verified Club Calendars & Extracting Lineups...");
    try {
      const summary = await executeCalendarIngestion((progress) => {
        setCalendarIngestProgress(progress);
      });
      setCalendarSummary(summary);
      setCalendarSyncStatus(getCalendarSyncStatus());
      setShowCalendarSummaryModal(true);
      setSyncToastMessage({
        text: `⚡ 30-Day Calendar Ingestion Complete! Scanned ${summary.scannedVenuesCount} clubs, added +${summary.newBandsAddedCount} new verified acts to directory.`,
        type: "success"
      });
      setRefreshKey(k => k + 1);
    } catch (err: any) {
      console.error("Calendar Ingestion error:", err);
      setSyncToastMessage({
        text: `Calendar Ingestion error: ${err?.message || "Please check connection"}`,
        type: "error"
      });
    } finally {
      setIsIngestingCalendar(false);
      setCalendarIngestProgress(null);
    }
  };

  // Owner Authentication via Real Supabase Auth (zero hardcoded client passwords)
  const handleUnlockOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError("");

    const cleanPass = sanitizeInputText(adminUnlockPassword, 120);
    if (!cleanPass) {
      setUnlockError("Please enter your Supabase account password.");
      return;
    }

    setIsAuthenticatingOwner(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: AUTHORIZED_OWNER_EMAIL,
        password: cleanPass
      });

      if (error || !data?.session || data.user?.email?.trim().toLowerCase() !== AUTHORIZED_OWNER_EMAIL) {
        setUnlockError(error?.message || `Invalid credentials. This dashboard is strictly restricted to ${AUTHORIZED_OWNER_EMAIL} only.`);
        return;
      }

      const ownerAccount: UserAccount = {
        type: "Band",
        name: "Dr Hadit",
        city: "Seattle, WA",
        isPremium: true,
        hasPaidAccess: true,
        autoRenew: true,
        accessExpiresAt: new Date(Date.now() + 36500 * 24 * 60 * 60 * 1000).toISOString(),
        contactEmail: AUTHORIZED_OWNER_EMAIL,
        genre: "Alternative Rock / Synthwave",
        bio: "Platform Owner & Artist (Dr Hadit) with perpetual auto-renewing access.",
        experienceLevel: "National Act"
      };
      if (onSwitchAccount) {
        onSwitchAccount(ownerAccount);
      }
      localStorage.setItem("current_user_account_v1", JSON.stringify(ownerAccount));
      setNeedsSupabaseSession(false);
      setUnlockSuccess(true);
      setAdminUnlockPassword("");
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      setUnlockError(err?.message || "Unable to verify owner credentials right now.");
    } finally {
      setIsAuthenticatingOwner(false);
    }
  };

  // If user is not logged in as littlerusty@gmail.com (or needs live Supabase Auth session), enforce strict owner gate
  if ((!isOwnerLoggedIn && !unlockSuccess) || needsSupabaseSession) {
    const isOtherUserLoggedIn = Boolean(
      currentAccount?.contactEmail && 
      currentAccount.contactEmail.trim().toLowerCase() !== AUTHORIZED_OWNER_EMAIL
    );

    return (
      <div className="max-w-xl mx-auto my-12 p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-xl space-y-6" id="restricted-admin-gate">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
            <Lock className="w-8 h-8" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-800 border border-rose-200 text-xs font-black rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Strictly Restricted: Owner Only
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Owner Dashboard Restricted</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            This command center is confidential and strictly reserved for <strong className="text-slate-900 font-mono bg-slate-100 px-2 py-0.5 rounded">{AUTHORIZED_OWNER_EMAIL}</strong> only. No other users or accounts have access.
          </p>
        </div>

        {isOtherUserLoggedIn ? (
          <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-5 space-y-4 text-center">
            <div className="p-3 bg-white/80 border border-rose-200/80 rounded-xl text-xs text-rose-900 font-medium">
              You are currently signed in as: <span className="font-bold font-mono">{currentAccount?.contactEmail}</span>.
              <br />
              This account does not have authorization to view or use the Owner Dashboard.
            </div>
            <button
              type="button"
              onClick={() => {
                window.location.hash = "#home";
                window.location.reload();
              }}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl transition-all shadow-md cursor-pointer"
            >
              Return to Home
            </button>
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-amber-600" />
              Owner Authentication ({AUTHORIZED_OWNER_EMAIL})
            </h3>

            <form onSubmit={handleUnlockOwner} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Master Security Password
                </label>
                <input
                  type="password"
                  value={adminUnlockPassword}
                  onChange={(e) => setAdminUnlockPassword(e.target.value)}
                  placeholder="Enter master password for littlerusty@gmail.com..."
                  className="w-full text-sm p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white font-mono"
                  autoFocus
                />
              </div>

              {unlockError && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{unlockError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isAuthenticatingOwner}
                className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-extrabold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4 text-amber-400" />
                <span>{isAuthenticatingOwner ? "Verifying Owner Session..." : "Sign In as Owner (Supabase Auth)"}</span>
              </button>
            </form>
          </div>
        )}

        <div className="text-center">
          <p className="text-xs text-slate-400">
            Active Session: {currentAccount?.contactEmail || "Guest / Anonymous Visitor"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8" id="admin-dashboard-container">
      {/* Dashboard Top Header & Status */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-500/10 via-amber-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-400/20 text-amber-300 border border-amber-400/40 text-xs font-black rounded-full">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Owner & Master Analytics Command Center</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-black rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>30-Day Pass: Auto-Renews Forever (Never Expires)</span>
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <span>Platform Intelligence & Subscriber Hub</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Real-time daily visitor metrics, new user account acquisition, subscriber email directory, and live database metrics strictly visible to <strong className="text-amber-300">{AUTHORIZED_OWNER_EMAIL}</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {(isOwnerLoggedIn || unlockSuccess) && (
              <button
                type="button"
                onClick={handleSyncToSupabase}
                disabled={isSyncingSupabase}
                id="owner-sync-supabase-btn"
                className={`px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-black transition-all shadow-md flex items-center gap-2 cursor-pointer ${
                  isSyncingSupabase ? "opacity-75 cursor-not-allowed animate-pulse" : ""
                }`}
                title="Batch upsert all embedded static venues and bands into Supabase tables"
              >
                <RefreshCw className={`w-4 h-4 text-emerald-200 ${isSyncingSupabase ? "animate-spin" : ""}`} />
                <span>{isSyncingSupabase ? "Syncing to Supabase..." : "Sync Local Bands & Venues to Supabase"}</span>
              </button>
            )}

            {(isOwnerLoggedIn || unlockSuccess) && (
              <button
                type="button"
                onClick={handleRunCalendarIngest}
                disabled={isIngestingCalendar}
                id="owner-calendar-ingest-top-btn"
                className={`px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 rounded-xl text-xs font-black transition-all shadow-md flex items-center gap-2 cursor-pointer ${
                  isIngestingCalendar ? "opacity-75 cursor-not-allowed animate-pulse" : ""
                }`}
                title="⚡ Run 30-Day Calendar Ingest (Venues & Bands)"
              >
                <Zap className={`w-4 h-4 text-slate-950 fill-slate-950 ${isIngestingCalendar ? "animate-spin" : ""}`} />
                <span>{isIngestingCalendar ? "Ingesting..." : "⚡ 30-Day Calendar Ingest"}</span>
              </button>
            )}

            {(isOwnerLoggedIn || unlockSuccess) && (
              <button
                type="button"
                onClick={handleExportOfflineCSVs}
                id="owner-export-offline-csvs-btn"
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black transition-all shadow-md flex items-center gap-2 cursor-pointer"
                title="Download offline CSV backups: giglizard_bands.csv & giglizard_venues.csv"
              >
                <Download className="w-4 h-4 text-slate-950" />
                <span>Export Embedded Bands & Venues as CSV</span>
              </button>
            )}

            {(isOwnerLoggedIn || unlockSuccess) && (
              <button
                type="button"
                onClick={() => setShowExportModal(true)}
                id="owner-export-hub-btn"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all shadow-md flex items-center gap-2 cursor-pointer"
                title="Download directory spreadsheet (.xlsx with Bands & Venues tabs, or PDF)"
              >
                <FileSpreadsheet className="w-4 h-4 text-white" />
                <span>Export Directory (Excel / PDF)</span>
              </button>
            )}

            {(isOwnerLoggedIn || unlockSuccess) && (
              <button
                type="button"
                onClick={handleExportMasterContacts}
                id="owner-export-master-contacts-csv-btn"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all shadow-md flex items-center gap-2 cursor-pointer"
                title="Download updated CSV of all 2,557 master band and venue contacts with valid email addresses"
              >
                <Download className="w-4 h-4 text-white" />
                <span>Export All 2,557 Master Contacts (CSV)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setRefreshKey(k => k + 1)}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-bold transition-all border border-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
              <span>Refresh Live Data</span>
            </button>

            {(isOwnerLoggedIn || unlockSuccess) && (
              <button
                type="button"
                onClick={handleExportSubscribersExcel}
                id="owner-export-subscribers-excel-btn"
                className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-black transition-all shadow-md flex items-center gap-2 cursor-pointer"
                title="Download complete subscriber roster as Excel spreadsheet (.xlsx) - Restricted to littlerusty@gmail.com"
              >
                <FileSpreadsheet className="w-4 h-4 text-slate-950" />
                <span>Export All Subscribers ({subscribers.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Real Live Database Health Bar */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <Music className="w-4 h-4 text-indigo-400" />
            <span>Live Bands: <strong className="text-white font-bold">{actualBandsCount.toLocaleString()}</strong></span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Building className="w-4 h-4 text-amber-400" />
            <span>Live Venues: <strong className="text-white font-bold">{actualVenuesCount}</strong></span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
            <span>Reviews: <strong className="text-white font-bold">{actualReviewsStats.count} ({actualReviewsStats.avg}★)</strong></span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span>Pass Status: <strong className="text-emerald-300 font-bold">Auto-Renewing 30D VIP</strong></span>
          </div>
        </div>
      </div>

      {/* Real-Time Migration Toast Banner */}
      {syncToastMessage && (
        <div 
          id="admin-migration-toast-banner"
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
            Dismiss
          </button>
        </div>
      )}

      {/* Admin Data Migration & Seed Tool Banner Card */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-indigo-800/40 rounded-3xl p-6 sm:p-7 shadow-xl text-white relative overflow-hidden" id="admin-migration-seed-tool-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-xs font-black rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Admin Data Migration & Seed Engine</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <span>Sync Embedded Mock Datasets to Supabase</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Read the hardcoded embedded bands (1,016+ acts) and venues (220+ rooms) from <code className="text-amber-300 font-mono">src/data/</code> and batch upsert them directly into Supabase <code className="text-emerald-300 font-mono">public.venues</code> and <code className="text-emerald-300 font-mono">public.bands</code> with deduplication. You can also export offline CSV backups for immediate download.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleSyncToSupabase}
              disabled={isSyncingSupabase}
              id="btn-sync-local-bands-venues-supabase"
              className={`px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm rounded-2xl transition-all shadow-lg flex items-center gap-2.5 cursor-pointer ${
                isSyncingSupabase ? "opacity-75 cursor-not-allowed animate-pulse" : ""
              }`}
            >
              <RefreshCw className={`w-4 h-4 text-slate-950 ${isSyncingSupabase ? "animate-spin" : ""}`} />
              <span>{isSyncingSupabase ? "Syncing..." : "Sync Local Bands & Venues to Supabase"}</span>
            </button>

            <button
              type="button"
              onClick={handleExportOfflineCSVs}
              id="btn-export-embedded-csv"
              className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-black text-xs sm:text-sm rounded-2xl transition-all shadow-md flex items-center gap-2.5 cursor-pointer"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>Export Embedded Bands & Venues as CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Music Calendar Crawler & Ingestion Engine */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 border border-amber-500/40 rounded-3xl p-6 sm:p-7 shadow-xl text-white relative overflow-hidden" id="live-music-calendar-crawler-card">
        {/* Glow accent */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-black rounded-full">
                <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span>Live Music Calendar Crawler &amp; Ingestion Engine</span>
              </span>

              {/* Status Badge */}
              {calendarSyncStatus.isRecommended ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-400/20 text-amber-300 border border-amber-400/30 text-xs font-black rounded-full">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  <span>Sync Recommended</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-black rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Up to Date</span>
                </span>
              )}
            </div>

            <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <span>Automated 30-Day Club Calendar Ingestion</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Crawls verified Pacific Northwest and regional music room calendars, parses concert lineups and Schema.org event feeds, extracts performing artists and dates, and registers newly touring acts straight into the database.
            </p>

            {/* Timestamps & Info Row */}
            <div className="flex items-center gap-4 sm:gap-6 pt-1 text-xs text-slate-300 flex-wrap">
              <div className="flex items-center gap-1.5 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-800">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-400">Last Synced:</span>
                <strong className="text-white font-mono">{calendarSyncStatus.lastSyncDateText}</strong>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-800">
                <CalendarCheck className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-slate-400">Next Recommended Run:</span>
                <strong className="text-amber-300 font-mono">{calendarSyncStatus.nextRecommendedDateText}</strong>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleRunCalendarIngest}
              disabled={isIngestingCalendar}
              id="btn-run-calendar-ingest"
              className={`px-5 py-3.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs sm:text-sm rounded-2xl transition-all shadow-xl flex items-center justify-center gap-2.5 cursor-pointer active:scale-95 ${
                isIngestingCalendar ? "opacity-85 cursor-not-allowed" : "hover:scale-[1.02]"
              }`}
              title="Crawl verified live music venue calendars across Lower 48 states to ingest new touring artists"
            >
              {isIngestingCalendar ? (
                <>
                  <RefreshCw className="w-4 h-4 text-slate-950 animate-spin shrink-0" />
                  <span>Crawling Verified Club Calendars &amp; Extracting Lineups...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-slate-950 fill-slate-950 shrink-0" />
                  <span>⚡ Run 30-Day Calendar Ingest (Venues &amp; Bands)</span>
                </>
              )}
            </button>

            {calendarSummary && (
              <button
                type="button"
                onClick={() => setShowCalendarSummaryModal(true)}
                className="px-4 py-3.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 font-black text-xs rounded-2xl transition-colors cursor-pointer text-center"
              >
                View Last Run Report
              </button>
            )}
          </div>
        </div>

        {/* Real-time Progress Bar */}
        {calendarIngestProgress && (
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center gap-3 text-xs text-amber-300 font-mono animate-in fade-in">
            <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>{calendarIngestProgress}</span>
          </div>
        )}
      </div>

      {/* Owner Module Navigation Tabs */}
      <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-2xs overflow-x-auto" id="owner-dashboard-tabs">
        <button
          type="button"
          onClick={() => setDashboardTab("analytics")}
          id="owner-tab-analytics"
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
            dashboardTab === "analytics"
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
          }`}
        >
          <BarChart3 className="w-4 h-4 text-indigo-400" />
          <span>1. Master Analytics & Subscribers ({subscribers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setDashboardTab("bands")}
          id="owner-tab-bands"
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
            dashboardTab === "bands"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
          }`}
        >
          <Music className="w-4 h-4 text-amber-300" />
          <span>2. Manage & Edit Bands ({actualBandsCount.toLocaleString()})</span>
        </button>

        <button
          type="button"
          onClick={() => setDashboardTab("venues")}
          id="owner-tab-venues"
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
            dashboardTab === "venues"
              ? "bg-amber-500 text-slate-950 shadow-sm"
              : "bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
          }`}
        >
          <Building className="w-4 h-4 text-slate-950" />
          <span>3. Manage & Edit Venues ({actualVenuesCount})</span>
        </button>
      </div>

      {dashboardTab === "bands" && (
        <AdminBandManager userEmail={currentAccount?.contactEmail} />
      )}

      {dashboardTab === "venues" && (
        <AdminVenueManager userEmail={currentAccount?.contactEmail} />
      )}

      {dashboardTab === "analytics" && (
        <div className="space-y-8" id="owner-analytics-view">
      {/* Live Data Source Status Strip (GA4 + Supabase) */}
      {(isLoadingMetrics || metricsError || (liveData && (liveData.sources.ga4.status !== "connected" || !liveData.sources.supabase.serviceRoleConfigured))) && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <Activity className={`w-4 h-4 shrink-0 mt-0.5 ${isLoadingMetrics ? "text-indigo-600 animate-spin" : metricsError ? "text-rose-600" : "text-amber-600"}`} />
            <div className="space-y-0.5">
              {isLoadingMetrics ? (
                <p className="font-bold text-slate-800">Fetching live Google Analytics 4 traffic and Supabase accounts...</p>
              ) : metricsError ? (
                <p className="font-bold text-rose-700">{metricsError}</p>
              ) : (
                <>
                  {liveData && liveData.sources.ga4.status !== "connected" && (
                    <p className="font-semibold text-slate-700">
                      <strong>GA4 Traffic:</strong> {liveData.sources.ga4.message}
                    </p>
                  )}
                  {liveData && !liveData.sources.supabase.serviceRoleConfigured && (
                    <p className="font-semibold text-slate-700">
                      <strong>Supabase Admin:</strong> Set <code className="font-mono bg-slate-200 px-1 rounded">SUPABASE_SERVICE_ROLE_KEY</code> on the server to include full <code className="font-mono bg-slate-200 px-1 rounded">auth.users</code> records alongside <code className="font-mono bg-slate-200 px-1 rounded">public.profiles</code>.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRefreshKey((k) => k + 1)}
            className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-700 shrink-0 cursor-pointer"
          >
            Retry / Refresh
          </button>
        </div>
      )}

      {/* Top 6 KPI Performance Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4" id="kpi-cards-grid">
        {/* Metric 1: Today's Visits (GA4 activeUsers) */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Visits Today</span>
            <Activity className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 tracking-tight">{todayMetric.visits.toLocaleString()}</p>
          <div className={`flex items-center gap-1 text-[11px] font-extrabold ${
            visitsGrowthPercent === null
              ? "text-slate-500"
              : visitsGrowthPercent >= 0
              ? "text-emerald-600"
              : "text-rose-600"
          }`}>
            <TrendingUp className="w-3 h-3" />
            <span>
              {visitsGrowthPercent === null
                ? `${yesterdayMetric.visits} yesterday`
                : `${visitsGrowthPercent >= 0 ? "+" : ""}${visitsGrowthPercent}% vs yesterday`}
            </span>
          </div>
        </div>

        {/* Metric 2: Today's Signups (Supabase Auth/Profiles) */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Signups Today</span>
            <Users className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 tracking-tight">{todayMetric.signups.toLocaleString()}</p>
          <p className="text-[11px] font-semibold text-slate-500">
            Conv. Rate: <strong className="text-slate-800">{todayMetric.conversionRate}%</strong>
          </p>
        </div>

        {/* Metric 3: Total Period Traffic (GA4) */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">{timeRangeDays}D Visits</span>
            <BarChart3 className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 tracking-tight">{totalVisitsPeriod.toLocaleString()}</p>
          <p className="text-[11px] font-semibold text-slate-500">
            Avg: <strong className="text-slate-800">{Math.round(totalVisitsPeriod / Math.max(1, timeRangeDays))}/day</strong>
          </p>
        </div>

        {/* Metric 4: Total Period Signups (Supabase) */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">{timeRangeDays}D Signups</span>
            <Award className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 tracking-tight">{totalSignupsPeriod.toLocaleString()}</p>
          <p className="text-[11px] font-semibold text-slate-500">
            Avg: <strong className="text-slate-800">{avgConversionRate}% rate</strong>
          </p>
        </div>

        {/* Metric 5: Active Paid Subscribers (Supabase) */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Paid Passes</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-700 tracking-tight">{paidSubscribersCount}</p>
          <p className="text-[11px] font-semibold text-slate-500">
            Active 30-day VIPs
          </p>
        </div>

        {/* Metric 6: Real MRR (Supabase Paid Passes * $9.99) */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Live MRR</span>
            <DollarSign className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 tracking-tight">${estimatedMRR.toFixed(2)}</p>
          <p className="text-[11px] font-semibold text-slate-500">
            @ $9.99/pass
          </p>
        </div>
      </div>

      {/* Main Graph Section: Daily Visits and New Account Signups Time Series */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 shadow-sm space-y-6" id="traffic-signups-chart-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Daily Site Visits & New Account Signups
              </h2>
              <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black px-2 py-0.5 rounded-full">
                Interactive Graph
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Correlates daily web traffic volumes with user registrations and member conversions.
            </p>
          </div>

          {/* Controls: Range selector & View toggles */}
          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode */}
            <div className="bg-slate-100 p-1 rounded-xl flex items-center text-xs font-bold text-slate-600 border border-slate-200/80">
              <button
                type="button"
                onClick={() => setChartViewMode("combined")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  chartViewMode === "combined" ? "bg-white text-slate-900 shadow-xs" : "hover:text-slate-900"
                }`}
              >
                Visits & Signups
              </button>
              <button
                type="button"
                onClick={() => setChartViewMode("visits")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  chartViewMode === "visits" ? "bg-white text-slate-900 shadow-xs" : "hover:text-slate-900"
                }`}
              >
                Visits Only
              </button>
              <button
                type="button"
                onClick={() => setChartViewMode("signups")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  chartViewMode === "signups" ? "bg-white text-slate-900 shadow-xs" : "hover:text-slate-900"
                }`}
              >
                Signups Only
              </button>
            </div>

            {/* Time range selector */}
            <div className="bg-slate-100 p-1 rounded-xl flex items-center text-xs font-bold text-slate-600 border border-slate-200/80">
              <button
                type="button"
                onClick={() => setTimeRangeDays(7)}
                className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                  timeRangeDays === 7 ? "bg-indigo-600 text-white shadow-xs" : "hover:text-slate-900"
                }`}
              >
                7 Days
              </button>
              <button
                type="button"
                onClick={() => setTimeRangeDays(14)}
                className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                  timeRangeDays === 14 ? "bg-indigo-600 text-white shadow-xs" : "hover:text-slate-900"
                }`}
              >
                14 Days
              </button>
              <button
                type="button"
                onClick={() => setTimeRangeDays(30)}
                className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                  timeRangeDays === 30 ? "bg-indigo-600 text-white shadow-xs" : "hover:text-slate-900"
                }`}
              >
                30 Days
              </button>
            </div>
          </div>
        </div>

        {/* The Recharts Graph */}
        <div className="h-[340px] sm:h-[400px] w-full" id="analytics-chart-viewport">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={displayedMetrics}
              margin={{ top: 20, right: 20, bottom: 20, left: 0 }}
            >
              <defs>
                {/* Gradient for Visits */}
                <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                </linearGradient>
                {/* Gradient for Signups */}
                <linearGradient id="colorSignups" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#d97706" stopOpacity={0.3} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              
              <XAxis 
                dataKey="label" 
                tickLine={false} 
                stroke="#94a3b8" 
                fontSize={11} 
                dy={8}
              />
              
              {/* Left YAxis: Visits */}
              <YAxis 
                yAxisId="left"
                stroke="#94a3b8" 
                fontSize={11} 
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => `${val}`}
              />

              {/* Right YAxis: Signups */}
              <YAxis 
                yAxisId="right" 
                orientation="right"
                stroke="#d97706" 
                fontSize={11} 
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => `${val}`}
              />

              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload as DailyMetric;
                    const yearStr = data.date ? data.date.slice(0, 4) : "";
                    return (
                      <div className="bg-slate-900 text-white p-3.5 rounded-2xl shadow-xl border border-slate-800 text-xs space-y-2 min-w-[205px]">
                        <p className="font-extrabold text-amber-300 border-b border-slate-800 pb-1 flex items-center justify-between gap-2">
                          <span>{data.label}{yearStr ? `, ${yearStr}` : ""}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{data.date}</span>
                        </p>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-indigo-300 font-medium flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-indigo-400" />
                              Active Users (GA4):
                            </span>
                            <strong className="font-bold text-white text-sm">{data.visits}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sky-300 font-medium flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-sky-400" />
                              Page Views (GA4):
                            </span>
                            <strong className="font-bold text-sky-200 text-sm">{data.pageViews ?? 0}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-amber-300 font-medium flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-amber-400" />
                              New Signups:
                            </span>
                            <strong className="font-bold text-amber-300 text-sm">+{data.signups}</strong>
                          </div>
                          <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[11px] text-slate-400">
                            <span>Conversion Rate:</span>
                            <strong className="text-emerald-400">{data.conversionRate}%</strong>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-500">
                            <span>Tour Plans Made:</span>
                            <span>{data.tourPlansCreated}</span>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />

              <Legend 
                verticalAlign="top" 
                align="right"
                wrapperStyle={{ paddingBottom: 15, fontSize: 12, fontWeight: 700 }}
              />

              {/* Area for Site Visits */}
              {(chartViewMode === "combined" || chartViewMode === "visits") && (
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="visits"
                  name="Site Visits per Day"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorVisits)"
                />
              )}

              {/* Bars for New Signups */}
              {(chartViewMode === "combined" || chartViewMode === "signups") && (
                <Bar
                  yAxisId="right"
                  dataKey="signups"
                  name="New Account Signups"
                  fill="#f59e0b"
                  radius={[6, 6, 0, 0]}
                  barSize={chartViewMode === "signups" ? 18 : 10}
                />
              )}

              {/* Line for Trend if combined */}
              {chartViewMode === "combined" && (
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="signups"
                  name="Signup Trend"
                  stroke="#b45309"
                  strokeWidth={2}
                  dot={false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Graph Bottom Insights summary (100% real GA4 + Supabase metrics) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 bg-slate-50/70 p-4 rounded-2xl">
          <div className="space-y-0.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Peak Traffic Day</span>
            <p className="text-sm font-extrabold text-slate-900">
              {peakTrafficInPeriod ? (
                <>
                  {peakTrafficInPeriod.label} &bull;{" "}
                  <span className="text-indigo-600">{peakTrafficInPeriod.visits.toLocaleString()} Visits</span>{" "}
                  (+{peakTrafficInPeriod.signups} Signups)
                </>
              ) : (
                <span className="text-slate-500">0 Visits recorded in this {timeRangeDays}-day window</span>
              )}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Visitor-to-Signup Ratio</span>
            <p className="text-sm font-extrabold text-emerald-700">
              {totalVisitsPeriod > 0 && totalSignupsPeriod > 0
                ? `1 out of every ${Math.max(1, Math.round(totalVisitsPeriod / totalSignupsPeriod))} visitors registers (${avgConversionRate}%)`
                : `${avgConversionRate}% (${totalSignupsPeriod} signups / ${totalVisitsPeriod} visits)`}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">GA4 Screen Page Views</span>
            <p className="text-sm font-extrabold text-amber-700">
              Today: {(todayMetric.pageViews ?? 0).toLocaleString()} &bull; {timeRangeDays}D: {totalPageViewsPeriod.toLocaleString()} views
            </p>
          </div>
        </div>
      </div>

      {/* Subscriber Email Hub & Broadcast Station */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 shadow-sm space-y-6" id="subscriber-email-hub">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Subscriber Directory & Email Outreach
              </h2>
              <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                {filteredSubscribers.length} Contacts
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Direct access to all registered bands, live music venues, and sound technician subscribers.
            </p>
          </div>

          {/* Action Links & Export tools */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLaunchGmail}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              id="btn-direct-email-all"
              title="Opens Gmail compose in a new tab with all filtered emails in BCC"
            >
              <Send className="w-3.5 h-3.5 text-white" />
              <span>Launch Email to Filtered List</span>
            </button>

            <button
              type="button"
              onClick={handleCopyEmails}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all border border-slate-200 flex items-center gap-1.5 cursor-pointer"
              id="btn-copy-all-emails"
            >
              {copiedEmails ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copied {filteredSubscribers.length} Emails!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-600" />
                  <span>Copy All Emails</span>
                </>
              )}
            </button>

            {(isOwnerLoggedIn || unlockSuccess) && (
              <button
                type="button"
                onClick={handleExportSubscribersExcel}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                id="btn-download-subscribers-excel"
                title="Download Excel spreadsheet of all subscribers - Restricted to littlerusty@gmail.com"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-white" />
                <span>Export All Subscribers (.xlsx)</span>
              </button>
            )}

            {(isOwnerLoggedIn || unlockSuccess) && (
              <button
                type="button"
                onClick={handleExportMasterContacts}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                id="btn-download-master-contacts-csv"
                title="Download updated CSV of all 2,557 master band and venue contacts with valid email addresses"
              >
                <Download className="w-3.5 h-3.5 text-white" />
                <span>Export All 2,557 Master Contacts (CSV)</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all border border-slate-200 flex items-center gap-1.5 cursor-pointer"
              id="btn-download-csv"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Quick Email Broadcast Composer Tool */}
        <div className="bg-gradient-to-br from-indigo-50/60 via-slate-50 to-amber-50/40 border border-indigo-100 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-indigo-950 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-indigo-600" />
              <span>Quick Broadcast Message Composer</span>
            </h3>
            <span className="text-[11px] text-slate-500 font-medium">
              Recipient emails automatically populated in <strong>BCC</strong> for privacy protection.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Subject Line
              </label>
              <input
                type="text"
                value={broadcastSubject}
                onChange={(e) => setBroadcastSubject(e.target.value)}
                className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Preset Email Template
              </label>
              <select
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "tour") {
                    setBroadcastSubject("GigLizard: Plan your next regional tour with AI Routing");
                    setBroadcastBody(`Hello Artists & Bookers,\n\nWe just launched the GigLizard Smart Tour Planner! You can now map out multi-city routes, estimate gas costs, and match indie venues in seconds.\n\nTry it free today:\nhttps://www.giglizard.us/tour\n\nBest,\nRusty (giglizard.us@gmail.com)`);
                  } else if (val === "renewal") {
                    setBroadcastSubject("GigLizard: 30-Day Venue All-Access Pass Renewal Notice");
                    setBroadcastBody(`Hi there,\n\nYour 30-Day Venue All-Access Pass is keeping your booking pipeline full! Renew or check upcoming gigs in your city here:\nhttps://www.giglizard.us/venues\n\nThanks for supporting independent live music!`);
                  } else if (val === "reviews") {
                    setBroadcastSubject("GigLizard: Rate and review venues & bands from your recent gigs");
                    setBroadcastBody(`Hey everyone,\n\nDid you play a killer show recently? Leave a 5-star review for the venue or artist on GigLizard to help other touring musicians navigate the road!\n\nLeave a review:\nhttps://www.giglizard.us/bands`);
                  }
                }}
                className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium text-slate-700"
              >
                <option value="tour">Template: AI Tour Routing Launch</option>
                <option value="renewal">Template: 30-Day Pass Renewal Reminder</option>
                <option value="reviews">Template: 5-Star Reviews Community Call</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Email Body Content
            </label>
            <textarea
              rows={3}
              value={broadcastBody}
              onChange={(e) => setBroadcastBody(e.target.value)}
              className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-slate-500">
              Sender will be: <strong className="text-slate-800">giglizard.us@gmail.com</strong>
            </span>
            <button
              type="button"
              onClick={handleLaunchGmail}
              className="py-2 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
              id="btn-send-broadcast"
              title="Opens Gmail compose in a new tab"
            >
              <Send className="w-3.5 h-3.5 text-amber-400" />
              <span>Send Broadcast</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchSubscriber}
              onChange={(e) => setSearchSubscriber(e.target.value)}
              placeholder="Search subscribers by name, email, or city..."
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setSubscriberFilter("all")}
              className={`px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
                subscriberFilter === "all" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All ({subscribers.length})
            </button>
            <button
              type="button"
              onClick={() => setSubscriberFilter("paid")}
              className={`px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
                subscriberFilter === "paid" ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              }`}
            >
              Verified Paid ({paidSubscribersCount})
            </button>
            <button
              type="button"
              onClick={() => setSubscriberFilter("free")}
              className={`px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
                subscriberFilter === "free" ? "bg-amber-600 text-white" : "bg-amber-50 text-amber-800 hover:bg-amber-100"
              }`}
            >
              Free Tier / Unpaid ({subscribers.filter(s => !s.isPaid).length})
            </button>
            <button
              type="button"
              onClick={() => setSubscriberFilter("bands")}
              className={`px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
                subscriberFilter === "bands" ? "bg-indigo-600 text-white" : "bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
              }`}
            >
              Bands ({subscribers.filter(s => s.type === "Band").length})
            </button>
            <button
              type="button"
              onClick={() => setSubscriberFilter("venues")}
              className={`px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
                subscriberFilter === "venues" ? "bg-purple-600 text-white" : "bg-purple-50 text-purple-800 hover:bg-purple-100"
              }`}
            >
              Venues ({subscribers.filter(s => s.type === "Venue").length})
            </button>
          </div>
        </div>

        {/* Security & Access Protection Notice */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 flex items-start gap-3 text-xs text-slate-600">
          <ShieldAlert className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold text-slate-800">Direct Contact Protection Policy Active:</span>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Band booking emails and official websites remain masked (<code className="font-mono bg-slate-200 px-1 py-0.5 rounded text-slate-700">--****</code>) for all Free Tier and unpaid accounts. Only users with an active paid subscription or the Platform Owner account have access to unmasked contact details.
            </p>
          </div>
        </div>

        {/* Subscriber Contacts Table */}
        <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto max-h-[420px]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                <tr className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4">Member / Organization</th>
                  <th className="py-3 px-4">Direct Email Link</th>
                  <th className="py-3 px-4">Account Role</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Payment & Access Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white font-medium text-slate-700">
                {filteredSubscribers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 px-4 text-center text-slate-500 text-xs">
                      {isLoadingMetrics
                        ? "Loading registered Supabase accounts..."
                        : "No registered Supabase users match the current filter."}
                    </td>
                  </tr>
                ) : filteredSubscribers.map((sub) => {
                  const isCopied = copiedSingleEmail === sub.contactEmail;
                  const isOwner = Boolean(sub.isOwner) || sub.contactEmail.trim().toLowerCase() === AUTHORIZED_OWNER_EMAIL.toLowerCase();

                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                          <span>{sub.name}</span>
                          {isOwner && (
                            <span className="bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-black px-1.5 py-0.2 rounded-md">
                              Owner
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {sub.signupDate ? `Joined ${sub.signupDate}` : "Registered in Supabase"}
                          {typeof sub.freeUnlocks === "number" && !sub.isPaid ? ` • ${sub.freeUnlocks} free unlocks left` : ""}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <a
                          href={`mailto:${sub.contactEmail}?subject=GigLizard Inquiry for ${encodeURIComponent(sub.name)}`}
                          className="font-mono text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1"
                        >
                          <Mail className="w-3 h-3 text-indigo-500" />
                          <span>{sub.contactEmail}</span>
                        </a>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          sub.type === "Band"
                            ? "bg-indigo-50 text-indigo-700 border border-indigo-200/60"
                            : sub.type === "Venue"
                            ? "bg-purple-50 text-purple-700 border border-purple-200/60"
                            : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}>
                          {sub.type === "Band" ? <Music className="w-3 h-3" /> : <Building className="w-3 h-3" />}
                          {sub.type}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1 text-slate-600">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>{sub.city || "Not set"}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {isOwner ? (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full text-[11px] font-black">
                            <Sparkles className="w-3 h-3 text-amber-600" />
                            <span>Owner (Perpetual VIP)</span>
                          </span>
                        ) : sub.isPaid ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full text-[11px] font-black">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Verified 30-Day Pass ($9.99)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 rounded-full text-[11px] font-medium">
                            <Lock className="w-3 h-3 text-slate-400" />
                            <span>Free Tier (Unpaid)</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(sub.contactEmail);
                              setCopiedSingleEmail(sub.contactEmail);
                              setTimeout(() => setCopiedSingleEmail(null), 2000);
                            }}
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800 transition-all cursor-pointer"
                            title="Copy email to clipboard"
                          >
                            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                          <a
                            href={`mailto:${sub.contactEmail}?subject=Direct Message from GigLizard`}
                            className="p-1.5 hover:bg-indigo-50 text-indigo-600 rounded-lg transition-all"
                            title="Open in mail client"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Other Important Success Metrics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="growth-success-metrics-grid">
        {/* Module 1: Core Feature Utilization */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Compass className="w-4 h-4 text-rose-600" />
              <span>Feature Engagement Engine</span>
            </h3>
            <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">Live Data</span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
              <span className="font-semibold text-slate-700 flex items-center gap-2">
                <Compass className="w-4 h-4 text-rose-500" />
                AI Tour Plans Generated
              </span>
              <strong className="text-slate-900 font-extrabold text-sm">{actualFeatureStats.tourPlans} Routes</strong>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
              <span className="font-semibold text-slate-700 flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-500" />
                Concert Posters Designed
              </span>
              <strong className="text-slate-900 font-extrabold text-sm">{actualFeatureStats.posters} Posters</strong>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
              <span className="font-semibold text-slate-700 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-orange-500" />
                Stage Plots & Tech Riders
              </span>
              <strong className="text-slate-900 font-extrabold text-sm">{actualFeatureStats.plots} Plots</strong>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
              <span className="font-semibold text-slate-700 flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                5-Star Community Reviews
              </span>
              <strong className="text-amber-700 font-extrabold text-sm">{actualReviewsStats.count} Reviews ({actualReviewsStats.avg}★)</strong>
            </div>
          </div>
        </div>

        {/* Module 2: Top Music Cities Hubs */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-indigo-600" />
              <span>Top Music Hub Markets</span>
            </h3>
            <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">Directory Distribution</span>
          </div>

          <div className="space-y-2.5 text-xs">
            {actualTopMusicHubs.map((hub) => (
              <div key={hub.name} className="space-y-1">
                <div className="flex justify-between font-bold text-slate-800">
                  <span>{hub.rank}. {hub.name}</span>
                  <span>{hub.percent}% ({hub.count} artists/venues)</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${Math.min(100, hub.percent * 2)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Module 3: Security & Anti-Bot Defense Stats */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Security & Contact Protection</span>
            </h3>
            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">Active Shield</span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 bg-emerald-50/60 border border-emerald-200/60 rounded-2xl space-y-1">
              <div className="flex justify-between font-bold text-emerald-900">
                <span>Malicious Scrapers Blocked:</span>
                <span className="text-emerald-700 font-extrabold">
                  {(liveData?.security?.blockedScrapers ?? 0).toLocaleString()} Deflections
                </span>
              </div>
              <p className="text-[10px] text-emerald-700">
                Live server counter of automated scrapers blocked since current server boot.
              </p>
            </div>

            <div className="p-3 bg-amber-50/60 border border-amber-200/60 rounded-2xl space-y-1">
              <div className="flex justify-between font-bold text-amber-900">
                <span>Honeypot Trap Triggers:</span>
                <span className="text-amber-700 font-extrabold">
                  {(liveData?.security?.honeypotTriggers ?? 0).toLocaleString()} Bot Traps
                </span>
              </div>
              <p className="text-[10px] text-amber-700">
                Live server counter of requests caught by the hidden scraper honeypot endpoint.
              </p>
            </div>

            <div className="p-3 bg-blue-50/60 border border-blue-200/60 rounded-2xl space-y-1">
              <div className="flex justify-between font-bold text-blue-900">
                <span>Rate-Limit Interventions:</span>
                <span className="text-blue-700 font-extrabold">
                  {(liveData?.security?.rateLimitHits ?? 0).toLocaleString()} Throttled
                </span>
              </div>
              <p className="text-[10px] text-blue-700">
                Live server counter of excessive API requests throttled by the sliding window limiter.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Strategic Growth Recommendations for littlerusty@gmail.com */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-indigo-900/50 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
            Actionable Growth Recommendations for GigLizard
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2">
            <div className="font-extrabold text-amber-300 flex items-center gap-1.5">
              <span>1. I-5 Corridor Tour Marketing</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Seattle → Portland → San Francisco represents 48% of all planned tour routes. Recommend running targeted outreach to indie clubs in Eugene and Sacramento to complete the tour circuit.
            </p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2">
            <div className="font-extrabold text-indigo-300 flex items-center gap-1.5">
              <span>2. 30-Day Pass Conversion Booster</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Venues searching the Band Directory click &quot;Renew 30-Day Pass&quot; most frequently on Thursday mornings when filling weekend cancellations. Consider a Thursday email blast.
            </p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2">
            <div className="font-extrabold text-emerald-300 flex items-center gap-1.5">
              <span>3. Merch & Print Bundles</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Posters designed in the app have high conversion to print orders when bundled with 11&quot;x17&quot; flyers and 4.25&quot;x5.5&quot; handbills for street promo teams.
            </p>
          </div>
        </div>
      </div>
      </div>
      )}
      {/* Export Directory Modal (Excel .xlsx with Bands & Venues tabs, or PDF) */}
      <ExportDirectoryModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        bands={allBands}
        venues={allVenues}
        userEmail={currentAccount?.contactEmail || ""}
      />

      {/* 30-Day Regional Calendar Ingestion Summary Modal */}
      <CalendarIngestModal
        isOpen={showCalendarSummaryModal}
        onClose={() => setShowCalendarSummaryModal(false)}
        summary={calendarSummary}
        onNavigateToBands={() => {
          setShowCalendarSummaryModal(false);
          setDashboardTab("bands");
        }}
      />
    </div>
  );
}
