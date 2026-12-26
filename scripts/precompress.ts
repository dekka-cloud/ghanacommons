// Writes a gzipped copy beside each large text file in out/, so nginx (gzip_static) sends it as it is instead of
// compressing the file again for every download. Small files are left to nginx, which compresses them cheaply.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { constants, gzipSync } from "node:zlib";

const OUT = "out";
const MIN = 256 * 1024;
const TEXT = new Set([".json", ".jsonld", ".nt", ".txt", ".md", ".html", ".xml", ".css", ".js", ".svg", ".webmanifest"]);

let count = 0;
let before = 0;
let after = 0;
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path);
    else if (stat.size >= MIN && TEXT.has(extname(name))) {
      const gz = gzipSync(readFileSync(path), { level: constants.Z_BEST_COMPRESSION });
      writeFileSync(`${path}.gz`, gz);
      count++;
      before += stat.size;
      after += gz.length;
    }
  }
};
walk(OUT);
console.log(`✓ gzipped ${count} large files, ${(before / 1048576).toFixed(1)} MB to ${(after / 1048576).toFixed(1)} MB`);
