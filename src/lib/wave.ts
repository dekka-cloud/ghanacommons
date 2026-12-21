/**
 * A rhythm drawn as moving water. Each part of the ensemble is one ribbon across a single cycle. The ribbon swells
 * where that part strikes and thins where it rests, and its edges never stop moving, so the picture is a surface
 * and not a chart. While the rhythm plays, each ribbon lifts on its own strikes and a swell follows the pulse.
 */
export type Voice = "bell" | "shaker" | "support" | "lead";

/** How long each voice rings, in pulses. */
const RING: Record<Voice, number> = { bell: 1.2, shaker: 0.34, support: 0.6, lead: 0.95 };
const RISE = 0.11;

const heard = (level: number, since: number, voice: Voice) => (level === 2 ? 1 : 0.56) * (since < RISE ? Math.pow(since / RISE, 0.65) : Math.exp(-(since - RISE) / RING[voice]));

/** How loud one part is across a cycle, as `per` values from 0 to 1 for every pulse and one more to close the cycle. */
export function ringing(steps: number[], voice: Voice, per = 8): number[] {
  const n = steps.length;
  const at = (pulse: number) => steps[((pulse % n) + n) % n];
  return Array.from({ length: n * per + 1 }, (_, b) => {
    const now = b / per;
    let loud = 0;
    let found = 0;
    for (let back = 0; back < n && found < 2; back++) {
      const pulse = Math.floor(now) - back;
      if (!at(pulse)) continue;
      loud = Math.max(loud, heard(at(pulse), now - pulse, voice));
      found++;
      if (now - pulse >= RISE) break;
    }
    return loud;
  });
}

/** The same loudness with its corners worn off, as `cols + 1` values across the cycle: soft hills where the part strikes. */
export function swell(steps: number[], voice: Voice, cols = 120): number[] {
  const per = 8;
  const raw = ringing(steps, voice, per);
  const last = raw.length - 1;
  const reach = per * 0.3;
  const span = Math.ceil(reach * 3);
  const soft = Array.from({ length: cols + 1 }, (_, x) => {
    const at = Math.round((x / cols) * last);
    let sum = 0;
    let weight = 0;
    for (let d = -span; d <= span; d++) {
      const w = Math.exp(-(d * d) / (2 * reach * reach));
      sum += raw[(((at + d) % last) + last) % last] * w;
      weight += w;
    }
    return sum / weight;
  });
  // The loudest strike reaches full height, whatever the smoothing took off it.
  const peak = Math.max(0.001, ...soft);
  return soft.map((v) => v / peak);
}

export interface Surface {
  top: number[];
  bottom: number[];
  /** Finer lines that run inside the ribbon, like the grain of moving water. */
  inner: number[][];
}

const TAU = Math.PI * 2;

/**
 * One ribbon at one moment, as heights from -1 (the top of the picture) to 1 (the bottom).
 * `seed` sets it apart from the other ribbons, `energy` (0 to 1) is how lately its part struck,
 * and `head` is where the pulse is across the cycle, or -1 when nothing is playing.
 */
export function surface(hills: number[], seed: number, t: number, energy = 0.2, head = -1): Surface {
  const cols = hills.length - 1;
  const f = [1.15 + 0.41 * seed, 1.7 + 0.29 * seed, 2.6 + 0.37 * seed];
  const v = [0.085 + 0.017 * seed, 0.064 + 0.021 * seed, 0.11 + 0.013 * seed];
  const p = [seed * 1.9, seed * 2.7 + 1.1, seed * 0.83 + 2.4];
  const top: number[] = [];
  const bottom: number[] = [];
  const inner: number[][] = [[], [], []];
  for (let x = 0; x <= cols; x++) {
    const u = x / cols;
    const ends = Math.pow(Math.sin(Math.PI * u), 0.55);
    const gap = Math.abs(u - head);
    const near = head < 0 ? 0 : Math.exp(-Math.pow(Math.min(gap, 1 - gap), 2) / (2 * 0.05 * 0.05));
    const tall = Math.min(1, (0.06 + 0.9 * hills[x] * (0.7 + 0.3 * energy)) * (1 + 0.3 * near)) * ends;
    const drift = 0.06 * Math.sin(TAU * (u * 0.8 - t * 0.05) + seed * 1.3) * ends;
    const a = 0.6 + 0.4 * Math.sin(TAU * (u * f[0] - t * v[0]) + p[0]);
    const b = 0.6 + 0.4 * Math.sin(TAU * (u * f[1] + t * v[1]) + p[1]);
    top.push(drift - tall * a);
    bottom.push(drift + tall * b);
    inner.forEach((line, k) => {
      const lean = Math.sin(TAU * (u * (f[2] + 0.45 * k) - t * (v[2] + 0.02 * k) * (k % 2 ? -1 : 1)) + p[2] + k * 1.7);
      line.push(drift + tall * ((b - a) * 0.5 + (a + b) * 0.5 * 0.72 * lean));
    });
  }
  return { top, bottom, inner };
}

const r = (n: number) => Math.round(n * 10) / 10;

/** A line through those heights in a box `w` wide and `h` tall, as SVG path commands that continue from wherever the pen is. */
export function strand(values: number[], w: number, h: number, backwards = false): string {
  const cols = values.length - 1;
  const pts = values.map((y, i) => [(i / cols) * w, h / 2 + (y * h) / 2] as const);
  if (backwards) pts.reverse();
  return (
    pts
      .slice(1, -1)
      .map(([x, y], i) => `Q${r(x)} ${r(y)} ${r((x + pts[i + 2][0]) / 2)} ${r((y + pts[i + 2][1]) / 2)}`)
      .join("") + `L${r(pts[pts.length - 1][0])} ${r(pts[pts.length - 1][1])}`
  );
}

/** The ribbon as a closed shape, and its two edges and inner lines as open ones, for a still picture. */
export function still(s: Surface, w: number, h: number) {
  const start = (v: number[], back = false) => `M${back ? w : 0} ${r(h / 2 + (v[back ? v.length - 1 : 0] * h) / 2)}`;
  return {
    body: `${start(s.top)}${strand(s.top, w, h)}L${w} ${r(h / 2 + (s.bottom[s.bottom.length - 1] * h) / 2)}${strand(s.bottom, w, h, true)}Z`,
    lines: [s.top, s.bottom, ...s.inner].map((v) => `${start(v)}${strand(v, w, h)}`),
  };
}
