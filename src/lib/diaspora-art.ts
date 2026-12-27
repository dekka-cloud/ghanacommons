/**
 * Drawings for the diaspora globe: one for each place abroad and one for Ghana, in the pen-and-print hand of the
 * footer, with people from pen-people.ts. Each living community gets the thing its host city is loved for, drawn so
 * it is known at a glance, with a Ghanaian beside it or a Ghanaian touch in it; where flags fly, the host's flies too.
 * A place whose records are about slavery or killing gets a still landscape, with no joke and no flags.
 */
import { ground, ink, join, n, P, tint, type Scene } from "./footer-art";
import { box, cloth, dot, fill, figure, flag, GH, headwear, INK, KENTE, lettering, line, pen, shape, sitter, waves, WHITE, type Pt } from "./pen-people";

const thin = (d: string, w = 1.2) => pen(d, w);
const circle = (x: number, y: number, r: number, colour = P, w?: number) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${colour}"${w ? ` stroke-width="${w}"` : ""}/>`;
const wheel = (x: number, y: number, r: number) => `${circle(x, y, r, INK)}${circle(x, y, r * 0.42, P, 1.6)}`;
/** Spokes for a bicycle wheel. */
const spokes = (x: number, y: number, r: number) => thin(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 8; return `M${n(x + r * Math.cos(a))} ${n(y + r * Math.sin(a))} L${n(x - r * Math.cos(a))} ${n(y - r * Math.sin(a))}`; }).join(" "), 0.8);
/** A triangle of bunting hanging from the string at a point. */
const pennant = (p: Pt, colour: string) => shape(`M${n(p[0] - 4.5)} ${n(p[1])} L${n(p[0] + 4.5)} ${n(p[1])} L${n(p[0])} ${n(p[1] + 10)} Z`, colour, 1.1);
const along = (a: Pt, c: Pt, b: Pt, t: number): Pt => [n((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0]), n((1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1])];
/** A candle in a glass with its flame. */
const candle = (x: number, base: number) => shape(`M${x - 4} ${base} V${base - 10} H${x + 4} V${base} Z`, P, 1.6) + fill(`M${x} ${base - 12} q-3 -4 0 -9 q3 5 0 9 Z`, GH.gold) + thin(`M${x} ${base - 10} v-2`, 1);
/** Sugar cane: a jointed stalk and its long leaves. */
const cane = (x: number, top: number, lean = 1) => `${pen(`M${x} 214 Q${x + lean * 3} ${(214 + top) / 2} ${x + lean * 2} ${top}`, 2)}${thin([0.25, 0.45, 0.65].map((f) => `M${x - 3} ${n(214 - (214 - top) * f)} h6`).join(" "))}${line(`M${x + lean * 2} ${top} q${lean * 10} -10 ${lean * 22} -4 M${x + lean * 2} ${top} q${-lean * 8} -12 ${-lean * 18} -10 M${x + lean * 2} ${top + 14} q${-lean * 12} -8 ${-lean * 22} 0 M${x + lean * 2} ${top + 26} q${lean * 12} -8 ${lean * 22} 2 M${x + lean * 2} ${top + 42} q${-lean * 10} -6 ${-lean * 18} 4`, "#4E8A3E", 1.8)}`;
/** A palm: a leaning trunk with rings and a crown of fronds. */
const palm = (x: number, top: number, lean = 1) => `${pen(`M${x} 214 Q${x - lean * 2} ${(214 + top) / 2} ${x + lean * 6} ${top}`, 2.2)}${thin([0.2, 0.4, 0.6, 0.8].map((f) => `M${n(x - 3 + lean * 6 * f * f)} ${n(214 - (214 - top) * f)} h6`).join(" "), 1)}${pen([[-22, 6], [-16, -10], [0, -16], [16, -10], [22, 8], [8, 14]].map(([dx, dy]) => `M${x + lean * 6} ${top} q${n(dx / 2)} ${n(dy - 6)} ${dx} ${dy}`).join(" "), 1.8)}`;
const cypress = (x: number, base: number, h: number) => shape(`M${x} ${base} C${x - 7} ${base - h * 0.4} ${x - 5} ${base - h * 0.8} ${x} ${base - h} C${x + 5} ${base - h * 0.8} ${x + 7} ${base - h * 0.4} ${x} ${base} Z`, P, 1.6);

/* Colours of things, taken from the things. */
const BUS = "#D4252B";
const CAB = "#F7B500";
const BRICK = "#A4513A";
const DELFT = "#244A98";
const JOLLOF = "#D9562A";
const VESPA = "#93CDB8";
const JACARANDA = "#8E6CC6";

/* The default figure options for people dressed in a wax print. */
const wax = (a: string, b = GH.gold, c = GH.black) => ({ kind: "wax" as const, a, b, c, s: 4 });

export const GLOBE_SCENES: Record<string, () => Scene> = {
  /* London: Elizabeth Tower with Ghana's flag at the top, street-party bunting in the Union flag's colours and
     Ghana's, and a red Routemaster on the 36 to Peckham with a passenger in a kente duku upstairs. */
  london: () => {
    const a: Pt = [74, 104];
    const c: Pt = [146, 134];
    const b: Pt = [221, 86];
    const colours = ["#C8102E", WHITE, "#012169", GH.gold, GH.green];
    return join(
      tint(`<path d="M36 214 V112 H70 V214 Z"/>`),
      // Tower: the shaft with its panelled faces, the clock stage, the belfry and the spire.
      ink(`${pen("M36 214 V112 M70 112 V214")}${thin("M42 118 V210 M48 118 V210 M58 118 V210 M64 118 V210", 1)}${thin("M36 140 H70 M36 166 H70 M36 190 H70", 1.1)}${thin("M44 126 v8 q2 -3 4 0 v-8 M58 126 v8 q2 -3 4 0 v-8 M44 150 v8 q2 -3 4 0 v-8 M58 150 v8 q2 -3 4 0 v-8", 0.9)}`),
      ink(`${shape("M32 112 V74 H74 V112 Z", P)}${line("M37 79 H69 V107 H37 Z", "#B58B2A", 1.4)}${circle(53, 93, 14.5, "#F3EEDF", 1.8)}${line(`M${53 - 16.2} 93 a16.2 16.2 0 1 0 32.4 0 a16.2 16.2 0 1 0 -32.4 0`, "#B58B2A", 1.6)}${thin(Array.from({ length: 12 }, (_, i) => { const t = (i * Math.PI) / 6; return `M${n(53 + 11 * Math.sin(t))} ${n(93 - 11 * Math.cos(t))} L${n(53 + 13.5 * Math.sin(t))} ${n(93 - 13.5 * Math.cos(t))}`; }).join(" "), 1)}${pen("M53 93 L46.5 89 M53 93 L62.5 87.5", 1.6)}${circle(53, 93, 1.4, INK)}${pen("M30 74 V66 l2 -6 l2 6 V74 M72 74 V66 l2 -6 l2 6 V74", 1.4)}`),
      ink(`${shape("M36 74 V58 H70 V74 Z", P)}${thin("M40 72 V64 Q43.5 59 47 64 V72 M49.5 72 V64 Q53 59 56.5 64 V72 M59 72 V64 Q62.5 59 66 64 V72", 1)}${shape("M34 58 L53 24 L72 58 Z", P)}${thin("M44 50 l3 -6 l3 6 M56 50 l3 -6 l3 6 M50 38 l3 -6 l3 6", 1)}${pen("M53 24 V4", 1.6)}${circle(53, 23, 2, "#B58B2A", 1)}${flag("gh", 53, 4, 22, 14)}`),
      // The lamp post the bunting is tied to, behind the bus.
      ink(`${pen("M222 204 V86", 2)}${shape("M216 86 H228 L226 72 H218 Z", P, 1.6)}${thin("M222 72 V66", 1.6)}`),
      ink(`${thin(`M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`, 1)}${[0.08, 0.17, 0.26, 0.35, 0.44, 0.53, 0.62, 0.71, 0.8, 0.89].map((t, i) => pennant(along(a, c, b, t), colours[i % colours.length])).join("")}`),
      // The bus: two decks, the cream band, the route blind, and someone upstairs in a kente headwrap.
      ink(`${shape("M104 204 V142 Q104 128 118 128 H216 Q224 128 224 138 V204 Z", BUS)}${box(104, 160, 120, 4, "#F1E4C3")}${pen("M104 160 H224 M104 164 H224", 1)}`),
      ink(
        [[108, 130], [134, 156], [160, 182], [186, 208]]
          .map(([x0, x1]) => shape(`M${x0} 136 H${x0 + 20} V154 H${x0} Z`, P, 1.6) + shape(`M${x1 - 22} 168 H${x1 - 2} V186 H${x1 - 22} Z`, P, 1.6))
          .join("") + shape("M106 165 H132 V177 H106 Z", INK, 1.2) + lettering(119, 170.6, "36", 5, WHITE, "middle") + lettering(119, 175.6, "Peckham", 4.6, WHITE, "middle") + shape("M108 178 H128 V188 H108 Z", P, 1.6),
      ),
      ink(`${circle(146, 149, 4.6)}${headwear(146, 149, 4.6, "wrap", { kind: "kente", s: 1.4 }).front}`),
      ink(`${wheel(124, 204, 11)}${wheel(200, 204, 11)}`),
      ground(214),
    );
  },

  /* Liverpool: the Royal Liver Building with a Liver Bird on each tower, an Elder Dempster ship of the West Africa run
     flying the Red Ensign at the stern and Ghana's flag at the foremast, and a seaman ashore with his kit bag. */
  liverpool: () => {
    const sea = figure(102, 214, 74, { top: "coat", topCloth: { kind: "plain", a: "#24314F" }, bottomFill: "#24314F", head: "cap", l: [10, 2], r: [12, 6] });
    const [hx, hy] = sea.hands.r;
    const bird = (cx: number, flip: boolean) => `<g transform="translate(${cx} 50) scale(${flip ? -1.25 : 1.25} 1.25)">${fill("M-4 0 C-7 -6 -6 -12 -2 -14 C0 -17 1 -20 4 -21 C6 -22 8 -21 8.5 -20 L13 -19 L8.5 -18 C7 -16 4 -15 3 -12 C5 -8 4 -3 3 0 Z", INK)}${fill("M-3 -11 C-9 -14 -13 -21 -12 -28 C-9 -22 -6 -18 -1 -15 Z M1 -12 C5 -17 6 -24 4 -30 C8 -24 9 -17 4 -10 Z", INK)}${line("M12 -19 q3 2 2 6 M13 -16 l3 1", "#3F7A4A", 1.2)}${pen("M-2 0 v2 M2 0 v2", 1)}</g>`;
    return join(
      tint(`<path d="M116 196 H226 V214 H116 Z"/>`),
      ink(`${shape("M16 214 V130 H116 V214 Z", P)}${thin([138, 152, 166, 180, 194].map((y) => [22, 34, 46, 58, 72, 84, 96, 106].map((x) => `M${x} ${y} h6 v8 h-6 Z`).join(" ")).join(" "), 0.9)}${shape("M56 214 V202 Q66 192 76 202 V214 Z", P, 1.4)}`),
      ...[36, 96].map((cx, i) =>
        ink(
          `${shape(`M${cx - 12} 130 V84 H${cx + 12} V130 Z`, P)}${circle(cx, 104, 9.5, "#F3EEDF", 1.6)}${thin(Array.from({ length: 12 }, (_, k) => { const t = (k * Math.PI) / 6; return `M${n(cx + 7.5 * Math.sin(t))} ${n(104 - 7.5 * Math.cos(t))} L${n(cx + 9 * Math.sin(t))} ${n(104 - 9 * Math.cos(t))}`; }).join(" "), 0.8)}${pen(`M${cx} 104 L${cx - 4} 101 M${cx} 104 L${cx + 5} 100`, 1.3)}` +
            `${shape(`M${cx - 10} 84 V70 H${cx + 10} V84 Z`, P, 1.6)}${thin(`M${cx - 6} 84 V70 M${cx} 84 V70 M${cx + 6} 84 V70`, 1)}${shape(`M${cx - 11} 70 Q${cx} 52 ${cx + 11} 70 Z`, P, 1.6)}${pen(`M${cx} 56 V50`, 1.4)}${bird(cx, i === 1)}`,
        ),
      ),
      // The ship.
      ink(`${shape("M124 172 H226 L218 196 H134 Z", INK)}${box(136, 191, 82, 4, "#B23A2E")}${shape("M150 172 V156 H206 V172 Z", P, 1.6)}${[158, 168, 178, 188, 198].map((x) => circle(x, 164, 1.8, P, 1)).join("")}${shape("M164 156 V146 H196 V156 Z", P, 1.6)}${thin("M168 150 h24", 1)}`),
      ink(`${shape("M176 146 L178 122 H192 L194 146 Z", "#CFA54E", 1.6)}${box(178, 122, 14, 6, INK)}${thin("M184 118 q-4 -6 2 -10 q6 -4 0 -10", 1.2)}${pen("M140 172 V116 M212 172 V124", 1.6)}${thin("M140 118 L176 130 M212 126 L192 134", 0.8)}${flag("gh", 140, 116, 13, 8.5)}${pen("M224 172 V150", 1.4)}${flag("red-ensign", 224, 150, 14, 9)}`),
      ink(waves(204, 118, 226, 14, 1.2)),
      sea,
      // The kit bag hangs from his hand by its cord.
      ink(`${pen(`M${hx} ${hy} L${hx + 4} ${hy + 6}`, 1.2)}${shape(`M${hx - 2} ${hy + 6} H${hx + 12} Q${hx + 16} ${hy + 22} ${hx + 12} ${hy + 34} H${hx - 2} Q${hx - 6} ${hy + 22} ${hx - 2} ${hy + 6} Z`, "#E9E0CC", 1.6)}${thin(`M${hx - 3} ${hy + 12} H${hx + 13}`, 1)}`),
      ground(214, 14, 118),
    );
  },

  /* Sheffield: Arthur Wharton, the first Black professional footballer, hanging from the crossbar in Sheffield
     United's red and white stripes with the ball caught between his knees, as the story of him goes; the steel city's
     chimneys behind and England's flag at the corner. */
  sheffield: () =>
    join(
      tint(`<path d="M14 198 H226 V214 H14 Z"/>`),
      ink(`<clipPath id="goal-net"><path class="clip" d="M46 72 H194 V214 H46 Z"/></clipPath><g clip-path="url(#goal-net)">${thin([...Array.from({ length: 19 }, (_, i) => `M${46 + i * 12} 72 L${i * 12 - 26} 214`), ...Array.from({ length: 19 }, (_, i) => `M${i * 12 - 26} 72 L${46 + i * 12} 214`)].join(" "), 0.7)}</g>`),
      ink(`${shape("M206 214 V146 H214 V214 Z", P, 1.6)}${shape("M216 214 V160 H224 V214 Z", P, 1.6)}${thin("M210 142 q-4 -8 3 -14 q7 -6 0 -14 M220 156 q4 -6 -2 -12", 1.2)}`),
      ink(`${shape("M40 72 H46 V214 H40 Z", P, 1.8)}${shape("M194 72 H200 V214 H194 Z", P, 1.8)}${shape("M38 66 H202 V72 H38 Z", P, 1.8)}`),
      ink(`${pen("M24 214 V172", 1.6)}${flag("en", 24, 172, 14, 9)}`),
      // Wharton: arms up to the bar, the striped shirt, knickerbockers, the ball between his knees, dark stockings.
      ink(`${["M113 100 L111 70", "M127 100 L129 70"].map((d) => `<path d="${d}" stroke-width="5.4"/><path d="${d}" stroke="${WHITE}" stroke-width="2.6"/>`).join("")}${circle(111, 69, 3.4, P, 1.8)}${circle(129, 69, 3.4, P, 1.8)}`),
      ink(`${pen("M116 92 V100 M124 92 V100", 1.6)}${cloth("M109 100 Q120 96 131 100 L132 130 H108 Z", { kind: "stripes", a: WHITE, b: "#D71920", s: 2.6 }, 2)}${pen("M116 100 L120 105 L124 100", 1.2)}`),
      ink(`${circle(120, 167, 11, "#8B5A2B", 1.8)}${thin("M112 162 Q120 159 128 162 M116 164 v5 M120 163 v5 M124 164 v5 M110 172 Q120 176 130 172", 1)}`),
      ink(`${["M112 146 L107 166 L101 190", "M128 146 L133 166 L139 190"].map((d) => `<path d="${d}" stroke-width="6.4"/><path d="${d}" stroke="#25304A" stroke-width="3.6"/>`).join("")}${fill("M95 189 h9 q4 0 4 4 h-15 Z M136 189 h9 q4 0 4 4 h-15 Z", INK)}`),
      ink(`${shape("M108 130 H132 L134 150 H123 L120 142 L117 150 H106 Z", WHITE, 1.8)}`),
      ink(`${circle(120, 85, 7.6)}${headwear(120, 85, 7.6, "crop").front}`),
      ground(214),
    ),

  /* Amsterdam: canal houses with step, neck and bell gables and their hoisting beams, and a woman in kaba and duku
     cycling by on a Dutch bike, tulips in the crate on the front with the Dutch and Ghanaian flags among them. */
  amsterdam: () => {
    const rider = sitter(150, 156, 100, 1, { top: "kaba", topCloth: wax("#C4482E"), bottom: "skirt", head: "wrap", headCloth: wax("#C4482E"), lean: 8, knee: [170, 158], foot: [166, 196], reachR: [182, 138], reachL: [180, 140] });
    return join(
      tint(`<path d="M14 214 V96 H18 V88 H22 V80 H26 V72 H32 V80 H36 V88 H40 V96 H44 V214 Z M76 214 V104 C76 88 84 82 92 72 C100 82 108 88 108 104 V214 Z"/>`),
      ink(`${pen("M14 214 V96 H18 V88 H22 V80 H26 V72 H32 V80 H36 V88 H40 V96 H44 V214")}${shape("M44 214 V100 Q46 92 52 90 V74 H68 V90 Q74 92 76 100 V214 Z", P)}${pen("M52 74 Q60 66 68 74 M76 214 V104 C76 88 84 82 92 72 C100 82 108 88 108 104 V214")}`),
      ink(thin([[19, 104], [19, 132], [19, 160], [49, 104], [49, 132], [49, 160], [81, 108], [81, 136], [81, 164]].map(([x, y]) => `M${x} ${y} h20 v20 h-20 Z M${x + 10} ${y} v20 M${x} ${y + 10} h20`).join(" "), 1) + pen("M26 76 h6 M56 80 h8 M88 80 h8", 1.6) + thin("M29 76 v6 M60 80 v6 M92 80 v6", 1) + shape("M22 214 V194 Q29 186 36 194 V214 Z", P, 1.4) + shape("M84 214 V196 Q92 188 100 196 V214 Z", P, 1.4)),
      // The bike: an upright step-through with a rear rack, chain guard and the crate on its front carrier.
      ink(`${circle(130, 194, 19, "none")}${spokes(130, 194, 18)}${circle(204, 194, 19, "none")}${spokes(204, 194, 18)}${pen("M130 194 L162 196 L150 152 M162 196 Q172 170 190 150 L204 194 M190 150 L188 140 M178 136 Q186 134 192 140 M112 170 H146 M114 170 L130 194")}${shape("M140 186 H174 Q176 196 166 199 H148 Q138 196 140 186 Z", INK, 1.4)}${shape("M144 150 Q150 146 158 150 L156 154 H146 Z", INK, 1.4)}`),
      rider,
      ink(`${shape("M194 150 H224 L222 172 H196 Z", "#C89C68", 1.8)}${thin("M200 150 V172 M206 150 V172 M212 150 V172 M218 150 V172 M195 160 H223", 1)}${[[200, 134, GH.red], [206, 130, GH.gold], [212, 136, "#E0405A"], [218, 132, GH.gold]].map(([x, y, c]) => `${line(`M${x} 150 V${y}`, GH.green, 1.6)}${shape(`M${Number(x) - 3.5} ${y} Q${Number(x) - 4} ${Number(y) - 7} ${x} ${Number(y) - 8} Q${Number(x) + 4} ${Number(y) - 7} ${Number(x) + 3.5} ${y} Q${x} ${Number(y) + 3} ${Number(x) - 3.5} ${y} Z`, String(c), 1.2)}`).join("")}${pen("M197 150 V116 M223 150 V120", 1.4)}${flag("nl", 197, 116, 12, 8)}${flag("gh", 223, 120, 12, 8)}`),
      ground(214),
    );
  },

  /* Delft: a Delft tile, its corners and roundel painted in Delft blue, with the town's skyline (the Nieuwe Kerk and a
     windmill) and Kwasi Boachi, who studied mining here in the 1840s, reading on an Asante stool. */
  delft: () => {
    const kb = sitter(112, 160, 70, 1, { top: "coat", topCloth: { kind: "plain", a: P }, bottomFill: P, head: "crop", knee: [128, 160], foot: [130, 182], reachR: [134, 140], reachL: [131, 142] });
    const corner = (x: number, y: number, sx: number, sy: number) => `M${x + sx * 4} ${y + sy * 26} Q${x + sx * 4} ${y + sy * 4} ${x + sx * 26} ${y + sy * 4} M${x + sx * 10} ${y + sy * 10} L${x + sx * 20} ${y + sy * 20} M${x + sx * 14} ${y + sy * 6} q${sx * 6} ${sy * 4} ${sx * 2} ${sy * 10} M${x + sx * 6} ${y + sy * 14} q${sx * 4} ${sy * 6} ${sx * 10} ${sy * 2}`;
    return join(
      ink(`${shape("M28 28 H212 V212 H28 Z", "#F6F2E8", 2.2)}`),
      ink(
        `<g style="--bg:#F6F2E8" stroke="${DELFT}">` +
          pen([corner(28, 28, 1, 1), corner(212, 28, -1, 1), corner(212, 212, -1, -1), corner(28, 212, 1, -1)].join(" "), 1.6) +
          circle(120, 120, 74, "none", 1.8) +
          circle(120, 120, 69, "none", 1) +
          thin("M54 150 H186", 1.4) +
          // The Nieuwe Kerk's tower, stage on stage, and a windmill with its sails.
          shape("M150 150 V120 H162 V150 Z M152 120 V106 H160 V120 Z M153.5 106 V96 H158.5 V96 Z", P, 1.4) +
          shape("M153.5 96 L156 78 L158.5 96 Z", P, 1.4) +
          thin("M156 78 v-5 M174 150 V136 H184 V150", 1.2) +
          shape("M64 150 L67 124 H77 L80 150 Z", P, 1.4) +
          thin("M72 124 L58 110 M72 124 L86 110 M72 124 L58 138 M72 124 L86 138 M61 113 l4 -3 M83 113 l-4 -3", 1.3) +
          thin("M92 150 q8 -4 14 0 M186 150 q-6 -4 -12 0", 1) +
          // The Asante stool, carved with a centre post, with its flat foot on the floor.
          shape("M100 159 Q112 167 124 159 L123 164 Q112 170 101 164 Z", P, 1.4) +
          pen("M108 166 C104 172 104 176 108 180 M116 166 C120 172 120 176 116 180 M112 167 V180", 1.3) +
          shape("M101 180 H123 V184 H101 Z", P, 1.4) +
          thin("M66 184 H176", 1.4) +
          kb.ink +
          shape("M126 141 L134 136 L142 141 V149 L134 145 L126 149 Z", P, 1.4) +
          thin("M134 136 V145", 1) +
          `</g>`,
      ),
    );
  },

  /* Hamburg: the Elbphilharmonie, its glass waves on the brick Kaispeicher, the harbour's container cranes, and a box
     ship registered in Tema flying Ghana's flag at the stern and Germany's at the mast, the courtesy a ship pays. */
  hamburg: () =>
    join(
      tint(`<path d="M14 198 H226 V214 H14 Z"/>`),
      ink(`${shape("M14 146 V112 Q24 96 34 108 Q46 86 60 104 Q74 82 88 102 Q100 92 112 106 V146 Z", P)}${thin("M14 122 H112 M14 134 H112", 0.8)}${thin("M22 132 Q28 124 34 132 M48 120 Q54 112 60 120 M74 130 Q80 122 86 130 M92 118 Q98 112 104 118", 1.2)}`),
      ink(`${shape("M14 198 V146 H112 V198 Z", BRICK)}${[150, 160, 170, 180, 190].map((y) => [18, 26, 34, 42, 50, 58, 66, 74, 82, 90, 98, 106].map((x) => box(x, y, 3.4, 5, "#4A2A20")).join("")).join("")}`),
      ink(`${pen("M172 196 V90 M208 196 V90", 2)}${thin("M172 120 L208 150 M208 120 L172 150 M172 150 L208 180 M208 150 L172 180", 1)}${shape("M140 84 H232 V92 H140 Z", P, 1.6)}${pen("M150 92 V112", 1.2)}${shape("M144 112 H156 V120 H144 Z", P, 1.4)}`),
      // The ship.
      ink(`${shape("M112 198 L118 170 H226 V198 Z", "#1E2B47")}${lettering(198, 190, "TEMA", 8, WHITE, "middle")}`),
      ink(
        [
          [124, 158, "#E27424"], [140, 158, "#2F5D8C"], [156, 158, "#3B7D4F"], [172, 158, "#B33A2E"], [188, 158, "#E27424"],
          [128, 146, "#B33A2E"], [144, 146, "#E5B23B"], [160, 146, "#2F5D8C"], [176, 146, "#3B7D4F"],
        ]
          .map(([x, y, c]) => shape(`M${x} ${y} h15 v11 h-15 Z`, String(c), 1.3) + thin(`M${Number(x) + 4} ${y} v11 M${Number(x) + 8} ${y} v11 M${Number(x) + 11} ${y} v11`, 0.6))
          .join(""),
      ),
      ink(`${shape("M206 170 V140 H224 V170 Z", P, 1.6)}${thin("M209 146 h12 M209 152 h12", 1)}${pen("M215 140 V124", 1.2)}${flag("de", 215, 124, 12, 8)}${pen("M226 170 V150", 1.4)}${flag("gh", 226, 150, 13, 8.5)}`),
      ink(waves(206, 14, 226, 16, 1.2)),
    ),

  /* Brescia: a Vespa on the road below the hills of Lombardy, a campanile and cypresses behind, the rider in a kaba with
     a kente band on her helmet, and the Italian and Ghanaian flags on the whip at the back. */
  brescia: () => {
    const rider = sitter(114, 154, 104, 1, { top: "kaba", topCloth: wax("#1F6E5A"), bottom: "skirt", head: "bald", lean: 12, knee: [140, 156], foot: [146, 192], reachR: [162, 114], reachL: [160, 116] });
    const { x, y, r } = rider.head;
    return join(
      tint(`<path d="M14 168 Q60 130 110 150 Q160 124 226 154 V176 H14 Z"/>`),
      ink(`${pen("M14 168 Q60 130 110 150 Q160 124 226 154")}${shape("M54 146 V108 H66 V146 Z", P, 1.6)}${thin("M57 116 h6 M57 124 h6", 1)}${shape("M54 108 L60 96 L66 108 Z", P, 1.6)}${thin("M57 118 v4 M63 118 v4", 1)}${cypress(30, 160, 38)}${cypress(186, 146, 44)}${cypress(200, 150, 34)}${cypress(216, 154, 40)}`),
      ink(`${pen("M70 184 L58 108", 1.4)}${flag("it", 58, 108, 16, 10)}${flag("gh", 58, 118.5, 16, 10)}`),
      ink(`${wheel(88, 200, 13)}${wheel(176, 200, 13)}${shape("M62 198 C60 176 74 158 100 158 H118 C126 160 130 176 128 190 L124 198 Z", VESPA)}${shape("M82 158 C88 150 118 150 124 156 L120 160 H88 Z", "#4A3426", 1.6)}${pen("M124 194 H158", 3)}${shape("M156 196 C154 170 160 146 168 128 L176 128 C170 150 170 174 172 196 Z", VESPA)}${shape("M162 198 Q176 180 192 198 Z", VESPA, 1.8)}${pen("M172 128 L170 112 M156 112 L184 110")}${circle(178, 117, 4.2, "#F6EFD7", 1.4)}${thin("M70 176 H118", 1)}`),
      rider,
      // A white open-face helmet with a kente band.
      ink(`${shape(`M${n(x - r * 1.15)} ${n(y + r * 0.2)} C${n(x - r * 1.3)} ${n(y - r * 1.6)} ${n(x + r * 1.3)} ${n(y - r * 1.6)} ${n(x + r * 1.15)} ${n(y + r * 0.2)} Z`, "#F6F1E4", 1.8)}${cloth(`M${n(x - r * 1.18)} ${n(y - r * 0.35)} H${n(x + r * 1.18)} V${n(y - r * 0.05)} H${n(x - r * 1.18)} Z`, { kind: "kente", s: 1.6 }, 1.2)}`),
      ground(212),
    );
  },

  /* Castel Volturno, where six Africans were shot in 2008: the sea, the umbrella pines of that coast, a plaque on the
     wall by the road, six candles along the top of it, and flowers at its foot. */
  "castel-volturno": () =>
    join(
      tint(`<path d="M14 122 H226 V158 H14 Z"/>`),
      ink(`${pen("M14 122 H226")}${waves(134, 30, 210, 22, 1.1)}${waves(146, 20, 220, 26, 1)}`),
      ink(`${pen("M30 160 Q34 124 26 98 M28 118 Q20 108 14 100 M212 160 Q208 126 216 102 M213 124 Q222 112 228 104", 3)}${shape("M2 100 Q4 88 16 88 Q20 78 32 80 Q42 74 52 82 Q62 84 60 94 Q56 102 44 100 Q30 104 18 101 Q6 104 2 100 Z", P, 1.8)}${thin("M12 96 q8 -4 14 0 M32 92 q8 -4 14 0", 1)}${shape("M184 104 Q186 92 198 92 Q202 82 214 84 Q224 78 234 86 Q244 90 240 98 Q236 106 224 104 Q210 108 198 105 Q188 108 184 104 Z", P, 1.8)}${thin("M196 100 q8 -4 14 0 M216 96 q8 -4 14 0", 1)}`),
      ink(`${shape("M14 160 H226 V214 H14 Z", P)}${pen("M14 166 H226")}${thin("M44 166 v48 M76 166 v48 M164 166 v48 M196 166 v48 M14 190 H96 M144 190 H226", 0.9)}${shape("M98 172 H142 V198 H98 Z", P, 1.6)}${thin("M106 180 H134 M106 186 H128 M106 192 H132", 1)}`),
      ink([36, 56, 76, 164, 184, 204].map((x) => candle(x, 160)).join("")),
      ink(`${pen("M108 214 L124 204 M114 214 L126 206 M120 214 L128 202", 1.4)}${[[125, 203], [129, 207], [128, 199], [122, 200]].map(([x, y]) => circle(x, y, 3.6, P, 1.3)).join("")}${line("M112 212 l4 -3 l3 4", "#C8102E", 1.4)}`),
    ),

  /* Lagos: two friends across a table, a Ghanaian in a smock and a Nigerian in an agbada and fila, each with a pot of
     jollof and their own flag stuck in it, each holding out a spoonful of theirs for the other to taste. */
  lagos: () => {
    const gh = figure(58, 214, 128, { top: "smock", topCloth: { kind: "stripes", a: "#F2ECDF", b: "#26346B", s: 2.6 }, bottomFill: "#F2ECDF", head: "kufi", headCloth: { kind: "stripes", a: "#F2ECDF", b: "#26346B", s: 2 }, reachR: [116, 122], l: [10, 6] });
    const ng = figure(182, 214, 128, { top: "agbada", topCloth: { kind: "plain", a: "#EFE6D2" }, bottomFill: "#EFE6D2", head: "fila", headCloth: { kind: "plain", a: "#2F7A4A" }, reachL: [126, 118], r: [10, 6] });
    const spoon = (h: Pt, dir: number) => `${pen(`M${h[0]} ${h[1]} l${dir * 16} ${3}`, 2)}${shape(`M${h[0] + dir * 15} ${h[1] + 1} q${dir * 6} -3 ${dir * 9} 1 q${-dir * 2} 5 ${-dir * 9} 3 Z`, JOLLOF, 1.4)}`;
    const pot = (x: number, code: "gh" | "ng") => `${shape(`M${x - 20} 166 Q${x - 23} 148 ${x - 18} 140 H${x + 18} Q${x + 23} 148 ${x + 20} 166 Z`, INK)}${pen(`M${x - 22} 146 h-5 M${x + 22} 146 h5`, 2.4)}${shape(`M${x - 18} 140 Q${x} 132 ${x + 18} 140 Q${x} 144 ${x - 18} 140 Z`, JOLLOF, 1.4)}${[-10, -4, 3, 9, -7, 6].map((dx, i) => dot(x + dx, 138.5 + (i % 2), 0.9, "#F5D6A8")).join("")}${pen(`M${x + 6} 138 V112`, 1.2)}${flag(code, x + 6, 112, 13, 8.5)}${thin(`M${x - 8} 128 q-3 -5 0 -10 q3 -5 0 -10`, 1.2)}`;
    return join(
      tint(`<path d="M14 166 H226 V180 H14 Z"/>`),
      gh,
      ng,
      ink(spoon(gh.hands.r, 1) + spoon(ng.hands.l, -1)),
      ink(`${shape("M14 166 H226 V180 H14 Z", "none", 2)}${pen("M28 180 V214 M212 180 V214")}${pot(94, "gh")}${pot(148, "ng")}`),
      ground(214),
    );
  },

  /* Johannesburg: the Hillbrow Tower over a jacaranda in flower, and a Quantum minibus taxi in Ghana's stripes with
     "Onyame Adom" on its side, the way a trotro at home would say it, and both flags by the back window. */
  johannesburg: () =>
    join(
      tint(`<path d="M14 204 H226 V214 H14 Z"/>`),
      ink(`${pen("M42 214 L44 86 M50 214 L48 86")}${thin("M43 130 H49 M43 170 H49", 1)}${shape("M30 92 H62 V84 H30 Z", P, 1.6)}${shape("M33 84 V66 H59 V84 Z", P, 1.6)}${thin("M33 72 H59 M33 78 H59", 1)}${shape("M30 66 H62 V60 H30 Z", P, 1.6)}${pen("M46 60 V20", 1.6)}${[26, 36, 46].map((y) => box(44.6, y, 2.8, 4, "#C8102E")).join("")}${thin("M42 40 L50 52 M50 40 L42 52", 0.8)}`),
      // The jacaranda: a dark trunk, the canopy, and its purple flowers.
      ink(`${pen("M30 214 Q34 192 26 176 M30 196 Q40 186 52 182", 2.4)}${shape("M6 178 Q4 156 24 152 Q32 136 52 144 Q70 140 74 158 Q86 166 74 180 Q62 190 44 184 Q26 192 6 178 Z", P, 1.6)}${[[14, 166], [22, 158], [32, 150], [44, 152], [56, 150], [64, 160], [72, 168], [60, 176], [48, 172], [36, 170], [24, 174], [16, 174], [40, 160], [52, 162], [28, 164]].map(([x, y]) => dot(x, y, 4.2, JACARANDA)).join("")}`),
      ink(`${shape("M98 202 V172 L112 140 H218 Q224 140 224 148 V202 Z", P)}${shape("M104 170 L114 146 H120 V170 Z", P, 1.6)}${[124, 150, 176, 202].map((x) => shape(`M${x} 146 H${x + 18} V166 H${x} Z`, P, 1.6)).join("")}${box(98, 174, 126, 3, GH.red)}${box(98, 177, 126, 3, GH.gold)}${box(98, 180, 126, 3, GH.green)}${pen("M146 146 V202", 1)}${lettering(161, 194, "Onyame Adom", 8.5, INK, "middle")}${flag("za", 203, 150, 9, 6)}${flag("gh", 213, 150, 9, 6)}${wheel(124, 202, 11)}${wheel(198, 202, 11)}`),
      ground(214),
    ),

  /* The Bronx: a brick walk-up with its water tower and fire escape, the Ghanaian and American flags hung side by side
     from a landing, the 4 train on the elevated line, a sign for the Grand Concourse and a yellow cab. */
  "new-york": () =>
    join(
      tint(`<path d="M14 214 V58 H104 V214 Z"/>`),
      ink(`${pen("M14 214 V58 H104 V214")}${shape("M10 58 H108 V50 H10 Z", P, 1.6)}${thin("M20 58 v4 M36 58 v4 M52 58 v4 M68 58 v4 M84 58 v4 M100 58 v4", 1)}${pen("M62 50 V40 M86 50 V40", 1.4)}${shape("M58 40 V22 Q74 18 90 22 V40 Z", P, 1.6)}${shape("M56 22 L74 10 L92 22 Z", P, 1.6)}${thin("M58 28 H90 M58 34 H90", 0.9)}`),
      ink([72, 108, 144, 180].map((y) => [22, 44, 78].map((x) => shape(`M${x} ${y} h14 v22 h-14 Z`, P, 1.4) + thin(`M${x} ${y + 11} h14`, 1)).join("")).join("")),
      ink(`${[98, 134, 170].map((y) => pen(`M18 ${y} H64`, 1.8) + thin(`M18 ${y - 8} H64 M18 ${y - 8} V${y} M64 ${y - 8} V${y} M30 ${y - 8} V${y} M42 ${y - 8} V${y} M54 ${y - 8} V${y}`, 0.9)).join("")}${pen("M26 98 L56 134 M26 134 L56 170", 1.4)}${thin("M28 101 l3 4 M33 107 l3 4 M38 113 l3 4 M28 137 l3 4 M33 143 l3 4", 0.8)}`),
      ink(`${flag("gh", 20, 134, 20, 13)}${flag("us", 42, 134, 20, 13)}`),
      // The elevated line: girders on columns, and the 4 train on it.
      ink(`${shape("M112 112 H226 V122 H112 Z", P, 1.6)}${thin("M112 117 H226", 0.8)}${pen("M140 122 V214 M200 122 V214", 2)}${thin("M136 130 L144 140 M144 130 L136 140 M196 130 L204 140 M204 130 L196 140", 1)}`),
      ink(`${shape("M116 112 V86 Q116 80 122 80 H226 V112 Z", "#D9DCE0")}${[128, 150, 172, 194, 214].map((x) => shape(`M${x} 88 h14 v10 h-14 Z`, P, 1.2)).join("")}${pen("M166 82 V112 M206 82 V112", 1)}${circle(122, 103, 5.5, "#00933C", 1.2)}${lettering(122, 106, "4", 8, WHITE, "middle")}`),
      ink(`${pen("M114 214 V152", 1.6)}${shape("M106 146 H166 V156 H106 Z", "#00704A", 1.4)}${lettering(136, 153.6, "Grand Concourse", 6.4, WHITE, "middle")}`),
      ink(`${shape("M144 208 V194 L154 182 H190 L200 194 H222 V208 Z", CAB)}${shape("M157 184 H172 V194 H150 Z M176 184 H188 L196 194 H176 Z", P, 1.3)}${shape("M168 182 h12 v-5 h-12 Z", P, 1.2)}${lettering(174, 181, "TAXI", 3.6, INK, "middle")}${thin("M144 200 H222", 0.9)}${wheel(160, 208, 7.5)}${wheel(206, 208, 7.5)}`),
      ground(214),
    ),

  /* Washington: graduation day under the Capitol dome, two graduates in kente stoles, one with her cap in the air. */
  washington: () => {
    const a = figure(82, 214, 118, { top: "gown", topCloth: { kind: "plain", a: INK }, head: "puff", stole: true, r: [168, 178], l: [12, 6] });
    const b = figure(156, 214, 112, { top: "gown", topCloth: { kind: "plain", a: INK }, head: "mortar", stole: true, l: [40, 120], r: [12, 6] });
    return join(
      tint(`<path d="M90 98 Q120 52 150 98 Z"/>`),
      ink(`${shape("M18 150 V132 H222 V150 Z", P)}${thin([26, 36, 46, 56, 66, 174, 184, 194, 204, 214].map((x) => `M${x} 134 V150`).join(" "), 1)}${shape("M90 132 V116 H150 V132 Z", P, 1.6)}${shape("M86 116 L120 102 L154 116 Z", P, 1.6)}`),
      ink(`${shape("M92 104 V98 H148 V104 Z", P, 1.6)}${pen("M90 98 Q120 52 150 98")}${thin("M104 98 Q108 72 120 64 M136 98 Q132 72 120 64 M96 88 Q120 80 144 88", 1)}${shape("M115 64 V54 H125 V64 Z", P, 1.4)}${pen("M120 54 V46", 1.4)}${circle(120, 44, 2.4, P, 1.2)}`),
      ink(`${pen("M206 132 V100", 1.4)}${flag("us", 206, 100, 16, 10)}`),
      a,
      b,
      // Her cap, thrown: the board tilted in the air, its tassel swinging.
      ink(`${shape("M102 40 L118 33 L134 40 L118 47 Z", INK, 1.4)}${shape("M110 43 V48 L118 51 L126 48 V43", INK, 1.2)}${line("M118 40 L130 44 V54", GH.gold, 1.3)}${dot(130, 55, 1.8, GH.gold)}${thin("M96 30 l-4 -3 M140 32 l4 -3 M118 24 v-4", 1.2)}`),
      ground(214),
    );
  },

  /* Chicago at Ghanafest: a drummer on his stool at a kpanlogo drum in front of Cloud Gate, the skyline behind, and
     the city's own flag with its four red stars. */
  chicago: () => {
    const dr = sitter(52, 176, 104, 1, { top: "smock", topCloth: { kind: "stripes", a: "#F2ECDF", b: "#8A2F2A", s: 2.4 }, bottomFill: "#F2ECDF", head: "kufi", headCloth: { kind: "stripes", a: "#F2ECDF", b: "#8A2F2A", s: 2 }, knee: [76, 178], foot: [78, 212], reachR: [84, 158], reachL: [92, 160] });
    return join(
      tint(`<path d="M96 214 C88 160 128 128 166 128 C206 128 230 168 224 214 L208 214 C204 194 186 186 164 188 C140 190 124 198 116 214 Z"/>`),
      ink(thin("M108 132 V80 H124 V132 M128 128 V56 H140 V44 H150 V56 H158 V128 M134 44 V30 M146 44 V24 M162 126 V86 H178 V126 M182 128 V96 H198 V128 M204 132 V104 H218 V132", 1.2)),
      ink(`${pen("M96 214 C88 160 128 128 166 128 C206 128 230 168 224 214 M208 214 C204 194 186 186 164 188 C140 190 124 198 116 214")}${thin("M104 180 C120 152 170 146 210 162 M110 166 C130 146 168 142 200 150 M120 204 C134 190 160 184 180 186", 1)}`),
      ink(`${pen("M18 214 V40", 1.8)}${flag("chicago", 18, 40, 30, 20)}`),
      // His stool, then him, then the drum between his knees.
      ink(`${shape("M36 176 Q52 184 68 176 L67 181 Q52 188 37 181 Z", P, 1.6)}${pen("M46 183 C42 194 42 200 46 208 M58 183 C62 194 62 200 58 208 M52 184 V208", 1.4)}${shape("M38 208 H66 V212 H38 Z", P, 1.4)}`),
      dr,
      ink(`${shape("M74 212 L70 164 H98 L94 212 Z", "#8B5A2B")}${shape("M70 164 Q84 158 98 164 Q84 170 70 164 Z", "#F1E6CF", 1.6)}${thin("M71 176 L97 176 M72 190 H96", 1)}${[74, 80, 86, 92].map((x) => pen(`M${x} 170 l1 8`, 1.2)).join("")}${line("M73 184 L95 184", GH.gold, 1.4)}`),
      ground(214),
    );
  },

  /* Huntsville, the Rocket City, where Yaa Gyasi grew up: a writer at her desk with a kente-bound book on the pile, and
     the Saturn V outside the window. */
  huntsville: () => {
    const w = sitter(64, 176, 104, 1, { top: "shirt", topCloth: wax("#2F6FB0", "#F2C14E", WHITE), bottomFill: "#3A3A3A", head: "afro", knee: [88, 178], foot: [90, 212], reachR: [112, 156], reachL: [104, 157] });
    return join(
      tint(`<path d="M132 44 H218 V150 H132 Z"/>`),
      ink(`${pen("M128 40 H222 V154 H128 Z")}${thin("M175 44 V150 M132 97 H218", 1.4)}`),
      // The Saturn V: white with its black roll pattern, the escape tower on top, fins at the foot.
      ink(`${shape("M168 150 V78 L171 64 L175 58 L179 64 L182 78 V150 Z", WHITE, 1.6)}${box(168.8, 86, 6, 6, INK)}${box(175.2, 92, 6, 6, INK)}${box(168.8, 118, 6, 6, INK)}${box(175.2, 124, 6, 6, INK)}${thin("M168 100 H182 M168 110 H182 M168 134 H182", 1)}${pen("M175 58 V48 M172 52 h6", 1.2)}${shape("M168 140 L162 150 H168 Z M182 140 L188 150 H182 Z", INK, 1)}`),
      ink(`${pen("M42 214 V126 M42 176 H78", 2)}${pen("M46 176 V214 M74 176 V214", 1.6)}`),
      w,
      ink(`${shape("M84 160 H224 V166 H84 Z", P, 1.8)}${pen("M94 166 V214 M216 166 V214")}${shape("M98 158 L118 154 L120 158 Z", WHITE, 1.4)}${thin("M104 156 h10", 0.8)}${shape("M190 160 V152 H218 V160 Z", P, 1.4)}${cloth("M192 152 V144 H220 V152 Z", { kind: "kente", s: 2 }, 1.4)}${shape("M194 144 V138 H216 V144 Z", P, 1.4)}${shape("M148 160 V146 H160 V160 Z", P, 1.4)}${thin("M160 150 q5 1 0 6", 1.4)}${thin("M152 142 q-2 -4 0 -8", 1)}`),
      ground(214),
    );
  },

  /* Oklahoma: the steamship Liberia leaving for the Gold Coast in 1914 with the families of Alfred Sam's movement at
     the rail, waving goodbye. */
  oklahoma: () =>
    join(
      tint(`<path d="M14 194 H226 V214 H14 Z"/>`),
      ink(`${shape("M18 160 H222 L206 194 H34 Z", P)}${thin("M26 168 H216", 1.1)}${lettering(196, 182, "Liberia", 8, INK, "middle")}${shape("M70 160 V146 H170 V160 Z", P, 1.6)}${[78, 92, 106, 134, 148, 162].map((x) => circle(x, 153, 2, P, 1)).join("")}${shape("M108 146 L110 112 H128 L130 146 Z", "#1E1E1E", 1.6)}${box(110, 120, 18, 4, "#C8102E")}${thin("M118 108 q-6 -8 2 -14 q8 -6 2 -14 q-6 -6 2 -12", 1.4)}${pen("M44 160 V84 M196 160 V90", 1.8)}${thin("M44 88 L24 160 M44 88 L70 146 M196 94 L216 160 M196 94 L170 146", 0.9)}`),
      ink(`${pen("M18 140 H70 M170 140 H222", 1.4)}${thin("M26 140 v20 M36 140 v20 M46 140 v20 M56 140 v20 M180 140 v20 M190 140 v20 M200 140 v20 M210 140 v20", 0.9)}`),
      figure(34, 160, 40, { top: "dress", topCloth: { kind: "plain", a: "#E9DFC8" }, head: "bun", r: [160, 175] }),
      figure(56, 160, 44, { top: "shirt", topCloth: { kind: "plain", a: "#D8E2EC" }, bottomFill: "#6B5A45", head: "crop", r: [150, 170] }),
      figure(184, 160, 44, { top: "shirt", topCloth: { kind: "plain", a: "#F2E6C9" }, bottomFill: "#4A3B2A", head: "crop", r: [160, 172] }),
      figure(206, 160, 40, { top: "dress", topCloth: { kind: "plain", a: "#CFE0D3" }, head: "wrap", headCloth: wax("#B8432C"), l: [150, 168] }),
      ink(`${waves(200, 14, 226)}${waves(208, 24, 216, 18, 1.2)}${thin("M150 40 q4 -4 8 0 q4 -4 8 0 M176 56 q3 -3 6 0 q3 -3 6 0", 1.4)}`),
    ),

  /* Toronto: the CN Tower over the lake, a snowman in a kente scarf holding Ghana's flag, and a friend in a red parka
     and toque holding Canada's. */
  toronto: () => {
    const f = figure(196, 214, 112, { top: "parka", topCloth: { kind: "plain", a: "#C8102E" }, bottomFill: "#2C3550", head: "beanie", headCloth: { kind: "plain", a: "#C8102E", b: WHITE }, reachL: [172, 112], r: [14, 8] });
    const [px, py] = f.hands.l;
    return join(
      tint(`<path d="M14 156 H226 V168 H14 Z"/>`),
      ink(`${pen("M54 214 L58 88 M66 214 L62 88")}${thin("M60 214 V90 M56 150 H64 M57 120 H63", 0.9)}${shape("M42 88 H78 Q84 80 78 72 H42 Q36 80 42 88 Z", P, 1.6)}${thin("M40 80 H80", 1)}${shape("M55 72 V60 H65 V72 Z", P, 1.4)}${shape("M52 60 H68 V54 H52 Z", P, 1.4)}${pen("M60 54 V8", 1.6)}`),
      ink(`${pen("M14 172 Q60 166 110 172 Q160 178 226 170", 1.2)}`),
      // The snowman, his coal eyes and carrot nose, a kente scarf and a stick arm holding Ghana's flag.
      ink(`${circle(124, 192, 22)}${circle(124, 156, 16)}${circle(124, 128, 11.5)}${dot(120, 125, 1.4, INK)}${dot(128, 125, 1.4, INK)}${fill("M124 129 l10 2 l-10 2 Z", "#E8792B")}${dot(124, 150, 1.5, INK)}${dot(124, 160, 1.5, INK)}${dot(124, 186, 1.6, INK)}${pen("M108 154 L88 140 M92 143 l-4 -5 M140 154 L156 146 M152 148 l3 -5", 1.6)}`),
      ink(`${cloth("M110 138 Q124 144 138 138 L138 145 Q124 151 110 145 Z", { kind: "kente", s: 2 }, 1.6)}${cloth("M128 144 L134 144 L138 170 L131 171 Z", { kind: "kente", s: 2 }, 1.6)}${pen("M88 140 V104", 1.4)}${flag("gh", 88, 104, 18, 11.5)}`),
      f,
      ink(`${pen(`M${px} ${py + 4} V${py - 30}`, 1.4)}${flag("ca", px, py - 30, 22, 11)}`),
      ink(thin("M150 30 v6 M147 33 h6 M100 48 v6 M97 51 h6 M206 52 v6 M203 55 h6 M30 120 v6 M27 123 h6 M96 86 v6 M93 89 h6 M216 140 v6 M213 143 h6", 1.3)),
      ground(214),
    );
  },

  /* Cockpit Country: the round hills of the Maroon country, and a Maroon on a near hill sounding the abeng. */
  jamaica: () => {
    const m = figure(156, 172, 62, { top: "shirt", topCloth: { kind: "plain", a: "#E8DFC9" }, bottomFill: "#6B5A45", head: "crop", reachR: [166, 124], reachL: [160, 128] });
    return join(
      tint(`<path d="M14 160 Q34 112 56 156 Q76 104 100 152 Q122 112 144 154 Q166 100 192 150 Q210 118 226 152 V176 H14 Z"/>`),
      ink(`${pen("M14 160 Q34 112 56 156 Q76 104 100 152 Q122 112 144 154 Q166 100 192 150 Q210 118 226 152")}${thin("M36 136 q4 -6 8 0 M80 128 q4 -6 8 0 M170 124 q4 -6 8 0 M120 136 q3 -4 6 0", 1.1)}${shape("M14 200 Q80 166 156 172 Q200 176 226 196 V214 H14 Z", P)}`),
      m,
      ink(`${shape(`M${m.head.x + 3} ${m.head.y + 3} Q${m.head.x + 20} ${m.head.y + 4} ${m.head.x + 28} ${m.head.y - 12} Q${m.head.x + 32} ${m.head.y - 16} ${m.head.x + 34} ${m.head.y - 10} Q${m.head.x + 26} ${m.head.y + 10} ${m.head.x + 3} ${m.head.y + 7} Z`, "#EADCB8", 1.6)}${thin(`M${m.head.x + 30} ${m.head.y - 13} q-2 4 -6 6`, 1)}`),
      ink(thin("M48 64 q5 -5 10 0 q5 -5 10 0 M84 48 q4 -4 8 0 q4 -4 8 0", 1.4)),
      ground(214),
    );
  },

  /* Ram Head on St John, where the rising of 1733 ended: the cliff over the sea, the Turk's cap cacti on it, and no one. */
  "st-john": () =>
    join(
      tint(`<path d="M110 214 V196 Q130 120 172 94 Q198 82 226 90 V214 Z"/>`),
      ink(`${pen("M110 214 V196 Q130 120 172 94 Q198 82 226 90")}${thin("M140 150 q10 -6 18 2 M164 124 q8 -4 14 2 M190 108 q8 -2 12 4 M156 180 q8 -4 14 2 M196 150 q6 -4 12 0", 1.1)}`),
      ink([[176, 94], [196, 88], [212, 89]].map(([x, y]) => `${shape(`M${x - 5} ${y} Q${x - 6} ${y - 10} ${x} ${y - 11} Q${x + 6} ${y - 10} ${x + 5} ${y} Z`, P, 1.4)}${fill(`M${x - 3.5} ${y - 10} Q${x} ${y - 15} ${x + 3.5} ${y - 10} Z`, "#B8332B")}`).join("")),
      ink(`${waves(190, 14, 108)}${waves(202, 14, 108, 16, 1.2)}${thin("M50 64 q6 -6 12 0 q6 -6 12 0", 1.5)}`),
      ground(214, 14, 110),
    ),

  /* Antigua: a stone sugar mill tower, roofless now, on the hill above the sea. */
  antigua: () =>
    join(
      tint(`<path d="M14 166 H226 V180 H14 Z"/>`),
      ink(`${pen("M14 166 H226")}${waves(176, 14, 80, 14, 1.1)}${waves(176, 160, 226, 14, 1.1)}${shape("M60 214 Q120 176 196 214 Z", P)}`),
      ink(`${shape("M86 198 L98 112 L104 108 L110 112 L116 106 L124 110 L132 106 L142 112 L154 198 Z", P)}${thin("M94 140 Q120 146 146 140 M91 164 Q120 170 149 164 M89 184 Q120 190 151 184 M96 126 Q120 131 144 126 M104 120 l6 1 M120 134 l7 1 M100 152 l6 1 M130 156 l7 1 M108 176 l6 1 M134 176 l6 1", 1)}${shape("M110 198 V176 Q120 164 130 176 V198 Z", INK, 1.4)}${shape("M98 150 h7 v12 h-7 Z M135 150 h7 v12 h-7 Z", INK, 1.2)}`),
      ink(`${pen("M176 202 q-6 -10 -2 -20", 1.6)}${[[174, 182], [168, 190], [182, 188], [178, 176]].map(([x, y]) => circle(x, y, 5.5, P, 1.4)).join("")}`),
      ground(214),
    ),

  /* Barbados, the home of Bishop John Bryan Small, who took the AME Zion Church to the Gold Coast: a chattel house on its
     coral-stone blocks, a palm, the bishop with his Bible, and the Barbadian and Ghanaian flags. */
  barbados: () => {
    const b = figure(62, 214, 124, { top: "coat", topCloth: { kind: "plain", a: "#3B3F48" }, bottomFill: "#3B3F48", head: "crop", reachR: [84, 150], l: [8, 4] });
    const [bx, by] = b.hands.r;
    return join(
      tint(`<path d="M108 196 V130 H212 V196 Z"/>`),
      ink(`${shape("M104 132 L160 96 L216 132 Z", "#C65A4A")}${pen("M108 132 V196 H212 V132")}${shape("M146 196 V156 H170 V196 Z", P, 1.6)}${[118, 182].map((x) => `${shape(`M${x} 148 h20 v26 h-20 Z`, P, 1.4)}${thin([1, 2, 3, 4, 5, 6, 7, 8].map((k) => `M${x} ${148 + k * 3} h20`).join(" "), 0.7)}`).join("")}${pen("M104 132 H216", 2.6)}${thin("M152 112 h16 v10 h-16 Z", 1.2)}${[112, 136, 160, 184, 208].map((x) => shape(`M${x - 6} 196 h12 v10 h-12 Z`, "#E9DFC8", 1.2)).join("")}${pen("M100 206 H220", 1.4)}`),
      ink(palm(222, 96, -1)),
      ink(`${pen("M22 214 V52", 1.8)}${flag("bb", 22, 52, 22, 14)}${flag("gh", 22, 67, 22, 14)}`),
      b,
      ink(`${shape("M57 111 h10 v3.4 h-10 Z", WHITE, 1)}${box(60.6, 114.4, 2.8, 4, WHITE)}${shape(`M${bx - 2} ${by - 8} h12 v15 h-12 Z`, "#2B2B2B", 1.4)}${line(`M${bx + 4} ${by - 5} v8 M${bx + 1.5} ${by - 2} h5`, GH.gold, 1)}`),
      ground(214),
    );
  },

  /* Berbice: the 1763 Monument in Georgetown to the rising led by Coffy, on its plinth, with sugar cane on either side. */
  guyana: () =>
    join(
      tint(`<circle cx="120" cy="96" r="46"/>`),
      ink(`${shape("M84 214 V190 H156 V214 Z", P)}${shape("M92 190 V176 H148 V190 Z", P, 1.8)}${thin("M96 200 H144 M100 206 H140", 1)}`),
      // The figure: monumental and plain, chest out, a fist raised, the other arm at his side.
      ink(`${shape("M106 176 L102 132 Q100 112 112 106 H128 Q140 112 138 132 L134 176 Z", P)}${pen("M120 106 V98", 2)}${circle(120, 88, 10)}${pen("M114 116 L96 92 L92 66 M128 116 L140 140 L136 164", 4.6)}${pen("M114 116 L96 92 L92 66 M128 116 L140 140 L136 164", 1.8).replace("<path", `<path stroke="var(--bg)"`)}${circle(92, 62, 5.2)}${circle(136, 166, 4)}${thin("M110 140 H130 M108 160 H132", 1)}`),
      ink(`${cane(28, 98, 1)}${cane(42, 112, -1)}${cane(198, 104, 1)}${cane(212, 116, -1)}`),
      ground(214),
    ),

  /* Suriname: a woman in the kotomisi and a folded angisa of madras check before a white wooden house of Paramaribo,
     with its green shutters, and the Surinamese and Ghanaian flags. */
  suriname: () => {
    const madras = { kind: "madras" as const, a: "#E8B923", b: "#C8102E", c: "#1A5E3A", s: 3 };
    return join(
      tint(`<path d="M134 214 V118 H224 V214 Z"/>`),
      ink(`${shape("M128 118 L179 86 L230 118 Z", "#5B6E86")}${pen("M134 118 V196 H224 V118")}${thin("M134 130 H224 M134 142 H224 M134 154 H224 M134 166 H224 M134 178 H224", 0.8)}${[146, 194].map((x) => `${shape(`M${x} 128 h18 v26 h-18 Z`, P, 1.4)}${box(x - 7, 128, 6, 26, "#2F7A4A")}${box(x + 19, 128, 6, 26, "#2F7A4A")}`).join("")}${shape("M170 196 V166 H188 V196 Z", P, 1.6)}${shape("M134 196 H224 V206 H134 Z", BRICK, 1.4)}${shape("M166 206 h26 v4 h-26 Z M162 210 h34 v4 h-34 Z", P, 1.2)}`),
      ink(`${pen("M24 214 V56", 1.8)}${flag("sr", 24, 56, 22, 14)}${flag("gh", 24, 71, 22, 14)}`),
      figure(90, 214, 132, { top: "koto", topCloth: madras, jacket: { kind: "wax", a: "#F7F3EA", b: "#C8102E", c: "#1A5E3A", s: 3 }, headCloth: madras, head: "angisa", l: [16, 24], r: [18, 30] }),
      ground(214),
    );
  },

  /* Java: Merapi over the rice terraces, and a soldier of the Dutch colonial army, one of the Belanda Hitam recruited
     from Asante, standing alone. */
  java: () =>
    join(
      tint(`<path d="M14 150 Q120 138 226 152 V188 Q120 176 14 188 Z"/>`),
      ink(`${pen("M44 124 L96 60 Q106 52 116 60 L174 124")}${thin("M104 54 q-6 -10 2 -18 q8 -8 0 -16 M114 54 q4 -8 -2 -14", 1.4)}${pen("M14 150 Q120 138 226 152 M14 168 Q120 156 226 170 M14 188 Q120 176 226 190")}${thin("M30 158 v-6 M50 156 v-6 M70 155 v-6 M150 156 v-6 M170 158 v-6 M40 176 v-6 M60 174 v-6 M180 176 v-6", 1)}`),
      figure(190, 214, 100, { top: "coat", topCloth: { kind: "plain", a: "#2A3550" }, bottomFill: "#2A3550", head: "shako", l: [6, 2], r: [6, 2], stance: 3 }),
      ground(214),
    ),

  /* Ghana: the Door of Return at Cape Coast Castle, and someone coming home through it with a case, met by a man in
     kente with his arms open, Ghana's flag over the walls. */
  ghana: () =>
    join(
      tint(`<path d="M92 214 V130 A28 28 0 0 1 148 130 V214 Z"/>`),
      ink(`${shape("M16 214 V66 H224 V214 Z", "#F7F3EA")}${shape("M16 66 V54 H34 V66 Z M52 66 V54 H70 V66 Z M170 66 V54 H188 V66 Z M206 66 V54 H224 V66 Z", "#F7F3EA", 1.8)}${thin("M16 100 H80 M160 100 H224", 0.9)}${pen("M92 214 V130 A28 28 0 0 1 148 130 V214")}${shape("M86 82 H154 V100 H86 Z", P, 1.4)}${lettering(120, 95, "Door of Return", 10, INK, "middle")}`),
      ink(`${waves(170, 96, 144, 12, 1.1)}${waves(182, 96, 144, 12, 1)}`),
      figure(116, 214, 74, { top: "shirt", topCloth: { kind: "plain", a: "#E5C56B" }, bottomFill: "#3A4660", head: "crop", reachR: [132, 190], l: [14, 6] }),
      ink(`${shape("M127 190 h18 v16 h-18 Z", "#7A4A2E", 1.6)}${pen("M132 190 q4 -5 8 0", 1.4)}${thin("M127 197 h18", 0.9)}`),
      figure(184, 214, 116, { top: "cloth", topCloth: KENTE, head: "bald", reachL: [150, 132], r: [96, 140] }),
      ink(`${pen("M42 54 V22", 1.8)}${flag("gh", 42, 22, 24, 15)}`),
      ground(214),
    ),
};
