import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

/**
 * The day each record last changed, for the sitemap. `npm run lastmod` reads the dates from git
 * history into data/lastmod.json, because the site is built without its git history. A record
 * whose text no longer matches the hash stored beside its date gets no date at all, so the
 * sitemap never claims a date that may be wrong.
 */

export const DATA_DIR = path.join(process.cwd(), "data");
export const LASTMOD_FILE = path.join(DATA_DIR, "lastmod.json");

/** For each data file, each record's hash and the day it last changed. */
export type Stamps = Record<string, Record<string, [hash: string, date: string]>>;

export function recordHash(record: unknown): string {
  return createHash("sha1").update(JSON.stringify(record)).digest("hex").slice(0, 10);
}

/** The records of a data file that is a list of records with ids, or null for any other file. */
export function recordsOf(json: unknown): Array<{ id: string }> | null {
  if (!Array.isArray(json) || !json.length) return null;
  return json.every((r) => r && typeof r === "object" && typeof (r as { id?: unknown }).id === "string") ? (json as Array<{ id: string }>) : null;
}

export function recordFiles(): string[] {
  return fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.endsWith(".json") && f !== "lastmod.json")
    .filter((f) => recordsOf(JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), "utf8"))))
    .sort();
}

/** Each record's last-changed day, and how many records changed since the stamps were written. */
export function readLastmod(): { dates: Map<string, string>; stale: string[] } {
  const stamps: Stamps = fs.existsSync(LASTMOD_FILE) ? JSON.parse(fs.readFileSync(LASTMOD_FILE, "utf8")) : {};
  const dates = new Map<string, string>();
  const stale = new Set<string>();
  for (const file of recordFiles()) {
    const records = recordsOf(JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8"))) ?? [];
    for (const record of records) {
      const stamp = stamps[file]?.[record.id];
      if (!stamp || stamp[0] !== recordHash(record)) {
        stale.add(record.id);
        continue;
      }
      // An id can appear in more than one file, as a book does in the reading list and the reader.
      const seen = dates.get(record.id);
      if (!seen || stamp[1] > seen) dates.set(record.id, stamp[1]);
    }
  }
  for (const id of stale) dates.delete(id);
  return { dates, stale: [...stale] };
}
