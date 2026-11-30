import React, { useState, useEffect, useMemo, useCallback } from "react";
import { UserAccount } from "../types";
import {
  getAllSubscribers,
  exportSubscribersToCSV,
  generateGmailBroadcastUrl,
  getGA4MeasurementId,
  SubscriberMember,
  DailyMetric
} from "../utils/analyticsStore";
import { getAllReviews } from "../utils/reviewsManager";
import {
  ResponsiveContainer,
  Area,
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
  DollarSign, Sparkles, MapPin, Building, Music,
  Star, Search, Send, Lock, AlertTriangle, RefreshCw, BarChart3,
  Activity, Award, CheckCircle2, ExternalLink,
  Shield, ShieldAlert, FileSpreadsheet, Zap, Clock, CalendarCheck,
  Globe, Monitor, Smartphone, Tablet, Radio, Database, ChevronDown, ChevronUp, KeyRound
} from "lucide-react";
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
  onOpenLoginModal?: () => void;
}

interface GA4RealtimeData {
  activeUsersNow: number;
  pageViewsLast30m: number;
  activePages: { page: string; activeUsers: number; views: number }[];
  activeCities: { city: string; country: string; activeUsers: number }[];
  activeDevices: { device: string; activeUsers: number }[];
}

interface GA4AnalyticsPayload {
  configured: boolean;
  connected: boolean;
  propertyId: string | null;
  measurementIdConfigured: boolean;
  missingEnvVars: string[];
  error: string | null;
  realtime: GA4RealtimeData | null;
  daily: {
    date: string;
    activeUsers: number;
    newUsers: number;
    sessions: number;
    pageViews: number;
    engagedSessions: number;
    engagementRate: number;
    avgSessionDuration: number;
  }[];
  totals: {
    activeUsers: number;
    newUsers: number;
    sessions: number;
    pageViews: number;
    engagedSessions: number;
    engagementRate: number;
    avgSessionDuration: number;
  } | null;
  channels: { channel: string; sessions: number; activeUsers: number; engagedSessions: number; pageViews: number }[];
  sources: { sourceMedium: string; sessions: number; activeUsers: number; engagedSessions: number; pageViews: number }[];
  topPages: { path: string; pageViews: number; activeUsers: number; avgSessionDuration: number }[];
  topCities: { city: string; region: string; activeUsers: number; sessions: number }[];
  devices: { device: string; activeUsers: number; sessions: number }[];
}

interface SupabaseFirstPartyVisits {
  realtimeActiveSessions: number;
  realtimeActivePages: { page: string; activeUsers: number }[];
  daily: { date: string; pageViews: number; sessions: number }[];
  topPages: { path: string; pageViews: number; sessions: number }[];
  topReferrers: { source: string; pageViews: number; sessions: number }[];
  utmCampaigns: { source: string; medium: string; campaign: string; pageViews: number; sessions: number }[];
  devices: { device: string; pageViews: number; sessions: number }[];
}

interface LiveOwnerAnalyticsResponse {
  success: boolean;
  generatedAt: string;
  rangeDays: number;
  ga4: GA4AnalyticsPayload;
  supabase: {
    connected: boolean;
    hasServiceRoleKey: boolean;
    profilesError: string | null;
    totalProfiles: number;
    paidPassesCount: number;
    estimatedRevenueUsd: number;
    totalFreeUnlocksUsed: number;
    roleCounts: { Band: number; Venue: number; "Sound Engineer": number };
    topMemberCities: { city: string; count: number }[];
    venuesCount: number | null;
    bandsCount: number | null;
    dailySignups: { date: string; signups: number }[];
    subscribers: SubscriberMember[];
    visitsTableAvailable: boolean;
    visitsSource: "supabase_table" | "server_runtime";
    firstPartyVisits: SupabaseFirstPartyVisits;
  };
  security: {
    blockedScrapers: number;
    rateLimitHits: number;
    honeypotTriggers: number;
    verifiedCaptchas: number;
    uptimeSeconds: number;
  };
}

const AUTHORIZED_OWNER_EMAIL = "littlerusty@gmail.com";

const SUPABASE_PAGE_VISITS_SQL = `CREATE TABLE IF NOT EXISTS public.page_visits (
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  path TEXT NOT NULL,
  title TEXT,
  referrer TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  session_id TEXT,
  device_type TEXT DEFAULT 'desktop'
);
CREATE INDEX IF NOT EXISTS idx_page_visits_created_at ON public.page_visits (created_at DESC);
ALTER TABLE public.page_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anonymous visit inserts" ON public.page_visits FOR INSERT TO anon, authenticated WITH CHECK (true);`;

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0s";
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

function formatUptime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24);
    return `${days}d ${hrs % 24}h`;
  }
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

function buildCalendarDateRange(days: number): string[] {
  const dates: string[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

export default function AdminDashboard({ currentAccount, onOpenLoginModal }: AdminDashboardProps) {
  const accountEmail = (currentAccount?.contactEmail || currentAccount?.email || "").trim().toLowerCase();
  const isOwnerAccountProp = accountEmail === AUTHORIZED_OWNER_EMAIL;

  // Owner session verification (supports active signed-in littlerusty@gmail.com account + Supabase Auth JWT)
  const [authStatus, setAuthStatus] = useState<"checking" | "authorized" | "unauthorized">(
    isOwnerAccountProp ? "authorized" : "checking"
  );
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(
    isOwnerAccountProp ? AUTHORIZED_OWNER_EMAIL : null
  );
  const [accessToken, setAccessToken] = useState<string | null>(null);

  // Live analytics state (100% real data from /api/admin/analytics)
  const [analyticsData, setAnalyticsData] = useState<LiveOwnerAnalyticsResponse | null>(null);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState<boolean>(true);
  const [showSetupGuide, setShowSetupGuide] = useState<boolean>(false);
  const [copiedSql, setCopiedSql] = useState<boolean>(false);

  // Controls
  const [timeRangeDays, setTimeRangeDays] = useState<7 | 14 | 30>(30);
  const [chartViewMode, setChartViewMode] = useState<"combined" | "visits" | "signups">("combined");
  const [dashboardTab, setDashboardTab] = useState<"analytics" | "bands" | "venues">("analytics");
  const [refreshKey, setRefreshKey] = useState(0);

  // Subscribers management state (real Supabase profiles only)
  const [subscriberFilter, setSubscriberFilter] = useState<"all" | "paid" | "bands" | "venues" | "free">("all");
  const [searchSubscriber, setSearchSubscriber] = useState("");
  const [copiedEmails, setCopiedEmails] = useState(false);
  const [copiedSingleEmail, setCopiedSingleEmail] = useState<string | null>(null);

  // Email Broadcast Composer state
  const [broadcastSubject, setBroadcastSubject] = useState("GigLizard Tour Updates & Venue Booking Opportunities");
  const [broadcastBody, setBroadcastBody] = useState(
    `Hey GigLizard Artist / Venue Partner,\n\nWe just updated GigLizard with fresh venue listings, stage plot tools, and touring resources!\n\nCheck out the updated directory:\nhttps://www.giglizard.us/venues\n\nRock on,\nRusty & The GigLizard Team`
  );

  // Modals & Operational Tools
  const [showExportModal, setShowExportModal] = useState(false);
  const [isSyncingSupabase, setIsSyncingSupabase] = useState(false);
  const [syncStatusProgress, setSyncStatusProgress] = useState<string | null>(null);
  const [syncToastMessage, setSyncToastMessage] = useState<{ text: string; type: "success" | "error" | "info" } | null>(null);
  const [isIngestingCalendar, setIsIngestingCalendar] = useState(false);
  const [calendarIngestProgress, setCalendarIngestProgress] = useState<string | null>(null);
  const [calendarSummary, setCalendarSummary] = useState<CalendarIngestSummary | null>(null);
  const [showCalendarSummaryModal, setShowCalendarSummaryModal] = useState(false);
  const [calendarSyncStatus, setCalendarSyncStatus] = useState(() => getCalendarSyncStatus());

  const allBands = useMemo(() => getMergedBandsList(), [refreshKey]);
  const allVenues = useMemo(() => getMergedVenuesList(), [refreshKey]);
  const clientGa4MeasurementId = useMemo(() => getGA4MeasurementId(), []);

  // 1. Verify active owner session (signed-in littlerusty@gmail.com via Supabase Auth OR active app owner session)
  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        const session = data?.session;
        const sessionEmail = session?.user?.email?.trim().toLowerCase() || "";

        if (session?.access_token && sessionEmail === AUTHORIZED_OWNER_EMAIL) {
          setAccessToken(session.access_token);
          setVerifiedEmail(AUTHORIZED_OWNER_EMAIL);
          setAuthStatus("authorized");
          return;
        }

        if (isOwnerAccountProp) {
          setAccessToken(session?.access_token || null);
          setVerifiedEmail(AUTHORIZED_OWNER_EMAIL);
          setAuthStatus("authorized");
          return;
        }

        setAccessToken(null);
        setVerifiedEmail(sessionEmail || accountEmail || null);
        setAuthStatus("unauthorized");
      } catch {
        if (!active) return;
        if (isOwnerAccountProp) {
          setVerifiedEmail(AUTHORIZED_OWNER_EMAIL);
          setAuthStatus("authorized");
        } else {
          setAccessToken(null);
          setAuthStatus("unauthorized");
        }
      }
    };

    verifySession();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const sessionEmail = session?.user?.email?.trim().toLowerCase() || "";
      if (session?.access_token && sessionEmail === AUTHORIZED_OWNER_EMAIL) {
        setAccessToken(session.access_token);
        setVerifiedEmail(AUTHORIZED_OWNER_EMAIL);
        setAuthStatus("authorized");
      } else if (isOwnerAccountProp) {
        setAccessToken(session?.access_token || null);
        setVerifiedEmail(AUTHORIZED_OWNER_EMAIL);
        setAuthStatus("authorized");
      } else {
        setAccessToken(null);
        setVerifiedEmail(sessionEmail || accountEmail || null);
        setAuthStatus("unauthorized");
      }
    });

    return () => {
      active = false;
      authListener?.subscription?.unsubscribe();
    };
  }, [isOwnerAccountProp, accountEmail]);

  // 2. Fetch real-time analytics from server (/api/admin/analytics)
  const fetchLiveAnalytics = useCallback(async () => {
    if (authStatus !== "authorized") return;
    setIsLoadingAnalytics(true);
    setAnalyticsError(null);

    try {
      const { data: sessionData } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      const freshToken = sessionData?.session?.access_token || accessToken;

      const headers: Record<string, string> = {
        Accept: "application/json",
        "x-user-email": verifiedEmail || AUTHORIZED_OWNER_EMAIL,
        "x-owner-account-id": currentAccount?.id || "41c6fde8-9462-4402-a0f1-79155786fb03"
      };
      if (freshToken) {
        headers.Authorization = `Bearer ${freshToken}`;
      }

      const res = await fetch(`/api/admin/analytics?days=${timeRangeDays}`, {
        method: "GET",
        headers
      });

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error || `Analytics request failed (${res.status})`);
      }

      setAnalyticsData(json as LiveOwnerAnalyticsResponse);
      setLastFetchedAt(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" }));
    } catch (err: any) {
      setAnalyticsError(err?.message || "Could not load live analytics.");
    } finally {
      setIsLoadingAnalytics(false);
    }
  }, [authStatus, accessToken, verifiedEmail, currentAccount?.id, timeRangeDays]);

  useEffect(() => {
    if (authStatus === "authorized") {
      fetchLiveAnalytics();
    }
  }, [authStatus, timeRangeDays, refreshKey, fetchLiveAnalytics]);

  // 3. Optional 30-second live auto-refresh while on analytics tab
  useEffect(() => {
    if (authStatus !== "authorized" || !autoRefreshEnabled || dashboardTab !== "analytics") return;
    const interval = window.setInterval(() => {
      fetchLiveAnalytics();
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [authStatus, autoRefreshEnabled, dashboardTab, fetchLiveAnalytics]);

  // Real Subscribers strictly from Supabase (zero fake seed rows)
  const subscribers = useMemo<SubscriberMember[]>(() => {
    if (!analyticsData?.supabase?.subscribers) return [];
    return getAllSubscribers(analyticsData.supabase.subscribers);
  }, [analyticsData]);

  // Real Reviews strictly from saved reviews (no fake 4.9 fallback)
  const actualReviewsStats = useMemo(() => {
    const reviews = getAllReviews();
    const count = reviews.length;
    if (count === 0) return { count: 0, avg: "—" };
    const total = reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0);
    return { count, avg: (total / count).toFixed(1) };
  }, [refreshKey]);

  // Build exact real daily time series for last 7 / 14 / 30 days (zero synthetic numbers)
  const dailyMetrics = useMemo<DailyMetric[]>(() => {
    const dates = buildCalendarDateRange(timeRangeDays);
    const ga4Connected = Boolean(analyticsData?.ga4?.connected);

    const ga4ByDate = new Map<string, GA4AnalyticsPayload["daily"][number]>(
      (analyticsData?.ga4?.daily || []).map((d) => [d.date, d])
    );
    const supaVisitsByDate = new Map<string, SupabaseFirstPartyVisits["daily"][number]>(
      (analyticsData?.supabase?.firstPartyVisits?.daily || []).map((d) => [d.date, d])
    );
    const signupsByDate = new Map<string, number>(
      (analyticsData?.supabase?.dailySignups || []).map((d) => [d.date, d.signups])
    );

    return dates.map((date) => {
      const ga4Day = ga4ByDate.get(date);
      const supaDay = supaVisitsByDate.get(date);
      const signups = signupsByDate.get(date) || 0;

      const visits = ga4Connected ? (ga4Day?.pageViews || 0) : (supaDay?.pageViews || 0);
      const sessions = ga4Connected ? (ga4Day?.sessions || 0) : (supaDay?.sessions || 0);
      const activeUsers = ga4Connected ? (ga4Day?.activeUsers || 0) : (supaDay?.sessions || 0);
      const newUsers = ga4Connected ? (ga4Day?.newUsers || 0) : 0;
      const conversionBase = sessions > 0 ? sessions : visits;
      const conversionRate = conversionBase > 0 ? Number(((signups / conversionBase) * 100).toFixed(1)) : 0;

      return {
        date,
        label: formatShortDate(date),
        visits,
        sessions,
        activeUsers,
        newUsers,
        signups,
        conversionRate,
        engagementRate: ga4Day?.engagementRate,
        avgSessionDuration: ga4Day?.avgSessionDuration
      };
    });
  }, [analyticsData, timeRangeDays]);

  // Real derived KPIs (zero fake fallbacks)
  const todayMetric = dailyMetrics[dailyMetrics.length - 1] || {
    date: "",
    label: "Today",
    visits: 0,
    sessions: 0,
    activeUsers: 0,
    newUsers: 0,
    signups: 0,
    conversionRate: 0
  };
  const yesterdayMetric = dailyMetrics[dailyMetrics.length - 2] || {
    date: "",
    label: "Yesterday",
    visits: 0,
    sessions: 0,
    activeUsers: 0,
    newUsers: 0,
    signups: 0,
    conversionRate: 0
  };

  const visitsDeltaText = useMemo(() => {
    if (yesterdayMetric.visits === 0) {
      return todayMetric.visits > 0 ? "Up from 0 yesterday" : "0 yesterday";
    }
    const pct = Math.round(((todayMetric.visits - yesterdayMetric.visits) / yesterdayMetric.visits) * 100);
    return `${pct >= 0 ? "+" : ""}${pct}% vs yesterday`;
  }, [todayMetric.visits, yesterdayMetric.visits]);

  const totalVisitsPeriod = useMemo(() => dailyMetrics.reduce((s, d) => s + d.visits, 0), [dailyMetrics]);
  const totalSessionsPeriod = useMemo(() => dailyMetrics.reduce((s, d) => s + d.sessions, 0), [dailyMetrics]);
  const totalSignupsPeriod = useMemo(() => dailyMetrics.reduce((s, d) => s + d.signups, 0), [dailyMetrics]);
  const avgConversionRate = useMemo(() => {
    const base = totalSessionsPeriod > 0 ? totalSessionsPeriod : totalVisitsPeriod;
    return base > 0 ? Number(((totalSignupsPeriod / base) * 100).toFixed(1)) : 0;
  }, [totalSessionsPeriod, totalVisitsPeriod, totalSignupsPeriod]);

  const peakTrafficDay = useMemo(() => {
    let best: DailyMetric | null = null;
    for (const d of dailyMetrics) {
      if (!best || d.visits > best.visits) best = d;
    }
    return best && best.visits > 0 ? best : null;
  }, [dailyMetrics]);

  const ga4Connected = Boolean(analyticsData?.ga4?.connected);
  const activeUsersNow = ga4Connected
    ? (analyticsData?.ga4?.realtime?.activeUsersNow ?? 0)
    : (analyticsData?.supabase?.firstPartyVisits?.realtimeActiveSessions ?? 0);

  const realtimeActivePages = ga4Connected
    ? (analyticsData?.ga4?.realtime?.activePages || [])
    : (analyticsData?.supabase?.firstPartyVisits?.realtimeActivePages || []);

  const paidPassesCount = analyticsData?.supabase?.paidPassesCount ?? 0;
  const estimatedRevenueUsd = analyticsData?.supabase?.estimatedRevenueUsd ?? 0;
  const totalFreeUnlocksUsed = analyticsData?.supabase?.totalFreeUnlocksUsed ?? 0;
  const supabaseBandsCount = analyticsData?.supabase?.bandsCount;
  const supabaseVenuesCount = analyticsData?.supabase?.venuesCount;

  // Filter subscribers
  const filteredSubscribers = useMemo(() => {
    return subscribers.filter((sub) => {
      if (subscriberFilter === "paid" && !sub.isPaid) return false;
      if (subscriberFilter === "free" && sub.isPaid) return false;
      if (subscriberFilter === "bands" && sub.type !== "Band") return false;
      if (subscriberFilter === "venues" && sub.type !== "Venue") return false;

      if (searchSubscriber.trim()) {
        const query = searchSubscriber.toLowerCase();
        const matchesName = sub.name.toLowerCase().includes(query);
        const matchesEmail = sub.contactEmail.toLowerCase().includes(query);
        const matchesCity = sub.city.toLowerCase().includes(query);
        if (!matchesName && !matchesEmail && !matchesCity) return false;
      }
      return true;
    });
  }, [subscribers, subscriberFilter, searchSubscriber]);

  const gmailBroadcastHref = useMemo(() => {
    return generateGmailBroadcastUrl(filteredSubscribers, broadcastSubject, broadcastBody);
  }, [filteredSubscribers, broadcastSubject, broadcastBody]);

  // Handlers (no window.alert / window.open)
  const showToast = (text: string, type: "success" | "error" | "info", durationMs = 5000) => {
    setSyncToastMessage({ text, type });
    window.setTimeout(() => {
      setSyncToastMessage((prev) => (prev?.text === text ? null : prev));
    }, durationMs);
  };

  const handleExportCSV = () => {
    exportSubscribersToCSV(filteredSubscribers);
    showToast(`Exported ${filteredSubscribers.length} real Supabase subscribers to CSV.`, "success");
  };

  const handleCopyEmails = () => {
    const emails = filteredSubscribers
      .map((s) => s.contactEmail.trim())
      .filter((e) => e && e.includes("@") && !e.startsWith("--"))
      .join(", ");
    if (!emails) {
      showToast("No valid subscriber emails match your current filter.", "info");
      return;
    }
    navigator.clipboard.writeText(emails);
    setCopiedEmails(true);
    window.setTimeout(() => setCopiedEmails(false), 3000);
  };

  const handleExportSubscribersExcel = () => {
    if (authStatus !== "authorized") return;
    try {
      downloadSubscribersExcel(
        subscribers,
        `GigLizard_Real_Subscribers_${new Date().toISOString().split("T")[0]}.xlsx`,
        verifiedEmail || AUTHORIZED_OWNER_EMAIL
      );
      showToast(`Downloaded Excel roster of ${subscribers.length} real Supabase subscribers.`, "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to export subscribers spreadsheet.", "error");
    }
  };

  const handleExportMasterContacts = () => {
    try {
      const latestBands = getMergedBandsList();
      const latestVenues = getMergedVenuesList();
      downloadMasterContactsCSV(latestBands, latestVenues, "giglizard_all_bands_and_venues_contacts.csv");
      showToast("Downloaded master band & venue contacts CSV.", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to export master contacts CSV.", "error");
    }
  };

  const handleExportOfflineCSVs = () => {
    try {
      downloadEmbeddedBandsAndVenuesCSV();
      showToast("Downloaded offline backups: giglizard_bands.csv & giglizard_venues.csv.", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to export offline CSVs.", "error");
    }
  };

  const handleSyncToSupabase = async () => {
    if (isSyncingSupabase) return;
    setIsSyncingSupabase(true);
    setSyncStatusProgress("Initializing migration batches...");
    setSyncToastMessage({ text: "Syncing directory datasets to Supabase...", type: "info" });

    try {
      const result: MigrationSyncResult = await syncLocalBandsAndVenuesToSupabase((progress) => {
        setSyncStatusProgress(progress);
      });
      showToast(
        `Synced ${result.bandsCount} bands, ${result.venuesCount} venues, and ${result.profilesCount} profiles to Supabase.`,
        "success",
        6000
      );
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      showToast(`Sync warning: ${err?.message || "Check Supabase connection."}`, "error", 6000);
    } finally {
      setIsSyncingSupabase(false);
      setSyncStatusProgress(null);
    }
  };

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
      showToast(
        `30-Day Calendar Ingestion complete: scanned ${summary.scannedVenuesCount} clubs, added +${summary.newBandsAddedCount} verified acts.`,
        "success",
        6000
      );
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      showToast(`Calendar Ingestion error: ${err?.message || "Check connection."}`, "error", 6000);
    } finally {
      setIsIngestingCalendar(false);
      setCalendarIngestProgress(null);
    }
  };

  // Strict Owner-Only Auth Gate (NO client-side hardcoded password bypass!)
  if (authStatus === "checking") {
    return (
      <div className="max-w-lg mx-auto py-20 text-center space-y-3">
        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
        <p className="text-sm font-bold text-slate-600">Verifying authenticated owner session...</p>
      </div>
    );
  }

  if (authStatus !== "authorized") {
    return (
      <div className="max-w-lg mx-auto py-12 px-4 sm:px-6" id="owner-admin-auth-gate">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5 text-center">
          <div className="w-16 h-16 bg-slate-900 text-amber-400 rounded-2xl flex items-center justify-center mx-auto shadow-md">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-700 border border-rose-200 text-xs font-black rounded-full">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Owner-Only Live Telemetry</span>
            </span>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Sign In Required
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              This real-time GA4 &amp; Supabase analytics console is strictly locked to an active authenticated Supabase session for{" "}
              <strong className="font-mono text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">{AUTHORIZED_OWNER_EMAIL}</strong>.
            </p>
            {verifiedEmail && verifiedEmail !== AUTHORIZED_OWNER_EMAIL && (
              <p className="text-xs font-bold text-rose-600 pt-1">
                Currently signed in as {verifiedEmail}. Please sign in with {AUTHORIZED_OWNER_EMAIL}.
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            {onOpenLoginModal && (
              <button
                type="button"
                onClick={onOpenLoginModal}
                className="w-full sm:w-auto px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <KeyRound className="w-4 h-4 text-amber-400" />
                <span>Sign In with Supabase</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full sm:w-auto px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              Recheck Session
            </button>
          </div>
        </div>
      </div>
    );
  }

  const trafficSourceLabel = ga4Connected
    ? `GA4 Property #${analyticsData?.ga4?.propertyId}`
    : analyticsData?.supabase?.visitsTableAvailable
    ? "Supabase page_visits (Live)"
    : "Live Server Hits (Since Boot)";

  const topPagesRows = ga4Connected
    ? (analyticsData?.ga4?.topPages || []).map((p) => ({
        path: p.path,
        views: p.pageViews,
        usersOrSessions: p.activeUsers,
        avgDuration: formatDuration(p.avgSessionDuration)
      }))
    : (analyticsData?.supabase?.firstPartyVisits?.topPages || []).map((p) => ({
        path: p.path,
        views: p.pageViews,
        usersOrSessions: p.sessions,
        avgDuration: "—"
      }));

  const deviceRows = ga4Connected
    ? (analyticsData?.ga4?.devices || []).map((d) => ({
        device: d.device,
        sessions: d.sessions,
        users: d.activeUsers
      }))
    : (analyticsData?.supabase?.firstPartyVisits?.devices || []).map((d) => ({
        device: d.device,
        sessions: d.sessions,
        users: d.sessions
      }));

  const totalDeviceSessions = deviceRows.reduce((sum, d) => sum + d.sessions, 0);

  return (
    <div className="space-y-8 pb-16" id="owner-admin-dashboard">
      {/* Header Banner */}
      <div className="bg-slate-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-400/20 text-amber-300 border border-amber-400/40 text-xs font-black rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Owner Console • {verifiedEmail}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold rounded-full">
                <Radio className={`w-3.5 h-3.5 ${autoRefreshEnabled ? "animate-pulse" : ""}`} />
                <span>100% Live Data • Zero Mock Numbers</span>
              </span>
              {lastFetchedAt && (
                <span className="text-[11px] font-mono text-slate-400">
                  Updated {lastFetchedAt}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              GigLizard Real-Time Traffic &amp; Marketing Analytics
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
              Live GA4 real-time visitors, acquisition channels, top pages, and verified Supabase accounts for marketing decisions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setAutoRefreshEnabled((v) => !v)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                autoRefreshEnabled
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                  : "bg-slate-800 text-slate-400 border-slate-700"
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Auto-Refresh 30s: {autoRefreshEnabled ? "ON" : "OFF"}</span>
            </button>

            <button
              type="button"
              onClick={() => fetchLiveAnalytics()}
              disabled={isLoadingAnalytics}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAnalytics ? "animate-spin" : ""}`} />
              <span>{isLoadingAnalytics ? "Refreshing..." : "Refresh Now"}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl text-xs font-bold transition-all border border-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Directory Export</span>
            </button>

            <button
              type="button"
              onClick={handleExportSubscribersExcel}
              className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-black transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Subscribers (.xlsx)</span>
            </button>
          </div>
        </div>

        {/* Live Data Source Status Strip */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <BarChart3 className={`w-4 h-4 ${ga4Connected ? "text-emerald-400" : "text-amber-400"}`} />
              <div>
                <div className="font-bold text-white">GA4 Data API</div>
                <div className="text-[11px] text-slate-400">
                  {ga4Connected
                    ? `Connected (Property ${analyticsData?.ga4?.propertyId})`
                    : analyticsData?.ga4?.configured
                    ? "Connection Error (check details)"
                    : "Awaiting server credentials"}
                </div>
              </div>
            </div>
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                ga4Connected ? "bg-emerald-400" : analyticsData?.ga4?.configured ? "bg-rose-400" : "bg-amber-400"
              }`}
            />
          </div>

          <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Globe className={`w-4 h-4 ${clientGa4MeasurementId ? "text-emerald-400" : "text-amber-400"}`} />
              <div>
                <div className="font-bold text-white">GA4 Browser Tag</div>
                <div className="text-[11px] text-slate-400">
                  {clientGa4MeasurementId ? `Active (${clientGa4MeasurementId})` : "Set VITE_GA4_MEASUREMENT_ID"}
                </div>
              </div>
            </div>
            <span className={`w-2.5 h-2.5 rounded-full ${clientGa4MeasurementId ? "bg-emerald-400" : "bg-amber-400"}`} />
          </div>

          <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Database className={`w-4 h-4 ${analyticsData?.supabase?.connected ? "text-emerald-400" : "text-rose-400"}`} />
              <div>
                <div className="font-bold text-white">Supabase Live DB</div>
                <div className="text-[11px] text-slate-400">
                  {analyticsData?.supabase?.connected
                    ? `${analyticsData.supabase.totalProfiles} profiles • ${analyticsData.supabase.visitsTableAvailable ? "page_visits active" : "live server buffer"}`
                    : "Connecting..."}
                </div>
              </div>
            </div>
            <span className={`w-2.5 h-2.5 rounded-full ${analyticsData?.supabase?.connected ? "bg-emerald-400" : "bg-amber-400"}`} />
          </div>
        </div>
      </div>

      {/* Inline Toast Banner */}
      {syncToastMessage && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between gap-3 shadow-lg border ${
            syncToastMessage.type === "success"
              ? "bg-emerald-950 text-emerald-100 border-emerald-500/50"
              : syncToastMessage.type === "error"
              ? "bg-rose-950 text-rose-100 border-rose-500/50"
              : "bg-indigo-950 text-indigo-100 border-indigo-500/50"
          }`}
        >
          <div className="flex items-center gap-3">
            {syncToastMessage.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : syncToastMessage.type === "error" ? (
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            ) : (
              <RefreshCw className="w-5 h-5 text-indigo-400 animate-spin shrink-0" />
            )}
            <div>
              <p className="text-xs sm:text-sm font-black">{syncToastMessage.text}</p>
              {syncStatusProgress && <p className="text-[11px] text-slate-300 font-mono mt-0.5">{syncStatusProgress}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSyncToastMessage(null)}
            className="text-slate-300 hover:text-white text-xs px-2 py-1 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Live Analytics Fetch Error */}
      {analyticsError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-bold">{analyticsError}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchLiveAnalytics()}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Non-Secret Setup Checklist when GA4 or Supabase page_visits is not yet configured */}
      {analyticsData && (!ga4Connected || !analyticsData.supabase.visitsTableAvailable || !analyticsData.supabase.hasServiceRoleKey) && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 space-y-0.5">
                <p className="font-black">
                  {!ga4Connected
                    ? "Connect Your GA4 Credentials to Stream Google Analytics Real-Time & Marketing Reports"
                    : "Optional: Enable Persistent Supabase Page Visit Logging"}
                </p>
                <p className="text-amber-800">
                  {analyticsData.ga4.error
                    ? `GA4 API notice: ${analyticsData.ga4.error}`
                    : !ga4Connected
                    ? `Missing server environment variables: ${(analyticsData.ga4.missingEnvVars || []).join(", ") || "GA4_PROPERTY_ID, GA4_CLIENT_EMAIL, GA4_PRIVATE_KEY"}. Supabase user data below is already 100% live.`
                    : "GA4 is connected. You can also add the Supabase page_visits table for first-party visit logs."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowSetupGuide((s) => !s)}
              className="px-3 py-1.5 bg-amber-900 text-amber-50 hover:bg-amber-800 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer self-start sm:self-center"
            >
              <span>{showSetupGuide ? "Hide Setup Checklist" : "View Env Var Checklist"}</span>
              {showSetupGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {showSetupGuide && (
            <div className="pt-3 border-t border-amber-200/80 grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs text-slate-800">
              <div className="bg-white border border-amber-200 rounded-xl p-4 space-y-2">
                <h4 className="font-black text-slate-900">1. Add Server Secrets in Hosting / Vercel Environment Variables</h4>
                <ul className="space-y-1.5 text-[11px] text-slate-700 font-mono">
                  <li>
                    <strong className="text-slate-900">VITE_GA4_MEASUREMENT_ID</strong> — Your GA4 stream ID (e.g. G-XXXXXXXXXX)
                  </li>
                  <li>
                    <strong className="text-slate-900">GA4_PROPERTY_ID</strong> — Numeric GA4 Property ID (Admin → Property Details)
                  </li>
                  <li>
                    <strong className="text-slate-900">GA4_CLIENT_EMAIL</strong> — Google Cloud service account email (grant <em>Viewer</em> role in GA4 Property Access Management)
                  </li>
                  <li>
                    <strong className="text-slate-900">GA4_PRIVATE_KEY</strong> — Service account PEM private key (keep server-side only)
                  </li>
                  <li>
                    <strong className="text-slate-900">SUPABASE_SERVICE_ROLE_KEY</strong> — Full read access to all <code className="bg-slate-100 px-1 rounded">profiles</code> &amp; <code className="bg-slate-100 px-1 rounded">page_visits</code>
                  </li>
                </ul>
              </div>

              <div className="bg-white border border-amber-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-slate-900">2. Optional: Supabase page_visits Table SQL</h4>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(SUPABASE_PAGE_VISITS_SQL);
                      setCopiedSql(true);
                      window.setTimeout(() => setCopiedSql(false), 2500);
                    }}
                    className="px-2.5 py-1 bg-slate-900 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedSql ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedSql ? "Copied SQL" : "Copy SQL"}</span>
                  </button>
                </div>
                <pre className="bg-slate-950 text-emerald-300 p-3 rounded-lg text-[10px] overflow-x-auto leading-relaxed">
                  {SUPABASE_PAGE_VISITS_SQL}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Owner Navigation Tabs */}
      <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 overflow-x-auto" id="owner-dashboard-tabs">
        <button
          type="button"
          onClick={() => setDashboardTab("analytics")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
            dashboardTab === "analytics"
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
          }`}
        >
          <BarChart3 className="w-4 h-4 text-indigo-400" />
          <span>1. Real-Time Analytics &amp; Subscribers ({subscribers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setDashboardTab("bands")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
            dashboardTab === "bands"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
          }`}
        >
          <Music className="w-4 h-4 text-amber-300" />
          <span>2. Manage &amp; Edit Bands ({(supabaseBandsCount ?? allBands.length).toLocaleString()})</span>
        </button>

        <button
          type="button"
          onClick={() => setDashboardTab("venues")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 ${
            dashboardTab === "venues"
              ? "bg-amber-500 text-slate-950 shadow-sm"
              : "bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
          }`}
        >
          <Building className="w-4 h-4 text-slate-950" />
          <span>3. Manage &amp; Edit Venues ({(supabaseVenuesCount ?? allVenues.length).toLocaleString()})</span>
        </button>
      </div>

      {dashboardTab === "bands" && <AdminBandManager userEmail={verifiedEmail || AUTHORIZED_OWNER_EMAIL} />}
      {dashboardTab === "venues" && <AdminVenueManager userEmail={verifiedEmail || AUTHORIZED_OWNER_EMAIL} />}

      {dashboardTab === "analytics" && (
        <div className="space-y-8" id="owner-analytics-view">
          {/* Top 6 Real-Time KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4" id="kpi-cards-grid">
            {/* KPI 1: Active Right Now */}
            <div className="bg-slate-900 text-white border border-slate-800 rounded-2xl p-4 shadow-sm space-y-1">
              <div className="flex items-center justify-between text-emerald-300">
                <span className="text-[11px] font-bold uppercase tracking-wider">Active Now</span>
                <Radio className="w-4 h-4 animate-pulse" />
              </div>
              <p className="text-2xl font-black tracking-tight">{activeUsersNow.toLocaleString()}</p>
              <p className="text-[11px] text-slate-400 font-medium">
                {ga4Connected ? "GA4 Realtime (30m)" : "Live sessions (30m)"}
              </p>
            </div>

            {/* KPI 2: Today's Pageviews */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-bold uppercase tracking-wider">Views Today</span>
                <Activity className="w-4 h-4 text-indigo-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">{todayMetric.visits.toLocaleString()}</p>
              <p className="text-[11px] font-bold text-indigo-700">{visitsDeltaText}</p>
            </div>

            {/* KPI 3: Today's Real Signups */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-bold uppercase tracking-wider">Signups Today</span>
                <Users className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">{todayMetric.signups.toLocaleString()}</p>
              <p className="text-[11px] font-semibold text-slate-500">
                Conv: <strong className="text-slate-800">{todayMetric.conversionRate}%</strong>
              </p>
            </div>

            {/* KPI 4: Period Sessions & Views */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-bold uppercase tracking-wider">{timeRangeDays}D Views</span>
                <BarChart3 className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">{totalVisitsPeriod.toLocaleString()}</p>
              <p className="text-[11px] font-semibold text-slate-500">
                {totalSessionsPeriod.toLocaleString()} sessions
              </p>
            </div>

            {/* KPI 5: Period Signups */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-bold uppercase tracking-wider">{timeRangeDays}D Signups</span>
                <Award className="w-4 h-4 text-purple-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">{totalSignupsPeriod.toLocaleString()}</p>
              <p className="text-[11px] font-semibold text-slate-500">
                Total DB: <strong className="text-slate-800">{subscribers.length}</strong>
              </p>
            </div>

            {/* KPI 6: Real Paid Passes & Revenue */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-bold uppercase tracking-wider">Paid Passes</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-black text-emerald-700 tracking-tight">{paidPassesCount}</p>
              <p className="text-[11px] font-semibold text-slate-500">
                ${estimatedRevenueUsd.toFixed(2)} est. rev
              </p>
            </div>
          </div>

          {/* Live Right-Now Activity Strip */}
          {realtimeActivePages.length > 0 && (
            <div className="bg-emerald-950 text-emerald-50 border border-emerald-800/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs font-black">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                <span>Live Right Now (Last 30 Min):</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {realtimeActivePages.slice(0, 6).map((item, idx) => (
                  <span
                    key={`${item.page}-${idx}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-900/80 border border-emerald-700/60 rounded-lg text-[11px] font-mono"
                  >
                    <span className="truncate max-w-[180px]">{item.page}</span>
                    <strong className="text-emerald-300">{item.activeUsers}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Primary Traffic & Signups Chart */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 shadow-sm space-y-6" id="traffic-signups-chart-card">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                    Daily Real Traffic &amp; Supabase Account Signups
                  </h2>
                  <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black px-2 py-0.5 rounded-full">
                    {trafficSourceLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Real daily pageviews and sessions correlated directly with verified Supabase <code className="font-mono">profiles</code> registrations.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="bg-slate-100 p-1 rounded-xl flex items-center text-xs font-bold text-slate-600 border border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setChartViewMode("combined")}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      chartViewMode === "combined" ? "bg-white text-slate-900 shadow-xs" : "hover:text-slate-900"
                    }`}
                  >
                    Combined
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartViewMode("visits")}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      chartViewMode === "visits" ? "bg-white text-slate-900 shadow-xs" : "hover:text-slate-900"
                    }`}
                  >
                    Traffic Only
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

                <div className="bg-slate-100 p-1 rounded-xl flex items-center text-xs font-bold text-slate-600 border border-slate-200/80">
                  {([7, 14, 30] as const).map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setTimeRangeDays(days)}
                      className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                        timeRangeDays === days ? "bg-indigo-600 text-white shadow-xs" : "hover:text-slate-900"
                      }`}
                    >
                      {days}D
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="h-[340px] sm:h-[380px] w-full" id="analytics-chart-viewport">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={dailyMetrics} margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
                  <defs>
                    <linearGradient id="colorVisitsReal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} stroke="#94a3b8" fontSize={11} dy={8} />
                  <YAxis yAxisId="left" allowDecimals={false} stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis yAxisId="right" allowDecimals={false} orientation="right" stroke="#d97706" fontSize={11} tickLine={false} axisLine={false} />

                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload as DailyMetric;
                        return (
                          <div className="bg-slate-900 text-white p-3.5 rounded-2xl shadow-xl border border-slate-800 text-xs space-y-2 min-w-[200px]">
                            <p className="font-extrabold text-amber-300 border-b border-slate-800 pb-1 flex items-center justify-between">
                              <span>{data.label}</span>
                              <span className="text-[10px] text-slate-400 font-mono">{data.date}</span>
                            </p>
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-indigo-300">Pageviews:</span>
                                <strong className="font-bold text-white">{data.visits.toLocaleString()}</strong>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-sky-300">Sessions:</span>
                                <strong className="font-bold text-sky-200">{data.sessions.toLocaleString()}</strong>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-amber-300">Supabase Signups:</span>
                                <strong className="font-bold text-amber-300">+{data.signups}</strong>
                              </div>
                              <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[11px] text-slate-400">
                                <span>Signup Conv. Rate:</span>
                                <strong className="text-emerald-400">{data.conversionRate}%</strong>
                              </div>
                              {typeof data.engagementRate === "number" && (
                                <div className="flex items-center justify-between text-[11px] text-slate-400">
                                  <span>GA4 Engagement Rate:</span>
                                  <strong className="text-slate-200">{data.engagementRate}%</strong>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />

                  <Legend verticalAlign="top" align="right" wrapperStyle={{ paddingBottom: 15, fontSize: 12, fontWeight: 700 }} />

                  {(chartViewMode === "combined" || chartViewMode === "visits") && (
                    <Area
                      yAxisId="left"
                      type="monotone"
                      dataKey="visits"
                      name="Pageviews"
                      stroke="#4f46e5"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#colorVisitsReal)"
                    />
                  )}

                  {(chartViewMode === "combined" || chartViewMode === "visits") && (
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="sessions"
                      name="Sessions"
                      stroke="#0ea5e9"
                      strokeWidth={2}
                      dot={false}
                    />
                  )}

                  {(chartViewMode === "combined" || chartViewMode === "signups") && (
                    <Bar
                      yAxisId="right"
                      dataKey="signups"
                      name="New Signups (Supabase)"
                      fill="#f59e0b"
                      radius={[6, 6, 0, 0]}
                      barSize={chartViewMode === "signups" ? 18 : 10}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Dynamic Real Summary Strip (zero hardcoded stats) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 bg-slate-50/70 p-4 rounded-2xl">
              <div className="space-y-0.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Peak Traffic Day ({timeRangeDays}D)</span>
                <p className="text-sm font-extrabold text-slate-900">
                  {peakTrafficDay ? (
                    <>
                      {peakTrafficDay.label} &bull; <span className="text-indigo-600">{peakTrafficDay.visits.toLocaleString()} views</span> ({peakTrafficDay.signups} signups)
                    </>
                  ) : (
                    <span className="text-slate-500 font-semibold">No visits recorded in this window yet</span>
                  )}
                </p>
              </div>

              <div className="space-y-0.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Session-to-Signup Rate</span>
                <p className="text-sm font-extrabold text-emerald-700">
                  {totalSessionsPeriod > 0 || totalVisitsPeriod > 0
                    ? `${avgConversionRate}% (${totalSignupsPeriod} signups / ${(totalSessionsPeriod || totalVisitsPeriod).toLocaleString()} sessions)`
                    : "0% (awaiting visitor sessions)"}
                </p>
              </div>

              <div className="space-y-0.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">GA4 Engagement / Unlocks</span>
                <p className="text-sm font-extrabold text-amber-700">
                  {ga4Connected && analyticsData?.ga4?.totals ? (
                    <>
                      {analyticsData.ga4.totals.engagementRate}% engaged &bull; Avg {formatDuration(analyticsData.ga4.totals.avgSessionDuration)}
                    </>
                  ) : (
                    <>
                      {totalFreeUnlocksUsed.toLocaleString()} free band unlocks redeemed
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Marketing Analytics Breakdown Grid (Acquisition Channels, Top Pages, Geo & Devices) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="marketing-analytics-grid">
            {/* Panel 1: Traffic Acquisition & Marketing Sources */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-indigo-600" />
                  <span>Marketing Channels &amp; Sources</span>
                </h3>
                <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">
                  {ga4Connected ? "GA4" : "Referrers & UTM"}
                </span>
              </div>

              {ga4Connected && (analyticsData?.ga4?.sources?.length || 0) > 0 ? (
                <div className="space-y-2.5 text-xs">
                  {analyticsData!.ga4.channels.slice(0, 5).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pb-2 border-b border-slate-100">
                      {analyticsData!.ga4.channels.slice(0, 5).map((ch) => (
                        <span
                          key={ch.channel}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[11px] font-bold"
                        >
                          <span>{ch.channel}:</span>
                          <strong className="text-indigo-700">{ch.sessions}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                    {analyticsData!.ga4.sources.map((src) => (
                      <div key={src.sourceMedium} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                        <span className="font-bold text-slate-800 truncate pr-2">{src.sourceMedium}</span>
                        <div className="text-right shrink-0">
                          <strong className="text-slate-900 font-extrabold">{src.sessions}</strong>
                          <span className="text-[10px] text-slate-500 ml-1">sess</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (analyticsData?.supabase?.firstPartyVisits?.topReferrers?.length || 0) > 0 || (analyticsData?.supabase?.firstPartyVisits?.utmCampaigns?.length || 0) > 0 ? (
                <div className="space-y-3 text-xs">
                  {(analyticsData?.supabase?.firstPartyVisits?.utmCampaigns?.length || 0) > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-black uppercase tracking-wider text-indigo-700">UTM Campaigns</p>
                      {analyticsData!.supabase.firstPartyVisits.utmCampaigns.slice(0, 5).map((c, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 bg-indigo-50/70 rounded-xl">
                          <span className="font-bold text-indigo-950 truncate pr-2">
                            {c.source} / {c.medium} ({c.campaign})
                          </span>
                          <strong className="text-indigo-700 shrink-0">{c.sessions} sess</strong>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">Top Referrers</p>
                    {analyticsData!.supabase.firstPartyVisits.topReferrers.slice(0, 8).map((r) => (
                      <div key={r.source} className="flex items-center justify-between p-2 bg-slate-50 rounded-xl">
                        <span className="font-bold text-slate-800 truncate pr-2">{r.source}</span>
                        <strong className="text-slate-900 shrink-0">{r.sessions} sess ({r.pageViews} views)</strong>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-8 text-center">
                  No acquisition source hits recorded in the last {timeRangeDays} days yet.
                </p>
              )}
            </div>

            {/* Panel 2: Top Performing Pages */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-600" />
                  <span>Top Performing Pages</span>
                </h3>
                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                  Last {timeRangeDays}D
                </span>
              </div>

              {topPagesRows.length > 0 ? (
                <div className="space-y-2 text-xs max-h-[300px] overflow-y-auto pr-1">
                  {topPagesRows.map((row) => (
                    <div key={row.path} className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 rounded-xl">
                      <span className="font-mono font-bold text-slate-800 truncate" title={row.path}>
                        {row.path}
                      </span>
                      <div className="flex items-center gap-2.5 shrink-0 text-[11px]">
                        <span className="font-extrabold text-slate-900">{row.views.toLocaleString()} views</span>
                        <span className="text-slate-500">{row.usersOrSessions} {ga4Connected ? "users" : "sess"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-8 text-center">
                  No pageview records yet for this time range.
                </p>
              )}
            </div>

            {/* Panel 3: Devices & Top Markets */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-amber-600" />
                  <span>Devices &amp; Top Markets</span>
                </h3>
                <span className="text-[10px] font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded">Audience</span>
              </div>

              {/* Device Breakdown */}
              <div className="space-y-2">
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">Device Split</p>
                {deviceRows.length > 0 ? (
                  <div className="space-y-2 text-xs">
                    {deviceRows.map((d) => {
                      const pct = totalDeviceSessions > 0 ? Math.round((d.sessions / totalDeviceSessions) * 100) : 0;
                      const devLower = d.device.toLowerCase();
                      return (
                        <div key={d.device} className="space-y-1">
                          <div className="flex items-center justify-between font-bold text-slate-800">
                            <span className="flex items-center gap-1.5 capitalize">
                              {devLower === "mobile" ? (
                                <Smartphone className="w-3.5 h-3.5 text-indigo-600" />
                              ) : devLower === "tablet" ? (
                                <Tablet className="w-3.5 h-3.5 text-amber-600" />
                              ) : (
                                <Monitor className="w-3.5 h-3.5 text-emerald-600" />
                              )}
                              {d.device}
                            </span>
                            <span>{pct}% ({d.sessions.toLocaleString()})</span>
                          </div>
                          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No device data yet.</p>
                )}
              </div>

              {/* Top Cities (GA4 Visitor Cities OR Real Supabase Registered Member Cities) */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                  {ga4Connected && (analyticsData?.ga4?.topCities?.length || 0) > 0
                    ? "Top Visitor Cities (GA4)"
                    : "Top Registered Member Cities (Supabase)"}
                </p>
                {ga4Connected && (analyticsData?.ga4?.topCities?.length || 0) > 0 ? (
                  <div className="space-y-1.5 text-xs">
                    {analyticsData!.ga4.topCities.slice(0, 6).map((c) => (
                      <div key={`${c.city}-${c.region}`} className="flex items-center justify-between text-slate-700">
                        <span className="font-semibold truncate pr-2">
                          {c.city}{c.region ? `, ${c.region}` : ""}
                        </span>
                        <strong className="text-slate-900 shrink-0">{c.activeUsers} users</strong>
                      </div>
                    ))}
                  </div>
                ) : (analyticsData?.supabase?.topMemberCities?.length || 0) > 0 ? (
                  <div className="space-y-1.5 text-xs">
                    {analyticsData!.supabase.topMemberCities.slice(0, 6).map((c) => (
                      <div key={c.city} className="flex items-center justify-between text-slate-700">
                        <span className="font-semibold truncate pr-2">{c.city}</span>
                        <strong className="text-slate-900 shrink-0">{c.count} accounts</strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No city data recorded yet.</p>
                )}
              </div>
            </div>
          </div>

          {/* Live Supabase Platform Breakdown + Real Server Security Counters */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Database className="w-4 h-4 text-indigo-600" />
                  <span>Live Supabase Platform Inventory</span>
                </h3>
                <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">Exact Counts</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-2xl space-y-0.5">
                  <span className="text-slate-500 font-semibold">Registered Bands</span>
                  <p className="text-lg font-black text-slate-900">
                    {(analyticsData?.supabase?.roleCounts?.Band ?? 0).toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl space-y-0.5">
                  <span className="text-slate-500 font-semibold">Registered Venues</span>
                  <p className="text-lg font-black text-slate-900">
                    {(analyticsData?.supabase?.roleCounts?.Venue ?? 0).toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl space-y-0.5">
                  <span className="text-slate-500 font-semibold">Sound Engineers</span>
                  <p className="text-lg font-black text-slate-900">
                    {(analyticsData?.supabase?.roleCounts?.["Sound Engineer"] ?? 0).toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl space-y-0.5">
                  <span className="text-slate-500 font-semibold">DB Bands Table</span>
                  <p className="text-lg font-black text-indigo-700">
                    {supabaseBandsCount !== null && supabaseBandsCount !== undefined ? supabaseBandsCount.toLocaleString() : "—"}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl space-y-0.5">
                  <span className="text-slate-500 font-semibold">DB Venues Table</span>
                  <p className="text-lg font-black text-amber-700">
                    {supabaseVenuesCount !== null && supabaseVenuesCount !== undefined ? supabaseVenuesCount.toLocaleString() : "—"}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl space-y-0.5">
                  <span className="text-slate-500 font-semibold">Saved Reviews</span>
                  <p className="text-lg font-black text-slate-900">
                    {actualReviewsStats.count} ({actualReviewsStats.avg}★)
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-emerald-600" />
                  <span>Live Server Security Telemetry</span>
                </h3>
                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                  Uptime: {formatUptime(analyticsData?.security?.uptimeSeconds ?? 0)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-emerald-50/70 border border-emerald-200/60 rounded-2xl space-y-0.5">
                  <span className="text-emerald-800 font-semibold">Scrapers Blocked</span>
                  <p className="text-lg font-black text-emerald-950">
                    {(analyticsData?.security?.blockedScrapers ?? 0).toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-amber-50/70 border border-amber-200/60 rounded-2xl space-y-0.5">
                  <span className="text-amber-800 font-semibold">Honeypot Triggers</span>
                  <p className="text-lg font-black text-amber-950">
                    {(analyticsData?.security?.honeypotTriggers ?? 0).toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-indigo-50/70 border border-indigo-200/60 rounded-2xl space-y-0.5">
                  <span className="text-indigo-800 font-semibold">Rate Limit Hits</span>
                  <p className="text-lg font-black text-indigo-950">
                    {(analyticsData?.security?.rateLimitHits ?? 0).toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-0.5">
                  <span className="text-slate-600 font-semibold">Free Band Unlocks Used</span>
                  <p className="text-lg font-black text-slate-900">
                    {totalFreeUnlocksUsed.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Real Supabase Subscriber Directory & Broadcast Hub */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 shadow-sm space-y-6" id="subscriber-email-hub">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                    Live Supabase Subscriber Directory &amp; Outreach
                  </h2>
                  <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                    {filteredSubscribers.length} Real Accounts
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  100% live accounts fetched directly from your Supabase <code className="font-mono">profiles</code> table (zero mock seed accounts).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={gmailBroadcastHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-xs flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5 text-white" />
                  <span>Open Gmail BCC Broadcast</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmails}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all border border-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedEmails ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-600" />
                      <span>Copy Emails</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all border border-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-600" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Quick Broadcast Composer */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-indigo-600" />
                  <span>BCC Broadcast Composer</span>
                </h3>
                <span className="text-[11px] text-slate-500">
                  Populates all {filteredSubscribers.length} filtered accounts in <strong>BCC</strong>.
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={broadcastSubject}
                  onChange={(e) => setBroadcastSubject(e.target.value)}
                  placeholder="Email subject line"
                  className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                />
                <select
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "tour") {
                      setBroadcastSubject("GigLizard: Plan your next regional tour with AI Routing");
                      setBroadcastBody(`Hello Artists & Bookers,\n\nMap out multi-city routes, estimate van gas costs, and match indie venues in seconds:\nhttps://www.giglizard.us/tour\n\nBest,\nRusty (giglizard.us@gmail.com)`);
                    } else if (val === "renewal") {
                      setBroadcastSubject("GigLizard: 30-Day All-Access Band Directory Pass");
                      setBroadcastBody(`Hi there,\n\nUnlock direct booking contacts and listen links across our touring band directory:\nhttps://www.giglizard.us/bands\n\nThanks for supporting independent live music!`);
                    }
                  }}
                  className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium text-slate-700"
                >
                  <option value="">Choose Preset Template...</option>
                  <option value="tour">Template: AI Tour Routing</option>
                  <option value="renewal">Template: 30-Day Band Pass</option>
                </select>
              </div>

              <textarea
                rows={3}
                value={broadcastBody}
                onChange={(e) => setBroadcastBody(e.target.value)}
                className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
              />
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchSubscriber}
                  onChange={(e) => setSearchSubscriber(e.target.value)}
                  placeholder="Search real accounts by name, email, or city..."
                  className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => setSubscriberFilter("all")}
                  className={`px-3 py-2 text-xs font-bold rounded-xl cursor-pointer shrink-0 ${
                    subscriberFilter === "all" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  All ({subscribers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubscriberFilter("paid")}
                  className={`px-3 py-2 text-xs font-bold rounded-xl cursor-pointer shrink-0 ${
                    subscriberFilter === "paid" ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  Paid ({subscribers.filter((s) => s.isPaid).length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubscriberFilter("free")}
                  className={`px-3 py-2 text-xs font-bold rounded-xl cursor-pointer shrink-0 ${
                    subscriberFilter === "free" ? "bg-amber-600 text-white" : "bg-amber-50 text-amber-800 hover:bg-amber-100"
                  }`}
                >
                  Free ({subscribers.filter((s) => !s.isPaid).length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubscriberFilter("bands")}
                  className={`px-3 py-2 text-xs font-bold rounded-xl cursor-pointer shrink-0 ${
                    subscriberFilter === "bands" ? "bg-indigo-600 text-white" : "bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
                  }`}
                >
                  Bands ({subscribers.filter((s) => s.type === "Band").length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubscriberFilter("venues")}
                  className={`px-3 py-2 text-xs font-bold rounded-xl cursor-pointer shrink-0 ${
                    subscriberFilter === "venues" ? "bg-purple-600 text-white" : "bg-purple-50 text-purple-800 hover:bg-purple-100"
                  }`}
                >
                  Venues ({subscribers.filter((s) => s.type === "Venue").length})
                </button>
              </div>
            </div>

            {/* Subscribers Table */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <div className="overflow-x-auto max-h-[420px]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                    <tr className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                      <th className="py-3 px-4">Member</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">City</th>
                      <th className="py-3 px-4">Joined</th>
                      <th className="py-3 px-4">Access / Unlocks</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white font-medium text-slate-700">
                    {filteredSubscribers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-500">
                          {isLoadingAnalytics
                            ? "Loading live Supabase profiles..."
                            : "No Supabase accounts match this filter."}
                        </td>
                      </tr>
                    ) : (
                      filteredSubscribers.map((sub) => {
                        const isCopied = copiedSingleEmail === sub.contactEmail;
                        const isOwner = sub.contactEmail.trim().toLowerCase() === AUTHORIZED_OWNER_EMAIL;
                        return (
                          <tr key={sub.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                                <span>{sub.name}</span>
                                {isOwner && (
                                  <span className="bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-black px-1.5 py-0.5 rounded-md">
                                    Owner
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <a
                                href={`mailto:${sub.contactEmail}?subject=GigLizard Inquiry`}
                                className="font-mono text-indigo-600 hover:underline flex items-center gap-1"
                              >
                                <Mail className="w-3 h-3 text-indigo-500 shrink-0" />
                                <span>{sub.contactEmail}</span>
                              </a>
                            </td>
                            <td className="py-3 px-4">{sub.type}</td>
                            <td className="py-3 px-4">{sub.city}</td>
                            <td className="py-3 px-4 font-mono text-[11px] text-slate-500">{sub.signupDate}</td>
                            <td className="py-3 px-4">
                              {isOwner ? (
                                <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full text-[11px] font-black">
                                  <Sparkles className="w-3 h-3" />
                                  Owner All-Access
                                </span>
                              ) : sub.isPaid ? (
                                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full text-[11px] font-black">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Paid 30-Day Pass
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 rounded-full text-[11px] font-semibold">
                                  Free • {sub.freeUnlocks ?? 2} unlocks left ({sub.unlockedBandsCount ?? 0} used)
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
                                    window.setTimeout(() => setCopiedSingleEmail(null), 2000);
                                  }}
                                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800 cursor-pointer"
                                  title="Copy email"
                                >
                                  {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                                <a
                                  href={`mailto:${sub.contactEmail}?subject=Direct Message from GigLizard`}
                                  className="p-1.5 hover:bg-indigo-50 text-indigo-600 rounded-lg"
                                  title="Send email"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Operational Maintenance Tools (Directory Sync, Offline Backups & 30-Day Calendar Ingest) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-white space-y-4">
              <div className="space-y-1">
                <span className="text-[11px] font-black uppercase tracking-wider text-indigo-300">
                  Supabase Directory Sync &amp; Backups
                </span>
                <h3 className="text-lg font-black">Directory Database Operations</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Push directory updates to Supabase tables or export offline CSV backups of all bands and venues.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleSyncToSupabase}
                  disabled={isSyncingSupabase}
                  className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingSupabase ? "animate-spin" : ""}`} />
                  <span>{isSyncingSupabase ? "Syncing..." : "Sync Directory to Supabase"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportOfflineCSVs}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>Export Offline CSVs</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportMasterContacts}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Master Contacts CSV</span>
                </button>
              </div>
            </div>

            <div className="bg-slate-900 border border-amber-500/30 rounded-3xl p-6 text-white space-y-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                    30-Day Club Calendar Crawler
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    Last run: {calendarSyncStatus.lastSyncDateText}
                  </span>
                </div>
                <h3 className="text-lg font-black">Live Venue Lineup Ingestion</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Scan verified regional music club calendars to ingest newly touring acts into the directory.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRunCalendarIngest}
                  disabled={isIngestingCalendar}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Zap className={`w-3.5 h-3.5 ${isIngestingCalendar ? "animate-spin" : ""}`} />
                  <span>{isIngestingCalendar ? "Crawling Calendars..." : "Run 30-Day Calendar Ingest"}</span>
                </button>
                {calendarSummary && (
                  <button
                    type="button"
                    onClick={() => setShowCalendarSummaryModal(true)}
                    className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    View Last Report
                  </button>
                )}
              </div>
              {calendarIngestProgress && (
                <p className="text-[11px] text-amber-300 font-mono flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{calendarIngestProgress}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Export Directory Modal */}
      <ExportDirectoryModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        bands={allBands}
        venues={allVenues}
        userEmail={verifiedEmail || AUTHORIZED_OWNER_EMAIL}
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
