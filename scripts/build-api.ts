import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const OUT_DIR = path.join(process.cwd(), "public", "api", "v1");

fs.mkdirSync(OUT_DIR, { recursive: true });

const files = [
  "regions.json",
  "peoples.json",
  "naming.json",
  "artifacts.json",
  "festivals.json",
  "rhythms.json",
  "proverbs.json",
  "food.json",
  "places.json",
  "directory.json",
  "writings.json",
  "stories.json",
  "recordings.json",
  "customs.json",
  "market-days.json",
  "sport.json",
  "transport.json",
  "music.json",
  "film.json",
  "dance.json",
  "games.json",
  "lives.json",
  "kingdoms.json",
  "crafts.json",
  "nature.json",
  "data.json",
  "schools.json",
  "languages.json",
  "history.json",
  "words.json",
  "cloth.json",
  "place-names.json",
  "architecture.json",
  "money.json",
  "diaspora.json",
  "press.json",
].filter((file) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8")).length > 0);

const bundle: Record<string, unknown> = {};
const endpoints: Array<{ collection: string; count: number; endpoint: string }> = [];

const everyArtifact = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "artifacts.json"), "utf8")) as Array<{ medium: string }>;

const views = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "views.json"), "utf8")) as Record<string, string[]>;
/** Every record in the library by id, so Art and Fashion can be published as the records they gather. */
const byId = new Map<string, unknown>();
for (const file of files) for (const r of JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8")) as Array<{ id?: string }>) if (r.id) byId.set(r.id, r);

for (const file of [...files, "symbols.json", "markets.json", "art.json", "fashion.json", "faith.json"]) {
  const key = file.replace(".json", "");
  // Symbols are kept in artifacts.json and published as a file of their own.
  const data =
    key === "art" || key === "fashion" || key === "faith"
      ? views[key].map((id) => byId.get(id))
      : key === "markets"
      ? JSON.parse(fs.readFileSync(path.join(DATA_DIR, "places.json"), "utf8")).filter((p: { category: string }) => p.category === "Market")
      : key === "symbols"
      ? everyArtifact.filter((a) => a.medium === "Symbol")
      : key === "artifacts"
        ? everyArtifact.filter((a) => a.medium !== "Symbol")
        : JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8"));
  bundle[key] = data;

  const payload = {
    project: "Ghana Commons",
    homepage: "https://ghanacommons.org",
    license: "CC BY-SA 4.0 / CC0 (see individual record sources)",
    version: "v1",
    collection: key,
    count: Array.isArray(data) ? data.length : 1,
    generatedAt: new Date().toISOString(),
    data,
  };

  fs.writeFileSync(path.join(OUT_DIR, file), JSON.stringify(payload, null, 2));
  endpoints.push({
    collection: key,
    count: Array.isArray(data) ? data.length : 1,
    endpoint: `/api/v1/${file}`,
  });
}

fs.writeFileSync(
  path.join(OUT_DIR, "index.json"),
  JSON.stringify(
    {
      project: "Ghana Commons",
      homepage: "https://ghanacommons.org",
      description: "Static Open Data API for Ghanaian cultural heritage, atlas, naming systems, rhythms, proverbs, textiles, food, and curated archives.",
      license: "CC BY-SA 4.0 / CC0",
      version: "v1",
      generatedAt: new Date().toISOString(),
      endpoints,
      fullBundle: "/api/v1/all.json",
    },
    null,
    2
  )
);

fs.writeFileSync(
  path.join(OUT_DIR, "all.json"),
  JSON.stringify(
    {
      project: "Ghana Commons",
      homepage: "https://ghanacommons.org",
      license: "CC BY-SA 4.0 / CC0",
      version: "v1",
      generatedAt: new Date().toISOString(),
      collections: bundle,
    },
    null,
    2
  )
);

console.log(`✅ Built static Open Data API in public/api/v1/ (${files.length} collections + index + all.json).`);

// Each drawn symbol is also written as a file of its own, so a page of two hundred can load them as it shows them.
const GLYPH_DIR = path.join(process.cwd(), "public", "img", "symbols");
fs.rmSync(GLYPH_DIR, { recursive: true, force: true });
fs.mkdirSync(GLYPH_DIR, { recursive: true });
let glyphs = 0;
for (const a of everyArtifact as Array<{ id: string; medium: string; svgMarkup?: string }>) {
  if (a.medium !== "Symbol" || !a.svgMarkup) continue;
  const svg = a.svgMarkup.includes("xmlns=") ? a.svgMarkup : a.svgMarkup.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  fs.writeFileSync(path.join(GLYPH_DIR, `${a.id.replace(/^art-/, "")}.svg`), svg.replace(/currentColor/g, "#000"));
  glyphs += 1;
}
console.log(`Symbol drawings written: ${glyphs}, in public/img/symbols/`);


// llms.txt: a plain map of the site for assistants and other programs, after the convention at llmstxt.org.
const SITE_URL = "https://ghanacommons.org";
const PAGES: Array<[string, string, string, string]> = [
  ["regions", "Regions", "regions", "The sixteen regions, each with its capital, languages, peoples, festivals and food."],
  ["peoples", "Peoples", "peoples", "The peoples of Ghana, with their languages, greetings and home regions."],
  ["names", "Names", "naming", "Day names and the rules for naming by birth order, twins and circumstance in more than forty traditions."],
  ["rhythms", "Rhythms", "rhythms", "Drum and bell rhythms as step patterns for each instrument, with tempo and metre."],
  ["festivals", "Festivals", "festivals", "Festivals by month, with the town, the people who keep them and what happens."],
  ["proverbs", "Proverbs", "proverbs", "Proverbs in their own language with a word-for-word gloss and meaning."],
  ["objects", "Objects", "artifacts", "Cloth, gold, stools and regalia in open museum collections."],
  ["symbols", "Symbols", "symbols", "Adinkra and the symbols of the Ewe, Ga and Dagomba, each with its meaning."],
  ["food", "Food", "food", "Dishes and ingredients by region."],
  ["places", "Places", "places", "Forts, mosques, shrines, palaces and other historic places, with coordinates."],
  ["archives", "Archives", "directory", "Outside archives, museums and collections that hold Ghanaian material."],
  ["reading", "Reading", "writings", "Books and papers on Ghanaian history and culture, some readable on the site."],
  ["stories", "Stories", "stories", "Ananse tales, origin stories and legends, with the full text where the printed source is out of copyright."],
  ["recordings", "Recordings", "recordings", "Sound and film from the Gold Coast and Ghana, each with its holder, its licence and where to play it."],
  ["customs", "Customs", "customs", "Birth, naming, puberty, marriage, chieftaincy, funeral and belief customs, people by people, with the words each people uses."],
  ["markets", "Markets", "markets", "Markets with their history and coordinates. The days each market meets are at /api/v1/market-days.json."],
  ["transport", "Transport", "transport", "Trotros, lorry stations, unions and the slogans painted on vehicles."],
  ["art", "Art", "art", "Carving, painting, coffins and contemporary art, with galleries, artists' talks, writing and the collections that hold more. Each record also sits in its own collection."],
  ["fashion", "Fashion", "fashion", "Kente, smocks, beads, wax prints and hairstyles, with weaving towns, bead markets, fashion weeks, films and writing. Each record also sits in its own collection."],
  ["faith", "Faith", "faith", "Mosques, churches, shrines and sacred groves, the rites and holy days of each faith, recordings, books and the archives that hold more. Each record also sits in its own collection."],
  ["sport", "Sport", "sport", "Matches, titles, teams and athletes in football, boxing and athletics."],
  ["music", "Music", "music", "Highlife, palm-wine, gospel, hiplife and the music since, with musicians, bands, records and venues."],
  ["film", "Film and radio", "film", "Films from the Gold Coast Film Unit to the video era, filmmakers, studios, stations and programmes."],
  ["dance", "Dance", "dance", "Dances by people and occasion, with how each is danced and the rhythm it goes with."],
  ["games", "Games", "games", "Oware, ampe and the other games played in Ghana, with their rules."],
  ["lives", "Lives", "lives", "Rulers, priests, writers, scientists, artists and athletes Ghana remembers."],
  ["kingdoms", "Kingdoms", "kingdoms", "The states and chiefdoms before the colony, the offices of chieftaincy and the events that shaped them."],
  ["crafts", "Crafts", "crafts", "Weaving, beads, carving, pottery and smithing, with the towns that make them and how the work is done."],
  ["nature", "Nature", "nature", "Sacred groves, animals, plants, rivers and parks, and what people believe about them."],
  ["schools", "Schools", "schools", "Universities, technical universities, colleges and senior high schools, with founders, mottoes and alumni."],
  ["languages", "Languages", "languages", "Languages, dialects, sign languages and scripts of Ghana, with families, speakers, where each is spoken and a greeting."],
  ["history", "History", "history", "Dated events, periods and documents of Ghana's history, from the earliest evidence to today."],
  ["words", "Words", "words", "Words and phrases of Ghanaian English and Ghanaian Pidgin, with meanings, examples and the languages they came from."],
  ["cloth", "Cloth", "cloth", "Named kente designs, wax prints, adinkra cloths and smocks, with the meaning of each name."],
  ["place-names", "Place names", "place-names", "Towns, neighbourhoods, districts and landmarks of Ghana, with what each name means and where it comes from."],
  ["architecture", "Architecture", "architecture", "Buildings, building traditions and architects of Ghana, from Asante shrine houses to tropical modernism."],
  ["money", "Stamps and money", "money", "Currencies, banknotes, coins and postage stamps of the Gold Coast and Ghana, with what each shows."],
  ["diaspora", "Diaspora", "diaspora", "People, communities, events and places that tie Ghana to Africans abroad and to Ghanaians abroad."],
  ["press", "Newspapers", "press", "Newspapers, magazines, publishers and journalists of the Gold Coast and Ghana."],
  ["data", "Data", "data", "Censuses, surveys, election results, maps and the other open data about Ghana, with where to download each."],
];
const countOf = (api: string) => endpoints.find((e) => e.collection === api)?.count ?? (bundle[api] as unknown[] | undefined)?.length ?? 0;
const llms = `# Ghana Commons

> Ghana Commons is an open library of Ghanaian culture and heritage, with cross-linked records from all sixteen regions. Dekka put it together while studying what personal data looks like in Ghana, so that people who build for Ghana can know the people they are building for.

Every record names its sources. The text and data are under CC BY-SA 4.0, and each drawing and photograph carries its own licence. The same records are published as static JSON with no key and no rate limit, and cross-origin requests are allowed.

## Collections

${PAGES.filter(([, , api]) => countOf(api) > 0).map(([key, title, api, about]) => `- [${title}](${SITE_URL}/${key}/): ${about} ${countOf(api)} records, as JSON at ${SITE_URL}/api/v1/${api}.json`).join("\n")}

## Data

- [For developers](${SITE_URL}/developers/): how the files are laid out, how records link to each other, and code to start from.
- [Index of the JSON files](${SITE_URL}/api/v1/index.json): every collection with its count and address.
- [Everything in one file](${SITE_URL}/api/v1/all.json): all collections together.
- [Sitemap](${SITE_URL}/sitemap.xml): every page.
- [Questions and answers](${SITE_URL}/faq/): what the library is, who made it, where its records come from and how to cite, correct or add to them.
- [Terms of use](${SITE_URL}/terms/): the licences for text, data, pictures and code, and how to ask for a correction.
- [Privacy](${SITE_URL}/privacy/): what the site keeps in the browser and what its server records.
- Corrections and additions: write to ghanacommons@dekka.cloud.

## How records link

Each record has an \`id\` whose prefix names its collection (\`reg-\`, \`ppl-\`, \`nam-\`, \`rhy-\`, \`fest-\`, \`prv-\`, \`art-\`, \`food-\`, \`plc-\`, \`dir-\`, \`wri-\`, \`sto-\`, \`rec-\`, \`cus-\`, \`spt-\`, \`trn-\`, \`mus-\`, \`flm-\`, \`dnc-\`, \`gam-\`, \`lif-\`, \`kng-\`, \`crf-\`, \`nat-\`). \`regionIds\` and \`peopleIds\` place a record, and \`relatedIds\` points at records in any collection.

## Source

- [Repository](https://github.com/dekka-cloud/ghanacommons): the data files, the schema and the site's code.
`;
fs.writeFileSync(path.join(process.cwd(), "public", "llms.txt"), llms);
console.log("llms.txt written.");
