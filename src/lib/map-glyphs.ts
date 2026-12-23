/**
 * Map labels in Onest. MapLibre draws text from signed-distance glyph sheets in protobuf form, and no server publishes
 * Onest that way, so the browser makes each sheet itself from the web font the page has already loaded.
 */
import TinySDF from "@mapbox/tiny-sdf";

const SIZE = 24;
const BUFFER = 3;
const cache = new Map<string, Promise<ArrayBuffer>>();

/** Writes the glyphs.proto message (stacks > glyphs) by hand, since it has only seven fields. */
class Writer {
  bytes: number[] = [];
  varint(n: number) {
    let v = n >>> 0;
    while (v > 127) {
      this.bytes.push((v & 127) | 128);
      v >>>= 7;
    }
    this.bytes.push(v);
  }
  tag(field: number, wire: number) {
    this.varint((field << 3) | wire);
  }
  uint(field: number, n: number) {
    this.tag(field, 0);
    this.varint(n);
  }
  sint(field: number, n: number) {
    this.tag(field, 0);
    this.varint(n >= 0 ? n * 2 : -n * 2 - 1);
  }
  raw(field: number, data: ArrayLike<number>) {
    this.tag(field, 2);
    this.varint(data.length);
    for (let i = 0; i < data.length; i++) this.bytes.push(data[i]);
  }
  text(field: number, s: string) {
    this.raw(field, new TextEncoder().encode(s));
  }
}

async function sheet(stack: string, range: string): Promise<ArrayBuffer> {
  const weight = /medium/i.test(stack) ? "500" : "400";
  await document.fonts.load(`${weight} ${SIZE}px Onest`, "aɔɛŋ").catch(() => undefined);
  const sdf = new TinySDF({ fontSize: SIZE, buffer: BUFFER, radius: 8, cutoff: 0.25, fontFamily: "Onest, ui-sans-serif, sans-serif", fontWeight: weight });
  const [from, to] = range.split("-").map(Number);
  const stackMsg = new Writer();
  stackMsg.text(1, stack);
  stackMsg.text(2, range);
  for (let id = from; id <= to; id++) {
    const g = sdf.draw(String.fromCharCode(id));
    const glyph = new Writer();
    glyph.uint(1, id);
    if (g.glyphWidth > 0 && g.glyphHeight > 0) glyph.raw(2, g.data);
    glyph.uint(3, g.glyphWidth);
    glyph.uint(4, g.glyphHeight);
    glyph.sint(5, Math.round(g.glyphLeft));
    glyph.sint(6, Math.round(g.glyphTop - 26));
    glyph.uint(7, Math.round(g.glyphAdvance));
    stackMsg.raw(3, glyph.bytes);
  }
  const root = new Writer();
  root.raw(1, stackMsg.bytes);
  return new Uint8Array(root.bytes).buffer;
}

/** The handler for the `onest://` protocol: `onest://Onest Regular/0-255.pbf`. */
export function onestGlyphs(url: string): Promise<ArrayBuffer> {
  const m = url.match(/^onest:\/\/([^/]+)\/(\d+-\d+)\.pbf$/);
  if (!m) return Promise.reject(new Error(`Not a glyph address: ${url}`));
  const key = `${decodeURIComponent(m[1])}/${m[2]}`;
  if (!cache.has(key)) cache.set(key, sheet(decodeURIComponent(m[1]).split(",")[0], m[2]));
  return cache.get(key)!;
}
