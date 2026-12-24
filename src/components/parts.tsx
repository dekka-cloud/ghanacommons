import { srcSet } from "@/lib/photo";
import Link from "next/link";
import { LinkCap } from "@/components/LinkCap";
import type { UnifiedEntry } from "@/lib/data";
import type { Picture } from "@/lib/media";
import type { Source } from "@/lib/schema";
import { collections, getCollection, collectionFor, hrefFor, type CollectionKey } from "@/lib/site";

export function PageHead({ k, children }: { k: CollectionKey; children?: React.ReactNode }) {
  const c = getCollection(k)!;
  return (
    <header className="wrap page-head" data-c={k}>
      <h1 className="t-title">
        {c.title}
      </h1>
      <p className="t-lede">{children ?? c.blurb}</p>
    </header>
  );
}

export function Sources({ sources }: { sources: Source[] }) {
  if (!sources.length) return null;
  return (
    <section className="part">
      <h2 className="t-h3">Sources</h2>
      <ul className="rows" style={{ listStyle: "none" }}>
        {sources.map((s) => (
          <li className="row" key={s.url + s.title}>
            <a className="c7" href={s.url} rel="noreferrer">
              <span className="link ext">{s.title}</span>
            </a>
            <span className="c5 t-mute">
              {s.institution}
              {s.year ? `, ${s.year}` : ""}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Other records this one links to, grouped under the name of their collection. */
export function Connected({ entries, title = "Connected records" }: { entries: UnifiedEntry[]; title?: string }) {
  if (!entries.length) return null;
  const groups = collections
    .map((c) => ({ c, list: entries.filter((e) => collectionFor(e) === c.key) }))
    .filter((g) => g.list.length);
  return (
    <section className="part">
      <h2 className="t-h3">{title}</h2>
      <div className="rows">
        {groups.map(({ c, list }) => (
          <div className="row" key={c.key} data-c={c.key}>
            <span className="c3 label">{c.title}</span>
            <span className="c8">
              <LinkCap count={list.length}>
              {list.map((e) => (
                <Link key={e.id} href={hrefFor(e.id)} className="row-title link" style={{ fontSize: "clamp(18px, 1.6vw, 22px)" }}>
                  {e.kind === "proverb" ? e.title.replace(/\.$/, "") : e.title.replace(/\s*\(.*\)$/, "")}
                </Link>
              ))}
              </LinkCap>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** The typed links, one row for each way the records are related, such as "Grew out of" or "Gave rise to". */
export function TypedLinks({ groups }: { groups: Array<{ label: string; entries: UnifiedEntry[] }> }) {
  if (!groups.length) return null;
  return (
    <section className="part">
      <h2 className="t-h3">How it is related</h2>
      <div className="rows">
        {groups.map(({ label, entries }) => (
          <div className="row" key={label}>
            <span className="c3 label">{label}</span>
            <span className="c8">
              <LinkCap count={entries.length}>
                {entries.map((e) => (
                  <Link key={e.id} href={hrefFor(e.id)} className="row-title link" style={{ fontSize: "clamp(18px, 1.6vw, 22px)" }}>
                    {e.title.replace(/\s*\(.*\)$/, "")}
                  </Link>
                ))}
              </LinkCap>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Photo({ pic, title, priority = false }: { pic: Picture; title?: string; priority?: boolean }) {
  return (
    <figure style={{ display: "grid", gap: 10 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={pic.src} srcSet={srcSet(pic.src, pic.width)} sizes="(max-width: 900px) 100vw, 60vw" width={pic.width} height={pic.height} alt={pic.alt} className="photo" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" />
      <figcaption className="t-small t-mute">
        {title ? `${title}. ` : ""}
        <a className="link" href={pic.source} rel="noreferrer">
          {pic.detail}, {pic.license}
        </a>
      </figcaption>
    </figure>
  );
}

export function Facts({ rows }: { rows: Array<[string, React.ReactNode]> }) {
  return (
    <dl className="facts">
      {rows
        .filter(([, value]) => value !== undefined && value !== null && value !== "")
        .map(([term, value]) => (
          <div key={term} style={{ display: "contents" }}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}

/** A symbol drawn at a size you can study, with its licence and a link that saves it as a file. */
export function Glyph({ svg, name, license }: { svg: string; name: string; license: string }) {
  const file = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.svg`;
  // Only a drawing under a named open licence is offered as a file. The others say where they came from and on what terms.
  const open = /^(Apache|CC0|CC BY|Public domain)/i.test(license);
  return (
    <figure className="glyph-fig">
      <div className="glyph" role="img" aria-label={`The ${name} symbol`} dangerouslySetInnerHTML={{ __html: svg }} />
      <figcaption className="t-small t-mute">
        <span>{open ? `${license.split(". ")[0].replace(/\.$/, "")}.` : license}</span>
        {open ? (
          <a className="btn ghost" style={{ height: 36, padding: "0 14px", fontSize: 14 }} href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/currentColor/g, "#0b0b0c"))}`} download={file}>
            Download SVG
          </a>
        ) : null}
      </figcaption>
    </figure>
  );
}


/** Structured data for search engines and assistants, as schema.org JSON-LD. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />;
}
