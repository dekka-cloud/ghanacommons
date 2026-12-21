# Contributing to Ghana Commons

Ghana Commons is built to be **pan-Ghanaian, cited, and community-stewarded**. Corrections, regional additions, orthography refinements, audio references, and new curated external archives are warmly welcomed.

## How to Contribute an Entry

1. Fork [dekka-cloud/ghanacommons](https://github.com/dekka-cloud/ghanacommons) and create a branch.
2. Edit the relevant collection under `data/`:
   - `data/regions.json`
   - `data/peoples.json`
   - `data/naming.json`
   - `data/artifacts.json`
   - `data/festivals.json`
   - `data/rhythms.json`
   - `data/proverbs.json`
   - `data/food.json`
   - `data/places.json`
   - `data/directory.json`
3. Follow these editorial standards:
   - **Cite primary sources** in `sources[]` (museum catalog, academic work, local archive, or community institution).
   - **Respect indigenous orthography** (e.g., `ɛ`, `ɔ`, `ŋ`, `ɖ`, `ʋ`, `ɣ` where standard).
   - **Cross-link thoughtfully** using existing `regionIds`, `peopleIds`, and `relatedIds`.
   - **Clear licensing:** Only submit original diagrams/text or verified CC0 / Public Domain assets.
4. Run validation and static build locally:
   ```bash
   npm run validate
   npm run build
   ```
5. Open a Pull Request describing your additions and sources.
