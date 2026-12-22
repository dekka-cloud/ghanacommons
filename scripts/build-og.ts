/**
 * Draws the share cards that appear when a page is posted to X, LinkedIn or
 * a chat: one for the site and one for each collection, 1200 by 630, written
 * to public/og/<key>.png. Each card is the wordmark, a title and one thing
 * from the collection: a map, a name, a waveform, a photograph.
 *
 *   npm run build:og
 */
import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { directory, festivals, food, peoples, proverbs, recordings, rhythms, stories, writings, naming } from "../src/lib/data";
import { still, surface, swell, type Voice } from "../src/lib/wave";
import { GEO } from "../src/lib/geo";
import { petals } from "../src/lib/wheel";
import { collections, symbols } from "../src/lib/site";
import { TOPIC_PREFIX } from "../src/lib/schema";
import { photo as mediaUrl } from "../src/lib/photo";
import { glossOf, tourPins } from "../src/lib/view";
import { PLACE_KINDS } from "../src/components/instruments";

const OUT = path.join(process.cwd(), "public", "og");
const FONTS = path.join(process.cwd(), "scripts", "fonts");
const W = 1200;
const H = 630;
const PAD = 76;
const INK = "#0b0b0c";
const MUTE = "#6b6b68";
const DIM = "#9a9a96";
const LINE = "#dcdcda";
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
const bar = (x: number, y: number, w: number, hgt: number, fill: string) => h("rect", { x: f(x), y: f(y), width: f(w), height: f(hgt), fill });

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

/** A photograph from the collection, set square or as a cut-out on the paper. */
function photo(src: string, w: number, hgt: number, fit: "cover" | "contain"): Node {
  return h("img", { src, width: w, height: hgt, style: { objectFit: fit, borderRadius: fit === "cover" ? 2 : 0 } });
}

/** The stops of a life as dots on one line, with the customs collection's own words under the first and last. */
const life = (accent: string): Node =>
  h(
    "div",
    { style: { display: "flex", flexDirection: "column", width: 470, gap: 18 } },
    h(
      "div",
      { style: { display: "flex", alignItems: "center", justifyContent: "space-between", width: 470, height: 24, borderTop: `2px solid ${accent}`, marginTop: 12 } },
      ...["Birth", "Naming", "Coming of age", "Marriage", "Death"].map((_, i) => h("div", { key: i, style: { display: "flex", width: 22, height: 22, borderRadius: 11, marginTop: -24, background: i === 0 ? accent : PAPER, border: `2px solid ${accent}` } }))
    ),
    h(
      "div",
      { style: { display: "flex", justifyContent: "space-between", width: 470, fontSize: 24, color: INK } },
      h("div", { style: { display: "flex" } }, "Birth"),
      h("div", { style: { display: "flex" } }, "Marriage"),
      h("div", { style: { display: "flex" } }, "Death")
    )
  );

/** The first few archives as a list, the top one picked out. */
const holdings = (accent: string): Node =>
  listed(
    directory
      .map((d) => d.name.replace(/\s*\(.*\)$/, ""))
      .filter((name) => name.length <= 30)
      .slice(0, 4),
    accent
  );

/** Four tales by their titles, which are half the pleasure of them. */
const tales = (accent: string): Node =>
  listed(
    ["sto-gold-coast-anansi-and-nothing", "sto-gold-coast-thunder-and-anansi", "sto-asante-how-the-leopards-body-became-spotted", "sto-gold-coast-tit-for-tat"]
      .flatMap((id) => stories.filter((t) => t.id === id))
      .concat(stories.filter((t) => t.title.length <= 28))
      .filter((t, i, all) => all.findIndex((x) => x.id === t.id) === i && t.title.length <= 38)
      .map((t) => t.title)
      .slice(0, 4),
    accent
  );

/** Four recordings, oldest first, each with its year. */
const reels = (accent: string): Node =>
  listed(
    recordings
      .filter((r) => /\d{4}/.test(r.date ?? "") && r.title.length <= 24)
      .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))
      .filter((r, i, all) => i % Math.max(1, Math.floor(all.length / 4)) === 0)
      .slice(0, 4)
      .map((r) => `${/\d{4}/.exec(r.date ?? "")![0]}  ${r.title}`),
    accent
  );

/** Five dishes by name, since a dish is better named than drawn. */
const menu = (accent: string): Node =>
  listed(
    ["food-waakye", "food-banku", "food-tuo-zaafi", "food-red-red", "food-light-soup"].flatMap((id) => food.filter((f) => f.id === id).map((f) => f.name.replace(/\s*\(.*\)$/, ""))).slice(0, 4),
    accent
  );

function listed(names: string[], accent: string): Node {
  return h(
    "div",
    { style: { display: "flex", flexDirection: "column", width: 470 } },
    names.map((name, i) =>
      h("div", { style: { display: "flex", fontSize: 30, letterSpacing: -0.9, lineHeight: 1.2, padding: "17px 0", borderTop: `2px solid ${i === 0 ? accent : LINE}`, color: i === 0 ? INK : DIM } }, name)
    )
  );
}

function cover(accent: string): Node {
  const book = writings.find((x) => /Fanti Customary Laws/.test(x.title)) ?? writings[0];
  return h(
    "div",
    { style: { display: "flex", flexDirection: "column", justifyContent: "space-between", width: 290, height: 410, padding: 30, background: accent, color: PAPER } },
    h("div", { style: { fontSize: 19, letterSpacing: 1.5 } }, String(book.year)),
    h("div", { style: { display: "flex", flexDirection: "column" } }, h("div", { style: { fontSize: 38, lineHeight: 1.08, letterSpacing: -1.2 } }, book.title), h("div", { style: { fontSize: 19, marginTop: 20 } }, book.author))
  );
}

function week(accent: string, soft: string): Node {
  const akan = (day: string) => naming.find((n) => n.category === "day" && n.tradition === "Akan" && n.trigger.startsWith(day));
  const sat = akan("Saturday");
  const first = (s?: string) => (s ?? "").split(/[,/(]/)[0].trim();
  const letters = ["S", "M", "T", "W", "T", "F", "S"];
  return h(
    "div",
    { style: { display: "flex", flexDirection: "column", alignItems: "flex-end" } },
    h(
      "div",
      { style: { display: "flex" } },
      letters.map((letter, i) =>
        h("div", { style: { display: "flex", width: 62, height: 62, alignItems: "center", justifyContent: "center", fontSize: 26, borderRadius: 31, color: i === 6 ? accent : DIM, background: i === 6 ? soft : "transparent", fontWeight: i === 6 ? 600 : 400 } }, letter)
      )
    ),
    h("div", { style: { fontSize: 76, letterSpacing: -3, lineHeight: 1, marginTop: 34 } }, first(sat?.male) || "Kwame"),
    h("div", { style: { fontSize: 76, letterSpacing: -3, lineHeight: 1.1, color: accent } }, first(sat?.female) || "Ama")
  );
}

/** A list of names with one chosen, the way the site lets you pick from an index. */
function index(accent: string): Node {
  const want = ["Asante", "Ewe", "Ga", "Dagomba", "Fante", "Gonja", "Kasena", "Nzema", "Krobo", "Dagaaba"];
  const have = new Set(peoples.map((p) => p.name));
  const names = want.filter((n) => have.has(n));
  const list = names.length >= 6 ? names : peoples.slice(0, 8).map((p) => p.name.replace(/\s*\(.*$/, ""));
  return h(
    "div",
    { style: { display: "flex", flexWrap: "wrap", justifyContent: "flex-end", width: 440 } },
    list.map((name, i) =>
      h("div", { style: { display: "flex", fontSize: 44, letterSpacing: -1.5, lineHeight: 1.5, marginLeft: 30, color: i === 1 ? INK : DIM, borderBottom: `3px solid ${i === 1 ? accent : "transparent"}` } }, name)
    )
  );
}

function gloss(): Node {
  const short = proverbs
    .map((p) => glossOf(p))
    .filter((g) => g.words.length >= 3 && g.words.length <= 4 && g.words.join(" ").length <= 22)
    .map((g) => ({ ...g, words: g.words.map((w, i) => (i === g.words.length - 1 ? w.replace(/[.,;!]+$/, "") : w)) }))
    .sort((a, b) => a.words.length - b.words.length)[0] ?? { words: ["Obi", "nkyerɛ", "abɔfra", "Nyame"], gloss: ["nobody", "shows", "a child", "God"] };
  return h(
    "div",
    { style: { display: "flex", alignItems: "flex-start", marginBottom: 8 } },
    short.words.map((word, i) =>
      h("div", { style: { display: "flex", flexDirection: "column", marginLeft: i ? 20 : 0 } }, h("div", { style: { fontSize: 46, letterSpacing: -1.6, lineHeight: 1.1 } }, word), h("div", { style: { fontSize: 19, color: MUTE, marginTop: 8 } }, short.gloss[i]))
    )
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

function card(title: string, mark: Node | null, size: number): Node {
  return h(
    "div",
    { style: { display: "flex", flexDirection: "column", justifyContent: "space-between", width: W, height: H, padding: PAD, background: PAPER, color: INK, fontFamily: "Onest" } },
    h("div", { style: { display: "flex", fontSize: 30, fontWeight: 600, letterSpacing: -0.5 } }, "Ghana Commons"),
    h(
      "div",
      { style: { display: "flex", alignItems: "flex-end", justifyContent: "space-between" } },
      h("div", { style: { display: "flex", fontSize: size, letterSpacing: size * -0.045, lineHeight: 1, maxWidth: mark ? 620 : 1000, marginBottom: size * -0.1 } }, title),
      mark
    )
  );
}

const rhythm = (id: string) => rhythms.find((r) => r.id === id) ?? rhythms[0];
const agbadza = rhythm("rhy-agbadza");
const soft = (hue: number) => hueHex(hue, 0.94, 0.04);

type Pictures = { object: string; market: string; match: string; routes: string; head: string; cloth: string; mosque: string };

const MARKS: Record<string, (accent: string, hue: number, pictures: Pictures) => Node | null> = {
  regions: (a) => map(a, { on: "reg-ashanti" }),
  peoples: (a) => index(a),
  names: (a, hue) => week(a, soft(hue)),
  rhythms: (a) => wave(agbadza.tracks, a, 470, 250),
  festivals: (a) => yearBars(a),
  proverbs: () => gloss(),
  objects: (_a, _hue, pictures) => photo(pictures.object, 360, 400, "contain"),
  symbols: () => glyph(),
  food: (a) => menu(a),
  places: (a) => map(a, { pins: true }),
  archives: (a) => holdings(a),
  reading: (a) => cover(a),
  stories: (a) => tales(a),
  recordings: (a) => reels(a),
  customs: (a) => life(a),
  markets: (_a, _hue, pictures) => photo(pictures.market, 470, 330, "cover"),
  sport: (_a, _hue, pictures) => photo(pictures.match, 470, 330, "cover"),
  transport: (_a, _hue, pictures) => photo(pictures.routes, 470, 336, "contain"),
  art: (_a, _hue, pictures) => photo(pictures.head, 360, 400, "contain"),
  fashion: (_a, _hue, pictures) => photo(pictures.cloth, 300, 440, "contain"),
  faith: (_a, _hue, pictures) => photo(pictures.mosque, 470, 330, "cover"),
};

/** Raised when a photograph can't be fetched, as in a build network that can't reach the media server. */
class Offline extends Error {}

/** Reads a picture as a PNG the renderer can draw: from public/img when it is there, otherwise from the library's bucket. */
async function picture(file: string, w: number, hgt: number, fit: "cover" | "contain"): Promise<string> {
  const local = path.join(process.cwd(), "public", "img", file);
  let input: string | Buffer = local;
  if (!fs.existsSync(local)) {
    const res = await fetch(mediaUrl(`/img/${file}`), { signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (!res?.ok) throw new Offline(`${file}: ${res ? res.status : "no answer"} from the media server`);
    input = Buffer.from(await res.arrayBuffer());
  }
  const png = await sharp(input)
    .resize(w * 2, hgt * 2, { fit, background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .png()
    .toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

/** Accra's trotro routes from data/accra-routes.json, as an SVG the renderer can draw. */
function routeMap(accent: string): string {
  const r = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "accra-routes.json"), "utf8")) as { w: number; h: number; routes: string[] };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r.w} ${r.h}">${r.routes.map((d) => `<path d="${d}" fill="none" stroke="${accent}" stroke-width="2.2" stroke-opacity="0.5" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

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

  const pictures: Pictures = {
    object: await picture("objects/1935.306.webp", 360, 400, "contain"),
    market: await picture("places/plc-makola-market.webp", 470, 330, "cover"),
    match: await picture("places/spt-2010-uruguay-quarter-final-1.webp", 470, 330, "cover"),
    routes: routeMap(hueHex(165)),
    head: await picture("objects/1990.22.webp", 360, 400, "contain"),
    cloth: await picture("objects/mia-99-91.webp", 300, 440, "contain"),
    mosque: await picture("places/plc-larabanga.webp", 470, 330, "cover"),
  };
  // The subject collections show the first landscape photograph of one of their records, when they have one.
  const gallery = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "place-photos.json"), "utf8")) as Array<{ placeId: string; src: string; width: number; height: number }>;
  for (const [key, prefix] of Object.entries(TOPIC_PREFIX)) {
    const pic = gallery.find((g) => g.placeId.startsWith(prefix) && g.width > g.height);
    if (pic && !MARKS[key]) {
      const src = await picture(pic.src.replace(/^\/img\//, ""), 470, 330, "cover");
      MARKS[key] = () => photo(src, 470, 330, "cover");
    }
  }
  for (const c of collections) {
    const accent = c.key === "symbols" ? INK : hueHex(c.hue);
    await write(c.key, card(c.title, MARKS[c.key]?.(accent, c.hue, pictures) ?? null, 132));
  }
  console.log(`Share cards written: home and ${collections.length} collections, in public/og/`);
}

main().catch((error) => {
  // The cards are committed with the photographs they show, so a build that can't fetch them keeps the committed ones.
  if (error instanceof Offline) {
    console.warn(`Share cards kept as committed: ${error.message}`);
    process.exit(0);
  }
  console.error(error);
  process.exit(1);
});
