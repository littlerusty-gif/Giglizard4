import { AvailableBand, Venue } from "../types";

/**
 * Centralized verification and test-data removal utility.
 * Ensures only verified live music venues and genuine bands appear across
 * the Venue Directory, Band Directory, Tour Scheduler, Supabase loaders, and API endpoints.
 */

const DUMMY_EMAIL_DOMAINS = [
  "@example.com",
  "@example.org",
  "@example.net",
  "@test.com",
  "@test.org",
  "@mock.com",
  "@sample.com",
  "@placeholder.com",
  "@dummy.com",
  "@fake.com",
  "@mailinator.com",
  "@pacifictour-honeypot.internal"
];

const FICTIONAL_OR_TEST_VENUE_NAMES = new Set([
  "the subterranean cellar",
  "subterranean cellar",
  "the echo chamber lounge",
  "echo chamber lounge",
  "the velvet foundry",
  "velvet foundry",
  "the electric grid warehouse",
  "electric grid warehouse",
  "rusty anchor tavern",
  "prism palace theatre",
  "the copper kettle hall",
  "copper kettle hall",
  "the neon mirage",
  "neon mirage",
  "ironwood music hall",
  "the coastal grove amphitheater",
  "coastal grove amphitheater",
  "pacific canary trap music hall",
  "verification lounge test",
  "live stage verification hall",
  // Old procedural Oregon seed stages from profiles table
  "lake oswego lakefront hall",
  "west linn cascades room",
  "dallas courthouse square stage",
  "monmouth prairie hall",
  "stayton mill stage",
  "lebanon strawberry pavilion",
  "sweet home timber hall",
  "cottage grove opal stage",
  "creswell airport soundhouse",
  "veneta fern ridge hall",
  "junction city scandinavian stage",
  "oakridge cascades lounge",
  "roseburg timberland hall",
  "sutherlin valley room",
  "winston wildlife pavilion",
  "canyonville mountain stage",
  "riddle creek soundhouse",
  "myrtle creek pine room",
  "glide riverfront stage",
  "cave junction redwoods stage",
  "gold beach coastal hall",
  "brookings oceanfront stage",
  "port orford headland lounge",
  "bandon dunes music room",
  "willamette river music hall",
  "cascade foothills taphouse",
  "deschutes soundstage",
  "rogue river pavilion",
  "mount hood view lounge",
  "crater lake stage",
  "alsea bay soundworks",
  "umpqua valley music room",
  "columbia gorge showroom",
  "siuslaw pier stage",
  "santiam river room",
  "mckenzie pass saloon",
  "ochoco mountain taproom",
  "metolius river hall",
  "three sisters pavilion",
  "mount bachelor lodge stage",
  "wallowa lake amphitheater",
  "snake river soundhouse",
  "milwaukie riverfront pub",
  "gresham town stage",
  "troutdale outlet pavilion",
  "oregon city falls stage",
  "canby meadow hall",
  "woodburn heritage room",
  "silver falls soundhouse"
]);

const PROCEDURAL_VENUE_PREFIXES = [
  "willamette river music hall",
  "cascade foothills taphouse",
  "deschutes soundstage",
  "rogue river pavilion",
  "mount hood view lounge",
  "crater lake stage",
  "alsea bay soundworks",
  "umpqua valley music room",
  "columbia gorge showroom",
  "siuslaw pier stage",
  "santiam river room",
  "mckenzie pass saloon",
  "ochoco mountain taproom",
  "metolius river hall",
  "three sisters pavilion",
  "mount bachelor lodge stage",
  "wallowa lake amphitheater",
  "snake river soundhouse"
];

const TEST_VENUE_NAME_REGEX =
  /\b(test|testing|demo|sample|fake|dummy|asdf|qwer|placeholder|canary|verification|verify|my venue|new venue|test stage|test venue)\b|test\s*sound\s*stage|live stage & hall$|music hall & stage$/i;

const TEST_EMAIL_LOCAL_REGEX =
  /^(test|testing|demo|sample|fake|dummy|stage-verify|test-verify|test-booking|spider-trap)/i;

/**
 * Returns true if a venue record is a test, demo, procedural, or fictional placeholder stage.
 */
export function isTestOrFakeVenue(venue: Partial<Venue> | any): boolean {
  if (!venue || !venue.name) return true;

  const name = String(venue.name || "").trim().toLowerCase();
  const id = String(venue.id || "").trim().toLowerCase();
  const email = String(venue.contactEmail || venue.booking_email || venue.email || "").trim().toLowerCase();
  const website = String(venue.website || "").trim().toLowerCase();
  const address = String(venue.address || "").trim().toLowerCase();

  if (!name || name.length < 2) return true;
  if (FICTIONAL_OR_TEST_VENUE_NAMES.has(name)) return true;
  if (PROCEDURAL_VENUE_PREFIXES.some((prefix) => name.startsWith(prefix))) return true;
  if (TEST_VENUE_NAME_REGEX.test(name)) return true;
  if (/^(test-|demo-|fake-|mock-|generated-)/i.test(id)) return true;

  if (email) {
    if (DUMMY_EMAIL_DOMAINS.some((d) => email.endsWith(d))) return true;
    const localPart = email.split("@")[0] || "";
    if (TEST_EMAIL_LOCAL_REGEX.test(localPart)) return true;
    if (email.includes("subterraneancementcellar") || email.includes("velvetfoundry") || email.includes("echoloungeaustin")) {
      return true;
    }
  }

  if (website && (website.includes("example.com") || website.includes("test.com") || website.includes("inquire-booking.com"))) {
    // Only reject if there is no authentic email either
    if (!email || email === "booking@giglizard.us" || DUMMY_EMAIL_DOMAINS.some((d) => email.endsWith(d))) {
      return true;
    }
  }

  if (/^1000\s+fake\s+st\b|^123\s+(fake|test|demo)\s+/i.test(address)) {
    return true;
  }

  return false;
}

/**
 * Normalizes known minor metadata typos in remote database venue rows (e.g. Opolis in Norman, OK).
 */
export function normalizeVerifiedVenue(venue: Venue): Venue {
  const nameLower = (venue.name || "").trim().toLowerCase();
  const cityLower = (venue.city || "").trim().toLowerCase();

  // Fix known Supabase typo: Opolis is in Norman, OK (not Norman, WA)
  if (nameLower === "opolis" && cityLower === "norman" && (venue.state || "").toUpperCase() === "WA") {
    return {
      ...venue,
      state: "OK",
      address: venue.address?.replace(/,\s*WA\b/i, ", OK") || "113 N Crawford Ave, Norman, OK 73069"
    };
  }

  return venue;
}

/**
 * Returns true ONLY for verified, public, real live music venues.
 */
export function isVerifiedVenue(venue: Partial<Venue> | any): boolean {
  if (!venue) return false;
  if (venue.isPrivate || venue.venueType === "house_show") return false;
  if (isTestOrFakeVenue(venue)) return false;

  const city = String(venue.city || "").trim();
  if (!city) return false;

  // Reject explicitly unverified records if boolean flag is present and false
  if (venue.is_verified === false || venue.verified === false) {
    return false;
  }

  const email = String(venue.contactEmail || venue.booking_email || venue.email || "").trim().toLowerCase();
  const website = String(venue.website || "").trim().toLowerCase();
  const hasRealEmail = Boolean(
    email &&
    email.includes("@") &&
    !DUMMY_EMAIL_DOMAINS.some((d) => email.endsWith(d)) &&
    !TEST_EMAIL_LOCAL_REGEX.test(email.split("@")[0] || "")
  );
  const hasRealWebsite = Boolean(
    website &&
    website.length > 4 &&
    !website.includes("inquire-booking.com") &&
    !website.includes("example.com") &&
    !website.includes("test.com")
  );

  return hasRealEmail || hasRealWebsite;
}

const FICTIONAL_OR_TEST_BAND_NAMES = new Set([
  "type test",
  "array test",
  "test artist",
  "test band",
  "demo band",
  "sample band",
  "lunar reverberator",
  "silent velocity",
  "copper canyon caravan",
  "the neon vandals",
  "neon mirage",
  // Synthetic placeholder preset bands from old state generators
  "willamette mist",
  "hawthorne heavy",
  "stumptown soul review",
  "siskiyou summit",
  "cascade dreamers",
  "tillamook surf co",
  "rogue river drifters",
  "burnside electric",
  "timberline syndicate",
  "alvord desert dunes",
  "rain city riot",
  "puget soundwave",
  "cascade ridge runners",
  "olympic peninsula psych",
  "sound sounders",
  "belltown beatmakers",
  "emerald city soul",
  "puyallup valley punks",
  "deception pass doom",
  "bellingham bay breeze",
  "golden state psych",
  "pacific coast highway riders",
  "bay area beatdown",
  "sunset strip revival",
  "oakland funk project",
  "socal ska brigade",
  "joshua tree dreamers",
  "central valley outlaws",
  "redwood coast acoustic",
  "venice beach beats",
  "rocky mountain high life",
  "red rocks vibe",
  "mile high fuzz",
  "continental divide",
  "front range synth project",
  "san juan stringband",
  "poudre valley punks",
  "denver soul orchestra",
  "alpine echoes",
  "mesa verde blues",
  "sonoran desert vibe",
  "cactus country",
  "valley groove syndicate",
  "sun corridor indie",
  "copper state punk",
  "apache trail stringband",
  "monsoon night synth",
  "old pueblo psych",
  "saguaro blues revue",
  "jerome ghost miners"
]);

const PROCEDURAL_BAND_ID_OR_EMAIL_REGEX =
  /(?:^|@)(or|wa|ca|co|az|ut|id|mt|nv)-band-\d+-|^generated-/i;

const PROCEDURAL_BAND_SUFFIX_REGEX =
  /\s+(vol\.\s*\d+|group\s+\d+|mk\s+\d+|no\.\s*\d+|set\s+\d+)$/i;

const TEST_BAND_NAME_REGEX =
  /\b(type test|array test|test artist|test band|demo band|sample band|fake band|dummy band|my band|new band|asdf|qwer|testband|demoband)\b|^test\b|\btest$/i;

/**
 * Returns true if a band record is a test, demo, synthetic placeholder, or procedurally generated entry.
 */
export function isTestOrFakeBand(band: Partial<AvailableBand> | any): boolean {
  if (!band || !band.name) return true;

  const name = String(band.name || "").trim().toLowerCase();
  const id = String(band.id || "").trim().toLowerCase();
  const email = String(band.contactEmail || band.official_email || band.email || "").trim().toLowerCase();
  const bio = String(band.bio || "").trim();

  if (!name || name.length < 2) return true;
  if (FICTIONAL_OR_TEST_BAND_NAMES.has(name)) return true;
  if (TEST_BAND_NAME_REGEX.test(name)) return true;
  if (PROCEDURAL_BAND_ID_OR_EMAIL_REGEX.test(id)) return true;
  if (PROCEDURAL_BAND_ID_OR_EMAIL_REGEX.test(email)) return true;

  // Catch procedural "Preset Name Vol. 5" / "Group 5" / "Mk 5" / "No. 5" / "Set 5"
  if (PROCEDURAL_BAND_SUFFIX_REGEX.test(name)) {
    const baseName = name.replace(PROCEDURAL_BAND_SUFFIX_REGEX, "").trim();
    if (FICTIONAL_OR_TEST_BAND_NAMES.has(baseName)) return true;
    if (/\bvol\.\s*\d+$/i.test(name)) return true;
  }

  if (email) {
    if (DUMMY_EMAIL_DOMAINS.some((d) => email.endsWith(d))) return true;
    const localPart = email.split("@")[0] || "";
    if (/^(typetest|arraytest|testartist|testband|demoband|test-)/i.test(localPart)) return true;
  }

  if (bio && bio.includes("outfit from") && bio.includes("known for their") && bio.includes("sound,")) {
    return true;
  }

  return false;
}
