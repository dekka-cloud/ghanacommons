import { z } from "zod";

export const SourceSchema = z.object({
  title: z.string(),
  institution: z.string(),
  url: z.string().url(),
  license: z.string().optional(),
  year: z.string().optional(),
});

export const RegionSchema = z.object({
  id: z.string(),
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
  ]),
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

export type Source = z.infer<typeof SourceSchema>;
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
