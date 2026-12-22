/**
 * Writes the library in the forms that assistants and other programs read best:
 *
 *   public/<collection>/<slug>.md   a Markdown copy of each record page, with its links both ways
 *   public/api/v1/graph.json        every record and every link between records
 *   public/llms.txt                 a map of the site, after the convention at llmstxt.org
 *   public/llms-full.txt            every record in one file, with its address and summary
 *
 * The Markdown copies are made at build time and are not kept in git.
 */
import fs from "node:fs";
import path from "node:path";
import { allEntries, directory, naming, writings, type UnifiedEntry } from "../src/lib/data";
import { collectionFor, collections, hrefFor, PREFIX, SITE } from "../src/lib/site";

const PUBLIC = path.join(process.cwd(), "public");
const LICENCE = "https://creativecommons.org/licenses/by-sa/4.0/";

type Source = { title?: string; institution?: string; url?: string; license?: string; year?: string | number };
type Node = { id: string; name: string; collection: string; collectionTitle: string; url: string; page: boolean; summary: string; raw: Record<string, unknown>; regionIds: string[]; peopleIds: string[]; relatedIds: string[]; sources: Source[] };

const titleOf = new Map(collections.map((c) => [c.key as string, c.title]));
titleOf.set("reading", "Reading");
titleOf.set("names", "Names");
titleOf.set("archives", "Archives");

const plain = (s: string) => s.replace(/\s*\([^)]*\)\s*$/, "").trim();
const nodes = new Map<string, Node>();
function add(e: { id: string; title: string; summary: string; regionIds: string[]; peopleIds: string[]; relatedIds: string[]; sources: Source[]; raw: unknown }, collection: string) {
  const href = hrefFor(e.id);
  nodes.set(e.id, {
    id: e.id,
    name: e.title,
    collection,
    collectionTitle: titleOf.get(collection) ?? collection,
    url: `${SITE.url}${href.includes("#") ? href.replace("#", "/#") : `${href}/`}`,
    page: !href.includes("#"),
    summary: e.summary ?? "",
    raw: e.raw as Record<string, unknown>,
    regionIds: e.regionIds ?? [],
    peopleIds: e.peopleIds ?? [],
    relatedIds: e.relatedIds ?? [],
    sources: (e.sources ?? []) as Source[],
  });
}
for (const e of allEntries as UnifiedEntry[]) add(e as never, collectionFor(e));
for (const w of writings) add({ ...w, summary: w.summary ?? "", regionIds: w.regionIds ?? [], peopleIds: w.peopleIds ?? [], relatedIds: w.relatedIds ?? [], sources: (w as { sources?: Source[] }).sources ?? [], raw: w } as never, "reading");

for (const n of naming) {
  const names = [n.male, n.female].filter(Boolean).join(" and ");
  add({ id: n.id, title: `${names} (${n.tradition})`, summary: [n.trigger ? `${n.tradition} name for ${n.trigger}.` : "", n.meaning, n.notes].filter(Boolean).join(" "), regionIds: [], peopleIds: n.peopleId ? [n.peopleId] : [], relatedIds: [], sources: (n.sources ?? []) as Source[], raw: n } as never, "names");
}
for (const d of directory) add({ ...d, title: d.name, summary: d.summary ?? "", regionIds: [], peopleIds: [], relatedIds: [], sources: [], raw: d } as never, "archives");

// Links in both directions. A record links out through relatedIds, peopleIds and regionIds, and every link is also read backwards.
type Edge = [string, string, "related" | "people" | "region"];
const edges: Edge[] = [];
const out = new Map<string, Edge[]>();
const back = new Map<string, Edge[]>();
for (const n of nodes.values()) {
  const seen = new Set<string>();
  const push = (to: string, kind: Edge[2]) => {
    if (to === n.id || seen.has(to) || !nodes.has(to)) return;
    seen.add(to);
    const edge: Edge = [n.id, to, kind];
    edges.push(edge);
    out.set(n.id, [...(out.get(n.id) ?? []), edge]);
    back.set(to, [...(back.get(to) ?? []), edge]);
  };
  n.relatedIds.forEach((x) => push(x, "related"));
  n.peopleIds.forEach((x) => push(x, "people"));
  n.regionIds.forEach((x) => push(x, "region"));
}

const firstSentence = (s: string) => {
  const m = s.match(/^.{20,240}?[.!?](?=\s|$)/);
  return (m ? m[0] : s.slice(0, 240)).trim();
};
const label = (key: string) => key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase()).replace(/ ids$/i, "").toLowerCase().replace(/^./, (c) => c.toUpperCase());
const SKIP = new Set(["id", "catalogCode", "name", "title", "summary", "sources", "relatedIds", "peopleIds", "regionIds", "svgMarkup", "access", "body", "tracks", "embedUrl", "canEmbed"]);

function linkLine(id: string): string {
  const t = nodes.get(id)!;
  const href = t.page ? t.url.replace(/\/$/, ".md") : t.url;
  return `- [${plain(t.name)}](${href}) (${t.collectionTitle}): ${firstSentence(t.summary)}`;
}

function markdown(n: Node): string {
  const lines: string[] = [`# ${plain(n.name)}`, "", `${n.collectionTitle}, Ghana Commons. Page: ${n.url}`, "", n.summary.trim(), ""];
  const body = n.raw.body;
  if (Array.isArray(body) && body.length) lines.push(...body.filter((p): p is string => typeof p === "string").flatMap((p) => [p, ""]));
  else if (typeof body === "string" && body.trim()) lines.push(body.trim(), "");

  const facts: string[] = [];
  const long: string[] = [];
  for (const [k, v] of Object.entries(n.raw)) {
    if (SKIP.has(k) || v === null || v === undefined || v === "") continue;
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
      if (typeof v === "string" && v.length > 220) long.push(`## ${label(k)}`, "", v.trim(), "");
      else facts.push(`- ${label(k)}: ${v}`);
    } else if (Array.isArray(v) && v.length) {
      if (v.every((x) => typeof x === "string" || typeof x === "number")) facts.push(`- ${label(k)}: ${v.join(", ")}`);
      else if (k === "words") long.push("## Words", "", ...v.map((w: { term?: string; meaning?: string; language?: string }) => `- ${w.term}: ${w.meaning ?? ""}${w.language ? ` (${w.language})` : ""}`), "");
      else if (k === "steps") long.push("## Steps", "", ...v.map((s: unknown, i: number) => `${i + 1}. ${typeof s === "string" ? s : Object.values(s as object).filter((x) => typeof x === "string").join(": ")}`), "");
      else if (k === "people") long.push("## People", "", ...v.map((p: { name?: string; role?: string }) => `- ${p.name}${p.role ? `, ${p.role}` : ""}`), "");
    }
  }
  const places = n.regionIds.map((id) => nodes.get(id)?.name).filter(Boolean);
  const peoples = n.peopleIds.map((id) => nodes.get(id)?.name).filter(Boolean);
  if (places.length) facts.push(`- Regions: ${places.join(", ")}`);
  if (peoples.length) facts.push(`- Peoples: ${peoples.join(", ")}`);
  if (facts.length) lines.push("## Facts", "", ...facts, "");
  lines.push(...long);

  const outIds = (out.get(n.id) ?? []).map((e) => e[1]);
  const backIds = (back.get(n.id) ?? []).map((e) => e[0]).filter((id) => !outIds.includes(id));
  if (outIds.length) lines.push("## Links to", "", ...outIds.map(linkLine), "");
  if (backIds.length) lines.push("## Linked from", "", ...backIds.slice(0, 400).map(linkLine), ...(backIds.length > 400 ? [`- and ${backIds.length - 400} more, listed in ${SITE.url}/api/v1/graph.json`] : []), "");
  if (n.sources.length) lines.push("## Sources", "", ...n.sources.map((s) => `- ${[s.title, s.institution, s.year].filter(Boolean).join(", ")}${s.url ? `. ${s.url}` : ""}${s.license ? `. ${s.license}` : ""}`), "");
  lines.push("## Licence", "", `The text is under CC BY-SA 4.0 (${LICENCE}). Cite it as: "${plain(n.name)}", Ghana Commons, ${n.url}`, "");
  return lines.join("\n").replace(/\n{3,}/g, "\n\n");
}

// The Markdown copies. Old ones are removed first so a renamed record leaves nothing behind.
for (const [, key, page] of PREFIX) if (page) for (const f of fs.existsSync(path.join(PUBLIC, key)) ? fs.readdirSync(path.join(PUBLIC, key)) : []) if (f.endsWith(".md")) fs.rmSync(path.join(PUBLIC, key, f));
let written = 0;
for (const n of nodes.values()) {
  if (!n.page) continue;
  const rel = new URL(n.url).pathname.replace(/\/$/, ".md");
  const file = path.join(PUBLIC, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, markdown(n));
  written += 1;
}
console.log(`Markdown copies written: ${written}`);

// The graph, for programs that want to walk the links without fetching every record.
const graph = {
  project: "Ghana Commons",
  homepage: SITE.url,
  license: LICENCE,
  about: "Every record and every link between records. An edge is [from, to, kind]: related links come from relatedIds, people and region links come from peopleIds and regionIds. Read an edge backwards to find what links to a record.",
  generatedAt: new Date().toISOString(),
  count: { records: nodes.size, links: edges.length },
  nodes: [...nodes.values()].map((n) => ({ id: n.id, name: plain(n.name), collection: n.collection, url: n.url, ...(n.page ? { markdown: n.url.replace(/\/$/, ".md") } : {}) })),
  edges,
};
fs.writeFileSync(path.join(PUBLIC, "api", "v1", "graph.json"), JSON.stringify(graph));
console.log(`graph.json written: ${nodes.size} records, ${edges.length} links`);

// llms-full.txt: every record, grouped by collection.
const order = [...collections.map((c) => c.key as string), "reading"];
const groups = new Map<string, Node[]>();
for (const n of nodes.values()) groups.set(n.collection, [...(groups.get(n.collection) ?? []), n]);
const full: string[] = [
  "# Ghana Commons: every record",
  "",
  `> ${nodes.size.toLocaleString("en-US")} records on Ghanaian culture, heritage and history, each with its page and a one-paragraph summary. Each page also has a Markdown copy at the same address ending in .md, which lists the record's sources and every record it links to or is linked from.`,
  "",
];
for (const key of [...new Set([...order, ...groups.keys()])]) {
  const list = groups.get(key);
  if (!list?.length) continue;
  full.push(`## ${list[0].collectionTitle}`, "");
  for (const n of list) {
    const links = (out.get(n.id) ?? []).filter((e) => e[2] === "related").slice(0, 8).map((e) => plain(nodes.get(e[1])!.name));
    full.push(`- [${plain(n.name)}](${n.url}): ${n.summary.replace(/\s+/g, " ").trim()}${links.length ? ` Linked to ${links.join("; ")}.` : ""}`);
  }
  full.push("");
}
fs.writeFileSync(path.join(PUBLIC, "llms-full.txt"), full.join("\n"));
console.log(`llms-full.txt written: ${Math.round(fs.statSync(path.join(PUBLIC, "llms-full.txt")).size / 1024)} KB`);

// llms.txt
const pageCollections = collections.filter((c) => !["art", "fashion", "faith", "markets", "symbols"].includes(c.key));
const views = collections.filter((c) => ["art", "fashion", "faith", "markets", "symbols"].includes(c.key));
const peoplesCount = groups.get("peoples")?.length ?? 0;
const llms = `# Ghana Commons

> Ghana Commons is an open library of Ghanaian culture, heritage and history. It holds ${nodes.size.toLocaleString("en-US")} records in ${pageCollections.length} collections, from the sixteen regions and ${peoplesCount} peoples, and each record names its sources and links to the records it mentions.

Every record page has a Markdown copy at the same address with .md in place of the closing slash, so ${SITE.url}/lives/kwame-nkrumah/ is also ${SITE.url}/lives/kwame-nkrumah.md, and a request for a page that sends \`Accept: text/markdown\` gets the copy. The copy lists the record's facts and sources, every record it links to and every record that links to it, so you can follow a person to their town, their language, the events they took part in and the recordings of them.

The text and data are under CC BY-SA 4.0. Photographs and recordings each carry their own licence, named on the page. Everything here may be fetched by any program, with no key and no rate limit.

## Read everything

- [Every record in one file](${SITE.url}/llms-full.txt): each record's name, address and summary, grouped by collection.
- [Every link](${SITE.url}/api/v1/graph.json): every record with its address, and every link between records as [from, to, kind].
- [Every record as JSON](${SITE.url}/api/v1/all.json): all the fields of every record, in one file.
- [Index of the JSON files](${SITE.url}/api/v1/index.json): each collection with its count and address.
- [Sitemap](${SITE.url}/sitemap.xml): every page.
- [OpenAPI description](${SITE.url}/openapi.json): every endpoint, for tools that call APIs such as a custom GPT's actions or an agent's tool list.
- [API catalog](${SITE.url}/.well-known/api-catalog): the same files listed at the standard address (RFC 9727).

## Collections

${pageCollections.map((c) => `- [${c.title}](${SITE.url}/${c.key}/): ${c.blurb} ${c.count} records. JSON at ${SITE.url}/api/v1/${c.api}.json`).join("\n")}

These pages gather records from the collections above: ${views.map((c) => `[${c.title}](${SITE.url}/${c.key}/)`).join(", ")}.

## How records link

Each record has an \`id\` whose prefix names its collection: ${PREFIX.map(([p, key]) => `\`${p}\` ${titleOf.get(key) ?? key}`).join(", ")}. \`regionIds\` and \`peopleIds\` say where a record belongs and whose it is, and \`relatedIds\` points at records in any collection, including every record its text names. A record's page is at ${SITE.url}/<collection>/<id without its prefix>/, except names and archives, which sit on their collection's page under their id.

## About

- [Questions and answers](${SITE.url}/faq/): what the library is, who made it, where its records come from and how to cite them.
- [For developers](${SITE.url}/developers/): the JSON files and code to start from.
- [Terms of use](${SITE.url}/terms/): the licences for text, data, pictures and code.
- Corrections and additions: write to ghanacommons@dekka.cloud.
- [Repository](${SITE.repo}): the data files, the schema and the site's code.
`;
fs.writeFileSync(path.join(PUBLIC, "llms.txt"), llms);
console.log("llms.txt written.");

// The files programs look for at fixed addresses. They are written at build time and kept out of git.
const WELL_KNOWN = path.join(PUBLIC, ".well-known");
fs.mkdirSync(WELL_KNOWN, { recursive: true });

// /.well-known/llms.txt: the same guide, at the address some crawlers try first.
fs.writeFileSync(path.join(WELL_KNOWN, "llms.txt"), llms);

// /openapi.json: every endpoint described for tools that call APIs, such as a custom GPT's actions or an agent's tool list.
const collectionKeys = collections.map((c) => c.api);
const pageKeys = [...new Set(PREFIX.filter(([, , page]) => page).map(([, key]) => key as string))];
const openapi = {
  openapi: "3.1.0",
  info: {
    title: "Ghana Commons",
    version: "1.0.0",
    description: `An open library of Ghanaian culture, heritage and history: ${nodes.size.toLocaleString("en-US")} cross-linked records in ${pageCollections.length} collections, each with its sources. Every file is static, needs no key and has no rate limit. Start with a collection file or with all.json, follow relatedIds, peopleIds and regionIds between records (graph.json holds every link), and read any record page as Markdown for its facts, sources and links both ways.`,
    license: { name: "CC BY-SA 4.0", url: LICENCE },
    contact: { name: "Ghana Commons", email: SITE.email, url: SITE.url },
  },
  servers: [{ url: SITE.url }],
  externalDocs: { description: "For developers", url: `${SITE.url}/developers/` },
  paths: {
    "/api/v1/{collection}.json": {
      get: {
        operationId: "getCollection",
        summary: "Every record in one collection",
        description: "Returns one collection. The records are in data, and each carries its id, name or title, summary, sources, links to other records and the url of its page.",
        parameters: [{ name: "collection", in: "path", required: true, description: "The collection's file name.", schema: { type: "string", enum: collectionKeys } }],
        responses: { "200": { description: "The collection", content: { "application/json": { schema: { $ref: "#/components/schemas/Collection" } } } } },
      },
    },
    "/api/v1/all.json": {
      get: { operationId: "getEverything", summary: "Every record in every collection", responses: { "200": { description: "All collections, keyed by name under collections", content: { "application/json": { schema: { type: "object" } } } } } },
    },
    "/api/v1/index.json": {
      get: { operationId: "listCollections", summary: "The collections with their counts and addresses", responses: { "200": { description: "The index", content: { "application/json": { schema: { type: "object" } } } } } },
    },
    "/api/v1/graph.json": {
      get: {
        operationId: "getGraph",
        summary: "Every record and every link between records",
        description: "nodes lists every record with its id, name, collection, page url and Markdown url. edges lists every link as [from, to, kind], where kind is related, people or region. Read an edge backwards to find what links to a record.",
        responses: { "200": { description: "The graph", content: { "application/json": { schema: { $ref: "#/components/schemas/Graph" } } } } },
      },
    },
    "/{collection}/{slug}.md": {
      get: {
        operationId: "getRecordMarkdown",
        summary: "One record as Markdown",
        description: "The record's text, facts, sources, every record it links to and every record that links to it. The slug is the record's id without its prefix, so lif-yaa-asantewaa is /lives/yaa-asantewaa.md. graph.json gives the address of every record's Markdown.",
        parameters: [
          { name: "collection", in: "path", required: true, schema: { type: "string", enum: pageKeys } },
          { name: "slug", in: "path", required: true, schema: { type: "string" }, example: "yaa-asantewaa" },
        ],
        responses: { "200": { description: "The record", content: { "text/markdown": { schema: { type: "string" } } } }, "404": { description: "No record has that address" } },
      },
    },
    "/llms-full.txt": {
      get: { operationId: "getEveryRecordAsText", summary: "Every record's name, address and summary in one text file", responses: { "200": { description: "The text", content: { "text/plain": { schema: { type: "string" } } } } } },
    },
  },
  components: {
    schemas: {
      Collection: {
        type: "object",
        properties: {
          collection: { type: "string" },
          count: { type: "integer" },
          license: { type: "string" },
          data: { type: "array", items: { $ref: "#/components/schemas/Record" } },
        },
      },
      Record: {
        type: "object",
        description: "Fields vary by collection. These are shared by most.",
        properties: {
          id: { type: "string", description: "Unique id whose prefix names the collection, such as lif- for Lives." },
          name: { type: "string" },
          title: { type: "string" },
          summary: { type: "string" },
          url: { type: "string", format: "uri", description: "The record's page." },
          regionIds: { type: "array", items: { type: "string" } },
          peopleIds: { type: "array", items: { type: "string" } },
          relatedIds: { type: "array", items: { type: "string" }, description: "Records in any collection that this one links to." },
          sources: { type: "array", items: { type: "object", properties: { title: { type: "string" }, institution: { type: "string" }, url: { type: "string" }, license: { type: "string" }, year: { type: ["string", "number"] } } } },
        },
      },
      Graph: {
        type: "object",
        properties: {
          nodes: { type: "array", items: { type: "object", properties: { id: { type: "string" }, name: { type: "string" }, collection: { type: "string" }, url: { type: "string" }, markdown: { type: "string" } } } },
          edges: { type: "array", items: { type: "array", prefixItems: [{ type: "string" }, { type: "string" }, { type: "string", enum: ["related", "people", "region"] }] } },
        },
      },
    },
  },
};
fs.writeFileSync(path.join(PUBLIC, "openapi.json"), JSON.stringify(openapi, null, 2));

// /.well-known/api-catalog (RFC 9727): where the API, its description and its documentation are.
const catalog = {
  linkset: [
    {
      anchor: `${SITE.url}/api/v1/`,
      "service-desc": [{ href: `${SITE.url}/openapi.json`, type: "application/vnd.oai.openapi+json" }],
      "service-doc": [{ href: `${SITE.url}/developers/`, type: "text/html" }, { href: `${SITE.url}/llms.txt`, type: "text/plain" }],
      item: [`${SITE.url}/api/v1/index.json`, `${SITE.url}/api/v1/all.json`, `${SITE.url}/api/v1/graph.json`, ...collections.map((c) => `${SITE.url}/api/v1/${c.api}.json`)].map((href) => ({ href, type: "application/json" })),
    },
  ],
};
fs.writeFileSync(path.join(WELL_KNOWN, "api-catalog"), JSON.stringify(catalog, null, 2));

// /.well-known/security.txt (RFC 9116): who to write to. It must name a date within a year, so it is written fresh at each build.
const expires = new Date(Date.now() + 330 * 24 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, ".000Z");
fs.writeFileSync(path.join(WELL_KNOWN, "security.txt"), `Contact: mailto:${SITE.email}\nExpires: ${expires}\nPreferred-Languages: en\nCanonical: ${SITE.url}/.well-known/security.txt\n`);
console.log("openapi.json and .well-known files written.");
