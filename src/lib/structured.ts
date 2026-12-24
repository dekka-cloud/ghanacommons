import type { UnifiedEntry } from "./data";
import { collectionFor, hrefFor, parseCoordinates, SITE } from "./site";
import { externalIris, type ExternalIds } from "./vocab";

/**
 * Structured data for a record page, as schema.org JSON-LD. The page is a WebPage whose main entity is the
 * thing the record is about (a Person, a Place, a Language, an Event), so search engines and assistants know
 * what the record describes, which records it mentions, and where its Markdown copy is.
 */

type Source = { title?: string; institution?: string; url?: string; license?: string; year?: string | number };

export const PLACE_TYPES = new Set(["Place", "City", "AdministrativeArea", "LandmarksOrHistoricalBuildings", "Park", "BodyOfWater", "Museum", "PlaceOfWorship"]);

/** The schema.org type of a record, from its collection and its kind. */
export function schemaType(e: UnifiedEntry): string {
  const kind = String((e.raw as { kind?: string }).kind ?? "");
  const c = collectionFor(e);
  switch (e.kind) {
    case "region":
      return "AdministrativeArea";
    case "festival":
      return "Event";
    case "rhythm":
      return "MusicComposition";
    case "proverb":
      return "Quotation";
    case "story":
      return "CreativeWork";
    case "place":
      return c === "markets" ? "Place" : "LandmarksOrHistoricalBuildings";
    case "artifact":
      return c === "symbols" ? "DefinedTerm" : "VisualArtwork";
  }
  const byKind: Record<string, string> = {
    Person: "Person", Musician: "Person", Filmmaker: "Person", Maker: "Person", Architect: "Person", Journalist: "Person",
    Band: "MusicGroup", Record: "MusicRecording", Film: "Movie", Programme: "CreativeWorkSeries", Station: "BroadcastService",
    Studio: "Organization", Publisher: "Organization", Community: "Organization", Team: "SportsTeam", Moment: "SportsEvent", Title: "SportsEvent",
    Event: "Event", Period: "Event", Document: "CreativeWork", Kingdom: "AdministrativeArea", District: "AdministrativeArea",
    City: "City", Town: "Place", Village: "Place", Landmark: "LandmarksOrHistoricalBuildings", Building: "LandmarksOrHistoricalBuildings", Venue: "Place", Theatre: "Place", Place: "Place",
    Park: "Park", Water: "BodyOfWater", Grove: "Place", Animal: "Taxon", Plant: "Taxon",
    Language: "Language", Dialect: "Language", "Sign language": "Language", Script: "DefinedTerm",
    Word: "DefinedTerm", Phrase: "DefinedTerm", Saying: "DefinedTerm", Office: "DefinedTerm", Style: "DefinedTerm", Genre: "DefinedTerm", Currency: "DefinedTerm", Craft: "DefinedTerm",
    Banknote: "VisualArtwork", Coin: "VisualArtwork", Stamp: "VisualArtwork", "Kente design": "VisualArtwork", "Wax print": "VisualArtwork", "Adinkra cloth": "VisualArtwork", Smock: "VisualArtwork", Cloth: "VisualArtwork",
    Newspaper: "Periodical", Magazine: "Periodical", University: "CollegeOrUniversity", "Technical university": "CollegeOrUniversity", "Senior high school": "HighSchool",
    Census: "Dataset", Survey: "Dataset", Dataset: "Dataset", "Map data": "Dataset", Portal: "Dataset",
  };
  if (byKind[kind]) return byKind[kind];
  if (c === "schools") return "EducationalOrganization";
  if (c === "games") return "Game";
  if (c === "lives") return "Person";
  return "Thing";
}

const pageUrl = (id: string) => {
  const href = hrefFor(id);
  return `${SITE.url}${href.includes("#") ? href.replace("#", "/#") : `${href}/`}`;
};

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s*\(.*\)\s*$/, "").replace(/[^a-z0-9]+/g, " ").trim();
/** A Wikipedia article among a record's sources names the same thing when its title is the record's name or one of its other names. */
function sameAs(sources: Source[], names: string[]): string[] {
  const wanted = new Set(names.filter(Boolean).map(norm));
  return [
    ...new Set(
      sources
        .map((s) => s.url ?? "")
        .filter((u) => {
          const m = u.match(/^https:\/\/en\.wikipedia\.org\/wiki\/([^?#]+)$/);
          if (!m) return false;
          try {
            return wanted.has(norm(decodeURIComponent(m[1]).replace(/_/g, " ")));
          } catch {
            return false;
          }
        }),
    ),
  ];
}

export function recordLd(e: UnifiedEntry, opts: { name: string; description: string; url: string; collectionTitle: string; collectionUrl: string; image?: string; connected: UnifiedEntry[]; regions: Array<{ id: string; name: string }> }) {
  const raw = e.raw as { otherNames?: string[]; coordinates?: string; era?: string; place?: string; date?: string; catalogCode?: string; externalIds?: ExternalIds };
  const type = schemaType(e);
  const isPlace = PLACE_TYPES.has(type);
  const geo = raw.coordinates ? parseCoordinates(raw.coordinates) : null;
  const year = (raw.date ?? raw.era ?? "").match(/\b(1[0-9]{3}|20[0-9]{2})\b/)?.[1];
  const sources = (e.sources ?? []) as Source[];
  const names = [opts.name, e.title, ...(raw.otherNames ?? [])];
  // Wikipedia titles a language or a people with the word after the name, as in "Ewe language" or "Ga people".
  const suffix = type === "Language" ? " language" : e.kind === "people" ? " people" : "";
  // The record's own identifiers in Wikidata, GeoNames, Glottolog and the rest come first, then any Wikipedia article it cites under its own name.
  const same = [...new Set([...externalIris(raw.externalIds, "page"), ...sameAs(sources, suffix ? [...names, ...names.map((n) => `${n}${suffix}`)] : names)])];
  const thing: Record<string, unknown> = {
    "@type": type,
    // schema.org has no type for a people, so the record says it is an ethnic group in Wikidata's terms.
    ...(e.kind === "people" ? { additionalType: "https://www.wikidata.org/wiki/Q41710" } : {}),
    "@id": `${opts.url}#record`,
    name: opts.name,
    ...(raw.otherNames?.length ? { alternateName: raw.otherNames } : {}),
    description: opts.description,
    url: opts.url,
    ...(raw.catalogCode ? { identifier: raw.catalogCode } : {}),
    ...(opts.image ? { image: opts.image } : {}),
    ...(same.length ? { sameAs: same } : {}),
    ...(isPlace && geo ? { geo: { "@type": "GeoCoordinates", latitude: geo.lat, longitude: geo.lon } } : {}),
    ...(isPlace && opts.regions.length ? { containedInPlace: opts.regions.map((r) => ({ "@type": "AdministrativeArea", name: r.name, url: pageUrl(r.id) })) } : {}),
    ...(/Event$/.test(type) && year ? { startDate: year } : {}),
    ...(/Event$/.test(type) && (raw.place || opts.regions.length) ? { location: { "@type": "Place", name: raw.place ?? opts.regions.map((r) => r.name).join(", ") } } : {}),
    ...(type === "DefinedTerm" ? { inDefinedTermSet: { "@type": "DefinedTermSet", name: `${opts.collectionTitle}, Ghana Commons`, url: opts.collectionUrl } } : {}),
  };
  return {
    "@type": "WebPage",
    "@id": opts.url,
    url: opts.url,
    name: `${opts.name}, Ghana Commons`,
    inLanguage: "en",
    isPartOf: { "@type": "CollectionPage", name: `${opts.collectionTitle}, Ghana Commons`, url: opts.collectionUrl, isPartOf: { "@id": `${SITE.url}/#site` } },
    mainEntity: thing,
    // The records this one links to and is linked from, so a program can follow them without parsing the page.
    mentions: opts.connected.slice(0, 60).map((x) => ({ "@type": schemaType(x), name: x.title.replace(/\s*\(.*\)$/, ""), url: pageUrl(x.id) })),
    ...(sources.length ? { citation: sources.map((s) => ({ "@type": "CreativeWork", name: s.title ?? s.institution, ...(s.url ? { url: s.url } : {}), ...(s.institution ? { publisher: { "@type": "Organization", name: s.institution } } : {}), ...(s.license ? { license: s.license } : {}) })) } : {}),
    encoding: { "@type": "MediaObject", encodingFormat: "text/markdown", contentUrl: opts.url.replace(/\/$/, ".md") },
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    publisher: { "@type": "Organization", name: "Dekka", url: "https://dekka.cloud" },
  };
}
