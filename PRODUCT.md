# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Four audiences, confirmed by the owner on 2026-12-21 with none ranked above the others.

- Ghanaians and people in the diaspora who look up their own day name, a festival, a proverb or their region, mostly on a phone.
- Designers and creatives who need source material they can use, such as Adinkra drawings, museum objects and rhythm patterns.
- Teachers and researchers who need a citable reference with sources, literal glosses and links to the primary archives.
- Developers who want the JSON files and the repository. They are served by the open data page and are never the first thing the site says about itself.

## Product Purpose

Ghana Commons is an open library of Ghanaian culture covering all 16 regions of Ghana. It lives at ghanacommons.org and in the repository github.com/dekka-cloud/ghanacommons.

A first visit succeeds when, within a minute, the visitor has seen that there are twelve collections across 16 regions and has opened one of them.

## Positioning

Every record is cross-linked to its regions, peoples and related records, validated against a schema, cited to a source and published as static JSON. The archive covers the whole country (Akan, Ga-Adangbe, Ewe, Dagomba, Krobo, Frafra, Nzema, Gonja and others) where most references stop at Akan material.

## Operating Context

Visitors browse by region, by people or by collection. Several collections are instruments the visitor operates: the rhythm patterns play through Web Audio, the naming rules answer a question about a birthday or birth order, the festival records sit on a bar chart of the year, and the places stand on a map as drawings of what they are. Designers download SVG symbols, and developers fetch `/api/v1/*.json`.

## Capabilities and Constraints

- Next.js 15 App Router with TypeScript and Tailwind CSS v4, built as a static export (`output: "export"`), so there is no server at runtime.
- The records live in `data/*.json`, one file for each collection: regions, peoples, naming, artifacts (objects and symbols), festivals, rhythms, proverbs, food, places, directory (archives) and writings (reading). `npm run validate` prints the current count.
- `src/lib/schema.ts` and `src/lib/data.ts` define and load the records. New records are staged in `data/additions/` and moved in with `scripts/check-additions.ts` and `scripts/merge-additions.ts`.
- Region borders in `data/region-outlines.json` are real ones, from geoBoundaries and OpenStreetMap, with Lake Volta from Natural Earth.
- Rhythm tracks are step patterns (12 or 16 steps) with a tempo, played by synthesis in the browser. There are no audio recordings, and the waveforms are drawn from the same patterns.
- No database. The site is static files, and it needs one only if accounts or on-site submissions are added.

## Brand Commitments

- The name is Ghana Commons.
- Light theme first, with a dark theme behind a toggle.
- Real CC0 and public-domain photography sits beside original drawings.
- Motion and microinteractions are wanted, and they respect `prefers-reduced-motion`.
- Copy follows the owner's `prose` skill: sentence case, no eyebrow labels above headings, no em dashes, no machine-sounding phrasing.
- The site is minimalist. One type and layout system runs everywhere, and each collection is told apart by one colour of its own and by a picture of the thing itself: a waveform, a map with drawn places, a labelled chart, a photograph.
- The owner rejected abstract marks three times (dots, tally strokes, plain square pins) and a drawn bowl for food. Nothing on the site should need a legend to be understood, and the thought put into the design is part of what the site offers.
- ghanaiansymbols.org is the reference for taste and open-source clarity.
- The owner has ruled out four looks: cream paper with serif headings (the discarded prototype), tourist-board Ghana (kente borders, flag colours, adinkra as wallpaper), the hushed dark museum, and the startup landing page.

## Evidence on Hand

- `data/cc0-museum-specimens.json` holds 14 CC0 objects from the Cleveland Museum of Art: Akan terracotta heads, Asante gold disk pendants, brass goldweights and an akua'ba figure, each with an image URL and credit line.
- `data/wikimedia-places.json` holds 7 CC or public-domain photographs: Larabanga Mosque, Wa Naa's Palace, Nzulezo, Sirigu, Bonwire kente weaving, Fort Prinzenstein and Osu Castle.
- `data/artifacts.json` carries CC0 SVG weave and motif diagrams, and Adinkra drawings from Kevin Kweku Hagan's Adinkra Icons (Apache 2.0).
- There are no testimonials, usage numbers, partner logos or press, and none may be invented.

## Product Principles

- Breadth comes first, so the visitor sees the whole country and all twelve collections before any single one.
- A collection that can be operated is shown working, never described.
- Every fact shows where it came from, and every asset shows its licence.
- Whatever the visitor finds, they can take away as a download, a link or JSON.
- Words in Ghanaian languages are set with their correct letters (ɔ, ɛ, ŋ, ɖ, ƒ) and tone marks in every face the site uses.

## Accessibility & Inclusion

Every instrument works from the keyboard, and audio never starts without a press. The interaction rules in `.agents/skills/build-design-system/references/traps.md` apply to all interface work.
