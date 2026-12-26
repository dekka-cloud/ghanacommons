import { DataStatus } from "@/components/DataStatus";
import { srcSet } from "@/lib/photo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { rhythmViews } from "@/components/collections";
import { RhythmExplorer } from "@/components/explorers";
import { GhanaMap, Gloss, type PlaceKind } from "@/components/instruments";
import { Connected, Facts, Glyph, JsonLd, Photo, Sources, TypedLinks } from "@/components/parts";
import { Player } from "@/components/Player";
import { allEntries, getConnectedEntries, getEntriesForRegion, getTypedLinks, marketDays, stageWord, type UnifiedEntry } from "@/lib/data";
import { project } from "@/lib/geo";
import { photosOf, pictureFor, picturesOf } from "@/lib/media";
import type { Artifact, Custom, Festival, Food, People, Place, Proverb, Recording, Region, Rhythm, Sport, Story, Topic, Transport } from "@/lib/schema";
import { TOPIC_KINDS } from "@/lib/schema";

const isTopic = (k: string) => k in TOPIC_KINDS;
import { collectionFor, entryFor, shareCard, getCollection, hrefFor, langCode, MONTHS, parseCoordinates, peopleName, plainCase, regionName, SITE, slugOf } from "@/lib/site";
import { recordingType, recordLd } from "@/lib/structured";
import { dateWords, formulas, minutes, paragraphs } from "@/lib/tales";
import { glossOf, mapRegions, placeKind, sentenceList } from "@/lib/view";

export const dynamicParams = false;

export function generateStaticParams() {
  return allEntries.map((e) => ({ collection: collectionFor(e), slug: slugOf(e.id) }));
}

type Params = Promise<{ collection: string; slug: string }>;

const bare = (s: string) => s.replace(/\s*\(.*\)$/, "");
const headline = (e: UnifiedEntry) => (e.kind === "region" ? (e.raw as Region).name : e.kind === "proverb" ? e.title : bare(e.title));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { collection, slug } = await params;
  const e = entryFor(collection, slug);
  if (!e) return {};
  const description = e.kind === "proverb" ? (e.raw as Proverb).meaning : e.summary;
  const card = shareCard(collection, headline(e), description, `/${collection}/${slug}/`);
  // The Markdown copy of the page, written by scripts/build-agents.ts, is offered to programs that read Markdown.
  return { title: headline(e), description, ...card, alternates: { ...card.alternates, types: { "text/markdown": `/${collection}/${slug}.md` } } };
}

function RegionLinks({ ids }: { ids: string[] }) {
  if (!ids.length) return null;
  return (
    <>
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && ", "}
          <Link className="link" href={hrefFor(id)}>
            {regionName(id)}
          </Link>
        </span>
      ))}
    </>
  );
}

function PeopleLinks({ ids }: { ids: string[] }) {
  if (!ids.length) return null;
  return (
    <>
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && ", "}
          <Link className="link" href={hrefFor(id)}>
            {peopleName(id)}
          </Link>
        </span>
      ))}
    </>
  );
}

function MiniMap({ lit = [], pin, label }: { lit?: string[]; pin?: { x: number; y: number; kind: PlaceKind }; label: string }) {
  return <GhanaMap regions={mapRegions} lit={lit} linked={false} label={label} pins={pin ? [{ id: "here", ...pin, name: "", town: "", label }] : []} pinOn={pin ? "here" : null} pinScale={2.4} className={pin ? "quiet" : ""} style={{ width: "min(100%, 300px)" }} />;
}

function Aside({ e }: { e: UnifiedEntry }) {
  if (isTopic(e.kind)) {
    const x = e.raw as Topic;
    const at = x.coordinates ? parseCoordinates(x.coordinates) : null;
    return (
      <>
        {at ? <MiniMap pin={{ ...project(at.lat, at.lon), kind: "site" }} label={`${x.name} on the map of Ghana`} /> : x.regionIds.length ? <MiniMap lit={x.regionIds} label={`Regions for ${x.name}`} /> : null}
        <Facts
          rows={[
            ["Kind", x.kind],
            ["Also called", x.otherNames.length ? x.otherNames.join(", ") : null],
            [e.kind === "lives" ? "Lived" : "When", x.era],
            ["Where", x.place],
            ["Peoples", x.peopleIds.length ? <PeopleLinks key="p" ids={x.peopleIds} /> : null],
            ["Regions", x.regionIds.length ? <RegionLinks key="r" ids={x.regionIds} /> : null],
          ]}
        />
      </>
    );
  }
  switch (e.kind) {
    case "region": {
      const r = e.raw as Region;
      return (
        <>
          <MiniMap lit={[r.id]} label={`${r.name} on the map of Ghana`} />
          <Facts
            rows={[
              ["Capital", r.capital],
              ["Languages", sentenceList(r.majorLanguages)],
              ["Zone", r.zone],
              ["Coordinates", r.coordinates],
            ]}
          />
        </>
      );
    }
    case "people": {
      const p = e.raw as People;
      return (
        <>
          <MiniMap lit={p.regionIds} label={`Regions where the ${bare(p.name)} live`} />
          <Facts
            rows={[
              ["Own name", p.autonym],
              ["Languages", sentenceList(p.languages)],
              ["Family", p.languageFamily],
              ["Regions", <RegionLinks key="r" ids={p.regionIds} />],
            ]}
          />
        </>
      );
    }
    case "artifact": {
      const a = e.raw as Artifact;
      return (
        <>
          {a.svgMarkup && a.medium === "Symbol" ? <Glyph svg={a.svgMarkup} name={bare(a.name)} license={a.license} /> : null}
          {picturesOf(a.id).length ? (
            <div className="gallery" style={{ marginBottom: 8 }}>
              {picturesOf(a.id).map((o) => (
                <a key={o.src} href={o.source} rel="noreferrer">
                  <figure>
                    <div className="fig">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={o.src} srcSet={srcSet(o.src, o.width)} sizes="(max-width: 700px) 45vw, 18vw" width={o.width} height={o.height} alt={o.alt} className="cut" decoding="async" />
                    </div>
                    <figcaption>
                      <b>{o.title}</b>
                      {o.detail} {o.credit}, {o.license}.
                    </figcaption>
                  </figure>
                </a>
              ))}
            </div>
          ) : null}
          <Facts
            rows={[
              ["Kind", plainCase(a.medium)],
              ["Made", a.era],
              ["Materials", sentenceList(a.materials)],
              [
                "Colours",
                <span key="s" className="swatches">
                  {a.palette.map((c) => (
                    <i key={c} style={{ background: c }} title={c} />
                  ))}
                </span>,
              ],
              ["Regions", <RegionLinks key="r" ids={a.regionIds} />],
            ]}
          />
        </>
      );
    }
    case "festival": {
      const f = e.raw as Festival;
      return (
        <Facts
          rows={[
            ["Meaning", f.meaning],
            ["Said", f.phonetic ? <span className="phon">{f.phonetic}</span> : null],
            ["When", f.timingNote],
            ["Months", sentenceList(f.months.map((m) => MONTHS[m - 1]))],
            ["Where", f.town],
            ["Regions", <RegionLinks key="r" ids={f.regionIds} />],
          ]}
        />
      );
    }
    case "rhythm": {
      const r = e.raw as Rhythm;
      return (
        <Facts
          rows={[
            ["Time", `${r.meter}, about ${r.bpm} beats a minute`],
            ["Played at", r.occasion],
            ["Instruments", sentenceList(r.instruments)],
            ["Regions", r.regionIds.length ? <RegionLinks key="r" ids={r.regionIds} /> : null],
          ]}
        />
      );
    }
    case "proverb": {
      const p = e.raw as Proverb;
      return (
        <Facts
          rows={[
            ["Language", p.language],
            ["Said", p.phonetic ? <span className="phon">{p.phonetic}</span> : null],
            ["Themes", sentenceList(p.themes)],
            ["Regions", <RegionLinks key="r" ids={p.regionIds} />],
          ]}
        />
      );
    }
    case "food": {
      const f = e.raw as Food;
      return (
        <Facts
          rows={[
            ["Local name", f.localName],
            ["Kind", plainCase(f.category)],
            ["Made with", f.keyIngredients.join(", ")],
            ["Regions", <RegionLinks key="r" ids={f.regionIds} />],
          ]}
        />
      );
    }
    case "place": {
      const p = e.raw as Place;
      const at = parseCoordinates(p.coordinates);
      return (
        <>
          {at && <MiniMap pin={{ ...project(at.lat, at.lon), kind: placeKind(p) }} label={`${bare(p.name)} on the map of Ghana`} />}
          <Facts
            rows={[
              ["Town", p.town],
              ["Date", p.era],
              ["Kind", plainCase(p.category)],
              ["Market days", p.marketDays ?? marketDays.find((m) => m.placeId === p.id)?.schedule],
              ["Listing", p.unescoStatus],
              ["Coordinates", p.coordinates],
              ["Regions", <RegionLinks key="r" ids={p.regionIds} />],
            ]}
          />
        </>
      );
    }
    case "story": {
      const t = e.raw as Story;
      const f = formulas(t.opening);
      return (
        <Facts
          rows={[
            ["Kind", plainCase(t.kind.charAt(0).toUpperCase() + t.kind.slice(1))],
            ["Told by", t.teller],
            ["Peoples", t.peopleIds.length ? <PeopleLinks key="p" ids={t.peopleIds} /> : null],
            ["Regions", t.regionIds.length ? <RegionLinks key="r" ids={t.regionIds} /> : null],
            ["Language", t.language],
            ["In its own words", t.titleOriginal],
            ["Written down by", t.collector],
            ["When", t.collected],
            ["Who is in it", t.characters.length ? sentenceList(t.characters) : ""],
            ["What it teaches", t.lesson],
            ["How it is told", f.note],
            ["Pages", t.pages],
          ]}
        />
      );
    }
    case "recording": {
      const r = e.raw as Recording;
      return (
        <Facts
          rows={[
            ["Kind", plainCase(r.kind.charAt(0).toUpperCase() + r.kind.slice(1))],
            ["Date", dateWords(r.date)],
            ["Place", r.place],
            ["Regions", r.regionIds.length ? <RegionLinks key="r" ids={r.regionIds} /> : null],
            ["Peoples", r.peopleIds.length ? <PeopleLinks key="p" ids={r.peopleIds} /> : null],
            ["Language", r.language],
            ...r.people.map((x, i): [string, React.ReactNode] => [`${x.role.charAt(0).toUpperCase()}${x.role.slice(1)}${r.people.filter((y, j) => y.role === x.role && j < i).length ? ` ${r.people.filter((y, j) => y.role === x.role && j <= i).length}` : ""}`, x.name]),
            ["Length", r.duration],
            [
              "Held by",
              <a key="h" className="link ext" href={r.pageUrl} rel="noreferrer">
                {r.holder}
              </a>,
            ],
            ["Licence", r.license],
          ]}
        />
      );
    }
    case "custom": {
      const x = e.raw as Custom;
      return (
        <>
          <MiniMap lit={x.regionIds} label={`Regions where ${x.name} is kept`} />
          <Facts
            rows={[
              ["Stage of life", stageWord(x.stage)],
              ["Also called", x.otherNames.length ? x.otherNames.join(", ") : null],
              ["Peoples", x.peopleIds.length ? <PeopleLinks key="p" ids={x.peopleIds} /> : "Across Ghana"],
              ["Regions", x.regionIds.length ? <RegionLinks key="r" ids={x.regionIds} /> : null],
            ]}
          />
        </>
      );
    }
    case "sport": {
      const x = e.raw as Sport;
      return (
        <Facts
          rows={[
            ["Sport", x.sport],
            ["Date", dateWords(x.date)],
            ["Place", x.place],
            ...x.people.map((p): [string, React.ReactNode] => [p.role.charAt(0).toUpperCase() + p.role.slice(1), p.name]),
            ["Regions", x.regionIds.length ? <RegionLinks key="r" ids={x.regionIds} /> : null],
          ]}
        />
      );
    }
    case "transport": {
      const x = e.raw as Transport;
      const at = x.coordinates ? parseCoordinates(x.coordinates) : null;
      return (
        <>
          {at && <MiniMap pin={{ ...project(at.lat, at.lon), kind: "site" }} label={`${x.name} on the map of Ghana`} />}
          <Facts
            rows={[
              ["Kind", x.kind],
              ["Town", x.town],
              ["Year", x.year],
              ["Regions", x.regionIds.length ? <RegionLinks key="r" ids={x.regionIds} /> : null],
            ]}
          />
        </>
      );
    }
  }
}

function Words({ words }: { words: Array<{ term: string; meaning: string; language?: string }> }) {
  if (!words.length) return null;
  return (
    <section className="part">
      <h2 className="t-h3">In their words</h2>
      <dl className="words">
        {words.map((w) => (
          <div key={w.term}>
            <dt lang={langCode(w.language)}>{w.term}</dt>
            <dd>{w.meaning}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Body({ e }: { e: UnifiedEntry }) {
  if (isTopic(e.kind)) {
    const x = e.raw as Topic;
    const STEPS: Record<string, string> = { games: "How it is played", dance: "How it is danced", crafts: "How it is made" };
    const PEOPLE: Record<string, string> = { kingdoms: "Rulers and holders", music: "Who made it", film: "Who made it", data: "Who collects it", schools: "People who studied or taught there" };
    return (
      <>
        {x.body.length ? (
          <section className="part stack">
            {x.body.map((para) => (
              <p key={para.slice(0, 40)} className="t-body">
                {para}
              </p>
            ))}
          </section>
        ) : null}
        {x.steps.length ? (
          <section className="part">
            <h2 className="t-h3">{STEPS[e.kind] ?? "Step by step"}</h2>
            <ol className="plain steps">
              {x.steps.map((st) => (
                <li key={st.slice(0, 40)}>{st}</li>
              ))}
            </ol>
          </section>
        ) : null}
        {x.people.length ? (
          <section className="part">
            <h2 className="t-h3">{PEOPLE[e.kind] ?? "People"}</h2>
            <dl className="words people-list">
              {x.people.map((p) => (
                <div key={p.name + p.role}>
                  <dt>{p.name}</dt>
                  <dd className="t-mute">{p.role}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
        <Words words={x.words} />
        {x.access ? (
          <section className="part">
            <h2 className="t-h3">Get the data</h2>
            <dl className="words people-list">
              <div>
                <dt>Where</dt>
                <dd>
                  <a className="link ext" href={x.access.url} rel="noreferrer">
                    {new URL(x.access.url).hostname.replace(/^www\./, "")}
                  </a>
                </dd>
              </div>
              {x.access.registration ? (
                <div>
                  <dt>Access</dt>
                  <dd className="t-mute">{{ none: "Open to anyone", "free account": "Needs a free account", application: "Needs an application, which is free" }[x.access.registration]}</dd>
                </div>
              ) : null}
              <div>
                <dt>Licence</dt>
                <dd className="t-mute">{x.access.licence}</dd>
              </div>
              {x.access.formats.length ? (
                <div>
                  <dt>Formats</dt>
                  <dd className="t-mute">{x.access.formats.join(", ")}</dd>
                </div>
              ) : null}
              <DataStatus id={x.id} />
            </dl>
          </section>
        ) : null}
      </>
    );
  }
  switch (e.kind) {
    case "people": {
      const p = e.raw as People;
      return (
        <>
          {p.greetings.length ? (
            <section className="part">
              <h2 className="t-h3">Greetings</h2>
              <div className="rows">
                {p.greetings.map((g) => (
                  <div className="row" key={g.phrase}>
                    <span className="c5 row-title t-native" lang={langCode(p.languages[0])}>{g.phrase}</span>
                    <span className="c3">
                      {g.meaning}
                      {g.phonetic ? (
                        <>
                          <br />
                          <span className="phon">{g.phonetic}</span>
                        </>
                      ) : null}
                    </span>
                    <span className="c4 t-mute">{g.response ? `Reply: ${g.response}` : ""}</span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
          <section className="part">
            <h2 className="t-h3">Known for</h2>
            <ul className="plain">
              {p.culturalHallmarks.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </section>
        </>
      );
    }
    case "artifact": {
      const a = e.raw as Artifact;
      return (
        <section className="part stack">
          <h2 className="t-h3">What it means</h2>
          <p className="t-body">{a.meaning}</p>
          {a.proverb && <p className="t-h3" style={{ maxWidth: "26em" }}>{a.proverb}</p>}
        </section>
      );
    }
    case "festival": {
      const f = e.raw as Festival;
      return (
        <section className="part">
          <h2 className="t-h3">What happens</h2>
          <ul className="plain">
            {f.keyRites.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </section>
      );
    }
    case "food": {
      const f = e.raw as Food;
      return (
        <section className="part stack">
          <h2 className="t-h3">At the table</h2>
          <p className="t-body">{f.culturalRole}</p>
        </section>
      );
    }
    case "custom": {
      const x = e.raw as Custom;
      return (
        <>
          {x.rites.length ? (
            <section className="part">
              <h2 className="t-h3">What happens</h2>
              <ol className="plain steps">
                {x.rites.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ol>
            </section>
          ) : null}
          {x.objects.length ? (
            <section className="part">
              <h2 className="t-h3">What is used</h2>
              <ul className="plain">
                {x.objects.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </section>
          ) : null}
          <Words words={x.words} />
          {x.today ? (
            <section className="part stack">
              <h2 className="t-h3">Today</h2>
              <p className="t-body">{x.today}</p>
            </section>
          ) : null}
        </>
      );
    }
    case "transport": {
      const x = e.raw as Transport;
      return <Words words={x.words} />;
    }
    case "place": {
      const p = e.raw as Place;
      return (
        <section className="part stack">
          <h2 className="t-h3">{p.category === "Market" ? "The market" : "The building"}</h2>
          <p className="t-body">{p.architecturalNotes}</p>
        </section>
      );
    }
    case "proverb": {
      const p = e.raw as Proverb;
      return (
        <section className="part stack">
          <h2 className="t-h3">Where you hear it</h2>
          <p className="t-body">{p.context}</p>
        </section>
      );
    }
    case "story": {
      const t = e.raw as Story;
      if (!t.text) {
        const src = t.sources[0];
        return (
          <section className="part stack">
            <h2 className="t-h3">Where to read it</h2>
            <p className="t-body">
              This telling is still in copyright, so the library gives it in summary. The full text is in{" "}
              <a className="link ext" href={src.url} rel="noreferrer">
                {src.title}
              </a>
              {t.pages ? `, pages ${t.pages}` : ""}.
            </p>
          </section>
        );
      }
      const f = formulas(t.opening);
      const body = paragraphs(t.text);
      const same = (a: string, b: string) => a.replace(/\W+/g, "").toLowerCase() === b.replace(/\W+/g, "").toLowerCase();
      const opensInText = f.opens ? same(body[0] ?? "", f.opens) : false;
      const closesInText = f.closes ? same(body[body.length - 1] ?? "", f.closes) : false;
      return (
        <section className="part tale" lang={langCode(t.textLanguage)}>
          <h2 className="t-h3">
            {/tale|story|myth|legend/i.test(t.kind) ? "The tale" : "The text"}
            <span className="t-small t-mute"> {minutes(t.text)} min to read</span>
          </h2>
          {f.opens && !opensInText ? <p className="said">{f.opens}</p> : null}
          {body.map((para, i) => (
            <p key={i} className={(i === 0 && opensInText) || (i === body.length - 1 && closesInText) ? "said" : undefined}>
              {para}
            </p>
          ))}
          {f.closes && !closesInText ? <p className="said">{f.closes}</p> : null}
          {t.textLicense ? <p className="t-small t-mute tale-note">{t.textLicense}</p> : null}
        </section>
      );
    }
    case "recording": {
      const r = e.raw as Recording;
      return r.quote ? (
        <blockquote className="part said-aloud">
          <p>{r.quote}</p>
        </blockquote>
      ) : null;
    }
    default:
      return null;
  }
}

export default async function RecordPage({ params }: { params: Params }) {
  const { collection, slug } = await params;
  const e = entryFor(collection, slug);
  const c = getCollection(collection);
  if (!e || !c) notFound();

  const typed = e.kind === "region" ? [] : getTypedLinks(e);
  const shown = new Set(typed.flatMap((g) => g.entries.map((x) => x.id)));
  // A record listed under a typed link is not listed again among the connected records.
  const connected = e.kind === "region" ? getEntriesForRegion(e.id) : getConnectedEntries(e).filter((x) => x.kind !== "region" && !shown.has(x.id));
  const photos = e.kind === "place" || e.kind === "sport" || e.kind === "festival" || isTopic(e.kind) ? photosOf(e.id) : [];
  const picture = photos[0] ?? pictureFor(e.id);
  const proverb = e.kind === "proverb" ? (e.raw as Proverb) : null;
  const rhythm = e.kind === "rhythm" ? rhythmViews.find((r) => r.id === e.id) : null;
  const recording = e.kind === "recording" ? (e.raw as Recording) : null;
  const long = headline(e).length > 60;
  // Recordings this record is linked to that can play here, oldest first, so a reader can hear or watch what they are reading about.
  const playable =
    recording || e.kind === "region"
      ? []
      : connected
          .filter((x) => x.kind === "recording")
          .map((x) => x.raw as Recording)
          .filter((r) => r.mediaUrl || (r.canEmbed && r.embedUrl))
          .sort((a, b) => Number(b.medium === "video") - Number(a.medium === "video") || (a.date ?? "9999").localeCompare(b.date ?? "9999"))
          .filter((r, i, all) => all.findIndex((o) => o.title === r.title) === i)
          // Three at most, and when the record has a sound recording, the first of them keeps the last place.
          .filter((r, i, all) => i < 2 || (i === 2 && (r.medium === "audio" || !all.some((o) => o.medium === "audio"))) || r === all.find((o, j) => j >= 2 && o.medium === "audio"))
          .slice(0, 3);

  return (
    <article className="wrap" data-c={c.key}>
      <JsonLd
        data={
          recording
            ? {
                ...(() => {
                  const { type, thumbnailUrl, uploadDate } = recordingType(recording, picture ? (picture.src.startsWith("http") ? picture.src : `${SITE.url}${picture.src}`) : undefined);
                  return { "@type": type, ...(thumbnailUrl ? { thumbnailUrl } : {}), ...(uploadDate ? { uploadDate } : {}) };
                })(),
                ...(recording.mediaUrl ? { contentUrl: recording.mediaUrl } : {}),
                ...(recording.embedUrl && recording.canEmbed ? { embedUrl: recording.embedUrl } : {}),
                sourceOrganization: { "@type": "Organization", name: recording.holder },
                sameAs: recording.pageUrl,
                name: headline(e),
                description: e.summary,
                url: `${SITE.url}/${c.key}/${slugOf(e.id)}/`,
                ...(picture ? { image: `${SITE.url}${picture.src}` } : {}),
                isPartOf: { "@type": "CollectionPage", name: `${c.title}, Ghana Commons`, url: `${SITE.url}/${c.key}/` },
                // A recording belongs to its holder, so no licence is claimed for it here.
              }
            : recordLd(e, {
                name: headline(e),
                description: proverb ? proverb.meaning : e.summary,
                url: `${SITE.url}/${c.key}/${slugOf(e.id)}/`,
                collectionTitle: c.title,
                collectionUrl: `${SITE.url}/${c.key}/`,
                image: picture ? (picture.src.startsWith("http") ? picture.src : `${SITE.url}${picture.src}`) : undefined,
                connected,
                regions: e.regionIds.map((id) => ({ id, name: regionName(id) })),
              })
        }
      />
      <JsonLd
        data={{
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Ghana Commons", item: SITE.url },
            { "@type": "ListItem", position: 2, name: c.title, item: `${SITE.url}/${c.key}/` },
            { "@type": "ListItem", position: 3, name: headline(e) },
          ],
        }}
      />
      <p className="crumb">
        <Link href={`/${c.key}`} className="link">
          {c.title}
        </Link>
      </p>
      <header style={{ paddingBlock: "clamp(28px, 5vw, 72px) clamp(32px, 4vw, 56px)" }}>
        {proverb ? (
          <h1 className="t-title" style={{ fontSize: "clamp(32px, 5vw, 76px)", lineHeight: 1.06 }}>
            <Gloss {...glossOf(proverb)} />
          </h1>
        ) : (
          <h1 className="t-title" style={long ? { maxWidth: "22em", fontSize: "clamp(30px, 3.9vw, 58px)", lineHeight: 1.04, textWrap: "balance" } : { maxWidth: "14em" }}>
            {headline(e)}
          </h1>
        )}
      </header>
      <div className="split">
        <div className="a7">
          {recording ? <Player title={recording.title} medium={recording.medium} mediaUrl={recording.mediaUrl} mediaAlt={recording.mediaAlt} embedUrl={recording.embedUrl} canEmbed={recording.canEmbed} pageUrl={recording.pageUrl} holder={recording.holder} /> : null}
          <p className="t-lede">{proverb ? proverb.meaning : e.summary}</p>
          {picture && (
            <div style={{ marginTop: 40 }}>
              <Photo pic={picture} title={picture.era ? picture.title : undefined} priority />
            </div>
          )}
          <Body e={e} />
        </div>
        <aside className="a5" style={{ display: "grid", gap: 32, alignContent: "start" }}>
          <Aside e={e} />
        </aside>
      </div>
      {playable.length ? (
        <section className="part">
          <h2 className="t-h3" style={{ marginBottom: 28 }}>
            {playable.every((r) => r.medium === "video") ? "Watch" : playable.every((r) => r.medium === "audio") ? "Listen" : "Watch and listen"}
          </h2>
          <div className="views">
            {playable.map((r) => (
              <figure key={r.id} style={{ display: "grid", gap: 14, margin: 0, alignContent: "start" }}>
                <figcaption className="t-body">
                  <Link className="link" href={hrefFor(r.id)}>
                    {r.title}
                  </Link>
                  <span className="t-mute">{r.date ? `, ${r.date.slice(0, 4)}` : ""}</span>
                </figcaption>
                <Player title={r.title} medium={r.medium} mediaUrl={r.mediaUrl} mediaAlt={r.mediaAlt} embedUrl={r.embedUrl} canEmbed={r.canEmbed} pageUrl={r.pageUrl} holder={r.holder} />
              </figure>
            ))}
          </div>
        </section>
      ) : null}
      {rhythm && (
        <section className="part">
          <h2 className="t-h3" style={{ marginBottom: 28 }}>
            Play it
          </h2>
          <RhythmExplorer rhythms={[rhythm]} more={false} />
        </section>
      )}
      {photos.length > 1 && (
        <section className="part">
          <h2 className="t-h3" style={{ marginBottom: 28 }}>
            {photos.slice(1).some((x) => x.era === "historic") ? "Earlier views and later ones" : "More views"}
          </h2>
          <div className="views">
            {photos.slice(1).map((x) => (
              <Photo key={x.src} pic={x} title={x.title} />
            ))}
          </div>
        </section>
      )}
      <TypedLinks groups={typed} />
      <Connected entries={connected} title={e.kind === "region" ? `In ${e.title.replace(/ Region$/, "")}` : "Connected records"} />
      <Sources sources={e.sources} />
    </article>
  );
}
