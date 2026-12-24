/**
 * Finds each record in other open datasets and writes the identifiers that pass every check into its externalIds.
 *
 *   npx tsx scripts/match-ids.ts                 match and report, writing nothing to data/
 *   npx tsx scripts/match-ids.ts --write         write the matches into data/*.json
 *   npx tsx scripts/match-ids.ts lives music     only these collections
 *   npx tsx scripts/match-ids.ts --search        also search Wikidata by name for records nothing else found
 *   npx tsx scripts/match-ids.ts --offline       use only what is already cached in .cache/match-ids
 *
 * A record's Wikidata item can come from three places, in order of trust:
 *   1. a Wikidata page the record already cites among its sources;
 *   2. the item of an English Wikipedia article the record cites, when the article's title is the record's name;
 *   3. a Wikidata item in or about Ghana whose English label or alias is the record's name or one of its other
 *      names. Those items are fetched in bulk from the Wikidata Query Service, a few queries for the whole
 *      country, which asks far less of Wikidata than one search per record. With --search, records still without
 *      a candidate are also searched one by one with wbsearchentities.
 * Every candidate must pass three checks: its label or an alias is the record's name or one of its other names;
 * it is the right sort of thing (a person for a life, a taxon for an animal, an ethnic group for a people); and it
 * is in Ghana or about Ghana (country, citizenship, country of origin or indigenous to Ghana, a located-in chain
 * that reaches Ghana, or an ethnic group of Ghana). A record gets an item only when exactly one candidate passes,
 * and an item matched by two records of one collection goes to review for both.
 *
 * GeoNames (P1566), MusicBrainz (P434 artist, P436 release group), Getty AAT (P1014), ISO 639-3 (P220) and
 * Glottolog (P1394) are read from the matched item. Languages are also matched by name against Glottolog's own
 * list of the languages of Ghana, and a disagreement between the two sends the language to review.
 *
 * Near misses are written to .cache/match-ids/review.json for a person to look at; they never reach data/.
 * Requests go one at a time with a pause, back off when the server says so, and carry only the bot's name below.
 */
import fs from "node:fs";
import path from "node:path";
import { EXTERNAL_IDS, type ExternalIdKey } from "../src/lib/vocab";

const UA = "GhanaCommonsBot/1.0 (open heritage library)";
const DATA = path.join(process.cwd(), "data");
const CACHE = path.join(process.cwd(), ".cache", "match-ids");
const PAUSE_MS = 1000;
const args = process.argv.slice(2);
const WRITE = args.includes("--write");
const OFFLINE = args.includes("--offline");
const SEARCH = args.includes("--search");
const ONLY = args.filter((a) => !a.startsWith("--"));

/** Ghana, and the states that came before it on the same ground. */
const GHANA = ["Q117", "Q503623", "Q722071", "Q5555325", "Q797527"];
const GH_VALUES = `VALUES ?gh { ${GHANA.map((q) => `wd:${q}`).join(" ")} }`;
/** Each way an item can be in or about Ghana, as the part of a query that finds such items. */
const MEMBERSHIP: Array<[string, string]> = [
  ["country is Ghana (P17)", `${GH_VALUES} ?i wdt:P17 ?gh .`],
  ["citizen of Ghana (P27)", `${GH_VALUES} ?i wdt:P27 ?gh .`],
  ["from Ghana (P495, P1532, P2341 or P3842)", `${GH_VALUES} ?i wdt:P495|wdt:P1532|wdt:P2341|wdt:P3842 ?gh .`],
  ["of a people of Ghana (P172)", `?i wdt:P172 ?p . ?p wdt:P17|wdt:P2341 wd:Q117 .`],
  ["located in or indigenous to a place in Ghana (P131, P276, P706, P2341 or P3842)", `?i wdt:P131|wdt:P276|wdt:P706|wdt:P2341|wdt:P3842 ?x . ?x wdt:P17 wd:Q117 . FILTER NOT EXISTS { ?i wdt:P17 ?any }`],
];
const PROPS = ["P31", "P225", "P1566", "P434", "P436", "P1014", "P220", "P1394"];
const NOT_A_THING = new Set(["Q4167410", "Q13406463", "Q4167836", "Q101352", "Q202444", "Q12308941", "Q11879590", "Q3409032", "Q13442814", "Q11266439", "Q17633526", "Q22808320"]);
const LANGUAGE_CLASSES = new Set(["Q34770", "Q33384", "Q34228", "Q1288568", "Q33742", "Q20162172", "Q25295", "Q399495", "Q838296", "Q1149626"]);

/** Collections whose records are matched by name. The others are matched only through what their sources cite. */
const BY_NAME = ["regions", "peoples", "languages", "kingdoms", "places", "festivals", "lives", "music", "film", "nature", "schools", "crafts", "dance", "games", "data", "history", "cloth", "place-names", "architecture", "money", "diaspora", "press", "scenes", "neighbourhoods", "sport", "food", "customs"];
/** Words and the rest share their names with villages, films and songs too often to be matched by name alone. */
const CITED_ONLY = ["words", "artifacts", "writings", "stories"];
/** Collections and kinds whose records are places, the only ones a geographic item (one with a GeoNames id) may match. */
const PLACE_COLLECTIONS = new Set(["regions", "places", "place-names", "architecture", "schools"]);
const PLACE_KINDS = new Set(["Park", "Water", "Grove", "Venue", "Theatre", "Town", "Place", "City", "Village", "District", "Landmark", "Building", "Station", "Community"]);
/** Films, songs, albums and books, which only a record of that kind may match. */
const CREATIVE = new Set(["Q11424", "Q5398426", "Q482994", "Q134556", "Q7366", "Q7725634", "Q571", "Q47461344", "Q105543609", "Q24856", "Q506240", "Q1259759", "Q169930", "Q208569", "Q2031291"]);
const CREATIVE_KINDS = new Set(["Record", "Film", "Programme", "Document", "Newspaper", "Magazine"]);
/** A settlement or district, by the English name of its class. */
const SETTLEMENT = /\b(human settlement|village|town|city|suburb|neighbou?rhood|district|municipality|locality|hamlet|capital|quarter|commune|bridge|dam|river|lake|lagoon)\b/i;
/** The sort of item a record of a collection, or of one kind, may match, by the English name of the item's class. */
const EXPECT: Array<[collection: string, kind: string | null, pattern: RegExp]> = [
  ["regions", null, /\bregion\b/i],
  ["peoples", null, /ethnic|people|tribe|\bnation\b/i],
  ["festivals", null, /festival|holiday|celebration|observance|ceremony|event|rite|ritual|carnival|durbar/i],
  ["dance", null, /dance/i],
  ["games", null, /game|sport|play|pastime|toy/i],
  ["food", null, /food|dish|drink|beverage|cuisine|snack|soup|stew|sauce|bread|porridge|condiment|spice|staple|ingredient|fruit|vegetable|cereal|meal|dessert|confection|delicacy|wine|beer|liquor|alcohol/i],
  ["cloth", null, /textile|fabric|cloth|pattern|garment|clothing|design|motif|print|kente/i],
  ["customs", null, /rite|ritual|ceremony|festival|holiday|custom|tradition|practice|game|observance|celebration|belief|religion|marriage|funeral|initiation|naming|dance|day/i],
  ["data", null, /data|census|survey|portal|website|map|statistic/i],
  ["kingdoms", "Kingdom", /state|kingdom|empire|polity|chiefdom|confedera|traditional area|country|monarchy|sultanate|realm/i],
  ["kingdoms", "Office", /position|title|office|monarch|ruler|chief|king|queen|stool|regalia/i],
  ["kingdoms", "Event", /event|war|battle|conflict|treaty|massacre|siege|uprising|rebellion|expedition|invasion/i],
  ["music", "Genre", /genre|music|style|movement/i],
  ["music", "Band", /band|group|ensemble|orchestra|duo|choir/i],
  ["music", "Record", /album|single|song|record|extended play|composition|musical work|release/i],
  ["music", "Venue", /venue|hotel|club|hall|theatre|theater|building|bar|arena|stadium/i],
  ["crafts", "Craft", /craft|art|technique|object|textile|doll|sculpture|pottery|bead|weaving|carving|genre|tradition|garment|clothing|figurine|casket|coffin|instrument|tool|industry|occupation/i],
];
const classNames = new Map<string, string>();
const PERSON_KINDS = new Set(["Person", "Musician", "Filmmaker", "Maker", "Architect", "Journalist"]);
const TAXON_KINDS = new Set(["Animal", "Plant"]);

type Rec = Record<string, unknown> & { id: string; externalIds?: Partial<Record<ExternalIdKey, string>> };
type Entity = { labels: string[]; description: string; claims: Record<string, string[]>; ghana?: string; birth?: boolean };
type Via = "cited" | "wikipedia" | "name" | "search";
type Review = { id: string; collection: string; name: string; reason: string; candidates: Array<{ qid: string; label: string; description: string; via: string; failed: string[] }> };

// ---------- the cache, so a second run sends nothing it has sent before ----------
fs.mkdirSync(CACHE, { recursive: true });
const load = <T,>(name: string, empty: T): T => (fs.existsSync(path.join(CACHE, name)) ? (JSON.parse(fs.readFileSync(path.join(CACHE, name), "utf8")) as T) : empty);
const queries: Record<string, Array<Record<string, string>>> = load("sparql.json", {});
const wikiTitles: Record<string, string | null> = load("wikipedia.json", {});
const searches: Record<string, string[]> = load("searches.json", {});
function saveCache() {
  fs.writeFileSync(path.join(CACHE, "sparql.json"), JSON.stringify(queries));
  fs.writeFileSync(path.join(CACHE, "wikipedia.json"), JSON.stringify(wikiTitles));
  fs.writeFileSync(path.join(CACHE, "searches.json"), JSON.stringify(searches));
}

// ---------- one request at a time, with a pause, backing off when asked ----------
let last = 0;
let sent = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function request(url: string, init: RequestInit = {}, tries = 8): Promise<unknown> {
  if (OFFLINE) throw new Error("offline");
  for (let attempt = 0; attempt < tries; attempt++) {
    const wait = last + PAUSE_MS - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    sent++;
    let res: Response;
    try {
      res = await fetch(url, { ...init, headers: { "User-Agent": UA, Accept: "application/json", ...(init.headers ?? {}) } });
    } catch {
      await sleep(5000 * (attempt + 1));
      continue;
    }
    if (res.status === 429 || res.status >= 500) {
      const after = (Number(res.headers.get("retry-after")) || 30) + attempt * 15;
      const why = res.status >= 500 ? (await res.text()).match(/[A-Za-z.]*Exception[^\n]{0,120}/)?.[0] ?? "" : "";
      console.warn(`  ${res.status} from ${new URL(url).host}, waiting ${after}s ${why}`);
      await sleep(after * 1000);
      continue;
    }
    if (!res.ok) throw new Error(`${res.status} from ${url.slice(0, 120)}`);
    const body = (await res.json()) as { error?: { code?: string } };
    if (body?.error?.code === "maxlag") {
      await sleep(10000);
      continue;
    }
    return body;
  }
  throw new Error(`gave up on ${url.slice(0, 120)}`);
}

const q = (iri: string) => iri.replace("http://www.wikidata.org/entity/", "");
async function sparql(query: string, tries = 8): Promise<Array<Record<string, string>>> {
  if (query in queries) return queries[query];
  const body = (await request("https://query.wikidata.org/sparql", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/sparql-results+json" },
    body: new URLSearchParams({ query }).toString(),
  }, tries)) as { results: { bindings: Array<Record<string, { value: string }>> } };
  queries[query] = body.results.bindings.map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, q(v.value)])));
  saveCache();
  return queries[query];
}

// ---------- items ----------
const entities = new Map<string, Entity>();
const entity = (id: string) => {
  if (!entities.has(id)) entities.set(id, { labels: [], description: "", claims: {} });
  return entities.get(id)!;
};
/** Labels, aliases, descriptions and the properties we read, for every item a query part finds. */
async function describe(where: string, ghana?: string) {
  const ids = new Set<string>();
  const label = (i: string, l: string) => {
    if (!entity(i).labels.includes(l)) entity(i).labels.push(l);
    ids.add(i);
  };
  for (const r of await sparql(`SELECT ?i ?l WHERE { ${where} ?i rdfs:label ?l . FILTER(LANG(?l) = "en" || LANG(?l) = "mul") }`)) label(r.i, r.l);
  for (const r of await sparql(`SELECT ?i ?l WHERE { ${where} ?i skos:altLabel ?l . FILTER(LANG(?l) = "en" || LANG(?l) = "mul") }`)) label(r.i, r.l);
  for (const r of await sparql(`SELECT ?i ?d WHERE { ${where} ?i schema:description ?d . FILTER(LANG(?d) = "en") }`)) entity(r.i).description = r.d;
  for (const r of await sparql(`SELECT ?i ?p ?v WHERE { ${where} VALUES ?p { ${PROPS.map((p) => `wdt:${p}`).join(" ")} } ?i ?p ?v . }`)) {
    const c = entity(r.i).claims;
    const p = r.p.replace("http://www.wikidata.org/prop/direct/", "");
    if (!(c[p] ??= []).includes(r.v)) c[p].push(r.v);
  }
  if (ghana) for (const id of ids) entity(id).ghana ??= ghana;
  return ids;
}

/** Items a record cites that are not in the pool: their details, and whether a longer chain or a birthplace ties them to Ghana. */
async function describeCited(qids: string[]) {
  const todo = [...new Set(qids)].filter((x) => !entities.get(x)?.labels.length);
  // The chains are followed three steps up, which reaches a country from a village, a district and a region.
  const up = "(wdt:P131|wdt:P276|wdt:P706)";
  for (let i = 0; i < todo.length; i += 50) {
    const values = `VALUES ?i { ${todo.slice(i, i + 50).map((x) => `wd:${x}`).join(" ")} }`;
    await describe(values);
    try {
      for (const r of await sparql(`SELECT DISTINCT ?i WHERE { ${values} ?i ${up}/${up}?/${up}? ?x . ?x wdt:P17 wd:Q117 . }`, 3)) entity(r.i).ghana ??= "located in a place in Ghana, further up the chain";
      for (const r of await sparql(`SELECT DISTINCT ?i WHERE { ${values} ${GH_VALUES} ?i wdt:P19 ?b . ?b wdt:P131?/wdt:P131?/wdt:P17 ?gh . }`, 3)) entity(r.i).birth = true;
    } catch (err) {
      console.warn(`  Chain check skipped for one batch: ${(err as Error).message}`);
    }
  }
}

/**
 * The Wikidata item of each English Wikipedia article. The Query Service knows every article by its title, so
 * titles are looked up there in batches; a title it does not know is usually a redirect, which the Wikipedia API
 * follows, so those are asked of it one batch at a time, and left for a later run if it is refusing requests.
 */
async function wikiItems(titles: string[]) {
  const missing = [...new Set(titles)].filter((t) => !(t in wikiTitles));
  const str = (t: string) => `"${t.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"@en`;
  const unknown: string[] = [];
  // The titles come first, so the query starts from them and not from every English article. A batch the
  // service cannot answer in time is left unresolved for this run.
  let skipped = 0;
  for (let i = 0; i < missing.length; i += 40) {
    const batch = missing.slice(i, i + 40);
    try {
      const rows = await sparql(`SELECT ?t ?i WHERE { VALUES ?t { ${batch.map(str).join(" ")} } ?a schema:name ?t . ?a schema:isPartOf <https://en.wikipedia.org/> . ?a schema:about ?i . }`, 1);
      const hit = new Map(rows.map((r) => [r.t, r.i]));
      for (const t of batch) if (hit.has(t)) wikiTitles[t] = hit.get(t)!;
      else unknown.push(t);
    } catch {
      skipped += batch.length;
    }
  }
  if (skipped) console.warn(`  ${skipped} titles not looked up this run`);
  for (let i = 0; i < unknown.length; i += 50) {
    const batch = unknown.slice(i, i + 50);
    try {
      const body = (await request(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ format: "json", action: "query", prop: "pageprops", ppprop: "wikibase_item", redirects: "1", formatversion: "2", titles: batch.join("|") })}`, {}, 3)) as {
        query?: { normalized?: Array<{ from: string; to: string }>; redirects?: Array<{ from: string; to: string }>; pages?: Array<{ title: string; pageprops?: { wikibase_item?: string } }> };
      };
      const step = new Map<string, string>();
      for (const n of body.query?.normalized ?? []) step.set(n.from, n.to);
      for (const r of body.query?.redirects ?? []) step.set(r.from, r.to);
      const item = new Map((body.query?.pages ?? []).map((p) => [p.title, p.pageprops?.wikibase_item ?? null]));
      for (const t of batch) {
        let cur = t;
        for (let k = 0; k < 4 && step.has(cur); k++) cur = step.get(cur)!;
        wikiTitles[t] = item.get(cur) ?? null;
      }
    } catch (err) {
      console.warn(`  Wikipedia API refusing requests, ${unknown.length - i} titles left for a later run: ${(err as Error).message}`);
      return;
    }
  }
}

async function search(term: string): Promise<string[]> {
  const key = term.toLowerCase();
  if (key in searches) return searches[key];
  const body = (await request(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ format: "json", action: "wbsearchentities", search: term, language: "en", uselang: "en", type: "item", limit: "10", maxlag: "5" })}`, {}, 3)) as { search?: Array<{ id: string }> };
  searches[key] = (body.search ?? []).map((s) => s.id);
  return searches[key];
}

// ---------- names ----------
/** Words Wikipedia and Wikidata put after a name ("Ewe people", "Ga language"), tried only within their own collection. */
const SUFFIXES: Record<string, string[]> = {
  peoples: ["people", "peoples"],
  languages: ["language", "languages", "sign language"],
  festivals: ["festival"],
  regions: ["region"],
  kingdoms: ["kingdom", "empire", "state"],
  dance: ["dance"],
};
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’'`]/g, "")
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/[^a-z0-9ɛɔŋ]+/g, " ")
    .trim()
    .replace(/^the /, "");
function namesOf(r: Rec): string[] {
  const out = [String(r.name ?? r.title ?? ""), ...((r.otherNames as string[] | undefined) ?? [])];
  for (const k of ["autonym", "localName", "titleOriginal"]) if (typeof r[k] === "string") out.push(r[k] as string);
  return [...new Set(out.filter(Boolean))];
}
/** Every spelling under which a label would name the record: its names, with and without the collection's suffix. */
function wantedOf(r: Rec, collection: string): Set<string> {
  const out = new Set<string>();
  const sfx = SUFFIXES[collection] ?? [];
  for (const n of namesOf(r).map(norm).filter(Boolean)) {
    out.add(n);
    const bare = sfx.reduce((s, x) => s.replace(new RegExp(`\\s+${x}$`), ""), n);
    out.add(bare);
    for (const x of sfx) out.add(`${bare} ${x}`);
  }
  return out;
}
const labelMatches = (e: Entity, wanted: Set<string>) => [...e.labels, ...(e.claims.P225 ?? [])].some((l) => wanted.has(norm(l)));

function sortOk(e: Entity, collection: string, kind: string): string | null {
  const p31 = e.claims.P31 ?? [];
  if (p31.some((c) => NOT_A_THING.has(c))) return "a list, name or disambiguation page";
  const human = p31.includes("Q5");
  const person = collection === "lives" || PERSON_KINDS.has(kind);
  if (person && !human) return "not a person";
  if (!person && human) return "a person";
  const taxon = Boolean(e.claims.P225);
  if (collection === "nature" && TAXON_KINDS.has(kind) !== taxon) return taxon ? "a taxon" : "not a taxon";
  if (collection !== "nature" && taxon) return "a taxon";
  const lang = p31.some((c) => LANGUAGE_CLASSES.has(c)) || Boolean(e.claims.P220 || e.claims.P1394);
  if (collection === "languages" && kind !== "Script" && !lang) return "not a language";
  if (collection !== "languages" && lang) return "a language";
  const classes = p31.map((c) => classNames.get(c) ?? "").join("; ");
  const placeAllowed = PLACE_COLLECTIONS.has(collection) || PLACE_KINDS.has(kind);
  if ((e.claims.P1566 || SETTLEMENT.test(classes)) && !placeAllowed) return "a place";
  const expect = EXPECT.find(([c, k]) => c === collection && (k === null || k === kind));
  if (expect && !expect[2].test(classes)) return `the wrong sort of thing (${classes || "no class"})`;
  if (p31.some((c) => CREATIVE.has(c)) && !CREATIVE_KINDS.has(kind) && !["writings", "stories"].includes(collection)) return "a film, song or book";
  return null;
}

// ---------- Glottolog ----------
type Glotto = { glottocode: string; iso: string; name: string; level: string };
async function glottologGhana(): Promise<Glotto[]> {
  const file = path.join(CACHE, "glottolog-languages.csv");
  if (!fs.existsSync(file)) {
    if (OFFLINE) return [];
    const res = await fetch("https://raw.githubusercontent.com/glottolog/glottolog-cldf/master/cldf/languages.csv", { headers: { "User-Agent": UA } });
    fs.writeFileSync(file, await res.text());
  }
  const rows = parseCsv(fs.readFileSync(file, "utf8"));
  const col = (n: string) => rows[0].indexOf(n);
  return rows
    .slice(1)
    .filter((r) => (r[col("Countries")] ?? "").split(/[;\s]+/).includes("GH"))
    .map((r) => ({ glottocode: r[col("Glottocode")], iso: r[col("ISO639P3code")] ?? "", name: r[col("Name")], level: r[col("Level")] ?? "" }));
}
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") row.push(cell), (cell = "");
    else if (ch === "\n") row.push(cell), rows.push(row), (row = []), (cell = "");
    else if (ch !== "\r") cell += ch;
  }
  if (cell || row.length) row.push(cell), rows.push(row);
  return rows;
}

// ---------- the run ----------
const files = [...BY_NAME, ...CITED_ONLY].filter((c) => !ONLY.length || ONLY.includes(c));
const lists: Record<string, Rec[]> = Object.fromEntries(files.map((c) => [c, JSON.parse(fs.readFileSync(path.join(DATA, `${c}.json`), "utf8")) as Rec[]]));
const found: Record<string, Partial<Record<ExternalIdKey, string>>> = {};
const reviews: Review[] = [];
const matched: Array<{ id: string; name: string; qid: string; label: string; description: string; via: Via; why: string }> = [];
const wikiTitleOf = (url: string) => {
  const m = url.match(/^https?:\/\/en\.wikipedia\.org\/wiki\/([^?#]+)$/);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]).replace(/_/g, " ");
  } catch {
    return null;
  }
};
const sourcesOf = (r: Rec) => ((r.sources as Array<{ url?: string }>) ?? []).map((s) => s.url ?? "");

async function main() {
  // 1. Every item in or about Ghana, with its labels, and Ghana and the states before it.
  await describe(`VALUES ?i { ${GHANA.map((x) => `wd:${x}`).join(" ")} }`, "Ghana, or a state before it on the same ground");
  for (const [why, where] of MEMBERSHIP) {
    const ids = await describe(where, why);
    console.log(`${ids.size} items ${why}`);
  }
  const byLabel = new Map<string, Set<string>>();
  for (const [id, e] of entities) for (const l of [...e.labels, ...(e.claims.P225 ?? [])]) {
    const n = norm(l);
    if (!byLabel.has(n)) byLabel.set(n, new Set());
    byLabel.get(n)!.add(id);
  }

  // 2. The items records cite, directly or through a Wikipedia article under their own name.
  const titles: string[] = [];
  for (const [c, list] of Object.entries(lists))
    for (const r of list) {
      const wanted = wantedOf(r, c);
      for (const u of sourcesOf(r)) {
        const t = wikiTitleOf(u);
        if (t && wanted.has(norm(t))) titles.push(t);
      }
    }
  console.log(`Looking up ${new Set(titles).size} Wikipedia articles`);
  await wikiItems(titles);
  saveCache();
  const strongOf = (r: Rec, c: string) => {
    const wanted = wantedOf(r, c);
    const out: Array<{ qid: string; via: Via }> = [];
    const cited = new Set(sourcesOf(r).map((u) => u.match(/wikidata\.org\/(?:wiki|entity)\/(Q\d+)/)?.[1]).filter((x): x is string => Boolean(x)));
    if (cited.size === 1) out.push({ qid: [...cited][0], via: "cited" });
    for (const u of sourcesOf(r)) {
      const t = wikiTitleOf(u);
      if (t && wanted.has(norm(t)) && wikiTitles[t]) out.push({ qid: wikiTitles[t]!, via: "wikipedia" });
    }
    return out;
  };
  await describeCited(Object.entries(lists).flatMap(([c, list]) => list.flatMap((r) => strongOf(r, c).map((x) => x.qid))));

  // 3. Optionally, a search by name for the records nothing above found.
  if (SEARCH) {
    const extra: string[] = [];
    let stopped = false;
    for (const [c, list] of Object.entries(lists)) {
      if (!BY_NAME.includes(c) || stopped) continue;
      for (const r of list) {
        const wanted = wantedOf(r, c);
        if (strongOf(r, c).length || [...wanted].some((w) => byLabel.has(w))) continue;
        try {
          extra.push(...(await search(namesOf(r)[0].replace(/\s*\([^)]*\)\s*$/, ""))));
        } catch (err) {
          console.warn(`  Search stopped: ${(err as Error).message}`);
          stopped = true;
          break;
        }
      }
    }
    saveCache();
    await describeCited(extra);
  }

  // The English names of the classes items belong to, for the checks on sort.
  const allClasses = [...new Set([...entities.values()].flatMap((e) => e.claims.P31 ?? []))];
  for (let i = 0; i < allClasses.length; i += 300) {
    const values = allClasses.slice(i, i + 300).map((x) => `wd:${x}`).join(" ");
    for (const r of await sparql(`SELECT ?c ?l WHERE { VALUES ?c { ${values} } ?c rdfs:label ?l . FILTER(LANG(?l) = "en") }`)) classNames.set(r.c, r.l);
  }

  // 4. Judge every candidate. Regions go first, so a place can be checked against the region its record names.
  const regionOfItem = new Map<string, Set<string>>();
  const regionQid = new Map<string, string>();
  const regionOk = (r: Rec, e: Entity, qid: string) => {
    const want = ((r.regionIds as string[] | undefined) ?? []).map((x) => regionQid.get(x)).filter(Boolean);
    const has = regionOfItem.get(qid);
    return !want.length || !has || want.some((x) => has.has(x!));
  };
  for (const [c, list] of Object.entries(lists)) {
    if (c !== "regions" && lists.regions && !regionQid.size) {
      for (const r of lists.regions) if (found[r.id]?.wikidata) regionQid.set(r.id, found[r.id].wikidata!);
      if (regionQid.size)
        try {
          for (const row of await sparql(`SELECT ?i ?reg WHERE { VALUES ?reg { ${[...regionQid.values()].map((x) => `wd:${x}`).join(" ")} } ?i wdt:P131+ ?reg . }`, 3)) {
            if (!regionOfItem.has(row.i)) regionOfItem.set(row.i, new Set());
            regionOfItem.get(row.i)!.add(row.reg);
          }
        } catch (err) {
          console.warn(`  Region check skipped: ${(err as Error).message}`);
        }
    }
    for (const r of list) {
      const kind = String(r.kind ?? "");
      const wanted = wantedOf(r, c);
      const cands = strongOf(r, c);
      if (BY_NAME.includes(c)) {
        for (const w of wanted) for (const id of byLabel.get(w) ?? []) cands.push({ qid: id, via: "name" });
        if (SEARCH) for (const id of searches[namesOf(r)[0].replace(/\s*\([^)]*\)\s*$/, "").toLowerCase()] ?? []) cands.push({ qid: id, via: "search" });
      }
      const judged = new Map<string, { qid: string; via: Via; e: Entity; failed: string[] }>();
      for (const x of cands) {
        if (judged.has(x.qid)) continue;
        const e = entities.get(x.qid);
        if (!e || !e.labels.length) continue;
        const failed: string[] = [];
        if (!labelMatches(e, wanted)) failed.push("label is not the record's name");
        const sort = sortOk(e, c, kind);
        if (sort) failed.push(sort);
        const strong = x.via === "cited" || x.via === "wikipedia";
        if (!e.ghana && !(strong && e.birth)) failed.push("not in or about Ghana");
        if ((PLACE_COLLECTIONS.has(c) || PLACE_KINDS.has(kind)) && !regionOk(r, e, x.qid)) failed.push("in another region");
        judged.set(x.qid, { ...x, e, failed });
      }
      const all = [...judged.values()];
      const pass = all.filter((j) => !j.failed.length);
      const strongPass = pass.filter((j) => j.via === "cited" || j.via === "wikipedia");
      const pick = strongPass.length === 1 ? strongPass[0] : !strongPass.length && pass.length === 1 ? pass[0] : null;
      if (pick) {
        found[r.id] = { wikidata: pick.qid };
        matched.push({ id: r.id, name: namesOf(r)[0], qid: pick.qid, label: pick.e.labels[0] ?? "", description: pick.e.description, via: pick.via, why: pick.e.ghana ?? "born in Ghana" });
        continue;
      }
      const near = pass.length > 1 ? pass : all.filter((j) => j.via === "cited" || j.via === "wikipedia" || (j.failed.length === 1 && ["peoples", "languages", "regions", "kingdoms"].includes(c)));
      if (near.length)
        reviews.push({
          id: r.id,
          collection: c,
          name: namesOf(r)[0],
          reason: pass.length > 1 ? "more than one item passes" : "no item passes every check",
          candidates: near.map((j) => ({ qid: j.qid, label: j.e.labels[0] ?? "", description: j.e.description, via: j.via, failed: j.failed })),
        });
    }
  }

  // One item for two records of one collection means one of them is wrong, so both go to review.
  for (const c of Object.keys(lists)) {
    const by = new Map<string, string[]>();
    for (const r of lists[c]) if (found[r.id]?.wikidata) by.set(found[r.id].wikidata!, [...(by.get(found[r.id].wikidata!) ?? []), r.id]);
    for (const [qid, ids] of by)
      if (ids.length > 1)
        for (const id of ids) {
          delete found[id];
          const e = entities.get(qid);
          reviews.push({ id, collection: c, name: namesOf(lists[c].find((r) => r.id === id)!)[0], reason: `the same item matched ${ids.join(", ")}`, candidates: [{ qid, label: e?.labels[0] ?? "", description: e?.description ?? "", via: "", failed: [] }] });
        }
  }

  // The other identifiers come from the matched item.
  for (const [id, ids] of Object.entries(found)) {
    const e = entities.get(ids.wikidata!);
    if (!e) continue;
    const only = (p: string) => (e.claims[p]?.length === 1 ? e.claims[p][0] : undefined);
    if (only("P1566")) ids.geonames = only("P1566");
    if (only("P434")) ids.musicbrainz = `artist/${only("P434")}`;
    else if (only("P436")) ids.musicbrainz = `release-group/${only("P436")}`;
    if (only("P1014")) ids.aat = only("P1014");
    if (id.startsWith("lng-")) {
      if (only("P220")) ids.iso639_3 = only("P220");
      if (only("P1394")) ids.glottolog = only("P1394");
    }
  }

  // Languages, against Glottolog's list of the languages spoken in Ghana.
  if (lists.languages) {
    const glotto = await glottologGhana();
    const byName = new Map<string, Glotto[]>();
    for (const g of glotto) byName.set(norm(g.name), [...(byName.get(norm(g.name)) ?? []), g]);
    for (const r of lists.languages) {
      if (String(r.kind) === "Script") continue;
      const hits = [...new Map([...wantedOf(r, "languages")].flatMap((v) => byName.get(v) ?? []).map((g) => [g.glottocode, g])).values()];
      if (hits.length !== 1) {
        if (hits.length > 1) reviews.push({ id: r.id, collection: "languages", name: String(r.name), reason: `Glottolog has ${hits.length} languoids of that name in Ghana`, candidates: hits.map((g) => ({ qid: g.glottocode, label: g.name, description: `${g.level}${g.iso ? `, ISO ${g.iso}` : ""}`, via: "glottolog", failed: [] })) });
        continue;
      }
      const g = hits[0];
      const ids = found[r.id] ?? {};
      if ((ids.glottolog && ids.glottolog !== g.glottocode) || (ids.iso639_3 && g.iso && ids.iso639_3 !== g.iso)) {
        reviews.push({ id: r.id, collection: "languages", name: String(r.name), reason: `Wikidata gives ${ids.glottolog ?? "no Glottolog code"} and ${ids.iso639_3 ?? "no ISO code"}, Glottolog's own list gives ${g.glottocode} and ${g.iso || "no ISO code"}`, candidates: [] });
        delete ids.glottolog;
        delete ids.iso639_3;
        continue;
      }
      found[r.id] = { ...ids, glottolog: g.glottocode, ...(g.iso ? { iso639_3: g.iso } : {}) };
    }
  }

  // Report, and write. An identifier already in the data is never overwritten.
  const counts: Record<string, Record<string, number>> = {};
  for (const [c, list] of Object.entries(lists)) {
    let changed = false;
    for (const r of list) {
      const ids = found[r.id];
      if (!ids) continue;
      for (const [k, v] of Object.entries(ids) as Array<[ExternalIdKey, string]>) {
        if (!v || !EXTERNAL_IDS[k].pattern.test(v)) continue;
        const had = r.externalIds?.[k];
        if (had && had !== v) {
          reviews.push({ id: r.id, collection: c, name: namesOf(r)[0], reason: `the record says ${k} ${had}, the match says ${v}`, candidates: [] });
          continue;
        }
        (counts[c] ??= {})[k] = (counts[c][k] ?? 0) + 1;
        if (!had) {
          r.externalIds = { ...(r.externalIds ?? {}), [k]: v };
          changed = true;
        }
      }
      // Keys in a fixed order, so the files diff cleanly.
      if (r.externalIds) r.externalIds = Object.fromEntries((Object.keys(EXTERNAL_IDS) as ExternalIdKey[]).filter((k) => r.externalIds![k]).map((k) => [k, r.externalIds![k]]));
    }
    if (changed && WRITE) fs.writeFileSync(path.join(DATA, `${c}.json`), `${JSON.stringify(list, null, 2)}\n`);
  }
  saveCache();
  fs.writeFileSync(path.join(CACHE, "review.json"), JSON.stringify(reviews, null, 2));
  fs.writeFileSync(path.join(CACHE, "counts.json"), JSON.stringify(counts, null, 2));
  fs.writeFileSync(path.join(CACHE, "matches.json"), JSON.stringify(matched.filter((m) => found[m.id]?.wikidata === m.qid), null, 2));
  console.table(counts);
  console.log(`${reviews.length} records to review in .cache/match-ids/review.json. ${sent} requests sent.${WRITE ? "" : " Nothing written: run with --write."}`);
}

main().catch((err) => {
  saveCache();
  console.error(err);
  process.exit(1);
});
