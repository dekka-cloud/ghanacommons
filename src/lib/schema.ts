import { z } from "zod";
import { EXTERNAL_IDS, PREDICATE_KEYS } from "./vocab";

/** The same thing in other open datasets, by its identifier there. Every key is optional. */
export const ExternalIdsSchema = z
  .object({
    wikidata: z.string().regex(EXTERNAL_IDS.wikidata.pattern, "a Wikidata item, such as Q117"),
    iso639_3: z.string().regex(EXTERNAL_IDS.iso639_3.pattern, "a three-letter ISO 639-3 code"),
    glottolog: z.string().regex(EXTERNAL_IDS.glottolog.pattern, "a Glottolog code, such as ewee1241"),
    geonames: z.string().regex(EXTERNAL_IDS.geonames.pattern, "a GeoNames number"),
    aat: z.string().regex(EXTERNAL_IDS.aat.pattern, "a Getty AAT number, such as 300014063"),
    musicbrainz: z.string().regex(EXTERNAL_IDS.musicbrainz.pattern, "artist/<uuid> or release-group/<uuid>"),
  })
  .partial()
  .strict();

/** A typed link to another record. The predicates are listed in src/lib/vocab.ts. */
export const RelationSchema = z.object({ predicate: z.enum(PREDICATE_KEYS), target: z.string() }).strict();

/** The two fields every record may carry for linked data. */
const linked = { externalIds: ExternalIdsSchema.optional(), relations: z.array(RelationSchema).optional() };

export const SourceSchema = z.object({
  title: z.string(),
  institution: z.string(),
  url: z.string().url(),
  license: z.string().optional(),
  year: z.string().optional(),
});

export const RegionSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  name: z.string(),
  capital: z.string(),
  zone: z.enum(["Northern", "Middle", "Eastern & Volta", "Coastal"]),
  coordinates: z.string(),
  summary: z.string(),
  majorLanguages: z.array(z.string()),
  svgPath: z.string(),
  labelPos: z.object({ x: z.number(), y: z.number() }),
  sources: z.array(SourceSchema),
});

export const PeopleSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  name: z.string(),
  autonym: z.string().optional(),
  languageFamily: z.string(),
  languages: z.array(z.string()),
  regionIds: z.array(z.string()),
  summary: z.string(),
  culturalHallmarks: z.array(z.string()),
  greetings: z.array(
    z.object({
      phrase: z.string(),
      phonetic: z.string(),
      meaning: z.string(),
      response: z.string().optional(),
    })
  ),
  relatedIds: z.array(z.string()).default([]),
  sources: z.array(SourceSchema),
});

export const NamingEntrySchema = z.object({
  id: z.string(),
  ...linked,
  tradition: z.string().min(1),
  category: z.enum(["day", "birth-order", "twin", "circumstantial"]),
  trigger: z.string(),
  male: z.string().optional(),
  female: z.string().optional(),
  unisex: z.string().optional(),
  phonetic: z.string().optional(),
  appellation: z.string().optional(),
  meaning: z.string(),
  notes: z.string(),
  peopleId: z.string(),
  sources: z.array(SourceSchema),
});

export const ArtifactSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  name: z.string(),
  localName: z.string().optional(),
  medium: z.enum([
    "Kente & Weave",
    "Northern Smock",
    "Goldweight",
    "Asafo Flag",
    "Linguist Staff",
    "Symbol",
    "Pottery & Beads",
  ]),
  era: z.string(),
  regionIds: z.array(z.string()),
  peopleIds: z.array(z.string()),
  summary: z.string(),
  meaning: z.string(),
  proverb: z.string().optional(),
  materials: z.array(z.string()),
  palette: z.array(z.string()).default([]),
  /** A drawing of the thing. Symbols without an openly licensed drawing leave it out. */
  svgMarkup: z.string().optional(),
  license: z.string(),
  relatedIds: z.array(z.string()).default([]),
  sources: z.array(SourceSchema),
});

export const FestivalSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  name: z.string(),
  phonetic: z.string().optional(),
  meaning: z.string(),
  months: z.array(z.number().min(1).max(12)),
  timingNote: z.string(),
  town: z.string(),
  regionIds: z.array(z.string()),
  peopleIds: z.array(z.string()),
  summary: z.string(),
  keyRites: z.array(z.string()),
  relatedIds: z.array(z.string()).default([]),
  sources: z.array(SourceSchema),
});

export const RhythmTrackSchema = z.object({
  instrument: z.string(),
  localName: z.string(),
  role: z.enum(["bell", "shaker", "support", "lead"]),
  steps: z.array(z.number().min(0).max(2)),
});

export const RhythmSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  name: z.string(),
  phonetic: z.string().optional(),
  meter: z.enum(["12/8", "4/4"]),
  stepCount: z.union([z.literal(12), z.literal(16)]),
  bpm: z.number(),
  regionIds: z.array(z.string()),
  peopleIds: z.array(z.string()),
  occasion: z.string(),
  summary: z.string(),
  instruments: z.array(z.string()),
  tracks: z.array(RhythmTrackSchema),
  relatedIds: z.array(z.string()).default([]),
  sources: z.array(SourceSchema),
});

export const ProverbSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  language: z.string().min(1),
  original: z.string(),
  phonetic: z.string().optional(),
  literalGloss: z.string(),
  meaning: z.string(),
  context: z.string(),
  themes: z.array(z.string()),
  peopleIds: z.array(z.string()),
  regionIds: z.array(z.string()),
  relatedIds: z.array(z.string()).default([]),
  sources: z.array(SourceSchema),
});

export const FoodSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  name: z.string(),
  localName: z.string().optional(),
  category: z.enum(["Staple & Stew", "Festival Dish", "Street & Snack", "Indigenous Ingredient", "Drink", "Porridge & Breakfast", "Sweet"]),
  regionIds: z.array(z.string()),
  peopleIds: z.array(z.string()),
  summary: z.string(),
  keyIngredients: z.array(z.string()),
  culturalRole: z.string(),
  relatedIds: z.array(z.string()).default([]),
  sources: z.array(SourceSchema),
});

export const PlaceSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  name: z.string(),
  town: z.string(),
  coordinates: z.string(),
  era: z.string(),
  category: z.enum([
    "Sacred & Vernacular Architecture",
    "Coastal Fort & Castle",
    "Royal Palace & Craft Centre",
    "Historic Trail & Defence Site",
    "Market",
    "Sport & Leisure Venue",
    "Gallery & Art Space",
    "Textile Works",
  ]),
  /** For a market: the days it meets, in words ("every six days, with Tamale", "Monday and Thursday"). */
  marketDays: z.string().optional(),
  unescoStatus: z.string().optional(),
  regionIds: z.array(z.string()),
  peopleIds: z.array(z.string()),
  summary: z.string(),
  architecturalNotes: z.string(),
  relatedIds: z.array(z.string()).default([]),
  sources: z.array(SourceSchema),
});

export const DirectoryResourceSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  name: z.string(),
  organization: z.string(),
  url: z.string().url(),
  medium: z.enum([
    "Digital Archive",
    "Museum Open Access",
    "Audio & Field Recordings",
    "Language & NLP Dataset",
    "Symbols & Textiles",
    "Research & Publishing",
  ]),
  access: z.enum(["Open Access / CC0", "Free & Open Source", "Free Online Archive", "Academic Open Repository"]),
  pillars: z.array(z.string()),
  summary: z.string(),
  highlights: z.array(z.string()),
  location: z.string(),
});

export const WritingSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  title: z.string(),
  author: z.string(),
  year: z.string(),
  publisher: z.string(),
  kind: z.enum(["Book", "Journal", "Essay", "Play", "Cookbook"]),
  /** The shelf a book stands on in the reading list. */
  subject: z.enum(["Early accounts", "History", "Peoples and society", "Language and proverbs", "Stories and literature", "Music and art"]).optional(),
  language: z.string(),
  summary: z.string(),
  regionIds: z.array(z.string()).default([]),
  peopleIds: z.array(z.string()).default([]),
  relatedIds: z.array(z.string()).default([]),
  access: z.enum(["Free online", "Borrow online", "In print", "Library only"]),
  url: z.string().url(),
  urlLabel: z.string(),
  sources: z.array(SourceSchema),
});

/** A tale, legend, praise poem or drum text. The full text is held only when its publication is out of copyright. */
export const StorySchema = z.object({
  id: z.string(),
  ...linked,
  title: z.string(),
  titleOriginal: z.string().optional(),
  language: z.string(),
  kind: z.string(),
  peopleIds: z.array(z.string()).default([]),
  regionIds: z.array(z.string()).default([]),
  summary: z.string(),
  characters: z.array(z.string()).default([]),
  lesson: z.string().optional(),
  opening: z.string().optional(),
  teller: z.string().optional(),
  collector: z.string().optional(),
  collected: z.string().optional(),
  text: z.string().optional(),
  textLanguage: z.string().optional(),
  textLicense: z.string().optional(),
  pages: z.string().optional(),
  relatedIds: z.array(z.string()).default([]),
  sources: z.array(SourceSchema).min(1),
});

/** Something to listen to or watch: a field recording, an old record, a newsreel, a speech. The file stays with its holder. */
export const RecordingSchema = z.object({
  id: z.string(),
  ...linked,
  title: z.string(),
  kind: z.string(),
  medium: z.enum(["audio", "video"]),
  date: z.string().optional(),
  place: z.string().optional(),
  regionIds: z.array(z.string()).default([]),
  peopleIds: z.array(z.string()).default([]),
  language: z.string().optional(),
  people: z.array(z.object({ name: z.string(), role: z.string() })).default([]),
  duration: z.string().optional(),
  summary: z.string(),
  quote: z.string().optional(),
  holder: z.string(),
  pageUrl: z.string().url(),
  mediaUrl: z.string().url().optional(),
  /** The same recording in other encodings, for browsers that cannot play the first. */
  mediaAlt: z.array(z.string().url()).optional(),
  embedUrl: z.string().url().optional(),
  canEmbed: z.boolean().default(false),
  license: z.string(),
  relatedIds: z.array(z.string()).default([]),
  sources: z.array(SourceSchema).min(1),
});

/** How a people marks a stage of life, keeps a belief or celebrates: one custom of one people. */
export const CUSTOM_STAGES = ["birth", "naming", "coming-of-age", "marriage", "chieftaincy", "death", "belief", "celebration", "everyday"] as const;
export const CustomSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  name: z.string(),
  otherNames: z.array(z.string()).default([]),
  stage: z.enum(CUSTOM_STAGES),
  peopleIds: z.array(z.string()),
  regionIds: z.array(z.string()),
  summary: z.string(),
  rites: z.array(z.string()).default([]),
  objects: z.array(z.string()).default([]),
  words: z.array(z.object({ term: z.string(), meaning: z.string() })).default([]),
  today: z.string().optional(),
  relatedIds: z.array(z.string()).default([]),
  sources: z.array(SourceSchema).min(1),
});

/** A market and the day it meets. Most rows come from district profiles; a market with a history of its own is also a place. */
export const MarketDaySchema = z.object({
  market: z.string(),
  district: z.string(),
  regionId: z.string(),
  schedule: z.string(),
  note: z.string().default(""),
  placeId: z.string().optional(),
  source: z.object({ title: z.string(), url: z.string().url() }),
});

/** A moment, title, athlete or team in Ghanaian sport. */
export const SportSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  name: z.string(),
  kind: z.enum(["Moment", "Person", "Team", "Title"]),
  sport: z.string(),
  date: z.string().optional(),
  place: z.string().optional(),
  regionIds: z.array(z.string()).default([]),
  peopleIds: z.array(z.string()).default([]),
  summary: z.string(),
  people: z.array(z.object({ name: z.string(), role: z.string() })).default([]),
  relatedIds: z.array(z.string()).default([]),
  sources: z.array(SourceSchema).min(1),
});

/** A station, vehicle, slogan, union or dated milestone of public transport. */
export const TransportSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  name: z.string(),
  kind: z.enum(["Station", "Vehicle", "Slogan", "Union", "Milestone"]),
  town: z.string().optional(),
  coordinates: z.string().optional(),
  year: z.string().optional(),
  regionIds: z.array(z.string()).default([]),
  peopleIds: z.array(z.string()).default([]),
  summary: z.string(),
  words: z.array(z.object({ term: z.string(), meaning: z.string(), language: z.string().optional() })).default([]),
  relatedIds: z.array(z.string()).default([]),
  sources: z.array(SourceSchema).min(1),
});

/** The kinds of record each of the subject collections holds. Every one of them shares TopicSchema. */
export const TOPIC_KINDS = {
  music: ["Genre", "Musician", "Band", "Record", "Venue"],
  film: ["Film", "Filmmaker", "Studio", "Station", "Programme", "Theatre"],
  dance: ["Dance"],
  games: ["Game"],
  lives: ["Person"],
  kingdoms: ["Kingdom", "Office", "Event"],
  crafts: ["Craft", "Town", "Maker"],
  nature: ["Animal", "Plant", "Park", "Water", "Grove"],
  data: ["Census", "Survey", "Dataset", "Map data", "Portal"],
  schools: ["University", "Technical university", "College of education", "Health college", "Other college", "Senior high school", "Special school"],
  languages: ["Language", "Dialect", "Sign language", "Script"],
  history: ["Event", "Period", "Document"],
  words: ["Word", "Phrase", "Saying"],
  cloth: ["Kente design", "Wax print", "Adinkra cloth", "Smock", "Cloth"],
  "place-names": ["Town", "City", "Village", "District", "Landmark"],
  architecture: ["Building", "Style", "Architect"],
  money: ["Currency", "Banknote", "Coin", "Stamp", "Event"],
  diaspora: ["Person", "Community", "Event", "Place"],
  press: ["Newspaper", "Magazine", "Publisher", "Journalist", "Event"],
  scenes: ["Scene", "Collective", "Label", "Style", "Venue"],
  neighbourhoods: ["Neighbourhood"],
} as const;
export type TopicKey = keyof typeof TOPIC_KINDS;
export const TOPIC_PREFIX: Record<TopicKey, string> = { music: "mus-", film: "flm-", dance: "dnc-", games: "gam-", lives: "lif-", kingdoms: "kng-", crafts: "crf-", nature: "nat-", data: "dat-", schools: "sch-", languages: "lng-", history: "his-", words: "wrd-", cloth: "clo-", "place-names": "pln-", architecture: "arc-", money: "mny-", diaspora: "dia-", press: "prs-", scenes: "scn-", neighbourhoods: "nbh-" };

/** A genre, film, dance, game, life, kingdom, craft or living thing: one shape for the subject collections. */
export const TopicSchema = z.object({
  id: z.string(),
  ...linked,
  catalogCode: z.string(),
  name: z.string(),
  otherNames: z.array(z.string()).default([]),
  kind: z.string(),
  era: z.string().optional(),
  place: z.string().optional(),
  coordinates: z.string().optional(),
  regionIds: z.array(z.string()).default([]),
  peopleIds: z.array(z.string()).default([]),
  summary: z.string(),
  body: z.array(z.string()).default([]),
  steps: z.array(z.string()).default([]),
  words: z.array(z.object({ term: z.string(), meaning: z.string(), language: z.string().optional() })).default([]),
  people: z.array(z.object({ name: z.string(), role: z.string() })).default([]),
  relatedIds: z.array(z.string()).default([]),
  sources: z.array(SourceSchema).min(1),
  /** Where a dataset is opened or downloaded, under what terms. Only the Data collection uses it. */
  access: z.object({ url: z.string().url(), licence: z.string(), formats: z.array(z.string()).default([]), registration: z.enum(["none", "free account", "application"]).optional() }).optional(),
});

export type Source = z.infer<typeof SourceSchema>;
export type Relation = z.infer<typeof RelationSchema>;
export type Region = z.infer<typeof RegionSchema>;
export type People = z.infer<typeof PeopleSchema>;
export type NamingEntry = z.infer<typeof NamingEntrySchema>;
export type Artifact = z.infer<typeof ArtifactSchema>;
export type Festival = z.infer<typeof FestivalSchema>;
export type Rhythm = z.infer<typeof RhythmSchema>;
export type Proverb = z.infer<typeof ProverbSchema>;
export type Food = z.infer<typeof FoodSchema>;
export type Place = z.infer<typeof PlaceSchema>;
export type DirectoryResource = z.infer<typeof DirectoryResourceSchema>;
export type Writing = z.infer<typeof WritingSchema>;
export type Custom = z.infer<typeof CustomSchema>;
export type MarketDay = z.infer<typeof MarketDaySchema>;
export type Sport = z.infer<typeof SportSchema>;
export type Transport = z.infer<typeof TransportSchema>;
export type Topic = z.infer<typeof TopicSchema>;
export type Story = z.infer<typeof StorySchema>;
export type Recording = z.infer<typeof RecordingSchema>;
