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

  /* A folded map with a pin in it. */
  regions: (a) => `
    <path d="M28 62 L88 42 L152 62 L212 42 V182 L152 202 L88 182 L28 202 Z"/>
    <path d="M88 42 V182 M152 62 V202"/>
    <path d="M44 150 Q70 128 96 140 Q124 152 140 120" stroke-dasharray="2 9"/>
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
    <path d="M206 58 L184 150"/>
    <path d="M196 170 Q206 180 200 194 M210 164 Q224 180 214 202"/>`,

  /* A chief's state umbrella over its pole. */
  festivals: (a) => `
    <path d="M120 112 V206"/>
    <path d="M36 112 Q120 26 204 112 Z" fill="${a}"/>
    <path d="M36 112 ${range(8).map(() => "q10.5 16 21 0").join(" ")}"/>
    <path d="M120 54 V34"/>
    <circle cx="120" cy="27" r="7" fill="${PAPER}"/>
    <path d="M84 206 H156"/>`,

  /* A calabash stamp and the adinkrahene it has printed on cloth. */
  symbols: (a) => `
    <path d="M150 34 L136 92 M164 34 L158 92 M178 34 L180 92"/>
    <path d="M144 34 H184"/>
    <path d="M118 100 Q158 84 198 100 Q158 116 118 100 Z" fill="${PAPER}"/>
    <path d="M24 152 H216 M24 210 H216"/>
    ${[66, 136].map((x) => `<circle cx="${x}" cy="181" r="20" fill="${a}"/><circle cx="${x}" cy="181" r="12" fill="${PAPER}"/><circle cx="${x}" cy="181" r="5" fill="${a}"/>`).join("")}
    <path d="M190 172 Q198 166 206 172" stroke-dasharray="2 7"/>`,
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
