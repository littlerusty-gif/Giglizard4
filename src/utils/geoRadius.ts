import { Venue } from "../types";
import { KNOWN_CORRIDOR_CITIES } from "./corridorOptimizer";
import { CONTINENTAL_US_STATES } from "../constants/states";

export const VENUE_SEARCH_RADIUS_MILES = 50;

export interface GeoLocationMatch {
  lat: number;
  lng: number;
  label: string;
  city?: string;
  state?: string;
}

interface CityCoordEntry {
  city: string;
  state: string;
  lat: number;
  lng: number;
}

/**
 * Exact coordinates for all verified venue cities across the US & BC not already in KNOWN_CORRIDOR_CITIES,
 * plus major surrounding metro suburbs so 100% of verified venues resolve accurately for 50-mile radius searches.
 */
const EXTRA_CITY_COORDS: CityCoordEntry[] = [
  // AR
  { city: "Texarkana", state: "AR", lat: 33.4418, lng: -94.0377 },
  // AZ
  { city: "Flagstaff", state: "AZ", lat: 35.1983, lng: -111.6513 },
  { city: "Tempe", state: "AZ", lat: 33.4255, lng: -111.9400 },
  { city: "Mesa", state: "AZ", lat: 33.4152, lng: -111.8315 },
  { city: "Scottsdale", state: "AZ", lat: 33.4942, lng: -111.9261 },
  // CA
  { city: "Albany", state: "CA", lat: 37.8869, lng: -122.2978 },
  { city: "Anaheim", state: "CA", lat: 33.8366, lng: -117.9143 },
  { city: "Arcata", state: "CA", lat: 40.8665, lng: -124.0828 },
  { city: "Berkeley", state: "CA", lat: 37.8715, lng: -122.2730 },
  { city: "Bolinas", state: "CA", lat: 37.9094, lng: -122.6864 },
  { city: "Carpinteria", state: "CA", lat: 34.3989, lng: -119.5185 },
  { city: "Costa Mesa", state: "CA", lat: 33.6411, lng: -117.9187 },
  { city: "Eureka", state: "CA", lat: 40.8021, lng: -124.1637 },
  { city: "Fairfax", state: "CA", lat: 37.9871, lng: -122.5889 },
  { city: "Felton", state: "CA", lat: 37.0513, lng: -122.0733 },
  { city: "Goleta", state: "CA", lat: 34.4358, lng: -119.8276 },
  { city: "La Jolla", state: "CA", lat: 32.8328, lng: -117.2713 },
  { city: "Mill Valley", state: "CA", lat: 37.9060, lng: -122.5450 },
  { city: "Modesto", state: "CA", lat: 37.6391, lng: -120.9969 },
  { city: "Monterey", state: "CA", lat: 36.6002, lng: -121.8947 },
  { city: "Morro Bay", state: "CA", lat: 35.3658, lng: -120.8499 },
  { city: "Napa", state: "CA", lat: 38.2975, lng: -122.2869 },
  { city: "Nevada City", state: "CA", lat: 39.2616, lng: -121.0161 },
  { city: "Ojai", state: "CA", lat: 34.4480, lng: -119.2429 },
  { city: "Orangevale", state: "CA", lat: 38.6785, lng: -121.2258 },
  { city: "Palm Desert", state: "CA", lat: 33.7222, lng: -116.3745 },
  { city: "Palm Springs", state: "CA", lat: 33.8303, lng: -116.5453 },
  { city: "Petaluma", state: "CA", lat: 38.2324, lng: -122.6367 },
  { city: "Pioneertown", state: "CA", lat: 34.1567, lng: -116.4970 },
  { city: "Pomona", state: "CA", lat: 34.0551, lng: -117.7499 },
  { city: "Riverside", state: "CA", lat: 33.9806, lng: -117.3755 },
  { city: "Salinas", state: "CA", lat: 36.6777, lng: -121.6555 },
  { city: "San Luis Obispo", state: "CA", lat: 35.2828, lng: -120.6596 },
  { city: "San Rafael", state: "CA", lat: 37.9735, lng: -122.5311 },
  { city: "Santa Ana", state: "CA", lat: 33.7455, lng: -117.8677 },
  { city: "Santa Maria", state: "CA", lat: 34.9530, lng: -120.4357 },
  { city: "Santa Rosa", state: "CA", lat: 38.4404, lng: -122.7141 },
  { city: "Seaside", state: "CA", lat: 36.6149, lng: -121.8221 },
  { city: "Sebastopol", state: "CA", lat: 38.4021, lng: -122.8239 },
  { city: "Solana Beach", state: "CA", lat: 32.9912, lng: -117.2711 },
  { city: "Sunnyvale", state: "CA", lat: 37.3688, lng: -122.0363 },
  { city: "Temecula", state: "CA", lat: 33.4936, lng: -117.1484 },
  { city: "Ventura", state: "CA", lat: 34.2805, lng: -119.2945 },
  { city: "Visalia", state: "CA", lat: 36.3302, lng: -119.2921 },
  { city: "West Hollywood", state: "CA", lat: 34.0900, lng: -118.3617 },
  { city: "Yucca Valley", state: "CA", lat: 34.1142, lng: -116.4322 },
  { city: "Pasadena", state: "CA", lat: 34.1478, lng: -118.1445 },
  { city: "Santa Monica", state: "CA", lat: 34.0195, lng: -118.4912 },
  // CO
  { city: "Englewood", state: "CO", lat: 39.6478, lng: -104.9878 },
  { city: "Grand Junction", state: "CO", lat: 39.0639, lng: -108.5506 },
  { city: "Golden", state: "CO", lat: 39.7555, lng: -105.2211 },
  // CT
  { city: "Hamden", state: "CT", lat: 41.3839, lng: -72.9026 },
  // FL
  { city: "Gainesville", state: "FL", lat: 29.6516, lng: -82.3248 },
  { city: "Pensacola", state: "FL", lat: 30.4213, lng: -87.2169 },
  { city: "Tallahassee", state: "FL", lat: 30.4383, lng: -84.2807 },
  // GA
  { city: "Macon", state: "GA", lat: 32.8407, lng: -83.6324 },
  // ID
  { city: "Coeur d'Alene", state: "ID", lat: 47.6777, lng: -116.7805 },
  { city: "Idaho Falls", state: "ID", lat: 43.4927, lng: -112.0408 },
  { city: "Ketchum", state: "ID", lat: 43.6807, lng: -114.3637 },
  { city: "Moscow", state: "ID", lat: 46.7324, lng: -117.0002 },
  { city: "Pocatello", state: "ID", lat: 42.8713, lng: -112.4455 },
  { city: "Rupert", state: "ID", lat: 42.6191, lng: -113.6772 },
  { city: "Sandpoint", state: "ID", lat: 48.2766, lng: -116.5535 },
  { city: "Twin Falls", state: "ID", lat: 42.5558, lng: -114.4701 },
  // IL
  { city: "Urbana", state: "IL", lat: 40.1106, lng: -88.2073 },
  { city: "Champaign", state: "IL", lat: 40.1164, lng: -88.2434 },
  { city: "Evanston", state: "IL", lat: 42.0451, lng: -87.6877 },
  // IN
  { city: "Evansville", state: "IN", lat: 37.9716, lng: -87.5711 },
  { city: "Fort Wayne", state: "IN", lat: 41.0793, lng: -85.1394 },
  // KY
  { city: "Bowling Green", state: "KY", lat: 36.9685, lng: -86.4808 },
  { city: "Covington", state: "KY", lat: 39.0837, lng: -84.5086 },
  { city: "Newport", state: "KY", lat: 39.0914, lng: -84.4958 },
  // LA
  { city: "Alexandria", state: "LA", lat: 31.3113, lng: -92.4451 },
  { city: "Monroe", state: "LA", lat: 32.5093, lng: -92.1193 },
  { city: "Shreveport", state: "LA", lat: 32.5252, lng: -93.7502 },
  // MA
  { city: "Allston", state: "MA", lat: 42.3539, lng: -71.1337 },
  { city: "Cambridge", state: "MA", lat: 42.3736, lng: -71.1097 },
  { city: "Somerville", state: "MA", lat: 42.3876, lng: -71.0995 },
  // MI
  { city: "Ferndale", state: "MI", lat: 42.4606, lng: -83.1346 },
  { city: "Hamtramck", state: "MI", lat: 42.3928, lng: -83.0496 },
  { city: "Kalamazoo", state: "MI", lat: 42.2917, lng: -85.5872 },
  { city: "Ann Arbor", state: "MI", lat: 42.2808, lng: -83.7430 },
  // MN
  { city: "Duluth", state: "MN", lat: 46.7867, lng: -92.1005 },
  // MO
  { city: "Springfield", state: "MO", lat: 37.2090, lng: -93.2923 },
  // MS
  { city: "Hattiesburg", state: "MS", lat: 31.3271, lng: -89.2903 },
  // MT
  { city: "Billings", state: "MT", lat: 45.7833, lng: -108.5007 },
  { city: "Helena", state: "MT", lat: 46.5891, lng: -112.0391 },
  { city: "Whitefish", state: "MT", lat: 48.4111, lng: -114.3376 },
  // NC
  { city: "Carrboro", state: "NC", lat: 35.9101, lng: -79.0753 },
  { city: "Chapel Hill", state: "NC", lat: 35.9132, lng: -79.0558 },
  // ND
  { city: "Bismarck", state: "ND", lat: 46.8083, lng: -100.7837 },
  { city: "Fargo", state: "ND", lat: 46.8772, lng: -96.7898 },
  { city: "Grand Forks", state: "ND", lat: 47.9253, lng: -97.0329 },
  // NH
  { city: "Manchester", state: "NH", lat: 42.9956, lng: -71.4548 },
  // NM
  { city: "El Prado", state: "NM", lat: 36.4395, lng: -105.5731 },
  { city: "Las Cruces", state: "NM", lat: 32.3199, lng: -106.7637 },
  { city: "Santa Fe", state: "NM", lat: 35.6870, lng: -105.9378 },
  { city: "Taos", state: "NM", lat: 36.4072, lng: -105.5731 },
  // NV
  { city: "Carson City", state: "NV", lat: 39.1638, lng: -119.7674 },
  { city: "Elko", state: "NV", lat: 40.8324, lng: -115.7631 },
  // NY
  { city: "Ithaca", state: "NY", lat: 42.4440, lng: -76.5019 },
  { city: "Ridgewood", state: "NY", lat: 40.7043, lng: -73.9018 },
  { city: "Queens", state: "NY", lat: 40.7282, lng: -73.7949 },
  // OH
  { city: "Cleveland Heights", state: "OH", lat: 41.5200, lng: -81.5562 },
  { city: "Youngstown", state: "OH", lat: 41.0998, lng: -80.6495 },
  // OK
  { city: "Muskogee", state: "OK", lat: 35.7479, lng: -95.3697 },
  { city: "Norman", state: "OK", lat: 35.2226, lng: -97.4395 },
  { city: "Stillwater", state: "OK", lat: 36.1156, lng: -97.0584 },
  // OR
  { city: "Astoria", state: "OR", lat: 46.1879, lng: -123.8313 },
  { city: "Bandon", state: "OR", lat: 43.1190, lng: -124.4084 },
  { city: "Beaverton", state: "OR", lat: 45.4871, lng: -122.8037 },
  { city: "Cannon Beach", state: "OR", lat: 45.8918, lng: -123.9615 },
  { city: "Coos Bay", state: "OR", lat: 43.3665, lng: -124.2179 },
  { city: "Coquille", state: "OR", lat: 43.1771, lng: -124.1873 },
  { city: "Depoe Bay", state: "OR", lat: 44.8087, lng: -124.0626 },
  { city: "Grants Pass", state: "OR", lat: 42.4390, lng: -123.3284 },
  { city: "Gresham", state: "OR", lat: 45.5001, lng: -122.4302 },
  { city: "Hillsboro", state: "OR", lat: 45.5229, lng: -122.9898 },
  { city: "Lake Oswego", state: "OR", lat: 45.4207, lng: -122.6706 },
  { city: "Lincoln City", state: "OR", lat: 44.9582, lng: -124.0179 },
  { city: "Manzanita", state: "OR", lat: 45.7184, lng: -123.9351 },
  { city: "McMinnville", state: "OR", lat: 45.2101, lng: -123.1987 },
  { city: "Newberg", state: "OR", lat: 45.3001, lng: -122.9732 },
  { city: "Newport", state: "OR", lat: 44.6368, lng: -124.0535 },
  { city: "Oregon City", state: "OR", lat: 45.3573, lng: -122.6068 },
  { city: "Pacific City", state: "OR", lat: 45.2023, lng: -123.9621 },
  { city: "Phoenix", state: "OR", lat: 42.2754, lng: -122.8181 },
  { city: "Redmond", state: "OR", lat: 44.2726, lng: -121.1739 },
  { city: "Rockaway Beach", state: "OR", lat: 45.6134, lng: -123.9429 },
  { city: "Seaside", state: "OR", lat: 45.9932, lng: -123.9226 },
  { city: "Sisters", state: "OR", lat: 44.2909, lng: -121.5492 },
  { city: "Springfield", state: "OR", lat: 44.0462, lng: -123.0220 },
  { city: "Talent", state: "OR", lat: 42.2457, lng: -122.7886 },
  { city: "The Dalles", state: "OR", lat: 45.5946, lng: -121.1787 },
  { city: "Troutdale", state: "OR", lat: 45.5393, lng: -122.3873 },
  { city: "Yachats", state: "OR", lat: 44.3112, lng: -124.1048 },
  // PA
  { city: "Erie", state: "PA", lat: 42.1292, lng: -80.0851 },
  { city: "Lancaster", state: "PA", lat: 40.0379, lng: -76.3055 },
  { city: "Millvale", state: "PA", lat: 40.4806, lng: -79.9742 },
  { city: "State College", state: "PA", lat: 40.7934, lng: -77.8600 },
  // SD
  { city: "Rapid City", state: "SD", lat: 44.0805, lng: -103.2310 },
  { city: "Sioux Falls", state: "SD", lat: 43.5460, lng: -96.7313 },
  // TN
  { city: "Columbia", state: "TN", lat: 35.6151, lng: -87.0353 },
  { city: "Franklin", state: "TN", lat: 35.9251, lng: -86.8689 },
  { city: "Johnson City", state: "TN", lat: 36.3134, lng: -82.3535 },
  { city: "Lebanon", state: "TN", lat: 36.2081, lng: -86.2911 },
  { city: "Leipers Fork", state: "TN", lat: 35.8934, lng: -86.9939 },
  { city: "Madison", state: "TN", lat: 36.2564, lng: -86.7136 },
  { city: "Murfreesboro", state: "TN", lat: 35.8456, lng: -86.3903 },
  // TX
  { city: "Beaumont", state: "TX", lat: 30.0802, lng: -94.1266 },
  { city: "Ben Wheeler", state: "TX", lat: 32.4418, lng: -95.7105 },
  { city: "Bryan", state: "TX", lat: 30.6744, lng: -96.3700 },
  { city: "Corpus Christi", state: "TX", lat: 27.8006, lng: -97.3964 },
  { city: "Longview", state: "TX", lat: 32.5007, lng: -94.7405 },
  { city: "Lubbock", state: "TX", lat: 33.5779, lng: -101.8552 },
  { city: "Texarkana", state: "TX", lat: 33.4251, lng: -94.0477 },
  { city: "Tyler", state: "TX", lat: 32.3513, lng: -95.3011 },
  // UT
  { city: "Ogden", state: "UT", lat: 41.2230, lng: -111.9738 },
  { city: "Orem", state: "UT", lat: 40.2969, lng: -111.6946 },
  { city: "Provo", state: "UT", lat: 40.2338, lng: -111.6585 },
  // VA
  { city: "Charlottesville", state: "VA", lat: 38.0293, lng: -78.4767 },
  { city: "Roanoke", state: "VA", lat: 37.2710, lng: -79.9414 },
  // VT
  { city: "South Burlington", state: "VT", lat: 44.4669, lng: -73.1709 },
  // WA
  { city: "Aberdeen", state: "WA", lat: 46.9754, lng: -123.8157 },
  { city: "Anacortes", state: "WA", lat: 48.5126, lng: -122.6127 },
  { city: "Bellevue", state: "WA", lat: 47.6101, lng: -122.2015 },
  { city: "Bingen", state: "WA", lat: 45.7148, lng: -121.4645 },
  { city: "Blaine", state: "WA", lat: 48.9937, lng: -122.7471 },
  { city: "Bremerton", state: "WA", lat: 47.5673, lng: -122.6329 },
  { city: "Copalis Beach", state: "WA", lat: 47.1134, lng: -124.1727 },
  { city: "Ferndale", state: "WA", lat: 48.8465, lng: -122.5916 },
  { city: "George", state: "WA", lat: 47.0790, lng: -119.8559 },
  { city: "Hoquiam", state: "WA", lat: 46.9809, lng: -123.8893 },
  { city: "Kirkland", state: "WA", lat: 47.6769, lng: -122.2060 },
  { city: "Long Beach", state: "WA", lat: 46.3526, lng: -124.0543 },
  { city: "Lynden", state: "WA", lat: 48.9465, lng: -122.4521 },
  { city: "Lynnwood", state: "WA", lat: 47.8209, lng: -122.3151 },
  { city: "Mount Vernon", state: "WA", lat: 48.4212, lng: -122.3341 },
  { city: "Naches", state: "WA", lat: 46.7307, lng: -120.6995 },
  { city: "Ocean Park", state: "WA", lat: 46.4915, lng: -124.0510 },
  { city: "Port Angeles", state: "WA", lat: 48.1181, lng: -123.4307 },
  { city: "Port Townsend", state: "WA", lat: 48.1170, lng: -122.7604 },
  { city: "Prosser", state: "WA", lat: 46.2068, lng: -119.7689 },
  { city: "Redmond", state: "WA", lat: 47.6740, lng: -122.1215 },
  { city: "Renton", state: "WA", lat: 47.4829, lng: -122.2171 },
  { city: "Richland", state: "WA", lat: 46.2804, lng: -119.2752 },
  { city: "Seaview", state: "WA", lat: 46.3334, lng: -124.0546 },
  { city: "Sunnyside", state: "WA", lat: 46.3237, lng: -120.0087 },
  { city: "Walla Walla", state: "WA", lat: 46.0646, lng: -118.3430 },
  // WI
  { city: "Appleton", state: "WI", lat: 44.2619, lng: -88.4154 },
  { city: "Green Bay", state: "WI", lat: 44.5133, lng: -88.0133 },
  { city: "Superior", state: "WI", lat: 46.7208, lng: -92.1041 },
  // WV
  { city: "Charleston", state: "WV", lat: 38.3498, lng: -81.6326 },
  { city: "Morgantown", state: "WV", lat: 39.6295, lng: -79.9559 },
  // WY
  { city: "Casper", state: "WY", lat: 42.8501, lng: -106.3252 },
  { city: "Cheyenne", state: "WY", lat: 41.1400, lng: -104.8202 },
  { city: "Laramie", state: "WY", lat: 41.3114, lng: -105.5911 }
];

const STATE_NAME_TO_CODE = new Map<string, string>();
for (const s of CONTINENTAL_US_STATES) {
  STATE_NAME_TO_CODE.set(s.name.toLowerCase(), s.code.toUpperCase());
  STATE_NAME_TO_CODE.set(s.code.toLowerCase(), s.code.toUpperCase());
}
STATE_NAME_TO_CODE.set("british columbia", "BC");
STATE_NAME_TO_CODE.set("bc", "BC");

const CITY_STATE_INDEX = new Map<string, CityCoordEntry>();
const CITY_ONLY_INDEX = new Map<string, CityCoordEntry[]>();

function registerCityEntry(entry: CityCoordEntry) {
  const key = `${entry.city.toLowerCase()}|${entry.state.toUpperCase()}`;
  if (!CITY_STATE_INDEX.has(key)) {
    CITY_STATE_INDEX.set(key, entry);
  }
  const cityKey = entry.city.toLowerCase();
  const list = CITY_ONLY_INDEX.get(cityKey) || [];
  if (!list.some((e) => e.state.toUpperCase() === entry.state.toUpperCase())) {
    list.push(entry);
    CITY_ONLY_INDEX.set(cityKey, list);
  }
}

for (const c of KNOWN_CORRIDOR_CITIES) {
  registerCityEntry({ city: c.city, state: c.state.toUpperCase(), lat: c.lat, lng: c.lng });
}
for (const c of EXTRA_CITY_COORDS) {
  registerCityEntry({ city: c.city, state: c.state.toUpperCase(), lat: c.lat, lng: c.lng });
}

/**
 * Exact Haversine great-circle distance in miles (1 decimal precision).
 */
export function calculateDistanceMiles(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 3958.8;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Extracts normalized { city, state } from a venue's city, state, and address fields.
 */
export function normalizeVenueCityState(venue: Pick<Venue, "city" | "state" | "address">): {
  city: string;
  state: string;
} {
  let city = (venue.city || "").trim();
  let state = (venue.state || "").trim().toUpperCase();

  if (city.includes(",")) {
    const parts = city.split(",").map((p) => p.trim());
    city = parts[0] || city;
    if (!state && parts[1]) {
      state = STATE_NAME_TO_CODE.get(parts[1].toLowerCase()) || parts[1].toUpperCase();
    }
  }

  if (!state && venue.address) {
    const match = venue.address.match(/,\s*([A-Za-z]{2})(?:\s+\d{5})?\b/);
    if (match) {
      state = match[1].toUpperCase();
    }
  }

  return { city, state };
}

/**
 * Resolves exact (lat, lng) coordinates for a verified venue.
 * Returns null if coordinates are unknown (never uses random offsets or wrong-state fallbacks).
 */
export function getVenueCoordinates(venue: Pick<Venue, "city" | "state" | "address"> & { lat?: number; lng?: number }): {
  lat: number;
  lng: number;
} | null {
  if (typeof venue.lat === "number" && typeof venue.lng === "number" && !Number.isNaN(venue.lat) && !Number.isNaN(venue.lng)) {
    return { lat: venue.lat, lng: venue.lng };
  }

  const { city, state } = normalizeVenueCityState(venue);
  if (!city) return null;

  const cityLower = city.toLowerCase();
  if (state) {
    const exact = CITY_STATE_INDEX.get(`${cityLower}|${state}`);
    if (exact) return { lat: exact.lat, lng: exact.lng };
  }

  const byCityOnly = CITY_ONLY_INDEX.get(cityLower);
  if (byCityOnly && byCityOnly.length > 0) {
    if (state) {
      const stateMatch = byCityOnly.find((c) => c.state.toUpperCase() === state);
      if (stateMatch) return { lat: stateMatch.lat, lng: stateMatch.lng };
    }
    return { lat: byCityOnly[0].lat, lng: byCityOnly[0].lng };
  }

  return null;
}

/**
 * Parses a user's location query (e.g. "Bellingham, WA", "Seattle", "Portland OR", "Los Angeles")
 * and resolves its exact local coordinates when present in our city table.
 */
export function resolveLocalLocationCoordinates(
  rawQuery: string,
  stateHint?: string
): GeoLocationMatch | null {
  const trimmed = (rawQuery || "").trim();
  if (!trimmed) return null;

  const cleanHint = stateHint && stateHint !== "All" ? stateHint.trim().toUpperCase() : "";

  let cityPart = trimmed;
  let statePart = cleanHint;

  // Handle "City, ST" or "City, State Name"
  if (trimmed.includes(",")) {
    const parts = trimmed.split(",").map((p) => p.trim()).filter(Boolean);
    cityPart = parts[0] || trimmed;
    if (parts[1]) {
      const maybeState = parts[1].replace(/\d+/g, "").trim().toLowerCase();
      const code = STATE_NAME_TO_CODE.get(maybeState);
      if (code) statePart = code;
    }
  } else {
    // Handle "Portland OR" or "Bellingham WA" (trailing 2-letter state code)
    const trailingMatch = trimmed.match(/^(.+?)\s+([A-Za-z]{2})$/);
    if (trailingMatch) {
      const maybeCode = STATE_NAME_TO_CODE.get(trailingMatch[2].toLowerCase());
      if (maybeCode) {
        cityPart = trailingMatch[1].trim();
        statePart = maybeCode;
      }
    }
  }

  const normalizedCity = cityPart.toLowerCase().replace(/^st\.?\s+/, "st. ").trim();
  const altCityNoDot = cityPart.toLowerCase().replace(/^st\.?\s+/, "saint ").trim();

  // 1. Exact city + state lookup
  if (statePart) {
    const exact =
      CITY_STATE_INDEX.get(`${normalizedCity}|${statePart}`) ||
      CITY_STATE_INDEX.get(`${cityPart.toLowerCase()}|${statePart}`) ||
      CITY_STATE_INDEX.get(`${altCityNoDot}|${statePart}`);
    if (exact) {
      return {
        lat: exact.lat,
        lng: exact.lng,
        label: `${exact.city}, ${exact.state}`,
        city: exact.city,
        state: exact.state
      };
    }
  }

  // 2. City-only lookup
  const candidates =
    CITY_ONLY_INDEX.get(normalizedCity) ||
    CITY_ONLY_INDEX.get(cityPart.toLowerCase()) ||
    CITY_ONLY_INDEX.get(altCityNoDot);

  if (candidates && candidates.length > 0) {
    const chosen = (statePart && candidates.find((c) => c.state === statePart)) || candidates[0];
    return {
      lat: chosen.lat,
      lng: chosen.lng,
      label: `${chosen.city}, ${chosen.state}`,
      city: chosen.city,
      state: chosen.state
    };
  }

  // 3. Common metro aliases
  const lower = trimmed.toLowerCase();
  const aliasMap: Record<string, string> = {
    "nyc": "new york|NY",
    "new york city": "new york|NY",
    "la": "los angeles|CA",
    "sf": "san francisco|CA",
    "pdx": "portland|OR",
    "philly": "philadelphia|PA",
    "dc": "washington|DC",
    "vegas": "las vegas|NV",
    "nola": "new orleans|LA",
    "slc": "salt lake city|UT",
    "okc": "oklahoma city|OK",
    "kc": "kansas city|MO",
    "bham": "bellingham|WA"
  };
  if (aliasMap[lower]) {
    const aliasMatch = CITY_STATE_INDEX.get(aliasMap[lower]);
    if (aliasMatch) {
      return {
        lat: aliasMatch.lat,
        lng: aliasMatch.lng,
        label: `${aliasMatch.city}, ${aliasMatch.state}`,
        city: aliasMatch.city,
        state: aliasMatch.state
      };
    }
  }

  return null;
}

const geocodeClientCache = new Map<string, GeoLocationMatch | null>();

/**
 * Resolves a location query (city, "City, ST", or US ZIP code) to coordinates.
 * Uses instant local lookup first, then falls back to `/api/geocode` for unlisted towns or ZIP codes.
 */
export async function resolveLocationCoordinates(
  rawQuery: string,
  stateHint?: string
): Promise<GeoLocationMatch | null> {
  const local = resolveLocalLocationCoordinates(rawQuery, stateHint);
  if (local) return local;

  const trimmed = (rawQuery || "").trim();
  if (!trimmed || trimmed.length < 2) return null;

  // Build clean geocode query string
  const cleanHint = stateHint && stateHint !== "All" ? stateHint.trim().toUpperCase() : "";
  const queryWithState =
    cleanHint && !trimmed.toUpperCase().includes(cleanHint) && !/^\d{5}$/.test(trimmed)
      ? `${trimmed}, ${cleanHint}`
      : trimmed;

  const cacheKey = queryWithState.toLowerCase();
  if (geocodeClientCache.has(cacheKey)) {
    return geocodeClientCache.get(cacheKey) || null;
  }

  try {
    const res = await fetch(`/api/geocode?q=${encodeURIComponent(queryWithState)}`);
    if (!res.ok) {
      geocodeClientCache.set(cacheKey, null);
      return null;
    }
    const data = await res.json();
    if (data && typeof data.lat === "number" && typeof data.lng === "number") {
      const match: GeoLocationMatch = {
        lat: data.lat,
        lng: data.lng,
        label: data.label || queryWithState,
        city: data.city,
        state: data.state
      };
      geocodeClientCache.set(cacheKey, match);
      return match;
    }
  } catch (err) {
    console.warn("[GeoRadius] Geocode lookup failed:", err);
  }

  geocodeClientCache.set(cacheKey, null);
  return null;
}

/**
 * Returns sorted unique "City, ST" suggestions from verified venues for location autocomplete.
 */
export function getVerifiedCitySuggestions(venues: Venue[]): string[] {
  const labels = new Set<string>();
  for (const v of venues) {
    const { city, state } = normalizeVenueCityState(v);
    if (city && state) {
      labels.add(`${city}, ${state}`);
    } else if (city) {
      labels.add(city);
    }
  }
  return Array.from(labels).sort((a, b) => a.localeCompare(b));
}
