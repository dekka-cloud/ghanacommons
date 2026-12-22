# Ghana Commons

Ghana Commons is an open library of Ghanaian culture and heritage at [ghanacommons.org](https://ghanacommons.org). It holds names, festivals, rhythms, proverbs, symbols, food, historic places and books from all sixteen regions, and every record names its source.

## Why it exists

[Dekka](https://dekka.cloud) put this library together while studying what personal data looks like in Ghana. The study needed open Ghanaian data, and we had to collect it from many separate sources because no single place holds it. Ghana Commons is that place for culture and heritage, so that people who build for Ghana can know the people they are building for.

## What is in it

There are twelve collections, each at its own address.

- `/regions` is a map of the sixteen regions with the peoples, languages and records that belong to each.
- `/peoples` lists the peoples of Ghana by the branch of languages they speak, with a greeting where one is on record.
- `/names` works out a day name from a date of birth and gives the rules for birth order, twins and circumstance in more than twenty traditions.
- `/rhythms` plays each rhythm in the browser and lets you silence an instrument to hear the others.
- `/festivals` turns through the year a month at a time.
- `/proverbs` sets each proverb with a word-for-word gloss under the original.
- `/objects` shows museum photographs of cloth, gold, stools and regalia.
- `/symbols` holds Adinkra and the symbols of the Ewe, Ga and Dagomba, each with its drawing where one exists.
- `/food` lists dishes by the regions that eat them, with what goes into each.
- `/places` puts forts, mosques, shrines and palaces on the map and shows them in photographs, old and recent.
- `/archives` points to outside archives, museums and collections.
- `/reading` shelves books and papers on Ghanaian history and culture, and 36 that are out of copyright open in a reader on the site.

The same records are published as JSON at `/api/v1/<collection>.json`, and `/developers` explains the files and their licences.

## Running it

```bash
npm install
npm run dev
```

`npm run build` checks the data, writes the JSON files and the share cards, and exports the site as static HTML to `out/`. The three steps can also be run alone.

```bash
npm run validate    # every record against its schema, and every cross-link
npm run build:api   # public/api/v1/*.json, graph.json, llms.txt, llms-full.txt and a Markdown copy of every record page
npx tsx scripts/link-mentions.ts --write   # link each record to the records its text names
npm run indexnow    # after a deploy, tell Bing and the other IndexNow engines which pages changed
npm run build:og    # public/og/*.png, the cards shown when a page is shared
```

## Hosting

The site runs on [Dekka](https://dekka.cloud). `dekka.toml` points it at the `Dockerfile`, which runs `npm run build` and serves `out/` with nginx. `deploy/nginx.conf` sets the caching, opens the JSON to other sites and serves the 404 page. Any host that serves a folder of static files can serve `out/` too.

## Adding records

The data lives in `data/*.json`, one file to a collection, and `src/lib/schema.ts` says what a record must contain. To add records in bulk, put them in `data/additions/<collection>.json` and run the two scripts below. The first reports schema errors, broken cross-links and ids that are already taken, and the second moves clean additions into the collection.

```bash
npx tsx scripts/check-additions.ts proverbs
npx tsx scripts/merge-additions.ts proverbs
```

`CONTRIBUTING.md` has the editorial rules for sources, spelling and licences.

## Fetching media and sources

`npm run fetch:cc0` refreshes the public-domain objects from the Cleveland Museum of Art, and `npm run crawl` runs the Firecrawl extraction (`npm run crawl -- --target=unesco` for one target). The research scripts read their keys from a `.env` file, under the names `FIRECRAWL_API_KEY`, `EXA_API_KEY`, `PARALLEL_API_KEY` and `TINYFISH_API_KEY`.

## Licence

The code is under the MIT License (`LICENSE`). The text and datasets written for Ghana Commons are under CC BY-SA 4.0. Everything else keeps the terms of where it came from, which are recorded beside it in the data and shown on the page.

- Photographs keep the licence of the museum or photographer, which is public domain, CC0, CC BY or CC BY-SA.
- The Ewe, Ga and Dagomba symbol drawings come from [Ghanaian Symbols](https://ghanaiansymbols.org), whose terms allow download and use but are not an open licence. Commercial use of folklore in Ghana may also need the National Folklore Board's permission under the Copyright Act, 2005 (Act 690).
- The book texts in `public/books` were read by machine from Internet Archive scans of books that are out of copyright.
