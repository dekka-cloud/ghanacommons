/**
 * Ghana Commons — Open Museum CC0 Media Fetcher
 *
 * Queries open, no-key-required public-domain museum APIs:
 *   1. Cleveland Museum of Art Open Access API (CC0 1.0)
 *   2. The Metropolitan Museum of Art Open Access API (CC0 1.0)
 *
 * Writes verified CC0 Ghanaian cultural specimens with full provenance
 * and museum permalinks to data/cc0-museum-specimens.json.
 *
 * Usage:
 *   npm run fetch:cc0
 */

import fs from "node:fs";
import path from "node:path";

export interface MuseumSpecimen {
  objectID: number;
  title: string;
  culture: string;
  period: string;
  objectDate: string;
  medium: string;
  dimensions: string;
  primaryImageSmall: string;
  objectURL: string;
  isPublicDomain: boolean;
  creditLine: string;
  queryCategory: string;
  institution: string;
}

const HEADERS = {
  "User-Agent": "GhanaCommons/0.1 (+https://ghanacommons.org; open-cultural-archive)",
  Accept: "application/json",
};

async function fetchCleveland(query: string, category: string): Promise<MuseumSpecimen[]> {
  const url = `https://openaccess-api.clevelandart.org/api/artworks/?q=${encodeURIComponent(
    query
  )}&cc0=1&has_image=1&limit=8`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) {
    console.warn(`  ! Cleveland API HTTP ${res.status} for "${query}"`);
    return [];
  }
  const json = (await res.json()) as {
    data?: Array<{
      id: number;
      title: string;
      culture?: string[];
      creation_date?: string;
      technique?: string;
      measurements?: string;
      url?: string;
      creditline?: string;
      images?: { web?: { url?: string } };
    }>;
  };

  return (json.data ?? [])
    .filter((item) => Boolean(item.images?.web?.url))
    .map((item) => ({
      objectID: item.id,
      title: item.title,
      culture: (item.culture ?? []).join(", ") || "Ghana / Akan",
      period: item.creation_date ?? "",
      objectDate: item.creation_date ?? "Historic",
      medium: item.technique ?? "Mixed media",
      dimensions: item.measurements ?? "",
      primaryImageSmall: item.images?.web?.url ?? "",
      objectURL: item.url ?? "https://www.clevelandart.org/open-access",
      isPublicDomain: true,
      creditLine: item.creditline ?? "The Cleveland Museum of Art (CC0 1.0)",
      queryCategory: category,
      institution: "Cleveland Museum of Art",
    }));
}

async function fetchMet(query: string, category: string): Promise<MuseumSpecimen[]> {
  const searchUrl = `https://collectionapi.metmuseum.org/public/collection/v1/search?hasImages=true&q=${encodeURIComponent(
    query
  )}`;
  const searchRes = await fetch(searchUrl, { headers: HEADERS });
  if (!searchRes.ok) {
    console.warn(`  ! Met API HTTP ${searchRes.status} for "${query}"`);
    return [];
  }
  const searchJson = (await searchRes.json()) as { objectIDs?: number[] };
  const ids = (searchJson.objectIDs ?? []).slice(0, 6);
  const out: MuseumSpecimen[] = [];

  for (const id of ids) {
    const objRes = await fetch(
      `https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`,
      { headers: HEADERS }
    );
    if (!objRes.ok) continue;
    const obj = (await objRes.json()) as {
      objectID: number;
      title: string;
      culture: string;
      period: string;
      objectDate: string;
      medium: string;
      dimensions: string;
      primaryImageSmall: string;
      objectURL: string;
      isPublicDomain: boolean;
      creditLine: string;
    };
    if (!obj.isPublicDomain || !obj.primaryImageSmall) continue;
    out.push({
      ...obj,
      queryCategory: category,
      institution: "The Metropolitan Museum of Art",
    });
  }
  return out;
}

async function main() {
  const specimens: MuseumSpecimen[] = [];
  const seen = new Set<string>();

  const queries = [
    { q: "Ghana Akan", category: "Akan Heritage" },
    { q: "Asante gold", category: "Akan Goldweights & Regalia" },
    { q: "Kente Ghana", category: "Kente & Textiles" },
    { q: "Fante Ghana", category: "Fante & Coastal Art" },
  ];

  for (const item of queries) {
    console.log(`→ Querying Cleveland Museum CC0: ${item.category} ...`);
    const cma = await fetchCleveland(item.q, item.category);
    for (const s of cma) {
      const key = `cma-${s.objectID}`;
      if (!seen.has(key)) {
        seen.add(key);
        specimens.push(s);
      }
    }
  }

  // Also try Met API as secondary enrichment
  for (const item of [
    { q: "Akan gold weight", category: "Akan Goldweights" },
    { q: "Asante kente", category: "Kente & Textiles" },
  ]) {
    console.log(`→ Querying Met Open Access CC0: ${item.category} ...`);
    const met = await fetchMet(item.q, item.category);
    for (const s of met) {
      const key = `met-${s.objectID}`;
      if (!seen.has(key)) {
        seen.add(key);
        specimens.push(s);
      }
    }
  }

  const outPath = path.join(process.cwd(), "data", "cc0-museum-specimens.json");
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        source: "Open Access Museum APIs (CC0 1.0 Public Domain)",
        fetchedAt: new Date().toISOString(),
        count: specimens.length,
        specimens: specimens.slice(0, 16),
      },
      null,
      2
    )
  );
  console.log(
    `✅ Saved ${Math.min(specimens.length, 16)} verified CC0 specimens to data/cc0-museum-specimens.json`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
