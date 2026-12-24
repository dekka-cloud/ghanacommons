import viewsRaw from "../../data/views.json";
import type { TopicKey } from "./schema";
import {
  allEntries,
  artifacts,
  customs,
  sport,
  transport,
  directory,
  festivals,
  food,
  naming,
  peoples,
  places,
  proverbs,
  recordings,
  regions,
  rhythms,
  stats,
  stories,
  topics,
  writings,
  type EntryKind,
  type UnifiedEntry,
} from "./data";

export type CollectionKey =
  | "regions"
  | "peoples"
  | "names"
  | "rhythms"
  | "festivals"
  | "proverbs"
  | "stories"
  | "objects"
  | "symbols"
  | "food"
  | "places"
  | "recordings"
  | "archives"
  | "reading"
  | "customs"
  | "markets"
  | "transport"
  | "sport"
  | "art"
  | "fashion"
  | "faith"
  | TopicKey;

export interface Collection {
  key: CollectionKey;
  title: string;
  count: number;
  /** Hue angle for the collection's one colour. */
  hue: number;
  /** One sentence, shown under the title and in captions. */
  blurb: string;
  /** File name under /api/v1. */
  api: string;
}

/** Symbols are stored with the other artifacts and shown as a collection of their own. */
export const symbols = artifacts.filter((a) => a.medium === "Symbol");
export const madeObjects = artifacts.filter((a) => a.medium !== "Symbol");
const SYMBOL_IDS = new Set(symbols.map((s) => s.id));
/** Markets are stored with the other places and shown as a collection of their own. */
export const markets = places.filter((p) => p.category === "Market");
export const historicPlaces = places.filter((p) => p.category !== "Market");
const MARKET_IDS = new Set(markets.map((m) => m.id));
/** Art, Fashion and Faith gather records that keep their own pages in other collections. */
export const views = viewsRaw as { art: string[]; fashion: string[]; faith: string[] };

export const every: Collection[] = [
  { key: "regions", title: "Regions", count: regions.length, hue: 149, api: "regions", blurb: "Sixteen regions, each linked to its capital, languages, peoples, festivals and food." },
  { key: "peoples", title: "Peoples", count: peoples.length, hue: 18, api: "peoples", blurb: "The peoples of Ghana, with their languages, greetings and the regions they live in." },
  { key: "names", title: "Names", count: naming.length, hue: 280, api: "naming", blurb: "How a child is named by day of birth, birth order and circumstance among the Akan, Ga, Ewe, Dagomba, Nzema and others." },
  { key: "rhythms", title: "Rhythms", count: rhythms.length, hue: 215, api: "rhythms", blurb: "Bell patterns and drum parts you can play in the browser, with the dances and occasions they belong to." },
  { key: "festivals", title: "Festivals", count: festivals.length, hue: 345, api: "festivals", blurb: "Festivals around the year, with their towns, rites and the months they fall in." },
  { key: "proverbs", title: "Proverbs", count: proverbs.length, hue: 313, api: "proverbs", blurb: "Proverbs in nineteen languages, from Twi and Ga to Dagbani, Buli and Nzema, each with its literal wording and the sense people take from it." },
  { key: "stories", title: "Stories", count: stories.length, hue: 35, api: "stories", blurb: "Ananse tales, origin stories and legends as they were told and written down. The ones printed long enough ago to be out of copyright are here in full." },
  { key: "objects", title: "Objects", count: madeObjects.length, hue: 84, api: "artifacts", blurb: "Goldweights, cloth, stools and regalia photographed by the museums that hold them, with what each kind of object is for." },
  { key: "symbols", title: "Symbols", count: symbols.length, hue: 0, api: "symbols", blurb: "Adinkra and the symbols of the Ewe, Ga and Dagomba, each with its meaning and a drawing where an open one exists." },
  { key: "food", title: "Food", count: food.length, hue: 116, api: "food", blurb: "Dishes and ingredients, with the regions and festivals they belong to." },
  { key: "customs", title: "Customs", count: customs.length, hue: 264, api: "customs", blurb: "Outdoorings, puberty rites, marriages, funerals and the games and celebrations in between, recorded people by people." },
  { key: "faith", title: "Faith", count: views.faith.length, hue: 232, api: "faith", blurb: "Mosques, churches and shrines, how Islam and Christianity came, and the rites, prayers and holy days people keep." },
  { key: "places", title: "Places", count: historicPlaces.length, hue: 247, api: "places", blurb: "Forts, palaces, mosques and shrines, from Larabanga in the north to the castles on the coast." },
  { key: "markets", title: "Markets", count: markets.length, hue: 66, api: "markets", blurb: "Markets and the days they meet, from Kejetia and Makola to the six-day round of Dagbon and the three-day round of the Upper East." },
  { key: "transport", title: "Transport", count: transport.length, hue: 165, api: "transport", blurb: "Trotros, lorry stations and the slogans painted on them, with the routes of Accra mapped from open survey data." },
  { key: "art", title: "Art", count: views.art.length, hue: 296, api: "art", blurb: "Carvers and painters, coffin makers and the artists of today, with the galleries where their work is shown and their own words about it." },
  { key: "fashion", title: "Fashion", count: views.fashion.length, hue: 8, api: "fashion", blurb: "Kente, smocks, beads, wax prints and hair, from the weaving towns and bead markets to the fashion weeks of Accra." },
  { key: "sport", title: "Sport", count: sport.length, hue: 132, api: "sport", blurb: "The matches, fights and athletes Ghana remembers, from the Africa Cup wins of the 1960s to the boxers of Bukom." },
  { key: "music", title: "Music", count: topics.music.length, hue: 322, api: "music", blurb: "Palm-wine and highlife, gospel, hiplife, azonto and Kumasi drill, with the musicians, the records and the halls where they played." },
  { key: "film", title: "Film and radio", count: topics.film.length, hue: 205, api: "film", blurb: "The Gold Coast Film Unit, Kumawood and the painted posters, the Concert Party, GBC and the radio stations people grew up with." },
  { key: "dance", title: "Dance", count: topics.dance.length, hue: 356, api: "dance", blurb: "Adowa, kete, agbadza, bamaya, takai, kpanlogo and azonto: who dances them, when, and the rhythms they move to." },
  { key: "games", title: "Games", count: topics.games.length, hue: 100, api: "games", blurb: "Oware, ampe, chaskele and the other games played in compounds, schoolyards and on the street, with their rules and words." },
  { key: "lives", title: "Lives", count: topics.lives.length, hue: 42, api: "lives", blurb: "The people Ghana remembers, from Okomfo Anokye and Yaa Asantewaa to Philip Quaque, Efua Sutherland and Theodosia Okoh." },
  { key: "kingdoms", title: "Kingdoms", count: topics.kingdoms.length, hue: 58, api: "kingdoms", blurb: "Asante, Dagbon, Gonja, Akwamu, Anlo and the other states, with their founders, stools and skins, rulers and palaces." },
  { key: "crafts", title: "Crafts", count: topics.crafts.length, hue: 74, api: "crafts", blurb: "Weaving, carving, beadmaking, pottery, smithing and coffin making, with the towns where each is done and the words for the work." },
  { key: "nature", title: "Nature", count: topics.nature.length, hue: 140, api: "nature", blurb: "Sacred groves and animals, healing plants, the parks, the Volta and the coast, and what people believe about them." },
  { key: "schools", title: "Schools", count: topics.schools.length, hue: 28, api: "schools", blurb: "Mfantsipim, Achimota, Wesley Girls' and 130 other senior high schools, with the universities and colleges, their founders, mottoes and alumni." },
  { key: "data", title: "Data", count: topics.data.length, hue: 182, api: "data", blurb: "Censuses from 1891 to 2021, household and health surveys, election results, maps and open data portals, with where to download each." },
  { key: "languages", title: "Languages", count: topics.languages.length, hue: 262, api: "languages", blurb: "The languages of Ghana, from Twi, Ewe, Dagbani and Ga to Buli, Nkonya and the sign languages, with where each is spoken and how people greet in it." },
  { key: "history", title: "History", count: topics.history.length, hue: 24, api: "history", blurb: "Ghana's history in dated events, from the Kintampo farmers of 2500 BC and the forts of the Atlantic trade to independence, the coups, every election of the Fourth Republic and the return of the Asante gold in 2024." },
  { key: "words", title: "Words", count: topics.words.length, hue: 300, api: "words", blurb: "Chale, dumsor, abrokyire and the other words of Ghanaian English and Pidgin, with what they mean and the languages they came from." },
  { key: "cloth", title: "Cloth", count: topics.cloth.length, hue: 12, api: "cloth", blurb: "Kente designs, wax prints, adinkra cloth and smocks by the names Ghanaians gave them, with what each name means." },
  { key: "place-names", title: "Place names", count: topics["place-names"].length, hue: 190, api: "place-names", blurb: "What the names of Ghana's towns and neighbourhoods mean, from Nkran, the ants that gave Accra its name, to the kum tree of Kumasi." },
  { key: "architecture", title: "Architecture", count: topics.architecture.length, hue: 36, api: "architecture", blurb: "Asante shrine houses, the mud mosques of the north, painted compounds, Jamestown's Brazilian houses and the modern buildings of Accra, with their architects." },
  { key: "money", title: "Stamps and money", count: topics.money.length, hue: 92, api: "money", blurb: "Gold dust and cowries, the pound and every cedi, and the stamps Ghana has printed since 1957, with who and what is on them." },
  { key: "diaspora", title: "Diaspora", count: topics.diaspora.length, hue: 226, api: "diaspora", blurb: "Du Bois and Angelou in Accra, the Rastafari of Ghana, Ghanaians in London and the Bronx, and the Year of Return." },
  { key: "press", title: "Newspapers", count: topics.press.length, hue: 50, api: "press", blurb: "Ghana's newspapers and magazines from the Royal Gold Coast Gazette of 1822 to the Daily Graphic, with the publishers and journalists who made them." },
  { key: "scenes", title: "Scenes", count: topics.scenes.length, hue: 334, api: "scenes", blurb: "Skateboarding in Accra and surfing at Busua, the streetwear labels and zines, and the artist-run spaces of Accra and Kumasi, with the collectives and studios behind them." },
  { key: "neighbourhoods", title: "Neighbourhoods", count: topics.neighbourhoods.length, hue: 157, api: "neighbourhoods", blurb: "How the quarters of Accra, Kumasi, Tamale and the other towns began, from James Town, Osu and Nima to Adum, Suame Magazine and the zongos of the north." },
  { key: "recordings", title: "Recordings", count: recordings.length, hue: 198, api: "recordings", blurb: "Songs, drumming, speeches and newsreels from the Gold Coast and Ghana. Each is linked to the archive that holds it, and plays here where its licence allows." },
  { key: "archives", title: "Archives", count: directory.length, hue: 182, api: "directory", blurb: "Outside archives, museums and datasets worth knowing, each one checked and linked." },
  { key: "reading", title: "Reading", count: writings.length, hue: 51, api: "writings", blurb: "Books, journals and essays on Ghanaian history and culture. The ones out of copyright open here to read page by page, and the others link to a copy you can read or borrow." },
];


/** The collections with records in them. One that is still being gathered stays out of the menus, the pages and the API until it has some. */
export const collections: Collection[] = every.filter((c) => c.count > 0);

export const totalRecords = stats.totalRecords;

export function getCollection(key: string): Collection | undefined {
  return collections.find((c) => c.key === key);
}

/** Collections whose records have their own page. */
export const KIND_TO_COLLECTION: Record<EntryKind, CollectionKey> = {
  region: "regions",
  people: "peoples",
  artifact: "objects",
  festival: "festivals",
  rhythm: "rhythms",
  proverb: "proverbs",
  food: "food",
  place: "places",
  story: "stories",
  recording: "recordings",
  custom: "customs",
  sport: "sport",
  transport: "transport",
  music: "music",
  film: "film",
  dance: "dance",
  games: "games",
  lives: "lives",
  kingdoms: "kingdoms",
  crafts: "crafts",
  nature: "nature",
  data: "data",
  schools: "schools",
  languages: "languages",
  history: "history",
  words: "words",
  cloth: "cloth",
  "place-names": "place-names",
  architecture: "architecture",
  money: "money",
  diaspora: "diaspora",
  press: "press",
  scenes: "scenes",
  neighbourhoods: "neighbourhoods",
};

export const PREFIX: Array<[string, CollectionKey, boolean]> = [
  ["reg-", "regions", true],
  ["ppl-", "peoples", true],
  ["art-", "objects", true],
  ["fest-", "festivals", true],
  ["rhy-", "rhythms", true],
  ["prv-", "proverbs", true],
  ["food-", "food", true],
  ["plc-", "places", true],
  ["nam-", "names", false],
  ["dir-", "archives", false],
  ["wri-", "reading", true],
  ["sto-", "stories", true],
  ["rec-", "recordings", true],
  ["cus-", "customs", true],
  ["spt-", "sport", true],
  ["trn-", "transport", true],
  ["mus-", "music", true],
  ["flm-", "film", true],
  ["dnc-", "dance", true],
  ["gam-", "games", true],
  ["lif-", "lives", true],
  ["kng-", "kingdoms", true],
  ["crf-", "crafts", true],
  ["nat-", "nature", true],
  ["dat-", "data", true],
  ["sch-", "schools", true],
  ["lng-", "languages", true],
  ["his-", "history", true],
  ["wrd-", "words", true],
  ["clo-", "cloth", true],
  ["pln-", "place-names", true],
  ["arc-", "architecture", true],
  ["mny-", "money", true],
  ["dia-", "diaspora", true],
  ["prs-", "press", true],
  ["scn-", "scenes", true],
  ["nbh-", "neighbourhoods", true],
];

/** The collection a record is shown in. */
export function collectionFor(e: { id: string; kind: EntryKind }): CollectionKey {
  return SYMBOL_IDS.has(e.id) ? "symbols" : MARKET_IDS.has(e.id) ? "markets" : KIND_TO_COLLECTION[e.kind];
}

export function slugOf(id: string): string {
  const hit = PREFIX.find(([p]) => id.startsWith(p));
  return hit ? id.slice(hit[0].length) : id;
}

export function collectionOf(id: string): CollectionKey | undefined {
  if (SYMBOL_IDS.has(id)) return "symbols";
  if (MARKET_IDS.has(id)) return "markets";
  return PREFIX.find(([p]) => id.startsWith(p))?.[1];
}

/** The page for a record, or the anchor on its collection page when it has no page of its own. */
export function hrefFor(id: string): string {
  const hit = PREFIX.find(([p]) => id.startsWith(p));
  if (!hit) return "/";
  if (SYMBOL_IDS.has(id)) return `/symbols/${slugOf(id)}`;
  if (MARKET_IDS.has(id)) return `/markets/${slugOf(id)}`;
  return hit[2] ? `/${hit[1]}/${slugOf(id)}` : `/${hit[1]}#${id}`;
}

export function entryFor(collection: string, slug: string): UnifiedEntry | undefined {
  return allEntries.find((e) => collectionFor(e) === collection && slugOf(e.id) === slug);
}

export function entriesIn(collection: CollectionKey): UnifiedEntry[] {
  return allEntries.filter((e) => collectionFor(e) === collection);
}

export function regionName(id: string): string {
  return regions.find((r) => r.id === id)?.name ?? id;
}

/** How a region reads inside a sentence ("in the Upper East", "in Ashanti"). */
export function regionPhrase(id: string): string {
  const name = regionName(id);
  if (["Upper West", "Upper East", "North East"].includes(name)) return `the ${name}`;
  if (["Northern", "Eastern", "Volta", "Western", "Central"].includes(name)) return `the ${name} Region`;
  return name;
}

export function peopleName(id: string): string {
  const full = peoples.find((p) => p.id === id)?.name ?? id;
  return full.replace(/\s*\(.*\)$/, "");
}

/** Category values are stored in Title Case; on the page they read as plain words ("Sacred and vernacular architecture"). */
export function plainCase(value: string): string {
  return value.replace(/\s*&\s*/g, " and ").replace(/(?<=.)\b[A-Z][a-z]+/g, (word) => word.toLowerCase());
}

const LANGUAGE_CODES: Array<[RegExp, string]> = [
  [/fante/i, "fat"],
  [/twi/i, "tw"],
  [/akan|asante|akuapem|bono/i, "ak"],
  [/dangme|krobo|\bada\b/i, "ada"],
  [/\bga\b/i, "gaa"],
  [/ewe/i, "ee"],
  [/dagbani|dagomba/i, "dag"],
  [/gurene|gurune|frafra|farefare/i, "gur"],
  [/dagaare|dagaaba/i, "dga"],
  [/nzema/i, "nzi"],
  [/mampruli|mamprusi/i, "maw"],
  [/konkomba|likpakpaln/i, "xon"],
  [/kusaal|kusasi/i, "kus"],
  [/kasem|kasena/i, "xsm"],
  [/buli|builsa/i, "bwu"],
  [/gonja/i, "gjn"],
  [/hausa/i, "ha"],
];

/** The language tag for a Ghanaian language name, so screen readers and translators know the text is not English. */
export function langCode(language: string | undefined): string | undefined {
  if (!language) return undefined;
  return LANGUAGE_CODES.find(([pattern]) => pattern.test(language))?.[1];
}

/** Open Graph and X card fields for a page, with the share card of its collection. */
export function shareCard(card: string, title: string, description: string, path: string) {
  const image = { url: `/og/${card}.png`, width: 1200, height: 630, alt: card === "home" ? "Ghana Commons, an open library of Ghanaian culture" : `${title}, Ghana Commons` };
  return {
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: "Ghana Commons", type: "website" as const, images: [image] },
    twitter: { card: "summary_large_image" as const, title, description, images: [image.url] },
  };
}

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** First spelling of a name field such as "Kojo / Kwadwo". */
export function firstName(value?: string): string {
  return (value ?? "").split("/")[0].trim();
}

/** Decimal degrees from a string such as "9.2178° N, 1.8594° W". */
export function parseCoordinates(value: string): { lat: number; lon: number } | null {
  const m = value.match(/([\d.]+)°\s*([NS]),\s*([\d.]+)°\s*([EW])/);
  if (!m) return null;
  return { lat: Number(m[1]) * (m[2] === "S" ? -1 : 1), lon: Number(m[3]) * (m[4] === "W" ? -1 : 1) };
}

export const SITE = {
  name: "Ghana Commons",
  url: "https://ghanacommons.org",
  repo: "https://github.com/dekka-cloud/ghanacommons",
  email: "ghanacommons@dekka.cloud",
  description: "An open library of Ghanaian culture, with records from all sixteen regions that are free to read and to reuse.",
};
