/**
 * Analytics & Subscriber Types and Utility Helpers for GigLizard Owner Dashboard
 * All live metrics and subscriber rows are fetched from /api/admin/metrics (GA4 + Supabase).
 * Zero mock or hardcoded subscriber rows or traffic baselines.
 */

export interface DailyMetric {
  date: string; // YYYY-MM-DD
  label: string; // e.g., "Nov 30"
  visits: number; // GA4 activeUsers
  pageViews?: number; // GA4 screenPageViews
  signups: number; // Real Supabase new user registrations
  conversionRate: number; // percentage
  tourPlansCreated: number;
}

export interface SubscriberMember {
  id: string;
  name: string;
  contactEmail: string;
  type: "Band" | "Venue" | "Sound Engineer";
  city: string;
  isPaid: boolean;
  isOwner?: boolean;
  plan: string;
  signupDate: string;
  renewalDate?: string;
  lastSignInAt?: string;
  paypalOrderId?: string;
  freeUnlocks?: number;
  unlockedBandsCount?: number;
  experienceLevel: "Local" | "Regional" | "National Act" | "Venue Owner" | "Audio Engineer";
  status: "Active" | "Trial" | "Free Tier" | "Expired";
  notes?: string;
}

export const INITIAL_SUBSCRIBERS: SubscriberMember[] = [];

const ANALYTICS_VISITS_KEY = "giglizard_live_visits_v1";
const ANALYTICS_SUBSCRIBERS_KEY = "giglizard_live_subscribers_v1";

/**
 * Generates an empty 30-day real calendar date skeleton ending today (all zeroes).
 * Never generates fake historical numbers or hardcoded 2026 dates.
 */
export function generateEmptyRecentMetrics(days = 30): DailyMetric[] {
  const result: DailyMetric[] = [];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    result.push({
      date: `${yyyy}-${mm}-${dd}`,
      label: `${months[d.getMonth()]} ${d.getDate()}`,
      visits: 0,
      pageViews: 0,
      signups: 0,
      conversionRate: 0,
      tourPlansCreated: 0
    });
  }

  return result;
}

/**
 * Returns an empty real-date 30-day series (live metrics are fetched from /api/admin/metrics).
 */
export function getAnalyticsData(): DailyMetric[] {
  return generateEmptyRecentMetrics(30);
}

/**
 * Record a site visit locally for lightweight session awareness (GA4 handles real traffic reporting).
 */
export function recordSiteVisit() {
  try {
    const sessionKey = "giglizard_visit_recorded_session";
    if (sessionStorage.getItem(sessionKey)) return;

    const today = new Date().toISOString().split("T")[0];
    const storedVisitsRaw = localStorage.getItem(ANALYTICS_VISITS_KEY);
    const storedVisits: Record<string, number> = storedVisitsRaw ? JSON.parse(storedVisitsRaw) : {};
    storedVisits[today] = (storedVisits[today] || 0) + 1;
    localStorage.setItem(ANALYTICS_VISITS_KEY, JSON.stringify(storedVisits));
    sessionStorage.setItem(sessionKey, "true");
  } catch (e) {
    console.warn("Analytics visit tracker error:", e);
  }
}

export function recordLiveVisit() {
  recordSiteVisit();
}

/**
 * Notify listeners when a new user registers so the admin dashboard can refresh live Supabase data.
 */
export function recordNewSubscriber(member: Omit<SubscriberMember, "id" | "signupDate">) {
  try {
    const storedRaw = localStorage.getItem(ANALYTICS_SUBSCRIBERS_KEY);
    const storedList: SubscriberMember[] = storedRaw ? JSON.parse(storedRaw) : [];

    const existingIdx = storedList.findIndex(
      (s) => s.contactEmail.toLowerCase() === member.contactEmail.toLowerCase()
    );
    const todayStr = new Date().toISOString().split("T")[0];

    if (existingIdx !== -1) {
      storedList[existingIdx] = {
        ...storedList[existingIdx],
        ...member
      };
    } else {
      storedList.unshift({
        ...member,
        id: `sub-live-${Date.now()}`,
        signupDate: todayStr
      });
    }

    localStorage.setItem(ANALYTICS_SUBSCRIBERS_KEY, JSON.stringify(storedList));
    window.dispatchEvent(new CustomEvent("giglizard_subscribers_updated"));
  } catch (e) {
    console.warn("Could not record new subscriber:", e);
  }
}

export function recordLiveSignup(account: {
  name?: string;
  contactEmail?: string;
  type?: string;
  city?: string;
  isPaid?: boolean;
  isPremium?: boolean;
  hasPaidAccess?: boolean;
  plan?: string;
  status?: "Active" | "Trial" | "Free Tier" | "Expired";
  experienceLevel?: string;
  bio?: string;
  notes?: string;
}) {
  if (!account?.contactEmail) return;
  const roleType = (
    account.type === "Venue"
      ? "Venue"
      : account.type === "Sound Engineer"
      ? "Sound Engineer"
      : "Band"
  ) as "Band" | "Venue" | "Sound Engineer";

  const isPaid = Boolean(account.isPaid || account.isPremium || account.hasPaidAccess);
  recordNewSubscriber({
    name: account.name || account.contactEmail.split("@")[0] || "Registered Member",
    contactEmail: account.contactEmail,
    type: roleType,
    city: account.city || "Not set",
    isPaid,
    plan: account.plan || (isPaid ? "30-Day All-Access Pass ($9.99)" : "Free Tier"),
    experienceLevel: (account.experienceLevel as any) || "Local",
    status: account.status || (isPaid ? "Active" : "Free Tier"),
    notes: account.notes || account.bio
  });
}

/**
 * No seeded/fake subscribers — live subscribers are loaded from Supabase via /api/admin/metrics.
 */
export function getAllSubscribers(): SubscriberMember[] {
  return [];
}

/**
 * Generate CSV text content for downloading subscriber contacts.
 */
export function generateSubscribersCSV(subscribers: SubscriberMember[]): string {
  const headers = ["Name", "Email", "Role", "Location", "Plan", "Paid Status", "Signup Date", "Experience"];
  const rows = subscribers.map((s) => [
    `"${(s.name || "").replace(/"/g, '""')}"`,
    `"${(s.contactEmail || "").replace(/"/g, '""')}"`,
    `"${s.type}"`,
    `"${(s.city || "Not set").replace(/"/g, '""')}"`,
    `"${(s.plan || "").replace(/"/g, '""')}"`,
    `"${s.isOwner ? "Owner VIP" : s.isPaid ? "Paid VIP" : "Free Tier"}"`,
    `"${s.signupDate || ""}"`,
    `"${s.experienceLevel || ""}"`
  ]);
  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

/**
 * Build mailto link with BCC recipients.
 */
export function buildSubscribersMailto(
  subscribers: SubscriberMember[],
  subject: string,
  body: string
): string {
  const validEmails = subscribers
    .map((s) => s.contactEmail.trim())
    .filter((email) => email && email.includes("@") && !email.startsWith("--"));

  const bcc = encodeURIComponent(validEmails.join(","));
  const sub = encodeURIComponent(subject);
  const bod = encodeURIComponent(body);
  return `mailto:giglizard.us@gmail.com?bcc=${bcc}&subject=${sub}&body=${bod}`;
}

/**
 * Build Gmail Web Compose URL with BCC recipients.
 */
export function buildSubscribersGmailUrl(
  subscribers: SubscriberMember[],
  subject: string,
  body: string
): string {
  const validEmails = subscribers
    .map((s) => s.contactEmail.trim())
    .filter((email) => email && email.includes("@") && !email.startsWith("--"));

  const bcc = encodeURIComponent(validEmails.join(","));
  const sub = encodeURIComponent(subject);
  const bod = encodeURIComponent(body);
  return `https://mail.google.com/mail/?view=cm&fs=1&authuser=giglizard.us@gmail.com&bcc=${bcc}&su=${sub}&body=${bod}`;
}
