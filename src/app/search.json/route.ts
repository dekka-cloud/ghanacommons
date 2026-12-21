import type { SearchItem } from "@/components/Nav";
import { allEntries, directory, naming, writings } from "@/lib/data";
import { collectionFor, collections, hrefFor } from "@/lib/site";

export const dynamic = "force-static";

const title = (key: string) => collections.find((c) => c.key === key)?.title ?? "";

const searchItems: SearchItem[] = [
  ...allEntries.map((e) => ({
    title: e.title,
    sub: title(collectionFor(e)),
    href: hrefFor(e.id),
    hay: [e.title, e.subtitle, ...e.tags].join(" ").toLowerCase(),
  })),
  ...naming.map((n) => ({
    title: [n.male, n.female, n.unisex].filter(Boolean).join(" / "),
    sub: `${n.tradition} name`,
    href: hrefFor(n.id),
    hay: [n.male, n.female, n.unisex, n.trigger, n.tradition, n.meaning].join(" ").toLowerCase(),
  })),
  ...directory.map((d) => ({ title: d.name, sub: "Archives", href: hrefFor(d.id), hay: [d.name, d.organization, d.medium, d.location].join(" ").toLowerCase() })),
  ...writings.map((w) => ({ title: w.title, sub: w.author, href: hrefFor(w.id), hay: [w.title, w.author, w.kind, w.year].join(" ").toLowerCase() })),
];

/** The search index, as one file the search box fetches the first time it opens. */
export function GET() {
  return Response.json(searchItems);
}
