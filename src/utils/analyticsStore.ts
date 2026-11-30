// Real-time Analytics & GA4 Tracking Utilities for GigLizard
// Zero embedded mock data: all traffic, acquisition, and subscriber numbers come from live GA4 and Supabase.

export interface DailyMetric {
  date: string; // YYYY-MM-DD
  label: string; // e.g., "Nov 30"
  visits: number; // Pageviews
  sessions: number;
  activeUsers: number;
  newUsers: number;
  signups: number; // Real Supabase profile signups on this date
  conversionRate: number; // %
  engagementRate?: number; // %
  avgSessionDuration?: number; // seconds
}

export interface SubscriberMember {
  id: string;
  name: string;
  contactEmail: string;
  type: "Band" | "Venue" | "Sound Engineer";
  city: string;
  isPaid: boolean;
  plan: string;
  signupDate: string; // YYYY-MM-DD
  renewalDate?: string;
  experienceLevel?: "Local" | "Regional" | "National";
  status: "Active" | "Free Tier" | "Expiring Soon";
  isOwner?: boolean;
  paypalOrderId?: string;
  freeUnlocks?: number;
  unlockedBandsCount?: number;
  notes?: string;
}

const SESSION_ID_KEY = "giglizard_analytics_session_id";
const SESSION_UTM_KEY = "giglizard_analytics_utm";
const GA4_INITIALIZED_KEY = "__giglizard_ga4_initialized";

declare global {
  interface Window {
    dataLayer?: any[];
    gtag?: (...args: any[]) => void;
    [GA4_INITIALIZED_KEY]?: string;
  }
}

export function getGA4MeasurementId(): string {
  const raw = (import.meta.env.VITE_GA4_MEASUREMENT_ID || "").trim();
  return /^G-[A-Z0-9]+$/i.test(raw) ? raw : "";
}

/**
 * Dynamically configures Google Analytics 4 (gtag.js) when VITE_GA4_MEASUREMENT_ID is set.
 */
export function initGA4(): string {
  if (typeof window === "undefined") return "";
  const measurementId = getGA4MeasurementId();
  if (!measurementId) return "";

  if (window[GA4_INITIALIZED_KEY] === measurementId) {
    return measurementId;
  }

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
    window.gtag("js", new Date());
  }

  // Ensure gtag.js script is loaded for this GA4 Measurement ID
  const existingScript = document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${measurementId}"]`);
  if (!existingScript) {
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
  }

  // Configure GA4 with send_page_view: false so SPA route changes control exact page_view hits cleanly
  window.gtag("config", measurementId, {
    send_page_view: false,
    anonymize_ip: true
  });

  window[GA4_INITIALIZED_KEY] = measurementId;
  return measurementId;
}

function getOrCreateSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(SESSION_ID_KEY, generated);
    return generated;
  } catch {
    return `sess_${Date.now().toString(36)}`;
  }
}

function detectDeviceType(): "mobile" | "tablet" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (window.innerWidth >= 768 && window.innerWidth <= 1024 && /Touch/i.test(ua))) {
    return "tablet";
  }
  if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) || window.innerWidth < 768) {
    return "mobile";
  }
  return "desktop";
}

function getSessionUtmParams(): { utm_source: string; utm_medium: string; utm_campaign: string } {
  const empty = { utm_source: "", utm_medium: "", utm_campaign: "" };
  if (typeof window === "undefined") return empty;
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = {
      utm_source: (params.get("utm_source") || "").trim().slice(0, 80),
      utm_medium: (params.get("utm_medium") || "").trim().slice(0, 80),
      utm_campaign: (params.get("utm_campaign") || "").trim().slice(0, 120)
    };
    if (fromUrl.utm_source || fromUrl.utm_medium || fromUrl.utm_campaign) {
      sessionStorage.setItem(SESSION_UTM_KEY, JSON.stringify(fromUrl));
      return fromUrl;
    }
    const stored = sessionStorage.getItem(SESSION_UTM_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        utm_source: String(parsed?.utm_source || "").slice(0, 80),
        utm_medium: String(parsed?.utm_medium || "").slice(0, 80),
        utm_campaign: String(parsed?.utm_campaign || "").slice(0, 120)
      };
    }
  } catch {
    // ignore storage errors
  }
  return empty;
}

let lastTrackedPath = "";
let lastTrackedTimestamp = 0;

/**
 * Records a real page visit to GA4 (when configured) and to the first-party Supabase-backed /api/track/visit endpoint.
 * Deduplicates rapid duplicate calls on the same path within 2 seconds and skips owner /admin paths.
 */
export function recordLiveVisit(customPath?: string, customTitle?: string) {
  if (typeof window === "undefined") return;

  const rawPath = (customPath || window.location.pathname || "/").trim();
  const normalizedPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;

  // Never pollute visitor analytics with owner admin console routes
  if (normalizedPath.startsWith("/admin") || normalizedPath.startsWith("/api/")) {
    return;
  }

  const now = Date.now();
  if (normalizedPath === lastTrackedPath && now - lastTrackedTimestamp < 2000) {
    return;
  }
  lastTrackedPath = normalizedPath;
  lastTrackedTimestamp = now;

  const pageTitle = (customTitle || document.title || "GigLizard").slice(0, 160);

  // 1. Fire real GA4 page_view event when Measurement ID is configured
  const measurementId = initGA4();
  if (measurementId && typeof window.gtag === "function") {
    try {
      window.gtag("event", "page_view", {
        page_path: normalizedPath,
        page_title: pageTitle,
        page_location: window.location.href,
        send_to: measurementId
      });
    } catch {
      // ignore gtag errors
    }
  }

  // 2. Post real first-party hit to server (persisted to Supabase page_visits when table is available)
  try {
    const utm = getSessionUtmParams();
    const payload = {
      path: normalizedPath.slice(0, 240),
      title: pageTitle,
      referrer: (document.referrer || "").slice(0, 240),
      utm_source: utm.utm_source,
      utm_medium: utm.utm_medium,
      utm_campaign: utm.utm_campaign,
      session_id: getOrCreateSessionId(),
      device_type: detectDeviceType()
    };

    fetch("/api/track/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {});
  } catch {
    // ignore network errors
  }
}

/**
 * Fires a real GA4 sign_up conversion event when a new user creates an account.
 */
export function recordLiveSignup(accountOrRole?: string | Record<string, any>) {
  if (typeof window === "undefined") return;
  const method =
    typeof accountOrRole === "string"
      ? accountOrRole
      : String(accountOrRole?.type || accountOrRole?.role || "email");
  const measurementId = initGA4();
  if (measurementId && typeof window.gtag === "function") {
    try {
      window.gtag("event", "sign_up", {
        method,
        send_to: measurementId
      });
    } catch {
      // ignore gtag errors
    }
  }
}

/**
 * Returns only real subscribers fetched from Supabase (zero embedded mock seed rows).
 */
export function getAllSubscribers(cloudSubscribers?: SubscriberMember[]): SubscriberMember[] {
  if (!cloudSubscribers || !Array.isArray(cloudSubscribers)) {
    return [];
  }

  const seenEmails = new Set<string>();
  const cleaned: SubscriberMember[] = [];

  for (const sub of cloudSubscribers) {
    const email = (sub.contactEmail || "").trim().toLowerCase();
    if (!email || seenEmails.has(email)) continue;
    seenEmails.add(email);
    cleaned.push(sub);
  }

  return cleaned.sort((a, b) => (b.signupDate || "").localeCompare(a.signupDate || ""));
}

/**
 * Generates downloadable CSV of real subscriber emails for export.
 */
export function exportSubscribersToCSV(subscribers: SubscriberMember[]): void {
  const headers = ["Name", "Email", "Account Type", "City", "Plan", "Paid Status", "Signup Date", "Free Unlocks Left", "Unlocked Bands"];
  const rows = subscribers.map((s) => [
    `"${(s.name || "").replace(/"/g, '""')}"`,
    `"${(s.contactEmail || "").replace(/"/g, '""')}"`,
    `"${s.type}"`,
    `"${(s.city || "").replace(/"/g, '""')}"`,
    `"${(s.plan || "").replace(/"/g, '""')}"`,
    s.isPaid ? "Paid" : "Free",
    `"${s.signupDate || ""}"`,
    String(s.freeUnlocks ?? ""),
    String(s.unlockedBandsCount ?? "")
  ]);

  const csvContent = "data:text/csv;charset=utf-8,"
    + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `giglizard_subscribers_${new Date().toISOString().split("T")[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Creates a mailto link with BCC populated for instant email outreach.
 */
export function generateMailtoBroadcastLink(
  subscribers: SubscriberMember[],
  subject: string,
  body: string
): string {
  const bccList = subscribers
    .map((s) => s.contactEmail)
    .filter((email) => email && email.includes("@"))
    .join(",");

  const encodedSubject = encodeURIComponent(subject);
  const encodedBody = encodeURIComponent(body);
  return `mailto:littlerusty@gmail.com?bcc=${bccList}&subject=${encodedSubject}&body=${encodedBody}`;
}

/**
 * Generates a direct Gmail Web Compose link with BCC populated.
 */
export function generateGmailBroadcastUrl(
  subscribers: SubscriberMember[],
  subject: string,
  body: string
): string {
  const bccList = subscribers
    .map((s) => s.contactEmail)
    .filter((email) => email && email.includes("@"))
    .join(",");

  const encodedTo = encodeURIComponent("giglizard.us@gmail.com");
  const encodedBcc = encodeURIComponent(bccList);
  const encodedSu = encodeURIComponent(subject);
  const encodedBody = encodeURIComponent(body);

  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodedTo}&bcc=${encodedBcc}&su=${encodedSu}&body=${encodedBody}`;
}
