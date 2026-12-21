import regionsRaw from "../../data/regions.json";
import peoplesRaw from "../../data/peoples.json";
import namingRaw from "../../data/naming.json";
import artifactsRaw from "../../data/artifacts.json";
import festivalsRaw from "../../data/festivals.json";
import rhythmsRaw from "../../data/rhythms.json";
import proverbsRaw from "../../data/proverbs.json";
import foodRaw from "../../data/food.json";
import placesRaw from "../../data/places.json";
import directoryRaw from "../../data/directory.json";
import writingsRaw from "../../data/writings.json";

import type {
  Artifact,
  DirectoryResource,
  Festival,
  Food,
  NamingEntry,
  People,
  Place,
  Proverb,
  Region,
  Rhythm,
  Source,
  Writing,
} from "./schema";

export const regions = regionsRaw as Region[];
export const peoples = peoplesRaw as People[];
export const naming = namingRaw as NamingEntry[];
export const artifacts = artifactsRaw as Artifact[];
export const festivals = festivalsRaw as Festival[];
export const rhythms = rhythmsRaw as Rhythm[];
export const proverbs = proverbsRaw as Proverb[];
export const food = foodRaw as Food[];
export const places = placesRaw as Place[];
export const directory = directoryRaw as DirectoryResource[];
export const writings = writingsRaw as Writing[];

export type EntryKind =
  | "region"
  | "people"
  | "artifact"
  | "festival"
  | "rhythm"
  | "proverb"
  | "food"
  | "place";

export interface UnifiedEntry {
  id: string;
  catalogCode: string;
  kind: EntryKind;
  pillarLabel: string;
  pillarHref: string;
  title: string;
  subtitle?: string;
  summary: string;
  regionIds: string[];
  peopleIds: string[];
  relatedIds: string[];
  tags: string[];
  sources: Source[];
  raw:
    | Region
    | People
    | Artifact
    | Festival
    | Rhythm
    | Proverb
    | Food
    | Place;
}

export const allEntries: UnifiedEntry[] = [
  ...regions.map((r) => ({
    id: r.id,
    catalogCode: r.catalogCode,
    kind: "region" as const,
    pillarLabel: "Regions & Atlas",
    pillarHref: "/atlas",
    title: `${r.name} Region`,
    subtitle: `Capital: ${r.capital} (${r.zone} zone)`,
    summary: r.summary,
    regionIds: [r.id],
    peopleIds: [],
    relatedIds: [],
    tags: [r.zone, r.capital, ...r.majorLanguages],
    sources: r.sources,
    raw: r,
  })),
  ...peoples.map((p) => ({
    id: p.id,
    catalogCode: p.catalogCode,
    kind: "people" as const,
    pillarLabel: "Peoples & Languages",
    pillarHref: "/names",
    title: p.name,
    subtitle: p.autonym ? `${p.autonym}, ${p.languageFamily}` : p.languageFamily,
    summary: p.summary,
    regionIds: p.regionIds,
    peopleIds: [p.id],
    relatedIds: p.relatedIds,
    tags: [p.languageFamily, ...p.languages],
    sources: p.sources,
    raw: p,
  })),
  ...artifacts.map((a) => ({
    id: a.id,
    catalogCode: a.catalogCode,
    kind: "artifact" as const,
    pillarLabel: "Textiles & Artifacts",
    pillarHref: "/artifacts",
    title: a.name,
    subtitle: `${a.medium}, ${a.era}`,
    summary: a.summary,
    regionIds: a.regionIds,
    peopleIds: a.peopleIds,
    relatedIds: a.relatedIds,
    tags: [a.medium, ...a.materials],
    sources: a.sources,
    raw: a,
  })),
  ...festivals.map((f) => ({
    id: f.id,
    catalogCode: f.catalogCode,
    kind: "festival" as const,
    pillarLabel: "Festivals & Calendar",
    pillarHref: "/festivals",
    title: f.name,
    subtitle: `${f.meaning}, ${f.town}`,
    summary: f.summary,
    regionIds: f.regionIds,
    peopleIds: f.peopleIds,
    relatedIds: f.relatedIds,
    tags: [f.town, f.timingNote],
    sources: f.sources,
    raw: f,
  })),
  ...rhythms.map((r) => ({
    id: r.id,
    catalogCode: r.catalogCode,
    kind: "rhythm" as const,
    pillarLabel: "Music & Rhythms",
    pillarHref: "/rhythms",
    title: r.name,
    subtitle: `${r.meter}, ${r.bpm} BPM`,
    summary: r.summary,
    regionIds: r.regionIds,
    peopleIds: r.peopleIds,
    relatedIds: r.relatedIds,
    tags: [r.meter, ...r.instruments],
    sources: r.sources,
    raw: r,
  })),
  ...proverbs.map((p) => ({
    id: p.id,
    catalogCode: p.catalogCode,
    kind: "proverb" as const,
    pillarLabel: "Proverbs & Oral History",
    pillarHref: "/proverbs",
    title: p.original,
    subtitle: `${p.language}: "${p.meaning}"`,
    summary: `${p.literalGloss} ${p.context}`,
    regionIds: p.regionIds,
    peopleIds: p.peopleIds,
    relatedIds: p.relatedIds,
    tags: [p.language, ...p.themes],
    sources: p.sources,
    raw: p,
  })),
  ...food.map((f) => ({
    id: f.id,
    catalogCode: f.catalogCode,
    kind: "food" as const,
    pillarLabel: "Culinary Heritage",
    pillarHref: "/food",
    title: f.name,
    subtitle: `${f.category}${f.localName ? `, ${f.localName}` : ""}`,
    summary: f.summary,
    regionIds: f.regionIds,
    peopleIds: f.peopleIds,
    relatedIds: f.relatedIds,
    tags: [f.category, ...f.keyIngredients],
    sources: f.sources,
    raw: f,
  })),
  ...places.map((p) => ({
    id: p.id,
    catalogCode: p.catalogCode,
    kind: "place" as const,
    pillarLabel: "Historic Places",
    pillarHref: "/places",
    title: p.name,
    subtitle: `${p.town}, ${p.era}`,
    summary: p.summary,
    regionIds: p.regionIds,
    peopleIds: p.peopleIds,
    relatedIds: p.relatedIds,
    tags: [p.category, p.town, ...(p.unescoStatus ? [p.unescoStatus] : [])],
    sources: p.sources,
    raw: p,
  })),
];

const entryMap = new Map<string, UnifiedEntry>(allEntries.map((e) => [e.id, e]));

export function getEntryById(id: string): UnifiedEntry | undefined {
  return entryMap.get(id);
}

export function getRegionById(id: string): Region | undefined {
  return regions.find((r) => r.id === id);
}

export function getPeopleById(id: string): People | undefined {
  return peoples.find((p) => p.id === id);
}

export function getConnectedEntries(entry: UnifiedEntry): UnifiedEntry[] {
  const connected = new Map<string, UnifiedEntry>();

  for (const id of [...entry.relatedIds, ...entry.peopleIds, ...entry.regionIds]) {
    if (id !== entry.id) {
      const target = entryMap.get(id);
      if (target) connected.set(target.id, target);
    }
  }

  for (const candidate of allEntries) {
    if (candidate.id === entry.id) continue;
    if (
      candidate.relatedIds.includes(entry.id) ||
      (entry.kind === "region" && candidate.regionIds.includes(entry.id)) ||
      (entry.kind === "people" && candidate.peopleIds.includes(entry.id))
    ) {
      connected.set(candidate.id, candidate);
    }
  }

  return Array.from(connected.values());
}

export function getEntriesForRegion(regionId: string): UnifiedEntry[] {
  return allEntries.filter(
    (e) => e.kind !== "region" && e.regionIds.includes(regionId)
  );
}

export const stats = {
  regions: regions.length,
  peoples: peoples.length,
  naming: naming.length,
  artifacts: artifacts.length,
  festivals: festivals.length,
  rhythms: rhythms.length,
  proverbs: proverbs.length,
  food: food.length,
  places: places.length,
  directory: directory.length,
  writings: writings.length,
  totalRecords:
    regions.length +
    peoples.length +
    naming.length +
    artifacts.length +
    festivals.length +
    rhythms.length +
    proverbs.length +
    food.length +
    places.length +
    directory.length +
    writings.length,
};
