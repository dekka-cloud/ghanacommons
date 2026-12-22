/**
 * Makes the smaller copies of each photograph that pages ask for on phones and in small tiles: one 480 and one
 * 960 pixels wide, next to the original as <name>.w480.webp and <name>.w960.webp. Copies that are already there
 * and newer than their original are left alone. Upload public/img to the bucket afterwards.
 *
 *   npm run build:thumbs
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { WIDTHS } from "../src/lib/photo";

const ROOT = path.join(process.cwd(), "public", "img");

function* originals(dir: string): Generator<string> {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "symbols") yield* originals(p);
    } else if (e.name.endsWith(".webp") && !/\.w\d+\.webp$/.test(e.name)) yield p;
  }
}

async function main() {
  let made = 0;
  let seen = 0;
  for (const file of originals(ROOT)) {
    seen++;
    const born = fs.statSync(file).mtimeMs;
    for (const w of WIDTHS) {
      const out = file.replace(/\.webp$/, `.w${w}.webp`);
      if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= born) continue;
      await sharp(file).resize({ width: w, withoutEnlargement: true }).webp({ quality: 74, effort: 5 }).toFile(out);
      made++;
    }
  }
  console.log(`Smaller copies: ${made} made for ${seen} photographs`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
