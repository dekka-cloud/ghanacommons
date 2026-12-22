/**
 * Line drawings for the share cards, one for each collection that has no
 * drawing of its own elsewhere. Each is drawn on a 240 by 240 grid in ink,
 * with one part filled in the collection colour.
 */

const INK = "#0b0b0c";
const PAPER = "#ffffff";

type Draw = (accent: string) => string;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const mirror = (d: string) => d.replace(/([ML]) ?(-?[\d.]+) (-?[\d.]+)/g, (_, c, x, y) => `${c}${240 - Number(x)} ${y}`);

export const ART: Record<string, Draw> = {
  /* A school's front: an arcade under a clock tower. */
  schools: (a) => `
    <path d="M100 120 V56 H140 V120" fill="${PAPER}"/>
    <path d="M94 56 L120 26 L146 56 Z" fill="${PAPER}"/>
    <path d="M120 26 V14"/>
    <circle cx="120" cy="84" r="13" fill="${a}"/>
    <path d="M120 84 V75 M120 84 L127 88"/>
    <path d="M24 120 H216 M32 120 V202 M208 120 V202 M16 202 H224"/>
    ${range(6).map((i) => `<rect x="${44 + i * 27}" y="132" width="18" height="14" rx="1"/>`).join("")}
    ${range(6).map((i) => { const x = 44 + i * 27; return `<path d="M${x} 202 V170 A9 9 0 0 1 ${x + 18} 170 V202"/>`; }).join("")}`,

  /* A census form on a clipboard, one box ticked. */
  data: (a) => `
    <rect x="52" y="30" width="136" height="186" rx="8"/>
    <rect x="94" y="18" width="52" height="24" rx="6" fill="${PAPER}"/>
    ${range(5).map((i) => { const y = 66 + i * 28; return `<rect x="72" y="${y}" width="18" height="18" rx="3" ${i === 1 ? `fill="${a}"` : ""}/><path d="M104 ${y + 9} H${i === 4 ? 140 : 168}"/>`; }).join("")}
    <path d="M76 103 L80 108 L87 98" stroke="${PAPER}"/>`,

  /* Three people, the middle one in colour. */
  peoples: (a) => `
    <circle cx="70" cy="98" r="17"/>
    <path d="M40 196 V160 Q40 128 70 128 Q100 128 100 160 V196"/>
    <circle cx="170" cy="98" r="17"/>
    <path d="M140 196 V160 Q140 128 170 128 Q200 128 200 160 V196"/>
    <path d="M82 196 V150 Q82 110 120 110 Q158 110 158 150 V196 Z" fill="${a}"/>
    <circle cx="120" cy="76" r="21" fill="${a}"/>
    <path d="M28 196 H212"/>`,

  /* A newborn, wrapped, as at an outdooring. */
  names: (a) => `
    <path d="M120 96 C162 96 172 140 164 178 C156 210 84 210 76 178 C68 140 78 96 120 96 Z" fill="${a}"/>
    <path d="M82 130 Q122 152 160 122 M80 160 Q120 182 164 150" stroke="${PAPER}"/>
    <circle cx="120" cy="70" r="26" fill="${PAPER}"/>
    <path d="M108 70 Q112 74 116 70 M124 70 Q128 74 132 70 M114 82 Q120 86 126 82"/>
    <path d="M88 52 Q120 26 152 52"/>`,

  /* Two speech bubbles, the reply in colour. */
  proverbs: (a) => `
    <path d="M58 46 H160 Q178 46 178 64 V124 Q178 142 160 142 H96 L66 170 L74 142 H58 Q40 142 40 124 V64 Q40 46 58 46 Z" fill="${PAPER}"/>
    <path d="M62 78 H156 M62 98 H156 M62 118 H124"/>
    <path d="M128 132 H186 Q202 132 202 148 V178 Q202 194 186 194 H182 L188 214 L162 194 H128 Q112 194 112 178 V148 Q112 132 128 132 Z" fill="${a}"/>
    <path d="M132 156 H182 M132 172 H166" stroke="${PAPER}"/>`,

  /* Ananse, coming down his thread. */
  stories: (a) => {
    const legs = ["M104 100 L78 80 L60 94", "M102 110 L70 104 L50 124", "M102 122 L72 130 L58 156", "M106 134 L84 154 L80 182"];
    return `
    <path d="M120 8 V80"/>
    ${legs.map((d) => `<path d="${d}"/><path d="${mirror(d)}"/>`).join("")}
    <ellipse cx="120" cy="134" rx="22" ry="28" fill="${a}"/>
    <circle cx="120" cy="96" r="13" fill="${PAPER}"/>`;
  },

  /* A reel-to-reel tape recorder. */
  recordings: (a) => `
    <rect x="24" y="36" width="192" height="176" rx="10"/>
    ${[78, 162].map((x) => `<circle cx="${x}" cy="94" r="38" fill="${PAPER}"/><circle cx="${x}" cy="94" r="7"/>${range(3).map((k) => { const t = (k * 2 * Math.PI) / 3 - Math.PI / 2; return `<circle cx="${(x + 21 * Math.cos(t)).toFixed(1)}" cy="${(94 + 21 * Math.sin(t)).toFixed(1)}" r="7"/>`; }).join("")}`).join("")}
    <path d="M52 122 L102 160 M188 122 L138 160"/>
    <rect x="100" y="152" width="40" height="18" rx="3" fill="${a}"/>
    ${range(4).map((i) => `<rect x="${58 + i * 34}" y="186" width="22" height="10" rx="2"/>`).join("")}`,

  /* A cabinet of drawers, one label in colour. */
  archives: (a) => `
    <rect x="58" y="28" width="124" height="176" rx="4"/>
    ${range(3).map((i) => { const y = 40 + i * 54; return `<rect x="70" y="${y}" width="100" height="44" rx="2"/><rect x="104" y="${y + 9}" width="32" height="12" rx="1" ${i === 1 ? `fill="${a}"` : ""}/><path d="M108 ${y + 31} H132"/>`; }).join("")}
    <path d="M66 204 V214 M174 204 V214"/>`,

  /* An open book. */
  reading: (a) => `
    <path d="M120 186 C146 172 180 172 206 180 V62 C180 54 146 56 120 70 Z" fill="${a}"/>
    <path d="M120 70 C94 56 60 54 34 62 V180 C60 172 94 172 120 186 Z" fill="${PAPER}"/>
    ${range(4).map((i) => `<path d="M50 ${90 + i * 20} C70 ${85 + i * 20} 90 ${86 + i * 20} 106 ${93 + i * 20}"/>`).join("")}
    ${range(4).map((i) => `<path d="M134 ${93 + i * 20} C150 ${86 + i * 20} 170 ${85 + i * 20} 190 ${90 + i * 20}" stroke="${PAPER}"/>`).join("")}
    <path d="M120 70 V186"/>`,

  /* An Akan stool. */
  objects: (a) => `
    <rect x="50" y="176" width="140" height="16" rx="3"/>
    <path d="M70 92 Q84 134 72 176 M170 92 Q156 134 168 176"/>
    <rect x="104" y="100" width="32" height="76"/>
    <circle cx="120" cy="138" r="8"/>
    <path d="M46 66 Q120 104 194 66 L188 86 Q120 118 52 86 Z" fill="${a}"/>`,

  /* Fufu in a bowl of soup. */
  food: (a) => `
    <path d="M86 64 Q78 52 86 42 Q94 32 86 22 M120 58 Q112 46 120 36 Q128 26 120 16 M154 64 Q146 52 154 42 Q162 32 154 22"/>
    <circle cx="120" cy="114" r="34" fill="${PAPER}"/>
    <path d="M36 124 H204 Q200 192 120 198 Q40 192 36 124 Z" fill="${a}"/>
    <path d="M28 124 H212"/>
    <path d="M94 198 L100 210 H140 L146 198"/>`,

  /* A market stall with tomatoes piled on the table. */
  markets: (a) => `
    <path d="M48 92 V208 M192 92 V208"/>
    <path d="M38 92 L50 56 H190 L202 92 Z" fill="${a}"/>
    <path d="M38 92 ${range(8).map((i) => `A10.5 10.5 0 0 0 ${38 + (i + 1) * 20.5} 92`).join(" ")}" fill="${a}"/>
    ${[84, 156].map((x) => [[-18, 150], [0, 150], [18, 150], [-9, 134], [9, 134], [0, 118]].map(([dx, y]) => `<circle cx="${x + dx}" cy="${y}" r="9" fill="${PAPER}"/>`).join("")).join("")}
    <path d="M36 160 H204 M56 160 V208 M184 160 V208 M20 208 H220"/>`,

  /* A trotro, side on. */
  transport: (a) => `
    <rect x="66" y="50" width="44" height="16" rx="2" fill="${a}"/>
    <path d="M52 78 V66 H168 V78"/>
    <path d="M28 168 V102 Q28 78 52 78 H182 Q198 78 206 100 L214 128 V168 Z" fill="${PAPER}"/>
    <rect x="28" y="132" width="186" height="12" fill="${a}"/>
    ${range(4).map((i) => `<rect x="${42 + i * 34}" y="90" width="28" height="28" rx="3"/>`).join("")}
    <path d="M182 90 H196 L204 118 H182 Z"/>
    ${[70, 174].map((x) => `<circle cx="${x}" cy="170" r="19" fill="${PAPER}"/><circle cx="${x}" cy="170" r="6"/>`).join("")}
    <path d="M14 190 H226"/>`,

  /* A ball in the back of the net. */
  sport: (a) => `
    <g stroke-width="1.3" stroke="#a9a9a5">${range(9).map((i) => `<path d="M${50 + i * 20} 60 V188"/>`).join("")}${range(6).map((i) => `<path d="M32 ${80 + i * 20} H208"/>`).join("")}</g>
    <path d="M32 190 V60 H208 V190 M12 190 H228"/>
    <circle cx="146" cy="158" r="30" fill="${PAPER}"/>
    <path d="M146 147 L156.5 154.6 L152.5 167 H139.5 L135.5 154.6 Z" fill="${a}"/>
    <path d="M146 147 V128 M156.5 154.6 L174 149 M152.5 167 L163 182 M139.5 167 L129 182 M135.5 154.6 L118 149"/>`,

  /* A painting on an easel. */
  art: (a) => `
    <path d="M86 212 L112 50 M154 212 L128 50 M120 54 V204"/>
    <rect x="112" y="40" width="16" height="12" rx="2"/>
    <rect x="56" y="54" width="128" height="100" rx="2" fill="${PAPER}"/>
    <circle cx="94" cy="88" r="15" fill="${a}"/>
    <path d="M64 146 Q98 108 128 138 Q148 118 176 146"/>
    <path d="M68 160 H172"/>`,

  /* Three strips of kente. */
  fashion: (a) =>
    range(3)
      .map((s) => {
        const x = 46 + s * 52;
        return `${range(5)
          .map((i) => {
            const y = 28 + i * 34;
            return (i + s) % 2 === 0
              ? `<rect x="${x}" y="${y}" width="44" height="34" fill="${a}"/><path d="M${x + 11} ${y} V${y + 34} M${x + 22} ${y} V${y + 34} M${x + 33} ${y} V${y + 34}" stroke="${PAPER}" stroke-width="2"/>`
              : `<path d="M${x} ${y + 11} H${x + 44} M${x} ${y + 23} H${x + 44}" stroke-width="2"/>`;
          })
          .join("")}<rect x="${x}" y="28" width="44" height="170"/>${range(5).map((k) => `<path d="M${x + 4 + k * 9} 198 V212"/>`).join("")}`;
      })
      .join(""),

  /* A mud mosque in the Sudanic style, its towers set with timbers. */
  faith: (a) => `
    <path d="M34 204 V120 H206 V204" fill="${PAPER}"/>
    ${[56, 184].map((x) => `<path d="M${x - 18} 204 L${x - 8} 62 Q${x} 48 ${x + 8} 62 L${x + 18} 204 Z" fill="${PAPER}"/>${[86, 114, 142, 170].map((y) => `<path d="M${x - 20 + (y - 62) / 14} ${y} H${x + 20 - (y - 62) / 14}"/>`).join("")}`).join("")}
    ${[96, 120, 144].map((x) => `<path d="M${x - 8} 120 L${x - 3} 100 Q${x} 94 ${x + 3} 100 L${x + 8} 120"/>`).join("")}
    <path d="M106 204 V170 A14 14 0 0 1 134 170 V204 Z" fill="${a}"/>
    <path d="M16 204 H224"/>`,

  /* A highlife guitar. */
  music: (a) => `
    <rect x="106" y="4" width="28" height="22" rx="4"/>
    <rect x="113" y="26" width="14" height="70"/>
    <path d="M99.1 121.6 A30 30 0 1 1 140.9 121.6 A42 42 0 1 1 99.1 121.6 Z" fill="${a}"/>
    <circle cx="120" cy="146" r="13" fill="${PAPER}"/>
    <path d="M104 184 H136"/>
    <path d="M116 12 V184 M120 12 V184 M124 12 V184" stroke-width="1.2"/>`,

  /* A clapperboard, open. */
  film: (a) => `
    <rect x="38" y="96" width="164" height="108" rx="4" fill="${PAPER}"/>
    <rect x="38" y="96" width="164" height="24" fill="${a}"/>
    ${range(5).map((i) => `<path d="M${52 + i * 32} 96 L${68 + i * 32} 120" stroke="${PAPER}" stroke-width="7"/>`).join("")}
    <g transform="rotate(-16 38 94)">
      <rect x="38" y="70" width="164" height="24" fill="${a}"/>
      ${range(5).map((i) => `<path d="M${52 + i * 32} 70 L${68 + i * 32} 94" stroke="${PAPER}" stroke-width="7"/>`).join("")}
      <rect x="38" y="70" width="164" height="24"/>
    </g>
    <rect x="38" y="96" width="164" height="24"/>
    <circle cx="38" cy="95" r="4" fill="${INK}"/>
    <path d="M58 144 H182 M58 164 H182 M58 184 H140"/>`,

  /* A dancer with a horsetail whisk. */
  dance: (a) => `
    <circle cx="120" cy="50" r="15"/>
    <path d="M120 65 V118 M120 82 L94 62 L86 38 M120 82 L148 66 L162 44"/>
    <path d="M162 44 L174 26 M162 44 L178 34 M162 44 L180 42"/>
    <path d="M120 112 L76 190 Q120 202 164 190 Z" fill="${a}"/>
    <path d="M106 196 L100 216 M134 196 L142 216"/>`,

  /* An oware board, seeds in the pits. */
  games: (a) => `
    <path d="M92 168 L82 206 H158 L148 168"/>
    <rect x="14" y="78" width="212" height="92" rx="24" fill="${PAPER}"/>
    ${range(12).map((i) => {
      const x = 40 + (i % 6) * 32;
      const y = i < 6 ? 106 : 144;
      const seeds = [4, 4, 2, 5, 4, 0, 3, 4, 4, 1, 6, 4][i];
      return `<circle cx="${x}" cy="${y}" r="13"/>${range(seeds).map((k) => `<circle cx="${(x + 5.5 * Math.cos((k * 2 * Math.PI) / Math.max(seeds, 1))).toFixed(1)}" cy="${(y + 5.5 * Math.sin((k * 2 * Math.PI) / Math.max(seeds, 1))).toFixed(1)}" r="2.6" fill="${a}" stroke="none"/>`).join("")}`;
    }).join("")}`,

  /* A portrait in an oval frame. */
  lives: (a) => `
    <defs><clipPath id="oval"><ellipse cx="120" cy="116" rx="58" ry="80"/></clipPath></defs>
    <ellipse cx="120" cy="116" rx="58" ry="80" fill="${a}"/>
    <g clip-path="url(#oval)">
      <circle cx="120" cy="96" r="25" fill="${PAPER}"/>
      <path d="M72 206 V170 Q72 134 120 134 Q168 134 168 170 V206 Z" fill="${PAPER}"/>
    </g>
    <ellipse cx="120" cy="116" rx="70" ry="92"/>
    <path d="M100 216 H140"/>`,

  /* A chief's state umbrella. */
  kingdoms: (a) => `
    <path d="M120 112 V220"/>
    <path d="M28 112 Q120 38 212 112 Z" fill="${a}"/>
    <path d="M28 112 ${range(9).map((i) => `A10.2 10.2 0 0 0 ${28 + (i + 1) * 20.4} 112`).join(" ")}" fill="${PAPER}"/>
    ${range(10).map((i) => `<path d="M${28 + i * 20.4} 112 V126"/>`).join("")}
    <path d="M120 75 V54"/>
    <path d="M108 54 H132 M110 54 V44 Q120 38 130 44 V54" fill="${PAPER}"/>`,

  /* A clay pot with an incised band. */
  crafts: (a) => `
    <path d="M92 52 Q96 70 84 80 C30 104 40 190 120 202 C200 190 210 104 156 80 Q144 70 148 52 Z" fill="${a}"/>
    <path d="M62 124 ${range(10).map((i) => `L${68 + i * 12} ${i % 2 === 0 ? 112 : 124}`).join(" ")}" stroke="${PAPER}"/>
    <path d="M58 140 H182" stroke="${PAPER}"/>
    <rect x="82" y="42" width="76" height="12" rx="5" fill="${PAPER}"/>
    <path d="M70 212 H170"/>`,

  /* A baobab. */
  nature: (a) => `
    ${[[78, 72], [62, 98], [100, 64], [120, 58], [142, 70], [166, 70], [178, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${a}" stroke="none"/>`).join("")}
    <path d="M108 104 L96 82 L78 72 M106 104 L86 96 L62 98 M112 104 L100 64 M120 104 V58 M132 104 L142 70 M134 104 L150 82 L166 70 M136 104 L156 94 L178 92"/>
    <path d="M90 204 C82 164 96 124 104 104 H136 C144 124 158 164 150 204 Z" fill="${PAPER}"/>
    <path d="M22 204 H218"/>`,

  /* A calabash pouring libation onto the ground. */
  customs: (a) => `
    <g transform="rotate(30 100 100)">
      <path d="M38 100 Q100 182 162 100 Z" fill="${a}"/>
      <ellipse cx="100" cy="100" rx="62" ry="13" fill="${PAPER}"/>
    </g>
    <path d="M156 132 Q174 168 166 198"/>
    <circle cx="152" cy="176" r="3" fill="${INK}"/>
    <circle cx="182" cy="186" r="3" fill="${INK}"/>
    <ellipse cx="166" cy="206" rx="32" ry="7" fill="${a}"/>
    <path d="M20 206 H220"/>`,
};

/** A drawing as an SVG image the card renderer can show. */
export function drawing(key: string, accent: string, size: number): string | null {
  const draw = ART[key];
  if (!draw) return null;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 240 240"><g fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${draw(accent)}</g></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
