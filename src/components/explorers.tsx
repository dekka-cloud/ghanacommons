"use client";

import { srcSet, thumb } from "@/lib/photo";
import { Cap } from "./Cap";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { foundFromAddress, PlacesMap, PlacesSearch, writeAddress, type Found, type MapPlace, type MapTown } from "./PlacesMap";
import { stop } from "@/lib/player";
import type { DayRow } from "@/lib/view";
import { BirthCalendar, Cover, GhanaMap, MapCredit, Picto, PLACE_KINDS, Score, SHELVES, Stepper, YearWheel, type GridRhythm, type MapPin, type MapRegion, type PlaceKind, type Spine } from "./instruments";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/* -------------------------------------------------------------- rhythms */

export interface RhythmView extends GridRhythm {
  href: string;
  people: string;
  occasion: string;
  /** The branch of peoples the rhythm belongs to, for narrowing a long row of names. */
  group?: string;
}

export function RhythmExplorer({ rhythms, more = true }: { rhythms: RhythmView[]; more?: boolean }) {
  const [id, setId] = useState(rhythms[0].id);
  const rhythm = rhythms.find((r) => r.id === id) ?? rhythms[0];
  // With many rhythms, the names are shown a people at a time, starting with the people of the first one.
  const groups = rhythms.length > 12 ? Array.from(new Set(rhythms.map((r) => r.group ?? "").filter(Boolean))) : [];
  const [group, setGroup] = useState(groups.length > 1 ? (rhythms[0].group ?? "") : "");
  const named = group ? rhythms.filter((r) => r.group === group) : rhythms;
  return (
    <div data-c="rhythms">
      {groups.length > 1 && (
        <div className="picks minor" role="group" aria-label="People" style={{ marginBottom: 10 }}>
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              className="pick"
              aria-pressed={group === g}
              onClick={() => {
                if (g === group) return;
                stop();
                setGroup(g);
                setId(rhythms.find((r) => r.group === g)?.id ?? rhythms[0].id);
              }}
            >
              {g}
            </button>
          ))}
        </div>
      )}
      {rhythms.length > 1 && (
        <div className="picks swap" role="group" aria-label="Rhythm" style={{ marginBottom: 44 }} key={group}>
          {named.map((r) => (
            <button
              key={r.id}
              type="button"
              className="pick"
              aria-pressed={r.id === id}
              onClick={() => {
                stop();
                setId(r.id);
              }}
            >
              {r.name}
            </button>
          ))}
        </div>
      )}
      <p className="t-lede" style={{ maxWidth: "38em", marginBottom: 28 }}>
        {rhythm.people} play {rhythm.name} at {rhythm.occasion.charAt(0).toLowerCase() + rhythm.occasion.slice(1).replace(/\.$/, "")}.
        {more && (
          <>
            {" "}
            <Link className="link" href={rhythm.href}>
              More on {rhythm.name}
            </Link>
          </>
        )}
      </p>
      <Score key={rhythm.id} rhythm={rhythm} />
    </div>
  );
}

/* ---------------------------------------------------------------- names */

export function NamesTool({ days, buildDay, buildDate }: { days: Array<{ name: string; rows: DayRow[] }>; buildDay: number; buildDate: string }) {
  const [today, setToday] = useState(buildDate);
  const [day, setDay] = useState(buildDay);
  const [date, setDate] = useState(buildDate);
  useEffect(() => {
    const now = new Date();
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    setToday(iso);
    setDate(iso);
    setDay(now.getDay());
  }, []);
  const picked = days[day];
  const [y, m, d] = date ? date.split("-").map(Number) : [0, 0, 0];
  return (
    <div className="split" data-c="names">
      <div className="a4" style={{ display: "grid", gap: 16 }}>
        <BirthCalendar
          day={day}
          date={date}
          today={today}
          onPick={(nextDay, nextDate) => {
            setDay(nextDay);
            setDate(nextDate);
          }}
        />
        <p className="t-small t-mute desk" style={{ maxWidth: "34ch" }}>
          Choose a date of birth, or press a letter above the dates if you only know the weekday.
        </p>
      </div>
      <div className="a8" aria-live="polite">
        <p className="t-h3" style={{ marginBottom: 16 }}>
          {date === today ? `Today, ${picked.name} ${d} ${MONTHS[m - 1]}` : date ? `${picked.name} ${d} ${MONTHS[m - 1]} ${y}` : `Any ${picked.name}`}
        </p>
        <Cap cap={3} noun="traditions" className="rows">
          {picked.rows.map((row) => (
            <div className="row" key={row.tradition}>
              <span className="c2 label">
                {row.tradition}
                {row.local ? `, ${row.local}` : ""}
              </span>
              <span
                className="c5 row-title"
                style={{
                  fontSize: "clamp(26px, 3.2vw, 46px)",
                  letterSpacing: "-0.04em",
                  lineHeight: 1.05,
                }}
              >
                <Named text={row.male} />
              </span>
              <span
                className="c5 row-title"
                style={{
                  fontSize: "clamp(26px, 3.2vw, 46px)",
                  letterSpacing: "-0.04em",
                  lineHeight: 1.05,
                  color: "var(--accent)",
                }}
              >
                <Named text={row.female} />
              </span>
              {(row.appellation || row.phonetic || row.sources.length > 0) && (
                <span className="c12 t-small t-mute desk" style={{ paddingTop: 6 }}>
                  <span className="phon">{row.phonetic}</span>
                  {row.appellation ? ` Praise name ${row.appellation}.` : ""}
                  {row.sources.length > 0 ? (
                    <span className="cited">
                      {row.phonetic || row.appellation ? " " : ""}From{" "}
                      {row.sources.map((x, i) => (
                        <span key={x.url}>
                          {i ? " and " : ""}
                          <a className="link" href={x.url} rel="noreferrer">
                            {x.by}
                          </a>
                        </span>
                      ))}
                      .
                    </span>
                  ) : null}
                </span>
              )}
            </div>
          ))}
        </Cap>
        <p className="t-small t-mute" style={{ marginTop: 14 }}>
          A boy&rsquo;s names are in black and a girl&rsquo;s are in colour.
        </p>
      </div>
    </div>
  );
}

export interface NameRule {
  id: string;
  tradition: string;
  /** The language branch, for grouping many traditions. */
  branch?: string;
  kind: string;
  trigger: string;
  first: string;
  second?: string;
  meaning: string;
  notes: string;
}

const RULE_KINDS: Array<[string, string]> = [
  ["birth-order", "Order of birth"],
  ["twin", "Twins"],
  ["circumstantial", "Circumstance"],
  ["day", "Day of birth"],
];

/** Naming rules, one people and one kind of rule at a time. */
export function NameRules({ rules }: { rules: NameRule[] }) {
  const traditions = Array.from(new Set(rules.map((r) => r.tradition)));
  const [tradition, setTradition] = useState(traditions[0]);
  const branchOfTradition = (t: string) => rules.find((r) => r.tradition === t)?.branch ?? "";
  const branches = traditions.length > 12 ? Array.from(new Set(traditions.map(branchOfTradition))).filter(Boolean).sort((a, b) => Number(a === "Others") - Number(b === "Others")) : [];
  const branch = branchOfTradition(tradition);
  const listed = branches.length > 1 ? traditions.filter((t) => branchOfTradition(t) === branch) : traditions;
  const [kind, setKind] = useState("");
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const hit = id && rules.find((r) => r.id === id);
      if (!hit) return;
      setTradition(hit.tradition);
      setKind(hit.kind);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }));
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [rules]);
  const mine = rules.filter((r) => r.tradition === tradition);
  const kinds = RULE_KINDS.filter(([k]) => mine.some((r) => r.kind === k));
  const on = kinds.some(([k]) => k === kind) ? kind : (kinds[0]?.[0] ?? "");
  const shown = mine.filter((r) => r.kind === on);
  return (
    <>
      {branches.length > 1 && (
        <div className="picks minor" role="group" aria-label="Branch of languages" style={{ marginBottom: 10 }}>
          {branches.map((b) => (
            <button key={b} type="button" className="pick" aria-pressed={branch === b} onClick={() => b !== branch && setTradition(traditions.find((t) => branchOfTradition(t) === b) ?? tradition)}>
              {b}
            </button>
          ))}
        </div>
      )}
      <div className="picks swap" role="group" aria-label="People" style={{ marginBottom: 24 }} key={branch}>
        {listed.map((t) => (
          <button key={t} type="button" className="pick" aria-pressed={tradition === t} onClick={() => setTradition(t)}>
            {t}
          </button>
        ))}
      </div>
      {kinds.length > 1 ? (
        <div className="legend" role="group" aria-label="Kind of rule" style={{ marginBottom: 28 }}>
          {kinds.map(([k, name]) => (
            <button key={k} type="button" aria-pressed={on === k} onClick={() => setKind(k)}>
              {name}
            </button>
          ))}
        </div>
      ) : null}
      <Cap cap={5} noun="rules" className="rows swap" key={`${tradition} ${on}`}>
        {shown.map((n) => (
          <div className="row" key={n.id} id={n.id}>
            <span className="c3 label">{n.trigger}</span>
            <span className="c4 row-title">
              {n.first}
              {n.second && (
                <>
                  <br />
                  <span style={{ color: "var(--accent)" }}>{n.second}</span>
                </>
              )}
            </span>
            <span className="c5 t-small">
              {n.meaning} <span className="t-mute">{n.notes}</span>
            </span>
          </div>
        ))}
      </Cap>
    </>
  );
}

/* -------------------------------------------------------------- regions */

export function RegionsAtlas({ regions }: { regions: Array<MapRegion & { languages: string; zone: string }> }) {
  // One region is always chosen, so the map shows from the start that its shapes respond.
  const [on, setOn] = useState<string>(regions.find((r) => r.id === "reg-ashanti")?.id ?? regions[0].id);
  return (
    <div className="split" data-c="regions">
      <div className="a5 sticky" style={{ display: "grid", gap: 16 }}>
        <GhanaMap regions={regions} on={on} onRegion={(id) => id && setOn(id)} style={{ width: "100%", maxHeight: "78vh" }} />
        <MapCredit />
      </div>
      <div className="a7 rows">
        {regions.map((r) => (
          <Link key={r.id} href={r.href} className="row" aria-current={on === r.id ? "true" : undefined} onPointerEnter={() => setOn(r.id)} onFocus={() => setOn(r.id)}>
            <span className="c5 row-title">{r.name}</span>
            <span className="c3">{r.capital}</span>
            <span className="c4 t-mute">{r.languages}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- peoples */

export interface PeopleView {
  id: string;
  name: string;
  href: string;
  regionIds: string[];
  where: string;
  languages: string;
  greetings: Array<{
    phrase: string;
    phonetic: string;
    meaning: string;
    response?: string;
  }>;
  lang?: string;
  group: string;
  autonym?: string;
}

export function PeoplesExplorer({ peoples, regions, groups }: { peoples: PeopleView[]; regions: MapRegion[]; groups: string[] }) {
  const [id, setId] = useState(peoples[0].id);
  const [group, setGroup] = useState(groups[0]);
  const p = peoples.find((x) => x.id === id) ?? peoples[0];
  const hello = p.greetings[0];
  const choose = (g: string) => {
    setGroup(g);
    const first = peoples.find((x) => x.group === g);
    if (first) setId(first.id);
  };
  return (
    <div className="split" data-c="peoples">
      <div className="a7">
        <div className="picks" role="group" aria-label="Branch of languages" style={{ marginBottom: 28 }}>
          {groups.map((g) => (
            <button key={g} type="button" className="pick" aria-pressed={group === g} onClick={() => choose(g)}>
              {g}
            </button>
          ))}
        </div>
        <Cap cap={8} desk={14} noun="peoples" className="rows swap" key={group}>
          {peoples
            .filter((x) => x.group === group)
            .map((x) => (
              <Link key={x.id} href={x.href} className="row" aria-current={id === x.id ? "true" : undefined} onPointerEnter={(e) => e.pointerType === "mouse" && setId(x.id)} onFocus={() => setId(x.id)}>
                <span className="c5 row-title">{x.name}</span>
                <span className="c7 t-mute">{x.languages}</span>
              </Link>
            ))}
        </Cap>
      </div>
      <div className="a5 sticky" style={{ display: "grid", gap: 20 }}>
        <div>
          {hello ? (
            <p className="t-title t-native" lang={p.lang} style={{ fontSize: "clamp(36px, 4.4vw, 68px)" }}>
              {hello.phrase}
            </p>
          ) : (
            <p className="t-title" style={{ fontSize: "clamp(36px, 4.4vw, 68px)" }}>
              {p.autonym ?? p.name}
            </p>
          )}
          <p className="t-small t-mute" style={{ marginTop: 10 }}>
            {hello ? (
              <>
                {hello.phonetic ? <span className="phon">{hello.phonetic} </span> : null}
                {hello.meaning.replace(/\s*\(.*\)$/, "")}, as the {p.name} say it in {p.where}.
              </>
            ) : (
              <>
                {p.autonym ? `The ${p.name} call themselves ${p.autonym}, and they` : `The ${p.name}`} live in {p.where} and speak {p.languages}.
              </>
            )}
          </p>
        </div>
        <GhanaMap regions={regions} lit={p.regionIds} linked={false} label={`Regions where the ${p.name} live`} style={{ width: "72%", maxHeight: "56vh", justifySelf: "start" }} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ festivals */

export function FestivalYear({ months, buildMonth }: { months: Array<Array<{ name: string; href: string; where: string; when: string; photo?: { src: string; width: number; height: number; alt: string; credit?: string } }>>; buildMonth: number }) {
  const [now, setNow] = useState(buildMonth);
  const [on, setOn] = useState(buildMonth);
  useEffect(() => {
    const m = new Date().getMonth();
    setNow(m);
    setOn(m);
  }, []);
  return (
    <div className="split" data-c="festivals">
      <figure className="a5 sticky">
        <YearWheel counts={months.map((m) => m.length)} on={on} now={now} onMonth={setOn} />
        <figcaption className="t-small t-mute desk" style={{ marginTop: 18, maxWidth: "30em" }}>
          Each petal is a month, and it reaches further the more festivals are held in it. Choose one to see who is celebrating.
        </figcaption>
      </figure>
      <div className="a7">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 16, marginBottom: 20 }}>
          <p className="t-h2" aria-live="polite">
            {MONTHS[on]}
            {on === now ? ", this month" : ""}
          </p>
          <Stepper index={on} count={12} onStep={setOn} noun="month" />
        </div>
        {months[on].some((f) => f.photo) && (
          <div className="month-photos" key={`p${on}`}>
            {months[on]
              .filter((f) => f.photo)
              .slice(0, 3)
              .map((f) => (
                <Link key={f.href} href={f.href} className="month-photo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.photo!.src} srcSet={srcSet(f.photo!.src, f.photo!.width)} sizes="(max-width: 700px) 100vw, 33vw" width={f.photo!.width} height={f.photo!.height} alt={f.photo!.alt} loading="lazy" decoding="async" />
                  <span className="t-small">{f.name}</span>
                  {f.photo!.credit && <span className="t-small t-mute">Photo by {f.photo!.credit}</span>}
                </Link>
              ))}
          </div>
        )}
        {months[on].length ? (
          <Cap desk={6} noun="festivals" className="rows months-list" key={on}>
            {months[on].map((f, i) => (
              <Link key={f.href} href={f.href} className="row" style={{ "--i": i } as React.CSSProperties}>
                <span className="c4 row-title">{f.name}</span>
                <span className="c4">{f.where}</span>
                <span className="c4 t-mute">{f.when}</span>
              </Link>
            ))}
          </Cap>
        ) : (
          <p className="t-body t-mute">No festival in the library falls in {MONTHS[on]}.</p>
        )}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- places */

export interface PlacePhoto {
  src: string;
  width: number;
  height: number;
  alt: string;
  /** What the picture shows, when it is not simply the place today. */
  title?: string;
  year?: string;
  era?: "historic" | "recent";
  credit: string;
  license: string;
}

export interface PlaceView {
  id: string;
  name: string;
  href: string;
  town: string;
  region: string;
  era: string;
  kind: PlaceKind;
  photos: PlacePhoto[];
}

/** Places on the map or in photographs. A search box and the key narrow both, and a long list opens with its first twenty. */
export function PlacesAtlas({
  places,
  pins,
  regions,
  c = "places",
  explore,
}: {
  places: PlaceView[];
  pins: MapPin[];
  regions: MapRegion[];
  c?: string;
  /** Turns the map into a street map with search, and the places around whatever is found. */
  explore?: { places: MapPlace[]; towns: MapTown[] };
}) {
  const [on, setOn] = useState<string | null>(null);
  const [kind, setKind] = useState<PlaceKind | null>(null);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"map" | "photos">("map");
  const [age, setAge] = useState<"" | "historic" | "recent">("");
  const [whole, setWhole] = useState(false);
  const kinds = (Object.keys(PLACE_KINDS) as PlaceKind[]).filter((k) => places.some((p) => p.kind === k));
  const q = query.trim().toLowerCase();
  const matched = places.filter((p) => (!kind || p.kind === kind) && (!q || `${p.name} ${p.town} ${p.region}`.toLowerCase().includes(q)));
  const narrowed = Boolean(q || kind);
  const shown = whole || narrowed || matched.length <= 24 ? matched : matched.slice(0, 20);
  const ids = new Set(matched.map((p) => p.id));
  const picked = places.find((p) => p.id === on);
  const tiles = matched.flatMap((p) => p.photos.filter((x) => !age || (x.era ?? "recent") === age).map((photo) => ({ place: p, photo })));
  const [wallRef, wallWide] = useWidth<HTMLDivElement>();
  const rows = hang(tiles, wallWide);
  let hung = 0;
  const rowsShown = whole || tiles.length <= 15 ? rows : rows.filter((row) => (hung += row.tiles.length) - row.tiles.length < 12);
  const tilesShown = rowsShown.reduce((n, row) => n + row.tiles.length, 0);
  const historic = places.some((p) => p.photos.some((x) => x.era === "historic"));
  const [found, setFound] = useState<Found | null>(null);
  const choose = useCallback((f: Found | null) => {
    setFound(f);
    writeAddress(f);
  }, []);
  useEffect(() => {
    if (!explore) return;
    foundFromAddress(new Map(explore.places.map((p) => [p.id, p])), explore.towns).then((f) => f && setFound(f));
    // Read the address once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const exploring = Boolean(explore) && view === "map";
  const list = (
    <>
      <Cap cap={8} more="Show more places" className="rows" onPointerLeave={() => setOn(null)}>
        {shown.map((p) =>
          exploring ? (
            <button key={p.id} type="button" className="row place-row" onClick={() => { const m = explore!.places.find((x) => x.id === p.id); if (m) choose({ type: "ours", key: m.id, place: m, lat: m.lat, lng: m.lng }); }} onPointerEnter={() => setOn(p.id)} onFocus={() => setOn(p.id)} onBlur={() => setOn(null)} style={on === p.id ? { borderTopColor: "var(--ink)" } : undefined}>
              <PlaceRowBody p={p} on={on === p.id} />
            </button>
          ) : (
            <Link key={p.id} href={p.href} className="row place-row" onPointerEnter={() => setOn(p.id)} onFocus={() => setOn(p.id)} style={on === p.id ? { borderTopColor: "var(--ink)" } : undefined}>
              <PlaceRowBody p={p} on={on === p.id} />
            </Link>
          ),
        )}
        {matched.length === 0 ? <p className="t-mute" style={{ paddingBlock: 28 }}>No place on record matches that.</p> : null}
      </Cap>
      {shown.length < matched.length ? (
        <button type="button" className="btn ghost" style={{ marginTop: 28 }} onClick={() => setWhole(true)}>
          Show all {matched.length} places
        </button>
      ) : null}
    </>
  );
  return (
    <div data-c={c}>
      <div className="finder">
        <div className="switch" role="group" aria-label="How to look at the places">
          <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")}>
            On the map
          </button>
          <button type="button" aria-pressed={view === "photos"} onClick={() => setView("photos")}>
            In photographs
          </button>
        </div>
        {exploring ? (
          <PlacesSearch places={explore!.places} towns={explore!.towns} onFound={choose} />
        ) : (
        <label className="seek">
          <span className="sr-only">Find a place by its name, town or region</span>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="m10.6 10.6 3.4 3.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a place, town or region" />
        </label>
        )}
      </div>
      <div className="legend" role="group" aria-label="Kind of place">
        {kinds.map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>
            <Picto kind={k} size={20} />
            {PLACE_KINDS[k].label}
          </button>
        ))}
      </div>
      {exploring ? (
        <PlacesMap places={explore!.places} towns={explore!.towns} regions={regions} kind={kind} hover={on} found={found} onFound={choose}>
          {list}
        </PlacesMap>
      ) : view === "map" ? (
        <div className="split">
          <div className="a5 sticky" style={{ display: "grid", gap: 16 }}>
            <GhanaMap regions={regions} linked={false} pins={pins} pinOn={on} pinScale={1.15} kind={kind} only={narrowed ? ids : undefined} onPin={setOn} className="quiet" label="Map of the places in this collection" style={{ width: "100%", maxHeight: "74vh" }} />
            <p className="t-small t-mute" aria-live="polite" style={{ minHeight: "2.9em" }}>
              {picked ? (
                <>
                  <b style={{ color: "var(--ink)", fontWeight: 500 }}>{picked.name}</b> {PLACE_KINDS[picked.kind].one} at {picked.town}, {picked.era.charAt(0).toLowerCase() + picked.era.slice(1)}.
                </>
              ) : narrowed ? (
                `${matched.length} ${matched.length === 1 ? "place" : "places"} found.`
              ) : (
                <span className="desk">Each mark is drawn for the kind of place it stands for. Point at one to see its name.</span>
              )}
            </p>
            <MapCredit />
          </div>
          <div className="a7">{list}</div>
        </div>
      ) : (
        <>
          {historic ? (
            <div className="legend" role="group" aria-label="Age of the picture" style={{ marginTop: -12 }}>
              {(["", "historic", "recent"] as const).map((a) => (
                <button key={a} type="button" aria-pressed={age === a} onClick={() => setAge(a)}>
                  {a === "" ? "Every picture" : a === "historic" ? "Old views" : "Recent photographs"}
                </button>
              ))}
            </div>
          ) : null}
          <div ref={wallRef}>
            <div className="sights swap" key={`${kind} ${age}`}>
              {rowsShown.map((row) => (
                <div className="hang" key={row.tiles[0].photo.src}>
                  {row.tiles.map(({ place, photo }) => {
                    const wide = Math.round((photo.width / photo.height) * row.height);
                    return (
                      <Link key={photo.src} href={place.href} style={{ width: wide }}>
                        <figure>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photo.src} srcSet={srcSet(photo.src, photo.width)} sizes={`${wide}px`} width={photo.width} height={photo.height} alt={photo.alt} className="photo" loading="lazy" decoding="async" />
                          <figcaption>
                            <b>{place.name}</b>
                            {wide >= 300 && photo.title ? `${photo.title.replace(/\.$/, "")}${photo.year && !photo.title.includes(photo.year.slice(0, 3)) ? `, ${photo.year}` : ""}. ` : photo.year ? `${photo.year}. ` : ""}
                            {photo.credit}, {photo.license}
                          </figcaption>
                        </figure>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          {tiles.length === 0 ? <p className="t-mute" style={{ paddingBlock: 28 }}>No photograph on record matches that.</p> : null}
          {tilesShown < tiles.length ? (
            <button type="button" className="btn ghost" style={{ marginTop: 36 }} onClick={() => setWhole(true)}>
              Show all {tiles.length} photographs
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}

function PlaceRowBody({ p, on }: { p: PlaceView; on: boolean }) {
  return (
    <>
      <span className="row-title with-picto">
        <Picto kind={p.kind} size={24} className={on ? "on" : ""} />
        <span>
          {p.name}
          <small>
            {p.town}, {p.era.charAt(0).toLowerCase() + p.era.slice(1)}
          </small>
        </span>
      </span>
      {p.photos[0] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumb(p.photos[0].src)} width={p.photos[0].width} height={p.photos[0].height} alt="" loading="lazy" decoding="async" />
      ) : null}
    </>
  );
}

/** The width of an element, kept up to date as the window changes. */
function useWidth<T extends HTMLElement>() {
  const [el, ref] = useState<T | null>(null);
  const [wide, setWide] = useState(0);
  useLayoutEffect(() => {
    if (!el) return;
    const measure = () => setWide(el.clientWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [el]);
  return [ref, wide] as const;
}

const WALL_GAP = 20;

/**
 * Hangs pictures in rows the way a gallery wall is hung: every picture keeps its own shape, the pictures in a row share a height, and
 * a row that opens with an old engraving or a wide view is hung taller than a row of snapshots, since those are the ones with detail to read.
 */
function hang<T extends { photo: PlacePhoto }>(tiles: T[], wide: number): Array<{ tiles: T[]; height: number }> {
  if (!wide) return [];
  const shape = (t: T) => t.photo.width / t.photo.height;
  const rows: Array<{ tiles: T[]; height: number }> = [];
  let i = 0;
  while (i < tiles.length) {
    const lead = tiles[i];
    const large = lead.photo.era === "historic" || shape(lead) >= 1.7;
    const small = wide < 640;
    const aim = small ? (large ? 280 : 200) : large ? [430, 370][rows.length % 2] : [300, 240, 330][rows.length % 3];
    const row: T[] = [];
    let sum = 0;
    const fill = (n: number, total: number) => (wide - WALL_GAP * (n - 1)) / total;
    while (i < tiles.length) {
      const r = shape(tiles[i]);
      if (row.length && fill(row.length + 1, sum + r) < aim * 0.8) break;
      row.push(tiles[i]);
      sum += r;
      i += 1;
      if (fill(row.length, sum) <= aim) break;
    }
    rows.push({ tiles: row, height: Math.min(fill(row.length, sum), aim * 1.3) });
  }
  return rows;
}

/* -------------------------------------------------------------- filters */

export function Filtered({ items, label, className = "rows", all = true, cap, desk, noun }: { items: Array<{ id: string; group: string; node: React.ReactNode }>; label: string; className?: string; all?: boolean; cap?: number; desk?: number; noun?: string }) {
  const groups = Array.from(new Set(items.map((i) => i.group)));
  const [group, setGroup] = useState(all ? "" : (groups[0] ?? ""));
  // A link to a record in another group opens that group.
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const hit = id && items.find((i) => i.id === id);
      if (!hit) return;
      setGroup(hit.group);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }));
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [items]);
  const shown = group ? items.filter((i) => i.group === group) : items;
  return (
    <>
      <div className="picks" role="group" aria-label={label} style={{ marginBottom: 36 }}>
        {all && (
          <button type="button" className="pick" aria-pressed={group === ""} onClick={() => setGroup("")}>
            All
          </button>
        )}
        {groups.map((g) => (
          <button key={g} type="button" className="pick" aria-pressed={group === g} onClick={() => setGroup(g)}>
            {g}
          </button>
        ))}
      </div>
      <Cap cap={cap} desk={desk} noun={noun} className={`${className} swap`} key={group}>
        {shown.map((i) => (
          <div key={i.id} style={{ display: "contents" }}>
            {i.node}
          </div>
        ))}
      </Cap>
    </>
  );
}

/** A row that opens in place. The heading is the button, and what it opens stays in the page for search and for links. */
export function Fold({ id, title, small, aside, children }: { id?: string; title: string; small?: string; aside?: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (id && decodeURIComponent(window.location.hash.slice(1)) === id) setOpen(true);
  }, [id]);
  return (
    <div className={`fold${open ? " open" : ""}`} id={id}>
      <h3>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="row-title">
            {title}
            {small ? <small>{small}</small> : null}
          </span>
          <span className="where t-mute">{aside}</span>
          <span className="sign" aria-hidden="true" />
        </button>
      </h3>
      <div className="more" inert={!open}>
        <div>{children}</div>
      </div>
    </div>
  );
}

/** A name at display size, with anything in brackets set small beside it. */
function Named({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\([^)]*\))/).map((part, i) =>
        part.startsWith("(") ? (
          <small
            key={i}
            style={{
              fontSize: "0.42em",
              letterSpacing: 0,
              color: "var(--mute)",
              whiteSpace: "nowrap",
            }}
          >
            {part.slice(1, -1)}
          </small>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** Sections of one long list shown one at a time. Every section stays in the page, so a link to a record inside a hidden one opens it. */
export function Sections({ label, groups }: { label: string; groups: Array<{ name: string; ids: string[]; node: React.ReactNode }> }) {
  const [on, setOn] = useState(groups[0]?.name ?? "");
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const hit = id && groups.find((g) => g.ids.includes(id));
      if (!hit) return;
      setOn(hit.name);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }));
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [groups]);
  return (
    <>
      <div className="picks" role="group" aria-label={label} style={{ marginBottom: 36 }}>
        {groups.map((g) => (
          <button key={g.name} type="button" className="pick" aria-pressed={on === g.name} onClick={() => setOn(g.name)}>
            {g.name}
          </button>
        ))}
      </div>
      {groups.map((g) => (
        <div key={g.name} hidden={on !== g.name}>
          {g.node}
        </div>
      ))}
    </>
  );
}

/* ----------------------------------------------------------------- food */

export interface FoodView {
  id: string;
  name: string;
  local?: string;
  href: string;
  category: string;
  regionIds: string[];
  where: string;
  peoples: Array<{ name: string; href: string }>;
  summary: string;
  ingredients: string[];
  role: string;
}

/** The map chooses a region and the list shows what is eaten there. A row opens in place to say what the dish is, what goes into it and who eats it. */
export function FoodAtlas({ regions, foods }: { regions: MapRegion[]; foods: FoodView[] }) {
  const [region, setRegion] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [near, setNear] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [whole, setWhole] = useState(false);
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!foods.some((f) => f.id === id)) return;
    setWhole(true);
    setOpen(id);
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }));
  }, [foods]);
  const kinds = Array.from(new Set(foods.map((f) => f.category)));
  const inRegion = region ? foods.filter((f) => f.regionIds.includes(region)) : foods;
  // Within a region, what is eaten only there comes before what is eaten everywhere.
  const ranked = region ? [...inRegion].sort((a, b) => a.regionIds.length - b.regionIds.length) : inRegion;
  const matched = kind ? ranked.filter((f) => f.category === kind) : ranked;
  // A long list opens with its first screen or so, and the rest is one press away.
  const shown = whole || matched.length <= 28 ? matched : matched.slice(0, 20);
  const pointed = foods.find((f) => f.id === (near ?? open));
  const name = (id: string) => regions.find((r) => r.id === id)?.name ?? "";
  const count = (id: string) => foods.filter((f) => f.regionIds.includes(id)).length;
  const told = over ?? region;
  return (
    <div className="split" data-c="food">
      <div className="a5 sticky" style={{ display: "grid", gap: 16 }}>
        <GhanaMap
          regions={regions}
          linked={false}
          names
          on={region}
          lit={pointed ? pointed.regionIds : over ? [over] : []}
          onRegion={setOver}
          onPick={(id) => setRegion(region === id ? null : id)}
          label="Map of Ghana's regions. Choose one to list what is eaten there."
          className="quiet choose"
          style={{ width: "100%", maxHeight: "74vh" }}
        />
        <p className="t-small" aria-live="polite" style={{ minHeight: "3em" }}>
          {pointed && !over ? (
            <>
              <b style={{ fontWeight: 500 }}>{pointed.name}</b> <span className="t-mute">is eaten in {pointed.where}.</span>
            </>
          ) : told ? (
            <>
              <b style={{ fontWeight: 500 }}>{name(told)}</b>{" "}
              <span className="t-mute">
                has {count(told)} {count(told) === 1 ? "food" : "foods"} on record.
              </span>
            </>
          ) : (
            <span className="t-mute">Choose a region to see what is eaten there.</span>
          )}
          {region ? (
            <>
              {" "}
              <button type="button" className="link" onClick={() => setRegion(null)}>
                Show all of Ghana
              </button>
            </>
          ) : null}
        </p>
        <MapCredit />
      </div>
      <div className="a7">
        <div className="legend" role="group" aria-label="Kind of food">
          <button type="button" aria-pressed={kind === null} onClick={() => setKind(null)}>
            Everything
          </button>
          {kinds.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>
              {k}
            </button>
          ))}
        </div>
        <Cap cap={8} more="Show more dishes" className="rows" onPointerLeave={() => setNear(null)}>
          {shown.map((f) => {
            const isOpen = open === f.id;
            return (
              <div key={f.id} id={f.id} className={`fold${isOpen ? " open" : ""}`} onPointerEnter={(e) => e.pointerType === "mouse" && setNear(f.id)}>
                <h3>
                  <button type="button" aria-expanded={isOpen} aria-controls={`${f.id}-more`} onClick={() => setOpen(isOpen ? null : f.id)} onFocus={() => setNear(f.id)} onBlur={() => setNear(null)}>
                    <span className="row-title">
                      {f.name}
                      {f.local ? <small lang="und"> {f.local}</small> : null}
                    </span>
                    <span className="t-mute where">{f.where}</span>
                    <span className="sign" aria-hidden="true" />
                  </button>
                </h3>
                <div className="more" id={`${f.id}-more`} inert={!isOpen}>
                  <div>
                    <p className="says">{f.summary}</p>
                    <dl>
                      <div>
                        <dt>What goes into it</dt>
                        <dd>
                          <ul>
                            {f.ingredients.map((x) => (
                              <li key={x}>{x}</li>
                            ))}
                          </ul>
                        </dd>
                      </div>
                      <div>
                        <dt>How it is eaten</dt>
                        <dd>{f.role}</dd>
                        {f.peoples.length ? (
                          <>
                            <dt style={{ marginTop: 18 }}>Who eats it</dt>
                            <dd>
                              {f.peoples.map((p, i) => (
                                <span key={p.href}>
                                  {i ? ", " : ""}
                                  <Link className="link" href={p.href}>
                                    {p.name}
                                  </Link>
                                </span>
                              ))}
                            </dd>
                          </>
                        ) : null}
                      </div>
                    </dl>
                    <Link className="link t-small" href={f.href}>
                      Sources and related records
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
          {shown.length === 0 ? <p className="t-mute" style={{ paddingBlock: 28 }}>Nothing of this kind is on record for {region ? name(region) : "this choice"} yet.</p> : null}
        </Cap>
        {shown.length < matched.length ? (
          <button type="button" className="btn ghost" style={{ marginTop: 28 }} onClick={() => setWhole(true)}>
            Show all {matched.length} foods
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- tabs */

/** A switch across the top of a page between sets of equal standing. The chosen set is kept in the address, so a link can open any of them. */
export function Tabs({ label, tabs }: { label: string; tabs: Array<{ key: string; name: string; note: string; node: React.ReactNode }> }) {
  const [on, setOn] = useState(tabs[0]?.key ?? "");
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const open = () => {
      const key = decodeURIComponent(window.location.hash.slice(1));
      if (tabs.some((t) => t.key === key)) setOn(key);
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [tabs]);
  const choose = (key: string, focus = false) => {
    setOn(key);
    window.history.replaceState(null, "", `#${key}`);
    if (focus) list.current?.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus();
    // Bring the top of the new set under the switch when the reader has scrolled down the old one.
    const top = list.current?.parentElement;
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: "start" });
  };
  const onKey = (e: React.KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.key === on);
    const to = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : -1;
    if (to === -1 && e.key !== "Home") return;
    e.preventDefault();
    choose(tabs[(to + tabs.length) % tabs.length].key, true);
  };
  return (
    <div className="tabbed">
      <div className="tabs" role="tablist" aria-label={label} ref={list} onKeyDown={onKey}>
        {tabs.map((t) => (
          <button key={t.key} type="button" role="tab" id={`tab-${t.key}`} data-key={t.key} aria-selected={on === t.key} aria-controls={`panel-${t.key}`} tabIndex={on === t.key ? 0 : -1} onClick={() => choose(t.key)}>
            <b>{t.name}</b>
            <span>{t.note}</span>
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.key} role="tabpanel" id={`panel-${t.key}`} aria-labelledby={`tab-${t.key}`} hidden={on !== t.key} className="tab-panel">
          {t.node}
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------- reading */

type ShelfBook = Spine & { access: string; url: string; urlLabel: string; readHref?: string; shuffle: number };

/** The books, face out in rows. The first shelf is every book in no order at all, and the others sort them by subject. */
export function Library({ books }: { books: ShelfBook[] }) {
  const shelves = SHELVES.filter((x) => books.some((b) => b.subject === x.name));
  const [shelf, setShelf] = useState("");
  const [only, setOnly] = useState<"" | "free" | "here">("");
  const [whole, setWhole] = useState(false);
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const hit = id && books.find((b) => b.id === id);
      if (!hit) return;
      setShelf(hit.subject);
      setOnly("");
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }));
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [books]);
  const year = (b: ShelfBook) => Number(b.year.match(/\d{4}/)?.[0] ?? 0);
  const onShelf = shelf ? books.filter((b) => b.subject === shelf).sort((a, b) => year(a) - year(b)) : [...books].sort((a, b) => a.shuffle - b.shuffle);
  const fits = only === "free" ? onShelf.filter((b) => b.free) : only === "here" ? onShelf.filter((b) => b.readHref) : onShelf;
  const shown = whole || fits.length <= 30 ? fits : fits.slice(0, 24);
  const here = books.some((b) => b.readHref);
  const pick = (name: string) => {
    setShelf(name);
    setWhole(false);
  };
  return (
    <div data-c="reading">
      <div className="picks" role="group" aria-label="Shelf" style={{ marginBottom: 18 }}>
        <button type="button" className="pick" aria-pressed={shelf === ""} onClick={() => pick("")}>
          All
        </button>
        {shelves.map((x) => (
          <button key={x.name} type="button" className="pick" aria-pressed={shelf === x.name} onClick={() => pick(x.name)}>
            {x.short}
          </button>
        ))}
      </div>
      <div className="legend" role="group" aria-label="Which books" style={{ marginBottom: 12 }}>
        <button type="button" aria-pressed={only === ""} onClick={() => setOnly("")}>
          Every book
        </button>
        <button type="button" aria-pressed={only === "free"} onClick={() => setOnly("free")}>
          Free to read online
        </button>
        {here ? (
          <button type="button" aria-pressed={only === "here"} onClick={() => setOnly("here")}>
            Open in the reader
          </button>
        ) : null}
      </div>
      <p className="t-small t-mute" aria-live="polite" style={{ marginBottom: 8 }}>
        {shelf ? `${shelf}, ${fits.length} ${fits.length === 1 ? "book" : "books"}, oldest first.` : `${fits.length} ${fits.length === 1 ? "book" : "books"}, in no order.`}
      </p>
      <div className="stacks swap" key={`${shelf} ${only}`}>
        {shown.map((b) => (
          <figure key={b.id} id={b.id}>
            <div className="stand">
              <Cover book={b} style={{ height: `${Math.round(b.tall * 100)}%` }} />
            </div>
            <figcaption className="t-small">
              <Link className="ttl" href={b.href}>
                {b.title.split(":")[0]}
              </Link>
              <span className="t-mute">{b.author}</span>
              {b.readHref ? (
                <Link className="link act" href={b.readHref} style={{ justifySelf: "start" }}>
                  Read it here
                </Link>
              ) : b.access === "Free online" ? (
                <a className="act" href={b.url} rel="noreferrer" style={{ justifySelf: "start" }}>
                  <span className="link ext">Free at {b.urlLabel}</span>
                </a>
              ) : null}
            </figcaption>
          </figure>
        ))}
        {shown.length === 0 ? <p className="t-mute" style={{ paddingBlock: 28 }}>No book on this shelf fits that choice.</p> : null}
      </div>
      {shown.length < fits.length ? (
        <button type="button" className="btn ghost" style={{ marginTop: 40 }} onClick={() => setWhole(true)}>
          Show all {fits.length} books
        </button>
      ) : null}
    </div>
  );
}
