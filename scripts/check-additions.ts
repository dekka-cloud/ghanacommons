/**
 * Checks the records waiting in data/additions/*.json against the schema and
 * against every id already in data/, without touching the published files.
 *
 *   npx tsx scripts/check-additions.ts            every file
 *   npx tsx scripts/check-additions.ts festivals  one file
 */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  ArtifactSchema, DirectoryResourceSchema, FestivalSchema, FoodSchema, NamingEntrySchema, PeopleSchema,
  PlaceSchema, ProverbSchema, RecordingSchema, RegionSchema, RhythmSchema, StorySchema, WritingSchema,
  CustomSchema, SportSchema, TransportSchema, TopicSchema, TOPIC_KINDS,
} from "../src/lib/schema";
import { INFERRED } from "../src/lib/vocab";

const DATA = path.join(process.cwd(), "data");
const ADD = path.join(DATA, "additions");
const FILES: Record<string, z.ZodTypeAny> = {
  regions: RegionSchema, peoples: PeopleSchema, naming: NamingEntrySchema, artifacts: ArtifactSchema,
  festivals: FestivalSchema, rhythms: RhythmSchema, proverbs: ProverbSchema, food: FoodSchema,
  places: PlaceSchema, directory: DirectoryResourceSchema, writings: WritingSchema,
  stories: StorySchema, recordings: RecordingSchema,
  customs: CustomSchema, sport: SportSchema, transport: TransportSchema,
  // Film and broadcasts are staged apart from sound and join data/recordings.json when they are merged.
  footage: RecordingSchema,
  ...Object.fromEntries(Object.keys(TOPIC_KINDS).map((k) => [k, TopicSchema])),
};
/** Words quoted from a source keep its punctuation, so they are left out of the check on dashes. */
const QUOTED = ["text", "opening", "titleOriginal", "quote"];
type Rec = Record<string, unknown>;
const read = (p: string): Rec[] => (fs.existsSync(p) ? (JSON.parse(fs.readFileSync(p, "utf8")) as Rec[]) : []);

const only = process.argv[2];
const base: Record<string, Rec[]> = {};
const added: Record<string, Rec[]> = {};
for (const name of Object.keys(FILES)) {
  base[name] = read(path.join(DATA, `${name}.json`));
  added[name] = read(path.join(ADD, `${name}.json`));
}
const planned = read(path.join(ADD, "planned-people.json")).map((p) => String(p.id));

let errors = 0;
const fail = (file: string, msg: string) => {
  if (only && file !== only) return;
  errors++;
  console.error(`✗ additions/${file}.json: ${msg}`);
};

const ids = new Set<string>();
for (const name of Object.keys(FILES)) for (const r of base[name]) ids.add(String(r.id));
for (const name of Object.keys(FILES)) {
  const codes = new Set(base[name].map((r) => String(r.catalogCode ?? "")));
  for (const r of added[name]) {
    const id = String(r.id);
    const parsed = FILES[name].safeParse(r);
    if (!parsed.success) fail(name, `${id}: ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
    if (ids.has(id)) fail(name, `${id}: id is already taken`);
    ids.add(id);
    if (r.catalogCode && codes.has(String(r.catalogCode))) fail(name, `${id}: catalogCode ${r.catalogCode} is already taken`);
    if (r.catalogCode) codes.add(String(r.catalogCode));
    const sources = (r.sources ?? (name === "directory" ? [{ url: r.url }] : [])) as Array<{ url?: string }>;
    if (!sources.length) fail(name, `${id}: no sources`);
    const text = JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => !QUOTED.includes(k))));
    if (/—|–\s|\s–/.test(text)) fail(name, `${id}: contains a dash used as punctuation; rewrite the sentence`);
  }
}
const regionIds = new Set(base.regions.map((r) => String(r.id)));
const peopleIds = new Set([...base.peoples, ...added.peoples].map((r) => String(r.id)).concat(planned));
for (const name of Object.keys(FILES)) {
  for (const r of added[name]) {
    const id = String(r.id);
    for (const x of (r.regionIds as string[] | undefined) ?? []) if (!regionIds.has(x)) fail(name, `${id}: unknown regionId ${x}`);
    for (const x of (r.peopleIds as string[] | undefined) ?? []) if (!peopleIds.has(x)) fail(name, `${id}: unknown peopleId ${x}`);
    if (typeof r.peopleId === "string" && !peopleIds.has(r.peopleId)) fail(name, `${id}: unknown peopleId ${r.peopleId}`);
    for (const x of (r.relatedIds as string[] | undefined) ?? []) if (!ids.has(x) && !planned.includes(x)) fail(name, `${id}: unknown relatedId ${x}`);
    for (const x of (r.relations as Array<{ predicate: string; target: string }> | undefined) ?? []) {
      if (!ids.has(x.target) && !planned.includes(x.target)) fail(name, `${id}: relation ${x.predicate} names an unknown record ${x.target}`);
      if (x.target === id) fail(name, `${id}: relation ${x.predicate} links to itself`);
      if ((INFERRED as string[]).includes(x.predicate)) fail(name, `${id}: relation ${x.predicate} is given by the build; use relatedIds or regionIds`);
    }
    if (name === "rhythms") {
      for (const t of (r.tracks as Array<{ instrument: string; steps: number[] }>) ?? [])
        if (t.steps.length !== Number(r.stepCount)) fail(name, `${id}: track ${t.instrument} has ${t.steps.length} steps, expected ${r.stepCount}`);
    }
  }
}
for (const name of Object.keys(FILES)) if (!only || only === name) console.log(`${name}: ${added[name].length} waiting`);
if (errors) { console.error(`${errors} problem(s)`); process.exit(1); }
console.log("Additions are clean.");
