/** The collection drawings as SVG images the share-card renderer can show. */
import { ART, INK } from "../src/lib/art";

/** A drawing as an SVG image the card renderer can show. */
export function drawing(key: string, accent: string, size: number): string | null {
  const draw = ART[key];
  if (!draw) return null;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 240 240"><g fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${draw(accent)}</g></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
