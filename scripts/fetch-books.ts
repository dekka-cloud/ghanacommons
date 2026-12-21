/**
 * Ghana Commons — book text for the in-site reader
 *
 * Takes the public-domain books in data/writings.json that are free to read on
 * the Internet Archive, streams each item's OCR (`*_djvu.xml`), cleans it and
 * writes it as page-referenced paragraphs:
 *
 *   public/books/<writing id>/<NN>.json   { paras: [{ t, h?, b? }] }
 *   data/readable-books.json              one entry per book, with its parts
 *
 * `b` lists the scanned pages that begin inside a paragraph as
 * [offset into t, viewer index, printed page number or null]. The viewer index
 * is the 0-based position of the page in the OCR file, which is the `n` in
 * https://archive.org/details/<identifier>/page/n<index>/mode/1up. It is not
 * the scandata leafNum: leaves hidden from the viewer are absent from both.
 *
 * Usage:
 *   npm run fetch:books                    every eligible book, in priority order
 *   npm run fetch:books -- wri-reindorf-history wri-sarbah-fanti-laws
 *   npm run fetch:books -- --verify <id>   also compare three pages with the viewer's text
 *
 * Environment:
 *   BOOKS_KEEP_RAW=1   cache the parsed OCR, so the cleaner can be re-run without a download
 *   BOOKS_RAW_DIR      where that cache goes
 *   BOOKS_MIN_FREE_MB  stop before a book when the disk has less free (default 350)
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";

const UA = "ghana-commons-research/1.0";
const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "public", "books");
const MANIFEST = path.join(ROOT, "data", "readable-books.json");
const UNREADABLE = path.join(ROOT, "data", "unreadable-books.json");
const RAW_DIR = process.env.BOOKS_RAW_DIR ?? path.join(os.tmpdir(), "ghana-commons-books");
const KEEP_RAW = process.env.BOOKS_KEEP_RAW === "1";
const MIN_FREE_MB = Number(process.env.BOOKS_MIN_FREE_MB ?? 350);
const MAX_BOOK_BYTES = 4_000_000;
const PART_MAX = 60_000;
const PART_TARGET = 45_000;

/** Books that are left out, with the reason the site gives its readers. */
const EXCLUDED: Record<string, string> = {
  "wri-field-akim-kotoku": "Published in 1948 and still in copyright.",
  "wri-westermann-ewe-grammatik": "Diedrich Westermann died in 1956, so the book stays in copyright until the end of 2026.",
  "wri-cardinall-natives-northern-territories": "A. W. Cardinall died in 1956, so the book stays in copyright until the end of 2026.",
  "wri-macdonald-gold-coast": "We could not establish when George Macdonald died, so we cannot confirm the book is out of copyright.",
  "wri-kemp-nine-years": "We could not establish when Dennis Kemp died, so we cannot confirm the book is out of copyright.",
  "wri-hodgson-siege-of-kumassi": "We could not establish when Lady Hodgson died, so we cannot confirm the book is out of copyright.",
  "wri-biss-relief-of-kumasi": "We could not establish when Harold Biss died, so we cannot confirm the book is out of copyright.",
  "wri-barker-west-african-folk-tales":
    "W. H. Barker died in 1929, but we could not establish when his co-author Cecilia Sinclair died, so we cannot confirm the book is out of copyright.",
  "wri-claridge-history": "We could not establish when W. Walton Claridge died, so we cannot confirm the book is out of copyright.",
};

/** Death years that had to be looked up, with the source. Recorded on the manifest entry as `rights`. */
const RIGHTS: Record<string, string> = {
  "wri-fuller-vanished-dynasty": "Sir Francis Fuller died in 1944 (https://en.wikipedia.org/wiki/Francis_Charles_Fuller).",
  "wri-armitage-ashanti-campaign":
    "C. H. Armitage died in 1933 and A. F. Montanaro in 1914 (https://www.cambridge.org/core/books/the-ashanti-campaign-of-1900/51001BCD246F0DCE4037D583CFA858D0).",
  "wri-fisch-nord-togo": "Rudolf Fisch died in 1946 (https://hls-dhs-dss.ch/articles/019721).",
};

const LENDING_ONLY: Record<string, string> = {
  "Borrow online": "The Internet Archive lends this scan to one reader at a time, so its text cannot be reproduced here.",
  "Library only": "The Internet Archive does not make this scan free to read, so its text cannot be reproduced here.",
};

/** The most wanted books are fetched first. */
const PRIORITY = [
  "wri-reindorf-history",
  "wri-sarbah-fanti-laws",
  "wri-casely-hayford-institutions",
  "wri-casely-hayford-ethiopia-unbound",
  "wri-rattray-ashanti",
  "wri-rattray-law-constitution",
  "wri-rattray-folk-tales",
  "wri-bowdich-mission",
  "wri-horton-west-african-countries",
  "wri-cruickshank-eighteen-years",
];

/**
 * Per-book corrections: where the automatic choice of first or last page is wrong,
 * and where the scan itself has leaves out of order (`move`: leaves from–to are read before leaf `before`).
 */
const OVERRIDES: Record<string, { start?: number; end?: number; move?: [number, number, number][] }> = {
  // the scan is the 1969 Edinburgh reprint; n34 is Horton's own title page, after the modern introduction
  "wri-horton-west-african-countries": { start: 34 },
  // a 1970 photographic reprint of the 1890 edition: n6 and n7 are the reprinter's title page and notice
  "wri-ellis-ewe-speaking": { start: 8 },
  // contents pages iv to vii were scanned after page 11 (pages 1 and 12 to 15 are missing from the scan altogether)
  "wri-cruickshank-eighteen-years": { move: [[20, 23, 10]] },
};

// ───────────────────────────── types ─────────────────────────────

interface Line {
  t: string;
  x0: number;
  x1: number;
  top: number;
  bot: number;
}
interface RawPage {
  leaf: number; // scandata leafNum, from the PAGE param
  w: number;
  h: number;
  paras: Line[][];
}
interface PageMeta {
  num: string | null;
  type: string | null;
}
interface WorkPara {
  lines: Line[];
  text: string;
  note: boolean;
  heading: boolean;
}
interface OutPara {
  t: string;
  h?: 1;
  b?: [number, number, string | null][];
}
/** A plate, map or other picture, shown by the reader from the scan of leaf `f`. */
interface Figure {
  f: number;
  w: number;
  h: number;
  c?: string;
  part?: true; // a page of text with a picture set in it
}
interface Writing {
  id: string;
  title: string;
  author: string;
  year: number;
  access: string;
  url: string;
}
interface ManifestPart {
  file: string;
  title: string | null;
  chars: number;
  firstLeaf: number;
}
interface ManifestBook {
  id: string;
  identifier: string;
  lang: string;
  edition?: string;
  rights?: string;
  chars: number;
  leaves: number;
  figures: number;
  longS?: true; // printed with the long s, which the script has restored to s
  parts: ManifestPart[];
}

// ───────────────────────────── network ─────────────────────────────

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** `ms` bounds the whole exchange, body included, so a stalled connection cannot hang the run. */
async function get(url: string, tries = 3, ms = 60_000): Promise<Response> {
  let lastErr: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(ms) });
      if (res.ok) return res;
      lastErr = new Error(`${res.status} ${url}`);
      if (res.status === 404) break;
    } catch (err) {
      lastErr = err;
    }
    await sleep(1500 * (i + 1));
  }
  throw lastErr;
}

function freeMb(): number {
  const s = fs.statfsSync(ROOT);
  return (Number(s.bavail) * Number(s.bsize)) / 1e6;
}

// ───────────────────────────── OCR parsing ─────────────────────────────

function decodeEntities(s: string): string {
  if (!s.includes("&")) return s;
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

interface Word {
  t: string;
  l: number;
  b: number;
  r: number;
  tp: number;
}

/**
 * Side-notes printed in the margin come out of the OCR glued to the line beside them.
 * Where the page is a justified block, words lying wholly outside it are dropped.
 */
function dropMarginalia(paras: Word[][][], w: number) {
  const long = paras.flat().filter((ws) => ws.length >= 6);
  if (long.length < 8) return;
  const edge = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.floor(p * (xs.length - 1))];
  const tol = 0.015 * w;
  const left = edge(long.map((ws) => Math.min(...ws.map((x) => x.l))), 0.25);
  const right = edge(long.map((ws) => Math.max(...ws.map((x) => x.r))), 0.75);
  // only trust an edge that most lines actually reach
  const flushLeft = long.filter((ws) => Math.abs(Math.min(...ws.map((x) => x.l)) - left) < 0.02 * w).length >= 0.4 * long.length;
  const flushRight = long.filter((ws) => Math.abs(Math.max(...ws.map((x) => x.r)) - right) < tol).length >= 0.5 * long.length;
  for (const para of paras)
    for (let i = 0; i < para.length; i++)
      para[i] = para[i].filter((x) => !((flushRight && x.l > right + tol) || (flushLeft && x.r < left - 2 * tol)));
}

function parseObject(block: string): RawPage {
  const head = block.slice(0, block.indexOf(">") + 1);
  const w = Number(/width="(\d+)"/.exec(head)?.[1] ?? 0);
  const h = Number(/height="(\d+)"/.exec(head)?.[1] ?? 0);
  const pageParam = /<PARAM name="PAGE" value="[^"]*?_(\d+)\.djvu"/.exec(block);
  const leaf = pageParam ? Number(pageParam[1]) : -1;
  const wordParas: Word[][][] = [];
  let para: Word[][] | null = null;
  let words: Word[] | null = null;
  const re = /<(\/?)(PARAGRAPH|LINE)>|<WORD coords="([^"]+)"[^>]*>([^<]*)<\/WORD>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(block))) {
    if (m[2] === "PARAGRAPH") {
      if (m[1]) {
        if (para && para.length) wordParas.push(para);
        para = null;
      } else para = [];
    } else if (m[2] === "LINE") {
      if (!m[1]) words = [];
      else if (words) {
        const ws = words.filter((x) => x.t);
        if (ws.length) (para ??= []).push(ws);
        words = null;
      }
    } else if (words) {
      const c = m[3].split(",").map(Number);
      words.push({ t: decodeEntities(m[4]).trim(), l: c[0], b: c[1], r: c[2], tp: c[3] });
    }
  }
  if (para && para.length) wordParas.push(para);
  dropMarginalia(wordParas, w);
  const paras: Line[][] = wordParas
    .map((p) =>
      p
        .filter((ws) => ws.length)
        .map((ws) => ({
          t: ws.map((x) => x.t).join(" "),
          x0: Math.min(...ws.map((x) => x.l)),
          x1: Math.max(...ws.map((x) => x.r)),
          top: Math.min(...ws.map((x) => x.tp)),
          bot: Math.max(...ws.map((x) => x.b)),
        })),
    )
    .filter((p) => p.length);
  return { leaf, w, h, paras };
}

/** Streams the OCR file page by page; the file itself never touches the disk. */
async function streamDjvuXml(url: string): Promise<RawPage[]> {
  const res = await get(url, 3, 600_000);
  const pages: RawPage[] = [];
  const decoder = new TextDecoder("utf-8");
  let buf = "";
  const drain = () => {
    for (;;) {
      const a = buf.indexOf("<OBJECT");
      if (a < 0) {
        buf = buf.slice(-16);
        return;
      }
      const z = buf.indexOf("</OBJECT>", a);
      if (z < 0) {
        buf = buf.slice(a);
        return;
      }
      pages.push(parseObject(buf.slice(a, z)));
      buf = buf.slice(z + 9);
    }
  };
  for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
    buf += decoder.decode(chunk, { stream: true });
    drain();
  }
  buf += decoder.decode();
  drain();
  return pages;
}

async function loadPages(identifier: string, url: string): Promise<RawPage[]> {
  const dir = path.join(RAW_DIR, identifier);
  const cache = path.join(dir, "pages.json.gz");
  if (fs.existsSync(cache)) {
    const rows = JSON.parse(zlib.gunzipSync(fs.readFileSync(cache)).toString("utf8")) as [
      number,
      number,
      number,
      [string, number, number, number, number][][],
    ][];
    return rows.map(([leaf, w, h, paras]) => ({
      leaf,
      w,
      h,
      paras: paras.map((p) => p.map(([t, x0, x1, top, bot]) => ({ t, x0, x1, top, bot }))),
    }));
  }
  const pages = await streamDjvuXml(url).catch(async (err) => {
    console.warn(`  ! text layer download broke off (${(err as Error).message}); trying once more`);
    await sleep(5000);
    return streamDjvuXml(url);
  });
  if (!KEEP_RAW) return pages;
  fs.mkdirSync(dir, { recursive: true });
  const rows = pages.map((p) => [p.leaf, p.w, p.h, p.paras.map((q) => q.map((l) => [l.t, l.x0, l.x1, l.top, l.bot]))]);
  fs.writeFileSync(cache, zlib.gzipSync(JSON.stringify(rows)));
  return pages;
}

// ───────────────────────────── pictures ─────────────────────────────

interface Ink {
  ink: number; // share of the region darker than the paper
  rows: number; // share of the page height, within the region, whose rows carry ink
  sd: number; // standard deviation of grey levels
}
type Probe = (n: number, y0: number, y1: number) => Promise<Ink | null>;

/**
 * Looks at the archive's 120 px rendition of a leaf to tell a picture from blank paper.
 * The image is decoded in memory and never written to disk.
 */
async function makeProbe(identifier: string): Promise<Probe | null> {
  let sharp: ((input: Buffer) => { greyscale(): { raw(): { toBuffer(o: { resolveWithObject: true }): Promise<{ data: Buffer; info: { width: number; height: number } }> } } }) | null = null;
  try {
    sharp = ((await import("sharp")) as unknown as { default: typeof sharp }).default;
  } catch {
    console.warn("  ! sharp is not installed, so plates and maps cannot be told from blank leaves; no figures written");
    return null;
  }
  const cache = new Map<number, { data: Buffer; W: number; H: number } | null>();
  return async (n, y0, y1) => {
    if (!cache.has(n)) {
      try {
        const res = await get(`https://archive.org/download/${identifier}/page/n${n}_w120.jpg`, 2, 30_000);
        const { data, info } = await sharp!(Buffer.from(await res.arrayBuffer())).greyscale().raw().toBuffer({ resolveWithObject: true });
        cache.set(n, { data, W: info.width, H: info.height });
      } catch {
        cache.set(n, null);
      }
      await sleep(120);
    }
    const img = cache.get(n);
    if (!img) return null;
    const { data, W, H } = img;
    // the outer 15% is left out: the shadow of the gutter falls there
    const xa = Math.round(0.15 * W);
    const xb = Math.round(0.85 * W);
    const all: number[] = [];
    for (let y = Math.round(0.06 * H); y < Math.round(0.94 * H); y++) for (let x = xa; x < xb; x++) all.push(data[y * W + x]);
    const paper = pct(all, 0.85);
    const ya = Math.round(y0 * H);
    const yb = Math.max(ya + 1, Math.round(y1 * H));
    let ink = 0;
    let rows = 0;
    let sum = 0;
    let sq = 0;
    for (let y = ya; y < yb; y++) {
      let rowInk = 0;
      for (let x = xa; x < xb; x++) {
        const v = data[y * W + x];
        sum += v;
        sq += v * v;
        if (v < paper - 30) rowInk++;
      }
      ink += rowInk;
      if (rowInk >= 0.1 * (xb - xa)) rows++;
    }
    const count = (yb - ya) * (xb - xa);
    return { ink: ink / count, rows: rows / H, sd: Math.sqrt(Math.max(0, sq / count - (sum / count) ** 2)) };
  };
}
const isPicture = (s: Ink | null) => !!s && s.ink >= 0.04 && s.rows >= 0.1;

// ───────────────────────────── text helpers ─────────────────────────────

const median = (xs: number[]): number => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const pct = (xs: number[], p: number): number => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * s.length)))];
};
const countLetters = (s: string) => (s.match(/\p{L}/gu) ?? []).length;
const upperRatio = (s: string) => {
  const letters = s.match(/\p{L}/gu) ?? [];
  if (!letters.length) return 0;
  return letters.filter((c) => c !== c.toLowerCase()).length / letters.length;
};

function cleanLine(t: string): string {
  return t
    .normalize("NFC")
    .replace(/ſ/g, "s")
    .replace(/[\u00AD\u200B-\u200F\uFEFF]/g, "")
    .replace(/[\u0000-\u001f]/g, " ")
    .replace(/\^/g, "")
    .replace(/(^|\s)[■□▪●•♦✓►◄▼▲¦|\\_~™]+(?=\s|$)/gu, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function isNoiseLine(t: string): boolean {
  const compact = t.replace(/\s/g, "");
  const alnum = (compact.match(/[\p{L}\d]/gu) ?? []).length;
  if (alnum === 0) return true;
  if (/^digiti[sz]ed\s+by\b/i.test(t) || /^Digitized\b.{0,12}$/i.test(t)) return true;
  if (t.length <= 32 && /goo?g[l1i]?[ec]|goo[gq]k|[vl]jooq|oogle|by ?goo/i.test(t)) return true; // the watermark, misread
  if (compact.length <= 3 && !/^[\p{L}\d]+[.,;:!?)]?$/u.test(compact)) return true;
  if (alnum / compact.length < 0.5) return true;
  const toks = t.split(" ");
  if (toks.length >= 4) {
    const tiny = toks.filter((x) => (x.match(/[\p{L}\d]/gu) ?? []).length <= 1).length;
    if (tiny / toks.length > 0.7) return true;
  }
  return false;
}

const ONE_LETTER_WORDS = new Set(["a", "i", "o", "à", "y", "é", "è"]);
function wordlikeRatio(text: string): number {
  const toks = text.split(/\s+/).filter(Boolean);
  if (!toks.length) return 0;
  let good = 0;
  for (const tok of toks) {
    const core = tok.replace(/^[("'“‘«\[]+|[)"'”’».,;:!?\]]+$/g, "");
    if (/^\p{L}[\p{L}'’\-]+$/u.test(core) && /[aeiouyäöüéèêàâîôûɔɛAEIOUYÄÖÜ]/u.test(core)) good++;
    else if (core.length === 1 && ONE_LETTER_WORDS.has(core.toLowerCase())) good++;
  }
  return good / toks.length;
}

const isPageNumber = (s: string): boolean =>
  /^[\[(\-—–.•*\s]*(\d{1,4}|[ivxlc]{1,8}|[IVXLC]{1,8})[\])\-—–.•*\s]*$/.test(s) ||
  (/^[\dIlOoSZ]{1,4}$/.test(s) && /\d/.test(s));

const isSignatureMark = (s: string): boolean =>
  /^(VOL\.? ?[IVX]+\.? ?)?[A-Z]{1,2}( ?\d{1,2})?\.?$/.test(s) || /^\d{1,2} ?[A-Z]$/.test(s) || /^[a-z] ?\d?$/.test(s);

const stripEdgeNumbers = (s: string): string =>
  s
    .replace(/^[\[(]?(\d{1,4}|[ivxlc]{1,7})[\])]?[\s.,]+/i, "")
    .replace(/[\s.,]+[\[(]?(\d{1,4}|[ivxlc]{1,7})[\])]?\.?$/i, "")
    .trim();

const hasEdgeNumber = (s: string): boolean =>
  /^\d{1,4}\s+\S/.test(s) || /\S\s+\d{1,4}\.?$/.test(s) || /\S\s+[ivxlc]{1,7}\.?$/.test(s) || /\S\s+[IVXLC]{1,7}\.?$/.test(s);

/** What a running header says once page and chapter numbers are taken out. */
const headerKey = (s: string): string =>
  s
    .toLowerCase()
    .split(" ")
    .filter((tok) => !/^[\[(]?(\d+|[ivxl|1!]+)[\])]?[.,:]?$/.test(tok))
    .join("")
    .replace(/[^\p{L}]/gu, "");

function similar(a: string, b: string): boolean {
  if (a.length < 4 || b.length < 4) return false;
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 0.3 * Math.max(a.length, b.length)) return false;
  const grams = (s: string) => {
    const m = new Map<string, number>();
    for (let i = 0; i < s.length - 1; i++) m.set(s.slice(i, i + 2), (m.get(s.slice(i, i + 2)) ?? 0) + 1);
    return m;
  };
  const ga = grams(a);
  const gb = grams(b);
  let hit = 0;
  for (const [g, n] of ga) hit += Math.min(n, gb.get(g) ?? 0);
  return (2 * hit) / (a.length - 1 + b.length - 1) >= 0.75;
}

const SENTENCE_END = /[.!?]["'”’»)\]]*$/;
const endsHyphen = (s: string) => /[\p{L}][-‐¬=]$/u.test(s);
const startsLower = (s: string) => /^[("'“‘]?\p{Ll}/u.test(s);
const KEEP_HYPHEN_BEFORE = /^(and|or|und|oder|bis|et|ou)\b/i;

/** Joins two pieces of running text that were split at a line or page end. */
function joinText(a: string, b: string): { text: string; at: number } {
  if (!a) return { text: b, at: 0 };
  if (endsHyphen(a)) {
    if (startsLower(b) && !KEEP_HYPHEN_BEFORE.test(b)) {
      const base = a.slice(0, -1);
      return { text: base + b, at: base.length };
    }
    if (!KEEP_HYPHEN_BEFORE.test(b)) {
      const base = a.replace(/[‐¬=]$/, "-");
      return { text: base + b, at: base.length };
    }
  }
  if (/—$/.test(a)) return { text: a + b, at: a.length };
  return { text: `${a} ${b}`, at: a.length + 1 };
}

function joinLines(lines: Line[]): string {
  let out = "";
  for (const l of lines) out = joinText(out, l.t).text;
  return out;
}

let repairsShown = 0;
function finishText(t: string, lx: Lexicon): string {
  const before = t
    .replace(/(\s*\.){4,}\s*/g, " … ")
    .replace(/(?:\s+[-_.•]+){3,}[._]*\s*(?=\S*\d+\S*$)/g, " … ") // the leaders of a contents line
    .replace(/(\s*…){2,}/g, " …");
  let s = repairText(before, lx);
  if (process.env.BOOKS_SHOW_REPAIRS && s !== before && repairsShown < Number(process.env.BOOKS_SHOW_REPAIRS)) {
    repairsShown++;
    console.log(`  repair - ${before.slice(0, 400)}\n  repair + ${s.slice(0, 400)}`);
  }
  if (lx.lang !== "fr") s = s.replace(/\s+([,;:!?])/g, "$1");
  s = s.replace(/(?<=[\p{L}\d)])\s+\.(?=\s|$)/gu, ".");
  return s.replace(/\s+/g, " ").trim();
}

// ───────────────────────────── OCR debris ─────────────────────────────

/** Marks that are never part of a text, and what the OCR most often meant by them inside a word. */
const NEVER_TEXT = /[■□▪●•♦✓▼▲►◄®©™€¥¢¬¦¤]/u;
const ODD_ASCII = /[|_~#@{}\\<>^]/;
const SUSPECT = /[■□▪●•♦✓▼▲►◄®©™€¥¢¬¦¤|_~#@{}\\<>^$+\[\]]/u;
const READ_AS: Record<string, string[]> = {
  "€": ["e", "c"],
  "®": ["o", "e", "a"],
  "©": ["o", "c", "e"],
  "¢": ["c", "e"],
  "¥": ["y", "v"],
  "▼": ["v", "y", "w"],
  "}": ["y", "j", "l", "i"],
  "{": ["f", "t", "l", "i"],
  "|": ["l", "i", "I"],
  "\\": ["l", "i"],
  "]": ["l", "j", "i"],
  "[": ["l", "t", "i", "c"],
  $: ["s"],
  "@": ["a", "o", "e"],
  "#": ["h"],
  "<": ["c", "e"],
  ">": ["y"],
  "+": ["t"],
};
const LONG_S_MARKERS = new Set(
  "fome thefe moft alfo fuch firft thofe becaufe muft fhall fhould againft himfelf coaft houfe fmall feveral fays faid fame fide fea".split(" "),
);

let systemWords: Set<string> | null = null;
function englishWords(): Set<string> {
  if (systemWords) return systemWords;
  systemWords = new Set();
  for (const file of ["/usr/share/dict/words", "/usr/share/dict/web2"]) {
    try {
      for (const w of fs.readFileSync(file, "utf8").split("\n")) if (w) systemWords.add(w.toLowerCase());
      break;
    } catch {
      /* no word list on this machine: repairs then rest on the book's own vocabulary */
    }
  }
  return systemWords;
}

/** A word the system list knows, allowing for the endings it leaves out. */
function inDictionary(word: string): boolean {
  const d = englishWords();
  const k = word.toLowerCase().replace(/[’']s$/, "");
  if (k.length < 2) return k === "a" || k === "i" || k === "o";
  if (d.has(k)) return true;
  const tries: string[] = [];
  if (k.endsWith("ies")) tries.push(`${k.slice(0, -3)}y`);
  if (k.endsWith("ied")) tries.push(`${k.slice(0, -3)}y`);
  if (k.endsWith("es")) tries.push(k.slice(0, -2));
  if (k.endsWith("s")) tries.push(k.slice(0, -1));
  if (k.endsWith("ed")) tries.push(k.slice(0, -2), k.slice(0, -1), k.slice(0, -3));
  if (k.endsWith("'d") || k.endsWith("’d")) tries.push(`${k.slice(0, -2)}e`, k.slice(0, -2));
  if (k.endsWith("ing")) tries.push(k.slice(0, -3), `${k.slice(0, -3)}e`, k.slice(0, -4));
  if (k.endsWith("ly")) tries.push(k.slice(0, -2));
  if (k.endsWith("er")) tries.push(k.slice(0, -2), k.slice(0, -1));
  if (k.endsWith("est")) tries.push(k.slice(0, -3), k.slice(0, -2));
  return tries.some((t) => t.length >= 2 && d.has(t));
}

interface Lexicon {
  lang: string;
  counts: Map<string, number>; // every plain word of the book, lower case
  longS: boolean; // printed with the long s, which the OCR reads as f
}

function buildLexicon(texts: string[], lang: string): Lexicon {
  const counts = new Map<string, number>();
  let markers = 0;
  let total = 0;
  for (const t of texts)
    for (const w of t.toLowerCase().match(/\p{L}+/gu) ?? []) {
      counts.set(w, (counts.get(w) ?? 0) + 1);
      total++;
      if (LONG_S_MARKERS.has(w) && !["fame", "fide", "fea"].includes(w)) markers++;
    }
  return { lang, counts, longS: lang === "en" && markers >= 25 && markers / Math.max(1, total) > 1 / 3000 };
}

/** Known either to the dictionary (English books) or as a word this book uses again and again. */
function known(word: string, lx: Lexicon): boolean {
  const k = word.toLowerCase();
  if (!/^\p{L}+(?:[’']\p{L}+)?$/u.test(k)) return false;
  if (lx.lang === "en" && inDictionary(k)) return true;
  return !lx.longS && (lx.counts.get(k) ?? 0) >= 3;
}

/** "fome" → "some", "coafl" → "coast": only where the word as read is not a word and the swap makes one. */
/**
 * How often each word occurs in the English books already written by this script that were
 * not printed with the long s. It ranks the readings of a long-s word: "fineft" is "finest", not "sinest".
 */
let corpus: Map<string, number> | null = null;
let corpusFor = ""; // the book being written, whose own earlier output must not count
function corpusCounts(): Map<string, number> {
  if (corpus) return corpus;
  corpus = new Map();
  let books: { id: string; lang: string; longS?: true; parts: { file: string }[] }[] = [];
  try {
    books = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  } catch {
    return corpus;
  }
  for (const book of books) {
    // books of the long-s era are left out, repaired or not, so that their leftovers cannot vouch for themselves
    if (book.lang !== "en" || book.longS || book.id === corpusFor) continue;
    const counts = new Map<string, number>();
    try {
      for (const part of book.parts) {
        const { paras } = JSON.parse(fs.readFileSync(path.join(OUT_DIR, book.id, part.file), "utf8")) as { paras: { t?: string }[] };
        for (const q of paras) for (const w of (q.t ?? "").toLowerCase().match(/\p{L}+/gu) ?? []) counts.set(w, (counts.get(w) ?? 0) + 1);
      }
    } catch {
      continue;
    }
    if ((counts.get("thefe") ?? 0) + (counts.get("fome") ?? 0) + (counts.get("fuch") ?? 0) + (counts.get("moft") ?? 0) >= 8) continue;
    for (const [w, c] of counts) corpus.set(w, (corpus.get(w) ?? 0) + c);
  }
  return corpus;
}

/** Real words that, in a book printed with the long s, are nearly always the s-word misread. */
const LONG_S_TWINS: Record<string, string> = {
  fo: "so", fay: "say", fays: "says", faying: "saying", fee: "see", fees: "sees", feen: "seen", fet: "set", fets: "sets", fent: "sent",
  loft: "lost", reft: "rest", weft: "west", fea: "sea", feas: "seas", fide: "side", fides: "sides", felf: "self", foon: "soon",
  fooner: "sooner", lefs: "less", fuch: "such", alfo: "also", fince: "since", ufe: "use", ufed: "used",
};
const longSMemo = new Map<string, string>();
function restoreLongS(word: string): string {
  const hit = longSMemo.get(word);
  if (hit !== undefined) return hit;
  const out = swapLongS(word);
  longSMemo.set(word, out);
  return out;
}
/** "fome" → "some", "coafl" → "coast", "prejent" → "present": only where the word as read is not a word and the swap makes one. */
function swapLongS(word: string): string {
  if (!/[fj]/.test(word.slice(0, -1))) return word;
  if (LONG_S_TWINS[word]) return LONG_S_TWINS[word];
  const freq = corpusCounts();
  const seen = (w: string) => freq.get(w.toLowerCase()) ?? 0;
  const own = seen(word);
  // a dictionary word is left alone unless the other books never use it and use its s-reading all the time ("reft")
  const validAsRead = inDictionary(word);
  if (validAsRead && (own >= 3 || freq.size < 20_000)) return word;
  const bases = new Set([word, word.replace(/fl(?=\p{L})/gu, "st").replace(/fl$/u, "st"), word.replace(/fli/g, "shi"), word.replace(/fh/g, "sh")]);
  let best = word;
  let bestScore = 0;
  for (const base of bases) {
    const at: number[] = [];
    for (let i = 0; i < base.length - 1; i++) if (base[i] === "f" || base[i] === "j") at.push(i);
    if (at.length > 6) continue;
    for (let mask = (1 << at.length) - 1; mask >= (base === word ? 1 : 0); mask--) {
      const chars = [...base];
      let swaps = 0;
      at.forEach((pos, bit) => {
        if (mask & (1 << bit)) {
          chars[pos] = "s";
          swaps++;
        }
      });
      const cand = chars.join("");
      const n = seen(cand);
      if (validAsRead) {
        if (n < 20) continue;
      } else if (own >= 3) {
        // the other books do print the word as read (a name, or their own misreadings): only overwhelming odds change it
        if (n < 50 * own) continue;
      } else if (!(inDictionary(cand) || n >= 5)) continue;
      // commonness decides; with nothing to go on, the fuller swap, since the long s is far commoner than f
      const score = 1 + Math.log2(1 + n) * 10 + swaps * 0.1;
      if (score > bestScore) {
        bestScore = score;
        best = cand;
      }
    }
  }
  return best;
}

/** Repairs one space-delimited token; returns "" when it is nothing but debris. */
function repairToken(tok: string, lx: Lexicon): string {
  if (lx.lang !== "fr" && /[«»].*[«»]/.test(tok)) return ""; // what the OCR makes of a smudge
  if (!/[\p{L}\d]/u.test(tok)) {
    // punctuation standing alone is kept, stray symbols are not
    // ("=", "+", "<" and ">" on their own are signs the grammars and word lists use)
    return NEVER_TEXT.test(tok) || /[|_~#@{}\\^]/.test(tok) ? "" : tok;
  }
  let t = tok.replace(/(\d)[\\|\]](?=st\b|nd\b|rd\b|th\b|\d)/g, "$11").replace(/(\p{L})\}['’]/gu, "$1}");
  if (SUSPECT.test(t)) {
    const lead = /^[("“‘'\[]*/.exec(t)![0];
    const trail = /[)"”’'\].,;:!?]*$/.exec(t.slice(lead.length))![0];
    let core = t.slice(lead.length, t.length - trail.length);
    for (let guard = 0; guard < 4 && SUSPECT.test(core); guard++) {
      const i = core.search(SUSPECT);
      const ch = core[i];
      const inside = i > 0 && i < core.length - 1 && /\p{L}/u.test(core[i - 1]) && /\p{L}/u.test(core[i + 1]);
      const junk = NEVER_TEXT.test(ch) || ODD_ASCII.test(ch);
      if (!junk && !inside) break; // "[sic]", "a + b", "$5" are ordinary
      // in a long-s book a brace is most often the long s itself
      const options = [...(lx.longS && ch === "{" ? ["s"] : []), ...(READ_AS[ch] ?? []), ""];
      if (NEVER_TEXT.test(ch) && !READ_AS[ch]) options.push(..."abcdefghijklmnopqrstuvwxyz");
      let best: string | null = null;
      let bestScore = 0;
      for (const o of options) {
        const cand = core.slice(0, i) + o + core.slice(i + 1);
        const plain = cand.replace(/-/g, "");
        if (!/^\p{L}+(?:[’']\p{L}+)?$/u.test(plain)) continue;
        const whole = known(plain, lx);
        const parts = cand.split("-").every((x) => known(x, lx));
        if (!whole && !parts) continue;
        const score = 1 + (lx.counts.get(plain.toLowerCase()) ?? 0) + (o === options[0] ? 0.5 : 0);
        if (score > bestScore) {
          bestScore = score;
          best = parts ? cand : plain;
        }
      }
      if (best !== null) core = best;
      else if (junk) {
        // no reading makes a known word: keep the likeliest letter inside a word, drop a mark at its edge
        const afterLetters = i > 1 && /^\p{L}+$/u.test(core.slice(0, i));
        const guess = "}€®©¢".includes(ch) && afterLetters && (i < core.length - 1 ? /\p{L}/u.test(core[i + 1]) : ch === "}") ? READ_AS[ch][0] : "";
        core = core.slice(0, i) + guess + core.slice(i + 1);
      } else break;
    }
    t = lead + core + trail;
  }
  // a line-end hyphen the join left behind: "infor-mation"
  const hy = /^([("“‘']*)(\p{L}{2,})-(\p{Ll}{2,})([)"”’'.,;:!?]*)$/u.exec(t);
  if (hy && !known(hy[2], lx) && !known(hy[3], lx) && known(hy[2] + hy[3], lx)) t = hy[1] + hy[2] + hy[3] + hy[4];
  if (lx.longS) t = t.replace(/\p{L}+/gu, (w) => (/[fj]/.test(w) ? restoreLongS(w) : w));
  return /[\p{L}\d]/u.test(t) ? t : "";
}

/** Share of a text's words (three letters and up) that are known words. */
function knownShare(text: string, lx: Lexicon): number {
  const words = text.match(/\p{L}{3,}/gu) ?? [];
  return words.length ? words.filter((w) => known(w, lx)).length / words.length : 0;
}

/** True for a paragraph that is debris rather than text. */
function isDebris(text: string, lx: Lexicon): boolean {
  const solid = text.replace(/\s/g, "");
  if (!solid) return true;
  const letters = countLetters(solid);
  const digits = (solid.match(/\d/g) ?? []).length;
  if ((letters + digits) / solid.length < 0.5) return true;
  const odd = (solid.match(/[■□▪●•♦✓▼▲►◄®©™€¥¢¬¦¤|_~#@{}\\<>^«»]/gu) ?? []).length;
  if (odd / solid.length > 0.2 || (odd && solid.length <= 12)) return true;
  if (text.length <= 120 && odd >= 1 && (solid.length - letters - digits) / solid.length > 0.3) return true;
  if (text.length <= 90 && odd >= 2) {
    const words = text.match(/\p{L}{2,}/gu) ?? [];
    if (words.length >= 2 && words.filter((w) => known(w, lx)).length / words.length <= 0.34) return true;
  }
  return false;
}

function repairText(text: string, lx: Lexicon): string {
  if (isDebris(text, lx)) return "";
  let s = text
    .replace(/(\p{L}{2,})[=¬] ?(\p{Ll}{2,})/gu, (m, a: string, b: string) => (known(a + b, lx) && !(known(a, lx) && known(b, lx)) ? a + b : m))
    .replace(/(\p{L}{2,})- (\p{Ll}{2,})/gu, (m, a: string, b: string) =>
      !KEEP_HYPHEN_BEFORE.test(b) && known(a + b, lx) && !(known(a, lx) && known(b, lx)) ? a + b : m,
    );
  s = s
    .split(" ")
    .map((tok) => (SUSPECT.test(tok) || lx.longS || /\p{L}-\p{Ll}/u.test(tok) || !/[\p{L}\d]/u.test(tok) ? repairToken(tok, lx) : tok))
    .filter(Boolean)
    .join(" ");
  if (lx.longS) s = s.replace(/\b([Tt]he|very|at the|of the) fame\b/g, "$1 same");
  return s;
}

// ───────────────────────────── headings ─────────────────────────────

const KW =
  "CHAPTER|CHAP|LETTER|BOOK|PART|SECTION|LECTURE|KAPITEL|CAPITEL|ABSCHNITT|TEIL|BUCH|CHAPITRE|LIVRE|PARTIE|APPENDIX|APPENDICE|ANHANG";
const NUMW =
  "[IVXLC]+|\\d{1,3}|FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH|ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|ELEVEN|TWELVE|PREMIER|PREMIÈRE|DEUXIÈME|TROISIÈME|[A-H]";
const RE_NUMBERED = new RegExp(
  `^(${KW})\\.?\\s+((?:THE\\s+)?(?:${NUMW})|(?:NO|N[°o])\\.?\\s*[IVXLC\\d]+)(?![\\p{L}\\d])[\\s.:,;—–-]*(.*)$`,
  "iu",
);
const RE_ORDINAL_FIRST =
  /^((?:ERSTE[SR]?|ZWEITE[SR]?|DRITTE[SR]?|VIERTE[SR]?|FÜNFTE[SR]?|SECHSTE[SR]?|SIEBE?NTE[SR]?|ACHTE[SR]?|NEUNTE[SR]?|ZEHNTE[SR]?|ELFTE[SR]?|ZWÖLFTE[SR]?|PREMIÈRE|DEUXIÈME|TROISIÈME|QUATRIÈME|CINQUIÈME|[IVXLC]+\.|\d{1,2}\.)\s+(?:KAPITEL|CAPITEL|ABSCHNITT|TEIL|BUCH|PARTIE))(?![\p{L}\d])[\s.:,;—–-]*(.*)$/iu;
const RE_SINGLE =
  /^(INTRODUCTION|INTRODUCTORY(?: CHAPTER| REMARKS| NOTE)?|PREFACE|PREFATORY NOTE|AUTHOR'S PREFACE|TRANSLATOR'S PREFACE|EDITOR'S PREFACE|CONTENTS|TABLE OF CONTENTS|INDEX|GENERAL INDEX|GLOSSARY|VOCABULARY|CONCLUSION|CONCLUDING (?:CHAPTER|REMARKS)|POSTSCRIPT|ADVERTISEMENT|DEDICATION|ERRATA|ADDENDA|APPENDIX|APPENDICES|SUPPLEMENT|LIST OF (?:ILLUSTRATIONS|PLATES|MAPS|SUBSCRIBERS)|ILLUSTRATIONS|BIBLIOGRAPHY|VORWORT|VORREDE|EINLEITUNG|INHALT|INHALTS-?VERZEICHNIS|ANHANG|SCHLUSS|SCHLUSSWORT|NACHTRAG|REGISTER|AVANT-PROPOS|PRÉFACE|TABLE DES MATIÈRES|APPENDICE|ÉPILOGUE)(\s+TO\s+THE\s+[\p{L}\s]{3,30})?[\s.:]*$/iu;

const RE_CONTENTS = /^(TABLE OF CONTENTS|CONTENTS|INHALT|INHALTS-?VERZEICHNIS|TABLE DES MATIÈRES)/i;
const RE_KW_REST = new RegExp(`^(${KW})\\.?\\s+(.+)$`, "iu");

const SMALL_WORDS = new Set(
  "a an and as at but by for from in into of on or the to with von und der die das den dem des zu zur zum im am auf aus bei mit de du des le la les et à au aux en un une sur dans chez par pour".split(
    " ",
  ),
);
const ROMAN = new Set<string>();
{
  const ones = ["", "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix"];
  const tens = ["", "x", "xx", "xxx", "xl", "l", "lx", "lxx", "lxxx", "xc"];
  for (const t of tens) for (const o of ones) if (t || o) ROMAN.add(t + o);
}

const VALID_ROMAN = /^(?=.)(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;
function toRoman(n: number): string {
  const t = ["", "X", "XX", "XXX", "XL", "L", "LX", "LXX", "LXXX", "XC"];
  const o = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
  return n > 0 && n < 100 ? t[Math.floor(n / 10)] + o[n % 10] : String(n);
}
function fromRoman(s: string): number {
  const v: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  let n = 0;
  for (let i = 0; i < s.length; i++) n += v[s[i]] < (v[s[i + 1]] ?? 0) ? -v[s[i]] : v[s[i]];
  return n;
}
/** Reads a chapter numeral the OCR has mangled ("Xil", "XX Vm", "{"). */
function lenientRoman(raw: string): string | null {
  const s = raw
    .replace(/[.\s,:;]/g, "")
    .replace(/[l1|!i{}\[\]JT]/g, "I")
    .replace(/m/g, "III")
    .replace(/[nu]/g, "II")
    .toUpperCase();
  if (!/^[IVXLC]{1,8}$/.test(s)) return null;
  if (VALID_ROMAN.test(s)) return s;
  const noL = s.replace(/L/g, "I");
  return VALID_ROMAN.test(noL) ? noL : null;
}
function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Turns an all-capitals heading into reading case, keeping the wording. */
function headingCase(s: string): string {
  const t = s.replace(/\s+/g, " ").replace(/[\s.:,;—–-]+$/, "").trim();
  if (upperRatio(t) < 0.6) return t;
  const words = t.toLowerCase().split(" ");
  return words
    .map((w, i) => {
      const bare = w.replace(/[^\p{L}]/gu, "");
      if (ROMAN.has(bare) && (i > 0 || words.length === 1 || bare.length > 1)) return w.toUpperCase();
      if (bare.length === 1 && i > 0 && /^(appendix|appendice|anhang|note|table|plate)$/.test(words[i - 1])) return w.toUpperCase();
      const afterStop = i > 0 && /[.:]$/.test(words[i - 1]);
      if (i > 0 && !afterStop && SMALL_WORDS.has(bare)) return w;
      return w.replace(/\p{L}/u, (c) => c.toUpperCase()).replace(/([-'’])(\p{L})(?=\p{L}{2})/gu, (_, a, b) => a + b.toUpperCase());
    })
    .join(" ");
}

const RE_KW_ARABIC = new RegExp(`^(${KW})\\.?\\s+\\d{1,3}\\.?$`, "i");
function matchHeading(text: string): { label: string; tail: string } | null {
  let t = text.replace(/\s+/g, " ").trim();
  if (t.length > 110) return null;
  // "CHAPTEE III." and "OHAPTER IV.": the keyword misread by a letter
  const kw = /^[\p{L}]{6,8}(?=\.?\s)/u.exec(t)?.[0];
  if (kw && kw.toUpperCase() !== "CHAPTER" && upperRatio(kw) >= 0.8 && editDistance(kw.toUpperCase(), "CHAPTER") <= 1) t = `CHAPTER${t.slice(kw.length)}`;
  // "CHAP. II.] THE HEADMAN. 77" is a running head and "Chapter II … 12" a contents line
  if ((/\p{L}.*[\s.]\d{1,4}\.?$/u.test(t) && !RE_KW_ARABIC.test(t)) || /[\]\[]/.test(t) || /…/.test(t)) return null;
  let m = RE_SINGLE.exec(t);
  if (m) return { label: t, tail: "" };
  const garbled = RE_KW_REST.exec(t);
  if (garbled && garbled[2].length <= 10 && !/^(APPEND|ANHANG)/i.test(garbled[1])) {
    const r = lenientRoman(garbled[2]);
    if (r) return { label: `${garbled[1]} ${r}`, tail: "" };
  }
  m = RE_NUMBERED.exec(t);
  if (m) {
    // "PART OF …", "BOOK A …" and the like are prose, not headings
    if (/^[A-H]$/i.test(m[2]) && !/^APPEND/i.test(m[1])) return null;
    return { label: `${m[1]} ${m[2]}`, tail: m[3] ?? "" };
  }
  m = RE_ORDINAL_FIRST.exec(t);
  if (m) return { label: m[1], tail: m[2] ?? "" };
  return null;
}

function composeHeading(label: string, tail: string): string {
  const a = headingCase(label).replace(/^Chap$/i, "Chapter");
  const b = headingCase(tail);
  const out = b ? `${a.replace(/\.$/, "")}. ${b}` : a;
  return out.length > 96 ? `${out.slice(0, 93).replace(/\s+\S*$/, "")}…` : out;
}

// ───────────────────────────── page cleaning ─────────────────────────────

const BOILERPLATE: RegExp[] = [
  /digital copy of a book that was preserved for generations/i,
  /Google.{0,60}(Book Search|Buchsuche|Recherche de Livres)/i,
  /Usage guidelines|Nutzungsrichtlinien|Consignes d.utilisation/i,
  /Maintain attribution|automated quer/i,
  /original of this book is in the Cornell University Library/i,
  /There are no known copyright restrictions in the United States on the use of the text/i,
];
const LIBRARY_SLIP: RegExp[] = [
  /THIS BOOK IS DUE|DATE STAMPED BELOW|DO NOT REMOVE|CARD FROM THIS POCKET|Library Card Pocket|Library Bureau/i,
  /UNIVERSITY OF CALIFORNIA.{0,60}LIBRARY|SOUTHERN REGIONAL LIBRARY|University of Toronto Library/i,
  /overdue|recall(ed)? after|renewed by (phone|calling)|Interlibrary Loan/i,
];
const AD_TOKENS =
  /\b(8vo|16mo|12mo|crown|demy|fcap|cloth|morocco|half-bound|post free|price|edition|vols?\.|illustrated|illustrations|\d+s\.|\d+d\.|net|gilt|frontispiece|portraits?)(?![\p{L}])/giu;

interface BookStats {
  H: number; // typical body line height, px
  FL: number; // typical full line length, characters
  headerBand: [number | null, number | null]; // top fraction of running headers, even and odd pages
  indents: boolean; // paragraphs open with an indent
  bareNext: number; // next chapter number, in books that head chapters with a bare numeral
  displayTitles: boolean; // chapters open with a title in large type and no "Chapter" line
}
interface CleanPage {
  n: number;
  raw: RawPage;
  lines: Line[]; // after noise removal, in reading order
  paraOf: number[]; // OCR paragraph index of each line
  text: string;
  letters: number;
  wordlike: number;
  left: number;
  right: number;
  marginsKnown: boolean;
  keep: boolean;
  reason?: string;
  header?: string; // the running header that was removed
}

function preparePage(raw: RawPage, n: number): CleanPage {
  const lines: Line[] = [];
  const paraOf: number[] = [];
  raw.paras.forEach((p, pi) => {
    for (const l of p) {
      const t = cleanLine(l.t);
      if (!t || isNoiseLine(t)) continue;
      lines.push({ ...l, t });
      paraOf.push(pi);
    }
  });
  const text = lines.map((l) => l.t).join(" ");
  return {
    n,
    raw,
    lines,
    paraOf,
    text,
    letters: countLetters(text),
    wordlike: wordlikeRatio(text),
    left: 0,
    right: raw.w,
    marginsKnown: false,
    keep: true,
  };
}

function setMargins(p: CleanPage, FL: number) {
  const long = p.lines.filter((l) => l.t.length >= 0.7 * FL);
  if (long.length >= 5) {
    p.left = pct(long.map((l) => l.x0), 0.2);
    p.right = pct(long.map((l) => l.x1), 0.8);
    p.marginsKnown = true;
  } else if (p.lines.length) {
    p.left = Math.min(...p.lines.map((l) => l.x0));
    p.right = Math.max(...p.lines.map((l) => l.x1));
  }
}

function bookStats(pages: CleanPage[]): BookStats {
  const heights: number[] = [];
  const lengths: number[] = [];
  for (const p of pages) {
    if (p.lines.length < 10) continue;
    for (const l of p.lines) {
      if (l.t.length >= 25) heights.push(l.bot - l.top);
      if (l.t.length >= 10) lengths.push(l.t.length);
    }
  }
  return { H: median(heights) || 40, FL: pct(lengths, 0.6) || 60, headerBand: [null, null], indents: true, bareNext: 1, displayTitles: false };
}

function headerCandidate(p: CleanPage, pages: CleanPage[], idx: number, st: BookStats): boolean {
  const l = p.lines[0];
  if (!l) return false;
  const t = l.t;
  if (isPageNumber(t)) return true;
  if (t.length > st.FL) return false;
  const core = stripEdgeNumbers(t);
  const short = t.length <= 0.85 * st.FL;
  const key = headerKey(t);
  let repeated = false;
  for (const d of [-4, -3, -2, -1, 1, 2, 3, 4]) {
    const q = pages[idx + d];
    if (q?.lines[0] && similar(key, headerKey(q.lines[0].t))) {
      repeated = true;
      break;
    }
  }
  if (matchHeading(t) && !repeated) return false;
  if (upperRatio(core) >= 0.6 && countLetters(core) >= 3) return true;
  if (short && repeated) return true;
  if (short && hasEdgeNumber(t) && !SENTENCE_END.test(core) && countLetters(core) >= 3) return true;
  return false;
}

function findHeaderBand(pages: CleanPage[], st: BookStats) {
  const tops: [number[], number[]] = [[], []];
  let full = 0;
  pages.forEach((p, i) => {
    if (p.lines.length < 10) return;
    full++;
    if (headerCandidate(p, pages, i, st)) tops[p.n % 2].push(p.lines[0].top / p.raw.h);
  });
  const all = [...tops[0], ...tops[1]];
  if (all.length < Math.max(8, 0.1 * full)) return;
  st.headerBand = [
    tops[0].length >= 5 ? median(tops[0]) : median(all),
    tops[1].length >= 5 ? median(tops[1]) : median(all),
  ];
}

function stripHeaderFooter(p: CleanPage, pages: CleanPage[], idx: number, st: BookStats) {
  const drop = (i: number) => {
    p.lines.splice(i, 1);
    p.paraOf.splice(i, 1);
  };
  const band = st.headerBand[p.n % 2];
  // stray marks above the header or below the last line (stamps, shelf numbers, signature marks)
  const junk = (l: Line, max: number) => countLetters(l.t) <= 2 && l.t.length <= max && !/^[IVXLC]+\.$/.test(l.t);
  while (p.lines.length > 1 && junk(p.lines[0], 10) && p.lines[0].top / p.raw.h < 0.12 && !isPageNumber(p.lines[0].t)) drop(0);
  while (p.lines.length > 1 && junk(p.lines[p.lines.length - 1], 8) && p.lines[p.lines.length - 1].top / p.raw.h > 0.6 && !isPageNumber(p.lines[p.lines.length - 1].t))
    drop(p.lines.length - 1);
  // running header: the top line, in the band where this book prints its headers
  for (let pass = 0; pass < 3 && p.lines.length > 1; pass++) {
    const l = p.lines[0];
    const inBand = band === null ? isPageNumber(l.t) : Math.abs(l.top / p.raw.h - band) <= 0.03;
    if (!(inBand && headerCandidate(p, pages, idx, st))) break;
    p.header = `${p.header ?? ""} ${l.t}`;
    drop(0);
    // the page number and the title often come out as separate lines on the same row
    while (p.lines.length > 1 && p.lines[0].top < l.bot - 0.3 * st.H && p.lines[0].t.length <= 0.85 * st.FL) drop(0);
    if (!isPageNumber(l.t)) break;
  }
  // a headline that changes from page to page: capitals with the page number beside them
  if (p.lines.length > 4) {
    const l = p.lines[0];
    const core = stripEdgeNumbers(l.t);
    if (l.top / p.raw.h < 0.16 && l.t.length <= 0.85 * st.FL && hasEdgeNumber(l.t) && upperRatio(core) >= 0.7 && countLetters(core) >= 4 && !matchHeading(l.t) && !/^[IVXLC]+\.?$/.test(l.t.split(" ").pop()!)) {
      p.header = `${p.header ?? ""} ${l.t}`;
      drop(0);
    }
  }
  // footer: page number and printer's signature mark
  for (let pass = 0; pass < 2 && p.lines.length > 1; pass++) {
    const i = p.lines.length - 1;
    const l = p.lines[i];
    const ownPara = p.paraOf[i] !== p.paraOf[i - 1];
    const gap = l.top - p.lines[i - 1].bot;
    const low = l.top / p.raw.h > 0.6;
    if (isPageNumber(l.t) && (ownPara || gap > 0.5 * st.H)) drop(i);
    else if (isSignatureMark(l.t) && low && (ownPara || gap > 0.5 * st.H)) drop(i);
    else break;
  }
}

function classifyPage(p: CleanPage, st: BookStats, frontZone: boolean) {
  const t = p.text;
  if (p.letters < 20) return void ((p.keep = false), (p.reason = "blank"));
  if (BOILERPLATE.some((re) => re.test(t))) return void ((p.keep = false), (p.reason = "boilerplate"));
  if (p.letters < 900 && LIBRARY_SLIP.some((re) => re.test(t))) return void ((p.keep = false), (p.reason = "library slip"));
  if (p.wordlike < 0.5 && p.letters < 1500) return void ((p.keep = false), (p.reason = "garbage"));
  if (!frontZone && p.letters < 700 && /^(Fig|Fic|Fie|Pig|I ic|l ie|Plate|Abb)[.,]? ?\d/i.test(t)) {
    return void ((p.keep = false), (p.reason = "plate or stamp"));
  }
  if (p.letters < 450) {
    const first = p.lines[0];
    const topAnchored = first && first.top / p.raw.h < 0.22 && first.t.length >= 0.6 * st.FL;
    const headingLike = p.lines.some((l) => (matchHeading(l.t) && upperRatio(l.t) >= 0.6) || /^[IVXLC]{1,7}\.?$/.test(l.t));
    const longLines = p.lines.filter((l) => l.t.length >= 0.75 * st.FL).length;
    const captionOnly = p.letters < 220 ? !(topAnchored || headingLike) : longLines === 0 && !topAnchored && !headingLike;
    if (frontZone ? p.letters < 220 && p.wordlike < 0.7 : captionOnly) {
      p.keep = false;
      p.reason = "plate or stamp";
    }
  }
}

/** Splits a page into paragraphs, marks footnotes and headings. */
function buildParas(p: CleanPage, st: BookStats, lx: Lexicon, tocPage: boolean): WorkPara[] {
  // 1. group lines by OCR paragraph
  const groups: Line[][] = [];
  p.lines.forEach((l, i) => {
    if (i > 0 && p.paraOf[i] === p.paraOf[i - 1]) groups[groups.length - 1].push(l);
    else groups.push([l]);
  });
  const full = (l: Line) => l.x1 >= p.right - 0.03 * p.raw.w;
  const indented = (l: Line) => l.x0 >= p.left + 0.012 * p.raw.w;
  const lineH = (ls: Line[]) => {
    const hs = ls.filter((l) => l.t.length >= 15).map((l) => l.bot - l.top);
    return hs.length ? median(hs) : null;
  };

  // 2. headings, found line by line so a heading glued to a synopsis is split off
  const paras: WorkPara[] = [];
  for (let gi = 0; gi < groups.length; gi++) {
    const g = groups[gi];
    const first = g[0];
    let hm = g.length <= 6 ? matchHeading(first.t) : null;
    if (tocPage && !(hm && RE_CONTENTS.test(first.t))) hm = null;
    // Oxford style: a bare numeral at the head of a page, then the chapter title in capitals
    // (the numeral opens the page, or follows only the book's title repeated above the first chapter)
    const opensPage = gi === 0 || (gi <= 2 && groups.slice(0, gi).every((x) => x.length <= 2 && upperRatio(joinLines(x)) >= 0.7));
    const bare = opensPage && g.length === 1 && first.t.length <= 8 ? (lenientRoman(first.t.replace(/\.$/, "")) ?? "") : "";
    const bareValue = bare ? fromRoman(bare) : 0;
    // the numeral may be misread, and one may be missed: allow the next few in the sequence
    if (!tocPage && bare && (bareValue === st.bareNext || (VALID_ROMAN.test(first.t.replace(/\.$/, "")) && bareValue > st.bareNext && bareValue <= st.bareNext + 3))) {
      const next = groups[gi + 1];
      const title = next ? joinLines(next) : "";
      const capitals = (l: Line) => upperRatio(l.t) >= 0.7 || (/^\p{Lu}{2,}\b/u.test(l.t) && upperRatio(l.t) >= 0.35);
      // or a short title in ordinary type under a numeral that ends in a full stop: "I." / "Reasons for the Expedition."
      const plainTitle = /\.$/.test(first.t) && !!next && next.length <= 2 && /^\p{Lu}/u.test(title) && next.every((l) => l.t.length <= 0.9 * st.FL);
      if (next && title.length <= 80 && (next.every(capitals) || plainTitle) && countLetters(title) >= 3) {
        const tidy = (upperRatio(title) >= 0.7 ? headingCase(title) : title.replace(/\p{Lu}{3,}/gu, (w) => w[0] + w.slice(1).toLowerCase()))
          .replace(/\(\s+/g, "(")
          .replace(/\s+\)/g, ")");
        let text = `${bare}. ${tidy.replace(/\.$/, "")}`;
        let used = gi + 2;
        const sub = plainTitle ? undefined : groups[gi + 2];
        const subText = sub ? joinLines(sub).replace(/[\s.]+$/, "") : "";
        if (sub && sub.length <= 2 && subText.length <= 70 && text.length < 30 && (!p.marginsKnown || sub[0].x0 >= p.left + 0.05 * p.raw.w)) {
          text = `${text}. ${subText}`;
          used = gi + 3;
        }
        paras.push({ lines: groups.slice(gi, used).flat(), text, note: false, heading: true });
        st.bareNext = bareValue + 1;
        gi = used - 1;
        continue;
      }
    }
    // a title in large type set low on the page, in a book that prints no "Chapter" lines
    if (st.displayTitles && !tocPage && gi === 0 && !hm && g.length <= 3 && p.lines.length >= 12 && groups.length > 1) {
      const text = joinLines(g);
      const big = g.every((l) => l.bot - l.top >= 1.3 * st.H);
      const sunk = first.top / p.raw.h >= 0.14;
      const gap = groups[1][0].top - g[g.length - 1].bot >= 1.2 * st.H;
      if (big && sunk && gap && text.length <= 130 && countLetters(text) >= 6 && !/[.,;:]$/.test(text)) {
        paras.push({ lines: g, text: upperRatio(text) >= 0.7 ? headingCase(text) : text, note: false, heading: true });
        continue;
      }
    }
    const shaped =
      hm &&
      (upperRatio(first.t) >= 0.6 ||
        (p.marginsKnown && first.x0 >= p.left + 0.08 * p.raw.w && first.x1 <= p.right - 0.08 * p.raw.w) ||
        (!p.marginsKnown && p.lines.length <= 6));
    if (hm && shaped) {
      let tail = hm.tail;
      let used = 1;
      while (used < g.length && upperRatio(g[used].t) >= 0.7 && (tail + g[used].t).length <= 70) {
        tail = joinText(tail, g[used].t).text;
        used++;
      }
      if (!tail && used === g.length) {
        const next = groups[gi + 1];
        const nextText = next ? joinLines(next) : "";
        if (next && nextText.length <= 70 && next.every((l) => upperRatio(l.t) >= 0.7) && !matchHeading(next[0].t) && countLetters(nextText) >= 3) {
          tail = nextText;
          gi++;
        }
      }
      paras.push({ lines: g.slice(0, used), text: composeHeading(hm.label, tail), note: false, heading: true });
      if (used < g.length) paras.push({ lines: g.slice(used), text: "", note: false, heading: false });
      continue;
    }
    paras.push({ lines: g, text: "", note: false, heading: false });
  }

  // 3. footnotes: a trailing run of small type that opens with a reference mark
  if (!tocPage) {
    let start = paras.length;
    for (let i = paras.length - 1; i >= 0; i--) {
      const q = paras[i];
      if (q.heading) break;
      const h = lineH(q.lines);
      if (h !== null && h >= 0.86 * st.H) break;
      if (h !== null) start = i;
    }
    while (start < paras.length) {
      const q = paras[start];
      const t0 = q.lines[0].t;
      const marked = /^[^\p{L}]/u.test(t0) || /^\p{L} \p{Lu}/u.test(t0);
      if (marked && q.lines[0].top / p.raw.h > 0.3) break;
      start++;
    }
    // an asterisk or dagger low on the page opens the notes whatever the type size
    const starred = paras.findIndex((q) => !q.heading && /^(\*{1,3}|[†‡])\)?\s*[\p{L}\d"“]/u.test(q.lines[0].t) && q.lines[0].top / p.raw.h > 0.35);
    if (starred >= 0 && starred < start && !paras.slice(starred).some((q) => q.heading)) start = starred;
    for (let i = start; i < paras.length; i++) paras[i].note = true;
  }

  // 4. mend paragraphs the OCR broke in the middle of a sentence
  const out: WorkPara[] = [];
  for (const q of paras) {
    const prev = out[out.length - 1];
    if (prev && !prev.heading && !q.heading && prev.note === q.note && p.marginsKnown && !tocPage) {
      const last = prev.lines[prev.lines.length - 1];
      const prevText = joinLines(prev.lines);
      if (full(last) && !SENTENCE_END.test(prevText) && !indented(q.lines[0]) && last.t.length >= 0.6 * st.FL) {
        prev.lines.push(...q.lines);
        continue;
      }
    }
    out.push(q);
  }
  for (const q of out) if (!q.heading) q.text = finishText(joinLines(q.lines), lx);
  return out.filter((q) => q.heading || (!isNoiseLine(q.text) && (countLetters(q.text) >= 3 || /^[IVXLC\d]+\.?$/.test(q.text))));
}

// ───────────────────────────── book assembly ─────────────────────────────

const STOPWORDS: Record<string, Set<string>> = {
  en: new Set("the and of to in a was he that is it".split(" ")),
  de: new Set("der die und den das zu in von ist nicht".split(" ")),
  fr: new Set("le la les de et des un une que il est en".split(" ")),
};
/** "main" for a page in the book's own language, "other" for one in another (a facing translation). */
function pageSide(text: string, lang: string): string {
  const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  const stop = STOPWORDS[lang];
  if (!stop || words.length < 80) return "main";
  return words.filter((w) => stop.has(w)).length / words.length < 0.03 ? "other" : "main";
}
const headerKeyWords = (s: string) => s.replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ").trim().replace(/^[ivxlc]+ /i, "");

interface FlowPara extends OutPara {
  leaf: number; // viewer index of the page this paragraph begins on
  fig?: Figure; // set on a picture, which carries no text of its own
}

function titleWords(title: string): string[] {
  return [...new Set((title.toLowerCase().match(/\p{L}{5,}/gu) ?? []).filter((w) => !["their", "which", "there"].includes(w)))];
}

function findStart(pages: CleanPage[], title: string, titleIndex: number | null): number {
  const good = (p: CleanPage) => p.keep && p.letters >= 40 && p.wordlike >= 0.55;
  if (titleIndex !== null && pages[titleIndex] && good(pages[titleIndex])) return titleIndex;
  const words = titleWords(title);
  const need = Math.min(2, words.length);
  for (let i = 0; i < Math.min(30, pages.length); i++) {
    const p = pages[i];
    if (!good(p) || p.letters < 60) continue;
    const low = p.text.toLowerCase();
    if (words.filter((w) => low.includes(w)).length >= need) return i;
  }
  const i = pages.findIndex(good);
  return i < 0 ? 0 : i;
}

function findEnd(pages: CleanPage[], start: number): number {
  let end = pages.length - 1;
  let removed = 0;
  while (end > start && removed < 64) {
    const p = pages[end];
    if (!p.keep) {
      end--;
      continue;
    }
    const ads = (p.text.match(AD_TOKENS) ?? []).length;
    const per1000 = (ads * 1000) / Math.max(200, p.text.length);
    if (ads >= 6 && per1000 >= 4) {
      end--;
      removed++;
    } else break;
  }
  return end;
}

async function assemble(
  raw: RawPage[],
  meta: PageMeta[],
  opts: { lang: string; title: string; titleIndex: number | null; start?: number; end?: number; move?: [number, number, number][]; probe: Probe | null },
) {
  const pages = raw.map((r, n) => preparePage(r, n));
  for (const [from, to, before] of opts.move ?? []) {
    const taken = pages.splice(from, to - from + 1);
    pages.splice(pages.findIndex((p) => p.n === before), 0, ...taken);
  }
  const st = bookStats(pages);
  for (const p of pages) setMargins(p, st.FL);
  findHeaderBand(pages, st);

  // first pass: which pages hold text at all (before header removal, so repeats can be compared)
  const snapshot = pages.map((p) => ({ ...p, lines: [...p.lines], paraOf: [...p.paraOf] }));
  pages.forEach((p, i) => stripHeaderFooter(p, snapshot, i, st));
  for (const p of pages) {
    p.text = p.lines.map((l) => l.t).join(" ");
    p.letters = countLetters(p.text);
    p.wordlike = wordlikeRatio(p.text);
  }
  // a catchword (the next page's first word, printed alone at the foot of the page) is not text
  const plainWord = (t: string) => t.toLowerCase().replace(/[^\p{L}]/gu, "");
  for (let i = 0; i + 1 < pages.length; i++) {
    const p = pages[i];
    const last = p.lines[p.lines.length - 1];
    const first = pages[i + 1].lines[0];
    if (!last || !first || p.lines.length < 8 || / /.test(last.t) || last.t.length > 16) continue;
    const word = plainWord(last.t);
    if (word.length >= 2 && last.x0 > p.raw.w * 0.5 && plainWord(first.t.split(" ")[0]).startsWith(word)) {
      p.lines.pop();
      p.paraOf.pop();
      p.text = p.lines.map((l) => l.t).join(" ");
    }
  }
  for (const p of pages) classifyPage(p, st, true);
  const start = opts.start ?? findStart(pages, opts.title, opts.titleIndex);
  {
    // the title page is display type from top to bottom; none of it is a running header
    const p = pages[start];
    const keep = snapshot[start].lines.map((l) => !isPageNumber(l.t));
    p.lines = snapshot[start].lines.filter((_, i) => keep[i]);
    p.paraOf = snapshot[start].paraOf.filter((_, i) => keep[i]);
    p.text = p.lines.map((l) => l.t).join(" ");
    p.letters = countLetters(p.text);
    p.wordlike = wordlikeRatio(p.text);
  }
  // the front zone runs from the title page to the first full page of text
  let frontEnd = start;
  while (frontEnd < pages.length - 1 && frontEnd < start + 14 && pages[frontEnd].letters < 1100) frontEnd++;
  pages.forEach((p, i) => {
    p.keep = true;
    p.reason = undefined;
    classifyPage(p, st, i >= start && i <= frontEnd);
  });
  const end = opts.end ?? findEnd(pages, start);
  const opensChapter = (p: CleanPage) =>
    p.lines.slice(0, 2).some((l) => /^(chap|kapitel|capitel|lett|lect)/i.test(matchHeading(l.t)?.label ?? "")) || (!!p.lines[0] && VALID_ROMAN.test(p.lines[0].t.replace(/\.$/, "")));
  st.displayTitles = pages.filter((p, i) => i > start && i <= end && p.keep && opensChapter(p)).length < 4;
  const lx = buildLexicon(pages.filter((p, i) => p.keep && i >= start && i <= end).map((p) => p.text), opts.lang);

  // plates, maps and pictures set in the text
  const plates = new Map<number, Figure>();
  const insets = new Map<number, { fig: Figure; mid: number; y0: number; y1: number }>();
  const debugFigs = !!process.env.BOOKS_DEBUG_FIGS;
  if (opts.probe) {
    for (let i = start + 1; i <= end; i++) {
      const p = pages[i];
      if (!p.keep) {
        if (!["blank", "garbage", "plate or stamp"].includes(p.reason ?? "")) continue;
        const s = await opts.probe(p.n, 0.06, 0.94);
        if (debugFigs) console.log(`  fig? n${p.n} ${p.reason} ink ${s?.ink.toFixed(3)} rows ${s?.rows.toFixed(2)} sd ${s?.sd.toFixed(1)} ${isPicture(s) ? "PLATE" : ""}`);
        if (!isPicture(s)) continue;
        const words = p.lines.filter((l) => countLetters(l.t) >= 3 && wordlikeRatio(l.t) >= 0.6);
        const caption = finishText(words.map((l) => l.t).join(" "), lx);
        const ok = caption.length >= 4 && caption.length <= 400 && knownShare(caption, lx) >= 0.7 && words.length >= 0.5 * p.lines.length;
        plates.set(i, { f: p.n, w: p.raw.w, h: p.raw.h, ...(ok ? { c: caption } : {}) });
        continue;
      }
      // the largest band of the page that holds no words
      const solid = snapshot[i].lines
        .filter((l) => l.t.length >= 0.35 * st.FL || (countLetters(l.t) >= 4 && wordlikeRatio(l.t) >= 0.6))
        .sort((a, b) => a.top - b.top);
      if (!solid.length) continue;
      const edges: [number, number][] = [[0.07 * p.raw.h, solid[0].top]];
      for (let k = 1; k < solid.length; k++) edges.push([Math.max(...solid.slice(0, k).map((l) => l.bot)), solid[k].top]);
      edges.push([Math.max(...solid.map((l) => l.bot)), 0.93 * p.raw.h]);
      const [g0, g1] = edges.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a));
      if (g1 - g0 < 0.2 * p.raw.h) continue;
      const pad = 0.012 * p.raw.h;
      const s = await opts.probe(p.n, (g0 + pad) / p.raw.h, (g1 - pad) / p.raw.h);
      const yes = !!s && s.ink >= 0.06 && s.rows >= 0.12;
      if (debugFigs) console.log(`  fig? n${p.n} gap ${(g0 / p.raw.h).toFixed(2)}–${(g1 / p.raw.h).toFixed(2)} ink ${s?.ink.toFixed(3)} rows ${s?.rows.toFixed(2)} sd ${s?.sd.toFixed(1)} ${yes ? "INSET" : ""}`);
      if (!yes) continue;
      insets.set(i, { fig: { f: p.n, w: p.raw.w, h: p.raw.h, part: true }, mid: (g0 + g1) / 2, y0: g0, y1: g1 });
      // what the OCR made of the picture itself
      for (let k = p.lines.length - 1; k >= 0; k--) {
        const l = p.lines[k];
        if (l.top >= g0 && l.bot <= g1 && !(l.t.length >= 0.35 * st.FL || (countLetters(l.t) >= 4 && wordlikeRatio(l.t) >= 0.6))) {
          p.lines.splice(k, 1);
          p.paraOf.splice(k, 1);
        }
      }
    }
  }

  // paragraph style: does this book indent the first line?
  let ind = 0;
  let tot = 0;
  for (const p of pages) {
    if (!p.keep || !p.marginsKnown) continue;
    const seen = new Map<number, Line[]>();
    p.lines.forEach((l, i) => seen.set(p.paraOf[i], [...(seen.get(p.paraOf[i]) ?? []), l]));
    let k = 0;
    for (const ls of seen.values()) {
      if (k++ === 0 || ls.length < 3) continue;
      tot++;
      if (ls[0].x0 > median(ls.slice(1).map((l) => l.x0)) + 0.012 * p.raw.w) ind++;
    }
  }
  st.indents = tot < 20 || ind / tot >= 0.5;

  const flow: FlowPara[] = [];
  let figures = 0;
  const pushFigure = (fig: Figure) => {
    flow.push({ t: "", leaf: fig.f, fig });
    figures++;
  };
  let pendingNotes: WorkPara[] = [];
  type Tail = { idx: number; lastLine: Line; page: CleanPage };
  // In a book with a translation on the facing page, the text continues two pages on,
  // so the open paragraph is remembered separately for each of the two languages.
  type Side = { lastBody: Tail | null; prevTail: Tail[]; seq: number };
  const sides: Record<string, Side> = {};
  let lastSide = "";
  let seq = 0;
  let contentsZone = false;
  const dropped: Record<string, number> = {};
  let leaves = 0;
  let merges = 0;
  let notes = 0;

  for (let i = start; i <= end; i++) {
    const p = pages[i];
    if (!p.keep) {
      const plate = plates.get(i);
      if (plate && flow.length) pushFigure(plate);
      else dropped[p.reason ?? "?"] = (dropped[p.reason ?? "?"] ?? 0) + 1;
      continue;
    }
    const headingLines = p.lines.filter((l) => RE_NUMBERED.test(l.t) || RE_ORDINAL_FIRST.test(l.t)).length;
    // no page of a book opens two chapters, so two chapter lines mean a list of them
    const chapterLines = p.lines.filter((l) => /^(chap|kapitel|capitel|lett|lect)/i.test(matchHeading(l.t)?.label ?? "")).length;
    const leaderLines = p.lines.filter((l) => /(\.\s*){4,}|\s\d{1,3}$/.test(l.t)).length;
    const opensContents = p.lines.slice(0, 3).some((l) => RE_CONTENTS.test(l.t) && l.t.length < 40 && upperRatio(l.t) >= 0.6);
    const headedContents = RE_CONTENTS.test(headerKeyWords(p.header ?? ""));
    contentsZone = opensContents || headedContents || (contentsZone && !p.header && leaderLines / Math.max(1, p.lines.length) > 0.15);
    const tocPage = contentsZone || headingLines >= 3 || chapterLines >= 2 || (p.lines.length >= 8 && leaderLines / p.lines.length > 0.6);
    const paras = buildParas(p, st, lx, tocPage);
    const inset = insets.get(i);
    if (!paras.length) {
      if (inset && flow.length) pushFigure({ f: inset.fig.f, w: inset.fig.w, h: inset.fig.h });
      else dropped.empty = (dropped.empty ?? 0) + 1;
      continue;
    }
    if (inset) {
      // a short centred line or two right under the picture is its caption
      const k = paras.findIndex((q) => q.lines[0].top >= inset.y1 - st.H);
      const q = paras[k];
      const centred = (l: Line) => l.x0 > p.left + 0.05 * p.raw.w && l.x1 < p.right - 0.05 * p.raw.w;
      if (q && !q.heading && !q.note && q.lines.length <= 2 && q.lines[0].top <= inset.y1 + 3 * st.H && q.lines.every(centred) && q.text.length <= 200 && paras.length > 1) {
        inset.fig.c = q.text;
        paras.splice(k, 1);
      }
    }
    let insetDue = inset ?? null;
    leaves++;
    seq++;
    const side = pageSide(p.text, opts.lang);
    const state = sides[side];
    const follows = state && (state.seq === seq - 1 || (state.seq === seq - 2 && lastSide !== side));
    let lastBody: Tail | null = follows ? state.lastBody : null;
    const prevTail: Tail[] = follows ? state.prevTail : [];
    const mark: [number, number, string | null] = [0, p.n, meta[p.n]?.num ?? null];
    const body = paras.filter((q) => !q.note);
    const pageNotes = paras.filter((q) => q.note);
    notes += pageNotes.length;
    let marked = false;
    let continuing: Tail | null = null;
    const tail: Tail[] = [];

    // does the first paragraph of this page continue a paragraph of the previous page?
    const first = body[0];
    let merged = false;
    if (lastBody && first && !first.heading && !tocPage && !flow[lastBody.idx].h) {
      const fl = first.lines[0];
      let notIndented: boolean | null = null;
      if (first.lines.length >= 2) notIndented = fl.x0 - median(first.lines.slice(1).map((l) => l.x0)) < 0.008 * p.raw.w;
      else if (p.marginsKnown) notIndented = fl.x0 < p.left + 0.012 * p.raw.w;
      const lower = startsLower(first.text);
      const full = (c: Tail) => c.page.marginsKnown && c.lastLine.x1 >= c.page.right - 0.03 * c.page.raw.w;
      const prevText = flow[lastBody.idx].t;
      const prevOpen = !SENTENCE_END.test(prevText);
      let target: Tail | null = null;
      if (endsHyphen(prevText)) target = lastBody;
      else if (prevOpen && lower) target = lastBody;
      else if (prevOpen && full(lastBody) && notIndented === true) target = lastBody;
      else if (!prevOpen && st.indents && full(lastBody) && notIndented === true && first.lines.length >= 2 && lastBody.lastLine.t.length >= 0.7 * st.FL)
        target = lastBody;
      if (!target && (lower || (st.indents && notIndented === true && first.lines.length >= 2))) {
        // a footnote the size test missed may sit between the two halves: look further up the previous page
        for (let k = prevTail.length - 2; k >= Math.max(0, prevTail.length - 4); k--) {
          const c = prevTail[k];
          const t = flow[c.idx].t;
          if (flow[c.idx].h) break;
          if ((endsHyphen(t) || !SENTENCE_END.test(t)) && c.lastLine.t.length >= 0.6 * st.FL && (lower || full(c))) {
            target = c;
            break;
          }
        }
      }
      if (target) {
        const para = flow[target.idx];
        const j = joinText(para.t, first.text);
        para.t = j.text;
        (para.b ??= []).push([j.at, p.n, mark[2]]);
        marked = true;
        merged = true;
        merges++;
        lastBody = { idx: target.idx, lastLine: first.lines[first.lines.length - 1], page: p };
        continuing = lastBody;
      }
    }
    // footnotes held back from the previous page go after the paragraph they would have interrupted
    for (const q of pendingNotes) flow.push({ t: q.text, leaf: flow[flow.length - 1]?.leaf ?? p.n });
    pendingNotes = [];

    for (const q of merged ? body.slice(1) : body) {
      if (insetDue && q.lines[0].top >= insetDue.mid) {
        pushFigure(insetDue.fig);
        insetDue = null;
      }
      const fp: FlowPara = { t: q.text, leaf: p.n };
      if (q.heading) fp.h = 1;
      if (!marked) {
        fp.b = [mark];
        marked = true;
      }
      flow.push(fp);
      lastBody = q.heading ? null : { idx: flow.length - 1, lastLine: q.lines[q.lines.length - 1], page: p };
      if (lastBody) tail.push(lastBody);
      else tail.length = 0;
    }
    if (!marked && pageNotes.length) {
      // a page that holds nothing but notes
      const q = pageNotes.shift()!;
      flow.push({ t: q.text, leaf: p.n, b: [mark] });
    }
    if (insetDue) pushFigure(insetDue.fig);
    pendingNotes = pageNotes;
    if (!body.length) lastBody = null;
    sides[side] = { lastBody, prevTail: continuing ? [continuing, ...tail] : tail, seq };
    lastSide = side;
  }
  for (const q of pendingNotes) flow.push({ t: q.text, leaf: flow[flow.length - 1]?.leaf ?? 0 });

  // a short line of capitals that opens three or more pages is a running head the band test missed
  const opens = (q: FlowPara) => !q.h && !q.fig && q.b?.length === 1 && q.b[0][0] === 0 && q.t.length <= 60 && upperRatio(q.t) >= 0.7 && countLetters(q.t) >= 4;
  const heads = new Map<string, number>();
  for (const q of flow) if (opens(q)) heads.set(headerKey(q.t), (heads.get(headerKey(q.t)) ?? 0) + 1);
  for (let i = flow.length - 2; i >= 0; i--) {
    const q = flow[i];
    const next = flow[i + 1];
    if (!opens(q) || (heads.get(headerKey(q.t)) ?? 0) < 3 || next.fig || next.h) continue;
    if (next.b?.[0]?.[0] === 0) continue; // the next paragraph opens a page of its own
    next.b = [q.b![0], ...(next.b ?? [])];
    next.leaf = q.leaf;
    flow.splice(i, 1);
  }
  return { flow, leaves, figures, start, end, dropped, merges, notes, stats: st, longS: lx.longS };
}

// ───────────────────────────── parts ─────────────────────────────

interface Part {
  title: string | null;
  paras: FlowPara[];
}

function cutParts(flow: FlowPara[]): Part[] {
  const size = (ps: FlowPara[]) => ps.reduce((s, q) => s + q.t.length, 0);
  let parts: Part[] = [];
  for (const q of flow) {
    if (q.h || !parts.length) parts.push({ title: q.h ? q.t : null, paras: [q] });
    else parts[parts.length - 1].paras.push(q);
  }
  // a run of very short "chapters" is a table of contents the page test missed
  const isChapter = (part: Part) => /^(Chapter|Letter|Lecture|Kapitel|Capitel|Chapitre) /.test(part.title ?? "");
  for (let i = 0; i < parts.length; ) {
    let j = i;
    while (j < parts.length && isChapter(parts[j]) && size(parts[j].paras) < 2500) j++;
    if (j - i >= 3) {
      const run = parts.slice(i, j).flatMap((part) => part.paras);
      for (const q of run) delete q.h;
      const host = i > 0 && size(parts[i - 1].paras) < 6000 ? parts[i - 1] : null;
      if (host) {
        host.paras.push(...run);
        parts.splice(i, j - i);
      } else {
        parts.splice(i, j - i, { title: null, paras: run });
        i++;
      }
    } else i = Math.max(j, i + 1);
  }
  // "Contents" printed again at the head of each of its pages
  for (let i = parts.length - 1; i >= 1; i--) {
    const title = parts[i].title;
    if (!title || title !== parts[i - 1].title || !RE_CONTENTS.test(title)) continue;
    parts[i - 1].paras.push(...parts[i].paras.filter((q, k) => !(k === 0 && q.h && !q.b)));
    for (const q of parts[i].paras) delete q.h;
    parts.splice(i, 1);
  }
  // a chapter that turns up twice: the earlier, shorter one is its entry in the contents
  const labelOf = (part: Part) => /^(?:Chapter|Letter|Lecture|Kapitel|Capitel|Chapitre) [IVXLC\d]+/.exec(part.title ?? "")?.[0];
  for (let i = parts.length - 2; i >= 1; i--) {
    const label = labelOf(parts[i]);
    if (!label || size(parts[i].paras) >= 8000) continue;
    const twin = parts.slice(i + 1).find((part) => labelOf(part) === label);
    if (!twin || size(twin.paras) <= size(parts[i].paras)) continue;
    for (const q of parts[i].paras) delete q.h;
    parts[i - 1].paras.push(...parts[i].paras);
    parts.splice(i, 1);
  }
  // a half-title such as "Part I" goes with the chapter that follows it
  const joined: Part[] = [];
  for (const part of parts) {
    const prev = joined[joined.length - 1];
    const lead = (t: string | null) => /^\p{L}+ [IVXLC\d]+(?![\p{L}\d])/u.exec(t ?? "")?.[0];
    const kw = (t: string | null) => /^(Chapter|Letter|Lecture|Kapitel|Capitel|Chapitre) [IVXLC\d]+(?![\p{L}\d])/u.exec(t ?? "")?.[1];
    if (
      prev &&
      prev.title !== null &&
      ((size(prev.paras) < 6000 && lead(prev.title) && lead(prev.title) === lead(part.title)) ||
        (size(prev.paras) < 2500 && kw(prev.title) && kw(prev.title) === kw(part.title)))
    ) {
      // a chapter's half-title page, then the chapter itself under the same number
      prev.paras.push(...part.paras);
      if ((part.title ?? "").length > prev.title.length) prev.title = part.title;
    } else if (prev && size(prev.paras) < 500 && prev.title !== null) {
      prev.paras.push(...part.paras);
      if (part.title && prev.title.length + part.title.length < 90) prev.title = `${prev.title} · ${part.title}`;
    } else joined.push(part);
  }
  parts = joined;
  // chapter numerals the OCR misread ("XL" after "X") are put right from their place in the sequence
  const last = new Map<string, number>();
  for (const part of parts) {
    const m = /^(Chapter|Letter|Lecture|Kapitel|Capitel|Chapitre) ([IVXLC]+)(?![\p{L}\d])/u.exec(part.title ?? "");
    if (!m) continue;
    let val = fromRoman(m[2]);
    const before = last.get(m[1]);
    const asOne = /^L+I*$/.test(m[2]) ? m[2].replace(/L/g, "I") : "";
    const restart = before !== undefined && val > before + 3 && asOne === "I";
    if (restart || (before !== undefined && val > before + 3 && editDistance(m[2], toRoman(before + 1)) <= 2)) {
      val = restart ? 1 : before! + 1;
      const fix = (t: string) => t.replace(new RegExp(`^${m[1]} [IVXLC]+(?![\\p{L}\\d])`, "u"), `${m[1]} ${toRoman(val)}`);
      part.title = fix(part.title!);
      for (const q of part.paras) if (q.h) q.t = fix(q.t);
    }
    last.set(m[1], val);
  }
  // long parts are cut again where a paragraph opens a page
  const out: Part[] = [];
  for (const part of parts) {
    const total = size(part.paras);
    if (total <= PART_MAX) {
      out.push(part);
      continue;
    }
    const target = total / Math.ceil(total / PART_TARGET);
    let cur: Part = { title: part.title, paras: [] };
    let acc = 0;
    let done = 0;
    for (const q of part.paras) {
      const opensPage = q.b?.[0]?.[0] === 0;
      const room = total - done >= 0.35 * target;
      if (room && !q.h && ((acc >= 0.85 * target && opensPage) || (acc >= 1.2 * target && q.b) || acc >= 1.45 * target)) {
        out.push(cur);
        cur = { title: null, paras: [] };
        acc = 0;
      }
      cur.paras.push(q);
      acc += q.t.length;
      done += q.t.length;
    }
    if (cur.paras.length) out.push(cur);
  }
  return out;
}

// ───────────────────────────── per-book work ─────────────────────────────

const LANG: Record<string, string> = { eng: "en", english: "en", ger: "de", deu: "de", german: "de", fre: "fr", fra: "fr", french: "fr" };
const PLACES =
  /^\s*\[?(London|Basel|Berlin|Paris|New York|Oxford|Westminster|Stuttgart|Edinburgh|Leipzig|Cambridge|Liverpool|Boston|Philadelphia)\b/i;

function editionOf(md: Record<string, unknown>): string | undefined {
  const publisher = [md.publisher].flat().filter(Boolean).join(" ");
  const year = /\d{4}/.exec(String([md.date].flat()[0] ?? ""))?.[0];
  const place = PLACES.exec(publisher)?.[1];
  return place && year ? `${place}, ${year}` : undefined;
}

async function fetchBook(w: Writing, verify: boolean): Promise<ManifestBook | { skipped: string }> {
  const identifier = /details\/([^/?#]+)/.exec(w.url)![1];
  const item = (await (await get(`https://archive.org/metadata/${identifier}`)).json()) as {
    server: string;
    dir: string;
    metadata: Record<string, unknown>;
    files: { name: string; size?: string }[];
  };
  const xml = item.files.find((f) => f.name.endsWith("_djvu.xml"));
  if (!xml) return { skipped: "The Internet Archive has no text layer for this scan." };
  const prefix = xml.name.slice(0, -"_djvu.xml".length);
  const lang = LANG[String([item.metadata.language].flat()[0] ?? "eng").toLowerCase()] ?? "en";

  // the viewer's own page list: printed numbers and the title page
  let meta: PageMeta[] = [];
  let titleLeaf: number | null = null;
  let viewerLeaves: number[] = [];
  try {
    const q = new URLSearchParams({ id: identifier, itemPath: item.dir, server: item.server, format: "json", subPrefix: prefix });
    const jsia = (await (await get(`https://${item.server}/BookReader/BookReaderJSIA.php?${q}`)).json()) as {
      data: { brOptions: { data: { leafNum: number; pageNum?: string | number | null; pageType?: string }[][]; titleLeaf?: number } };
    };
    const flat = jsia.data.brOptions.data.flat();
    meta = flat.map((p) => ({ num: p.pageNum == null || p.pageNum === "" ? null : String(p.pageNum), type: p.pageType ?? null }));
    viewerLeaves = flat.map((p) => p.leafNum);
    titleLeaf = jsia.data.brOptions.titleLeaf ?? null;
  } catch (err) {
    console.warn(`  ! no viewer page list (${(err as Error).message}); printed page numbers will be missing`);
  }

  const raw = await loadPages(identifier, `https://archive.org/download/${identifier}/${encodeURIComponent(xml.name)}`);
  if (meta.length && meta.length !== raw.length) {
    console.warn(`  ! viewer lists ${meta.length} pages, OCR has ${raw.length}; matching printed numbers by leafNum`);
    const byLeaf = new Map(viewerLeaves.map((l, i) => [l, meta[i]]));
    meta = raw.map((r) => byLeaf.get(r.leaf) ?? { num: null, type: null });
  }
  if (!meta.some((m) => m.num)) {
    // scans without page assertions: fall back to the OCR's own guess
    const pn = item.files.find((f) => f.name.endsWith("_page_numbers.json"));
    if (pn) {
      try {
        const j = (await (await get(`https://archive.org/download/${identifier}/${encodeURIComponent(pn.name)}`)).json()) as {
          pages: { leafNum: number; pageNumber: string }[];
        };
        const byLeaf = new Map(j.pages.map((p) => [p.leafNum, p.pageNumber || null]));
        meta = raw.map((r, i) => ({ num: byLeaf.get(r.leaf) ?? null, type: meta[i]?.type ?? null }));
      } catch {
        /* printed numbers are optional */
      }
    }
  }
  if (!meta.length) meta = raw.map(() => ({ num: null, type: null }));
  const titleIndex = titleLeaf === null ? null : raw.findIndex((r) => r.leaf === titleLeaf);

  corpusFor = w.id;
  corpus = null;
  longSMemo.clear();
  const built = await assemble(raw, meta, {
    lang,
    title: w.title,
    titleIndex: titleIndex !== null && titleIndex >= 0 ? titleIndex : null,
    probe: await makeProbe(identifier),
    ...OVERRIDES[w.id],
  });
  // a text layer that holds almost none of its language's commonest words was misread wholesale
  const stop = STOPWORDS[lang];
  if (stop) {
    const words = built.flow.flatMap((q) => q.t.toLowerCase().match(/\p{L}+/gu) ?? []);
    const share = words.filter((x) => stop.has(x)).length / Math.max(1, words.length);
    if (share < 0.07) {
      console.log(`  common words make up ${(share * 100).toFixed(1)}% of the text`);
      return {
        skipped:
          lang === "de"
            ? "The book is set in Gothic type, which the Internet Archive's text layer misreads, so it cannot be shown as text here."
            : "The Internet Archive's text layer for this scan is too garbled to read, so the book cannot be shown as text here.",
      };
    }
  }
  const parts = cutParts(built.flow);
  const width = parts.length > 99 ? 3 : 2;
  const files = parts.map((part, i) => {
    const paras: (OutPara | Figure)[] = part.paras.map(({ t, h, b, fig }) => fig ?? { t, ...(h ? { h } : {}), ...(b ? { b } : {}) });
    return {
      name: `${String(i + 1).padStart(width, "0")}.json`,
      json: JSON.stringify({ paras }),
      title: part.title,
      chars: part.paras.reduce((s, q) => s + q.t.length, 0),
      firstLeaf: part.paras[0].leaf,
    };
  });
  const bytes = files.reduce((s, f) => s + Buffer.byteLength(f.json), 0);
  const chars = files.reduce((s, f) => s + f.chars, 0);
  console.log(
    `  pages ${raw.length}, kept ${built.leaves} (n${built.start}–n${built.end}), dropped ${JSON.stringify(built.dropped)}; ` +
      `${parts.length} parts, ${chars} chars, ${built.figures} figures, ${built.merges} page joins, ${built.notes} footnotes${built.longS ? ", long s restored" : ""}, header band ${built.stats.headerBand.map((x) => x?.toFixed(3)).join("/")}`,
  );
  if (bytes > MAX_BOOK_BYTES) return { skipped: "The book is too long to load in the reader." };

  // every kept page must be referenced exactly once
  const seen = new Map<number, number>();
  for (const part of parts) for (const q of part.paras) for (const [off, n] of q.b ?? []) {
    if (off < 0 || off > q.t.length) throw new Error(`bad offset ${off} for n${n}`);
    seen.set(n, (seen.get(n) ?? 0) + 1);
  }
  if (seen.size !== built.leaves || [...seen.values()].some((c) => c !== 1)) throw new Error("page references are not one per kept page");

  const dir = path.join(OUT_DIR, w.id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const f of files) fs.writeFileSync(path.join(dir, f.name), f.json);

  if (verify) await verifyAgainstViewer(item.server, item.dir, prefix, parts).catch((err) => console.warn(`  ! verify failed: ${(err as Error).message}`));
  if (!KEEP_RAW) fs.rmSync(path.join(RAW_DIR, identifier), { recursive: true, force: true });

  const edition = editionOf(item.metadata);
  return {
    id: w.id,
    identifier,
    lang,
    ...(edition ? { edition } : {}),
    ...(RIGHTS[w.id] ? { rights: RIGHTS[w.id] } : {}),
    chars,
    leaves: built.leaves,
    figures: built.figures,
    ...(built.longS ? { longS: true as const } : {}),
    parts: files.map((f) => ({ file: f.name, title: f.title, chars: f.chars, firstLeaf: f.firstLeaf })),
  };
}

/** Compares three pages with the text the archive.org viewer serves for the same index. */
async function verifyAgainstViewer(server: string, dir: string, prefix: string, parts: Part[]) {
  const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, "");
  const marks: { n: number; sample: string }[] = [];
  for (const part of parts)
    for (const q of part.paras)
      for (const [off, n] of q.b ?? []) {
        const sample = squash(q.t.slice(off, off + 90));
        if (!q.h && sample.length >= 45) marks.push({ n, sample: sample.slice(8, 40) });
      }
  const picks = [0.2, 0.5, 0.8].map((f) => marks[Math.floor(f * marks.length)]).filter(Boolean);
  for (const { n, sample } of picks) {
    const q = new URLSearchParams({ path: `${dir}/${prefix}_djvu.xml`, page: String(n), callback: "false" });
    const res = await get(`https://${server}/BookReader/BookReaderGetTextWrapper.php?${q}`);
    const viewer = squash(JSON.stringify(await res.json()).replace(/\\u[0-9a-f]{4}/g, ""));
    const prevQ = new URLSearchParams({ path: `${dir}/${prefix}_djvu.xml`, page: String(n - 1), callback: "false" });
    const prev = squash(JSON.stringify(await (await get(`https://${server}/BookReader/BookReaderGetTextWrapper.php?${prevQ}`)).json()));
    console.log(`  verify n${n}: viewer page ${viewer.includes(sample) ? "matches" : "DOES NOT MATCH"} "${sample}"; previous page ${prev.includes(sample) ? "ALSO MATCHES" : "does not"}`);
    await sleep(300);
  }
}

// ───────────────────────────── main ─────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const verify = args.includes("--verify");
  const ids = args.filter((a) => !a.startsWith("--"));
  const writings = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "writings.json"), "utf8")) as Writing[];
  const candidates = writings.filter((w) => w.access === "Free online" && /archive\.org\/details\//.test(w.url ?? ""));
  const rank = (id: string) => (PRIORITY.indexOf(id) + 1 || PRIORITY.length + 1) - 1;
  const order = new Map(candidates.map((w, i) => [w.id, rank(w.id) * 1000 + i]));
  const todo = candidates
    .filter((w) => (ids.length ? ids.includes(w.id) : true))
    .sort((a, b) => order.get(a.id)! - order.get(b.id)!);

  let manifest: ManifestBook[] = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : [];
  // every archive.org scan that does not open in the reader, with the reason
  const unreadable = new Map<string, string>(
    (fs.existsSync(UNREADABLE) ? (JSON.parse(fs.readFileSync(UNREADABLE, "utf8")) as { id: string; reason: string }[]) : []).map((u) => [u.id, u.reason]),
  );
  for (const w of writings) {
    if (!/archive\.org\/details\//.test(w.url ?? "")) continue;
    if (w.access !== "Free online") unreadable.set(w.id, LENDING_ONLY[w.access] ?? LENDING_ONLY["Library only"]);
    else if (EXCLUDED[w.id]) unreadable.set(w.id, EXCLUDED[w.id]);
  }
  const save = () => {
    manifest.sort((a, b) => (order.get(a.id) ?? 1e9) - (order.get(b.id) ?? 1e9));
    fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
    for (const m of manifest) unreadable.delete(m.id);
    const rows = writings.filter((w) => unreadable.has(w.id)).map((w) => ({ id: w.id, reason: unreadable.get(w.id)! }));
    fs.writeFileSync(UNREADABLE, `${JSON.stringify(rows, null, 2)}\n`);
  };
  const remove = (id: string, reason: string) => {
    manifest = manifest.filter((m) => m.id !== id);
    unreadable.set(id, reason);
    fs.rmSync(path.join(OUT_DIR, id), { recursive: true, force: true });
  };

  const failed: string[] = [];
  for (const w of todo) {
    if (EXCLUDED[w.id]) {
      console.log(`– ${w.id}: left out (${EXCLUDED[w.id]})`);
      remove(w.id, EXCLUDED[w.id]);
      continue;
    }
    const free = freeMb();
    if (free < MIN_FREE_MB) {
      console.error(`Stopping before ${w.id}: ${free.toFixed(0)} MB free, under the ${MIN_FREE_MB} MB floor.`);
      process.exitCode = 2;
      break;
    }
    console.log(`→ ${w.id} (${w.title})`);
    try {
      const result = await fetchBook(w, verify);
      if ("skipped" in result) {
        console.log(`  left out: ${result.skipped}`);
        remove(w.id, result.skipped);
      } else {
        manifest = manifest.filter((m) => m.id !== w.id);
        manifest.push(result);
      }
      save();
    } catch (err) {
      console.error(`  failed: ${(err as Error).message}`);
      failed.push(w.id);
    }
    await sleep(1200);
  }
  save();
  if (failed.length) console.log(`failed, run again: ${failed.join(" ")}`);
  console.log(`${manifest.length} readable books in ${path.relative(ROOT, MANIFEST)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
