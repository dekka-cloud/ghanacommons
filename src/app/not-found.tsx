import type { Metadata } from "next";
import Link from "next/link";
import { collections, symbols } from "@/lib/site";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  const sankofa = symbols.find((s) => s.id === "art-adinkra-sankofa");
  return (
    <div className="wrap lost" data-c="symbols">
      {sankofa?.svgMarkup ? <span className="lost-mark" aria-hidden="true" dangerouslySetInnerHTML={{ __html: sankofa.svgMarkup }} /> : null}
      <div>
        <h1 className="t-title" style={{ maxWidth: "11em" }}>
          This page is not in the library
        </h1>
        <p className="t-lede t-mute" style={{ marginTop: 24, maxWidth: "34em" }}>
          The bird is Sankofa, the Akan symbol for going back to fetch what was left behind. Every record can still be reached from its collection, or you can press / to search.
        </p>
        <div className="chips" style={{ marginTop: 32 }}>
          {collections.map((c) => (
            <Link key={c.key} href={`/${c.key}`} className="chip">
              {c.title}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
