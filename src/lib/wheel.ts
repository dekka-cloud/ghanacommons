/** Geometry for the year wheel: twelve petals round a centre, January at the top and the year running clockwise. A petal reaches further the more its month holds. */

export const WHEEL = { size: 440, hole: 84, min: 104, max: 196, gap: 1.6 };

const at = (radius: number, degrees: number): [number, number] => {
  const a = ((degrees - 90) * Math.PI) / 180;
  return [radius * Math.cos(a), radius * Math.sin(a)];
};
const n = (v: number) => Number(v.toFixed(1));

export interface Petal {
  month: number;
  count: number;
  /** The petal's outline. */
  d: string;
  /** Where the count is written, inside the petal near its tip. */
  tip: [number, number];
  /** Where the month's name is written, just past the petal's tip. */
  name: [number, number];
  /** A short step outward along the petal's middle, used to lift the chosen one. */
  out: [number, number];
}

export function petals(counts: number[]): Petal[] {
  const most = Math.max(1, ...counts);
  return counts.map((count, month) => {
    const from = month * 30 + WHEEL.gap / 2;
    const to = (month + 1) * 30 - WHEEL.gap / 2;
    const mid = month * 30 + 15;
    const reach = count ? WHEEL.min + (WHEEL.max - WHEEL.min) * (count / most) : WHEEL.hole + 6;
    const [ax, ay] = at(WHEEL.hole, from);
    const [bx, by] = at(reach, from);
    const [cx, cy] = at(reach, to);
    const [dx, dy] = at(WHEEL.hole, to);
    const [ox, oy] = at(7, mid);
    return {
      month,
      count,
      d: `M${n(ax)} ${n(ay)}L${n(bx)} ${n(by)}A${n(reach)} ${n(reach)} 0 0 1 ${n(cx)} ${n(cy)}L${n(dx)} ${n(dy)}A${WHEEL.hole} ${WHEEL.hole} 0 0 0 ${n(ax)} ${n(ay)}Z`,
      tip: at(reach - 13, mid).map(n) as [number, number],
      name: at(reach + 17, mid).map(n) as [number, number],
      out: [n(ox), n(oy)],
    };
  });
}
