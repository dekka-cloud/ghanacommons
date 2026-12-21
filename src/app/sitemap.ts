import type { MetadataRoute } from "next";
import { allEntries, writings } from "@/lib/data";
import { collections, hrefFor, SITE } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/developers/", "/faq/", "/terms/", "/privacy/", ...collections.map((c) => `/${c.key}/`), ...[...allEntries, ...writings].map((e) => hrefFor(e.id)).filter((href) => !href.includes("#")).map((href) => `${href}/`)];
  return pages.map((path) => ({ url: `${SITE.url}${path.replace(/\/+$/, "/")}` }));
}
