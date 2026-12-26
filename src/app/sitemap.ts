import type { MetadataRoute } from "next";
import { allEntries, writings } from "@/lib/data";
import { readLastmod } from "@/lib/lastmod";
import { collections, entriesIn, hrefFor, SITE } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const { dates } = readLastmod();
  // A collection's page changes when any of its records does.
  const latest = (ids: string[]) => ids.map((id) => dates.get(id)).reduce<string | undefined>((a, b) => (b && (!a || b > a) ? b : a), undefined);
  const records = [...allEntries, ...writings].map((e) => ({ href: hrefFor(e.id), date: dates.get(e.id) })).filter((r) => !r.href.includes("#"));
  const pages: Array<{ path: string; date?: string }> = [
    ...["/", "/developers/", "/faq/", "/terms/", "/privacy/"].map((path) => ({ path })),
    ...collections.map((c) => ({ path: `/${c.key}/`, date: latest(entriesIn(c.key).map((e) => e.id)) })),
    ...records.map((r) => ({ path: `${r.href}/`, date: r.date })),
  ];
  return pages.map(({ path, date }) => ({ url: `${SITE.url}${path.replace(/\/+$/, "/")}`, ...(date ? { lastModified: date } : {}) }));
}
