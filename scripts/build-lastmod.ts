/**
 * Writes data/lastmod.json: the day each record last changed on main, read from git history.
 * Run it after changing records (npm run lastmod). A record changed in the working tree and not
 * yet committed gets today's date.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, LASTMOD_FILE, recordFiles, recordHash, recordsOf, type Stamps } from "../src/lib/lastmod";

const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 512 * 1024 * 1024 });

const stamps: Stamps = {};
const today = new Date().toISOString().slice(0, 10);

for (const file of recordFiles()) {
  const rel = `data/${file}`;
  // Each commit on main's own line that changed the file, oldest first, so a merge counts as the day it landed.
  const commits = git("log", "--first-parent", "--reverse", "--format=%H %cI", "--", rel)
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split(" ") as [string, string]);
  const known = new Map<string, [string, string]>();
  for (const [sha, when] of commits) {
    let records: Array<{ id: string }> | null = null;
    try {
      records = recordsOf(JSON.parse(git("show", `${sha}:${rel}`)));
    } catch {
      continue;
    }
    for (const record of records ?? []) {
      const hash = recordHash(record);
      if (known.get(record.id)?.[0] !== hash) known.set(record.id, [hash, when.slice(0, 10)]);
    }
  }
  const current = recordsOf(JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8"))) ?? [];
  stamps[file] = {};
  for (const record of current) {
    const hash = recordHash(record);
    const stamp = known.get(record.id);
    stamps[file][record.id] = stamp && stamp[0] === hash ? stamp : [hash, today];
  }
}

// One record to a line, so a change to the data shows as a change to its own lines here.
const body = Object.entries(stamps)
  .map(([file, ids]) => `  ${JSON.stringify(file)}: {\n${Object.entries(ids).map(([id, s]) => `    ${JSON.stringify(id)}: ${JSON.stringify(s)}`).join(",\n")}\n  }`)
  .join(",\n");
fs.writeFileSync(LASTMOD_FILE, `{\n${body}\n}\n`);
const total = Object.values(stamps).reduce((n, ids) => n + Object.keys(ids).length, 0);
console.log(`✓ data/lastmod.json (${total} records in ${Object.keys(stamps).length} files)`);
