import type { Metadata } from "next";
import { CopyButton } from "@/components/CopyButton";
import { JsonLd } from "@/components/parts";
import { festivals } from "@/lib/data";
import { collections, SITE, totalRecords } from "@/lib/site";

export const metadata: Metadata = {
  title: "Open data",
  description: "The whole Ghana Commons archive as static JSON, with no key and no rate limit.",
};

const FETCH = `const res = await fetch("${SITE.url}/api/v1/festivals.json");
const { data } = await res.json();

// Every festival that falls in August
data.filter((festival) => festival.months.includes(8));`;

const CURL = `curl ${SITE.url}/api/v1/all.json -o ghana-commons.json`;

const RECORD = JSON.stringify(
  (({ id, catalogCode, name, meaning, months, town, regionIds, peopleIds, relatedIds }) => ({ id, catalogCode, name, meaning, months, town, regionIds, peopleIds, relatedIds }))(festivals[0]),
  null,
  2
);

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

export default function OpenData() {
  return (
    <>
      <JsonLd
        data={{
          "@type": "Dataset",
          name: "Ghana Commons open data",
          description: `${totalRecords} cross-linked records on Ghanaian culture and heritage: regions, peoples, names, rhythms, festivals, proverbs, objects, symbols, food, places, archives and writings.`,
          url: `${SITE.url}/open-data/`,
          license: "https://creativecommons.org/licenses/by-sa/4.0/",
          isAccessibleForFree: true,
          spatialCoverage: { "@type": "Place", name: "Ghana" },
          keywords: ["Ghana", "culture", "heritage", "Adinkra", "day names", "festivals", "proverbs", "open data"],
          creator: { "@type": "Organization", name: "Dekka", url: "https://dekka.cloud" },
          distribution: [{ "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${SITE.url}/api/v1/all.json` }, ...collections.map((c) => ({ "@type": "DataDownload", name: c.title, encodingFormat: "application/json", contentUrl: `${SITE.url}/api/v1/${c.api}.json` }))],
        }}
      />
      <header className="wrap page-head">
        <h1 className="t-title">Open data</h1>
        <p className="t-lede">All {totalRecords} records are published as static JSON at fixed addresses, with no key to request and no limit on calls. Text and data are CC BY-SA 4.0, and each drawing and photograph carries its own licence.</p>
      </header>
      <div className="wrap">
        <div className="split">
          <div className="a7">
            <h2 className="t-h3" style={{ marginBottom: 16 }}>
              Files
            </h2>
            <div className="rows">
              {collections.map((c) => (
                <a className="row" key={c.key} href={`/api/v1/${c.api}.json`} data-c={c.key}>
                  <span className="c4 row-title">{c.title}</span>
                  <span className="c2 t-mute" style={{ fontVariantNumeric: "tabular-nums" }}>
                    {c.count} records
                  </span>
                  <code className="c6" style={{ fontFamily: "var(--font-mono)", fontSize: 14 }}>
                    /api/v1/{c.api}.json
                  </code>
                </a>
              ))}
              <a className="row" href="/api/v1/all.json">
                <span className="c4 row-title">Everything</span>
                <span className="c2 t-mute">One file</span>
                <code className="c6" style={{ fontFamily: "var(--font-mono)", fontSize: 14 }}>
                  /api/v1/all.json
                </code>
              </a>
            </div>
            <p className="t-small t-mute" style={{ marginTop: 16, maxWidth: "60ch" }}>
              Each file wraps its records in an object with <code className="inline">collection</code>, <code className="inline">count</code>, <code className="inline">license</code>, <code className="inline">generatedAt</code> and <code className="inline">data</code>. The list of files is at{" "}
              <a className="link" href="/api/v1/index.json">
                /api/v1/index.json
              </a>
              .
            </p>
          </div>
          <div className="a5" style={{ display: "grid", gap: 32, gridTemplateColumns: "minmax(0, 1fr)" }}>
            <div>
              <h2 className="t-h3" style={{ marginBottom: 16 }}>
                In JavaScript
              </h2>
              <Code code={FETCH} label="JavaScript example" />
            </div>
            <div>
              <h2 className="t-h3" style={{ marginBottom: 16 }}>
                From a terminal
              </h2>
              <Code code={CURL} label="Terminal example" />
            </div>
          </div>
        </div>

        <section className="part split">
          <div className="a5 stack">
            <h2 className="t-h3">How records link</h2>
            <p className="t-body">
              Every record has an <code className="inline">id</code> that says which collection it belongs to, and three lists that point at other records. <code className="inline">regionIds</code> and <code className="inline">peopleIds</code> place it, and <code className="inline">relatedIds</code> names anything else it touches, so Homowo points at kpokpoi and at the Ga-Adangbe.
            </p>
            <p className="t-body">
              The source files are in the <code className="inline">data</code> folder on{" "}
              <a href={SITE.repo} rel="noreferrer">
                <span className="link ext">GitHub</span>
              </a>
              . To add or correct a record, edit the JSON and open a pull request. Running <code className="inline">npm run validate</code> checks the schema and every link between records before you send it.
            </p>
          </div>
          <div className="a7">
            <Code code={RECORD} label="A festival record" />
          </div>
        </section>
      </div>
    </>
  );
}
