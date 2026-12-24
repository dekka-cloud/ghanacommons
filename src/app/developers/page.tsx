import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { ApiExplorer, type Endpoint } from "@/components/ApiExplorer";
import { CopyButton } from "@/components/CopyButton";
import { JsonLd } from "@/components/parts";
import { allEntries, festivals, topics, writings } from "@/lib/data";
import { collections, every, PREFIX, SITE, totalRecords } from "@/lib/site";
import { PREDICATES, type ExternalIdKey, type Predicate } from "@/lib/vocab";

export const metadata: Metadata = {
  title: "For developers",
  description: "Every Ghana Commons record as JSON at a fixed address, with no key, no rate limit and open CORS.",
  alternates: { canonical: "/developers/" },
};

const BASE = `${SITE.url}/api/v1`;
const kb = (file: string) => {
  try {
    return Math.max(1, Math.round(fs.statSync(path.join(process.cwd(), "public", "api", "v1", file)).size / 1024));
  } catch {
    return 0;
  }
};
const ENDPOINTS: Endpoint[] = [
  ...collections.map((c) => ({ key: c.api, title: c.title, path: `/api/v1/${c.api}.json`, count: c.count, kb: kb(`${c.api}.json`) })),
  { key: "all", title: "Everything", path: "/api/v1/all.json", kb: kb("all.json") },
  { key: "index", title: "Index", path: "/api/v1/index.json", kb: kb("index.json") },
];

const MONTH = `const res = await fetch("${BASE}/festivals.json");
const { data } = await res.json();

// Every festival kept in August
const august = data.filter((festival) => festival.months.includes(8));`;

const LINKS = `const res = await fetch("${BASE}/all.json");
const { collections } = await res.json();

// One lookup for every record in the library
const byId = new Map(Object.values(collections).flat().map((r) => [r.id, r]));

const elmina = byId.get("plc-elmina");
const related = elmina.relatedIds.map((id) => byId.get(id));
// the records fest-bakatue and plc-cape-coast`;

const PYTHON = `import requests

names = requests.get("${BASE}/naming.json").json()["data"]

# Akan day names, as (day, boy, girl)
akan = [(n["trigger"], n["male"], n["female"])
        for n in names
        if n["tradition"] == "Akan" and n["category"] == "day"]`;

const RECORD = JSON.stringify(
  (({ id, catalogCode, name, meaning, months, town, regionIds, peopleIds, relatedIds }) => ({ id, catalogCode, name, meaning, months, town, regionIds, peopleIds, relatedIds }))(festivals[0]),
  null,
  2
);

// The linked-data examples are taken from the records themselves, so they stay true as the data changes.
type WithIds = { id: string; name?: string; title?: string; externalIds?: Partial<Record<ExternalIdKey, string>> };
const withIds: WithIds[] = [...allEntries.map((e) => e.raw as WithIds), ...writings];
const ID_COUNT = withIds.filter((r) => r.externalIds?.wikidata).length;
const ID_EXAMPLE = withIds.find((r) => r.externalIds?.wikidata && r.externalIds?.geonames) ?? withIds.find((r) => r.externalIds?.wikidata);
const IDS = ID_EXAMPLE ? JSON.stringify({ id: ID_EXAMPLE.id, name: ID_EXAMPLE.name ?? ID_EXAMPLE.title, externalIds: ID_EXAMPLE.externalIds }, null, 2) : "";
const REL_EXAMPLE = topics.music.find((r) => r.id === "mus-guitar-band-highlife") ?? allEntries.find((e) => e.relations.length)?.raw;
const RELATIONS = REL_EXAMPLE ? JSON.stringify({ id: (REL_EXAMPLE as { id: string }).id, relations: (REL_EXAMPLE as { relations?: unknown[] }).relations }, null, 2) : "";
const CONTEXT = `{
  "@context": {
    "name": "schema:name",
    "summary": "schema:description",
    "sources": { "@id": "schema:citation", ... },
    "locatedIn": { "@id": "schema:containedInPlace", "@type": "@id" },
    "practisedBy": { "@id": "crm:P14_carried_out_by", "@type": "@id" },
    "broader": { "@id": "skos:broader", "@type": "@id" },
    ...
  }
}`;
/** A few lines of the dump about one record, and the dump's size, read from the file the build has just written. */
const TRIPLES = (() => {
  try {
    const file = path.join(process.cwd(), "public", "api", "v1", "graph.nt");
    const text = fs.readFileSync(file, "utf8");
    const lines = text.split("\n");
    const page = REL_EXAMPLE ? `<${SITE.url}/music/${(REL_EXAMPLE as { id: string }).id.replace(/^mus-/, "")}/>` : "";
    const mine = lines.filter((l) => page && l.startsWith(page) && !l.includes("schema.org/description") && !l.includes("dc/terms/source")).slice(0, 6);
    return { sample: mine.join("\n"), count: lines.filter(Boolean).length, mb: (fs.statSync(file).size / 1024 / 1024).toFixed(0) };
  } catch {
    return null;
  }
})();
const USED_PREDICATES = Object.keys(PREDICATES) as Predicate[];

const CREDIT = `Ghana Commons (${SITE.url.replace("https://", "")}), CC BY-SA 4.0`;

const ENVELOPE: Array<[string, string]> = [
  ["collection", "The name of the file's collection."],
  ["count", "How many records are in data."],
  ["data", "The records, as a list."],
  ["generatedAt", "When the file was last built, as an ISO 8601 time."],
  ["license", "The licence of the text and data. Pictures and recordings carry their own."],
  ["version", "Always v1 at these addresses."],
];

// Every id prefix with the collection it names, from the table the site itself uses.
const PREFIXES: Array<[string, string]> = PREFIX.map(([prefix, key]) => [prefix, every.find((c) => c.key === key)?.title ?? key.replace(/^./, (x) => x.toUpperCase())]);

function Code({ code, label }: { code: string; label: string }) {
  return (
    <div style={{ position: "relative", minWidth: 0 }}>
      <pre className="code" tabIndex={0} aria-label={label}>
        <code>{code}</code>
      </pre>
      <CopyButton text={code} />
    </div>
  );
}

export default function Developers() {
  return (
    <>
      <JsonLd
        data={{
          "@type": "Dataset",
          name: "Ghana Commons open data",
          description: `${totalRecords.toLocaleString("en-US")} cross-linked records on the culture, heritage and history of Ghana in ${collections.length} collections, from its regions, peoples, languages and history to its music, cloth, food and place names. Each record names its sources.`,
          url: `${SITE.url}/developers/`,
          license: "https://creativecommons.org/licenses/by-sa/4.0/",
          isAccessibleForFree: true,
          spatialCoverage: { "@type": "Place", name: "Ghana" },
          keywords: ["Ghana", "culture", "heritage", "history", "languages", "Adinkra", "kente", "day names", "festivals", "proverbs", "highlife", "place names", "open data", "linked data"],
          creator: { "@type": "Organization", name: "Dekka", url: "https://dekka.cloud" },
          distribution: [{ "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${BASE}/all.json` }, { "@type": "DataDownload", name: "Every link between records", encodingFormat: "application/json", contentUrl: `${BASE}/graph.json` }, { "@type": "DataDownload", name: "Every record as text", encodingFormat: "text/plain", contentUrl: `${SITE.url}/llms-full.txt` }, { "@type": "DataDownload", name: "Every record and link as RDF", encodingFormat: "application/n-triples", contentUrl: `${BASE}/graph.nt` }, ...collections.map((c) => ({ "@type": "DataDownload", name: c.title, encodingFormat: "application/json", contentUrl: `${BASE}/${c.api}.json` }))],
        }}
      />
      <header className="wrap page-head">
        <h1 className="t-title">For developers</h1>
        <p className="t-lede">All {totalRecords.toLocaleString("en-GB")} records are JSON files at fixed addresses. There is no key to request and no limit on calls, and any site may fetch them from the browser.</p>
      </header>

      <div className="wrap">
        <dl className="dev-facts">
          <div>
            <dt>Base address</dt>
            <dd>
              <code>{BASE}</code>
            </dd>
          </div>
          <div>
            <dt>Method</dt>
            <dd>GET, with no key or header</dd>
          </div>
          <div>
            <dt>Cross-origin</dt>
            <dd>
              <code>Access-Control-Allow-Origin: *</code>
            </dd>
          </div>
          <div>
            <dt>Cache</dt>
            <dd>One hour</dd>
          </div>
        </dl>

        <section className="part" aria-labelledby="try">
          <h2 className="t-h2" id="try" style={{ marginBottom: 20 }}>
            Try a file
          </h2>
          <ApiExplorer base={SITE.url} endpoints={ENDPOINTS} />
        </section>

        <section className="part split" aria-labelledby="shape">
          <div className="a5 stack">
            <h2 className="t-h3" id="shape">
              What comes back
            </h2>
            <p className="t-body">
              A collection file is one object. Its records are in <code className="inline">data</code>, and the fields around them describe the file. <code className="inline">all.json</code> holds every collection under <code className="inline">collections</code>, keyed by name, and <code className="inline">index.json</code> lists the files with their counts.
            </p>
          </div>
          <div className="a7">
            <table className="dev-table">
              <tbody>
                {ENVELOPE.map(([field, what]) => (
                  <tr key={field}>
                    <th scope="row">
                      <code>{field}</code>
                    </th>
                    <td>{what}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="part split" aria-labelledby="links">
          <div className="a5 stack">
            <h2 className="t-h3" id="links">
              How records link
            </h2>
            <p className="t-body">
              Every record has an <code className="inline">id</code> whose prefix names its collection. <code className="inline">regionIds</code> and <code className="inline">peopleIds</code> place a record, <code className="inline">relatedIds</code> points at records in any collection, including every record its text names, and <code className="inline">sources</code> lists where it was written from, each with a title, an institution, an address and a licence where one is stated.
            </p>
            <ul className="dev-prefixes">
              {PREFIXES.map(([prefix, name]) => (
                <li key={prefix}>
                  <code>{prefix}</code>
                  <span>{name}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="a7">
            <Code code={RECORD} label="A festival record" />
          </div>
        </section>

        <section className="part split" aria-labelledby="linked">
          <div className="a5 stack">
            <h2 className="t-h3" id="linked">
              Linked data
            </h2>
            <p className="t-body">
              When a record is also in Wikidata, GeoNames, Glottolog, ISO 639-3, the Getty Art and Architecture Thesaurus or MusicBrainz, its <code className="inline">externalIds</code> give its identifier there. {ID_COUNT.toLocaleString("en-GB")} records have a Wikidata item. They were matched by a script, scripts/match-ids.ts, which gives a record an item only when the item&apos;s label or an alias is the record&apos;s name, the item is the same sort of thing, and Wikidata places it in Ghana or ties it to Ghana. A MusicBrainz identifier starts with <code className="inline">artist/</code> or <code className="inline">release-group/</code>.
            </p>
            <p className="t-body">
              A link in <code className="inline">relatedIds</code> says only that two records are connected, while <code className="inline">relations</code> says how, with a predicate from the list below. The links that <code className="inline">regionIds</code> and <code className="inline">peopleIds</code> make are given predicates when the files are built, so a place is <code className="inline">locatedIn</code> its region, a person is <code className="inline">memberOf</code> their people and a custom is <code className="inline">practisedBy</code> its people. Each record in a collection file also lists under <code className="inline">linkedFrom</code> the records that link to it, grouped by predicate.
            </p>
            <p className="t-body">
              Every collection file has a JSON-LD copy at the same address ending in <code className="inline">.jsonld</code>, in which each record&apos;s <code className="inline">@id</code> is the address of its page. <a className="link" href="/api/v1/context.jsonld"><code className="inline">/api/v1/context.jsonld</code></a> maps every field and predicate to schema.org, Dublin Core, SKOS or CIDOC-CRM, and fields with no term elsewhere fall back to this page.
            </p>
            <p className="t-body">
              <a className="link" href="/api/v1/graph.nt"><code className="inline">/api/v1/graph.nt</code></a> holds the whole library as N-Triples{TRIPLES ? `, ${TRIPLES.count.toLocaleString("en-GB")} triples in ${TRIPLES.mb} MB,` : ""} with each record&apos;s type, name, summary, sources, identifiers elsewhere and typed links. Load it into any triple store to query the library with SPARQL.
            </p>
            <table className="dev-table">
              <tbody>
                {USED_PREDICATES.map((p) => (
                  <tr key={p}>
                    <th scope="row">
                      <code>{p}</code>
                    </th>
                    <td>
                      <code className="inline">{PREDICATES[p].curie}</code> {PREDICATES[p].about}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="a7 stack">
            {IDS ? <Code code={IDS} label="A record's identifiers in other datasets" /> : null}
            {RELATIONS ? <Code code={RELATIONS} label="A record's typed links" /> : null}
            <Code code={CONTEXT} label="Part of the JSON-LD context" />
            {TRIPLES?.sample ? <Code code={TRIPLES.sample} label="Lines of the N-Triples dump" /> : null}
          </div>
        </section>

        <section className="part" aria-labelledby="recipes">
          <h2 className="t-h3" id="recipes" style={{ marginBottom: 20 }}>
            Three things to start from
          </h2>
          <div className="dev-recipes">
            <div>
              <h3>Filter one collection</h3>
              <Code code={MONTH} label="JavaScript: festivals in August" />
            </div>
            <div>
              <h3>Follow the links between records</h3>
              <Code code={LINKS} label="JavaScript: records related to Elmina Castle" />
            </div>
            <div>
              <h3>Read it from Python</h3>
              <Code code={PYTHON} label="Python: Akan day names" />
            </div>
          </div>
        </section>

        <section className="part split" aria-labelledby="terms">
          <div className="a5 stack">
            <h2 className="t-h3" id="terms">
              Licence and credit
            </h2>
            <p className="t-body">
              The text and data are under CC BY-SA 4.0, so you may use them in a product, paid or free, if you credit Ghana Commons and share what you build from the data under the same licence. Drawings and photographs keep the licence named in their own record. The <Link className="link" href="/terms">terms of use</Link> have the detail.
            </p>
            <div className="dev-credit">
              <Code code={CREDIT} label="A credit line" />
            </div>
          </div>
          <div className="a7 stack">
            <h2 className="t-h3">Other files</h2>
            <table className="dev-table">
              <tbody>
                <tr>
                  <th scope="row">
                    <a className="link" href="/llms.txt">
                      <code>/llms.txt</code>
                    </a>
                  </th>
                  <td>The library described for language models, with every collection and its address.</td>
                </tr>
                <tr>
                  <th scope="row">
                    <a className="link" href="/openapi.json">
                      <code>/openapi.json</code>
                    </a>
                  </th>
                  <td>Every endpoint in OpenAPI 3.1, ready to load as a custom GPT&apos;s actions or an agent&apos;s tools. The same files are listed at <code className="inline">/.well-known/api-catalog</code>.</td>
                </tr>
                <tr>
                  <th scope="row">
                    <a className="link" href="/llms-full.txt">
                      <code>/llms-full.txt</code>
                    </a>
                  </th>
                  <td>Every record in one text file, with its name, address and summary, grouped by collection.</td>
                </tr>
                <tr>
                  <th scope="row">
                    <a className="link" href="/api/v1/graph.json">
                      <code>/api/v1/graph.json</code>
                    </a>
                  </th>
                  <td>Every record with its address, and every link between records as <code className="inline">[from, to, kind, predicate]</code>. Read a link backwards to find what points at a record.</td>
                </tr>
                <tr>
                  <th scope="row">
                    <a className="link" href="/lives/yaa-asantewaa.md">
                      <code>/lives/yaa-asantewaa.md</code>
                    </a>
                  </th>
                  <td>Every record page as Markdown, at its address with <code className="inline">.md</code> in place of the closing slash. It lists the record&apos;s facts, its sources and every record it links to or is linked from. A request that sends <code className="inline">Accept: text/markdown</code> gets it from the page&apos;s own address.</td>
                </tr>
                <tr>
                  <th scope="row">
                    <a className="link" href="/search.json">
                      <code>/search.json</code>
                    </a>
                  </th>
                  <td>The index behind the site&apos;s search: a title, a collection and an address for every record.</td>
                </tr>
                <tr>
                  <th scope="row">
                    <a className="link" href="https://media.ghanacommons.org/status/data.json">
                      <code>status/data.json</code>
                    </a>
                  </th>
                  <td>A check of every record in the Data collection, made each morning: whether its download link works, when the source last changed it and, where the source has an API, the address to query it live.</td>
                </tr>
                <tr>
                  <th scope="row">
                    <a className="link" href="/sitemap.xml">
                      <code>/sitemap.xml</code>
                    </a>
                  </th>
                  <td>Every page of the site.</td>
                </tr>
                <tr>
                  <th scope="row">
                    <a className="link" href={SITE.repo} rel="noreferrer">
                      <code>GitHub</code>
                    </a>
                  </th>
                  <td>
                    The source files in <code className="inline">data</code>, the Zod schema in <code className="inline">src/lib/schema.ts</code> and the site itself. <code className="inline">npm run validate</code> checks the schema and every link between records.
                  </td>
                </tr>
              </tbody>
            </table>
            <p className="t-small t-mute" style={{ maxWidth: "60ch" }}>
              The addresses under <code className="inline">/api/v1</code> stay where they are. Records and fields are added as the library grows, and <code className="inline">generatedAt</code> tells you when a file last changed. Questions go to{" "}
              <a className="link" href={`mailto:${SITE.email}`}>
                {SITE.email}
              </a>
              .
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
