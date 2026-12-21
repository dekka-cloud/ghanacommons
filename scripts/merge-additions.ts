/**
 * Moves checked records from data/additions/<file>.json into data/<file>.json.
 * Run scripts/check-additions.ts first: this script refuses a file the checker rejects.
 *
 *   npx tsx scripts/merge-additions.ts peoples festivals
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const DATA = path.join(process.cwd(), "data");
const names = process.argv.slice(2);
if (!names.length) {
  console.error("Name the files to merge, for example: npx tsx scripts/merge-additions.ts peoples");
  process.exit(1);
}

for (const name of names) {
  const from = path.join(DATA, "additions", `${name}.json`);
  const to = path.join(DATA, `${name}.json`);
  if (!fs.existsSync(from)) {
    console.log(`${name}: nothing waiting`);
    continue;
  }
  execFileSync("npx", ["tsx", "scripts/check-additions.ts", name], { stdio: "inherit" });
  const base = JSON.parse(fs.readFileSync(to, "utf8")) as Array<{ id: string }>;
  const added = JSON.parse(fs.readFileSync(from, "utf8")) as Array<{ id: string }>;
  fs.writeFileSync(to, `${JSON.stringify([...base, ...added], null, 2)}\n`);
  fs.rmSync(from);
  console.log(`${name}: ${added.length} merged, ${base.length + added.length} in all`);
}
