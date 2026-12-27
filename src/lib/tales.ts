/** How stories and recordings are worded and grouped on their pages. */
import { getEntryById, peoples, recordings, stories } from "./data";
import { photosOf, pictureFor, type Picture } from "./media";
import type { Recording, Story } from "./schema";
import { entriesIn, hrefFor, peopleName, views, type CollectionKey } from "./site";
import { BRANCHES, branchOf, sentenceList } from "./view";

const PLURAL: Record<string, string> = {
  "trickster tale": "Trickster tales",
  folktale: "Folktales",
  "origin story": "Origin stories",
  legend: "Legends",
  myth: "Myths",
  "dilemma tale": "Dilemma tales",
  epic: "Epics",
  "praise poem": "Praise poems",
  "drum text": "Drum texts",
  "song text": "Song texts",
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The tab a story stands under. */
export const storyKind = (t: Story) => PLURAL[t.kind.toLowerCase()] ?? `${cap(t.kind)}s`;

/** Tabs in order of how many stories they hold. */
export function countedOrder(values: string[]): string[] {
  const n = new Map<string, number>();
  for (const v of values) if (v) n.set(v, (n.get(v) ?? 0) + 1);
  return [...n.keys()].sort((a, b) => n.get(b)! - n.get(a)!);
}

const peopleById = new Map(peoples.map((p) => [p.id, p]));

/** The branch of peoples a record belongs to, for a second row of tabs. A record with no people has none. */
export function branchFor(ids: string[]): string {
  const branches = ids.map((id) => peopleById.get(id)).filter((p) => p !== undefined).map((p) => branchOf(p));
  return BRANCHES.find((b) => branches.includes(b)) ?? "";
}

/** The most particular people named on a record: "Asante" when the record says both Akan and Asante. */
export function tellers(ids: string[]): string {
  const broad = new Set(["ppl-akan", "ppl-ewe", "ppl-ga-adangbe", "ppl-guan", "ppl-mole-dagbani"]);
  const narrow = ids.filter((id) => !broad.has(id));
  return sentenceList((narrow.length ? narrow : ids).map(peopleName));
}

/** The words a teller opens and closes with, where the source gives them as `Opens: "…" Closes: "…"`. Anything else is a note. */
export function formulas(opening?: string): { opens?: string; closes?: string; note?: string } {
  if (!opening) return {};
  const opens = /Opens:\s*["“]([^"”]+)["”]/.exec(opening)?.[1];
  const closes = /Closes:\s*["“]([^"”]+)["”]/.exec(opening)?.[1];
  return opens || closes ? { opens, closes } : { note: opening };
}

export const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/** Minutes to read a text aloud at a fireside pace of about 200 words a minute. */
export const minutes = (text: string) => Math.max(1, Math.round(text.split(/\s+/).length / 200));

/** The opening formula most of the stories share, with a story that carries it, for the head of the Stories page. */
export function sharedOpening(): { words: string; from: Story } | null {
  const seen = new Map<string, Story[]>();
  for (const t of stories) {
    const o = formulas(t.opening).opens;
    if (o) seen.set(o, [...(seen.get(o) ?? []), t]);
  }
  const best = [...seen.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  return best ? { words: best[0], from: best[1][0] } : null;
}

/** The year a recording was made, from dates such as "1957-03-06", "1928" and "1930s". */
export function yearOf(date?: string): number | null {
  const m = /(1[89]\d\d|20\d\d)/.exec(date ?? "");
  return m ? Number(m[1]) : null;
}

export function decadeOf(date?: string): string {
  const y = yearOf(date);
  return y ? `${Math.floor(y / 10) * 10}s` : "";
}

/** How a date reads on the page: "6 March 1957", "1928", "1930s". */
export function dateWords(date?: string): string {
  if (!date) return "";
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(date);
  if (!m) return date;
  const month = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][Number(m[2]) - 1];
  return m[3] ? `${Number(m[3])} ${month} ${m[1]}` : `${month} ${m[1]}`;
}

export const mediumWord = (r: Recording) => (r.medium === "video" ? "Film" : "Sound");
/** A recording the page can play itself, from a file or from its holder's player. */
export const playsHere = (r: Recording) => Boolean(r.mediaUrl) || Boolean(r.embedUrl && r.canEmbed);

export const recordingsByDate = () => [...recordings].sort((a, b) => (yearOf(a.date) ?? 9999) - (yearOf(b.date) ?? 9999) || (a.date ?? "").localeCompare(b.date ?? ""));

/** Stories in a fixed order that mixes the books they came from, so the first screen is not one collector's work. */
export function shelvedStories(): Story[] {
  const mix = (id: string) => {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  return [...stories].sort((a, b) => mix(a.id) - mix(b.id));
}

/** The first sentences of a dozen tales that can be read in full, for the home page. */
export function heroStories(): Array<{ id: string; href: string; title: string; line: string; from: string }> {
  return shelvedStories()
    .filter((t) => t.text)
    .map((t) => {
      const sentences = t.text!.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+["”’)]*\s*/g) ?? [];
      let line = "";
      for (const sentence of sentences) {
        if (line && (line + sentence).length > 170) break;
        line += sentence;
      }
      const whose = [tellers(t.peopleIds), t.kind].filter(Boolean).join(" ");
      return { id: t.id, href: hrefFor(t.id), title: t.title, line: line.trim(), from: `${cap(whose)}${t.collector ? `, written down by ${t.collector.split(",")[0]}` : ""}.` };
    })
    .filter((t) => t.line.length >= 60 && t.line.length <= 190 && t.title.length <= 60)
    .slice(0, 12);
}

/** A dozen recordings the home page can play or show, spread across the years. */
export function heroRecordings(): Array<{ id: string; href: string; title: string; year: string; line: string }> {
  const playable = recordingsByDate().filter((r) => playsHere(r) && yearOf(r.date) && r.title.length <= 64);
  const step = Math.max(1, Math.floor(playable.length / 12));
  return playable
    .filter((_, i) => i % step === 0)
    .slice(0, 12)
    .map((r) => ({ id: r.id, href: hrefFor(r.id), title: r.title, year: String(yearOf(r.date)), line: `${r.medium === "video" ? "Film" : "Sound"}${r.place ? `, ${r.place}` : ""}. ${r.holder}.` }));
}

/**
 * A few records from each collection that has no picture of its own at the top of the home page, so the picture
 * changes with the name under the playhead. Records with a photograph come first.
 */
export function heroSamples(keys: string[]): Record<string, Array<{ id: string; href: string; title: string; line: string; pic?: Picture }>> {
  const out: Record<string, Array<{ id: string; href: string; title: string; line: string; pic?: Picture }>> = {};
  for (const key of keys) {
    const ids = key in views ? views[key as keyof typeof views] : entriesIn(key as CollectionKey).map((e) => e.id);
    const records = ids.map((id) => getEntryById(id)).filter((e): e is NonNullable<typeof e> => Boolean(e?.summary));
    const withPic = records.map((e) => ({ e, pic: photosOf(e.id)[0] ?? pictureFor(e.id) }));
    const picked = [...withPic.filter((r) => r.pic), ...withPic.filter((r) => !r.pic)].slice(0, 4);
    if (!picked.length) continue;
    out[key] = picked.map(({ e, pic }) => ({
      id: e.id,
      href: hrefFor(e.id),
      title: e.title.replace(/\s*\(.*\)$/, ""),
      // The summary's first sentence, which is what a caption has room for.
      line: (e.summary.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? e.summary).slice(0, 200),
      // Only what the plate shows: the picture itself and its credit.
      ...(pic ? { pic: { src: pic.src, width: pic.width, height: pic.height, alt: pic.alt, title: pic.title, detail: pic.detail, credit: pic.credit, license: pic.license, source: pic.source } } : {}),
    }));
  }
  return out;
}
