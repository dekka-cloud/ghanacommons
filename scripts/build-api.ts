import fs from "node:fs";
import path from "node:path";
import { hrefFor, SITE } from "../src/lib/site";
import { libraryEdges, pageUrl } from "../src/lib/links";
import { EXTERNAL_IDS, externalIris, NS, PREDICATES, type ExternalIds, type Predicate } from "../src/lib/vocab";

const DATA_DIR = path.join(process.cwd(), "data");
const OUT_DIR = path.join(process.cwd(), "public", "api", "v1");

fs.mkdirSync(OUT_DIR, { recursive: true });

const files = [
  "regions.json",
  "peoples.json",
  "naming.json",
  "artifacts.json",
  "festivals.json",
  "rhythms.json",
  "proverbs.json",
  "food.json",
  "places.json",
  "directory.json",
  "writings.json",
  "stories.json",
  "recordings.json",
  "customs.json",
  "market-days.json",
  "sport.json",
  "transport.json",
  "music.json",
  "film.json",
  "dance.json",
  "games.json",
  "lives.json",
  "kingdoms.json",
  "crafts.json",
  "nature.json",
  "data.json",
  "schools.json",
  "languages.json",
  "history.json",
  "words.json",
  "cloth.json",
  "place-names.json",
  "architecture.json",
  "money.json",
  "diaspora.json",
  "press.json",
  "scenes.json",
  "neighbourhoods.json",
].filter((file) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8")).length > 0);

const bundle: Record<string, unknown> = {};
const { out: linksOut, back: linksBack, types } = libraryEdges();
const CONTEXT = `${SITE.url}/api/v1/context.jsonld`;

/** The records that link to one, grouped by predicate, so a program need not read the whole graph to find them. */
function linkedFrom(id: string): Partial<Record<Predicate, string[]>> | undefined {
  const edges = linksBack.get(id);
  if (!edges?.length) return undefined;
  const by: Partial<Record<Predicate, string[]>> = {};
  for (const [from, , , p] of edges) (by[p] ??= []).push(from);
  return by;
}

/**
 * A record as JSON-LD: its page address as its @id, its schema.org type, its fields as they are, and its links
 * under the predicate each one has, pointing at the pages of the records they name. regionIds, peopleIds,
 * relatedIds and relations are left out because the predicates say the same thing in linked-data terms.
 */
function asLinkedData(r: Record<string, unknown>): Record<string, unknown> {
  if (typeof r.id !== "string") return r;
  const rest = { ...r };
  for (const k of ["regionIds", "peopleIds", "relatedIds", "relations", "externalIds", "url"]) delete rest[k];
  const node: Record<string, unknown> = { "@id": pageUrl(r.id), "@type": `schema:${types.get(r.id) ?? "Thing"}`, ...rest, url: pageUrl(r.id) };
  const ext = r.externalIds as ExternalIds | undefined;
  const same = externalIris(ext && { ...ext, aat: undefined });
  if (same.length) node.sameAs = same;
  if (ext?.aat) node.exactMatch = EXTERNAL_IDS.aat.iri(ext.aat);
  for (const [, to, , p] of linksOut.get(r.id) ?? []) node[p] = [...((node[p] as string[] | undefined) ?? []), pageUrl(to)];
  return node;
}
const endpoints: Array<{ collection: string; count: number; endpoint: string }> = [];

const everyArtifact = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "artifacts.json"), "utf8")) as Array<{ medium: string }>;

const views = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "views.json"), "utf8")) as Record<string, string[]>;
/** Every record in the library by id, so Art and Fashion can be published as the records they gather. */
const byId = new Map<string, unknown>();
for (const file of files) for (const r of JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8")) as Array<{ id?: string }>) if (r.id) byId.set(r.id, r);

for (const file of [...files, "symbols.json", "markets.json", "art.json", "fashion.json", "faith.json"]) {
  const key = file.replace(".json", "");
  // Symbols are kept in artifacts.json and published as a file of their own.
  const data =
    key === "art" || key === "fashion" || key === "faith"
      ? views[key].map((id) => byId.get(id))
      : key === "markets"
      ? JSON.parse(fs.readFileSync(path.join(DATA_DIR, "places.json"), "utf8")).filter((p: { category: string }) => p.category === "Market")
      : key === "symbols"
      ? everyArtifact.filter((a) => a.medium === "Symbol")
      : key === "artifacts"
        ? everyArtifact.filter((a) => a.medium !== "Symbol")
        : JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8"));
  bundle[key] = data;
  // Each record carries the address of its page, so a program can send a reader to it.
  const withUrls = Array.isArray(data)
    ? data.map((r: { id?: string }) => {
        if (!r?.id || key === "market-days") return r;
        const href = hrefFor(r.id);
        if (href === "/") return r;
        const from = linkedFrom(r.id);
        return { ...r, url: `${SITE.url}${href.includes("#") ? href.replace("#", "/#") : `${href}/`}`, ...(from ? { linkedFrom: from } : {}) };
      })
    : data;

  const payload = {
    project: "Ghana Commons",
    homepage: "https://ghanacommons.org",
    license: "CC BY-SA 4.0 / CC0 (see individual record sources)",
    version: "v1",
    collection: key,
    count: Array.isArray(data) ? data.length : 1,
    generatedAt: new Date().toISOString(),
    data: withUrls,
  };

  fs.writeFileSync(path.join(OUT_DIR, file), JSON.stringify(payload, null, 2));
  // The same records as JSON-LD, next to the JSON.
  if (Array.isArray(data)) {
    // The file describes itself as the first node, so every record stays in the default graph.
    const ld = {
      "@context": CONTEXT,
      "@graph": [
        { "@id": `${SITE.url}/api/v1/${key}.jsonld`, "@type": "schema:Dataset", name: `Ghana Commons: ${key}`, license: "https://creativecommons.org/licenses/by-sa/4.0/", dateModified: payload.generatedAt },
        ...(data as Array<Record<string, unknown>>).map(asLinkedData),
      ],
    };
    fs.writeFileSync(path.join(OUT_DIR, `${key}.jsonld`), JSON.stringify(ld));
  }
  endpoints.push({
    collection: key,
    count: Array.isArray(data) ? data.length : 1,
    endpoint: `/api/v1/${file}`,
  });
}

fs.writeFileSync(
  path.join(OUT_DIR, "index.json"),
  JSON.stringify(
    {
      project: "Ghana Commons",
      homepage: "https://ghanacommons.org",
      description: "Every Ghana Commons record as static JSON: the culture, heritage and history of Ghana in cross-linked records. graph.json holds every link, and each record page has a Markdown copy at its address with .md in place of the closing slash.",
      graph: "/api/v1/graph.json",
      linkedData: { context: "/api/v1/context.jsonld", triples: "/api/v1/graph.nt", note: "Every collection file has a JSON-LD copy at the same address ending in .jsonld." },
      license: "CC BY-SA 4.0 / CC0",
      version: "v1",
      generatedAt: new Date().toISOString(),
      endpoints,
      fullBundle: "/api/v1/all.json",
    },
    null,
    2
  )
);

fs.writeFileSync(
  path.join(OUT_DIR, "all.json"),
  JSON.stringify(
    {
      project: "Ghana Commons",
      homepage: "https://ghanacommons.org",
      license: "CC BY-SA 4.0 / CC0",
      version: "v1",
      generatedAt: new Date().toISOString(),
      collections: bundle,
    },
    null,
    2
  )
);

// The JSON-LD context: what each field and each predicate means in schema.org, Dublin Core, SKOS and CIDOC-CRM.
const id = (iri: string) => ({ "@id": iri, "@type": "@id" });
const context = {
  "@context": {
    "@version": 1.1,
    // Fields with no term of their own elsewhere are described on the developers page.
    "@vocab": `${SITE.url}/developers/#`,
    schema: NS.schema,
    dcterms: NS.dcterms,
    skos: NS.skos,
    crm: NS.crm,
    id: "schema:identifier",
    catalogCode: "dcterms:identifier",
    name: "schema:name",
    title: "schema:name",
    otherNames: "schema:alternateName",
    autonym: "schema:alternateName",
    localName: "schema:alternateName",
    summary: "schema:description",
    body: "schema:text",
    era: "dcterms:temporal",
    date: "dcterms:date",
    year: "dcterms:date",
    language: "dcterms:language",
    license: "dcterms:license",
    author: "schema:author",
    publisher: "schema:publisher",
    url: id(`${NS.schema}url`),
    mediaUrl: id(`${NS.schema}contentUrl`),
    embedUrl: id(`${NS.schema}embedUrl`),
    dateModified: "schema:dateModified",
    sources: {
      "@id": "schema:citation",
      "@context": { title: "schema:name", institution: "schema:publisher", url: id(`${NS.schema}url`), license: "dcterms:license", year: "schema:datePublished" },
    },
    exactMatch: id(`${NS.skos}exactMatch`),
    ...Object.fromEntries((Object.keys(PREDICATES) as Predicate[]).map((p) => [p, id(PREDICATES[p].iri)])),
  },
};
fs.writeFileSync(path.join(OUT_DIR, "context.jsonld"), JSON.stringify(context, null, 2));

console.log(`✅ Built static Open Data API in public/api/v1/ (${files.length} collections + index + all.json).`);

// Each drawn symbol is also written as a file of its own, so a page of two hundred can load them as it shows them.
const GLYPH_DIR = path.join(process.cwd(), "public", "img", "symbols");
fs.rmSync(GLYPH_DIR, { recursive: true, force: true });
fs.mkdirSync(GLYPH_DIR, { recursive: true });
let glyphs = 0;
for (const a of everyArtifact as Array<{ id: string; medium: string; svgMarkup?: string }>) {
  if (a.medium !== "Symbol" || !a.svgMarkup) continue;
  const svg = a.svgMarkup.includes("xmlns=") ? a.svgMarkup : a.svgMarkup.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  fs.writeFileSync(path.join(GLYPH_DIR, `${a.id.replace(/^art-/, "")}.svg`), svg.replace(/currentColor/g, "#000"));
  glyphs += 1;
}
console.log(`Symbol drawings written: ${glyphs}, in public/img/symbols/`);
