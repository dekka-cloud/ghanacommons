/**
 * PlacesGH (https://placesgh.dev) is an open directory of 20,000 places in Ghana, built by Albert Dugba from OpenStreetMap,
 * Overture Maps and the Ministry of Health's facility list. Its data is under the ODbL, so the map fetches it live and
 * shows it with credit, and none of it is copied into data/*.json.
 */
import type { PlaceKind } from "@/components/instruments";

export const PLACESGH = "https://api.placesgh.dev/v1";

export interface PgPlace {
  id: string;
  name: string;
  category: string;
  location: { lat: number; lng: number };
  area?: {
    region?: { name: string } | null;
    district?: { name: string } | null;
    locality?: { name: string } | null;
    neighbourhood?: { name: string } | null;
  };
  distance_m?: number | null;
}

export interface PgLocality {
  id: string;
  name: string;
  type: string;
  location: { lat: number; lng: number };
  population?: number | null;
  region?: { name: string } | null;
}

/** The layers a visitor can switch on around a place. The first is on from the start. */
export const LAYERS = [
  { key: "sights", label: "Sights and markets", kind: "site" as PlaceKind, categories: ["tourism", "shopping.market"], radius: 25000 },
  { key: "schools", label: "Schools", kind: "school" as PlaceKind, categories: ["education"], radius: 6000 },
  { key: "faith", label: "Churches and mosques", kind: "church" as PlaceKind, categories: ["religion"], radius: 6000 },
  { key: "health", label: "Health", kind: "clinic" as PlaceKind, categories: ["health"], radius: 8000 },
  { key: "banks", label: "Banks", kind: "bank" as PlaceKind, categories: ["finance.bank"], radius: 8000 },
] as const;
export type LayerKey = (typeof LAYERS)[number]["key"];

/** Hotels, guest houses and resorts are places to sleep, not sights, so the sights layer leaves them out. */
const LODGING = /^tourism\.(hotel|guest_house|resort)$/;

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const r = await fetch(`${PLACESGH}${path}`, { signal });
  if (!r.ok) throw new Error(`PlacesGH answered ${r.status}`);
  return r.json() as Promise<T>;
}

export async function nearby(layer: LayerKey, lat: number, lng: number, signal?: AbortSignal): Promise<PgPlace[]> {
  const spec = LAYERS.find((l) => l.key === layer)!;
  const lists = await Promise.all(
    spec.categories.map((c) =>
      get<{ data: PgPlace[] }>(`/places?category=${c}&near=${lat.toFixed(5)},${lng.toFixed(5)}&radius=${spec.radius}&limit=${layer === "sights" ? 100 : 60}`, signal).then(
        (r) => r.data,
      ),
    ),
  );
  return lists.flat().filter((p) => !LODGING.test(p.category));
}

export async function searchPlaces(q: string, signal?: AbortSignal): Promise<PgPlace[]> {
  return (await get<{ data: PgPlace[] }>(`/places?q=${encodeURIComponent(q)}&limit=6`, signal)).data;
}

export async function searchTowns(q: string, signal?: AbortSignal): Promise<PgLocality[]> {
  return (await get<{ data: PgLocality[] }>(`/localities?q=${encodeURIComponent(q)}&limit=5`, signal)).data;
}

export async function placeById(id: string, signal?: AbortSignal): Promise<PgPlace> {
  const r = await get<PgPlace | { data: PgPlace }>(`/places/${encodeURIComponent(id)}`, signal);
  return "data" in r ? r.data : r;
}

/** The drawing that stands for a PlacesGH category, chosen from the name where the category is too broad. */
export function kindOf(p: { name: string; category: string }): PlaceKind {
  const n = p.name.toLowerCase();
  const c = p.category;
  if (c.startsWith("tourism.heritage") || c === "tourism.attraction") {
    if (/castle|fort\b/.test(n)) return "fort";
    if (/mosque/.test(n)) return "mosque";
    if (/palace/.test(n)) return "palace";
    if (/church|cathedral|chapel/.test(n)) return "church";
    if (/shrine/.test(n)) return "shrine";
    if (/grove|forest|sacred|falls|hill/.test(n)) return "grove";
    return "site";
  }
  if (c === "tourism.museum") return "gallery";
  if (c === "tourism.park") return "grove";
  if (c === "tourism.beach") return "beach";
  if (c.startsWith("shopping")) return "market";
  if (c === "religion.mosque") return "mosque";
  if (c === "religion.church") return "church";
  if (c.startsWith("religion")) return "shrine";
  if (c.startsWith("education")) return "school";
  if (c.startsWith("health")) return "clinic";
  if (c.startsWith("finance")) return "bank";
  return "site";
}

const WORDS: Record<string, string> = {
  "tourism.heritage": "Heritage site",
  "tourism.attraction": "Sight",
  "tourism.museum": "Museum",
  "tourism.park": "Park",
  "tourism.beach": "Beach",
  "shopping.market": "Market",
  "shopping.mall": "Shopping mall",
  "shopping.supermarket": "Supermarket",
  "religion.church": "Church",
  "religion.mosque": "Mosque",
  "religion.other": "Place of worship",
  "education.school.basic": "Basic school",
  "education.school.primary": "Primary school",
  "education.school.jhs": "Junior high school",
  "education.school.shs": "Senior high school",
  "education.school.kindergarten": "Kindergarten",
  "education.university": "University",
  "education.university.technical": "Technical university",
  "education.college": "College",
  "education.college.education": "College of education",
  "education.college.nursing": "Nursing college",
  "education.tvet": "Technical school",
  "health.hospital": "Hospital",
  "health.clinic": "Clinic",
  "health.chps": "Community health post",
  "health.polyclinic": "Polyclinic",
  "health.maternity": "Maternity home",
  "health.pharmacy": "Pharmacy",
  "health.chemical_seller": "Chemical seller",
  "health.dentist": "Dentist",
  "health.eye_clinic": "Eye clinic",
  "health.laboratory": "Laboratory",
  "finance.bank": "Bank",
  "finance.atm": "Cash machine",
};

/** "Heritage site", "Senior high school" and so on, in sentence case. */
export function categoryWord(c: string): string {
  if (WORDS[c]) return WORDS[c];
  const last = c.split(".").pop() ?? c;
  const w = last.replace(/_/g, " ");
  return w.charAt(0).toUpperCase() + w.slice(1);
}

/** Where a PlacesGH place is, as "Elmina, Central Region". */
export function whereOf(p: PgPlace): string {
  const a = p.area;
  const town = a?.locality?.name ?? a?.neighbourhood?.name;
  const region = a?.region?.name ? `${a.region.name} Region` : "";
  return [town, region].filter(Boolean).join(", ");
}

/** Metres between two points on the earth. */
export function metres(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const r = 6371008.8;
  const t = Math.PI / 180;
  const dLat = (b.lat - a.lat) * t;
  const dLng = (b.lng - a.lng) * t;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}

/** "450 m", "1.2 km", "18 km". */
export function distanceWords(m: number): string {
  if (m < 950) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  if (m < 9500) return `${(m / 1000).toFixed(1).replace(/\.0$/, "")} km`;
  return `${Math.round(m / 1000)} km`;
}
