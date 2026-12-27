/**
 * Line drawings of the collections, used on the share cards and in the footer. Each is drawn on a 240 by 240 grid in ink,
 * with one part filled in the collection colour.
 */

export const INK = "#0b0b0c";
export const PAPER = "#ffffff";

type Draw = (accent: string) => string;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const mirror = (d: string) => d.replace(/([ML]) ?(-?[\d.]+) (-?[\d.]+)/g, (_, c, x, y) => `${c}${240 - Number(x)} ${y}`);

export const ART: Record<string, Draw> = {
  /* A school's front: an arcade under a clock tower, the clock in colour. */
  schools: (a) => `
    <path d="M100 120 V56 H140 V120" fill="${PAPER}"/>
    <path d="M94 56 L120 26 L146 56 Z" fill="${PAPER}"/>
    <path d="M120 26 V14"/>
    <circle cx="120" cy="84" r="12" fill="${a}"/>
    <path d="M24 120 H216 M32 120 V202 M208 120 V202 M16 202 H224"/>
    ${range(6).map((i) => `<rect x="${44 + i * 27}" y="132" width="18" height="14" rx="1"/>`).join("")}
    ${range(6).map((i) => { const x = 44 + i * 27; return `<path d="M${x} 202 V170 A9 9 0 0 1 ${x + 18} 170 V202"/>`; }).join("")}`,

  /* A census form on a clipboard, one box ticked. */
  data: (a) => `
    <rect x="52" y="30" width="136" height="186" rx="8"/>
    <rect x="94" y="18" width="52" height="24" rx="6" fill="${PAPER}"/>
    ${range(5).map((i) => { const y = 66 + i * 28; return `<rect x="72" y="${y}" width="18" height="18" rx="3" ${i === 1 ? `fill="${a}"` : ""}/><path d="M104 ${y + 9} H${i === 4 ? 140 : 168}"/>`; }).join("")}`,

  /* Three people, the middle one's head wrapped in colour. */
  peoples: (a) => `
    <circle cx="70" cy="98" r="17"/>
    <path d="M40 196 V160 Q40 128 70 128 Q100 128 100 160 V196"/>
    <circle cx="170" cy="98" r="17"/>
    <path d="M140 196 V160 Q140 128 170 128 Q200 128 200 160 V196"/>
    <path d="M82 196 V150 Q82 110 120 110 Q158 110 158 150 V196 Z" fill="${PAPER}"/>
    <circle cx="120" cy="80" r="20" fill="${PAPER}"/>
    <path d="M98 76 Q100 50 120 50 Q140 50 142 76 Q120 66 98 76 Z" fill="${a}"/>
    <path d="M28 196 H212"/>`,

  /* A newborn wrapped in cloth for the outdooring, the cloth striped in colour. */
  names: (a) => `
    <path d="M120 96 C162 96 172 140 164 178 C156 210 84 210 76 178 C68 140 78 96 120 96 Z" fill="${PAPER}"/>
    <path d="M82 132 Q122 154 160 124 M78 160 Q120 182 164 152" stroke="${a}" stroke-width="5"/>
    <circle cx="120" cy="70" r="26" fill="${PAPER}"/>
    <path d="M108 70 Q112 74 116 70 M124 70 Q128 74 132 70 M114 82 Q120 86 126 82"/>`,

  /* A linguist's staff topped by a proverb: a hand holding an egg, for power, which held too tightly breaks and too loosely falls. */
  proverbs: (a) => `
    <ellipse cx="120" cy="46" rx="18" ry="24" fill="${a}"/>
    <path d="M88 52 Q90 96 120 98 Q150 96 152 52 Q146 70 136 74 Q120 60 104 74 Q94 70 88 52 Z" fill="${PAPER}"/>
    <path d="M104 74 L100 60 M112 70 L110 56 M128 70 L130 56 M136 74 L140 60" stroke-width="2"/>
    <path d="M110 98 V118 M130 98 V118"/>
    <rect x="98" y="118" width="44" height="12" rx="2" fill="${PAPER}"/>
    <path d="M114 130 V212 M126 130 V212 M114 212 H126"/>
    <path d="M110 164 H130 M110 172 H130"/>`,

  /* Ananse, coming down his thread. */
  stories: (a) => {
    const legs = ["M104 100 L78 80 L60 94", "M102 110 L70 104 L50 124", "M102 122 L72 130 L58 156", "M106 134 L84 154 L80 182"];
    return `
    <path d="M120 8 V80"/>
    ${legs.map((d) => `<path d="${d}"/><path d="${mirror(d)}"/>`).join("")}
    <ellipse cx="120" cy="134" rx="22" ry="28" fill="${a}"/>
    <circle cx="120" cy="96" r="13" fill="${PAPER}"/>`;
  },

  /* A 78 rpm record, its label in colour. */
  recordings: (a) => `
    <circle cx="120" cy="120" r="96" fill="${PAPER}"/>
    ${[82, 68, 54].map((r) => `<circle cx="120" cy="120" r="${r}" stroke-width="1.1"/>`).join("")}
    <circle cx="120" cy="120" r="30" fill="${a}"/>
    <circle cx="120" cy="120" r="4" fill="${INK}"/>`,

  /* A cabinet of drawers, one label in colour. */
  archives: (a) => `
    <rect x="58" y="28" width="124" height="176" rx="4"/>
    ${range(3).map((i) => { const y = 40 + i * 54; return `<rect x="70" y="${y}" width="100" height="44" rx="2"/><rect x="104" y="${y + 9}" width="32" height="12" rx="1" ${i === 1 ? `fill="${a}"` : ""}/><path d="M108 ${y + 31} H132"/>`; }).join("")}
    <path d="M66 204 V214 M174 204 V214"/>`,

  /* An open book with a ribbon marking the page. */
  reading: (a) => `
    <path d="M120 186 C146 172 180 172 206 180 V62 C180 54 146 56 120 70 Z" fill="${PAPER}"/>
    <path d="M120 70 C94 56 60 54 34 62 V180 C60 172 94 172 120 186 Z" fill="${PAPER}"/>
    ${range(4).map((i) => `<path d="M50 ${90 + i * 20} C70 ${85 + i * 20} 90 ${86 + i * 20} 106 ${93 + i * 20}"/>`).join("")}
    ${range(4).map((i) => `<path d="M134 ${93 + i * 20} C150 ${86 + i * 20} 170 ${85 + i * 20} 190 ${90 + i * 20}"/>`).join("")}
    <path d="M120 70 V186"/>
    <path d="M160 60 V204 L166 196 L172 204 V58" fill="${a}"/>`,

  /* An Akan stool, the boss at the heart of its pillar in colour. */
  objects: (a) => `
    <rect x="50" y="176" width="140" height="16" rx="3"/>
    <path d="M70 92 Q84 134 72 176 M170 92 Q156 134 168 176"/>
    <rect x="104" y="100" width="32" height="76" fill="${PAPER}"/>
    <circle cx="120" cy="138" r="9" fill="${a}"/>
    <path d="M46 66 Q120 104 194 66 L188 86 Q120 118 52 86 Z" fill="${PAPER}"/>`,

  /* Fufu in a bowl of soup, the soup in colour. */
  food: (a) => `
    <path d="M86 64 Q78 52 86 42 Q94 32 86 22 M120 58 Q112 46 120 36 Q128 26 120 16 M154 64 Q146 52 154 42 Q162 32 154 22"/>
    <path d="M40 124 H200 Q199 134 196 142 H44 Q41 134 40 124 Z" fill="${a}" stroke="none"/>
    <circle cx="120" cy="112" r="32" fill="${PAPER}"/>
    <path d="M36 124 H204 Q200 192 120 198 Q40 192 36 124 Z"/>
    <path d="M28 124 H212"/>
    <path d="M94 198 L100 210 H140 L146 198"/>`,

  /* A market stall with tomatoes piled on the table. */
  markets: (a) => `
    <path d="M48 92 V208 M192 92 V208"/>
    <path d="M38 92 L50 56 H190 L202 92 Z" fill="${PAPER}"/>
    <path d="M38 92 ${range(8).map((i) => `A10.5 10.5 0 0 0 ${38 + (i + 1) * 20.5} 92`).join(" ")}" fill="${PAPER}"/>
    ${[84, 156].map((x) => [[-18, 150], [0, 150], [18, 150], [-9, 134], [9, 134], [0, 118]].map(([dx, y]) => `<circle cx="${x + dx}" cy="${y}" r="9" fill="${a}"/>`).join("")).join("")}
    <path d="M36 160 H204 M56 160 V208 M184 160 V208 M20 208 H220"/>`,

  /* A trotro, side on, its stripe in colour. */
  transport: (a) => `
    <rect x="66" y="50" width="44" height="16" rx="2" fill="${PAPER}"/>
    <path d="M52 78 V66 H168 V78"/>
    <path d="M28 168 V102 Q28 78 52 78 H182 Q198 78 206 100 L214 128 V168 Z" fill="${PAPER}"/>
    <rect x="28" y="134" width="186" height="8" fill="${a}"/>
    ${range(4).map((i) => `<rect x="${42 + i * 34}" y="90" width="28" height="28" rx="3"/>`).join("")}
    <path d="M182 90 H196 L204 118 H182 Z"/>
    ${[70, 174].map((x) => `<circle cx="${x}" cy="170" r="19" fill="${PAPER}"/><circle cx="${x}" cy="170" r="6"/>`).join("")}
    <path d="M14 190 H226"/>`,

  /* A ball in the back of the net. */
  sport: (a) => `
    <g stroke-width="1.1" stroke="#b9b9b5">${range(9).map((i) => `<path d="M${50 + i * 20} 60 V188"/>`).join("")}${range(6).map((i) => `<path d="M32 ${80 + i * 20} H208"/>`).join("")}</g>
    <path d="M32 190 V60 H208 V190 M12 190 H228"/>
    <circle cx="146" cy="158" r="30" fill="${PAPER}"/>
    <path d="M146 147 L156.5 154.6 L152.5 167 H139.5 L135.5 154.6 Z" fill="${a}"/>
    <path d="M146 147 V128 M156.5 154.6 L174 149 M152.5 167 L163 182 M139.5 167 L129 182 M135.5 154.6 L118 149"/>`,

  /* A Ga fantasy coffin carved as a fish, resting on its trestles, the fin in colour. */
  art: (a) => `
    <path d="M70 156 L62 202 M86 156 L94 202 M148 156 L140 202 M164 156 L172 202"/>
    <path d="M96 104 Q116 70 150 102 Z" fill="${a}"/>
    <path d="M44 130 L16 104 L24 130 L16 156 Z" fill="${PAPER}"/>
    <path d="M40 130 Q90 92 160 102 Q192 108 212 130 Q192 152 160 158 Q90 168 40 130 Z" fill="${PAPER}"/>
    <path d="M176 112 Q168 130 176 148"/>
    <circle cx="192" cy="124" r="4.5" fill="${INK}"/>
    <path d="M18 202 H222"/>`,

  /* Three strips of kente sewn edge to edge, the middle strip's blocks in colour. */
  fashion: (a) =>
    range(3)
      .map((s) => {
        const x = 46 + s * 52;
        return `${range(5)
          .map((i) => {
            const y = 28 + i * 34;
            return (i + s) % 2 === 0
              ? `<rect x="${x + 6}" y="${y + 6}" width="32" height="22" ${s === 1 ? `fill="${a}"` : ""}/>`
              : `<path d="M${x} ${y + 11} H${x + 44} M${x} ${y + 23} H${x + 44}" stroke-width="1.6"/>`;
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

  /* A highlife guitar, its sound hole in colour. */
  music: (a) => `
    <rect x="106" y="4" width="28" height="22" rx="4"/>
    <rect x="113" y="26" width="14" height="70"/>
    <path d="M99.1 121.6 A30 30 0 1 1 140.9 121.6 A42 42 0 1 1 99.1 121.6 Z" fill="${PAPER}"/>
    <circle cx="120" cy="146" r="13" fill="${a}"/>
    <path d="M104 184 H136"/>
    <path d="M116 12 V184 M120 12 V184 M124 12 V184" stroke-width="1"/>`,

  /* A valve radio of the kind families gathered round, its tuning dial in colour. */
  film: (a) => `
    <path d="M90 70 Q120 40 150 70"/>
    <rect x="34" y="70" width="172" height="126" rx="16" fill="${PAPER}"/>
    ${range(8).map((i) => `<path d="M${54 + i * 9} 92 V174" stroke-width="1.4"/>`).join("")}
    <circle cx="164" cy="112" r="20" fill="${a}"/>
    <path d="M164 112 L174 102" stroke="${PAPER}"/>
    ${[148, 180].map((x) => `<circle cx="${x}" cy="160" r="8"/>`).join("")}
    <path d="M58 196 V206 M182 196 V206"/>`,

  /* A dancer with a horsetail whisk, the whisk in colour. */
  dance: (a) => `
    <circle cx="120" cy="50" r="15"/>
    <path d="M120 65 V118 M120 82 L94 62 L86 38 M120 82 L148 66 L162 44"/>
    <path d="M162 44 L174 24 M162 44 L180 32 M162 44 L182 42" stroke="${a}" stroke-width="4"/>
    <path d="M120 112 L76 190 Q120 202 164 190 Z" fill="${PAPER}"/>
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

  /* A portrait in an oval frame, the frame in colour. */
  lives: (a) => `
    <ellipse cx="120" cy="116" rx="70" ry="92" stroke="${a}" stroke-width="6"/>
    <ellipse cx="120" cy="116" rx="58" ry="80"/>
    <circle cx="120" cy="96" r="24"/>
    <path d="M76 184 Q78 136 120 136 Q162 136 164 184"/>
    <path d="M100 216 H140"/>`,

  /* A chief's state umbrella, the carving on its top in colour. */
  kingdoms: (a) => `
    <path d="M120 112 V220"/>
    <path d="M28 112 Q120 38 212 112 Z" fill="${PAPER}"/>
    <path d="M28 112 ${range(9).map((i) => `A10.2 10.2 0 0 0 ${28 + (i + 1) * 20.4} 112`).join(" ")}" fill="${PAPER}"/>
    ${range(10).map((i) => `<path d="M${28 + i * 20.4} 112 V126"/>`).join("")}
    <path d="M120 75 V56"/>
    <path d="M108 56 H132 V46 Q120 30 108 46 Z" fill="${a}"/>`,

  /* A clay pot, the band incised round its shoulder in colour. */
  crafts: (a) => `
    <path d="M92 52 Q96 70 84 80 C30 104 40 190 120 202 C200 190 210 104 156 80 Q144 70 148 52 Z" fill="${PAPER}"/>
    <path d="M62 124 ${range(10).map((i) => `L${68 + i * 12} ${i % 2 === 0 ? 112 : 124}`).join(" ")}" stroke="${a}" stroke-width="4"/>
    <rect x="82" y="42" width="76" height="12" rx="5" fill="${PAPER}"/>
    <path d="M70 212 H170"/>`,

  /* A baobab, its leaves in colour. */
  nature: (a) => `
    ${[[78, 72], [62, 98], [100, 64], [120, 58], [142, 70], [166, 70], [178, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${a}" stroke="none"/>`).join("")}
    <path d="M108 104 L96 82 L78 72 M106 104 L86 96 L62 98 M112 104 L100 64 M120 104 V58 M132 104 L142 70 M134 104 L150 82 L166 70 M136 104 L156 94 L178 92"/>
    <path d="M90 204 C82 164 96 124 104 104 H136 C144 124 158 164 150 204 Z" fill="${PAPER}"/>
    <path d="M22 204 H218"/>`,

  /* A calabash pouring libation onto the ground, the drink in colour. */
  customs: (a) => `
    <g transform="rotate(30 100 100)">
      <path d="M38 100 Q100 182 162 100 Z" fill="${PAPER}"/>
      <ellipse cx="100" cy="100" rx="62" ry="13" fill="${PAPER}"/>
    </g>
    <path d="M156 132 Q174 168 166 198" stroke="${a}" stroke-width="4"/>
    <ellipse cx="166" cy="206" rx="30" ry="6" fill="${a}" stroke="none"/>
    <path d="M20 206 H220"/>`,

  /* A folded map with a pin in it. */
  regions: (a) => `
    <path d="M28 62 L88 42 L152 62 L212 42 V182 L152 202 L88 182 L28 202 Z"/>
    <path d="M88 42 V182 M152 62 V202"/>
    <path d="M152 140 C138 118 134 108 134 100 A18 18 0 0 1 170 100 C170 108 166 118 152 140 Z" fill="${a}"/>
    <circle cx="152" cy="100" r="6" fill="${PAPER}"/>`,

  /* A coastal fort: a crenellated wall, a tower and its gate. */
  places: (a) => `
    <path d="M136 120 V64 H184 V120" fill="${PAPER}"/>
    <path d="M136 64 V52 H148 V64 M154 64 V52 H166 V64 M172 64 V52 H184 V64"/>
    <rect x="154" y="80" width="12" height="18" rx="6"/>
    <path d="M36 202 V120 H204 V202"/>
    ${range(7).map((i) => `<path d="M${36 + i * 24} 120 V108 H${48 + i * 24} V120"/>`).join("")}
    <path d="M100 202 V168 A20 20 0 0 1 140 168 V202 Z" fill="${a}"/>
    ${[56, 180].map((x) => `<rect x="${x - 6}" y="144" width="12" height="16" rx="2"/>`).join("")}
    <path d="M16 202 H224"/>`,

  /* A double bell, the small one in colour, and its stick. */
  rhythms: (a) => `
    <path d="M92 98 V62 Q92 40 122 40 Q152 40 152 62 V124"/>
    <path d="M56 198 Q56 128 92 98 Q128 128 128 198 Q92 208 56 198 Z" fill="${PAPER}"/>
    <path d="M130 198 Q130 150 152 124 Q174 150 174 198 Q152 206 130 198 Z" fill="${a}"/>
    <path d="M222 66 L172 158"/>`,

  /* A pair of atumpan drums dressed in cloth for the durbar, with their hooked sticks. */
  festivals: (a) => `
    ${[[88, 58], [156, 70]].map(([x, top], i) => `
    <path d="M${x - 30} ${top} H${x + 30} L${x + 18} ${top + 72} Q${x + 10} ${top + 92} ${x + 14} 204 H${x - 14} Q${x - 10} ${top + 92} ${x - 18} ${top + 72} Z" fill="${PAPER}"/>
    <ellipse cx="${x}" cy="${top}" rx="30" ry="7" fill="${PAPER}"/>
    <path d="M${x - 27} ${top + 22} H${x + 27} L${x + 22} ${top + 48} H${x - 22} Z" fill="${a}"/>
    ${range(5).map((k) => `<path d="M${x - 24 + k * 12} ${top + 6} L${x - 20 + k * 10} ${top + 22}" stroke-width="1.2"/>`).join("")}`).join("")}
    <path d="M42 18 L72 48 Q80 56 88 52 M222 30 L178 60 Q170 66 164 62"/>
    <path d="M30 204 H214"/>`,

  /* A calabash stamp pressing a third adinkrahene into a strip of cloth. */
  symbols: (a) => `
    <path d="M24 152 H216 M24 210 H216"/>
    ${[52, 104].map((x) => `<circle cx="${x}" cy="181" r="20" fill="${a}"/><circle cx="${x}" cy="181" r="12" fill="${PAPER}"/><circle cx="${x}" cy="181" r="5" fill="${a}"/>`).join("")}
    <path d="M162 92 L150 168 M176 92 L172 168 M190 92 L194 168"/>
    <path d="M156 92 H196"/>
    <path d="M138 172 Q176 158 214 172 Q176 186 138 172 Z" fill="${PAPER}"/>`,

  /* A round house of the Upper East, its painted band in colour under a thatched cone. */
  architecture: (a) => `
    <path d="M66 204 V128 Q120 142 174 128 V204" fill="${PAPER}"/>
    ${range(8).map((i) => { const x = 72 + i * 12.5; return `<path d="M${x} 174 L${x + 6.25} 160 L${x + 12.5} 174 Z" fill="${a}" stroke="none"/>`; }).join("")}
    <path d="M70 160 Q120 170 170 160 M70 176 Q120 186 170 176" stroke-width="1.4"/>
    <path d="M108 204 V190 A12 12 0 0 1 132 190 V204" fill="${PAPER}"/>
    <path d="M52 134 L120 50 L188 134 Q120 150 52 134 Z" fill="${PAPER}"/>
    <path d="M120 50 L98 140 M120 50 L142 140 M120 50 L76 138 M120 50 L164 138" stroke-width="1.2"/>
    <path d="M24 204 H216"/>`,

  /* A wax print hung on a line to dry, its pattern in colour. */
  cloth: (a) => `
    <path d="M30 40 V212 M210 40 V212 M30 52 Q120 64 210 52"/>
    <path d="M54 56 Q120 66 186 56 L190 186 Q156 178 120 186 Q84 194 50 186 Z" fill="${PAPER}"/>
    ${range(3).map((r) => range(4).map((c) => { const x = 74 + c * 31; const y = 88 + r * 32; return `<circle cx="${x}" cy="${y}" r="9" fill="${a}" stroke="none"/><circle cx="${x}" cy="${y}" r="3" fill="${PAPER}" stroke="none"/>`; }).join("")).join("")}
    <path d="M86 61 L82 72 M154 61 L158 72" stroke-width="2"/>
    <path d="M16 212 H224"/>`,

  /* The Black Star Gate in Accra, built for independence, its star in colour. */
  history: (a) => {
    const star = range(10).map((i) => { const r = i % 2 === 0 ? 20 : 8; const t = -Math.PI / 2 + (i * Math.PI) / 5; return `${(120 + r * Math.cos(t)).toFixed(1)} ${(66 + r * Math.sin(t)).toFixed(1)}`; }).join(" L");
    return `
    <path d="M${star} Z" fill="${a}"/>
    <path d="M120 86 V96"/>
    <rect x="48" y="96" width="144" height="96" fill="${PAPER}"/>
    <path d="M60 110 H180" stroke-width="1.4"/>
    <path d="M94 192 V150 A26 26 0 0 1 146 150 V192" fill="${PAPER}"/>
    ${[66, 158].map((x) => `<path d="M${x} 192 V166 A8 8 0 0 1 ${x + 16} 166 V192"/>`).join("")}
    <path d="M36 192 H204 V204 H36 Z" fill="${PAPER}"/>
    <path d="M18 204 H222"/>`;
  },

  /* Letters of Ghana's languages, ɛ, ɔ and ŋ, written on a line, the ɔ in colour. */
  languages: (a) => `
    <path d="M18 162 H222" stroke-width="1.2"/>
    <path d="M74 106 Q68 96 54 96 Q36 96 36 112 Q36 127 56 128 Q32 130 32 146 Q32 162 54 162 Q70 162 78 150" stroke-width="6"/>
    <path d="M98 108 Q106 96 122 96 Q148 96 148 129 Q148 162 122 162 Q106 162 97 150" stroke="${a}" stroke-width="6"/>
    <path d="M172 96 V162 M172 114 Q180 96 196 96 Q214 96 214 118 V182 Q214 200 196 200 Q186 200 180 192" stroke-width="6"/>`,

  /* A stamp with the black star and a coin laid over it, the star in colour. */
  money: (a) => {
    const star = range(10).map((i) => { const r = i % 2 === 0 ? 22 : 9; const t = -Math.PI / 2 + (i * Math.PI) / 5; return `${(156 + r * Math.cos(t)).toFixed(1)} ${(96 + r * Math.sin(t)).toFixed(1)}`; }).join(" L");
    const holes = [...range(9).map((i) => [102 + i * 13.5, 34]), ...range(9).map((i) => [102 + i * 13.5, 160]), ...range(9).map((i) => [96, 40 + i * 14]), ...range(9).map((i) => [216, 40 + i * 14])];
    return `
    <rect x="96" y="34" width="120" height="126" fill="${PAPER}"/>
    ${holes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="${PAPER}" stroke="none"/>`).join("")}
    <rect x="108" y="46" width="96" height="102" stroke-width="1.4"/>
    <path d="M${star} Z" fill="${a}"/>
    <path d="M124 134 H188" stroke-width="1.4"/>
    <circle cx="82" cy="164" r="46" fill="${PAPER}"/>
    <circle cx="82" cy="164" r="36" stroke-width="1.4"/>
    <path d="M98 154 Q92 146 82 146 Q64 146 64 164 Q64 182 82 182 Q92 182 98 174 M82 138 V190" stroke-width="2.4"/>`;
  },

  /* The lighthouse at James Town over the low houses of the quarter, one band in colour. */
  neighbourhoods: (a) => `
    <path d="M20 204 V162 H86 V204" fill="${PAPER}"/>
    <path d="M14 162 L53 140 L92 162"/>
    ${[34, 62].map((x) => `<rect x="${x}" y="174" width="12" height="14"/>`).join("")}
    <path d="M150 204 V150 H222 V204" fill="${PAPER}"/>
    <path d="M146 150 H226"/>
    ${[162, 186, 206].map((x) => `<rect x="${x}" y="164" width="10" height="16"/>`).join("")}
    <path d="M102 204 L109 78 H131 L138 204 Z" fill="${PAPER}"/>
    <path d="M106.1 130 L104.8 154 H135.2 L133.9 130 Z" fill="${a}"/>
    <rect x="102" y="66" width="36" height="12" fill="${PAPER}"/>
    <rect x="110" y="48" width="20" height="18" fill="${PAPER}"/>
    <path d="M106 48 L120 34 L134 48 Z" fill="${PAPER}"/>
    <path d="M10 204 H230"/>`,

  /* A newspaper's front page, its photograph in colour. */
  press: (a) => `
    <rect x="48" y="30" width="144" height="182" fill="${PAPER}"/>
    <rect x="62" y="44" width="116" height="14" fill="${INK}" stroke="none"/>
    <path d="M62 70 H178" stroke-width="1.2"/>
    <rect x="62" y="82" width="56" height="46" fill="${a}"/>
    ${range(5).map((i) => `<path d="M128 ${86 + i * 10} H178" stroke-width="1.6"/>`).join("")}
    ${[62, 102, 142].map((x) => range(6).map((i) => `<path d="M${x} ${144 + i * 10} H${x + 36}" stroke-width="1.6"/>`).join("")).join("")}`,

  /* A signpost at a junction, one board in colour. */
  "place-names": (a) => `
    <path d="M120 44 V210"/>
    <circle cx="120" cy="40" r="5" fill="${PAPER}"/>
    <path d="M122 64 H190 L208 82 L190 100 H122 Z" fill="${PAPER}"/>
    <path d="M136 82 H184" stroke-width="2"/>
    <path d="M118 114 H50 L32 132 L50 150 H118 Z" fill="${a}"/>
    <path d="M54 132 H104" stroke="${PAPER}" stroke-width="2"/>
    <path d="M84 210 H156"/>`,

  /* A skateboard caught mid-air over the ground, its wheels in colour. */
  scenes: (a) => `
    <g transform="rotate(-14 120 120)">
      <path d="M30 104 Q14 104 12 88 M210 104 Q226 104 228 88" stroke-width="3.6"/>
      <rect x="28" y="98" width="184" height="14" rx="7" fill="${PAPER}"/>
      <path d="M58 112 L52 126 H84 L78 112 M162 112 L156 126 H188 L182 112"/>
      ${[56, 80, 160, 184].map((x) => `<circle cx="${x}" cy="136" r="11" fill="${a}"/>`).join("")}
    </g>
    <path d="M24 206 H216"/>
    <ellipse cx="120" cy="206" rx="70" ry="5" fill="#e6e6e2" stroke="none"/>`,

  /* A dictionary standing on its end, one thumb-index tab in colour. */
  words: (a) => `
    <path d="M70 36 L56 46 V222 L70 212"/>
    <rect x="70" y="36" width="114" height="176" rx="4" fill="${PAPER}"/>
    <path d="M92 74 H162" stroke-width="5"/>
    <path d="M102 90 H152" stroke-width="1.6"/>
    ${[64, 98, 132, 166].map((y, i) => `<path d="M184 ${y - 9} A9 9 0 0 0 184 ${y + 9} Z" ${i === 1 ? `fill="${a}"` : `fill="${INK}"`}/>`).join("")}`,
};


/** One line about each collection, for the share cards and the footer. */
export const LINES: Record<string, string> = {
  regions: "Sixteen regions, with their capitals, peoples, festivals and food.",
  peoples: "The peoples of Ghana, their languages, greetings and homelands.",
  names: "Day names, birth-order names and the names given for what happened.",
  rhythms: "Bell patterns and drum parts you can play in the browser.",
  festivals: "Festivals around the year, with their towns, rites and months.",
  proverbs: "Proverbs in nineteen languages, word by word and as people mean them.",
  stories: "Ananse tales, origin stories and legends, many of them in full.",
  objects: "Goldweights, cloth, stools and regalia from the museums that hold them.",
  symbols: "Adinkra and the symbols of the Ewe, Ga and Dagomba, with their meanings.",
  food: "Dishes and ingredients, with the regions and festivals they belong to.",
  customs: "Outdoorings, puberty rites, marriages and funerals, people by people.",
  faith: "Mosques, churches and shrines, and the rites and holy days people keep.",
  places: "Forts, palaces, mosques and shrines, from Larabanga to the coast.",
  markets: "Markets and the days they meet, from Makola to the rounds of Dagbon.",
  transport: "Trotros, lorry stations and the slogans painted on them.",
  art: "Carvers, painters, coffin makers and the artists working today.",
  fashion: "Kente, smocks, beads, wax prints and hair.",
  sport: "The matches, fights and athletes Ghana remembers.",
  music: "Palm-wine and highlife through to hiplife and Kumasi drill.",
  film: "The Gold Coast Film Unit, Kumawood, the Concert Party and radio.",
  dance: "Adowa, kete, agbadza, bamaya and kpanlogo, and who dances them.",
  games: "Oware, ampe, chaskele and the games of compounds and schoolyards.",
  lives: "The people Ghana remembers, from Okomfo Anokye to Efua Sutherland.",
  kingdoms: "Asante, Dagbon, Gonja, Anlo and the other states, with their rulers.",
  crafts: "Weaving, carving, beadmaking, pottery and smithing, town by town.",
  nature: "Sacred groves and animals, healing plants, the Volta and the coast.",
  schools: "Mfantsipim, Achimota and the other schools, colleges and universities.",
  languages: "Twi, Ewe, Dagbani, Ga and the seventy-odd others, with a greeting in each.",
  history: "From the forts on the coast to independence and the Fourth Republic.",
  words: "Chale, dumsor, abrokyire and the rest of Ghanaian English and Pidgin.",
  cloth: "Kente and wax prints by the names Ghanaians gave them.",
  "place-names": "Accra from the ants, Kumasi from the kum tree, and the rest.",
  architecture: "Shrine houses, mud mosques, painted compounds and Accra's modern buildings.",
  money: "From gold dust and cowries to the cedi, and the stamps since 1957.",
  diaspora: "The Tabom, Du Bois in Accra, Ghanaians abroad and the Year of Return.",
  press: "From the Royal Gold Coast Gazette of 1822 to the Daily Graphic.",
  scenes: "Skaters, surfers, streetwear labels, zines and artist-run spaces.",
  neighbourhoods: "James Town, Nima, Adum, Suame Magazine and how each quarter began.",
  data: "Censuses, surveys and open data about Ghana, and where to get each.",
  recordings: "Songs, drumming, speeches and newsreels from the Gold Coast and Ghana.",
  archives: "Archives, museums and datasets worth knowing, each one checked.",
  reading: "Books and essays on Ghanaian history, many free to read here.",
};
