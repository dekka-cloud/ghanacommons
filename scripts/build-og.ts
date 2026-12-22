/**
 * Draws the share cards that appear when a page is posted to X, LinkedIn or
 * a chat: one for the site and one for each collection, 1200 by 630, written
 * to public/og/<key>.png. Each card is the wordmark, the collection's title,
 * one line about it and a drawing of something in it. Cards hold no photographs.
 *
 *   npm run build:og
 */
import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { festivals, rhythms } from "../src/lib/data";
import { still, surface, swell, type Voice } from "../src/lib/wave";
import { GEO } from "../src/lib/geo";
import { petals } from "../src/lib/wheel";
import { collections, symbols } from "../src/lib/site";
import { tourPins } from "../src/lib/view";
import { PLACE_KINDS } from "../src/components/instruments";
import { drawing } from "./og-art";

const OUT = path.join(process.cwd(), "public", "og");
const FONTS = path.join(process.cwd(), "scripts", "fonts");
const W = 1200;
const H = 630;
const PAD = 76;
const INK = "#0b0b0c";
const MUTE = "#6b6b68";
const PAPER = "#ffffff";

type Node = { type: string; props: Record<string, unknown> };
type Child = Node | string | number | null | false | undefined;
function h(type: string, props: Record<string, unknown> | null, ...children: Array<Child | Child[]>): Node {
  const kids = children.flat().filter((c) => c !== null && c !== false && c !== undefined);
  return { type, props: { ...(props ?? {}), children: kids.length === 1 ? kids[0] : kids } };
}

/** The collection colour as hex, because the renderer does not read oklch. */
function hueHex(hue: number, L = 0.56, C = 0.17): string {
  const a = C * Math.cos((hue * Math.PI) / 180);
  const b = C * Math.sin((hue * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return `#${lin
    .map((v) => {
      const c = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055;
      return Math.round(Math.min(1, Math.max(0, c)) * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
}

const f = (n: number) => Math.round(n * 10) / 10;
const svg = (w: number, hgt: number, viewBox: string, ...kids: Child[]) => h("svg", { width: w, height: hgt, viewBox, xmlns: "http://www.w3.org/2000/svg" }, ...kids);

/* ------------------------------------------------------------------ marks */

/** A rhythm as water: one ribbon for each part, swelling where it strikes, with the first part of the cycle in the collection colour as if it were playing. */
function wave(tracks: Array<{ steps: number[]; role: Voice }>, accent: string, w: number, hgt: number, played = 0.42): Node {
  const cut = f(w * played);
  const shapes = tracks.map((t, i) => still(surface(swell(t.steps, t.role, 90), i + 1, 3.2, 0.5, played), w, hgt));
  const layer = (fill: string, clip: string) =>
    shapes.flatMap((s) => [
      h("path", { d: s.body, fill, fillOpacity: 0.09, clipPath: clip }),
      ...s.lines.map((d, k) => h("path", { d, fill: "none", stroke: fill, strokeWidth: 1.6, strokeOpacity: k > 1 ? 0.22 : 0.6, clipPath: clip })),
    ]);
  return svg(
    w,
    hgt,
    `0 0 ${w} ${hgt}`,
    h("clipPath", { id: "played" }, h("rect", { x: 0, y: 0, width: cut, height: hgt })),
    h("clipPath", { id: "rest" }, h("rect", { x: cut, y: 0, width: f(w - cut), height: hgt })),
    ...layer(INK, "url(#rest)"),
    ...layer(accent, "url(#played)"),
  );
}

/** The outline of the country with no borders inside it. */
function outline(): Node {
  const hgt = 400;
  const w = f((GEO.width / GEO.height) * hgt);
  const shapes = Object.values(GEO.regions);
  return svg(
    w,
    hgt,
    `-12 -12 ${GEO.width + 24} ${GEO.height + 24}`,
    ...shapes.map((shape) => h("path", { d: shape.d, fill: INK, stroke: INK, strokeWidth: 18, strokeLinejoin: "round" })),
    ...shapes.map((shape) => h("path", { d: shape.d, fill: PAPER, stroke: PAPER, strokeWidth: 7, strokeLinejoin: "round" }))
  );
}

function map(accent: string, opts: { on?: string; pins?: boolean }): Node {
  const hgt = 410;
  const w = f((GEO.width / GEO.height) * hgt);
  const kids: Child[] = Object.entries(GEO.regions).map(([id, shape]) =>
    h("path", { d: shape.d, fill: id === opts.on ? accent : "none", stroke: opts.pins ? "#a9a9a5" : INK, strokeWidth: opts.pins ? 2 : 2.4, strokeLinejoin: "round" })
  );
  if (opts.pins)
    tourPins.forEach((p, i) => {
      const lit = p.id === "plc-larabanga" || (i === 0 && !tourPins.some((x) => x.id === "plc-larabanga"));
      const size = lit ? 5 : 3.3;
      kids.push(h("path", { d: PLACE_KINDS[p.kind].d, fillRule: "evenodd", fill: lit ? accent : INK, transform: `translate(${f(p.x - 12 * size)} ${f(p.y - 21 * size)}) scale(${size})` }));
    });
  return svg(w, hgt, GEO.viewBox, ...kids);
}

/** A bar chart of the year, with the fullest month in the collection colour. */
function yearBars(accent: string): Node {
  const counts = Array.from({ length: 12 }, (_, m) => festivals.filter((x) => x.months.includes(m + 1)).length);
  const peak = counts.indexOf(Math.max(...counts));
  const half = 200;
  return h(
    "svg",
    { width: 400, height: 400, viewBox: `${-half} ${-half} ${half * 2} ${half * 2}` },
    petals(counts).map((p) => h("path", { d: p.d, fill: p.month === peak ? accent : "#d3d3cf" }))
  );
}

function glyph(): Node | null {
  const gye = symbols.find((s) => /gye-nyame/.test(s.id) && s.svgMarkup) ?? symbols.find((s) => s.svgMarkup && /currentColor/.test(s.svgMarkup));
  if (!gye?.svgMarkup) return null;
  const viewBox = gye.svgMarkup.match(/viewBox=['"]([^'"]+)['"]/)?.[1] ?? "0 0 24 24";
  const paths = Array.from(gye.svgMarkup.matchAll(/<path[^>]*\sd=['"]([^'"]+)['"][^>]*>/g)).map((m) => h("path", { d: m[1], fill: INK, fillRule: /evenodd/.test(m[0]) ? "evenodd" : "nonzero" }));
  return paths.length ? svg(380, 380, viewBox, ...paths) : null;
}

/* ------------------------------------------------------------------ cards */

/** One line under each title, short enough to read in a feed. */
const LINES: Record<string, string> = {
  regions: "Sixteen regions, with their capitals, peoples, festivals and food.",
  peoples: "The peoples of Ghana, their languages, greetings and homelands.",
  names: "Day names, birth-order names and the names given for what happened.",
  rhythms: "Bell patterns and drum parts you can play in the browser.",
  festivals: "Festivals around the year, with their towns, rites and months.",
  proverbs: "Proverbs in nineteen languages, word by word and as people mean them.",
  stories: "Ananse tales, origin stories and legends, many of them in full.",
  objects: "Goldweights, cloth, stools and regalia from the museums that hold them.",
  symbols: "Adinkra and the symbols of the Ewe, Ga and Dagomba, with their meanings.",
  food: "Dishes and ingredients, with the regions and festivals they belong to.",
  customs: "Outdoorings, puberty rites, marriages and funerals, people by people.",
  faith: "Mosques, churches and shrines, and the rites and holy days people keep.",
  places: "Forts, palaces, mosques and shrines, from Larabanga to the coast.",
  markets: "Markets and the days they meet, from Makola to the rounds of Dagbon.",
  transport: "Trotros, lorry stations and the slogans painted on them.",
  art: "Carvers, painters, coffin makers and the artists working today.",
  fashion: "Kente, smocks, beads, wax prints and hair.",
  sport: "The matches, fights and athletes Ghana remembers.",
  music: "Palm-wine and highlife through to hiplife and Kumasi drill.",
  film: "The Gold Coast Film Unit, Kumawood, the Concert Party and radio.",
  dance: "Adowa, kete, agbadza, bamaya and kpanlogo, and who dances them.",
  games: "Oware, ampe, chaskele and the games of compounds and schoolyards.",
  lives: "The people Ghana remembers, from Okomfo Anokye to Efua Sutherland.",
  kingdoms: "Asante, Dagbon, Gonja, Anlo and the other states, with their rulers.",
  crafts: "Weaving, carving, beadmaking, pottery and smithing, town by town.",
  nature: "Sacred groves and animals, healing plants, the Volta and the coast.",
  schools: "Mfantsipim, Achimota and the other schools, colleges and universities.",
  data: "Censuses, surveys and open data about Ghana, and where to get each.",
  recordings: "Songs, drumming, speeches and newsreels from the Gold Coast and Ghana.",
  archives: "Archives, museums and datasets worth knowing, each one checked.",
  reading: "Books and essays on Ghanaian history, many free to read here.",
};

function card(title: string, line: string, mark: Node | null): Node {
  return h(
    "div",
    { style: { display: "flex", flexDirection: "column", justifyContent: "space-between", width: W, height: H, padding: PAD, background: PAPER, color: INK, fontFamily: "Onest" } },
    h("div", { style: { display: "flex", fontSize: 30, fontWeight: 600, letterSpacing: -0.5 } }, "Ghana Commons"),
    h(
      "div",
      { style: { display: "flex", alignItems: "flex-end", justifyContent: "space-between" } },
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", maxWidth: 600 } },
        h("div", { style: { display: "flex", fontSize: 112, letterSpacing: -5, lineHeight: 1 } }, title),
        h("div", { style: { display: "flex", fontSize: 30, letterSpacing: -0.4, lineHeight: 1.3, color: MUTE, marginTop: 28 } }, line)
      ),
      mark
    )
  );
}

const rhythm = (id: string) => rhythms.find((r) => r.id === id) ?? rhythms[0];
const agbadza = rhythm("rhy-agbadza");

/** The collections whose card shows one of the site's own drawings: the map, the rhythm, the year, a symbol. */
const MARKS: Record<string, (accent: string) => Node | null> = {
  regions: (a) => map(a, { on: "reg-ashanti" }),
  places: (a) => map(a, { pins: true }),
  rhythms: (a) => wave(agbadza.tracks, a, 440, 240),
  festivals: (a) => yearBars(a),
  symbols: () => glyph(),
};

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const fonts = (["latin", "latin-ext"] as const).flatMap((subset) =>
    ([400, 600] as const).map((weight) => ({ name: "Onest", data: fs.readFileSync(path.join(FONTS, `onest-${subset}-${weight}-normal.woff`)), weight, style: "normal" as const }))
  );
  const write = async (name: string, tree: Node) => {
    const image = new ImageResponse(tree as unknown as React.ReactElement, { width: W, height: H, fonts });
    fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(await image.arrayBuffer()));
  };

  await write(
    "home",
    h(
      "div",
      { style: { display: "flex", flexDirection: "column", justifyContent: "space-between", width: W, height: H, padding: PAD, background: PAPER, color: INK, fontFamily: "Onest" } },
      h("div", { style: { display: "flex", fontSize: 30, fontWeight: 600, letterSpacing: -0.5 } }, "Ghana Commons"),
      h(
        "div",
        { style: { display: "flex", alignItems: "flex-end", justifyContent: "space-between" } },
        h("div", { style: { display: "flex", fontSize: 92, letterSpacing: -4.1, lineHeight: 1.02, maxWidth: 700, marginBottom: -8 } }, "An open library of Ghanaian culture"),
        outline()
      )
    )
  );

  for (const c of collections) {
    const accent = c.key === "symbols" ? INK : hueHex(c.hue);
    const art = drawing(c.key, accent, 400);
    const mark = MARKS[c.key]?.(accent) ?? (art ? h("img", { src: art, width: 400, height: 400 }) : null);
    const line = LINES[c.key];
    if (!line) throw new Error(`No share card line for ${c.key}`);
    await write(c.key, card(c.title, line, mark));
  }
  console.log(`Share cards written: home and ${collections.length} collections, in public/og/`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
