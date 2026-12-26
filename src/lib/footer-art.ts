/**
 * The footer's drawings: one small scene for each collection, with people in it where the collection is about
 * people. Each scene is two layers on a 240 by 240 grid, printed the way a two-colour job is: `tint` is the shapes
 * in the collection's colour, laid down first and a little out of register, and `ink` is the pen line over them.
 * Ink is `currentColor`; `P` fills a shape with the page so it hides what is behind it.
 */

export type Scene = { ink: string; tint: string };

export const P = "var(--bg)";
export const rad = (d: number) => (d * Math.PI) / 180;
export const n = (v: number) => Math.round(v * 10) / 10;

export type Arm = [number, number];
export type Who = { l?: Arm; r?: Arm; tint?: boolean; wrap?: boolean; hem?: number; floor?: number; stool?: boolean };

/** An arm from a shoulder: the first angle sets the upper arm, the second the forearm, both from straight down, turned outward. */
function arm(sx: number, sy: number, side: number, [a1, a2]: Arm, len: number): string {
  const ex = sx + side * len * Math.sin(rad(a1));
  const ey = sy + len * Math.cos(rad(a1));
  const hx = ex + side * len * 0.85 * Math.sin(rad(a2));
  const hy = ey + len * 0.85 * Math.cos(rad(a2));
  return `<path d="M${n(sx)} ${n(sy)} L${n(ex)} ${n(ey)} L${n(hx)} ${n(hy)}"/><circle cx="${n(hx)}" cy="${n(hy)}" r="${n(len * 0.11)}" fill="currentColor"/>`;
}

/** A standing figure in a cloth that falls to the ground, feet at `foot`, `h` tall. */
export function person(x: number, foot: number, h: number, o: Who = {}): Scene {
  const r = h * 0.095;
  const hy = foot - h + r;
  const sy = hy + r + h * 0.07;
  const w = h * 0.25;
  const hw = (o.hem ?? 0.34) * h;
  const body = `M${n(x - w / 2)} ${n(sy + 3)} C${n(x - w / 2 - 2)} ${n(sy + h * 0.28)} ${n(x - hw / 2)} ${n(foot - h * 0.22)} ${n(x - hw / 2)} ${n(foot - 2)} L${n(x + hw / 2)} ${n(foot - 2)} C${n(x + hw / 2)} ${n(foot - h * 0.22)} ${n(x + w / 2 + 2)} ${n(sy + h * 0.28)} ${n(x + w / 2)} ${n(sy + 3)} Q${n(x)} ${n(sy - 6)} ${n(x - w / 2)} ${n(sy + 3)} Z`;
  const wrap = o.wrap ? `<path d="M${n(x - r - 1)} ${n(hy - 1)} Q${n(x - r)} ${n(hy - r - 9)} ${n(x + 2)} ${n(hy - r - 8)} Q${n(x + r + 5)} ${n(hy - r - 5)} ${n(x + r + 1)} ${n(hy)}" fill="${P}"/><path d="M${n(x + r - 1)} ${n(hy - r - 5)} q6 -6 9 -1"/>` : "";
  const feet = `<path d="M${n(x - hw * 0.2)} ${n(foot - 1)} h${n(-h * 0.06)} M${n(x + hw * 0.2)} ${n(foot - 1)} h${n(h * 0.06)}"/>`;
  const ink = `${feet}<path d="${body}" fill="${o.tint ? "none" : P}"/><circle cx="${n(x)}" cy="${n(hy)}" r="${n(r)}" fill="${P}"/>${wrap}${o.l ? arm(x - w / 2 + 2, sy + 4, -1, o.l, h * 0.21) : ""}${o.r ? arm(x + w / 2 - 2, sy + 4, 1, o.r, h * 0.21) : ""}`;
  return { ink, tint: o.tint ? `<path d="${body}"/>` : "" };
}

/**
 * A seated figure: torso on a seat at `seat`, knees toward `face` (1 right, -1 left), feet on the floor at `o.floor`.
 * Nobody sits on air, so the figure gets a carved stool under it unless the scene draws its own seat (`stool: false`).
 */
export function seated(x: number, seat: number, h: number, face: number, o: Who = {}): Scene {
  const r = h * 0.1;
  const hy = seat - h * 0.62;
  const sy = hy + r + h * 0.07;
  const w = h * 0.25;
  const knee = x + face * h * 0.26;
  const torso = `M${n(x - w / 2)} ${n(sy + 3)} C${n(x - w / 2 - 3)} ${n(sy + h * 0.2)} ${n(x - w / 2 - 4)} ${n(seat - 6)} ${n(x - w / 2 - 2)} ${n(seat)} L${n(x + w / 2 + 2)} ${n(seat)} C${n(x + w / 2 + 4)} ${n(seat - 6)} ${n(x + w / 2 + 3)} ${n(sy + h * 0.2)} ${n(x + w / 2)} ${n(sy + 3)} Q${n(x)} ${n(sy - 6)} ${n(x - w / 2)} ${n(sy + 3)} Z`;
  const floor = o.floor ?? 212;
  const lap = `M${n(x - (face * w) / 2)} ${n(seat)} L${n(knee)} ${n(seat - 4)} L${n(knee + face * 2)} ${n(floor - 1)} M${n(knee - face * 8)} ${n(floor - 1)} L${n(knee + face * 6)} ${n(floor - 1)}`;
  // An Akan stool: a seat that curves up at both ends, a carved centre post and a flat foot.
  const sw = w / 2 + 2 + h * 0.04;
  const cw = w * 0.16;
  const stool =
    o.stool === false
      ? ""
      : `<path d="M${n(x - sw)} ${n(seat - 3)} Q${n(x)} ${n(seat + 5)} ${n(x + sw)} ${n(seat - 3)} L${n(x + sw - 2)} ${n(seat + 3)} Q${n(x)} ${n(seat + 8)} ${n(x - sw + 2)} ${n(seat + 3)} Z" fill="${P}"/><path d="M${n(x - cw)} ${n(seat + 6)} C${n(x - cw * 2)} ${n((seat + floor) / 2)} ${n(x - cw * 2)} ${n((seat + floor) / 2)} ${n(x - cw)} ${n(floor - 4)} M${n(x + cw)} ${n(seat + 6)} C${n(x + cw * 2)} ${n((seat + floor) / 2)} ${n(x + cw * 2)} ${n((seat + floor) / 2)} ${n(x + cw)} ${n(floor - 4)}"/><path d="M${n(x - sw + 2)} ${n(floor - 4)} H${n(x + sw - 2)} V${n(floor)} H${n(x - sw + 2)} Z" fill="${P}"/>`;
  const wrap = o.wrap ? `<path d="M${n(x - r - 1)} ${n(hy - 1)} Q${n(x - r)} ${n(hy - r - 8)} ${n(x + 2)} ${n(hy - r - 7)} Q${n(x + r + 5)} ${n(hy - r - 4)} ${n(x + r + 1)} ${n(hy)}" fill="${P}"/>` : "";
  const ink = `${stool}<path d="${lap}"/><path d="${torso}" fill="${o.tint ? "none" : P}"/><circle cx="${n(x)}" cy="${n(hy)}" r="${n(r)}" fill="${P}"/>${wrap}${o.l ? arm(x - w / 2 + 2, sy + 4, -1, o.l, h * 0.2) : ""}${o.r ? arm(x + w / 2 - 2, sy + 4, 1, o.r, h * 0.2) : ""}`;
  return { ink, tint: o.tint ? `<path d="${torso}"/>` : "" };
}

export const join = (...s: Scene[]): Scene => ({ ink: s.map((x) => x.ink).join(""), tint: s.map((x) => x.tint).join("") });
export const ink = (s: string): Scene => ({ ink: s, tint: "" });
export const tint = (s: string): Scene => ({ ink: "", tint: s });
export const ground = (y = 212, a = 14, b = 226) => ink(`<path d="M${a} ${y} H${b}"/>`);
export const text = (x: number, y: number, s: string, size = 15, rot = 0) => `<text x="${x}" y="${y}" font-size="${size}" fill="currentColor" stroke="none" transform="rotate(${rot} ${x} ${y})" style="font-family:'Shantell Sans',sans-serif">${s}</text>`;

export const SCENES: Record<string, () => Scene> = {
  /* Two people meet and their handshake ends in a snap of the fingers. */
  peoples: () =>
    join(
      tint(`<circle cx="120" cy="132" r="30"/>`),
      person(76, 212, 150, { r: [18, 62], tint: true }),
      person(164, 212, 156, { l: [18, 62], wrap: true }),
      ink(`<path d="M114 116 l-4 -9 M121 113 v-10 M128 116 l5 -8"/>`),
      ground(),
    ),

  /* A road north, a signpost, and the sun low over the savanna. */
  regions: () =>
    join(
      tint(`<circle cx="170" cy="96" r="34"/>`),
      ink(`<path d="M14 130 H226"/><path d="M104 130 C96 160 70 186 36 212 M136 130 C150 162 178 188 214 212"/><path d="M120 146 v8 M120 168 v12 M120 194 v16" stroke-dasharray="none"/>`),
      ink(`<path d="M58 212 V118"/><path d="M40 118 H98 L106 126 L98 134 H40 Z" fill="${P}"/>${text(48, 131, "Tamale", 12)}`),
      ink(`<path d="M168 130 q6 -18 4 -30 M168 112 q-8 -6 -14 -4 M170 104 q8 -8 14 -6"/>`),
    ),

  /* The Golden Stool, set on its own, the light behind it. */
  kingdoms: () =>
    join(
      tint(`<circle cx="120" cy="104" r="64"/>`),
      ink(`<path d="M56 78 Q120 116 184 78 Q186 92 176 100 Q120 132 64 100 Q54 92 56 78 Z" fill="${P}"/><path d="M66 84 Q120 112 174 84"/>`),
      ink(`<path d="M108 120 V164 H132 V120" fill="${P}"/><path d="M80 110 V166 M160 110 V166 M92 116 V166 M148 116 V166"/><path d="M64 166 H176 V180 H64 Z" fill="${P}"/>`),
      ink(`<path d="M44 212 H196 M54 212 V196 H186 V212"/><path d="M196 100 q10 2 12 12 M200 120 l10 6"/>`),
      ground(214),
    ),

  /* The door of no return at Cape Coast, with the sea and the light beyond it. */
  places: () =>
    join(
      tint(`<path d="M92 210 V120 A28 28 0 0 1 148 120 V210 Z"/>`),
      ink(`<path d="M20 210 V60 H220 V210"/><path d="M20 60 V48 H40 V60 M60 60 V48 H80 V60 M160 60 V48 H180 V60 M200 60 V48 H220 V60"/>`),
      ink(`<path d="M92 210 V120 A28 28 0 0 1 148 120 V210"/><path d="M92 150 H148" stroke-width="1.6"/><path d="M96 160 q4 -3 8 0 M134 158 q4 -3 8 0 M100 174 q5 -3 10 0 M130 176 q5 -3 10 0 M94 196 H146"/>`),
      person(120, 196, 46, { l: [8, 4], r: [8, 4] }),
      ink(`<path d="M40 100 h20 M40 140 h20 M180 100 h20 M180 140 h20"/>`),
      ground(210),
    ),

  /* A trader under her umbrella, and a woman passing with a load on her head. */
  markets: () =>
    join(
      tint(`<path d="M30 84 Q96 30 162 84 Z"/>`),
      ink(`<path d="M30 84 Q96 30 162 84 Z"/><path d="M30 84 q11 10 22 0 t22 0 t22 0 t22 0 t22 0 t22 0"/><path d="M96 54 V212"/>`),
      seated(70, 168, 100, 1, { r: [40, 70], wrap: true }),
      ink(`<path d="M104 160 H158 V172 H104 Z" fill="${P}"/><path d="M110 160 q8 -16 16 0 M128 160 q8 -16 16 0 M146 160 q6 -12 10 0"/><path d="M112 172 V212 M150 172 V212"/>`),
      ink(`<path d="M178 76 q6 -12 12 0 q6 -14 12 0 q6 -12 12 0" fill="${P}"/><path d="M170 76 Q196 98 222 76 Z" fill="${P}"/><path d="M186 88 q10 -4 20 0"/>`),
      person(196, 212, 124, { l: [162, 172], r: [162, 172], wrap: false }),
      ground(),
    ),

  /* A trotro with its mate leaning out of a window to call the stops, the driver at the wheel and a slogan on the board above. */
  transport: () =>
    join(
      tint(`<path d="M30 112 H196 Q214 112 216 136 V168 H30 Z"/>`),
      ink(`<path d="M24 104 H198 Q220 104 222 134 V172 H24 Z" fill="none"/><path d="M40 116 H78 V138 H40 Z M88 116 H126 V138 H88 Z M136 116 H174 V138 H136 Z M184 116 H206 Q214 118 214 138 H184 Z" fill="${P}"/>`),
      ink(`<path d="M34 84 H150 V104 H34 Z" fill="${P}"/>${text(42, 99, "God dey", 14)}`),
      ink(`<circle cx="62" cy="176" r="16" fill="${P}"/><circle cx="62" cy="176" r="5"/><circle cx="186" cy="176" r="16" fill="${P}"/><circle cx="186" cy="176" r="5"/>`),
      ink(`<path d="M98 138 Q99 126 107 125 Q115 126 116 138" fill="${P}"/><circle cx="108" cy="116" r="7" fill="${P}"/><path d="M114 129 L124 146 L131 122"/><circle cx="131" cy="121" r="2.4" fill="currentColor"/><path d="M128 112 l2 -5 M134 113 l4 -4"/>`),
      ink(`<circle cx="198" cy="125" r="5" fill="${P}"/><path d="M204 132 l6 4"/>`),
      ground(194),
    ),

  /* The canopy walkway at Kakum, with one walker halfway across. */
  nature: () =>
    join(
      tint(`<circle cx="120" cy="58" r="30"/>`),
      ink(`<path d="M34 212 V96 M206 212 V90"/>${[[34, 70, 1], [206, 64, -1]].map(([x, y]) => [[-20, 6, 20], [0, -10, 24], [20, 4, 20], [-6, 20, 18], [10, 20, 18]].map(([dx, dy, r]) => `<circle cx="${x + dx}" cy="${y + dy}" r="${r}" fill="${P}"/>`).join("")).join("")}${[[34, 70], [206, 64]].map(([x, y]) => [[-20, 6, 20], [0, -10, 24], [20, 4, 20], [-6, 20, 18], [10, 20, 18]].map(([dx, dy, r]) => `<circle cx="${x + dx}" cy="${y + dy}" r="${r - 3}" fill="${P}" stroke="none"/>`).join("")).join("")}`),
      ink(`<path d="M34 112 Q120 150 206 112 M34 124 Q120 162 206 124"/>${[54, 74, 94, 114, 134, 154, 174, 194].map((x) => { const y = 112 + 38 * (1 - ((x - 120) / 86) ** 2); return `<path d="M${x} ${n(y - 2)} V${n(y + 12)}"/>`; }).join("")}`),
      person(128, 148, 30, { l: [30, 30], r: [30, 30] }),
      ground(),
    ),

  /* An old portrait on a wall, the way families keep the people they remember. */
  lives: () =>
    join(
      tint(`<rect x="76" y="60" width="88" height="110"/>`),
      ink(`<path d="M120 22 L80 52 M120 22 L160 52"/><circle cx="120" cy="22" r="3" fill="currentColor"/><rect x="68" y="52" width="104" height="128" fill="none"/><rect x="76" y="60" width="88" height="112" fill="none"/>`),
      ink(`<circle cx="120" cy="100" r="17" fill="${P}"/><path d="M90 172 Q92 132 120 128 Q148 132 150 172" fill="${P}"/><path d="M104 140 l16 16 l16 -16"/>`),
      ink(`<path d="M150 200 h40 M150 200 v-14 h40 v14"/><path d="M162 186 v-12 M162 170 q-4 -6 0 -10 q4 4 0 10"/>`),
      ground(214),
    ),

  /* A mosque and a church against the same morning sky. */
  faith: () =>
    join(
      tint(`<circle cx="120" cy="120" r="46"/>`),
      ink(`<path d="M30 212 V128 H96 V212"/><path d="M30 128 Q63 80 96 128" fill="${P}"/><path d="M63 96 V86 M60 84 a4 4 0 1 0 6 -4"/><path d="M106 212 V60 H118 V212"/><path d="M106 60 L112 46 L118 60"/>`),
      ink(`<path d="M140 212 V132 L172 104 L204 132 V212"/><path d="M164 104 V70 H180 V104 M172 54 V70 M166 60 H178"/><path d="M162 212 V180 Q172 166 182 180 V212"/>`),
      ground(),
    ),

  /* An outdooring at dawn: an elder lifts the new child to the sky while the family watches. */
  customs: () =>
    join(
      tint(`<path d="M50 212 A70 70 0 0 1 190 212 Z"/>`),
      ink(`<path d="M102 42 Q118 24 138 40 Q140 56 120 60 Q100 58 102 42 Z" fill="${P}"/><circle cx="111" cy="39" r="6" fill="${P}"/><path d="M118 48 Q126 44 134 48"/>`),
      person(120, 212, 150, { l: [165, 199], r: [165, 199], wrap: true }),
      person(46, 212, 96, { r: [20, 40] }),
      person(196, 212, 84, { l: [10, 10], wrap: true }),
      ink(`<path d="M120 16 v-6 M98 22 l-4 -5 M142 22 l4 -5"/>`),
      ground(),
    ),

  /* A chief dances under a state umbrella that a bearer turns above him. */
  festivals: () =>
    join(
      tint(`<path d="M36 82 Q120 0 204 82 Z"/>`),
      ink(`<path d="M36 82 Q120 0 204 82 Z"/><path d="M36 82 ${Array.from({ length: 8 }, () => "q10.5 14 21 0").join(" ")}"/><path d="M120 40 V22 M120 82 V150"/><circle cx="120" cy="16" r="6" fill="${P}"/>`),
      person(92, 212, 112, { l: [130, 160], r: [60, 30], wrap: true }),
      person(152, 212, 120, { l: [60, 190] }),
      ink(`<path d="M24 60 q-6 12 2 22 M216 60 q6 12 -2 22"/>`),
      ground(),
    ),

  /* A child's name chalked on a slate on its easel, the day she was born beside it. */
  names: () =>
    join(
      tint(`<rect x="40" y="56" width="160" height="104" rx="6"/>`),
      ink(`<rect x="34" y="50" width="172" height="116" rx="10" fill="none"/><rect x="44" y="60" width="152" height="96" rx="4" fill="none"/>${text(68, 104, "Akosua", 30, -3)}${text(72, 136, "born on a Sunday", 13, -3)}`),
      ink(`<path d="M52 172 L40 214 M188 172 L200 214 M120 172 L128 214"/><path d="M30 166 H210 V173 H30 Z" fill="${P}"/><path d="M150 166 l24 -3 l0.6 -5 l-24 3 z" fill="${P}"/>`),
      ground(214),
    ),

  /* Two women pounding fufu, one lifting the pestle while the other turns the dough. */
  food: () =>
    join(
      tint(`<path d="M94 164 H146 L140 210 H100 Z"/>`),
      ink(`<path d="M90 160 H150 L142 210 H98 Z" fill="none"/><path d="M96 172 H144"/>`),
      person(62, 212, 150, { r: [100, 175], wrap: true }),
      ink(`<path d="M100 18 L122 156" stroke-width="5"/>`),
      seated(176, 186, 110, -1, { l: [40, 40] }),
      ink(`<path d="M104 4 l-2 -4 M96 8 l-5 -2"/>`),
      ground(),
    ),

  /* Oware on a stool between two players. */
  games: () =>
    join(
      tint(`<rect x="76" y="140" width="88" height="22" rx="10"/>`),
      ink(`<rect x="72" y="136" width="96" height="26" rx="12" fill="none"/>${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${84 + i * 14.4}" cy="149" r="4"/>`).join("")}<path d="M90 162 V188 M150 162 V188 M80 188 H160"/>`),
      seated(44, 176, 110, 1, { r: [50, 80] }),
      seated(196, 176, 110, -1, { l: [40, 60], wrap: true }),
      ground(),
    ),

  /* A boy strikes the ball between two stones on a dusty pitch. */
  sport: () =>
    join(
      tint(`<circle cx="176" cy="92" r="28"/>`),
      ink(`<circle cx="74" cy="64" r="13" fill="${P}"/><path d="M76 78 L84 130"/><path d="M78 90 L52 104 M78 90 L104 82"/><path d="M84 130 L70 168 L74 208 M84 130 L118 150 L136 142"/><circle cx="150" cy="140" r="10" fill="${P}"/><path d="M146 133 l6 4 l-2 7"/>`),
      ink(`<path d="M160 140 q10 -2 20 2 M162 148 q12 0 22 4"/><path d="M190 212 q4 -10 12 0 M210 212 q4 -10 12 0"/><path d="M40 212 q4 -10 12 0"/>`),
      ground(),
    ),

  /* Pupils in rows facing the teacher at the blackboard. */
  schools: () =>
    join(
      tint(`<rect x="110" y="40" width="112" height="70"/>`),
      ink(`<rect x="104" y="34" width="124" height="82" fill="none"/>${text(118, 66, "2 + 3 = 5", 18)}${text(118, 96, "Ama, Kofi, Yaw", 12)}`),
      person(78, 176, 128, { r: [120, 140] }),
      ink(`${[30, 66, 102, 138, 174, 210].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 188 : 194}" r="11" fill="${P}"/><path d="M${x - 16} 214 Q${x} ${i % 2 ? 196 : 202} ${x + 16} 214" fill="${P}"/>`).join("")}`),
    ),

  /* A drummer at the talking drums, sticks raised. */
  rhythms: () =>
    join(
      tint(`<ellipse cx="80" cy="102" rx="26" ry="7"/><ellipse cx="160" cy="96" rx="24" ry="7"/>`),
      ink(`<path d="M54 102 L62 200 H98 L106 102" fill="${P}"/><ellipse cx="80" cy="102" rx="26" ry="7" fill="none"/><path d="M136 96 L142 200 H178 L184 96" fill="${P}"/><ellipse cx="160" cy="96" rx="24" ry="7" fill="none"/>${[70, 86].map((x) => `<path d="M${x} 110 L${x + 2} 196"/>`).join("")}`),
      person(120, 212, 140, { l: [150, 120], r: [150, 120] }),
      ink(`<path d="M68 74 Q74 58 90 60 L96 66 M172 74 Q166 56 150 56 L144 62"/><path d="M60 40 q-6 -8 0 -16 M180 36 q6 -8 0 -16"/>`),
      ground(),
    ),

  /* A palm-wine guitarist on a stool under a tree. */
  music: () =>
    join(
      tint(`<circle cx="92" cy="152" r="18"/><circle cx="116" cy="146" r="13"/>`),
      ink(`<path d="M186 212 V70"/><path d="M186 70 Q160 30 112 40 M186 70 Q210 36 236 50 M186 84 Q206 70 230 84 M186 70 Q176 44 150 30"/>`),
      seated(70, 176, 132, 1, { l: [40, 70], r: [70, 100], stool: false }),
      ink(`<circle cx="92" cy="152" r="18" fill="none"/><circle cx="116" cy="146" r="13" fill="none"/><circle cx="102" cy="150" r="5" fill="currentColor"/><path d="M126 142 L176 116"/><path d="M174 110 l10 -4 l4 8 l-10 4 z" fill="${P}"/><path d="M56 176 V212 M88 176 V212 M50 176 H94"/>`),
      ink(`<path d="M204 130 q6 -6 0 -12 M214 136 q12 -14 0 -28"/>`),
      ground(),
    ),

  /* A dancer mid-step, her cloth swinging out with the turn. */
  dance: () =>
    join(
      tint(`<path d="M96 120 Q60 170 40 206 H170 Q150 160 132 120 Z"/>`),
      person(116, 212, 170, { l: [120, 160], r: [100, 60], tint: true, hem: 0.5, wrap: true }),
      ink(`<path d="M40 206 q20 -10 40 -2 M160 196 q14 6 24 -2"/><path d="M196 60 q8 10 0 20 M206 52 q14 18 0 36"/>`),
      ground(),
    ),

  /* An open-air film show: a screen, a beam from the projector and the heads of the crowd. */
  film: () =>
    join(
      tint(`<path d="M206 180 L40 52 H160 Z"/>`),
      ink(`<rect x="34" y="40" width="132" height="86" fill="${P}"/><path d="M42 126 V212 M158 126 V212"/>`),
      person(92, 118, 60, { l: [40, 20], r: [130, 160] }),
      ink(`<path d="M120 118 l18 -30 l10 30"/>`),
      ink(`<rect x="196" y="168" width="28" height="20" fill="${P}"/><circle cx="204" cy="162" r="7" fill="${P}"/><circle cx="218" cy="162" r="7" fill="${P}"/>`),
      ink(`${[40, 70, 100, 130, 160].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 190 : 196}" r="11" fill="${P}"/><path d="M${x - 16} 214 Q${x} 198 ${x + 16} 214" fill="${P}"/>`).join("")}`),
    ),

  /* A sign painter on his ladder, lettering a barber's board. */
  art: () =>
    join(
      tint(`<rect x="30" y="34" width="132" height="76"/>`),
      ink(`<rect x="24" y="28" width="144" height="88" fill="none"/>${text(36, 60, "Sure Cut", 20)}${text(36, 84, "Barbering Salon", 13)}<circle cx="138" cy="70" r="12" fill="${P}"/><path d="M128 66 q10 -12 20 0"/>`),
      ink(`<path d="M182 212 L204 60 M214 212 L232 60"/>${[90, 120, 150, 180].map((y) => `<path d="M${n(182 + ((212 - y) * 22) / 152)} ${y} H${n(214 + ((212 - y) * 18) / 152)}"/>`).join("")}`),
      person(206, 150, 92, { l: [130, 120] }),
      ink(`<path d="M167 65 L152 71"/><path d="M152 71 l-4 2" stroke-width="4.5"/>`),
      ground(),
    ),

  /* A tailor at a treadle machine, the cloth running off the table. */
  fashion: () =>
    join(
      tint(`<path d="M124 126 Q170 132 186 170 Q196 196 222 210 L210 212 Q180 200 166 172 Q150 140 120 136 Z"/>`),
      ink(`<path d="M80 126 H200"/><path d="M110 126 V96 H160 V106 H128 V126"/><path d="M126 106 V116"/><path d="M100 126 V200 M184 126 V200 M100 200 H184"/><circle cx="142" cy="184" r="12" fill="none"/>`),
      seated(64, 160, 120, 1, { r: [60, 100] }),
      ink(`<path d="M124 126 Q170 132 186 170 Q196 196 222 210" fill="none"/>`),
      ground(),
    ),

  /* A weaver at the narrow loom, the finished strip rolling toward her. */
  crafts: () =>
    join(
      tint(`<rect x="108" y="128" width="20" height="60"/>`),
      ink(`<path d="M70 40 H170 M86 40 V100 M154 40 V100"/><path d="M96 70 H144 V86 H96 Z M96 92 H144 V106 H96 Z" fill="${P}"/><path d="M120 40 V70 M108 106 L104 128 M132 106 L136 128 M114 106 L112 128 M126 106 L128 128"/><path d="M108 128 H128 V188 H108 Z" fill="none"/>${[136, 148, 160, 172, 184].map((y) => `<path d="M108 ${y} H128"/>`).join("")}`),
      seated(60, 176, 120, 1, { r: [70, 50] }),
      ink(`<path d="M128 140 L226 120 M128 150 L226 150"/><circle cx="214" cy="164" r="12" fill="${P}"/><path d="M214 150 V152"/>`),
      ground(),
    ),

  /* A carved akuaba on a plinth under the gallery light. */
  objects: () =>
    join(
      tint(`<path d="M104 10 H136 L180 170 H60 Z"/>`),
      ink(`<path d="M98 10 H142"/><ellipse cx="120" cy="64" rx="28" ry="24" fill="${P}"/><path d="M120 88 V110 M98 110 H142 M120 110 V156 Q120 166 112 170 H128 Q120 166 120 156"/>`),
      ink(`<path d="M70 170 H170 V212 H70 Z" fill="${P}"/><path d="M180 196 H216 V212 H180 Z" fill="${P}"/><path d="M186 204 h20"/>`),
      ground(212),
    ),

  /* The chief's linguist speaks, holding his staff with its carved top. */
  proverbs: () =>
    join(
      tint(`<path d="M150 40 q14 -20 28 0 v18 h-28 z"/>`),
      person(100, 212, 160, { r: [70, 150], wrap: false }),
      ink(`<path d="M164 58 V212" stroke-width="4"/><path d="M150 58 h28"/><circle cx="164" cy="30" r="7" fill="${P}"/><path d="M156 52 q8 -14 16 0"/>`),
      ink(`<path d="M44 66 q-10 6 -10 16 M36 54 q-16 12 -16 28"/>`),
      ground(),
    ),

  /* A grandmother telling Ananse stories by the fire, the children listening. */
  stories: () =>
    join(
      tint(`<path d="M120 206 Q100 184 112 162 Q118 176 124 168 Q122 150 134 140 Q132 168 146 180 Q144 200 120 206 Z"/><circle cx="196" cy="40" r="18"/>`),
      seated(52, 176, 132, 1, { r: [80, 120], wrap: true }),
      ink(`<path d="M120 206 Q100 184 112 162 Q118 176 124 168 Q122 150 134 140 Q132 168 146 180 Q144 200 120 206 Z" fill="none"/><path d="M98 210 L144 200 M100 200 L146 210"/>`),
      seated(184, 196, 70, -1, { l: [30, 40] }),
      seated(214, 196, 62, -1, {}),
      ink(`<path d="M196 22 q-14 18 0 36 q-10 -18 0 -36" fill="currentColor"/>`),
      ground(),
    ),

  /* A cloth being printed: a hand lifts the calabash stamp, the dye pot beside it. */
  symbols: () =>
    join(
      tint(`${[52, 96, 140].map((x) => `<circle cx="${x}" cy="180" r="16"/>`).join("")}<ellipse cx="196" cy="182" rx="22" ry="8"/>`),
      ink(`<path d="M20 160 H170 V206 H20"/>${[52, 96, 140].map((x) => `<circle cx="${x}" cy="180" r="16" fill="none"/><circle cx="${x}" cy="180" r="9"/><circle cx="${x}" cy="180" r="3" fill="currentColor"/>`).join("")}`),
      ink(`<path d="M176 178 Q196 214 216 178" fill="${P}"/><ellipse cx="196" cy="178" rx="22" ry="8" fill="none"/>`),
      ink(`<path d="M128 110 Q150 96 172 110 Q150 124 128 110 Z" fill="${P}"/><path d="M140 104 L148 60 M152 104 L152 60 M164 104 L156 60"/><path d="M146 60 h12"/>`),
      ink(`<path d="M240 23 Q206 32 162 52 L167 64 Q208 46 240 39 Z" fill="${P}"/><path d="M150 56 Q152 48 160 50 Q168 54 166 62 Q162 68 154 66 Z" fill="${P}"/><path d="M152 62 q4 2 8 0"/><path d="M146 52 v-6 M138 56 l-4 -4"/>`),
    ),

  /* A girl reading on the floor, chin in her hand, feet in the air. */
  reading: () =>
    join(
      tint(`<path d="M50 190 L72 180 L94 190 L72 198 Z"/>`),
      ink(`<path d="M120 196 Q118 170 132 166 L188 172 Q200 176 198 196 Z" fill="${P}"/><path d="M190 178 L206 140 L222 132 M180 180 L194 146 L206 138"/><circle cx="114" cy="150" r="15" fill="${P}"/><path d="M128 172 L106 190 L92 188"/><circle cx="92" cy="188" r="2.6" fill="currentColor"/>`),
      ink(`<path d="M50 190 L72 180 L94 190 L72 198 Z" fill="${P}"/><path d="M72 180 V198"/><path d="M56 190 L68 185 M76 185 L88 190"/>`),
      ink(`<path d="M40 70 L40 112 M24 92 h32 M28 76 l24 32 M52 76 l-24 32"/><circle cx="40" cy="92" r="7" fill="currentColor"/>${text(60, 74, "Ananse", 15, 6)}`),
      ground(198),
    ),

  /* A radio on the window sill and an old man listening in. */
  recordings: () =>
    join(
      tint(`<rect x="110" y="116" width="76" height="48" rx="8"/>`),
      ink(`<rect x="104" y="110" width="88" height="56" rx="10" fill="none"/><circle cx="130" cy="138" r="13"/><path d="M152 128 H178 M152 138 H178 M152 148 H170"/><path d="M180 110 L196 74"/><path d="M100 166 V70 H226 V166 M92 166 H232 M92 171 H232"/><path d="M163 70 V104"/>`),
      seated(52, 178, 120, 1, { r: [70, 120] }),
      ink(`<path d="M200 128 q8 10 0 20 M210 120 q14 18 0 36"/>`),
      ground(),
    ),

  /* An archivist lifting down a box of letters. */
  archives: () =>
    join(
      tint(`<rect x="134" y="58" width="44" height="30"/>`),
      ink(`<path d="M130 40 V212 M226 40 V212 M130 96 H226 M130 152 H226"/>${[140, 172, 200].map((x) => `<rect x="${x}" y="108" width="22" height="44" fill="${P}"/><rect x="${x}" y="164" width="22" height="48" fill="${P}"/>`).join("")}<rect x="182" y="58" width="36" height="38" fill="${P}"/>`),
      person(82, 212, 150, { r: [150, 120] }),
      ink(`<rect x="128" y="54" width="44" height="30" fill="none"/><path d="M128 62 H172"/>`),
      ground(),
    ),

  /* A census worker chalks the house number beside the door. */
  data: () =>
    join(
      tint(`<path d="M110 72 L178 32 L232 72 V212 H110 Z"/>`),
      ink(`<path d="M104 76 L172 32 L238 76 M112 72 V212 H232 V72"/><path d="M150 212 V150 H182 V212"/><rect x="196" y="120" width="24" height="24" fill="${P}"/>${text(118, 112, "GSS 0147", 13, -4)}${text(122, 130, "PHC 21", 13, -4)}`),
      person(62, 212, 150, { r: [70, 120], l: [30, 120] }),
      ink(`<rect x="70" y="108" width="18" height="24" rx="2" fill="${P}"/>`),
      ground(),
    ),

  /* Two neighbours greet across the morning, each in their own language. */
  languages: () =>
    join(
      person(70, 212, 150, { r: [70, 100], wrap: true, tint: true }),
      person(170, 212, 146, { l: [70, 100] }),
      ink(`${text(26, 46, "Maakye", 17, -6)}${text(146, 40, "Desiba", 17, 5)}`),
      ground(),
    ),

  /* Midnight on 6 March 1957: a speaker on the platform, his arm raised, and the crowd below him. */
  history: () =>
    join(
      tint(`<path d="M40 44 H200 V70 H40 Z"/>`),
      ink(`<path d="M40 44 H200 V70 H40 Z" fill="none"/>${text(56, 63, "Freedom and justice", 14)}<path d="M50 70 V150 M190 70 V150 M70 150 H170 V170 H70 Z"/>`),
      person(120, 150, 70, { r: [160, 175], l: [20, 30] }),
      ink(`${[22, 56, 90, 124, 158, 192, 222].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 186 : 192}" r="11" fill="${P}"/><path d="M${x - 16} 214 Q${x} ${i % 2 ? 196 : 202} ${x + 16} 214" fill="${P}"/>`).join("")}`),
    ),

  /* Two friends meet on the street and the first word is chale. */
  words: () =>
    join(
      tint(`<path d="M20 30 H118 V76 H60 L44 92 L48 76 H20 Z"/>`),
      ink(`<path d="M20 30 H118 V76 H60 L44 92 L48 76 H20 Z" fill="none"/>${text(30, 62, "Chale!", 26, -3)}${text(160, 70, "Ei!", 24, 6)}`),
      person(70, 212, 120, { r: [100, 140] }),
      person(168, 212, 128, { l: [120, 160], wrap: true }),
      ground(),
    ),

  /* A cloth seller holds up a wax print by the name the market gave it. */
  cloth: () =>
    join(
      tint(`<path d="M110 52 H210 V168 H110 Z"/>`),
      ink(`<path d="M110 52 H210 V168 H110 Z" fill="none"/>${[[134, 80], [174, 80], [154, 112], [134, 144], [174, 144]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${P}"/><circle cx="${x}" cy="${y}" r="4" fill="currentColor"/>`).join("")}<path d="M150 168 v14 h40 v-14" fill="${P}"/>${text(152, 180, "Nsubra", 11)}`),
      person(66, 212, 150, { r: [120, 120], l: [40, 20], wrap: true }),
      ink(`<path d="M14 190 h34 v22 h-34 z M18 184 h26 M22 178 h18" fill="${P}"/>`),
      ground(),
    ),

  /* A traveller reaches the sign at the edge of town, the kum tree beside it. */
  "place-names": () =>
    join(
      tint(`<circle cx="186" cy="80" r="40"/>`),
      ink(`<path d="M186 212 V112"/>${[[-22, 4, 22], [0, -14, 26], [24, 2, 22], [-8, 20, 18], [14, 20, 18]].map(([dx, dy, r]) => `<circle cx="${186 + dx}" cy="${80 + dy}" r="${r}" fill="${P}"/>`).join("")}${[[-22, 4, 22], [0, -14, 26], [24, 2, 22], [-8, 20, 18], [14, 20, 18]].map(([dx, dy, r]) => `<circle cx="${186 + dx}" cy="${80 + dy}" r="${r - 3}" fill="${P}" stroke="none"/>`).join("")}`),
      ink(`<path d="M106 212 V120 M142 212 V120"/><rect x="92" y="88" width="66" height="36" fill="${P}"/>${text(98, 106, "Akwaaba", 11)}${text(98, 120, "Kumasi", 13)}`),
      person(50, 212, 132, { r: [40, 70] }),
      ink(`<path d="M74 150 q10 0 12 12 v20 h-14 z" fill="${P}"/>`),
      ground(),
    ),

  /* Masons replaster a mud mosque, standing on the timbers that stick out of its walls. */
  architecture: () =>
    join(
      tint(`<path d="M60 212 L66 100 H176 L182 212 Z M44 212 L58 56 Q66 40 74 56 L88 212 Z"/>`),
      ink(`<path d="M60 212 L66 100 H176 L182 212"/>${[78, 98, 118, 138, 158].map((x) => `<path d="M${x} 100 L${x + 6} 86 L${x + 12} 100" fill="${P}"/>`).join("")}<path d="M44 212 L58 56 Q66 40 74 56 L88 212 Z" fill="none"/><path d="M66 46 V34"/>${[[52, 96], [84, 96], [50, 140], [86, 140], [48, 184], [88, 184], [70, 120], [70, 164], [120, 130], [150, 130], [120, 170], [150, 170]].map(([x, y]) => `<path d="M${x - 7} ${y} h14" stroke-width="4"/>`).join("")}<path d="M120 212 V180 Q132 166 144 180 V212"/>`),
      person(212, 212, 104, { l: [130, 140] }),
      ground(),
    ),

  /* The susu collector marks a trader's card at her stall. */
  money: () =>
    join(
      tint(`<rect x="96" y="96" width="44" height="58" rx="3"/>`),
      seated(52, 176, 124, 1, { r: [60, 100], wrap: true }),
      ink(`<path d="M84 176 H150 M92 176 V212 M144 176 V212"/><path d="M96 154 q8 -10 16 0 q8 -10 16 0" fill="${P}"/>`),
      ink(`<rect x="96" y="96" width="44" height="58" rx="3" fill="none"/>${text(102, 114, "Susu", 13, -4)}<path d="M104 124 h28 M104 132 h28 M104 140 h20"/>${[0, 1, 2, 3].map((i) => `<path d="M${105 + i * 7} 145 l3 4 l4 -7"/>`).join("")}`),
      person(188, 212, 140, { l: [60, 110] }),
      ground(),
    ),

  /* Someone home after a long time away, and the embrace at the gate. */
  diaspora: () =>
    join(
      tint(`<circle cx="120" cy="96" r="44"/>`),
      person(104, 212, 148, { r: [85, 20], wrap: true }),
      person(140, 212, 152, { l: [85, 20] }),
      ink(`<rect x="176" y="168" width="40" height="44" rx="4" fill="${P}"/><path d="M188 168 v-8 h16 v8 M176 186 h40"/><path d="M24 212 V120 H40 V212 M24 140 H40"/>`),
      ground(),
    ),

  /* A vendor holds up the day's paper at the traffic light. */
  press: () =>
    join(
      tint(`<path d="M120 60 L196 52 L202 128 L126 136 Z"/>`),
      ink(`<path d="M120 60 L196 52 L202 128 L126 136 Z" fill="${P}"/>${text(126, 78, "Gold Coast", 13, -6)}${text(127, 94, "Leader", 15, -6)}<path d="M130 108 L192 101 M131 116 L193 109 M132 124 L170 120"/>`),
      person(80, 212, 150, { r: [100, 150], l: [20, 40] }),
      ink(`<path d="M30 160 h24 v52 h-24 z" fill="${P}"/><path d="M34 168 h16 M34 176 h16 M34 184 h16"/>`),
      ground(),
    ),

  /* A skater rides along the flat toward the ramp, arms out for balance. */
  scenes: () =>
    join(
      tint(`<path d="M150 212 Q206 212 210 140 H226 V212 Z"/>`),
      ink(`<path d="M150 212 Q206 212 210 140 H226"/><path d="M210 140 V212"/>`),
      person(96, 196, 136, { l: [70, 100], r: [80, 60], hem: 0.3 }),
      ink(`<path d="M68 198 Q70 202 74 202 H118 Q122 202 124 198"/><circle cx="78" cy="207" r="4" fill="${P}"/><circle cx="114" cy="207" r="4" fill="${P}"/>`),
      ground(212, 14, 150),
    ),

  /* A street of houses with a kiosk on the corner, and someone walking home. */
  neighbourhoods: () =>
    join(
      tint(`<rect x="28" y="120" width="56" height="92"/><rect x="140" y="104" width="60" height="108"/>`),
      ink(`<path d="M28 212 V120 H84 V212 M22 124 L56 98 L90 124"/><path d="M44 140 h12 v14 h-12 z M62 140 h12 v14 h-12 z M50 212 v-26 h14 v26" fill="${P}"/>`),
      ink(`<path d="M140 212 V104 H200 V212 M134 108 H206"/><path d="M150 122 h14 v14 h-14 z M176 122 h14 v14 h-14 z M150 152 h14 v14 h-14 z M176 152 h14 v14 h-14 z M162 212 v-28 h16 v28" fill="${P}"/>`),
      person(108, 212, 112, { r: [10, 20], hem: 0.3 }),
      ink(`<path d="M212 212 V170 H228 M212 178 H228"/>`),
      ground(),
    ),
};
