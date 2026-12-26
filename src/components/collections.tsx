import { srcSet, thumb } from "@/lib/photo";
import { Cap } from "./Cap";
import Link from "next/link";
import { customs, directory, festivals, food, marketDays, places, naming, peoples, proverbs, recordings, sport, stageWord, stories, topics, transport, writings } from "@/lib/data";
import type { Topic, TopicKey } from "@/lib/schema";
import { CUSTOM_STAGES } from "@/lib/schema";
import { branchFor, countedOrder, dateWords, decadeOf, mediumWord, minutes, playsHere, recordingsByDate, sharedOpening, shelvedStories, storyKind, tellers } from "@/lib/tales";
import { objectPictures, photosOf, pictureFor } from "@/lib/media";
import { historicPlaces, views, hrefFor, parseCoordinates, langCode, madeObjects, markets, MONTHS, peopleName, plainCase, regionName, symbols, type CollectionKey } from "@/lib/site";
import { bellName, BRANCHES, branchOf, dayNames, glossOf, isoDate, gridRhythm, mapRegions, marketPins, pinsFor, monthFestivals, orderedRhythms, placeKind, placePins, sentenceList, shortTown, spines } from "@/lib/view";
import { LifeLine } from "./customs";
import { MarketWeek } from "./markets";
import { RouteMap, TrotroBack } from "./transport";
import accraRoutes from "../../data/accra-routes.json";
import faithYears from "../../data/faith-years.json";
import { FestivalYear, Filtered, Fold, FoodAtlas, NameRules, NamesTool, Tabs, PeoplesExplorer, PlacesAtlas, Library, RegionsAtlas, RhythmExplorer, type RhythmView } from "./explorers";
import { Faceted } from "./Faceted";
import { Gloss } from "./instruments";
import { PageHead } from "./parts";
import { DiasporaGlobe } from "./DiasporaGlobe";
import { globeSpots } from "@/lib/diaspora-globe";
import { Lineage, type LineageGenre } from "./Lineage";

const bare = (s: string) => s.replace(/\s*\(.*\)$/, "");

export const rhythmViews: RhythmView[] = orderedRhythms.map((r) => ({
  ...gridRhythm(r),
  href: hrefFor(r.id),
  people: `The ${sentenceList(r.peopleIds.map(peopleName))}`,
  occasion: r.occasion,
  group: branchFor(r.peopleIds),
}));

function Regions() {
  return (
    <>
      <PageHead k="regions" />
      <div className="wrap">
        <RegionsAtlas regions={mapRegions} />
      </div>
    </>
  );
}

function Peoples() {
  return (
    <>
      <PageHead k="peoples">{peoples.length} peoples, listed by the branch of languages they speak, with the regions they live in and a greeting where one is on record.</PageHead>
      <div className="wrap">
        <PeoplesExplorer
          regions={mapRegions}
          groups={BRANCHES}
          peoples={peoples.map((p) => ({
            id: p.id,
            name: peopleName(p.id),
            href: hrefFor(p.id),
            regionIds: p.regionIds,
            where: sentenceList(p.regionIds.map(regionName)),
            languages: sentenceList(p.languages.map(bare).slice(0, 3)),
            greetings: p.greetings,
            lang: langCode(p.languages[0]),
            group: branchOf(p),
            autonym: p.autonym,
          }))}
        />
      </div>
    </>
  );
}

function Names() {
  return (
    <>
      <PageHead k="names">In much of Ghana the day you are born gives you your first name. Pick a day to see what you would be called, then read the rules for birth order, twins and circumstance.</PageHead>
      <div className="wrap">
        <NamesTool days={dayNames} buildDay={new Date().getDay()} buildDate={isoDate(new Date())} />
        <section className="part" data-c="names">
          <h2 className="t-h2">Naming rules</h2>
          <NameRules
            rules={naming.map((n) => ({
              id: n.id,
              tradition: n.tradition,
              branch: nameBranch(n.tradition),
              kind: n.category,
              trigger: n.trigger,
              first: n.unisex ?? n.male ?? "",
              second: n.female,
              meaning: n.meaning,
              notes: n.notes ?? "",
            }))}
          />
        </section>
      </div>
    </>
  );
}

function Rhythms() {
  return (
    <>
      <PageHead k="rhythms">Most Ghanaian ensemble music is built on a short repeating bell pattern that every other part listens to. Choose a rhythm, press play, and drop parts out to hear how they fit.</PageHead>
      <div className="wrap">
        <RhythmExplorer rhythms={rhythmViews} />
        <section className="part" data-c="rhythms">
          <h2 className="t-h2" style={{ marginBottom: 24 }}>Every rhythm</h2>
          <Faceted
            noun="rhythms"
            page={10}
            facets={[{ label: "People", values: BRANCHES.filter((b) => orderedRhythms.some((r) => branchFor(r.peopleIds) === b)) }]}
            items={orderedRhythms.map((r) => ({
              id: r.id,
              tags: [branchFor(r.peopleIds)],
              node: (
                <Link className="row" href={hrefFor(r.id)}>
                  <span className="c3 row-title">{r.name}</span>
                  <span className="c2">{sentenceList(r.peopleIds.map(peopleName))}</span>
                  <span className="c2 t-mute">
                    {r.meter}, {bellName(r).toLowerCase()}
                  </span>
                  <span className="c5 t-mute">{r.occasion}</span>
                </Link>
              ),
            }))}
          />
        </section>
      </div>
    </>
  );
}

function Festivals() {
  return (
    <>
      <PageHead k="festivals">Most festivals follow the harvest, so the second half of the year is the full one. Choose a month on the wheel to see who is celebrating.</PageHead>
      <div className="wrap">
        <FestivalYear
          buildMonth={new Date().getMonth()}
          months={monthFestivals.map((list) =>
            list.map((f) => ({
              name: f.name,
              href: hrefFor(f.id),
              where: shortTown(f.town),
              when: f.timingNote,
              photo: photosOf(f.id)[0],
            })),
          )}
        />
      </div>
    </>
  );
}

/** The language branch of a naming tradition, matched on the first word of its name, so the Names page can group more than forty traditions. */
const NAME_BRANCH: Array<[string, RegExp]> = [
  ["Akan", /^(Akan|Akuapem|Akyem|Asante|Bono|Denkyira|Fante|Kwahu|Nzema|Ahanta|Wassa|Sefwi)/],
  ["Ga-Dangme", /^(Ga|Dangme|Krobo|Ada|Shai)\b/],
  ["Ewe", /^Ewe/],
  ["Mole-Dagbani", /^(Dagomba|Mamprusi|Nanumba|Dagaare|Dagara|Dagaaba|Buli|Builsa|Kusaal|Farefari|Frafra|Gurenɛ|Nankani|Talen|Waali|Wala|Bɩrfor|Birifor|Safaliba|Koma|Moore|Mossi)/],
  ["Grusi", /^(Kasem|Kasena|Sisaala|Sisaali|Nuni|Chakali|Tampulma|Vagla|Kabiy)/],
  ["Guang", /^(Gonja|Nawuri|Nchumburu|Krachi|Larteh|Efutu|Awutu)/],
  ["Gurma", /^(Bassari|Konkomba|Likpakpaln|Moba|Bimoba|Chokosi|Anufo)/],
];
function nameBranch(tradition: string): string {
  return NAME_BRANCH.find(([, re]) => re.test(tradition))?.[0] ?? "Others";
}

function Proverbs() {
  return (
    <>
      <PageHead k="proverbs">Each proverb is given in its own language with its literal wording underneath, word by word where a gloss exists, and the sense people take from it alongside. Choose a language to read its proverbs.</PageHead>
      <div className="wrap" data-c="proverbs">
        <Filtered
          label="Language"
          all={false}
          cap={8}
          desk={12}
          noun="proverbs"
          items={proverbs.map((p) => ({
            id: p.id,
            group: p.language,
            node: (
              <Link className="row" href={hrefFor(p.id)} style={{ paddingBlock: 28 }}>
                <span className="c7">
                  <Gloss {...glossOf(p)} className="t-h2" />
                </span>
                <span className="c5">{p.meaning}</span>
              </Link>
            ),
          }))}
        />
      </div>
    </>
  );
}

function Stories() {
  const opening = sharedOpening();
  const source = opening?.from.sources[0];
  return (
    <>
      <PageHead k="stories">
        Tales told in the evening, written down by the people who heard them: Ananse the spider and his schemes, how the leopard got his spots, how a people came to the land they live on. A story printed long enough ago to be out of copyright can be read here in full, and the others are told in summary with the book to find them in.
      </PageHead>
      <div className="wrap" data-c="stories">
        {opening && source ? (
          <figure className="epigraph">
            <blockquote>{opening.words}</blockquote>
            <figcaption className="t-small t-mute">
              How {tellers(opening.from.peopleIds) ? `an ${tellers(opening.from.peopleIds)} storyteller` : "the storyteller"} begins, as {opening.from.collector} wrote it down in{" "}
              <a className="link" href={source.url} rel="noreferrer">
                {source.title.split(",")[0]}
              </a>
              {source.year ? ` (${source.year})` : ""}.
            </figcaption>
          </figure>
        ) : null}
        <Faceted
          noun="stories"
          facets={[
            { label: "Kind of story", values: countedOrder(stories.map(storyKind)) },
            { label: "Whose story", values: BRANCHES.filter((b) => stories.some((t) => branchFor(t.peopleIds) === b)) },
          ]}
          items={shelvedStories().map((t) => ({
            id: t.id,
            tags: [storyKind(t), branchFor(t.peopleIds)],
            node: (
              <Link className="row tale-row" href={hrefFor(t.id)}>
                <span className="c7 row-title">{t.title}</span>
                <span className="c3 t-mute tale-who">
                  {tellers(t.peopleIds) ? <b>{tellers(t.peopleIds)}</b> : null}
                  {t.characters.length ? <span>{sentenceList(t.characters.slice(0, 3))}</span> : null}
                </span>
                <span className="c2 t-mute tale-len">{t.text ? `${minutes(t.text)} min to read` : "In summary"}</span>
              </Link>
            ),
          }))}
        />
      </div>
    </>
  );
}

function Recordings() {
  const list = recordingsByDate();
  return (
    <>
      <PageHead k="recordings" />
      <div className="wrap" data-c="recordings">
        <Faceted
          noun="recordings"
          page={14}
          initial={["Sound"]}
          facets={[
            { label: "Sound or film", values: ["Sound", "Film"].filter((m) => list.some((r) => mediumWord(r) === m)) },
            { label: "Decade", values: Array.from(new Set(list.map((r) => decadeOf(r.date)).filter(Boolean))) },
          ]}
          items={list.map((r) => ({
            id: r.id,
            tags: [mediumWord(r), decadeOf(r.date)],
            node: (
              <Link className="row rec-row" href={hrefFor(r.id)}>
                <span className="c2 rec-date">{dateWords(r.date)}</span>
                <span className="c6">
                  <span className="row-title">{r.title}</span>
                  {r.people.length ? <span className="rec-who t-mute">{sentenceList(r.people.slice(0, 3).map((x) => x.name))}</span> : null}
                </span>
                <span className="c4 t-mute rec-held">
                  {playsHere(r) ? <span className="rec-plays">{r.medium === "video" ? "Watch here" : "Listen here"}</span> : null}
                  <span>
                    {r.holder}
                    {/public domain/i.test(r.license) ? ", public domain" : /^CC /.test(r.license) ? `, ${r.license.split(/[.;]/)[0]}` : ""}
                  </span>
                </span>
              </Link>
            ),
          }))}
        />
      </div>
    </>
  );
}

const SYMBOL_SETS: Array<{ key: string; name: string; note: string; test: RegExp; intro: string }> = [
  {
    key: "akan",
    name: "Akan",
    note: "Adinkra",
    test: /^art-adinkra-/,
    intro: "Adinkra are stamped on cloth and carved, cast and painted wherever a saying needs a shape.",
  },
  {
    key: "ewe",
    name: "Ewe",
    note: "Dzesiwo",
    test: /^art-dzesi-/,
    intro: "Dzesiwo are the signs Ewe weavers work into kete cloth and carvers cut into stools, each one standing for a saying.",
  },
  {
    key: "ga",
    name: "Ga",
    note: "Samai",
    test: /^art-samai-/,
    intro: "Samai are painted on Ga fishing canoes and carved at the palaces, and each has a saying behind it.",
  },
  {
    key: "dagomba",
    name: "Dagomba",
    note: "Proverb symbols",
    test: /^art-dagbani-/,
    intro: "These are new designs. Moses Salifu Cudjoe drew a symbol for each of forty Dagbani proverbs in a 2022 thesis at KNUST, and twenty-nine of them are shown here under their proverbs.",
  },
];

function Symbols() {
  return (
    <>
      <PageHead k="symbols">Four peoples of Ghana have a set of symbols on record here, and Adinkra is only the best known of them. Choose a people to see theirs.</PageHead>
      <div className="wrap" data-c="symbols">
        <Tabs
          label="Whose symbols"
          tabs={SYMBOL_SETS.map((set) => {
            const all = symbols.filter((s) => set.test.test(s.id));
            const drawn = all.filter((s) => s.svgMarkup);
            const named = all.filter((s) => !s.svgMarkup);
            return {
              key: set.key,
              name: set.name,
              note: set.note,
              node: (
                <>
                  <p className="tab-intro">{set.intro}</p>
                  {drawn.length ? (
                    <Cap cap={18} noun="symbols" className="glyphs">
                      {drawn.map((s) => (
                        <Link key={s.id} href={hrefFor(s.id)}>
                          <span className="glyph" aria-hidden="true" style={{ "--g": `url(/img/symbols/${s.id.replace(/^art-/, "")}.svg)` } as React.CSSProperties} />
                          <b>{bare(s.name)}</b>
                          <span>{s.meaning}</span>
                        </Link>
                      ))}
                    </Cap>
                  ) : null}
                  {named.length ? (
                    <>
                      <p className="t-mute t-small" style={{ marginTop: drawn.length ? 64 : 0, marginBottom: 16 }}>
                        {drawn.length ? "No drawing of these under an open licence has been found yet." : "Drawings of these exist, but none is under an open licence yet, so they are listed by name."}
                      </p>
                      <Cap cap={5} noun="symbols" className="rows">
                        {named.map((s) => (
                          <Link className="row" key={s.id} href={hrefFor(s.id)}>
                            <span className="c5 row-title">{s.name}</span>
                            <span className="c7 t-mute">{s.meaning}</span>
                          </Link>
                        ))}
                      </Cap>
                    </>
                  ) : null}
                </>
              ),
            };
          })}
        />
      </div>
    </>
  );
}

const NAMED_SETS: Array<{ title: string; test: RegExp; intro: string }> = [
  { title: "Kente cloths", test: /^art-kente-(?!adwenasa$)/, intro: "Asante weavers name each cloth, and the name is a saying, a person or an event." },
  { title: "Sirigu wall motifs", test: /^art-sirigu-(?!mural$)/, intro: "The women of Sirigu paint these on the walls of their houses." },
  { title: "Asafo flag motifs", test: /^art-asafo-(?!flag$)/, intro: "Fante asafo companies sew these figures onto their flags, each one a boast or a warning." },
];

function Objects() {
  const kinds = madeObjects.filter((a) => !NAMED_SETS.some((set) => set.test.test(a.id)));
  const museums = new Set(objectPictures.map((o) => o.museum ?? o.credit)).size;
  const gallery = (
    <Filtered
      label="Kind of object"
      className="gallery"
      all={false}
      cap={6}
      noun="objects"
      items={objectPictures.map((o) => ({
        id: o.src,
        group: o.group ?? "Other",
        node: (
          <a href={o.source} rel="noreferrer">
            <figure>
              <div className="fig">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={o.src} srcSet={srcSet(o.src, o.width)} sizes="(max-width: 700px) 45vw, 18vw" width={o.width} height={o.height} alt={o.alt} className="cut" loading="lazy" decoding="async" />
              </div>
              <figcaption>
                <b>{o.title}</b>
                {o.detail} {o.credit}, {o.license}.
              </figcaption>
            </figure>
          </a>
        ),
      }))}
    />
  );
  return (
    <>
      <PageHead k="objects">
        {objectPictures.length} pieces of gold, brass, wood and cloth from {museums} museums that let anyone reuse their photographs, each credited as the museum asks. Underneath is what each kind of object is for, and the names that cloths, wall paintings and flags carry.
      </PageHead>
      <div className="wrap" data-c="objects">
        {gallery}
        <section className="part">
          <div className="section-head">
            <h2 className="t-h2">What they are</h2>
            <p className="t-mute">The kinds of thing Ghanaians make, and what each one is for.</p>
          </div>
          <Cap cap={4} noun="kinds" className="rows">
            {kinds.map((a) => (
              <Link className="row" key={a.id} href={hrefFor(a.id)}>
                <span className="c5 row-title">{bare(a.name)}</span>
                <span className="c7 t-mute">{a.meaning}</span>
              </Link>
            ))}
          </Cap>
        </section>
        <section className="part">
          <div className="section-head">
            <h2 className="t-h2">Named patterns</h2>
            <p className="t-mute">Cloths, wall paintings and flags whose patterns have names of their own.</p>
          </div>
          {NAMED_SETS.map((set) => {
            const rows = madeObjects.filter((a) => set.test.test(a.id) && !kinds.includes(a));
            if (!rows.length) return null;
            return (
              <div className="group" key={set.title}>
                <h3>{set.title}</h3>
                <Cap cap={4} noun="patterns" className="rows">
                  {rows.map((a) => (
                    <Link className="row" key={a.id} href={hrefFor(a.id)}>
                      <span className="c5 row-title">{bare(a.name)}</span>
                      <span className="c7 t-mute">{a.meaning}</span>
                    </Link>
                  ))}
                </Cap>
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}

const FOOD_KINDS: Record<string, string> = {
  "Staple & Stew": "Staples and stews",
  "Festival Dish": "Festival dishes",
  "Street & Snack": "Street food and snacks",
  "Indigenous Ingredient": "Ingredients",
  Drink: "Drinks",
  "Porridge & Breakfast": "Porridges and breakfast",
  Sweet: "Sweets",
};

function Food() {
  return (
    <>
      <PageHead k="food">What Ghana eats, by where it is eaten. Choose a region on the map to see its dishes, and open any dish to read how it is made, what goes into it and who eats it.</PageHead>
      <div className="wrap">
        <FoodAtlas
          regions={mapRegions}
          foods={food.map((f) => ({
            id: f.id,
            name: bare(f.name),
            local: f.localName && bare(f.localName).toLowerCase() !== bare(f.name).toLowerCase() ? f.localName : undefined,
            href: hrefFor(f.id),
            category: FOOD_KINDS[f.category] ?? f.category,
            regionIds: f.regionIds,
            where: f.regionIds.length ? sentenceList(f.regionIds.map(regionName)) : "all of Ghana",
            peoples: f.peopleIds.map((id) => ({ name: peopleName(id), href: hrefFor(id) })),
            summary: f.summary,
            ingredients: f.keyIngredients,
            role: f.culturalRole,
          }))}
        />
      </div>
    </>
  );
}

function Places() {
  const cards = historicPlaces.map((p) => ({
    id: p.id,
    name: bare(p.name),
    href: hrefFor(p.id),
    town: shortTown(p.town),
    region: p.regionIds.map(regionName).join(" "),
    era: p.era,
    kind: placeKind(p),
    photos: photosOf(p.id).map((x) => ({ src: x.src, width: x.width, height: x.height, alt: x.alt, title: x.title || undefined, year: x.year, era: x.era, credit: x.credit, license: x.license })),
  }));
  const onMap = cards.flatMap((v, i) => {
    const at = parseCoordinates(historicPlaces[i].coordinates);
    return at ? [{ ...v, lat: at.lat, lng: at.lon, summary: firstSentence(historicPlaces[i].summary) }] : [];
  });
  // Towns whose names the Place names collection explains, so a search for Kumasi can lead to how it got its name,
  // and the neighbourhoods, so a search for Nima flies there and links to how it began.
  const towns = [...topics["place-names"], ...topics.neighbourhoods].flatMap((t) => {
    const at = t.coordinates ? parseCoordinates(t.coordinates) : null;
    const kind = t.kind === "Neighbourhood" && t.regionIds[0] ? `neighbourhood, ${regionName(t.regionIds[0])}` : plainCase(t.kind);
    return at ? [{ id: t.id, name: bare(t.name), also: t.otherNames.join(" "), kind, lat: at.lat, lng: at.lon, href: hrefFor(t.id) }] : [];
  });
  return (
    <>
      <PageHead k="places" />
      <div className="wrap" data-c="places">
        <PlacesAtlas regions={mapRegions} pins={placePins} places={cards} explore={{ places: onMap, towns }} />
      </div>
    </>
  );
}

function Archives() {
  return (
    <>
      <PageHead k="archives">Ghana Commons is small, and these collections are where the depth is. Every link was checked, and each entry says what you will find there and on what terms. Choose a kind of archive, then open one to read about it.</PageHead>
      <div className="wrap" data-c="archives">
        <Filtered
          label="Kind of archive"
          all={false}
          cap={8}
          noun="archives"
          className="folds"
          items={directory.map((d) => ({
            id: d.id,
            group: plainCase(d.medium),
            node: (
              <Fold id={d.id} title={d.name} aside={d.organization}>
                <p className="says">{d.summary}</p>
                <p className="t-small t-mute" style={{ marginTop: 14 }}>
                  {d.location}, {plainCase(d.access).toLowerCase().replace("cc0", "CC0")}.
                </p>
                <p style={{ marginTop: 18 }}>
                  <a href={d.url} rel="noreferrer">
                    <span className="link ext">Open {d.name}</span>
                  </a>
                </p>
              </Fold>
            ),
          }))}
        />
      </div>
    </>
  );
}

function Reading() {
  return (
    <>
      <PageHead k="reading" />
      <div className="wrap">
        <Library books={spines} />
      </div>
    </>
  );
}

/** The first sentence of a summary, which does not end at an initial such as "L." or "D. K.". */
const firstSentence = (t: string) => (t.match(/^.+?(?<!\b[A-Z])[.!?](?=\s|$)/)?.[0] ?? t).trim();

function Customs() {
  const stages = CUSTOM_STAGES.filter((s) => customs.some((c) => c.stage === s)).map(stageWord);
  const order = (ids: string[]) => BRANCHES.indexOf(branchFor(ids));
  return (
    <>
      <PageHead k="customs">The same moment of a life is kept differently from one people to the next. Choose a stop on the line to set the customs of the Akan, Ga, Ewe, Dagomba, Kasena and others side by side.</PageHead>
      <div className="wrap" data-c="customs">
        <LifeLine
          stages={stages}
          customs={[...customs]
            .sort((a, b) => order(a.peopleIds) - order(b.peopleIds))
            .map((c) => ({
              id: c.id,
              name: c.name,
              href: hrefFor(c.id),
              stage: stageWord(c.stage),
              people: c.peopleIds.length ? sentenceList(c.peopleIds.slice(0, 3).map(peopleName)) : "Across Ghana",
              first: firstSentence(c.summary),
              words: c.words.slice(0, 2).map((w) => w.term),
            }))}
        />
      </div>
    </>
  );
}

function Markets() {
  return (
    <>
      <PageHead k="markets">Some markets open every day and others on a count of their own, so a town's market day moves round the week. Find the markets meeting on any day, and open one to read its history.</PageHead>
      <div className="wrap">
        <PlacesAtlas
          c="markets"
          regions={mapRegions}
          pins={marketPins}
          places={markets.map((p) => ({
            id: p.id,
            name: bare(p.name),
            href: hrefFor(p.id),
            town: shortTown(p.town),
            region: p.regionIds.map(regionName).join(" "),
            era: p.era,
            kind: placeKind(p),
            photos: photosOf(p.id).map((x) => ({ src: x.src, width: x.width, height: x.height, alt: x.alt, title: x.title || undefined, year: x.year, era: x.era, credit: x.credit, license: x.license })),
          }))}
        />
        <MarketWeek
          rows={marketDays.map((m) => ({
            market: m.market,
            region: regionName(m.regionId),
            schedule: m.schedule,
            note: m.note,
            href: m.placeId ? hrefFor(m.placeId) : undefined,
            source: m.source.url,
          }))}
        />
        <p className="t-small t-mute" style={{ marginTop: 40, maxWidth: "44em" }}>
          Most market days come from the Ministry of Food and Agriculture's district profiles of 2010 and 2011 and from John Chernoff's account of the markets of Dagbon, so some will have moved since. Write to ghanacommons@dekka.cloud with a correction.
        </p>
      </div>
    </>
  );
}

const STOP_RECORD: Record<string, string> = { Circle: "trn-circle-odawna-station", Kaneshie: "trn-kaneshie-station", Madina: "trn-madina-station", "Tema Station": "trn-tema-station-accra" };

function Transport() {
  const slogans = transport.filter((t) => t.kind === "Slogan");
  const milestones = transport.filter((t) => t.kind === "Milestone").sort((a, b) => (a.year ?? "").localeCompare(b.year ?? ""));
  const rest = transport.filter((t) => t.kind !== "Slogan" && t.kind !== "Milestone");
  return (
    <>
      <PageHead k="transport">Most Ghanaians travel by trotro, the minibus that leaves the station when it is full, and by the lorries before it. Here are the stations and the unions that run them, the vehicles, the words painted on their backs and a century of laws and strikes.</PageHead>
      <div className="wrap" data-c="transport">
        <RouteMap
          w={accraRoutes.w}
          h={accraRoutes.h}
          routes={accraRoutes.routes}
          stops={Object.entries(accraRoutes.names as unknown as Record<string, [number, number, string]>).map(([key, [x, y, label]]) => ({ x, y, label, href: STOP_RECORD[key] ? hrefFor(STOP_RECORD[key]) : undefined }))}
        />
        <section className="part">
          <h2 className="t-h2">Painted on the back</h2>
          <p className="t-body" style={{ maxWidth: "40em", marginTop: 16 }}>
            Drivers and owners paint a saying on their vehicle, often a prayer or a warning to whoever is jealous of it. Nana Ampadu sang a list of them in Driverfo in 1985.
          </p>
          <TrotroBack slogans={slogans.map((t) => ({ id: t.id, term: t.words[0]?.term ?? t.name, meaning: t.words[0]?.meaning ?? "", language: t.words[0]?.language, href: hrefFor(t.id) }))} />
        </section>
        <section className="part">
          <h2 className="t-h2">Stations, vehicles and unions</h2>
          <div style={{ marginTop: 24 }}>
            <Faceted
              noun="records"
              page={12}
              facets={[{ label: "Kind", values: ["Station", "Vehicle", "Union"].filter((k) => rest.some((t) => t.kind === k)) }]}
              items={rest.map((t) => ({
                id: t.id,
                tags: [t.kind],
                node: (
                  <Link className="row" href={hrefFor(t.id)}>
                    <span className="c4 row-title">{t.name}</span>
                    <span className="c3">{[t.town, t.year].filter(Boolean).join(", ")}</span>
                    <span className="c5 t-mute">{firstSentence(t.summary)}</span>
                  </Link>
                ),
              }))}
            />
          </div>
        </section>
        <section className="part">
          <h2 className="t-h2">From the first motor car</h2>
          <ol className="years">
            {milestones.map((t) => (
              <li key={t.id}>
                <span className="year">{t.year}</span>
                <Link href={hrefFor(t.id)} className="link">
                  {t.name}
                </Link>
                <p className="t-small t-mute">{firstSentence(t.summary)}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}

function Sport() {
  return (
    <>
      <PageHead k="sport" />
      <div className="wrap" data-c="sport">
        <Faceted
          noun="records"
          page={12}
          facets={[
            { label: "Sport", values: [...new Set(sport.map((x) => x.sport))] },
            { label: "Kind", values: ["Moment", "Title", "Person", "Team"].filter((k) => sport.some((x) => x.kind === k)) },
          ]}
          items={[...sport]
            .sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"))
            .map((x) => ({
              id: x.id,
              tags: [x.sport, x.kind],
              node: (
                <Link className="row sport-row" href={hrefFor(x.id)}>
                  <span className="c4 row-title">{x.name}</span>
                  <span className="c3">{[dateWords(x.date), x.place].filter(Boolean).join(", ")}</span>
                  <span className="c4 t-mute">{firstSentence(x.summary)}</span>
                  <span className="c1 thumb">
                    {photosOf(x.id)[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb(photosOf(x.id)[0].src)} alt="" width={96} height={72} loading="lazy" decoding="async" />
                    ) : null}
                  </span>
                </Link>
              ),
            }))}
        />
      </div>
    </>
  );
}

/** A collection made of records that keep their own pages elsewhere: pictures first, then where to go, what to watch, what to read and who holds more. */
function Gathered({ k, lead, intro }: { k: "art" | "fashion"; lead: typeof objectPictures; intro: string }) {
  const ids = new Set(views[k]);
  const here = <T extends { id: string }>(list: T[]) => views[k].flatMap((id) => list.filter((x) => x.id === id));
  const ps = here(places);
  const fs = here(festivals);
  const rs = here(recordings);
  const ws = spines.filter((b) => ids.has(b.id));
  const ds = here(directory);
  const things = here(madeObjects);
  return (
    <>
      <PageHead k={k}>{intro}</PageHead>
      <div className="wrap" data-c={k}>
        <div className="gallery">
          {lead.map((o) => (
            <a key={o.src} href={o.source} rel="noreferrer">
              <figure>
                <div className="fig">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={o.src} srcSet={srcSet(o.src, o.width)} sizes="(max-width: 700px) 45vw, 18vw" width={o.width} height={o.height} alt={o.alt} className="cut" loading="lazy" decoding="async" />
                </div>
                <figcaption>
                  <b>{o.title}</b>
                  {o.detail} {o.credit}, {o.license}.
                </figcaption>
              </figure>
            </a>
          ))}
        </div>
        {things.length ? (
          <section className="part">
            <h2 className="t-h2">By name</h2>
            <div className="rows" style={{ marginTop: 24 }}>
              {things.map((a) => (
                <Link key={a.id} className="row" href={hrefFor(a.id)}>
                  <span className="c4 row-title">{bare(a.name)}</span>
                  <span className="c8 t-mute">{firstSentence(a.summary)}</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
        {ps.length ? (
          <section className="part">
            <h2 className="t-h2">{k === "art" ? "Where it is made and shown" : "Where it is made and sold"}</h2>
            <div style={{ marginTop: 28 }}>
              <PlacesAtlas
                c={k}
                regions={mapRegions}
                pins={pinsFor(new Set(ps.map((p) => p.id)))}
                places={ps.map((p) => ({
                  id: p.id,
                  name: bare(p.name),
                  href: hrefFor(p.id),
                  town: shortTown(p.town),
                  region: p.regionIds.map(regionName).join(" "),
                  era: p.era,
                  kind: placeKind(p),
                  photos: photosOf(p.id).map((x) => ({ src: x.src, width: x.width, height: x.height, alt: x.alt, title: x.title || undefined, year: x.year, era: x.era, credit: x.credit, license: x.license })),
                }))}
              />
            </div>
          </section>
        ) : null}
        {fs.length ? (
          <section className="part">
            <h2 className="t-h2">{k === "art" ? "Festivals and shows" : "Festivals and fashion weeks"}</h2>
            <div className="rows" style={{ marginTop: 24 }}>
              {fs.map((f) => (
                <Link key={f.id} className="row" href={hrefFor(f.id)}>
                  <span className="c4 row-title">{bare(f.name)}</span>
                  <span className="c3">{[f.town, f.months.map((m) => MONTHS[m - 1]).join(" and ")].filter(Boolean).join(", ")}</span>
                  <span className="c5 t-mute">{firstSentence(f.summary)}</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
        {rs.length ? (
          <section className="part">
            <h2 className="t-h2">{k === "art" ? "The artists on their work" : "Weavers, bead makers and tailors at work"}</h2>
            <div className="rows" style={{ marginTop: 24 }}>
              {rs.map((r) => (
                <Link key={r.id} className="row rec-row" href={hrefFor(r.id)}>
                  <span className="c2 rec-date">{dateWords(r.date)}</span>
                  <span className="c6">
                    <span className="row-title">{r.title}</span>
                  </span>
                  <span className="c4 t-mute rec-held">
                    {playsHere(r) ? <span className="rec-plays">{r.medium === "video" ? "Watch here" : "Listen here"}</span> : null}
                    <span>{r.holder}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
        {ws.length ? (
          <section className="part">
            <h2 className="t-h2">To read</h2>
            <div style={{ marginTop: 28 }}>
              <Library books={ws} />
            </div>
          </section>
        ) : null}
        {ds.length ? (
          <section className="part">
            <h2 className="t-h2">Who holds more</h2>
            <div className="folds" style={{ marginTop: 24 }}>
              {ds.map((d) => (
                <Fold key={d.id} id={d.id} title={d.name} aside={d.organization}>
                  <p className="says">{d.summary}</p>
                  <p style={{ marginTop: 18 }}>
                    <a href={d.url} rel="noreferrer">
                      <span className="link ext">Open {d.name}</span>
                    </a>
                  </p>
                </Fold>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}

/** Faith gathers mosques, churches, shrines, rites, recordings and books that keep their own pages in other collections. */
const FAITH_LEAD = ["plc-larabanga", "plc-navrongo-cathedral", "plc-tongo-hills"];

function Faith() {
  const ids = new Set(views.faith);
  const here = <T extends { id: string }>(list: T[]) => views.faith.flatMap((id) => list.filter((x) => x.id === id));
  const ps = here(places);
  const cs = here(customs);
  const fs = here(festivals);
  const rs = here(recordings);
  const ws = spines.filter((b) => ids.has(b.id));
  const ds = here(directory);
  const lead = FAITH_LEAD.flatMap((id) => {
    const pic = pictureFor(id) ?? photosOf(id)[0];
    const p = places.find((x) => x.id === id);
    return pic && p ? [{ id, pic, name: bare(p.name) }] : [];
  });
  return (
    <>
      <PageHead k="faith">Most Ghanaians are Christian and about one in five is Muslim, and the gods of the land are still kept at shrines, groves and rivers across the country. Here is how each faith came, the places people pray, the rites they keep and the recordings and books that tell the rest.</PageHead>
      <div className="wrap" data-c="faith">
        <div className="faith-lead">
          {lead.map(({ id, pic, name }) => (
            <Link key={id} href={hrefFor(id)} className="month-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pic.src} srcSet={srcSet(pic.src, pic.width)} sizes="(max-width: 700px) 100vw, 33vw" width={pic.width} height={pic.height} alt={pic.alt} loading="lazy" decoding="async" />
              <span className="t-small">{name}</span>
              <span className="t-small t-mute">
                {pic.credit}, {pic.license}
              </span>
            </Link>
          ))}
        </div>
        <section className="part">
          <h2 className="t-h2">How each faith came</h2>
          <Cap cap={5} desk={10} noun="moments" className="rows" style={{ marginTop: 24 }}>
            {faithYears.map((y) =>
              y.relatedId ? (
                <Link key={y.year + y.text} className="row" href={hrefFor(y.relatedId)}>
                  <span className="c2 t-mute">{y.year}</span>
                  <span className="c8">{y.text}</span>
                </Link>
              ) : (
                <div key={y.year + y.text} className="row">
                  <span className="c2 t-mute">{y.year}</span>
                  <span className="c8">{y.text}</span>
                </div>
              ),
            )}
          </Cap>
        </section>
        {ps.length ? (
          <section className="part">
            <h2 className="t-h2">Where people pray</h2>
            <div style={{ marginTop: 28 }}>
              <PlacesAtlas
                c="faith"
                regions={mapRegions}
                pins={pinsFor(new Set(ps.map((p) => p.id)))}
                places={ps.map((p) => ({
                  id: p.id,
                  name: bare(p.name),
                  href: hrefFor(p.id),
                  town: shortTown(p.town),
                  region: p.regionIds.map(regionName).join(" "),
                  era: p.era,
                  kind: placeKind(p),
                  photos: photosOf(p.id).map((x) => ({ src: x.src, width: x.width, height: x.height, alt: x.alt, title: x.title || undefined, year: x.year, era: x.era, credit: x.credit, license: x.license })),
                }))}
              />
            </div>
          </section>
        ) : null}
        {cs.length ? (
          <section className="part">
            <h2 className="t-h2">What people do</h2>
            <Cap cap={6} desk={12} noun="customs" className="rows" style={{ marginTop: 24 }}>
              {cs.map((c) => (
                <Link key={c.id} className="row" href={hrefFor(c.id)}>
                  <span className="c4 row-title">{bare(c.name)}</span>
                  <span className="c8 t-mute">{firstSentence(c.summary)}</span>
                </Link>
              ))}
            </Cap>
          </section>
        ) : null}
        {fs.length ? (
          <section className="part">
            <h2 className="t-h2">Holy days</h2>
            <div className="rows" style={{ marginTop: 24 }}>
              {fs.map((f) => (
                <Link key={f.id} className="row" href={hrefFor(f.id)}>
                  <span className="c4 row-title">{bare(f.name)}</span>
                  <span className="c3">{[shortTown(f.town), f.months.length > 3 ? "all year" : f.months.map((m) => MONTHS[m - 1]).join(" and ")].filter(Boolean).join(", ")}</span>
                  <span className="c5 t-mute">{firstSentence(f.summary)}</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
        {rs.length ? (
          <section className="part">
            <h2 className="t-h2">Sermons, choirs and the faithful in their own words</h2>
            <Cap cap={6} desk={12} noun="recordings" className="rows" style={{ marginTop: 24 }}>
              {rs.map((r) => (
                <Link key={r.id} className="row rec-row" href={hrefFor(r.id)}>
                  <span className="c2 rec-date">{dateWords(r.date)}</span>
                  <span className="c6">
                    <span className="row-title">{r.title}</span>
                  </span>
                  <span className="c4 t-mute rec-held">
                    {playsHere(r) ? <span className="rec-plays">{r.medium === "video" ? "Watch here" : "Listen here"}</span> : null}
                    <span>{r.holder}</span>
                  </span>
                </Link>
              ))}
            </Cap>
          </section>
        ) : null}
        {ws.length ? (
          <section className="part">
            <h2 className="t-h2">To read</h2>
            <div style={{ marginTop: 28 }}>
              <Library books={ws} />
            </div>
          </section>
        ) : null}
        {ds.length ? (
          <section className="part">
            <h2 className="t-h2">Who holds more</h2>
            <div className="folds" style={{ marginTop: 24 }}>
              {ds.map((d) => (
                <Fold key={d.id} id={d.id} title={d.name} aside={d.organization}>
                  <p className="says">{d.summary}</p>
                  <p style={{ marginTop: 18 }}>
                    <a href={d.url} rel="noreferrer">
                      <span className="link ext">Open {d.name}</span>
                    </a>
                  </p>
                </Fold>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}

/** The words above each subject collection. */
const TOPIC_INTRO: Record<TopicKey, string> = {
  music: "Ghanaian popular music grew out of palm-wine guitar songs and the brass of the coastal dance bands, and it has gone on changing with every generation, from highlife to gospel, hiplife and the drill of Kumasi. Here are the styles, the musicians, the records and the places they played.",
  film: "Ghana made films in the Gold Coast Film Unit from 1948, then on video from the 1980s, when Accra and Kumasi studios began selling their own features with hand-painted posters. Radio came in 1935 and television in 1965. Here are the films, the people who made them and the stations and programmes people remember.",
  dance: "Most dances in Ghana belong to a people and an occasion, so a dance tells you whose funeral, festival or durbar you are at. Choose a group to see its dances, with the rhythms they are danced to.",
  games: "Children and adults play in compounds, schoolyards and on the street, with boards carved for oware, a handful of stones or nothing at all. Each game here has its rules, its words and the places it is played.",
  lives: "The people Ghana remembers, from the founders of states and the priests who advised them to the writers, scientists, artists and athletes of the last two centuries. Choose a period to read their lives.",
  kingdoms: "Long before the colony, the land that is now Ghana was ruled by kingdoms and chiefdoms, many of which still have a king on the stool or skin. Here are the states, the offices of chieftaincy and the events that shaped them.",
  crafts: "Kente comes from Bonwire and Agotime, beads from Krobo, carvings from Ahwiaa, pots from Sirigu and coffins from Teshie. Each craft here has its towns, its makers and how the work is done.",
  schools: "Mission schools on the coast trained clerks and teachers from the 19th century, and Mfantsipim, Achimota and Wesley Girls' grew out of them. Here are the universities, technical universities, colleges and senior high schools, with who founded each, its motto and who studied there.",
  data: "The Gold Coast first counted its people in 1891, and Ghana has surveyed its households since the fertility survey of 1979. Most of what was collected can be downloaded today. Here are the censuses, surveys, datasets, maps and portals, with who made each, what it covers and how to get it.",
  languages: "The languages of Ghana, from Twi, Ewe, Dagbani and Ga to Buli, Nkonya and the sign languages, with where each is spoken and how people greet in it.",
  history: "Ghana's history in dated events, from the Kintampo farmers of 2500 BC and the forts of the Atlantic trade to independence, the coups, every election of the Fourth Republic and the return of the Asante gold in 2024.",
  words: "Chale, dumsor, abrokyire and the other words of Ghanaian English and Pidgin, with what they mean and the languages they came from.",
  cloth: "Ghanaian women name the cloths they buy, so a print can carry a proverb, a warning to a rival or a promise between husband and wife. Here are wax prints by the names they are given at Kejetia in Kumasi and in the markets of Accra and the Volta, the named kente cloths, the adinkra mourning cloths and the smocks of Dagbon, each with what its name means.",
  "place-names": "What the names of Ghana's towns and neighbourhoods mean, from Nkran, the ants that gave Accra its name, to the kum tree of Kumasi.",
  architecture: "Asante shrine houses, the mud mosques of the north, painted compounds, Jamestown's Brazilian houses and the modern buildings of Accra, with their architects.",
  money: "Gold dust and cowries, the pound and every cedi, and the stamps Ghana has printed since 1957, with who and what is on them.",
  diaspora: "Du Bois and Angelou in Accra, the Rastafari of Ghana, Ghanaians in London and the Bronx, and the Year of Return.",
  press: "Ghana's newspapers and magazines from the Royal Gold Coast Gazette of 1822 to the Daily Graphic, with the publishers and journalists who made them.",
  scenes: "Much of what is new in Ghanaian culture comes from small groups who know each other: the skaters of Accra, the surfers at Busua, the streetwear labels, the artist-run spaces of Accra and Kumasi and the zines that write about them. Here are those scenes, with the collectives, labels and studios in them and the styles they made.",
  neighbourhoods: "Ghana's towns grew quarter by quarter, with fishing towns beside the forts, zongos for traders from the north, mission quarters, colonial residential areas and the estates built after independence. Here is how each neighbourhood began, who settled it and what it is known for.",
  nature: "Many forests, rivers and animals in Ghana are protected by the people who live beside them, because a god lives there or an ancestor was saved by them. Here are the groves, animals, plants and parks, and what people believe about them.",
};
const TOPIC_PLURAL: Record<string, string> = { Genre: "Genres", Musician: "Musicians", Band: "Bands", Record: "Records", Venue: "Venues", Film: "Films", Filmmaker: "Filmmakers", Studio: "Studios", Station: "Stations", Programme: "Programmes", Theatre: "Theatres", Kingdom: "Kingdoms", Office: "Offices", Event: "Events", Craft: "Crafts", Town: "Towns", Maker: "Makers", Animal: "Animals", Plant: "Plants", Park: "Parks", Water: "Rivers, lakes and coast", Grove: "Groves", Census: "Censuses", Survey: "Surveys", Dataset: "Datasets", "Map data": "Map data", Portal: "Portals", University: "Universities", "Technical university": "Technical universities", "College of education": "Colleges of education", "Health college": "Health colleges", "Other college": "Other colleges", "Senior high school": "Senior high schools", "Special school": "Special schools", "Language": "Languages", "Dialect": "Dialects", "Sign language": "Sign languages", "Script": "Scripts", "Period": "Periods", "Document": "Documents", "Word": "Words", "Phrase": "Phrases", "Saying": "Sayings", "Kente design": "Kente designs", "Wax print": "Wax prints", "Adinkra cloth": "Adinkra cloths", "Smock": "Smocks", "Cloth": "Other cloth", "City": "Cities", "Village": "Villages", "District": "Districts", "Landmark": "Landmarks", "Building": "Buildings", "Style": "Styles", "Architect": "Architects", "Currency": "Currencies", "Banknote": "Banknotes", "Coin": "Coins", "Stamp": "Stamps", "Person": "People", "Community": "Communities", "Place": "Places", "Newspaper": "Newspapers", "Magazine": "Magazines", "Publisher": "Publishers", "Journalist": "Journalists", Scene: "Scenes", Collective: "Collectives", Label: "Labels and zines", Neighbourhood: "Neighbourhoods" };
/** Records whose photographs open a collection, when the first ones in order would show a building or a lawn instead of the subject. */
const TOPIC_LEAD: Partial<Record<TopicKey, string[]>> = { lives: ["lif-kwame-nkrumah", "lif-osei-tutu-ii", "lif-kofi-annan"], schools: ["sch-mfantsipim-school", "sch-university-of-ghana", "sch-achimota-school"] };
const yearOf = (era?: string) => Number(era?.match(/\b(1[0-9]{3}|20[0-9]{2})\b/)?.[1] ?? NaN);
const ORDINAL: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
/** The year an event starts, reading BC dates, millennia and centuries ("about 2500 to 1400 BC", "11th century"). */
function startYear(era?: string): number {
  if (!era) return NaN;
  const bc = /\bBC\b/.test(era) && !/\bAD\b/.test(era.split(/\bto\b/)[0]);
  const sign = bc ? -1 : 1;
  const mil = era.match(/\b(first|second|third|fourth|fifth) millennium\b/i);
  if (mil) return sign * ORDINAL[mil[1].toLowerCase()] * 1000;
  const cent = era.match(/\b(\d{1,2})(?:st|nd|rd|th) century\b/);
  const n = era.match(/\b(\d{1,4})\b/);
  if (cent && n && era.indexOf(cent[0]) <= era.indexOf(n[0])) return sign * (Number(cent[1]) - 1) * 100;
  return n ? sign * Number(n[1]) : NaN;
}
function topicGroup(k: TopicKey, t: Topic): string {
  if (k === "lives") {
    const y = yearOf(t.era);
    return !y ? "Undated" : y < 1800 ? "Before 1800" : y < 1900 ? "Born in the 1800s" : y < 1940 ? "Born 1900 to 1939" : "Born since 1940";
  }
  if (k === "history") {
    const y = startYear(t.era);
    return !y ? "Undated" : y < 1800 ? "Before 1800" : y < 1900 ? "The 1800s" : y < 1957 ? "1900 to independence" : y < 1993 ? "1957 to 1992" : "The Fourth Republic";
  }
  if (k === "dance" || k === "games") return branchFor(t.peopleIds) || "Across Ghana";
  return TOPIC_PLURAL[t.kind] ?? t.kind;
}

// Pinned records go to the top of their own group, and the groups keep their order.
function pinFirstInGroup<T extends { id: string }>(items: T[], pinned: string[], groupOf: (t: T) => string): T[] {
  const firstSeen = new Map<string, number>();
  items.forEach((t, i) => {
    if (!firstSeen.has(groupOf(t))) firstSeen.set(groupOf(t), i);
  });
  const rank = (t: T) => (pinned.includes(t.id) ? pinned.indexOf(t.id) : pinned.length);
  return items
    .map((t, i) => ({ t, i }))
    .sort((a, b) => firstSeen.get(groupOf(a.t))! - firstSeen.get(groupOf(b.t))! || rank(a.t) - rank(b.t) || a.i - b.i)
    .map(({ t }) => t);
}

/** When a genre began and ended, read from its era, such as "Late 1960s to the 1980s" or "From 2013". */
function genreSpan(era?: string): [number, number] | null {
  // An era that only says what a genre is older than has no start to draw.
  if (!era || /^older\b/i.test(era.trim())) return null;
  const year = era.match(/(\d{4})/);
  const start = year ? Number(year[1]) : startYear(era);
  if (Number.isNaN(start)) return null;
  const [head, tail] = era.split(/\bto\b/);
  const nudge = (s: string) => (/\blate\b/i.test(s) ? 7 : /\bmid/i.test(s) ? 5 : 0);
  const begin = start + (/\d0s/.test(head) ? nudge(head) : 0);
  if (!tail) return [begin, /^(from|since|by)\b/i.test(era.trim()) || /\bto(day)?\b/i.test(era) ? 2026 : begin + 9];
  if (/today|present/i.test(tail)) return [begin, 2026];
  const n = tail.match(/(\d{4})(s)?/);
  if (!n) return [begin, 2026];
  return [begin, Number(n[1]) + (n[2] ? (/\bmid/i.test(tail) ? 5 : /\bearly\b/i.test(tail) ? 3 : 9) : 0)];
}

/** The genres that are linked by descent, ordered so that each one sits under the genre it grew out of. */
function lineageGenres(): LineageGenre[] {
  const genres = topics.music.filter((t) => t.kind === "Genre");
  const ids = new Set(genres.map((t) => t.id));
  const nameOf = new Map([...topics.music, ...topics.dance].map((t) => [t.id, t.name.replace(/\s*\(.*\)$/, "")]));
  const rels = (t: Topic) => (t as Topic & { relations?: Array<{ predicate: string; target: string }> }).relations ?? [];
  const nodes = genres.flatMap((t): LineageGenre[] => {
    const span = genreSpan(t.era);
    if (!span) return [];
    const from = [...new Set(rels(t).filter((r) => (r.predicate === "derivedFrom" || r.predicate === "broader") && ids.has(r.target)).map((r) => r.target))];
    const shapedBy = [...new Set(rels(t).filter((r) => r.predicate === "influencedBy" && !from.includes(r.target)).map((r) => nameOf.get(r.target)).filter((n): n is string => !!n))];
    const influence = [...new Set(rels(t).filter((r) => r.predicate === "influencedBy" && ids.has(r.target) && !from.includes(r.target)).map((r) => r.target))];
    return [{ id: t.id, name: t.name.replace(/\s*\(.*\)$/, ""), href: hrefFor(t.id), era: t.era!, start: span[0], end: span[1], from, influence, shapedBy }];
  });
  const by = new Map(nodes.map((n) => [n.id, n]));
  for (const n of nodes) {
    n.from = n.from.filter((p) => by.has(p));
    n.influence = n.influence.filter((p) => by.has(p));
  }
  const linked = new Set(nodes.flatMap((n) => [...(n.from.length ? [n.id, ...n.from] : []), ...(n.influence.length ? [n.id, ...n.influence] : [])]));
  const kept = nodes.filter((n) => linked.has(n.id));
  // Depth first from the oldest roots, so a family stays together and each child follows its eldest parent.
  const kids = new Map<string, LineageGenre[]>();
  for (const n of kept) if (n.from.length || n.influence.length) {
    const eldest = [...(n.from.length ? n.from : n.influence)].sort((a, b) => by.get(a)!.start - by.get(b)!.start)[0];
    kids.set(eldest, [...(kids.get(eldest) ?? []), n]);
  }
  const out: LineageGenre[] = [];
  const visit = (n: LineageGenre) => {
    if (out.includes(n)) return;
    out.push(n);
    for (const c of (kids.get(n.id) ?? []).sort((a, b) => a.start - b.start)) visit(c);
  };
  kept.filter((n) => !n.from.length && !n.influence.length).sort((a, b) => a.start - b.start).forEach(visit);
  return out;
}

function TopicIndex({ k }: { k: TopicKey }) {
  const pinned = TOPIC_LEAD[k] ?? [];
  const list =
    k === "lives"
      ? [...topics[k]].sort((a, b) => (yearOf(a.era) || 9999) - (yearOf(b.era) || 9999))
      : k === "history"
        ? [...topics[k]].sort((a, b) => (Number.isNaN(startYear(a.era)) ? 9999 : startYear(a.era)) - (Number.isNaN(startYear(b.era)) ? 9999 : startYear(b.era)))
      : k === "schools"
        ? pinFirstInGroup(topics[k], pinned, (t) => topicGroup(k, t))
        : topics[k];
  const lead = [...pinned.flatMap((id) => list.filter((t) => t.id === id)), ...list.filter((t) => !pinned.includes(t.id))].flatMap((t) => {
    const pic = photosOf(t.id)[0];
    return pic ? [{ t, pic }] : [];
  });
  const groups = new Set(list.map((t) => topicGroup(k, t)));
  return (
    <>
      <PageHead k={k}>{TOPIC_INTRO[k]}</PageHead>
      <div className="wrap" data-c={k}>
        {k === "diaspora" ? <DiasporaGlobe {...globeSpots()} /> : null}
        {k !== "diaspora" && lead.length >= 3 ? (
          <div className="faith-lead" style={{ marginBottom: "clamp(40px, 5vw, 72px)" }}>
            {lead.slice(0, 3).map(({ t, pic }) => (
              <Link key={t.id} href={hrefFor(t.id)} className="month-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pic.src} srcSet={srcSet(pic.src, pic.width)} sizes="(max-width: 700px) 100vw, 33vw" width={pic.width} height={pic.height} alt={pic.alt} loading="lazy" decoding="async" />
                <span className="t-small">{t.name}</span>
                <span className="t-small t-mute">
                  {pic.credit}, {pic.license}
                </span>
              </Link>
            ))}
          </div>
        ) : null}
        {k === "music" ? <Lineage genres={lineageGenres()} /> : null}
        <Filtered
          label={k === "lives" || k === "history" ? "Period" : k === "dance" || k === "games" ? "People" : "Kind"}
          all={groups.size > 1}
          cap={8}
          desk={24}
          noun={TOPIC_TITLES_LOWER[k]}
          items={list.map((t) => {
            const pic = photosOf(t.id)[0];
            return {
              id: t.id,
              group: topicGroup(k, t),
              node: (
                <Link key={t.id} id={t.id} className="row topic-row" href={hrefFor(t.id)}>
                  <span className="c2 t-mute">{t.era}</span>
                  <span className="c4 row-title">{t.name}</span>
                  <span className="c5 t-mute">{firstSentence(t.summary)}</span>
                  <span className="c1 thumb">
                    {pic ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb(pic.src)} width={pic.width} height={pic.height} alt="" loading="lazy" decoding="async" />
                    ) : null}
                  </span>
                </Link>
              ),
            };
          })}
        />
      </div>
    </>
  );
}
const TOPIC_TITLES_LOWER: Record<TopicKey, string> = { music: "records", film: "records", dance: "dances", games: "games", lives: "lives", kingdoms: "records", crafts: "records", nature: "records", data: "sets", schools: "schools", languages: "languages", history: "events", words: "words", cloth: "cloths", "place-names": "places", architecture: "buildings", money: "records", diaspora: "records", press: "records", scenes: "records", neighbourhoods: "neighbourhoods" };

const CLOTH = /cloth|kente|adinkra|bead|smock|robe|tunic|textile|wrapper/i;

function Art() {
  return (
    <Gathered
      k="art"
      lead={objectPictures.filter((o) => o.group === "Figures and heads").slice(0, 12)}
      intro="Ghanaian art runs from the carved akua'ba and the clay memorial heads of the Akan to the fantasy coffins of Teshie and the bottle-top hangings of El Anatsui. Here are the pieces in open museum collections, the galleries and studios where artists work today, and the artists talking about what they make."
    />
  );
}

function Fashion() {
  return (
    <Gathered
      k="fashion"
      lead={objectPictures.filter((o) => (o.group === "Cloth" || CLOTH.test(o.title)) && !/flag/i.test(o.title)).slice(0, 15)}
      intro="What Ghanaians wear has a history in every thread, from kente woven in strips at Bonwire and Agotime to the smocks of the north, Krobo beads, the wax prints named in the market and the hairstyles of Elmina and Asante. Start with the cloth in museum collections, then the towns where it is still made."
    />
  );
}

const BODIES: Record<CollectionKey, () => React.ReactNode> = {
  regions: Regions,
  peoples: Peoples,
  names: Names,
  rhythms: Rhythms,
  festivals: Festivals,
  proverbs: Proverbs,
  objects: Objects,
  food: Food,
  places: Places,
  symbols: Symbols,
  archives: Archives,
  reading: Reading,
  stories: Stories,
  recordings: Recordings,
  customs: Customs,
  markets: Markets,
  transport: Transport,
  sport: Sport,
  art: Art,
  fashion: Fashion,
  faith: Faith,
  music: () => <TopicIndex k="music" />,
  film: () => <TopicIndex k="film" />,
  dance: () => <TopicIndex k="dance" />,
  games: () => <TopicIndex k="games" />,
  lives: () => <TopicIndex k="lives" />,
  kingdoms: () => <TopicIndex k="kingdoms" />,
  crafts: () => <TopicIndex k="crafts" />,
  nature: () => <TopicIndex k="nature" />,
  data: () => <TopicIndex k="data" />,
  schools: () => <TopicIndex k="schools" />,
  languages: () => <TopicIndex k="languages" />,
  history: () => <TopicIndex k="history" />,
  words: () => <TopicIndex k="words" />,
  cloth: () => <TopicIndex k="cloth" />,
  "place-names": () => <TopicIndex k="place-names" />,
  architecture: () => <TopicIndex k="architecture" />,
  money: () => <TopicIndex k="money" />,
  diaspora: () => <TopicIndex k="diaspora" />,
  press: () => <TopicIndex k="press" />,
  scenes: () => <TopicIndex k="scenes" />,
  neighbourhoods: () => <TopicIndex k="neighbourhoods" />,
};

export function CollectionBody({ k }: { k: CollectionKey }) {
  const Body = BODIES[k];
  return <Body />;
}
