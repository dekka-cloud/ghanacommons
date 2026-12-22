import specimensRaw from "../../data/cc0-museum-specimens.json";
import museumRaw from "../../data/museum-objects.json";
import galleryRaw from "../../data/place-photos.json";
import placePhotosRaw from "../../data/wikimedia-places.json";

import { photo } from "./photo";

export interface Picture {
  src: string;
  width: number;
  height: number;
  alt: string;
  title: string;
  /** Material and date alone, for a caption with room for one line. */
  brief?: string;
  /** Short line under the title: maker, material, date or photographer. */
  detail: string;
  credit: string;
  /** The museum that holds it, when the credit names the photographer instead. */
  museum?: string;
  license: string;
  /** Where the original lives. */
  source: string;
  /** What kind of thing it is, for sorting a gallery. */
  year?: string;
  era?: "historic" | "recent";
  group?: string;
  /** Records this picture shows an example of. */
  illustrates?: string[];
}

/** Pixel sizes of the cut-outs in public/img/objects, keyed by accession number. */
const OBJECT_SIZES: Record<string, [number, number]> = {
  "1935.306": [968, 1200], "1935.308": [647, 1200], "1935.310": [1200, 1170], "1935.311": [1200, 1027], "1935.312": [331, 1200],
  "1944.290": [1200, 1085], "1952.84": [1187, 1200], "1961.399": [1200, 572], "1962.244": [1200, 806], "1969.265": [1200, 1024],
  "1969.266": [1200, 839], "1975.157": [670, 1200], "1975.158": [224, 1200], "1990.22": [881, 1200],
};
interface Specimen {
  title: string;
  culture: string;
  period: string;
  medium: string;
  objectURL: string;
  creditLine: string;
  institution: string;
}

const tidy = (s: string) => s.replace(/\s+/g, " ").trim();
/** "Africa, West Africa, Ghana, Asante Empire/Kingdom, probably Kumasi" becomes "Asante Empire/Kingdom, probably Kumasi". */
const maker = (culture: string) => tidy(culture.replace(/^.*?Ghana,\s*/, ""));

/** Sorts a museum piece by what it is made of or made for. */
function groupOf(title: string, medium: string, category: string): string {
  if (/Prints/.test(category)) return "Prints and maps";
  if (/Stools/.test(category) || /\bstool\b/i.test(title)) return "Stools";
  if (/Beads|Staffs/.test(category) || /sword|sandal|beads/i.test(title)) return "Regalia";
  if (/Cloth|Textiles/.test(category) || /cloth|wrapper|wrap\b|kente|flag/i.test(title)) return "Cloth";
  if (/weight|spoon/i.test(title)) return "Goldweights";
  if (/^gold/i.test(medium) || /pendant|sheath|ornament|knife/i.test(title)) return "Gold";
  if (/head|figure|akua/i.test(title)) return "Figures and heads";
  if (/\b(pot|jar|bowl|basket|pipe)\b/i.test(title) || /^(clay|earthenware|terracotta|ceramic|fiber|fibre|grass|straw|twined)/i.test(medium)) return "Pots and baskets";
  return "Wood and brass";
}

const clevelandPictures: Picture[] = (specimensRaw.specimens as Array<Specimen & { queryCategory: string }>)
  .map((s): Picture | null => {
    const accession = s.objectURL.split("/").pop() ?? "";
    const size = OBJECT_SIZES[accession];
    if (!size) return null;
    return {
      src: photo(`/img/objects/${accession}.webp`),
      width: size[0],
      height: size[1],
      alt: `${tidy(s.title)}, ${s.medium.toLowerCase()}, photographed against a plain ground`,
      title: tidy(s.title),
      detail: `${maker(s.culture)}, ${s.medium.charAt(0).toLowerCase() + s.medium.slice(1)}, ${s.period}.`,
      brief: `${s.medium.split(/[,;(]/)[0].trim()}, ${s.period}.`,
      credit: s.institution,
      license: "CC0",
      source: s.objectURL,
      group: groupOf(s.title, s.medium, s.queryCategory),
    } satisfies Picture;
  })
  .filter((p): p is Picture => p !== null);

/** The gold pendant leads, then the rest in museum order. */
clevelandPictures.sort((a, b) => Number(b.src.includes("1935.310")) - Number(a.src.includes("1935.310")));

interface MuseumObject extends Specimen {
  slug: string;
  queryCategory: string;
  width: number;
  height: number;
  alt: string;
  rights: string;
  titleEnglish?: string;
  illustrates?: string[];
}

/** "Goldweight [Two Joined Drums]" becomes "Goldweight, two joined drums", and "Battle Flag" becomes "Battle flag". Words in round brackets are names in a Ghanaian language and keep their capitals. */
function plainTitle(title: string): string {
  const flat = tidy(title).replace(/\s*\[([^\]]+)\]/, (_m, inner: string) => `, ${inner.toLowerCase()}`);
  return flat
    .split(/(\([^)]*\))/)
    .map((part, i) => (part.startsWith("(") ? part : i === 0 ? part.charAt(0) + part.slice(1).replace(/\b[A-Z](?=[a-z])/g, (c) => c.toLowerCase()) : part.replace(/\b[A-Z](?=[a-z])/g, (c) => c.toLowerCase())))
    .join("")
    .replace(/\b(kente|asante|akan|ewe|elmina|accra)\b/g, (w) => (w === "kente" ? w : w.charAt(0).toUpperCase() + w.slice(1)));
}

/** "Asante, Ghana" becomes "Asante". A maker credited to two countries keeps both. */
const madeBy = (culture: string) => tidy(culture.replace(/^Africa, West Africa, Ghana,\s*/, "").replace(/,\s*(Coastal West Africa|Ghana)$/g, "").replace(/,\s*Ghana$/, "")) || "Ghana";

const OPEN: Record<string, string> = {
  "Minneapolis Institute of Art": "public domain",
  Rijksmuseum: "public domain",
  "Wellcome Collection": "public domain",
  "Etnografiska museet, Stockholm": "CC BY 4.0",
  "Världskulturmuseet, Göteborg": "CC BY 4.0",
  "Yale University Art Gallery": "public domain",
  "Princeton University Art Museum": "public domain",
};

/** CC BY photographs name their photographer: "Photo: Karl Zetterström, Statens museer för världskultur". */
const photoCredit = (rights: string) => rights.match(/Photo: .+?(?=\.?$)/)?.[0];

/** "1645 - 1647" becomes "1645 to 1647", and "19th-20th century" becomes "19th to 20th century". */
const span = (period: string) => period.replace(/\s*[-–\/]\s*(?=\d{3,}|\d+(st|nd|rd|th)|early|late|mid)/g, " to ").replace(/^Late /, "late ");
/** "Engraving, Etching" becomes "Engraving, etching". */
const lowerAfterFirst = (medium: string) => medium.charAt(0) + medium.slice(1).replace(/, ([A-Z])(?=[a-z])/g, (_m, c: string) => `, ${c.toLowerCase()}`);

const museumPictures: Picture[] = (museumRaw.objects as MuseumObject[]).map((o) => {
  const print = /Prints/.test(o.queryCategory);
  const title = o.titleEnglish ?? (print ? tidy(o.title) : plainTitle(o.title));
  const medium = o.medium.charAt(0).toLowerCase() + o.medium.slice(1);
  return {
    src: photo(`/img/objects/${o.slug}.webp`),
    width: o.width,
    height: o.height,
    alt: o.alt,
    title,
    // Some museums give no date, so the date is left off rather than leaving an empty clause.
    detail: `${[print ? lowerAfterFirst(o.medium) : madeBy(o.culture), print ? "" : medium, span(o.period)].filter(Boolean).join(", ")}.`,
    brief: `${[o.medium.split(/[,;(]/)[0].trim(), span(o.period)].filter(Boolean).join(", ")}.`,
    credit: (OPEN[o.institution] === "CC BY 4.0" && photoCredit(o.rights)) || o.institution,
    museum: o.institution,
    license: OPEN[o.institution] ?? "CC0",
    source: o.objectURL,
    group: groupOf(o.titleEnglish ?? o.title, o.medium, o.queryCategory),
    illustrates: o.illustrates,
  } satisfies Picture;
});

/** The fourteen Cleveland pieces, which are the cleanest cut-outs and the ones the home page shows. */
export const leadObjects: Picture[] = clevelandPictures;

export const objectPictures: Picture[] = [...clevelandPictures, ...museumPictures];

interface CommonsPhoto {
  id: string;
  title: string;
  descriptionUrl: string;
  license: string;
  artist: string;
  width?: number;
  height?: number;
  alt?: string;
  note?: string;
}

const artist = (a: string) => (/unknown/i.test(a) ? "an unknown photographer" : tidy(a));

export const placePictures: Record<string, Picture> = Object.fromEntries(
  Object.values(placePhotosRaw as unknown as Record<string, CommonsPhoto>).map((p) => [
    p.id,
    {
      src: photo(`/img/places/${p.id}.webp`),
      width: p.width ?? 960,
      height: p.height ?? 640,
      alt: p.alt ?? "",
      title: "",
      detail: `Photo by ${artist(p.artist)}`,
      credit: artist(p.artist),
      license: p.license,
      source: p.descriptionUrl,
    } satisfies Picture,
  ])
);

interface GalleryPhoto {
  placeId: string;
  src: string;
  width: number;
  height: number;
  title: string;
  year: string | number | null;
  era: "historic" | "recent";
  credit: string;
  licence: string;
  sourceUrl: string;
}

/** Further pictures of a place, written by the places research into data/place-photos.json. */
export const placeGalleries: Record<string, Picture[]> = {};
for (const g of galleryRaw as unknown as GalleryPhoto[]) {
  const title = g.title.replace(/\.$/, "");
  const year = g.year === null ? undefined : String(g.year);
  (placeGalleries[g.placeId] ??= []).push({ src: photo(g.src), width: g.width, height: g.height, alt: title, title, detail: [year, g.credit].filter(Boolean).join(", "), credit: g.credit, license: g.licence, source: g.sourceUrl, year, era: g.era });
}
for (const list of Object.values(placeGalleries)) list.sort((x, y) => (x.era === y.era ? 0 : x.era === "historic" ? -1 : 1));

/** Museum pieces that are examples of the thing a record describes. */
export const picturesOf = (id: string): Picture[] => objectPictures.filter((o) => o.illustrates?.includes(id));

/** Every picture of a place: a photograph of it as it stands first, then the others, old views before recent ones. */
export function photosOf(id: string): Picture[] {
  const more = placeGalleries[id] ?? [];
  const lead = placePictures[id] ?? more.find((x) => x.era === "recent");
  return lead ? [lead, ...more.filter((x) => x !== lead)] : more;
}

export function pictureFor(id: string): Picture | undefined {
  return placePictures[id];
}
