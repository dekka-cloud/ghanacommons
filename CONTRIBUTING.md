# Contributing to Ghana Commons

## Corrections and suggestions

If something in the library is wrong, missing or spelled the wrong way, email ghanacommons@dekka.cloud. Say which page it is on, what it should say, and where you know it from (a book, a museum, a person in the community). You don't need a GitHub account.

## Editing the data yourself

Every record lives in a JSON file under `data/`, one file per collection, such as `data/festivals.json`, `data/places.json` or `data/music.json`.

1. Fork [dekka-cloud/ghanacommons](https://github.com/dekka-cloud/ghanacommons) and create a branch.
2. Edit the record in its file under `data/`. Cite every fact in its `sources`, write names in their own orthography (ɛ, ɔ, ŋ, ɖ, ʋ, ɣ), and link related records through `regionIds`, `peopleIds` and `relatedIds`.
3. Run `npx tsx scripts/link-mentions.ts --write`, which links your record to the records its text names, then `npm run validate`, which checks every record against the schema and every link against the other files.
4. Open a pull request that says what you changed and where it comes from.

Photographs are kept in the library's storage, not in this repository. To suggest one, give its Wikimedia Commons page, or another page that states its licence, in your pull request or email.
