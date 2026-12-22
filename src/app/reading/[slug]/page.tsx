import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cover } from "@/components/instruments";
import { Connected, Facts, JsonLd, Sources } from "@/components/parts";
import { allEntries, getEntryById, writings, type UnifiedEntry } from "@/lib/data";
import { readableFor, whyNotHere } from "@/lib/books";
import { hrefFor, peopleName, regionName, shareCard, SITE, slugOf } from "@/lib/site";
import { spines } from "@/lib/view";

export const dynamicParams = false;

export function generateStaticParams() {
  return writings.map((w) => ({ slug: slugOf(w.id) }));
}

type Params = Promise<{ slug: string }>;

const find = (slug: string) => writings.find((w) => slugOf(w.id) === slug);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const w = find((await params).slug);
  if (!w) return {};
  const title = `${w.title.split(":")[0]}, by ${w.author}`;
  const card = shareCard("reading", title, w.summary, `/reading/${slugOf(w.id)}/`);
  return { title, description: w.summary, ...card, alternates: { ...card.alternates, types: { "text/markdown": `/reading/${slugOf(w.id)}.md` } } };
}

function Links({ ids, name }: { ids: string[]; name: (id: string) => string }) {
  return (
    <>
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && ", "}
          <Link className="link" href={hrefFor(id)}>
            {name(id)}
          </Link>
        </span>
      ))}
    </>
  );
}

export default async function BookPage({ params }: { params: Params }) {
  const w = find((await params).slug);
  const book = w && spines.find((b) => b.id === w.id);
  if (!w || !book) notFound();
  const text = readableFor(w.id);
  const [head, sub] = w.title.split(/:\s*/, 2);
  const linked = w.relatedIds.map(getEntryById).filter((e): e is UnifiedEntry => Boolean(e));
  // Records that cite or name this book are listed with the ones it links to.
  const connected = [...linked, ...allEntries.filter((e) => e.relatedIds.includes(w.id) && !linked.some((x) => x.id === e.id))];
  return (
    <article className="wrap" data-c="reading">
      <JsonLd
        data={{
          "@type": "Book",
          name: w.title,
          author: { "@type": "Person", name: w.author },
          datePublished: w.year,
          description: w.summary,
          url: `${SITE.url}${hrefFor(w.id)}/`,
          ...(text ? { isAccessibleForFree: true, workExample: { "@type": "Book", bookFormat: "https://schema.org/EBook", url: `${SITE.url}${hrefFor(w.id)}/read/` } } : {}),
          sameAs: w.url,
          mentions: connected.slice(0, 60).map((x) => ({ "@type": "Thing", name: x.title.replace(/\s*\(.*\)$/, ""), url: `${SITE.url}${hrefFor(x.id)}/` })),
          encoding: { "@type": "MediaObject", encodingFormat: "text/markdown", contentUrl: `${SITE.url}${hrefFor(w.id)}.md` },
        }}
      />
      <p className="crumb">
        <Link href="/reading" className="link">
          Reading
        </Link>
      </p>
      <div className="split" style={{ paddingTop: "clamp(28px, 5vw, 72px)" }}>
        <div className="a7">
          <h1 className="t-title" style={{ maxWidth: "13em", fontSize: "clamp(34px, 5vw, 76px)", lineHeight: 1.04 }}>
            {head}
          </h1>
          {sub ? (
            <p className="t-h3" style={{ marginTop: 14, maxWidth: "26em" }}>
              {sub}
            </p>
          ) : null}
          <p className="t-h3 t-mute" style={{ marginTop: 14 }}>
            {w.author}, {w.year}
          </p>
          <p className="t-lede" style={{ marginTop: "clamp(28px, 4vw, 48px)" }}>
            {w.summary}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", marginTop: 32 }}>
            {text ? (
              <Link className="btn" href={`${book.href}/read/`}>
                Read it here
              </Link>
            ) : null}
            <a className={text ? "btn ghost" : "btn"} href={w.url} rel="noreferrer">
              {w.access === "Free online" ? "Read at" : w.access === "Borrow online" ? "Borrow from" : "Find it at"} {w.urlLabel}
            </a>
          </div>
          {text ? (
            <p className="t-small t-mute" style={{ marginTop: 14, maxWidth: "38em" }}>
              The text here was read from the scanned pages by machine, so it has misprints the book does not. Every page in the reader links to its scan.
            </p>
          ) : whyNotHere(w.id) ? (
            <p className="t-small t-mute" style={{ marginTop: 14, maxWidth: "38em" }}>
              {whyNotHere(w.id)}
            </p>
          ) : null}
          <div style={{ marginTop: 48 }}>
            <Facts
              rows={[
                ["Published", `${w.publisher}, ${w.year}`],
                ["Kind", w.kind === "Book" ? (w.subject ?? "Book") : `${w.kind}, ${(w.subject ?? "").toLowerCase()}`],
                ["Language", w.language],
                ["Access", w.access],
                ["Regions", w.regionIds.length ? <Links key="r" ids={w.regionIds} name={regionName} /> : null],
                ["Peoples", w.peopleIds.length ? <Links key="p" ids={w.peopleIds} name={peopleName} /> : null],
              ]}
            />
          </div>
        </div>
        <aside className="a5">
          <div className="held">
            <Cover book={book} still />
          </div>
        </aside>
      </div>
      <Connected entries={connected} />
      <Sources sources={w.sources} />
    </article>
  );
}
