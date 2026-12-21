import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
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
} from "../src/lib/schema";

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
] as const;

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
