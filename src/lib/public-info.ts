/**
 * What the open web knows about a place that PlacesGH lists and Ghana Commons does not hold: a summary from Wikipedia,
 * photographs from Wikimedia Commons with their authors and licences, and the plain facts PlacesGH carries from
 * OpenStreetMap, such as opening hours. Everything is fetched by the visitor's browser, since all three answer any site.
 */
import type { PgPlace } from "./placesgh";

export interface PublicPhoto {
  src: string;
  width: number;
  height: number;
  title: string;
  credit: string;
  license: string;
  page: string;
}

export interface PublicFact {
  label: string;
  value: string;
  href?: string;
}

export interface PublicInfo {
  summary?: { text: string; url: string };
  photos: PublicPhoto[];
  facts: PublicFact[];
}

const WIKI = "https://en.wikipedia.org";
const DATA = "https://www.wikidata.org/w/api.php";
const COMMONS = "https://commons.wikimedia.org/w/api.php";

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Words that name a kind of place, not one place, so a match on them alone proves nothing. */
const COMMON = new Set(
  "the and saint church chapel cathedral school college academy university hospital clinic health centre center market bank ghana senior high junior basic primary international presbyterian methodist catholic anglican baptist pentecost pentecostal assemblies apostolic central mosque station limited company national regional district municipal community memorial park hotel lodge guest house restaurant office branch main new old great".split(
    " ",
  ),
);
const marks = (name: string) =>
  fold(name)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !COMMON.has(w));

/** True when a title names the same place: the same words, or most of the words that set it apart. */
function same(title: string, name: string): boolean {
  if (fold(title).replace(/\s*\(.*\)$/, "") === fold(name)) return true;
  const want = marks(name);
  if (!want.length) return false;
  const have = new Set(marks(title));
  return want.filter((w) => have.has(w)).length / want.length >= 0.6;
}

async function json<T>(url: string, signal?: AbortSignal): Promise<T> {
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`);
  return r.json() as Promise<T>;
}
const q = (base: string, params: Record<string, string>) => `${base}?${new URLSearchParams({ format: "json", origin: "*", ...params })}`;

const strip = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

/** The Wikipedia article for a place near the point whose title names it, when PlacesGH has no Wikidata number for it. */
async function articleNear(p: PgPlace, signal?: AbortSignal): Promise<string | undefined> {
  if (!marks(p.name).length) return undefined;
  const r = await json<{ query?: { geosearch: Array<{ title: string; dist: number }> } }>(
    q(`${WIKI}/w/api.php`, { action: "query", list: "geosearch", gscoord: `${p.location.lat}|${p.location.lng}`, gsradius: "2500", gslimit: "30" }),
    signal,
  );
  return r.query?.geosearch.find((g) => same(g.title, p.name))?.title;
}

interface Claims {
  [prop: string]: Array<{ mainsnak: { datavalue?: { value: unknown } } }>;
}
const claim = (c: Claims | undefined, prop: string) => c?.[prop]?.[0]?.mainsnak.datavalue?.value;

/** Image facts for up to twelve Commons files, keeping photographs and leaving out maps, plans and documents. */
async function files(titles: string[], signal?: AbortSignal): Promise<PublicPhoto[]> {
  if (!titles.length) return [];
  type Info = { url: string; thumburl: string; thumbwidth: number; thumbheight: number; descriptionurl: string; mime: string; extmetadata?: Record<string, { value: string }> };
  const r = await json<{ query?: { pages: Record<string, { title: string; imageinfo?: Info[] }> } }>(
    q(COMMONS, { action: "query", titles: titles.slice(0, 12).join("|"), prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "960" }),
    signal,
  );
  const order = new Map(titles.map((t, i) => [t.replace(/_/g, " "), i]));
  return Object.values(r.query?.pages ?? {})
    .filter((pg) => pg.imageinfo?.[0] && /^image\/(jpeg|png|webp)$/.test(pg.imageinfo[0].mime) && !/\b(map|plan|locator|logo|flag|coat of arms|diagram)\b/i.test(pg.title))
    .sort((a, b) => (order.get(a.title) ?? 99) - (order.get(b.title) ?? 99))
    .map((pg) => {
      const i = pg.imageinfo![0];
      const m = i.extmetadata ?? {};
      return {
        src: i.thumburl,
        width: i.thumbwidth,
        height: i.thumbheight,
        title: strip(m.ObjectName?.value ?? pg.title.replace(/^File:|\.\w+$/g, "")),
        credit: strip(m.Artist?.value ?? "") || "Wikimedia Commons",
        license: strip(m.LicenseShortName?.value ?? "") || "see Commons",
        page: i.descriptionurl,
      };
    });
}

/** Photographs in a Commons category, the one Wikidata names for the place. */
async function category(name: string, signal?: AbortSignal): Promise<string[]> {
  const r = await json<{ query?: { categorymembers: Array<{ title: string }> } }>(
    q(COMMONS, { action: "query", list: "categorymembers", cmtitle: `Category:${name}`, cmtype: "file", cmlimit: "12" }),
    signal,
  );
  return r.query?.categorymembers.map((m) => m.title) ?? [];
}

/** Photographs taken within 250 m whose file names name the place. */
async function filesNear(p: PgPlace, signal?: AbortSignal): Promise<string[]> {
  if (!marks(p.name).length) return [];
  const r = await json<{ query?: { geosearch: Array<{ title: string }> } }>(
    q(COMMONS, { action: "query", list: "geosearch", gscoord: `${p.location.lat}|${p.location.lng}`, gsradius: "250", gsnamespace: "6", gslimit: "40" }),
    signal,
  );
  return r.query?.geosearch.map((g) => g.title).filter((t) => same(t.replace(/^File:|\.\w+$/g, "").replace(/[_\-.,]+/g, " "), p.name)) ?? [];
}

/** The facts OpenStreetMap holds and PlacesGH passes on, in words a visitor reads. */
function factsOf(p: PgPlace): PublicFact[] {
  const a = (p.attributes ?? {}) as Record<string, string | undefined>;
  const out: PublicFact[] = [];
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");
  if (a.opening_hours) out.push({ label: "Open", value: a.opening_hours.replace(/;\s*/g, ", ") });
  if (a.service_times) out.push({ label: "Services", value: a.service_times.replace(/;\s*/g, ", ") });
  if (a.denomination) out.push({ label: "Denomination", value: cap(a.denomination) });
  if (a.operator && a.operator !== p.name) out.push({ label: "Run by", value: a.operator });
  if (a.phone) out.push({ label: "Phone", value: a.phone.split(";")[0].trim(), href: `tel:${a.phone.split(";")[0].replace(/[^\d+]/g, "")}` });
  if (a.website) {
    const url = /^https?:/.test(a.website) ? a.website : `https://${a.website}`;
    out.push({ label: "Website", value: url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), href: url });
  }
  return out;
}

export async function publicInfo(p: PgPlace, signal?: AbortSignal): Promise<PublicInfo> {
  const attrs = (p.attributes ?? {}) as Record<string, string | undefined>;
  const facts = factsOf(p);
  let qid = attrs.wikidata?.match(/Q\d+/)?.[0];
  let title: string | undefined;
  let summary: PublicInfo["summary"];
  const pics: string[] = [];

  if (!qid) title = await articleNear(p, signal).catch(() => undefined);
  if (title) {
    const s = await json<{ extract?: string; wikibase_item?: string; content_urls?: { desktop: { page: string } } }>(`${WIKI}/api/rest_v1/page/summary/${encodeURIComponent(title)}`, signal).catch(() => null);
    if (s?.extract) summary = { text: s.extract, url: s.content_urls?.desktop.page ?? `${WIKI}/wiki/${encodeURIComponent(title)}` };
    qid = s?.wikibase_item;
  }
  if (qid) {
    const r = await json<{ entities: Record<string, { sitelinks?: { enwiki?: { title: string } }; claims?: Claims }> }>(
      q(DATA, { action: "wbgetentities", ids: qid, props: "sitelinks|claims", sitefilter: "enwiki" }),
      signal,
    ).catch(() => null);
    const e = r?.entities[qid];
    const image = claim(e?.claims, "P18");
    if (typeof image === "string") pics.push(`File:${image}`);
    const cat = claim(e?.claims, "P373");
    if (typeof cat === "string") pics.push(...(await category(cat, signal).catch(() => [])));
    const born = claim(e?.claims, "P571") as { time?: string } | undefined;
    const year = born?.time?.match(/^[+-]0*(\d{3,4})-/)?.[1];
    if (year) facts.unshift({ label: "Founded", value: year });
    const web = claim(e?.claims, "P856");
    if (typeof web === "string" && !facts.some((f) => f.label === "Website")) facts.push({ label: "Website", value: web.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), href: web });
    const wiki = e?.sitelinks?.enwiki?.title;
    if (wiki && !summary) {
      const s = await json<{ extract?: string; content_urls?: { desktop: { page: string } } }>(`${WIKI}/api/rest_v1/page/summary/${encodeURIComponent(wiki)}`, signal).catch(() => null);
      if (s?.extract) summary = { text: s.extract, url: s.content_urls?.desktop.page ?? `${WIKI}/wiki/${encodeURIComponent(wiki)}` };
    }
  }
  const named = attrs.wikimedia_commons;
  if (named?.startsWith("File:")) pics.unshift(named);
  else if (named?.startsWith("Category:")) pics.push(...(await category(named.slice(9), signal).catch(() => [])));
  if (!pics.length) pics.push(...(await filesNear(p, signal).catch(() => [])));
  const photos = await files([...new Set(pics.map((t) => t.replace(/_/g, " ")))], signal).catch(() => []);
  return { summary, photos, facts };
}
