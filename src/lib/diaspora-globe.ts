import { topics } from "./data";
import { hrefFor } from "./site";

/**
 * Where the diaspora collection's records happened, for the globe at the top of its page. Each place abroad lists
 * its records; every record not placed abroad belongs to Ghana, the place the lines run back to. `quiet` marks the
 * places whose records are about slavery or killing, which get a still drawing with no joke in it.
 */
export type GlobePlace = {
  key: string;
  name: string;
  country: string;
  /** ISO 3166 numeric code, as the world atlas names its countries. */
  iso: string;
  lat: number;
  lon: number;
  quiet?: boolean;
  ids: string[];
};

export const ACCRA = { lat: 5.56, lon: -0.2 };

export const GLOBE_PLACES: GlobePlace[] = [
  { key: "london", name: "London", country: "United Kingdom", iso: "826", lat: 51.51, lon: -0.12, ids: ["dia-ghanaians-in-london", "dia-church-of-pentecost-uk", "dia-ghana-party-in-the-park", "dia-guba-awards", "dia-ghana-music-awards-uk", "dia-paul-boateng", "dia-john-akomfrah", "dia-ekow-eshun", "dia-ozwald-boateng", "dia-kwame-kwei-armah", "dia-abrantee-boateng", "dia-five-men-of-shama-1555"] },
  { key: "liverpool", name: "Liverpool and Cardiff", country: "United Kingdom", iso: "826", lat: 53.4, lon: -2.98, ids: ["dia-gold-coast-seamen-liverpool-cardiff"] },
  { key: "sheffield", name: "Sheffield and Rotherham", country: "United Kingdom", iso: "826", lat: 53.4, lon: -1.42, ids: ["dia-arthur-wharton"] },
  { key: "amsterdam", name: "Amsterdam", country: "Netherlands", iso: "528", lat: 52.31, lon: 4.95, ids: ["dia-ghanaians-in-amsterdam", "dia-true-teaching-of-christs-temple"] },
  { key: "delft", name: "Delft", country: "Netherlands", iso: "528", lat: 52.01, lon: 4.36, ids: ["dia-kwasi-boachi"] },
  { key: "hamburg", name: "Hamburg", country: "Germany", iso: "276", lat: 53.55, lon: 9.99, ids: ["dia-ghanaians-in-hamburg", "dia-ghanaians-in-germany"] },
  { key: "brescia", name: "Brescia and the north of Italy", country: "Italy", iso: "380", lat: 45.54, lon: 10.22, ids: ["dia-ghanaians-in-italy"] },
  { key: "castel-volturno", name: "Castel Volturno", country: "Italy", iso: "380", lat: 41.03, lon: 13.94, quiet: true, ids: ["dia-castel-volturno-massacre"] },
  { key: "lagos", name: "Lagos", country: "Nigeria", iso: "566", lat: 6.52, lon: 3.38, ids: ["dia-ghanaians-in-nigeria", "dia-ghana-must-go"] },
  { key: "johannesburg", name: "Johannesburg", country: "South Africa", iso: "710", lat: -26.19, lon: 28.05, ids: ["dia-ghanaians-in-johannesburg"] },
  { key: "new-york", name: "New York", country: "United States", iso: "840", lat: 40.84, lon: -73.91, ids: ["dia-ghanaians-in-the-bronx", "dia-ghanaian-americans", "dia-marcus-garvey", "dia-amy-ashwood-garvey", "dia-new-york-revolt-1712"] },
  { key: "washington", name: "Washington and the colleges", country: "United States", iso: "840", lat: 38.9, lon: -77.04, ids: ["dia-kente-stoles"] },
  { key: "chicago", name: "Chicago", country: "United States", iso: "840", lat: 41.88, lon: -87.63, ids: ["dia-ghanafest-chicago", "dia-virgil-abloh"] },
  { key: "huntsville", name: "Huntsville", country: "United States", iso: "840", lat: 34.73, lon: -86.59, ids: ["dia-yaa-gyasi"] },
  { key: "oklahoma", name: "Oklahoma and Galveston", country: "United States", iso: "840", lat: 35.5, lon: -97.5, ids: ["dia-alfred-sam"] },
  { key: "toronto", name: "Toronto", country: "Canada", iso: "124", lat: 43.7, lon: -79.42, ids: ["dia-ghanaians-in-toronto", "dia-ghanafest-toronto"] },
  { key: "jamaica", name: "Jamaica", country: "Jamaica", iso: "388", lat: 18.15, lon: -77.3, quiet: true, ids: ["dia-coromantee", "dia-tackys-revolt", "dia-accompong", "dia-kromanti-moore-town", "dia-nanny-of-the-maroons", "dia-cudjoe", "dia-jonkonnu", "dia-akan-names-and-words-in-the-caribbean", "dia-anansi-in-the-americas"] },
  { key: "st-john", name: "St John", country: "United States Virgin Islands", iso: "850", lat: 18.33, lon: -64.73, quiet: true, ids: ["dia-st-john-akwamu-insurrection-1733"] },
  { key: "antigua", name: "Antigua", country: "Antigua and Barbuda", iso: "028", lat: 17.12, lon: -61.85, quiet: true, ids: ["dia-prince-klaas"] },
  { key: "barbados", name: "Barbados", country: "Barbados", iso: "052", lat: 13.1, lon: -59.6, ids: ["dia-john-bryan-small"] },
  { key: "guyana", name: "Berbice and Demerara", country: "Guyana", iso: "328", lat: 6.4, lon: -57.9, quiet: true, ids: ["dia-berbice-rebellion-1763", "dia-quamina"] },
  { key: "suriname", name: "Suriname", country: "Suriname", iso: "740", lat: 5.85, lon: -55.2, ids: ["dia-winti", "dia-graman-kwasi"] },
  { key: "java", name: "Java", country: "Indonesia", iso: "360", lat: -7.71, lon: 110.0, quiet: true, ids: ["dia-belanda-hitam"] },
];

export type GlobeRecord = { id: string; href: string; name: string; kind: string; era?: string; line: string };
export type GlobeSpot = Omit<GlobePlace, "ids"> & { records: GlobeRecord[] };

const firstSentence = (s: string) => (s.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? s).slice(0, 240);

const record = (id: string): GlobeRecord => {
  const t = topics.diaspora.find((x) => x.id === id);
  if (!t) throw new Error(`diaspora globe: no record ${id}`);
  return { id, href: hrefFor(id), name: t.name, kind: t.kind, ...(t.era ? { era: t.era } : {}), line: firstSentence(t.summary) };
};

/** The places abroad with their records, then Ghana with every record not placed abroad. */
export function globeSpots(): { abroad: GlobeSpot[]; ghana: GlobeSpot } {
  const placed = new Set(GLOBE_PLACES.flatMap((p) => p.ids));
  const abroad = GLOBE_PLACES.map(({ ids, ...p }) => ({ ...p, records: ids.map(record) }));
  const home = topics.diaspora.filter((t) => !placed.has(t.id)).map((t) => record(t.id));
  return { abroad, ghana: { key: "ghana", name: "Ghana", country: "Ghana", iso: "288", lat: ACCRA.lat, lon: ACCRA.lon, records: home } };
}
