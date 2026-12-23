/**
 * Draws the home-screen and install icons from the Ghana map in src/app/icon.svg,
 * so an installed Ghana Commons shows the map rather than a letter.
 * Run once after changing icon.svg: npx tsx scripts/build-icons.ts
 */
import { readFileSync } from "node:fs";
import sharp from "sharp";

const svg = readFileSync("src/app/icon.svg", "utf8");
const d = svg.match(/ d="([^"]+)"/)![1];
// The map's own box is about 687 by 1000 units.
const W = 687, H = 1000;

/** The map in white on near-black, its height a share of the square. */
function draw(size: number, share: number, round: boolean) {
  const s = (size * share) / H;
  const x = (size - W * s) / 2, y = (size - H * s) / 2;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
<rect width="${size}" height="${size}"${round ? ` rx="${size * 0.214}"` : ""} fill="#0b0b0c"/>
<path transform="translate(${x} ${y}) scale(${s})" d="${d}" fill="#fff" stroke="#fff" stroke-width="18" stroke-linejoin="round"/></svg>`);
}

const out: [string, number, number, boolean][] = [
  ["src/app/apple-icon.png", 180, 0.72, false], // iOS rounds the corners itself
  ["public/icons/icon-192.png", 192, 0.72, true],
  ["public/icons/icon-512.png", 512, 0.72, true],
  ["public/icons/maskable-512.png", 512, 0.56, false], // Android crops to a circle or squircle
];
Promise.all(
  out.map(([file, size, share, round]) =>
    sharp(draw(size, share, round)).png().toFile(file).then(() => console.log(`${file} written`)),
  ),
);
