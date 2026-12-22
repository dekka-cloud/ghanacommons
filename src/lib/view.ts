/**
 * Trimmed, serialisable shapes for the interactive components, built on the
 * server so the browser never downloads the whole archive to draw one diagram.
 */
import { look } from "./cover";
import type { GridRhythm, MapPin, MapRegion, PlaceKind, Spine } from "@/components/instruments";
import { directory, festivals, food, naming, peoples, places, proverbs, regions, rhythms, writings } from "./data";
import readable from "../../data/readable-books.json";
import { GEO, project } from "./geo";
import { leadObjects, placePictures } from "./media";
import type { Playable } from "./player";
import type { Proverb, Rhythm } from "./schema";
import { firstName, hrefFor, langCode, symbols, MONTHS, parseCoordinates, peopleName, regionName, regionPhrase, WEEKDAYS } from "./site";

export function sentenceList(items: string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export const mapRegions: Array<MapRegion & { languages: string; zone: string }> = regions.map((r) => ({
  id: r.id,
  name: r.name,
  capital: r.capital,
  href: hrefFor(r.id),
  languages: sentenceList(r.majorLanguages.slice(0, 3)),
  zone: r.zone,
}));

export function gridRhythm(r: Rhythm): GridRhythm {
  return {
    id: r.id,
    name: r.name,
    meter: r.meter,
    bpm: r.bpm,
    stepCount: r.stepCount,
    tracks: r.tracks.map((t) => ({ role: t.role, steps: t.steps, instrument: t.instrument, localName: t.localName })),
  };
}

/** The timeline alone, which is the part the ring draws and the home page plays. */
export function bellOf(r: Rhythm): Playable & { name: string } {
  const bell = r.tracks.find((t) => t.role === "bell") ?? r.tracks[0];
  return { id: `${r.id}-bell`, name: r.name, meter: r.meter, bpm: r.bpm, stepCount: r.stepCount, tracks: [{ role: "bell", steps: bell.steps }] };
}

export function bellName(r: Rhythm): string {
  return (r.tracks.find((t) => t.role === "bell") ?? r.tracks[0]).localName;
}

/** Agbadza first, because it is the pattern most people know. */
export const orderedRhythms = [...rhythms].sort((a, b) => Number(b.id === "rhy-agbadza") - Number(a.id === "rhy-agbadza"));

export interface DayRow {
  tradition: string;
  local: string;
  male: string;
  female: string;
  phonetic: string;
  appellation: string;
  sources: Array<{ title: string; by: string; url: string }>;
}

/** Day names for each weekday, Sunday first, in every tradition that records one. */
export const dayNames: Array<{ name: string; rows: DayRow[] }> = WEEKDAYS.map((weekday) => ({
  name: weekday,
  rows: naming
    .filter((n) => n.category === "day" && n.trigger.startsWith(weekday))
    .map((n) => ({
      tradition: n.tradition,
      local: n.trigger.match(/\((.+)\)/)?.[1] ?? "",
      male: n.male ?? n.unisex ?? "",
      female: n.female ?? n.unisex ?? "",
      phonetic: n.phonetic ?? "",
      appellation: n.appellation ?? "",
      // The first two works the record cites. Three older records still point at a site's front page, which says nothing, so those are left off.
      sources: n.sources
        .filter((x) => new URL(x.url).pathname.length > 1)
        .slice(0, 2)
        .map((x) => ({ title: x.title, by: (x.institution.match(/\(([^)]+)\)\s*$/)?.[1] ?? x.institution).trim(), url: x.url })),
    })),
}));

export function shortTown(town: string): string {
  return town
    .replace(/\s*\(.*?\)/g, "")
    .split(/,| and /)[0]
    .trim();
}

export const monthFestivals = MONTHS.map((_, m) => festivals.filter((f) => f.months.includes(m + 1)));

/** The nine broad families in the peoples file. A festival belongs to a town, so the sentence names a people only when the record gives a specific one. */
const FAMILIES = new Set(["ppl-akan", "ppl-ga-adangbe", "ppl-ewe", "ppl-mole-dagbani", "ppl-frafra", "ppl-gonja-guan", "ppl-nzema-ahanta", "ppl-dagaaba-sissala", "ppl-bono-sefwi"]);
function keepersOf(f: { peopleIds: string[] }): string {
  const own = f.peopleIds.find((id) => !FAMILIES.has(id));
  return own ? `the ${peopleName(own)}` : "the people";
}

/** The clause the home page sentence uses for each month. */
export const monthClauses = MONTHS.map((month, m) => {
  const pickFrom = (list: typeof festivals) => list.find((f) => f.months.length < 4) ?? list[0];
  const here = pickFrom(monthFestivals[m]);
  if (here) return { lead: `${month} is `, name: here.name, tail: ` season for ${keepersOf(here)} of ${shortTown(here.town)}`, href: hrefFor(here.id) };
  let next = m;
  do next = (next + 1) % 12;
  while (!monthFestivals[next].length);
  const then = pickFrom(monthFestivals[next]);
  return { lead: `${month} has no festival in the library, but ${MONTHS[next]} is `, name: then.name, tail: ` season for ${keepersOf(then)} of ${shortTown(then.town)}`, href: hrefFor(then.id) };
});

/** One clause for every festival of every month. The home page steps through a month's festivals a day at a time. */
export const festivalClauses = MONTHS.map((month, m) => {
  const list = monthFestivals[m].map((f) => ({ lead: `${month} is `, name: f.name.replace(/\s*\(.*\)$/, ""), tail: ` season for ${keepersOf(f)} of ${shortTown(f.town)}`, href: hrefFor(f.id) }));
  return list.length ? list : [monthClauses[m]];
});

/** Which festival and which rhythm the home page names on a given date. Everyone who opens the site on the same date gets the same two. */
export function picksFor(year: number, month: number, date: number) {
  const dayNumber = Math.floor(Date.UTC(year, month, date) / 864e5);
  return { fest: (date - 1) % festivalClauses[month].length, bell: dayNumber % orderedRhythms.length };
}

const BROAD_BRANCH: Record<string, string> = {
  "ppl-akan": "Akan", "ppl-bono-sefwi": "Akan", "ppl-nzema-ahanta": "Akan", "ppl-ga-adangbe": "Ga-Dangme", "ppl-ewe": "Ewe",
  "ppl-gonja-guan": "Guan", "ppl-mole-dagbani": "Mole-Dagbani", "ppl-frafra": "Mole-Dagbani", "ppl-dagaaba-sissala": "Mole-Dagbani",
};
export const BRANCHES = ["Akan", "Ga-Dangme", "Ewe", "Guan", "Ghana-Togo Mountain", "Mole-Dagbani", "Grusi", "Gurma", "Mande, Senufo and Hausa"];

/** The language branch a people is listed under on the Peoples page. */
export function branchOf(p: { id: string; languageFamily: string }): string {
  const f = p.languageFamily;
  if (BROAD_BRANCH[p.id]) return BROAD_BRANCH[p.id];
  if (/Ga-Dangme/.test(f)) return "Ga-Dangme";
  if (/Gbe/.test(f)) return "Ewe";
  if (/Ghana-Togo/.test(f)) return "Ghana-Togo Mountain";
  if (/Akan|Bia|Tano/.test(f)) return "Akan";
  if (/Guan/.test(f)) return "Guan";
  if (/Oti-Volta/.test(f)) return "Mole-Dagbani";
  if (/Grusi/.test(f)) return "Grusi";
  if (/Gurma/.test(f)) return "Gurma";
  return "Mande, Senufo and Hausa";
}

const WELL_KNOWN = ["gye-nyame", "sankofa", "adinkrahene", "dwennimmen", "akoma", "duafe", "funtumfunefu", "aya", "nyame-dua", "akoben", "denkyem", "fawohodie", "mate-masie", "nkyinkyim"];

const SYMBOL_PEOPLE: Array<[RegExp, string]> = [
  [/^art-adinkra-/, "Akan"],
  [/^art-dzesi-/, "Ewe"],
  [/^art-samai-/, "Ga"],
  [/^art-dagbani-/, "Dagomba"],
];
const drawnFor = (test: RegExp) => symbols.filter((s) => test.test(s.id) && s.svgMarkup && s.svgMarkup.length < 9000 && s.name.length < 28);

/** Symbols for the home page: the best-known Adinkra, with Ewe, Ga and Dagomba ones set between them so that no one people stands for all four. */
export const heroSymbols = (() => {
  const akan = drawnFor(SYMBOL_PEOPLE[0][0])
    .map((s) => ({ s, rank: WELL_KNOWN.findIndex((w) => s.id.includes(w)) }))
    .sort((x, y) => (x.rank < 0 ? 99 : x.rank) - (y.rank < 0 ? 99 : y.rank))
    .slice(0, 6)
    .map(({ s }) => s);
  const others = SYMBOL_PEOPLE.slice(1).map(([test]) => drawnFor(test).slice(0, 2));
  const mixed = akan.flatMap((s, i) => [s, ...others.map((set) => set[i]).filter(Boolean)]);
  return mixed.map((s) => ({
    id: s.id,
    name: s.name.replace(/\s*\(.*\)$/, ""),
    href: hrefFor(s.id),
    meaning: s.meaning,
    people: SYMBOL_PEOPLE.find(([test]) => test.test(s.id))?.[1] ?? "",
    svg: s.svgMarkup ?? "",
  }));
})();

export function glossOf(p: Proverb): { words: string[]; gloss: string[]; lang?: string } {
  const lang = langCode(p.language);
  const words = p.original.split(/\s+/);
  const gloss = p.literalGloss.split(/\s*\/\s*/).map((g) => g.replace(/[.,;]+$/, "").replace(/-/g, " ").toLowerCase());
  if (words.length !== gloss.length) return { words: [p.original], gloss: [gloss.join(" ")], lang };
  return { words, gloss, lang };
}

/** What kind of place a record is, read from its name, which picks the drawing that marks it on the map. */
export function placeKind(p: { name: string; category: string }): PlaceKind {
  const n = p.name;
  if (p.category === "Gallery & Art Space") return "gallery";
  if (p.category === "Market") return /night/i.test(n) ? "night" : /bead|kente|cloth|kantamanto/i.test(n) ? "craft" : "market";
  if (/mosque/i.test(n)) return "mosque";
  if (/cathedral|basilica|church/i.test(n)) return "church";
  if (/palace/i.test(n)) return "palace";
  if (/\bwall\b/i.test(n)) return "wall";
  if (/castle|\bfort\b/i.test(n) || p.category === "Coastal Fort & Castle") return "fort";
  if (/shrine|tengzug|asante traditional/i.test(n)) return "shrine";
  if (/grove|pond|park|hills?\b/i.test(n)) return "grove";
  if (/village|compound|weaving|house|buildings/i.test(n)) return "village";
  return "site";
}

/** Moves marks that sit on top of each other a little apart, none further than `reach` from where the place is. */
function spread(pins: MapPin[], gap: number, reach: number): MapPin[] {
  const at = pins.map((p) => ({ x: p.x, y: p.y }));
  for (let round = 0; round < 60; round++) {
    for (let i = 0; i < at.length; i++) {
      for (let j = i + 1; j < at.length; j++) {
        let dx = at[j].x - at[i].x;
        let dy = at[j].y - at[i].y;
        let d = Math.hypot(dx, dy);
        if (d >= gap) continue;
        if (d < 0.01) {
          dx = Math.cos(i * 2.4);
          dy = Math.sin(i * 2.4);
          d = 1;
        }
        const push = (gap - d) / 2;
        at[i].x -= (dx / d) * push;
        at[i].y -= (dy / d) * push;
        at[j].x += (dx / d) * push;
        at[j].y += (dy / d) * push;
      }
    }
    at.forEach((a, i) => {
      const dx = a.x - pins[i].x;
      const dy = a.y - pins[i].y;
      const d = Math.hypot(dx, dy);
      if (d > reach) {
        a.x = pins[i].x + (dx / d) * reach;
        a.y = pins[i].y + (dy / d) * reach;
      }
    });
  }
  return pins.map((p, i) => ({ ...p, at: { x: p.x, y: p.y }, x: Math.round(at[i].x * 10) / 10, y: Math.round(at[i].y * 10) / 10 }));
}

const truePins: MapPin[] = places.flatMap((p) => {
  const at = parseCoordinates(p.coordinates);
  if (!at) return [];
  const name = p.name.replace(/\s*\(.*\)$/, "");
  return [{ id: p.id, ...project(at.lat, at.lon), kind: placeKind(p), name, town: shortTown(p.town), label: `${name}, ${shortTown(p.town)}`, href: hrefFor(p.id) }];
});

export const placePins: MapPin[] = spread(truePins.filter((p) => !p.id || places.find((x) => x.id === p.id)?.category !== "Market"), 25, 40);
/** Pins for a chosen set of places, such as the galleries in Art or the weaving towns in Fashion. */
export const pinsFor = (ids: Set<string>): MapPin[] => spread(truePins.filter((p) => ids.has(p.id)), 25, 40);
export const marketPins: MapPin[] = spread(truePins.filter((p) => places.find((x) => x.id === p.id)?.category === "Market"), 25, 40);

/** A dozen places for the home page map, chosen to take in every kind and every part of the country. */
const TOUR = ["plc-larabanga", "plc-elmina", "plc-manhyia", "plc-tongo-hills", "plc-nzulezo", "plc-wa-naa-palace", "plc-navrongo-cathedral", "plc-salaga", "plc-fort-prinzenstein", "plc-nalerigu-wall", "plc-tano-boase", "plc-osu-castle", "plc-gbewaa-palace", "plc-shiare"];
export const tourPins: MapPin[] = spread(TOUR.flatMap((id) => truePins.filter((p) => p.id === id)), 46, 30);

/** The letter set in outline on a grammar or dictionary: one the language writes with and English does not. */
const LETTERS: Array<[RegExp, string]> = [
  [/Ewe/i, "ƒ"],
  [/Gã|\bGa\b|Akra/i, "ŋ"],
  [/Dagaare/i, "ɛ"],
  [/Kusaal/i, "ʋ"],
  [/Tshi|Twi|Akan|Asante|Ashanti|Fante/i, "ɔ"],
];

const readableIds = new Set((readable as Array<{ id: string }>).map((b) => b.id));

export const spines: Array<Spine & { access: string; url: string; urlLabel: string; readHref?: string; shuffle: number }> = writings.map((w) => {
  const cloth = look(w.title);
  const subject = w.subject ?? "History";
  const regions = (w.regionIds ?? []).filter((r) => r in GEO.regions);
  // A grammar or a dictionary carries a letter of its language, and a book about one corner of the country can carry its map. Every other front is the luck of the draw.
  const device: Spine["device"] =
    subject === "Language and proverbs" ? "letter" : regions.length > 0 && regions.length <= 3 && cloth.cut < 2 ? "map" : (["year", "band", "label", "plain"] as const)[cloth.cut];
  return {
    id: w.id,
    href: hrefFor(w.id),
    title: w.title,
    author: w.author,
    year: w.year,
    free: w.access === "Free online",
    subject,
    device,
    glyph: device === "letter" ? (LETTERS.find(([test]) => test.test(w.title))?.[1] ?? "ŋ") : undefined,
    regions,
    hue: cloth.hue,
    tone: cloth.tone,
    tall: cloth.tall,
    wide: cloth.wide,
    shuffle: cloth.shuffle,
    access: w.access,
    url: w.url,
    urlLabel: w.urlLabel,
    readHref: readableIds.has(w.id) ? `${hrefFor(w.id)}/read/` : undefined,
  };
});

export const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const heroData = () => {
  const now = new Date();
  const akan = dayNames.map((d) => d.rows.find((r) => r.tradition === "Akan"));
  return {
    build: { day: now.getDay(), month: now.getMonth(), date: isoDate(now), ...picksFor(now.getFullYear(), now.getMonth(), now.getDate()) },
    days: dayNames.map((d, i) => ({ name: d.name, local: akan[i]?.local ?? "", male: firstName(akan[i]?.male), female: firstName(akan[i]?.female) })),
    weeks: Array.from(new Set(naming.filter((n) => n.category === "day").map((n) => n.tradition)))
      .map((tradition) => ({
        tradition,
        rows: dayNames.map((d) => {
          const row = d.rows.find((r) => r.tradition === tradition);
          return { day: d.name, male: firstName(row?.male), female: firstName(row?.female) };
        }),
      }))
      .filter((w) => w.rows.filter((r) => r.male || r.female).length >= 6)
      .sort((a, b) => Number(b.tradition === "Akan") - Number(a.tradition === "Akan")),
    scores: orderedRhythms.map((r) => ({
      ...gridRhythm(r),
      href: hrefFor(r.id),
      line: `${sentenceList(r.peopleIds.map(peopleName))}, in ${r.meter} time at ${r.bpm} beats a minute.`,
    })),
    months: festivalClauses,
    monthNames: MONTHS,
    monthFestivals: monthFestivals.map((list) => list.map((f) => ({ name: f.name.replace(/\s*\(.*\)$/, ""), href: hrefFor(f.id), where: shortTown(f.town) }))),
    rhythms: orderedRhythms.map((r) => ({
      ...bellOf(r),
      href: hrefFor(r.id),
      where: r.regionIds[0] ? regionName(r.regionIds[0]) : "",
      line: `${sentenceList(r.peopleIds.map(peopleName))}, ${r.meter} at ${r.bpm} beats a minute, on the ${bellName(r).split(" / ")[0].toLowerCase()}.`,
    })),
    regions: mapRegions,
    peoples: peoples.filter((p) => p.greetings.length).map((p) => ({
      id: p.id,
      name: peopleName(p.id),
      href: hrefFor(p.id),
      regionIds: p.regionIds,
      phrase: p.greetings[0].phrase,
      lang: langCode(p.languages[0]),
      meaning: p.greetings[0].meaning.replace(/\s*\(.*\)$/, ""),
      where: sentenceList(p.regionIds.map(regionName)),
    })),
    // Short proverbs only, and no more than two from a language, so the plate holds one comfortably and steps across the country.
    proverbs: proverbs
      .filter((p) => p.original.length <= 46)
      .filter((p, i, all) => all.slice(0, i).filter((q) => q.language === p.language).length < 2)
      .map((p) => ({ id: p.id, href: hrefFor(p.id), language: p.language, meaning: p.meaning, ...glossOf(p) })),
    objects: leadObjects,
    symbols: heroSymbols,
    places: tourPins,
    archives: directory.map((d) => ({ id: d.id, name: d.name, organization: d.organization, medium: d.medium, href: d.url })),
    reading: spines,
  };
};
