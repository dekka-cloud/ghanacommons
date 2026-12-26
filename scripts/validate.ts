import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { readLastmod } from "../src/lib/lastmod";
import {
  ArtifactSchema,
  DirectoryResourceSchema,
  FestivalSchema,
  FoodSchema,
  NamingEntrySchema,
  PeopleSchema,
  PlaceSchema,
  ProverbSchema,
  RecordingSchema,
  StorySchema,
  RegionSchema,
  RhythmSchema,
  WritingSchema,
  CustomSchema,
  SportSchema,
  TransportSchema,
  MarketDaySchema,
  TopicSchema,
  TOPIC_KINDS,
  TOPIC_PREFIX,
  type TopicKey,
} from "../src/lib/schema";
import { INFERRED } from "../src/lib/vocab";

const DATA_DIR = path.join(process.cwd(), "data");

function loadJson(filename: string): unknown {
  const raw = fs.readFileSync(path.join(DATA_DIR, filename), "utf8");
  return JSON.parse(raw);
}

const collections = [
  { name: "regions", file: "regions.json", schema: z.array(RegionSchema) },
  { name: "peoples", file: "peoples.json", schema: z.array(PeopleSchema) },
  { name: "naming", file: "naming.json", schema: z.array(NamingEntrySchema) },
  { name: "artifacts", file: "artifacts.json", schema: z.array(ArtifactSchema) },
  { name: "festivals", file: "festivals.json", schema: z.array(FestivalSchema) },
  { name: "rhythms", file: "rhythms.json", schema: z.array(RhythmSchema) },
  { name: "proverbs", file: "proverbs.json", schema: z.array(ProverbSchema) },
  { name: "food", file: "food.json", schema: z.array(FoodSchema) },
  { name: "places", file: "places.json", schema: z.array(PlaceSchema) },
  { name: "directory", file: "directory.json", schema: z.array(DirectoryResourceSchema) },
  { name: "writings", file: "writings.json", schema: z.array(WritingSchema) },
  { name: "stories", file: "stories.json", schema: z.array(StorySchema) },
  { name: "recordings", file: "recordings.json", schema: z.array(RecordingSchema) },
  { name: "customs", file: "customs.json", schema: z.array(CustomSchema) },
  { name: "sport", file: "sport.json", schema: z.array(SportSchema) },
  { name: "transport", file: "transport.json", schema: z.array(TransportSchema) },
  ...(Object.keys(TOPIC_KINDS) as TopicKey[]).map((k) => ({ name: k, file: `${k}.json`, schema: z.array(TopicSchema) })),
];

let hasErrors = false;
const parsed: Record<string, Array<Record<string, unknown>>> = {};

for (const col of collections) {
  const raw = loadJson(col.file);
  const result = col.schema.safeParse(raw);
  if (!result.success) {
    hasErrors = true;
    console.error(`❌ Schema error in data/${col.file}:`);
    console.error(result.error.format());
  } else {
    parsed[col.name] = result.data as Array<Record<string, unknown>>;
    console.log(`✓ data/${col.file} (${result.data.length} records)`);
  }
}

if (hasErrors) {
  process.exit(1);
}

// Records changed since data/lastmod.json was written go into the sitemap without a date until it is rewritten.
const { stale } = readLastmod();
if (stale.length) console.warn(`⚠ ${stale.length} records changed since data/lastmod.json was written; run npm run lastmod`);

// Each subject collection keeps to its own prefix and kinds.
for (const k of Object.keys(TOPIC_KINDS) as TopicKey[]) {
  for (const t of parsed[k] ?? []) {
    if (!String(t.id).startsWith(TOPIC_PREFIX[k])) { console.error(`❌ ${k}/${t.id} should start with ${TOPIC_PREFIX[k]}`); hasErrors = true; }
    if (!(TOPIC_KINDS[k] as readonly string[]).includes(String(t.kind))) { console.error(`❌ ${k}/${t.id} has an unknown kind: ${t.kind}`); hasErrors = true; }
  }
}

// Referential integrity check across the knowledge graph
const allIds = new Set<string>();
const regionIds = new Set<string>(parsed.regions.map((r) => String(r.id)));
const peopleIds = new Set<string>(parsed.peoples.map((p) => String(p.id)));

for (const items of Object.values(parsed)) {
  for (const item of items) {
    const id = String(item.id);
    if (allIds.has(id)) {
      console.error(`❌ Duplicate id found: ${id}`);
      hasErrors = true;
    }
    allIds.add(id);
  }
}

for (const [colName, items] of Object.entries(parsed)) {
  for (const item of items) {
    const id = String(item.id);
    if (Array.isArray(item.regionIds)) {
      for (const rid of item.regionIds as string[]) {
        if (!regionIds.has(rid)) {
          console.error(`❌ ${colName}/${id} references unknown regionId: ${rid}`);
          hasErrors = true;
        }
      }
    }
    if (Array.isArray(item.peopleIds)) {
      for (const pid of item.peopleIds as string[]) {
        if (!peopleIds.has(pid)) {
          console.error(`❌ ${colName}/${id} references unknown peopleId: ${pid}`);
          hasErrors = true;
        }
      }
    }
    if (typeof item.peopleId === "string" && !peopleIds.has(item.peopleId)) {
      console.error(`❌ ${colName}/${id} references unknown peopleId: ${item.peopleId}`);
      hasErrors = true;
    }
    if (Array.isArray(item.relatedIds)) {
      for (const rel of item.relatedIds as string[]) {
        if (!allIds.has(rel)) {
          console.error(`❌ ${colName}/${id} references unknown relatedId: ${rel}`);
          hasErrors = true;
        }
      }
    }
    // A typed link names a record that exists, not the record itself, once, with a predicate a person may write.
    if (Array.isArray(item.relations)) {
      const seen = new Set<string>();
      for (const r of item.relations as Array<{ predicate: string; target: string }>) {
        const problem = !allIds.has(r.target)
          ? `names an unknown record: ${r.target}`
          : r.target === id
            ? "links to itself"
            : (INFERRED as string[]).includes(r.predicate)
              ? `uses ${r.predicate}, which the build gives on its own; use relatedIds or regionIds`
              : seen.has(`${r.predicate} ${r.target}`)
                ? `states ${r.predicate} ${r.target} twice`
                : null;
        seen.add(`${r.predicate} ${r.target}`);
        if (problem) {
          console.error(`❌ ${colName}/${id} relation ${problem}`);
          hasErrors = true;
        }
      }
    }
  }
}

// The market-day calendar has no ids of its own: each row names a region and, where the market is also a place, that place.
{
  const result = z.array(MarketDaySchema).safeParse(loadJson("market-days.json"));
  if (!result.success) {
    console.error("❌ Schema error in data/market-days.json:", result.error.format());
    hasErrors = true;
  } else {
    for (const m of result.data) {
      if (!regionIds.has(m.regionId)) { console.error(`❌ market-days/${m.market} references unknown regionId: ${m.regionId}`); hasErrors = true; }
      if (m.placeId && !allIds.has(m.placeId)) { console.error(`❌ market-days/${m.market} references unknown placeId: ${m.placeId}`); hasErrors = true; }
    }
    console.log(`✓ data/market-days.json (${result.data.length} markets)`);
  }
}

// Art and Fashion gather records that live in other collections, so each name in their lists must be a record.
{
  const views = loadJson("views.json") as Record<string, string[]>;
  for (const [view, ids] of Object.entries(views)) {
    for (const id of ids) if (!allIds.has(id)) { console.error(`❌ views/${view} names an unknown record: ${id}`); hasErrors = true; }
    if (new Set(ids).size !== ids.length) { console.error(`❌ views/${view} names a record twice`); hasErrors = true; }
    console.log(`✓ data/views.json ${view} (${ids.length} records)`);
  }
}

// The Faith page's history: each moment has its year and source, and names a record only if it exists.
{
  const FaithYear = z.object({ year: z.string().min(3), text: z.string().min(20), relatedId: z.string().nullable(), source: z.object({ title: z.string(), institution: z.string(), url: z.string().url() }) });
  const result = z.array(FaithYear).safeParse(loadJson("faith-years.json"));
  if (!result.success) {
    console.error("❌ Schema error in data/faith-years.json:", result.error.format());
    hasErrors = true;
  } else {
    for (const y of result.data) if (y.relatedId && !allIds.has(y.relatedId)) { console.error(`❌ faith-years/${y.year} names an unknown record: ${y.relatedId}`); hasErrors = true; }
    console.log(`✓ data/faith-years.json (${result.data.length} moments)`);
  }
}

// Rhythm track step-length check
for (const r of parsed.rhythms) {
  const stepCount = Number(r.stepCount);
  const tracks = r.tracks as Array<{ instrument: string; steps: number[] }>;
  for (const track of tracks) {
    if (track.steps.length !== stepCount) {
      console.error(
        `❌ rhythms/${r.id} track "${track.instrument}" has ${track.steps.length} steps, expected ${stepCount}`
      );
      hasErrors = true;
    }
  }
}

if (hasErrors) {
  process.exit(1);
}

console.log(`\n✅ All ${allIds.size} Ghana Commons records passed schema & cross-link validation.`);
