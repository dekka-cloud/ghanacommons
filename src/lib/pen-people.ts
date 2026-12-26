/**
 * People and cloth for the pen-and-print drawings, a step finer than the footer's figures: a body with legs, real
 * clothes, hair or a hat, and arms drawn as limbs with an outline. Colour that belongs to a thing (a flag, kente, a red
 * bus) is laid in its own colours, in register under the pen line; it carries class "c" so the pen leaves it alone.
 * Everything sits on the footer's 240 by 240 grid.
 */
import { n, P, rad, type Arm, type Scene } from "./footer-art";

export type Pt = [number, number];

export const GH = { red: "#CE1126", gold: "#FCD116", green: "#006B3F", black: "#141414" };
export const WHITE = "#FFFFFF";
export const INK = "currentColor";

/** A shape filled with a colour and no line: the pen draws its outline separately, if at all. */
export const fill = (d: string, colour: string) => `<path class="c" d="${d}" fill="${colour}" stroke="none"/>`;
/** A pen line in a colour of its own, laid like a colour rather than drawn like the pen. */
export const line = (d: string, colour: string, w = 2) => `<path class="c" d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round"/>`;
export const dot = (x: number, y: number, r: number, colour: string) => `<circle class="c" cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${colour}" stroke="none"/>`;
export const box = (x: number, y: number, w: number, h: number, colour: string) => fill(`M${n(x)} ${n(y)} h${n(w)} v${n(h)} h${n(-w)} Z`, colour);
/** A shape with its colour and the pen line round it. */
export const shape = (d: string, colour: string, w?: number) => `${colour === P ? `<path d="${d}" fill="${P}"${w ? ` stroke-width="${w}"` : ""}/>` : `${fill(d, colour)}<path d="${d}" fill="none"${w ? ` stroke-width="${w}"` : ""}/>`}`;
export const pen = (d: string, w?: number) => `<path d="${d}"${w ? ` stroke-width="${w}"` : ""}/>`;

/* A short hash, so a clip made for one shape gets the same id wherever it is drawn. */
function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** The box round a path's points and control points, good enough to size a pattern. */
function bounds(d: string): [number, number, number, number] {
  const xs: number[] = [];
  const ys: number[] = [];
  let cx = 0;
  let cy = 0;
  const per: Record<string, number> = { M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7, Z: 0 };
  for (const [, cmd, args] of d.matchAll(/([MLHVCSQTAZmlhvcsqtaz])([^MLHVCSQTAZmlhvcsqtaz]*)/g)) {
    const up = cmd.toUpperCase();
    const rel = cmd !== up;
    const v = (args.match(/-?\d*\.?\d+(e-?\d+)?/g) ?? []).map(Number);
    const k = per[up] || v.length || 1;
    for (let i = 0; i + k <= v.length || (k === 0 && i === 0); i += k || 1) {
      if (up === "Z") break;
      const g = v.slice(i, i + k);
      const ox = rel ? cx : 0;
      const oy = rel ? cy : 0;
      if (up === "H") cx = ox + g[0];
      else if (up === "V") cy = oy + g[0];
      else if (up === "A") {
        cx = ox + g[5];
        cy = oy + g[6];
      } else {
        for (let j = 0; j + 1 < g.length; j += 2) {
          xs.push(ox + g[j]);
          ys.push(oy + g[j + 1]);
        }
        cx = ox + g[g.length - 2];
        cy = oy + g[g.length - 1];
      }
      xs.push(cx);
      ys.push(cy);
    }
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

export type Cloth = { kind: "kente" | "wax" | "madras" | "stripes" | "plain"; a?: string; b?: string; c?: string; s?: number; turn?: number };

/** Fill a shape with a woven or printed cloth, clipped to the shape, with the pen line round it. */
export function cloth(d: string, c: Cloth, w?: number): string {
  if (c.kind === "plain") return shape(d, c.a ?? P, w);
  const id = `k${hash(d + c.kind + (c.a ?? ""))}`;
  const [x0, y0, x1, y1] = bounds(d);
  const pad = 6;
  const X0 = x0 - pad;
  const Y0 = y0 - pad;
  const W = x1 - x0 + pad * 2;
  const H = y1 - y0 + pad * 2;
  const s = c.s ?? 5;
  let body = "";
  if (c.kind === "kente") {
    // Kente: a gold ground woven in narrow strips, each strip crossed by blocks of green, red and black in turn,
    // the blocks in neighbouring strips set out of step, with fine black lines in the gold between them.
    const strip = s * 2.2;
    body += box(X0, Y0, W, H, GH.gold);
    const colours = [GH.green, GH.red, GH.black];
    for (let i = 0, x = X0; x < X0 + W; i++, x += strip) {
      for (let j = 0, y = Y0 + ((i % 2) * s) / 1; y < Y0 + H; j++, y += s * 2) {
        body += box(x + 0.6, y, strip - 1.2, s, colours[(i + j) % 3]);
        body += line(`M${n(x + 0.6)} ${n(y + s * 1.5)} H${n(x + strip - 0.6)}`, GH.black, 0.7);
      }
      body += line(`M${n(x)} ${n(Y0)} V${n(Y0 + H)}`, GH.black, 0.5);
    }
  } else if (c.kind === "wax") {
    // A wax print: a ground, a staggered repeat of rings, and a dot in each.
    body += box(X0, Y0, W, H, c.a ?? "#C4482E");
    for (let j = 0, y = Y0; y < Y0 + H; j++, y += s * 1.7)
      for (let x = X0 + (j % 2) * s; x < X0 + W; x += s * 2) {
        body += `<circle class="c" cx="${n(x)}" cy="${n(y)}" r="${n(s * 0.55)}" fill="none" stroke="${c.b ?? GH.gold}" stroke-width="${n(s * 0.28)}"/>`;
        body += dot(x, y, s * 0.18, c.c ?? GH.black);
      }
  } else if (c.kind === "madras") {
    // Madras check: a ground crossed both ways by bands of two colours and a fine line.
    body += box(X0, Y0, W, H, c.a ?? "#E8B923");
    for (let x = X0; x < X0 + W; x += s * 3) body += box(x, Y0, s, H, c.b ?? "#C8102E") + line(`M${n(x + s * 2)} ${n(Y0)} V${n(Y0 + H)}`, c.c ?? "#1A5E3A", 0.8);
    for (let y = Y0; y < Y0 + H; y += s * 3) body += `<path class="c" d="M${n(X0)} ${n(y)} h${n(W)} v${n(s)} h${n(-W)} Z" fill="${c.b ?? "#C8102E"}" fill-opacity="0.75" stroke="none"/>` + line(`M${n(X0)} ${n(y + s * 2)} H${n(X0 + W)}`, c.c ?? "#1A5E3A", 0.8);
  } else if (c.kind === "stripes") {
    body += box(X0, Y0, W, H, c.a ?? "#F4EFE4");
    for (let x = X0; x < X0 + W; x += s * 2) body += box(x, Y0, s, H, c.b ?? "#26346B");
  }
  const turned = c.turn ? ` transform="rotate(${c.turn} ${n((x0 + x1) / 2)} ${n((y0 + y1) / 2)})"` : "";
  return `<clipPath id="${id}"><path class="clip" d="${d}"/></clipPath><g clip-path="url(#${id})"><g${turned}>${body}</g></g><path d="${d}" fill="none"${w ? ` stroke-width="${w}"` : ""}/>`;
}

export const KENTE: Cloth = { kind: "kente" };

/* Flags, each in the colours its own law or custom sets out. */
export type FlagCode = "gh" | "gb" | "red-ensign" | "en" | "us" | "ng" | "de" | "nl" | "it" | "ca" | "za" | "bb" | "sr" | "chicago";

export function star(cx: number, cy: number, r: number, colour: string, points = 5): string {
  const pts = Array.from({ length: points * 2 }, (_, i) => {
    const a = rad(-90 + (i * 180) / points);
    const d = i % 2 ? r * (points === 6 ? 0.55 : 0.42) : r;
    return `${n(cx + d * Math.cos(a))} ${n(cy + d * Math.sin(a))}`;
  });
  return fill(`M${pts.join(" L")} Z`, colour);
}

function union(x: number, y: number, w: number, h: number): string {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const id = `u${hash(`${x},${y},${w},${h}`)}`;
  const diag = `M${n(x)} ${n(y)} L${n(x + w)} ${n(y + h)} M${n(x + w)} ${n(y)} L${n(x)} ${n(y + h)}`;
  return (
    `<clipPath id="${id}"><path class="clip" d="M${n(x)} ${n(y)} h${n(w)} v${n(h)} h${n(-w)} Z"/></clipPath><g clip-path="url(#${id})">` +
    box(x, y, w, h, "#012169") +
    line(diag, WHITE, h * 0.2) +
    // The red diagonals sit off-centre in the white ones, the way the flag has them.
    line(`M${n(x)} ${n(y - h * 0.03)} L${n(cx)} ${n(cy - h * 0.03)} M${n(x + w)} ${n(y + h + h * 0.03)} L${n(cx)} ${n(cy + h * 0.03)} M${n(x + w)} ${n(y + h * 0.03)} L${n(cx + w * 0.02)} ${n(cy)} M${n(x)} ${n(y + h - h * 0.03)} L${n(cx - w * 0.02)} ${n(cy)}`, "#C8102E", h * 0.067) +
    box(cx - w * 0.1, y, w * 0.2, h, WHITE) +
    box(x, cy - h * 0.17, w, h * 0.34, WHITE) +
    box(cx - w * 0.06, y, w * 0.12, h, "#C8102E") +
    box(x, cy - h * 0.1, w, h * 0.2, "#C8102E") +
    `</g>`
  );
}

/** A flag in its own colours with the pen line round it; `x, y` is the corner by the top of the pole. */
export function flag(code: FlagCode, x: number, y: number, w: number, h: number): string {
  const h3 = (a: string, b: string, c: string) => box(x, y, w, h / 3, a) + box(x, y + h / 3, w, h / 3, b) + box(x, y + (2 * h) / 3, w, h / 3, c);
  const v3 = (a: string, b: string, c: string) => box(x, y, w / 3, h, a) + box(x + w / 3, y, w / 3, h, b) + box(x + (2 * w) / 3, y, w / 3, h, c);
  let f = "";
  switch (code) {
    case "gh":
      f = h3(GH.red, GH.gold, GH.green) + star(x + w / 2, y + h / 2, h * 0.19, GH.black);
      break;
    case "ng":
      f = v3("#008751", WHITE, "#008751");
      break;
    case "de":
      f = h3("#000000", "#DD0000", "#FFCE00");
      break;
    case "nl":
      f = h3("#AE1C28", WHITE, "#21468B");
      break;
    case "it":
      f = v3("#009246", WHITE, "#CE2B37");
      break;
    case "bb":
      f = v3("#00267F", "#FFC726", "#00267F") + pen(`M${n(x + w / 2)} ${n(y + h * 0.78)} V${n(y + h * 0.2)} M${n(x + w * 0.4)} ${n(y + h * 0.3)} Q${n(x + w * 0.42)} ${n(y + h * 0.6)} ${n(x + w / 2)} ${n(y + h * 0.6)} Q${n(x + w * 0.58)} ${n(y + h * 0.6)} ${n(x + w * 0.6)} ${n(y + h * 0.3)}`, 1);
      break;
    case "sr":
      f = box(x, y, w, h, "#377E3F") + box(x, y + h * 0.2, w, h * 0.6, WHITE) + box(x, y + h * 0.3, w, h * 0.4, "#B40A2D") + star(x + w / 2, y + h / 2, h * 0.17, "#ECC81D");
      break;
    case "ca": {
      const m = x + w / 2;
      const s = h / 20;
      const leaf = `M${n(m)} ${n(y + 2.5 * s)} l${n(1.6 * s)} ${n(3 * s)} l${n(1.8 * s)} ${n(-0.8 * s)} l${n(-0.6 * s)} ${n(4.4 * s)} l${n(2.4 * s)} ${n(-2.4 * s)} l${n(0.4 * s)} ${n(1.4 * s)} l${n(2.6 * s)} ${n(-0.4 * s)} l${n(-1 * s)} ${n(2.6 * s)} l${n(1 * s)} ${n(0.6 * s)} l${n(-4.4 * s)} ${n(3.6 * s)} l${n(0.4 * s)} ${n(1.4 * s)} l${n(-4 * s)} ${n(-0.6 * s)} v${n(3.4 * s)} h${n(-0.8 * s)} v${n(-3.4 * s)} l${n(-4 * s)} ${n(0.6 * s)} l${n(0.4 * s)} ${n(-1.4 * s)} l${n(-4.4 * s)} ${n(-3.6 * s)} l${n(1 * s)} ${n(-0.6 * s)} l${n(-1 * s)} ${n(-2.6 * s)} l${n(2.6 * s)} ${n(0.4 * s)} l${n(0.4 * s)} ${n(-1.4 * s)} l${n(2.4 * s)} ${n(2.4 * s)} l${n(-0.6 * s)} ${n(-4.4 * s)} l${n(1.8 * s)} ${n(0.8 * s)} Z`;
      f = box(x, y, w / 4, h, "#D52B1E") + box(x + w / 4, y, w / 2, h, WHITE) + box(x + (3 * w) / 4, y, w / 4, h, "#D52B1E") + fill(leaf, "#D52B1E");
      break;
    }
    case "en":
      f = box(x, y, w, h, WHITE) + box(x + w * 0.43, y, w * 0.14, h, "#CE1124") + box(x, y + h * 0.39, w, h * 0.22, "#CE1124");
      break;
    case "gb":
      f = union(x, y, w, h);
      break;
    case "red-ensign":
      f = box(x, y, w, h, "#C8102E") + union(x, y, w / 2, h / 2);
      break;
    case "us": {
      const stripes = Array.from({ length: 7 }, (_, i) => box(x, y + (i * 2 * h) / 13, w, h / 13, "#B22234")).join("");
      const cw = w * 0.4;
      const ch = (h * 7) / 13;
      const stars = [0.25, 0.5, 0.75].flatMap((fy) => [0.2, 0.4, 0.6, 0.8].map((fx) => dot(x + cw * fx, y + ch * fy, Math.max(0.35, h * 0.03), WHITE))).join("");
      f = box(x, y, w, h, WHITE) + stripes + box(x, y, cw, ch, "#3C3B6E") + stars;
      break;
    }
    case "za": {
      const my = y + h / 2;
      const id = `z${hash(`${x},${y},${w},${h}`)}`;
      const pall = `M${n(x)} ${n(y)} L${n(x + w * 0.42)} ${n(my)} H${n(x + w)} M${n(x)} ${n(y + h)} L${n(x + w * 0.42)} ${n(my)}`;
      f =
        `<clipPath id="${id}"><path class="clip" d="M${n(x)} ${n(y)} h${n(w)} v${n(h)} h${n(-w)} Z"/></clipPath><g clip-path="url(#${id})">` +
        box(x, y, w, h / 2, "#E03C31") +
        box(x, my, w, h / 2, "#001489") +
        line(pall, WHITE, h * 0.34) +
        line(pall, "#007749", h * 0.2) +
        fill(`M${n(x)} ${n(y + h * 0.17)} L${n(x + w * 0.3)} ${n(my)} L${n(x)} ${n(y + h * 0.83)} Z`, "#FFB81C") +
        fill(`M${n(x)} ${n(y + h * 0.27)} L${n(x + w * 0.24)} ${n(my)} L${n(x)} ${n(y + h * 0.73)} Z`, "#000000") +
        `</g>`;
      break;
    }
    case "chicago":
      f = box(x, y, w, h, WHITE) + box(x, y + h / 6, w, h / 6, "#B3DDF2") + box(x, y + (4 * h) / 6, w, h / 6, "#B3DDF2") + [0.2, 0.4, 0.6, 0.8].map((fx) => star(x + w * fx, y + h / 2, h * 0.11, "#FF0000", 6)).join("");
      break;
  }
  return `${f}<path d="M${n(x)} ${n(y)} h${n(w)} v${n(h)} h${n(-w)} Z" fill="none" stroke-width="1.4"/>`;
}

/** A flag flying from the top of a pole whose foot is at `foot`. */
export const flagpole = (code: FlagCode, px: number, top: number, foot: number, w: number, h: number) => `${pen(`M${n(px)} ${n(foot)} V${n(top - 2)}`, 1.8)}<circle cx="${n(px)}" cy="${n(top - 3)}" r="1.7" fill="currentColor"/>${flag(code, px, top, w, h)}`;

/** A limb with an outline: the pen line, then the cloth or skin colour inside it. */
export function limb(d: string, w: number, colour: string = P): string {
  return `<path d="${d}" stroke-width="${n(w)}"/><path d="${d}" stroke="${colour}" stroke-width="${n(Math.max(0.8, w - 2.8))}"/>`;
}

const hand = (p: Pt, r: number) => `<circle cx="${p[0]}" cy="${p[1]}" r="${n(r)}" fill="${P}" stroke-width="2"/>`;

export type Top = "shirt" | "jersey" | "smock" | "kaba" | "coat" | "parka" | "gown" | "agbada" | "dress" | "koto" | "cloth";
export type Bottom = "trousers" | "skirt" | "shorts" | "none";
export type Head = "crop" | "afro" | "puff" | "bun" | "wrap" | "cap" | "mortar" | "fila" | "beanie" | "kufi" | "angisa" | "bald" | "shako";

export type Dress = {
  top?: Top;
  topCloth?: Cloth;
  bottom?: Bottom;
  bottomFill?: string;
  head?: Head;
  headCloth?: Cloth;
  l?: Arm;
  r?: Arm;
  stance?: number;
  stole?: boolean;
  sleeve?: "long" | "short";
  /** Put a hand on this point instead of giving the arm's angles. */
  reachL?: Pt;
  reachR?: Pt;
  /** The kotomisi's jacket, when it is a different cloth from the skirt. */
  jacket?: Cloth;
};

export type Figure = Scene & { hands: { l: Pt; r: Pt }; head: { x: number; y: number; r: number } };

/* Where an arm ends: the angles are from straight down, turned outward on that side. */
function reach(s: Pt, side: number, [a1, a2]: Arm, up: number, fore: number): [Pt, Pt] {
  const e: Pt = [n(s[0] + side * up * Math.sin(rad(a1))), n(s[1] + up * Math.cos(rad(a1)))];
  const w: Pt = [n(e[0] + side * fore * Math.sin(rad(a2))), n(e[1] + fore * Math.cos(rad(a2)))];
  return [e, w];
}

/** An arm that reaches for a point, its elbow bent downward; if the point is too far, the arm points at it. */
function ik(s: Pt, t: Pt, up: number, fore: number): [Pt, Pt] {
  const dx = t[0] - s[0];
  const dy = t[1] - s[1];
  const full = Math.hypot(dx, dy) || 1;
  const d = Math.min(full, up + fore - 0.5);
  const base = Math.atan2(dy, dx);
  const a = Math.acos(Math.max(-1, Math.min(1, (up * up + d * d - fore * fore) / (2 * up * d))));
  const e1: Pt = [n(s[0] + up * Math.cos(base + a)), n(s[1] + up * Math.sin(base + a))];
  const e2: Pt = [n(s[0] + up * Math.cos(base - a)), n(s[1] + up * Math.sin(base - a))];
  return [e1[1] >= e2[1] ? e1 : e2, [n(s[0] + (dx * d) / full), n(s[1] + (dy * d) / full)]];
}

/** Hair or a hat on a head at `x, y` of radius `r`; `face` 0 is front-on, 1 or -1 is in profile. */
export function headwear(x: number, y: number, r: number, head: Head, c: Cloth = { kind: "plain", a: P }, face = 0): { back: string; front: string } {
  const hairline = `M${n(x - r * 1.02)} ${n(y + r * 0.1)} C${n(x - r * 1.1)} ${n(y - r * 1.25)} ${n(x + r * 1.1)} ${n(y - r * 1.25)} ${n(x + r * 1.02)} ${n(y + r * 0.1)} C${n(x + r * 0.9)} ${n(y - r * 0.35)} ${n(x + r * 0.3)} ${n(y - r * 0.55)} ${n(x - face * r * 0.2)} ${n(y - r * 0.5)} C${n(x - r * 0.3)} ${n(y - r * 0.55)} ${n(x - r * 0.9)} ${n(y - r * 0.35)} ${n(x - r * 1.02)} ${n(y + r * 0.1)} Z`;
  const crop = fill(hairline, INK);
  switch (head) {
    case "crop":
      return { back: "", front: crop };
    case "afro":
      return { back: `<circle class="c" cx="${n(x)}" cy="${n(y - r * 0.35)}" r="${n(r * 1.5)}" fill="currentColor"/>`, front: crop };
    case "puff":
      return { back: `<circle class="c" cx="${n(x - face * r * 0.6)}" cy="${n(y - r * 1.45)}" r="${n(r * 0.75)}" fill="currentColor"/>`, front: crop };
    case "bun":
      return { back: `<circle class="c" cx="${n(x - (face || 1) * r * 0.95)}" cy="${n(y - r * 0.75)}" r="${n(r * 0.55)}" fill="currentColor"/>`, front: crop };
    case "wrap": {
      // A duku: wrapped high over the head, tied in a knot at the top with its two ends fanned out.
      const d = `M${n(x - r * 1.08)} ${n(y + r * 0.05)} C${n(x - r * 1.25)} ${n(y - r * 1.2)} ${n(x - r * 0.7)} ${n(y - r * 2.05)} ${n(x)} ${n(y - r * 2.1)} C${n(x + r * 0.7)} ${n(y - r * 2.05)} ${n(x + r * 1.25)} ${n(y - r * 1.2)} ${n(x + r * 1.08)} ${n(y + r * 0.05)} C${n(x + r * 0.6)} ${n(y - r * 0.45)} ${n(x - r * 0.6)} ${n(y - r * 0.45)} ${n(x - r * 1.08)} ${n(y + r * 0.05)} Z`;
      const fan = `M${n(x - r * 0.1)} ${n(y - r * 1.95)} C${n(x - r * 0.9)} ${n(y - r * 2.9)} ${n(x - r * 1.5)} ${n(y - r * 2.3)} ${n(x - r * 1.3)} ${n(y - r * 1.75)} C${n(x - r * 0.8)} ${n(y - r * 1.8)} ${n(x - r * 0.4)} ${n(y - r * 1.85)} ${n(x - r * 0.1)} ${n(y - r * 1.95)} Z M${n(x + r * 0.1)} ${n(y - r * 1.95)} C${n(x + r * 0.7)} ${n(y - r * 3.1)} ${n(x + r * 1.6)} ${n(y - r * 2.7)} ${n(x + r * 1.45)} ${n(y - r * 2.0)} C${n(x + r * 0.9)} ${n(y - r * 1.9)} ${n(x + r * 0.4)} ${n(y - r * 1.9)} ${n(x + r * 0.1)} ${n(y - r * 1.95)} Z`;
      return { back: "", front: cloth(fan, c, 1.8) + cloth(d, c, 2) + pen(`M${n(x - r * 0.8)} ${n(y - r * 1.2)} Q${n(x)} ${n(y - r * 1.6)} ${n(x + r * 0.85)} ${n(y - r * 1.1)}`, 1.1) };
    }
    case "angisa": {
      // The Surinamese angisa: a starched headtie folded so that one broad, pointed fold stands up and back.
      const band = `M${n(x - r * 1.08)} ${n(y + r * 0.05)} C${n(x - r * 1.2)} ${n(y - r * 1.0)} ${n(x + r * 1.2)} ${n(y - r * 1.0)} ${n(x + r * 1.08)} ${n(y + r * 0.05)} C${n(x + r * 0.6)} ${n(y - r * 0.4)} ${n(x - r * 0.6)} ${n(y - r * 0.4)} ${n(x - r * 1.08)} ${n(y + r * 0.05)} Z`;
      const fold = `M${n(x - r * 0.95)} ${n(y - r * 0.55)} C${n(x - r * 0.9)} ${n(y - r * 1.6)} ${n(x + r * 0.4)} ${n(y - r * 2.2)} ${n(x + r * 1.9)} ${n(y - r * 2.45)} C${n(x + r * 1.6)} ${n(y - r * 1.8)} ${n(x + r * 1.3)} ${n(y - r * 1.2)} ${n(x + r * 1.0)} ${n(y - r * 0.5)} Z`;
      return { back: "", front: cloth(fold, c, 1.8) + pen(`M${n(x - r * 0.3)} ${n(y - r * 0.85)} C${n(x + r * 0.1)} ${n(y - r * 1.7)} ${n(x + r * 0.9)} ${n(y - r * 2.05)} ${n(x + r * 1.8)} ${n(y - r * 2.35)}`, 1.1) + cloth(band, c, 1.8) };
    }
    case "cap":
      // A seaman's peaked cap.
      return { back: "", front: crop + shape(`M${n(x - r * 1.05)} ${n(y - r * 0.45)} C${n(x - r * 1.2)} ${n(y - r * 1.25)} ${n(x + r * 1.2)} ${n(y - r * 1.25)} ${n(x + r * 1.05)} ${n(y - r * 0.45)} Z`, c.a ?? "#1E2A44", 1.8) + shape(`M${n(x - r * 1.05)} ${n(y - r * 0.45)} H${n(x + r * 1.05)} Q${n(x + r * 0.9 * (face || 1))} ${n(y - r * 0.05)} ${n(x + (face || 1) * r * 0.2)} ${n(y - r * 0.15)} Z`, INK, 1.4) };
    case "mortar": {
      const board = `M${n(x - r * 1.7)} ${n(y - r * 1.05)} L${n(x)} ${n(y - r * 1.55)} L${n(x + r * 1.7)} ${n(y - r * 1.05)} L${n(x)} ${n(y - r * 0.6)} Z`;
      return { back: "", front: crop + shape(`M${n(x - r * 0.95)} ${n(y - r * 0.4)} V${n(y - r * 0.95)} H${n(x + r * 0.95)} V${n(y - r * 0.4)} Z`, INK, 1.4) + shape(board, INK, 1.4) + line(`M${n(x)} ${n(y - r * 1.05)} L${n(x + r * 1.5)} ${n(y - r * 0.85)} V${n(y + r * 0.2)}`, GH.gold, 1.3) + dot(x + r * 1.5, y + r * 0.3, r * 0.2, GH.gold) };
    }
    case "fila": {
      // The Yoruba fila, a soft cap whose crown folds over to one side.
      const d = `M${n(x - r * 1.05)} ${n(y - r * 0.2)} C${n(x - r * 1.1)} ${n(y - r * 1.4)} ${n(x + r * 0.6)} ${n(y - r * 1.9)} ${n(x + r * 2.0)} ${n(y - r * 1.15)} C${n(x + r * 1.7)} ${n(y - r * 0.8)} ${n(x + r * 1.3)} ${n(y - r * 0.6)} ${n(x + r * 1.05)} ${n(y - r * 0.2)} Q${n(x)} ${n(y - r * 0.55)} ${n(x - r * 1.05)} ${n(y - r * 0.2)} Z`;
      return { back: "", front: cloth(d, c, 1.8) + pen(`M${n(x - r * 0.2)} ${n(y - r * 1.35)} Q${n(x + r * 0.8)} ${n(y - r * 1.2)} ${n(x + r * 1.6)} ${n(y - r * 1.0)}`, 1.1) };
    }
    case "kufi":
      return { back: "", front: cloth(`M${n(x - r * 1.0)} ${n(y - r * 0.35)} C${n(x - r * 1.05)} ${n(y - r * 1.35)} ${n(x + r * 1.05)} ${n(y - r * 1.35)} ${n(x + r * 1.0)} ${n(y - r * 0.35)} Q${n(x)} ${n(y - r * 0.6)} ${n(x - r * 1.0)} ${n(y - r * 0.35)} Z`, c, 1.8) };
    case "beanie":
      return { back: "", front: cloth(`M${n(x - r * 1.05)} ${n(y - r * 0.15)} C${n(x - r * 1.15)} ${n(y - r * 1.5)} ${n(x + r * 1.15)} ${n(y - r * 1.5)} ${n(x + r * 1.05)} ${n(y - r * 0.15)} Z`, c, 1.8) + shape(`M${n(x - r * 1.1)} ${n(y - r * 0.5)} H${n(x + r * 1.1)} V${n(y - r * 0.05)} H${n(x - r * 1.1)} Z`, c.b ?? WHITE, 1.6) + shape(`M${n(x - r * 0.45)} ${n(y - r * 1.4)} a${n(r * 0.45)} ${n(r * 0.45)} 0 1 1 ${n(r * 0.9)} 0 a${n(r * 0.45)} ${n(r * 0.45)} 0 1 1 ${n(-r * 0.9)} 0 Z`, c.b ?? WHITE, 1.6) };
    case "shako":
      // A colonial soldier's cap: a low crown and a short peak.
      return { back: "", front: shape(`M${n(x - r * 0.95)} ${n(y - r * 0.4)} L${n(x - r * 0.8)} ${n(y - r * 1.6)} H${n(x + r * 0.8)} L${n(x + r * 0.95)} ${n(y - r * 0.4)} Z`, INK, 1.6) + pen(`M${n(x - r * 1.2)} ${n(y - r * 0.4)} H${n(x + r * 1.3)}`, 2) };
    default:
      return { back: "", front: "" };
  }
}

/**
 * A standing figure seen from the front, feet at `foot`, `h` tall to the crown. Arms are given as angles from straight
 * down, turned outward; the figure says where its hands ended up so a scene can put something in them.
 */
export function figure(x: number, foot: number, h: number, o: Dress = {}): Figure {
  const r = h * 0.072;
  const hy = foot - h + r;
  const sy = hy + r + h * 0.04;
  const sw = h * 0.112;
  const wy = foot - h * 0.55;
  const ww = h * 0.078;
  const py = foot - h * 0.47;
  const pw = h * 0.09;
  const aw = Math.max(4.6, h * 0.056);
  const st = o.stance ?? h * 0.05;
  const top = o.top ?? "shirt";
  const tc = o.topCloth ?? { kind: "plain", a: P };
  const tcol = tc.a ?? P;
  const bottom = o.bottom ?? (["gown", "agbada", "dress", "koto", "coat", "cloth"].includes(top) ? (top === "coat" || top === "agbada" ? "trousers" : "none") : "trousers");
  const bfill = o.bottomFill ?? P;
  let back = "";
  let body = "";

  // Shoes, then the legs or skirt.
  const fx = st + h * 0.03;
  const shoe = (sx: number, side: number) => fill(`M${n(sx - side * 2)} ${n(foot - h * 0.045)} Q${n(sx + side * h * 0.06)} ${n(foot - h * 0.05)} ${n(sx + side * h * 0.065)} ${n(foot)} H${n(sx - side * h * 0.025)} Q${n(sx - side * h * 0.03)} ${n(foot - h * 0.04)} ${n(sx - side * 2)} ${n(foot - h * 0.045)} Z`, INK);
  const shoes = shoe(x - fx, -1) + shoe(x + fx, 1);
  if (bottom === "trousers") {
    const k = foot - h * 0.04;
    const d = `M${n(x - pw)} ${n(py - 2)} L${n(x - fx - h * 0.05)} ${n(k)} H${n(x - fx + h * 0.035)} L${n(x)} ${n(py + h * 0.1)} L${n(x + fx - h * 0.035)} ${n(k)} H${n(x + fx + h * 0.05)} L${n(x + pw)} ${n(py - 2)} Z`;
    body += shape(d, bfill) + shoes;
  } else if (bottom === "skirt") {
    const d = `M${n(x - ww - 1)} ${n(wy)} C${n(x - pw - 3)} ${n(py + h * 0.1)} ${n(x - pw - 2)} ${n(foot - h * 0.15)} ${n(x - pw - 4)} ${n(foot - h * 0.04)} H${n(x + pw + 4)} C${n(x + pw + 2)} ${n(foot - h * 0.15)} ${n(x + pw + 3)} ${n(py + h * 0.1)} ${n(x + ww + 1)} ${n(wy)} Z`;
    body += shoes + cloth(d, o.bottomFill ? { kind: "plain", a: o.bottomFill } : tc);
  } else if (bottom === "shorts") {
    const knee = foot - h * 0.27;
    body += limb(`M${n(x - pw * 0.55)} ${n(knee - 4)} L${n(x - fx)} ${n(foot - h * 0.05)}`, aw * 1.15) + limb(`M${n(x + pw * 0.55)} ${n(knee - 4)} L${n(x + fx)} ${n(foot - h * 0.05)}`, aw * 1.15);
    body += shoes + shape(`M${n(x - pw - 1)} ${n(py - 2)} L${n(x - pw - 4)} ${n(knee)} H${n(x - 1.5)} L${n(x)} ${n(py + h * 0.07)} L${n(x + 1.5)} ${n(knee)} H${n(x + pw + 4)} L${n(x + pw + 1)} ${n(py - 2)} Z`, bfill);
  } else body += shoes;

  // The neck, under the clothes.
  body += `<path d="M${n(x - r * 0.42)} ${n(hy + r * 0.6)} V${n(sy + 3)} H${n(x + r * 0.42)} V${n(hy + r * 0.6)}" fill="${P}"/>`;

  // Arms behind the robes that cover them; in front of the rest.
  const sl: Pt = [n(x - sw + aw * 0.45), n(sy + aw * 0.55)];
  const sr: Pt = [n(x + sw - aw * 0.45), n(sy + aw * 0.55)];
  const up = h * 0.165;
  const fore = h * 0.15;
  const [el, wl] = o.reachL ? ik(sl, o.reachL, up, fore) : reach(sl, -1, o.l ?? [8, 4], up, fore);
  const [er, wr] = o.reachR ? ik(sr, o.reachR, up, fore) : reach(sr, 1, o.r ?? [8, 4], up, fore);
  const wide = top === "gown" || top === "agbada";
  const sleeveCol = tc.kind === "kente" ? GH.gold : tcol;
  const arm = (s: Pt, e: Pt, w: Pt) => {
    if (o.sleeve === "short") return limb(`M${s[0]} ${s[1]} L${e[0]} ${e[1]} L${w[0]} ${w[1]}`, aw) + limb(`M${s[0]} ${s[1]} L${n(s[0] + (e[0] - s[0]) * 0.45)} ${n(s[1] + (e[1] - s[1]) * 0.45)}`, aw * 1.25, tcol);
    return limb(`M${s[0]} ${s[1]} L${e[0]} ${e[1]} L${w[0]} ${w[1]}`, wide ? aw * 1.6 : aw, sleeveCol);
  };
  const arms = arm(sl, el, wl) + arm(sr, er, wr) + hand(wl, aw * 0.6) + hand(wr, aw * 0.6);

  // The garment.
  const shoulders = `Q${n(x + sw * 0.55)} ${n(sy - 1.5)} ${n(x + r * 0.5)} ${n(sy - 0.5)} Q${n(x)} ${n(sy + r * 0.55)} ${n(x - r * 0.5)} ${n(sy - 0.5)} Q${n(x - sw * 0.55)} ${n(sy - 1.5)} ${n(x - sw)} ${n(sy + 3)}`;
  let g = "";
  const shirt = `M${n(x - sw)} ${n(sy + 3)} C${n(x - sw - 1)} ${n(sy + h * 0.1)} ${n(x - ww - 1)} ${n(wy - h * 0.04)} ${n(x - ww)} ${n(wy)} L${n(x - pw - 1)} ${n(py + 3)} H${n(x + pw + 1)} L${n(x + ww)} ${n(wy)} C${n(x + ww + 1)} ${n(wy - h * 0.04)} ${n(x + sw + 1)} ${n(sy + h * 0.1)} ${n(x + sw)} ${n(sy + 3)} ${shoulders} Z`;
  const hemTo = (yy: number, half: number, flare = 0) => `M${n(x - sw)} ${n(sy + 3)} C${n(x - sw - 1)} ${n(sy + h * 0.12)} ${n(x - half + flare)} ${n((sy + yy) / 2)} ${n(x - half)} ${n(yy)} H${n(x + half)} C${n(x + half - flare)} ${n((sy + yy) / 2)} ${n(x + sw + 1)} ${n(sy + h * 0.12)} ${n(x + sw)} ${n(sy + 3)} ${shoulders} Z`;
  switch (top) {
    case "shirt":
    case "jersey": {
      g = cloth(shirt, tc) + (top === "jersey" ? pen(`M${n(x - r * 0.5)} ${n(sy - 0.5)} L${n(x - r * 0.9)} ${n(sy + 3)} M${n(x + r * 0.5)} ${n(sy - 0.5)} L${n(x + r * 0.9)} ${n(sy + 3)}`, 1.3) : "");
      break;
    }
    case "smock": {
      // A Northern smock: strip-woven cloth, wide from the shoulder, ending above the knee, embroidered at the neck.
      const hem = foot - h * 0.3;
      g = cloth(hemTo(hem, h * 0.2, 2), tc) + pen(`M${n(x - r * 0.5)} ${n(sy - 0.5)} L${n(x)} ${n(sy + h * 0.12)} L${n(x + r * 0.5)} ${n(sy - 0.5)}`, 1.3) + line(`M${n(x - 3)} ${n(sy + h * 0.13)} h6 M${n(x - 2)} ${n(sy + h * 0.16)} h4`, GH.gold, 1.4);
      break;
    }
    case "kaba": {
      const peplum = py + h * 0.05;
      const d = `M${n(x - sw)} ${n(sy + 3)} C${n(x - sw - 1)} ${n(sy + h * 0.1)} ${n(x - ww - 1)} ${n(wy - h * 0.04)} ${n(x - ww)} ${n(wy)} C${n(x - pw - 2)} ${n(wy + 3)} ${n(x - pw - 6)} ${n(peplum - 2)} ${n(x - pw - 7)} ${n(peplum)} Q${n(x)} ${n(peplum + 4)} ${n(x + pw + 7)} ${n(peplum)} C${n(x + pw + 6)} ${n(peplum - 2)} ${n(x + pw + 2)} ${n(wy + 3)} ${n(x + ww)} ${n(wy)} C${n(x + ww + 1)} ${n(wy - h * 0.04)} ${n(x + sw + 1)} ${n(sy + h * 0.1)} ${n(x + sw)} ${n(sy + 3)} ${shoulders} Z`;
      g = cloth(d, tc);
      break;
    }
    case "coat":
    case "parka": {
      const hem = top === "coat" ? foot - h * 0.24 : foot - h * 0.4;
      g = cloth(hemTo(hem, h * 0.14, 0), tc) + pen(`M${n(x)} ${n(sy + h * 0.05)} V${n(hem)}`, 1.2) + (top === "coat" ? pen(`M${n(x - r * 0.5)} ${n(sy - 0.5)} L${n(x - 4)} ${n(sy + h * 0.13)} M${n(x + r * 0.5)} ${n(sy - 0.5)} L${n(x + 4)} ${n(sy + h * 0.13)}`, 1.2) + [0.18, 0.26, 0.34].map((f) => `<circle cx="${n(x + 2.5)}" cy="${n(sy + h * f)}" r="0.9" fill="currentColor"/>`).join("") : pen([0.12, 0.22, 0.32].map((f) => `M${n(x - sw - 1)} ${n(sy + h * f)} Q${n(x)} ${n(sy + h * f + 3)} ${n(x + sw + 1)} ${n(sy + h * f)}`).join(" "), 1.1));
      break;
    }
    case "gown":
      g = cloth(hemTo(foot - h * 0.13, h * 0.17, -2), tc);
      break;
    case "agbada": {
      // An agbada: the great robe falls from the shoulders out past the elbows and down to the shin.
      const hem = foot - h * 0.12;
      const d = `M${n(x - sw)} ${n(sy + 2)} L${n(x - h * 0.3)} ${n(sy + h * 0.2)} L${n(x - h * 0.23)} ${n(hem)} H${n(x + h * 0.23)} L${n(x + h * 0.3)} ${n(sy + h * 0.2)} L${n(x + sw)} ${n(sy + 2)} ${shoulders} Z`;
      g = cloth(d, tc) + line(`M${n(x - r * 0.9)} ${n(sy + 1)} Q${n(x)} ${n(sy + h * 0.2)} ${n(x + r * 0.9)} ${n(sy + 1)} M${n(x - r * 0.6)} ${n(sy + h * 0.1)} Q${n(x)} ${n(sy + h * 0.26)} ${n(x + r * 0.6)} ${n(sy + h * 0.1)}`, GH.gold, 1.5) + pen(`M${n(x - h * 0.27)} ${n(sy + h * 0.26)} Q${n(x - h * 0.2)} ${n(sy + h * 0.36)} ${n(x - h * 0.24)} ${n(hem - 4)} M${n(x + h * 0.27)} ${n(sy + h * 0.26)} Q${n(x + h * 0.2)} ${n(sy + h * 0.36)} ${n(x + h * 0.24)} ${n(hem - 4)}`, 1.1);
      break;
    }
    case "dress":
      g = cloth(`M${n(x - sw)} ${n(sy + 3)} C${n(x - sw - 1)} ${n(sy + h * 0.1)} ${n(x - ww - 1)} ${n(wy - h * 0.04)} ${n(x - ww)} ${n(wy)} L${n(x - h * 0.17)} ${n(foot - h * 0.2)} H${n(x + h * 0.17)} L${n(x + ww)} ${n(wy)} C${n(x + ww + 1)} ${n(wy - h * 0.04)} ${n(x + sw + 1)} ${n(sy + h * 0.1)} ${n(x + sw)} ${n(sy + 3)} ${shoulders} Z`, tc);
      break;
    case "koto": {
      // The kotomisi: a full jacket over a skirt padded wide at the hip, falling to the ankle.
      const skirt = `M${n(x - ww)} ${n(wy)} C${n(x - h * 0.24)} ${n(wy + 2)} ${n(x - h * 0.22)} ${n(foot - h * 0.2)} ${n(x - h * 0.2)} ${n(foot - h * 0.04)} H${n(x + h * 0.2)} C${n(x + h * 0.22)} ${n(foot - h * 0.2)} ${n(x + h * 0.24)} ${n(wy + 2)} ${n(x + ww)} ${n(wy)} Z`;
      const jacket = hemTo(py + h * 0.06, h * 0.19, 4);
      g = cloth(skirt, tc) + cloth(jacket, o.jacket ?? tc);
      break;
    }
    case "cloth": {
      // Kente worn the Akan man's way: wrapped round the body and thrown over the left shoulder, the right shoulder bare.
      const d = `M${n(x - sw)} ${n(sy + 2)} Q${n(x - sw * 0.4)} ${n(sy - 2)} ${n(x + r * 0.2)} ${n(sy + 2)} L${n(x + sw + 2)} ${n(sy + h * 0.16)} C${n(x + h * 0.2)} ${n(sy + h * 0.4)} ${n(x + h * 0.19)} ${n(foot - h * 0.2)} ${n(x + h * 0.17)} ${n(foot - h * 0.05)} H${n(x - h * 0.17)} C${n(x - h * 0.2)} ${n(foot - h * 0.2)} ${n(x - h * 0.22)} ${n(sy + h * 0.4)} ${n(x - sw - 2)} ${n(sy + h * 0.15)} Z`;
      g = shape(shirt, P) + cloth(d, tc) + pen(`M${n(x - sw + 2)} ${n(sy + h * 0.08)} Q${n(x)} ${n(sy + h * 0.22)} ${n(x + sw + 2)} ${n(sy + h * 0.22)}`, 1.2);
      break;
    }
  }

  // A kente stole hangs from behind the neck down each side of the chest.
  const stole = o.stole
    ? cloth(`M${n(x - r * 0.6)} ${n(sy - 1)} L${n(x - r * 1.6)} ${n(sy - 1)} L${n(x - r * 1.3)} ${n(sy + h * 0.36)} L${n(x - r * 0.4)} ${n(sy + h * 0.36)} Z`, KENTE, 1.6) +
      cloth(`M${n(x + r * 0.6)} ${n(sy - 1)} L${n(x + r * 1.6)} ${n(sy - 1)} L${n(x + r * 1.3)} ${n(sy + h * 0.36)} L${n(x + r * 0.4)} ${n(sy + h * 0.36)} Z`, KENTE, 1.6)
    : "";

  const hw = headwear(x, hy, r, o.head ?? "crop", o.headCloth);
  const coverArms = top === "agbada";
  const ink = back + body + hw.back + (coverArms ? arms + g + hand(wl, aw * 0.6) + hand(wr, aw * 0.6) : g + arms) + stole + `<circle cx="${n(x)}" cy="${n(hy)}" r="${n(r)}" fill="${P}"/>` + hw.front;
  return { ink, tint: "", hands: { l: wl, r: wr }, head: { x, y: hy, r } };
}

/**
 * A figure seated in profile, facing `face` (1 right, -1 left), hips on a seat at `seat`. Legs run hip to knee to foot;
 * a scene can put the knee and the foot where a bike's pedal or a stool's foot needs them.
 */
export function sitter(x: number, seat: number, h: number, face: number, o: Dress & { knee?: Pt; foot?: Pt; lean?: number } = {}): Figure {
  const r = h * 0.075;
  const lean = o.lean ?? 0;
  const sx = x + face * lean;
  const sy = seat - h * 0.31;
  const hx = sx + face * h * 0.012;
  const hy = sy - h * 0.04 - r;
  const tw = h * 0.07;
  const aw = Math.max(4.6, h * 0.056);
  const tc = o.topCloth ?? { kind: "plain", a: P };
  const tcol = tc.kind === "kente" ? GH.gold : (tc.a ?? P);
  const knee: Pt = o.knee ?? [n(x + face * h * 0.24), n(seat - 2)];
  const foot: Pt = o.foot ?? [n(knee[0] + face * 2), n(seat + h * 0.24)];
  const bottom = o.bottom ?? "trousers";
  const legCol = bottom === "skirt" ? tcol : (o.bottomFill ?? P);
  let ink = "";
  // The far leg, a little behind, then the near one.
  const leg = (dx: number) => limb(`M${n(x + dx)} ${n(seat - aw * 0.5)} L${n(knee[0] + dx)} ${n(knee[1])} L${n(foot[0] + dx)} ${n(foot[1] - 3)}`, aw * 1.3, legCol) + fill(`M${n(foot[0] + dx - face * 3)} ${n(foot[1] - 4)} Q${n(foot[0] + dx + face * 8)} ${n(foot[1] - 5)} ${n(foot[0] + dx + face * 9)} ${n(foot[1])} H${n(foot[0] + dx - face * 4)} Z`, INK);
  ink += leg(-face * 3) + leg(0);
  if (bottom === "skirt") ink += cloth(`M${n(x - face * tw)} ${n(sy + h * 0.15)} L${n(x - face * tw * 1.2)} ${n(seat + 3)} L${n(knee[0] + face * 3)} ${n(knee[1] + 4)} L${n(foot[0] + face * 4)} ${n(foot[1] - 6)} L${n(foot[0] - face * 9)} ${n(foot[1] - 6)} L${n(knee[0] - face * 10)} ${n(knee[1] - 4)} Z`, tc, 2);
  // Torso: a rounded block from shoulder to hip.
  const torso = `M${n(sx - tw)} ${n(sy + 2)} Q${n(sx)} ${n(sy - 3)} ${n(sx + tw)} ${n(sy + 2)} C${n(sx + tw + 1)} ${n(sy + h * 0.12)} ${n(x + tw + 1)} ${n(seat - h * 0.08)} ${n(x + tw)} ${n(seat + 1)} H${n(x - tw)} C${n(x - tw - 1)} ${n(seat - h * 0.08)} ${n(sx - tw - 1)} ${n(sy + h * 0.12)} ${n(sx - tw)} ${n(sy + 2)} Z`;
  ink += `<path d="M${n(hx - r * 0.4)} ${n(hy + r * 0.6)} V${n(sy + 3)} H${n(hx + r * 0.4)} V${n(hy + r * 0.6)}" fill="${P}"/>`;
  const s: Pt = [n(sx + face * 1), n(sy + aw * 0.6)];
  const near = face > 0 ? o.reachR : o.reachL;
  const far = face > 0 ? o.reachL : o.reachR;
  const [e, w] = near ? ik(s, near, h * 0.165, h * 0.15) : reach(s, face, o.r ?? [30, 60], h * 0.165, h * 0.15);
  const s2: Pt = [n(s[0] - face * 2), s[1]];
  const [e2, w2] = far ? ik(s2, far, h * 0.165, h * 0.15) : near ? ik(s2, [near[0] - face * 3, near[1] + 1], h * 0.165, h * 0.15) : reach(s2, face, o.l ?? o.r ?? [30, 60], h * 0.165, h * 0.15);
  ink += limb(`M${s2[0]} ${s2[1]} L${e2[0]} ${e2[1]} L${w2[0]} ${w2[1]}`, aw, tcol) + hand(w2, aw * 0.6);
  ink += cloth(torso, tc);
  if (o.stole) ink += cloth(`M${n(sx + face * 2)} ${n(sy - 1)} L${n(sx + face * (tw - 1))} ${n(sy)} L${n(sx + face * (tw - 2))} ${n(seat - h * 0.06)} L${n(sx + face * 2)} ${n(seat - h * 0.06)} Z`, KENTE, 1.4);
  ink += limb(`M${s[0]} ${s[1]} L${e[0]} ${e[1]} L${w[0]} ${w[1]}`, aw, tcol) + hand(w, aw * 0.6);
  const hw = headwear(hx, hy, r, o.head ?? "crop", o.headCloth, face);
  ink += hw.back + `<circle cx="${n(hx)}" cy="${n(hy)}" r="${n(r)}" fill="${P}"/>` + hw.front;
  return { ink, tint: "", hands: { l: w2, r: w }, head: { x: hx, y: hy, r } };
}

/** Wavy water lines. */
export function waves(y: number, a = 14, b = 226, step = 16, sw = 1.6): string {
  let d = `M${a} ${y}`;
  for (let x = a; x < b - 1; x += step) d += ` q${step / 4} -3 ${step / 2} 0 t${step / 2} 0`;
  return pen(d, sw);
}

/** Text set in the drawings' hand. */
export const lettering = (x: number, y: number, s: string, size = 10, colour = "currentColor", anchor = "start") => `<text class="c" x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${colour}" stroke="none" text-anchor="${anchor}" style="font-family:'Shantell Sans',sans-serif">${s}</text>`;
