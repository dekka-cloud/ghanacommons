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
import storiesRaw from "../../data/stories.json";
import recordingsRaw from "../../data/recordings.json";
import customsRaw from "../../data/customs.json";
import sportRaw from "../../data/sport.json";
import transportRaw from "../../data/transport.json";
import marketDaysRaw from "../../data/market-days.json";
import musicRaw from "../../data/music.json";
import filmRaw from "../../data/film.json";
import danceRaw from "../../data/dance.json";
import gamesRaw from "../../data/games.json";
import livesRaw from "../../data/lives.json";
import kingdomsRaw from "../../data/kingdoms.json";
import craftsRaw from "../../data/crafts.json";
import natureRaw from "../../data/nature.json";
import dataRaw from "../../data/data.json";
import schoolsRaw from "../../data/schools.json";
import languagesRaw from "../../data/languages.json";
import historyRaw from "../../data/history.json";
import wordsRaw from "../../data/words.json";
import clothRaw from "../../data/cloth.json";
import placeNamesRaw from "../../data/place-names.json";
import architectureRaw from "../../data/architecture.json";
import moneyRaw from "../../data/money.json";
import diasporaRaw from "../../data/diaspora.json";
import pressRaw from "../../data/press.json";
import scenesRaw from "../../data/scenes.json";
import neighbourhoodsRaw from "../../data/neighbourhoods.json";

import type {
  Relation,
  Artifact,
  Custom,
  DirectoryResource,
  MarketDay,
  Sport,
  Transport,
  Festival,
  Food,
  NamingEntry,
  People,
  Place,
  Proverb,
  Recording,
  Region,
  Rhythm,
  Source,
  Story,
  Topic,
  TopicKey,
  Writing,
} from "./schema";
import { TOPIC_KINDS } from "./schema";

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
// JSON with no records yet reads as never[], so the empty files are typed through unknown.
export const customs = (customsRaw as Array<Partial<Custom> & Pick<Custom, "id" | "catalogCode" | "name" | "stage" | "peopleIds" | "regionIds" | "summary" | "sources">>).map(
  (c): Custom => ({ ...c, otherNames: c.otherNames ?? [], rites: c.rites ?? [], objects: c.objects ?? [], words: c.words ?? [], relatedIds: c.relatedIds ?? [] }),
);
export const sport = (sportRaw as unknown as Sport[]).map((x) => ({ ...x, regionIds: x.regionIds ?? [], peopleIds: x.peopleIds ?? [], people: x.people ?? [], relatedIds: x.relatedIds ?? [] }));
export const transport = (transportRaw as unknown as Transport[]).map((x) => ({ ...x, regionIds: x.regionIds ?? [], peopleIds: x.peopleIds ?? [], words: x.words ?? [], relatedIds: x.relatedIds ?? [] }));
export const marketDays = marketDaysRaw as MarketDay[];
const topicList = (raw: unknown): Topic[] =>
  (raw as Array<Partial<Topic> & Pick<Topic, "id" | "catalogCode" | "name" | "kind" | "summary" | "sources">>).map((t) => ({
    ...t,
    otherNames: t.otherNames ?? [],
    regionIds: t.regionIds ?? [],
    peopleIds: t.peopleIds ?? [],
    body: t.body ?? [],
    steps: t.steps ?? [],
    words: t.words ?? [],
    people: t.people ?? [],
    relatedIds: t.relatedIds ?? [],
  }));
/** The subject collections, each a list of records in the one shared shape. */
export const topics: Record<TopicKey, Topic[]> = {
  music: topicList(musicRaw),
  film: topicList(filmRaw),
  dance: topicList(danceRaw),
  games: topicList(gamesRaw),
  lives: topicList(livesRaw),
  kingdoms: topicList(kingdomsRaw),
  crafts: topicList(craftsRaw),
  nature: topicList(natureRaw),
  data: topicList(dataRaw),
  schools: topicList(schoolsRaw),
  languages: topicList(languagesRaw),
  history: topicList(historyRaw),
  words: topicList(wordsRaw),
  cloth: topicList(clothRaw),
  "place-names": topicList(placeNamesRaw),
  architecture: topicList(architectureRaw),
  money: topicList(moneyRaw),
  diaspora: topicList(diasporaRaw),
  press: topicList(pressRaw),
  scenes: topicList(scenesRaw),
  neighbourhoods: topicList(neighbourhoodsRaw),
};
export const TOPIC_TITLES: Record<TopicKey, string> = { music: "Music", film: "Film and radio", dance: "Dance", games: "Games", lives: "Lives", kingdoms: "Kingdoms", crafts: "Crafts", nature: "Nature", data: "Data", schools: "Schools", languages: "Languages", history: "History", words: "Words", cloth: "Cloth", "place-names": "Place names", architecture: "Architecture", money: "Stamps and money", diaspora: "Diaspora", press: "Newspapers", scenes: "Scenes", neighbourhoods: "Neighbourhoods" };
// Researchers leave out a list they have nothing for, so the lists are filled in here and the pages can count on them.
export const stories = (storiesRaw as Array<Partial<Story> & Pick<Story, "id" | "title" | "language" | "kind" | "summary" | "sources">>).map(
  (t): Story => ({ ...t, peopleIds: t.peopleIds ?? [], regionIds: t.regionIds ?? [], characters: t.characters ?? [], relatedIds: t.relatedIds ?? [] }),
);
export const recordings = (recordingsRaw as Array<Partial<Recording> & Pick<Recording, "id" | "title" | "kind" | "summary" | "holder" | "pageUrl" | "license" | "sources">>).map(
  (r): Recording => ({ ...r, medium: r.medium === "video" ? "video" : "audio", regionIds: r.regionIds ?? [], peopleIds: r.peopleIds ?? [], people: r.people ?? [], relatedIds: r.relatedIds ?? [], canEmbed: r.canEmbed ?? false }),
);

export type EntryKind =
  | "region"
  | "people"
  | "artifact"
  | "festival"
  | "rhythm"
  | "proverb"
  | "food"
  | "place"
  | "story"
  | "recording"
  | "custom"
  | "sport"
  | "transport"
  | TopicKey;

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
  /** Typed links to other records, as the record states them. */
  relations: Relation[];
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
    | Place
    | Story
    | Recording
    | Custom
    | Sport
    | Transport
    | Topic;
}

const STAGE_WORDS: Record<Custom["stage"], string> = {
  birth: "Birth", naming: "Naming", "coming-of-age": "Coming of age", marriage: "Marriage", chieftaincy: "Chieftaincy",
  death: "Death and mourning", belief: "Belief", celebration: "Celebration", everyday: "Everyday life",
};
export const stageWord = (s: Custom["stage"]) => STAGE_WORDS[s];

const listed: Array<Omit<UnifiedEntry, "relations">> = [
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
    pillarLabel: p.category === "Market" ? "Markets" : "Historic Places",
    pillarHref: p.category === "Market" ? "/markets" : "/places",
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
  ...stories.map((t, i) => ({
    id: t.id,
    catalogCode: `GH-STO-${String(i + 1).padStart(3, "0")}`,
    kind: "story" as const,
    pillarLabel: "Stories",
    pillarHref: "/stories",
    title: t.title,
    subtitle: t.kind,
    summary: t.summary,
    regionIds: t.regionIds,
    peopleIds: t.peopleIds,
    relatedIds: t.relatedIds,
    tags: [t.kind, t.language, ...t.characters],
    sources: t.sources,
    raw: t,
  })),
  ...recordings.map((r, i) => ({
    id: r.id,
    catalogCode: `GH-REC-${String(i + 1).padStart(3, "0")}`,
    kind: "recording" as const,
    pillarLabel: "Recordings",
    pillarHref: "/recordings",
    title: r.title,
    subtitle: [r.date, r.place].filter(Boolean).join(", "),
    summary: r.summary,
    regionIds: r.regionIds,
    peopleIds: r.peopleIds,
    relatedIds: r.relatedIds,
    tags: [r.kind, r.medium, ...(r.language ? [r.language] : []), ...r.people.map((x) => x.name)],
    sources: r.sources,
    raw: r,
  })),
  ...customs.map((c) => ({
    id: c.id,
    catalogCode: c.catalogCode,
    kind: "custom" as const,
    pillarLabel: "Customs",
    pillarHref: "/customs",
    title: c.name,
    subtitle: stageWord(c.stage),
    summary: c.summary,
    regionIds: c.regionIds,
    peopleIds: c.peopleIds,
    relatedIds: c.relatedIds,
    tags: [stageWord(c.stage), ...c.otherNames, ...c.words.map((w) => w.term)],
    sources: c.sources,
    raw: c,
  })),
  ...sport.map((x) => ({
    id: x.id,
    catalogCode: x.catalogCode,
    kind: "sport" as const,
    pillarLabel: "Sport",
    pillarHref: "/sport",
    title: x.name,
    subtitle: [x.date, x.place].filter(Boolean).join(", "),
    summary: x.summary,
    regionIds: x.regionIds,
    peopleIds: x.peopleIds,
    relatedIds: x.relatedIds,
    tags: [x.sport, x.kind, ...x.people.map((p) => p.name)],
    sources: x.sources,
    raw: x,
  })),
  ...transport.map((x) => ({
    id: x.id,
    catalogCode: x.catalogCode,
    kind: "transport" as const,
    pillarLabel: "Transport",
    pillarHref: "/transport",
    title: x.name,
    subtitle: [x.kind, x.town, x.year].filter(Boolean).join(", "),
    summary: x.summary,
    regionIds: x.regionIds,
    peopleIds: x.peopleIds,
    relatedIds: x.relatedIds,
    tags: [x.kind, ...x.words.map((w) => w.term)],
    sources: x.sources,
    raw: x,
  })),
  ...(Object.keys(TOPIC_KINDS) as TopicKey[]).flatMap((k) =>
    topics[k].map((x) => ({
      id: x.id,
      catalogCode: x.catalogCode,
      kind: k,
      pillarLabel: TOPIC_TITLES[k],
      pillarHref: `/${k}`,
      title: x.name,
      subtitle: [x.kind, x.era, x.place].filter(Boolean).join(", "),
      summary: x.summary,
      regionIds: x.regionIds,
      peopleIds: x.peopleIds,
      relatedIds: x.relatedIds,
      tags: [x.kind, ...x.otherNames, ...x.words.map((w) => w.term), ...x.people.map((p) => p.name)],
      sources: x.sources,
      raw: x,
    })),
  ),
];

export const allEntries: UnifiedEntry[] = listed.map((e) => ({ ...e, relations: (e.raw as { relations?: Relation[] }).relations ?? [] }));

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

  for (const id of [...entry.relations.map((r) => r.target), ...entry.relatedIds, ...entry.peopleIds, ...entry.regionIds]) {
    if (id !== entry.id) {
      const target = entryMap.get(id);
      if (target) connected.set(target.id, target);
    }
  }

  for (const candidate of allEntries) {
    if (candidate.id === entry.id) continue;
    if (
      candidate.relatedIds.includes(entry.id) ||
      candidate.relations.some((r) => r.target === entry.id) ||
      (entry.kind === "region" && candidate.regionIds.includes(entry.id)) ||
      (entry.kind === "people" && candidate.peopleIds.includes(entry.id))
    ) {
      connected.set(candidate.id, candidate);
    }
  }

  return Array.from(connected.values());
}

/** How each typed link reads on the page, from the record that states it and from the record it points at. */
const LINK_WORDS: Partial<Record<Relation["predicate"], [string, string]>> = {
  derivedFrom: ["Grew out of", "Gave rise to"],
  broader: ["A kind of", "Includes"],
  influencedBy: ["Influenced by", "Influenced"],
  performedBy: ["Played by", "Plays"],
  foundedBy: ["Founded by", "Founded"],
  originatedIn: ["Began in", "Began here"],
  partOf: ["Part of", "Parts"],
  hasPart: ["Parts", "Part of"],
  about: ["About", "Written about in"],
  sameAs: ["Also described as", "Also described as"],
};

/** The typed links a record states and the ones other records state about it, grouped under the words a reader sees. */
export function getTypedLinks(entry: UnifiedEntry): Array<{ label: string; entries: UnifiedEntry[] }> {
  const groups = new Map<string, Map<string, UnifiedEntry>>();
  const add = (label: string, target?: UnifiedEntry) => {
    if (!target || target.id === entry.id) return;
    if (!groups.has(label)) groups.set(label, new Map());
    groups.get(label)!.set(target.id, target);
  };
  for (const r of entry.relations) {
    const words = LINK_WORDS[r.predicate];
    if (words) add(words[0], entryMap.get(r.target));
  }
  for (const other of allEntries) {
    for (const r of other.relations) {
      const words = LINK_WORDS[r.predicate];
      if (words && r.target === entry.id) add(words[1], other);
    }
  }
  const order = Object.values(LINK_WORDS).flatMap((w) => w!);
  // A record that fits two rows, such as one a genre both grew out of and was influenced by, is shown in the first.
  const seen = new Set<string>();
  return [...groups.entries()]
    .sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
    .map(([label, m]) => ({ label, entries: [...m.values()].filter((x) => !seen.has(x.id) && seen.add(x.id)) }))
    .filter((g) => g.entries.length);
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
  stories: stories.length,
  recordings: recordings.length,
  customs: customs.length,
  sport: sport.length,
  transport: transport.length,
  topics: Object.values(topics).reduce((n, l) => n + l.length, 0),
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
    writings.length +
    stories.length +
    recordings.length +
    customs.length +
    sport.length +
    transport.length +
    Object.values(topics).reduce((n, l) => n + l.length, 0),
};
