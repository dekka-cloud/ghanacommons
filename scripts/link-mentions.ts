/**
 * Links records that name each other. When the summary or body of one record names another record by a
 * distinctive name ("Yaa Asantewaa", "Manhyia Palace", "Kejetia"), the second record's id is added to the
 * first one's relatedIds, so readers and programs can follow the mention. Run with --write to save; without
 * it the script only reports what it would add.
 *
 *   npx tsx scripts/link-mentions.ts            report
 *   npx tsx scripts/link-mentions.ts --write    save to data/*.json
 */
import fs from "node:fs";
import path from "node:path";

const DATA = path.join(process.cwd(), "data");
const WRITE = process.argv.includes("--write");
const MAX_NEW = 10;

type Rec = { id: string; name?: string; title?: string; term?: string; otherNames?: string[]; summary?: string; body?: unknown; description?: string; meaning?: string; relatedIds?: string[]; peopleIds?: string[] };

/** Files whose records can hold relatedIds. Regions, naming and the archive directory are linked to, never from. */
const FROM = ["peoples", "artifacts", "festivals", "rhythms", "proverbs", "food", "places", "writings", "stories", "recordings", "customs", "sport", "transport", "music", "film", "dance", "games", "lives", "kingdoms", "crafts", "nature", "data", "schools", "languages", "history", "words", "cloth", "place-names", "architecture", "money", "diaspora", "press", "scenes", "neighbourhoods"];
/** Collections a mention may point at, in the order that wins when two records share a name. Peoples and regions are placed through peopleIds and regionIds instead. */
const TO = ["lives", "kingdoms", "neighbourhoods", "place-names", "places", "history", "languages", "festivals", "schools", "press", "architecture", "music", "scenes", "film", "dance", "nature", "crafts", "cloth", "food", "games", "sport", "transport", "customs", "money", "diaspora", "stories", "artifacts", "directory", "writings", "data"];
const MULTIWORD_ONLY = new Set(["writings", "directory", "data", "stories", "artifacts", "customs", "history", "money"]);
// Single names that more often mean something else: Achimota is usually the school, and asafo the warrior companies.
const SHARED_NAMES = new Set(["Achimota", "Asafo"]);

const files = new Map<string, Rec[]>();
for (const f of new Set([...FROM, ...TO])) files.set(f, JSON.parse(fs.readFileSync(path.join(DATA, `${f}.json`), "utf8")));

// English words, so that a record called "Gold" or "Market" is never matched in running text.
const english = new Set<string>();
try {
  for (const w of fs.readFileSync("/usr/share/dict/words", "utf8").split("\n")) if (w && w === w.toLowerCase()) english.add(w);
} catch {
  /* without the word list, single words are left out below */
}

const clean = (s: string) => s.replace(/\s*\([^)]*\)\s*$/, "").replace(/[.,;:]+$/, "").trim();
function usable(name: string, collection: string): boolean {
  if (!/^\p{Lu}/u.test(name) || name.length < 4) return false;
  if (SHARED_NAMES.has(name)) return false;
  const words = name.split(/\s+/);
  if (words.length === 1) {
    if (MULTIWORD_ONLY.has(collection) || name.length < 5 || !english.size) return false;
    if (english.has(name.toLowerCase())) return false;
  }
  if (words.length > 8) return false;
  return true;
}

// name -> candidate ids, with the collection each comes from
const names = new Map<string, Array<{ id: string; collection: string }>>();
for (const collection of TO) {
  for (const r of files.get(collection)!) {
    const variants = [r.name, r.title, ...(collection === "writings" || collection === "directory" ? [] : r.otherNames ?? [])].filter((x): x is string => !!x).map(clean);
    for (const v of new Set(variants)) {
      if (!usable(v, collection)) continue;
      const list = names.get(v) ?? [];
      if (!list.some((x) => x.id === r.id)) list.push({ id: r.id, collection });
      names.set(v, list);
    }
  }
}

// When a name belongs to several records, the collection order above decides, and a tie inside one collection drops the name.
const target = new Map<string, string>();
for (const [name, list] of names) {
  const best = Math.min(...list.map((x) => TO.indexOf(x.collection)));
  const top = list.filter((x) => TO.indexOf(x.collection) === best);
  if (top.length === 1) target.set(name, top[0].id);
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const sorted = [...target.keys()].sort((a, b) => b.length - a.length);
// One pass over each text with a single alternation, longest names first, so "Kwame Nkrumah Mausoleum" wins over "Kwame Nkrumah".
const CHUNK = 1500;
const patterns: RegExp[] = [];
for (let i = 0; i < sorted.length; i += CHUNK) patterns.push(new RegExp(`(?<![\\p{L}\\p{N}'’-])(?:${sorted.slice(i, i + CHUNK).map(escape).join("|")})(?![\\p{L}\\p{N}'’-])`, "gu"));

const textOf = (r: Rec) => [r.summary, typeof r.body === "string" ? r.body : Array.isArray(r.body) ? r.body.filter((x) => typeof x === "string").join(" ") : "", r.description, r.meaning].filter(Boolean).join(" ");

let added = 0;
let touched = 0;
const samples: string[] = [];
const perCollection = new Map<string, number>();
for (const collection of FROM) {
  const list = files.get(collection)!;
  let changed = false;
  for (const r of list) {
    const own = new Set([r.name, r.title].filter(Boolean).map((x) => clean(x as string)));
    const have = new Set([r.id, ...(r.relatedIds ?? []), ...(r.peopleIds ?? [])]);
    const text = textOf(r);
    if (!text) continue;
    const found: string[] = [];
    const spans: Array<[number, number]> = [];
    for (const re of patterns) {
      for (const m of text.matchAll(re)) {
        const start = m.index!, end = start + m[0].length;
        if (spans.some(([s, e]) => start < e && end > s)) continue;
        spans.push([start, end]);
        if (own.has(m[0])) continue;
        const id = target.get(m[0]);
        if (id && !have.has(id) && !found.includes(id)) found.push(id);
      }
    }
    const add = found.slice(0, MAX_NEW);
    if (!add.length) continue;
    r.relatedIds = [...(r.relatedIds ?? []), ...add];
    added += add.length;
    touched += 1;
    changed = true;
    perCollection.set(collection, (perCollection.get(collection) ?? 0) + add.length);
    if (samples.length < 40 && Math.random() < 0.02) samples.push(`${r.id} -> ${add.join(", ")}`);
  }
  if (changed && WRITE) fs.writeFileSync(path.join(DATA, `${collection}.json`), JSON.stringify(list, null, 2) + "\n");
}

console.log(`${target.size} names can be linked. ${added} links ${WRITE ? "added" : "would be added"} to ${touched} records.`);
console.log([...perCollection].sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n}`).join(", "));
if (!WRITE) console.log(samples.join("\n"));
