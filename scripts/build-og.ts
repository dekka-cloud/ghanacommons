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
import { GEO } from "../src/lib/geo";
import { collections } from "../src/lib/site";
import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-110m.json";
import { ACCRA, GLOBE_PLACES } from "../src/lib/diaspora-globe";
import { LINES } from "../src/lib/art";
import { GHANA_MARK } from "../src/lib/mark";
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

function map(accent: string, on: string): Node {
  const hgt = 360;
  const w = f((GEO.width / GEO.height) * hgt);
  const kids: Child[] = Object.entries(GEO.regions).map(([id, shape]) => h("path", { d: shape.d, fill: id === on ? accent : "none", stroke: INK, strokeWidth: 2, strokeLinejoin: "round" }));
  return svg(w, hgt, GEO.viewBox, ...kids);
}

/** The globe from the diaspora page: the land in ink, and a line in the collection colour from Accra to each place abroad. */
function globe(accent: string): Node {
  const size = 380;
  const r = 178;
  const centre: [number, number] = [-24, 22];
  const proj = geoOrthographic().scale(r).translate([size / 2, size / 2]).rotate([-centre[0], -centre[1]]).clipAngle(90).precision(0.4);
  const path = geoPath(proj);
  const topo = world as unknown as Topology<{ land: GeometryCollection }>;
  const land = feature(topo, topo.objects.land);
  const seen = (lon: number, lat: number) => geoDistance([lon, lat], centre) < Math.PI / 2 - 0.05;
  const kids: Child[] = [
    h("circle", { cx: size / 2, cy: size / 2, r, fill: PAPER }),
    h("path", { d: path(geoGraticule10()) ?? "", fill: "none", stroke: "#d3d3cf", strokeWidth: 1 }),
    h("path", { d: path(land) ?? "", fill: "none", stroke: INK, strokeWidth: 1.8, strokeLinejoin: "round" }),
  ];
  for (const p of GLOBE_PLACES) kids.push(h("path", { d: path({ type: "LineString", coordinates: [[ACCRA.lon, ACCRA.lat], [p.lon, p.lat]] }) ?? "", fill: "none", stroke: accent, strokeWidth: 2.2, strokeLinecap: "round" }));
  for (const p of GLOBE_PLACES) {
    if (!seen(p.lon, p.lat)) continue;
    const [x, y] = proj([p.lon, p.lat]) ?? [0, 0];
    kids.push(h("circle", { cx: f(x), cy: f(y), r: 5.5, fill: accent, stroke: PAPER, strokeWidth: 2 }));
  }
  const [ax, ay] = proj([ACCRA.lon, ACCRA.lat]) ?? [0, 0];
  kids.push(h("circle", { cx: f(ax), cy: f(ay), r: 8, fill: INK, stroke: PAPER, strokeWidth: 2.5 }));
  kids.push(h("circle", { cx: size / 2, cy: size / 2, r, fill: "none", stroke: INK, strokeWidth: 2.4 }));
  return svg(size, size, `0 0 ${size} ${size}`, ...kids);
}

/** A bar chart of the year, with the fullest month in the collection colour. */
/* ------------------------------------------------------------------ cards */

/** One line under each title, short enough to read in a feed. */

/** The wordmark as it stands in the site's header: the outline of Ghana, then the name with "Ghana" in the heavier weight. */
function wordmark(): Node {
  return h(
    "div",
    { style: { display: "flex", alignItems: "center", fontSize: 26, letterSpacing: -0.6 } },
    h("svg", { width: 20, height: 29, viewBox: "-20 -20 727 1040", xmlns: "http://www.w3.org/2000/svg", style: { marginRight: 12 } }, h("path", { d: GHANA_MARK, fill: INK, stroke: INK, strokeWidth: 16, strokeLinejoin: "round" })),
    h("span", { style: { fontWeight: 600 } }, "Ghana"),
    h("span", { style: { marginLeft: 7 } }, "Commons")
  );
}

/** Every drawing is set at the same size, so the cards read as one set. */
const ART_SIZE = 360;

/** The title's size: as large as the card allows, smaller only when its longest word would not fit the column. */
const titleSize = (title: string) => Math.min(100, Math.floor(600 / (Math.max(...title.split(" ").map((w) => w.length)) * 0.53)));

/**
 * Every card is laid out the same way: the wordmark in the top corner, the title and its line set low on the left,
 * and the drawing centred in a square on the right. Nothing else is on the card.
 */
function card(title: string, line: string, mark: Node | null): Node {
  const size = titleSize(title);
  return h(
    "div",
    { style: { display: "flex", position: "relative", width: W, height: H, background: PAPER, color: INK, fontFamily: "Onest" } },
    h("div", { style: { display: "flex", position: "absolute", left: PAD, top: PAD } }, wordmark()),
    h(
      "div",
      { style: { display: "flex", flexDirection: "column", position: "absolute", left: PAD, bottom: PAD, width: 640 } },
      h("div", { style: { display: "flex", fontSize: size, letterSpacing: -0.045 * size, lineHeight: 1 } }, title),
      h("div", { style: { display: "flex", fontSize: 28, letterSpacing: -0.3, lineHeight: 1.36, color: MUTE, marginTop: 24, maxWidth: 560 } }, line)
    ),
    mark ? h("div", { style: { display: "flex", position: "absolute", right: PAD - 16, top: 0, width: 420, height: H, alignItems: "center", justifyContent: "center" } }, mark) : null
  );
}


/** The collections whose card shows one of the site's own maps in place of a drawing. */
const MARKS: Record<string, (accent: string) => Node | null> = {
  regions: (a) => map(a, "reg-ashanti"),
  diaspora: (a) => globe(a),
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
      { style: { display: "flex", position: "relative", width: W, height: H, background: PAPER, color: INK, fontFamily: "Onest" } },
      h("div", { style: { display: "flex", position: "absolute", left: PAD, top: PAD } }, wordmark()),
      h("div", { style: { display: "flex", position: "absolute", left: PAD, bottom: PAD - 8, width: 680, fontSize: 84, letterSpacing: -3.6, lineHeight: 1.04 } }, "An open library of Ghanaian culture"),
      h("div", { style: { display: "flex", position: "absolute", right: PAD, top: 0, height: H, alignItems: "center" } }, outline())
    )
  );

  for (const c of collections) {
    const accent = hueHex(c.hue);
    const art = drawing(c.key, accent, ART_SIZE);
    const mark = MARKS[c.key]?.(accent) ?? (art ? h("img", { src: art, width: ART_SIZE, height: ART_SIZE }) : null);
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
