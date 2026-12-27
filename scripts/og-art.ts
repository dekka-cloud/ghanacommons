/**
 * The footer's pen-and-print scenes as SVG images the share-card renderer can show: the colour laid down a little out
 * of register, the pen line wobbling over it, and the hand lettering turned into outlines because the renderer has no
 * fonts of its own inside an SVG image.
 */
import { INK, PAPER } from "../src/lib/art";
import { SCENES } from "../src/lib/footer-art";
import lettering from "./og-lettering.json";

const GLYPHS = lettering.glyphs as unknown as Record<string, [number, string]>;
const UPM = lettering.upm;

/** A line of Shantell Sans at weight 400 as one path, its baseline starting at x, y. */
function letters(x: number, y: number, s: string, size: number, rot: number): string {
  const k = size / UPM;
  let pen = 0;
  const parts: string[] = [];
  for (const ch of s) {
    const g = GLYPHS[ch] ?? GLYPHS["?"];
    if (g[1]) parts.push(`<path transform="translate(${(pen * k).toFixed(2)} 0) scale(${k.toFixed(4)} ${(-k).toFixed(4)})" d="${g[1]}"/>`);
    pen += g[0];
  }
  return `<g transform="rotate(${rot} ${x} ${y}) translate(${x} ${y})" fill="${INK}" stroke="none">${parts.join("")}</g>`;
}

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/** Every <text> the scene helpers write, turned into outlines. */
const outline = (svg: string) =>
  svg.replace(/<text x="([-\d.]+)" y="([-\d.]+)" font-size="([\d.]+)"[^>]*?rotate\(([-\d.]+)[^>]*>([^<]*)<\/text>/g, (_m, x, y, size, rot, s) => letters(+x, +y, decode(s), +size, +rot));

/** A collection's scene as an SVG image, or null if it has none. */
export function drawing(key: string, accent: string, size: number): string | null {
  const scene = SCENES[key]?.();
  if (!scene) return null;
  const paint = (s: string) => outline(s).replace(/var\(--bg\)/g, PAPER).replace(/currentColor/g, INK);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-12 -12 264 264">
<defs>
<filter id="pen" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter>
<filter id="grain" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed="2" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.25" result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/></filter>
</defs>
<g filter="url(#grain)"><g transform="translate(-5 4)" fill="${accent}" fill-opacity="0.92" stroke="none">${paint(scene.tint)}</g></g>
<g filter="url(#pen)"><g fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${paint(scene.ink)}</g></g>
</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
