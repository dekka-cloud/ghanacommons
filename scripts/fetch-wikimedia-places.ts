/**
 * Ghana Commons — Wikimedia Commons Open Photography Fetcher
 */

import fs from "node:fs";
import path from "node:path";

const HEADERS = {
  "User-Agent": "GhanaCommons/0.1 (https://ghanacommons.org; open cultural atlas)",
  Accept: "application/json",
};

const PLACE_QUERIES: Array<{ id: string; queries: string[] }> = [
  { id: "plc-larabanga", queries: ["Larabanga Mosque Ghana"] },
  { id: "plc-elmina", queries: ["Elmina Castle", "Fort Sao Jorge da Mina"] },
  { id: "plc-cape-coast", queries: ["Cape Coast Castle Ghana"] },
  { id: "plc-asante-buildings", queries: ["Besease shrine Ghana", "Asante traditional building"] },
  { id: "plc-wa-naa-palace", queries: ["Wa Naa Palace Ghana"] },
  { id: "plc-nzulezo", queries: ["Nzulezo", "Nzulezu"] },
  { id: "plc-manhyia", queries: ["Manhyia Palace"] },
  { id: "plc-tongo-hills", queries: ["Tongo Hills", "Tengzug"] },
  { id: "plc-sirigu", queries: ["Sirigu Ghana pottery", "Sirigu wall painting"] },
  { id: "plc-bonwire", queries: ["Kente weaving", "Bonwire"] },
  { id: "plc-navrongo-cathedral", queries: ["Navrongo Cathedral", "Our Lady of Seven Sorrows Navrongo"] },
  { id: "plc-fort-prinzenstein", queries: ["Fort Prinzenstein", "Prinsensten Keta"] },
  { id: "plc-osu-castle", queries: ["Christiansborg Castle Accra", "Osu Castle"] },
  { id: "plc-nalerigu-wall", queries: ["Nalerigu", "Gambaga escarpment"] },
];

interface WikimediaPhoto {
  id: string;
  title: string;
  imageUrl: string;
  descriptionUrl: string;
  license: string;
  artist: string;
}

async function searchCommons(query: string): Promise<Omit<WikimediaPhoto, "id"> | null> {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    query
  )}&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=960&format=json`;

  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title: string;
          imageinfo?: Array<{
            thumburl?: string;
            url?: string;
            descriptionurl?: string;
            mime?: string;
            extmetadata?: Record<string, { value?: string }>;
          }>;
        }
      >;
    };
  };

  const pages = Object.values(json.query?.pages ?? {});
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    if (!info.mime?.startsWith("image/jpeg") && !info.mime?.startsWith("image/png")) {
      continue;
    }
    const lower = page.title.toLowerCase();
    if (lower.includes("map") || lower.includes("flag") || lower.includes("logo") || lower.includes("coat")) {
      continue;
    }
    const imgUrl = info.thumburl ?? info.url;
    if (!imgUrl) continue;
    const license =
      info.extmetadata?.LicenseShortName?.value ?? "Wikimedia Commons (CC)";
    const rawArtist = info.extmetadata?.Artist?.value ?? "Wikimedia Commons contributor";
    const artist = rawArtist.replace(/<[^>]+>/g, "").trim().slice(0, 100);
    return {
      title: page.title.replace(/^File:/, ""),
      imageUrl: imgUrl,
      descriptionUrl: info.descriptionurl ?? "https://commons.wikimedia.org/",
      license,
      artist,
    };
  }
  return null;
}

async function main() {
  const out: Record<string, WikimediaPhoto> = {};
  for (const item of PLACE_QUERIES) {
    let found: Omit<WikimediaPhoto, "id"> | null = null;
    for (const q of item.queries) {
      found = await searchCommons(q);
      if (found) break;
    }
    if (found) {
      out[item.id] = { id: item.id, ...found };
      console.log(`  ✓ ${item.id}: ${found.title} (${found.license})`);
    } else {
      console.log(`  - ${item.id}: no match`);
    }
  }

  const outPath = path.join(process.cwd(), "data", "wikimedia-places.json");
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
  console.log(`\n✅ Saved ${Object.keys(out).length} verified Wikimedia Commons photos to data/wikimedia-places.json`);
}

main();
